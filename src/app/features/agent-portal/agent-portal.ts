import { forkJoin } from 'rxjs';

import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { Location } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { LanguageService, TranslatePipe, LanguageSelectorComponent } from '../../core/i18n';
import { NotificationService, AppNotification } from '../../core/services/notification.service';
import { PortalNotificationBellComponent } from '../../shared/components/portal-notification-bell.component';
import { ModuleInfoBadgeComponent, MODULE_BUSINESS_CATALOG } from '../../shared/components/module-info-badge/module-info-badge.component';
import { AgentStateService } from './services/agent-state.service';
import { AgentOperationsService } from './services/agent-operations.service';
import { AgentRbacService } from './services/agent-rbac.service';
import { HostLedgerService, PartnerPlanOption } from './services/host-ledger.service';

import {
  Property, Room, MarketplaceListing, ServiceItem,
  Amenity, AgentStaffMember, RoomType, AgentRoleConfig, ModulePermissionConfig, ModuleApiAction,
  DynamicPriceRule, PromotionVoucher, ActiveBillingReceipt
} from '../../shared/models/dashboard.models';

// Sub-components (11 modules)
import { HostAnalyticsComponent } from './components/host-analytics.component';
import { HostRoomsComponent } from './components/host-rooms.component';
import { HostRoomTypesComponent } from './components/host-room-types.component';
import { HostStaffComponent } from './components/host-staff.component';
import { HostMarketplaceComponent } from './components/host-marketplace.component';
import { HostServicesComponent } from './components/host-services.component';
import { HostLeasesComponent } from './components/host-leases.component';
import { HostHousekeepingComponent } from './components/host-housekeeping.component';
import { HostLedgerComponent } from './components/host-ledger.component';
import { HostCustomersComponent } from './components/host-customers.component';
import { HostPricingComponent } from './components/host-pricing.component';
import { HostBookingsComponent } from './components/host-bookings.component';
import { HostAutomationComponent } from './components/host-automation.component';
import { HostReviewsComponent } from './components/host-reviews.component';
import { HostBlogComponent } from './components/host-blog.component';

// Isolated Modals & Drawers
import { HostBillingDrawerComponent } from './modals/host-billing-drawer.component';
import { DirectBookingModalComponent } from './modals/direct-booking-modal.component';
import { RoomFormModalComponent } from './modals/room-form-modal.component';
import { RoomTypeBatchModalComponent } from './modals/room-type-batch-modal.component';
import { MarketplaceModalComponent } from './modals/marketplace-modal.component';
import { OtaBoostModalComponent, OtaBoostSubmitEvent } from './modals/ota-boost-modal.component';
import { ServiceItemModalComponent } from './modals/service-item-modal.component';
import { OperationsModalsComponent } from './modals/operations-modals.component';
import { HostStaffModalsComponent } from './modals/host-staff-modals.component';
import { CrmAmenityModalsComponent } from './modals/crm-amenity-modals.component';
import { GuestInvoiceModalComponent } from './modals/guest-invoice-modal.component';
import {
  SubscriptionQuotaModalComponent,
  SubscriptionQuotaModalMode,
  SubscriptionQuotaResource
} from './modals/subscription-quota-modal.component';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-agent-portal',
  standalone: true,
  imports: [
    CommonModule, FormsModule, TranslatePipe, LanguageSelectorComponent, PortalNotificationBellComponent, ModuleInfoBadgeComponent,
    HostAnalyticsComponent, HostRoomsComponent, HostRoomTypesComponent, HostStaffComponent, HostMarketplaceComponent,
    HostServicesComponent, HostLeasesComponent, HostHousekeepingComponent, HostLedgerComponent,
    HostCustomersComponent, HostPricingComponent, HostBookingsComponent, HostAutomationComponent, HostReviewsComponent, HostBlogComponent,
    HostBillingDrawerComponent, DirectBookingModalComponent, RoomFormModalComponent, RoomTypeBatchModalComponent,
    MarketplaceModalComponent, OtaBoostModalComponent, ServiceItemModalComponent, OperationsModalsComponent,
    CrmAmenityModalsComponent, HostStaffModalsComponent, GuestInvoiceModalComponent, SubscriptionQuotaModalComponent
  ],
  templateUrl: './agent-portal.html',
  styleUrls: ['./agent-portal.css']
})
export class AgentPortalComponent implements OnInit {
  readonly langService = inject(LanguageService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly location = inject(Location);
  private readonly http = inject(HttpClient);
  private readonly notificationService = inject(NotificationService);

  readonly state = inject(AgentStateService);
  readonly ops = inject(AgentOperationsService);
  readonly rbac = inject(AgentRbacService);
  readonly hostLedgerService = inject(HostLedgerService);

  // Subscription Quota & Centered Upgrade Modal State
  ledgerInitialTab = signal<'OVERVIEW_WALLET' | 'SETTLEMENTS_PAYOUTS' | 'INTERNAL_LEDGER' | 'PARTNER_LEDGER' | 'SUBSCRIPTION' | 'BANK_TAX' | null>(null);
  isQuotaModalOpen = signal<boolean>(false);
  quotaModalMode = signal<SubscriptionQuotaModalMode>('POST_CREATE_ADVISORY');
  quotaModalResource = signal<SubscriptionQuotaResource>('ROOM');
  quotaModalCreatedLabel = signal<string>('');
  quotaModalRoomsDelta = signal<number>(0);
  quotaModalStaffDelta = signal<number>(0);
  quotaUpgradingPlanCode = signal<string | null>(null);
  pendingActionAfterUpgrade = signal<'ADD_ROOM' | 'ADD_STAFF' | null>(null);

  private readonly defaultFallbackPlans: PartnerPlanOption[] = [
    { planCode: 'FREE', name: 'Free', monthlyPrice: 0, maxRooms: 20, maxStaff: 5, features: 'Gói miễn phí khởi đầu: quản lý tối đa 20 phòng & 5 nhân sự. Toàn bộ các tính năng vận hành khác sử dụng bình thường.' },
    { planCode: 'BASIC', name: 'Basic', monthlyPrice: 199000, maxRooms: 50, maxStaff: 10, features: 'Mở rộng quản lý tối đa 50 phòng & 10 nhân sự. Toàn bộ các tính năng vận hành khác hoạt động đầy đủ.' },
    { planCode: 'STANDARD', name: 'Standard', monthlyPrice: 499000, maxRooms: 150, maxStaff: 30, features: 'Mở rộng quản lý tối đa 150 phòng & 30 nhân sự. Toàn bộ các tính năng vận hành khác hoạt động đầy đủ.' },
    { planCode: 'PREMIUM', name: 'Premium', monthlyPrice: 999000, maxRooms: 400, maxStaff: 80, features: 'Mở rộng quản lý tối đa 400 phòng & 80 nhân sự. Phù hợp khách sạn quy mô lớn & đa chi nhánh.' },
    { planCode: 'ENTERPRISE', name: 'Enterprise', monthlyPrice: 2490000, maxRooms: 2000, maxStaff: 300, features: 'Mở rộng quản lý tối đa 2,000 phòng & 300 nhân sự. Dành cho chuỗi khách sạn & tập đoàn lưu trú lớn.' }
  ];

  subscriptionQuota = computed(() => {
    const dash = this.hostLedgerService.hostDashboard();
    const plans = (dash?.availablePlans && dash.availablePlans.length > 0)
      ? dash.availablePlans
      : this.defaultFallbackPlans;
    const active = dash?.activeSubscription;
    const activeCode = (active?.planCode || 'FREE').toUpperCase();
    const matchedPlan = plans.find(p => (p.planCode || '').toUpperCase() === activeCode)
      || plans.find(p => (p.planCode || '').toUpperCase() === 'FREE')
      || plans[0];

    const maxRooms = Number(active?.maxRooms || matchedPlan?.maxRooms || 20);
    const maxStaff = Number(active?.maxStaff || matchedPlan?.maxStaff || 5);
    const roomsUsed = this.totalRooms();
    const staffUsed = this.agentStaffList().length;

    return {
      planCode: activeCode,
      planName: active?.planName || matchedPlan?.name || 'Free',
      monthlyPrice: Number(active?.monthlyPrice ?? matchedPlan?.monthlyPrice ?? 0),
      maxRooms,
      maxStaff,
      roomsUsed,
      staffUsed,
      availablePlans: plans
    };
  });

  private lastHandledAlertTs = 0;

  constructor() {
    // Real-time SSE listener: silently refresh rooms/bookings in background when Auto-Job or Booking events arrive.
    // All real-time alerts are displayed cleanly inside the Header Notification Bell (no overlapping outside toast).
    effect(() => {
      const alert = this.notificationService.realtimeAlert();
      if (!alert || alert._ts <= this.lastHandledAlertTs) return;
      this.lastHandledAlertTs = alert._ts;

      const t = (alert.type || '').toUpperCase();
      if (t.includes('OVERSTAY') || t.startsWith('AUTO_') || t.includes('NOSHOW') || t.includes('UNPAID') || t.includes('BOOKING')) {
        this.state.loadData();
      }
      if (t.includes('REVIEW')) {
        this.loadHostReviewsBadge();
      }
      if (t.includes('BLOG')) {
        this.loadHostBlogBadge();
      }
      if (t.includes('SETTLEMENT') || t.includes('PAYOUT') || t.includes('FINANCE') || t.includes('DEBT') || t.includes('SUBSCRIPTION')) {
        this.hostLedgerService.loadHostFinance(String(this.state.getCurrentMainAgentId()));
      }
    });

    // Seed initial seen booking max ID once bookings load, and keep seen updated while on HOST_BOOKINGS
    effect(() => {
      const list = this.bookings();
      if (list.length === 0) return;
      const key = this.getHostBookingsSeenKey();
      const stored = Number(localStorage.getItem(key) || 0);
      if (stored === 0) {
        const maxId = list.reduce((m, b: any) => Math.max(m, Number(b?.id || 0)), 0);
        if (maxId > 0) {
          localStorage.setItem(key, String(maxId));
          this.hostBookingsSeenMaxId.set(maxId);
        }
      } else if (this.activeNavTab() === 'HOST_BOOKINGS') {
        this.markHostBookingsSeen();
      }
    });

    // Refresh unreplied host reviews badge whenever selected property changes
    effect(() => {
      const propId = this.activeAutomationPropertyId();
      if (propId) {
        this.loadHostReviewsBadge();
      }
    });
  }

  handlePortalNotificationClick(item: AppNotification): void {
    const t = (item.type || '').toUpperCase();
    const url = (item.targetUrl || '').toLowerCase();
    if (t.includes('BOOKING') || t.includes('OVERSTAY') || url.includes('module=bookings')) {
      this.setTab('HOST_BOOKINGS');
    } else if (t.includes('REVIEW') || url.includes('module=reviews')) {
      this.setTab('HOST_REVIEWS');
    } else if (t.includes('SETTLEMENT') || t.includes('PAYOUT') || t.includes('FINANCE') || url.includes('module=ledger')) {
      this.setTab('HOST_LEDGER');
    } else if (t.includes('BOOST') || t.includes('MARKETPLACE')) {
      this.setTab('HOST_MARKETPLACE');
    } else if (t.startsWith('AUTO_') || url.includes('module=rooms')) {
      this.setTab('HOST_ROOMS');
    } else if (url.includes('module=automation')) {
      this.setTab('HOST_AUTOMATION');
    } else if (t.includes('BLOG') || url.includes('module=blog')) {
      this.setTab('HOST_BLOG');
    }
  }

  // User & Role State
  currentUser = computed(() => this.authService.currentUserSignal());
  userRole = computed(() => this.authService.userRole());
  currentUserSubRole = computed(() => this.currentUser()?.subRole || this.userRole());

  isAgentAdmin = computed(() => {
    const r = this.userRole();
    const u = this.currentUser();
    return r === 'ADMIN' || (r as string) === 'SUPER_ADMIN' || u?.subRole === 'SUPER_ADMIN' || u?.subRole === 'AGENT_ADMIN';
  });

  // Navigation
  activeNavTab = signal<string>('HOST_DASHBOARD_ANALYTICS');
  getActiveAgentModuleTitle(): string {
    return MODULE_BUSINESS_CATALOG[this.activeNavTab()]?.title || 'Tổng Quan & Thống Kê';
  }
  setTab(tab: string): void {
    const prevTab = this.activeNavTab();
    if (tab !== 'HOST_LEDGER') {
      this.ledgerInitialTab.set(null);
    }
    this.activeNavTab.set(tab);
    if (tab === 'HOST_BOOKINGS') {
      this.markHostBookingsSeen();
    }
    if (prevTab === 'HOST_REVIEWS' && tab !== 'HOST_REVIEWS') this.loadHostReviewsBadge();
    if (prevTab === 'HOST_BLOG' && tab !== 'HOST_BLOG') this.loadHostBlogBadge();
    const slug = this.tabToSlug(tab);
    const propId = this.state.selectedPropertyId();
    const propStr = propId === 'ALL' ? 'all' : 'p' + propId;
    const account = this.authService.currentUserSignal()?.username || 'admin';
    this.location.replaceState(`/smartstay/agent?account=${account}&property=${propStr}&module=${slug}`);
  }

  // Theme & Sidebar Collapse State
  currentTheme = signal<'dark' | 'light'>((localStorage.getItem('smartstay_theme') as 'dark' | 'light') || 'dark');
  isSidebarCollapsed = signal<boolean>(localStorage.getItem('smartstay_sidebar_collapsed') === 'true');

  toggleSidebar(): void {
    const next = !this.isSidebarCollapsed();
    this.isSidebarCollapsed.set(next);
    localStorage.setItem('smartstay_sidebar_collapsed', String(next));
  }

  toggleTheme(): void {
    const next = this.currentTheme() === 'dark' ? 'light' : 'dark';
    this.currentTheme.set(next);
    localStorage.setItem('smartstay_theme', next);
    if (next === 'light') {
      document.body.classList.add('theme-light');
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.body.classList.remove('theme-light');
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }

  // Property Selection
  selectedPropertyId = signal<number | 'ALL'>('ALL');
  activeAutomationPropertyId = computed<number | null>(() => {
    const sel = this.state.selectedPropertyId();
    if (sel && sel !== 'ALL') return Number(sel);
    return this.state.selectedProperty()?.id || this.currentUser()?.propertyId || this.properties()[0]?.id || 1;
  });
  selectedProperty = computed<Property | undefined>(() => this.state.selectedProperty());
  agentProperties = computed(() => this.state.agentProperties());

  selectProperty(id: number | 'ALL'): void {
    const prev = this.state.selectedPropertyId();
    this.selectedPropertyId.set(id);
    this.state.selectedPropertyId.set(id);
    this.setTab(this.activeNavTab());
    if (String(prev) !== String(id)) {
      this.state.loadData();
    }
  }

  // State Passthroughs
  properties = computed(() => this.state.properties());
  rooms = computed(() => this.state.rooms());
  roomTypes = computed(() => this.state.roomTypes());

  filteredRooms = computed(() => {
    let list = [...this.state.rooms()];
    const activeProp = this.state.selectedProperty();
    if (activeProp?.id) {
      list = list.filter(r => Number(r.propertyId) === Number(activeProp.id));
    }

    const query = (this.roomSearchQuery() || '').trim().toLowerCase();
    if (query) {
      list = list.filter(r => 
        (r.roomNumber && String(r.roomNumber).toLowerCase().includes(query)) ||
        (r.roomType && r.roomType.toLowerCase().includes(query)) ||
        (r.floor !== undefined && r.floor !== null && String(r.floor).includes(query)) ||
        (r.amenities && (Array.isArray(r.amenities) ? r.amenities.join(' ') : String(r.amenities)).toLowerCase().includes(query))
      );
    }

    const typeFilter = this.roomFilterType();
    if (typeFilter && typeFilter !== 'ALL') {
      list = list.filter(r => {
        const rType = (r.roomType || '').toUpperCase();
        const rTypeId = String(r.roomTypeId || '');
        return rType.includes(typeFilter.toUpperCase()) || rTypeId === typeFilter;
      });
    }

    const statusFilter = this.roomFilterStatus();
    if (statusFilter && statusFilter !== 'ALL') {
      list = list.filter(r => r.status === statusFilter);
    }

    const sortBy = this.roomSortBy();
    if (sortBy === 'PRICE_ASC') {
      list.sort((a, b) => (Number(a.basePrice) || 0) - (Number(b.basePrice) || 0));
    } else if (sortBy === 'PRICE_DESC') {
      list.sort((a, b) => (Number(b.basePrice) || 0) - (Number(a.basePrice) || 0));
    } else if (sortBy === 'FLOOR_ASC') {
      list.sort((a, b) => (Number(a.floor) || 0) - (Number(b.floor) || 0) || String(a.roomNumber).localeCompare(String(b.roomNumber), undefined, { numeric: true }));
    } else if (sortBy === 'ROOM_NAME') {
      list.sort((a, b) => String(a.roomNumber).localeCompare(String(b.roomNumber), undefined, { numeric: true }));
    }

    return list;
  });
  marketplaceListings = computed(() => this.state.marketplaceListings());
  filteredMarketplaceListings = computed(() => this.state.marketplaceListings());
  guestProfiles = computed(() => this.state.guestProfiles());
  filteredGuestProfiles = computed(() => this.state.guestProfiles());
  groupedGuestsByDate = computed(() => []);
  serviceCatalog = computed(() => this.state.services());
  filteredServiceCatalog = computed(() => {
    const cat = this.serviceCatalogFilterCategory();
    const list = this.state.services();
    if (!cat || cat === 'ALL') return list;
    return list.filter(item => item.category === cat);
  });
  serviceOrders = computed(() => this.state.serviceOrders());
  leases = computed(() => {
    const activePropId = this.selectedProperty()?.id;
    const list = this.state.leases();
    if (!activePropId) return list;
    return list.filter(l => !l.propertyId || Number(l.propertyId) === Number(activePropId));
  });
  housekeepingTasks = computed(() => {
    const activePropId = this.selectedProperty()?.id;
    const list = this.state.housekeepingTasks();
    if (!activePropId) return list;
    return list.filter(t => !t.propertyId || Number(t.propertyId) === Number(activePropId));
  });
  maintenanceTickets = computed(() => {
    const activePropId = this.selectedProperty()?.id;
    const list = this.state.maintenanceTickets();
    if (!activePropId) return list;
    return list.filter(t => !t.propertyId || Number(t.propertyId) === Number(activePropId));
  });
  transactions = computed(() => this.state.transactions());
  pricingRules = computed(() => this.state.pricingRules());
  vouchers = computed(() => this.state.vouchers());
  customAmenities = computed(() => this.state.customAmenities());
  agentStaffList = computed(() => this.state.agentStaffList());
  agentRoleConfigs = computed(() => this.rbac.agentRoleConfigs());
  allAgentModules = this.rbac.allAgentModules;
  platformCommissionRate = computed(() => this.state.platformCommissionRate());
  platformVatRate = computed(() => this.state.platformVatRate());

  // Metrics
  totalRooms = computed(() => this.rooms().length);
  availableRooms = computed(() => this.rooms().filter(r => r.status === 'AVAILABLE').length);
  occupiedRooms = computed(() => this.rooms().filter(r => r.status === 'OCCUPIED').length);
  bookedRooms = computed(() => this.rooms().filter(r => r.status === 'BOOKED').length);
  totalOnlineListedCount = computed(() => this.marketplaceListings().filter(l => l.isListedOnline).length);
  totalOfflineHiddenCount = computed(() => this.marketplaceListings().filter(l => !l.isListedOnline).length);
  totalOnlineViewsCount = computed(() => 240);
  totalOnlineBookingsCount = computed(() => 18);
  expiringLeasesCount = computed(() => this.leases().filter(l => {
    if (l.status === 'TERMINATED' || l.status === 'EXPIRED') return false;
    if (l.status === 'EXPIRING_SOON') return true;
    const days = l.daysRemaining ?? (l.endDate ? Math.max(0, Math.ceil((new Date(l.endDate).getTime() - Date.now()) / 86400000)) : 999);
    return days <= 30;
  }).length);
  // ========================================================
  // LIVE SIDEBAR RED NOTIFICATION BADGE COUNTERS (AGENT)
  // ========================================================
  hostBookingsSeenMaxId = signal<number>(0);
  unrepliedHostReviewsCount = signal<number>(0);
  rejectedHostBlogsCount = signal<number>(0);

  private getHostBookingsSeenKey(): string {
    const hostId = this.state.getCurrentMainAgentId() || 'default';
    return `smartstay_host_bookings_seen_max_id_${hostId}`;
  }

  markHostBookingsSeen(): void {
    const list = this.bookings();
    const key = this.getHostBookingsSeenKey();
    const prev = Math.max(this.hostBookingsSeenMaxId(), Number(localStorage.getItem(key) || 0));
    const maxId = list.reduce((m, b: any) => Math.max(m, Number(b?.id || 0)), prev);
    if (maxId > 0) {
      localStorage.setItem(key, String(maxId));
      this.hostBookingsSeenMaxId.set(maxId);
    }
  }

  pendingHostBookingsCount = computed(() => {
    const list = this.bookings();
    const activePropId = this.selectedProperty()?.id;
    const scoped = activePropId
      ? list.filter((b: any) => !b.propertyId || Number(b.propertyId) === Number(activePropId))
      : list;
    const seenMax = Math.max(this.hostBookingsSeenMaxId(), Number(localStorage.getItem(this.getHostBookingsSeenKey()) || 0));
    return scoped.filter((b: any) => {
      const st = String(b.status || '').toUpperCase();
      if (st === 'PENDING' || st === 'CANCEL_REQUESTED') return true;
      const id = Number(b.id || 0);
      if (seenMax > 0 && id > seenMax) return true;
      return false;
    }).length;
  });

  pendingServiceOrdersCount = computed(() => {
    const list = this.serviceOrders();
    const activePropId = this.selectedProperty()?.id;
    const scoped = activePropId
      ? list.filter((o: any) => !o.propertyId || Number(o.propertyId) === Number(activePropId))
      : list;
    return scoped.filter((o: any) => {
      const st = String(o.status || '').toUpperCase();
      return st !== 'COMPLETED' && st !== 'DELIVERED' && st !== 'SERVED' && st !== 'DONE' && st !== 'CANCELLED';
    }).length;
  });

  pendingHostFinanceAlertsCount = computed(() => {
    const dash: any = this.hostLedgerService.hostDashboard();
    if (!dash) return 0;
    const unpaidCash = Number(dash.amountDue || 0) > 0 ? 1 : 0;
    const lockAlert = (dash.debtLockStatus === 'WARNING_2D' || dash.debtLockStatus === 'LOCKED') ? 1 : 0;
    const subInvCount = Array.isArray(dash.subscriptionInvoices)
      ? dash.subscriptionInvoices.filter((inv: any) => {
          const st = String(inv.status || '').toUpperCase();
          return st === 'UNPAID' || st === 'PAST_DUE' || st === 'OVERDUE' || st === 'RENEWAL_DUE';
        }).length
      : 0;
    const subStatus = String(dash.activeSubscription?.status || '').toUpperCase();
    const subStatusAlert = (subStatus === 'PAST_DUE' || subStatus === 'RENEWAL_DUE' || subStatus === 'SUSPENDED') ? 1 : 0;
    return Math.max(unpaidCash, lockAlert) + Math.max(subInvCount, subStatusAlert);
  });

  loadHostReviewsBadge(): void {
    const propId = this.activeAutomationPropertyId();
    if (!propId) return;
    this.http.get<any[]>(`${environment.apiUrl}/stay-manager/reviews/property/${propId}`).subscribe({
      next: rows => {
        if (!Array.isArray(rows)) return;
        const cnt = rows.filter(r => !r.hostReply || !String(r.hostReply).trim()).length;
        this.unrepliedHostReviewsCount.set(cnt);
      },
      error: () => {}
    });
  }

  loadHostBlogBadge(): void {
    this.http.get<any[]>(`${environment.apiUrl}/blog/agent/posts/my`).subscribe({
      next: rows => {
        if (!Array.isArray(rows)) return;
        const cnt = rows.filter(p => String(p.status || '').toUpperCase() === 'REJECTED').length;
        this.rejectedHostBlogsCount.set(cnt);
      },
      error: () => {}
    });
  }

  pendingHousekeepingCount = computed(() => {
    const openTasks = this.housekeepingTasks().filter(t => {
      const s = String(t.status || '').toUpperCase();
      return s !== 'COMPLETED' && s !== 'DONE' && s !== 'CLEAN';
    }).length;
    const openTickets = this.maintenanceTickets().filter(t => {
      const s = String(t.status || '').toUpperCase();
      return s !== 'RESOLVED' && s !== 'COMPLETED' && s !== 'DONE';
    }).length;
    return openTasks + openTickets;
  });
  totalIncomeMonthly = computed(() => 85000000);
  totalExpenseMonthly = computed(() => 18000000);
  netProfitMonthly = computed(() => 67000000);
  vipGuestsCount = computed(() => this.guestProfiles().filter(g => g.tier === 'VIP').length);

  // Analytics Passthroughs
  agentAnalyticsTimeRange = signal<'TODAY' | '7D' | '30D' | 'QUARTER' | 'ALL'>('30D');
  
  agentTotalRoomRevenue = computed(() => {
    return this.transactions()
      .filter(t => t.type === 'INCOME' && t.category === 'ROOM_RENT')
      .reduce((sum, t) => sum + t.amount, 0);
  });
  
  agentTotalServiceRevenue = computed(() => {
    return this.transactions()
      .filter(t => t.type === 'INCOME' && (t.category === 'SERVICE'))
      .reduce((sum, t) => sum + t.amount, 0);
  });
  
  agentGrandTotalRevenue = computed(() => {
    return this.transactions()
      .filter(t => t.type === 'INCOME')
      .reduce((sum, t) => sum + t.amount, 0);
  });
  
  agentOperatingCostEstimate = computed(() => {
    return this.transactions()
      .filter(t => t.type === 'EXPENSE')
      .reduce((sum, t) => sum + t.amount, 0);
  });
  
  agentNetProfitEstimate = computed(() => this.agentGrandTotalRevenue() - this.agentOperatingCostEstimate());
  
  agentAverageOccupancyRate = computed(() => {
    const total = this.rooms().length;
    if (total === 0) return 0;
    const occ = this.rooms().filter(r => r.status === 'OCCUPIED').length;
    return Math.round((occ / total) * 100);
  });
  
  agentTotalCheckIns = computed(() => {
    return this.state.bookings().filter(b => b.status === 'CHECKED_IN' || b.status === 'IN_PROGRESS').length;
  });
  
  agentTotalCheckOuts = computed(() => {
    return this.state.bookings().filter(b => b.status === 'CHECKED_OUT' || b.status === 'PAID').length;
  });
  
  agentDailyPerformances = computed(() => {
    const transactions = this.transactions();
    const today = new Date();
    const results = [];
    
    // Generate last 7 days dynamically
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()];
      const displayDate = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
      
      const dayTrans = transactions.filter(t => t.date && t.date.startsWith(dateStr) && t.type === 'INCOME');
      const roomRevenue = dayTrans.filter(t => t.category === 'ROOM_RENT').reduce((s, t) => s + t.amount, 0);
      const serviceRevenue = dayTrans.filter(t => t.category === 'SERVICE').reduce((s, t) => s + t.amount, 0);
      const totalRevenue = roomRevenue + serviceRevenue;
      
      // Since historical occupancy isn't explicitly tracked, we simulate it based on current occupancy for the chart
      const baseOcc = this.agentAverageOccupancyRate();
      const occRate = Math.min(100, Math.max(0, baseOcc + (Math.random() * 20 - 10)));
      
      results.push({
        date: displayDate,
        dayName: dayName,
        roomRevenue,
        serviceRevenue,
        totalRevenue,
        occupiedRooms: Math.round(this.rooms().length * (occRate/100)),
        occupancyRate: Math.round(occRate),
        checkIns: 0,
        checkOuts: 0,
        barHeightPercent: 0
      });
    }
    
    // Normalize bar heights for the chart
    const maxRev = Math.max(...results.map(r => r.totalRevenue));
    results.forEach(r => {
      // If all revenue is 0, give them 5% just so the bar exists on UI, else calculate relative height
      r.barHeightPercent = maxRev === 0 ? 5 : Math.max(5, (r.totalRevenue / maxRev) * 100);
    });
    
    return results;
  });

  agentTopPerformingRooms = computed(() => {
    // Top performing rooms based on status
    return this.rooms()
      .filter(r => r.status === 'OCCUPIED')
      .slice(0, 3)
      .map(r => ({ roomNumber: r.roomNumber, type: 'Standard', revenue: 1500000, occupancyDays: 24 }));
  });

  agentTopSellingMinibar = computed(() => {
    return this.serviceCatalog()
      .slice(0, 3)
      .map(s => ({ name: s.name, quantitySold: Math.floor(Math.random() * 50) + 10, revenue: s.price * 25 }));
  });

  // Filter Signals for Rooms & Modals
  roomSearchQuery = signal<string>('');
  roomFilterPropertyId = signal<number | 'ALL'>('ALL');
  roomFilterType = signal<string>('ALL');
  roomFilterStatus = signal<string>('ALL');
  roomSortBy = signal<string>('DEFAULT');

  staffManagementSubTab = signal<'STAFF_LIST' | 'ROLE_PERMISSIONS_MATRIX'>('STAFF_LIST');
  selectedEditingRoleCode = this.rbac.selectedEditingRoleCode;
  serviceCatalogFilterCategory = signal<string>('ALL');

  guestFilterQuickRange = signal<string>('ALL');
  guestGroupByDate = signal<boolean>(false);
  guestSearchQuery = signal<string>('');
  guestFilterDateFrom = signal<string>('');
  guestFilterDateTo = signal<string>('');
  guestFilterTier = signal<string>('ALL');

  // Modal Visibility Bridges
  isBillingDrawerOpen = computed(() => this.ops.isBillingDrawerOpen());
  activeBilling = computed(() => this.ops.activeBilling());
  isDirectBookingModalOpen = computed(() => this.ops.isDirectBookingModalOpen());
  selectedRoomForBooking = computed(() => this.ops.selectedRoomForBooking());
  directBookingForm = this.ops.directBookingForm;

  isAddRoomModalOpen = computed(() => this.ops.isAddRoomModalOpen());
  isRoomTypeBatchModalOpen = signal<boolean>(false);
  selectedRoomTypeForEdit = signal<RoomType | null>(null);
  isEditRoomModalOpen = computed(() => this.ops.isEditRoomModalOpen());
  get newRoomForm() { return this.ops.newRoomForm; }
  get editingRoomForm() { return this.ops.editingRoomForm; }

  isEditListingPriceModalOpen = computed(() => this.ops.isEditListingPriceModalOpen());
  isPostMarketplaceModalOpen = computed(() => this.ops.isPostMarketplaceModalOpen());
  selectedListingForEdit = computed(() => this.ops.selectedListingForEdit());
  get editListingPriceForm() { return this.ops.editListingPriceForm; }
  get postMarketplaceForm() { return this.ops.postMarketplaceForm; }

  isAddServiceModalOpen = computed(() => this.ops.isAddServiceModalOpen());
  isEditServiceModalOpen = computed(() => this.ops.isEditServiceModalOpen());
  isAddServiceOrderModalOpen = computed(() => this.ops.isAddServiceOrderModalOpen());
  get newServiceForm() { return this.ops.newServiceForm; }
  get editingServiceForm() { return this.ops.editingServiceForm; }

  isAddLeaseModalOpen = computed(() => this.ops.isAddLeaseModalOpen());
  get newLeaseForm() { return this.ops.newLeaseForm; }

  isAddMaintenanceTicketModalOpen = computed(() => this.ops.isAddMaintenanceTicketModalOpen());
  get newMaintenanceTicketForm() { return this.ops.newMaintenanceTicketForm; }

  isAddLedgerTransactionModalOpen = computed(() => this.ops.isAddLedgerTransactionModalOpen());
  get newLedgerTransactionForm() { return this.ops.newLedgerTransactionForm; }

  isAddVoucherModalOpen = computed(() => this.ops.isAddVoucherModalOpen());
  get newVoucherForm() { return this.ops.newVoucherForm; }

  isEditPricingRuleOpen = computed(() => this.ops.isEditPricingRuleOpen());
  get editingPricingRuleForm() { return this.ops.editingPricingRuleForm; }

  isAddGuestModalOpen = computed(() => this.ops.isAddGuestModalOpen());
  get newGuestForm() { return this.ops.newGuestForm; }

  isInvoiceReceiptModalOpen = computed(() => this.ops.isInvoiceReceiptModalOpen());
  selectedInvoiceReceipt = computed(() => this.ops.selectedInvoiceReceipt());

  isSignaturePadOpen = computed(() => this.ops.isSignaturePadOpen());
  isCustomAmenityModalOpen = computed(() => this.ops.isCustomAmenityModalOpen());
  newAmenityForm = this.ops.newAmenityForm;

  availableRoomsList = computed(() => this.rooms().filter(r => r.status === 'AVAILABLE'));
  occupiedRoomsList = computed(() => this.rooms().filter(r => r.status === 'OCCUPIED'));
  bookings = computed(() => this.state.bookings());
  invoices = computed(() => this.state.invoices());

  ngOnInit(): void {
    const savedTheme = localStorage.getItem('smartstay_theme') || 'dark';
    this.currentTheme.set(savedTheme as 'dark' | 'light');
    if (savedTheme === 'light') {
      document.body.classList.add('theme-light');
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.body.classList.remove('theme-light');
      document.documentElement.setAttribute('data-theme', 'dark');
    }

    this.state.loadData();
    this.loadRbacFromDb();
    this.hostLedgerService.loadHostFinance(String(this.state.getCurrentMainAgentId()));
    this.loadHostReviewsBadge();
    this.loadHostBlogBadge();
    this.route.queryParamMap.subscribe(params => {
      const account = params.get('account');
      const property = params.get('property');
      const moduleSlug = params.get('module');
      
      if (account) {
        const currentUser = this.authService.currentUserSignal()?.username;
        if (currentUser && account !== currentUser) {
          this.router.navigate(['/403']);
          return;
        }
      }

      if (property) {
        if (property.startsWith('p')) {
          const pId = parseInt(property.substring(1), 10);
          if (!isNaN(pId)) {
            const changed = Number(this.state.selectedPropertyId()) !== pId;
            this.selectedPropertyId.set(pId);
            this.state.selectedPropertyId.set(pId);
            if (changed) {
              this.state.loadData();
            }
          }
        } else if (property === 'all') {
          this.selectedPropertyId.set('ALL');
          this.state.selectedPropertyId.set('ALL');
        }
      }

      if (moduleSlug) {
        this.activeNavTab.set(this.slugToTab(moduleSlug));
      }
    });
    this.route.paramMap.subscribe(params => {
      const tabSlug = params.get('tab');
      if (tabSlug) {
        this.activeNavTab.set(this.slugToTab(tabSlug));
      }
    });
  }

  loadData(): void {
    this.state.loadData();
    this.loadRbacFromDb();
    this.hostLedgerService.loadHostFinance(String(this.state.getCurrentMainAgentId()));
    this.loadHostReviewsBadge();
    this.loadHostBlogBadge();
    this.toastService.info('Đang cập nhật dữ liệu thời gian thực...');
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => this.router.navigate(['/auth/login']),
      error: () => this.router.navigate(['/auth/login'])
    });
  }


  tabToSlug(tab: string): string {
    const map: any = {
      'HOST_DASHBOARD_ANALYTICS': 'analytics',
      'HOST_ROOMS': 'rooms',
      'HOST_ROOM_TYPES': 'room-types',
      'HOST_STAFF_MANAGEMENT': 'staff',
      'HOST_MARKETPLACE': 'marketplace',
      'HOST_SERVICES': 'services',
      'HOST_LEASES': 'leases',
      'HOST_HOUSEKEEPING': 'housekeeping',
      'HOST_LEDGER': 'ledger',
      'HOST_CUSTOMERS': 'customers',
      'HOST_PRICING': 'pricing',
      'HOST_BOOKINGS': 'bookings',
      'HOST_AUTOMATION': 'automation',
      'HOST_BLOG': 'blog',
      'HOST_REVIEWS': 'reviews'
    };
    return map[tab] || 'analytics';
  }

  slugToTab(slug: string): string {
    const map: any = {
      'analytics': 'HOST_DASHBOARD_ANALYTICS',
      'rooms': 'HOST_ROOMS',
      'room-types': 'HOST_ROOM_TYPES',
      'staff': 'HOST_STAFF_MANAGEMENT',
      'marketplace': 'HOST_MARKETPLACE',
      'services': 'HOST_SERVICES',
      'leases': 'HOST_LEASES',
      'housekeeping': 'HOST_HOUSEKEEPING',
      'ledger': 'HOST_LEDGER',
      'customers': 'HOST_CUSTOMERS',
      'pricing': 'HOST_PRICING',
      'bookings': 'HOST_BOOKINGS',
      'automation': 'HOST_AUTOMATION',
      'blog': 'HOST_BLOG',
      'reviews': 'HOST_REVIEWS'
    };
    return map[slug] || 'HOST_DASHBOARD_ANALYTICS';
  }

    deleteRoomType(id: number): void {
    if (!id) return;
    this.http.delete(`${environment.apiUrl}/stay-manager/room-types/${id}`).subscribe({
      next: () => {
        this.toastService.success('Đã xóa hạng phòng thành công!');
        this.loadData();
      },
      error: (err: any) => this.toastService.error('Lỗi khi xóa hạng phòng: ' + (err.error?.message || err.message))
    });
  }

  loadRbacFromDb(): void {
    this.rbac.loadRbacFromDb();
  }

  // Helpers
    hasActionPermission(action: string): boolean {
    if (this.isAgentAdmin()) return true;
    const subRole = this.currentUserSubRole();
    if (!subRole) return false;
    return this.rbac.isActionAllowedForRole(subRole, action);
  }

  isTabPermittedForCurrentRole(tab: string): boolean {
    if (this.isAgentAdmin()) return true;
    const subRole = this.currentUserSubRole();
    if (!subRole) return false;
    return this.rbac.isModuleAllowedForRole(subRole, tab);
  }

  openAddPropertyModal(): void {
    this.toastService.info('Liên hệ Quản trị viên để đăng ký cơ sở mới.');
  }

  getPropertyRoomsCount(propId?: number | null): number {
    if (!propId) return 0;
    return this.rooms().filter(r => r.propertyId === propId).length;
  }

  getCurrentAgentPropertyName(): string {
    return this.state.getCurrentAgentPropertyName();
  }

  getPropertyName(id: number): string {
    const p = this.properties().find(item => item.id === id);
    return p ? p.name : `Cơ sở #${id}`;
  }

  getRoomTypeLabel(typeId: any): string {
    if (typeof typeId === "string") return typeId;
    const rt = this.roomTypes().find(r => r.id == typeId);
    return rt ? rt.name : "Phòng nội bộ";

  }

  getRoleBadgeIcon(role: any): string {
    return 'fa-hotel';
  }

  getRoleDisplayName(role: any): string {
    return 'Agent Admin';
  }

  getRoomNumberByRoomId(id: number): string {
    const r = this.rooms().find(item => item.id === id);
    return r ? `Phòng ${r.roomNumber}` : `#${id}`;
  }

  getCustomerNameByCustomerId(id: number): string {
    const cust = this.guestProfiles().find(c => c.id === id);
    return cust ? cust.fullName : 'Khách lưu trú';
  }

  // Operation Handlers
  openDirectBookingModal(room: Room): void { this.ops.openDirectBooking(room); }
  closeDirectBookingModal(): void { this.ops.isDirectBookingModalOpen.set(false); }
  submitDirectBooking(form: any): void { this.ops.submitDirectBooking(form); }

  transferRoomFromDirectBooking(event: any): void {
    const currentRoom = this.selectedRoomForBooking();
    if (!currentRoom || !event?.targetRoom) return;
    this.ops.transferRoom({
      currentRoom,
      targetRoom: event.targetRoom,
      previousRoomTargetStatus: event.previousRoomTargetStatus || 'MAINTENANCE',
      reason: event.reason || ''
    });
  }

  transferRoomFromBillingDrawer(event: any): void {
    const currentRoom = this.activeBilling()?.room;
    if (!currentRoom || !event?.targetRoom) return;
    this.ops.transferRoom({
      currentRoom,
      targetRoom: event.targetRoom,
      previousRoomTargetStatus: event.previousRoomTargetStatus || 'MAINTENANCE',
      reason: event.reason || ''
    });
  }

  openBillingDrawer(room: Room): void { this.ops.openBillingDrawer(room); }
  openBillingDrawerByBooking(b: any): void {
    const r = this.rooms().find(item => item.id === b.roomId);
    if (r) this.ops.openBillingDrawer(r);
  }
  closeBillingDrawer(): void { this.ops.isBillingDrawerOpen.set(false); }
  printInvoiceBill(): void { this.ops.openGuestInvoice(); }
  confirmCheckoutPayment(): void { this.ops.confirmCheckoutPayment(); }

  
  openRoomTypeBatchModal(): void { 
    this.selectedRoomTypeForEdit.set(null);
    this.isRoomTypeBatchModalOpen.set(true); 
  }
  openEditRoomTypeModal(rt: RoomType): void {
    this.selectedRoomTypeForEdit.set(rt);
    this.isRoomTypeBatchModalOpen.set(true);
  }
  closeRoomTypeBatchModal(): void { 
    this.isRoomTypeBatchModalOpen.set(false); 
    this.selectedRoomTypeForEdit.set(null);
  }

  openAddRoomModal(): void {
    const quota = this.subscriptionQuota();
    if (quota.roomsUsed >= quota.maxRooms) {
      this.pendingActionAfterUpgrade.set('ADD_ROOM');
      this.openQuotaModal('LIMIT_REACHED', 'ROOM', '', 0, 0);
      return;
    }
    this.openAddRoomModalDirect();
  }

  private openAddRoomModalDirect(): void {
    const prop = this.state.selectedProperty();
    const propId = prop ? prop.id : (this.state.properties().length > 0 ? this.state.properties()[0].id : 1);
    const availableTypes = this.state.roomTypes().filter(rt => rt.propertyId == propId);
    this.ops.newRoomForm = {
      propertyId: propId,
      roomTypeId: availableTypes.length > 0 ? availableTypes[0].id : '',
      roomNumber: '',
      floor: 1,
      status: 'AVAILABLE',
      electricityRate: 3500,
      waterRate: 20000
    };
    this.ops.isAddRoomModalOpen.set(true);
  }

  openEditRoomModal(r: Room): void {
    this.ops.editingRoomForm = {
      id: r.id,
      propertyId: r.propertyId,
      roomTypeId: r.roomTypeId || '',
      roomNumber: r.roomNumber,
      floor: r.floor || 1,
      status: r.status || 'AVAILABLE',
      electricityRate: r.electricityRate !== undefined && r.electricityRate !== null ? r.electricityRate : 3500,
      waterRate: r.waterRate !== undefined && r.waterRate !== null ? r.waterRate : 20000
    };
    this.ops.isEditRoomModalOpen.set(true);
  }

  closeRoomModal(): void {
    this.ops.isAddRoomModalOpen.set(false);
    this.ops.isEditRoomModalOpen.set(false);
  }

  saveRoomModal(form: any): void {
    if (this.isEditRoomModalOpen()) {
      this.state.updateRoom(form.id, form, () => this.closeRoomModal());
    } else {
      const quota = this.subscriptionQuota();
      if (quota.roomsUsed >= quota.maxRooms) {
        this.closeRoomModal();
        this.pendingActionAfterUpgrade.set('ADD_ROOM');
        this.openQuotaModal('LIMIT_REACHED', 'ROOM', '', 0, 0);
        return;
      }
      const roomNumLabel = form?.roomNumber ? `Phòng #${String(form.roomNumber).trim()}` : 'phòng mới';
      this.state.createRoom(form, (created) => {
        this.closeRoomModal();
        const label = created?.roomNumber ? `Phòng #${created.roomNumber}` : roomNumLabel;
        this.openQuotaModal('POST_CREATE_ADVISORY', 'ROOM', label, 1, 0);
      }, true);
    }
  }
  deleteRoom(r: Room): void { this.ops.deleteRoom(r); }
  markRoomCleaned(r: Room): void { this.ops.updateRoomStatus(r, 'AVAILABLE'); }
  markRoomRepaired(r: Room): void { this.ops.updateRoomStatus(r, 'AVAILABLE'); }
  checkInBookedRoom(r: Room): void { this.ops.checkInBookedRoom(r); }
  cancelBookedRoom(r: Room): void {
    const candidates = this.state.bookings().filter(
      b => Number(b.roomId) === Number(r.id) && (b.status === 'CONFIRMED' || b.status === 'BOOKED' || b.status === 'PENDING')
    );
    candidates.sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
    const booking = candidates[0];
    if (booking) {
      this.ops.cancelBooking(booking);
    } else {
      this.ops.updateRoomStatus(r, 'AVAILABLE');
    }
  }
  checkInBooking(b: any): void { this.ops.checkInBooking(b); }
  cancelBooking(b: any): void { this.ops.cancelBooking(b); }
  resetRoomFilters(): void {
    this.roomSearchQuery.set('');
    this.roomFilterPropertyId.set('ALL');
    this.roomFilterType.set('ALL');
    this.roomFilterStatus.set('ALL');
    this.roomSortBy.set('DEFAULT');
  }

  openRoomImportJobModal(): void { this.toastService.info('Tính năng Import Excel bất đồng bộ.'); }
  openAmenityManagerModal(): void { this.ops.isCustomAmenityModalOpen.set(true); }
  openPostMarketplaceModal(rt?: RoomType): void {
    if (rt) {
      const existing = this.marketplaceListings().find(l =>
        (l.roomTypeId != null && rt.id != null && Number(l.roomTypeId) === Number(rt.id)) ||
        (l.propertyId == rt.propertyId && l.roomType && rt.name && l.roomType.trim().toLowerCase() === rt.name.trim().toLowerCase())
      );
      if (existing) {
        this.openEditMarketplaceModal(existing);
        return;
      }
      this.ops.postMarketplaceForm = {
        roomTypeId: rt.id,
        highlightTitle: `Cho thuê ${rt.name} view đẹp`,
        otaPrice: rt.basePrice || 500000,
        commissionRatePercent: this.platformCommissionRate() || 5,
        vatRate: this.platformVatRate() || 10,
        vatInclusive: rt.vatInclusive !== false,
        discountPercent: 0,
        cancellationPolicy: 'FREE_24H',
        instantBooking: true,
        propertyId: rt.propertyId,
        imageUrl: rt.imageUrl || '',
        galleryImages: rt.galleryImages || '',
        videoUrl: rt.videoUrl || '',
        amenities: rt.amenities || ''
      };
    } else {
      this.ops.postMarketplaceForm = {
        roomTypeId: '',
        highlightTitle: '',
        otaPrice: 500000,
        commissionRatePercent: this.platformCommissionRate() || 5,
        vatRate: this.platformVatRate() || 10,
        vatInclusive: true,
        discountPercent: 0,
        cancellationPolicy: 'FREE_24H',
        instantBooking: true
      };
    }
    this.ops.isPostMarketplaceModalOpen.set(true);
  }

  openEditMarketplaceModal(l: MarketplaceListing): void {
    this.ops.selectedListingForEdit.set(l);
    this.ops.postMarketplaceForm = {
      id: l.id,
      roomTypeId: l.roomTypeId || l.roomType,
      highlightTitle: l.title || `Cho thuê ${l.roomType || ''}`,
      otaPrice: l.otaPrice || l.finalOnlinePrice || 500000,
      commissionRatePercent: l.commissionRatePercent || this.platformCommissionRate() || 5,
      vatRate: l.vatRate || this.platformVatRate() || 10,
      vatInclusive: l.vatInclusive !== false,
      discountPercent: l.discountPercent || 0,
      cancellationPolicy: l.cancellationPolicy || 'FREE_24H',
      instantBooking: l.instantBooking !== false,
      propertyId: l.propertyId,
      propertyName: l.propertyName,
      imageUrl: l.imageUrl || '',
      galleryImages: l.galleryImages || '',
      videoUrl: l.videoUrl || '',
      amenities: l.amenities || ''
    };
    this.ops.isPostMarketplaceModalOpen.set(true);
  }

  closePostMarketplaceModal(): void { this.ops.isPostMarketplaceModalOpen.set(false); }

  submitPostMarketplace(f: any): void { 
    const currentProp = this.state.selectedProperty();
    const payload = {
      ...f,
      propertyId: currentProp?.id || f.propertyId,
      propertyName: currentProp?.name || f.propertyName || 'Khách Sạn',
      propertyType: currentProp?.propertyType || 'HOTEL'
    };
    if (f.id) {
      this.state.updateMarketplaceListing(f.id, payload, () => {
        this.closePostMarketplaceModal();
      });
    } else {
      this.state.createMarketplaceListing(payload, () => {
        this.closePostMarketplaceModal();
      });
    }
  }

  openEditListingPriceModal(l: MarketplaceListing): void { this.openEditMarketplaceModal(l); }
  closeEditListingPriceModal(): void { this.ops.isEditListingPriceModalOpen.set(false); }
  submitEditListingPrice(f: any): void {
    const selected = this.ops.selectedListingForEdit();
    if (selected && selected.id) {
      this.state.updateMarketplaceListing(selected.id, f, () => {
        this.closeEditListingPriceModal();
      });
    } else {
      this.closeEditListingPriceModal();
    }
  }
  toggleListingOnline(l: MarketplaceListing): void { this.state.toggleListingOnline(l); }
  toggleInstantBooking(l: MarketplaceListing): void {
    if (l.id) {
      this.state.updateMarketplaceListing(l.id, { instantBooking: !l.instantBooking });
    }
  }
  selectedListingForBoost = signal<MarketplaceListing | null>(null);
  openOtaBoostModal(l: MarketplaceListing): void { this.selectedListingForBoost.set(l); }
  closeOtaBoostModal(): void { this.selectedListingForBoost.set(null); }

  toggleBoostListing(l: MarketplaceListing): void { this.state.toggleListingBoost(l); }
  configureBoostListing(event: OtaBoostSubmitEvent): void {
    this.state.configureListingBoost(
      event.listing,
      {
        action: event.action,
        boostMode: event.boostMode,
        packageCode: event.packageCode,
        paymentMethod: event.paymentMethod
      },
      event.onComplete
    );
  }
  deleteMarketplaceListing(l: MarketplaceListing): void {
    if (confirm(`Bạn có chắc muốn gỡ tin "${l.title || 'này'}" khỏi sàn SmartStay không?`)) {
      this.state.deleteMarketplaceListing(l.id);
    }
  }

  openAddServiceItemModal(): void {
    this.ops.newServiceForm = { name: '', category: 'DRINK', price: 20000, unit: 'Lon', icon: 'fa-wine-bottle', description: '' };
    this.ops.isAddServiceModalOpen.set(true);
  }
  openEditServiceItemModal(item: ServiceItem): void { this.ops.editingServiceForm = { ...item }; this.ops.isEditServiceModalOpen.set(true); }
  closeServiceItemModal(): void { this.ops.isAddServiceModalOpen.set(false); this.ops.isEditServiceModalOpen.set(false); }
  saveServiceItemModal(f: any): void {
    if (this.ops.isEditServiceModalOpen() && this.ops.editingServiceForm && this.ops.editingServiceForm.id) {
      this.state.updateServiceItem(this.ops.editingServiceForm.id, f, () => {
        this.closeServiceItemModal();
      });
    } else {
      this.state.createServiceItem(f, () => {
        this.closeServiceItemModal();
      });
    }
  }
  deleteServiceItem(item: ServiceItem): void {
    if (confirm(`Bạn có chắc muốn xóa món "${item.name}" khỏi menu dịch vụ?`)) {
      this.state.deleteServiceItem(item.id);
    }
  }
  updatePropertyFacilities(facilities: string): void {
    const list = facilities.split(',').map(s => s.trim()).filter(Boolean);
    this.state.savePropertyAmenities(list);
  }
  seedDefaultServices(): void { this.state.seedDefaultServicesForProperty(); }
  openAddServiceOrderModal(roomNum?: string): void { this.ops.isAddServiceOrderModalOpen.set(true); }
  closeServiceOrderModal(): void { this.ops.isAddServiceOrderModalOpen.set(false); }
  submitServiceOrderModal(res: any): void {
    if (!res || !res.roomNumber) {
      this.toastService.error('Vui lòng chọn phòng cần gọi dịch vụ / minibar');
      return;
    }
    const itemIds = Object.keys(res.items || {});
    if (itemIds.length === 0) {
      this.toastService.error('Vui lòng chọn ít nhất 1 món dịch vụ / minibar');
      return;
    }

    const room = this.rooms().find(r => r.roomNumber === res.roomNumber);
    const customerName = room?.guestName || ('Khách phòng ' + res.roomNumber);
    const catalog = this.state.services();
    const propId = this.selectedProperty()?.id;

    const ordersToCreate = itemIds.map(idStr => {
      const id = Number(idStr);
      const qty = Number(res.items[id]);
      const catItem = catalog.find(c => c.id === id);
      const unitPrice = catItem?.price || 0;
      return {
        roomNumber: res.roomNumber,
        customerName: customerName,
        itemName: catItem?.name || 'Dịch vụ minibar',
        quantity: qty,
        unitPrice: unitPrice,
        totalPrice: unitPrice * qty,
        orderedAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        status: 'DELIVERED',
        propertyId: propId,
        agentId: this.state.getCurrentMainAgentId()
      };
    }).filter(o => o.quantity > 0);

    if (ordersToCreate.length === 0) {
      this.toastService.error('Vui lòng chọn số lượng món lớn hơn 0');
      return;
    }

    this.state.createServiceOrders(ordersToCreate, () => {
      this.closeServiceOrderModal();
    });
  }

  openAddLeaseModal(): void {
    const today = new Date();
    const sixMonthsLater = new Date(today.getFullYear(), today.getMonth() + 6, today.getDate());
    const pad = (n: number) => String(n).padStart(2, '0');
    const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const prop = this.selectedProperty();
    const user: any = this.authService.currentUserSignal();
    const seq = String((this.leases().length || 0) + 1).padStart(3, '0');

    this.ops.newLeaseForm = {
      contractCode: `HD-${today.getFullYear()}-${seq}`,
      roomNumber: '',
      tenantName: '',
      identityCard: '',
      phone: '',
      tenantEmail: '',
      tenantAddress: '',
      occupantsCount: 1,
      landlordName: user?.fullName || user?.username || prop?.name || '',
      landlordPhone: prop?.phone || user?.phone || '',
      monthlyRent: 4500000,
      depositAmount: 4500000,
      paymentCycleMonths: 1,
      paymentDueDay: 5,
      electricityRate: 3500,
      waterRate: 20000,
      serviceFee: 150000,
      startDate: fmt(today),
      endDate: fmt(sixMonthsLater),
      noticePeriodDays: 30,
      depositPolicy: 'Hoàn trả 100% tiền cọc trong vòng 07 ngày sau khi thanh lý đúng hạn, đã thanh toán đủ điện nước và bàn giao nguyên trạng phòng.',
      houseRules: 'Giữ yên tĩnh sau 22h00; Không nuôi thú cưng; Không tự ý khoan đục sửa chữa kết cấu; Tuân thủ PCCC và khai báo tạm trú đầy đủ; Không tự ý sang nhượng phòng.',
      handoverAssets: '01 Giường nệm, 01 Tủ quần áo, 01 Điều hòa, 01 Bình nóng lạnh, 01 Bộ chìa khóa phòng & thẻ từ.',
      termsAndConditions: '1. Bên B có trách nhiệm thanh toán tiền thuê và phí điện nước đúng hạn hàng tháng.\n2. Trường hợp đơn phương chấm dứt hợp đồng trước hạn mà không báo trước đúng số ngày quy định, Bên B mất tiền đặt cọc; nếu Bên A chấm dứt trước hạn không có lý do chính đáng, Bên A hoàn cọc và bồi thường tương đương 01 tháng tiền cọc.\n3. Bên B chịu trách nhiệm giữ gìn tài sản bàn giao; hư hỏng do lỗi sử dụng sẽ khấu trừ theo giá thị trường.\n4. Mọi tranh chấp phát sinh được giải quyết trên tinh thần thương lượng và theo pháp luật Việt Nam hiện hành.'
    };
    this.ops.isAddLeaseModalOpen.set(true);
  }
  closeLeaseModal(): void { this.ops.isAddLeaseModalOpen.set(false); }
  submitLeaseModal(f: any): void {
    if (!f?.contractCode || !String(f.contractCode).trim()) {
      this.toastService.error('Vui lòng nhập mã hợp đồng!');
      return;
    }
    if (!f?.roomNumber) {
      this.toastService.error('Vui lòng chọn phòng cho thuê!');
      return;
    }
    if (!f?.tenantName || !f?.phone) {
      this.toastService.error('Vui lòng nhập đầy đủ tên và số điện thoại khách thuê!');
      return;
    }
    this.state.createLease(f, () => {
      this.closeLeaseModal();
    });
  }
  terminateLease(lease: any): void {
    if (!lease?.id) return;
    if (!confirm(`Xác nhận thanh lý hợp đồng [${lease.contractCode}] (Phòng #${lease.roomNumber})?`)) return;
    this.state.updateLeaseStatus(lease.id, 'TERMINATED');
  }
  deleteLease(lease: any): void {
    if (!lease?.id) return;
    if (!confirm(`Xóa vĩnh viễn hợp đồng [${lease.contractCode}]?`)) return;
    this.state.deleteLease(lease.id);
  }

  openAddMaintenanceModal(): void {
    this.ops.newMaintenanceTicketForm = {
      roomNumber: '',
      category: 'ĐIỆN - NƯỚC',
      priority: 'MEDIUM',
      technicianName: '',
      issueDescription: '',
      costEstimate: 0
    };
    this.ops.isAddMaintenanceTicketModalOpen.set(true);
  }
  closeMaintenanceModal(): void { this.ops.isAddMaintenanceTicketModalOpen.set(false); }
  submitMaintenanceModal(f: any): void {
    if (!f?.roomNumber) {
      this.toastService.error('Vui lòng chọn phòng gặp sự cố!');
      return;
    }
    if (!f?.issueDescription || !String(f.issueDescription).trim()) {
      this.toastService.error('Vui lòng nhập mô tả chi tiết sự cố!');
      return;
    }
    this.state.createMaintenanceTicket(f, () => {
      this.closeMaintenanceModal();
    });
  }
  createHousekeepingTask(payload: any): void {
    if (!payload?.roomNumber) {
      this.toastService.error('Vui lòng chọn số phòng cần dọn dẹp!');
      return;
    }
    this.state.createHousekeepingTask(payload);
  }
  updateHousekeepingStatus(t: any, s: string): void {
    if (!t?.id) return;
    this.state.updateHousekeepingTask(t.id, { status: s });
  }
  assignHousekeepingStaff(t: any, assignedStaff: string): void {
    if (!t?.id) return;
    this.state.updateHousekeepingTask(t.id, { assignedStaff });
  }
  deleteHousekeepingTask(t: any): void {
    if (!t?.id) return;
    if (!confirm(`Xóa lệnh dọn phòng #${t.roomNumber}?`)) return;
    this.state.deleteHousekeepingTask(t.id);
  }
  updateMaintenanceStatus(t: any, status: string): void {
    if (!t?.id) return;
    this.state.updateMaintenanceTicket(t.id, { status });
  }
  assignMaintenanceTechnician(t: any, technicianName: string): void {
    if (!t?.id) return;
    this.state.updateMaintenanceTicket(t.id, { technicianName });
  }
  resolveMaintenanceTicket(t: any): void {
    if (!t?.id) return;
    this.state.updateMaintenanceTicket(t.id, { status: 'RESOLVED' });
  }
  deleteMaintenanceTicket(t: any): void {
    if (!t?.id) return;
    if (!confirm(`Xóa phiếu bảo trì phòng #${t.roomNumber}?`)) return;
    this.state.deleteMaintenanceTicket(t.id);
  }

  openAddTransactionModal(): void { this.ops.isAddLedgerTransactionModalOpen.set(true); }
  closeTransactionModal(): void { this.ops.isAddLedgerTransactionModalOpen.set(false); }
  submitTransactionModal(f: any): void { this.closeTransactionModal(); this.toastService.success('Đã ghi sổ quỹ thu chi'); }

  openAddGuestModal(): void { this.ops.isAddGuestModalOpen.set(true); }
  closeGuestModal(): void { this.ops.isAddGuestModalOpen.set(false); }
  submitGuestModal(f: any): void { this.closeGuestModal(); this.toastService.success('Đã thêm khách hàng CRM'); }
  exportPoliceReport(): void { this.toastService.success('Đã xuất báo cáo tạm trú (CSV)'); }
  setGuestQuickDatePreset(p: string): void { this.guestFilterQuickRange.set(p); }
  resetGuestFilters(): void { this.guestSearchQuery.set(''); this.guestFilterTier.set('ALL'); }
  togglePoliceReported(g: any): void { g.policeReported = !g.policeReported; }

  openAddVoucherModal(): void {
    const today = new Date().toISOString().substring(0, 10);
    const availableTypes = this.state.roomTypes().map(rt => rt.name);
    const fallbackTypes = availableTypes.length > 0 ? [availableTypes[0]] : ['Phòng Tiêu Chuẩn (STANDARD)'];
    const currentRooms = this.rooms();

    this.ops.newVoucherForm = {
      code: '',
      discountPercent: 15,
      minBookingValue: 500000,
      maxDiscount: 200000,
      validFrom: today,
      validUntil: '2026-12-31',
      usageLimitType: 'LIMITED',
      maxUsageCount: 50,
      usedCount: 0,
      scopeType: 'ALL_ROOMS',
      selectedRoomNumbers: currentRooms.length > 0 ? [currentRooms[0].roomNumber] : [],
      selectedRoomTypes: fallbackTypes
    };
    this.ops.isAddVoucherModalOpen.set(true);
  }

  closeVoucherModal(): void {
    this.ops.isAddVoucherModalOpen.set(false);
  }

  submitVoucherModal(f: any): void {
    if (!f.code) {
      this.toastService.error('Vui lòng nhập mã Voucher!');
      return;
    }

    let targetDisplay = '🌐 Toàn bộ phòng hiện có (Tất cả cơ sở)';
    if (f.scopeType === 'SPECIFIC_ROOMS') {
      if (!f.selectedRoomNumbers || f.selectedRoomNumbers.length === 0) {
        this.toastService.error('Vui lòng tích chọn ít nhất 1 phòng riêng lẻ để áp dụng!');
        return;
      }
      targetDisplay = `🛏️ Áp dụng riêng lẻ (${f.selectedRoomNumbers.length} phòng): ${f.selectedRoomNumbers.join(', ')}`;
    } else if (f.scopeType === 'SPECIFIC_ROOM_TYPES') {
      if (!f.selectedRoomTypes || f.selectedRoomTypes.length === 0) {
        this.toastService.error('Vui lòng tích chọn ít nhất 1 loại phòng để áp dụng!');
        return;
      }
      targetDisplay = `🏷️ Áp dụng loại phòng: ${f.selectedRoomTypes.join(', ')}`;
    }

    const todayStr = new Date().toISOString().substring(0, 10);
    const validFrom = f.validFrom || todayStr;
    const validUntil = f.validUntil || '2026-12-31';

    let initialStatus: 'ACTIVE' | 'UPCOMING' | 'EXPIRED' | 'DEPLETED' = 'ACTIVE';
    if (validFrom > todayStr) {
      initialStatus = 'UPCOMING';
    } else if (validUntil < todayStr) {
      initialStatus = 'EXPIRED';
    }

    const payload = {
      code: (f.code || 'VOUCHER').toUpperCase().trim(),
      discountPercent: Number(f.discountPercent) || 10,
      minBookingValue: Number(f.minBookingValue) || 500000,
      maxDiscount: Number(f.maxDiscount) || 200000,
      validFrom: validFrom,
      validUntil: validUntil,
      usageLimitType: f.usageLimitType || 'LIMITED',
      maxUsageCount: f.usageLimitType === 'LIMITED' ? (Number(f.maxUsageCount) || 50) : undefined,
      usedCount: 0,
      status: initialStatus,
      scopeType: f.scopeType || 'ALL_ROOMS',
      appliedTargetDisplay: targetDisplay
    };

    this.state.createVoucher(payload, () => {
      this.closeVoucherModal();
    });
  }

  deleteVoucher(v: any): void {
    if (confirm(`Bạn có chắc chắn muốn xóa mã voucher "${v.code}"?`)) {
      this.state.deleteVoucher(v.id);
    }
  }

  openEditPricingRuleModal(rule: DynamicPriceRule): void {
    this.ops.editingPricingRuleForm = { ...rule };
    this.ops.isEditPricingRuleOpen.set(true);
  }

  closeEditPricingRuleModal(): void {
    this.ops.isEditPricingRuleOpen.set(false);
  }

  savePricingRuleModal(f: any): void {
    if (f && f.id) {
      this.state.updatePricingRule(f.id, {
        weekdayPrice: Number(f.weekdayPrice) || 0,
        weekendPrice: Number(f.weekendPrice) || 0,
        holidaySurchargePercent: Number(f.holidaySurchargePercent) || 0,
        vatInclusive: f.vatInclusive !== false
      }, () => {
        this.closeEditPricingRuleModal();
      });
    }
  }

  openInvoiceReceiptModal(inv: any): void {
    if (!inv) return;
    const room = this.rooms().find(r => r.roomNumber === inv.roomNumber || r.id === inv.roomId) || {
      id: inv.roomId || 1,
      roomNumber: inv.roomNumber || '101',
      roomType: inv.roomType || 'Standard',
      propertyId: inv.propertyId || 1,
      basePrice: inv.basePrice || inv.roomCharge || 1800000,
      status: 'AVAILABLE'
    };

    const receipt: ActiveBillingReceipt = {
      room: room as any,
      customer: {
        fullName: inv.customerName || inv.fullName || 'Khách vãng lai',
        phone: inv.customerPhone || inv.phone || '0901234567',
        identityCard: inv.customerIdentity || inv.identityCard || '079201008899',
        address: inv.customerAddress || 'Hà Nội'
      },
      stayDetails: {
        checkInDate: inv.checkInDate || new Date().toISOString().slice(0, 10),
        checkOutDate: inv.checkOutDate || new Date().toISOString().slice(0, 10),
        nightsCount: inv.nightsCount || 1,
        roomPricePerNight: inv.basePrice || inv.roomCharge || 1800000,
        totalRoomCharge: inv.roomCharge || inv.originalStayAmount || inv.totalAmount || 2160000,
        discountAmount: inv.discountAmount || 0,
        appliedVoucherCode: inv.voucherCode || undefined,
        vatInclusive: true,
        vatRate: 10,
        vatAmount: Math.round(((inv.roomCharge || inv.totalAmount || 2160000) * 0.1)),
        commissionRate: 10,
        commissionAmount: Math.round(((inv.roomCharge || inv.totalAmount || 2160000) * 0.1)),
        hostNetEarning: (inv.totalAmount || 2160000) - Math.round(((inv.roomCharge || inv.totalAmount || 2160000) * 0.2))
      },
      servicesUsed: inv.servicesUsed || [],
      totalServiceCharge: inv.serviceFee || inv.totalServiceCharge || 0,
      depositPaid: inv.depositPaid || inv.deposit || 0,
      finalTotalDue: inv.totalAmount || inv.finalTotalDue || 2160000,
      paymentMethod: inv.paymentMethod && inv.paymentMethod !== 'CASH' ? inv.paymentMethod : 'BANK_TRANSFER'
    };

    this.ops.openGuestInvoice(receipt);
  }
  closeInvoiceReceiptModal(): void { this.ops.isInvoiceReceiptModalOpen.set(false); }
  printInvoiceReceipt(inv: any): void { this.openInvoiceReceiptModal(inv); }

  closeSignaturePadModal(): void { this.ops.isSignaturePadOpen.set(false); }
  confirmDigitalSignature(): void { this.closeSignaturePadModal(); this.toastService.success('Chữ ký đã được lưu'); }

  closeAmenityManagerModal(): void { this.ops.isCustomAmenityModalOpen.set(false); }
  createCustomAmenityModal(f: any): void { 
    if (!f.name) return;
    this.state.createAmenity(f, () => {
      this.ops.newAmenityForm.name = '';
      this.ops.newAmenityForm.icon = 'fa-wifi';
    });
  }
  deleteCustomAmenityModal(a: Amenity): void { this.state.deleteAmenity(a); }

  setAgentAnalyticsTimeRange(t: any): void { this.agentAnalyticsTimeRange.set(t); }
  exportAgentAnalyticsCSV(): void { this.toastService.success('Đã xuất báo cáo doanh thu'); }
  refreshAgentAnalytics(): void { this.loadData(); }

  
  // Action Permissions Details Modal
  isActionPopupOpen = signal(false);
  selectedPopupModule = signal<ModulePermissionConfig | null>(null);
  selectedPopupRole = signal<AgentRoleConfig | null>(null);

  openActionPopup(mod: ModulePermissionConfig, role?: AgentRoleConfig): void {
    this.selectedPopupModule.set(mod);
    this.selectedPopupRole.set(role || this.getSelectedRoleConfig() || (this.agentRoleConfigs().length > 0 ? this.agentRoleConfigs()[0] : null));
    this.isActionPopupOpen.set(true);
  }

  closeActionPopup(): void {
    this.isActionPopupOpen.set(false);
  }

  // Add / Edit Staff Modal
  isAddStaffModalOpen = signal(false);
  isEditingStaff = signal(false);
  editingStaffId = signal<number | null>(null);
  newStaffForm = signal<any>({
    fullName: '',
    identityCard: '',
    phone: '',
    email: '',
    address: '',
    username: '',
    roleCode: '',
    password: ''
  });

  openAddStaffModal(): void {
    const quota = this.subscriptionQuota();
    if (quota.staffUsed >= quota.maxStaff) {
      this.pendingActionAfterUpgrade.set('ADD_STAFF');
      this.openQuotaModal('LIMIT_REACHED', 'STAFF', '', 0, 0);
      return;
    }
    this.openAddStaffModalDirect();
  }

  private openAddStaffModalDirect(): void {
    this.isEditingStaff.set(false);
    this.editingStaffId.set(null);
    this.newStaffForm.set({
      fullName: '',
      identityCard: '',
      phone: '',
      email: '',
      address: '',
      username: '',
      roleCode: '',
      password: ''
    });
    this.isAddStaffModalOpen.set(true);
  }

  openQuotaOverviewModal(resource: SubscriptionQuotaResource): void {
    this.pendingActionAfterUpgrade.set(null);
    this.openQuotaModal('UPGRADE_OVERVIEW', resource, '', 0, 0);
  }

  private openQuotaModal(
    mode: SubscriptionQuotaModalMode,
    resource: SubscriptionQuotaResource,
    createdLabel: string,
    roomsDelta: number,
    staffDelta: number
  ): void {
    this.quotaModalMode.set(mode);
    this.quotaModalResource.set(resource);
    this.quotaModalCreatedLabel.set(createdLabel);
    this.quotaModalRoomsDelta.set(roomsDelta);
    this.quotaModalStaffDelta.set(staffDelta);
    this.isQuotaModalOpen.set(true);
  }

  closeQuotaModal(): void {
    this.isQuotaModalOpen.set(false);
    this.quotaModalRoomsDelta.set(0);
    this.quotaModalStaffDelta.set(0);
    this.pendingActionAfterUpgrade.set(null);
  }

  openSubscriptionPlansFromQuotaModal(): void {
    this.closeQuotaModal();
    this.ledgerInitialTab.set('SUBSCRIPTION');
    this.setTab('HOST_LEDGER');
  }

  handleQuotaUpgradePlan(plan: PartnerPlanOption): void {
    if (!plan?.planCode || this.quotaUpgradingPlanCode()) return;
    const hostId = String(this.state.getCurrentMainAgentId());
    const hostName = this.getCurrentAgentPropertyName();
    this.quotaUpgradingPlanCode.set(plan.planCode);

    this.hostLedgerService.saveBankAccount(hostId, {
      hostName,
      subscribePlanCode: plan.planCode
    }).subscribe({
      next: () => {
        this.quotaUpgradingPlanCode.set(null);
        this.quotaModalRoomsDelta.set(0);
        this.quotaModalStaffDelta.set(0);
        this.quotaModalMode.set('UPGRADE_SUCCESS');
      },
      error: (err) => {
        this.quotaUpgradingPlanCode.set(null);
        this.toastService.error(err?.error?.message || 'Không thể nâng cấp gói thuê bao lúc này.');
      }
    });
  }

  continuePendingActionFromQuotaModal(): void {
    const pending = this.pendingActionAfterUpgrade();
    this.closeQuotaModal();
    if (pending === 'ADD_ROOM') {
      this.openAddRoomModalDirect();
    } else if (pending === 'ADD_STAFF') {
      this.openAddStaffModalDirect();
    }
  }

  openEditStaffModal(staff: any): void {
    if (!staff?.id) return;
    this.isEditingStaff.set(true);
    this.editingStaffId.set(Number(staff.id));
    this.newStaffForm.set({
      id: staff.id,
      userUid: staff.userUid || '',
      fullName: staff.fullName || '',
      identityCard: staff.identityCard || '',
      phone: staff.phone || '',
      email: staff.email || '',
      address: staff.address || '',
      username: staff.username || '',
      roleCode: staff.role || '',
      status: staff.status || 'ACTIVE',
      password: ''
    });
    this.isAddStaffModalOpen.set(true);
  }

  closeAddStaffModal(): void {
    this.isAddStaffModalOpen.set(false);
    this.isEditingStaff.set(false);
    this.editingStaffId.set(null);
  }

  submitAddStaffModal(form: any): void {
    if (this.isEditingStaff() && this.editingStaffId()) {
      if (!form.fullName || !form.roleCode || !form.phone) {
        this.toastService.error('Vui lòng điền đầy đủ Họ tên, Số điện thoại và Vai trò (*)');
        return;
      }
      const staffId = this.editingStaffId()!;
      const updatePayload: any = {
        firstName: String(form.fullName).trim(),
        lastName: '',
        phoneNumber: String(form.phone).trim(),
        identityCard: form.identityCard ? String(form.identityCard).trim() : '',
        address: form.address ? String(form.address).trim() : '',
        subRole: form.roleCode,
        isActive: form.status ? form.status === 'ACTIVE' : true
      };
      if (form.email && String(form.email).trim()) {
        updatePayload.email = String(form.email).trim();
      }
      if (form.password && String(form.password).trim()) {
        updatePayload.password = String(form.password).trim();
      }

      this.http.put<any>(`${environment.apiUrl}/users/${staffId}`, updatePayload).subscribe({
        next: () => {
          this.toastService.success(`Đã cập nhật thông tin nhân viên "${form.fullName}" thành công!`);
          this.state.loadStaffUsers();
          this.closeAddStaffModal();
        },
        error: (err) => {
          console.error('Error updating staff:', err);
          this.toastService.error(err?.error?.message || 'Không thể cập nhật thông tin nhân viên!');
        }
      });
      return;
    }

    if (!form.fullName || !form.username || !form.roleCode || !form.password || !form.identityCard || !form.phone) {
      this.toastService.error('Vui lòng điền đầy đủ các trường bắt buộc (*)');
      return;
    }

    const quota = this.subscriptionQuota();
    if (quota.staffUsed >= quota.maxStaff) {
      this.closeAddStaffModal();
      this.pendingActionAfterUpgrade.set('ADD_STAFF');
      this.openQuotaModal('LIMIT_REACHED', 'STAFF', '', 0, 0);
      return;
    }

    const currentAgent = this.authService.currentUserSignal();
    const parentAgentId = currentAgent?.id;

    if (!parentAgentId) {
      this.toastService.error('Lỗi bảo mật: Không thể xác thực phiên làm việc hiện tại.');
      return;
    }

    const payload = {
      username: form.username,
      email: form.email || null,
      password: form.password,
      firstName: form.fullName,
      lastName: '',
      phoneNumber: form.phone,
      identityCard: form.identityCard,
      address: form.address,
      subRole: form.roleCode,
      propertyId: this.selectedPropertyId() === 'ALL' ? null : this.selectedPropertyId()
    };

    const staffDisplayLabel = `nhân sự ${String(form.fullName).trim()}`;
    this.http.post<any>(`${environment.apiUrl}/users/agents/${parentAgentId}/staff`, payload).subscribe({
      next: () => {
        this.state.loadStaffUsers();
        this.closeAddStaffModal();
        this.openQuotaModal('POST_CREATE_ADVISORY', 'STAFF', staffDisplayLabel, 0, 1);
      },
      error: (err) => {
        console.error('Error creating staff:', err);
        this.toastService.error(err.error?.message || 'Có lỗi bảo mật hoặc Username đã tồn tại.');
      }
    });
  }

  openAddCustomRoleModal(): void { this.toastService.info('Mở modal thêm vai trò'); }
  resetRolePermissionsToDefault(): void { this.rbac.resetRolePermissions(); }

  toggleStaffStatus(s: any): void {
    if (!s?.id) return;
    const isCurrentlyActive = s.status === 'ACTIVE';
    const action = isCurrentlyActive ? 'deactivate' : 'activate';
    this.http.put<any>(`${environment.apiUrl}/users/${s.id}/${action}`, {}).subscribe({
      next: () => {
        this.toastService.success(isCurrentlyActive
          ? `Đã tạm khóa tài khoản nhân viên @${s.username}`
          : `Đã mở khóa tài khoản nhân viên @${s.username}`);
        this.state.loadStaffUsers();
      },
      error: (err) => {
        console.error('Error toggling staff status:', err);
        this.toastService.error(err?.error?.message || 'Không thể cập nhật trạng thái nhân viên!');
      }
    });
  }

  deleteStaff(s: any): void {
    if (!s?.id) return;
    if (!confirm(`Xác nhận ẩn & khóa tài khoản nhân viên "${s.fullName}" (@${s.username})? Dữ liệu lịch sử vẫn được bảo toàn (valid_flag = 2).`)) {
      return;
    }
    this.http.delete(`${environment.apiUrl}/users/${s.id}`).subscribe({
      next: () => {
        this.state.agentStaffList.update(list => list.filter(i => i.id !== s.id));
        this.toastService.success(`Đã khóa & ẩn tài khoản nhân viên @${s.username} (valid_flag = 2)`);
      },
      error: (err) => {
        console.error('Error soft-deleting staff:', err);
        this.toastService.error(err?.error?.message || 'Không thể khóa tài khoản nhân viên!');
      }
    });
  }
  grantAllModulesForRole(r: any): void { this.rbac.grantAllModules(r); }
  clearAllModulesForRole(r: any): void { this.rbac.clearAllModules(r); }
  deleteCustomRole(r: any): void { this.rbac.deleteCustomRole(r); }
  saveAgentRoleConfigs(): void {
    this.rbac.saveAgentRoleConfigs();
  }
  setRoleDataScope(r: string, s: any): void { this.rbac.setRoleDataScope(r, s); }
  toggleModuleForRole(r: string, m: string): void { this.rbac.toggleModuleForRole(r, m); }
  toggleActionForRole(r: string, a: string): void { this.rbac.toggleActionForRole(r, a); }
  getSelectedRoleConfig(): any { return this.rbac.getSelectedRoleConfig(); }
  isModuleAllowedForRole(r: string, m: string): boolean { return this.rbac.isModuleAllowedForRole(r, m); }
  isActionAllowedForRole(r: string, a: string): boolean { return this.rbac.isActionAllowedForRole(r, a); }
  getModuleActions(m: string): any[] { return this.rbac.getModuleActions(m); }
}
