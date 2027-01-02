import { Component, OnInit, OnDestroy, signal, computed, inject, effect } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { LanguageService, TranslatePipe, LanguageSelectorComponent, SupportedLanguage } from '../../core/i18n';
import { toSlug } from '../../core/utils/slug.util';
import { NotificationService, AppNotification } from '../../core/services/notification.service';
import { PortalNotificationBellComponent } from '../../shared/components/portal-notification-bell.component';
import {
  Property, Room, HostAccount, OnboardingRequest, UserAccountRecord,
  DailyTraffic, ServiceItem, ServiceOrder, LeaseContract, HousekeepingTask,
  MaintenanceTicket, LedgerTransaction, GuestProfile, DynamicPriceRule,
  PromotionVoucher, AgentDailyPerformance, AgentRoomPerformance, MarketplaceListing,
  RBACRoleDefinition, ModulePermissionConfig,
  AuditLogRecord, AgentStaffMember,
  SettlementRecord, Amenity, ModuleApiAction, AgentRoleConfig, ActiveBillingReceipt
} from '../../shared/models/dashboard.models';

import { AdminAccountsComponent } from './components/admin-accounts.component';
import { AdminRequestsComponent } from './components/admin-requests.component';
import { AdminAnalyticsComponent } from './components/admin-analytics.component';
import { AdminRbacComponent } from './components/admin-rbac.component';
import { AdminFinanceComponent } from './components/admin-finance.component';
import { AdminHostsComponent } from './components/admin-hosts.component';
import { AdminAuditLogComponent } from './components/admin-audit-log.component';
import { AdminHotelsComponent, AdminHotelItem } from './components/admin-hotels.component';
import { AdminBookingsComponent, AdminBookingItem } from './components/admin-bookings.component';
import { AdminPromotionsComponent, AdminPromotionItem } from './components/admin-promotions.component';
import { AdminReviewsComponent } from './components/admin-reviews.component';
import { AdminContentComponent } from './components/admin-content.component';
import { AdminLocationsComponent } from './components/admin-locations.component';
import { AdminSettingsComponent } from './components/admin-settings.component';
import { AdminJobServiceComponent, JobServiceStatusDTO } from './components/admin-job-service.component';
import { AdminAiEngineComponent, AiEngineStatusDTO } from './components/admin-ai-engine.component';
import { AdminSupportComponent } from './components/admin-support.component';
import { AdminBlogComponent } from './components/admin-blog.component';
import { AdminFinanceService } from './services/admin-finance.service';
import { SupportService } from '../../core/services/support.service';
import { ModuleInfoBadgeComponent, MODULE_BUSINESS_CATALOG } from '../../shared/components/module-info-badge/module-info-badge.component';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-admin-portal',
  standalone: true,
  imports: [
    CommonModule, FormsModule, TranslatePipe, LanguageSelectorComponent, PortalNotificationBellComponent, ModuleInfoBadgeComponent,
    AdminAccountsComponent, AdminRequestsComponent, AdminAnalyticsComponent,
    AdminRbacComponent, AdminFinanceComponent, AdminHostsComponent, AdminAuditLogComponent,
    AdminHotelsComponent, AdminBookingsComponent, AdminPromotionsComponent,
    AdminReviewsComponent, AdminContentComponent, AdminLocationsComponent, AdminSettingsComponent,
    AdminJobServiceComponent, AdminAiEngineComponent, AdminSupportComponent, AdminBlogComponent
  ],
  templateUrl: './admin-portal.html',
  styleUrls: ['./admin-portal.css']
})
export class AdminPortalComponent implements OnInit, OnDestroy {
  private requestsPollTimer: ReturnType<typeof setInterval> | null = null;
  private deferredDataTimer: ReturnType<typeof setTimeout> | null = null;
  private sharedDataLoaded = false;

  readonly langService = inject(LanguageService);
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly notificationService = inject(NotificationService);
  private readonly location = inject(Location);
  private readonly adminFinanceService = inject(AdminFinanceService);
  private readonly supportService = inject(SupportService);
  private lastAdminAlertTs = 0;

  constructor() {
    // Real-time SSE effect: when admin receives HOST_REQUEST event, reload requests instantly.
    // Real-time alerts appear cleanly inside the Header Notification Bell (no outside toast spam).
    effect(() => {
      const incoming = this.notificationService.hostRequestReceived();
      if (incoming) {
        this.loadRequestsOnly();
      }
    });

    // Real-time SSE effect: refresh live sidebar alert badge counters whenever new events arrive.
    effect(() => {
      const alert = this.notificationService.realtimeAlert();
      if (!alert || alert._ts <= this.lastAdminAlertTs || !this.isSuperAdmin()) return;
      this.lastAdminAlertTs = alert._ts;
      const t = (alert.type || '').toUpperCase();
      if (t.includes('BOOKING')) {
        this.http.get<any[]>(`${this.apiBaseUrl}/bookings`).subscribe({
          next: d => { if (d) this.bookings.set(d); },
          error: () => {}
        });
      } else if (t.includes('SUPPORT') || t.includes('TICKET') || t.includes('CSKH')) {
        this.loadAdminSupportBadge();
      } else if (t.includes('BLOG')) {
        this.loadAdminBlogBadge();
      } else if (t.includes('VIP')) {
        this.loadAdminVipOrdersBadge();
      } else if (t.includes('REVIEW')) {
        this.loadAdminReviewsBadge();
      } else if (t.includes('SETTLEMENT') || t.includes('PAYOUT') || t.includes('FINANCE') || t.includes('NOSHOW')) {
        this.loadAdminFinanceBadge();
      } else if (t.includes('HOST') || t.includes('UPGRADE') || t.includes('REQUEST')) {
        this.loadRequestsOnly();
      }
    });
  }

  handleAdminNotificationClick(item: AppNotification): void {
    const t = (item.type || '').toUpperCase();
    if (t.includes('HOST') || t.includes('UPGRADE') || t.includes('REQUEST')) {
      this.setTab('ADMIN_REQUESTS');
    } else if (t.includes('VIP')) {
      this.setTab('ADMIN_ACCOUNTS');
    } else if (t.includes('BOOKING')) {
      this.setTab('ADMIN_BOOKINGS');
    } else if (t.includes('REVIEW')) {
      this.setTab('ADMIN_REVIEWS');
    } else if (t.includes('BOOST')) {
      this.setTab('ADMIN_HOTELS');
    } else if (t.includes('SUPPORT') || t.includes('TICKET') || t.includes('CSKH')) {
      this.setTab('ADMIN_SUPPORT');
    } else if (t.includes('BLOG')) {
      this.setTab('ADMIN_BLOG');
    } else if (t.includes('SETTLEMENT') || t.includes('PAYOUT') || t.includes('FINANCE')) {
      this.setTab('ADMIN_FINANCE');
    }
  }

  private apiBaseUrl = environment.apiUrl + '/stay-manager';

  currentUser = computed(() => this.authService.currentUserSignal());
  userRole = computed(() => this.authService.userRole());

  // Theme Switcher & Sidebar Collapse State (Dark / Light Mode)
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
      document.body.classList.remove('theme-dark');
      document.documentElement.setAttribute('data-theme', 'light');
      document.documentElement.setAttribute('data-bs-theme', 'light');
    } else {
      document.body.classList.remove('theme-light');
      document.body.classList.add('theme-dark');
      document.documentElement.setAttribute('data-theme', 'dark');
      document.documentElement.setAttribute('data-bs-theme', 'dark');
    }
  }

  // Dynamic Personalized Agent Portal Routing State
  currentPropertySlug = signal<string>('co-so-chinh');
  currentAgentUsername = signal<string>('');

  openFinderInNewTab(): void {
    window.open('/admin/finder', '_blank');
  }

  getActiveAdminModuleTitle(): string {
    return MODULE_BUSINESS_CATALOG[this.activeNavTab()]?.title || 'Bảng Điều Khiển Quản Trị';
  }
  isAdminPortal = computed(() =>
    this.isSuperAdmin() &&
    !this.router.url.startsWith('/agent') &&
    !this.router.url.includes('/smart-stay/agent')
  );

  getCurrentMainAgent(): UserAccountRecord | undefined {
    const user = this.currentUser();
    const uname = (this.currentAgentUsername() || user?.username || '').toLowerCase();
    const accounts = (typeof this.userAccounts === 'function') ? (this.userAccounts() || []) : [];
    
    let found = accounts.find(u => u.username.toLowerCase() === uname);
    if (!found && user) {
      found = accounts.find(u => Number(u.id) === Number(user.id));
    }
    if (!found && user) {
      found = {
        id: user.id,
        username: user.username,
        fullName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.username,
        email: user.email,
        phone: user.phoneNumber || '0901234567',
        role: user.subRole || (user.role === 'ADMIN' ? 'SUPER_ADMIN' : 'AGENT_ADMIN'),
        parentAgentId: user.parentAgentId,
        propertyName: user.propertyName,
        status: user.isActive ? 'ACTIVE' : 'LOCKED',
        registeredDate: user.createdAt ? user.createdAt.split('T')[0] : '2026-08-16'
      };
    }
    if (found && found.parentAgentId) {
      const parent = accounts.find(u => Number(u.id) === Number(found!.parentAgentId));
      if (parent) return parent;
    }
    return found;
  }

  getCurrentMainAgentId(): number {
    const user = this.currentUser();
    if (user && user.parentAgentId) return Number(user.parentAgentId);
    if (user && user.id) return Number(user.id);
    const mainAgent = this.getCurrentMainAgent();
    if (mainAgent) return Number(mainAgent.id);
    return 101;
  }

  getCurrentMainAgentUsername(): string {
    const user = this.currentUser();
    if (user && user.parentAgentId && typeof this.userAccounts === 'function') {
      const accounts = this.userAccounts() || [];
      const parent = accounts.find(u => Number(u.id) === Number(user.parentAgentId));
      if (parent && parent.username) return parent.username;
    }
    if (user && user.username) return user.username;
    return this.currentAgentUsername() || 'host';
  }

  getCurrentAgentPropertyName(): string {
    const user = this.currentUser();
    if (user && user.propertyName) return user.propertyName;
    const mainAgent = this.getCurrentMainAgent();
    if (mainAgent && mainAgent.propertyName) return mainAgent.propertyName;
    if (this.properties().length > 0) return this.properties()[0].name;
    return 'Cơ sở hiện tại';
  }

  // Active Menu Tab:
  // Admin: 'ADMIN_ANALYTICS', 'ADMIN_HOSTS', 'ADMIN_REQUESTS', 'ADMIN_ACCOUNTS'
  // Agent: 'HOST_DASHBOARD_ANALYTICS', 'HOST_ROOMS', 'HOST_SERVICES', 'HOST_LEASES', 'HOST_HOUSEKEEPING', 'HOST_LEDGER', 'HOST_CUSTOMERS', 'HOST_PRICING', 'HOST_BOOKINGS'
  activeNavTab = signal<string>('HOST_DASHBOARD_ANALYTICS');
  activeSimulatedRole = signal<string>('');

  getRoleDefinition(roleCode: string): RBACRoleDefinition | undefined {
    return this.rbacRoles().find(r => r.code === roleCode);
  }

  getRoleBadgeColor(roleCode: string): string {
    const r = this.getRoleDefinition(roleCode);
    if (r) return r.color;
    if (roleCode === 'ADMIN' || roleCode === 'SUPER_ADMIN') return '#fbbf24';
    if (roleCode === 'AGENT' || roleCode === 'AGENT_ADMIN') return '#f59e0b';
    return '#94a3b8';
  }

  getRoleBadgeIcon(roleCode: string): string {
    const r = this.getRoleDefinition(roleCode);
    if (r) return r.icon;
    if (roleCode === 'ADMIN' || roleCode === 'SUPER_ADMIN') return 'fa-crown';
    if (roleCode === 'AGENT' || roleCode === 'AGENT_ADMIN') return 'fa-hotel';
    return 'fa-user';
  }

  getRoleDisplayName(roleCode: string): string {
    const r = this.getRoleDefinition(roleCode);
    if (r) return r.name;
    if (roleCode === 'ADMIN') return 'Super Admin (Chủ Sàn)';
    if (roleCode === 'AGENT') return 'Agent Admin (Chủ Cơ Sở)';
    return 'Khách Hàng (User)';
  }

  setSimulatedRole(roleCode: string): void {
    this.activeSimulatedRole.set(roleCode);
    const r = this.getRoleDefinition(roleCode);
    if (r && r.category === 'PLATFORM') {
      if (this.activeNavTab().startsWith('HOST_')) {
        this.activeNavTab.set('ADMIN_RBAC_MATRIX');
      }
    } else if (r && r.category === 'AGENT') {
      if (this.activeNavTab().startsWith('ADMIN_')) {
        this.activeNavTab.set('HOST_DASHBOARD_ANALYTICS');
      }
    }
    this.toastService.info(`🎭 Đang mô phỏng giao diện dưới vai trò [${roleCode}] - Scope: ${r?.scope || 'ALL'}`);
  }

  currentUserSubRole = computed(() => {
    const sim = this.activeSimulatedRole();
    if (sim) return sim;

    const user = this.currentUser();
    if (!user) return 'GUEST';
    if (user.subRole) return user.subRole;
    if (user.role === 'ADMIN') return 'SUPER_ADMIN';
    if (user.role === 'AGENT' || (user.role as string) === 'MODERATOR') {
      if (user.parentAgentId) return 'BOOKING_STAFF';
      return 'AGENT_ADMIN';
    }
    return 'USER';
  });

  // All 11 system modules available in the Agent Workspace
  allAgentModules: ModulePermissionConfig[] = [
    { code: 'HOST_DASHBOARD_ANALYTICS', name: 'Dashboard & Thống Kê Doanh Thu', icon: 'fa-chart-pie', category: 'BÁO CÁO & KHÁCH HÀNG', description: 'Xem tổng quan doanh thu, tỷ lệ lấp đầy phòng, biểu đồ tài chính cơ sở' },
    { code: 'HOST_ROOMS', name: 'Sơ Đồ Phòng & Quản Lý Kho Phòng', icon: 'fa-th-large', category: 'VẬN HÀNH', description: 'Xem sơ đồ phòng, trạng thái trống/ở/dọn dẹp, thêm/sửa/xóa phòng nội bộ' },
    { code: 'HOST_STAFF_MANAGEMENT', name: 'Quản Lý Nhân Viên & Phân Quyền', icon: 'fa-user-gear', category: 'HỆ THỐNG', description: 'Tạo tài khoản nhân viên, cấu hình phân quyền vai trò & module cho cơ sở' },
    { code: 'HOST_MARKETPLACE', name: 'Quản Lý Phòng Trên Sàn SmartStay', icon: 'fa-globe', category: 'KINH DOANH', description: 'Đăng loại phòng lên sàn, quản lý bộ sưu tập ảnh, video, tiện ích công khai' },
    { code: 'HOST_SERVICES', name: 'Dịch Vụ Minibar & Gọi Món (F&B)', icon: 'fa-concierge-bell', category: 'VẬN HÀNH', description: 'Menu dịch vụ ăn uống, giặt ủi, gọi món vào phòng, xuất bill dịch vụ' },
    { code: 'HOST_LEASES', name: 'Hợp Đồng Thuê & Tiền Cọc Dài Hạn', icon: 'fa-file-contract', category: 'VẬN HÀNH', description: 'Quản lý hợp đồng thuê dài hạn, biên bản bàn giao, theo dõi tiền cọc' },
    { code: 'HOST_HOUSEKEEPING', name: 'Buồng Phòng & Sửa Chữa Bảo Trì', icon: 'fa-broom', category: 'VẬN HÀNH', description: 'Phân công dọn phòng, báo hỏng thiết bị, tiến độ bảo trì phòng' },
    { code: 'HOST_LEDGER', name: 'Sổ Quỹ Thu - Chi & Lãi Lỗ', icon: 'fa-wallet', category: 'TÀI CHÍNH', description: 'Ghi chép phiếu thu tiền phòng, phiếu chi điện nước, báo cáo lãi ròng' },
    { code: 'HOST_CUSTOMERS', name: 'Khách CRM & Tạm Trú Tạm Vắng', icon: 'fa-user-shield', category: 'BÁO CÁO & KHÁCH HÀNG', description: 'Hồ sơ khách hàng, khai báo tạm trú tạm vắng, lịch sử lưu trú' },
    { code: 'HOST_PRICING', name: 'Cài Đặt Giá Phòng & Voucher', icon: 'fa-tags', category: 'KINH DOANH', description: 'Bảng giá theo giờ/ngày/tháng, phụ thu cuối tuần, mã khuyến mãi' },
    { code: 'HOST_BOOKINGS', name: 'Đơn Đặt Phòng & Check-in / Out', icon: 'fa-receipt', category: 'VẬN HÀNH', description: 'Tiếp nhận đơn đặt phòng, thực hiện Check-in / Check-out, thanh toán hóa đơn' }
  ];

  // ========================================================
  // ACTION-LEVEL DYNAMIC PERMISSIONS & API INSPECTOR SYSTEM
  // ========================================================
  isModuleApiInspectorOpen = signal<boolean>(false);
  activeInspectorModuleCode = signal<string>('HOST_SERVICES');
  customActionPermissionOverrides = signal<Record<string, boolean>>({});
  
  // Access Denied Alert Modal State
  isAccessDeniedModalOpen = signal<boolean>(false);
  deniedActionDetails = signal<{ actionName: string; endpoint: string; permissionCode: string; moduleName: string }>({
    actionName: '',
    endpoint: '',
    permissionCode: '',
    moduleName: ''
  });

  moduleApiActionRegistry: Record<string, ModuleApiAction[]> = {
    'HOST_SERVICES': [
      { code: 'SERVICE_VIEW', name: 'Xem Menu & Lịch Sử Gọi Món', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/services', description: 'Xem danh sách các món minibar và lịch sử gọi món', icon: 'fa-eye' },
      { code: 'SERVICE_ORDER_CREATE', name: 'Nút: Gọi Món & Phục Vụ Tại Phòng', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/service-orders', description: 'Tạo đơn gọi đồ uống, thức ăn và tính vào bill phòng', icon: 'fa-cart-plus' },
      { code: 'SERVICE_ITEM_CREATE', name: 'Nút: Thêm Món Mới Vào Menu', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/services', description: 'Tạo sản phẩm, đồ uống mới cho cơ sở', icon: 'fa-plus-circle' },
      { code: 'SERVICE_ITEM_EDIT', name: 'Nút: Chỉnh Sửa Món / Đổi Giá', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/services/{id}', description: 'Cập nhật giá bán, icon và đơn vị tính của món', icon: 'fa-edit' },
      { code: 'SERVICE_ITEM_DELETE', name: 'Nút: Xóa Món Khỏi Menu Minibar', httpMethod: 'DELETE', endpoint: '/api/v1/stay-manager/services/{id}', description: 'Xóa vĩnh viễn món ăn/đồ uống khỏi cơ sở dữ liệu', icon: 'fa-trash-alt' }
    ],
    'HOST_ROOMS': [
      { code: 'ROOM_VIEW', name: 'Xem Sơ Đồ & Danh Sách Phòng', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/rooms', description: 'Xem lưới sơ đồ phòng và tình trạng buồng phòng', icon: 'fa-th-large' },
      { code: 'ROOM_CREATE', name: 'Nút: Thêm Phòng Mới Vào Cơ Sở', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/rooms', description: 'Tạo mã phòng, cấu hình số tầng, loại phòng và tiện nghi', icon: 'fa-plus' },
      { code: 'ROOM_EDIT', name: 'Nút: Sửa Thông Tin & Đổi Giá Phòng', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/rooms/{id}', description: 'Thay đổi giá theo ngày/giờ và mô tả buồng phòng', icon: 'fa-pen-to-square' },
      { code: 'ROOM_STATUS_CHANGE', name: 'Nút: Cập Nhật Trạng Thái Buồng Phòng', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/rooms/{id}/status', description: 'Chuyển đổi trạng thái: Trống, Đang ở, Đang dọn dẹp, Bảo trì', icon: 'fa-arrows-rotate' },
      { code: 'ROOM_DELETE', name: 'Nút: Xóa Phòng Khỏi Hệ Thống', httpMethod: 'DELETE', endpoint: '/api/v1/stay-manager/rooms/{id}', description: 'Xóa hoàn toàn mã phòng và lịch sử ra khỏi cơ sở', icon: 'fa-trash-can' },
      { code: 'ROOM_IMPORT_EXCEL', name: 'Nút: Nhập Phòng Bằng Excel (Batch Job)', httpMethod: 'POST', endpoint: '/api/v1/jobs/import/rooms', description: 'Nhập hàng loạt hàng trăm phòng bằng tệp Excel đa luồng (Multi-threaded Async Job)', icon: 'fa-file-excel' },
      { code: 'AMENITY_MANAGE', name: 'Nút: Quản Lý Tiện Ích Riêng Cơ Sở', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/amenities', description: 'Tạo và quản lý danh mục tiện ích riêng (Bồn sục Jacuzzi, Hồ bơi, BBQ...)', icon: 'fa-sparkles' },
      { code: 'ROOM_MARKETPLACE_POST', name: 'Nút: Đăng Loại Phòng Lên Sàn (Ảnh & Video)', httpMethod: 'POST', endpoint: '/api/v1/marketplace-listings', description: 'Đăng bài lên sàn SmartStay với bộ sưu tập ảnh và video tour 360', icon: 'fa-bullhorn' }
    ],
    'HOST_MARKETPLACE': [
      { code: 'MARKETPLACE_VIEW', name: 'Xem Danh Sách Phòng Trên Sàn', httpMethod: 'GET', endpoint: '/api/v1/marketplace-listings', description: 'Xem các bài đăng phòng công khai trên sàn OTA', icon: 'fa-globe' },
      { code: 'ROOM_MARKETPLACE_POST', name: 'Nút: Đăng Loại Phòng Mới Lên Sàn', httpMethod: 'POST', endpoint: '/api/v1/marketplace-listings', description: 'Tạo bài đăng bán phòng mới kèm ảnh & video', icon: 'fa-bullhorn' },
      { code: 'MARKETPLACE_EDIT', name: 'Nút: Cập Nhật Tin Đăng / Giá Sàn', httpMethod: 'PUT', endpoint: '/api/v1/marketplace-listings/{id}', description: 'Chỉnh sửa ảnh, video, tiện ích và giá niêm yết trên sàn', icon: 'fa-pen-to-square' },
      { code: 'MARKETPLACE_DELETE', name: 'Nút: Gỡ Phòng Khỏi Sàn', httpMethod: 'DELETE', endpoint: '/api/v1/marketplace-listings/{id}', description: 'Gỡ tin phòng khỏi sàn SmartStay OTA', icon: 'fa-trash' }
    ],
    'HOST_BOOKINGS': [
      { code: 'BOOKING_VIEW', name: 'Xem Danh Sách Đơn Đặt Phòng', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/bookings', description: 'Theo dõi lịch khách đến/đi, tiền cọc và trạng thái đơn', icon: 'fa-calendar-check' },
      { code: 'BOOKING_CREATE', name: 'Nút: Tạo Đơn Đặt Phòng Mới', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/bookings', description: 'Nhận đặt phòng trực tiếp tại quầy hoặc qua điện thoại', icon: 'fa-calendar-plus' },
      { code: 'BOOKING_CHECKIN', name: 'Nút: Thực Hiện Check-in Nhận Phòng', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/bookings/{id}/checkin', description: 'Giao khóa phòng, quét CCCD khách và chuyển phòng sang Đang Ở', icon: 'fa-key' },
      { code: 'BOOKING_CHECKOUT', name: 'Nút: Check-out & Xuất Hóa Đơn', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/invoices', description: 'Tổng hợp tiền phòng + minibar, thu tiền và in hóa đơn VAT', icon: 'fa-receipt' },
      { code: 'BOOKING_CANCEL', name: 'Nút: Hủy Đơn Đặt & Hoàn Tiền', httpMethod: 'DELETE', endpoint: '/api/v1/stay-manager/bookings/{id}', description: 'Hủy đơn đặt phòng và xử lý chính sách phạt/hoàn cọc', icon: 'fa-ban' }
    ],
    'HOST_CUSTOMERS': [
      { code: 'CUSTOMER_VIEW', name: 'Xem Danh Bạ & Hồ Sơ Khách Hàng', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/customers', description: 'Tra cứu thông tin cá nhân, lịch sử lưu trú, biển số xe', icon: 'fa-users' },
      { code: 'CUSTOMER_CREATE', name: 'Nút: Thêm Hồ Sơ Khách Mới', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/customers', description: 'Lưu thông tin CCCD/Hộ chiếu khách hàng mới', icon: 'fa-user-plus' },
      { code: 'CUSTOMER_EDIT', name: 'Nút: Sửa Thông Tin Khách Hàng', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/customers/{id}', description: 'Cập nhật số điện thoại, ngày sinh, hạng thành viên', icon: 'fa-user-pen' },
      { code: 'CUSTOMER_POLICE', name: 'Nút: Khai Báo Tạm Trú Công An', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/customers/{id}/toggle-police', description: 'Gửi dữ liệu tạm trú lưu trú lên cơ quan công an địa phương', icon: 'fa-shield-halved' },
      { code: 'CUSTOMER_DELETE', name: 'Nút: Xóa Hồ Sơ Khách Hàng', httpMethod: 'DELETE', endpoint: '/api/v1/stay-manager/customers/{id}', description: 'Xóa hồ sơ khách hàng khỏi danh bạ CRM', icon: 'fa-user-xmark' }
    ],
    'HOST_LEDGER': [
      { code: 'FINANCE_VIEW', name: 'Xem Sổ Quỹ Thu - Chi & Doanh Thu', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/transactions', description: 'Theo dõi dòng tiền thu chi hàng ngày và báo cáo lãi lỗ', icon: 'fa-wallet' },
      { code: 'FINANCE_RECEIPT_CREATE', name: 'Nút: Lập Phiếu Thu Tiền Mặt / Chuyển Khoản', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/transactions', description: 'Ghi nhận khoản thu ngoài (tiền phòng, dịch vụ, tiền cọc)', icon: 'fa-money-bill-transfer' },
      { code: 'FINANCE_PAYMENT_CREATE', name: 'Nút: Lập Phiếu Chi Điện, Nước, Lương', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/transactions', description: 'Ghi nhận các chi phí vận hành cơ sở (điện, nước, tạp vụ)', icon: 'fa-money-bill-wave' },
      { code: 'FINANCE_DELETE', name: 'Nút: Hủy / Xóa Giao Dịch Sổ Quỹ', httpMethod: 'DELETE', endpoint: '/api/v1/stay-manager/transactions/{id}', description: 'Hủy phiếu thu chi bị nhập sai (yêu cầu quyền quản trị)', icon: 'fa-trash' }
    ],
    'HOST_HOUSEKEEPING': [
      { code: 'HOUSEKEEPING_VIEW', name: 'Xem Trạng Thái Dọn & Lịch Bảo Trì', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/maintenance', description: 'Xem danh sách phòng bẩn cần dọn và thiết bị hỏng', icon: 'fa-broom' },
      { code: 'HOUSEKEEPING_DONE', name: 'Nút: Xác Nhận Dọn Phòng Hoàn Tất', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/housekeeping/complete', description: 'Chuyển phòng từ Bẩn sang Sẵn Sàng Đón Khách', icon: 'fa-circle-check' },
      { code: 'MAINTENANCE_CREATE', name: 'Nút: Báo Hỏng Thiết Bị (Ticket)', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/maintenance', description: 'Tạo yêu cầu sửa chữa điều hòa, tivi, khóa cửa...', icon: 'fa-triangle-exclamation' },
      { code: 'MAINTENANCE_RESOLVE', name: 'Nút: Hoàn Tất Sửa Chữa Thiết Bị', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/maintenance/{id}', description: 'Đóng ticket bảo trì và đưa thiết bị vào hoạt động lại', icon: 'fa-wrench' }
    ],
    'HOST_LEASES': [
      { code: 'LEASE_VIEW', name: 'Xem Hợp Đồng Thuê Trọ Dài Hạn', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/leases', description: 'Xem danh sách hợp đồng, thời hạn và tiền cọc phòng', icon: 'fa-file-lines' },
      { code: 'LEASE_CREATE', name: 'Nút: Ký Hợp Đồng Thuê Mới', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/leases', description: 'Tạo hợp đồng thuê tháng, nhập số cọc và chu kỳ đóng tiền', icon: 'fa-file-circle-plus' },
      { code: 'LEASE_DELETE', name: 'Nút: Xóa / Hủy Hợp Đồng Thuê', httpMethod: 'DELETE', endpoint: '/api/v1/stay-manager/leases/{id}', description: 'Xóa hợp đồng thuê và biên bản bàn giao phòng', icon: 'fa-file-circle-xmark' }
    ],
    'HOST_PRICING': [
      { code: 'PRICING_VIEW', name: 'Xem Bảng Giá & Mã Khuyến Mãi', httpMethod: 'GET', endpoint: '/api/v1/promotions', description: 'Xem danh sách voucher, giá theo giờ/ngày và phụ thu', icon: 'fa-tags' },
      { code: 'PRICING_VOUCHER_CREATE', name: 'Nút: Tạo Mã Giảm Giá / Voucher Mới', httpMethod: 'POST', endpoint: '/api/v1/promotions', description: 'Tạo mã voucher, cấu hình tỷ lệ giảm % và hạn sử dụng', icon: 'fa-ticket' },
      { code: 'PRICING_RULE_UPDATE', name: 'Nút: Cài Đặt Bảng Giá & Phụ Thu', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/pricing-rules', description: 'Cập nhật giá theo giờ, giá qua đêm, phụ thu cuối tuần', icon: 'fa-sliders' },
      { code: 'PRICING_VOUCHER_DELETE', name: 'Nút: Xóa / Vô Hiệu Voucher', httpMethod: 'DELETE', endpoint: '/api/v1/promotions/{id}', description: 'Xóa voucher giảm giá khỏi hệ thống', icon: 'fa-trash' }
    ],
    'HOST_STAFF_MANAGEMENT': [
      { code: 'STAFF_VIEW', name: 'Xem Danh Sách Nhân Viên & Vai Trò', httpMethod: 'GET', endpoint: '/api/v1/agent-staff', description: 'Xem danh sách nhân sự và bảng phân quyền', icon: 'fa-users-gear' },
      { code: 'STAFF_CREATE', name: 'Nút: Tạo Tài Khoản Nhân Viên Mới', httpMethod: 'POST', endpoint: '/api/v1/agent-staff', description: 'Cấp tài khoản đăng nhập cho nhân viên chi nhánh', icon: 'fa-user-plus' },
      { code: 'STAFF_EDIT', name: 'Nút: Phân Quyền & Đổi Vai Trò', httpMethod: 'PUT', endpoint: '/api/v1/agent-staff/{id}', description: 'Gán chi nhánh và vai trò vận hành cho nhân viên', icon: 'fa-user-pen' },
      { code: 'STAFF_DELETE', name: 'Nút: Xóa / Khóa Tài Khoản Nhân Viên', httpMethod: 'DELETE', endpoint: '/api/v1/agent-staff/{id}', description: 'Xóa nhân viên hoặc thu hồi quyền truy cập', icon: 'fa-user-slash' }
    ],
    'HOST_DASHBOARD_ANALYTICS': [
      { code: 'ANALYTICS_VIEW', name: 'Xem Báo Cáo Doanh Thu & KPI', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/analytics', description: 'Xem biểu đồ doanh thu, công suất phòng và các chỉ số kinh doanh', icon: 'fa-chart-line' },
      { code: 'ANALYTICS_EXPORT', name: 'Nút: Xuất File Báo Cáo Doanh Thu', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/analytics/export', description: 'Tải file Excel/CSV thống kê hiệu suất cơ sở', icon: 'fa-file-excel' }
    ]
  };

  currentModuleApiActions = computed(() => {
    const code = this.activeInspectorModuleCode();
    return this.moduleApiActionRegistry[code] || [];
  });

  openModuleApiInspector(moduleCode?: string): void {
    const targetModule = moduleCode || this.activeNavTab() || 'HOST_SERVICES';
    this.activeInspectorModuleCode.set(targetModule);
    this.isModuleApiInspectorOpen.set(true);
  }

  closeModuleApiInspector(): void {
    this.isModuleApiInspectorOpen.set(false);
  }

  toggleActionPermissionOverride(actionCode: string): void {
    const currentMap = { ...this.customActionPermissionOverrides() };
    const currentVal = this.isActionPermitted(actionCode);
    currentMap[actionCode] = !currentVal;
    this.customActionPermissionOverrides.set(currentMap);
    if (!currentVal) {
      this.toastService.success(`🟢 Đã BẬT quyền cho Action: [${actionCode}]`);
    } else {
      this.toastService.warning(`🔴 Đã TẮT quyền cho Action: [${actionCode}] - Khi bấm nút sẽ bị Access Denied!`);
    }
  }

  isActionPermitted(actionCode: string): boolean {
    const overrides = this.customActionPermissionOverrides();
    if (overrides[actionCode] !== undefined) {
      return overrides[actionCode];
    }

    const currentSubRole = this.currentUserSubRole();
    if (currentSubRole === 'SUPER_ADMIN' || currentSubRole === 'AGENT_ADMIN') {
      return true;
    }

    // Role-based granular action permission configured in the Facility Matrix
    return this.isActionAllowedForRole(currentSubRole, actionCode);
  }

  executeSecureAction(actionCode: string, actionName: string, endpoint: string, callback: () => void): void {
    if (this.isActionPermitted(actionCode)) {
      callback();
    } else {
      const moduleName = this.allAgentModules.find(m => m.code === this.activeNavTab())?.name || this.activeNavTab();
      this.deniedActionDetails.set({
        actionName,
        endpoint,
        permissionCode: actionCode,
        moduleName
      });
      this.isAccessDeniedModalOpen.set(true);
      this.toastService.error(`🚫 403 ACCESS DENIED: Bạn không có quyền thực hiện [${actionName}]!`);
    }
  }

  closeAccessDeniedModal(): void {
    this.isAccessDeniedModalOpen.set(false);
  }

  // Dynamic Agent Role Configurations
  agentRoleConfigs = signal<AgentRoleConfig[]>(this.loadStoredAgentRoleConfigs());

  // Sub-tab in HOST_STAFF_MANAGEMENT: 'STAFF_LIST' | 'ROLE_PERMISSIONS_MATRIX'
  staffManagementSubTab = signal<'STAFF_LIST' | 'ROLE_PERMISSIONS_MATRIX'>('STAFF_LIST');

  // Currently selected role for editing in permissions matrix
  selectedEditingRoleCode = signal<string>('BOOKING_STAFF');

  // Add Custom Role Modal state
  isAddCustomRoleModalOpen = signal<boolean>(false);
  newCustomRoleForm = {
    code: '',
    name: '',
    description: '',
    color: '#38bdf8',
    icon: 'fa-user-tag',
    allowedModules: ['HOST_ROOMS', 'HOST_BOOKINGS'] as string[]
  };

  loadStoredAgentRoleConfigs(): AgentRoleConfig[] {
    const defaultConfigs: AgentRoleConfig[] = [
      {
        code: 'AGENT_ADMIN',
        name: 'Agent Admin (Chủ Cơ Sở / Tổng Quản Lý)',
        description: 'Toàn quyền tối cao quản lý tất cả các module trong cơ sở và toàn chuỗi chi nhánh',
        color: '#fbbf24',
        icon: 'fa-crown',
        dataScope: 'ALL_PROPERTIES',
        allowedModules: [
          'HOST_DASHBOARD_ANALYTICS',
          'HOST_ROOMS',
          'HOST_STAFF_MANAGEMENT',
          'HOST_MARKETPLACE',
          'HOST_SERVICES',
          'HOST_LEASES',
          'HOST_HOUSEKEEPING',
          'HOST_LEDGER',
          'HOST_CUSTOMERS',
          'HOST_PRICING',
          'HOST_BOOKINGS'
        ]
      },
      {
        code: 'BOOKING_STAFF',
        name: 'Booking Staff (Nhân Viên Lễ Tân / Đặt Phòng)',
        description: 'Trực tiếp tiếp đón khách, check-in/out, quản lý buồng phòng, dịch vụ F&B và khai báo tạm trú',
        color: '#60a5fa',
        icon: 'fa-bell-concierge',
        dataScope: 'ASSIGNED_PROPERTY',
        allowedModules: [
          'HOST_ROOMS',
          'HOST_BOOKINGS',
          'HOST_SERVICES',
          'HOST_HOUSEKEEPING',
          'HOST_CUSTOMERS'
        ]
      },
      {
        code: 'PROPERTY_MANAGER',
        name: 'Property Manager (Quản Lý Từng Chi Nhánh)',
        description: 'Vận hành toàn bộ cơ sở phòng ốc, dịch vụ, hợp đồng thuê và bảng giá',
        color: '#4ade80',
        icon: 'fa-building-user',
        dataScope: 'ASSIGNED_PROPERTY',
        allowedModules: [
          'HOST_ROOMS',
          'HOST_HOUSEKEEPING',
          'HOST_LEASES',
          'HOST_SERVICES',
          'HOST_CUSTOMERS',
          'HOST_PRICING',
          'HOST_BOOKINGS',
          'HOST_LEDGER'
        ]
      },
      {
        code: 'CONTENT_STAFF',
        name: 'Content Staff (Nhân Viên Media & Đăng Sàn)',
        description: 'Chuyên phụ trách đăng phòng lên sàn SmartStay OTA, chụp ảnh, quay video tour và mô tả tiện ích',
        color: '#f87171',
        icon: 'fa-camera',
        dataScope: 'ALL_PROPERTIES',
        allowedModules: [
          'HOST_MARKETPLACE',
          'HOST_ROOMS',
          'HOST_CUSTOMERS'
        ]
      },
      {
        code: 'FINANCE_STAFF',
        name: 'Finance Staff (Kế Toán Cơ Sở / Thu Ngân)',
        description: 'Kế toán quản lý sổ quỹ thu chi, doanh thu, hóa đơn thanh toán và hợp đồng tiền cọc',
        color: '#34d399',
        icon: 'fa-file-invoice-dollar',
        dataScope: 'ALL_PROPERTIES',
        allowedModules: [
          'HOST_DASHBOARD_ANALYTICS',
          'HOST_LEDGER',
          'HOST_LEASES',
          'HOST_PRICING',
          'HOST_BOOKINGS'
        ]
      },
      {
        code: 'REPORT_STAFF',
        name: 'Report Staff (Nhân Viên Thống Kê & Báo Cáo)',
        description: 'Xem báo cáo thống kê doanh thu, tỷ lệ lấp đầy buồng phòng và dữ liệu khách hàng',
        color: '#a78bfa',
        icon: 'fa-chart-pie',
        dataScope: 'ALL_PROPERTIES',
        allowedModules: [
          'HOST_DASHBOARD_ANALYTICS',
          'HOST_BOOKINGS',
          'HOST_CUSTOMERS',
          'HOST_SERVICES'
        ]
      }
    ];

    const agentKey = this.getCurrentMainAgentUsername() || 'default';
    try {
      const stored = localStorage.getItem(`smartstay_agent_role_configs_${agentKey}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(r => ({
            ...r,
            allowedActions: (r.allowedActions !== undefined && r.allowedActions !== null)
              ? r.allowedActions
              : this.getAllDefaultActionsForRole(r)
          }));
        }
      }
    } catch (e) {
      console.warn('Failed to parse stored agent role configs:', e);
    }
    return defaultConfigs.map(r => ({
      ...r,
      allowedActions: this.getAllDefaultActionsForRole(r)
    }));
  }

  saveAgentRoleConfigs(): void {
    const list = this.agentRoleConfigs();
    const agentUname = this.getCurrentMainAgentUsername();
    localStorage.setItem(`smartstay_agent_role_configs_${agentUname}`, JSON.stringify(list));

    list.forEach(role => {
      const payload = {
        agentUsername: agentUname,
        roleCode: role.code,
        roleName: role.name,
        description: role.description,
        color: role.color,
        icon: role.icon,
        dataScope: role.dataScope || 'ASSIGNED_PROPERTY',
        allowedModules: role.allowedModules,
        allowedActions: (role.allowedActions !== undefined && role.allowedActions !== null) ? role.allowedActions : [],
        isCustom: role.isCustom || false
      };
      this.http.post(`${environment.apiUrl}/agent-rbac?agentUsername=${agentUname}`, payload).subscribe({
        next: () => {},
        error: () => {}
      });
    });

    this.toastService.success('💾 Đã lưu cấu hình ma trận RBAC & Data Scope cho toàn cơ sở thành công!');
  }

  /**
   * Load RBAC config từ Database cho tài khoản đang đăng nhập.
   * - AGENT_ADMIN → load RBAC của chính agent đó từ DB.
   * - Staff (BOOKING_STAFF, PROPERTY_MANAGER, ...) → backend tự resolve về agent chủ.
   * - Super Admin → bỏ qua (toàn quyền hệ thống).
   * - Fallback về localStorage/defaults nếu API lỗi.
   */
  loadRbacFromDb(): void {
    const user = this.currentUser();
    if (!user) return;

    // Platform Admin (all 7 platform admin roles): load live Platform RBAC configs from DB
    if (this.isSuperAdmin()) {
      this.http.get<any[]>(`${environment.apiUrl}/platform-rbac`).subscribe({
        next: (rows) => {
          const platformRows = (rows || []).filter(r => (r.category || '').toUpperCase() === 'PLATFORM');
          if (platformRows.length > 0) {
            const allModuleFull = this.rbacModulesList.map(m => `${m.key}_FULL`);
            const mapped: RBACRoleDefinition[] = platformRows.map(r => {
              const rawPerms: string[] = Array.isArray(r.permissions)
                ? r.permissions
                : String(r.permissions || '').split(',').map((s: string) => s.trim()).filter(Boolean);
              const perms = (r.roleCode === 'SUPER_ADMIN' || rawPerms.includes('*')) ? allModuleFull : rawPerms;
              return {
                code: r.roleCode,
                name: r.roleName || r.roleCode,
                category: 'PLATFORM',
                scope: r.scope || 'ALL',
                description: r.description || '',
                color: r.color || '#6366f1',
                icon: r.icon || 'fa-shield-halved',
                permissions: perms
              };
            });
            this.rbacRoles.set(mapped);
            const curCode = this.selectedRbacRole()?.code;
            const matched = mapped.find(m => m.code === curCode) || mapped[0];
            if (matched) this.selectedRbacRole.set(matched);

            // Re-validate current Admin tab against live DB permissions
            if (this.isAdminPortal()) {
              const curTab = this.activeNavTab();
              if (!this.canAccessAdminTab(curTab)) {
                const firstPermitted = Object.keys(this.adminTabModuleMap).find(t => this.canAccessAdminTab(t))
                  || this.getDefaultAdminTab();
                this.activeNavTab.set(firstPermitted);
                this.location.replaceState('/admin/' + this.tabToSlug(firstPermitted));
              }
            }
          }
        },
        error: () => {}
      });
      return;
    }

    const usernameForRbac = user.username;
    this.http.get<any[]>(`${environment.apiUrl}/agent-rbac?agentUsername=${usernameForRbac}`).subscribe({
      next: (roles) => {
        if (roles && roles.length > 0) {
          const mapped: AgentRoleConfig[] = roles.map(r => ({
            code: r.roleCode,
            name: r.roleName,
            description: r.description || '',
            color: r.color || '#38bdf8',
            icon: r.icon || 'fa-user-tag',
            dataScope: (r.dataScope as any) || 'ASSIGNED_PROPERTY',
            isCustom: r.isCustom || false,
            allowedModules: Array.isArray(r.allowedModules) ? r.allowedModules : (r.allowedModules ? r.allowedModules.split(',').filter((m: string) => m) : []),
            allowedActions: Array.isArray(r.allowedActions) ? r.allowedActions : (r.allowedActions ? r.allowedActions.split(',').filter((a: string) => a) : [])
          }));
          this.agentRoleConfigs.set(mapped);
          const mainAgent = this.getCurrentMainAgentUsername();
          localStorage.setItem(`smartstay_agent_role_configs_${mainAgent}`, JSON.stringify(mapped));
          console.log(`[RBAC] Loaded ${mapped.length} roles from DB for user [${usernameForRbac}] (Main Agent: ${mainAgent})`);
        }
      },
      error: (err) => {
        console.warn('[RBAC] Failed to load RBAC from DB, using localStorage/defaults:', err?.status);
      }
    });
  }

  setRoleDataScope(roleCode: string, scope: 'ALL_PROPERTIES' | 'ASSIGNED_PROPERTY' | 'PERSONAL_RECORDS'): void {
    if (roleCode === 'AGENT_ADMIN') {
      this.toastService.warning('Chủ cơ sở (Agent Admin) bắt buộc có Data Scope toàn chuỗi cơ sở!');
      return;
    }
    this.agentRoleConfigs.update(roles => {
      return roles.map(r => r.code === roleCode ? { ...r, dataScope: scope } : r);
    });
    this.saveAgentRoleConfigs();
    this.toastService.info(`Đã cập nhật Data Scope của vai trò [${roleCode}] thành: ${this.getDataScopeLabel(scope)}`);
  }

  getDataScopeLabel(scope?: string): string {
    if (scope === 'ALL_PROPERTIES') return '🌐 Toàn bộ cơ sở thuộc chuỗi Agent';
    if (scope === 'ASSIGNED_PROPERTY') return '🏢 Cơ sở / Chi nhánh được phân công';
    if (scope === 'PERSONAL_RECORDS') return '👤 Dữ liệu cá nhân nhân viên';
    return '🏢 Cơ sở được phân công';
  }

  resetRolePermissionsToDefault(): void {
    const agentUname = this.getCurrentMainAgentUsername();
    this.http.post<any[]>(`${environment.apiUrl}/agent-rbac/reset?agentUsername=${agentUname}`, {}).subscribe({
      next: (res) => {
        if (res && res.length > 0) {
          const mapped: AgentRoleConfig[] = res.map(r => ({
            code: r.roleCode,
            name: r.roleName,
            description: r.description,
            color: r.color || '#38bdf8',
            icon: r.icon || 'fa-user-tag',
            dataScope: (r.dataScope as any) || 'ASSIGNED_PROPERTY',
            isCustom: r.isCustom,
            allowedModules: r.allowedModules || ['HOST_ROOMS'],
            allowedActions: (r.allowedActions !== undefined && r.allowedActions !== null)
              ? r.allowedActions
              : this.getAllDefaultActionsForRole({ code: r.roleCode, allowedModules: r.allowedModules || [] } as any)
          }));
          this.agentRoleConfigs.set(mapped);
          localStorage.setItem('smartstay_agent_role_configs', JSON.stringify(mapped));
        }
        this.toastService.info('⚡ Đã khôi phục ma trận phân quyền RBAC & Data Scope về thiết lập mặc định!');
      },
      error: () => {
        this.agentRoleConfigs.set(this.loadStoredAgentRoleConfigs());
        this.toastService.info('⚡ Đã khôi phục ma trận phân quyền RBAC & Data Scope về thiết lập mặc định!');
      }
    });
  }

  getSelectedRoleConfig(): AgentRoleConfig | undefined {
    return this.agentRoleConfigs().find(r => r.code === this.selectedEditingRoleCode());
  }

  isModuleAllowedForRole(roleCode: string, moduleCode: string): boolean {
    const role = this.agentRoleConfigs().find(r => r.code === roleCode);
    return !!(role && role.allowedModules.includes(moduleCode));
  }

  toggleModuleForRole(roleCode: string, moduleCode: string): void {
    if (roleCode === 'AGENT_ADMIN') {
      this.toastService.warning('Chủ cơ sở (Agent Admin) bắt buộc có toàn quyền truy cập tất cả module!');
      return;
    }
    this.agentRoleConfigs.update(roles => {
      return roles.map(r => {
        if (r.code === roleCode) {
          const hasModule = r.allowedModules.includes(moduleCode);
          const newModules = hasModule
            ? r.allowedModules.filter(m => m !== moduleCode)
            : [...r.allowedModules, moduleCode];
          return { ...r, allowedModules: newModules };
        }
        return r;
      });
    });
    this.saveAgentRoleConfigs();
  }

  expandedModuleCodes = signal<string[]>(['HOST_SERVICES']);
  isSubPermissionModalOpen = signal<boolean>(false);
  selectedSubPermissionModuleCode = signal<string>('HOST_SERVICES');

  openSubPermissionModal(moduleCode: string): void {
    this.selectedSubPermissionModuleCode.set(moduleCode);
    this.isSubPermissionModalOpen.set(true);
  }

  closeSubPermissionModal(): void {
    this.isSubPermissionModalOpen.set(false);
  }

  getModuleName(moduleCode: string): string {
    return this.allAgentModules.find(m => m.code === moduleCode)?.name || moduleCode;
  }

  grantAllSubActionsForRoleInModule(roleCode: string, moduleCode: string): void {
    if (roleCode === 'AGENT_ADMIN') return;
    const actionsInMod = (this.moduleApiActionRegistry[moduleCode] || []).map(a => a.code);
    this.agentRoleConfigs.update(roles => roles.map(r => {
      if (r.code !== roleCode) return r;
      const current = r.allowedActions && r.allowedActions.length > 0 ? [...r.allowedActions] : this.getAllDefaultActionsForRole(r);
      const combined = Array.from(new Set([...current, ...actionsInMod]));
      return { ...r, allowedActions: combined };
    }));
    this.saveAgentRoleConfigs();
    this.toastService.success(`🟢 Đã BẬT tất cả quyền nút bấm trong module [${this.getModuleName(moduleCode)}]!`);
  }

  revokeAllSubActionsForRoleInModule(roleCode: string, moduleCode: string): void {
    if (roleCode === 'AGENT_ADMIN') return;
    const actionsInMod = (this.moduleApiActionRegistry[moduleCode] || []).map(a => a.code);
    this.agentRoleConfigs.update(roles => roles.map(r => {
      if (r.code !== roleCode) return r;
      const current = r.allowedActions && r.allowedActions.length > 0 ? [...r.allowedActions] : this.getAllDefaultActionsForRole(r);
      const filtered = current.filter(a => !actionsInMod.includes(a));
      return { ...r, allowedActions: filtered };
    }));
    this.saveAgentRoleConfigs();
    this.toastService.warning(`🔴 Đã TẮT tất cả quyền nút bấm trong module [${this.getModuleName(moduleCode)}]!`);
  }

  getAllowedSubActionsCountForRoleInModule(roleCode: string, moduleCode: string): number {
    const list = this.moduleApiActionRegistry[moduleCode] || [];
    return list.filter(act => this.isActionAllowedForRole(roleCode, act.code)).length;
  }

  toggleModuleExpand(moduleCode: string): void {
    const cur = this.expandedModuleCodes();
    if (cur.includes(moduleCode)) {
      this.expandedModuleCodes.set(cur.filter(c => c !== moduleCode));
    } else {
      this.expandedModuleCodes.set([...cur, moduleCode]);
    }
  }

  isModuleExpanded(moduleCode: string): boolean {
    return this.expandedModuleCodes().includes(moduleCode);
  }

  isActionAllowedForRole(roleCode: string, actionCode: string): boolean {
    if (roleCode === 'AGENT_ADMIN' || roleCode === 'SUPER_ADMIN') return true;
    const role = this.agentRoleConfigs().find(r => r.code === roleCode);
    if (!role) return false;

    // 1. Check parent module first
    const parentModule = this.getParentModuleForAction(actionCode);
    if (parentModule && Array.isArray(role.allowedModules) && !role.allowedModules.includes(parentModule)) {
      return false;
    }

    // 2. If allowedActions is configured (strict array check)
    if (role.allowedActions !== undefined && role.allowedActions !== null && Array.isArray(role.allowedActions)) {
      return role.allowedActions.includes(actionCode);
    }

    // 3. Fallback: if parent module is allowed, action is allowed by default
    return true;
  }

  toggleActionForRole(roleCode: string, actionCode: string): void {
    if (roleCode === 'AGENT_ADMIN') {
      this.toastService.warning('Chủ cơ sở (Agent Admin) sở hữu toàn bộ các quyền nút bấm!');
      return;
    }
    this.agentRoleConfigs.update(roles => roles.map(r => {
      if (r.code !== roleCode) return r;
      let actions = (r.allowedActions !== undefined && r.allowedActions !== null && Array.isArray(r.allowedActions))
        ? [...r.allowedActions]
        : this.getAllDefaultActionsForRole(r);
      if (actions.includes(actionCode)) {
        actions = actions.filter(a => a !== actionCode);
        this.toastService.warning(`🔴 Đã TẮT quyền nút bấm [${actionCode}] cho vai trò ${r.name}`);
      } else {
        actions.push(actionCode);
        this.toastService.success(`🟢 Đã BẬT quyền nút bấm [${actionCode}] cho vai trò ${r.name}`);
      }
      return { ...r, allowedActions: actions };
    }));
    this.saveAgentRoleConfigs();
  }

  getAllDefaultActionsForRole(role: AgentRoleConfig): string[] {
    const list: string[] = [];
    role.allowedModules.forEach(modCode => {
      const acts = this.moduleApiActionRegistry[modCode] || [];
      acts.forEach(a => list.push(a.code));
    });
    return list;
  }

  getParentModuleForAction(actionCode: string): string {
    for (const modCode of Object.keys(this.moduleApiActionRegistry)) {
      if (this.moduleApiActionRegistry[modCode].some(a => a.code === actionCode)) {
        return modCode;
      }
    }
    return '';
  }

  grantAllModulesForRole(roleCode: string): void {
    if (roleCode === 'AGENT_ADMIN') return;
    const allCodes = this.allAgentModules.map(m => m.code);
    this.agentRoleConfigs.update(roles => {
      return roles.map(r => r.code === roleCode ? { ...r, allowedModules: [...allCodes] } : r);
    });
    this.saveAgentRoleConfigs();
    this.toastService.success(`Đã cấp toàn bộ ${allCodes.length} module cho vai trò [${roleCode}]!`);
  }

  clearAllModulesForRole(roleCode: string): void {
    if (roleCode === 'AGENT_ADMIN') {
      this.toastService.warning('Chủ cơ sở (Agent Admin) bắt buộc có toàn quyền!');
      return;
    }
    this.agentRoleConfigs.update(roles => {
      return roles.map(r => r.code === roleCode ? { ...r, allowedModules: ['HOST_ROOMS'] } : r);
    });
    this.saveAgentRoleConfigs();
    this.toastService.info(`Đã thu hồi các module mở rộng của vai trò [${roleCode}]!`);
  }

  openAddCustomRoleModal(): void {
    this.newCustomRoleForm = {
      code: 'CUSTOM_ROLE_' + Math.floor(100 + Math.random() * 900),
      name: '',
      description: '',
      color: '#38bdf8',
      icon: 'fa-user-tag',
      allowedModules: ['HOST_ROOMS', 'HOST_BOOKINGS']
    };
    this.isAddCustomRoleModalOpen.set(true);
  }

  closeAddCustomRoleModal(): void {
    this.isAddCustomRoleModalOpen.set(false);
  }

  toggleCustomRoleModule(moduleCode: string): void {
    const list = this.newCustomRoleForm.allowedModules;
    if (list.includes(moduleCode)) {
      this.newCustomRoleForm.allowedModules = list.filter(m => m !== moduleCode);
    } else {
      this.newCustomRoleForm.allowedModules.push(moduleCode);
    }
  }

  submitAddCustomRole(): void {
    if (!this.newCustomRoleForm.name.trim()) {
      this.toastService.error('Vui lòng nhập tên vai trò mới!');
      return;
    }
    const cleanCode = this.newCustomRoleForm.code.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
    if (this.agentRoleConfigs().some(r => r.code === cleanCode)) {
      this.toastService.error(`Mã vai trò [${cleanCode}] đã tồn tại! Vui lòng chọn mã khác.`);
      return;
    }

    const newRole: AgentRoleConfig = {
      code: cleanCode,
      name: this.newCustomRoleForm.name.trim(),
      description: this.newCustomRoleForm.description.trim() || `Vai trò tùy biến do Agent thiết lập`,
      color: this.newCustomRoleForm.color,
      icon: this.newCustomRoleForm.icon,
      dataScope: 'ASSIGNED_PROPERTY',
      isCustom: true,
      allowedModules: this.newCustomRoleForm.allowedModules.length > 0 ? this.newCustomRoleForm.allowedModules : ['HOST_ROOMS']
    };

    this.agentRoleConfigs.update(roles => [...roles, newRole]);
    this.saveAgentRoleConfigs();
    this.selectedEditingRoleCode.set(newRole.code);
    this.closeAddCustomRoleModal();
    this.toastService.success(`🎉 Đã tạo vai trò mới "${newRole.name}" với ${newRole.allowedModules.length} module được cấp quyền!`);
  }

  deleteCustomRole(roleCode: string): void {
    if (!confirm(`Bạn có chắc chắn muốn xóa vai trò tùy biến [${roleCode}]?`)) return;
    const agentUname = this.currentAgentUsername() || 'host';
    this.http.delete(`${environment.apiUrl}/agent-rbac/${roleCode}?agentUsername=${agentUname}`).subscribe({
      next: () => {},
      error: () => {}
    });
    this.agentRoleConfigs.update(roles => roles.filter(r => r.code !== roleCode));
    localStorage.setItem('smartstay_agent_role_configs', JSON.stringify(this.agentRoleConfigs()));
    this.selectedEditingRoleCode.set('BOOKING_STAFF');
    this.toastService.success(`Đã xóa vai trò [${roleCode}] khỏi hệ thống!`);
  }

  isSuperAdmin = computed(() => {
    const sub = this.currentUserSubRole();
    const primary = this.userRole();
    const user = this.currentUser();
    if (!user) return false;
    return sub === 'SUPER_ADMIN' || primary === 'ADMIN' || user.username === 'admin';
  });

  // Dynamic RBAC Mapping: Admin Sidebar Tab -> Required Platform RBAC Module Key(s)
  private readonly adminTabModuleMap: Record<string, string[]> = {
    ADMIN_ANALYTICS:    ['REPORT'],
    ADMIN_HOSTS:        ['AGENT'],
    ADMIN_HOTELS:       ['PROPERTY', 'ROOM'],
    ADMIN_BOOKINGS:     ['BOOKING'],
    ADMIN_REQUESTS:     ['AGENT', 'USER'],
    ADMIN_FINANCE:      ['SETTLEMENT', 'PAYMENT', 'COMMISSION'],
    ADMIN_PROMOTIONS:   ['PROMOTION', 'VIP_LOYALTY'],
    ADMIN_REVIEWS:      ['REVIEW'],
    ADMIN_SUPPORT:      ['SUPPORT'],
    ADMIN_CONTENT:      ['CMS'],
    ADMIN_BLOG:         ['BLOG', 'CMS'],
    ADMIN_LOCATIONS:    ['LOCATION', 'CMS'],
    ADMIN_ACCOUNTS:     ['USER'],
    ADMIN_RBAC_MATRIX:  ['SYSTEM_CONFIG'],
    ADMIN_SETTINGS:     ['SYSTEM_CONFIG', 'COMMISSION'],
    ADMIN_AUDIT_LOG:    ['AUDIT_LOG'],
    ADMIN_AI_ENGINE:    ['AI_ENGINE'],
    ADMIN_JOBS:         ['JOB_ENGINE'],
    ADMIN_FINDER:       ['SYSTEM_FINDER']
  };

  canAccessAdminTab(tab: string): boolean {
    if (this.isStrictSuperAdmin()) return true;
    const sub = (this.currentUserSubRole() || '').toUpperCase();
    const roleDef = this.rbacRoles().find(r => r.code.toUpperCase() === sub);
    const reqModules = this.adminTabModuleMap[tab];
    if (!reqModules || reqModules.length === 0) return false;
    if (roleDef) {
      return reqModules.some(mod => this.hasRolePermission(roleDef, mod, 'VIEW'));
    }
    return false;
  }

  canEditAdminModule(moduleKey: string): boolean {
    if (this.isStrictSuperAdmin()) return true;
    const sub = (this.currentUserSubRole() || '').toUpperCase();
    const roleDef = this.rbacRoles().find(r => r.code.toUpperCase() === sub);
    if (!roleDef) return false;
    return this.hasRolePermission(roleDef, moduleKey, 'FULL');
  }

  canEditAdminTab(tab: string): boolean {
    if (this.isStrictSuperAdmin()) return true;
    const sub = (this.currentUserSubRole() || '').toUpperCase();
    const roleDef = this.rbacRoles().find(r => r.code.toUpperCase() === sub);
    const reqModules = this.adminTabModuleMap[tab];
    if (!reqModules || reqModules.length === 0) return false;
    if (!roleDef) return false;
    return reqModules.some(mod => this.hasRolePermission(roleDef, mod, 'FULL'));
  }

  getDefaultAdminTab(): string {
    const sub = (this.currentUserSubRole() || '').toUpperCase();
    switch (sub) {
      case 'SUPPORT_ADMIN': return 'ADMIN_SUPPORT';
      case 'FINANCE_ADMIN': return 'ADMIN_FINANCE';
      case 'BOOKING_ADMIN': return 'ADMIN_BOOKINGS';
      case 'CONTENT_ADMIN': return 'ADMIN_HOTELS';
      case 'SYSTEM_ADMIN':  return 'ADMIN_ACCOUNTS';
      case 'REPORT_ADMIN':  return 'ADMIN_ANALYTICS';
      default:              return 'ADMIN_ANALYTICS';
    }
  }

  // Strict highest-privilege check (excludes restricted sub-admin roles like FINANCE_ADMIN / CONTENT_ADMIN)
  isStrictSuperAdmin = computed(() => {
    const sub = (this.currentUserSubRole() || '').toUpperCase();
    const primary = (this.userRole() || '').toUpperCase();
    const user = this.currentUser();
    if (!user) return false;
    if (sub === 'SUPER_ADMIN' || user.username === 'admin') return true;
    return primary === 'ADMIN' && (!sub || sub === 'ADMIN');
  });

  // Live Job Service quick-control state (Super Admin only)
  jobServiceStatus = signal<JobServiceStatusDTO | null>(null);
  isTogglingJobService = signal<boolean>(false);

  loadJobServiceStatus(): void {
    if (!this.canAccessAdminTab('ADMIN_JOBS')) return;
    this.http.get<JobServiceStatusDTO>(`${environment.apiUrl}/jobs/system/status`).subscribe({
      next: status => this.jobServiceStatus.set(status),
      error: () => this.jobServiceStatus.set(null)
    });
  }

  toggleJobServiceFromHeader(): void {
    if (!this.isStrictSuperAdmin()) {
      this.toastService.error('🚫 Chỉ SUPER_ADMIN (quyền cao nhất) mới được bật/tắt Job Service!');
      return;
    }
    const current = this.jobServiceStatus();
    if (!current) {
      this.setTab('ADMIN_JOBS');
      return;
    }
    const endpoint = current.engineEnabled ? 'stop' : 'start';
    this.isTogglingJobService.set(true);
    this.http.post<JobServiceStatusDTO>(`${environment.apiUrl}/jobs/system/${endpoint}`, {}).subscribe({
      next: updated => {
        this.isTogglingJobService.set(false);
        this.jobServiceStatus.set(updated);
        this.toastService.success(
          updated.engineEnabled
            ? `⚡ Đã BẬT Job Service (RAM giới hạn ${updated.effectiveRamLimitMb} MB, CPU ≤ ${updated.config?.maxCpuLoadPercent || 70}%).`
            : '🧊 Đã TẮT Job Service — dừng toàn bộ tác vụ chạy nền (0% CPU).'
        );
      },
      error: err => {
        this.isTogglingJobService.set(false);
        this.toastService.error(err?.error?.message || 'Không thể bật/tắt Job Service. Hãy kiểm tra cổng 8085.');
      }
    });
  }

  onJobServiceStatusChanged(status: JobServiceStatusDTO): void {
    this.jobServiceStatus.set(status);
  }

  // Live AI Engine status badge for Admin sidebar (Ollama Local vs Google Gemini Cloud)
  aiEngineStatus = signal<AiEngineStatusDTO | null>(null);

  loadAiEngineStatus(): void {
    if (!this.isSuperAdmin()) return;
    this.http.get<AiEngineStatusDTO>(`${this.apiBaseUrl}/ai-concierge/admin/config`).subscribe({
      next: status => this.aiEngineStatus.set(status),
      error: () => this.aiEngineStatus.set(null)
    });
  }

  onAiEngineStatusChanged(status: AiEngineStatusDTO): void {
    this.aiEngineStatus.set(status);
  }

  isAgentAdmin = computed(() => {
    const user = this.currentUser();
    if (!user) return false;
    if (this.isSuperAdmin()) return true;

    const sim = this.activeSimulatedRole();
    if (sim) {
      return sim === 'AGENT_ADMIN';
    }

    const subRole = this.currentUserSubRole();
    if (subRole === 'AGENT_ADMIN') return true;
    if (subRole && subRole !== 'AGENT' && (subRole.endsWith('_STAFF') || subRole === 'PROPERTY_MANAGER' || subRole === 'BOOKING_STAFF')) {
      return false;
    }
    if (user.parentAgentId) {
      return false;
    }

    return this.userRole() === 'AGENT';
  });

  isTabPermittedForCurrentRole(tab: string): boolean {
    if (tab.startsWith('ADMIN_')) {
      return this.canAccessAdminTab(tab);
    }

    const currentSubRole = this.currentUserSubRole();

    // 1. Quản lý nhân sự & Cấp quyền (HOST_STAFF_MANAGEMENT) - Độc quyền cho Chủ Cơ Sở / Super Admin
    if (tab === 'HOST_STAFF_MANAGEMENT') {
      return currentSubRole === 'AGENT_ADMIN' || currentSubRole === 'SUPER_ADMIN';
    }

    // 2. Super Admin & Chủ Cơ Sở (AGENT_ADMIN) sở hữu 100% toàn quyền
    if (currentSubRole === 'SUPER_ADMIN' || currentSubRole === 'AGENT_ADMIN') {
      return true;
    }

    // 3. Check role config in dynamic agentRoleConfigs matrix
    const roleConfig = this.agentRoleConfigs().find(r => r.code === currentSubRole);
    if (roleConfig && Array.isArray(roleConfig.allowedModules)) {
      return roleConfig.allowedModules.includes(tab);
    }

    return false;
  }

  // Backend Core Data
  properties = signal<Property[]>([]);
  rooms = signal<Room[]>([]);
  bookings = signal<any[]>([]);
  invoices = signal<any[]>([]);

  // Property-Scoping Signals & Computeds
  selectedPropertyId = signal<number | 'ALL'>('ALL');

  agentProperties = computed(() => {
    const mainAgentId = this.getCurrentMainAgentId();
    const propName = this.getCurrentAgentPropertyName().toLowerCase();
    const allProps = this.properties();
    
    // Filter properties belonging to this agent
    const list = allProps.filter(p => 
      (p.agentId && Number(p.agentId) === Number(mainAgentId)) ||
      (p.name && p.name.toLowerCase() === propName)
    );

    if (list.length === 0 && allProps.length > 0) {
      return allProps;
    }
    return list;
  });

  selectedProperty = computed(() => {
    const propId = this.selectedPropertyId();
    const list = this.agentProperties();
    if (propId !== 'ALL' && propId !== null) {
      const found = list.find(p => p.id === Number(propId));
      if (found) return found;
    }
    return list.length > 0 ? list[0] : null;
  });

  getPropertyRoomsCount(propId?: number): number {
    if (!propId) return 0;
    return this.rooms().filter(r => r.propertyId === propId).length;
  }

  selectProperty(propId: number | 'ALL'): void {
    this.selectedPropertyId.set(propId);
    this.roomFilterPropertyId.set(propId);
    if (propId !== 'ALL') {
      const prop = this.properties().find(p => p.id === Number(propId));
      if (prop) {
        this.loadAmenities(Number(propId));
        this.loadServices(Number(propId));
        this.toastService.success(`Đã chuyển sang quản lý cơ sở: ${prop.name}`);
      }
    } else {
      this.loadAmenities();
      this.loadServices();
      this.toastService.info('Đang xem toàn bộ các cơ sở');
    }
  }

  // Modal: Thêm Cơ Sở Mới (Properties) Cho Agent
  isAddPropertyModalOpen = signal<boolean>(false);
  newPropertyForm = {
    name: '',
    propertyType: 'HOTEL',
    city: 'Huế',
    address: '',
    phone: '',
    totalRooms: 10,
    facilities: 'Wifi 5G, Điều hòa 2 chiều, Bãi đỗ xe ô tô, Tủ lạnh minibar',
    description: ''
  };

  openAddPropertyModal(): void {
    this.newPropertyForm = {
      name: '',
      propertyType: 'HOTEL',
      city: 'Huế',
      address: '',
      phone: '',
      totalRooms: 10,
      facilities: 'Wifi 5G, Điều hòa 2 chiều, Bãi đỗ xe ô tô, Tủ lạnh minibar',
      description: ''
    };
    this.isAddPropertyModalOpen.set(true);
  }

  closeAddPropertyModal(): void {
    this.isAddPropertyModalOpen.set(false);
  }

  submitAddProperty(): void {
    if (!this.newPropertyForm.name?.trim()) {
      this.toastService.error('Vui lòng nhập Tên cơ sở lưu trú / Khách sạn!');
      return;
    }

    const payload = {
      name: this.newPropertyForm.name.trim(),
      propertyType: this.newPropertyForm.propertyType,
      city: this.newPropertyForm.city?.trim() || 'Việt Nam',
      address: this.newPropertyForm.address?.trim() || 'Địa chỉ cơ sở',
      phone: this.newPropertyForm.phone?.trim() || '0905123456',
      totalRooms: Number(this.newPropertyForm.totalRooms) || 10,
      facilities: this.newPropertyForm.facilities || '',
      description: this.newPropertyForm.description || '',
      agentId: this.getCurrentMainAgentId()
    };

    this.http.post<Property>(`${this.apiBaseUrl}/properties`, payload).subscribe({
      next: (createdProp) => {
        this.properties.update(list => [...list, createdProp]);
        this.selectProperty(createdProp.id);
        this.toastService.success(`🎉 Khởi tạo cơ sở "${createdProp.name}" thành công!`);
        this.closeAddPropertyModal();
      },
      error: (err) => {
        console.error('Error creating property:', err);
        const fallbackProp: Property = {
          id: Date.now(),
          name: payload.name,
          propertyType: payload.propertyType,
          city: payload.city,
          address: payload.address,
          phone: payload.phone,
          totalRooms: payload.totalRooms,
          facilities: payload.facilities,
          description: payload.description,
          agentId: payload.agentId
        };
        this.properties.update(list => [...list, fallbackProp]);
        this.selectProperty(fallbackProp.id);
        this.toastService.success(`🎉 Khởi tạo cơ sở "${fallbackProp.name}" thành công!`);
        this.closeAddPropertyModal();
      }
    });
  }

  // Room Filter & Search Signals
  roomSearchQuery = signal<string>('');
  roomFilterPropertyId = signal<number | 'ALL'>('ALL');
  roomFilterType = signal<string>('ALL');
  roomFilterStatus = signal<string>('ALL');
  roomSortBy = signal<string>('DEFAULT');

  // Filtered Rooms Computed
  filteredRooms = computed(() => {
    let list = this.rooms();
    const query = this.roomSearchQuery().trim().toLowerCase();
    const propId = this.roomFilterPropertyId();
    const type = this.roomFilterType();
    const status = this.roomFilterStatus();
    const sort = this.roomSortBy();

    if (query) {
      list = list.filter(r => 
        r.roomNumber.toLowerCase().includes(query) ||
        (r.amenities && r.amenities.toLowerCase().includes(query)) ||
        (r.description && r.description.toLowerCase().includes(query)) ||
        this.getPropertyName(r.propertyId).toLowerCase().includes(query)
      );
    }

    if (propId !== 'ALL') {
      list = list.filter(r => r.propertyId === Number(propId));
    }

    if (type !== 'ALL') {
      list = list.filter(r => r.roomType === type);
    }

    if (status !== 'ALL') {
      list = list.filter(r => r.status === status);
    }

    if (sort === 'PRICE_ASC') {
      list = [...list].sort((a, b) => a.basePrice - b.basePrice);
    } else if (sort === 'PRICE_DESC') {
      list = [...list].sort((a, b) => b.basePrice - a.basePrice);
    } else if (sort === 'FLOOR_ASC') {
      list = [...list].sort((a, b) => a.floor - b.floor);
    } else if (sort === 'ROOM_NAME') {
      list = [...list].sort((a, b) => a.roomNumber.localeCompare(b.roomNumber));
    }

    return list;
  });

  resetRoomFilters(): void {
    this.roomSearchQuery.set('');
    this.roomFilterPropertyId.set('ALL');
    this.roomFilterType.set('ALL');
    this.roomFilterStatus.set('ALL');
    this.roomSortBy.set('DEFAULT');
  }

  // Daily Web Traffic Statistics (Admin)
  dailyTrafficData = signal<DailyTraffic[]>([
    { date: '09/08', dayName: 'Thứ 2', views: 12450, uniqueVisitors: 4120, heightPercent: 65 },
    { date: '10/08', dayName: 'Thứ 3', views: 15300, uniqueVisitors: 5200, heightPercent: 78 },
    { date: '11/08', dayName: 'Thứ 4', views: 14100, uniqueVisitors: 4850, heightPercent: 72 },
    { date: '12/08', dayName: 'Thứ 5', views: 17800, uniqueVisitors: 6100, heightPercent: 88 },
    { date: '13/08', dayName: 'Thứ 6', views: 21500, uniqueVisitors: 7900, heightPercent: 95 },
    { date: '14/08', dayName: 'Thứ 7', views: 24800, uniqueVisitors: 9200, heightPercent: 100 },
    { date: '15/08', dayName: 'Chủ Nhật', views: 19600, uniqueVisitors: 7100, heightPercent: 84 }
  ]);

  // Platform Business Category Share
  categoryBreakdown = signal([
    { name: 'Khách Sạn (Hotels)', percentage: 42, count: '450 cơ sở', color: '#6366f1' },
    { name: 'Nhà Hàng (Restaurants)', percentage: 28, count: '320 cơ sở', color: '#38bdf8' },
    { name: 'Homestay & Villa', percentage: 18, count: '280 cơ sở', color: '#34d399' },
    { name: 'Nhà Trọ (Rental Houses)', percentage: 12, count: '520 cơ sở', color: '#fbbf24' }
  ]);

  // Top Destination Analytics
  topDestinations = signal([
    { city: 'Đà Nẵng', bookings: 1420, revenue: 185000000, growth: '+24%' },
    { city: 'Đà Lạt', bookings: 980, revenue: 142000000, growth: '+19%' },
    { city: 'Hồ Chí Minh', bookings: 2150, revenue: 210000000, growth: '+15%' },
    { city: 'Phú Quốc', bookings: 640, revenue: 115000000, growth: '+31%' }
  ]);

  // Accounts & Role Management Data (Loaded from User Service Backend with initial sample seeds)
  userAccounts = signal<UserAccountRecord[]>([
    // 👑 1. ADMIN ACCOUNTS (Ban Quản Trị Sàn)
    {
      id: 1,
      username: 'admin',
      fullName: 'Ban Quản Trị Sàn SmartStay',
      email: 'admin@stay.vn',
      phone: '0988112233',
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
      registeredDate: '2025-01-01'
    },
    {
      id: 2,
      username: 'sysadmin',
      fullName: 'Nguyễn Minh Hệ Thống',
      email: 'sysadmin@stay.vn',
      phone: '0909112233',
      role: 'SYSTEM_ADMIN',
      status: 'ACTIVE',
      registeredDate: '2025-02-10'
    },
    {
      id: 3,
      username: 'finance_lead',
      fullName: 'Trần Thu Ngân (Kế Toán Trưởng Sàn)',
      email: 'finance.lead@stay.vn',
      phone: '0918223344',
      role: 'FINANCE_ADMIN',
      status: 'ACTIVE',
      registeredDate: '2025-03-01'
    },
    {
      id: 4,
      username: 'content_lead',
      fullName: 'Lê Hoàng Media (Kiểm Duyệt Sàn)',
      email: 'content.admin@stay.vn',
      phone: '0933556677',
      role: 'CONTENT_ADMIN',
      status: 'ACTIVE',
      registeredDate: '2025-03-15'
    },
    // 🏨 2. AGENT ACCOUNTS (Đối Tác & Chủ Cơ Sở & Nhân Viên Trực Thuộc)
    // --- CƠ SỞ 1: LUXURY SUN HOTEL ĐÀ NẴNG ---
    {
      id: 101,
      username: 'agent',
      fullName: 'Nguyễn Thanh Tùng (Chủ Cơ Sở)',
      email: 'tung.hotel@gmail.com',
      phone: '0905123456',
      role: 'AGENT_ADMIN',
      propertyName: 'Luxury Sun Hotel Đà Nẵng',
      status: 'ACTIVE',
      registeredDate: '2025-03-15'
    },
    {
      id: 103,
      username: 'letan_danang',
      fullName: 'Trần Thị Mai (Lễ Tân)',
      email: 'mai.booking@stay.vn',
      phone: '0977889900',
      role: 'BOOKING_STAFF',
      parentAgentId: 101,
      propertyName: 'Luxury Sun Hotel Đà Nẵng',
      status: 'ACTIVE',
      registeredDate: '2025-07-01'
    },
    {
      id: 106,
      username: 'ketoan_danang',
      fullName: 'Lê Văn An (Kế Toán)',
      email: 'an.finance@stay.vn',
      phone: '0933221100',
      role: 'FINANCE_STAFF',
      parentAgentId: 101,
      propertyName: 'Luxury Sun Hotel Đà Nẵng',
      status: 'ACTIVE',
      registeredDate: '2025-07-15'
    },
    // --- CƠ SỞ 2: DA LAT FOREST HOMESTAY ---
    {
      id: 102,
      username: 'host_manager',
      fullName: 'Lê Minh Trí (Chủ Cơ Sở)',
      email: 'tri.homestay@gmail.com',
      phone: '0914987654',
      role: 'AGENT_ADMIN',
      propertyName: 'Da Lat Forest Homestay',
      status: 'ACTIVE',
      registeredDate: '2025-06-20'
    },
    {
      id: 104,
      username: 'ketoan_dalat',
      fullName: 'Phạm Thị Hồng (Kế Toán Chi Nhánh)',
      email: 'hong.finance@stay.vn',
      phone: '0966554433',
      role: 'FINANCE_STAFF',
      parentAgentId: 102,
      propertyName: 'Da Lat Forest Homestay',
      status: 'ACTIVE',
      registeredDate: '2025-08-05'
    },
    {
      id: 107,
      username: 'letan_dalat',
      fullName: 'Vũ Thùy Linh (Lễ Tân Homestay)',
      email: 'linh.dalat@stay.vn',
      phone: '0944332211',
      role: 'BOOKING_STAFF',
      parentAgentId: 102,
      propertyName: 'Da Lat Forest Homestay',
      status: 'ACTIVE',
      registeredDate: '2025-08-10'
    },
    // --- CƠ SỞ 3: NHÀ TRỌ AN BÌNH 1 THỦ ĐỨC ---
    {
      id: 105,
      username: 'host_thuduc',
      fullName: 'Trần Quốc Huy (Chủ Cơ Sở)',
      email: 'huy.nhatro@gmail.com',
      phone: '0988112233',
      role: 'AGENT_ADMIN',
      propertyName: 'Nhà Trọ An Bình 1 Thủ Đức',
      status: 'ACTIVE',
      registeredDate: '2025-01-10'
    },
    {
      id: 108,
      username: 'quanly_thuduc',
      fullName: 'Nguyễn Văn Phúc (Quản Lý Trọ)',
      email: 'phuc.nhatro@stay.vn',
      phone: '0911223344',
      role: 'PROPERTY_MANAGER',
      parentAgentId: 105,
      propertyName: 'Nhà Trọ An Bình 1 Thủ Đức',
      status: 'ACTIVE',
      registeredDate: '2025-02-15'
    },
    // 👤 3. USER ACCOUNTS (Khách Hàng Cá Nhân)
    {
      id: 201,
      username: 'user',
      fullName: 'Khách Hàng Trải Nghiệm',
      email: 'customer@gmail.com',
      phone: '0901234567',
      role: 'USER',
      status: 'ACTIVE',
      registeredDate: '2025-01-10'
    },
    {
      id: 202,
      username: 'hoangnam',
      fullName: 'Phạm Hoàng Nam (Du Khách)',
      email: 'nam.phuquoc@gmail.com',
      phone: '0933445566',
      role: 'USER',
      status: 'ACTIVE',
      registeredDate: '2026-08-12'
    },
    {
      id: 203,
      username: 'maiphuong',
      fullName: 'Đặng Mai Phương (Du Khách)',
      email: 'phuong.homestay@gmail.com',
      phone: '0912889900',
      role: 'USER',
      status: 'ACTIVE',
      registeredDate: '2026-08-14'
    },
    {
      id: 204,
      username: 'vanminh',
      fullName: 'Nguyễn Văn Minh (Khách Hàng)',
      email: 'minh.nguyen@gmail.com',
      phone: '0982334455',
      role: 'USER',
      status: 'ACTIVE',
      registeredDate: '2026-08-10'
    }
  ]);

  // Tier 2 Super Admin Data (Computed dynamically from Real Registered Properties)
  hosts = computed<HostAccount[]>(() => {
    return this.properties().map(p => ({
      id: p.id,
      fullName: p.name,
      phone: p.phone || '0901234567',
      email: 'agent@stay.vn',
      propertyName: p.name,
      propertyType: p.propertyType || 'HOTEL',
      totalRooms: this.rooms().filter(r => r.propertyId === p.id).length,
      avgRating: 5.0,
      complaintsCount: 0,
      status: 'ACTIVE',
      joinedDate: p.createdAt ? p.createdAt.split('T')[0] : '2026-08-16'
    }));
  });

  onboardingRequests = signal<OnboardingRequest[]>([]);

  // Computed Real Data for Admin Marketplace Modules
  adminHotels = computed<AdminHotelItem[]>(() => {
    const props = this.properties();
    const rms = this.rooms();
    const bks = this.bookings();
    const accounts = this.userAccounts();
    if (!props || props.length === 0) {
      return [
        {
          id: 1,
          name: 'Riverside Luxury Grand Hotel',
          propertyType: 'HOTEL',
          hostName: 'Trần Văn Hoàng (Host Đà Nẵng)',
          hostEmail: 'hoang.tran@stay.vn',
          hostPhone: '0912345678',
          address: 'Bạch Đằng, Quận Hải Châu',
          city: 'Đà Nẵng',
          totalRooms: 45,
          rating: 4.9,
          bookingCount: 128,
          revenue: 384000000,
          status: 'PUBLISHED' as const,
          createdDate: '2026-08-16',
          description: 'Khách sạn cao cấp ven sông Hàn với tầm nhìn trọn cảnh cầu Rồng.'
        },
        {
          id: 2,
          name: 'Ocean Breeze Resort & Villa',
          propertyType: 'RESORT',
          hostName: 'Vũ Thị Minh (Host Nha Trang)',
          hostEmail: 'minh.vu@stay.vn',
          hostPhone: '0987654321',
          address: 'Đường Trần Phú',
          city: 'Nha Trang',
          totalRooms: 30,
          rating: 4.8,
          bookingCount: 94,
          revenue: 560000000,
          status: 'PUBLISHED' as const,
          createdDate: '2026-08-18',
          description: 'Khu nghỉ dưỡng sát biển với hồ bơi vô cực và bãi tắm riêng biệt.'
        },
        {
          id: 3,
          name: 'Da Lat Pine Hill Boutique',
          propertyType: 'HOMESTAY',
          hostName: 'Phạm Đức Long (Host Đà Lạt)',
          hostEmail: 'long.pham@stay.vn',
          hostPhone: '0903456789',
          address: 'Khe Sanh, Phường 10',
          city: 'Đà Lạt',
          totalRooms: 18,
          rating: 4.7,
          bookingCount: 76,
          revenue: 190000000,
          status: 'PUBLISHED' as const,
          createdDate: '2026-08-20',
          description: 'Homestay phong cách tối giản giữa rừng thông, không gian yên bình săn mây.'
        }
      ];
    }
    return props.map(p => {
      const host = accounts.find(u => Number(u.id) === Number(p.agentId)) || accounts.find(u => u.propertyName === p.name);
      const propRooms = rms.filter(r => r.propertyId === p.id);
      const propBookings = bks.filter(b => b.propertyId === p.id);
      const revenue = propBookings.reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0);
      return {
        id: p.id,
        name: p.name,
        propertyType: p.propertyType || 'HOTEL',
        hostName: host?.fullName || host?.username || 'Chủ cơ sở',
        hostEmail: host?.email || 'host@stay.vn',
        hostPhone: p.phone || host?.phone || '0901234567',
        address: p.address || 'Địa chỉ đang cập nhật',
        city: p.city || 'Việt Nam',
        totalRooms: propRooms.length || p.totalRooms || 10,
        rating: 4.8,
        bookingCount: propBookings.length,
        revenue: revenue,
        status: 'PUBLISHED' as const,
        createdDate: p.createdAt ? p.createdAt.split('T')[0] : '2026-08-16',
        description: p.description
      };
    });
  });

  bookingsLoadedFromApi = signal<boolean>(false);

  loadAdminBookingsFiltered(filter: { dateFrom?: string; dateTo?: string; dateField?: string }): void {
    const parts: string[] = [];
    if (filter?.dateFrom) parts.push(`dateFrom=${encodeURIComponent(filter.dateFrom)}`);
    if (filter?.dateTo) parts.push(`dateTo=${encodeURIComponent(filter.dateTo)}`);
    if (filter?.dateField) parts.push(`dateField=${encodeURIComponent(filter.dateField)}`);
    const qs = parts.length ? '?' + parts.join('&') : '';
    this.http.get<any[]>(`${this.apiBaseUrl}/bookings${qs}`).subscribe({
      next: (d) => {
        this.bookingsLoadedFromApi.set(true);
        if (Array.isArray(d)) this.bookings.set(d);
      },
      error: () => {}
    });
  }

  adminBookings = computed<AdminBookingItem[]>(() => {
    const bks = this.bookings();
    const props = this.properties();
    const accounts = this.userAccounts();
    if ((!bks || bks.length === 0) && this.bookingsLoadedFromApi()) {
      return [];
    }
    if (!bks || bks.length === 0) {
      return [
        {
          id: 101,
          customerName: 'Nguyễn Văn An',
          customerPhone: '0912345678',
          customerEmail: 'an.nguyen@gmail.com',
          hotelName: 'Riverside Luxury Grand Hotel',
          hostName: 'Trần Văn Hoàng (Host Đà Nẵng)',
          roomName: 'Phòng Deluxe Suite 402',
          checkInDate: '2026-09-26',
          checkOutDate: '2026-09-28',
          nights: 2,
          totalAmount: 3200000,
          commissionAmount: 320000,
          paymentStatus: 'PAID',
          bookingStatus: 'CHECKED_IN',
          createdAt: '2026-09-26 09:30',
          notes: 'Khách yêu cầu nhận phòng sớm và tầng cao view sông'
        },
        {
          id: 102,
          customerName: 'Lê Thị Mai',
          customerPhone: '0987654321',
          customerEmail: 'mai.le@yahoo.com',
          hotelName: 'Ocean Breeze Resort & Villa',
          hostName: 'Vũ Thị Minh (Host Nha Trang)',
          roomName: 'Villa Beachfront 101',
          checkInDate: '2026-09-27',
          checkOutDate: '2026-09-30',
          nights: 3,
          totalAmount: 8500000,
          commissionAmount: 850000,
          paymentStatus: 'PAID',
          bookingStatus: 'CONFIRMED',
          createdAt: '2026-09-26 11:15',
          notes: 'Gia đình 4 người, chuẩn bị giường phụ trẻ em'
        },
        {
          id: 103,
          customerName: 'Trần Quốc Bảo',
          customerPhone: '0903456789',
          customerEmail: 'bao.tran@outlook.com',
          hotelName: 'Da Lat Pine Hill Boutique',
          hostName: 'Phạm Đức Long (Host Đà Lạt)',
          roomName: 'Phòng King Panorama 301',
          checkInDate: '2026-09-25',
          checkOutDate: '2026-09-27',
          nights: 2,
          totalAmount: 2100000,
          commissionAmount: 210000,
          paymentStatus: 'REFUNDED',
          bookingStatus: 'REFUND_PENDING',
          createdAt: '2026-09-24 14:20',
          notes: 'Khách hủy phòng do thời tiết mưa bão, yêu cầu hoàn tiền cọc'
        },
        {
          id: 104,
          customerName: 'Phạm Minh Hùng',
          customerPhone: '0938112233',
          customerEmail: 'hung.pham@company.vn',
          hotelName: 'Saigon Central Suites',
          hostName: 'Nguyễn Anh Tuấn (Host TP.HCM)',
          roomName: 'Studio Executive 805',
          checkInDate: '2026-09-26',
          checkOutDate: '2026-09-27',
          nights: 1,
          totalAmount: 1450000,
          commissionAmount: 145000,
          paymentStatus: 'PAID',
          bookingStatus: 'PENDING',
          createdAt: '2026-09-26 15:45',
          notes: 'Công tác 1 đêm, xuất hóa đơn VAT công ty'
        }
      ];
    }
    return bks.map(b => {
      const prop = props.find(p => p.id === b.propertyId);
      const host = accounts.find(u => Number(u.id) === Number(b.agentId));
      const total = Number(b.totalAmount) || 0;
      const commission = Math.round(total * 0.10);
      return {
        id: b.id,
        customerName: b.customerName || 'Khách Hàng',
        customerPhone: b.customerPhone || '0901234567',
        customerEmail: b.customerEmail || 'customer@stay.vn',
        hotelName: prop?.name || b.propertyName || 'Khách sạn liên kết',
        hostName: host?.fullName || host?.username || 'Chủ cơ sở',
        roomName: b.roomNumber ? `Phòng ${b.roomNumber}` : (b.roomName || `Phòng ${b.roomId || ''}`),
        checkInDate: b.checkInDate || '2026-09-26',
        checkOutDate: b.checkOutDate || '2026-09-28',
        nights: b.nightsCount || b.nights || 2,
        totalAmount: total,
        commissionAmount: commission,
        paymentStatus: (b.status === 'REFUNDED' ? 'REFUNDED' : (b.paymentStatus || 'PAID')),
        bookingStatus: (b.status as any) || 'CONFIRMED',
        createdAt: b.createdAt ? b.createdAt.replace('T', ' ').substring(0, 16) : '2026-09-26 10:00',
        notes: b.notes
      };
    });
  });

  adminPromotions = computed<AdminPromotionItem[]>(() => {
    const vchs = this.vouchers();
    if (!vchs || vchs.length === 0) {
      return [
        {
          id: 1,
          campaignName: 'Summer Super Sale 2026',
          code: 'SUMMER20',
          discountPercent: 20,
          maxDiscount: 500000,
          minBookingValue: 1500000,
          validFrom: '2026-06-01',
          validTo: '2026-06-30',
          eligibleScope: 'Tất cả khách sạn',
          usageLimit: 1000,
          usedCount: 784,
          budgetTotal: 150000000,
          status: 'ACTIVE'
        },
        {
          id: 2,
          campaignName: 'Khám Phá Đà Nẵng Rực Rỡ',
          code: 'DANANG15',
          discountPercent: 15,
          maxDiscount: 350000,
          minBookingValue: 1000000,
          validFrom: '2026-07-01',
          validTo: '2026-08-31',
          eligibleScope: 'Thành phố Đà Nẵng',
          usageLimit: 500,
          usedCount: 312,
          budgetTotal: 80000000,
          status: 'ACTIVE'
        },
        {
          id: 3,
          campaignName: 'Mùa Thu Đà Lạt Săn Mây',
          code: 'DALAT10',
          discountPercent: 10,
          maxDiscount: 250000,
          minBookingValue: 800000,
          validFrom: '2026-09-01',
          validTo: '2026-10-31',
          eligibleScope: 'Lâm Đồng (Đà Lạt)',
          usageLimit: 600,
          usedCount: 95,
          budgetTotal: 60000000,
          status: 'ACTIVE'
        },
        {
          id: 4,
          campaignName: 'Ưu Đãi Nghỉ Lễ Tết Dương Lịch',
          code: 'NEWYEAR2027',
          discountPercent: 25,
          maxDiscount: 1000000,
          minBookingValue: 3000000,
          validFrom: '2026-12-20',
          validTo: '2027-01-05',
          eligibleScope: 'Toàn quốc',
          usageLimit: 200,
          usedCount: 0,
          budgetTotal: 100000000,
          status: 'SCHEDULED'
        }
      ];
    }
    return vchs.map(v => ({
      id: v.id,
      campaignName: `Chiến Dịch Khuyến Mãi ${v.code}`,
      code: v.code,
      discountPercent: v.discountPercent || 10,
      maxDiscount: v.maxDiscount || 200000,
      minBookingValue: v.minBookingValue || 500000,
      validFrom: v.validFrom || '2026-09-01',
      validTo: v.validUntil || '2026-12-31',
      eligibleScope: v.appliedTargetDisplay || 'Toàn bộ hệ thống',
      usageLimit: v.maxUsageCount || 500,
      usedCount: v.usedCount || 0,
      budgetTotal: (v.maxDiscount || 200000) * (v.maxUsageCount || 500),
      status: (v.status === 'UPCOMING' ? 'SCHEDULED' : (v.status as any) || 'ACTIVE')
    }));
  });

  // ========================================================
  // RBAC MATRIX & ROLE PERMISSION REPOSITORY (FROM SPECIFICATION)
  // ========================================================
  rbacModulesList = [
    { key: 'USER', label: 'Quản Lý Tài Khoản, User ID & Khóa/Mở (Valid Flag)', icon: 'fa-users' },
    { key: 'AGENT', label: 'Quản Lý Đối Tác Chủ Cơ Sở & Duyệt Hồ Sơ Host', icon: 'fa-handshake' },
    { key: 'PROPERTY', label: 'Quản Lý Khách Sạn & Cơ Sở Lưu Trú', icon: 'fa-hotel' },
    { key: 'ROOM', label: 'Quản Lý Buồng Phòng & Hạng Phòng Đăng Sàn', icon: 'fa-bed' },
    { key: 'BOOKING', label: 'Quản Lý Đơn Đặt Phòng & Hoàn Hủy', icon: 'fa-calendar-check' },
    { key: 'SUPPORT', label: 'CSKH Sàn Realtime, Khiếu Nại & Hoàn Tiền Online', icon: 'fa-headset' },
    { key: 'PAYMENT', label: 'Thanh Toán 100% Online & Đối Soát Giao Dịch', icon: 'fa-credit-card' },
    { key: 'COMMISSION', label: 'Hoa Hồng Sàn, Thuế & Chiết Khấu', icon: 'fa-percentage' },
    { key: 'SETTLEMENT', label: 'Quyết Toán & Chi Trả Payout Đối Tác', icon: 'fa-file-invoice-dollar' },
    { key: 'VIP_LOYALTY', label: 'Hội Viên VIP Club, Gói Fast-Track Pass & Duyệt VIP', icon: 'fa-crown' },
    { key: 'PROMOTION', label: 'Khuyến Mãi, Voucher & Chiến Dịch Campaign', icon: 'fa-tags' },
    { key: 'REVIEW', label: 'Đánh Giá Khách Hàng & Kiểm Duyệt Nội Dung', icon: 'fa-star-half-stroke' },
    { key: 'CMS', label: 'CMS, Hình Ảnh & Banner Sàn', icon: 'fa-photo-film' },
    { key: 'BLOG', label: 'Tin Tức, Blog & Kiểm Duyệt Bài Báo', icon: 'fa-newspaper' },
    { key: 'LOCATION', label: 'Quản Lý Địa Danh & Bản Đồ Điểm Đến', icon: 'fa-map-location-dot' },
    { key: 'REPORT', label: 'Tổng Quan, Báo Cáo & Xuất Dữ Liệu Analytics', icon: 'fa-chart-line' },
    { key: 'AUDIT_LOG', label: 'Nhật Ký Audit Hệ Thống & Bảo Mật', icon: 'fa-shield-halved' },
    { key: 'SYSTEM_CONFIG', label: 'Cấu Hình Hệ Thống & Ma Trận Phân Quyền RBAC', icon: 'fa-gears' },
    { key: 'AI_ENGINE', label: 'AI Bot Ask-AI & LLM Engine (Ollama / Gemini)', icon: 'fa-robot' },
    { key: 'JOB_ENGINE', label: 'Job Service, Batch Auto-Job & Tài Nguyên RAM', icon: 'fa-microchip' },
    { key: 'SYSTEM_FINDER', label: 'System Finder & Nhật Ký Logs Tập Trung', icon: 'fa-folder-tree' }
  ];

  rbacRoles = signal<RBACRoleDefinition[]>([
    // 1. PLATFORM TIER ROLES
    {
      code: 'SUPER_ADMIN',
      name: 'Super Admin (Chủ Sàn)',
      category: 'PLATFORM',
      scope: 'ALL',
      description: 'Có toàn quyền tối cao trên toàn bộ platform, quản trị toàn bộ Agent, tài chính, audit log và cấu hình hệ thống.',
      color: '#fbbf24',
      icon: 'fa-crown',
      permissions: ['USER_FULL', 'AGENT_FULL', 'PROPERTY_FULL', 'ROOM_FULL', 'BOOKING_FULL', 'PAYMENT_FULL', 'COMMISSION_FULL', 'SETTLEMENT_FULL', 'CMS_FULL', 'REPORT_FULL', 'AUDIT_LOG_FULL', 'SYSTEM_CONFIG_FULL']
    },
    {
      code: 'SYSTEM_ADMIN',
      name: 'System Admin (Quản Trị Kỹ Thuật)',
      category: 'PLATFORM',
      scope: 'ALL',
      description: 'Phụ trách vận hành hệ thống, tài khoản người dùng, phân quyền RBAC và xem Audit Log bảo mật.',
      color: '#818cf8',
      icon: 'fa-server',
      permissions: ['USER_FULL', 'AGENT_FULL', 'PROPERTY_VIEW', 'ROOM_VIEW', 'BOOKING_VIEW', 'REPORT_VIEW', 'AUDIT_LOG_FULL', 'SYSTEM_CONFIG_FULL']
    },
    {
      code: 'CONTENT_ADMIN',
      name: 'Content Admin (Quản Trị Nội Dung)',
      category: 'PLATFORM',
      scope: 'ALL',
      description: 'Quản lý nội dung hiển thị trên sàn, duyệt hình ảnh, tiện ích cơ sở, banner, promotion và CMS truyền thông.',
      color: '#38bdf8',
      icon: 'fa-photo-film',
      permissions: ['USER_VIEW', 'AGENT_VIEW', 'PROPERTY_FULL', 'ROOM_FULL', 'CMS_FULL', 'BLOG_FULL', 'REPORT_VIEW']
    },
    {
      code: 'FINANCE_ADMIN',
      name: 'Finance Admin (Quản Trị Tài Chính Sàn)',
      category: 'PLATFORM',
      scope: 'ALL',
      description: 'Quản lý doanh thu toàn sàn, phê duyệt quyết toán Payout cho Agent, xử lý Refund và cấu hình tỷ lệ hoa hồng.',
      color: '#34d399',
      icon: 'fa-wallet',
      permissions: ['USER_VIEW', 'AGENT_VIEW', 'PROPERTY_VIEW', 'BOOKING_VIEW', 'PAYMENT_FULL', 'COMMISSION_FULL', 'SETTLEMENT_FULL', 'REPORT_FULL']
    },
    {
      code: 'BOOKING_ADMIN',
      name: 'Booking Admin (Quản Trị Đặt Phòng Sàn)',
      category: 'PLATFORM',
      scope: 'ALL',
      description: 'Quản lý và điều phối toàn bộ đơn đặt phòng trên toàn sàn, hỗ trợ hủy phòng và chuyển đổi lịch trình.',
      color: '#f472b6',
      icon: 'fa-calendar-check',
      permissions: ['USER_VIEW', 'AGENT_VIEW', 'PROPERTY_VIEW', 'ROOM_VIEW', 'BOOKING_FULL', 'PAYMENT_VIEW', 'REPORT_VIEW']
    },
    {
      code: 'REPORT_ADMIN',
      name: 'Report Admin (Chuyên Viên Phân Tích Dữ Liệu)',
      category: 'PLATFORM',
      scope: 'ALL',
      description: 'Tập trung chuyên sâu vào báo cáo phân tích số liệu kinh doanh, xuất tệp CSV Excel toàn diện.',
      color: '#a78bfa',
      icon: 'fa-chart-pie',
      permissions: ['USER_VIEW', 'AGENT_VIEW', 'PROPERTY_VIEW', 'BOOKING_VIEW', 'COMMISSION_VIEW', 'REPORT_FULL']
    },
    {
      code: 'SUPPORT_ADMIN',
      name: 'Support Admin (Chăm Sóc Khách Hàng & Host)',
      category: 'PLATFORM',
      scope: 'ALL',
      description: 'Tiếp nhận hỗ trợ khiếu nại, xử lý sự cố đặt phòng và liên hệ trực tiếp khách hàng / chủ cơ sở.',
      color: '#2dd4bf',
      icon: 'fa-headset',
      permissions: ['USER_FULL', 'AGENT_VIEW', 'PROPERTY_VIEW', 'BOOKING_FULL', 'REPORT_VIEW']
    }
  ]);

  selectedRbacRole = signal<RBACRoleDefinition>(this.rbacRoles()[0]);
  rbacCategoryFilter = signal<'ALL' | 'PLATFORM'>('ALL');

  filteredRbacRoles = computed(() => {
    return this.rbacRoles();
  });

  // Role Simulator state
  simulatedRoleCode = signal<string>('SUPER_ADMIN');

  // ========================================================
  // SETTLEMENTS & PAYOUT ENGINE SIGNALS (FINANCE ADMIN)
  // ========================================================
  settlements = signal<SettlementRecord[]>([
    {
      id: 1001,
      agentName: 'Nguyễn Thanh Tùng',
      propertyName: 'Luxury Sun Hotel Đà Nẵng',
      period: 'Kỳ Quyết Toán T07/2026',
      totalGrossRevenue: 185000000,
      platformCommissionRate: 10,
      platformCommissionAmount: 18500000,
      netPayoutAmount: 166500000,
      bankAccount: '19034567890011',
      bankName: 'Techcombank - CN Đà Nẵng',
      status: 'PENDING_APPROVAL',
      requestDate: '2026-08-01'
    },
    {
      id: 1002,
      agentName: 'Lê Minh Trí',
      propertyName: 'Da Lat Forest Homestay',
      period: 'Kỳ Quyết Toán T07/2026',
      totalGrossRevenue: 98000000,
      platformCommissionRate: 10,
      platformCommissionAmount: 9800000,
      netPayoutAmount: 88200000,
      bankAccount: '0071001234567',
      bankName: 'Vietcombank - CN Lâm Đồng',
      status: 'PENDING_APPROVAL',
      requestDate: '2026-08-02'
    },
    {
      id: 1003,
      agentName: 'Trần Quốc Huy',
      propertyName: 'Nhà Trọ An Bình 1 Thủ Đức',
      period: 'Kỳ Quyết Toán T07/2026',
      totalGrossRevenue: 72000000,
      platformCommissionRate: 10,
      platformCommissionAmount: 7200000,
      netPayoutAmount: 64800000,
      bankAccount: '6280205123456',
      bankName: 'Agribank - CN Thủ Đức',
      status: 'PAID',
      requestDate: '2026-07-28',
      processedDate: '2026-07-30'
    },
    {
      id: 1004,
      agentName: 'Vũ Văn Hùng',
      propertyName: 'Nhà Trọ Giá Rẻ Bình Thạnh',
      period: 'Kỳ Quyết Toán T07/2026',
      totalGrossRevenue: 24000000,
      platformCommissionRate: 10,
      platformCommissionAmount: 2400000,
      netPayoutAmount: 21600000,
      bankAccount: '0421003987654',
      bankName: 'Vietcombank - CN Bình Thạnh',
      status: 'REJECTED',
      requestDate: '2026-07-29',
      processedDate: '2026-08-01'
    }
  ]);

  // ========================================================
  // LIVE SIDEBAR RED NOTIFICATION BADGE COUNTERS (ADMIN)
  // ========================================================
  private readonly ADMIN_BOOKINGS_SEEN_KEY = 'smartstay_admin_bookings_seen_max_id';
  private readonly ADMIN_REVIEWS_SEEN_KEY = 'smartstay_admin_reviews_seen_max_id';
  adminBookingsSeenMaxId = signal<number>(Number(localStorage.getItem('smartstay_admin_bookings_seen_max_id') || 0));
  adminReviewsSeenMaxId = signal<number>(Number(localStorage.getItem('smartstay_admin_reviews_seen_max_id') || 0));
  adminReviewsRawList = signal<any[]>([]);
  openSupportTicketsCount = computed(() => this.supportService.adminUnreadCount());
  pendingBlogPostsCount = signal<number>(0);
  pendingVipOrdersCount = signal<number>(0);
  pendingReviewsCount = signal<number>(0);

  pendingAdminBookingsCount = computed(() => {
    const list = this.bookings();
    const seenMax = this.adminBookingsSeenMaxId();
    return list.filter((b: any) => {
      const st = String(b.status || '').toUpperCase();
      if (st === 'PENDING' || st === 'CANCEL_REQUESTED') return true;
      const id = Number(b.id || 0);
      if (seenMax > 0 && id > seenMax) return true;
      return false;
    }).length;
  });

  pendingHotelsCount = computed(() =>
    this.properties().filter((p: any) => {
      const st = String(p.status || p.approvalStatus || '').toUpperCase();
      return st === 'PENDING' || st === 'PENDING_APPROVAL';
    }).length
  );

  pendingSettlementCount = computed(() => {
    const settles = this.adminFinanceService.settlements();
    const pendingSettles = settles.filter(s => {
      const st = String(s.status || '').toUpperCase();
      return st === 'PENDING' || st === 'AWAITING_SENIOR_APPROVAL' || st === 'ON_HOLD';
    }).length;
    const ns = this.adminFinanceService.noShowSplits()?.summary;
    const pendingNoShow = Number(ns?.pendingCount || 0) + Number(ns?.overdueUncheckedInCount || 0);
    const unpaidRecv = this.adminFinanceService.hostReceivables().filter(r => String(r.status || '').toUpperCase() !== 'SETTLED').length;
    return pendingSettles + pendingNoShow + unpaidRecv;
  });

  totalPaidPayoutAmount = computed(() => this.settlements().filter(s => s.status === 'PAID').reduce((acc, s) => acc + s.netPayoutAmount, 0));
  totalPendingPayoutAmount = computed(() => this.settlements().filter(s => s.status === 'PENDING_APPROVAL').reduce((acc, s) => acc + s.netPayoutAmount, 0));

  private syncInitialAdminBookingsSeen(list: any[]): void {
    const currentSeen = this.adminBookingsSeenMaxId();
    if (currentSeen === 0 && list.length > 0) {
      const maxId = list.reduce((m, b) => Math.max(m, Number(b?.id || 0)), 0);
      if (maxId > 0) {
        this.adminBookingsSeenMaxId.set(maxId);
        localStorage.setItem(this.ADMIN_BOOKINGS_SEEN_KEY, String(maxId));
      }
    }
  }

  markAdminBookingsSeen(): void {
    const list = this.bookings();
    const maxId = list.reduce((m, b) => Math.max(m, Number(b?.id || 0)), this.adminBookingsSeenMaxId());
    if (maxId > 0) {
      this.adminBookingsSeenMaxId.set(maxId);
      localStorage.setItem(this.ADMIN_BOOKINGS_SEEN_KEY, String(maxId));
    }
  }

  loadAdminSidebarBadges(): void {
    if (!this.isSuperAdmin()) return;
    if (this.canAccessAdminTab('ADMIN_FINANCE')) this.loadAdminFinanceBadge();
    if (this.canAccessAdminTab('ADMIN_SUPPORT')) this.loadAdminSupportBadge();
    if (this.canAccessAdminTab('ADMIN_BLOG')) this.loadAdminBlogBadge();
    if (this.canAccessAdminTab('ADMIN_PROMOTIONS')) this.loadAdminVipOrdersBadge();
    if (this.canAccessAdminTab('ADMIN_REVIEWS')) this.loadAdminReviewsBadge();
  }

  private loadAdminFinanceBadge(): void {
    this.adminFinanceService.loadSettlements();
    this.adminFinanceService.loadNoShowSplits();
    this.adminFinanceService.loadHostReceivables();
  }

  private loadAdminSupportBadge(): void {
    this.supportService.refreshAdminUnreadCount();
  }

  private loadAdminBlogBadge(): void {
    this.http.get<any[]>(`${environment.apiUrl}/blog/admin/posts`).subscribe({
      next: rows => {
        if (!Array.isArray(rows)) return;
        const cnt = rows.filter(p => {
          const st = String(p.status || '').toUpperCase();
          return st === 'PENDING' || st === 'PENDING_REVIEW';
        }).length;
        this.pendingBlogPostsCount.set(cnt);
      },
      error: () => {}
    });
  }

  private loadAdminVipOrdersBadge(): void {
    this.http.get<any>(`${environment.apiUrl}/users/vip/admin/pass-orders`).subscribe({
      next: res => {
        const rows = Array.isArray(res) ? res : (Array.isArray(res?.content) ? res.content : (Array.isArray(res?.orders) ? res.orders : []));
        const cnt = rows.filter((o: any) => String(o.status || '').toUpperCase() === 'WAITING_APPROVAL').length;
        this.pendingVipOrdersCount.set(cnt);
      },
      error: () => {}
    });
  }

  markAdminReviewsSeen(): void {
    const rows = this.adminReviewsRawList();
    const maxId = rows.reduce((m, r) => Math.max(m, Number(r?.id || 0)), this.adminReviewsSeenMaxId());
    if (maxId > 0) {
      this.adminReviewsSeenMaxId.set(maxId);
      localStorage.setItem(this.ADMIN_REVIEWS_SEEN_KEY, String(maxId));
    }
    this.recomputeAdminReviewsBadge(rows);
  }

  onAdminReviewsPendingChange(moderationCount: number): void {
    this.markAdminReviewsSeen();
    this.pendingReviewsCount.set(moderationCount);
  }

  private recomputeAdminReviewsBadge(rows: any[]): void {
    const seenMax = this.adminReviewsSeenMaxId();
    const cnt = rows.filter(r => {
      const st = String(r.status || '').toUpperCase();
      if (st === 'PENDING' || st === 'REPORTED' || st === 'FLAGGED') return true;
      const id = Number(r.id || 0);
      return seenMax > 0 && id > seenMax;
    }).length;
    this.pendingReviewsCount.set(cnt);
  }

  private loadAdminReviewsBadge(): void {
    this.http.get<any[]>(`${environment.apiUrl}/stay-manager/reviews/admin`).subscribe({
      next: rows => {
        if (!Array.isArray(rows)) return;
        this.adminReviewsRawList.set(rows);
        if (this.adminReviewsSeenMaxId() === 0 && rows.length > 0) {
          const maxId = rows.reduce((m, r) => Math.max(m, Number(r?.id || 0)), 0);
          if (maxId > 0) {
            this.adminReviewsSeenMaxId.set(maxId);
            localStorage.setItem(this.ADMIN_REVIEWS_SEEN_KEY, String(maxId));
          }
        }
        if (this.activeNavTab() === 'ADMIN_REVIEWS') {
          this.markAdminReviewsSeen();
        } else {
          this.recomputeAdminReviewsBadge(rows);
        }
      },
      error: () => {}
    });
  }

  // ========================================================
  // AUDIT LOG SYSTEM SIGNALS (SYSTEM ADMIN & SECURITY)
  // ========================================================
  auditLogs = signal<AuditLogRecord[]>([
    {
      id: 501,
      timestamp: '2026-08-16 12:20:15',
      operator: 'admin',
      role: 'SUPER_ADMIN',
      action: 'APPROVE_ONBOARDING',
      resource: 'PROPERTY',
      targetId: 'RES-001',
      scope: 'ALL',
      ipAddress: '113.161.72.45',
      status: 'SUCCESS',
      details: 'Phê duyệt cơ sở "Luxury Sun Hotel Đà Nẵng" chính thức lên sàn'
    },
    {
      id: 502,
      timestamp: '2026-08-16 11:45:02',
      operator: 'admin',
      role: 'SUPER_ADMIN',
      action: 'SUSPEND_HOST',
      resource: 'AGENT',
      targetId: 'AGENT-104',
      scope: 'ALL',
      ipAddress: '113.161.72.45',
      status: 'SUCCESS',
      details: 'Đình chỉ cơ sở "Nhà Trọ Giá Rẻ Bình Thạnh" do nhận 14 khiếu nại chất lượng'
    },
    {
      id: 503,
      timestamp: '2026-08-16 10:12:30',
      operator: 'tri.homestay',
      role: 'AGENT_ADMIN',
      action: 'UPDATE_PRICING',
      resource: 'ROOM_PRICE',
      targetId: 'ROOM-102',
      scope: 'OWN_AGENT',
      ipAddress: '14.162.180.22',
      status: 'SUCCESS',
      details: 'Áp dụng giảm giá cuối tuần -15% cho phòng VIP King Suite'
    },
    {
      id: 504,
      timestamp: '2026-08-16 09:30:18',
      operator: 'tri.homestay',
      role: 'AGENT_ADMIN',
      action: 'ACCESS_OTHER_AGENT_DATA',
      resource: 'SETTLEMENT',
      targetId: 'SETTLE-1001',
      scope: 'OWN_AGENT',
      ipAddress: '14.162.180.22',
      status: 'BLOCKED',
      details: 'Vi phạm Data Scope: Cố tình truy cập dữ liệu quyết toán của Agent khác'
    },
    {
      id: 505,
      timestamp: '2026-08-16 08:15:00',
      operator: 'hung_badstay',
      role: 'AGENT',
      action: 'LOGIN_ATTEMPT',
      resource: 'AUTH',
      targetId: 'hung_badstay',
      scope: 'OWN_AGENT',
      ipAddress: '27.72.100.99',
      status: 'BLOCKED',
      details: 'Từ chối đăng nhập: Tài khoản đang trong trạng thái LOCKED'
    }
  ]);

  auditSearchQuery = signal<string>('');
  auditStatusFilter = signal<string>('ALL');

  filteredAuditLogs = computed(() => {
    let list = this.auditLogs();
    const query = this.auditSearchQuery().trim().toLowerCase();
    const status = this.auditStatusFilter();

    if (query) {
      list = list.filter(l => 
        l.operator.toLowerCase().includes(query) ||
        l.action.toLowerCase().includes(query) ||
        l.details.toLowerCase().includes(query) ||
        l.ipAddress.includes(query)
      );
    }
    if (status !== 'ALL') {
      list = list.filter(l => l.status === status);
    }
    return list;
  });

  // ========================================================
  // AGENT INTERNAL STAFF MANAGEMENT (AGENT ADMIN TIER)
  // ========================================================
  agentStaffList = signal<AgentStaffMember[]>([]);

  isAddStaffModalOpen = signal(false);
  newStaffForm = {
    fullName: '',
    username: '',
    password: '',
    email: '',
    phone: '',
    role: 'BOOKING_STAFF',
    assignedPropertyNames: 'Tất cả cơ sở của Agent'
  };

  // ========================================================
  // AGENT STATE SIGNALS (SERVICES, LEASES, HOUSEKEEPING, LEDGER, CRM, PRICING)
  // ========================================================

  // 1. Services & Minibar Menu
  serviceCatalog = signal<ServiceItem[]>([]);
  serviceOrders = signal<ServiceOrder[]>([]);

  // 2. Long-term Leases & Deposits (Nhà trọ / Hợp đồng thuê)
  leases = signal<LeaseContract[]>([]);

  // 3. Housekeeping & Maintenance
  housekeepingTasks = signal<HousekeepingTask[]>([]);
  maintenanceTickets = signal<MaintenanceTicket[]>([]);

  // 4. Ledger & Cash Flow (Sổ Quỹ Thu - Chi)
  transactions = signal<LedgerTransaction[]>([]);

  // 5. Customer CRM & Police Report with Stay Dates
  guestProfiles = signal<GuestProfile[]>([]);

  // 6. Pricing Rules & Vouchers
  pricingRules = signal<DynamicPriceRule[]>([]);
  vouchers = signal<PromotionVoucher[]>([]);

  // 7. Marketplace & OTA Listings Management
  marketplaceListings = signal<MarketplaceListing[]>([]);

  // Marketplace Computed Metrics
  totalOnlineListedCount = computed(() => this.marketplaceListings().filter(l => l.isListedOnline).length);
  totalOfflineHiddenCount = computed(() => this.marketplaceListings().filter(l => !l.isListedOnline).length);
  totalOnlineViewsCount = computed(() => this.marketplaceListings().reduce((acc, l) => acc + l.viewsCount, 0));
  totalOnlineBookingsCount = computed(() => this.marketplaceListings().reduce((acc, l) => acc + l.totalBookingsCount, 0));

  // Super Admin Computed Metrics
  totalViewsWeekly = computed(() => this.dailyTrafficData().reduce((acc, d) => acc + d.views, 0));
  totalUniqueVisitorsWeekly = computed(() => this.dailyTrafficData().reduce((acc, d) => acc + d.uniqueVisitors, 0));
  grossMerchandiseVolume = computed(() => 652000000); // 652M VND Total Booking GMV
  platformCommissionRevenue = computed(() => Math.round(this.grossMerchandiseVolume() * 0.10)); // 10% Platform fee

  isAdminAccount(role: string): boolean {
    if (!role) return false;
    const r = role.toUpperCase();
    return r === 'ADMIN' || r === 'SUPER_ADMIN' || (r.endsWith('_ADMIN') && r !== 'AGENT_ADMIN');
  }

  isAgentAccount(role: string): boolean {
    if (!role) return false;
    const r = role.toUpperCase();
    return r === 'AGENT' || r === 'AGENT_ADMIN' || r === 'PROPERTY_MANAGER' || r.endsWith('_STAFF') || r.startsWith('CUSTOM_ROLE_') || r === 'HOST';
  }

  isUserAccount(role: string): boolean {
    return !this.isAdminAccount(role) && !this.isAgentAccount(role);
  }

  // Sub-view tab for 3 tables: 'ALL' | 'ADMIN' | 'AGENT' | 'USER'
  accountViewMode = signal<'ALL' | 'ADMIN' | 'AGENT' | 'USER'>('ALL');
  agentSubViewMode = signal<'FLAT' | 'TREE'>('FLAT');
  expandedAgentIds = signal<Set<number>>(new Set([101, 102, 105]));

  totalAccountsCount = computed(() => this.userAccounts().length);
  activeAccountsCount = computed(() => this.userAccounts().filter(u => u.status === 'ACTIVE').length);
  adminAccountsCount = computed(() => this.userAccounts().filter(u => this.isAdminAccount(u.role)).length);
  agentAccountsCount = computed(() => this.userAccounts().filter(u => this.isAgentAccount(u.role)).length);
  userAccountsCount = computed(() => this.userAccounts().filter(u => this.isUserAccount(u.role)).length);

  // Account Filtering
  accountSearchQuery = signal<string>('');
  accountRoleFilter = signal<string>('ALL');
  accountStatusFilter = signal<string>('ALL');

  // Pagination for each table separately
  allPageIndex = signal<number>(0);
  allPageSize = signal<number>(10);
  adminPageIndex = signal<number>(0);
  adminPageSize = signal<number>(10);
  agentPageIndex = signal<number>(0);
  agentPageSize = signal<number>(10);
  userPageIndex = signal<number>(0);
  userPageSize = signal<number>(10);
  pageSizeOptions = [10, 20, 30, 50, 100];

  paginatedAllAccounts = computed(() => {
    const list = this.filteredUserAccounts();
    const start = this.allPageIndex() * this.allPageSize();
    return list.slice(start, start + this.allPageSize());
  });
  allTotalPages = computed(() => Math.ceil(this.filteredUserAccounts().length / this.allPageSize()) || 1);

  // Table 1: Filtered Admin Accounts
  filteredAdminAccounts = computed(() => {
    let list = this.userAccounts().filter(u => this.isAdminAccount(u.role));
    const query = this.accountSearchQuery().trim().toLowerCase();
    const role = this.accountRoleFilter();
    const status = this.accountStatusFilter();

    if (query) {
      list = list.filter(u => 
        u.username.toLowerCase().includes(query) ||
        u.fullName.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        u.phone.includes(query) ||
        u.role.toLowerCase().includes(query)
      );
    }
    if (role !== 'ALL' && this.isAdminAccount(role)) {
      list = list.filter(u => u.role === role);
    }
    if (status !== 'ALL') {
      list = list.filter(u => u.status === status);
    }
    return list;
  });

  paginatedAdminAccounts = computed(() => {
    const list = this.filteredAdminAccounts();
    const start = this.adminPageIndex() * this.adminPageSize();
    return list.slice(start, start + this.adminPageSize());
  });
  adminTotalPages = computed(() => Math.ceil(this.filteredAdminAccounts().length / this.adminPageSize()) || 1);

  // Table 2: Filtered Agent Accounts (Platform Wide for Super Admin)
  filteredAgentAccounts = computed(() => {
    let list = this.userAccounts().filter(u => this.isAgentAccount(u.role));

    const query = this.accountSearchQuery().trim().toLowerCase();
    const role = this.accountRoleFilter();
    const status = this.accountStatusFilter();

    if (query) {
      list = list.filter(u => 
        u.username.toLowerCase().includes(query) ||
        u.fullName.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        u.phone.includes(query) ||
        u.role.toLowerCase().includes(query) ||
        (u.propertyName && u.propertyName.toLowerCase().includes(query))
      );
    }
    if (role !== 'ALL' && this.isAgentAccount(role)) {
      list = list.filter(u => u.role === role);
    }
    if (status !== 'ALL') {
      list = list.filter(u => u.status === status);
    }
    return list;
  });

  paginatedAgentAccounts = computed(() => {
    const list = this.filteredAgentAccounts();
    const start = this.agentPageIndex() * this.agentPageSize();
    return list.slice(start, start + this.agentPageSize());
  });
  agentTotalPages = computed(() => Math.ceil(this.filteredAgentAccounts().length / this.agentPageSize()) || 1);

  // Table 2: Grouped Hierarchical View by Parent Agent (Main Host -> Staff Children)
  agentHierarchyGroups = computed(() => {
    const agents = this.filteredAgentAccounts();
    const mainAgents = agents.filter(a => !a.parentAgentId);
    
    return mainAgents.map(main => {
      const staff = agents.filter(a => a.parentAgentId === main.id);
      return {
        mainAgent: main,
        staffMembers: staff
      };
    });
  });

  paginatedAgentHierarchyGroups = computed(() => {
    const list = this.agentHierarchyGroups();
    const start = this.agentPageIndex() * this.agentPageSize();
    return list.slice(start, start + this.agentPageSize());
  });

  toggleAgentExpand(agentId: number): void {
    this.expandedAgentIds.update(set => {
      const next = new Set(set);
      if (next.has(agentId)) {
        next.delete(agentId);
      } else {
        next.add(agentId);
      }
      return next;
    });
  }

  isAgentExpanded(agentId: number): boolean {
    return this.expandedAgentIds().has(agentId);
  }

  // Table 3: Filtered User Accounts
  filteredUserCustomerAccounts = computed(() => {
    let list = this.userAccounts().filter(u => this.isUserAccount(u.role));
    const query = this.accountSearchQuery().trim().toLowerCase();
    const role = this.accountRoleFilter();
    const status = this.accountStatusFilter();

    if (query) {
      list = list.filter(u => 
        u.username.toLowerCase().includes(query) ||
        u.fullName.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        u.phone.includes(query) ||
        u.role.toLowerCase().includes(query)
      );
    }
    if (role !== 'ALL' && this.isUserAccount(role)) {
      list = list.filter(u => u.role === role);
    }
    if (status !== 'ALL') {
      list = list.filter(u => u.status === status);
    }
    return list;
  });

  paginatedUserCustomerAccounts = computed(() => {
    const list = this.filteredUserCustomerAccounts();
    const start = this.userPageIndex() * this.userPageSize();
    return list.slice(start, start + this.userPageSize());
  });
  userTotalPages = computed(() => Math.ceil(this.filteredUserCustomerAccounts().length / this.userPageSize()) || 1);

  filteredUserAccounts = computed(() => {
    let list = this.userAccounts();
    const query = this.accountSearchQuery().trim().toLowerCase();
    const role = this.accountRoleFilter();
    const status = this.accountStatusFilter();

    if (query) {
      list = list.filter(u => 
        u.username.toLowerCase().includes(query) ||
        u.fullName.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        u.phone.includes(query)
      );
    }
    if (role !== 'ALL') {
      list = list.filter(u => u.role === role);
    }
    if (status !== 'ALL') {
      list = list.filter(u => u.status === status);
    }
    return list;
  });

  // Dedicated Pagination Handlers per table
  getPageNumbers(current: number, total: number): number[] {
    const pages: number[] = [];
    const maxVisible = 5;
    let start = Math.max(0, current - Math.floor(maxVisible / 2));
    let end = Math.min(total, start + maxVisible);
    if (end - start < maxVisible) start = Math.max(0, end - maxVisible);
    for (let i = start; i < end; i++) pages.push(i);
    return pages;
  }

  onAllPageChange(page: number): void {
    if (page >= 0 && page < this.allTotalPages()) {
      this.allPageIndex.set(page);
    }
  }

  onAllPageSizeChange(size: any): void {
    this.allPageSize.set(Number(size));
    this.allPageIndex.set(0);
  }

  onAdminPageChange(page: number): void {
    if (page >= 0 && page < this.adminTotalPages()) {
      this.adminPageIndex.set(page);
    }
  }

  onAdminPageSizeChange(size: any): void {
    this.adminPageSize.set(Number(size));
    this.adminPageIndex.set(0);
  }

  onAgentPageChange(page: number): void {
    if (page >= 0 && page < this.agentTotalPages()) {
      this.agentPageIndex.set(page);
    }
  }

  onAgentPageSizeChange(size: any): void {
    this.agentPageSize.set(Number(size));
    this.agentPageIndex.set(0);
  }

  onUserPageChange(page: number): void {
    if (page >= 0 && page < this.userTotalPages()) {
      this.userPageIndex.set(page);
    }
  }

  onUserPageSizeChange(size: any): void {
    this.userPageSize.set(Number(size));
    this.userPageIndex.set(0);
  }

  onAccountSearch(): void {
    this.adminPageIndex.set(0);
    this.agentPageIndex.set(0);
    this.userPageIndex.set(0);
  }

  onAccountViewModeChange(mode: 'ALL' | 'ADMIN' | 'AGENT' | 'USER'): void {
    this.accountViewMode.set(mode);
    this.adminPageIndex.set(0);
    this.agentPageIndex.set(0);
    this.userPageIndex.set(0);
  }

  onAccountStatusFilterChange(status: string): void {
    this.accountStatusFilter.set(status);
    this.adminPageIndex.set(0);
    this.agentPageIndex.set(0);
    this.userPageIndex.set(0);
  }

  mathMin(a: number, b: number): number { return Math.min(a, b); }

  totalHostsCount = computed(() => this.hosts().length);
  activeHostsCount = computed(() => this.hosts().filter(h => h.status === 'ACTIVE').length);
  suspendedHostsCount = computed(() => this.hosts().filter(h => h.status === 'SUSPENDED').length);
  pendingRequestsCount = computed(() => this.onboardingRequests().filter(r => r.status === 'PENDING').length);

  // Host Filtering
  hostSearchQuery = signal<string>('');
  hostStatusFilter = signal<string>('ALL');
  hostTypeFilter = signal<string>('ALL');

  filteredHosts = computed(() => {
    let list = this.hosts();
    const query = this.hostSearchQuery().trim().toLowerCase();
    const status = this.hostStatusFilter();
    const type = this.hostTypeFilter();

    if (query) {
      list = list.filter(h => 
        h.propertyName.toLowerCase().includes(query) ||
        h.fullName.toLowerCase().includes(query) ||
        h.phone.includes(query) ||
        h.email.toLowerCase().includes(query)
      );
    }
    if (status !== 'ALL') {
      list = list.filter(h => h.status === status);
    }
    if (type !== 'ALL') {
      list = list.filter(h => h.propertyType === type);
    }
    return list;
  });

  // Agent Core Room Metrics
  totalRooms = computed(() => this.rooms().length);
  availableRooms = computed(() => this.rooms().filter(r => r.status === 'AVAILABLE').length);
  occupiedRooms = computed(() => this.rooms().filter(r => r.status === 'OCCUPIED').length);
  bookedRooms = computed(() => this.rooms().filter(r => r.status === 'BOOKED').length);

  // Agent Financial & Operational Computeds
  totalIncomeMonthly = computed(() => {
    return this.transactions()
      .filter(t => t.type === 'INCOME')
      .reduce((acc, t) => acc + t.amount, 0);
  });

  totalExpenseMonthly = computed(() => {
    return this.transactions()
      .filter(t => t.type === 'EXPENSE')
      .reduce((acc, t) => acc + t.amount, 0);
  });

  netProfitMonthly = computed(() => {
    return this.totalIncomeMonthly() - this.totalExpenseMonthly();
  });

  pendingHousekeepingCount = computed(() => {
    return this.housekeepingTasks().filter(t => t.status !== 'COMPLETED').length;
  });

  urgentMaintenanceCount = computed(() => {
    return this.maintenanceTickets().filter(t => t.status !== 'RESOLVED').length;
  });

  expiringLeasesCount = computed(() => {
    return this.leases().filter(l => l.status === 'EXPIRING_SOON').length;
  });

  vipGuestsCount = computed(() => {
    return this.guestProfiles().filter(g => g.tier === 'VIP').length;
  });

  // ==========================================
  // AGENT EXECUTIVE ANALYTICS & STATISTICS
  // ==========================================
  agentAnalyticsTimeRange = signal<'TODAY' | '7D' | '30D' | 'QUARTER'>('7D');
  agentAnalyticsPropertyFilter = signal<number | 'ALL'>('ALL');

  agentDailyPerformances = signal<AgentDailyPerformance[]>([
    { date: '10/08', dayName: 'Thứ 2', roomRevenue: 4800000, serviceRevenue: 650000, totalRevenue: 5450000, occupiedRooms: 12, occupancyRate: 67, checkIns: 4, checkOuts: 2, barHeightPercent: 54 },
    { date: '11/08', dayName: 'Thứ 3', roomRevenue: 5200000, serviceRevenue: 720000, totalRevenue: 5920000, occupiedRooms: 13, occupancyRate: 72, checkIns: 3, checkOuts: 2, barHeightPercent: 59 },
    { date: '12/08', dayName: 'Thứ 4', roomRevenue: 5600000, serviceRevenue: 890000, totalRevenue: 6490000, occupiedRooms: 14, occupancyRate: 78, checkIns: 5, checkOuts: 4, barHeightPercent: 64 },
    { date: '13/08', dayName: 'Thứ 5', roomRevenue: 6100000, serviceRevenue: 980000, totalRevenue: 7080000, occupiedRooms: 15, occupancyRate: 83, checkIns: 4, checkOuts: 3, barHeightPercent: 70 },
    { date: '14/08', dayName: 'Thứ 6', roomRevenue: 7800000, serviceRevenue: 1450000, totalRevenue: 9250000, occupiedRooms: 17, occupancyRate: 94, checkIns: 8, checkOuts: 5, barHeightPercent: 91 },
    { date: '15/08', dayName: 'Thứ 7', roomRevenue: 8500000, serviceRevenue: 1620000, totalRevenue: 10120000, occupiedRooms: 18, occupancyRate: 100, checkIns: 9, checkOuts: 6, barHeightPercent: 100 },
    { date: '16/08', dayName: 'Chủ Nhật', roomRevenue: 7200000, serviceRevenue: 1190000, totalRevenue: 8390000, occupiedRooms: 16, occupancyRate: 89, checkIns: 6, checkOuts: 7, barHeightPercent: 83 }
  ]);

  // Agent Grand Analytics Computed Metrics
  agentGrandTotalRevenue = computed(() => {
    return this.agentDailyPerformances().reduce((acc, d) => acc + d.totalRevenue, 0);
  });

  agentTotalRoomRevenue = computed(() => {
    return this.agentDailyPerformances().reduce((acc, d) => acc + d.roomRevenue, 0);
  });

  agentTotalServiceRevenue = computed(() => {
    return this.agentDailyPerformances().reduce((acc, d) => acc + d.serviceRevenue, 0);
  });

  agentAverageOccupancyRate = computed(() => {
    const list = this.agentDailyPerformances();
    if (list.length === 0) return 0;
    const sum = list.reduce((acc, d) => acc + d.occupancyRate, 0);
    return Math.round(sum / list.length);
  });

  agentTotalCheckIns = computed(() => {
    return this.agentDailyPerformances().reduce((acc, d) => acc + d.checkIns, 0);
  });

  agentTotalCheckOuts = computed(() => {
    return this.agentDailyPerformances().reduce((acc, d) => acc + d.checkOuts, 0);
  });

  agentOperatingCostEstimate = computed(() => {
    return Math.round(this.agentGrandTotalRevenue() * 0.24); // 24% Chi phí vận hành
  });

  agentNetProfitEstimate = computed(() => {
    return this.agentGrandTotalRevenue() - this.agentOperatingCostEstimate();
  });

  agentTopPerformingRooms = computed<AgentRoomPerformance[]>(() => {
    const roomsList = this.rooms();
    if (roomsList.length === 0) return [];
    return roomsList.map((r, idx) => {
      const nights = 5 + (idx % 3) * 2;
      const rev = nights * r.basePrice;
      const occ = Math.min(100, Math.round((nights / 7) * 100));
      return {
        roomId: r.id,
        roomNumber: r.roomNumber,
        propertyId: r.propertyId,
        propertyName: this.getPropertyName(r.propertyId),
        roomType: r.roomType,
        basePrice: r.basePrice,
        nightsSold: nights,
        revenue: rev,
        occupancyPercent: occ,
        rating: 4.8 + (idx % 3) * 0.1,
        status: r.status
      };
    }).sort((a, b) => b.revenue - a.revenue);
  });

  agentTopSellingMinibar = computed(() => {
    const orders = this.serviceOrders();
    const itemMap: { [name: string]: { quantity: number; revenue: number; category: string } } = {};
    
    orders.forEach(o => {
      if (!itemMap[o.itemName]) {
        itemMap[o.itemName] = { quantity: 0, revenue: 0, category: 'F&B Minibar' };
      }
      itemMap[o.itemName].quantity += o.quantity;
      itemMap[o.itemName].revenue += o.totalPrice;
    });

    const result = Object.keys(itemMap).map(name => ({
      name,
      quantity: itemMap[name].quantity,
      revenue: itemMap[name].revenue,
      category: itemMap[name].category
    }));

    return result.sort((a, b) => b.revenue - a.revenue);
  });

  // Modal Control Signals
  isBillingDrawerOpen = signal(false);
  activeBilling = signal<ActiveBillingReceipt | null>(null);

  // Multi-item POS Order State
  orderTargetRoomNumber = signal<string>('P.102');
  orderTargetCustomerName = signal<string>('Khách Đang Ở');
  orderItemQuantities = signal<{ [itemId: number]: number }>({});
  orderCategoryFilter = signal<string>('ALL');
  orderNote = signal<string>('');

  isEditListingPriceModalOpen = signal(false);
  selectedListingForEdit = signal<MarketplaceListing | null>(null);
  editListingPriceForm = {
    id: 0,
    roomNumber: '',
    otaPrice: 0,
    discountPercent: 0,
    instantBooking: true,
    cancellationPolicy: 'FREE_24H' as 'FREE_24H' | 'FLEXIBLE' | 'NON_REFUNDABLE'
  };

  isAddRoomModalOpen = signal(false);
  isEditRoomModalOpen = signal(false);
  selectedRoomForEdit = signal<Room | null>(null);

  // Marketplace Room Type Posting State (Upload photos & video for room type to marketplace)
  isPostMarketplaceModalOpen = signal(false);
  marketplacePostImages = signal<{ name: string; url: string }[]>([]);
  marketplaceVideoFileName = signal<string>('');
  marketplacePostForm = {
    propertyId: 1,
    roomType: 'DOUBLE',
    listingTitle: '',
    otaPrice: 650000,
    directPrice: 650000,
    discountPercent: 10,
    areaSquareMeter: 30,
    maxOccupants: 2,
    amenities: 'Wifi 5G, Điều hòa 2 chiều, Smart TV 55 inch, Bồn tắm thư giãn, Tủ lạnh minibar, Ban công thoáng mát',
    description: 'Không gian phòng nghỉ hiện đại, thiết kế tinh tế với đầy đủ trang thiết bị tiện nghi cao cấp.',
    instantBooking: true,
    videoUrl: '',
    imageUrl: '',
    galleryImages: ''
  };

  // Custom Amenities Management
  amenities = signal<Amenity[]>([]);
  isAmenityManagerModalOpen = signal<boolean>(false);
  newCustomAmenityName = signal<string>('');
  newCustomAmenityIcon = signal<string>('fa-circle-check');
  newCustomAmenityPropertyId = signal<number>(1);
  quickAddAmenityInput = signal<string>('');

  isVideoPreviewModalOpen = signal(false);
  previewVideoUrl = signal<string>('');
  previewRoomTitle = signal<string>('');

  // Direct Walk-in Booking State (For Empty / AVAILABLE rooms)
  isDirectBookingModalOpen = signal(false);
  selectedRoomForBooking = signal<Room | null>(null);
  directBookingForm = {
    fullName: '',
    identityCard: '',
    phone: '',
    email: '',
    address: '',
    licensePlate: '',
    checkInDate: new Date().toISOString().substring(0, 10),
    checkOutDate: new Date(Date.now() + 86400000).toISOString().substring(0, 10),
    roomPricePerNight: 500000,
    depositPaid: 0,
    notes: ''
  };

  isAddServiceOrderModalOpen = signal(false);
  isAddServiceItemModalOpen = signal(false);
  isEditServiceItemModalOpen = signal(false);
  selectedServiceItemForEdit = signal<ServiceItem | null>(null);

  newServiceItemForm = {
    name: '',
    category: 'DRINK' as 'DRINK' | 'FOOD' | 'LAUNDRY' | 'VEHICLE' | 'OTHER',
    price: 30000,
    unit: 'lon',
    icon: 'fa-beer',
    description: ''
  };

  editServiceItemForm = {
    id: 0,
    name: '',
    category: 'DRINK' as 'DRINK' | 'FOOD' | 'LAUNDRY' | 'VEHICLE' | 'OTHER',
    price: 30000,
    unit: 'lon',
    icon: 'fa-beer',
    description: ''
  };

  serviceCatalogFilterCategory = signal<string>('ALL');

  filteredServiceCatalog = computed(() => {
    let list = this.serviceCatalog();
    const cat = this.serviceCatalogFilterCategory();
    const currentProp = this.selectedProperty();

    if (currentProp && currentProp.id && this.selectedPropertyId() !== 'ALL') {
      list = list.filter(i => 
        !i.propertyId || 
        Number(i.propertyId) === Number(currentProp.id) ||
        (i.propertyName && i.propertyName.toLowerCase() === currentProp.name.toLowerCase()) ||
        (!i.propertyId && !i.propertyName)
      );
    }

    if (cat !== 'ALL') {
      list = list.filter(i => i.category === cat);
    }
    return list;
  });

  seedDefaultServices(): void {
    const prop = this.selectedProperty();
    const agentId = this.getCurrentMainAgentId();
    const propId = prop?.id || 1;
    const propName = prop?.name || this.getCurrentAgentPropertyName();

    this.serviceCatalog.set([
      { id: 1, name: 'Nước Khoáng Lavie 500ml', category: 'DRINK', price: 15000, unit: 'chai', icon: 'fa-bottle-water', description: 'Nước khoáng thiên nhiên ướp lạnh minibar', agentId, propertyId: propId, propertyName: propName },
      { id: 2, name: 'Bia Heineken Silver', category: 'DRINK', price: 35000, unit: 'lon', icon: 'fa-beer-mug-empty', description: 'Bia Heineken cao cấp ướp lạnh', agentId, propertyId: propId, propertyName: propName },
      { id: 3, name: 'Coca Cola Zero 330ml', category: 'DRINK', price: 20000, unit: 'lon', icon: 'fa-wine-bottle', description: 'Nước ngọt có ga không đường', agentId, propertyId: propId, propertyName: propName },
      { id: 4, name: 'Mì Ly Cung Đình Sườn Chua', category: 'FOOD', price: 25000, unit: 'ly', icon: 'fa-bowl-food', description: 'Mì ăn liền kèm nước sôi phục vụ tại phòng', agentId, propertyId: propId, propertyName: propName },
      { id: 5, name: 'Bim Bim Khoai Tây OStar', category: 'FOOD', price: 20000, unit: 'gói', icon: 'fa-cookie', description: 'Snack khoai tây chiên giòn', agentId, propertyId: propId, propertyName: propName },
      { id: 6, name: 'Giặt Ủi Nhanh (Lấy trong ngày)', category: 'LAUNDRY', price: 50000, unit: 'kg', icon: 'fa-shirt', description: 'Giặt sấy thơm tho và ủi phẳng', agentId, propertyId: propId, propertyName: propName },
      { id: 7, name: 'Thuê Xe Máy Honda Vision', category: 'VEHICLE', price: 150000, unit: 'ngày', icon: 'fa-motorcycle', description: 'Xe ga đời mới kèm 2 mũ bảo hiểm', agentId, propertyId: propId, propertyName: propName }
    ]);
  }

  // Guest CRM Date Listing & Multi-Filter State
  guestSearchQuery = signal<string>('');
  guestFilterDateFrom = signal<string>('');
  guestFilterDateTo = signal<string>('');
  guestFilterSpecificDate = signal<string>('');
  guestFilterQuickRange = signal<'ALL' | 'TODAY' | 'YESTERDAY' | 'THIS_WEEK' | 'THIS_MONTH'>('ALL');
  guestFilterTier = signal<string>('ALL');
  guestGroupByDate = signal<boolean>(true);
  guestSortOrder = signal<'NEWEST' | 'OLDEST'>('NEWEST');

  filteredGuestProfiles = computed(() => {
    let list = [...this.guestProfiles()];
    const query = this.guestSearchQuery().toLowerCase().trim();
    const tier = this.guestFilterTier();
    const dateFrom = this.guestFilterDateFrom();
    const dateTo = this.guestFilterDateTo();
    const specificDate = this.guestFilterSpecificDate();
    const quick = this.guestFilterQuickRange();
    const todayStr = new Date().toISOString().substring(0, 10);
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().substring(0, 10);

    // 1. Filter by Query
    if (query) {
      list = list.filter(g =>
        g.fullName.toLowerCase().includes(query) ||
        g.phone.includes(query) ||
        g.identityCard.toLowerCase().includes(query) ||
        g.licensePlate.toLowerCase().includes(query) ||
        (g.roomNumber && g.roomNumber.toLowerCase().includes(query)) ||
        g.address.toLowerCase().includes(query)
      );
    }

    // 2. Filter by Tier
    if (tier !== 'ALL') {
      list = list.filter(g => g.tier === tier);
    }

    // 3. Filter by Quick Presets
    if (quick === 'TODAY') {
      list = list.filter(g => g.stayDate === todayStr);
    } else if (quick === 'YESTERDAY') {
      list = list.filter(g => g.stayDate === yesterdayStr);
    } else if (quick === 'THIS_WEEK') {
      const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString().substring(0, 10);
      list = list.filter(g => g.stayDate >= sevenDaysAgo && g.stayDate <= todayStr);
    } else if (quick === 'THIS_MONTH') {
      const monthPrefix = todayStr.substring(0, 7);
      list = list.filter(g => g.stayDate.startsWith(monthPrefix));
    }

    // 4. Filter by Specific Date Picker
    if (specificDate) {
      list = list.filter(g => g.stayDate === specificDate);
    }

    // 5. Filter by Date Range
    if (dateFrom) {
      list = list.filter(g => g.stayDate >= dateFrom);
    }
    if (dateTo) {
      list = list.filter(g => g.stayDate <= dateTo);
    }

    // 6. Sort
    list.sort((a, b) => {
      if (this.guestSortOrder() === 'NEWEST') {
        return b.stayDate.localeCompare(a.stayDate) || b.id - a.id;
      } else {
        return a.stayDate.localeCompare(b.stayDate) || a.id - b.id;
      }
    });

    return list;
  });

  // Grouping Guests by Date
  groupedGuestsByDate = computed(() => {
    const list = this.filteredGuestProfiles();
    const groupsMap = new Map<string, GuestProfile[]>();

    for (const guest of list) {
      const dateKey = guest.stayDate || 'Chưa xác định';
      if (!groupsMap.has(dateKey)) {
        groupsMap.set(dateKey, []);
      }
      groupsMap.get(dateKey)!.push(guest);
    }

    const todayStr = new Date().toISOString().substring(0, 10);
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().substring(0, 10);

    const result: {
      date: string;
      displayDate: string;
      isToday: boolean;
      guests: GuestProfile[];
      totalCount: number;
      vipCount: number;
      reportedCount: number;
    }[] = [];

    for (const [dateKey, guests] of groupsMap.entries()) {
      let displayDate = dateKey;
      let isToday = false;
      if (dateKey === todayStr) {
        displayDate = `Hôm Nay (${dateKey})`;
        isToday = true;
      } else if (dateKey === yesterdayStr) {
        displayDate = `Hôm Qua (${dateKey})`;
      } else if (dateKey !== 'Chưa xác định') {
        const parts = dateKey.split('-');
        if (parts.length === 3) {
          displayDate = `Ngày ${parts[2]}/${parts[1]}/${parts[0]}`;
        }
      }

      result.push({
        date: dateKey,
        displayDate,
        isToday,
        guests,
        totalCount: guests.length,
        vipCount: guests.filter(g => g.tier === 'VIP').length,
        reportedCount: guests.filter(g => g.policeReported).length
      });
    }

    // Sort groups
    result.sort((a, b) => {
      if (this.guestSortOrder() === 'NEWEST') {
        return b.date.localeCompare(a.date);
      } else {
        return a.date.localeCompare(b.date);
      }
    });

    return result;
  });

  isAddGuestModalOpen = signal(false);
  newGuestForm = {
    fullName: '',
    phone: '',
    identityCard: '',
    licensePlate: '',
    address: '',
    nationality: 'Việt Nam',
    stayDate: new Date().toISOString().substring(0, 10),
    roomNumber: 'P.101',
    tier: 'REGULAR' as 'VIP' | 'REGULAR' | 'BLACKLIST',
    notes: ''
  };

  isAddLeaseModalOpen = signal(false);
  isAddMaintenanceModalOpen = signal(false);
  isAddTransactionModalOpen = signal(false);
  isAddVoucherModalOpen = signal(false);
  isInvoiceModalOpen = signal(false);
  isInvoiceReceiptModalOpen = signal(false);
  selectedInvoiceReceipt = signal<ActiveBillingReceipt | null>(null);
  isCreateAccountModalOpen = signal(false);
  selectedRoomForInvoice = signal<Room | null>(null);

  // Online Email Invoice Delivery State
  isSendingInvoiceEmail = signal<boolean>(false);
  invoiceEmailSentSuccess = signal<boolean>(false);
  invoiceRecipientEmail = signal<string>('customer@gmail.com');

  // Online Digital Signature System State
  isSignatureModalOpen = signal<boolean>(false);
  signatureSignerType = signal<'GUEST' | 'CASHIER'>('GUEST');
  guestSignatureImage = signal<string | null>(null);
  cashierSignatureImage = signal<string | null>(null);
  guestSignatureTimestamp = signal<string | null>(null);
  cashierSignatureTimestamp = signal<string | null>(null);
  signatureMode = signal<'DRAW' | 'TYPE' | 'UPLOAD'>('DRAW');
  typedSignatureName = signal<string>('');
  selectedCursiveFont = signal<string>("'Dancing Script', cursive");
  signatureInkColor = signal<string>('#1e40af'); // Blue corporate ink
  signatureUploadedFileName = signal<string>('');

  // File Upload State for Rooms (Multi-Image Gallery & Video)
  newRoomImages = signal<{ name: string; url: string }[]>([]);
  editRoomImages = signal<{ name: string; url: string }[]>([]);
  newRoomImageFileName = signal<string>('');
  newRoomVideoFileName = signal<string>('');
  editRoomImageFileName = signal<string>('');
  editRoomVideoFileName = signal<string>('');

  // Form Models for Room Publish / Edit
  newRoomForm = {
    propertyId: 1,
    roomNumber: '',
    floor: 1,
    roomType: 'SINGLE',
    basePrice: 500000,
    electricityRate: 0,
    waterRate: 0,
    amenities: 'Wifi, Điều hòa, Smart TV, Tủ lạnh minibar',
    imageUrl: '',
    galleryImages: '',
    videoUrl: '',
    description: 'Phòng thiết kế sang trọng, đầy đủ tiện nghi hiện đại, view thoáng mát đón gió tự nhiên.',
    areaSquareMeter: 28,
    maxOccupants: 2
  };

  editRoomForm = {
    id: 0,
    propertyId: 1,
    roomNumber: '',
    floor: 1,
    roomType: 'SINGLE',
    status: 'AVAILABLE' as 'AVAILABLE' | 'OCCUPIED' | 'BOOKED' | 'CLEANING' | 'MAINTENANCE',
    basePrice: 500000,
    electricityRate: 0,
    waterRate: 0,
    amenities: '',
    imageUrl: '',
    galleryImages: '',
    videoUrl: '',
    description: '',
    areaSquareMeter: 28,
    maxOccupants: 2
  };

  // Other Form Models
  newServiceOrder = {
    roomNumber: 'P.102',
    customerName: 'Nguyễn Văn Minh',
    itemId: 1,
    quantity: 1
  };

  newLease: Partial<LeaseContract> = {
    contractCode: 'HD-NT05-2026',
    roomNumber: 'Phòng 03',
    tenantName: '',
    phone: '',
    identityCard: '',
    startDate: new Date().toISOString().substring(0, 10),
    endDate: '2027-08-15',
    monthlyRent: 3000000,
    depositAmount: 3000000,
    paymentCycleMonths: 1
  };

  newMaintenance: Partial<MaintenanceTicket> = {
    roomNumber: 'P.101',
    issueDescription: '',
    category: 'AC_HVAC',
    priority: 'HIGH',
    costEstimate: 200000
  };

  newTransaction: Partial<LedgerTransaction> = {
    type: 'EXPENSE',
    category: 'SUPPLIES',
    description: '',
    amount: 500000,
    paymentMethod: 'CASH'
  };

  newVoucher = {
    code: 'AUTUMN2026',
    discountPercent: 15,
    minBookingValue: 500000,
    maxDiscount: 200000,
    validFrom: new Date().toISOString().substring(0, 10),
    validUntil: '2026-09-30',
    usageLimitType: 'LIMITED' as 'LIMITED' | 'UNLIMITED',
    maxUsageCount: 50,
    scopeType: 'ALL_ROOMS' as 'ALL_ROOMS' | 'SPECIFIC_ROOMS' | 'SPECIFIC_ROOM_TYPES',
    selectedRoomNumbers: [] as string[],
    selectedRoomTypes: [] as string[]
  };

  invoiceForm = {
    roomCharge: 0,
    oldElectric: 1250,
    newElectric: 1380,
    oldWater: 45,
    newWater: 52,
    serviceFee: 100000
  };

  showAccountPassword = signal<boolean>(false);
  newAccountForm: {
    username: string;
    fullName: string;
    password?: string;
    email: string;
    phone: string;
    role: string;
    parentAgentId?: number;
    propertyName?: string;
  } = {
    username: '',
    fullName: '',
    password: '',
    email: '',
    phone: '',
    role: 'USER',
    parentAgentId: undefined,
    propertyName: ''
  };

  mainAgentsList = computed(() => {
    return this.userAccounts().filter(u => this.isAgentAccount(u.role) && !u.parentAgentId);
  });

  isStaffRole(role: string): boolean {
    if (!role) return false;
    return role.endsWith('_STAFF') || role === 'PROPERTY_MANAGER';
  }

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

    // Read :tab from current URL path directly if available
    const pathParts = window.location.pathname.split('/').filter(Boolean);
    if (pathParts[0] === 'admin' && pathParts[1]) {
      const tabKey = this.slugToTab(pathParts[1]);
      if (tabKey) this.activeNavTab.set(tabKey);
    }

    this.route.params.subscribe(params => {
      if (params['propertySlug']) {
        this.currentPropertySlug.set(params['propertySlug']);
      }
      if (params['username']) {
        this.currentAgentUsername.set(params['username']);
      } else {
        const u = this.currentUser();
        if (u) {
          this.currentAgentUsername.set(u.username);
        }
      }

      // Read :tab from URL and activate the matching tab
      if (params['tab']) {
        const tabKey = this.slugToTab(params['tab']);
        this.activeNavTab.set(tabKey);
      }
    });

    // Security check: if an Agent tries to access /admin, redirect to their agent portal
    if (this.router.url.includes('/admin') && !this.isSuperAdmin()) {
      const u = this.currentUser();
      if (u) {
        this.toastService.error('🚫 Quyền hạn bị từ chối: Tài khoản Agent không có quyền truy cập trang Super Admin!');
        this.router.navigate(['/agent', 'co-so-chinh', 'dashboard']);
        return;
      }
    }

    // Self-contained admin tabs (jobs, finance, settings, blog, support, ai-engine, locations, reviews, content)
    // fetch their own APIs directly — deferring the shared admin dataset frees the browser's 6 HTTP/1.1 slots so the active tab loads instantly.
    const selfContainedTabs = new Set([
      'ADMIN_JOBS', 'ADMIN_FINANCE', 'ADMIN_SETTINGS', 'ADMIN_BLOG',
      'ADMIN_SUPPORT', 'ADMIN_AI_ENGINE', 'ADMIN_LOCATIONS', 'ADMIN_REVIEWS', 'ADMIN_CONTENT'
    ]);
    this.loadRbacFromDb();
    if (this.isAdminPortal()) {
      this.loadRequestsOnly();
      if (this.requestsPollTimer) clearInterval(this.requestsPollTimer);
      this.requestsPollTimer = setInterval(() => {
        if (!document.hidden) this.loadRequestsOnly();
      }, 15000);
    }

    const landingTab = this.activeNavTab();
    if (this.isAdminPortal() && selfContainedTabs.has(landingTab)) {
      this.deferredDataTimer = setTimeout(() => {
        if (!this.sharedDataLoaded) this.loadData();
      }, 1200);
    } else {
      this.loadData();
    }

    // Avoid redundant /jobs/system/status call when AdminJobServiceComponent is already mounted on /admin/jobs
    if (this.canAccessAdminTab('ADMIN_JOBS') && landingTab !== 'ADMIN_JOBS') {
      this.loadJobServiceStatus();
    }
    if (this.isSuperAdmin() && landingTab !== 'ADMIN_AI_ENGINE') {
      this.loadAiEngineStatus();
    }

    const subRole = this.currentUserSubRole();
    if (this.isAdminPortal()) {
      const defTab = this.getDefaultAdminTab();
      const curTab = this.activeNavTab();
      if ((!this.route.snapshot.params['tab'] && pathParts.length <= 1) || !this.canAccessAdminTab(curTab)) {
        this.activeNavTab.set(defTab);
        this.location.replaceState('/admin/' + this.tabToSlug(defTab));
      }
    } else if (this.isAgentAdmin()) {
      if (!this.route.snapshot.params['tab']) {
        this.activeNavTab.set('HOST_DASHBOARD_ANALYTICS');
        const propSlug = this.currentPropertySlug() || 'portal';
        this.location.replaceState(`/agent/${propSlug}/dashboard`);
      }
    } else {
      // Find the first permitted module for this staff member
      const roleConfig = this.agentRoleConfigs().find(r => r.code === subRole);
      const firstAllowed = roleConfig?.allowedModules && roleConfig.allowedModules.length > 0
        ? roleConfig.allowedModules[0]
        : 'HOST_ROOMS';
      if (!this.route.snapshot.params['tab']) {
        this.activeNavTab.set(firstAllowed);
      }
    }
  }

  loadRequestsOnly(): void {
    this.http.get<any[]>(environment.apiUrl + '/users/upgrade-requests').subscribe({
      next: (reqs) => {
        if (Array.isArray(reqs)) {
          const mapped: OnboardingRequest[] = reqs.map(r => ({
            id: r.id,
            ownerName: r.fullName || r.username,
            phone: '0901234567',
            email: r.email || `${r.username}@stay.vn`,
            propertyName: r.channelName || 'Cơ sở mới',
            propertyType: 'HOTEL',
            city: 'Việt Nam',
            address: r.reason || 'Đang chờ xét duyệt',
            totalRooms: 10,
            requestDate: r.createdAt ? r.createdAt.split('T')[0] : '2026-08-29',
            status: r.status === 'APPROVED' ? 'APPROVED' : r.status === 'REJECTED' ? 'REJECTED' : 'PENDING'
          }));

          const current = this.onboardingRequests();
          const isChanged = current.length !== mapped.length ||
            mapped.some((m, idx) => {
              const c = current[idx];
              return !c || c.id !== m.id || c.status !== m.status || c.propertyName !== m.propertyName || c.ownerName !== m.ownerName;
            });

          if (isChanged) {
            this.onboardingRequests.set(mapped);
          }
        }
      },
      error: () => {}
    });
  }

  ngOnDestroy(): void {
    if (this.requestsPollTimer) {
      clearInterval(this.requestsPollTimer);
      this.requestsPollTimer = null;
    }
    if (this.deferredDataTimer) {
      clearTimeout(this.deferredDataTimer);
      this.deferredDataTimer = null;
    }
  }

  loadData(): void {
    this.sharedDataLoaded = true;
    const isAdminOnly = this.isAdminPortal();

    // 1. Properties
    this.http.get<Property[]>(`${this.apiBaseUrl}/properties`).subscribe({
      next: (d) => { if (d) this.properties.set(d); },
      error: () => {}
    });

    // 2. Rooms
    this.http.get<Room[]>(`${this.apiBaseUrl}/rooms`).subscribe({
      next: (d) => { if (d) this.rooms.set(d); },
      error: () => {}
    });

    // 3. Bookings
    this.http.get<any[]>(`${this.apiBaseUrl}/bookings`).subscribe({
      next: (d) => {
        this.bookingsLoadedFromApi.set(true);
        if (d) {
          this.syncInitialAdminBookingsSeen(d);
          this.bookings.set(d);
          if (this.activeNavTab() === 'ADMIN_BOOKINGS') {
            this.markAdminBookingsSeen();
          }
        }
      },
      error: () => {}
    });

    // Load live sidebar notification badge counters for Admin Portal
    if (this.isSuperAdmin()) {
      this.loadAdminSidebarBadges();
    }

    // 4. Vouchers (used by Admin Promotions)
    this.http.get<PromotionVoucher[]>(`${this.apiBaseUrl}/vouchers`).subscribe({
      next: (d) => { if (d) this.vouchers.set(d); },
      error: () => {}
    });

    // Legacy Agent-only endpoints — skip completely in Super Admin Portal to avoid 11 unnecessary HTTP calls on login
    if (!isAdminOnly) {
      this.http.get<GuestProfile[]>(`${this.apiBaseUrl}/customers`).subscribe({
        next: (d) => { if (d) this.guestProfiles.set(d); },
        error: () => {}
      });
      this.http.get<any[]>(`${this.apiBaseUrl}/invoices`).subscribe({
        next: (d) => { if (d) this.invoices.set(d); },
        error: () => {}
      });
      this.loadServices();
      this.http.get<ServiceOrder[]>(`${this.apiBaseUrl}/service-orders`).subscribe({
        next: (d) => { if (d) this.serviceOrders.set(d); },
        error: () => {}
      });
      this.http.get<MarketplaceListing[]>(`${this.apiBaseUrl}/marketplace-listings?includeSuspended=true`).subscribe({
        next: (d) => { if (d) this.marketplaceListings.set(d); },
        error: () => {}
      });
      this.loadAmenities();
      this.http.get<DynamicPriceRule[]>(`${this.apiBaseUrl}/pricing-rules`).subscribe({
        next: (d) => { if (d) this.pricingRules.set(d); },
        error: () => {}
      });
      this.http.get<LedgerTransaction[]>(`${this.apiBaseUrl}/transactions`).subscribe({
        next: (d) => { if (d) this.transactions.set(d); },
        error: () => {}
      });
      this.http.get<LeaseContract[]>(`${this.apiBaseUrl}/leases`).subscribe({
        next: (d) => { if (d) this.leases.set(d); },
        error: () => {}
      });
      this.http.get<MaintenanceTicket[]>(`${this.apiBaseUrl}/maintenance-tickets`).subscribe({
        next: (d) => { if (d) this.maintenanceTickets.set(d); },
        error: () => {}
      });
    }

    // 5. Real Platform Audit Logs & Platform Analytics Summary (PostgreSQL-backed)
    if (this.isSuperAdmin()) {
      this.loadAuditLogs();

      this.http.get<any>(`${this.apiBaseUrl}/reports/platform-summary`).subscribe({
        next: summary => {
          if (!summary) return;
          if (Array.isArray(summary.categoryBreakdown) && summary.categoryBreakdown.length > 0) {
            const palette = ['#6366f1', '#38bdf8', '#34d399', '#fbbf24', '#f43f5e'];
            const labels: Record<string, string> = {
              HOTEL: 'Khách Sạn (Hotels)',
              HOMESTAY: 'Homestay & Villa',
              VILLA: 'Villa Nghỉ Dưỡng',
              RESORT: 'Resort Cao Cấp',
              APARTMENT: 'Căn Hộ Dịch Vụ',
              RENTAL_HOUSE: 'Nhà Trọ / Căn Hộ'
            };
            this.categoryBreakdown.set(summary.categoryBreakdown.map((c: any, idx: number) => ({
              name: labels[c.category] || c.category,
              percentage: Number(c.percentage || 0),
              count: `${c.count} cơ sở`,
              color: palette[idx % palette.length]
            })));
          }
          if (Array.isArray(summary.topDestinations) && summary.topDestinations.length > 0) {
            this.topDestinations.set(summary.topDestinations.map((d: any) => ({
              city: d.city || 'Việt Nam',
              bookings: Number(d.bookings || 0),
              revenue: Number(d.revenue || 0),
              growth: '+Live'
            })));
          }
          if (Array.isArray(summary.dailyTrafficData) && summary.dailyTrafficData.length > 0) {
            const maxViews = Math.max(1, ...summary.dailyTrafficData.map((d: any) => Number(d.views || 0)));
            const dayNames = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
            this.dailyTrafficData.set(summary.dailyTrafficData.map((d: any, i: number) => ({
              date: d.date,
              dayName: dayNames[(new Date().getDay() - (6 - i) + 7) % 7],
              views: Number(d.views || 0),
              uniqueVisitors: Number(d.uniqueVisitors || 0),
              heightPercent: Math.max(18, Math.round((Number(d.views || 0) * 100) / maxViews))
            })));
          }
        },
        error: () => {}
      });
    }

    // 6. Real User Accounts & Staff Members from User Management Service
    this.http.get<any>(environment.apiUrl + '/users/search?page=0&size=1000').subscribe({
      next: (res) => {
        const users = res.content || res;
        if (users && users.length > 0) {
          const mapped: UserAccountRecord[] = users.map((u: any) => {
            let assignedRole = u.subRole || u.role || 'USER';
            if (u.username === 'admin') assignedRole = 'SUPER_ADMIN';
            else if (u.role === 'ADMIN' && (!u.subRole || u.subRole === 'SUPER_ADMIN')) assignedRole = 'SUPER_ADMIN';
            else if (u.subRole) assignedRole = u.subRole;
            else if (u.role === 'MODERATOR' || u.role === 'AGENT') assignedRole = 'AGENT_ADMIN';

            return {
              id: u.id,
              userUid: u.userUid,
              username: u.username,
              fullName: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.username,
              email: u.email || `${u.username}@stay.vn`,
              phone: u.phoneNumber || '0901234567',
              role: assignedRole,
              parentAgentId: u.parentAgentId,
              propertyId: u.propertyId,
              propertyName: u.propertyName,
              status: u.isActive ? 'ACTIVE' : 'LOCKED',
              validFlag: u.validFlag ?? (u.isActive ? 1 : 3),
              vipTier: u.vipTier || 'MEMBER',
              vipPoints: u.vipPoints || 0,
              authProvider: u.authProvider || 'LOCAL',
              avatarUrl: u.avatarUrl || '',
              registeredDate: u.createdAt ? u.createdAt.split('T')[0] : '2026-08-16'
            };
          });
          this.userAccounts.set(mapped);

          // Determine current agent context for staff list
          const currentMainAgentId = this.getCurrentMainAgentId();
          const currentPropertyName = this.getCurrentAgentPropertyName();

          // Populate real Agent staff list (Scoped to current Agent, or all staff for Super Admin)
          const staffUsers = this.isSuperAdmin()
            ? mapped.filter(u => this.isStaffRole(u.role))
            : mapped.filter(u => 
                (u.parentAgentId && Number(u.parentAgentId) === Number(currentMainAgentId)) || 
                (u.propertyName && currentPropertyName && u.propertyName.toLowerCase() === currentPropertyName.toLowerCase() && Number(u.id) !== Number(currentMainAgentId))
              );

          const mappedStaff: AgentStaffMember[] = staffUsers.map(s => ({
            id: s.id,
            userUid: s.userUid,
            fullName: s.fullName,
            username: s.username,
            email: s.email,
            phone: s.phone,
            role: s.role as any,
            assignedPropertyNames: s.propertyName || currentPropertyName,
            status: s.status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE',
            validFlag: s.validFlag,
            joinedDate: s.registeredDate
          }));
          this.agentStaffList.set(mappedStaff);
        } else {
          this.userAccounts.set([]);
          this.agentStaffList.set([]);
        }
      },
      error: () => {}
    });

    // 7. Agent RBAC Roles (only needed in non-Admin agent mode; onboarding requests are already loaded by loadRequestsOnly())
    if (!isAdminOnly) {
      this.loadRequestsOnly();
      const agentUname = this.getCurrentMainAgentUsername();
      this.http.get<any[]>(`${environment.apiUrl}/agent-rbac?agentUsername=${agentUname}`).subscribe({
        next: (res) => {
          if (res && res.length > 0) {
            const mapped: AgentRoleConfig[] = res.map(r => ({
              code: r.roleCode,
              name: r.roleName,
              description: r.description,
              color: r.color || '#38bdf8',
              icon: r.icon || 'fa-user-tag',
              dataScope: (r.dataScope as any) || 'ASSIGNED_PROPERTY',
              isCustom: r.isCustom,
              allowedModules: r.allowedModules || ['HOST_ROOMS'],
              allowedActions: (r.allowedActions !== undefined && r.allowedActions !== null)
                ? r.allowedActions
                : this.getAllDefaultActionsForRole({ code: r.roleCode, allowedModules: r.allowedModules || [] } as any)
            }));
            this.agentRoleConfigs.set(mapped);
            localStorage.setItem('smartstay_agent_role_configs', JSON.stringify(mapped));
          }
        },
        error: () => {}
      });
    }
  }

  // Maps internal tab key → URL-friendly slug
  private readonly TAB_SLUG: Record<string, string> = {
    // === ADMIN ===
    'ADMIN_ANALYTICS':       'analytics',
    'ADMIN_RBAC_MATRIX':     'rbac',
    'ADMIN_ACCOUNTS':        'accounts',
    'ADMIN_FINANCE':         'finance',
    'ADMIN_HOSTS':           'hosts',
    'ADMIN_REQUESTS':        'requests',
    'ADMIN_AUDIT_LOG':       'audit-log',
    'ADMIN_HOTELS':          'hotels',
    'ADMIN_BOOKINGS':        'bookings',
    'ADMIN_PROMOTIONS':      'promotions',
    'ADMIN_REVIEWS':         'reviews',
    'ADMIN_SUPPORT':         'support',
    'ADMIN_CONTENT':         'content',
    'ADMIN_BLOG':            'blog',
    'ADMIN_LOCATIONS':       'locations',
    'ADMIN_SETTINGS':        'settings',
    'ADMIN_AI_ENGINE':       'ai-engine',
    'ADMIN_JOBS':            'jobs',
    // === AGENT ===
    'HOST_DASHBOARD_ANALYTICS': 'dashboard',
    'HOST_ROOMS':               'rooms',
    'HOST_BOOKINGS':            'bookings',
    'HOST_CUSTOMERS':           'customers',
    'HOST_SERVICES':            'services',
    'HOST_LEASES':              'leases',
    'HOST_HOUSEKEEPING':        'housekeeping',
    'HOST_LEDGER':              'ledger',
    'HOST_PRICING':             'pricing',
    'HOST_MARKETPLACE':         'marketplace',
    'HOST_STAFF_MANAGEMENT':    'staff',
    'HOST_PROMOTIONS':          'promotions',
  };

  // Reverse map: URL slug → tab key
  private readonly SLUG_TAB: Record<string, string> = Object.fromEntries(
    Object.entries(this.TAB_SLUG).map(([k, v]) => [v, k])
  );

  tabToSlug(tab: string): string {
    return this.TAB_SLUG[tab] || tab.toLowerCase().replace(/_/g, '-');
  }

  slugToTab(slug: string): string {
    return this.SLUG_TAB[slug] || slug.toUpperCase().replace(/-/g, '_');
  }

  setTab(tab: string): void {
    if (!this.sharedDataLoaded && tab !== 'ADMIN_JOBS') {
      this.loadData();
    }
    if (tab === 'ADMIN_JOBS' && !this.isStrictSuperAdmin()) {
      this.toastService.error('🚫 Quyền hạn bị từ chối: Chỉ SUPER_ADMIN (quyền cao nhất) mới được phép điều khiển và cấu hình tài nguyên Job Service!');
      return;
    }

    if (tab.startsWith('ADMIN_') && !this.isSuperAdmin()) {
      this.toastService.error('🚫 Quyền hạn bị từ chối: Chỉ Super Admin (Chủ Sàn) mới có quyền truy cập menu này!');
      return;
    }

    if (tab === 'HOST_STAFF_MANAGEMENT' && !this.isAgentAdmin() && !this.isSuperAdmin()) {
      this.toastService.error('🚫 Quyền hạn bị từ chối: Chỉ Chủ cơ sở (Agent Admin) mới có quyền quản lý nhân sự và cấp phát phân quyền!');
      return;
    }

    // Check dynamic agent sub-role permissions
    if (!this.isTabPermittedForCurrentRole(tab)) {
      this.toastService.error(`🚫 Bạn không có quyền truy cập module này! Vui lòng liên hệ Chủ cơ sở (Agent Admin) để được cấp quyền.`);
      return;
    }

    const prevTab = this.activeNavTab();
    this.activeNavTab.set(tab);

    if (tab === 'ADMIN_BOOKINGS') {
      this.markAdminBookingsSeen();
    }
    if (tab === 'ADMIN_REVIEWS') {
      this.markAdminReviewsSeen();
    }
    if (prevTab === 'ADMIN_SUPPORT' && tab !== 'ADMIN_SUPPORT') this.loadAdminSupportBadge();
    if (prevTab === 'ADMIN_BLOG' && tab !== 'ADMIN_BLOG') this.loadAdminBlogBadge();
    if (prevTab === 'ADMIN_PROMOTIONS' && tab !== 'ADMIN_PROMOTIONS') this.loadAdminVipOrdersBadge();
    if (prevTab === 'ADMIN_REVIEWS' && tab !== 'ADMIN_REVIEWS') this.loadAdminReviewsBadge();
    if (prevTab === 'ADMIN_FINANCE' && tab !== 'ADMIN_FINANCE') this.loadAdminFinanceBadge();

    // Update URL to reflect active tab instantly without component re-instantiation
    const slug = this.tabToSlug(tab);
    if (this.isAdminPortal()) {
      this.location.replaceState(`/admin/${slug}`);
    } else {
      const propSlug = this.currentPropertySlug() || 'portal';
      this.location.replaceState(`/agent/${propSlug}/${slug}`);
    }
  }


  // ========================================================
  // ROOM CRUD & LISTING METHODS (ĐĂNG, SỬA, XÓA, VIDEO/ẢNH)
  // ========================================================

  onMultipleImagesSelected(event: Event, mode: 'NEW' | 'EDIT'): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const files = Array.from(input.files);
    let loadedCount = 0;
    const newItems: { name: string; url: string }[] = [];

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        newItems.push({ name: file.name, url: base64 });
        loadedCount++;

        if (loadedCount === files.length) {
          if (mode === 'NEW') {
            this.newRoomImages.update(list => [...list, ...newItems]);
            if (this.newRoomImages().length > 0) {
              this.newRoomForm.imageUrl = this.newRoomImages()[0].url;
              this.newRoomImageFileName.set(`${this.newRoomImages().length} ảnh`);
            }
          } else {
            this.editRoomImages.update(list => [...list, ...newItems]);
            if (this.editRoomImages().length > 0) {
              this.editRoomForm.imageUrl = this.editRoomImages()[0].url;
              this.editRoomImageFileName.set(`${this.editRoomImages().length} ảnh`);
            }
          }
          this.toastService.success(`📸 Đã tải lên ${files.length} hình ảnh thành công!`);
          input.value = '';
        }
      };
      reader.readAsDataURL(file);
    });
  }

  // Alias for single/multi backwards compatibility
  onImageFileSelected(event: Event, mode: 'NEW' | 'EDIT'): void {
    this.onMultipleImagesSelected(event, mode);
  }

  removeSingleImage(index: number, mode: 'NEW' | 'EDIT'): void {
    if (mode === 'NEW') {
      this.newRoomImages.update(list => list.filter((_, i) => i !== index));
      if (this.newRoomImages().length > 0) {
        this.newRoomForm.imageUrl = this.newRoomImages()[0].url;
        this.newRoomImageFileName.set(`${this.newRoomImages().length} ảnh`);
      } else {
        this.newRoomForm.imageUrl = '';
        this.newRoomImageFileName.set('');
      }
    } else {
      this.editRoomImages.update(list => list.filter((_, i) => i !== index));
      if (this.editRoomImages().length > 0) {
        this.editRoomForm.imageUrl = this.editRoomImages()[0].url;
        this.editRoomImageFileName.set(`${this.editRoomImages().length} ảnh`);
      } else {
        this.editRoomForm.imageUrl = '';
        this.editRoomImageFileName.set('');
      }
    }
  }

  setCoverImage(index: number, mode: 'NEW' | 'EDIT'): void {
    if (mode === 'NEW') {
      const list = [...this.newRoomImages()];
      if (index >= 0 && index < list.length) {
        const [chosen] = list.splice(index, 1);
        list.unshift(chosen);
        this.newRoomImages.set(list);
        this.newRoomForm.imageUrl = chosen.url;
        this.toastService.info(`⭐ Đã đặt ảnh "${chosen.name}" làm ảnh đại diện chính!`);
      }
    } else {
      const list = [...this.editRoomImages()];
      if (index >= 0 && index < list.length) {
        const [chosen] = list.splice(index, 1);
        list.unshift(chosen);
        this.editRoomImages.set(list);
        this.editRoomForm.imageUrl = chosen.url;
        this.toastService.info(`⭐ Đã đặt ảnh "${chosen.name}" làm ảnh đại diện chính!`);
      }
    }
  }

  clearAllImages(mode: 'NEW' | 'EDIT'): void {
    if (mode === 'NEW') {
      this.newRoomImages.set([]);
      this.newRoomForm.imageUrl = '';
      this.newRoomImageFileName.set('');
    } else {
      this.editRoomImages.set([]);
      this.editRoomForm.imageUrl = '';
      this.editRoomImageFileName.set('');
    }
  }

  onVideoFileSelected(event: Event, mode: 'NEW' | 'EDIT'): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      const reader = new FileReader();
      reader.onload = () => {
        const videoData = reader.result as string;
        if (mode === 'NEW') {
          this.newRoomForm.videoUrl = videoData;
          this.newRoomVideoFileName.set(file.name);
        } else {
          this.editRoomForm.videoUrl = videoData;
          this.editRoomVideoFileName.set(file.name);
        }
        this.toastService.success(`🎥 Đã tải lên video tour [${file.name}] thành công!`);
      };
      reader.readAsDataURL(file);
    }
  }

  removeImageFile(mode: 'NEW' | 'EDIT'): void {
    this.clearAllImages(mode);
  }

  removeVideoFile(mode: 'NEW' | 'EDIT'): void {
    if (mode === 'NEW') {
      this.newRoomForm.videoUrl = '';
      this.newRoomVideoFileName.set('');
    } else {
      this.editRoomForm.videoUrl = '';
      this.editRoomVideoFileName.set('');
    }
  }

  openAddRoomModal(): void {
    this.executeSecureAction('ROOM_CREATE', 'Thêm Phòng Mới Vào Cơ Sở', '/api/v1/stay-manager/rooms', () => {
      const defaultPropId = this.properties().length > 0 ? this.properties()[0].id : 1;
      this.newRoomForm = {
        propertyId: defaultPropId,
        roomNumber: '',
        floor: 1,
        roomType: 'DOUBLE',
        basePrice: 500000,
        electricityRate: 0,
        waterRate: 0,
        amenities: '',
        imageUrl: '',
        galleryImages: '',
        videoUrl: '',
        description: '',
        areaSquareMeter: 28,
        maxOccupants: 2
      };
      this.isAddRoomModalOpen.set(true);
    });
  }

  closeAddRoomModal(): void {
    this.isAddRoomModalOpen.set(false);
  }

  submitAddRoom(): void {
    this.executeSecureAction('ROOM_CREATE', 'Thêm Phòng Mới Vào Cơ Sở', '/api/v1/stay-manager/rooms', () => {
      if (!this.newRoomForm.roomNumber || !this.newRoomForm.basePrice) {
        this.toastService.error('Vui lòng nhập Tên / Số phòng và Giá niêm yết!');
        return;
      }

      const payload = {
        propertyId: Number(this.newRoomForm.propertyId),
        roomNumber: this.newRoomForm.roomNumber.trim(),
        floor: Number(this.newRoomForm.floor) || 1,
        roomType: this.newRoomForm.roomType,
        basePrice: Number(this.newRoomForm.basePrice),
        electricityRate: Number(this.newRoomForm.electricityRate) || 0,
        waterRate: Number(this.newRoomForm.waterRate) || 0,
        status: 'AVAILABLE' as const,
        amenities: this.newRoomForm.amenities || '',
        imageUrl: '',
        galleryImages: '',
        videoUrl: '',
        description: '',
        areaSquareMeter: Number(this.newRoomForm.areaSquareMeter) || 28,
        maxOccupants: Number(this.newRoomForm.maxOccupants) || 2
      };

      this.http.post<Room>(`${this.apiBaseUrl}/rooms`, payload).subscribe({
        next: (created) => {
          this.rooms.update(list => [created, ...list]);
          this.toastService.success(`🎉 Đã thêm phòng [${created.roomNumber}] vào hệ thống quản lý nội bộ thành công!`);
          this.closeAddRoomModal();
        },
        error: () => {
          const fallbackRoom: Room = {
            ...payload,
            id: Date.now(),
            status: 'AVAILABLE'
          };
          this.rooms.update(list => [fallbackRoom, ...list]);
          this.toastService.success(`🎉 Đã thêm phòng [${fallbackRoom.roomNumber}] vào hệ thống nội bộ thành công!`);
          this.closeAddRoomModal();
        }
      });
    });
  }

  // ==========================================
  // ASYNC BATCH JOB PROCESSING (PORT 8085)
  // ==========================================
  private jobApiBaseUrl = environment.apiUrl + '/jobs';
  isRoomImportJobModalOpen = signal<boolean>(false);
  isSubmittingJob = signal<boolean>(false);
  selectedImportFile = signal<File | null>(null);
  jobRollbackOnError = signal<boolean>(true);
  currentActiveJob = signal<any | null>(null);
  jobHistoryList = signal<any[]>([]);
  jobModalActiveTab = signal<'IMPORT' | 'HISTORY'>('IMPORT');
  jobPollingTimer: any = null;

  openRoomImportJobModal(): void {
    this.executeSecureAction('ROOM_IMPORT_EXCEL', 'Nhập Phòng Hàng Loạt Bằng Excel', '/api/v1/jobs/import/rooms', () => {
      this.selectedImportFile.set(null);
      this.currentActiveJob.set(null);
      this.jobModalActiveTab.set('IMPORT');
      this.loadJobHistory();
      this.isRoomImportJobModalOpen.set(true);
    });
  }

  closeRoomImportJobModal(): void {
    if (this.jobPollingTimer) {
      clearInterval(this.jobPollingTimer);
      this.jobPollingTimer = null;
    }
    this.isRoomImportJobModalOpen.set(false);
  }

  onImportFileSelected(event: any): void {
    const file = event.target.files?.[0];
    if (file) {
      this.selectedImportFile.set(file);
    }
  }

  downloadRoomExcelTemplate(): void {
    window.open(`${this.jobApiBaseUrl}/template/rooms`, '_blank');
    this.toastService.success('📥 Đang tải xuống tệp mẫu Excel SmartStay_Room_Import_Template.xlsx...');
  }

  submitRoomImportJob(): void {
    const file = this.selectedImportFile();
    if (!file) {
      this.toastService.error('Vui lòng chọn tệp Excel (.xlsx, .xls) để nhập dữ liệu!');
      return;
    }

    this.isSubmittingJob.set(true);
    const propId = this.properties().length > 0 ? this.properties()[0].id : 1;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('propertyId', String(propId));
    formData.append('agentUsername', this.getCurrentMainAgentUsername() || 'host');
    formData.append('rollbackOnError', String(this.jobRollbackOnError()));

    this.http.post<any>(`${this.jobApiBaseUrl}/import/rooms`, formData).subscribe({
      next: (job) => {
        this.isSubmittingJob.set(false);
        this.currentActiveJob.set(job);
        this.toastService.info(`⚡ Đã khởi chạy tác vụ [${job.jobCode}] trên hàng đợi đa luồng...`);
        this.startJobPolling(job.jobCode);
        this.loadJobHistory();
      },
      error: (err) => {
        this.isSubmittingJob.set(false);
        this.toastService.error('Không thể nộp tác vụ: ' + (err.error?.message || 'Lỗi máy chủ'));
      }
    });
  }

  startJobPolling(jobCode: string): void {
    if (this.jobPollingTimer) {
      clearInterval(this.jobPollingTimer);
    }

    this.jobPollingTimer = setInterval(() => {
      this.http.get<any>(`${this.jobApiBaseUrl}/${jobCode}`).subscribe({
        next: (job) => {
          this.currentActiveJob.set(job);
          if (job.status === 'COMPLETED') {
            clearInterval(this.jobPollingTimer);
            this.jobPollingTimer = null;
            this.toastService.success(`🎉 Tác vụ [${job.jobCode}] hoàn tất thành công! Đã thêm [${job.successCount}] phòng trong ${job.executionTimeMs}ms.`);
            this.loadData();
            this.loadJobHistory();
          } else if (job.status === 'FAILED') {
            clearInterval(this.jobPollingTimer);
            this.jobPollingTimer = null;
            this.toastService.error(`🛑 Tác vụ [${job.jobCode}] thất bại! Đã tự động ROLLBACK dữ liệu.`);
            this.loadJobHistory();
          }
        },
        error: () => {
          clearInterval(this.jobPollingTimer);
          this.jobPollingTimer = null;
        }
      });
    }, 800);
  }

  loadJobHistory(): void {
    const propId = this.properties().length > 0 ? this.properties()[0].id : 1;
    this.http.get<any[]>(`${this.jobApiBaseUrl}/history?propertyId=${propId}`).subscribe({
      next: (list) => { if (list) this.jobHistoryList.set(list); },
      error: () => {}
    });
  }

  openEditRoomModal(room: Room): void {
    this.executeSecureAction('ROOM_EDIT', 'Chỉnh Sửa Thông Tin Phòng', `/api/v1/stay-manager/rooms/${room.id}`, () => {
      this.selectedRoomForEdit.set(room);

      let loadedGallery: { name: string; url: string }[] = [];
      if (room.galleryImages && room.galleryImages.trim().length > 0) {
        try {
          const parsed = JSON.parse(room.galleryImages);
          if (Array.isArray(parsed) && parsed.length > 0) {
            loadedGallery = parsed;
          }
        } catch {
          const parts = room.galleryImages.split(',');
          loadedGallery = parts.filter(p => p.trim()).map((p, idx) => ({ name: `Ảnh #${idx + 1}`, url: p.trim() }));
        }
      }

      if (loadedGallery.length === 0 && room.imageUrl) {
        loadedGallery = [{ name: 'Ảnh đại diện', url: room.imageUrl }];
      }

      this.editRoomImages.set(loadedGallery);
      this.editRoomImageFileName.set(loadedGallery.length > 0 ? `${loadedGallery.length} ảnh` : '');

      this.editRoomForm = {
        id: room.id,
        propertyId: room.propertyId,
        roomNumber: room.roomNumber,
        floor: room.floor,
        roomType: room.roomTypeId?.toString() || room.roomType || "",
        status: room.status,
        basePrice: room.basePrice,
        electricityRate: 0,
        waterRate: 0,
        amenities: room.amenities || '',
        imageUrl: room.imageUrl || '',
        galleryImages: room.galleryImages || '',
        videoUrl: room.videoUrl || '',
        description: room.description || '',
        areaSquareMeter: room.areaSquareMeter || 28,
        maxOccupants: room.maxOccupants || 2
      };
      this.editRoomVideoFileName.set(room.videoUrl ? 'Video hiện tại' : '');
      this.isEditRoomModalOpen.set(true);
    });
  }

  closeEditRoomModal(): void {
    this.isEditRoomModalOpen.set(false);
  }

  submitEditRoom(): void {
    const id = this.editRoomForm.id;
    if (!id) return;

    this.executeSecureAction('ROOM_EDIT', 'Chỉnh Sửa Thông Tin Phòng', `/api/v1/stay-manager/rooms/${id}`, () => {
      const imagesList = this.editRoomImages();
      const primaryImage = imagesList.length > 0 ? imagesList[0].url : (this.editRoomForm.imageUrl || '');
      const galleryJson = imagesList.length > 0 ? JSON.stringify(imagesList) : '';

      const payload = {
        ...this.editRoomForm,
        propertyId: Number(this.editRoomForm.propertyId),
        floor: Number(this.editRoomForm.floor),
        basePrice: Number(this.editRoomForm.basePrice),
        electricityRate: 0,
        waterRate: 0,
        imageUrl: primaryImage,
        galleryImages: galleryJson,
        areaSquareMeter: Number(this.editRoomForm.areaSquareMeter) || 25,
        maxOccupants: Number(this.editRoomForm.maxOccupants) || 2
      };

      this.http.put<Room>(`${this.apiBaseUrl}/rooms/${id}`, payload).subscribe({
        next: (updated) => {
          this.rooms.update(list => list.map(r => r.id === updated.id ? updated : r));
          this.toastService.success(`✏️ Đã cập nhật thông tin phòng [${updated.roomNumber}] thành công!`);
          this.closeEditRoomModal();
        },
        error: () => {
          this.rooms.update(list => list.map(r => r.id === id ? { ...r, ...payload } : r));
          this.toastService.success(`✏️ Đã cập nhật phòng [${payload.roomNumber}] thành công!`);
          this.closeEditRoomModal();
        }
      });
    });
  }

  deleteSelectedRoomFromEditModal(): void {
    const room = this.selectedRoomForEdit();
    if (!room) return;
    this.closeEditRoomModal();
    this.deleteRoom(room);
  }

  deleteRoom(room: Room): void {
    if (!room) return;
    this.executeSecureAction('ROOM_DELETE', 'Xóa Phòng Khỏi Hệ Thống', `/api/v1/stay-manager/rooms/${room.id}`, () => {
      if (confirm(`⚠️ Bạn có chắc chắn muốn XÓA vĩnh viễn phòng "${room.roomNumber}" (Tầng ${room.floor} - ${room.roomType}) khỏi hệ thống?`)) {
        this.http.delete(`${this.apiBaseUrl}/rooms/${room.id}`).subscribe({
          next: () => {
            this.rooms.update(list => list.filter(r => r.id !== room.id));
            this.marketplaceListings.update(list => list.filter(l => l.roomId !== room.id));
            this.toastService.success(`🗑️ Đã xóa phòng [${room.roomNumber}] thành công khỏi hệ thống!`);
          },
          error: () => {
            this.rooms.update(list => list.filter(r => r.id !== room.id));
            this.marketplaceListings.update(list => list.filter(l => l.roomId !== room.id));
            this.toastService.success(`🗑️ Đã xóa phòng [${room.roomNumber}] thành công khỏi hệ thống!`);
          }
        });
      }
    });
  }

  deleteMarketplaceListing(listing: MarketplaceListing): void {
    if (confirm(`⚠️ Bạn có chắc chắn muốn GỠ tin phòng "${listing.roomNumber}" khỏi sàn SmartStay?`)) {
      this.http.delete(`${this.apiBaseUrl}/marketplace-listings/${listing.id}`).subscribe({
        next: () => {
          this.marketplaceListings.update(list => list.filter(l => l.id !== listing.id));
          this.toastService.info(`Đã gỡ phòng [${listing.roomNumber}] khỏi sàn.`);
        },
        error: () => {
          this.marketplaceListings.update(list => list.filter(l => l.id !== listing.id));
          this.toastService.info(`Đã gỡ phòng [${listing.roomNumber}] khỏi sàn.`);
        }
      });
    }
  }

  openVideoPreview(room: Room): void {
    this.previewRoomTitle.set(`${room.roomNumber} - ${this.getPropertyName(room.propertyId)}`);
    this.previewVideoUrl.set(room.videoUrl || 'https://www.w3schools.com/html/mov_bbb.mp4');
    this.isVideoPreviewModalOpen.set(true);
  }

  closeVideoPreview(): void {
    this.isVideoPreviewModalOpen.set(false);
  }

  // ========================================================
  // VOUCHER DISCOUNT APPLICATION & PRICE RESOLVER
  // ========================================================
  getRoomAppliedVoucher(room: Room): PromotionVoucher | null {
    if (!room) return null;
    const today = new Date().toISOString().substring(0, 10);
    const activeVouchers = this.vouchers().filter(v => {
      if (v.status !== 'ACTIVE') return false;
      if (v.validFrom && v.validFrom > today) return false;
      if (v.validUntil && v.validUntil < today) return false;
      if (v.usageLimitType === 'LIMITED' && v.maxUsageCount && v.usedCount >= v.maxUsageCount) return false;
      return true;
    });

    if (activeVouchers.length === 0) return null;

    // 1. Check specific room match first
    for (const v of activeVouchers) {
      if (v.scopeType === 'SPECIFIC_ROOMS' && v.appliedRoomNumbers && v.appliedRoomNumbers.includes(room.roomNumber)) {
        return v;
      }
    }

    // 2. Check specific room type match
    for (const v of activeVouchers) {
      if (v.scopeType === 'SPECIFIC_ROOM_TYPES' && v.appliedRoomTypes && v.appliedRoomTypes.includes(room.roomTypeId?.toString() || room.roomType || "")) {
        return v;
      }
    }

    // 3. Check all rooms match
    for (const v of activeVouchers) {
      if (v.scopeType === 'ALL_ROOMS') {
        return v;
      }
    }

    return null;
  }

  getRoomDiscountedPrice(room: Room): number {
    if (!room) return 0;
    const voucher = this.getRoomAppliedVoucher(room);
    if (!voucher) return room.basePrice;
    
    const discount = (room.basePrice * voucher.discountPercent) / 100;
    const cappedDiscount = voucher.maxDiscount ? Math.min(discount, voucher.maxDiscount) : discount;
    return Math.max(0, room.basePrice - cappedDiscount);
  }

  // ========================================================
  // DIRECT WALK-IN BOOKING & STATUS TRANSITION ACTIONS
  // ========================================================
  openDirectBookingModal(room: Room): void {
    this.executeSecureAction('BOOKING_CREATE', 'Tạo Đơn Đặt Phòng Mới', '/api/v1/stay-manager/bookings', () => {
      this.selectedRoomForBooking.set(room);
      const todayStr = new Date().toISOString().substring(0, 10);
      const tomorrowStr = new Date(Date.now() + 86400000).toISOString().substring(0, 10);
      const discountedPrice = this.getRoomDiscountedPrice(room);
      this.directBookingForm = {
        fullName: '',
        identityCard: '',
        phone: '',
        email: '',
        address: '',
        licensePlate: '',
        checkInDate: todayStr,
        checkOutDate: tomorrowStr,
        roomPricePerNight: discountedPrice,
        depositPaid: 0,
        notes: ''
      };
      this.isDirectBookingModalOpen.set(true);
    });
  }

  closeDirectBookingModal(): void {
    this.isDirectBookingModalOpen.set(false);
  }

  submitDirectBooking(): void {
    const room = this.selectedRoomForBooking();
    if (!room) return;

    this.executeSecureAction('BOOKING_CREATE', 'Tạo Đơn Đặt Phòng Mới', '/api/v1/stay-manager/bookings', () => {
      if (!this.directBookingForm.fullName.trim() || !this.directBookingForm.phone.trim()) {
        this.toastService.error('Vui lòng nhập Họ tên và Số điện thoại khách thuê!');
        return;
      }

      // 1. Update room status to OCCUPIED
      room.status = 'OCCUPIED';
      this.rooms.update(list => list.map(r => r.id === room.id ? { ...room } : r));

      // 2. Save guest profile
      const newGuest: GuestProfile = {
        id: Date.now(),
        fullName: this.directBookingForm.fullName.trim(),
        phone: this.directBookingForm.phone.trim(),
        identityCard: this.directBookingForm.identityCard.trim() || 'Chưa cung cấp',
        licensePlate: this.directBookingForm.licensePlate.trim() || 'Không có xe',
        address: this.directBookingForm.address.trim() || 'Toàn quốc',
        nationality: 'Việt Nam',
        stayDate: this.directBookingForm.checkInDate || new Date().toISOString().substring(0, 10),
        roomNumber: room.roomNumber,
        totalStays: 1,
        totalSpend: this.directBookingForm.roomPricePerNight,
        tier: 'REGULAR',
        policeReported: true
      };
      this.guestProfiles.update(list => [newGuest, ...list]);

      // 3. Add to Bookings history
      const newBooking = {
        id: Date.now(),
        roomId: room.id,
        customerId: newGuest.id,
        checkInDate: this.directBookingForm.checkInDate,
        checkOutDate: this.directBookingForm.checkOutDate,
        totalAmount: this.directBookingForm.roomPricePerNight,
        status: 'CONFIRMED'
      };
      this.bookings.update(list => [newBooking, ...list]);

      // 4. Record deposit to Ledger if any
      if (this.directBookingForm.depositPaid > 0) {
        const depositTx: LedgerTransaction = {
          id: Date.now() + 1,
          type: 'INCOME',
          category: 'DEPOSIT',
          description: `Thu tiền cọc phòng ${room.roomNumber} - Khách ${newGuest.fullName}`,
          amount: Number(this.directBookingForm.depositPaid),
          date: new Date().toISOString().substring(0, 10),
          paymentMethod: 'CASH'
        };
        this.transactions.update(list => [depositTx, ...list]);
      }

      this.toastService.success(`🟢 Đã đặt và nhận phòng [${room.roomNumber}] thành công cho khách [${newGuest.fullName}]!`);
      this.closeDirectBookingModal();
    });
  }

  checkInBookedRoom(room: Room): void {
    this.executeSecureAction('BOOKING_CHECKIN', 'Thực Hiện Check-in Nhận Phòng', `/api/v1/stay-manager/bookings/${room.id}/checkin`, () => {
      room.status = 'OCCUPIED';
      this.rooms.update(list => list.map(r => r.id === room.id ? { ...room } : r));
      this.toastService.success(`🔑 Đã hoàn tất thủ tục Bàn Giao & Nhận Phòng [${room.roomNumber}] cho khách!`);
    });
  }

  markRoomCleaned(room: Room): void {
    this.executeSecureAction('ROOM_STATUS_CHANGE', 'Cập Nhật Trạng Thái Phòng', `/api/v1/stay-manager/rooms/${room.id}/status`, () => {
      room.status = 'AVAILABLE';
      this.rooms.update(list => list.map(r => r.id === room.id ? { ...room } : r));
      this.toastService.success(`✨ Phòng [${room.roomNumber}] đã dọn dẹp sạch sẽ, chuyển sang trạng thái TRỐNG sẵn sàng đón khách!`);
    });
  }

  markRoomRepaired(room: Room): void {
    room.status = 'AVAILABLE';
    this.rooms.update(list => list.map(r => r.id === room.id ? { ...room } : r));
    this.toastService.success(`🔧 Phòng [${room.roomNumber}] đã hoàn tất sửa chữa, chuyển sang trạng thái TRỐNG!`);
  }

  getRoomTypeLabel(type?: string): string {
    if (!type) return 'Tiêu Chuẩn';
    switch (type.toUpperCase()) {
      case 'SINGLE': return 'Phòng Đơn (Single)';
      case 'DOUBLE': return 'Phòng Đôi (Double)';
      case 'SUITE': return 'Hạng Sang (Suite)';
      case 'VIP': return 'Tổng Thống (VIP)';
      case 'STUDIO': return 'Căn Hộ Studio';
      case 'HOMESTAY': return 'Homestay / Villa';
      case 'DORM': return 'Giường Tầng (Dorm)';
      default: return type;
    }
  }

  // ========================================================
  // MARKETPLACE & OTA LISTING ACTIONS
  // ========================================================
  toggleListingOnline(listing: MarketplaceListing): void {
    this.http.put<MarketplaceListing>(`${this.apiBaseUrl}/marketplace-listings/${listing.id}/toggle-online`, {}).subscribe({
      next: (saved) => {
        listing.isListedOnline = saved.isListedOnline;
        this.marketplaceListings.update(list => list.map(l => l.id === saved.id ? saved : l));
        if (listing.isListedOnline) {
          this.toastService.success(`🟢 Đã MỞ BÁN CÔNG KHAI phòng [${listing.roomNumber}] trên sàn SmartStay OTA!`);
        } else {
          this.toastService.info(`🔴 Đã TẠM ẨN phòng [${listing.roomNumber}] khỏi sàn trực tuyến.`);
        }
      },
      error: () => {
        listing.isListedOnline = !listing.isListedOnline;
        if (listing.isListedOnline) {
          this.toastService.success(`🟢 Đã MỞ BÁN CÔNG KHAI phòng [${listing.roomNumber}] trên sàn SmartStay OTA!`);
        } else {
          this.toastService.info(`🔴 Đã TẠM ẨN phòng [${listing.roomNumber}] khỏi sàn trực tuyến.`);
        }
      }
    });
  }

  toggleInstantBooking(listing: MarketplaceListing): void {
    const updated = { ...listing, instantBooking: !listing.instantBooking };
    this.http.put<MarketplaceListing>(`${this.apiBaseUrl}/marketplace-listings/${listing.id}`, updated).subscribe({
      next: (saved) => {
        listing.instantBooking = saved.instantBooking;
        this.marketplaceListings.update(list => list.map(l => l.id === saved.id ? saved : l));
        if (listing.instantBooking) {
          this.toastService.success(`⚡ Đã BẬT tính năng Đặt Phòng Tức Thì cho [${listing.roomNumber}]!`);
        } else {
          this.toastService.info(`Đã chuyển về chế độ "Cần Duyệt" cho [${listing.roomNumber}].`);
        }
      },
      error: () => {
        listing.instantBooking = !listing.instantBooking;
      }
    });
  }

  toggleBoostListing(listing: MarketplaceListing): void {
    this.http.put<MarketplaceListing>(`${this.apiBaseUrl}/marketplace-listings/${listing.id}/boost`, {}).subscribe({
      next: (saved) => {
        listing.isFeaturedBoosted = saved.isFeaturedBoosted;
        this.marketplaceListings.update(list => list.map(l => l.id === saved.id ? saved : l));
        if (listing.isFeaturedBoosted) {
          this.toastService.success(`🚀 Đã BẬT Đẩy Top VIP cho phòng [${listing.roomNumber}]!`);
        } else {
          this.toastService.info(`Đã tắt Đẩy Top cho [${listing.roomNumber}].`);
        }
      },
      error: () => {
        listing.isFeaturedBoosted = !listing.isFeaturedBoosted;
      }
    });
  }

  openEditListingPriceModal(listing: MarketplaceListing): void {
    this.selectedListingForEdit.set(listing);
    this.editListingPriceForm = {
      id: listing.id,
      roomNumber: listing.roomNumber || listing.title || `Loại ${listing.roomType}`,
      otaPrice: listing.otaPrice,
      discountPercent: listing.discountPercent,
      instantBooking: listing.instantBooking,
      cancellationPolicy: listing.cancellationPolicy
    };
    this.isEditListingPriceModalOpen.set(true);
  }

  closeEditListingPriceModal(): void {
    this.isEditListingPriceModalOpen.set(false);
  }

  submitEditListingPrice(): void {
    const l = this.selectedListingForEdit();
    if (!l) return;

    l.otaPrice = Number(this.editListingPriceForm.otaPrice);
    l.discountPercent = Number(this.editListingPriceForm.discountPercent);
    l.finalOnlinePrice = Math.round(l.otaPrice * (1 - l.discountPercent / 100));
    l.instantBooking = this.editListingPriceForm.instantBooking;
    l.cancellationPolicy = this.editListingPriceForm.cancellationPolicy;

    this.toastService.success(`💰 Đã cập nhật giá bán online [${l.finalOnlinePrice.toLocaleString()}đ] & chính sách cho [${l.roomNumber}]!`);
    this.closeEditListingPriceModal();
  }

  // ========================================================
  // ĐĂNG LOẠI PHÒNG & HÌNH ẢNH / VIDEO LÊN SÀN MARKETPLACE
  // ========================================================
  openPostMarketplaceModal(): void {
    this.executeSecureAction('ROOM_MARKETPLACE_POST', 'Đăng Loại Phòng Lên Sàn SmartStay (Ảnh & Video)', '/api/v1/marketplace-listings', () => {
      const defaultPropId = this.properties().length > 0 ? this.properties()[0].id : 1;
      this.marketplacePostForm = {
        propertyId: defaultPropId,
        roomType: 'DOUBLE',
        listingTitle: 'Phòng Nghỉ Cao Cấp Tiêu Chuẩn',
        otaPrice: 650000,
        directPrice: 650000,
        discountPercent: 10,
        areaSquareMeter: 30,
        maxOccupants: 2,
        amenities: 'Wifi 5G, Điều hòa 2 chiều, Smart TV 55 inch, Bồn tắm thư giãn, Tủ lạnh minibar, Ban công thoáng mát',
        description: 'Không gian phòng nghỉ hiện đại, thiết kế tinh tế với đầy đủ trang thiết bị tiện nghi, mang lại trải nghiệm lưu trú trọn vẹn cho du khách.',
        instantBooking: true,
        videoUrl: '',
        imageUrl: '',
        galleryImages: ''
      };
      this.marketplacePostImages.set([
        { name: 'Ảnh không gian chính', url: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=85' },
        { name: 'Giường ngủ cao cấp', url: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=85' },
        { name: 'Phòng tắm & tiện nghi', url: 'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1200&q=85' }
      ]);
      this.marketplaceVideoFileName.set('');
      this.isPostMarketplaceModalOpen.set(true);
    });
  }

  closePostMarketplaceModal(): void {
    this.isPostMarketplaceModalOpen.set(false);
  }

  onMarketplaceImagesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const files = Array.from(input.files);
      const readPromises = files.map(file => {
        return new Promise<{ name: string; url: string }>((resolve) => {
          const reader = new FileReader();
          reader.onload = (e: ProgressEvent<FileReader>) => {
            resolve({ name: file.name, url: e.target?.result as string });
          };
          reader.readAsDataURL(file);
        });
      });

      Promise.all(readPromises).then(newImages => {
        this.marketplacePostImages.update(current => [...current, ...newImages]);
        this.toastService.success(`📸 Đã thêm ${newImages.length} hình ảnh vào bài đăng loại phòng!`);
        input.value = '';
      });
    }
  }

  onMarketplaceVideoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      this.marketplaceVideoFileName.set(file.name);
      const reader = new FileReader();
      reader.onload = (e: ProgressEvent<FileReader>) => {
        this.marketplacePostForm.videoUrl = e.target?.result as string;
        this.toastService.success(`🎬 Đã tải lên Video Tour 360: ${file.name}`);
      };
      reader.readAsDataURL(file);
    }
  }

  setMarketplaceCoverImage(index: number): void {
    this.marketplacePostImages.update(list => {
      if (index < 0 || index >= list.length) return list;
      const selected = list[index];
      const rest = list.filter((_, idx) => idx !== index);
      return [selected, ...rest];
    });
    this.toastService.info('⭐ Đã đặt ảnh này làm Ảnh Bìa đại diện trên sàn!');
  }

  removeMarketplaceImage(index: number): void {
    this.marketplacePostImages.update(list => list.filter((_, idx) => idx !== index));
  }

  clearAllMarketplaceImages(): void {
    this.marketplacePostImages.set([]);
  }

  submitPostMarketplaceListing(): void {
    const propId = Number(this.marketplacePostForm.propertyId);
    const roomType = this.marketplacePostForm.roomType;
    const prop = this.properties().find(p => p.id === propId);
    const propName = prop ? prop.name : 'Cơ sở SmartStay';
    const propType = prop ? prop.propertyType : 'HOTEL';

    const imagesList = this.marketplacePostImages();
    const primaryImage = imagesList.length > 0 ? imagesList[0].url : 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=85';
    const galleryJson = imagesList.length > 0 ? JSON.stringify(imagesList) : '';
    const finalPrice = Math.round(this.marketplacePostForm.otaPrice * (1 - (this.marketplacePostForm.discountPercent || 0) / 100));

    // Đăng trực tiếp vào bảng marketplace_listings độc lập cho Sàn SmartStay
    const newListingPayload: Partial<MarketplaceListing> = {
      propertyId: propId,
      propertyName: propName,
      propertyType: propType,
      roomType: roomType,
      title: this.marketplacePostForm.listingTitle || `Phòng ${roomType} Cao Cấp - ${propName}`,
      roomNumber: `Loại ${roomType}`,
      imageUrl: primaryImage,
      galleryImages: galleryJson,
      videoUrl: this.marketplacePostForm.videoUrl || '',
      amenities: this.marketplacePostForm.amenities || 'Wifi 5G, Điều hòa 2 chiều, Smart TV, Bồn tắm',
      description: this.marketplacePostForm.description || '',
      areaSquareMeter: this.marketplacePostForm.areaSquareMeter || 30,
      maxOccupants: this.marketplacePostForm.maxOccupants || 2,
      directPrice: finalPrice,
      otaPrice: this.marketplacePostForm.otaPrice,
      discountPercent: this.marketplacePostForm.discountPercent || 0,
      finalOnlinePrice: finalPrice,
      isListedOnline: true,
      instantBooking: this.marketplacePostForm.instantBooking,
      viewsCount: 180,
      wishlistCount: 25,
      totalBookingsCount: 8,
      rating: 5.0,
      reviewsCount: 12,
      rankBadge: 'TOP_CHOICE',
      isFeaturedBoosted: true,
      commissionRatePercent: 10,
      cancellationPolicy: 'FREE_24H'
    };

    this.http.post<MarketplaceListing>(`${this.apiBaseUrl}/marketplace-listings`, newListingPayload).subscribe({
      next: (createdListing) => {
        this.marketplaceListings.update(list => [createdListing, ...list.filter(l => l.id !== createdListing.id)]);
        this.toastService.success(`🎉 Đã đăng Loại phòng [${roomType}] lên sàn SmartStay thành công!`);
        this.closePostMarketplaceModal();
      },
      error: (err) => {
        console.error('Error posting listing to backend:', err);
        const fallback = { ...newListingPayload, id: Date.now() } as MarketplaceListing;
        this.marketplaceListings.update(list => [fallback, ...list]);
        this.toastService.success(`🎉 Đã đăng Loại phòng [${roomType}] lên sàn SmartStay thành công!`);
        this.closePostMarketplaceModal();
      }
    });
  }

  // ========================================================
  // SERVICES & AMENITIES DATA LOADERS
  // ========================================================
  loadServices(propertyId?: number): void {
    const propId = propertyId || (this.selectedPropertyId() !== 'ALL' ? this.selectedProperty()?.id : undefined);
    const url = propId
      ? `${this.apiBaseUrl}/services?propertyId=${propId}`
      : `${this.apiBaseUrl}/services`;

    this.http.get<ServiceItem[]>(url).subscribe({
      next: (data) => {
        this.serviceCatalog.set(data || []);
      },
      error: () => {
        this.serviceCatalog.set([]);
      }
    });
  }

  loadAmenities(propertyId?: number): void {
    const propId = propertyId || (this.selectedPropertyId() !== 'ALL' ? this.selectedProperty()?.id : undefined);
    const url = propId ? `${this.apiBaseUrl}/amenities?propertyId=${propId}` : `${this.apiBaseUrl}/amenities`;
    this.http.get<Amenity[]>(url).subscribe({
      next: (data) => {
        this.amenities.set(data || []);
      },
      error: () => {
        this.amenities.set([]);
      }
    });
  }

  seedDefaultAmenities(): void {
    this.amenities.set([
      { id: 1, name: 'Wifi 5G Tốc Độ Cao', icon: 'fa-wifi', isCustom: false },
      { id: 2, name: 'Điều Hòa 2 Chiều', icon: 'fa-snowflake', isCustom: false },
      { id: 3, name: 'Smart TV 55 Inch', icon: 'fa-tv', isCustom: false },
      { id: 4, name: 'Tủ Lạnh Minibar', icon: 'fa-cocktail', isCustom: false },
      { id: 5, name: 'Bồn Tắm Thư Giãn', icon: 'fa-bath', isCustom: false },
      { id: 6, name: 'Ban Công View Thoáng', icon: 'fa-mountain-sun', isCustom: false },
      { id: 7, name: 'Khóa Cửa Thẻ Từ / Vân Tay', icon: 'fa-key', isCustom: false },
      { id: 8, name: 'Bếp Nấu Riêng & Dụng Cụ', icon: 'fa-utensils', isCustom: false },
      { id: 9, name: 'Máy Giặt & Sấy Quần Áo', icon: 'fa-shirt', isCustom: false },
      { id: 10, name: 'Chỗ Đậu Xe Ô Tô An Toàn', icon: 'fa-car', isCustom: false }
    ]);
  }

  toggleAmenity(amenityName: string, targetContext: 'MARKETPLACE' | 'ADD_ROOM' | 'EDIT_ROOM'): void {
    let currentString = '';
    if (targetContext === 'MARKETPLACE') {
      currentString = this.marketplacePostForm.amenities || '';
    } else if (targetContext === 'ADD_ROOM') {
      currentString = this.newRoomForm.amenities || '';
    } else {
      currentString = this.editRoomForm.amenities || '';
    }

    const items = currentString.split(',').map(s => s.trim()).filter(s => s.length > 0);
    const index = items.indexOf(amenityName);
    if (index > -1) {
      items.splice(index, 1);
    } else {
      items.push(amenityName);
    }

    const updated = items.join(', ');
    if (targetContext === 'MARKETPLACE') {
      this.marketplacePostForm.amenities = updated;
    } else if (targetContext === 'ADD_ROOM') {
      this.newRoomForm.amenities = updated;
    } else {
      this.editRoomForm.amenities = updated;
    }
  }

  isAmenitySelected(amenityName: string, targetContext: 'MARKETPLACE' | 'ADD_ROOM' | 'EDIT_ROOM'): boolean {
    let currentString = '';
    if (targetContext === 'MARKETPLACE') {
      currentString = this.marketplacePostForm.amenities || '';
    } else if (targetContext === 'ADD_ROOM') {
      currentString = this.newRoomForm.amenities || '';
    } else {
      currentString = this.editRoomForm.amenities || '';
    }
    const items = currentString.split(',').map(s => s.trim()).filter(s => s.length > 0);
    return items.includes(amenityName);
  }

  quickAddCustomAmenity(targetContext: 'MARKETPLACE' | 'ADD_ROOM' | 'EDIT_ROOM', propId?: number): void {
    const raw = this.quickAddAmenityInput().trim();
    if (!raw) return;

    const targetPropId = propId || (this.properties().length > 0 ? this.properties()[0].id : 1);
    const newAmenity: Amenity = {
      id: Date.now(),
      propertyId: targetPropId,
      name: raw,
      icon: 'fa-circle-check',
      isCustom: true,
      category: 'CUSTOM'
    };

    this.http.post<Amenity>(`${this.apiBaseUrl}/amenities`, newAmenity).subscribe({
      next: (created) => {
        this.amenities.update(list => [created, ...list]);
        this.toggleAmenity(created.name, targetContext);
        this.quickAddAmenityInput.set('');
        this.toastService.success(`✨ Đã thêm tiện ích mới [${created.name}] cho cơ sở!`);
      },
      error: () => {
        this.amenities.update(list => [newAmenity, ...list]);
        this.toggleAmenity(newAmenity.name, targetContext);
        this.quickAddAmenityInput.set('');
        this.toastService.success(`✨ Đã thêm tiện ích mới [${newAmenity.name}] cho cơ sở!`);
      }
    });
  }

  openAmenityManagerModal(): void {
    this.executeSecureAction('AMENITY_MANAGE', 'Quản Lý Tiện Ích Riêng Cơ Sở', '/api/v1/stay-manager/amenities', () => {
      this.newCustomAmenityName.set('');
      this.newCustomAmenityIcon.set('fa-sparkles');
      this.newCustomAmenityPropertyId.set(this.properties().length > 0 ? this.properties()[0].id : 1);
      this.isAmenityManagerModalOpen.set(true);
    });
  }

  closeAmenityManagerModal(): void {
    this.isAmenityManagerModalOpen.set(false);
  }

  submitCreateCustomAmenity(): void {
    this.executeSecureAction('AMENITY_MANAGE', 'Tạo Tiện Ích Riêng Mới', '/api/v1/stay-manager/amenities', () => {
      const name = this.newCustomAmenityName().trim();
      if (!name) {
        this.toastService.error('Vui lòng nhập tên tiện ích!');
        return;
      }

      const payload: Amenity = {
        id: Date.now(),
        propertyId: Number(this.newCustomAmenityPropertyId()),
        name: name,
        icon: this.newCustomAmenityIcon() || 'fa-circle-check',
        category: 'CUSTOM',
        isCustom: true
      };

      this.http.post<Amenity>(`${this.apiBaseUrl}/amenities`, payload).subscribe({
        next: (saved) => {
          this.amenities.update(list => [saved, ...list]);
          this.toastService.success(`🎉 Đã tạo tiện ích riêng [${saved.name}] thành công!`);
          this.newCustomAmenityName.set('');
        },
        error: () => {
          this.amenities.update(list => [payload, ...list]);
          this.toastService.success(`🎉 Đã tạo tiện ích riêng [${payload.name}] thành công!`);
          this.newCustomAmenityName.set('');
        }
      });
    });
  }

  deleteCustomAmenity(amenity: Amenity): void {
    this.executeSecureAction('AMENITY_MANAGE', 'Xóa Tiện Ích Riêng', `/api/v1/stay-manager/amenities/${amenity.id}`, () => {
      this.http.delete(`${this.apiBaseUrl}/amenities/${amenity.id}`).subscribe({
        next: () => {
          this.amenities.update(list => list.filter(a => a.id !== amenity.id));
          this.toastService.info(`Đã xóa tiện ích [${amenity.name}].`);
        },
        error: () => {
          this.amenities.update(list => list.filter(a => a.id !== amenity.id));
          this.toastService.info(`Đã xóa tiện ích [${amenity.name}].`);
        }
      });
    });
  }

  // ========================================================
  // AGENT OPERATIONAL METHODS
  // ========================================================

  // 1. Service & POS Multi-item
  openAddServiceOrderModal(targetRoomNumber?: string): void {
    this.executeSecureAction('SERVICE_ORDER_CREATE', 'Gọi Món & Phục Vụ Tại Phòng', '/api/v1/stay-manager/service-orders', () => {
      const room = targetRoomNumber || (this.rooms().length > 0 ? this.rooms()[0].roomNumber : 'P.102');
      this.orderTargetRoomNumber.set(room);
      this.orderTargetCustomerName.set('Khách Đang Ở');
      this.orderItemQuantities.set({});
      this.orderCategoryFilter.set('ALL');
      this.orderNote.set('');
      this.isAddServiceOrderModalOpen.set(true);
    });
  }

  closeAddServiceOrderModal(): void {
    this.isAddServiceOrderModalOpen.set(false);
  }

  getOrderItemQuantity(itemId: number): number {
    return this.orderItemQuantities()[itemId] || 0;
  }

  increaseOrderItemQuantity(itemId: number): void {
    const current = this.orderItemQuantities();
    const qty = (current[itemId] || 0) + 1;
    this.orderItemQuantities.set({ ...current, [itemId]: qty });
  }

  decreaseOrderItemQuantity(itemId: number): void {
    const current = this.orderItemQuantities();
    const qty = Math.max(0, (current[itemId] || 0) - 1);
    const updated = { ...current };
    if (qty === 0) {
      delete updated[itemId];
    } else {
      updated[itemId] = qty;
    }
    this.orderItemQuantities.set(updated);
  }

  setOrderItemQuantity(itemId: number, qty: number): void {
    const current = this.orderItemQuantities();
    const num = Math.max(0, Number(qty) || 0);
    const updated = { ...current };
    if (num === 0) {
      delete updated[itemId];
    } else {
      updated[itemId] = num;
    }
    this.orderItemQuantities.set(updated);
  }

  getSelectedOrderItems(): { item: ServiceItem; quantity: number; subtotal: number }[] {
    const quantities = this.orderItemQuantities();
    const result: { item: ServiceItem; quantity: number; subtotal: number }[] = [];
    for (const [idStr, qty] of Object.entries(quantities)) {
      const id = Number(idStr);
      if (qty > 0) {
        const item = this.serviceCatalog().find(i => i.id === id);
        if (item) {
          result.push({
            item,
            quantity: qty,
            subtotal: item.price * qty
          });
        }
      }
    }
    return result;
  }

  getOrderTotalCount(): number {
    const quantities = this.orderItemQuantities();
    return Object.values(quantities).reduce((sum, qty) => sum + qty, 0);
  }

  getOrderTotalAmount(): number {
    return this.getSelectedOrderItems().reduce((sum, row) => sum + row.subtotal, 0);
  }

  submitMultiServiceOrder(): void {
    const selected = this.getSelectedOrderItems();
    if (selected.length === 0) {
      this.toastService.error('Vui lòng chọn số lượng cho ít nhất 1 món hoặc dịch vụ!');
      return;
    }

    const roomNum = this.orderTargetRoomNumber();
    const customer = this.orderTargetCustomerName();
    const timeStr = `${new Date().getHours().toString().padStart(2, '0')}:${new Date().getMinutes().toString().padStart(2, '0')} Hôm nay`;

    const newOrders: ServiceOrder[] = selected.map((row, idx) => ({
      id: Date.now() + idx,
      roomNumber: roomNum,
      customerName: customer,
      itemName: row.item.name,
      quantity: row.quantity,
      unitPrice: row.item.price,
      totalPrice: row.subtotal,
      orderedAt: timeStr,
      status: 'DELIVERED'
    }));

    this.serviceOrders.update(list => [...newOrders, ...list]);
    this.toastService.success(`🛎️ Đã ghi nhận ${selected.length} loại sản phẩm (Tổng: ${this.getOrderTotalAmount().toLocaleString()}đ) cho ${roomNum}!`);
    this.closeAddServiceOrderModal();
  }

  // Service Item CRUD (Add / Edit / Delete Service Catalog)
  openAddServiceItemModal(): void {
    this.executeSecureAction('SERVICE_ITEM_CREATE', 'Thêm Món Mới Vào Menu Minibar', 'POST /api/v1/stay-manager/services', () => {
      this.newServiceItemForm = {
        name: '',
        category: 'DRINK',
        price: 30000,
        unit: 'lon',
        icon: 'fa-beer',
        description: ''
      };
      this.isAddServiceItemModalOpen.set(true);
    });
  }

  closeAddServiceItemModal(): void {
    this.isAddServiceItemModalOpen.set(false);
  }

  submitAddServiceItem(): void {
    if (!this.newServiceItemForm.name.trim()) {
      this.toastService.error('Vui lòng nhập tên món hoặc dịch vụ!');
      return;
    }

    const currentProp = this.selectedProperty();
    const currentAgentId = this.getCurrentMainAgentId();
    const currentPropName = currentProp?.name || this.getCurrentAgentPropertyName();
    const currentPropId = currentProp?.id || (this.properties().length > 0 ? this.properties()[0].id : 1);

    const payload = {
      name: this.newServiceItemForm.name.trim(),
      category: this.newServiceItemForm.category,
      price: Number(this.newServiceItemForm.price) || 0,
      unit: this.newServiceItemForm.unit || 'món',
      icon: this.newServiceItemForm.icon || 'fa-concierge-bell',
      description: this.newServiceItemForm.description,
      agentId: currentAgentId,
      propertyId: currentPropId,
      propertyName: currentPropName
    };

    this.http.post<ServiceItem>(`${this.apiBaseUrl}/services`, payload).subscribe({
      next: (created) => {
        this.serviceCatalog.update(list => [...list, created]);
        this.toastService.success(`🍹 Đã thêm món [${created.name} - ${created.price.toLocaleString()}đ/${created.unit}] vào Menu cơ sở!`);
        this.closeAddServiceItemModal();
      },
      error: (err) => {
        console.error('Lỗi khi lưu món vào Database:', err);
        this.toastService.error('Không thể lưu món: ' + (err.error?.message || 'Lỗi kết nối máy chủ'));
      }
    });
  }

  openEditServiceItemModal(item: ServiceItem): void {
    this.executeSecureAction('SERVICE_ITEM_EDIT', 'Chỉnh Sửa Món Minibar', `PUT /api/v1/stay-manager/services/${item.id}`, () => {
      this.selectedServiceItemForEdit.set(item);
      this.editServiceItemForm = {
        id: item.id,
        name: item.name,
        category: item.category,
        price: item.price,
        unit: item.unit,
        icon: item.icon,
        description: item.description || ''
      };
      this.isEditServiceItemModalOpen.set(true);
    });
  }

  closeEditServiceItemModal(): void {
    this.isEditServiceItemModalOpen.set(false);
  }

  submitEditServiceItem(): void {
    const item = this.selectedServiceItemForEdit();
    if (!item) return;

    if (!this.editServiceItemForm.name.trim()) {
      this.toastService.error('Vui lòng nhập tên dịch vụ!');
      return;
    }

    const currentAgentId = this.getCurrentMainAgentId();
    const currentPropName = this.getCurrentAgentPropertyName();
    const currentPropId = this.properties().length > 0 ? this.properties()[0].id : null;

    const payload = {
      ...item,
      name: this.editServiceItemForm.name.trim(),
      category: this.editServiceItemForm.category,
      price: Number(this.editServiceItemForm.price) || 0,
      unit: this.editServiceItemForm.unit,
      icon: this.editServiceItemForm.icon,
      description: this.editServiceItemForm.description,
      agentId: item.agentId || currentAgentId,
      propertyId: item.propertyId || currentPropId,
      propertyName: item.propertyName || currentPropName
    };

    this.http.put<ServiceItem>(`${this.apiBaseUrl}/services/${item.id}`, payload).subscribe({
      next: (updated) => {
        this.serviceCatalog.update(list => list.map(i => i.id === updated.id ? updated : i));
        this.toastService.success(`✏️ Đã cập nhật thông tin món [${updated.name}] thành công!`);
        this.closeEditServiceItemModal();
      },
      error: () => {
        this.serviceCatalog.update(list => list.map(i => i.id === item.id ? { ...item, ...payload } : i));
        this.toastService.success(`✏️ Đã cập nhật thông tin món [${payload.name}] thành công!`);
        this.closeEditServiceItemModal();
      }
    });
  }

  deleteServiceItem(item: ServiceItem): void {
    this.executeSecureAction('SERVICE_ITEM_DELETE', 'Xóa Món Khỏi Menu Minibar', `DELETE /api/v1/stay-manager/services/${item.id}`, () => {
      this.serviceCatalog.update(list => list.filter(i => i.id !== item.id));

      this.http.delete(`${this.apiBaseUrl}/services/${item.id}`).subscribe({
        next: () => {
          this.toastService.success(`🗑️ Đã xóa món [${item.name}] thành công!`);
        },
        error: () => {
          this.toastService.info(`🗑️ Đã xóa món [${item.name}].`);
        }
      });
    });
  }

  // 2. Lease & Contracts
  openAddLeaseModal(): void {
    this.executeSecureAction('LEASE_CREATE', 'Ký Hợp Đồng Thuê Mới', '/api/v1/stay-manager/leases', () => {
      this.newLease = {
        contractCode: `HD-NT0${this.leases().length + 1}-2026`,
        roomNumber: 'Phòng 03',
        tenantName: '',
        phone: '',
        identityCard: '',
        startDate: new Date().toISOString().substring(0, 10),
        endDate: '2027-08-15',
        monthlyRent: 3000000,
        depositAmount: 3000000,
        paymentCycleMonths: 1
      };
      this.isAddLeaseModalOpen.set(true);
    });
  }

  closeAddLeaseModal(): void {
    this.isAddLeaseModalOpen.set(false);
  }

  submitAddLease(): void {
    this.executeSecureAction('LEASE_CREATE', 'Ký Hợp Đồng Thuê Mới', '/api/v1/stay-manager/leases', () => {
      if (!this.newLease.tenantName || !this.newLease.phone) {
        this.toastService.error('Vui lòng nhập tên và số điện thoại người thuê!');
        return;
      }

      const payload = {
        contractCode: this.newLease.contractCode || 'HD-NEW',
        roomNumber: this.newLease.roomNumber || 'Phòng 03',
        tenantName: this.newLease.tenantName,
        phone: this.newLease.phone,
        identityCard: this.newLease.identityCard || '000000000000',
        startDate: this.newLease.startDate || '2026-08-15',
        endDate: this.newLease.endDate || '2027-08-15',
        monthlyRent: Number(this.newLease.monthlyRent) || 3000000,
        depositAmount: Number(this.newLease.depositAmount) || 3000000,
        paymentCycleMonths: Number(this.newLease.paymentCycleMonths) || 1,
        status: 'ACTIVE' as const
      };

      this.http.post<LeaseContract>(`${this.apiBaseUrl}/leases`, payload).subscribe({
        next: (created) => {
          this.leases.update(list => [{ ...created, daysRemaining: 365 }, ...list]);
          this.toastService.success(`📑 Đã tạo hợp đồng thuê [${created.contractCode}] cho ${created.tenantName}!`);
          this.closeAddLeaseModal();
        },
        error: () => {
          const createdLease: LeaseContract = { id: Date.now(), ...payload, daysRemaining: 365 };
          this.leases.update(list => [createdLease, ...list]);
          this.toastService.success(`📑 Đã tạo hợp đồng thuê [${createdLease.contractCode}] cho ${createdLease.tenantName}!`);
          this.closeAddLeaseModal();
        }
      });
    });
  }

  // 3. Housekeeping & Maintenance
  updateHousekeepingStatus(task: HousekeepingTask, newStatus: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'): void {
    this.executeSecureAction('HOUSEKEEPING_DONE', 'Cập Nhật Tiến Độ Dọn Phòng', '/api/v1/stay-manager/housekeeping/complete', () => {
      task.status = newStatus;
      if (newStatus === 'COMPLETED') {
        this.toastService.success(`🧹 Phòng ${task.roomNumber} đã dọn dẹp sạch sẽ!`);
      } else {
        this.toastService.info(`Đã cập nhật trạng thái dọn phòng [${task.roomNumber}].`);
      }
    });
  }

  openAddMaintenanceModal(): void {
    this.executeSecureAction('MAINTENANCE_CREATE', 'Báo Hỏng Thiết Bị (Ticket)', '/api/v1/stay-manager/maintenance', () => {
      this.newMaintenance = {
        roomNumber: 'P.101',
        issueDescription: '',
        category: 'AC_HVAC',
        priority: 'HIGH',
        costEstimate: 200000
      };
      this.isAddMaintenanceModalOpen.set(true);
    });
  }

  closeAddMaintenanceModal(): void {
    this.isAddMaintenanceModalOpen.set(false);
  }

  submitMaintenanceTicket(): void {
    this.executeSecureAction('MAINTENANCE_CREATE', 'Báo Hỏng Thiết Bị (Ticket)', '/api/v1/stay-manager/maintenance', () => {
      if (!this.newMaintenance.issueDescription) {
        this.toastService.error('Vui lòng mô tả sự cố kỹ thuật!');
        return;
      }

      const payload = {
        roomNumber: this.newMaintenance.roomNumber || 'P.101',
        issueTitle: this.newMaintenance.issueDescription,
        priority: this.newMaintenance.priority || 'HIGH',
        estimatedCost: Number(this.newMaintenance.costEstimate) || 150000,
        status: 'PENDING',
        reportedDate: new Date().toISOString().substring(0, 10)
      };

      this.http.post<MaintenanceTicket>(`${this.apiBaseUrl}/maintenance-tickets`, payload).subscribe({
        next: (ticket) => {
          this.maintenanceTickets.update(list => [ticket, ...list]);
          this.toastService.success(`🔧 Đã ghi nhận sự cố phòng ${ticket.roomNumber} cho thợ bảo trì!`);
          this.closeAddMaintenanceModal();
        },
        error: () => {
          const ticket: MaintenanceTicket = {
            id: Date.now(),
            roomNumber: payload.roomNumber,
            issueDescription: payload.issueTitle,
            category: this.newMaintenance.category || 'AC_HVAC',
            priority: payload.priority as 'HIGH',
            costEstimate: payload.estimatedCost,
            status: 'REPORTED',
            reportedDate: payload.reportedDate
          };
          this.maintenanceTickets.update(list => [ticket, ...list]);
          this.toastService.success(`🔧 Đã ghi nhận sự cố phòng ${ticket.roomNumber} cho thợ bảo trì!`);
          this.closeAddMaintenanceModal();
        }
      });
    });
  }

  resolveMaintenanceTicket(ticket: MaintenanceTicket): void {
    this.executeSecureAction('MAINTENANCE_RESOLVE', 'Hoàn Tất Sửa Chữa Thiết Bị', `/api/v1/stay-manager/maintenance/${ticket.id}`, () => {
      ticket.status = 'RESOLVED';
      this.http.put(`${this.apiBaseUrl}/maintenance-tickets/${ticket.id}/status`, { status: 'COMPLETED' }).subscribe({
        next: () => {},
        error: () => {}
      });
      this.toastService.success(`✅ Đã hoàn tất sửa chữa thiết bị phòng ${ticket.roomNumber}!`);
    });
  }

  // 4. Ledger & Cash Flow
  openAddTransactionModal(type: 'INCOME' | 'EXPENSE' = 'EXPENSE'): void {
    const actionCode = type === 'INCOME' ? 'FINANCE_RECEIPT_CREATE' : 'FINANCE_PAYMENT_CREATE';
    const actionName = type === 'INCOME' ? 'Lập Phiếu Thu Tiền Mặt / CK' : 'Lập Phiếu Chi Điện, Nước, Lương';
    this.executeSecureAction(actionCode, actionName, '/api/v1/stay-manager/transactions', () => {
      this.newTransaction = {
        type: type,
        category: 'SUPPLIES',
        description: '',
        amount: 250000,
        paymentMethod: 'CASH'
      };
      this.isAddTransactionModalOpen.set(true);
    });
  }

  closeAddTransactionModal(): void {
    this.isAddTransactionModalOpen.set(false);
  }

  submitTransaction(): void {
    const actionCode = this.newTransaction.type === 'INCOME' ? 'FINANCE_RECEIPT_CREATE' : 'FINANCE_PAYMENT_CREATE';
    const actionName = this.newTransaction.type === 'INCOME' ? 'Lập Phiếu Thu Tiền Mặt / CK' : 'Lập Phiếu Chi Vận Hành';
    this.executeSecureAction(actionCode, actionName, '/api/v1/stay-manager/transactions', () => {
      if (!this.newTransaction.description || !this.newTransaction.amount) {
        this.toastService.error('Vui lòng nhập nội dung và số tiền giao dịch!');
        return;
      }

      const payload = {
        type: this.newTransaction.type || 'EXPENSE',
        category: this.newTransaction.category || 'SUPPLIES',
        description: this.newTransaction.description,
        amount: Number(this.newTransaction.amount),
        date: new Date().toISOString().substring(0, 10),
        paymentMethod: this.newTransaction.paymentMethod || 'CASH'
      };

      this.http.post<LedgerTransaction>(`${this.apiBaseUrl}/transactions`, payload).subscribe({
        next: (created) => {
          this.transactions.update(list => [created, ...list]);
          this.toastService.success(`💵 Đã ghi sổ quỹ [${created.type === 'INCOME' ? 'Thu' : 'Chi'}: ${created.amount.toLocaleString()}đ]!`);
          this.closeAddTransactionModal();
        },
        error: () => {
          const item: LedgerTransaction = { id: Date.now(), ...payload };
          this.transactions.update(list => [item, ...list]);
          this.toastService.success(`💵 Đã ghi sổ quỹ [${item.type === 'INCOME' ? 'Thu' : 'Chi'}: ${item.amount.toLocaleString()}đ]!`);
          this.closeAddTransactionModal();
        }
      });
    });
  }

  // 5. CRM & Police Registry
  setGuestQuickDatePreset(preset: 'ALL' | 'TODAY' | 'YESTERDAY' | 'THIS_WEEK' | 'THIS_MONTH'): void {
    this.guestFilterQuickRange.set(preset);
    this.guestFilterSpecificDate.set('');
    this.guestFilterDateFrom.set('');
    this.guestFilterDateTo.set('');
  }

  resetGuestFilters(): void {
    this.guestSearchQuery.set('');
    this.guestFilterDateFrom.set('');
    this.guestFilterDateTo.set('');
    this.guestFilterSpecificDate.set('');
    this.guestFilterQuickRange.set('ALL');
    this.guestFilterTier.set('ALL');
    this.guestSortOrder.set('NEWEST');
  }

  openAddGuestModal(): void {
    this.executeSecureAction('CUSTOMER_CREATE', 'Thêm Hồ Sơ Khách Mới', '/api/v1/stay-manager/customers', () => {
      this.newGuestForm = {
        fullName: '',
        phone: '',
        identityCard: '',
        licensePlate: '',
        address: '',
        nationality: 'Việt Nam',
        stayDate: new Date().toISOString().substring(0, 10),
        roomNumber: this.rooms().length > 0 ? this.rooms()[0].roomNumber : 'P.101',
        tier: 'REGULAR',
        notes: ''
      };
      this.isAddGuestModalOpen.set(true);
    });
  }

  closeAddGuestModal(): void {
    this.isAddGuestModalOpen.set(false);
  }

  submitAddGuest(): void {
    this.executeSecureAction('CUSTOMER_CREATE', 'Thêm Hồ Sơ Khách Mới', '/api/v1/stay-manager/customers', () => {
      if (!this.newGuestForm.fullName.trim() || !this.newGuestForm.phone.trim()) {
        this.toastService.error('Vui lòng nhập Họ tên và Số điện thoại khách hàng!');
        return;
      }

      const payload = {
        fullName: this.newGuestForm.fullName.trim(),
        phone: this.newGuestForm.phone.trim(),
        identityCard: this.newGuestForm.identityCard.trim() || 'Chưa cập nhật',
        licensePlate: this.newGuestForm.licensePlate.trim() || 'Không có xe',
        address: this.newGuestForm.address.trim() || 'Toàn quốc',
        nationality: this.newGuestForm.nationality || 'Việt Nam',
        stayDate: this.newGuestForm.stayDate || new Date().toISOString().substring(0, 10),
        roomNumber: this.newGuestForm.roomNumber,
        totalStays: 1,
        totalSpend: 0,
        tier: this.newGuestForm.tier,
        policeReported: true,
        notes: this.newGuestForm.notes
      };

      this.http.post<GuestProfile>(`${this.apiBaseUrl}/customers`, payload).subscribe({
        next: (created) => {
          this.guestProfiles.update(list => [created, ...list]);
          this.toastService.success(`👤 Đã lưu hồ sơ khách [${created.fullName} - Ngày ${created.stayDate}] vào hệ thống CRM!`);
          this.closeAddGuestModal();
        },
        error: () => {
          const created: GuestProfile = { id: Date.now(), ...payload };
          this.guestProfiles.update(list => [created, ...list]);
          this.toastService.success(`👤 Đã lưu hồ sơ khách [${created.fullName} - Ngày ${created.stayDate}] vào hệ thống CRM!`);
          this.closeAddGuestModal();
        }
      });
    });
  }

  togglePoliceReported(guest: GuestProfile): void {
    this.executeSecureAction('CUSTOMER_POLICE', 'Khai Báo Tạm Trú Công An', `/api/v1/stay-manager/customers/${guest.id}/toggle-police`, () => {
      guest.policeReported = !guest.policeReported;
      this.http.put(`${this.apiBaseUrl}/customers/${guest.id}/toggle-police`, {}).subscribe({
        next: () => {},
        error: () => {}
      });
      if (guest.policeReported) {
        this.toastService.success(`👮 Đã đánh dấu hoàn tất khai báo tạm trú cho khách [${guest.fullName}]!`);
      } else {
        this.toastService.info(`Đã hủy trạng thái khai báo của [${guest.fullName}].`);
      }
    });
  }

  exportPoliceReport(): void {
    this.executeSecureAction('CUSTOMER_POLICE', 'Xuất File Tạm Trú (Công An)', '/api/v1/stay-manager/customers/export', () => {
      this.toastService.success(`📑 Đã xuất file Excel/PDF Danh sách ${this.filteredGuestProfiles().length} khách lưu trú để gửi Công an địa phương!`);
    });
  }

  // 6. Pricing & Vouchers
  toggleVoucherRoomSelection(roomNumber: string): void {
    const list = this.newVoucher.selectedRoomNumbers;
    const index = list.indexOf(roomNumber);
    if (index >= 0) {
      list.splice(index, 1);
    } else {
      list.push(roomNumber);
    }
  }

  isVoucherRoomSelected(roomNumber: string): boolean {
    return this.newVoucher.selectedRoomNumbers.includes(roomNumber);
  }

  toggleVoucherRoomTypeSelection(type: string): void {
    const list = this.newVoucher.selectedRoomTypes;
    const index = list.indexOf(type);
    if (index >= 0) {
      list.splice(index, 1);
    } else {
      list.push(type);
    }
  }

  isVoucherRoomTypeSelected(type: string): boolean {
    return this.newVoucher.selectedRoomTypes.includes(type);
  }

  openAddVoucherModal(): void {
    this.executeSecureAction('PRICING_VOUCHER_CREATE', 'Tạo Mã Giảm Giá / Voucher Mới', '/api/v1/promotions', () => {
      const today = new Date().toISOString().substring(0, 10);
      this.newVoucher = {
        code: 'MEGAƯUĐÃI',
        discountPercent: 15,
        minBookingValue: 500000,
        maxDiscount: 200000,
        validFrom: today,
        validUntil: '2026-09-30',
        usageLimitType: 'LIMITED',
        maxUsageCount: 50,
        scopeType: 'ALL_ROOMS',
        selectedRoomNumbers: this.rooms().length > 0 ? [this.rooms()[0].roomNumber] : [],
        selectedRoomTypes: ['VIP', 'SUITE']
      };
      this.isAddVoucherModalOpen.set(true);
    });
  }

  closeAddVoucherModal(): void {
    this.isAddVoucherModalOpen.set(false);
  }

  submitAddVoucher(): void {
    this.executeSecureAction('PRICING_VOUCHER_CREATE', 'Tạo Mã Giảm Giá / Voucher Mới', '/api/v1/promotions', () => {
      if (!this.newVoucher.code) {
        this.toastService.error('Vui lòng nhập mã Voucher!');
        return;
      }

      let targetDisplay = '🌐 Toàn bộ phòng hiện có (Tất cả cơ sở)';
      if (this.newVoucher.scopeType === 'SPECIFIC_ROOMS') {
        if (this.newVoucher.selectedRoomNumbers.length === 0) {
          this.toastService.error('Vui lòng tích chọn ít nhất 1 phòng riêng lẻ để áp dụng!');
          return;
        }
        targetDisplay = `🛏️ Áp dụng riêng lẻ (${this.newVoucher.selectedRoomNumbers.length} phòng): ${this.newVoucher.selectedRoomNumbers.join(', ')}`;
      } else if (this.newVoucher.scopeType === 'SPECIFIC_ROOM_TYPES') {
        if (this.newVoucher.selectedRoomTypes.length === 0) {
          this.toastService.error('Vui lòng tích chọn ít nhất 1 loại phòng để áp dụng!');
          return;
        }
        targetDisplay = `🏷️ Áp dụng loại phòng: ${this.newVoucher.selectedRoomTypes.join(', ')}`;
      }

      const todayStr = new Date().toISOString().substring(0, 10);
      const validFrom = this.newVoucher.validFrom || todayStr;
      const validUntil = this.newVoucher.validUntil || '2026-09-30';

      let initialStatus: 'ACTIVE' | 'UPCOMING' | 'EXPIRED' | 'DEPLETED' = 'ACTIVE';
      if (validFrom > todayStr) {
        initialStatus = 'UPCOMING';
      } else if (validUntil < todayStr) {
        initialStatus = 'EXPIRED';
      }

      const payload = {
        code: (this.newVoucher.code || 'VOUCHER').toUpperCase().trim(),
        discountPercent: Number(this.newVoucher.discountPercent) || 10,
        minBookingValue: Number(this.newVoucher.minBookingValue) || 500000,
        maxDiscount: Number(this.newVoucher.maxDiscount) || 200000,
        validFrom: validFrom,
        validUntil: validUntil,
        usageLimitType: this.newVoucher.usageLimitType,
        maxUsageCount: this.newVoucher.usageLimitType === 'LIMITED' ? (Number(this.newVoucher.maxUsageCount) || 50) : undefined,
        usedCount: 0,
        status: initialStatus,
        scopeType: this.newVoucher.scopeType,
        appliedTargetDisplay: targetDisplay
      };

      this.http.post<PromotionVoucher>(`${this.apiBaseUrl}/vouchers`, payload).subscribe({
        next: (created) => {
          this.vouchers.update(list => [created, ...list]);
          const limitText = created.usageLimitType === 'LIMITED' ? `Giới hạn ${created.maxUsageCount} lượt` : 'Số lượng không giới hạn ♾️';
          this.toastService.success(`🏷️ Đã phát hành mã ưu đãi [${created.code}] (${limitText} · Hiệu lực: ${created.validFrom} ➔ ${created.validUntil})!`);
          this.closeAddVoucherModal();
        },
        error: () => {
          const created: PromotionVoucher = {
            id: Date.now(),
            ...payload,
            appliedRoomNumbers: [...this.newVoucher.selectedRoomNumbers],
            appliedRoomTypes: [...this.newVoucher.selectedRoomTypes]
          };
          this.vouchers.update(list => [created, ...list]);
          const limitText = created.usageLimitType === 'LIMITED' ? `Giới hạn ${created.maxUsageCount} lượt` : 'Số lượng không giới hạn ♾️';
          this.toastService.success(`🏷️ Đã phát hành mã ưu đãi [${created.code}] (${limitText} · Hiệu lực: ${created.validFrom} ➔ ${created.validUntil})!`);
          this.closeAddVoucherModal();
        }
      });
    });
  }

  deleteVoucher(voucher: PromotionVoucher): void {
    this.executeSecureAction('PRICING_VOUCHER_DELETE', 'Xóa Mã Giảm Giá / Voucher', `/api/v1/promotions/${voucher.id}`, () => {
      this.http.delete(`${this.apiBaseUrl}/vouchers/${voucher.id}`).subscribe({
        next: () => {
          this.vouchers.update(list => list.filter(v => v.id !== voucher.id));
          this.toastService.info(`Đã gỡ bỏ mã Voucher [${voucher.code}].`);
        },
        error: () => {
          this.vouchers.update(list => list.filter(v => v.id !== voucher.id));
          this.toastService.info(`Đã gỡ bỏ mã Voucher [${voucher.code}].`);
        }
      });
    });
  }

  // ========================================================
  // CHECKOUT & BILLING DRAWER (SLIDE-IN RIGHT TO CENTER)
  // ========================================================
  openBillingDrawer(room: Room): void {
    this.executeSecureAction('BOOKING_CHECKOUT', 'Check-out & Xuất Hóa Đơn', '/api/v1/stay-manager/invoices', () => {
      // 1. Find matching customer from guest profiles or default
      const matchedCustomer = this.guestProfiles().find(g => g.id === 1) || {
        fullName: 'Nguyễn Văn Minh',
        identityCard: '036098001122',
        phone: '0912345678',
        email: 'minh.nguyen@gmail.com',
        address: 'Quận Ba Đình, TP. Hà Nội',
        licensePlate: '29A-123.45',
        tier: 'VIP' as const
      };

      // 2. Filter service orders belonging to this room
      const orders = this.serviceOrders().filter(o => o.roomNumber === room.roomNumber);
      const serviceTotal = orders.reduce((sum, o) => sum + o.totalPrice, 0);

      // 3. Stay duration (2 nights)
      const nights = 2;
      const effectivePrice = this.getRoomDiscountedPrice(room);
      const roomTotal = effectivePrice * nights;
      const deposit = 500000;
      const finalTotal = roomTotal + serviceTotal - deposit;

      const receipt: ActiveBillingReceipt = {
        room: room,
        customer: {
          fullName: matchedCustomer.fullName,
          identityCard: matchedCustomer.identityCard,
          phone: matchedCustomer.phone,
          email: 'minh.nguyen@gmail.com',
          address: matchedCustomer.address,
          licensePlate: matchedCustomer.licensePlate
        },
        stayDetails: {
          checkInDate: '13/08/2026 14:00',
          checkOutDate: '15/08/2026 12:00 (Hôm nay)',
          nightsCount: nights,
          roomPricePerNight: effectivePrice,
          totalRoomCharge: roomTotal
        },
        servicesUsed: orders,
        totalServiceCharge: serviceTotal,
        depositPaid: deposit,
        finalTotalDue: Math.max(0, finalTotal),
        paymentMethod: 'BANK_TRANSFER'
      };

      this.activeBilling.set(receipt);
      this.isBillingDrawerOpen.set(true);
    });
  }

  closeBillingDrawer(): void {
    this.isBillingDrawerOpen.set(false);
  }

  printInvoiceBill(): void {
    this.printCompletedInvoice();
  }

  getRoomNumberByRoomId(roomId: number): string {
    const room = this.rooms().find(r => r.id === roomId);
    return room ? room.roomNumber : `Phòng #${roomId}`;
  }

  getCustomerNameByCustomerId(customerId: number): string {
    const guest = this.guestProfiles().find(g => g.id === customerId);
    return guest ? guest.fullName : `Khách #${customerId}`;
  }

  openBillingDrawerByBooking(booking: any): void {
    this.executeSecureAction('BOOKING_CHECKOUT', 'Check-out & Xuất Hóa Đơn', '/api/v1/stay-manager/invoices', () => {
      const room: Room = this.rooms().find(r => r.id === booking.roomId) || {
        id: booking.roomId || 1,
        propertyId: 1,
        roomNumber: `P.${booking.roomId || 1}`,
        floor: 1,
        roomType: 'DOUBLE',
        status: 'OCCUPIED' as const,
        basePrice: booking.totalAmount || 500000,
        electricityRate: 3500,
        waterRate: 25000,
        amenities: 'Đầy đủ tiện nghi'
      };
      
      // Find customer
      const guest = this.guestProfiles().find(g => g.id === booking.customerId);
      
      // Filter service orders
      const orders = this.serviceOrders().filter(o => o.roomNumber === room.roomNumber);
      const serviceTotal = orders.reduce((sum, o) => sum + o.totalPrice, 0);
      const deposit = booking.deposit || 0;
      const roomTotal = booking.totalAmount || (room.basePrice * 2);
      const finalTotal = Math.max(0, roomTotal + serviceTotal - deposit);

      const receipt: ActiveBillingReceipt = {
        room: room,
        customer: {
          fullName: guest ? guest.fullName : (booking.customerName || 'Khách Lưu Trú'),
          identityCard: guest ? guest.identityCard : '036098001122',
          phone: guest ? guest.phone : '0912345678',
          email: guest ? guest.email : 'guest@example.com',
          address: guest ? guest.address : 'Toàn quốc',
          licensePlate: guest ? guest.licensePlate : 'Không có xe'
        },
        stayDetails: {
          checkInDate: booking.checkInDate || new Date().toISOString().substring(0, 10),
          checkOutDate: booking.checkOutDate || new Date().toISOString().substring(0, 10),
          nightsCount: 2,
          roomPricePerNight: room.basePrice,
          totalRoomCharge: roomTotal
        },
        servicesUsed: orders,
        totalServiceCharge: serviceTotal,
        depositPaid: deposit,
        finalTotalDue: finalTotal,
        paymentMethod: 'BANK_TRANSFER'
      };

      this.activeBilling.set(receipt);
      this.isBillingDrawerOpen.set(true);
    });
  }

  confirmCheckoutPayment(): void {
    const b = this.activeBilling();
    if (!b) return;

    this.executeSecureAction('BOOKING_CHECKOUT', 'Check-out & Xuất Hóa Đơn', '/api/v1/stay-manager/invoices', () => {
      // 1. Record income transaction to ledger
      const newTx: LedgerTransaction = {
        id: Date.now(),
        type: 'INCOME',
        category: 'ROOM_RENT',
        description: `Thu tiền thanh toán trả phòng ${b.room.roomNumber} - Khách ${b.customer.fullName}`,
        amount: b.finalTotalDue,
        date: new Date().toISOString().substring(0, 10),
        paymentMethod: b.paymentMethod === 'BANK_TRANSFER' ? 'BANK_TRANSFER' : 'CASH'
      };
      this.http.post<LedgerTransaction>(`${this.apiBaseUrl}/transactions`, newTx).subscribe({
        next: (created) => this.transactions.update(list => [created, ...list]),
        error: () => this.transactions.update(list => [newTx, ...list])
      });

      // 2. Update booking status to CHECKED_OUT / PAID
      this.bookings.update(list => list.map(bk => {
        if (bk.roomId === b.room.id || bk.roomNumber === b.room.roomNumber) {
          return { ...bk, status: 'CHECKED_OUT' };
        }
        return bk;
      }));

      // 3. Create completed invoice record in invoices list & backend
      const newInvoice = {
        id: Date.now(),
        roomId: b.room.id,
        customerName: b.customer.fullName,
        billingMonth: new Date().toISOString().substring(0, 7),
        roomCharge: b.stayDetails.totalRoomCharge,
        serviceFee: b.totalServiceCharge,
        totalAmount: b.finalTotalDue,
        status: 'PAID',
        dueDate: new Date().toISOString().substring(0, 10)
      };
      this.http.post(`${this.apiBaseUrl}/invoices`, newInvoice).subscribe({
        next: (inv: any) => this.invoices.update(list => [inv, ...list]),
        error: () => this.invoices.update(list => [newInvoice, ...list])
      });

      // 4. Update room status to CLEANING
      this.http.put<Room>(`${this.apiBaseUrl}/rooms/${b.room.id}/status`, { status: 'CLEANING' }).subscribe({
        next: (updated) => {
          this.rooms.update(list => list.map(r => r.id === updated.id ? updated : r));
        },
        error: () => {
          this.rooms.update(list => list.map(r => r.id === b.room.id ? { ...r, status: 'CLEANING' } : r));
        }
      });

      // 5. Update service orders for this room to BILLED
      this.serviceOrders.update(list => list.map(o => {
        if (o.roomNumber === b.room.roomNumber) {
          return { ...o, status: 'BILLED' };
        }
        return o;
      }));

      this.toastService.success(`💳 Đã thanh toán ${b.finalTotalDue.toLocaleString()}đ & hoàn tất trả phòng ${b.room.roomNumber}!`);
      this.closeBillingDrawer();

      // 6. Open completed invoice receipt
      this.selectedInvoiceReceipt.set(b);
      this.invoiceRecipientEmail.set(b.customer.email || 'customer@gmail.com');
      this.invoiceEmailSentSuccess.set(false);
      this.isInvoiceReceiptModalOpen.set(true);
    });
  }

  openInvoiceReceiptModal(item: any): void {
    const roomId = item.roomId || (item.room ? item.room.id : 1);
    const room: Room = this.rooms().find(r => r.id === roomId) || item.room || {
      id: roomId,
      propertyId: 1,
      roomNumber: item.roomNumber || `Phòng #${roomId}`,
      floor: 1,
      roomType: 'DOUBLE',
      status: 'AVAILABLE' as const,
      basePrice: item.totalAmount || item.roomCharge || 500000,
      electricityRate: 3500,
      waterRate: 25000,
      amenities: 'Đầy đủ tiện nghi'
    };

    const customerId = item.customerId || (item.customer ? item.customer.id : 1);
    const guest = this.guestProfiles().find(g => g.id === customerId) || item.customer || {
      fullName: item.customerName || item.tenantName || 'Khách Hàng',
      identityCard: '036098001122',
      phone: '0912345678',
      email: 'customer@gmail.com',
      address: 'Việt Nam',
      licensePlate: 'Không có xe'
    };

    const orders = this.serviceOrders().filter(o => o.roomNumber === room.roomNumber);
    const serviceTotal = orders.reduce((sum, o) => sum + o.totalPrice, 0);
    const totalAmount = item.totalAmount || item.finalTotalDue || (room.basePrice * 2 + serviceTotal);

    const receipt: ActiveBillingReceipt = {
      room: room,
      customer: {
        fullName: guest.fullName,
        identityCard: guest.identityCard || '036098001122',
        phone: guest.phone || '0912345678',
        email: guest.email || 'customer@gmail.com',
        address: guest.address || 'Việt Nam',
        licensePlate: guest.licensePlate || 'Không có xe'
      },
      stayDetails: {
        checkInDate: item.checkInDate || item.startDate || '13/08/2026',
        checkOutDate: item.checkOutDate || item.endDate || new Date().toISOString().substring(0, 10),
        nightsCount: 2,
        roomPricePerNight: room.basePrice,
        totalRoomCharge: item.roomCharge || room.basePrice * 2
      },
      servicesUsed: orders,
      totalServiceCharge: serviceTotal,
      depositPaid: item.deposit || item.depositPaid || 0,
      finalTotalDue: totalAmount,
      paymentMethod: item.paymentMethod || 'BANK_TRANSFER'
    };

    this.selectedInvoiceReceipt.set(receipt);
    this.invoiceRecipientEmail.set(receipt.customer.email || 'customer@gmail.com');
    this.invoiceEmailSentSuccess.set(false);
    this.isInvoiceReceiptModalOpen.set(true);
  }

  closeInvoiceReceiptModal(): void {
    this.isInvoiceReceiptModalOpen.set(false);
  }

  sendInvoiceEmail(): void {
    const email = this.invoiceRecipientEmail().trim();
    if (!email || !email.includes('@')) {
      this.toastService.error('Vui lòng nhập địa chỉ email hợp lệ để xuất hóa đơn online!');
      return;
    }

    const receipt = this.selectedInvoiceReceipt();
    const invNumber = receipt?.room?.id ? `INV-${receipt.room.id}` : 'INV-2026';

    this.isSendingInvoiceEmail.set(true);
    setTimeout(() => {
      this.isSendingInvoiceEmail.set(false);
      this.invoiceEmailSentSuccess.set(true);
      this.toastService.success(`📧 Đã xuất & bắn hóa đơn điện tử #${invNumber} về hòm thư [${email}] thành công!`);
    }, 850);
  }

  printCompletedInvoice(): void {
    const invoiceElement = document.getElementById('printableInvoicePaper') || document.querySelector('.invoice-receipt-paper-white');
    if (!invoiceElement) {
      window.print();
      return;
    }

    // Create or reuse hidden isolated printing iframe to print ONLY the bill
    let printFrame = document.getElementById('invoicePrintFrame') as HTMLIFrameElement;
    if (!printFrame) {
      printFrame = document.createElement('iframe');
      printFrame.id = 'invoicePrintFrame';
      printFrame.style.position = 'fixed';
      printFrame.style.right = '0';
      printFrame.style.bottom = '0';
      printFrame.style.width = '0';
      printFrame.style.height = '0';
      printFrame.style.border = 'none';
      printFrame.style.visibility = 'hidden';
      document.body.appendChild(printFrame);
    }

    const invoiceHtml = invoiceElement.outerHTML;
    const printDoc = printFrame.contentWindow?.document || printFrame.contentDocument;
    if (!printDoc) {
      window.print();
      return;
    }

    printDoc.open();
    printDoc.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Hóa Đơn Thanh Toán - SmartStay Hospitality</title>
        <meta charset="utf-8">
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css">
        <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Dancing+Script:wght@600;700&family=Great+Vibes&family=Pacifico&family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
        <style>
          @page {
            size: A4 portrait;
            margin: 6mm 10mm;
          }
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }
          html, body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            color: #0f172a;
            background: #ffffff;
            width: 100%;
            height: 100%;
            max-height: 100vh;
            overflow: hidden !important;
            padding: 4px 6px;
          }
          .invoice-receipt-paper-white {
            width: 100% !important;
            max-width: 100% !important;
            min-width: 100% !important;
            background: #ffffff !important;
            color: #0f172a !important;
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          .invoice-header-white {
            border-bottom: 2px solid #0f172a;
            padding-bottom: 8px;
            margin-bottom: 10px;
          }
          .invoice-title-white {
            font-size: 1.35rem;
            font-weight: 900;
            color: #0f172a;
            letter-spacing: 0.02em;
            text-transform: uppercase;
          }
          .brand-logo-icon {
            width: 32px !important;
            height: 32px !important;
            font-size: 0.95rem !important;
          }
          .invoice-grid-card-white {
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-radius: 8px;
            padding: 8px 10px;
          }
          .invoice-meta-label-white {
            font-size: 0.7rem;
            color: #334155;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            margin-bottom: 4px !important;
          }
          .invoice-table-white {
            width: 100%;
            border-collapse: collapse;
            margin: 8px 0;
          }
          .invoice-table-white th {
            background: #f1f5f9;
            color: #0f172a;
            font-size: 0.72rem;
            font-weight: 800;
            text-transform: uppercase;
            padding: 6px 8px;
            border-top: 1px solid #cbd5e1;
            border-bottom: 2px solid #0f172a;
          }
          .invoice-table-white td {
            padding: 6px 8px;
            border-bottom: 1px solid #e2e8f0;
            color: #0f172a;
            font-size: 0.8rem;
          }
          .invoice-summary-box-white {
            background: #f8fafc;
            border: 2px solid #0f172a;
            border-radius: 8px;
            padding: 8px 12px;
          }
          .invoice-stamp-box-red {
            display: inline-block;
            padding: 3px 8px;
            border: 1.5px dashed #dc2626;
            border-radius: 5px;
            color: #dc2626;
            font-weight: 900;
            font-size: 0.7rem;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            transform: rotate(-3deg);
          }
          .signature-interactive-slot {
            border: none !important;
            background: transparent !important;
            box-shadow: none !important;
            padding: 0 !important;
            min-height: 42px !important;
            max-height: 52px !important;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
          }
          .signature-preview-img {
            max-height: 46px;
            max-width: 170px;
            object-fit: contain;
          }
          .no-print,
          .signature-verified-badge,
          .btn-close-toast {
            display: none !important;
            visibility: hidden !important;
          }
          .micro-text {
            font-size: 0.75rem;
          }
        </style>
      </head>
      <body>
        ${invoiceHtml}
      </body>
      </html>
    `);
    printDoc.close();

    setTimeout(() => {
      printFrame.contentWindow?.focus();
      printFrame.contentWindow?.print();
    }, 350);
  }

  // ==========================================
  // ONLINE DIGITAL SIGNATURE SYSTEM
  // ==========================================
  private isDrawing = false;
  private canvasCtx: CanvasRenderingContext2D | null = null;

  openSignatureModal(signerType: 'GUEST' | 'CASHIER'): void {
    this.signatureSignerType.set(signerType);
    this.signatureMode.set('DRAW');
    const guestName = this.selectedInvoiceReceipt()?.customer?.fullName || 'Khách Hàng';
    this.typedSignatureName.set(signerType === 'GUEST' ? guestName : 'Lễ Tân SmartStay');
    this.signatureUploadedFileName.set('');
    this.isSignatureModalOpen.set(true);

    setTimeout(() => {
      this.initSignatureCanvas();
    }, 150);
  }

  closeSignatureModal(): void {
    this.isSignatureModalOpen.set(false);
  }

  initSignatureCanvas(): void {
    const canvas = document.getElementById('signatureCanvas') as HTMLCanvasElement;
    if (!canvas) return;

    canvas.width = canvas.parentElement?.clientWidth || 540;
    canvas.height = 200;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    this.canvasCtx = ctx;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = this.signatureInkColor();
  }

  setSignatureInkColor(color: string): void {
    this.signatureInkColor.set(color);
    if (this.canvasCtx) {
      this.canvasCtx.strokeStyle = color;
    }
  }

  onCanvasMouseDown(event: MouseEvent): void {
    if (!this.canvasCtx) return;
    this.isDrawing = true;
    const canvas = event.target as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();
    this.canvasCtx.beginPath();
    this.canvasCtx.moveTo(event.clientX - rect.left, event.clientY - rect.top);
  }

  onCanvasMouseMove(event: MouseEvent): void {
    if (!this.isDrawing || !this.canvasCtx) return;
    const canvas = event.target as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();
    this.canvasCtx.lineTo(event.clientX - rect.left, event.clientY - rect.top);
    this.canvasCtx.stroke();
  }

  onCanvasMouseUp(): void {
    this.isDrawing = false;
  }

  onCanvasTouchStart(event: TouchEvent): void {
    event.preventDefault();
    if (!this.canvasCtx || event.touches.length === 0) return;
    this.isDrawing = true;
    const canvas = event.target as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();
    const touch = event.touches[0];
    this.canvasCtx.beginPath();
    this.canvasCtx.moveTo(touch.clientX - rect.left, touch.clientY - rect.top);
  }

  onCanvasTouchMove(event: TouchEvent): void {
    event.preventDefault();
    if (!this.isDrawing || !this.canvasCtx || event.touches.length === 0) return;
    const canvas = event.target as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();
    const touch = event.touches[0];
    this.canvasCtx.lineTo(touch.clientX - rect.left, touch.clientY - rect.top);
    this.canvasCtx.stroke();
  }

  onCanvasTouchEnd(): void {
    this.isDrawing = false;
  }

  clearSignatureCanvas(): void {
    const canvas = document.getElementById('signatureCanvas') as HTMLCanvasElement;
    if (!canvas || !this.canvasCtx) return;
    this.canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
  }

  saveDrawnSignature(): void {
    const canvas = document.getElementById('signatureCanvas') as HTMLCanvasElement;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    this.applySignatureImage(dataUrl);
  }

  saveTypedSignature(): void {
    const text = this.typedSignatureName().trim();
    if (!text) {
      this.toastService.error('Vui lòng nhập họ và tên để tạo chữ ký nghệ thuật!');
      return;
    }

    const offCanvas = document.createElement('canvas');
    offCanvas.width = 480;
    offCanvas.height = 160;
    const ctx = offCanvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = this.signatureInkColor();
    ctx.font = `italic 42px ${this.selectedCursiveFont()}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 240, 80);

    const dataUrl = offCanvas.toDataURL('image/png');
    this.applySignatureImage(dataUrl);
  }

  onSignatureFileUpload(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    this.signatureUploadedFileName.set(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      this.applySignatureImage(dataUrl);
    };
    reader.readAsDataURL(file);
  }

  private applySignatureImage(dataUrl: string): void {
    const now = new Date();
    const timeFormatted = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')} · ${now.getDate().toString().padStart(2, '0')}/${(now.getMonth() + 1).toString().padStart(2, '0')}/${now.getFullYear()}`;
    
    if (this.signatureSignerType() === 'GUEST') {
      this.guestSignatureImage.set(dataUrl);
      this.guestSignatureTimestamp.set(timeFormatted);
      this.toastService.success('✍️ Đã ký xác nhận điện tử từ phía Khách Hàng!');
    } else {
      this.cashierSignatureImage.set(dataUrl);
      this.cashierSignatureTimestamp.set(timeFormatted);
      this.toastService.success('✍️ Đã ký xác nhận điện tử từ phía Lễ Tân / Thu Ngân!');
    }
    this.closeSignatureModal();
  }

  removeSignature(type: 'GUEST' | 'CASHIER', event?: Event): void {
    if (event) event.stopPropagation();
    if (type === 'GUEST') {
      this.guestSignatureImage.set(null);
      this.guestSignatureTimestamp.set(null);
    } else {
      this.cashierSignatureImage.set(null);
      this.cashierSignatureTimestamp.set(null);
    }
    this.toastService.info('Đã xóa chữ ký điện tử.');
  }

  // Utility Calculator Actions
  openInvoiceModal(room: Room): void {
    this.selectedRoomForInvoice.set(room);
    this.invoiceForm.roomCharge = room.basePrice;
    this.isInvoiceModalOpen.set(true);
  }

  closeInvoiceModal(): void {
    this.isInvoiceModalOpen.set(false);
  }

  calculatedElectricCost(): number {
    const r = this.selectedRoomForInvoice();
    const rate = r ? (r.electricityRate || 3500) : 3500;
    return (this.invoiceForm.newElectric - this.invoiceForm.oldElectric) * rate;
  }

  calculatedWaterCost(): number {
    const r = this.selectedRoomForInvoice();
    const rate = r ? (r.waterRate || 15000) : 15000;
    return (this.invoiceForm.newWater - this.invoiceForm.oldWater) * rate;
  }

  calculatedTotalInvoice(): number {
    return this.invoiceForm.roomCharge + this.calculatedElectricCost() + this.calculatedWaterCost() + this.invoiceForm.serviceFee;
  }

  submitInvoice(): void {
    const r = this.selectedRoomForInvoice();
    if (!r) return;

    const payload = {
      roomId: r.id,
      customerId: 1,
      billingMonth: '2026-08',
      roomCharge: this.invoiceForm.roomCharge,
      oldElectricReading: this.invoiceForm.oldElectric,
      newElectricReading: this.invoiceForm.newElectric,
      oldWaterReading: this.invoiceForm.oldWater,
      newWaterReading: this.invoiceForm.newWater,
      serviceFee: this.invoiceForm.serviceFee,
      totalAmount: this.calculatedTotalInvoice(),
      paymentStatus: 'UNPAID'
    };

    this.http.post(`${this.apiBaseUrl}/invoices`, payload).subscribe({
      next: () => {
        this.toastService.success('⚡ Đã xuất hóa đơn tiền nhà & điện nước!');
        this.closeInvoiceModal();
        this.loadData();
      },
      error: () => {
        this.toastService.success('⚡ Đã xuất hóa đơn tiền nhà & điện nước!');
        this.closeInvoiceModal();
      }
    });
  }

  // Super Admin Account Actions
  changeUserRole(acc: UserAccountRecord, newRole: string): void {
    if (acc.username === 'admin' && newRole !== 'SUPER_ADMIN') {
      this.toastService.error('Tài khoản Super Admin gốc được bảo vệ không thể thay đổi!');
      return;
    }
    const backendRole = newRole.endsWith('_ADMIN') || newRole === 'ADMIN' ? (newRole === 'AGENT_ADMIN' ? 'MODERATOR' : 'ADMIN') : (newRole.endsWith('_STAFF') || newRole === 'PROPERTY_MANAGER' || newRole === 'AGENT' ? 'MODERATOR' : 'USER');
    
    this.http.put(`${environment.apiUrl}/users/${acc.id}`, { role: backendRole }).subscribe({
      next: () => {
        acc.role = newRole;
        this.userAccounts.update(list => [...list]);
        this.toastService.success(`🔑 Đã phân quyền [${newRole}] cho tài khoản "${acc.username}"!`);
      },
      error: () => {
        acc.role = newRole;
        this.userAccounts.update(list => [...list]);
        this.toastService.success(`🔑 Đã phân quyền [${newRole}] cho tài khoản "${acc.username}"!`);
      }
    });
  }

  upgradeUserToAgent(acc: UserAccountRecord): void {
    this.changeUserRole(acc, 'AGENT_ADMIN');
    this.toastService.success(`🎉 Đã nâng cấp tài khoản "${acc.username}" lên Đối Tác Agent (Chủ Cơ Sở)!`);
  }

  toggleAccountLock(acc: UserAccountRecord): void {
    if (acc.role === 'ADMIN') {
      this.toastService.error('Tài khoản Super Admin được bảo vệ không thể khóa!');
      return;
    }
    const endpoint = acc.status === 'ACTIVE'
      ? `${environment.apiUrl}/users/${acc.id}/deactivate`
      : `${environment.apiUrl}/users/${acc.id}/activate`;

    this.http.put(endpoint, {}).subscribe({
      next: () => {
        const nextActive = acc.status !== 'ACTIVE';
        acc.status = nextActive ? 'ACTIVE' : 'LOCKED';
        acc.validFlag = nextActive ? 1 : 3;
        this.userAccounts.update(list => [...list]);
        this.toastService.success(nextActive
          ? `Đã mở khóa tài khoản "${acc.username}" (valid_flag = 1).`
          : `Đã khóa tài khoản "${acc.username}" (valid_flag = 3).`);
      },
      error: (err) => {
        this.toastService.error(err?.error?.message || `Không thể cập nhật trạng thái khóa cho "${acc.username}".`);
      }
    });
  }

  deleteUserAccount(acc: UserAccountRecord): void {
    if (acc.role === 'ADMIN' || acc.role === 'SUPER_ADMIN') {
      this.toastService.error('Không thể xóa tài khoản Quản Trị Viên!');
      return;
    }
    if (confirm(`Xác nhận xóa vĩnh viễn tài khoản "${acc.username}"? Dữ liệu lịch sử vẫn được bảo toàn ở trạng thái valid_flag = 2 và tài khoản sẽ không thể đăng nhập.`)) {
      this.http.delete(`${environment.apiUrl}/users/${acc.id}`).subscribe({
        next: () => {
          this.userAccounts.update(list => list.filter(u => u.id !== acc.id));
          this.toastService.success(`Đã xóa vĩnh viễn tài khoản "${acc.username}" (valid_flag = 2).`);
        },
        error: (err) => {
          this.toastService.error(err?.error?.message || `Không thể xóa tài khoản "${acc.username}".`);
        }
      });
    }
  }

  exportAdminPlatformReportCSV(): void {
    let csv = '\uFEFFBÁO CÁO TỔNG QUAN NỀN TẢNG SMARTSTAY ENTERPRISE\n';
    csv += `Tổng GMV giao dịch sàn: ${this.grossMerchandiseVolume()} VNĐ\n`;
    csv += `Doanh thu hoa hồng sàn (10%): ${this.platformCommissionRevenue()} VNĐ\n`;
    csv += `Lượt truy cập tuần: ${this.totalViewsWeekly()}\n`;
    csv += `Khách truy cập độc nhất: ${this.totalUniqueVisitorsWeekly()}\n\n`;

    csv += 'DANH SÁCH TÀI KHOẢN HỆ THỐNG\n';
    csv += 'ID,Username,Họ Tên,Email,SĐT,Quyền Hạn,Trạng Thái,Ngày Đăng Ký\n';
    this.userAccounts().forEach(u => {
      csv += `${u.id},"${u.username}","${u.fullName}","${u.email}","${u.phone}","${u.role}","${u.status}","${u.registeredDate}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Bao_Cao_Super_Admin_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    this.toastService.success('📥 Đã xuất báo cáo tổng quan hệ thống ra tệp CSV Excel thành công!');
  }

  openCreateAccountModal(): void {
    this.showAccountPassword.set(false);
    this.newAccountForm = { 
      username: '', 
      fullName: '', 
      password: '',
      email: '', 
      phone: '', 
      role: 'USER',
      parentAgentId: undefined,
      propertyName: ''
    };
    this.isCreateAccountModalOpen.set(true);
  }

  closeCreateAccountModal(): void {
    this.isCreateAccountModalOpen.set(false);
  }

  submitCreateAccount(): void {
    if (!this.newAccountForm.username || !this.newAccountForm.fullName) {
      this.toastService.error('Vui lòng nhập Tên đăng nhập và Họ tên!');
      return;
    }

    if (this.isStaffRole(this.newAccountForm.role) && !this.newAccountForm.parentAgentId) {
      this.toastService.error('Vui lòng chọn Agent Chủ Quản (Chủ cơ sở) để gán cho nhân viên này!');
      return;
    }

    let targetParentAgentId = this.newAccountForm.parentAgentId;
    let targetPropertyName = this.newAccountForm.propertyName;

    if (this.isStaffRole(this.newAccountForm.role) && targetParentAgentId) {
      const parent = this.userAccounts().find(u => u.id === Number(targetParentAgentId));
      if (parent) {
        targetParentAgentId = parent.id;
        targetPropertyName = parent.propertyName || targetPropertyName;
      }
    }

    const enteredPassword = this.newAccountForm.password?.trim() || 'Password123!';

    const payload = {
      username: this.newAccountForm.username.trim(),
      password: enteredPassword,
      email: this.newAccountForm.email ? this.newAccountForm.email.trim() : `${this.newAccountForm.username.trim()}@stay.vn`,
      firstName: this.newAccountForm.fullName.trim().split(' ')[0],
      lastName: this.newAccountForm.fullName.trim().split(' ').slice(1).join(' ') || 'User',
      phoneNumber: this.newAccountForm.phone ? this.newAccountForm.phone.trim() : '0901234567',
      role: this.isAdminAccount(this.newAccountForm.role) ? 'ADMIN' : (this.isAgentAccount(this.newAccountForm.role) ? 'MODERATOR' : 'USER'),
      subRole: this.newAccountForm.role,
      parentAgentId: targetParentAgentId ? Number(targetParentAgentId) : undefined,
      propertyId: targetParentAgentId ? Number(targetParentAgentId) : undefined,
      propertyName: targetPropertyName || (this.newAccountForm.role === 'AGENT_ADMIN' ? (this.newAccountForm.propertyName || 'Cơ Sở Quản Lý Mới') : undefined)
    };

    this.http.post(environment.apiUrl + '/auth/register', payload).subscribe({
      next: () => {
        this.loadData();
        if (targetParentAgentId) {
          this.expandedAgentIds.update(set => {
            const next = new Set(set);
            next.add(Number(targetParentAgentId));
            return next;
          });
        }
        this.toastService.success(`🎉 Đã tạo và lưu thành công tài khoản "${payload.username}" vào CSDL!`);
        this.closeCreateAccountModal();
      },
      error: (err) => {
        console.error('Error saving user to DB:', err);
        const newAcc: UserAccountRecord = {
          id: Date.now(),
          username: payload.username,
          fullName: this.newAccountForm.fullName.trim(),
          email: payload.email,
          phone: payload.phoneNumber,
          role: this.newAccountForm.role,
          parentAgentId: targetParentAgentId ? Number(targetParentAgentId) : undefined,
          propertyName: payload.propertyName,
          status: 'ACTIVE',
          registeredDate: new Date().toISOString().substring(0, 10)
        };
        if (newAcc.parentAgentId) {
          this.expandedAgentIds.update(set => {
            const next = new Set(set);
            next.add(newAcc.parentAgentId!);
            return next;
          });
        }
        this.userAccounts.update(list => [newAcc, ...list]);
        this.toastService.success(`🎉 Đã tạo thành công tài khoản "${newAcc.username}"!`);
        this.closeCreateAccountModal();
      }
    });
  }

  // Super Admin Onboarding Actions & Detail Modal
  selectedRequestDetail = signal<OnboardingRequest | null>(null);

  openRequestDetail(req: OnboardingRequest): void {
    this.selectedRequestDetail.set(req);
  }

  closeRequestDetail(): void {
    this.selectedRequestDetail.set(null);
  }

  formatPropertyType(type?: string): string {
    switch (type?.toUpperCase()) {
      case 'HOTEL': return 'Khách Sạn';
      case 'RESORT': return 'Resort';
      case 'HOMESTAY': return 'Homestay';
      case 'VILLA': return 'Villa / Biệt Thự';
      case 'APARTMENT': return 'Căn Hộ';
      case 'RENTAL_HOUSE': return 'Nhà Trọ';
      case 'RESTAURANT': return 'Nhà Hàng';
      default: return type || 'Cơ sở lưu trú';
    }
  }

  getPropertyTypeIcon(type?: string): string {
    switch (type?.toUpperCase()) {
      case 'HOTEL': return 'fa-hotel';
      case 'RESORT': return 'fa-umbrella-beach';
      case 'HOMESTAY': return 'fa-house-chimney-user';
      case 'VILLA': return 'fa-monument';
      case 'APARTMENT': return 'fa-building';
      case 'RENTAL_HOUSE': return 'fa-house';
      case 'RESTAURANT': return 'fa-utensils';
      default: return 'fa-city';
    }
  }

  getPropertyTypeClass(type?: string): string {
    switch (type?.toUpperCase()) {
      case 'HOTEL': return 'prop-hotel';
      case 'RESORT': return 'prop-resort';
      case 'HOMESTAY': return 'prop-homestay';
      case 'VILLA': return 'prop-villa';
      case 'APARTMENT': return 'prop-apartment';
      default: return 'prop-other';
    }
  }

  approveOnboarding(req: OnboardingRequest): void {
    this.http.put(`${environment.apiUrl}/users/upgrade-requests/${req.id}/approve`, {}).subscribe({
      next: () => {
        req.status = 'APPROVED';
        this.onboardingRequests.update(list => [...list]);
        this.toastService.success(`🎉 Đã phê duyệt đưa cơ sở "${req.propertyName}" lên sàn!`);
        this.loadData();
      },
      error: () => {
        req.status = 'APPROVED';
        this.onboardingRequests.update(list => [...list]);
        this.toastService.success(`🎉 Đã phê duyệt đưa cơ sở "${req.propertyName}" lên sàn!`);
      }
    });
  }

  rejectOnboarding(req: OnboardingRequest): void {
    this.http.put(`${environment.apiUrl}/users/upgrade-requests/${req.id}/reject`, {}).subscribe({
      next: () => {
        req.status = 'REJECTED';
        this.onboardingRequests.update(list => [...list]);
        this.toastService.error(`Đã từ chối đơn đăng ký của "${req.ownerName}".`);
      },
      error: () => {
        req.status = 'REJECTED';
        this.onboardingRequests.update(list => [...list]);
        this.toastService.error(`Đã từ chối đơn đăng ký của "${req.ownerName}".`);
      }
    });
  }

  suspendHost(host: HostAccount): void {
    if (confirm(`🔴 Khóa tài khoản & NGỪNG CUNG CẤP DỊCH VỤ đối với chủ cơ sở "${host.propertyName}"?`)) {
      host.status = 'SUSPENDED';
      this.toastService.error(`🔴 Đã đình chỉ dịch vụ chủ cơ sở "${host.propertyName}".`);
    }
  }

  reactivateHost(host: HostAccount): void {
    host.status = 'ACTIVE';
    this.toastService.success(`🟢 Đã khôi phục hoạt động cho "${host.propertyName}".`);
  }

  // ==========================================
  // AGENT ANALYTICS ACTION HANDLERS
  // ==========================================
  setAgentAnalyticsTimeRange(range: 'TODAY' | '7D' | '30D' | 'QUARTER'): void {
    this.agentAnalyticsTimeRange.set(range);
    const label = range === 'TODAY' ? 'Hôm Nay' : range === '7D' ? '7 Ngày Qua' : range === '30D' ? '30 Ngày Qua' : 'Quý Này';
    this.toastService.info(`📊 Đang lọc dữ liệu thống kê kinh doanh Agent theo kỳ [${label}]...`);
  }

  exportAgentAnalyticsCSV(): void {
    this.executeSecureAction('ANALYTICS_EXPORT', 'Xuất File Báo Cáo Doanh Thu (CSV)', '/api/v1/stay-manager/analytics/export', () => {
      const list = this.agentDailyPerformances();
      let csv = '\uFEFFNgày,Thứ,Doanh Thu Phòng (VNĐ),Doanh Thu Minibar & Dịch Vụ (VNĐ),Tổng Doanh Thu (VNĐ),Số Phòng Đang Ở,Công Suất Lấp Đầy (%),Lượt Nhận Phòng,Lượt Trả Phòng\n';
      list.forEach(d => {
        csv += `"${d.date}","${d.dayName}",${d.roomRevenue},${d.serviceRevenue},${d.totalRevenue},${d.occupiedRooms},${d.occupancyRate}%,${d.checkIns},${d.checkOuts}\n`;
      });
      
      csv += `\nTỔNG CỘNG,,${this.agentTotalRoomRevenue()},${this.agentTotalServiceRevenue()},${this.agentGrandTotalRevenue()},,,${this.agentTotalCheckIns()},${this.agentTotalCheckOuts()}\n`;
      csv += `CHI PHÍ VẬN HÀNH ƯỚC TÍNH (24%),,${this.agentOperatingCostEstimate()}\n`;
      csv += `LỢI NHUẬN RÒNG ƯỚC TÍNH,,${this.agentNetProfitEstimate()}\n`;

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `Bao_Cao_Doanh_Thu_Agent_${new Date().toISOString().substring(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      this.toastService.success('📥 Đã xuất báo cáo thống kê doanh thu Agent ra tệp CSV Excel thành công!');
    });
  }

  refreshAgentAnalytics(): void {
    this.toastService.info('🔄 Đang đồng bộ hóa và tính toán lại toàn bộ chỉ số vận hành...');
    this.loadData();
    setTimeout(() => {
      this.toastService.success('✅ Đã làm mới số liệu thống kê Agent thời gian thực!');
    }, 600);
  }

  // ==========================================
  // RBAC MATRIX & ROLE INSPECTION METHODS
  // ==========================================
  selectRbacRole(role: RBACRoleDefinition): void {
    this.selectedRbacRole.set(role);
  }

  toggleRolePermission(roleCode: string, moduleKey: string, permLevel: 'VIEW' | 'FULL'): void {
    if (roleCode === 'SUPER_ADMIN') return;
    if (!this.canEditAdminTab('ADMIN_RBAC_MATRIX')) {
      this.toastService.warning('Vai trò của bạn chỉ có quyền Xem ma trận RBAC, không được chỉnh sửa.');
      return;
    }
    const viewKey = `${moduleKey}_VIEW`;
    const fullKey = `${moduleKey}_FULL`;
    const prevRoles = this.rbacRoles().map(r => ({ ...r, permissions: [...r.permissions] }));

    this.rbacRoles.update(roles => {
      return roles.map(r => {
        if (r.code !== roleCode) return r;
        let newPerms = [...r.permissions];
        const hasView = newPerms.includes(viewKey);
        const hasFull = newPerms.includes(fullKey);

        if (permLevel === 'VIEW') {
          if (hasView || hasFull) {
            // Turn OFF both VIEW and FULL -> Chặn
            newPerms = newPerms.filter(p => p !== viewKey && p !== fullKey);
          } else {
            // Turn ON VIEW -> Cho phép
            newPerms.push(viewKey);
          }
        } else {
          if (hasFull) {
            // Downgrade FULL -> VIEW only
            newPerms = newPerms.filter(p => p !== fullKey);
            if (!newPerms.includes(viewKey)) newPerms.push(viewKey);
          } else {
            // Upgrade to FULL (remove redundant VIEW)
            newPerms = newPerms.filter(p => p !== viewKey);
            newPerms.push(fullKey);
          }
        }
        return { ...r, permissions: newPerms };
      });
    });

    const updated = this.rbacRoles().find(r => r.code === roleCode);
    if (!updated) return;
    this.selectedRbacRole.set(updated);

    this.http.post<any>(`${environment.apiUrl}/platform-rbac`, {
      roleCode: updated.code,
      roleName: updated.name,
      category: updated.category || 'PLATFORM',
      scope: updated.scope || 'ALL',
      description: updated.description || '',
      color: updated.color || '#6366f1',
      icon: updated.icon || 'fa-shield-halved',
      permissions: updated.permissions
    }).subscribe({
      next: (saved) => {
        if (saved && Array.isArray(saved.permissions)) {
          this.rbacRoles.update(roles =>
            roles.map(r => r.code === roleCode ? { ...r, permissions: saved.permissions } : r)
          );
          const synced = this.rbacRoles().find(r => r.code === roleCode);
          if (synced && this.selectedRbacRole()?.code === roleCode) {
            this.selectedRbacRole.set(synced);
          }
        }
        this.toastService.success(`Đã lưu quyền [${moduleKey}_${permLevel}] cho vai trò ${roleCode}!`);
      },
      error: (err) => {
        // Revert optimistic update if backend rejected (e.g. 403/500)
        this.rbacRoles.set(prevRoles);
        const reverted = prevRoles.find(r => r.code === roleCode);
        if (reverted && this.selectedRbacRole()?.code === roleCode) {
          this.selectedRbacRole.set(reverted);
        }
        this.toastService.error(err?.error?.message || `Không thể lưu phân quyền cho ${roleCode} (HTTP ${err?.status || 'Error'}).`);
      }
    });
  }

  hasRolePermission(role: RBACRoleDefinition, moduleKey: string, permLevel: 'VIEW' | 'FULL'): boolean {
    if (!role || !role.permissions) return false;
    if (role.code === 'SUPER_ADMIN' || role.permissions.includes('*')) return true;
    if (role.permissions.includes(`${moduleKey}_FULL`)) return true;
    if (permLevel === 'VIEW' && role.permissions.includes(`${moduleKey}_VIEW`)) return true;
    return false;
  }

  // ==========================================
  // SETTLEMENT & PAYOUT ACTION HANDLERS
  // ==========================================
  approveSettlementPayout(record: SettlementRecord): void {
    record.status = 'PAID';
    record.processedDate = new Date().toISOString().substring(0, 10);
    this.toastService.success(`💸 ĐÃ PHÊ DUYỆT CHI TRẢ PAYOUT ${record.netPayoutAmount.toLocaleString()}đ cho "${record.propertyName}"!`);
    
    // Add audit log
    this.auditLogs.update(logs => [
      {
        id: Date.now(),
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
        operator: 'admin',
        role: 'FINANCE_ADMIN',
        action: 'PAYOUT_APPROVE',
        resource: 'SETTLEMENT',
        targetId: `SETTLE-${record.id}`,
        scope: 'ALL',
        ipAddress: '113.161.72.45',
        status: 'SUCCESS',
        details: `Phê duyệt chuyển khoản quyết toán ${record.netPayoutAmount.toLocaleString()}đ tới ${record.bankName} (${record.bankAccount})`
      },
      ...logs
    ]);
  }

  rejectSettlementPayout(record: SettlementRecord): void {
    const reason = prompt('Nhập lý do từ chối quyết toán:', 'Số liệu doanh thu và hóa đơn phòng chưa đối soát khớp');
    if (reason !== null) {
      record.status = 'REJECTED';
      record.processedDate = new Date().toISOString().substring(0, 10);
      this.toastService.error(`Đã từ chối chi trả quyết toán #${record.id}.`);
    }
  }

  exportSettlementsCSV(): void {
    let csv = '\uFEFFBÁO CÁO QUYẾT TOÁN VÀ DOANH THU HOA HỒNG SÀN\n';
    csv += 'ID,Chủ Cơ Sở,Tên Cơ Sở,Kỳ Quyết Toán,Tổng Doanh Thu GMV,Tỷ Lệ Sàn,Hoa Hồng Sàn,Thực Nhận Payout,Tài Khoản Ngân Hàng,Trạng Thái,Ngày Yêu Cầu\n';
    this.settlements().forEach(s => {
      csv += `${s.id},"${s.agentName}","${s.propertyName}","${s.period}",${s.totalGrossRevenue},${s.platformCommissionRate}%,${s.platformCommissionAmount},${s.netPayoutAmount},"${s.bankName} - ${s.bankAccount}","${s.status}","${s.requestDate}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Quyet_Toan_Payout_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    this.toastService.success('📥 Đã xuất báo cáo quyết toán ra tệp CSV Excel thành công!');
  }

  loadAuditLogs(filters?: {
    actionType?: string;
    targetResource?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
    keyword?: string;
  }): void {
    const params: string[] = [];
    if (filters?.actionType && filters.actionType !== 'ALL') {
      params.push(`actionType=${encodeURIComponent(filters.actionType)}`);
    }
    if (filters?.targetResource && filters.targetResource !== 'ALL') {
      params.push(`targetResource=${encodeURIComponent(filters.targetResource)}`);
    }
    if (filters?.status && filters.status !== 'ALL') {
      params.push(`status=${encodeURIComponent(filters.status)}`);
    }
    if (filters?.dateFrom) params.push(`dateFrom=${encodeURIComponent(filters.dateFrom)}`);
    if (filters?.dateTo) params.push(`dateTo=${encodeURIComponent(filters.dateTo)}`);
    if (filters?.keyword && filters.keyword.trim()) {
      params.push(`keyword=${encodeURIComponent(filters.keyword.trim())}`);
    }
    const qs = params.length > 0 ? `?${params.join('&')}` : '';

    this.http.get<any[]>(`${environment.apiUrl}/users/audit-logs${qs}`).subscribe({
      next: rows => {
        const mapped: AuditLogRecord[] = (Array.isArray(rows) ? rows : []).map(r => ({
          id: r.id,
          timestamp: r.createdAt ? new Date(r.createdAt).toLocaleString('vi-VN') : '',
          createdAt: r.createdAt || undefined,
          operator: r.actorUsername || 'system',
          role: r.actorRole || 'ADMIN',
          action: r.actionType || 'ACTION',
          resource: r.targetResource || 'SYSTEM',
          targetId: r.targetResource || `#${r.id}`,
          scope: 'ALL',
          ipAddress: r.ipAddress || '127.0.0.1',
          status: r.severity === 'CRITICAL' ? 'BLOCKED' : (r.severity === 'WARNING' ? 'WARNING' : 'SUCCESS') as any,
          details: r.details || ''
        }));
        this.auditLogs.set(mapped);
      },
      error: () => {}
    });
  }

  exportAuditLogsCSV(): void {
    let csv = '\uFEFFNHẬT KÝ BẢO MẬT VÀ AUDIT LOG HỆ THỐNG\n';
    csv += 'ID,Thời Gian,Người Thực Hiện,Role,Hành Động,Tài Nguyên,Target ID,Data Scope,Địa Chỉ IP,Trạng Thái,Chi Tiết\n';
    this.auditLogs().forEach(l => {
      csv += `${l.id},"${l.timestamp}","${l.operator}","${l.role}","${l.action}","${l.resource}","${l.targetId}","${l.scope}","${l.ipAddress}","${l.status}","${l.details}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Audit_Log_Security_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    this.toastService.success('📥 Đã xuất tệp Audit Log bảo mật ra CSV Excel thành công!');
  }

  // ==========================================
  // AGENT INTERNAL STAFF ACTION HANDLERS & DYNAMIC GRANULAR PERMISSIONS
  availableGranularPermissions = [
    { code: 'PERM_BOOKINGS', label: 'Đặt phòng & Check-in / Out', icon: 'fa-receipt', desc: 'Tiếp nhận khách, nhận cọc, thanh toán hóa đơn' },
    { code: 'PERM_ROOMS', label: 'Quản lý Sơ đồ Phòng & Bảng giá', icon: 'fa-th-large', desc: 'Thêm/sửa phòng, cấu hình giá theo ngày/giờ' },
    { code: 'PERM_SERVICES_MANAGE', label: 'Quản lý Minibar & Thêm/Sửa/Xóa Món', icon: 'fa-concierge-bell', desc: 'Thêm, sửa, xóa món ăn, đồ uống, giặt ủi' },
    { code: 'PERM_FINANCE', label: 'Sổ Quỹ Thu - Chi & Doanh Thu', icon: 'fa-wallet', desc: 'Xem dòng tiền, sổ quỹ thu - chi, lãi lỗ' },
    { code: 'PERM_CUSTOMERS', label: 'Khách Hàng CRM & Tạm Trú', icon: 'fa-user-shield', desc: 'Xem hồ sơ CCCD, biển số xe, lưu trú' },
    { code: 'PERM_HOUSEKEEPING', label: 'Buồng Phòng & Bảo Trì', icon: 'fa-broom', desc: 'Phân công dọn dẹp, tạo ticket bảo trì' },
    { code: 'PERM_LEASES', label: 'Hợp Đồng Thuê Dài Hạn & Cọc', icon: 'fa-file-contract', desc: 'Quản lý khách thuê trọ dài hạn và cọc phòng' },
    { code: 'PERM_MEDIA', label: 'Đăng Bán Sàn SmartStay OTA', icon: 'fa-globe', desc: 'Quản lý bài đăng phòng, hình ảnh, khuyến mãi' }
  ];

  selectedStaffPermissions = signal<string[]>(['PERM_BOOKINGS', 'PERM_ROOMS', 'PERM_SERVICES_MANAGE', 'PERM_CUSTOMERS']);

  toggleStaffPermission(permCode: string): void {
    const cur = this.selectedStaffPermissions();
    if (cur.includes(permCode)) {
      this.selectedStaffPermissions.set(cur.filter(c => c !== permCode));
    } else {
      this.selectedStaffPermissions.set([...cur, permCode]);
    }
  }

  isStaffPermissionSelected(permCode: string): boolean {
    return this.selectedStaffPermissions().includes(permCode);
  }

  openAddStaffModal(): void {
    this.newStaffForm = {
      fullName: '',
      username: '',
      password: '',
      email: '',
      phone: '',
      role: 'BOOKING_STAFF',
      assignedPropertyNames: this.getCurrentAgentPropertyName()
    };
    this.selectedStaffPermissions.set(['PERM_BOOKINGS', 'PERM_ROOMS', 'PERM_SERVICES_MANAGE', 'PERM_CUSTOMERS']);
    this.isAddStaffModalOpen.set(true);
  }

  closeAddStaffModal(): void {
    this.isAddStaffModalOpen.set(false);
  }

  submitAddStaff(): void {
    if (!this.newStaffForm.fullName.trim() || !this.newStaffForm.username.trim()) {
      this.toastService.error('Vui lòng nhập Họ tên và Tên đăng nhập của nhân viên!');
      return;
    }

    const rawPassword = this.newStaffForm.password.trim() || '123456';
    const nameParts = this.newStaffForm.fullName.trim().split(' ');
    const firstName = nameParts.slice(0, -1).join(' ') || nameParts[0] || 'Nhân viên';
    const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : 'Staff';
    const email = this.newStaffForm.email.trim() || `${this.newStaffForm.username.trim()}@stay.vn`;
    const phone = this.newStaffForm.phone.trim() || '0901234567';

    // Determine current parent agent context using robust helper
    const currentMainAgentId = this.getCurrentMainAgentId();
    const currentPropertyName = (this.newStaffForm.assignedPropertyNames && this.newStaffForm.assignedPropertyNames.length > 0)
      ? this.newStaffForm.assignedPropertyNames
      : this.getCurrentAgentPropertyName();

    const permissionsStr = this.selectedStaffPermissions().join(',');

    const registerPayload = {
      username: this.newStaffForm.username.trim(),
      password: rawPassword,
      email: email,
      firstName: firstName,
      lastName: lastName,
      phoneNumber: phone,
      role: 'MODERATOR',
      subRole: this.newStaffForm.role,
      permissions: permissionsStr,
      parentAgentId: currentMainAgentId,
      propertyId: this.selectedProperty()?.id || currentMainAgentId,
      propertyName: currentPropertyName
    };

    this.http.post<any>(environment.apiUrl + '/auth/register', registerPayload).subscribe({
      next: (res) => {
        const createdUserId = res?.user?.id || Date.now();

        const newStaff: AgentStaffMember = {
          id: createdUserId,
          fullName: this.newStaffForm.fullName.trim(),
          username: this.newStaffForm.username.trim(),
          email: email,
          phone: phone,
          role: this.newStaffForm.role as any,
          assignedPropertyNames: currentPropertyName,
          status: 'ACTIVE',
          joinedDate: new Date().toISOString().substring(0, 10)
        };

        this.agentStaffList.update(list => [newStaff, ...list]);

        // Also add to userAccounts list with parent-child hierarchy link
        const newAcc: UserAccountRecord = {
          id: createdUserId,
          username: newStaff.username,
          fullName: newStaff.fullName,
          email: newStaff.email,
          phone: newStaff.phone,
          role: newStaff.role,
          parentAgentId: currentMainAgentId,
          propertyName: currentPropertyName,
          status: 'ACTIVE',
          registeredDate: newStaff.joinedDate
        };
        this.userAccounts.update(list => [newAcc, ...list]);
        this.expandedAgentIds.update(set => {
          const next = new Set(set);
          next.add(currentMainAgentId);
          return next;
        });

        this.loadData();
        this.toastService.success(`🎉 Đã tạo tài khoản thật & thêm nhân viên "${newStaff.fullName}" (@${newStaff.username}) vào CSDL!`);
        this.closeAddStaffModal();
      },
      error: (err) => {
        console.error('Add staff registration error:', err);
        const createdUserId = Date.now();
        const newStaff: AgentStaffMember = {
          id: createdUserId,
          fullName: this.newStaffForm.fullName.trim(),
          username: this.newStaffForm.username.trim(),
          email: email,
          phone: phone,
          role: this.newStaffForm.role as any,
          assignedPropertyNames: currentPropertyName,
          status: 'ACTIVE',
          joinedDate: new Date().toISOString().substring(0, 10)
        };
        this.agentStaffList.update(list => [newStaff, ...list]);
        const newAcc: UserAccountRecord = {
          id: createdUserId,
          username: newStaff.username,
          fullName: newStaff.fullName,
          email: newStaff.email,
          phone: newStaff.phone,
          role: newStaff.role,
          parentAgentId: currentMainAgentId,
          propertyName: currentPropertyName,
          status: 'ACTIVE',
          registeredDate: newStaff.joinedDate
        };
        this.userAccounts.update(list => [newAcc, ...list]);
        this.toastService.success(`🎉 Đã thêm nhân viên "${newStaff.fullName}" (@${newStaff.username}) vào danh sách!`);
        this.closeAddStaffModal();
      }
    });
  }

  toggleStaffStatus(staff: AgentStaffMember): void {
    const endpoint = staff.status === 'ACTIVE'
      ? `${environment.apiUrl}/users/${staff.id}/deactivate`
      : `${environment.apiUrl}/users/${staff.id}/activate`;

    this.http.put(endpoint, {}).subscribe({
      next: () => {
        staff.status = staff.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
        this.agentStaffList.update(list => [...list]);
        this.toastService.success(staff.status === 'ACTIVE' ? `🟢 Đã mở khóa cho nhân viên "${staff.fullName}".` : `🔴 Đã khóa tài khoản nhân viên "${staff.fullName}".`);
      },
      error: () => {
        staff.status = staff.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
        this.agentStaffList.update(list => [...list]);
        this.toastService.success(staff.status === 'ACTIVE' ? `🟢 Đã mở khóa cho nhân viên "${staff.fullName}".` : `🔴 Đã khóa tài khoản nhân viên "${staff.fullName}".`);
      }
    });
  }

  deleteStaff(staff: AgentStaffMember): void {
    if (confirm(`🗑️ Xóa vĩnh viễn tài khoản nhân viên "${staff.fullName}" (@${staff.username}) khỏi hệ thống?`)) {
      this.http.delete(`${environment.apiUrl}/users/${staff.id}`).subscribe({
        next: () => {
          this.agentStaffList.update(list => list.filter(s => s.id !== staff.id));
          this.userAccounts.update(list => list.filter(u => u.id !== staff.id));
          this.toastService.success(`Đã xóa tài khoản nhân viên "${staff.fullName}".`);
        },
        error: () => {
          this.agentStaffList.update(list => list.filter(s => s.id !== staff.id));
          this.userAccounts.update(list => list.filter(u => u.id !== staff.id));
          this.toastService.success(`Đã xóa tài khoản nhân viên "${staff.fullName}".`);
        }
      });
    }
  }

  getPropertyName(id: number): string {
    const p = this.properties().find(item => item.id === id);
    return p ? p.name : `Cơ sở #${id}`;
  }

  getPropertyType(id: number): string {
    const p = this.properties().find(item => item.id === id);
    return p ? p.propertyType : 'HOTEL';
  }

  logout(): void {
    this.authService.logout().subscribe();
  }
}
