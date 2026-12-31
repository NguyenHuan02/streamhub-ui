import { DynamicPriceRule, PromotionVoucher } from '../models/dashboard.models';

export interface NightPriceDetail {
  date: Date;
  dateStr: string; // YYYY-MM-DD
  dayOfWeek: number; // 0: Sunday, 1: Monday, ..., 6: Saturday
  dayName: string; // Thứ Hai, Thứ Ba, ..., Thứ Bảy, Chủ Nhật
  isWeekend: boolean;
  isHoliday: boolean;
  holidayName?: string;
  basePrice: number;
  surchargePercent: number;
  finalPrice: number;
}

export interface StayPricingBreakdown {
  checkInDate: string;
  checkOutDate: string;
  nightsCount: number;
  nightlyDetails: NightPriceDetail[];
  totalStayPrice: number;
  weekendNightsCount: number;
  holidayNightsCount: number;
  appliedVoucher?: PromotionVoucher | null;
  discountAmount: number;
  finalAmount: number;
}

/**
 * Danh sách các ngày lễ chính thức và thường niên của Việt Nam
 * Hỗ trợ Dương lịch cố định và các ngày lễ Âm lịch/Tết được chuyển đổi theo năm.
 */
export const FIXED_SOLAR_HOLIDAYS: { month: number; day: number; name: string }[] = [
  { month: 1, day: 1, name: 'Tết Dương Lịch' },
  { month: 4, day: 30, name: 'Giải Phóng Miền Nam (30/4)' },
  { month: 5, day: 1, name: 'Quốc Tế Lao Động (1/5)' },
  { month: 9, day: 2, name: 'Quốc Khánh Việt Nam (2/9)' },
  { month: 9, day: 1, name: 'Dịp Lễ Quốc Khánh (1/9)' },
  { month: 9, day: 3, name: 'Dịp Lễ Quốc Khánh (3/9)' },
  { month: 12, day: 25, name: 'Lễ Giáng Sinh (25/12)' }
];

// Danh sách các ngày lễ Âm lịch (Tết Nguyên Đán, Giỗ Tổ Hùng Vương) đã quy đổi sang Dương lịch
export const SPECIFIC_YEAR_HOLIDAYS: Record<string, string> = {
  // 2025
  '2025-01-27': '28 Tết Nguyên Đán',
  '2025-01-28': '29 Tết Nguyên Đán',
  '2025-01-29': 'Mùng 1 Tết Nguyên Đán',
  '2025-01-30': 'Mùng 2 Tết Nguyên Đán',
  '2025-01-31': 'Mùng 3 Tết Nguyên Đán',
  '2025-02-01': 'Mùng 4 Tết Nguyên Đán',
  '2025-02-02': 'Mùng 5 Tết Nguyên Đán',
  '2025-04-07': 'Giỗ Tổ Hùng Vương (10/3 ÂL)',

  // 2026
  '2026-02-15': '28 Tết Nguyên Đán',
  '2026-02-16': '29 Tết Nguyên Đán (Giao thừa)',
  '2026-02-17': 'Mùng 1 Tết Bính Ngọ',
  '2026-02-18': 'Mùng 2 Tết Bính Ngọ',
  '2026-02-19': 'Mùng 3 Tết Bính Ngọ',
  '2026-02-20': 'Mùng 4 Tết Bính Ngọ',
  '2026-02-21': 'Mùng 5 Tết Bính Ngọ',
  '2026-02-22': 'Mùng 6 Tết Bính Ngọ',
  '2026-04-26': 'Giỗ Tổ Hùng Vương (10/3 ÂL)',

  // 2027
  '2027-02-05': '29 Tết Nguyên Đán',
  '2027-02-06': 'Mùng 1 Tết Đinh Mùi',
  '2027-02-07': 'Mùng 2 Tết Đinh Mùi',
  '2027-02-08': 'Mùng 3 Tết Đinh Mùi',
  '2027-02-09': 'Mùng 4 Tết Đinh Mùi',
  '2027-02-10': 'Mùng 5 Tết Đinh Mùi',
  '2027-04-16': 'Giỗ Tổ Hùng Vương (10/3 ÂL)',
};

/**
 * Kiểm tra xem ngày cụ thể có phải ngày lễ Việt Nam hay không
 */
export function checkVietnamHoliday(date: Date): { isHoliday: boolean; holidayName?: string } {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  // 1. Kiểm tra ngày lễ âm lịch theo năm
  if (SPECIFIC_YEAR_HOLIDAYS[dateStr]) {
    return { isHoliday: true, holidayName: SPECIFIC_YEAR_HOLIDAYS[dateStr] };
  }

  // 2. Kiểm tra ngày lễ dương lịch cố định
  const fixed = FIXED_SOLAR_HOLIDAYS.find(h => h.month === month && h.day === day);
  if (fixed) {
    return { isHoliday: true, holidayName: fixed.name };
  }

  return { isHoliday: false };
}

export const VIETNAMESE_DAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

/**
 * Tính giá cho 1 đêm cụ thể dựa vào DynamicPriceRule:
 * - Ngày thường (T2 - T6): weekdayPrice
 * - Cuối tuần (T7, CN): weekendPrice
 * - Ngày lễ rơi vào Thứ 7/CN: weekendPrice * (1 + holidaySurchargePercent / 100)
 * - Ngày lễ rơi vào Ngày thường: weekdayPrice * (1 + holidaySurchargePercent / 100)
 */
export function calculateNightPrice(
  date: Date,
  rule?: DynamicPriceRule | null,
  fallbackBasePrice: number = 500000
): NightPriceDetail {
  const dayOfWeek = date.getDay(); // 0: Sunday, 6: Saturday
  const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);
  const holiday = checkVietnamHoliday(date);
  const isHoliday = holiday.isHoliday;

  const weekdayPrice = (rule && rule.weekdayPrice) ? Number(rule.weekdayPrice) : fallbackBasePrice;
  const weekendPrice = (rule && rule.weekendPrice) ? Number(rule.weekendPrice) : Math.round(weekdayPrice * 1.2);
  const surchargePercent = (rule && rule.holidaySurchargePercent !== undefined && rule.holidaySurchargePercent !== null) 
    ? Number(rule.holidaySurchargePercent) 
    : 15;

  let basePrice = 0;
  let finalPrice = 0;
  let appliedSurcharge = 0;

  if (isHoliday) {
    basePrice = isWeekend ? weekendPrice : weekdayPrice;
    appliedSurcharge = surchargePercent;
    finalPrice = Math.round(basePrice * (1 + surchargePercent / 100));
  } else if (isWeekend) {
    basePrice = weekendPrice;
    finalPrice = weekendPrice;
  } else {
    basePrice = weekdayPrice;
    finalPrice = weekdayPrice;
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return {
    date: new Date(date),
    dateStr: `${year}-${month}-${day}`,
    dayOfWeek,
    dayName: VIETNAMESE_DAYS[dayOfWeek],
    isWeekend,
    isHoliday,
    holidayName: holiday.holidayName,
    basePrice,
    surchargePercent: appliedSurcharge,
    finalPrice
  };
}

/**
 * Tính toán toàn diện bảng giá lưu trú cho khoảng thời gian nhận - trả phòng:
 * Phân tách từng đêm thực tế, kiểm tra ngày thường/cuối tuần/lễ và áp dụng Voucher
 */
export function calculateStayPricing(
  startDateInput: Date | string,
  endDateOrNights: Date | string | number,
  rule?: DynamicPriceRule | null,
  fallbackBasePrice: number = 500000,
  voucher?: PromotionVoucher | null
): StayPricingBreakdown {
  const startDate = typeof startDateInput === 'string' ? new Date(startDateInput) : new Date(startDateInput.getTime());
  
  let nights = 1;
  let endDate: Date;

  if (typeof endDateOrNights === 'number') {
    nights = Math.max(1, Math.floor(endDateOrNights));
    endDate = new Date(startDate.getTime() + nights * 86400000);
  } else {
    const end = typeof endDateOrNights === 'string' ? new Date(endDateOrNights) : new Date(endDateOrNights.getTime());
    const diffMs = end.getTime() - startDate.getTime();
    nights = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)));
    endDate = end;
  }

  const nightlyDetails: NightPriceDetail[] = [];
  let totalStayPrice = 0;
  let weekendNightsCount = 0;
  let holidayNightsCount = 0;

  for (let i = 0; i < nights; i++) {
    const currentNightDate = new Date(startDate.getTime() + i * 86400000);
    const detail = calculateNightPrice(currentNightDate, rule, fallbackBasePrice);
    nightlyDetails.push(detail);

    totalStayPrice += detail.finalPrice;
    if (detail.isWeekend) weekendNightsCount++;
    if (detail.isHoliday) holidayNightsCount++;
  }

  // Áp dụng Voucher
  let discountAmount = 0;
  if (voucher && voucher.status === 'ACTIVE' && voucher.discountPercent > 0) {
    const minVal = voucher.minBookingValue || 0;
    if (totalStayPrice >= minVal) {
      const calculatedDiscount = Math.round((totalStayPrice * voucher.discountPercent) / 100);
      discountAmount = voucher.maxDiscount ? Math.min(calculatedDiscount, voucher.maxDiscount) : calculatedDiscount;
    }
  }

  const finalAmount = Math.max(0, totalStayPrice - discountAmount);

  return {
    checkInDate: startDate.toISOString(),
    checkOutDate: endDate.toISOString(),
    nightsCount: nights,
    nightlyDetails,
    totalStayPrice,
    weekendNightsCount,
    holidayNightsCount,
    appliedVoucher: voucher,
    discountAmount,
    finalAmount
  };
}
