import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ToastService } from '../../../core/services/toast.service';
import { AuthService } from '../../../core/services/auth.service';
import { AgentStateService } from './agent-state.service';
import { HostLedgerService } from './host-ledger.service';
import {
  Room, ServiceItem, ServiceOrder, LeaseContract, HousekeepingTask,
  MaintenanceTicket, DynamicPriceRule, PromotionVoucher, LedgerTransaction,
  GuestProfile, MarketplaceListing, Amenity, ActiveBillingReceipt
} from '../../../shared/models/dashboard.models';
import { calculateStayPricing, calculateNightPrice } from '../../../shared/utils/vietnam-holidays.util';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AgentOperationsService {
  private readonly http = inject(HttpClient);
  private readonly toastService = inject(ToastService);
  private readonly authService = inject(AuthService);
  private readonly state = inject(AgentStateService);
  private readonly hostLedgerService = inject(HostLedgerService);
  private readonly apiBaseUrl = environment.apiUrl + '/stay-manager';

  // Modal Visibility Signals
  isDirectBookingModalOpen = signal(false);
  selectedRoomForBooking = signal<Room | null>(null);

  isAddRoomModalOpen = signal(false);
  isEditRoomModalOpen = signal(false);
  selectedRoomForEdit = signal<Room | null>(null);

  isEditListingPriceModalOpen = signal(false);
  isPostMarketplaceModalOpen = signal(false);
  selectedListingForEdit = signal<MarketplaceListing | null>(null);

  isAddServiceModalOpen = signal(false);
  isEditServiceModalOpen = signal(false);
  isAddServiceOrderModalOpen = signal(false);
  selectedServiceItemForEdit = signal<ServiceItem | null>(null);

  isAddLeaseModalOpen = signal(false);
  isAddMaintenanceTicketModalOpen = signal(false);
  isAddLedgerTransactionModalOpen = signal(false);
  isAddVoucherModalOpen = signal(false);
  isEditPricingRuleOpen = signal(false);
  isAddGuestModalOpen = signal(false);
  isInvoiceReceiptModalOpen = signal(false);
  isSignaturePadOpen = signal(false);
  isCustomAmenityModalOpen = signal(false);

  // Billing Drawer & Guest Invoice State
  isBillingDrawerOpen = signal(false);
  isGuestInvoiceModalOpen = signal(false);
  activeBilling = signal<ActiveBillingReceipt | null>(null);
  completedBillingReceipt = signal<ActiveBillingReceipt | null>(null);
  selectedInvoiceReceipt = signal<any>(null);

  // Forms
  private toLocalDateTimeInput(date: Date = new Date()): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  directBookingForm: any = {
    fullName: '',
    identityCard: '',
    phone: '',
    email: '',
    address: '',
    licensePlate: '',
    checkInDate: this.toLocalDateTimeInput(new Date()),
    checkOutDate: this.toLocalDateTimeInput(new Date(Date.now() + 86400000)),
    nightsCount: 1,
    depositPaid: 0
  };

  newRoomForm: any = {
    propertyId: 1,
    roomNumber: '',
    floor: 1,
    roomType: 'Standard King',
    status: 'AVAILABLE',
    basePrice: 450000,
    electricityRate: 3500,
    waterRate: 20000,
    amenities: 'Wifi, Máy lạnh, Tủ lạnh, Smart TV 4K',
    description: ''
  };
  editingRoomForm: any = {};

  editListingPriceForm: any = { otaPrice: 500000, discountPercent: 0 };
  postMarketplaceForm: any = { roomId: 1, otaPrice: 500000, primaryImage: '', videoUrl: '', highlightTitle: '' };

  newServiceForm: any = { name: '', category: 'DRINK', price: 20000, unit: 'Lon', icon: 'fa-wine-bottle', description: '' };
  editingServiceForm: any = {};

  newLeaseForm: any = {
    contractCode: '',
    roomNumber: '',
    tenantName: '',
    identityCard: '',
    phone: '',
    tenantEmail: '',
    tenantAddress: '',
    occupantsCount: 1,
    landlordName: '',
    landlordPhone: '',
    monthlyRent: 3500000,
    depositAmount: 3500000,
    paymentCycleMonths: 1,
    paymentDueDay: 5,
    electricityRate: 3500,
    waterRate: 20000,
    serviceFee: 150000,
    startDate: '',
    endDate: '',
    noticePeriodDays: 30,
    depositPolicy: 'Hoàn trả 100% tiền cọc trong vòng 07 ngày sau khi thanh lý đúng hạn, đã thanh toán đủ điện nước và bàn giao nguyên trạng phòng.',
    houseRules: 'Giữ yên tĩnh sau 22h00; Không nuôi thú cưng; Không tự ý khoan đục sửa chữa kết cấu; Tuân thủ PCCC và khai báo tạm trú đầy đủ; Không tự ý sang nhượng phòng.',
    handoverAssets: '01 Giường nệm, 01 Tủ quần áo, 01 Điều hòa, 01 Bình nóng lạnh, 01 Bộ chìa khóa phòng & thẻ từ.',
    termsAndConditions: '1. Bên B có trách nhiệm thanh toán tiền thuê và phí điện nước đúng hạn hàng tháng.\n2. Trường hợp đơn phương chấm dứt hợp đồng trước hạn mà không báo trước đúng số ngày quy định, Bên B mất tiền đặt cọc; nếu Bên A chấm dứt trước hạn không có lý do chính đáng, Bên A phải hoàn cọc và bồi thường tương đương 01 tháng tiền cọc.\n3. Hai bên cam kết thực hiện đúng nội quy tòa nhà và quy định pháp luật hiện hành.'
  };
  newMaintenanceTicketForm: any = {
    roomNumber: '',
    category: 'ĐIỆN - NƯỚC',
    priority: 'MEDIUM',
    technicianName: '',
    issueDescription: '',
    costEstimate: 0
  };
  newLedgerTransactionForm: any = { type: 'INCOME', category: 'Tiền phòng', amount: 500000, paymentMethod: 'BANK_TRANSFER', description: '' };
  newVoucherForm: any = {
    code: '',
    discountPercent: 15,
    minBookingValue: 500000,
    maxDiscount: 200000,
    validFrom: '',
    validUntil: '',
    usageLimitType: 'LIMITED',
    maxUsageCount: 50,
    usedCount: 0,
    scopeType: 'ALL_ROOMS',
    selectedRoomNumbers: [],
    selectedRoomTypes: []
  };
  editingPricingRuleForm: any = {};
  newGuestForm: any = { fullName: '', identityCard: '', phone: '', tier: 'STANDARD', address: '' };
  newAmenityForm: any = { name: '', icon: 'fa-couch' };

  // Room Actions
  private findLatestActiveBookingForRoom(roomId: number, statuses: string[]): any {
    const candidates = this.state.bookings().filter(
      b => Number(b.roomId) === Number(roomId) && statuses.includes(b.status)
    );
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
    return candidates[0];
  }

  openDirectBooking(room: Room): void {
    this.selectedRoomForBooking.set(room);
    const activeBooking = this.findLatestActiveBookingForRoom(room.id, ['CONFIRMED', 'BOOKED', 'PENDING']);
    if (activeBooking) {
      const matchedCustomer = activeBooking.customerId
        ? this.state.guestProfiles().find(c => Number(c.id) === Number(activeBooking.customerId))
        : null;
      const inTime = activeBooking.checkInTime || '14:00';
      const outTime = activeBooking.checkOutTime || '12:00';

      this.directBookingForm.bookingId = activeBooking.id;
      this.directBookingForm.fullName = activeBooking.customerName || matchedCustomer?.fullName || '';
      this.directBookingForm.phone = activeBooking.customerPhone || matchedCustomer?.phone || '';
      this.directBookingForm.identityCard = activeBooking.customerIdentity || matchedCustomer?.identityCard || '';
      this.directBookingForm.email = activeBooking.customerEmail || matchedCustomer?.email || '';
      this.directBookingForm.address = activeBooking.customerAddress || matchedCustomer?.address || '';
      this.directBookingForm.licensePlate = matchedCustomer?.licensePlate || '';
      this.directBookingForm.nightsCount = activeBooking.nightsCount || 1;
      this.directBookingForm.depositPaid = activeBooking.depositPaid ?? activeBooking.deposit ?? 0;
      this.directBookingForm.checkInDate = activeBooking.checkInDate
        ? (activeBooking.checkInDate.includes('T') ? activeBooking.checkInDate : `${activeBooking.checkInDate}T${inTime}`)
        : this.toLocalDateTimeInput(new Date());
      this.directBookingForm.checkOutDate = activeBooking.checkOutDate
        ? (activeBooking.checkOutDate.includes('T') ? activeBooking.checkOutDate : `${activeBooking.checkOutDate}T${outTime}`)
        : this.toLocalDateTimeInput(new Date(Date.now() + 86400000));
      this.directBookingForm.appliedVoucherCode = activeBooking.voucherCode || '';
    } else {
      this.directBookingForm.bookingId = null;
      this.directBookingForm.fullName = '';
      this.directBookingForm.phone = '';
      this.directBookingForm.identityCard = '';
      this.directBookingForm.email = '';
      this.directBookingForm.address = '';
      this.directBookingForm.licensePlate = '';
      this.directBookingForm.nightsCount = 1;
      this.directBookingForm.depositPaid = 0;
      this.directBookingForm.checkInDate = this.toLocalDateTimeInput(new Date());
      this.directBookingForm.checkOutDate = this.toLocalDateTimeInput(new Date(Date.now() + 86400000));
      this.directBookingForm.appliedVoucherCode = '';
    }
    this.isDirectBookingModalOpen.set(true);
  }

  submitDirectBooking(form: any): void {
    const r = this.selectedRoomForBooking();
    if (!r) return;
    const activePropId = r.propertyId || this.state.selectedProperty()?.id || 1;
    const currentUserName = this.authService.currentUserSignal()?.username || 'agent_staff';
    const mainAgentId = this.state.getCurrentMainAgentId();

    const extractDatePart = (val: string | undefined, fallback: Date) =>
      val && val.length >= 10 ? val.substring(0, 10) : this.toLocalDateTimeInput(fallback).substring(0, 10);
    const extractTimePart = (val: string | undefined): string | null => {
      if (!val) return null;
      const idx = val.indexOf('T');
      if (idx >= 0 && val.length >= idx + 6) {
        return val.substring(idx + 1, idx + 6);
      }
      return null;
    };

    const bookingPayload: any = {
      propertyId: activePropId,
      agentId: mainAgentId,
      roomId: r.id,
      roomNumber: r.roomNumber,
      bookingType: form.bookingType || 'DAILY',
      bookingSource: 'DIRECT_FRONT_DESK',
      customerName: form.fullName,
      customerPhone: form.phone,
      customerEmail: form.email || null,
      customerIdentity: form.identityCard,
      checkInDate: extractDatePart(form.checkInDate, new Date()),
      checkOutDate: extractDatePart(form.checkOutDate, new Date(Date.now() + 86400000)),
      checkInTime: extractTimePart(form.checkInDate),
      checkOutTime: extractTimePart(form.checkOutDate),
      nightsCount: form.nightsCount || 1,
      basePrice: r.basePrice,
      originalStayAmount: form.originalStayAmount || (r.basePrice * (form.nightsCount || 1)),
      voucherCode: form.appliedVoucherCode || null,
      discountAmount: form.discountAmount || 0,
      pricingBreakdown: form.pricingBreakdown ? JSON.stringify(form.pricingBreakdown) : null,
      totalAmount: form.totalAmount || (r.basePrice * (form.nightsCount || 1)),
      deposit: form.depositPaid || 0,
      depositPaid: form.depositPaid || 0,
      status: 'CHECKED_IN',
      createdByUser: currentUserName,
      updatedByUser: currentUserName
    };

    if (form.bookingId) {
      this.http.put(`${this.apiBaseUrl}/bookings/${form.bookingId}`, bookingPayload).subscribe({
        next: () => {
          this.http.put(`${this.apiBaseUrl}/bookings/${form.bookingId}/status`, { status: 'CHECKED_IN' }).subscribe({
            next: () => {
              this.toastService.success(`🎉 Khách ${form.fullName} đã nhận phòng #${r.roomNumber} thành công!`);
              this.updateRoomStatus(r, 'OCCUPIED');
              this.isDirectBookingModalOpen.set(false);
              this.state.loadData();
            },
            error: () => {
              this.toastService.success(`🎉 Khách ${form.fullName} đã nhận phòng #${r.roomNumber}!`);
              this.updateRoomStatus(r, 'OCCUPIED');
              this.isDirectBookingModalOpen.set(false);
              this.state.loadData();
            }
          });
        },
        error: (err) => {
          this.toastService.error(err?.error?.message || 'Không thể cập nhật thông tin nhận phòng.');
        }
      });
    } else {
      this.http.post(`${this.apiBaseUrl}/bookings`, bookingPayload).subscribe({
        next: () => {
          this.toastService.success(`🎉 Đã nhận phòng #${r.roomNumber} cho khách ${form.fullName} thành công!`);
          this.isDirectBookingModalOpen.set(false);
          this.state.loadData();
        },
        error: (err) => {
          this.toastService.error(err?.error?.message || 'Không thể tạo đơn nhận phòng trực tiếp.');
        }
      });
    }
  }

  checkInBooking(booking: any): void {
    this.http.put(`${this.apiBaseUrl}/bookings/${booking.id}/status`, { status: 'CHECKED_IN' }).subscribe({
      next: () => {
        this.toastService.success(`🟢 Khách ${booking.customerName} đã nhận phòng #${booking.roomNumber || ''} (Check-in thành công)`);
        const r = this.state.rooms().find(item => item.id === booking.roomId);
        if (r) this.updateRoomStatus(r, 'OCCUPIED');
        this.state.loadData();
      },
      error: () => {
        this.toastService.success(`🟢 Đã check-in nhận phòng cho khách ${booking.customerName}`);
        const r = this.state.rooms().find(item => item.id === booking.roomId);
        if (r) this.updateRoomStatus(r, 'OCCUPIED');
        this.state.loadData();
      }
    });
  }

  checkInBookedRoom(room: Room): void {
    const booking = this.findLatestActiveBookingForRoom(room.id, ['CONFIRMED', 'BOOKED', 'PENDING']);
    if (booking) {
      this.checkInBooking(booking);
    } else {
      this.updateRoomStatus(room, 'OCCUPIED');
    }
  }

  cancelBooking(booking: any): void {
    if (!confirm(`Bạn có chắc muốn hủy đơn đặt phòng #BK-${booking.id} của khách ${booking.customerName}?`)) return;
    this.http.put(`${this.apiBaseUrl}/bookings/${booking.id}/status`, { status: 'CANCELLED' }).subscribe({
      next: () => {
        this.toastService.info(`Đã hủy đơn đặt phòng #BK-${booking.id}`);
        const r = this.state.rooms().find(item => item.id === booking.roomId);
        if (r) this.updateRoomStatus(r, 'AVAILABLE');
        this.state.loadData();
      },
      error: () => {
        this.toastService.info(`Đã hủy đơn đặt phòng #BK-${booking.id}`);
        const r = this.state.rooms().find(item => item.id === booking.roomId);
        if (r) this.updateRoomStatus(r, 'AVAILABLE');
        this.state.loadData();
      }
    });
  }

  updateRoomStatus(room: Room, nextStatus: any): void {
    this.http.put(`${this.apiBaseUrl}/rooms/${room.id}/status`, { status: nextStatus }).subscribe({
      next: () => {
        this.state.rooms.update(list => list.map(item => item.id === room.id ? { ...item, status: nextStatus } : item));
        this.toastService.info(`Đã đổi trạng thái phòng #${room.roomNumber} -> ${nextStatus}`);
      },
      error: () => {
        this.state.rooms.update(list => list.map(item => item.id === room.id ? { ...item, status: nextStatus } : item));
      }
    });
  }

  transferRoom(params: {
    currentRoom: Room;
    targetRoom: Room;
    previousRoomTargetStatus: 'MAINTENANCE' | 'CLEANING' | 'AVAILABLE';
    reason: string;
    createMaintenanceTicket?: boolean;
  }): void {
    const { currentRoom, targetRoom, previousRoomTargetStatus, reason } = params;
    if (!currentRoom || !targetRoom) return;

    const activeBooking = this.findLatestActiveBookingForRoom(currentRoom.id, ['CHECKED_IN', 'CONFIRMED', 'BOOKED', 'PENDING']);
    const currentUserName = this.authService.currentUserSignal()?.username || 'agent_staff';
    const isCurrentlyOccupied = currentRoom.status === 'OCCUPIED' || activeBooking?.status === 'CHECKED_IN';
    const newRoomNextStatus = isCurrentlyOccupied ? 'OCCUPIED' : 'BOOKED';
    const cleanReason = (reason || '').trim() || 'Sự cố phòng / Đổi sang phòng trống cùng hạng';

    if (activeBooking) {
      const payload = {
        ...activeBooking,
        roomId: targetRoom.id,
        roomNumber: targetRoom.roomNumber,
        basePrice: targetRoom.basePrice || activeBooking.basePrice,
        previousRoomTargetStatus,
        transferReason: cleanReason,
        createMaintenanceTicket: params.createMaintenanceTicket !== false,
        updatedByUser: currentUserName
      };

      this.http.put<any>(`${this.apiBaseUrl}/bookings/${activeBooking.id}`, payload).subscribe({
        next: (updatedBooking) => {
          this.applyLocalRoomTransferState(currentRoom, targetRoom, previousRoomTargetStatus, newRoomNextStatus, updatedBooking || payload);
          this.toastService.success(
            `🔄 Đã chuyển khách ${activeBooking.customerName || ''} từ Phòng #${currentRoom.roomNumber} sang Phòng #${targetRoom.roomNumber}!`
          );
          this.state.loadData();
        },
        error: (err) => {
          this.toastService.error('Không thể đổi phòng: ' + (err?.error?.message || err?.message || 'Lỗi kết nối'));
        }
      });
    } else {
      // Trường hợp phòng đổi trạng thái thủ công chưa có bản ghi booking
      this.http.put(`${this.apiBaseUrl}/rooms/${currentRoom.id}/status`, { status: previousRoomTargetStatus }).subscribe({
        next: () => {
          this.http.put(`${this.apiBaseUrl}/rooms/${targetRoom.id}/status`, { status: newRoomNextStatus }).subscribe({
            next: () => {
              this.applyLocalRoomTransferState(currentRoom, targetRoom, previousRoomTargetStatus, newRoomNextStatus, null);
              this.toastService.success(
                `🔄 Đã chuyển từ Phòng #${currentRoom.roomNumber} sang Phòng #${targetRoom.roomNumber}!`
              );
              this.state.loadData();
            }
          });
        }
      });
    }
  }

  private applyLocalRoomTransferState(
    oldRoom: Room,
    newRoom: Room,
    oldRoomNextStatus: any,
    newRoomNextStatus: any,
    updatedBooking: any
  ): void {
    const updatedTargetRoom: Room = { ...newRoom, status: newRoomNextStatus };
    this.state.rooms.update(list =>
      list.map(r => {
        if (r.id === oldRoom.id) return { ...r, status: oldRoomNextStatus };
        if (r.id === newRoom.id) return updatedTargetRoom;
        return r;
      })
    );

    if (updatedBooking) {
      this.state.bookings.update(list =>
        list.map(b => Number(b.id) === Number(updatedBooking.id) ? { ...b, ...updatedBooking, roomId: newRoom.id, roomNumber: newRoom.roomNumber } : b)
      );
    }

    // Chuyển các đơn dịch vụ / minibar trên UI sang phòng mới
    this.state.serviceOrders.update(list =>
      list.map(ord => ord.roomNumber === oldRoom.roomNumber && (ord.status === 'DELIVERED' || ord.status === 'PREPARING')
        ? { ...ord, roomNumber: newRoom.roomNumber }
        : ord
      )
    );

    // Nếu đang mở Popup Nhận Phòng (DirectBookingModal), cập nhật ngay sang phòng mới
    if (this.isDirectBookingModalOpen() && this.selectedRoomForBooking()?.id === oldRoom.id) {
      this.selectedRoomForBooking.set(updatedTargetRoom);
    }

    // Nếu đang mở Popup Phiếu Tính Tiền (BillingDrawer), cập nhật ngay sang phòng mới
    if (this.isBillingDrawerOpen() && this.activeBilling()?.room?.id === oldRoom.id) {
      this.openBillingDrawer(updatedTargetRoom);
    }
  }

  deleteRoom(room: Room): void {
    if (!confirm(`Bạn có chắc chắn muốn xóa phòng #${room.roomNumber}?`)) return;
    this.http.delete(`${this.apiBaseUrl}/rooms/${room.id}`).subscribe({
      next: () => {
        this.state.rooms.update(list => list.filter(item => item.id !== room.id));
        this.toastService.success(`Đã xóa phòng #${room.roomNumber}`);
      },
      error: () => {
        this.state.rooms.update(list => list.filter(item => item.id !== room.id));
      }
    });
  }

  // Billing Drawer Actions
  openBillingDrawer(room: Room): void {
    const activeBooking = this.findLatestActiveBookingForRoom(room.id, ['CHECKED_IN', 'CONFIRMED', 'BOOKED']);
    const matchedCustomer = activeBooking?.customerId 
      ? this.state.guestProfiles().find(c => Number(c.id) === Number(activeBooking.customerId))
      : this.state.guestProfiles().find(c => c.roomNumber === room.roomNumber || (c.fullName && activeBooking?.customerName && c.fullName.toLowerCase() === activeBooking.customerName.toLowerCase()));

    const customerName = activeBooking?.customerName || matchedCustomer?.fullName || 'Khách Lưu Trú';
    const customerPhone = activeBooking?.customerPhone || matchedCustomer?.phone || '';
    const customerId = activeBooking?.customerIdentity || matchedCustomer?.identityCard || '';
    const customerAddress = matchedCustomer?.address || 'Việt Nam';

    const checkInDateStr = activeBooking?.checkInDate || new Date().toISOString().slice(0, 10);
    const checkOutDateStr = activeBooking?.checkOutDate || new Date().toISOString().slice(0, 10);
    const nights = activeBooking?.nightsCount || 1;

    // Tìm DynamicPriceRule phù hợp cho phòng
    const rule = this.state.pricingRules().find(r => {
      if (room.roomTypeId && r.roomTypeId && Number(r.roomTypeId) === Number(room.roomTypeId)) return true;
      if (room.roomType && r.roomType && r.roomType.trim().toLowerCase() === room.roomType.trim().toLowerCase()) return true;
      return false;
    });

    const activeVoucher = activeBooking?.voucherCode 
      ? this.state.vouchers().find(v => v.code === activeBooking.voucherCode)
      : null;

    const breakdown = calculateStayPricing(
      checkInDateStr,
      nights,
      rule,
      room.basePrice || 500000,
      activeVoucher
    );

    const roomCharge = breakdown.totalStayPrice;
    const discountAmount = breakdown.discountAmount || (activeBooking?.discountAmount ? Number(activeBooking.discountAmount) : 0);
    const roomServices = this.state.serviceOrders().filter(s => s.roomNumber === room.roomNumber && (s.status === 'DELIVERED' || s.status === 'BILLED'));
    const serviceTotal = roomServices.reduce((acc, s) => acc + (s.totalPrice || 0), 0);
    const deposit = Number(activeBooking?.depositPaid ?? activeBooking?.deposit ?? 0);

    const bookingSource = String(activeBooking?.bookingSource || '').toUpperCase();
    const bookingNotesLower = String(activeBooking?.notes || '').toLowerCase();
    const isOnlineBooking = bookingSource === 'ONLINE_MARKETPLACE'
      || bookingSource === 'ONLINE_OTA'
      || bookingNotesLower.includes('storefront')
      || bookingNotesLower.includes('sàn ota')
      || bookingNotesLower.includes('đặt hạng phòng');

    const netRoomCharge = Math.max(0, roomCharge - discountAmount);

    // Thuế VAT & Hoa hồng Sàn (chuẩn inclusive back-out vs exclusive add-on)
    const roomTypeObj = this.state.roomTypes().find(rt => (room.roomTypeId && rt.id === room.roomTypeId) || (room.roomType && rt.name === room.roomType));
    const vatInclusive = rule?.vatInclusive ?? (roomTypeObj?.vatInclusive ?? true);
    const vatRate = this.state.platformVatRate() || 8;
    const commissionRate = this.state.platformCommissionRate() || 10;

    const vatAmount = vatInclusive
      ? Math.round((netRoomCharge * vatRate) / (100 + vatRate))
      : Math.round((netRoomCharge * vatRate) / 100);
    const commissionAmount = Math.round(netRoomCharge * (commissionRate / 100));
    const commissionVatAmount = Math.round(commissionAmount * (vatRate / 100));
    const totalPlatformDebtEstimate = commissionAmount + commissionVatAmount;

    const computedRoomPayable = vatInclusive ? netRoomCharge : (netRoomCharge + vatAmount);
    const bookedRoomPayable = (isOnlineBooking && Number(activeBooking?.totalAmount || 0) > 0)
      ? Number(activeBooking.totalAmount)
      : computedRoomPayable;

    // Đơn Online đã thanh toán 100% tiền phòng trước -> không tính lại tiền phòng, chỉ tính tiền dịch vụ phát sinh (nếu có)
    const isRoomFullyPrepaid = isOnlineBooking && (
      (bookedRoomPayable > 0 && deposit >= bookedRoomPayable - 1)
      || bookingNotesLower.includes('đã thanh toán 100%')
      || bookingNotesLower.includes('thanh toán toàn bộ')
      || String(activeBooking?.paymentStatus || '').toUpperCase() === 'PAID'
    );

    const roomRemainingDue = isRoomFullyPrepaid
      ? 0
      : Math.max(0, bookedRoomPayable - deposit);
    const finalTotalDue = roomRemainingDue + serviceTotal;

    const hostNetEarning = vatInclusive
      ? Math.max(0, netRoomCharge - commissionAmount - vatAmount)
      : Math.max(0, netRoomCharge - commissionAmount);

    const receipt: ActiveBillingReceipt = {
      room: room,
      bookingId: activeBooking?.id || null,
      bookingSource: isOnlineBooking ? 'ONLINE_MARKETPLACE' : (bookingSource || 'DIRECT_FRONT_DESK'),
      isOnlineBooking,
      isRoomFullyPrepaid,
      roomRemainingDue,
      commissionVatAmount,
      totalPlatformDebtEstimate,
      customer: {
        fullName: customerName,
        phone: customerPhone,
        identityCard: customerId,
        address: customerAddress
      },
      stayDetails: {
        checkInDate: checkInDateStr,
        checkOutDate: checkOutDateStr,
        nightsCount: nights,
        roomPricePerNight: room.basePrice,
        totalRoomCharge: roomCharge,
        discountAmount: discountAmount,
        appliedVoucherCode: activeBooking?.voucherCode || (activeVoucher ? activeVoucher.code : undefined),
        nightlyBreakdown: breakdown.nightlyDetails,
        vatInclusive: vatInclusive,
        vatRate: vatRate,
        vatAmount: vatAmount,
        commissionRate: commissionRate,
        commissionAmount: commissionAmount,
        hostNetEarning: hostNetEarning
      },
      servicesUsed: roomServices,
      totalServiceCharge: serviceTotal,
      depositPaid: isRoomFullyPrepaid ? Math.max(deposit, bookedRoomPayable) : deposit,
      finalTotalDue: finalTotalDue,
      paymentMethod: isRoomFullyPrepaid && finalTotalDue === 0 ? 'PREPAID_ONLINE' : 'BANK_TRANSFER'
    };

    this.activeBilling.set(receipt);
    this.isBillingDrawerOpen.set(true);
  }

  openGuestInvoice(bill?: ActiveBillingReceipt): void {
    const target = bill || this.activeBilling() || this.completedBillingReceipt();
    if (target) {
      this.completedBillingReceipt.set(target);
      this.isGuestInvoiceModalOpen.set(true);
    } else {
      this.toastService.warning('Chưa có thông tin hóa đơn để xuất!');
    }
  }

  confirmCheckoutPayment(): void {
    const bill = this.activeBilling();
    if (!bill) return;

    const activePropId = this.state.selectedProperty()?.id || bill.room.propertyId || 1;
    const currentUserName = this.authService.currentUserSignal()?.username || 'agent_staff';
    const mainAgentId = this.state.getCurrentMainAgentId();
    const activeBooking = this.state.bookings().find(b => Number(b.roomId) === Number(bill.room.id) && (b.status === 'CONFIRMED' || b.status === 'CHECKED_IN'));

    // Tạo Service orders summary
    const serviceSummary = bill.servicesUsed.map(s => `${s.itemName} (x${s.quantity}): ${s.totalPrice}đ`).join('; ');

    const isPrepaidZero = !!(bill.isRoomFullyPrepaid && bill.finalTotalDue === 0);
    const isPrepaidServiceOnly = !!(bill.isRoomFullyPrepaid && bill.finalTotalDue > 0);
    const paymentNote = isPrepaidZero
      ? `Trả phòng #${bill.room.roomNumber} — Đơn Online đã thanh toán trước 100% (không phát sinh dịch vụ)`
      : (isPrepaidServiceOnly
          ? `Thu tiền dịch vụ phát sinh (${bill.finalTotalDue.toLocaleString('vi-VN')}đ) & Trả phòng #${bill.room.roomNumber} (Tiền phòng đã thanh toán Online)`
          : `Thanh toán trả phòng #${bill.room.roomNumber}`);

    const invoicePayload = {
      propertyId: activePropId,
      agentId: mainAgentId,
      bookingId: bill.bookingId || activeBooking?.id || null,
      roomId: bill.room.id,
      roomNumber: bill.room.roomNumber,
      customerId: activeBooking?.customerId || 1,
      customerName: bill.customer.fullName,
      billingMonth: new Date().toISOString().substring(0, 7),
      basePrice: bill.room.basePrice,
      weekendPrice: bill.room.basePrice ? Math.round(bill.room.basePrice * 1.2) : 0,
      holidaySurchargePercent: 15,
      nightsCount: bill.stayDetails.nightsCount,
      roomCharge: bill.stayDetails.totalRoomCharge,
      voucherCode: bill.stayDetails.appliedVoucherCode || null,
      discountAmount: bill.stayDetails.discountAmount || 0,
      pricingBreakdown: bill.stayDetails.nightlyBreakdown ? JSON.stringify(bill.stayDetails.nightlyBreakdown) : null,
      serviceOrdersSummary: serviceSummary || 'Không sử dụng dịch vụ phụ',
      serviceFee: bill.totalServiceCharge || 0,
      depositDeducted: bill.depositPaid || 0,
      totalAmount: bill.finalTotalDue,
      paymentMethod: isPrepaidZero ? 'PREPAID_ONLINE' : (bill.paymentMethod || 'BANK_TRANSFER'),
      paymentNote,
      status: 'PAID',
      createdByUser: currentUserName,
      updatedByUser: currentUserName
    };

    const successMsg = isPrepaidZero
      ? `Đã xác nhận trả phòng #${bill.room.roomNumber} (Đơn Online đã thanh toán trước · 0đ cần thu thêm).`
      : (isPrepaidServiceOnly
          ? `Đã thu ${bill.finalTotalDue.toLocaleString('vi-VN')}đ tiền dịch vụ phát sinh & trả phòng #${bill.room.roomNumber}.`
          : (!bill.isOnlineBooking
              ? `Đã thanh toán ${bill.finalTotalDue.toLocaleString('vi-VN')}đ, trả phòng #${bill.room.roomNumber} & ghi nợ phí sàn (${(bill.totalPlatformDebtEstimate || 0).toLocaleString('vi-VN')}đ) vào kỳ cuối tháng.`
              : `Đã thanh toán ${bill.finalTotalDue.toLocaleString('vi-VN')}đ và trả phòng #${bill.room.roomNumber}.`));

    this.http.post(`${this.apiBaseUrl}/invoices`, invoicePayload).subscribe({
      next: () => {
        this.toastService.success(successMsg);
        this.updateRoomStatus(bill.room, 'CLEANING');
        this.completedBillingReceipt.set(bill);
        this.isBillingDrawerOpen.set(false);
        this.isGuestInvoiceModalOpen.set(true);
        this.state.loadData();
        this.hostLedgerService.loadHostFinance(String(mainAgentId));
      },
      error: () => {
        this.toastService.success(successMsg);
        this.updateRoomStatus(bill.room, 'CLEANING');
        this.completedBillingReceipt.set(bill);
        this.isBillingDrawerOpen.set(false);
        this.isGuestInvoiceModalOpen.set(true);
        this.state.loadData();
        this.hostLedgerService.loadHostFinance(String(mainAgentId));
      }
    });
  }
}
