import { Component, Input, Output, EventEmitter, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';

interface DailyStatPoint {
  dateKey: string;
  label: string;
  shortDate: string;
  bookings: number;
  revenue: number;
  registrations: number;
  views: number;
  uniqueVisitors: number;
  heightPct: number;
}

interface MarketRow {
  name: string;
  subLabel: string;
  propertiesCount: number;
  bookingsCount: number;
  completedCount: number;
  completionRate: number;
  revenue: number;
  aov: number;
  sharePct: number;
}

@Component({
  selector: 'app-admin-analytics',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  templateUrl: './admin-analytics.component.html',
  styleUrls: ['./admin-analytics.component.css']
})
export class AdminAnalyticsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  // Kept for parent template compatibility
  @Input() grossMerchandiseVolume: () => number = () => 0;
  @Input() platformCommissionRevenue: () => number = () => 0;
  @Input() totalViewsWeekly: () => number = () => 0;
  @Input() totalUniqueVisitorsWeekly: () => number = () => 0;
  @Input() dailyTrafficData: any[] = [];
  @Input() categoryBreakdown: any[] = [];
  @Input() topDestinations: any[] = [];

  @Output() onExportCsv = new EventEmitter<void>();
  @Output() onNavigateTab = new EventEmitter<string>();

  loading = signal<boolean>(false);
  lastUpdated = signal<Date | null>(null);
  chartMetric = signal<'REVENUE' | 'BOOKINGS' | 'REGISTRATIONS' | 'TRAFFIC'>('REVENUE');
  chartDays = signal<7 | 14 | 30>(7);
  regChartDays = signal<7 | 14 | 30>(14);
  trafficChartDays = signal<7 | 14 | 30>(14);
  marketView = signal<'CITY' | 'PROPERTY'>('CITY');
  marketSearch = signal<string>('');
  pageIndex = signal<number>(0);
  pageSize = signal<number>(6);

  // Raw live datasets
  private bookings = signal<any[]>([]);
  private properties = signal<any[]>([]);
  private rooms = signal<any[]>([]);
  private listings = signal<any[]>([]);
  private vouchers = signal<any[]>([]);
  private destinations = signal<any[]>([]);
  private users = signal<any[]>([]);
  private upgradeRequests = signal<any[]>([]);
  private financeDash = signal<any>(null);
  private vipOverviewRaw = signal<any>(null);
  private blogAnalyticsRaw = signal<any>(null);
  private supportAnalyticsRaw = signal<any>(null);
  private aiConfigRaw = signal<any>(null);
  private jobStatusRaw = signal<any>(null);
  private fleetRaw = signal<any>(null);
  private platformSummaryRaw = signal<any>(null);

  ngOnInit(): void {
    this.loadOverviewData();
  }

  jumpTo(tab: string): void {
    this.onNavigateTab.emit(tab);
  }

  setMarketView(mode: 'CITY' | 'PROPERTY'): void {
    this.marketView.set(mode);
    this.pageIndex.set(0);
  }

  onMarketSearchChange(val: string): void {
    this.marketSearch.set(val);
    this.pageIndex.set(0);
  }

  loadOverviewData(): void {
    this.loading.set(true);
    forkJoin({
      bookings: this.http.get<any[]>(`${this.api}/stay-manager/bookings`).pipe(catchError(() => of([]))),
      properties: this.http.get<any[]>(`${this.api}/stay-manager/properties`).pipe(catchError(() => of([]))),
      rooms: this.http.get<any[]>(`${this.api}/stay-manager/rooms`).pipe(catchError(() => of([]))),
      listings: this.http.get<any[]>(`${this.api}/stay-manager/marketplace-listings?includeSuspended=true`).pipe(catchError(() => of([]))),
      vouchers: this.http.get<any[]>(`${this.api}/stay-manager/vouchers`).pipe(catchError(() => of([]))),
      destinations: this.http.get<any[]>(`${this.api}/stay-manager/destinations`).pipe(catchError(() => of([]))),
      users: this.http.get<any[]>(`${this.api}/users`).pipe(catchError(() => of([]))),
      upgradeRequests: this.http.get<any[]>(`${this.api}/users/upgrade-requests`).pipe(catchError(() => of([]))),
      financeDash: this.http.get<any>(`${this.api}/finance/admin/dashboard`).pipe(catchError(() => of(null))),
      vipOverview: this.http.get<any>(`${this.api}/users/vip/admin/overview`).pipe(catchError(() => of(null))),
      blogAnalytics: this.http.get<any>(`${this.api}/blog/admin/analytics`).pipe(catchError(() => of(null))),
      supportAnalytics: this.http.get<any>(`${this.api}/support/analytics`).pipe(catchError(() => of(null))),
      aiConfig: this.http.get<any>(`${this.api}/stay-manager/ai-concierge/admin/config`).pipe(catchError(() => of(null))),
      jobStatus: this.http.get<any>(`${this.api}/jobs/system/status`).pipe(catchError(() => of(null))),
      fleet: this.http.get<any>(`${this.api}/jobs/system/fleet`).pipe(catchError(() => of(null))),
      platformSummary: this.http.get<any>(`${this.api}/stay-manager/reports/platform-summary`).pipe(catchError(() => of(null)))
    }).subscribe({
      next: res => {
        this.bookings.set(Array.isArray(res.bookings) ? res.bookings : []);
        this.properties.set(Array.isArray(res.properties) ? res.properties : []);
        this.rooms.set(Array.isArray(res.rooms) ? res.rooms : []);
        this.listings.set(Array.isArray(res.listings) ? res.listings : []);
        this.vouchers.set(Array.isArray(res.vouchers) ? res.vouchers : []);
        this.destinations.set(Array.isArray(res.destinations) ? res.destinations : []);
        this.users.set(Array.isArray(res.users) ? res.users : []);
        this.upgradeRequests.set(Array.isArray(res.upgradeRequests) ? res.upgradeRequests : []);
        this.financeDash.set(res.financeDash);
        this.vipOverviewRaw.set(res.vipOverview);
        this.blogAnalyticsRaw.set(res.blogAnalytics);
        this.supportAnalyticsRaw.set(res.supportAnalytics);
        this.aiConfigRaw.set(res.aiConfig);
        this.jobStatusRaw.set(res.jobStatus);
        this.fleetRaw.set(res.fleet);
        this.platformSummaryRaw.set(res.platformSummary);
        this.lastUpdated.set(new Date());
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  // ===== CORE METRICS =====
  readonly totalBookingsCount = computed(() => this.bookings().length);
  readonly propertiesCount = computed(() => this.properties().length);
  readonly listingsCount = computed(() => this.listings().length);

  readonly bookingStatusCounts = computed(() => {
    const out = { pending: 0, confirmed: 0, checkedIn: 0, checkedOut: 0, cancelled: 0 };
    for (const b of this.bookings()) {
      const st = String(b?.status || '').toUpperCase();
      if (st === 'PENDING') out.pending++;
      else if (st === 'CONFIRMED') out.confirmed++;
      else if (st === 'CHECKED_IN') out.checkedIn++;
      else if (st === 'CHECKED_OUT') out.checkedOut++;
      else if (st === 'CANCELLED') out.cancelled++;
    }
    return out;
  });

  readonly bookingFunnelRows = computed(() => {
    const c = this.bookingStatusCounts();
    const total = Math.max(1, this.totalBookingsCount());
    return [
      { key: 'PENDING', label: 'Chờ xác nhận', count: c.pending, pct: Math.round((c.pending * 100) / total), tone: 'warn' },
      { key: 'CONFIRMED', label: 'Đã xác nhận', count: c.confirmed, pct: Math.round((c.confirmed * 100) / total), tone: 'accent' },
      { key: 'CHECKED_IN', label: 'Đang lưu trú', count: c.checkedIn, pct: Math.round((c.checkedIn * 100) / total), tone: 'info' },
      { key: 'CHECKED_OUT', label: 'Đã hoàn tất', count: c.checkedOut, pct: Math.round((c.checkedOut * 100) / total), tone: 'success' },
      { key: 'CANCELLED', label: 'Đã hủy', count: c.cancelled, pct: Math.round((c.cancelled * 100) / total), tone: 'danger' }
    ];
  });

  readonly bookingCompletionRate = computed(() => {
    const total = this.totalBookingsCount();
    return total > 0 ? Math.round((this.bookingStatusCounts().checkedOut * 100) / total) : 0;
  });

  readonly bookingCancelRate = computed(() => {
    const total = this.totalBookingsCount();
    return total > 0 ? Math.round((this.bookingStatusCounts().cancelled * 100) / total) : 0;
  });

  readonly nonCancelledBookings = computed(() =>
    this.bookings().filter(b => String(b?.status || '').toUpperCase() !== 'CANCELLED')
  );

  readonly bookingsGmv = computed(() =>
    this.nonCancelledBookings().reduce((sum, b) => sum + Number(b?.totalAmount || 0), 0)
  );

  readonly averageOrderValue = computed(() => {
    const valid = this.nonCancelledBookings();
    if (valid.length === 0) return 0;
    return Math.round(this.bookingsGmv() / valid.length);
  });

  // Room Inventory & Occupancy
  readonly roomInventory = computed(() => {
    const list = this.rooms();
    let available = 0, occupied = 0, booked = 0, cleaning = 0, maintenance = 0;
    for (const r of list) {
      const st = String(r?.status || '').toUpperCase();
      if (st === 'AVAILABLE') available++;
      else if (st === 'OCCUPIED') occupied++;
      else if (st === 'BOOKED') booked++;
      else if (st === 'CLEANING') cleaning++;
      else if (st === 'MAINTENANCE') maintenance++;
    }
    const total = list.length;
    const activeUse = occupied + booked;
    const occupancyRate = total > 0 ? Math.round((activeUse * 100) / total) : 0;
    return { total, available, occupied, booked, activeUse, cleaning, maintenance, occupancyRate };
  });

  // Payment Channel Breakdown from real bookings
  readonly paymentChannels = computed(() => {
    const valid = this.nonCancelledBookings();
    let online = 0, cash = 0, deposit = 0, other = 0;
    for (const b of valid) {
      const pm = String(b?.paymentMethod || b?.paymentType || '').toUpperCase();
      const ps = String(b?.paymentStatus || '').toUpperCase();
      if (pm.includes('CASH') || pm.includes('PAY_AT_HOTEL') || pm.includes('DIRECT')) cash++;
      else if (pm.includes('DEPOSIT') || ps === 'DEPOSITED') deposit++;
      else if (pm.includes('ONLINE') || pm.includes('VNPAY') || pm.includes('QR') || pm.includes('BANK') || pm.includes('TRANSFER') || ps === 'PAID') online++;
      else other++;
    }
    const total = Math.max(1, valid.length);
    return [
      { label: 'Thanh toán trực tuyến / VietQR', count: online, pct: Math.round((online * 100) / total), tone: 'accent' },
      { label: 'Đặt cọc trực tuyến', count: deposit, pct: Math.round((deposit * 100) / total), tone: 'info' },
      { label: 'Trả trực tiếp tại cơ sở', count: cash, pct: Math.round((cash * 100) / total), tone: 'warn' },
      ...(other > 0 ? [{ label: 'Phương thức khác', count: other, pct: Math.round((other * 100) / total), tone: 'muted' }] : [])
    ];
  });

  readonly financeSummary = computed(() => {
    const d = this.financeDash() || {};
    return {
      totalGmv: Number(d.totalGmv || 0),
      platformCommission: Number(d.totalCommission || d.platformCommission || 0),
      totalTax: Number(d.totalTax || 0),
      pendingSettlementCount: Number(d.pendingSettlementCount || 0),
      pendingPayoutAmount: Number(d.pendingPayoutAmount || 0),
      settledPayoutAmount: Number(d.settledPayoutAmount || d.totalPaidOut || 0),
      totalTransactions: Number(d.totalTransactions || 0)
    };
  });

  readonly totalGmvDisplay = computed(() => {
    const finGmv = this.financeSummary().totalGmv;
    const bkGmv = this.bookingsGmv();
    return finGmv > 0 ? finGmv : (bkGmv > 0 ? bkGmv : this.grossMerchandiseVolume());
  });

  readonly commissionDisplay = computed(() => {
    const finComm = this.financeSummary().platformCommission;
    return finComm > 0 ? finComm : Math.round(this.totalGmvDisplay() * 0.1);
  });

  readonly pendingSettlementCount = computed(() => this.financeSummary().pendingSettlementCount);

  readonly pendingHostRequests = computed(() =>
    this.upgradeRequests().filter(r => String(r?.status || '').toUpperCase() === 'PENDING').length
  );

  // Blog Analytics
  readonly blogSummary = computed(() => {
    const b = this.blogAnalyticsRaw() || {};
    return {
      totalPosts: Number(b.totalPosts || 0),
      publishedCount: Number(b.publishedCount || 0),
      pendingReviewCount: Number(b.pendingReviewCount || 0),
      agentPostsCount: Number(b.agentPostsCount || 0),
      totalViews: Number(b.totalViews || 0),
      paidRevenueVnd: Number(b.paidRevenueVnd || 0)
    };
  });

  // Support / CSKH Analytics
  readonly supportSummary = computed(() => {
    const s = this.supportAnalyticsRaw() || {};
    return {
      total: Number(s.total || 0),
      open: Number(s.open || 0),
      inProgress: Number(s.inProgress || 0),
      resolved: Number(s.resolved || 0),
      activeTickets: Number(s.open || 0) + Number(s.inProgress || 0),
      urgentActive: Number(s.urgentActive || 0),
      slaBreached: Number(s.slaBreached || 0),
      avgCsat: Number(s.avgCsat || 0),
      ratedCount: Number(s.ratedCount || 0),
      avgFirstResponseMinutes: Number(s.avgFirstResponseMinutes || 0),
      pendingRefunds: Number(s.pendingRefunds || 0),
      totalRefundedAmount: Number(s.totalRefundedAmount || 0)
    };
  });

  readonly activeDestinationsCount = computed(() =>
    this.destinations().filter(d => d?.active !== false).length
  );

  readonly vipOverview = computed(() => {
    const v = this.vipOverviewRaw() || {};
    return {
      totalUsers: Number(v.totalUsers || this.users().length),
      totalVipMembers: Number(v.totalVipMembers || 0),
      totalPointsInCirculation: Number(v.totalPointsInCirculation || 0),
      pendingPassOrders: Number(v.pendingPassOrders || 0),
      tierDistribution: (v.tierDistribution || {}) as Record<string, number>
    };
  });

  readonly pendingVipPassOrders = computed(() => this.vipOverview().pendingPassOrders);

  readonly vipTierRows = computed(() => {
    const dist = this.vipOverview().tierDistribution;
    const total = Math.max(1, this.vipOverview().totalUsers);
    const defs = [
      { code: 'MEMBER', label: 'Thành viên (Member)' },
      { code: 'SILVER', label: 'VIP Bạc (Silver)' },
      { code: 'GOLD', label: 'VIP Vàng (Gold)' },
      { code: 'PLATINUM', label: 'VIP Bạch Kim (Platinum)' },
      { code: 'DIAMOND', label: 'VIP Kim Cương (Diamond)' }
    ];
    return defs.map(d => {
      const count = Number(dist[d.code] || 0);
      return { ...d, count, pct: Math.round((count * 100) / total) };
    });
  });

  private classifyUserGroup(u: any): 'ADMIN' | 'HOST' | 'USER' {
    const r = String(u?.role || '').toUpperCase();
    const sub = String(u?.subRole || '').toUpperCase();
    if (r === 'ADMIN' || r === 'SUPER_ADMIN' || (r.endsWith('_ADMIN') && !r.startsWith('AGENT_'))) {
      return 'ADMIN';
    }
    if (
      r === 'MODERATOR' ||
      r === 'AGENT' ||
      r === 'HOST' ||
      r.startsWith('AGENT_') ||
      r.endsWith('_STAFF') ||
      r === 'PROPERTY_MANAGER' ||
      sub.startsWith('AGENT') ||
      sub.endsWith('_STAFF')
    ) {
      return 'HOST';
    }
    return 'USER';
  }

  private extractDateKey(raw: any): string {
    if (!raw) return '';
    if (Array.isArray(raw) && raw.length >= 3) {
      const y = String(raw[0]).padStart(4, '0');
      const m = String(raw[1]).padStart(2, '0');
      const d = String(raw[2]).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    const str = String(raw).trim();
    if (str.length >= 10 && /^\d{4}-\d{2}-\d{2}/.test(str)) {
      return str.slice(0, 10);
    }
    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, '0');
      const d = String(parsed.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    return '';
  }

  private toLocalDateKey(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  readonly userRoleSummary = computed(() => {
    let admins = 0, hosts = 0, users = 0;
    for (const u of this.users()) {
      const g = this.classifyUserGroup(u);
      if (g === 'ADMIN') admins++;
      else if (g === 'HOST') hosts++;
      else users++;
    }
    return { total: this.users().length, admins, hosts, users };
  });

  readonly userRegistrationSummary = computed(() => {
    const list = this.users();
    const today = new Date();
    const todayKey = this.toLocalDateKey(today);
    const d7 = new Date(today); d7.setDate(today.getDate() - 6);
    const key7 = this.toLocalDateKey(d7);
    const d14 = new Date(today); d14.setDate(today.getDate() - 13);
    const key14 = this.toLocalDateKey(d14);
    const d30 = new Date(today); d30.setDate(today.getDate() - 29);
    const key30 = this.toLocalDateKey(d30);

    let todayCount = 0;
    let last7dCount = 0;
    let prev7dCount = 0;
    let last30dCount = 0;
    let newUsers30d = 0;
    let newHosts30d = 0;
    let newAdmins30d = 0;
    let googleSignups = 0;
    let activeCount = 0;
    let lockedCount = 0;

    for (const u of list) {
      const dk = this.extractDateKey(u?.createdAt);
      const group = this.classifyUserGroup(u);
      const provider = String(u?.authProvider || '').toUpperCase();
      if (provider === 'GOOGLE' || u?.googleId) googleSignups++;
      if (u?.isActive === false) lockedCount++;
      else activeCount++;

      if (!dk) continue;
      if (dk === todayKey) todayCount++;
      if (dk >= key7 && dk <= todayKey) last7dCount++;
      else if (dk >= key14 && dk < key7) prev7dCount++;

      if (dk >= key30 && dk <= todayKey) {
        last30dCount++;
        if (group === 'HOST') newHosts30d++;
        else if (group === 'ADMIN') newAdmins30d++;
        else newUsers30d++;
      }
    }

    const total = list.length;
    const localSignups = Math.max(0, total - googleSignups);
    const growth7dPct = prev7dCount > 0
      ? Math.round(((last7dCount - prev7dCount) * 100) / prev7dCount)
      : (last7dCount > 0 ? 100 : 0);

    const roleTotal = Math.max(1, total);
    const roles = this.userRoleSummary();
    return {
      total,
      todayCount,
      last7dCount,
      prev7dCount,
      growth7dPct,
      last30dCount,
      newUsers30d,
      newHosts30d,
      newAdmins30d,
      googleSignups,
      localSignups,
      googlePct: Math.round((googleSignups * 100) / roleTotal),
      localPct: Math.round((localSignups * 100) / roleTotal),
      activeCount,
      lockedCount,
      usersPct: Math.round((roles.users * 100) / roleTotal),
      hostsPct: Math.round((roles.hosts * 100) / roleTotal),
      adminsPct: Math.round((roles.admins * 100) / roleTotal),
      avgPerDay30d: Math.round((last30dCount * 10) / 30) / 10
    };
  });

  readonly recentNewUsers = computed(() => {
    return [...this.users()]
      .sort((a, b) => {
        const da = this.extractDateKey(a?.createdAt);
        const db = this.extractDateKey(b?.createdAt);
        return db.localeCompare(da) || Number(b?.id || 0) - Number(a?.id || 0);
      })
      .slice(0, 6)
      .map(u => {
        const group = this.classifyUserGroup(u);
        const fullName = [u?.firstName, u?.lastName].filter(Boolean).join(' ').trim();
        const displayName = fullName || u?.username || u?.email || `User #${u?.id}`;
        const provider = String(u?.authProvider || '').toUpperCase() === 'GOOGLE' || u?.googleId ? 'Google' : 'Nội bộ';
        const dk = this.extractDateKey(u?.createdAt);
        const formattedDate = dk ? `${dk.slice(8, 10)}/${dk.slice(5, 7)}/${dk.slice(0, 4)}` : '—';
        return {
          id: u?.id,
          displayName,
          initial: displayName.charAt(0).toUpperCase(),
          username: u?.username || '—',
          email: u?.email || '',
          group,
          roleLabel: group === 'ADMIN' ? 'Quản trị' : (group === 'HOST' ? 'Đối tác Host' : 'Khách hàng'),
          provider,
          createdDate: formattedDate,
          isActive: u?.isActive !== false
        };
      });
  });

  // ===== REAL WEBSITE TRAFFIC & VISITS ANALYTICS =====
  readonly trafficSummary = computed(() => {
    const raw = this.platformSummaryRaw()?.trafficAnalytics;
    const daily30: { dateKey: string; date: string; views: number; uniqueVisitors: number }[] =
      Array.isArray(raw?.dailyTraffic30d) ? raw.dailyTraffic30d : [];

    const fallbackViews = this.totalViewsWeekly() || this.totalListingViews();
    const fallbackUnique = this.totalUniqueVisitorsWeekly();

    const deviceBreakdown: { code: string; label: string; views: number; pct: number }[] =
      Array.isArray(raw?.deviceBreakdown) ? raw.deviceBreakdown : [];
    const topPages: { pageKey: string; label: string; samplePath: string; totalViews: number; viewsToday: number; sharePct: number }[] =
      Array.isArray(raw?.topPages) ? raw.topPages : [];

    return {
      totalViewsAllTime: Number(raw?.totalViewsAllTime ?? fallbackViews),
      totalUniqueAllTime: Number(raw?.totalUniqueAllTime ?? fallbackUnique),
      todayViews: Number(raw?.todayViews ?? 0),
      todayUniqueVisitors: Number(raw?.todayUniqueVisitors ?? 0),
      yesterdayViews: Number(raw?.yesterdayViews ?? 0),
      views7d: Number(raw?.views7d ?? fallbackViews),
      uniqueVisitors7d: Number(raw?.uniqueVisitors7d ?? fallbackUnique),
      prevViews7d: Number(raw?.prevViews7d ?? 0),
      growth7dPct: Number(raw?.growth7dPct ?? 0),
      views30d: Number(raw?.views30d ?? fallbackViews),
      uniqueVisitors30d: Number(raw?.uniqueVisitors30d ?? fallbackUnique),
      avgViewsPerDay7d: Number(raw?.avgViewsPerDay7d ?? 0),
      avgViewsPerDay30d: Number(raw?.avgViewsPerDay30d ?? 0),
      pagesPerVisitor: Number(raw?.pagesPerVisitor ?? 0),
      deviceBreakdown,
      topPages,
      dailyTraffic30d: daily30
    };
  });

  readonly voucherSummary = computed(() => {
    const list = this.vouchers();
    let active = 0, totalUsed = 0, stackable = 0;
    for (const v of list) {
      if (String(v?.status || '').toUpperCase() === 'ACTIVE') active++;
      totalUsed += Number(v?.usedCount || 0);
      const isStack = v?.stackableWithVip !== undefined && v?.stackableWithVip !== null
        ? Boolean(v.stackableWithVip)
        : (v?.targetFeature === 'VIP_LOYALTY' || (v?.targetFeature !== 'FLASH_DEAL' && Number(v?.discountPercent || 0) < 20));
      if (isStack) stackable++;
    }
    return { total: list.length, active, totalUsed, stackable };
  });

  readonly totalListingViews = computed(() =>
    this.listings().reduce((s, l) => s + Number(l?.viewsCount || 0), 0)
  );

  readonly boostedListingsCount = computed(() =>
    this.listings().filter(l => Boolean(l?.isBoosted || (l?.boostPriorityScore && l.boostPriorityScore > 0))).length
  );

  readonly totalReviewsCount = computed(() =>
    this.listings().reduce((s, l) => s + Number(l?.reviewsCount || 0), 0)
  );

  readonly avgListingRating = computed(() => {
    const rated = this.listings().filter(l => Number(l?.rating || 0) > 0);
    if (rated.length === 0) return 0;
    const sum = rated.reduce((s, l) => s + Number(l.rating || 0), 0);
    return sum / rated.length;
  });

  readonly bookingsWithVoucherCount = computed(() =>
    this.bookings().filter(b => Boolean(b?.voucherCode && String(b.voucherCode).trim())).length
  );

  readonly voucherAdoptionRate = computed(() => {
    const total = this.totalBookingsCount();
    return total > 0 ? Math.round((this.bookingsWithVoucherCount() * 100) / total) : 0;
  });

  readonly totalDiscountGiven = computed(() =>
    this.nonCancelledBookings().reduce((s, b) => s + Number(b?.discountAmount || 0), 0)
  );

  readonly realPropertyCategories = computed(() => {
    const props = this.properties();
    const total = Math.max(1, props.length);
    const labelMap: Record<string, string> = {
      HOTEL: 'Khách sạn (Hotel)',
      HOMESTAY: 'Homestay',
      VILLA: 'Biệt thự (Villa)',
      RESORT: 'Resort / Nghỉ dưỡng',
      RENTAL_HOUSE: 'Nhà nguyên căn / Căn hộ'
    };
    const counts = new Map<string, number>();
    for (const p of props) {
      const t = String(p?.propertyType || 'HOTEL').toUpperCase();
      counts.set(t, (counts.get(t) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([code, count]) => ({
        code,
        label: labelMap[code] || code,
        count,
        pct: Math.round((count * 100) / total)
      }))
      .sort((a, b) => b.count - a.count);
  });

  readonly coveredCitiesCount = computed(() => {
    const set = new Set<string>();
    for (const p of this.properties()) {
      const c = String(p?.city || '').trim();
      if (c) set.add(c.toLowerCase());
    }
    return set.size;
  });

  readonly aiSummary = computed(() => {
    const cfg = this.aiConfigRaw();
    if (!cfg) return { provider: '—', model: 'Chưa cấu hình' };
    const provider = String(cfg.activeProvider || 'GEMINI').toUpperCase();
    const model = provider === 'OLLAMA' ? (cfg.ollamaModel || 'ollama') : (cfg.geminiModel || 'gemini');
    return { provider, model };
  });

  readonly jobSummary = computed(() => ({
    engineEnabled: Boolean(this.jobStatusRaw()?.engineEnabled)
  }));

  readonly fleetServices = computed<any[]>(() => {
    const f = this.fleetRaw();
    return Array.isArray(f?.services) ? f.services : [];
  });

  readonly fleetSummary = computed(() => {
    const list = this.fleetServices();
    const running = list.filter(s => s?.running).length;
    const totalRamMb = list.reduce((sum, s) => sum + (s?.running ? Number(s?.actualRssMb || 0) : 0), 0);
    return { total: list.length, running, totalRamMb };
  });

  // ===== DEDICATED DAILY NEW USER REGISTRATIONS CHART (7D / 14D / 30D) =====
  readonly dailyRegistrationSeries = computed(() => {
    const days = this.regChartDays();
    const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const today = new Date();
    const buckets: {
      dateKey: string;
      label: string;
      shortDate: string;
      total: number;
      customers: number;
      hosts: number;
      admins: number;
    }[] = [];

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      buckets.push({
        dateKey: `${y}-${m}-${day}`,
        label: i === 0 ? 'Hôm nay' : dayNames[d.getDay()],
        shortDate: `${day}/${m}`,
        total: 0,
        customers: 0,
        hosts: 0,
        admins: 0
      });
    }

    const map = new Map(buckets.map(b => [b.dateKey, b]));
    for (const u of this.users()) {
      const dk = this.extractDateKey(u?.createdAt);
      const b = map.get(dk);
      if (!b) continue;
      b.total++;
      const g = this.classifyUserGroup(u);
      if (g === 'HOST') b.hosts++;
      else if (g === 'ADMIN') b.admins++;
      else b.customers++;
    }

    const maxVal = Math.max(1, ...buckets.map(b => b.total));
    return buckets.map(b => ({
      ...b,
      heightPct: b.total > 0 ? Math.max(10, Math.round((b.total * 100) / maxVal)) : 0
    }));
  });

  readonly regSeriesTotal = computed(() =>
    this.dailyRegistrationSeries().reduce((s, p) => s + p.total, 0)
  );

  // ===== DEDICATED DAILY TRAFFIC CHART (7D / 14D / 30D) =====
  readonly dailyTrafficSeries = computed(() => {
    const days = this.trafficChartDays();
    const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const today = new Date();
    const byDate = new Map<string, { views: number; uniqueVisitors: number }>();
    for (const t of this.trafficSummary().dailyTraffic30d) {
      byDate.set(String(t?.dateKey || '').slice(0, 10), {
        views: Number(t?.views || 0),
        uniqueVisitors: Number(t?.uniqueVisitors || 0)
      });
    }

    const buckets: {
      dateKey: string;
      label: string;
      shortDate: string;
      views: number;
      uniqueVisitors: number;
    }[] = [];

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dk = `${y}-${m}-${day}`;
      const hit = byDate.get(dk);
      buckets.push({
        dateKey: dk,
        label: i === 0 ? 'Hôm nay' : dayNames[d.getDay()],
        shortDate: `${day}/${m}`,
        views: hit?.views || 0,
        uniqueVisitors: hit?.uniqueVisitors || 0
      });
    }

    const maxViews = Math.max(1, ...buckets.map(b => b.views));
    return buckets.map(b => ({
      ...b,
      heightPct: b.views > 0 ? Math.max(10, Math.round((b.views * 100) / maxViews)) : 0,
      uniquePct: b.uniqueVisitors > 0 ? Math.max(6, Math.round((b.uniqueVisitors * 100) / maxViews)) : 0
    }));
  });

  readonly trafficSeriesTotalViews = computed(() =>
    this.dailyTrafficSeries().reduce((s, p) => s + p.views, 0)
  );

  // ===== MULTI-RANGE CHART (7D / 14D / 30D) =====
  readonly trendSeries = computed<DailyStatPoint[]>(() => {
    const days = this.chartDays();
    const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const today = new Date();
    const buckets: {
      dateKey: string;
      label: string;
      shortDate: string;
      bookings: number;
      revenue: number;
      registrations: number;
      views: number;
      uniqueVisitors: number;
    }[] = [];

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      buckets.push({
        dateKey: `${y}-${m}-${day}`,
        label: i === 0 ? 'Hôm nay' : dayNames[d.getDay()],
        shortDate: `${day}/${m}`,
        bookings: 0,
        revenue: 0,
        registrations: 0,
        views: 0,
        uniqueVisitors: 0
      });
    }
    const map = new Map(buckets.map(b => [b.dateKey, b]));

    for (const bk of this.nonCancelledBookings()) {
      const rawDate = this.extractDateKey(bk?.createdAt || bk?.checkInDate);
      const bucket = map.get(rawDate);
      if (bucket) {
        bucket.bookings++;
        bucket.revenue += Number(bk?.totalAmount || 0);
      }
    }

    for (const u of this.users()) {
      const rawDate = this.extractDateKey(u?.createdAt);
      const bucket = map.get(rawDate);
      if (bucket) {
        bucket.registrations++;
      }
    }

    for (const t of this.trafficSummary().dailyTraffic30d) {
      const dk = String(t?.dateKey || '').slice(0, 10);
      const bucket = map.get(dk);
      if (bucket) {
        bucket.views = Number(t?.views || 0);
        bucket.uniqueVisitors = Number(t?.uniqueVisitors || 0);
      }
    }

    const metric = this.chartMetric();
    const getVal = (b: typeof buckets[number]) => {
      if (metric === 'REVENUE') return b.revenue;
      if (metric === 'BOOKINGS') return b.bookings;
      if (metric === 'REGISTRATIONS') return b.registrations;
      return b.views;
    };

    const maxVal = Math.max(1, ...buckets.map(getVal));
    return buckets.map(b => {
      const v = getVal(b);
      return { ...b, heightPct: v > 0 ? Math.max(8, Math.round((v * 100) / maxVal)) : 0 };
    });
  });

  readonly trendTotalBookings = computed(() =>
    this.trendSeries().reduce((s, p) => s + p.bookings, 0)
  );

  readonly trendTotalRevenue = computed(() =>
    this.trendSeries().reduce((s, p) => s + p.revenue, 0)
  );

  readonly trendTotalRegistrations = computed(() =>
    this.trendSeries().reduce((s, p) => s + p.registrations, 0)
  );

  readonly trendTotalViews = computed(() =>
    this.trendSeries().reduce((s, p) => s + p.views, 0)
  );

  readonly trendTotalUniqueVisitors = computed(() =>
    this.trendSeries().reduce((s, p) => s + p.uniqueVisitors, 0)
  );

  readonly trendDailyAverage = computed(() => {
    const days = this.chartDays();
    if (days <= 0) return 0;
    const m = this.chartMetric();
    if (m === 'REGISTRATIONS') return Math.round((this.trendTotalRegistrations() * 10) / days) / 10;
    if (m === 'TRAFFIC') return Math.round(this.trendTotalViews() / days);
    if (m === 'BOOKINGS') return Math.round((this.trendTotalBookings() * 10) / days) / 10;
    return Math.round(this.trendTotalRevenue() / days);
  });

  readonly trendPeakPoint = computed<DailyStatPoint | null>(() => {
    const series = this.trendSeries();
    if (series.length === 0) return null;
    const metric = this.chartMetric();
    const getVal = (p: DailyStatPoint) => {
      if (metric === 'REVENUE') return p.revenue;
      if (metric === 'BOOKINGS') return p.bookings;
      if (metric === 'REGISTRATIONS') return p.registrations;
      return p.views;
    };
    let peak = series[0];
    for (const p of series) {
      if (getVal(p) > getVal(peak)) peak = p;
    }
    return getVal(peak) > 0 ? peak : null;
  });

  getChartHeadline(): string {
    const d = this.chartDays();
    const m = this.chartMetric();
    if (m === 'REGISTRATIONS') return `Xu hướng Đăng ký Tài khoản mới (${d} ngày gần nhất)`;
    if (m === 'TRAFFIC') return `Xu hướng Lượt truy cập & Khách ghé thăm (${d} ngày gần nhất)`;
    if (m === 'BOOKINGS') return `Xu hướng Số đơn Đặt phòng (${d} ngày gần nhất)`;
    return `Xu hướng Doanh thu & Đơn đặt phòng (${d} ngày gần nhất)`;
  }

  getChartSubtitle(): string {
    const m = this.chartMetric();
    if (m === 'REGISTRATIONS') return 'Thống kê số lượng tài khoản đăng ký mới mỗi ngày trên toàn hệ thống SmartStay.';
    if (m === 'TRAFFIC') return 'Tổng lượt xem trang (Page Views) và khách truy cập duy nhất (Unique Visitors) ghi nhận thực tế.';
    return 'Dữ liệu đơn đặt phòng hợp lệ thực tế (loại trừ đơn đã hủy).';
  }

  getBarTooltip(pt: DailyStatPoint): string {
    const m = this.chartMetric();
    if (m === 'REGISTRATIONS') {
      return `${pt.label} (${pt.shortDate}): +${pt.registrations} tài khoản đăng ký mới`;
    }
    if (m === 'TRAFFIC') {
      return `${pt.label} (${pt.shortDate}): ${pt.views.toLocaleString('vi-VN')} lượt xem · ${pt.uniqueVisitors.toLocaleString('vi-VN')} khách duy nhất`;
    }
    return `${pt.label} (${pt.shortDate}): ${pt.bookings} đơn · ${pt.revenue.toLocaleString('vi-VN')}đ`;
  }

  formatCompactCount(val: number): string {
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
    if (val >= 1_000) return `${(val / 1_000).toFixed(1)}k`;
    return String(val);
  }

  // ===== TOP PERFORMING LISTINGS =====
  readonly topPerformingListings = computed(() => {
    const propById = new Map<number, any>();
    for (const p of this.properties()) propById.set(Number(p.id), p);

    return [...this.listings()]
      .map(l => {
        const prop = propById.get(Number(l?.propertyId));
        return {
          id: l.id,
          title: l.title || l.roomTypeName || prop?.name || `Tin #${l.id}`,
          propertyName: l.propertyName || prop?.name || 'Cơ sở lưu trú',
          city: l.city || prop?.city || 'Việt Nam',
          viewsCount: Number(l?.viewsCount || 0),
          rating: Number(l?.rating || 0),
          reviewsCount: Number(l?.reviewsCount || 0),
          pricePerNight: Number(l?.pricePerNight || l?.basePrice || 0),
          isBoosted: Boolean(l?.isBoosted || (l?.boostPriorityScore && l.boostPriorityScore > 0))
        };
      })
      .sort((a, b) => b.viewsCount - a.viewsCount || b.rating - a.rating)
      .slice(0, 5);
  });

  // ===== RECENT LIVE BOOKINGS FEED =====
  readonly recentBookingsFeed = computed(() => {
    const propById = new Map<number, any>();
    for (const p of this.properties()) propById.set(Number(p.id), p);

    return [...this.bookings()]
      .sort((a, b) => {
        const da = String(a?.createdAt || a?.checkInDate || '');
        const db = String(b?.createdAt || b?.checkInDate || '');
        return db.localeCompare(da) || Number(b?.id || 0) - Number(a?.id || 0);
      })
      .slice(0, 5)
      .map(b => {
        const prop = propById.get(Number(b?.propertyId));
        return {
          id: b.id,
          code: b.bookingCode || `#BK-${b.id}`,
          guestName: b.guestName || b.customerName || 'Khách hàng',
          propertyName: b.propertyName || prop?.name || `Cơ sở #${b.propertyId || '—'}`,
          checkInDate: String(b.checkInDate || '').slice(0, 10),
          totalAmount: Number(b.totalAmount || 0),
          status: String(b.status || 'PENDING').toUpperCase()
        };
      });
  });

  // ===== MARKET BREAKDOWN: CITY & PROPERTY =====
  readonly cityMarketRows = computed<MarketRow[]>(() => {
    const propById = new Map<number, any>();
    const cityMap = new Map<string, { props: Set<number>; bookings: number; completed: number; validCount: number; revenue: number }>();

    for (const p of this.properties()) {
      propById.set(Number(p.id), p);
      const city = String(p?.city || 'Khác').trim() || 'Khác';
      if (!cityMap.has(city)) cityMap.set(city, { props: new Set(), bookings: 0, completed: 0, validCount: 0, revenue: 0 });
      cityMap.get(city)!.props.add(Number(p.id));
    }

    for (const b of this.bookings()) {
      const prop = propById.get(Number(b?.propertyId));
      const city = String(prop?.city || 'Khác').trim() || 'Khác';
      if (!cityMap.has(city)) cityMap.set(city, { props: new Set(), bookings: 0, completed: 0, validCount: 0, revenue: 0 });
      const entry = cityMap.get(city)!;
      entry.bookings++;
      const st = String(b?.status || '').toUpperCase();
      if (st === 'CHECKED_OUT') entry.completed++;
      if (st !== 'CANCELLED') {
        entry.validCount++;
        entry.revenue += Number(b?.totalAmount || 0);
      }
    }

    const totalRev = Math.max(1, Array.from(cityMap.values()).reduce((s, e) => s + e.revenue, 0));
    return Array.from(cityMap.entries())
      .map(([city, e]) => ({
        name: city,
        subLabel: '',
        propertiesCount: e.props.size,
        bookingsCount: e.bookings,
        completedCount: e.completed,
        completionRate: e.bookings > 0 ? Math.round((e.completed * 100) / e.bookings) : 0,
        revenue: e.revenue,
        aov: e.validCount > 0 ? Math.round(e.revenue / e.validCount) : 0,
        sharePct: e.revenue > 0 ? Math.round((e.revenue * 100) / totalRev) : 0
      }))
      .sort((a, b) => b.revenue - a.revenue || b.bookingsCount - a.bookingsCount || b.propertiesCount - a.propertiesCount);
  });

  readonly propertyMarketRows = computed<MarketRow[]>(() => {
    const propMap = new Map<number, { name: string; subLabel: string; bookings: number; completed: number; validCount: number; revenue: number }>();
    for (const p of this.properties()) {
      propMap.set(Number(p.id), {
        name: p.name || `Cơ sở #${p.id}`,
        subLabel: [p.propertyType, p.city].filter(Boolean).join(' · '),
        bookings: 0,
        completed: 0,
        validCount: 0,
        revenue: 0
      });
    }
    for (const b of this.bookings()) {
      const pid = Number(b?.propertyId || 0);
      if (!propMap.has(pid)) {
        propMap.set(pid, { name: `Cơ sở #${pid}`, subLabel: '', bookings: 0, completed: 0, validCount: 0, revenue: 0 });
      }
      const entry = propMap.get(pid)!;
      entry.bookings++;
      const st = String(b?.status || '').toUpperCase();
      if (st === 'CHECKED_OUT') entry.completed++;
      if (st !== 'CANCELLED') {
        entry.validCount++;
        entry.revenue += Number(b?.totalAmount || 0);
      }
    }
    const totalRev = Math.max(1, Array.from(propMap.values()).reduce((s, e) => s + e.revenue, 0));
    return Array.from(propMap.values())
      .map(e => ({
        name: e.name,
        subLabel: e.subLabel,
        propertiesCount: 1,
        bookingsCount: e.bookings,
        completedCount: e.completed,
        completionRate: e.bookings > 0 ? Math.round((e.completed * 100) / e.bookings) : 0,
        revenue: e.revenue,
        aov: e.validCount > 0 ? Math.round(e.revenue / e.validCount) : 0,
        sharePct: e.revenue > 0 ? Math.round((e.revenue * 100) / totalRev) : 0
      }))
      .sort((a, b) => b.revenue - a.revenue || b.bookingsCount - a.bookingsCount);
  });

  readonly activeMarketRows = computed(() => {
    const base = this.marketView() === 'CITY' ? this.cityMarketRows() : this.propertyMarketRows();
    const q = this.marketSearch().trim().toLowerCase();
    if (!q) return base;
    return base.filter(r => `${r.name} ${r.subLabel}`.toLowerCase().includes(q));
  });

  readonly paginatedMarketRows = computed(() =>
    slicePage(this.activeMarketRows(), this.pageIndex(), this.pageSize())
  );

  formatCompactVnd(val: number): string {
    if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1)}tỷ`;
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}tr`;
    if (val >= 1_000) return `${Math.round(val / 1_000)}k`;
    return val > 0 ? String(val) : '0';
  }

  getBookingStatusLabel(st: string): string {
    const map: Record<string, string> = {
      PENDING: 'Chờ xác nhận',
      CONFIRMED: 'Đã xác nhận',
      CHECKED_IN: 'Đang lưu trú',
      CHECKED_OUT: 'Hoàn tất',
      CANCELLED: 'Đã hủy'
    };
    return map[st] || st;
  }
}
