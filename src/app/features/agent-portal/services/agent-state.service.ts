import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { environment } from '../../../../environments/environment';
import {
  Property, Room, RoomType, MarketplaceListing, GuestProfile,
  ServiceItem, ServiceOrder, LeaseContract, HousekeepingTask,
  MaintenanceTicket, DynamicPriceRule, PromotionVoucher,
  LedgerTransaction, Amenity, AgentStaffMember, UserAccountRecord
} from '../../../shared/models/dashboard.models';

@Injectable({
  providedIn: 'root'
})
export class AgentStateService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly apiBaseUrl = environment.apiUrl + '/stay-manager';

  // Current logged in user & role
  currentUser = computed(() => this.authService.currentUserSignal());
  userRole = computed(() => this.authService.userRole());

  // Navigation & Property Selection state
  activeNavTab = signal<string>('HOST_ROOMS');
  selectedPropertyId = signal<number | 'ALL'>('ALL');
  currentPropertySlug = signal<string>('khach-san-muong-thanh');

  // Core Data Collections (Signals)
  properties = signal<Property[]>([]);
  rooms = signal<Room[]>([]);
  roomTypes = signal<RoomType[]>([]);

  marketplaceListings = signal<MarketplaceListing[]>([]);
  guestProfiles = signal<GuestProfile[]>([]);
  bookings = signal<any[]>([]);
  invoices = signal<any[]>([]);
  services = signal<ServiceItem[]>([]);
  serviceOrders = signal<ServiceOrder[]>([]);
  leases = signal<LeaseContract[]>([]);
  housekeepingTasks = signal<HousekeepingTask[]>([]);
  maintenanceTickets = signal<MaintenanceTicket[]>([]);
  vouchers = signal<PromotionVoucher[]>([]);
  pricingRules = signal<DynamicPriceRule[]>([]);
  transactions = signal<LedgerTransaction[]>([]);
  customAmenities = signal<Amenity[]>([]);
  agentStaffList = signal<AgentStaffMember[]>([]);
  userAccounts = signal<UserAccountRecord[]>([]);
  platformCommissionRate = signal<number>(10);
  platformVatRate = signal<number>(10);

  // Computed: Active Property
  selectedProperty = computed(() => {
    const pId = this.selectedPropertyId();
    if (pId !== 'ALL') {
      const found = this.properties().find(p => p.id === Number(pId));
      if (found) return found;
    }
    return this.agentProperties()[0] || this.properties()[0];
  });

  // Computed: Filtered Properties for current Agent
  agentProperties = computed(() => {
    const user = this.currentUser();
    const props = this.properties();
    if (!user) return props;

    const userPropId = user.propertyId ? Number(user.propertyId) : null;
    const propName = user.propertyName ? user.propertyName.toLowerCase().trim() : '';
    const mainAgentId = this.getCurrentMainAgentId();

    return props.filter(p => {
      if (userPropId && p.id === userPropId) return true;
      if (p.agentId && mainAgentId && Number(p.agentId) === Number(mainAgentId)) return true;
      if (propName && p.name && (p.name.toLowerCase().trim() === propName || propName.includes(p.name.toLowerCase().trim()) || p.name.toLowerCase().trim().includes(propName))) return true;
      return false;
    });
  });

  // Helper: Get Main Agent ID
  getCurrentMainAgentId(): number {
    const user = this.currentUser();
    if (!user) return 2;
    if (user.parentAgentId) return Number(user.parentAgentId);
    return Number(user.id);
  }

  // Helper: Get Current Agent Property Name
  getCurrentAgentPropertyName(): string {
    const prop = this.selectedProperty();
    if (prop) return prop.name;
    const user = this.currentUser();
    if (user?.propertyName) return user.propertyName;
    return 'Khách Sạn Mường Thanh';
  }

  // Load All Data dynamically scoped to active property
  loadData(): void {
    const user = this.currentUser();
    const agentId = this.getCurrentMainAgentId();
    const propName = user?.propertyName ? user.propertyName.toLowerCase().trim() : '';

    const currentSel = this.selectedPropertyId();
    const activePropId = (currentSel && currentSel !== 'ALL')
      ? Number(currentSel)
      : (user?.propertyId ? Number(user.propertyId) : null);
    const bundleUrl = activePropId 
      ? `${this.apiBaseUrl}/portal-bundle?propertyId=${activePropId}&agentId=${agentId}`
      : `${this.apiBaseUrl}/portal-bundle?agentId=${agentId}`;

    this.http.get<any>(bundleUrl).subscribe({
      next: (bundle) => {
        if (!bundle || !bundle.properties) {
          this.loadDataFallback();
          return;
        }
        if (bundle.properties && bundle.properties.length > 0) {
          this.properties.set(bundle.properties);

          const explicitlySelected = (currentSel && currentSel !== 'ALL')
            ? bundle.properties.find((p: any) => Number(p.id) === Number(currentSel))
            : null;
          let matchedProp = explicitlySelected
            || bundle.properties.find((p: any) => user?.propertyId && Number(p.id) === Number(user.propertyId));
          if (!matchedProp) {
            matchedProp = bundle.properties.find((p: any) => p.agentId && Number(p.agentId) === Number(agentId));
          }
          if (!matchedProp && propName) {
            matchedProp = bundle.properties.find((p: any) => p.name && (p.name.toLowerCase().trim() === propName || propName.includes(p.name.toLowerCase().trim()) || p.name.toLowerCase().trim().includes(propName)));
          }
          const active = matchedProp || bundle.properties[0];
          if (active && Number(this.selectedPropertyId()) !== Number(active.id)) {
            this.selectedPropertyId.set(active.id);
          }
        }

        if (bundle.roomTypes) this.roomTypes.set(bundle.roomTypes);
        if (bundle.rooms) {
          this.rawRooms = bundle.rooms;
          this.enrichRooms();
        }
        if (bundle.customers) this.guestProfiles.set(bundle.customers);
        if (bundle.bookings) this.bookings.set(bundle.bookings);
        if (bundle.invoices) this.invoices.set(bundle.invoices);
        if (bundle.services) this.services.set(bundle.services);
        if (bundle.serviceOrders) this.serviceOrders.set(bundle.serviceOrders);
        if (bundle.marketplaceListings) this.marketplaceListings.set(bundle.marketplaceListings);
        if (bundle.leases) this.leases.set(bundle.leases);
        if (bundle.maintenanceTickets) this.maintenanceTickets.set(bundle.maintenanceTickets);
        if (bundle.housekeepingTasks) this.housekeepingTasks.set(bundle.housekeepingTasks);
        if (bundle.vouchers) this.vouchers.set(bundle.vouchers);
        if (bundle.pricingRules) this.pricingRules.set(bundle.pricingRules);
        if (bundle.transactions) this.transactions.set(bundle.transactions);
        if (bundle.amenities) this.customAmenities.set(bundle.amenities);
      },
      error: () => {
        this.loadDataFallback();
      }
    });

    this.loadStaffUsers();
    this.loadPlatformSettings();
  }

  loadPlatformSettings(): void {
    this.http.get<any>(environment.apiUrl + '/finance/platform-settings').subscribe({
      next: (res) => {
        if (res) {
          if (res.defaultCommissionRate !== undefined && res.defaultCommissionRate !== null) {
            this.platformCommissionRate.set(Number(res.defaultCommissionRate));
          }
          if (res.vatTaxRate !== undefined && res.vatTaxRate !== null) {
            this.platformVatRate.set(Number(res.vatTaxRate));
          }
        }
      },
      error: () => {}
    });
  }

  private loadDataFallback(): void {
    const user = this.currentUser();
    const agentId = this.getCurrentMainAgentId();
    const propName = user?.propertyName ? user.propertyName.toLowerCase().trim() : '';

    this.http.get<Property[]>(`${this.apiBaseUrl}/properties`).subscribe({
      next: (d) => {
        if (d && d.length > 0) {
          this.properties.set(d);

          let matchedProp = d.find(p => user?.propertyId && Number(p.id) === Number(user.propertyId));
          if (!matchedProp) {
            matchedProp = d.find(p => p.agentId && Number(p.agentId) === Number(agentId));
          }
          if (!matchedProp && propName) {
            matchedProp = d.find(p => p.name && (p.name.toLowerCase().trim() === propName || propName.includes(p.name.toLowerCase().trim()) || p.name.toLowerCase().trim().includes(propName)));
          }
          const activeProp = matchedProp || d[0];
          const activePropId = activeProp.id;

          this.selectedPropertyId.set(activePropId);

          const propQuery = `?propertyId=${activePropId}&agentId=${agentId}`;

          this.http.get<RoomType[]>(`${this.apiBaseUrl}/room-types?propertyId=${activePropId}`).subscribe({
            next: (rt) => {
              if (rt) {
                this.roomTypes.set(rt);
                this.enrichRooms();
              }
            },
            error: () => {}
          });

          this.http.get<Room[]>(`${this.apiBaseUrl}/rooms?propertyId=${activePropId}`).subscribe({
            next: (rooms) => {
              if (rooms) {
                this.rawRooms = rooms;
                this.enrichRooms();
              }
            },
            error: () => {}
          });

          this.http.get<GuestProfile[]>(`${this.apiBaseUrl}/customers${propQuery}`).subscribe({
            next: (customers) => { if (customers) this.guestProfiles.set(customers); },
            error: () => {}
          });

          this.http.get<any[]>(`${this.apiBaseUrl}/bookings${propQuery}`).subscribe({
            next: (bookings) => { if (bookings) this.bookings.set(bookings); },
            error: () => {}
          });

          this.http.get<any[]>(`${this.apiBaseUrl}/invoices${propQuery}`).subscribe({
            next: (invoices) => { if (invoices) this.invoices.set(invoices); },
            error: () => {}
          });

          this.loadServices(activePropId);

          this.http.get<ServiceOrder[]>(`${this.apiBaseUrl}/service-orders${propQuery}`).subscribe({
            next: (orders) => { if (orders) this.serviceOrders.set(orders); },
            error: () => {}
          });

          this.http.get<MarketplaceListing[]>(`${this.apiBaseUrl}/marketplace-listings?propertyId=${activePropId}`).subscribe({
            next: (listings) => { if (listings) this.marketplaceListings.set(listings); },
            error: () => {}
          });

          this.http.get<LeaseContract[]>(`${this.apiBaseUrl}/leases${propQuery}`).subscribe({
            next: (leases) => { if (leases) this.leases.set(leases); },
            error: () => {}
          });

          this.http.get<MaintenanceTicket[]>(`${this.apiBaseUrl}/maintenance-tickets${propQuery}`).subscribe({
            next: (tickets) => { if (tickets) this.maintenanceTickets.set(tickets); },
            error: () => {}
          });

          this.http.get<HousekeepingTask[]>(`${this.apiBaseUrl}/housekeeping${propQuery}`).subscribe({
            next: (tasks) => { if (tasks) this.housekeepingTasks.set(tasks); },
            error: () => {}
          });

          this.http.get<PromotionVoucher[]>(`${this.apiBaseUrl}/vouchers${propQuery}`).subscribe({
            next: (vouchers) => { if (vouchers) this.vouchers.set(vouchers); },
            error: () => {}
          });

          this.http.get<DynamicPriceRule[]>(`${this.apiBaseUrl}/pricing-rules${propQuery}`).subscribe({
            next: (rules) => { if (rules) this.pricingRules.set(rules); },
            error: () => {}
          });

          this.http.get<LedgerTransaction[]>(`${this.apiBaseUrl}/transactions${propQuery}`).subscribe({
            next: (transactions) => { if (transactions) this.transactions.set(transactions); },
            error: () => {}
          });

          this.loadAmenities(activePropId);
        }
      },
      error: () => {}
    });
  }

  loadAmenities(propId?: number): void {
    const targetPropId = propId || this.selectedProperty()?.id;
    const url = targetPropId
      ? `${this.apiBaseUrl}/amenities?propertyId=${targetPropId}`
      : `${this.apiBaseUrl}/amenities`;
    this.http.get<Amenity[]>(url).subscribe({
      next: (list) => { if (list) this.customAmenities.set(list); },
      error: () => {}
    });
  }

  loadFilteredBookings(dateFrom?: string, dateTo?: string, dateField?: string): void {
    const propId = this.selectedProperty()?.id;
    const agentId = this.getCurrentMainAgentId();
    const parts: string[] = [];
    if (propId) parts.push(`propertyId=${encodeURIComponent(String(propId))}`);
    else if (agentId) parts.push(`agentId=${encodeURIComponent(String(agentId))}`);
    if (dateFrom) parts.push(`dateFrom=${encodeURIComponent(dateFrom)}`);
    if (dateTo) parts.push(`dateTo=${encodeURIComponent(dateTo)}`);
    if (dateField) parts.push(`dateField=${encodeURIComponent(dateField)}`);
    const qs = parts.length ? '?' + parts.join('&') : '';
    this.http.get<any[]>(`${this.apiBaseUrl}/bookings${qs}`).subscribe({
      next: (list) => { if (Array.isArray(list)) this.bookings.set(list); },
      error: () => {}
    });
  }

  loadFilteredTransactions(dateFrom?: string, dateTo?: string): void {
    const propId = this.selectedProperty()?.id;
    const agentId = this.getCurrentMainAgentId();
    const parts: string[] = [];
    if (propId) parts.push(`propertyId=${encodeURIComponent(String(propId))}`);
    else if (agentId) parts.push(`agentId=${encodeURIComponent(String(agentId))}`);
    if (dateFrom) parts.push(`dateFrom=${encodeURIComponent(dateFrom)}`);
    if (dateTo) parts.push(`dateTo=${encodeURIComponent(dateTo)}`);
    const qs = parts.length ? '?' + parts.join('&') : '';
    this.http.get<LedgerTransaction[]>(`${this.apiBaseUrl}/transactions${qs}`).subscribe({
      next: (list) => { if (Array.isArray(list)) this.transactions.set(list); },
      error: () => {}
    });
  }

  createAmenity(amenity: Partial<Amenity>, callback?: () => void): void {
    const activePropId = this.selectedProperty()?.id;
    const payload = {
      ...amenity,
      propertyId: activePropId || null,
      category: 'CUSTOM',
      isCustom: true
    };
    this.http.post<Amenity>(`${this.apiBaseUrl}/amenities`, payload).subscribe({
      next: (created) => {
        this.customAmenities.update(list => [created, ...list]);
        this.toastService.success(`Đã lưu tiện ích "${created.name}" vào cơ sở dữ liệu!`);
        if (callback) callback();
      },
      error: () => {
        const fallback: Amenity = {
          id: Date.now(),
          name: amenity.name || 'Tiện ích mới',
          icon: amenity.icon || 'fa-check',
          category: 'CUSTOM',
          isCustom: true,
          propertyId: activePropId
        };
        this.customAmenities.update(list => [fallback, ...list]);
        this.toastService.success(`Đã thêm tiện ích "${fallback.name}"!`);
        if (callback) callback();
      }
    });
  }

  createVoucher(voucher: Partial<PromotionVoucher>, callback?: () => void): void {
    const activePropId = this.selectedProperty()?.id;
    const currentAgentId = this.getCurrentMainAgentId();
    const payload = {
      ...voucher,
      propertyId: activePropId || null,
      agentId: currentAgentId ? Number(currentAgentId) : null
    };

    this.http.post<PromotionVoucher>(`${this.apiBaseUrl}/vouchers`, payload).subscribe({
      next: (created) => {
        this.vouchers.update(list => [created, ...list]);
        const limitText = created.usageLimitType === 'LIMITED' ? `Giới hạn ${created.maxUsageCount} lượt` : 'Số lượng không giới hạn ♾️';
        this.toastService.success(`🏷️ Đã phát hành mã ưu đãi [${created.code}] (${limitText} · Hiệu lực: ${created.validFrom} ➔ ${created.validUntil})!`);
        if (callback) callback();
      },
      error: (err) => {
        console.error('Error creating voucher:', err);
        this.toastService.error('Không thể tạo voucher. Vui lòng kiểm tra lại!');
      }
    });
  }

  deleteVoucher(voucherId: number, callback?: () => void): void {
    this.http.delete(`${this.apiBaseUrl}/vouchers/${voucherId}`).subscribe({
      next: () => {
        this.vouchers.update(list => list.filter(v => v.id !== voucherId));
        this.toastService.success('Đã xóa mã voucher thành công!');
        if (callback) callback();
      },
      error: (err) => {
        console.error('Error deleting voucher:', err);
        this.toastService.error('Không thể xóa voucher!');
      }
    });
  }

  updatePricingRule(ruleId: number, rule: Partial<DynamicPriceRule>, callback?: () => void): void {
    const activePropId = this.selectedProperty()?.id;
    const currentAgentId = this.getCurrentMainAgentId();
    const payload = {
      ...rule,
      propertyId: activePropId || null,
      agentId: currentAgentId ? Number(currentAgentId) : null
    };

    this.http.put<DynamicPriceRule>(`${this.apiBaseUrl}/pricing-rules/${ruleId}`, payload).subscribe({
      next: (updated) => {
        this.pricingRules.update(list => list.map(r => r.id === ruleId ? updated : r));
        this.toastService.success(`Đã cập nhật bảng giá linh hoạt cho hạng phòng [${updated.roomType || ''}]!`);
        if (callback) callback();
      },
      error: (err) => {
        console.error('Error updating pricing rule:', err);
        this.toastService.error('Không thể cập nhật bảng giá!');
      }
    });
  }

  deleteAmenity(amenity: Amenity): void {
    if (amenity.id) {
      this.http.delete(`${this.apiBaseUrl}/amenities/${amenity.id}`).subscribe({
        next: () => {
          this.customAmenities.update(list => list.filter(a => a.id !== amenity.id));
          this.toastService.success(`Đã xóa tiện ích "${amenity.name}"!`);
        },
        error: () => {
          this.customAmenities.update(list => list.filter(a => a.id !== amenity.id));
          this.toastService.success(`Đã xóa tiện ích "${amenity.name}"!`);
        }
      });
    } else {
      this.customAmenities.update(list => list.filter(a => a.name !== amenity.name));
    }
  }

  savePropertyAmenities(amenityNames: string[], callback?: () => void): void {
    const prop = this.selectedProperty();
    if (!prop) return;

    const payload = amenityNames.map(name => ({
      name: name,
      propertyId: prop.id,
      category: 'GENERAL'
    }));

    this.http.post<Amenity[]>(`${this.apiBaseUrl}/amenities/batch?propertyId=${prop.id}`, payload).subscribe({
      next: (list) => {
        if (list) this.customAmenities.set(list);
        this.toastService.success(`🎉 Đã cập nhật ${amenityNames.length} tiện ích cho "${prop.name}"!`);
        if (callback) callback();
      },
      error: () => {
        const fallbacks: Amenity[] = amenityNames.map((name, i) => ({
          id: Date.now() + i,
          name: name,
          propertyId: prop.id,
          category: 'GENERAL'
        }));
        this.customAmenities.set(fallbacks);
        this.toastService.success(`🎉 Đã cập nhật tiện ích cho "${prop.name}"!`);
        if (callback) callback();
      }
    });
  }

  seedDefaultServicesForProperty(propertyId?: number, callback?: () => void): void {
    const propId = propertyId || this.selectedProperty()?.id;
    if (!propId) return;

    const defaultItems = [
      { name: 'Nước khoáng Lavie 500ml', price: 15000, unit: 'Chai', category: 'DRINK', icon: 'fa-bottle-water', propertyId: propId },
      { name: 'Nước ngọt Coca Cola / Pepsi', price: 20000, unit: 'Lon', category: 'DRINK', icon: 'fa-wine-bottle', propertyId: propId },
      { name: 'Bia Heineken / Tiger Silver', price: 30000, unit: 'Lon', category: 'DRINK', icon: 'fa-beer-mug-empty', propertyId: propId },
      { name: 'Mì ly Handy Hảo Hảo', price: 20000, unit: 'Ly', category: 'FOOD', icon: 'fa-bowl-food', propertyId: propId },
      { name: 'Dịch vụ Giặt Sấy Cao Cấp', price: 35000, unit: 'Kg', category: 'LAUNDRY', icon: 'fa-shirt', propertyId: propId },
      { name: 'Thuê xe máy Honda Wave Alpha', price: 120000, unit: 'Ngày', category: 'VEHICLE', icon: 'fa-motorcycle', propertyId: propId }
    ];

    let completed = 0;
    defaultItems.forEach(item => {
      this.http.post<ServiceItem>(`${this.apiBaseUrl}/services`, item).subscribe({
        next: (created) => {
          this.services.update(list => [...list, created]);
          completed++;
          if (completed === defaultItems.length) {
            this.toastService.success('🎉 Đã khởi tạo gói dịch vụ minibar mẫu thành công!');
            if (callback) callback();
          }
        },
        error: () => {
          const fallback = { id: Date.now() + Math.random(), ...item };
          this.services.update(list => [...list, fallback as any]);
          completed++;
          if (completed === defaultItems.length) {
            this.toastService.success('🎉 Đã khởi tạo gói dịch vụ minibar mẫu!');
            if (callback) callback();
          }
        }
      });
    });
  }

  createMarketplaceListing(payload: any, callback?: () => void): void {
    const commission = payload.commissionRatePercent ?? this.platformCommissionRate() ?? 10;
    const finalPrice = payload.otaPrice || 0;
    const body = {
      ...payload,
      finalOnlinePrice: finalPrice,
      isListedOnline: true,
      instantBooking: payload.instantBooking ?? true,
      viewsCount: 0,
      wishlistCount: 0,
      totalBookingsCount: 0,
      rating: 5.0,
      reviewsCount: 0,
      rankBadge: payload.rankBadge || 'NEW_LISTING',
      isFeaturedBoosted: false,
      commissionRatePercent: commission,
      cancellationPolicy: payload.cancellationPolicy || 'FREE_24H'
    };

    this.http.post<MarketplaceListing>(`${this.apiBaseUrl}/marketplace-listings`, body).subscribe({
      next: (created) => {
        this.marketplaceListings.update(list => [created, ...list]);
        this.toastService.success(`🎉 Đã đăng phòng "${created.title || created.roomNumber}" lên sàn SmartStay thành công!`);
        if (callback) callback();
      },
      error: (err) => {
        console.error('Lỗi khi đăng phòng lên sàn:', err);
        this.toastService.error('Không thể lưu tin đăng vào cơ sở dữ liệu. Vui lòng thử lại!');
        if (callback) callback();
      }
    });
  }

  updateMarketplaceListing(id: number, details: Partial<MarketplaceListing>, callback?: () => void): void {
    this.http.put<MarketplaceListing>(`${this.apiBaseUrl}/marketplace-listings/${id}`, details).subscribe({
      next: (updated) => {
        this.marketplaceListings.update(list => list.map(item => item.id === id ? { ...item, ...updated } : item));
        this.toastService.success('Đã cập nhật thông tin đăng sàn!');
        if (callback) callback();
      },
      error: (err) => {
        console.error('Lỗi khi cập nhật đăng sàn:', err);
        this.toastService.error('Lỗi khi cập nhật sàn');
      }
    });
  }

  toggleListingOnline(listing: MarketplaceListing): void {
    if (!listing.id) return;
    this.http.put<MarketplaceListing>(`${this.apiBaseUrl}/marketplace-listings/${listing.id}/toggle-online`, {}).subscribe({
      next: (updated) => {
        this.marketplaceListings.update(list => list.map(item => item.id === listing.id ? { ...item, isListedOnline: updated.isListedOnline } : item));
        this.toastService.success(updated.isListedOnline ? 'Đã bật mở bán trên sàn' : 'Đã tạm ẩn tin đăng');
      },
      error: () => {
        listing.isListedOnline = !listing.isListedOnline;
      }
    });
  }

  toggleListingBoost(listing: MarketplaceListing): void {
    this.configureListingBoost(listing, listing.isFeaturedBoosted
      ? { action: 'STOP' }
      : { action: 'ACTIVATE', boostMode: 'COMMISSION_BOOST', packageCode: 'COMM_5' });
  }

  configureListingBoost(
    listing: MarketplaceListing,
    payload: {
      action: 'ACTIVATE' | 'STOP';
      boostMode?: 'COMMISSION_BOOST' | 'PREPAID_PACKAGE';
      packageCode?: string;
      paymentMethod?: 'HOST_WALLET' | 'VIETQR' | 'PAY_PER_BOOKING';
    },
    onComplete?: () => void
  ): void {
    if (!listing.id) return;
    this.http.put<MarketplaceListing>(`${this.apiBaseUrl}/marketplace-listings/${listing.id}/boost`, payload).subscribe({
      next: (updated) => {
        this.marketplaceListings.update(list =>
          list.map(item => item.id === listing.id ? { ...item, ...updated } : item)
        );
        if (payload.action === 'STOP') {
          this.toastService.info('Đã dừng Đẩy Top OTA cho hạng phòng này.');
        } else if (payload.boostMode === 'PREPAID_PACKAGE') {
          this.toastService.success(`💎 Đã kích hoạt gói Đẩy Top cố định (${updated.rankBadge || payload.packageCode}) và ghi nhận vào Sổ quỹ!`);
        } else {
          this.toastService.success(`🚀 Đã bật Đẩy Top theo hoa hồng (+${updated.boostExtraCommissionPercent || 5}% mỗi đơn, 0đ trả trước)!`);
        }
        if (onComplete) onComplete();
      },
      error: (err) => {
        console.error('Lỗi cấu hình Đẩy Top OTA:', err);
        this.toastService.error(err?.error?.message || 'Không thể cập nhật cấu hình Đẩy Top OTA.');
        if (onComplete) onComplete();
      }
    });
  }

  deleteMarketplaceListing(id: number): void {
    this.http.delete(`${this.apiBaseUrl}/marketplace-listings/${id}`).subscribe({
      next: () => {
        this.marketplaceListings.update(list => list.filter(item => item.id !== id));
        this.toastService.success('Đã gỡ tin đăng khỏi sàn SmartStay');
      },
      error: (err) => {
        console.error('Lỗi khi xóa tin sàn:', err);
        this.marketplaceListings.update(list => list.filter(item => item.id !== id));
      }
    });
  }

  createServiceItem(item: Partial<ServiceItem>, callback?: () => void): void {
    const propId = item.propertyId || this.selectedProperty()?.id;
    const propName = item.propertyName || this.selectedProperty()?.name;
    const payload = {
      ...item,
      propertyId: propId,
      propertyName: propName,
      agentId: this.getCurrentMainAgentId()
    };

    this.http.post<ServiceItem>(`${this.apiBaseUrl}/services`, payload).subscribe({
      next: (created) => {
        this.services.update(list => [...list, created]);
        this.toastService.success(`🎉 Đã thêm món "${created.name}" vào menu dịch vụ!`);
        if (callback) callback();
      },
      error: () => {
        const fallback: ServiceItem = {
          id: Date.now(),
          name: item.name || '',
          category: item.category || 'DRINK',
          price: item.price || 0,
          unit: item.unit || 'Lon',
          icon: item.icon || 'fa-concierge-bell',
          description: item.description || '',
          propertyId: propId,
          propertyName: propName,
          agentId: this.getCurrentMainAgentId()
        };
        this.services.update(list => [...list, fallback]);
        this.toastService.success(`🎉 Đã thêm món "${fallback.name}" vào menu dịch vụ!`);
        if (callback) callback();
      }
    });
  }

  updateServiceItem(id: number, item: Partial<ServiceItem>, callback?: () => void): void {
    const propId = item.propertyId || this.selectedProperty()?.id;
    const propName = item.propertyName || this.selectedProperty()?.name;
    const payload = {
      ...item,
      propertyId: propId,
      propertyName: propName,
      agentId: this.getCurrentMainAgentId()
    };

    this.http.put<ServiceItem>(`${this.apiBaseUrl}/services/${id}`, payload).subscribe({
      next: (updated) => {
        this.services.update(list => list.map(i => i.id === id ? updated : i));
        this.toastService.success(`🎉 Đã cập nhật món "${updated.name}" thành công!`);
        if (callback) callback();
      },
      error: () => {
        this.services.update(list => list.map(i => i.id === id ? { ...i, ...item } : i));
        this.toastService.success(`🎉 Đã cập nhật thông tin món!`);
        if (callback) callback();
      }
    });
  }

  deleteServiceItem(id: number, callback?: () => void): void {
    this.http.delete(`${this.apiBaseUrl}/services/${id}`).subscribe({
      next: () => {
        this.services.update(list => list.filter(i => i.id !== id));
        this.toastService.success('Đã xóa món dịch vụ khỏi menu thành công!');
        if (callback) callback();
      },
      error: () => {
        this.services.update(list => list.filter(i => i.id !== id));
        this.toastService.success('Đã xóa món dịch vụ khỏi menu!');
        if (callback) callback();
      }
    });
  }

  createServiceOrders(orders: any[], callback?: () => void): void {
    if (!orders || orders.length === 0) return;

    if (orders.length === 1) {
      this.http.post<ServiceOrder>(`${this.apiBaseUrl}/service-orders`, orders[0]).subscribe({
        next: (created) => {
          this.serviceOrders.update(list => [created, ...list]);
          this.toastService.success(`🎉 Đã thêm món vào bill phòng ${created.roomNumber} thành công!`);
          if (callback) callback();
        },
        error: () => {
          const fallback: ServiceOrder = {
            id: Date.now(),
            ...orders[0]
          };
          this.serviceOrders.update(list => [fallback, ...list]);
          this.toastService.success(`🎉 Đã thêm món vào bill phòng ${fallback.roomNumber}!`);
          if (callback) callback();
        }
      });
    } else {
      this.http.post<ServiceOrder[]>(`${this.apiBaseUrl}/service-orders/batch`, orders).subscribe({
        next: (createdBatch) => {
          this.serviceOrders.update(list => [...createdBatch, ...list]);
          this.toastService.success(`🎉 Đã thêm ${createdBatch.length} món vào bill phòng ${orders[0].roomNumber} thành công!`);
          if (callback) callback();
        },
        error: () => {
          const fallbacks: ServiceOrder[] = orders.map((o, idx) => ({
            id: Date.now() + idx,
            ...o
          }));
          this.serviceOrders.update(list => [...fallbacks, ...list]);
          this.toastService.success(`🎉 Đã thêm ${orders.length} món vào bill phòng ${orders[0].roomNumber}!`);
          if (callback) callback();
        }
      });
    }
  }

  loadServiceOrders(propId?: number): void {
    const targetPropId = propId || this.selectedProperty()?.id;
    const url = targetPropId
      ? `${this.apiBaseUrl}/service-orders?propertyId=${targetPropId}`
      : `${this.apiBaseUrl}/service-orders`;
    this.http.get<ServiceOrder[]>(url).subscribe({
      next: (orders) => { if (orders) this.serviceOrders.set(orders); },
      error: () => {}
    });
  }

  loadServices(propId?: number): void {
    const targetPropId = propId || this.selectedProperty()?.id;
    const url = targetPropId
      ? `${this.apiBaseUrl}/services?propertyId=${targetPropId}`
      : `${this.apiBaseUrl}/services`;
    this.http.get<ServiceItem[]>(url).subscribe({
      next: (items) => { if (items) this.services.set(items); },
      error: () => {}
    });
  }

  loadStaffUsers(): void {
    const currentMainAgentId = this.getCurrentMainAgentId();
    const currentPropertyName = this.getCurrentAgentPropertyName();
    const staffEndpoint = currentMainAgentId
      ? `${environment.apiUrl}/users/agents/${currentMainAgentId}/staff`
      : `${environment.apiUrl}/users`;

    this.http.get<any[]>(staffEndpoint).subscribe({
      next: (users) => {
        if (users && users.length > 0) {
          const mapped: UserAccountRecord[] = users.map((u) => {
            let assignedRole = u.subRole || u.role || 'USER';
            if (u.username === 'admin') assignedRole = 'SUPER_ADMIN';
            else if (u.role === 'ADMIN' && (!u.subRole || u.subRole === 'SUPER_ADMIN')) assignedRole = 'SUPER_ADMIN';
            else if (u.subRole) assignedRole = u.subRole;
            else if (u.role === 'MODERATOR' || u.role === 'AGENT') assignedRole = 'AGENT_ADMIN';

            return {
              id: u.id,
              userUid: u.userUid,
              username: u.username,
              fullName: `${u.lastName || ''} ${u.firstName || ''}`.trim() || u.username,
              email: u.email || `${u.username}@stay.vn`,
              phone: u.phoneNumber || '0901234567',
              role: assignedRole,
              parentAgentId: u.parentAgentId,
              propertyId: u.propertyId,
              propertyName: u.propertyName,
              status: u.isActive ? 'ACTIVE' : 'LOCKED',
              validFlag: u.validFlag ?? (u.isActive ? 1 : 3),
              registeredDate: u.createdAt ? u.createdAt.split('T')[0] : '2026-08-16'
            };
          });
          this.userAccounts.set(mapped);

          const staffUsers = currentMainAgentId
            ? mapped.filter(u => Number(u.id) !== Number(currentMainAgentId))
            : mapped.filter(u =>
                (u.parentAgentId && Number(u.parentAgentId) === Number(currentMainAgentId)) ||
                (u.propertyName && currentPropertyName && u.propertyName.toLowerCase() === currentPropertyName.toLowerCase() && Number(u.id) !== Number(currentMainAgentId))
              );

          const staffRawById = new Map<number, any>();
          users.forEach(u => staffRawById.set(Number(u.id), u));

          const mappedStaff: AgentStaffMember[] = staffUsers.map(s => {
            const raw = staffRawById.get(Number(s.id));
            return {
              id: s.id,
              userUid: raw?.userUid || s.userUid || '',
              fullName: s.fullName,
              username: s.username,
              email: s.email,
              phone: s.phone,
              identityCard: raw?.identityCard || '',
              address: raw?.address || '',
              propertyId: raw?.propertyId ?? (s as any).propertyId,
              role: s.role as any,
              assignedPropertyNames: s.propertyName || currentPropertyName,
              status: s.status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE',
              validFlag: raw?.validFlag ?? s.validFlag,
              joinedDate: s.registeredDate
            };
          });
          this.agentStaffList.set(mappedStaff);
        } else {
          this.agentStaffList.set([]);
        }
      },
      error: () => {
        this.agentStaffList.set([]);
      }
    });
  }

  private rawRooms: Room[] = [];

  private enrichRooms(): void {
    if (!this.rawRooms || this.rawRooms.length === 0) return;
    const types = this.roomTypes();
    const typeMap = new Map<number, RoomType>();
    types.forEach(t => typeMap.set(Number(t.id), t));

    const enriched = this.rawRooms.map(r => {
      const rt = r.roomTypeId ? typeMap.get(Number(r.roomTypeId)) : null;
      return {
        ...r,
        roomType: rt?.name || r.roomType || 'Standard',
        basePrice: (rt && rt.basePrice !== undefined && rt.basePrice !== null)
          ? Number(rt.basePrice)
          : (r.basePrice !== undefined && r.basePrice !== null ? Number(r.basePrice) : 0),
        amenities: rt?.amenities || r.amenities || ''
      };
    });
    this.rooms.set(enriched);
  }

  createRoom(room: any, callback?: (created?: Room) => void, suppressSuccessToast = false): void {
    const payload = {
      propertyId: Number(room.propertyId),
      roomTypeId: Number(room.roomTypeId),
      roomNumber: String(room.roomNumber || '').trim(),
      floor: Number(room.floor || 1),
      status: room.status || 'AVAILABLE',
      electricityRate: room.electricityRate !== undefined && room.electricityRate !== null && room.electricityRate !== '' ? Number(room.electricityRate) : 3500,
      waterRate: room.waterRate !== undefined && room.waterRate !== null && room.waterRate !== '' ? Number(room.waterRate) : 20000
    };

    this.http.post<Room>(`${this.apiBaseUrl}/rooms`, payload).subscribe({
      next: (created) => {
        if (!suppressSuccessToast) {
          this.toastService.success(`🎉 Đã thêm phòng #${created.roomNumber} thành công!`);
        }
        this.loadData();
        if (callback) callback(created);
      },
      error: (err) => {
        console.error('Error creating room:', err);
        this.toastService.error('Không thể tạo phòng. Vui lòng kiểm tra lại thông tin!');
      }
    });
  }

  updateRoom(id: number, room: any, callback?: () => void): void {
    const payload = {
      propertyId: Number(room.propertyId),
      roomTypeId: Number(room.roomTypeId),
      roomNumber: String(room.roomNumber || '').trim(),
      floor: Number(room.floor || 1),
      status: room.status || 'AVAILABLE',
      electricityRate: room.electricityRate !== undefined && room.electricityRate !== null && room.electricityRate !== '' ? Number(room.electricityRate) : 3500,
      waterRate: room.waterRate !== undefined && room.waterRate !== null && room.waterRate !== '' ? Number(room.waterRate) : 20000
    };

    this.http.put<Room>(`${this.apiBaseUrl}/rooms/${id}`, payload).subscribe({
      next: (updated) => {
        this.toastService.success(`🎉 Đã cập nhật phòng #${updated.roomNumber}!`);
        this.loadData();
        if (callback) callback();
      },
      error: (err) => {
        console.error('Error updating room:', err);
        this.toastService.error('Không thể cập nhật thông tin phòng!');
      }
    });
  }

  // ==========================================
  // HOUSEKEEPING & MAINTENANCE OPERATIONS
  // ==========================================
  createHousekeepingTask(payload: Partial<HousekeepingTask>, callback?: () => void): void {
    const activePropId = this.selectedProperty()?.id;
    const currentAgentId = this.getCurrentMainAgentId();
    const matchedRoom = this.rooms().find(r => String(r.roomNumber) === String(payload.roomNumber));
    const body = {
      roomId: payload.roomId ?? matchedRoom?.id ?? null,
      roomNumber: String(payload.roomNumber || '').trim(),
      taskType: payload.taskType || 'DAILY_CLEANING',
      assignedStaff: payload.assignedStaff ? String(payload.assignedStaff).trim() : '',
      priority: payload.priority || 'NORMAL',
      status: payload.status || 'PENDING',
      notes: payload.notes ? String(payload.notes).trim() : '',
      propertyId: payload.propertyId ?? matchedRoom?.propertyId ?? activePropId ?? null,
      agentId: currentAgentId ? Number(currentAgentId) : null
    };

    this.http.post<HousekeepingTask>(`${this.apiBaseUrl}/housekeeping`, body).subscribe({
      next: (created) => {
        this.housekeepingTasks.update(list => [created, ...list]);
        this.toastService.success(`Đã tạo lệnh dọn phòng #${created.roomNumber}!`);
        this.loadData();
        if (callback) callback();
      },
      error: (err) => {
        console.error('Error creating housekeeping task:', err);
        this.toastService.error(err?.error?.message || 'Không thể tạo lệnh dọn phòng!');
      }
    });
  }

  updateHousekeepingTask(id: number, payload: Partial<HousekeepingTask>, callback?: () => void): void {
    this.http.put<HousekeepingTask>(`${this.apiBaseUrl}/housekeeping/${id}`, payload).subscribe({
      next: (updated) => {
        this.housekeepingTasks.update(list => list.map(t => Number(t.id) === Number(id) ? updated : t));
        if (payload.status === 'COMPLETED') {
          this.toastService.success(`Phòng #${updated.roomNumber} đã dọn sạch và sẵn sàng đón khách!`);
        } else if (payload.status === 'IN_PROGRESS') {
          this.toastService.info(`Đang tiến hành dọn phòng #${updated.roomNumber}...`);
        } else if (payload.assignedStaff !== undefined) {
          this.toastService.success(`Đã phân công nhân viên cho phòng #${updated.roomNumber}!`);
        } else {
          this.toastService.success(`Đã cập nhật nhiệm vụ dọn phòng #${updated.roomNumber}!`);
        }
        this.loadData();
        if (callback) callback();
      },
      error: (err) => {
        console.error('Error updating housekeeping task:', err);
        this.toastService.error(err?.error?.message || 'Không thể cập nhật trạng thái dọn phòng!');
      }
    });
  }

  deleteHousekeepingTask(id: number, callback?: () => void): void {
    this.http.delete(`${this.apiBaseUrl}/housekeeping/${id}`).subscribe({
      next: () => {
        this.housekeepingTasks.update(list => list.filter(t => Number(t.id) !== Number(id)));
        this.toastService.success('Đã xóa nhiệm vụ dọn phòng!');
        this.loadData();
        if (callback) callback();
      },
      error: (err) => {
        console.error('Error deleting housekeeping task:', err);
        this.toastService.error(err?.error?.message || 'Không thể xóa nhiệm vụ dọn phòng!');
      }
    });
  }

  createMaintenanceTicket(payload: any, callback?: () => void): void {
    const activePropId = this.selectedProperty()?.id;
    const currentAgentId = this.getCurrentMainAgentId();
    const matchedRoom = this.rooms().find(r => String(r.roomNumber) === String(payload.roomNumber));
    const cost = Number(payload.costEstimate ?? payload.estimatedCost ?? 0) || 0;
    const body = {
      roomNumber: String(payload.roomNumber || '').trim(),
      category: payload.category || 'ĐIỆN - NƯỚC',
      issueTitle: String(payload.issueDescription || payload.issueTitle || '').trim(),
      issueDescription: String(payload.issueDescription || payload.issueTitle || '').trim(),
      priority: payload.priority || 'MEDIUM',
      technicianName: payload.technicianName ? String(payload.technicianName).trim() : '',
      estimatedCost: cost,
      costEstimate: cost,
      status: 'PENDING',
      reportedDate: new Date().toISOString().substring(0, 10),
      propertyId: matchedRoom?.propertyId ?? activePropId ?? null,
      agentId: currentAgentId ? Number(currentAgentId) : null
    };

    this.http.post<MaintenanceTicket>(`${this.apiBaseUrl}/maintenance-tickets`, body).subscribe({
      next: (created) => {
        this.maintenanceTickets.update(list => [created, ...list]);
        this.toastService.success(`Đã tạo phiếu bảo trì cho phòng #${created.roomNumber}!`);
        this.loadData();
        if (callback) callback();
      },
      error: (err) => {
        console.error('Error creating maintenance ticket:', err);
        this.toastService.error(err?.error?.message || 'Không thể tạo phiếu sửa chữa!');
      }
    });
  }

  updateMaintenanceTicket(id: number, payload: any, callback?: () => void): void {
    this.http.put<MaintenanceTicket>(`${this.apiBaseUrl}/maintenance-tickets/${id}`, payload).subscribe({
      next: (updated) => {
        this.maintenanceTickets.update(list => list.map(t => Number(t.id) === Number(id) ? updated : t));
        if (payload.status === 'RESOLVED') {
          this.toastService.success(`Đã hoàn tất sửa chữa phòng #${updated.roomNumber}!`);
        } else if (payload.status === 'IN_PROGRESS') {
          this.toastService.info(`Kỹ thuật viên đang xử lý sự cố phòng #${updated.roomNumber}...`);
        } else {
          this.toastService.success(`Đã cập nhật phiếu bảo trì phòng #${updated.roomNumber}!`);
        }
        this.loadData();
        if (callback) callback();
      },
      error: (err) => {
        console.error('Error updating maintenance ticket:', err);
        this.toastService.error(err?.error?.message || 'Không thể cập nhật phiếu bảo trì!');
      }
    });
  }

  deleteMaintenanceTicket(id: number, callback?: () => void): void {
    this.http.delete(`${this.apiBaseUrl}/maintenance-tickets/${id}`).subscribe({
      next: () => {
        this.maintenanceTickets.update(list => list.filter(t => Number(t.id) !== Number(id)));
        this.toastService.success('Đã xóa phiếu bảo trì!');
        this.loadData();
        if (callback) callback();
      },
      error: (err) => {
        console.error('Error deleting maintenance ticket:', err);
        this.toastService.error(err?.error?.message || 'Không thể xóa phiếu bảo trì!');
      }
    });
  }

  // ==========================================
  // LEASE CONTRACTS OPERATIONS
  // ==========================================
  createLease(payload: any, callback?: () => void): void {
    const activePropId = this.selectedProperty()?.id;
    const currentAgentId = this.getCurrentMainAgentId();
    const matchedRoom = this.rooms().find(r => String(r.roomNumber) === String(payload.roomNumber));
    const body = {
      contractCode: String(payload.contractCode || '').trim(),
      roomNumber: String(payload.roomNumber || '').trim(),
      tenantName: String(payload.tenantName || '').trim(),
      phone: String(payload.phone || '').trim(),
      identityCard: payload.identityCard ? String(payload.identityCard).trim() : '',
      tenantEmail: payload.tenantEmail ? String(payload.tenantEmail).trim() : '',
      tenantAddress: payload.tenantAddress ? String(payload.tenantAddress).trim() : '',
      occupantsCount: Number(payload.occupantsCount) || 1,
      landlordName: payload.landlordName ? String(payload.landlordName).trim() : '',
      landlordPhone: payload.landlordPhone ? String(payload.landlordPhone).trim() : '',
      startDate: payload.startDate || new Date().toISOString().substring(0, 10),
      endDate: payload.endDate || new Date(Date.now() + 180 * 86400000).toISOString().substring(0, 10),
      monthlyRent: Number(payload.monthlyRent) || 0,
      depositAmount: Number(payload.depositAmount) || 0,
      paymentCycleMonths: Number(payload.paymentCycleMonths) || 1,
      paymentDueDay: Number(payload.paymentDueDay) || 5,
      electricityRate: Number(payload.electricityRate ?? matchedRoom?.electricityRate ?? 3500),
      waterRate: Number(payload.waterRate ?? matchedRoom?.waterRate ?? 20000),
      serviceFee: Number(payload.serviceFee) || 0,
      noticePeriodDays: Number(payload.noticePeriodDays ?? 30),
      depositPolicy: payload.depositPolicy ? String(payload.depositPolicy).trim() : '',
      houseRules: payload.houseRules ? String(payload.houseRules).trim() : '',
      handoverAssets: payload.handoverAssets ? String(payload.handoverAssets).trim() : '',
      termsAndConditions: payload.termsAndConditions ? String(payload.termsAndConditions).trim() : '',
      termsAccepted: payload.termsAccepted !== false,
      landlordSignature: payload.landlordSignature || '',
      tenantSignature: payload.tenantSignature || '',
      signedAt: payload.signedAt || new Date().toISOString().slice(0, 19),
      status: 'ACTIVE',
      propertyId: matchedRoom?.propertyId ?? activePropId ?? null,
      agentId: currentAgentId ? Number(currentAgentId) : null
    };

    this.http.post<LeaseContract>(`${this.apiBaseUrl}/leases`, body).subscribe({
      next: (created) => {
        this.leases.update(list => [created, ...list]);
        this.toastService.success(`Đã ký hợp đồng thuê [${created.contractCode}] cho Phòng #${created.roomNumber}!`);
        this.loadData();
        if (callback) callback();
      },
      error: (err) => {
        console.error('Error creating lease:', err);
        this.toastService.error(err?.error?.message || 'Không thể tạo hợp đồng thuê (kiểm tra mã hợp đồng không trùng lặp)!');
      }
    });
  }

  updateLeaseStatus(id: number, status: string, callback?: () => void): void {
    this.http.put<LeaseContract>(`${this.apiBaseUrl}/leases/${id}/status`, { status }).subscribe({
      next: (updated) => {
        this.leases.update(list => list.map(l => Number(l.id) === Number(id) ? updated : l));
        if (status === 'TERMINATED') {
          this.toastService.success(`Đã thanh lý hợp đồng [${updated.contractCode}] và chuyển phòng sang chờ dọn!`);
        } else {
          this.toastService.success(`Đã cập nhật trạng thái hợp đồng [${updated.contractCode}]!`);
        }
        this.loadData();
        if (callback) callback();
      },
      error: (err) => {
        console.error('Error updating lease status:', err);
        this.toastService.error(err?.error?.message || 'Không thể cập nhật trạng thái hợp đồng!');
      }
    });
  }

  deleteLease(id: number, callback?: () => void): void {
    this.http.delete(`${this.apiBaseUrl}/leases/${id}`).subscribe({
      next: () => {
        this.leases.update(list => list.filter(l => Number(l.id) !== Number(id)));
        this.toastService.success('Đã xóa hợp đồng thuê!');
        this.loadData();
        if (callback) callback();
      },
      error: (err) => {
        console.error('Error deleting lease:', err);
        this.toastService.error(err?.error?.message || 'Không thể xóa hợp đồng thuê!');
      }
    });
  }
}
