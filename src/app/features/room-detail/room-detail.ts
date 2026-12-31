import { Component, OnInit, signal, computed, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { HttpClient } from "@angular/common/http";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { AuthService } from "../../core/services/auth.service";
import { VipLoyaltyService } from "../../core/services/vip-loyalty.service";
import { ToastService } from "../../core/services/toast.service";
import { WishlistService } from "../../core/services/wishlist.service";
import { SearchStateService } from "../../core/services/search-state.service";
import { AiConciergeWidgetComponent } from "../../shared/components/ai-concierge-widget/ai-concierge-widget.component";
import { PhotoGalleryModalComponent } from "../../shared/components/photo-gallery-modal/photo-gallery-modal.component";
import { environment } from '../../../environments/environment';

export interface Room {
  id: number;
  propertyId: number;
  roomNumber: string;
  floor: number;
  roomType: string;
  status: "AVAILABLE" | "OCCUPIED" | "BOOKED" | "CLEANING" | "MAINTENANCE";
  basePrice: number;
  electricityRate: number;
  waterRate: number;
  amenities: string;
  imageUrl?: string;
  galleryImages?: string;
  videoUrl?: string;
  description?: string;
  areaSquareMeter?: number;
  maxOccupants?: number;
  bedType?: string;
  viewType?: string;
}

export interface Property {
  id: number;
  name: string;
  propertyType: "HOTEL" | "HOMESTAY" | "RENTAL_HOUSE" | "RESTAURANT";
  address: string;
  city: string;
  phone: string;
  totalRooms: number;
  checkInTime?: string;
  checkOutTime?: string;
}

export interface VoucherPromo {
  code: string;
  title: string;
  discountPercent: number;
  maxDiscount: number;
  minBookingValue: number;
  description: string;
  stackableWithVip?: boolean;
}

@Component({
  selector: "app-room-detail",
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AiConciergeWidgetComponent, PhotoGalleryModalComponent],
  templateUrl: "./room-detail.html",
  styleUrls: ["./room-detail.css"]
})
export class RoomDetailComponent implements OnInit {
  public readonly http = inject(HttpClient);
  public readonly route = inject(ActivatedRoute);
  public readonly router = inject(Router);
  public readonly authService = inject(AuthService);
  public readonly vipService = inject(VipLoyaltyService);
  public readonly toastService = inject(ToastService);
  public readonly wishlistService = inject(WishlistService);
  public readonly searchState = inject(SearchStateService);

  private apiBaseUrl = environment.apiUrl + "/stay-manager";

  roomId = signal<number>(0);
  listingId = signal<number | null>(null);
  roomTypeId = signal<number | null>(null);
  room = signal<Room | null>(null);
  property = signal<Property | null>(null);
  isLoading = signal<boolean>(true);
  isFavorite = signal<boolean>(false);

  // Real-time Date Availability State (RoomType level)
  isCheckingAvailability = signal<boolean>(false);
  availableRoomsCount = signal<number>(1);
  totalRoomsCount = signal<number>(1);
  isRoomTypeAvailable = computed(() => this.availableRoomsCount() > 0);
  readonly todayStr = new Date().toISOString().split('T')[0];

  // Reactive date signals so nightsCount & totalPayable update immediately
  checkInDateSignal = signal<string>(new Date().toISOString().substring(0, 10));
  checkOutDateSignal = signal<string>(new Date(Date.now() + 86400000).toISOString().substring(0, 10));

  // Media showcase state (Video Priority vs Photo Gallery)
  activeMediaTab = signal<"VIDEO" | "PHOTOS">("PHOTOS");
  selectedPhotoIndex = signal<number>(0);
  isLightboxOpen = signal<boolean>(false);
  lightboxMode = signal<"GRID" | "VIEWER">("GRID");

  // Booking Form State
  bookingForm = {
    guestName: "",
    phone: "",
    email: "",
    identityCard: "",
    checkInDate: new Date().toISOString().substring(0, 10),
    checkOutDate: new Date(Date.now() + 86400000).toISOString().substring(0, 10),
    checkInTime: "14:00",
    checkOutTime: "12:00",
    guestsCount: 2,
    notes: "",
    paymentMethod: 'VNPAY' as 'VNPAY' | 'MOMO' | 'BANK_TRANSFER' | 'CREDIT_CARD',
    needsInvoice: false,
    companyName: "",
    taxCode: "",
    companyAddress: "",
    invoiceEmail: ""
  };

  // Property Check-in / Check-out & Auto-Job Policy (loaded from backend)
  propertyAutomationPolicy = signal<{
    defaultCheckInTime: string;
    defaultCheckOutTime: string;
    autoCancelNoShowEnabled: boolean;
    lateCheckInGraceMinutes: number;
    autoCheckoutEnabled: boolean;
    lateCheckOutGraceMinutes: number;
  } | null>(null);

  // Tax & Surcharge configuration (Read-only, controlled by Platform Admin Settings)
  taxRate = signal<number>(8); // Synced live from /stay-manager/public/tax-policy
  serviceFeePercent = signal<number>(0); // 0% (Free promotional service)
  vatInclusive = signal<boolean>(true); // Synced from listing/room-type setting
  originalNightPrice = signal<number>(0); // Giá gốc niêm yết (otaPrice trước giảm giá sàn)
  listingDiscountPercent = signal<number>(0); // % giảm giá trực tiếp trên sàn OTA

  // Voucher Promotion State
  voucherInput = signal<string>('');
  appliedVoucher = signal<VoucherPromo | null>(null);
  voucherError = signal<string>('');

  availableVouchers: VoucherPromo[] = [
    {
      code: 'SUMMER20',
      title: 'Đại Tiệc Mùa Hè 2026',
      discountPercent: 20,
      maxDiscount: 500000,
      minBookingValue: 1000000,
      description: 'Giảm 20% (tối đa 500k) cho đơn từ 1.000.000đ'
    },
    {
      code: 'SMARTSTAY10',
      title: 'Khách Hàng Mới SmartStay',
      discountPercent: 10,
      maxDiscount: 300000,
      minBookingValue: 500000,
      description: 'Giảm 10% (tối đa 300k) cho mọi đơn phòng'
    },
    {
      code: 'VIPWEEKEND',
      title: 'Kỳ Nghỉ Cuối Tuần VIP',
      discountPercent: 15,
      maxDiscount: 400000,
      minBookingValue: 800000,
      description: 'Giảm 15% (tối đa 400k) áp dụng đặt phòng'
    }
  ];

  // Payment Confirmation & Success Modal
  isPaymentModalOpen = signal<boolean>(false);
  isSuccessModalOpen = signal<boolean>(false);
  isSubmitting = signal<boolean>(false);
  confirmedBookingInfo = signal<any | null>(null);

  reviews = signal([
    { name: "Nguyễn Hoàng An", rating: 5, date: "10/08/2026", comment: "Phòng cực kỳ sạch sẽ, view đẹp tuyệt vời, dịch vụ đón tiếp thân thiện và chu đáo!" },
    { name: "Trần Thu Hà", rating: 5, date: "04/08/2026", comment: "Vị trí ngay trung tâm, máy lạnh mát rượi, bồn tắm thư giãn rất thích. Sẽ quay lại lần sau." },
    { name: "Lê Quốc Bảo", rating: 4.9, date: "28/07/2026", comment: "Xác nhận đặt phòng nhanh chóng, minh bạch hóa đơn rõ ràng, chủ nhà hỗ trợ check-in rất nhiệt tình." }
  ]);

  // Gallery Photos parsed from Room
  galleryPhotos = computed<{ name: string; url: string }[]>(() => {
    const r = this.room();
    if (!r) return [];

    let list: { name: string; url: string }[] = [];
    if (r.galleryImages && r.galleryImages.trim().length > 0) {
      try {
        const parsed = JSON.parse(r.galleryImages);
        if (Array.isArray(parsed) && parsed.length > 0) {
          list = parsed;
        }
      } catch {
        const parts = r.galleryImages.split(",");
        list = parts.filter(p => p.trim()).map((p, idx) => ({ name: `Ảnh #${idx + 1}`, url: p.trim() }));
      }
    }

    if (list.length === 0 && r.imageUrl) {
      list = [{ name: "Ảnh bìa đại diện", url: r.imageUrl }];
    }

    if (list.length === 0) {
      // High-res luxury fallback photos
      list = [
        { name: "Không gian phòng nghỉ", url: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=85" },
        { name: "Giường ngủ êm ái cao cấp", url: "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=85" },
        { name: "Khu vực sinh hoạt & ban công view", url: "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=85" },
        { name: "Phòng tắm & tiện nghi cao cấp", url: "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1200&q=85" }
      ];
    }
    return list;
  });

  selectedPhoto = computed<{ name: string; url: string } | null>(() => {
    const list = this.galleryPhotos();
    const idx = this.selectedPhotoIndex();
    if (list.length === 0) return null;
    return list[idx] || list[0];
  });

  amenitiesList = computed<{ name: string; icon: string }[]>(() => {
    const r = this.room();
    if (!r || !r.amenities) {
      return [
        { name: "Wifi 5G Tốc Độ Cao", icon: "fa-wifi" },
        { name: "Điều Hòa Inverter 2 Chiều", icon: "fa-snowflake" },
        { name: "Smart TV 55 Inch 4K", icon: "fa-tv" },
        { name: "Tủ Lạnh Minibar & Trà/Cà Phê", icon: "fa-cocktail" },
        { name: "Bồn Tắm Nằm Thư Giãn", icon: "fa-bath" },
        { name: "Ban Công View Thoáng Đãng", icon: "fa-mountain-sun" },
        { name: "Khóa Cửa Vân Tay Thông Minh", icon: "fa-key" },
        { name: "Máy Sấy Tóc & Đồ Vệ Sinh Cá Nhân", icon: "fa-pump-soap" }
      ];
    }
    return r.amenities.split(",").map(s => s.trim()).filter(s => s.length > 0).map(name => ({
      name,
      icon: this.getAmenityIcon(name)
    }));
  });

  // Calculate nights count reactively from date signals
  nightsCount = computed(() => {
    const start = new Date(this.checkInDateSignal()).getTime();
    const end = new Date(this.checkOutDateSignal()).getTime();
    const diff = Math.ceil((end - start) / (1000 * 3600 * 24));
    return diff > 0 ? diff : 1;
  });

  // Direct OTA discount vs Voucher are MUTUALLY EXCLUSIVE:
  // - When a voucher is applied -> compute from ORIGINAL price (direct OTA discount is suspended).
  // - When no voucher is applied -> apply direct OTA discounted price.
  hasOtaDiscount = computed(() => {
    const r = this.room();
    return !!r && this.originalNightPrice() > r.basePrice;
  });

  isDirectOtaDiscountActive = computed(() => {
    return this.hasOtaDiscount() && !this.appliedVoucher();
  });

  originalRoomSubtotal = computed(() => {
    const r = this.room();
    if (!r) return 0;
    const orig = this.originalNightPrice() > r.basePrice ? this.originalNightPrice() : r.basePrice;
    return orig * this.nightsCount();
  });

  // Base subtotal used for calculating discounts, tax & final total:
  // - Voucher active -> Original price x nights (direct OTA discount disabled)
  // - No voucher -> Direct OTA selling price x nights
  roomSubtotal = computed(() => {
    const r = this.room();
    if (!r) return 0;
    if (this.appliedVoucher() && this.hasOtaDiscount()) {
      return this.originalRoomSubtotal();
    }
    return r.basePrice * this.nightsCount();
  });

  rawOtaDirectSavings = computed(() => {
    const r = this.room();
    if (!r || !this.hasOtaDiscount()) return 0;
    return Math.max(0, this.originalRoomSubtotal() - r.basePrice * this.nightsCount());
  });

  otaDirectSavings = computed(() => {
    return this.isDirectOtaDiscountActive() ? this.rawOtaDirectSavings() : 0;
  });

  effectiveOtaDiscountPercent = computed(() => {
    if (this.listingDiscountPercent() > 0) return this.listingDiscountPercent();
    const orig = this.originalRoomSubtotal();
    if (!orig) return 0;
    return Math.round((this.rawOtaDirectSavings() / orig) * 100);
  });

  totalAllSavings = computed(() => {
    return this.otaDirectSavings() + this.vipMemberDiscount() + this.voucherDiscount();
  });

  isVoucherLessThanDirectOta = computed(() => {
    return !!this.appliedVoucher() && this.hasOtaDiscount() && this.voucherDiscount() < this.rawOtaDirectSavings();
  });

  // Service fee (0 or based on percent)
  serviceFeeAmount = computed(() => {
    return Math.round(this.roomSubtotal() * this.serviceFeePercent() / 100);
  });

  // Tax calculation (Authoritative VAT inclusive vs exclusive, computed AFTER discounts):
  // - vatInclusive = true (Host already included VAT in room price): back-out VAT = netBase * r / (100 + r)
  // - vatInclusive = false (Host excluded VAT from room price): add VAT = netBase * r / 100 to customer bill
  taxAmount = computed(() => {
    const totalDiscount = this.pricingSummary().totalDiscount;
    const netBase = Math.max(0, this.roomSubtotal() + this.serviceFeeAmount() - totalDiscount);
    const rate = this.taxRate();
    if (rate <= 0 || netBase <= 0) return 0;
    if (this.vatInclusive()) {
      return Math.round((netBase * rate) / (100 + rate));
    }
    return Math.round((netBase * rate) / 100);
  });

  // Authoritative 3-rule VIP + Voucher Pricing Preview (matches backend StayManagerService exactly):
  // 1) Tier VIP Cap (maxDiscountPerBookingVnd) + Monthly VIP Quota (monthlyVipUsedCount < limit)
  // 2) Voucher stackableWithVip ? Waterfall (compound) : Best-Discount-Wins (MAX)
  // 3) Global Max Discount Cap <= globalMaxDiscountPercent (default 30%) of roomSubtotal
  pricingSummary = computed(() => {
    const subtotal = this.roomSubtotal();
    const vipPct = this.vipService.autoDiscountPercent();
    const vipCap = this.vipService.maxDiscountPerBookingVnd();
    const vipLimit = this.vipService.monthlyVipDiscountLimit();
    const vipUsed = this.vipService.monthlyVipUsedCount();
    const globalMaxPct = this.vipService.globalMaxDiscountPercent() || 30;
    const quotaOk = this.vipService.hasRemainingMonthlyVipQuota();

    let rawVip = 0;
    if (quotaOk && subtotal > 0) {
      const pctAmt = Math.round((subtotal * vipPct) / 100);
      rawVip = vipCap > 0 ? Math.min(pctAmt, vipCap) : pctAmt;
    }

    const v = this.appliedVoucher();
    let vipDiscount = 0;
    let voucherDiscount = 0;
    let ruleHint = '';

    if (!v || subtotal < v.minBookingValue) {
      vipDiscount = rawVip;
      if (vipPct > 0 && !quotaOk && vipLimit > 0) {
        ruleHint = `Bạn đã dùng hết ${vipUsed}/${vipLimit} lượt giảm VIP trong tháng này.`;
      } else if (vipDiscount > 0 && vipCap > 0 && Math.round((subtotal * vipPct) / 100) > vipCap) {
        ruleHint = `Giảm VIP áp dụng tối đa ${vipCap.toLocaleString()}đ/đơn.`;
      }
    } else {
      const stackable = v.stackableWithVip !== undefined ? Boolean(v.stackableWithVip) : (v.discountPercent < 20);
      const calcVoucher = (base: number) => {
        const raw = Math.round((base * v.discountPercent) / 100);
        return v.maxDiscount > 0 ? Math.min(raw, v.maxDiscount) : raw;
      };

      if (!stackable) {
        const standaloneVoucher = calcVoucher(subtotal);
        if (standaloneVoucher >= rawVip) {
          vipDiscount = 0;
          voucherDiscount = standaloneVoucher;
          ruleHint = rawVip > 0
            ? `Mã ${v.code} không cộng dồn VIP — tự động chọn mức giảm cao hơn (${standaloneVoucher.toLocaleString()}đ).`
            : '';
        } else {
          vipDiscount = rawVip;
          voucherDiscount = 0;
          ruleHint = `Ưu đãi VIP (${rawVip.toLocaleString()}đ) lợi hơn mã ${v.code} (không cộng dồn) — tự động ưu tiên VIP.`;
        }
      } else {
        vipDiscount = rawVip;
        const baseForVoucher = Math.max(0, subtotal - vipDiscount);
        voucherDiscount = calcVoucher(baseForVoucher);
        if (vipDiscount > 0 && voucherDiscount > 0) {
          ruleHint = `Áp dụng cộng dồn nối tiếp: trừ VIP trước, tính mã ${v.code} trên giá còn lại.`;
        }
      }
    }

    // Global Cap (<= globalMaxPct% of original roomSubtotal)
    const globalCap = Math.round((subtotal * globalMaxPct) / 100);
    const combined = vipDiscount + voucherDiscount;
    if (combined > globalCap && globalCap >= 0) {
      const excess = combined - globalCap;
      if (voucherDiscount >= excess) {
        voucherDiscount -= excess;
      } else {
        const rem = excess - voucherDiscount;
        voucherDiscount = 0;
        vipDiscount = Math.max(0, vipDiscount - rem);
      }
      ruleHint = `Tổng ưu đãi được giới hạn theo trần tối đa ${globalMaxPct}% giá phòng gốc.`;
    }

    return {
      vipDiscount,
      voucherDiscount,
      totalDiscount: vipDiscount + voucherDiscount,
      ruleHint,
      quotaOk,
      vipLimit,
      vipUsed
    };
  });

  vipMemberDiscount = computed(() => this.pricingSummary().vipDiscount);
  voucherDiscount = computed(() => this.pricingSummary().voucherDiscount);
  vipPricingRuleHint = computed(() => this.pricingSummary().ruleHint);

  // Total Payable (Room + Service Fee - Discounts, plus VAT ONLY when Host set vatInclusive = false)
  totalPayable = computed(() => {
    const totalDiscount = this.pricingSummary().totalDiscount;
    const netBase = Math.max(0, this.roomSubtotal() + this.serviceFeeAmount() - totalDiscount);
    if (this.vatInclusive()) {
      return netBase;
    }
    return netBase + this.taxAmount();
  });

  // Deposit Payable (30% of total)
  depositPayable = computed(() => {
    return Math.round(this.totalPayable() * 0.3);
  });

  // Remaining Balance Payable at Check-in (70%)
  remainingPayable = computed(() => {
    return this.totalPayable() - this.depositPayable();
  });

  ngOnInit(): void {
    const currentUser = this.authService.currentUserSignal();
    if (currentUser) {
      this.vipService.loadMyProfile().subscribe();
      this.vipService.loadMonthlyVipUsage().subscribe();
      this.bookingForm.guestName = `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() || currentUser.username;
      this.bookingForm.phone = currentUser.phoneNumber || '';
      this.bookingForm.email = currentUser.email || '';
      this.bookingForm.identityCard = currentUser.identityCard || '';
    }

    try {
      const pendingCode = sessionStorage.getItem('smartstay_pending_voucher_code');
      if (pendingCode) {
        this.voucherInput.set(pendingCode);
        sessionStorage.removeItem('smartstay_pending_voucher_code');
      }
    } catch {}

    // Inherit selected date range & guests from storefront search queryParams
    const qp = this.route.snapshot.queryParamMap;
    const qpCheckIn = qp.get('checkIn');
    const qpCheckOut = qp.get('checkOut');
    const qpGuests = qp.get('guests');
    const qpRoomTypeId = qp.get('roomTypeId');
    if (qpCheckIn) {
      this.bookingForm.checkInDate = qpCheckIn;
      this.checkInDateSignal.set(qpCheckIn);
    }
    if (qpCheckOut && (!qpCheckIn || qpCheckOut > qpCheckIn)) {
      this.bookingForm.checkOutDate = qpCheckOut;
      this.checkOutDateSignal.set(qpCheckOut);
    } else if (qpCheckIn) {
      const nextDay = new Date(qpCheckIn);
      nextDay.setDate(nextDay.getDate() + 1);
      const nextStr = nextDay.toISOString().split('T')[0];
      this.bookingForm.checkOutDate = nextStr;
      this.checkOutDateSignal.set(nextStr);
    }
    if (qpGuests && +qpGuests > 0) {
      this.bookingForm.guestsCount = +qpGuests;
    }
    if (qpRoomTypeId && +qpRoomTypeId > 0) {
      this.roomTypeId.set(+qpRoomTypeId);
    }

    this.loadPlatformTaxPolicy();
    this.route.paramMap.subscribe(pm => {
      const idParam = pm.get("id");
      if (!idParam) return;
      const parsedId = +idParam;
      const curQp = this.route.snapshot.queryParamMap;
      const qProp = curQp.get('propertyId');
      const qRt = curQp.get('roomTypeId');
      const nextPropId = qProp && +qProp > 0 ? +qProp : null;
      const nextRtId = qRt && +qRt > 0 ? +qRt : null;

      this.isLoading.set(true);
      this.selectedPhotoIndex.set(0);
      this.appliedVoucher.set(null);
      this.voucherError.set('');
      this.roomId.set(parsedId);
      this.listingId.set(parsedId);
      if (nextRtId) this.roomTypeId.set(nextRtId);
      this.isFavorite.set(this.wishlistService.isWishlisted(parsedId));
      this.restoreReviewDraft(parsedId);
      this.fetchRoomDetail(parsedId, nextPropId, nextRtId);
    });
  }

  private restoreReviewDraft(listingId: number): void {
    try {
      const raw = sessionStorage.getItem(`smartstay_review_draft_${listingId}`);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (draft?.comment) this.newReviewComment = String(draft.comment);
      if (draft?.rating >= 1 && draft?.rating <= 5) this.newReviewRating.set(Number(draft.rating));
      sessionStorage.removeItem(`smartstay_review_draft_${listingId}`);
    } catch {}
  }

  onBookingCheckInChange(val: string): void {
    this.bookingForm.checkInDate = val;
    this.checkInDateSignal.set(val);
    if (val && (!this.bookingForm.checkOutDate || this.bookingForm.checkOutDate <= val)) {
      const next = new Date(val);
      next.setDate(next.getDate() + 1);
      const nextStr = next.toISOString().split('T')[0];
      this.bookingForm.checkOutDate = nextStr;
      this.checkOutDateSignal.set(nextStr);
    }
    this.checkLiveAvailability();
  }

  onBookingCheckOutChange(val: string): void {
    if (this.bookingForm.checkInDate && val <= this.bookingForm.checkInDate) {
      this.toastService.warning('Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm!');
      const next = new Date(this.bookingForm.checkInDate);
      next.setDate(next.getDate() + 1);
      const nextStr = next.toISOString().split('T')[0];
      this.bookingForm.checkOutDate = nextStr;
      this.checkOutDateSignal.set(nextStr);
    } else {
      this.bookingForm.checkOutDate = val;
      this.checkOutDateSignal.set(val);
    }
    this.checkLiveAvailability();
  }

  checkLiveAvailability(): void {
    const checkIn = this.checkInDateSignal();
    const checkOut = this.checkOutDateSignal();
    if (!checkIn || !checkOut) return;

    const params: string[] = [
      `checkIn=${encodeURIComponent(checkIn)}`,
      `checkOut=${encodeURIComponent(checkOut)}`
    ];
    if (this.listingId()) params.push(`listingId=${this.listingId()}`);
    if (this.roomTypeId()) params.push(`roomTypeId=${this.roomTypeId()}`);
    if (this.room()?.propertyId) params.push(`propertyId=${this.room()!.propertyId}`);

    this.isCheckingAvailability.set(true);
    this.http.get<any>(`${this.apiBaseUrl}/availability/check?${params.join('&')}`).subscribe({
      next: res => {
        this.availableRoomsCount.set(Number(res?.availableRoomsCount ?? 0));
        this.totalRoomsCount.set(Number(res?.totalRoomsCount ?? 0));
        if (res?.roomTypeId && !this.roomTypeId()) {
          this.roomTypeId.set(Number(res.roomTypeId));
        }
        this.isCheckingAvailability.set(false);
      },
      error: () => {
        this.isCheckingAvailability.set(false);
      }
    });
  }

  getAmenityIcon(name: string): string {
    const n = name.toLowerCase();
    if (n.includes("wifi") || n.includes("mạng")) return "fa-wifi";
    if (n.includes("điều hòa") || n.includes("máy lạnh") || n.includes("ac")) return "fa-snowflake";
    if (n.includes("tv") || n.includes("tivi") || n.includes("netflix")) return "fa-tv";
    if (n.includes("bồn tắm") || n.includes("tắm") || n.includes("nóng lạnh")) return "fa-bath";
    if (n.includes("tủ lạnh") || n.includes("minibar")) return "fa-cocktail";
    if (n.includes("ban công") || n.includes("view") || n.includes("cửa sổ")) return "fa-mountain-sun";
    if (n.includes("khóa") || n.includes("vân tay") || n.includes("an toàn")) return "fa-key";
    if (n.includes("bếp") || n.includes("nấu")) return "fa-utensils";
    if (n.includes("giặt") || n.includes("sấy")) return "fa-shirt";
    if (n.includes("xe") || n.includes("đỗ")) return "fa-car";
    return "fa-circle-check";
  }

  selectPhoto(index: number): void {
    this.selectedPhotoIndex.set(index);
    this.activeMediaTab.set("PHOTOS");
  }

  switchToVideo(): void {
    this.activeMediaTab.set("VIDEO");
  }

  openLightbox(mode: "GRID" | "VIEWER" = "VIEWER"): void {
    this.lightboxMode.set(mode);
    this.isLightboxOpen.set(true);
  }

  closeLightbox(): void {
    this.isLightboxOpen.set(false);
  }

  prevPhoto(): void {
    const total = this.galleryPhotos().length;
    if (total === 0) return;
    this.selectedPhotoIndex.update(idx => (idx - 1 + total) % total);
  }

  nextPhoto(): void {
    const total = this.galleryPhotos().length;
    if (total === 0) return;
    this.selectedPhotoIndex.update(idx => (idx + 1) % total);
  }

  toggleFav(): void {
    const added = this.wishlistService.toggle(this.roomId());
    this.isFavorite.set(added);
    if (added) {
      this.toastService.success("❤️ Đã lưu phòng vào danh sách yêu thích!");
    } else {
      this.toastService.info("Đã xóa khỏi danh sách yêu thích");
    }
  }

  copyRoomLink(): void {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
    }
    this.toastService.info('Đã sao chép liên kết phòng vào bộ nhớ tạm!');
  }

  goBackToSearch(): void {
    const savedUrl = this.searchState.getLastSearchUrl();
    if (savedUrl) {
      this.searchState.markRestoreNextVisit();
      this.router.navigateByUrl(savedUrl);
      return;
    }
    const city = this.property()?.city || null;
    this.router.navigate(['/search'], {
      queryParams: {
        city,
        checkIn: this.checkInDateSignal(),
        checkOut: this.checkOutDateSignal(),
        guests: this.bookingForm.guestsCount
      }
    });
  }

  applyVoucher(voucherCode?: string): void {
    const code = (voucherCode || this.voucherInput()).trim().toUpperCase();
    if (!code) {
      this.voucherError.set('Vui lòng nhập mã khuyến mãi!');
      return;
    }

    // Validate live against PostgreSQL promotion_vouchers using ORIGINAL room subtotal
    // (because applying a voucher replaces any direct OTA discount and applies on original price)
    const validationBase = this.hasOtaDiscount() ? this.originalRoomSubtotal() : this.roomSubtotal();
    this.http.post<any>(`${this.apiBaseUrl}/vouchers/validate`, {
      code,
      bookingAmount: validationBase,
      propertyId: this.property()?.id || this.room()?.propertyId || null,
      city: this.property()?.city || null,
      featureType: 'ROOM_BOOKING',
      userVipTier: this.vipService.vipTier()
    }).subscribe({
      next: res => {
        if (res?.valid && res?.voucher) {
          const v = res.voucher;
          const promo: VoucherPromo = {
            code: v.code,
            title: v.campaignName || v.appliedTargetDisplay || `Mã giảm giá ${v.code}`,
            discountPercent: Number(v.discountPercent || 0),
            maxDiscount: Number(v.maxDiscount || 0),
            minBookingValue: Number(v.minBookingValue || 0),
            stackableWithVip: res.stackableWithVip !== undefined ? Boolean(res.stackableWithVip) : (v.stackableWithVip !== undefined ? Boolean(v.stackableWithVip) : Number(v.discountPercent || 0) < 20),
            description: `${v.appliedTargetDisplay || 'Toàn sàn'} · Giảm ${v.discountPercent}% (tối đa ${Number(v.maxDiscount || 0).toLocaleString()}đ)`
          };
          this.appliedVoucher.set(promo);
          this.voucherInput.set(promo.code);
          this.voucherError.set('');
          if (this.hasOtaDiscount()) {
            this.toastService.success(`Đã áp dụng mã "${promo.code}" trên giá gốc (thay thế ưu đãi trực tiếp -${this.effectiveOtaDiscountPercent()}%).`);
          } else {
            this.toastService.success(res.message || `Đã áp dụng mã "${promo.code}"!`);
          }
        } else {
          this.voucherError.set(res?.message || `Mã voucher "${code}" không hợp lệ!`);
          this.appliedVoucher.set(null);
        }
      },
      error: err => {
        // Graceful fallback if error returned from backend validation
        const msg = err?.error?.message;
        if (msg) {
          this.voucherError.set(msg);
          this.appliedVoucher.set(null);
          return;
        }
        const found = this.availableVouchers.find(v => v.code.toUpperCase() === code);
        if (!found) {
          this.voucherError.set(`Mã voucher "${code}" không hợp lệ hoặc đã hết hạn!`);
          this.appliedVoucher.set(null);
          return;
        }
        if (this.roomSubtotal() < found.minBookingValue) {
          this.voucherError.set(`Mã này yêu cầu giá trị phòng tối thiểu ${found.minBookingValue.toLocaleString()}đ!`);
          this.appliedVoucher.set(null);
          return;
        }
        this.appliedVoucher.set(found);
        this.voucherInput.set(found.code);
        this.voucherError.set('');
        this.toastService.success(`🎉 Đã áp dụng mã "${found.code}" - Giảm ngay ${this.voucherDiscount().toLocaleString()}đ!`);
      }
    });
  }

  loadPublicVouchers(propId?: number): void {
    const params: string[] = ['featureType=ROOM_BOOKING'];
    if (propId) params.push(`propertyId=${propId}`);
    const city = this.property()?.city;
    if (city) params.push(`city=${encodeURIComponent(city)}`);
    this.http.get<any[]>(`${this.apiBaseUrl}/vouchers/public?${params.join('&')}`).subscribe({
      next: rows => {
        if (Array.isArray(rows)) {
          this.availableVouchers = rows.map(v => ({
            code: v.code,
            title: v.campaignName || v.appliedTargetDisplay || `Khuyến mãi ${v.code}`,
            discountPercent: Number(v.discountPercent || 0),
            maxDiscount: Number(v.maxDiscount || 0),
            minBookingValue: Number(v.minBookingValue || 0),
            stackableWithVip: v.stackableWithVip !== undefined && v.stackableWithVip !== null ? Boolean(v.stackableWithVip) : (v.targetFeature === 'VIP_LOYALTY' || (v.targetFeature !== 'FLASH_DEAL' && Number(v.discountPercent || 0) < 20)),
            description: `${v.appliedTargetDisplay || 'Toàn quốc'} · Giảm ${v.discountPercent}% (tối đa ${Number(v.maxDiscount || 0).toLocaleString()}đ)`
          }));
        }
      },
      error: () => {}
    });
  }

  removeVoucher(): void {
    this.appliedVoucher.set(null);
    this.voucherInput.set('');
    this.voucherError.set('');
    this.toastService.info('Đã hủy áp dụng mã giảm giá');
  }

  private loadPlatformTaxPolicy(): void {
    this.http.get<{ vatTaxRate?: number }>(`${this.apiBaseUrl}/public/tax-policy`).subscribe({
      next: (res) => {
        if (res && res.vatTaxRate !== undefined && res.vatTaxRate !== null) {
          this.taxRate.set(Number(res.vatTaxRate));
        }
      },
      error: () => {}
    });
  }

  fetchRoomDetail(id: number, expectedPropertyId: number | null = null, expectedRoomTypeId: number | null = null): void {
    this.http.get<any[]>(`${this.apiBaseUrl}/marketplace-listings`).subscribe({
      next: (listings) => {
        // Strict lookup priority to prevent listing.id colliding with another hotel's roomTypeId:
        // 1. Exact listing.id + expectedPropertyId (if provided in URL queryParams)
        // 2. Exact listing.id match
        // 3. Fallback: expectedRoomTypeId + expectedPropertyId
        // 4. Legacy fallback: roomTypeId === id (ONLY when no listing has id === id)
        const list = Array.isArray(listings) ? listings : [];
        const foundListing =
          (expectedPropertyId ? list.find(l => Number(l.id) === id && Number(l.propertyId) === expectedPropertyId) : null) ||
          list.find(l => Number(l.id) === id) ||
          (expectedRoomTypeId && expectedPropertyId
            ? list.find(l => Number(l.roomTypeId) === expectedRoomTypeId && Number(l.propertyId) === expectedPropertyId)
            : null) ||
          list.find(l => Number(l.roomTypeId) === id) ||
          null;
        if (foundListing) {
          this.listingId.set(foundListing.id);
          if (foundListing.roomTypeId) {
            this.roomTypeId.set(foundListing.roomTypeId);
          }
          if (foundListing.vatInclusive !== undefined && foundListing.vatInclusive !== null) {
            this.vatInclusive.set(Boolean(foundListing.vatInclusive));
          }
          const finalNight = Number(foundListing.finalOnlinePrice || foundListing.otaPrice || 650000);
          const origNight = Number(foundListing.otaPrice || finalNight);
          this.originalNightPrice.set(origNight >= finalNight ? origNight : finalNight);
          this.listingDiscountPercent.set(Number(foundListing.discountPercent || 0));
          const displayTypeName = foundListing.roomTypeName || foundListing.title || 'Hạng Phòng Cao Cấp';
          const roomObj: Room = {
            id: foundListing.id,
            propertyId: foundListing.propertyId || 1,
            roomNumber: displayTypeName,
            floor: 1,
            roomType: displayTypeName,
            status: 'AVAILABLE',
            basePrice: foundListing.finalOnlinePrice || foundListing.otaPrice || 650000,
            electricityRate: 0,
            waterRate: 0,
            amenities: foundListing.amenities || 'Wifi 5G, Điều hòa 2 chiều, Smart TV 55 inch, Bồn tắm thư giãn, Ban công view thoáng, Tủ lạnh minibar',
            description: foundListing.description || 'Không gian nghỉ ngơi tiện nghi và sang trọng dành cho quý khách. Được trang bị đầy đủ nội thất cao cấp tiêu chuẩn khách sạn, thiết kế tinh tế mang lại cảm giác thư thái tối đa.',
            imageUrl: foundListing.imageUrl,
            galleryImages: foundListing.galleryImages,
            videoUrl: foundListing.videoUrl,
            areaSquareMeter: foundListing.areaSquareMeter || 36,
            maxOccupants: foundListing.maxOccupants || 2,
            bedType: '1 Giường Đôi King Size',
            viewType: 'View Thành Phố & Ban Công Thoáng'
          };
          this.room.set(roomObj);
          if (roomObj.videoUrl && roomObj.videoUrl.trim().length > 0) {
            this.activeMediaTab.set("VIDEO");
          } else {
            this.activeMediaTab.set("PHOTOS");
          }
          this.fetchPropertyDetail(roomObj.propertyId);
          this.checkLiveAvailability();
        } else {
          this.fetchRoomFallback(id);
        }
      },
      error: () => {
        this.fetchRoomFallback(id);
      }
    });
  }

  private fetchRoomFallback(id: number): void {
    this.http.get<Room[]>(`${this.apiBaseUrl}/rooms`).subscribe({
      next: (rooms) => {
        const foundRoom = rooms.find(r => r.id === id);
        if (foundRoom) {
          this.room.set(foundRoom);
          this.originalNightPrice.set(Number(foundRoom.basePrice || 0));
          this.listingDiscountPercent.set(0);
          if (foundRoom.videoUrl && foundRoom.videoUrl.trim().length > 0) {
            this.activeMediaTab.set("VIDEO");
          } else {
            this.activeMediaTab.set("PHOTOS");
          }
          this.fetchPropertyDetail(foundRoom.propertyId);
        } else {
          this.loadDefaultDemoRoom(id);
        }
      },
      error: () => {
        this.loadDefaultDemoRoom(id);
      }
    });
  }

  private loadDefaultDemoRoom(id: number): void {
    const demoRoom: Room = {
      id: id || 101,
      propertyId: 1,
      roomNumber: 'Deluxe Suite 402',
      floor: 4,
      roomType: 'DELUXE_SUITE',
      status: 'AVAILABLE',
      basePrice: 850000,
      electricityRate: 0,
      waterRate: 0,
      amenities: 'Wifi 5G tốc độ cao, Điều hòa 2 chiều Inverter, Smart TV 55 inch 4K, Bồn tắm nằm thư giãn, Ban công view biển, Tủ lạnh minibar, Khóa vân tay an toàn',
      description: 'Phòng Deluxe Suite đẳng cấp với không gian rộng rãi 42m², ban công riêng nhìn trọn khung cảnh lung linh. Tận hưởng giấc ngủ êm ái trên đệm lò xo túi cao cấp và bồn tắm thư giãn sau một ngày dài du lịch.',
      imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=85',
      galleryImages: JSON.stringify([
        { name: 'Phòng khách & Giường ngủ King Size', url: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=85' },
        { name: 'Không gian ấm cúng sang trọng', url: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=85' },
        { name: 'Góc làm việc & ban công ngắm cảnh', url: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=85' },
        { name: 'Phòng tắm tiện nghi đá cẩm thạch', url: 'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1200&q=85' }
      ]),
      areaSquareMeter: 42,
      maxOccupants: 2,
      bedType: '1 Giường Đôi King Size',
      viewType: 'View Toàn Cảnh Thành Phố'
    };
    this.room.set(demoRoom);
    this.activeMediaTab.set('PHOTOS');
    this.fetchPropertyDetail(demoRoom.propertyId);
  }

  // =========================================================================
  // REAL CUSTOMER REVIEWS FROM DB
  // =========================================================================
  propertyReviews = signal<any[]>([]);
  reviewsAvgRating = signal<number>(0);
  reviewsTotalCount = signal<number>(0);
  isSubmittingReview = signal<boolean>(false);
  newReviewRating = signal<number>(5);
  hoverReviewRating = signal<number>(0);
  visibleReviewsCount = signal<number>(4);
  newReviewComment = '';

  reviewMoodLabel(star: number): string {
    switch (star) {
      case 5: return 'Tuyệt vời';
      case 4: return 'Rất hài lòng';
      case 3: return 'Ổn';
      case 2: return 'Chưa hài lòng';
      case 1: return 'Cần cải thiện';
      default: return '';
    }
  }

  showMoreReviews(): void {
    this.visibleReviewsCount.update(c => c + 6);
  }

  loadPropertyReviews(propId: number): void {
    this.http.get<any>(`${this.apiBaseUrl}/reviews/public?propertyId=${propId}`).subscribe({
      next: res => {
        this.propertyReviews.set(res?.reviews || []);
        this.reviewsAvgRating.set(Number(res?.averageRating || 0));
        this.reviewsTotalCount.set(Number(res?.totalCount || 0));
      },
      error: () => {}
    });
  }

  submitPropertyReview(): void {
    if (!this.authService.isLoggedIn()) {
      try {
        sessionStorage.setItem(`smartstay_review_draft_${this.roomId()}`, JSON.stringify({
          comment: this.newReviewComment,
          rating: this.newReviewRating()
        }));
      } catch {}
      this.toastService.warning('Vui lòng đăng nhập để gửi đánh giá về cơ sở này.');
      this.router.navigate(['/auth/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    const comment = this.newReviewComment.trim();
    if (comment.length < 5) {
      this.toastService.warning('Vui lòng nhập nhận xét ít nhất 5 ký tự.');
      return;
    }
    const prop = this.property();
    const user = this.authService.currentUserSignal();
    this.isSubmittingReview.set(true);
    this.http.post<any>(`${this.apiBaseUrl}/reviews`, {
      propertyId: prop?.id || this.room()?.propertyId,
      hotelName: prop?.name || 'SmartStay Property',
      roomId: this.room()?.id,
      userName: user ? `${user.lastName || ''} ${user.firstName || ''}`.trim() || user.username : 'Khách hàng',
      rating: this.newReviewRating(),
      comment
    }).subscribe({
      next: () => {
        this.isSubmittingReview.set(false);
        this.newReviewComment = '';
        this.newReviewRating.set(5);
        this.toastService.success('Cảm ơn bạn! Đánh giá của bạn đã được đăng tải.');
        const pid = prop?.id || this.room()?.propertyId;
        if (pid) this.loadPropertyReviews(pid);
      },
      error: err => {
        this.isSubmittingReview.set(false);
        this.toastService.error(err?.error?.message || 'Không thể gửi đánh giá lúc này.');
      }
    });
  }

  fetchPropertyDetail(propId: number): void {
    if (propId) {
      this.loadPropertyReviews(propId);
      this.loadPublicVouchers(propId);
      this.http.get<any>(`${this.apiBaseUrl}/properties/${propId}/automation-config`).subscribe({
        next: cfg => {
          if (cfg) {
            this.propertyAutomationPolicy.set(cfg);
            if (cfg.defaultCheckInTime) this.bookingForm.checkInTime = cfg.defaultCheckInTime;
            if (cfg.defaultCheckOutTime) this.bookingForm.checkOutTime = cfg.defaultCheckOutTime;
            this.property.update(cur => cur ? {
              ...cur,
              checkInTime: cfg.defaultCheckInTime || cur.checkInTime || '14:00',
              checkOutTime: cfg.defaultCheckOutTime || cur.checkOutTime || '12:00'
            } : cur);
          }
        },
        error: () => {}
      });
    }

    this.http.get<Property[]>(`${this.apiBaseUrl}/properties`).subscribe({
      next: (props) => {
        const found = props ? props.find(p => p.id === propId) : null;
        const policy = this.propertyAutomationPolicy();
        if (found) {
          this.property.set({
            ...found,
            checkInTime: policy?.defaultCheckInTime || found.checkInTime || '14:00',
            checkOutTime: policy?.defaultCheckOutTime || found.checkOutTime || '12:00'
          });
        } else {
          this.property.set({
            id: propId || 1,
            name: 'SmartStay Riverside Luxury Resort',
            propertyType: 'HOTEL',
            address: '120 Bạch Đằng, Quận Hải Châu',
            city: 'Đà Nẵng',
            phone: '0912 345 678',
            totalRooms: 45,
            checkInTime: '14:00',
            checkOutTime: '12:00'
          });
        }
        this.isLoading.set(false);
      },
      error: () => {
        this.property.set({
          id: propId || 1,
          name: 'SmartStay Riverside Luxury Resort',
          propertyType: 'HOTEL',
          address: '120 Bạch Đằng, Quận Hải Châu',
          city: 'Đà Nẵng',
          phone: '0912 345 678',
          totalRooms: 45,
          checkInTime: '14:00',
          checkOutTime: '12:00'
        });
        this.isLoading.set(false);
      }
    });
  }

  // Open the Final Payment Review Modal
  proceedToPaymentReview(): void {
    const r = this.room();
    if (!r) return;

    if (!this.authService.isLoggedIn()) {
      this.toastService.warning("Vui lòng đăng nhập để đặt phòng và theo dõi đơn đặt phòng của bạn!");
      this.router.navigate(["/auth/login"], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    if (!this.isRoomTypeAvailable()) {
      this.toastService.error("Rất tiếc! Hạng phòng này đã hết phòng trống cho khoảng ngày bạn chọn.");
      return;
    }
    if (!this.bookingForm.guestName.trim()) {
      this.toastService.error("Vui lòng nhập Họ và Tên người đặt phòng!");
      return;
    }
    if (!this.bookingForm.phone.trim()) {
      this.toastService.error("Vui lòng nhập Số điện thoại liên hệ!");
      return;
    }

    this.isPaymentModalOpen.set(true);
  }

  closePaymentModal(): void {
    this.isPaymentModalOpen.set(false);
  }

  // Final Submit & Checkout Execution (Room-Type level booking — backend auto-allocates available room)
  executeBookingCheckout(): void {
    const r = this.room();
    if (!r) return;

    this.isSubmitting.set(true);

    const bookingPayload = {
      listingId: this.listingId(),
      roomTypeId: this.roomTypeId(),
      propertyId: r.propertyId,
      customerName: this.bookingForm.guestName.trim() || "Khách Hàng Trực Tuyến",
      customerPhone: this.bookingForm.phone.trim() || "0901234567",
      customerEmail: this.bookingForm.email.trim() || "khachhang@stay.vn",
      customerIdentity: this.bookingForm.identityCard.trim() || "",
      bookingType: "DAILY",
      checkInDate: this.checkInDateSignal(),
      checkOutDate: this.checkOutDateSignal(),
      checkInTime: this.bookingForm.checkInTime || "14:00",
      checkOutTime: this.bookingForm.checkOutTime || "12:00",
      nightsCount: this.nightsCount(),
      basePrice: (this.appliedVoucher() && this.hasOtaDiscount()) ? this.originalNightPrice() : r.basePrice,
      originalStayAmount: this.roomSubtotal(),
      voucherCode: this.appliedVoucher()?.code || null,
      discountAmount: this.voucherDiscount() + this.vipMemberDiscount(),
      pricingBreakdown: `${this.vatInclusive() ? 'Đã bao gồm VAT' : 'Cộng thêm VAT'} ${this.taxRate()}% | ${this.nightsCount()} đêm${this.vipMemberDiscount() > 0 ? ' | VIP ' + this.vipService.vipTier() + ' -' + this.vipService.autoDiscountPercent() + '%' : ''} | ${this.bookingForm.paymentMethod}`,
      totalAmount: this.totalPayable(),
      deposit: this.depositPayable(),
      paymentMethod: this.bookingForm.paymentMethod || 'VNPAY',
      notes: this.bookingForm.notes || `Đặt hạng phòng ${r.roomType} qua SmartStay Storefront`
    };

    this.http.post<any>(`${this.apiBaseUrl}/bookings/by-room-type`, bookingPayload).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        this.isPaymentModalOpen.set(false);
        this.confirmedBookingInfo.set({
          bookingCode: res?.id ? `#BK-${res.id}` : `#BK-${Date.now()}`,
          ...bookingPayload,
          room: r,
          property: this.property()
        });
        this.isSuccessModalOpen.set(true);
        this.vipService.loadMonthlyVipUsage().subscribe();
        this.toastService.success(`Đặt phòng thành công! Mã đơn #BK-${res?.id} đã được xác nhận.`);
        this.checkLiveAvailability();
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.isPaymentModalOpen.set(false);
        const msg = err?.error?.message || "Không thể đặt phòng. Hạng phòng có thể vừa hết phòng cho ngày đã chọn!";
        this.toastService.error(msg);
        this.checkLiveAvailability();
      }
    });
  }

  finishBookingFlow(): void {
    this.isSuccessModalOpen.set(false);
    if (this.authService.isLoggedIn()) {
      this.router.navigate(["/profile"], { queryParams: { tab: "bookings" } });
    } else {
      this.router.navigate(["/"]);
    }
  }
}
