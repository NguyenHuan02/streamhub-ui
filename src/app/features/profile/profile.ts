import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { UserService } from '../../core/services/user.service';
import { AgentUpgradeService } from '../../core/services/agent-upgrade.service';
import { ToastService } from '../../core/services/toast.service';
import { NotificationService, AppNotification } from '../../core/services/notification.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { AgentUpgradeRequest } from '../../core/models/agent-upgrade.model';
import { LanguageSelectorComponent } from '../../core/i18n/language-selector.component';
import { LocationPickerComponent } from '../../shared/components/location-picker/location-picker';
import { LocationSelection } from '../../core/services/location.service';
import { VipLoyaltyService, VipPassOrder, VipPassSpec, VipRewardPackSpec } from '../../core/services/vip-loyalty.service';
import { UserSupportCenterComponent } from '../../shared/components/user-support-center/user-support-center.component';
import { ModuleInfoBadgeComponent, MODULE_BUSINESS_CATALOG } from '../../shared/components/module-info-badge/module-info-badge.component';
import { SiteFooterComponent } from '../../shared/components/site-footer/site-footer.component';
import { environment } from '../../../environments/environment';

export type UserHubTab = 'hub' | 'vip' | 'bookings' | 'vouchers' | 'wishlist' | 'notifications' | 'support' | 'profile' | 'security' | 'partner';

export interface UserBookingItem {
  id: number;
  roomId: number;
  roomNumber?: string;
  propertyId?: number;
  customerId?: number;
  customerName?: string;
  customerPhone?: string;
  customerIdentity?: string;
  bookingType?: string;
  checkInDate: string;
  checkOutDate?: string;
  nightsCount?: number;
  basePrice?: number;
  originalStayAmount?: number;
  voucherCode?: string;
  discountAmount?: number;
  pricingBreakdown?: string;
  totalAmount: number;
  deposit?: number;
  depositPaid?: number;
  status: 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED' | string;
  notes?: string;
  createdAt?: string;
}

export interface StorefrontListingCard {
  id: number;
  propertyId?: number;
  roomId?: number;
  title?: string;
  roomNumber?: string;
  propertyName: string;
  propertyType?: string;
  roomType: string;
  imageUrl?: string;
  otaPrice?: number;
  discountPercent?: number;
  finalOnlinePrice?: number;
  areaSquareMeter?: number;
  maxOccupants?: number;
  rating?: number;
  reviewsCount?: number;
  cancellationPolicy?: string;
}

export interface PropertySummary {
  id: number;
  name: string;
  address?: string;
  city?: string;
  phone?: string;
  propertyType?: string;
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterLink, LanguageSelectorComponent, LocationPickerComponent, UserSupportCenterComponent, ModuleInfoBadgeComponent, SiteFooterComponent],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
  providers: [DatePipe, DecimalPipe]
})
export class ProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly upgradeService = inject(AgentUpgradeService);
  readonly themeService = inject(ThemeService);
  readonly notificationService = inject(NotificationService);
  readonly wishlistService = inject(WishlistService);
  readonly vipService = inject(VipLoyaltyService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly stayApiUrl = environment.apiUrl + '/stay-manager';

  readonly currentUser = this.authService.currentUserSignal;
  readonly isDarkMode = this.themeService.isDarkMode;
  readonly isAdminView = computed(() => this.router.url.includes('/admin') || this.router.url.includes('/agent'));

  // Active Hub Tab ('hub' = Clickable Block Overview, no left sidebar)
  activeTab = signal<UserHubTab>('hub');
  readonly activeUserModuleKey = computed(() => 'USER_' + this.activeTab().toUpperCase());
  readonly activeUserModuleTitle = computed(() => MODULE_BUSINESS_CATALOG[this.activeUserModuleKey()]?.title || 'Trung tâm Tài khoản');
  readonly activeTabMeta = computed<{ label: string; icon: string }>(() => {
    switch (this.activeTab()) {
      case 'vip': return { label: 'SmartStay VIP Club', icon: 'fa-crown' };
      case 'bookings': return { label: 'Chuyến đi & Đơn đặt phòng', icon: 'fa-suitcase-rolling' };
      case 'vouchers': return { label: 'Kho mã ưu đãi & Voucher', icon: 'fa-ticket' };
      case 'wishlist': return { label: 'Phòng & Chỗ nghỉ đã lưu', icon: 'fa-heart' };
      case 'notifications': return { label: 'Trung tâm Thông báo', icon: 'fa-bell' };
      case 'support': return { label: 'Hỗ trợ & CSKH Sàn 24/7', icon: 'fa-headset' };
      case 'profile': return { label: 'Hồ sơ cá nhân', icon: 'fa-id-card' };
      case 'security': return { label: 'Bảo mật & Đổi mật khẩu', icon: 'fa-shield-halved' };
      case 'partner': return { label: 'Trở thành Chủ cơ sở', icon: 'fa-handshake' };
      default: return { label: 'Trung tâm Tài khoản', icon: 'fa-grid-2' };
    }
  });

  // Bookings State
  myBookings = signal<UserBookingItem[]>([]);
  isLoadingBookings = signal<boolean>(false);
  bookingStatusFilter = signal<string>('ALL');
  bookingSearchQuery = signal<string>('');
  bookingVisibleLimit = signal<number>(6);
  selectedBookingDetail = signal<UserBookingItem | null>(null);
  cancellingBooking = signal<UserBookingItem | null>(null);
  cancelReasonInput = signal<string>('');
  isCancelling = signal<boolean>(false);

  // Storefront Catalog for matching images & Wishlist
  listings = signal<StorefrontListingCard[]>([]);
  properties = signal<PropertySummary[]>([]);

  // Notifications filter
  notifFilter = signal<'ALL' | 'UNREAD'>('ALL');
  notifCategory = signal<'ALL' | 'BOOKING' | 'VIP_PROMO' | 'SUPPORT' | 'SYSTEM'>('ALL');
  notifSearch = signal<string>('');
  notifVisibleLimit = signal<number>(10);
  isRefreshingNotifs = signal<boolean>(false);

  // VIP Club State
  vipExclusiveVouchers = signal<any[]>([]);
  busyVipPass = signal<string | null>(null);
  busyRedeemPack = signal<string | null>(null);
  isSyncingVip = signal<boolean>(false);
  lastRedeemedCode = signal<string | null>(null);
  activePassOrderModal = signal<VipPassOrder | null>(null);
  passTransferRefInput = signal<string>('');
  isSubmittingPassPayment = signal<boolean>(false);

  // Dedicated Voucher Wallet State
  allPublicVouchers = signal<any[]>([]);
  isLoadingVouchers = signal<boolean>(false);
  voucherCategoryFilter = signal<'ALL' | 'SAVED' | 'PLATFORM' | 'VIP' | 'USED'>('ALL');
  voucherSearchQuery = signal<string>('');
  voucherVisibleLimit = signal<number>(6);
  saveVoucherCodeInput = signal<string>('');
  isValidatingVoucherCode = signal<boolean>(false);
  savedVoucherCodes = signal<string[]>([]);

  readonly hasOpenPassOrder = computed(() => {
    const orders = this.vipService.profile()?.passOrders || [];
    return orders.some(o => o.status === 'PENDING_PAYMENT' || o.status === 'WAITING_APPROVAL');
  });

  readonly visibleVouchers = computed(() => {
    const uname = (this.currentUser()?.username || '').trim().toLowerCase();
    return this.allPublicVouchers().filter(v => {
      const cname = String(v?.campaignName || '');
      const personalMatch = cname.match(/^Voucher Đổi Điểm VIP \(([^)]+)\)$/i);
      if (personalMatch && uname && personalMatch[1].trim().toLowerCase() !== uname) {
        return false;
      }
      return true;
    });
  });

  readonly savedOrPersonalVouchersCount = computed(() =>
    this.visibleVouchers().filter(v => this.isVoucherSaved(v)).length
  );

  readonly vipVouchersCount = computed(() =>
    this.visibleVouchers().filter(v => (v?.targetFeature || '').toUpperCase() === 'VIP_LOYALTY').length
  );

  readonly usedVoucherBookings = computed(() =>
    this.myBookings().filter(b => Boolean(b.voucherCode && b.voucherCode.trim()))
  );

  readonly totalVoucherSavings = computed(() =>
    this.usedVoucherBookings().reduce((sum, b) => sum + Number(b.discountAmount || 0), 0)
  );

  readonly filteredVouchers = computed(() => {
    const cat = this.voucherCategoryFilter();
    if (cat === 'USED') return [];
    const q = this.voucherSearchQuery().trim().toLowerCase();
    return this.visibleVouchers()
      .filter(v => {
        const isVipFeat = (v?.targetFeature || '').toUpperCase() === 'VIP_LOYALTY';
        if (cat === 'SAVED' && !this.isVoucherSaved(v)) return false;
        if (cat === 'VIP' && !isVipFeat) return false;
        if (cat === 'PLATFORM' && isVipFeat) return false;
        if (q) {
          const hay = [v.code, v.campaignName, v.description, v.appliedTargetDisplay, v.targetPropertyNames]
            .filter(Boolean).join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aSaved = this.isVoucherSaved(a) ? 1 : 0;
        const bSaved = this.isVoucherSaved(b) ? 1 : 0;
        if (aSaved !== bSaved) return bSaved - aSaved;
        return Number(b.discountPercent || 0) - Number(a.discountPercent || 0);
      });
  });

  readonly displayedVouchers = computed(() =>
    this.filteredVouchers().slice(0, this.voucherVisibleLimit())
  );

  readonly remainingVouchersCount = computed(() =>
    Math.max(0, this.filteredVouchers().length - this.displayedVouchers().length)
  );

  readonly displayedUsedVouchers = computed(() =>
    this.usedVoucherBookings().slice(0, this.voucherVisibleLimit())
  );

  readonly remainingUsedVouchersCount = computed(() =>
    Math.max(0, this.usedVoucherBookings().length - this.displayedUsedVouchers().length)
  );

  loadMoreVouchers(): void {
    this.voucherVisibleLimit.update(n => n + 6);
  }

  setVoucherCategory(cat: 'ALL' | 'SAVED' | 'PLATFORM' | 'VIP' | 'USED'): void {
    this.voucherCategoryFilter.set(cat);
    this.voucherVisibleLimit.set(6);
  }

  onVoucherSearchChange(q: string): void {
    this.voucherSearchQuery.set(q);
    this.voucherVisibleLimit.set(6);
  }

  // Profile Form State
  showAddressPicker = signal<boolean>(false);

  onLocationSelected(sel: LocationSelection): void {
    if (sel.fullAddress) {
      this.profileForm.patchValue({ address: sel.fullAddress });
    }
  }

  getProfileCompletionPercent(): number {
    if (!this.profileForm) return 0;
    const v = this.profileForm.value || {};
    const fields = [v.firstName, v.lastName, v.phoneNumber, v.birthDate, v.identityCard, v.address];
    const filled = fields.filter(f => f && String(f).trim().length > 0).length;
    return Math.round((filled / fields.length) * 100);
  }

  resetProfileForm(): void {
    const u = this.currentUser();
    if (!u || !this.profileForm) return;
    this.profileForm.patchValue({
      firstName: u.firstName || '',
      lastName: u.lastName || '',
      phoneNumber: u.phoneNumber || '',
      birthDate: u.birthDate || '',
      identityCard: u.identityCard || '',
      address: u.address || ''
    });
    this.profileForm.markAsPristine();
    this.toastService.info('Đã khôi phục lại thông tin đã lưu gần nhất.');
  }
  profileForm!: FormGroup;
  readonly isLoading = signal(false);

  // Password Change & Enhanced Security Center State
  passwordForm!: FormGroup;
  readonly isChangingPassword = signal(false);
  showCurrentPass = signal(false);
  showNewPass = signal(false);
  isRotatingToken = signal(false);

  securityPrefs = signal<{
    loginAlerts: boolean;
    maskSensitiveInfo: boolean;
    autoLockMinutes: number;
    pinEnabled: boolean;
    pinCode?: string;
  }>({
    loginAlerts: true,
    maskSensitiveInfo: false,
    autoLockMinutes: 30,
    pinEnabled: false
  });
  showPinDrawer = signal(false);
  pinInput = signal('');
  pinConfirmInput = signal('');

  readonly currentDeviceInfo = computed(() => {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    let os = 'Máy tính cá nhân';
    if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
    else if (/Windows/i.test(ua)) os = 'Windows';
    else if (/iPhone|iPad/i.test(ua)) os = 'iOS / iPadOS';
    else if (/Android/i.test(ua)) os = 'Android';
    else if (/Linux/i.test(ua)) os = 'Linux';

    let browser = 'Trình duyệt Web';
    if (/Edg\//i.test(ua)) browser = 'Microsoft Edge';
    else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Google Chrome';
    else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Apple Safari';
    else if (/Firefox\//i.test(ua)) browser = 'Mozilla Firefox';

    return { os, browser };
  });

  readonly securityScore = computed(() => {
    const u = this.currentUser();
    const p = this.securityPrefs();
    let score = 20; // Base JWT auth + 10-digit immutable UID
    if (u?.email) score += 20;
    if (u?.phoneNumber) score += 15;
    if (u?.identityCard) score += 10;
    if (p.loginAlerts) score += 15;
    if (p.pinEnabled) score += 15;
    if (p.autoLockMinutes > 0) score += 5;
    const capped = Math.min(100, score);
    if (capped >= 85) return { score: capped, label: 'Rất an toàn', tone: 'good' };
    if (capped >= 65) return { score: capped, label: 'Tốt', tone: 'indigo' };
    return { score: capped, label: 'Nên củng cố', tone: 'warn' };
  });

  // Partner / Host Upgrade State
  readonly hotelNameInput = signal<string>('');
  readonly partnerAddressInput = signal<string>('');
  readonly upgradeReasonInput = signal<string>('');
  readonly upgradeStatus = signal<AgentUpgradeRequest | null>(null);
  readonly isSubmittingUpgrade = signal<boolean>(false);

  onPartnerLocationSelected(sel: LocationSelection): void {
    if (sel.fullAddress) {
      this.partnerAddressInput.set(sel.fullAddress);
    }
  }

  // Computed Avatar & Display Name
  readonly avatarInitials = computed(() => {
    const user = this.currentUser();
    if (!user) return 'U';
    const f = user.firstName ? user.firstName.trim().charAt(0) : '';
    const l = user.lastName ? user.lastName.trim().charAt(0) : '';
    return (f + l).toUpperCase() || user.username.slice(0, 2).toUpperCase();
  });

  readonly displayFullName = computed(() => {
    const u = this.currentUser();
    if (!u) return 'Thành viên SmartStay';
    const full = `${u.firstName || ''} ${u.lastName || ''}`.trim();
    return full || u.username;
  });

  // Booking Statistics & Loyalty Tier (SmartStay Genius)
  readonly totalBookingsCount = computed(() => this.myBookings().length);
  readonly activeBookingsCount = computed(() =>
    this.myBookings().filter(b => ['PENDING', 'CONFIRMED', 'CHECKED_IN'].includes((b.status || '').toUpperCase())).length
  );
  readonly completedBookingsCount = computed(() =>
    this.myBookings().filter(b => (b.status || '').toUpperCase() === 'CHECKED_OUT').length
  );
  readonly totalSpentAmount = computed(() =>
    this.myBookings()
      .filter(b => (b.status || '').toUpperCase() !== 'CANCELLED')
      .reduce((sum, b) => sum + Number(b.totalAmount || 0), 0)
  );

  readonly loyaltyTier = computed(() => {
    const p = this.vipService.profile();
    if (p) {
      return {
        code: p.vipTier,
        name: p.tierName,
        level: p.level,
        discount: p.autoDiscountPercent,
        points: p.vipPoints,
        nextTarget: p.pointsToNextTier,
        nextTierName: p.nextTier?.name || '',
        progress: p.progressPercent,
        badgeClass: p.badgeClass || 'tier-starter',
        icon: p.icon || 'fa-crown'
      };
    }
    const validTrips = this.myBookings().filter(b => (b.status || '').toUpperCase() !== 'CANCELLED').length;
    return {
      code: 'MEMBER',
      name: 'Thành Viên',
      level: 1,
      discount: 0,
      points: 0,
      nextTarget: 2000,
      nextTierName: 'VIP Bạc (Silver)',
      progress: 0,
      badgeClass: 'tier-bronze',
      icon: 'fa-user-check'
    };
  });

  // Filtered Bookings
  readonly filteredBookings = computed(() => {
    const status = this.bookingStatusFilter();
    const q = this.bookingSearchQuery().trim().toLowerCase();
    return this.myBookings().filter(b => {
      if (status !== 'ALL' && (b.status || '').toUpperCase() !== status) return false;
      if (q) {
        const propName = this.getPropertyName(b.propertyId).toLowerCase();
        const code = `#bk-${b.id}`;
        const room = (b.roomNumber || '').toLowerCase();
        const guest = (b.customerName || '').toLowerCase();
        return code.includes(q) || propName.includes(q) || room.includes(q) || guest.includes(q);
      }
      return true;
    });
  });

  readonly displayedBookings = computed(() =>
    this.filteredBookings().slice(0, this.bookingVisibleLimit())
  );

  readonly remainingBookingsCount = computed(() =>
    Math.max(0, this.filteredBookings().length - this.displayedBookings().length)
  );

  loadMoreBookings(): void {
    this.bookingVisibleLimit.update(n => n + 6);
  }

  setBookingStatusFilter(status: string): void {
    this.bookingStatusFilter.set(status);
    this.bookingVisibleLimit.set(6);
  }

  onBookingSearchChange(q: string): void {
    this.bookingSearchQuery.set(q);
    this.bookingVisibleLimit.set(6);
  }

  // Wishlisted Room Cards
  readonly wishlistedListings = computed(() => {
    const ids = this.wishlistService.ids();
    if (ids.length === 0) return [];
    return this.listings().filter(l => ids.includes(l.id) || (l.roomId != null && ids.includes(l.roomId)));
  });

  // Filtered Notifications
  readonly readNotificationsCount = computed(() =>
    this.notificationService.notifications().filter(n => n.read).length
  );

  readonly filteredNotifications = computed(() => {
    const all = this.notificationService.notifications();
    const status = this.notifFilter();
    const cat = this.notifCategory();
    const q = this.notifSearch().trim().toLowerCase();
    return all.filter(n => {
      if (status === 'UNREAD' && n.read) return false;
      if (cat !== 'ALL' && this.getNotifCategory(n).key !== cat) return false;
      if (q) {
        const hay = `${n.title || ''} ${n.message || ''} ${n.time || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  readonly displayedNotifications = computed(() =>
    this.filteredNotifications().slice(0, this.notifVisibleLimit())
  );

  readonly remainingNotificationsCount = computed(() =>
    Math.max(0, this.filteredNotifications().length - this.displayedNotifications().length)
  );

  loadMoreNotifications(): void {
    this.notifVisibleLimit.update(n => n + 10);
  }

  setNotifFilter(f: 'ALL' | 'UNREAD'): void {
    this.notifFilter.set(f);
    this.notifVisibleLimit.set(10);
  }

  setNotifCategory(c: 'ALL' | 'BOOKING' | 'VIP_PROMO' | 'SUPPORT' | 'SYSTEM'): void {
    this.notifCategory.set(c);
    this.notifVisibleLimit.set(10);
  }

  onNotifSearchChange(q: string): void {
    this.notifSearch.set(q);
    this.notifVisibleLimit.set(10);
  }

  getNotifCategory(n: AppNotification): { key: 'BOOKING' | 'VIP_PROMO' | 'SUPPORT' | 'SYSTEM'; label: string; icon: string } {
    const raw = `${n.type || ''} ${n.title || ''} ${n.message || ''}`.toLowerCase();
    if (raw.includes('support') || raw.includes('cskh') || raw.includes('khiếu nại') || raw.includes('hoàn tiền') || raw.includes('refund')) {
      return { key: 'SUPPORT', label: 'CSKH & Hoàn tiền', icon: 'fa-headset' };
    }
    if (raw.includes('vip') || raw.includes('voucher') || raw.includes('ưu đãi') || raw.includes('điểm') || raw.includes('khuyến mãi')) {
      return { key: 'VIP_PROMO', label: 'VIP & Ưu đãi', icon: 'fa-crown' };
    }
    if (raw.includes('book') || raw.includes('đặt phòng') || raw.includes('check-in') || raw.includes('check-out') || raw.includes('nhận phòng') || raw.includes('trả phòng') || raw.includes('phòng')) {
      return { key: 'BOOKING', label: 'Đặt phòng', icon: 'fa-suitcase-rolling' };
    }
    return { key: 'SYSTEM', label: 'Hệ thống', icon: 'fa-bell' };
  }

  markSingleNotifRead(notif: AppNotification, event: Event): void {
    event.stopPropagation();
    if (!notif.read) {
      this.notificationService.markAsRead(notif);
    }
  }

  refreshNotifications(): void {
    this.isRefreshingNotifs.set(true);
    this.notificationService.loadNotifications();
    setTimeout(() => this.isRefreshingNotifs.set(false), 500);
  }

  // Password Strength Indicator & Checklist
  getPasswordRules(): { minLen: boolean; upperLower: boolean; hasNum: boolean; matches: boolean } {
    const np = String(this.passwordForm?.get('newPassword')?.value || '');
    const cp = String(this.passwordForm?.get('confirmPassword')?.value || '');
    return {
      minLen: np.length >= 8,
      upperLower: /[A-Z]/.test(np) && /[a-z]/.test(np),
      hasNum: /\d/.test(np),
      matches: np.length >= 6 && np === cp
    };
  }

  generateStrongPassword(): void {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$!';
    let pwd = 'Sm';
    for (let i = 0; i < 10; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (!/\d/.test(pwd)) pwd += '8';
    this.passwordForm.patchValue({ newPassword: pwd, confirmPassword: pwd });
    this.showNewPass.set(true);
    if (navigator.clipboard) navigator.clipboard.writeText(pwd).catch(() => {});
    this.toastService.success('Đã tạo mật khẩu mạnh 12 ký tự và sao chép vào bộ nhớ tạm!');
  }

  private securityPrefsKey(): string {
    const uid = this.currentUser()?.userUid || this.currentUser()?.username || 'guest';
    return `smartstay_sec_prefs_${uid}`;
  }

  private loadSecurityPrefs(): void {
    try {
      const raw = localStorage.getItem(this.securityPrefsKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        this.securityPrefs.update(cur => ({ ...cur, ...parsed }));
      }
    } catch {}
  }

  updateSecurityPref<K extends 'loginAlerts' | 'maskSensitiveInfo' | 'autoLockMinutes'>(
    key: K,
    value: boolean | number
  ): void {
    this.securityPrefs.update(cur => {
      const next = { ...cur, [key]: value };
      try { localStorage.setItem(this.securityPrefsKey(), JSON.stringify(next)); } catch {}
      return next;
    });
    this.toastService.success('Đã cập nhật thiết lập bảo mật tài khoản.');
  }

  saveSecurityPin(): void {
    const p1 = this.pinInput().trim();
    const p2 = this.pinConfirmInput().trim();
    if (!/^\d{6}$/.test(p1)) {
      this.toastService.error('Mã PIN bảo mật cần gồm đúng 6 chữ số.');
      return;
    }
    if (p1 !== p2) {
      this.toastService.error('Mã PIN xác nhận không khớp.');
      return;
    }
    this.securityPrefs.update(cur => {
      const next = { ...cur, pinEnabled: true, pinCode: btoa(p1) };
      try { localStorage.setItem(this.securityPrefsKey(), JSON.stringify(next)); } catch {}
      return next;
    });
    this.pinInput.set('');
    this.pinConfirmInput.set('');
    this.showPinDrawer.set(false);
    this.toastService.success('Đã bật mã PIN bảo mật 6 chữ số thành công!');
  }

  disableSecurityPin(): void {
    this.securityPrefs.update(cur => {
      const next = { ...cur, pinEnabled: false, pinCode: undefined };
      try { localStorage.setItem(this.securityPrefsKey(), JSON.stringify(next)); } catch {}
      return next;
    });
    this.showPinDrawer.set(false);
    this.toastService.info('Đã tắt mã PIN bảo mật 6 chữ số.');
  }

  rotateSecurityToken(): void {
    this.isRotatingToken.set(true);
    this.authService.refreshToken().subscribe({
      next: () => {
        this.isRotatingToken.set(false);
        this.toastService.success('Đã xoay vòng và làm mới phiên JWT bảo mật thành công!');
      },
      error: () => {
        this.isRotatingToken.set(false);
        this.toastService.info('Phiên đăng nhập hiện tại của bạn vẫn đang hợp lệ và an toàn.');
      }
    });
  }

  exportMyProfileData(): void {
    const u = this.currentUser();
    const payload = {
      exportedAt: new Date().toISOString(),
      account: {
        userUid: u?.userUid || null,
        username: u?.username || null,
        fullName: this.displayFullName(),
        email: u?.email || null,
        phoneNumber: u?.phoneNumber || null,
        role: u?.subRole || u?.role || null,
        vipTier: this.loyaltyTier().name,
        vipPoints: this.loyaltyTier().points,
        createdAt: u?.createdAt || null
      },
      summary: {
        totalBookings: this.totalBookingsCount(),
        completedTrips: this.completedBookingsCount(),
        totalSpentVnd: this.totalSpentAmount(),
        savedWishlistCount: this.wishlistService.count()
      }
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartstay-account-${u?.username || 'user'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.toastService.success('Đã tải xuống bản sao dữ liệu tài khoản của bạn (.json).');
  }

  readonly newPasswordStrength = computed(() => {
    const val = this.passwordForm?.get('newPassword')?.value || '';
    if (!val) return { score: 0, label: '', color: '' };
    let score = 0;
    if (val.length >= 6) score += 25;
    if (val.length >= 10) score += 25;
    if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score += 25;
    if (/\d/.test(val) || /[^A-Za-z0-9]/.test(val)) score += 25;
    if (score <= 25) return { score, label: 'Yếu', color: '#ef4444' };
    if (score <= 50) return { score, label: 'Trung bình', color: '#f59e0b' };
    if (score <= 75) return { score, label: 'Khá mạnh', color: '#3b82f6' };
    return { score, label: 'Rất mạnh', color: '#10b981' };
  });

  ngOnInit(): void {
    this.initForms();
    this.loadSecurityPrefs();
    this.refreshUserFromServer();
    this.loadStorefrontCatalog();
    this.loadMyBookings();
    this.checkUpgradeStatus();
    this.loadSavedVoucherCodes();
    this.loadAllVouchers();
    this.loadVipClubData();

    this.route.queryParams.subscribe(params => {
      if (params['upgrade'] === 'true') {
        if (this.currentUser()?.role === 'USER') {
          this.activeTab.set('partner');
        } else {
          this.activeTab.set('hub');
        }
      } else if (params['tab']) {
        const t = params['tab'] as UserHubTab;
        if (t === 'partner' && this.currentUser()?.role !== 'USER') {
          this.activeTab.set('hub');
        } else if (['hub', 'vip', 'bookings', 'vouchers', 'wishlist', 'notifications', 'support', 'profile', 'security', 'partner'].includes(t)) {
          this.activeTab.set(t);
        }
      } else {
        this.activeTab.set('hub');
      }
    });
  }

  loadVipClubData(): void {
    this.vipService.loadMyProfile().subscribe();
    this.vipService.loadMonthlyVipUsage().subscribe();
    this.vipService.loadExclusiveVipVouchers().subscribe(list => this.vipExclusiveVouchers.set(list || []));
  }

  syncVipPointsFromBookings(): void {
    this.isSyncingVip.set(true);
    this.vipService.syncFromBookings().subscribe({
      next: p => {
        this.isSyncingVip.set(false);
        const trips = p.verifiedCheckedOutTrips ?? p.vipCompletedTrips ?? 0;
        const earned = p.newlyEarnedPoints ?? 0;
        const detail = earned > 0 ? ` (+${earned.toLocaleString()} điểm mới)` : '';
        this.toastService.success(
          `Đã xác thực ${trips} chuyến hoàn tất (CHECKED_OUT). Hạng hiện tại: ${p.tierName}${detail}.`
        );
      },
      error: err => {
        this.isSyncingVip.set(false);
        this.toastService.error(err?.error?.message || 'Không thể đồng bộ điểm thưởng VIP lúc này.');
      }
    });
  }

  activateVipPass(pass: VipPassSpec): void {
    this.busyVipPass.set(pass.passCode);
    this.vipService.createVipPassOrder(pass.passCode).subscribe({
      next: res => {
        this.busyVipPass.set(null);
        this.passTransferRefInput.set('');
        this.activePassOrderModal.set(res.order);
        this.toastService.info(res.message || `Đã tạo đơn mua ${pass.name}. Vui lòng thanh toán để kích hoạt.`);
      },
      error: err => {
        this.busyVipPass.set(null);
        this.toastService.error(err?.error?.message || 'Không thể tạo đơn mua gói VIP Pass.');
      }
    });
  }

  openPassOrderPaymentModal(order: VipPassOrder): void {
    this.passTransferRefInput.set(order.transferReference || '');
    this.activePassOrderModal.set(order);
  }

  closePassOrderModal(): void {
    this.activePassOrderModal.set(null);
  }

  confirmPassOrderTransfer(): void {
    const order = this.activePassOrderModal();
    if (!order) return;
    this.isSubmittingPassPayment.set(true);
    this.vipService.confirmVipPassPayment(order.id, this.passTransferRefInput().trim()).subscribe({
      next: res => {
        this.isSubmittingPassPayment.set(false);
        this.activePassOrderModal.set(null);
        this.toastService.success(res.message || 'Đã gửi xác nhận chuyển khoản! Chờ Ban Quản Trị duyệt.');
      },
      error: err => {
        this.isSubmittingPassPayment.set(false);
        this.toastService.error(err?.error?.message || 'Không thể xác nhận thanh toán.');
      }
    });
  }

  cancelPassOrder(order: VipPassOrder): void {
    if (!confirm(`Hủy đơn mua gói ${order.passName} (${order.orderCode})?`)) return;
    this.vipService.cancelVipPassOrder(order.id).subscribe({
      next: res => {
        if (this.activePassOrderModal()?.id === order.id) {
          this.activePassOrderModal.set(null);
        }
        this.toastService.info(res.message || 'Đã hủy đơn mua gói VIP.');
      },
      error: err => {
        this.toastService.error(err?.error?.message || 'Không thể hủy đơn.');
      }
    });
  }

  copyPaymentText(label: string, value: string): void {
    if (!value) return;
    navigator.clipboard?.writeText(value).then(() => {
      this.toastService.success(`Đã sao chép ${label}: ${value}`);
    });
  }

  getPassOrderStatusLabel(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'PENDING_PAYMENT': return 'Chờ thanh toán';
      case 'WAITING_APPROVAL': return 'Chờ Admin duyệt';
      case 'APPROVED': return 'Đã kích hoạt';
      case 'REJECTED': return 'Bị từ chối';
      case 'CANCELLED': return 'Đã hủy';
      default: return status;
    }
  }

  redeemVipPoints(pack: VipRewardPackSpec): void {
    if ((this.vipService.vipPoints() || 0) < pack.pointsCost) {
      this.toastService.warning(`Bạn cần ${pack.pointsCost.toLocaleString()} điểm VIP để đổi gói này.`);
      return;
    }
    this.busyRedeemPack.set(pack.packCode);
    this.vipService.redeemPointsForVoucher(pack.packCode).subscribe({
      next: res => {
        this.busyRedeemPack.set(null);
        this.lastRedeemedCode.set(res?.voucherCode || null);
        if (res?.voucherCode) {
          this.addSavedVoucherCode(res.voucherCode);
        }
        this.toastService.success(res?.message || 'Đổi điểm lấy voucher VIP thành công!');
        this.vipService.loadExclusiveVipVouchers().subscribe(list => this.vipExclusiveVouchers.set(list || []));
        this.loadAllVouchers();
      },
      error: err => {
        this.busyRedeemPack.set(null);
        this.toastService.error(err?.error?.message || 'Không thể đổi điểm thưởng.');
      }
    });
  }

  copyVipVoucherCode(code: string): void {
    if (navigator.clipboard) navigator.clipboard.writeText(code);
    this.toastService.success(`Đã sao chép mã VIP "${code}" — dán vào mục Mã khuyến mãi khi đặt phòng!`);
  }

  openHub(): void {
    this.activeTab.set('hub');
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: null, upgrade: null },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  setTab(tab: UserHubTab): void {
    if (tab === 'hub') {
      this.openHub();
      return;
    }
    if (tab === 'partner' && this.currentUser()?.role !== 'USER') {
      this.openHub();
      return;
    }
    this.activeTab.set(tab);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (tab === 'bookings') {
      this.loadMyBookings();
    } else if (tab === 'vouchers') {
      this.loadAllVouchers();
    } else if (tab === 'vip') {
      this.loadVipClubData();
    } else if (tab === 'partner') {
      this.checkUpgradeStatus();
    }
  }

  // =========================================================
  // VOUCHER WALLET MANAGEMENT
  // =========================================================
  private getSavedVouchersStorageKey(): string {
    const uname = this.currentUser()?.username || 'guest';
    return `smartstay_saved_vouchers_v1_${uname}`;
  }

  private loadSavedVoucherCodes(): void {
    try {
      const raw = localStorage.getItem(this.getSavedVouchersStorageKey());
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        this.savedVoucherCodes.set(parsed.map(c => String(c).toUpperCase()));
      }
    } catch {
      this.savedVoucherCodes.set([]);
    }
  }

  private persistSavedVoucherCodes(codes: string[]): void {
    this.savedVoucherCodes.set(codes);
    try {
      localStorage.setItem(this.getSavedVouchersStorageKey(), JSON.stringify(codes));
    } catch {}
  }

  private addSavedVoucherCode(code: string): void {
    const norm = (code || '').trim().toUpperCase();
    if (!norm) return;
    const current = this.savedVoucherCodes();
    if (!current.includes(norm)) {
      this.persistSavedVoucherCodes([norm, ...current]);
    }
  }

  loadAllVouchers(): void {
    this.isLoadingVouchers.set(true);
    this.http.get<any[]>(`${this.stayApiUrl}/vouchers/public`).subscribe({
      next: list => {
        this.allPublicVouchers.set(list || []);
        this.isLoadingVouchers.set(false);
      },
      error: () => {
        this.isLoadingVouchers.set(false);
      }
    });
  }

  isPersonalVipVoucher(v: any): boolean {
    const uname = (this.currentUser()?.username || '').trim().toLowerCase();
    const cname = String(v?.campaignName || '').toLowerCase();
    return Boolean(uname && cname.includes(`(${uname})`));
  }

  isVoucherSaved(v: any): boolean {
    if (!v?.code) return false;
    return this.isPersonalVipVoucher(v) || this.savedVoucherCodes().includes(String(v.code).toUpperCase());
  }

  toggleSaveVoucher(v: any): void {
    const code = String(v?.code || '').trim().toUpperCase();
    if (!code) return;
    if (this.isPersonalVipVoucher(v)) {
      this.toastService.info('Mã đổi điểm VIP cá nhân luôn được giữ sẵn trong ví của bạn.');
      return;
    }
    const current = this.savedVoucherCodes();
    if (current.includes(code)) {
      this.persistSavedVoucherCodes(current.filter(c => c !== code));
      this.toastService.info(`Đã bỏ lưu mã ${code} khỏi ví.`);
    } else {
      this.persistSavedVoucherCodes([code, ...current]);
      this.toastService.success(`Đã lưu mã ${code} vào ví ưu đãi!`);
    }
  }

  saveManualVoucherCode(): void {
    const code = this.saveVoucherCodeInput().trim().toUpperCase();
    if (!code) {
      this.toastService.warning('Vui lòng nhập mã khuyến mãi cần lưu.');
      return;
    }
    const localMatch = this.visibleVouchers().find(v => String(v.code || '').toUpperCase() === code);
    if (localMatch) {
      this.addSavedVoucherCode(code);
      this.saveVoucherCodeInput.set('');
      this.voucherCategoryFilter.set('SAVED');
      this.toastService.success(`Đã lưu mã "${code}" (-${localMatch.discountPercent}%) vào ví ưu đãi!`);
      return;
    }
    this.isValidatingVoucherCode.set(true);
    this.http.post<any>(`${this.stayApiUrl}/vouchers/validate`, {
      code,
      bookingAmount: 10000000,
      userVipTier: this.vipService.vipTier()
    }).subscribe({
      next: res => {
        this.isValidatingVoucherCode.set(false);
        if (res?.valid) {
          this.addSavedVoucherCode(code);
          this.saveVoucherCodeInput.set('');
          this.loadAllVouchers();
          this.voucherCategoryFilter.set('SAVED');
          this.toastService.success(`Đã xác thực và lưu mã "${code}" vào ví ưu đãi!`);
        } else {
          this.toastService.warning(res?.message || `Mã "${code}" chưa hợp lệ hoặc đã hết hạn.`);
        }
      },
      error: err => {
        this.isValidatingVoucherCode.set(false);
        this.toastService.error(err?.error?.message || `Không tìm thấy mã ưu đãi "${code}".`);
      }
    });
  }

  useVoucherForBooking(code: string): void {
    const norm = (code || '').trim().toUpperCase();
    if (!norm) return;
    navigator.clipboard?.writeText(norm);
    try {
      sessionStorage.setItem('smartstay_pending_voucher_code', norm);
    } catch {}
    this.toastService.success(`Đã sao chép mã "${norm}" — chọn phòng và dán ở bước thanh toán!`);
    this.router.navigate(['/search']);
  }

  getVoucherRemainingSlots(v: any): string {
    if (!v || v.usageLimitType === 'UNLIMITED' || !v.maxUsageCount) return 'Không giới hạn lượt';
    const left = Math.max(0, Number(v.maxUsageCount) - Number(v.usedCount || 0));
    return `Còn ${left}/${v.maxUsageCount} lượt`;
  }

  private refreshUserFromServer(): void {
    const u = this.currentUser();
    if (!u?.id) return;
    this.userService.getUserById(u.id).subscribe({
      next: fresh => {
        this.authService.updateCurrentUserSignal(fresh);
        this.profileForm.patchValue({
          firstName: fresh.firstName || '',
          lastName: fresh.lastName || '',
          phoneNumber: fresh.phoneNumber || '',
          identityCard: fresh.identityCard || '',
          address: fresh.address || '',
          birthDate: fresh.birthDate || ''
        });
      },
      error: () => {}
    });
  }

  private initForms(): void {
    const user = this.currentUser();
    this.profileForm = this.fb.group({
      firstName: [user?.firstName || '', [Validators.required, Validators.maxLength(50)]],
      lastName: [user?.lastName || '', [Validators.required, Validators.maxLength(50)]],
      phoneNumber: [user?.phoneNumber || '', [Validators.maxLength(20)]],
      identityCard: [user?.identityCard || '', [Validators.maxLength(32)]],
      address: [user?.address || '', [Validators.maxLength(255)]],
      birthDate: [user?.birthDate || '']
    });

    this.passwordForm = this.fb.group({
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    });

    this.hotelNameInput.set(`${user?.firstName || user?.username || 'SmartStay'} Residence`);
    this.upgradeReasonInput.set('Tôi muốn đăng ký kinh doanh khách sạn / homestay và quản lý vận hành phòng trên nền tảng SmartStay.');
  }

  loadStorefrontCatalog(): void {
    this.http.get<PropertySummary[]>(`${this.stayApiUrl}/properties`).subscribe({
      next: data => this.properties.set(data || []),
      error: () => {}
    });
    this.http.get<StorefrontListingCard[]>(`${this.stayApiUrl}/marketplace-listings`).subscribe({
      next: data => this.listings.set(data || []),
      error: () => {}
    });
  }

  loadMyBookings(): void {
    const user = this.currentUser();
    this.isLoadingBookings.set(true);
    const phoneParam = user?.phoneNumber ? `?phone=${encodeURIComponent(user.phoneNumber)}` : '';
    this.http.get<UserBookingItem[]>(`${this.stayApiUrl}/bookings/my${phoneParam}`).subscribe({
      next: data => {
        this.myBookings.set(data || []);
        this.isLoadingBookings.set(false);
      },
      error: () => {
        this.myBookings.set([]);
        this.isLoadingBookings.set(false);
      }
    });
    this.loadMyReviews();
  }

  // =========================================================
  // CUSTOMER REVIEW MODAL & SUBMISSION
  // =========================================================
  reviewedBookingIds = signal<Set<number>>(new Set());
  reviewingBooking = signal<UserBookingItem | null>(null);
  reviewRatingInput = signal<number>(5);
  reviewCommentInput = signal<string>('');
  isSubmittingBookingReview = signal<boolean>(false);

  loadMyReviews(): void {
    this.http.get<any[]>(`${this.stayApiUrl}/reviews/my`).subscribe({
      next: rows => {
        const ids = new Set<number>();
        (rows || []).forEach(r => { if (r.bookingId) ids.add(Number(r.bookingId)); });
        this.reviewedBookingIds.set(ids);
      },
      error: () => {}
    });
  }

  hasReviewedBooking(b: UserBookingItem): boolean {
    return this.reviewedBookingIds().has(Number(b.id));
  }

  canReviewBooking(b: UserBookingItem): boolean {
    const s = (b.status || '').toUpperCase();
    return s !== 'CANCELLED' && !this.hasReviewedBooking(b);
  }

  openReviewModal(b: UserBookingItem): void {
    this.reviewingBooking.set(b);
    this.reviewRatingInput.set(5);
    this.reviewCommentInput.set('');
  }

  closeReviewModal(): void {
    this.reviewingBooking.set(null);
  }

  submitBookingReview(): void {
    const target = this.reviewingBooking();
    if (!target) return;
    const comment = this.reviewCommentInput().trim();
    if (comment.length < 5) {
      this.toastService.warning('Vui lòng nhập nhận xét ít nhất 5 ký tự.');
      return;
    }
    const user = this.currentUser();
    this.isSubmittingBookingReview.set(true);
    this.http.post<any>(`${this.stayApiUrl}/reviews`, {
      bookingId: target.id,
      propertyId: target.propertyId,
      roomId: target.roomId,
      hotelName: this.getPropertyName(target.propertyId),
      userName: user ? `${user.lastName || ''} ${user.firstName || ''}`.trim() || user.username : 'Khách hàng',
      rating: this.reviewRatingInput(),
      comment
    }).subscribe({
      next: () => {
        this.isSubmittingBookingReview.set(false);
        this.toastService.success('Cảm ơn bạn đã đánh giá chuyến đi! Phản hồi đã được lưu.');
        this.reviewedBookingIds.update(set => {
          const next = new Set(set);
          next.add(Number(target.id));
          return next;
        });
        this.closeReviewModal();
      },
      error: err => {
        this.isSubmittingBookingReview.set(false);
        this.toastService.error(err?.error?.message || 'Không thể gửi đánh giá.');
      }
    });
  }

  // =========================================================
  // BOOKING HELPERS & ACTIONS
  // =========================================================
  getPropertyName(propertyId?: number): string {
    if (!propertyId) return 'Cơ sở SmartStay';
    const prop = this.properties().find(p => p.id === propertyId);
    return prop ? prop.name : `Cơ sở #${propertyId}`;
  }

  getPropertyAddress(propertyId?: number): string {
    if (!propertyId) return '';
    const prop = this.properties().find(p => p.id === propertyId);
    return prop ? [prop.address, prop.city].filter(Boolean).join(', ') : '';
  }

  getBookingImage(booking: UserBookingItem): string {
    const match = this.listings().find(
      l => l.roomId === booking.roomId || l.id === booking.roomId || (booking.propertyId && l.propertyId === booking.propertyId)
    );
    return match?.imageUrl || 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80';
  }

  getListingRouteId(booking: UserBookingItem): number {
    const match = this.listings().find(l => l.roomId === booking.roomId || l.id === booking.roomId);
    return match ? match.id : booking.roomId;
  }

  getStatusMeta(status?: string): { label: string; cls: string; icon: string } {
    switch ((status || '').toUpperCase()) {
      case 'PENDING':
        return { label: 'Chờ xác nhận', cls: 'status-pending', icon: 'fa-clock' };
      case 'CONFIRMED':
        return { label: 'Đã xác nhận', cls: 'status-confirmed', icon: 'fa-check-circle' };
      case 'CHECKED_IN':
        return { label: 'Đang lưu trú', cls: 'status-checked-in', icon: 'fa-key' };
      case 'CHECKED_OUT':
        return { label: 'Đã hoàn thành', cls: 'status-checked-out', icon: 'fa-flag-checkered' };
      case 'CANCELLED':
        return { label: 'Đã hủy', cls: 'status-cancelled', icon: 'fa-ban' };
      default:
        return { label: status || 'Khác', cls: 'status-pending', icon: 'fa-circle-info' };
    }
  }

  canCancelBooking(booking: UserBookingItem): boolean {
    const st = (booking.status || '').toUpperCase();
    return st === 'PENDING' || st === 'CONFIRMED';
  }

  openBookingDetail(booking: UserBookingItem): void {
    this.selectedBookingDetail.set(booking);
  }

  closeBookingDetail(): void {
    this.selectedBookingDetail.set(null);
  }

  printBookingReceipt(): void {
    window.print();
  }

  openCancelModal(booking: UserBookingItem): void {
    this.cancellingBooking.set(booking);
    this.cancelReasonInput.set('Thay đổi lịch trình cá nhân');
  }

  closeCancelModal(): void {
    this.cancellingBooking.set(null);
  }

  confirmCancelBooking(): void {
    const target = this.cancellingBooking();
    if (!target) return;
    this.isCancelling.set(true);
    const user = this.currentUser();
    this.http.put<UserBookingItem>(`${this.stayApiUrl}/bookings/${target.id}/cancel-my`, {
      reason: this.cancelReasonInput().trim(),
      phone: user?.phoneNumber || ''
    }).subscribe({
      next: updated => {
        this.myBookings.update(list => list.map(b => b.id === updated.id ? updated : b));
        if (this.selectedBookingDetail()?.id === updated.id) {
          this.selectedBookingDetail.set(updated);
        }
        this.isCancelling.set(false);
        this.cancellingBooking.set(null);
        this.toastService.success(`Đã hủy đơn đặt phòng #BK-${updated.id} thành công.`);
      },
      error: err => {
        this.isCancelling.set(false);
        this.toastService.error(err?.error?.message || 'Không thể hủy đơn đặt phòng này.');
      }
    });
  }

  // =========================================================
  // WISHLIST ACTIONS
  // =========================================================
  removeWishlistItem(listing: StorefrontListingCard): void {
    this.wishlistService.remove(listing.id);
    if (listing.roomId) this.wishlistService.remove(listing.roomId);
    this.toastService.info('Đã bỏ phòng khỏi danh sách yêu thích.');
  }

  clearAllWishlist(): void {
    this.wishlistService.clearAll();
    this.toastService.info('Đã xóa toàn bộ danh sách phòng đã lưu.');
  }

  // =========================================================
  // NOTIFICATIONS ACTIONS
  // =========================================================
  onNotificationClick(notif: AppNotification): void {
    if (!notif.read) {
      this.notificationService.markAsRead(notif);
    }
    if (notif.targetUrl) {
      this.router.navigateByUrl(notif.targetUrl);
    }
  }

  markAllNotifsRead(): void {
    this.notificationService.markAllAsRead();
    this.toastService.success('Đã đánh dấu tất cả thông báo là đã đọc.');
  }

  deleteNotification(notif: AppNotification, event: Event): void {
    this.notificationService.deleteNotification(notif, event);
  }

  // =========================================================
  // PROFILE UPDATE
  // =========================================================
  onSubmitProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }
    const user = this.currentUser();
    if (!user?.id) return;

    this.isLoading.set(true);
    const payload = {
      firstName: this.profileForm.get('firstName')?.value?.trim(),
      lastName: this.profileForm.get('lastName')?.value?.trim(),
      phoneNumber: this.profileForm.get('phoneNumber')?.value?.trim(),
      identityCard: this.profileForm.get('identityCard')?.value?.trim(),
      address: this.profileForm.get('address')?.value?.trim(),
      birthDate: this.profileForm.get('birthDate')?.value || null
    };

    this.userService.updateUser(user.id, payload).subscribe({
      next: updatedUser => {
        this.authService.updateCurrentUserSignal(updatedUser);
        this.isLoading.set(false);
        this.toastService.success('Cập nhật hồ sơ cá nhân thành công!');
      },
      error: err => {
        this.isLoading.set(false);
        this.toastService.error(err?.error?.message || 'Không thể cập nhật hồ sơ. Vui lòng thử lại.');
      }
    });
  }

  // =========================================================
  // SECURITY: CHANGE PASSWORD
  // =========================================================
  onSubmitChangePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    const currentPass = this.passwordForm.get('currentPassword')?.value;
    const newPass = this.passwordForm.get('newPassword')?.value;
    const confirmPass = this.passwordForm.get('confirmPassword')?.value;

    if (newPass !== confirmPass) {
      this.toastService.error('Mật khẩu xác nhận không khớp!');
      return;
    }

    this.isChangingPassword.set(true);
    this.userService.changePassword(currentPass, newPass).subscribe({
      next: res => {
        this.isChangingPassword.set(false);
        this.passwordForm.reset();
        this.toastService.success(res?.message || 'Đổi mật khẩu thành công!');
      },
      error: err => {
        this.isChangingPassword.set(false);
        this.toastService.error(err?.error?.message || 'Đổi mật khẩu thất bại. Kiểm tra lại mật khẩu hiện tại.');
      }
    });
  }

  // =========================================================
  // PARTNER / HOST UPGRADE
  // =========================================================
  checkUpgradeStatus(): void {
    this.upgradeService.getMyStatus().subscribe({
      next: req => this.upgradeStatus.set(req),
      error: () => {}
    });
  }

  submitUpgradeRequest(): void {
    if (!this.hotelNameInput().trim()) {
      this.toastService.error('Vui lòng nhập tên cơ sở / khách sạn.');
      return;
    }
    const addr = this.partnerAddressInput().trim();
    const rawReason = this.upgradeReasonInput().trim();
    const combinedReason = addr
      ? `Địa chỉ cơ sở: ${addr}${rawReason ? '\n' + rawReason : ''}`
      : rawReason;

    this.isSubmittingUpgrade.set(true);
    this.upgradeService.submitRequest(this.hotelNameInput().trim(), combinedReason).subscribe({
      next: req => {
        this.upgradeStatus.set(req);
        this.isSubmittingUpgrade.set(false);
        this.notificationService.loadNotifications();
        this.toastService.success('Đã gửi yêu cầu trở thành Đối tác Chủ cơ sở! Vui lòng chờ Admin phê duyệt.');
      },
      error: err => {
        this.isSubmittingUpgrade.set(false);
        this.toastService.error(err?.error?.message || 'Không thể gửi phiếu yêu cầu.');
      }
    });
  }

  // =========================================================
  // UTILITIES
  // =========================================================
  copyUsername(): void {
    const uname = this.currentUser()?.username;
    if (!uname) return;
    navigator.clipboard?.writeText(uname).then(() => {
      this.toastService.info(`Đã sao chép @${uname}`);
    });
  }

  copyUserUid(): void {
    const uid = this.currentUser()?.userUid;
    if (!uid) return;
    navigator.clipboard?.writeText(uid).then(() => {
      this.toastService.info(`Đã sao chép Mã User ID: ${uid}`);
    });
  }

  openBookingComplaint(booking: UserBookingItem): void {
    this.selectedBookingDetail.set(null);
    const isCancelled = (booking.status || '').toUpperCase() === 'CANCELLED';
    this.router.navigate(['/support'], {
      queryParams: {
        new: '1',
        bookingId: booking.id,
        type: isCancelled ? 'REFUND_CLAIM' : 'COMPLAINT',
        reason: isCancelled ? 'CANCELLED_AFTER_PAYMENT' : 'ROOM_NOT_AS_DESCRIBED'
      }
    });
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  goToPortal(): void {
    const role = this.currentUser()?.role;
    if (role === 'ADMIN') {
      this.router.navigate(['/admin']);
    } else if (role === 'AGENT') {
      this.router.navigate(['/agent']);
    }
  }

  onLogout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.toastService.success('Đã đăng xuất thành công.');
        this.router.navigate(['/auth/login']);
      },
      error: () => {
        this.authService.clearSession();
        this.router.navigate(['/auth/login']);
      }
    });
  }
}
