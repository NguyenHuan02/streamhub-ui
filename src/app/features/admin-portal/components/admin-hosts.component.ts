import { Component, Input, Output, EventEmitter, OnInit, WritableSignal, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';

export interface EnrichedHostItem {
  id: number;
  propertyName: string;
  propertyType: string;
  city: string;
  address: string;
  fullName: string;
  username: string;
  phone: string;
  email: string;
  ownerUserId?: number | null;
  totalRooms: number;
  availableRooms: number;
  occupiedRooms: number;
  listingsCount: number;
  totalViews: number;
  bookingsCount: number;
  completedBookings: number;
  gmvRevenue: number;
  avgRating: number;
  reviewsCount: number;
  complaintsCount: number;
  complaintSubjects: string[];
  status: 'ACTIVE' | 'SUSPENDED';
  joinedDate: string;
  planCode: string;
  planName: string;
  planMonthlyPrice: number;
  maxRooms: number;
  maxStaff: number;
  staffCount: number;
  rawHostRef?: any;
}

@Component({
  selector: 'app-admin-hosts',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  templateUrl: './admin-hosts.component.html',
  styleUrls: ['./admin-hosts.component.css']
})
export class AdminHostsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  @Input() canEdit = true;
  @Input() totalHostsCount: () => number = () => 0;
  @Input() activeHostsCount: () => number = () => 0;
  @Input() suspendedHostsCount: () => number = () => 0;
  @Input() hostSearchQuery!: WritableSignal<string>;
  @Input() hostTypeFilter!: WritableSignal<string>;
  @Input() hostStatusFilter!: WritableSignal<string>;
  @Input() filteredHosts: any[] = [];

  @Output() onSuspendHost = new EventEmitter<any>();
  @Output() onReactivateHost = new EventEmitter<any>();

  // Live datasets
  loading = signal<boolean>(false);
  lastUpdated = signal<Date | null>(null);
  private propertiesRaw = signal<any[]>([]);
  private roomsRaw = signal<any[]>([]);
  private bookingsRaw = signal<any[]>([]);
  private listingsRaw = signal<any[]>([]);
  private usersRaw = signal<any[]>([]);
  private ticketsRaw = signal<any[]>([]);
  private subscriptionsRaw = signal<any[]>([]);

  // Local status overrides so Suspend/Reactivate reflects immediately
  private statusOverrides = signal<Record<number, 'ACTIVE' | 'SUSPENDED'>>({});

  // UI filters & sorting
  searchQuery = signal<string>('');
  statusTab = signal<'ALL' | 'ACTIVE' | 'SUSPENDED' | 'COMPLAINTS'>('ALL');
  typeFilter = signal<string>('ALL');
  cityFilter = signal<string>('ALL');
  planFilter = signal<string>('ALL');
  sortBy = signal<'GMV_DESC' | 'ROOMS_DESC' | 'RATING_DESC' | 'BOOKINGS_DESC' | 'NAME_ASC'>('GMV_DESC');

  // Pagination & detail modal
  pageIndex = signal<number>(0);
  pageSize = signal<number>(10);
  selectedHost = signal<EnrichedHostItem | null>(null);

  ngOnInit(): void {
    this.loadHostDatasets();
  }

  loadHostDatasets(): void {
    this.loading.set(true);
    forkJoin({
      properties: this.http.get<any[]>(`${this.api}/stay-manager/properties`).pipe(catchError(() => of([]))),
      rooms: this.http.get<any[]>(`${this.api}/stay-manager/rooms`).pipe(catchError(() => of([]))),
      bookings: this.http.get<any[]>(`${this.api}/stay-manager/bookings`).pipe(catchError(() => of([]))),
      listings: this.http.get<any[]>(`${this.api}/stay-manager/marketplace-listings?includeSuspended=true`).pipe(catchError(() => of([]))),
      users: this.http.get<any[]>(`${this.api}/users`).pipe(catchError(() => of([]))),
      tickets: this.http.get<any[]>(`${this.api}/support/tickets`).pipe(catchError(() => of([]))),
      subscriptionsRes: this.http.get<any>(`${this.api}/finance/admin/subscriptions`).pipe(catchError(() => of(null)))
    }).subscribe({
      next: res => {
        this.propertiesRaw.set(Array.isArray(res.properties) ? res.properties : []);
        this.roomsRaw.set(Array.isArray(res.rooms) ? res.rooms : []);
        this.bookingsRaw.set(Array.isArray(res.bookings) ? res.bookings : []);
        this.listingsRaw.set(Array.isArray(res.listings) ? res.listings : []);
        this.usersRaw.set(Array.isArray(res.users) ? res.users : []);
        this.ticketsRaw.set(Array.isArray(res.tickets) ? res.tickets : []);
        this.subscriptionsRaw.set(Array.isArray(res.subscriptionsRes?.subscriptions) ? res.subscriptionsRes.subscriptions : []);
        this.lastUpdated.set(new Date());
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  readonly enrichedHosts = computed<EnrichedHostItem[]>(() => {
    const props = this.propertiesRaw();
    const rooms = this.roomsRaw();
    const bookings = this.bookingsRaw();
    const listings = this.listingsRaw();
    const users = this.usersRaw();
    const tickets = this.ticketsRaw();
    const subs = this.subscriptionsRaw();
    const overrides = this.statusOverrides();

    const subByHostId = new Map<string, any>();
    for (const s of subs) {
      if (s?.hostId != null) subByHostId.set(String(s.hostId), s);
    }

    const staffCountByParent = new Map<number, number>();
    for (const u of users) {
      if (u?.parentAgentId != null && u?.validFlag !== 2) {
        const pidNum = Number(u.parentAgentId);
        staffCountByParent.set(pidNum, (staffCountByParent.get(pidNum) || 0) + 1);
      }
    }

    if (props.length === 0 && this.filteredHosts?.length > 0) {
      return this.filteredHosts.map(h => ({
        id: Number(h.id || 0),
        propertyName: h.propertyName || 'Cơ sở đối tác',
        propertyType: String(h.propertyType || 'HOTEL').toUpperCase(),
        city: h.city || 'Việt Nam',
        address: h.address || '',
        fullName: h.fullName || 'Chủ cơ sở',
        username: h.username || '',
        phone: h.phone || '—',
        email: h.email || '—',
        totalRooms: Number(h.totalRooms || 0),
        availableRooms: 0,
        occupiedRooms: 0,
        listingsCount: 0,
        totalViews: 0,
        bookingsCount: 0,
        completedBookings: 0,
        gmvRevenue: 0,
        avgRating: Number(h.avgRating || 0),
        reviewsCount: 0,
        complaintsCount: Number(h.complaintsCount || 0),
        complaintSubjects: [],
        status: overrides[h.id] || (h.status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE'),
        joinedDate: h.joinedDate || '',
        planCode: 'FREE',
        planName: 'Free',
        planMonthlyPrice: 0,
        maxRooms: 20,
        maxStaff: 5,
        staffCount: 0,
        rawHostRef: h
      }));
    }

    const userById = new Map<number, any>();
    for (const u of users) {
      if (u?.id != null) userById.set(Number(u.id), u);
    }

    const parentHostById = new Map<number, any>();
    for (const h of this.filteredHosts || []) {
      if (h?.id != null) parentHostById.set(Number(h.id), h);
    }

    return props.map(p => {
      const pid = Number(p.id);
      const owner =
        (p.agentId != null ? userById.get(Number(p.agentId)) : null) ||
        users.find(u => u?.propertyName && String(u.propertyName).toLowerCase() === String(p.name || '').toLowerCase());

      const propRooms = rooms.filter(r => Number(r?.propertyId) === pid);
      const availableRooms = propRooms.filter(r => String(r?.status || '').toUpperCase() === 'AVAILABLE').length;
      const occupiedRooms = propRooms.filter(r => {
        const st = String(r?.status || '').toUpperCase();
        return st === 'OCCUPIED' || st === 'BOOKED';
      }).length;

      const propListings = listings.filter(l => Number(l?.propertyId) === pid);
      const totalViews = propListings.reduce((s, l) => s + Number(l?.viewsCount || 0), 0);
      const reviewsCount = propListings.reduce((s, l) => s + Number(l?.reviewsCount || 0), 0);
      const ratedListings = propListings.filter(l => Number(l?.rating || 0) > 0);
      const avgRating = ratedListings.length > 0
        ? ratedListings.reduce((s, l) => s + Number(l.rating || 0), 0) / ratedListings.length
        : 0;

      const propBookings = bookings.filter(b => Number(b?.propertyId) === pid);
      const completedBookings = propBookings.filter(b => String(b?.status || '').toUpperCase() === 'CHECKED_OUT').length;
      const gmvRevenue = propBookings
        .filter(b => String(b?.status || '').toUpperCase() !== 'CANCELLED')
        .reduce((s, b) => s + Number(b?.totalAmount || 0), 0);

      const propNameLower = String(p.name || '').trim().toLowerCase();
      const propComplaints = tickets.filter(t => {
        const tProp = String(t?.propertyName || '').trim().toLowerCase();
        const isComplaint = String(t?.ticketType || '').toUpperCase() === 'COMPLAINT' ||
          String(t?.ticketType || '').toUpperCase() === 'REFUND_CLAIM' ||
          String(t?.category || '').toUpperCase() === 'COMPLAINT';
        return propNameLower && tProp === propNameLower && isComplaint;
      });

      const parentRef = parentHostById.get(pid);
      const ownerLocked = owner && (owner.isActive === false || String(owner.status || '').toUpperCase() === 'LOCKED' || owner.validFlag === 0);
      const baseStatus: 'ACTIVE' | 'SUSPENDED' =
        parentRef?.status === 'SUSPENDED' || ownerLocked ? 'SUSPENDED' : 'ACTIVE';
      const status = overrides[pid] ?? baseStatus;

      const fullName = owner
        ? (`${owner.firstName || ''} ${owner.lastName || ''}`.trim() || owner.fullName || owner.username)
        : (p.ownerName || p.name || 'Chủ cơ sở');

      const resolvedHostId = owner?.id ? Number(owner.id) : (p.agentId ? Number(p.agentId) : null);
      const sub = resolvedHostId != null ? subByHostId.get(String(resolvedHostId)) : null;
      const staffCount = resolvedHostId != null ? (staffCountByParent.get(resolvedHostId) || 0) : 0;

      return {
        id: pid,
        propertyName: p.name || `Cơ sở #${pid}`,
        propertyType: String(p.propertyType || 'HOTEL').toUpperCase(),
        city: String(p.city || 'Chưa cập nhật').trim(),
        address: String(p.address || '').trim(),
        fullName,
        username: owner?.username || '',
        phone: p.phone || owner?.phoneNumber || owner?.phone || '—',
        email: owner?.email || '—',
        ownerUserId: resolvedHostId,
        totalRooms: propRooms.length || Number(p.totalRooms || 0),
        availableRooms,
        occupiedRooms,
        listingsCount: propListings.length,
        totalViews,
        bookingsCount: propBookings.length,
        completedBookings,
        gmvRevenue,
        avgRating,
        reviewsCount,
        complaintsCount: propComplaints.length,
        complaintSubjects: propComplaints.slice(0, 5).map(t => t.subject || t.ticketCode || 'Khiếu nại'),
        status,
        joinedDate: p.createdAt ? String(p.createdAt).slice(0, 10) : '—',
        planCode: String(sub?.planCode || 'FREE').toUpperCase(),
        planName: sub?.planName || 'Free',
        planMonthlyPrice: Number(sub?.monthlyPrice || 0),
        maxRooms: Number(sub?.maxRooms || 20),
        maxStaff: Number(sub?.maxStaff || 5),
        staffCount,
        rawHostRef: parentRef || { id: pid, propertyName: p.name, status }
      };
    });
  });

  // Dynamic city list for filter
  readonly availableCities = computed<string[]>(() => {
    const set = new Set<string>();
    for (const h of this.enrichedHosts()) {
      if (h.city && h.city !== 'Chưa cập nhật') set.add(h.city);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  });

  // KPI metrics
  readonly kpiMetrics = computed(() => {
    const all = this.enrichedHosts();
    const total = all.length;
    const active = all.filter(h => h.status === 'ACTIVE').length;
    const suspended = all.filter(h => h.status === 'SUSPENDED').length;
    const withComplaints = all.filter(h => h.complaintsCount > 0).length;
    const totalComplaints = all.reduce((s, h) => s + h.complaintsCount, 0);
    const totalRooms = all.reduce((s, h) => s + h.totalRooms, 0);
    const totalGmv = all.reduce((s, h) => s + h.gmvRevenue, 0);
    const rated = all.filter(h => h.avgRating > 0);
    const avgRating = rated.length > 0
      ? rated.reduce((s, h) => s + h.avgRating, 0) / rated.length
      : 0;
    const activeRate = total > 0 ? Math.round((active * 100) / total) : 0;
    return {
      total,
      active,
      suspended,
      withComplaints,
      totalComplaints,
      totalRooms,
      totalGmv,
      avgRating,
      activeRate,
      coveredCities: this.availableCities().length
    };
  });

  // Filtered + Sorted list
  readonly displayHosts = computed<EnrichedHostItem[]>(() => {
    let list = [...this.enrichedHosts()];
    const q = this.searchQuery().trim().toLowerCase();
    const tab = this.statusTab();
    const type = this.typeFilter();
    const city = this.cityFilter();
    const plan = this.planFilter();

    if (tab === 'ACTIVE') list = list.filter(h => h.status === 'ACTIVE');
    else if (tab === 'SUSPENDED') list = list.filter(h => h.status === 'SUSPENDED');
    else if (tab === 'COMPLAINTS') list = list.filter(h => h.complaintsCount > 0);

    if (type !== 'ALL') {
      list = list.filter(h => h.propertyType === type);
    }
    if (city !== 'ALL') {
      list = list.filter(h => h.city === city);
    }
    if (plan !== 'ALL') {
      list = list.filter(h => h.planCode === plan);
    }
    if (q) {
      list = list.filter(h =>
        `${h.propertyName} ${h.fullName} ${h.username} ${h.phone} ${h.email} ${h.city} ${h.address} ${h.planName} ${h.planCode}`
          .toLowerCase()
          .includes(q)
      );
    }

    const sort = this.sortBy();
    list.sort((a, b) => {
      if (sort === 'GMV_DESC') return b.gmvRevenue - a.gmvRevenue || b.bookingsCount - a.bookingsCount;
      if (sort === 'ROOMS_DESC') return b.totalRooms - a.totalRooms || b.listingsCount - a.listingsCount;
      if (sort === 'RATING_DESC') return b.avgRating - a.avgRating || b.reviewsCount - a.reviewsCount;
      if (sort === 'BOOKINGS_DESC') return b.bookingsCount - a.bookingsCount || b.gmvRevenue - a.gmvRevenue;
      return a.propertyName.localeCompare(b.propertyName, 'vi');
    });

    return list;
  });

  readonly paginatedHosts = computed<EnrichedHostItem[]>(() =>
    slicePage(this.displayHosts(), this.pageIndex(), this.pageSize())
  );

  setStatusTab(tab: 'ALL' | 'ACTIVE' | 'SUSPENDED' | 'COMPLAINTS'): void {
    this.statusTab.set(tab);
    this.pageIndex.set(0);
  }

  onSearchChange(val: string): void {
    this.searchQuery.set(val);
    if (this.hostSearchQuery) this.hostSearchQuery.set(val);
    this.pageIndex.set(0);
  }

  onTypeChange(val: string): void {
    this.typeFilter.set(val);
    if (this.hostTypeFilter) this.hostTypeFilter.set(val);
    this.pageIndex.set(0);
  }

  onCityChange(val: string): void {
    this.cityFilter.set(val);
    this.pageIndex.set(0);
  }

  onPlanChange(val: string): void {
    this.planFilter.set(val);
    this.pageIndex.set(0);
  }

  onSortChange(val: 'GMV_DESC' | 'ROOMS_DESC' | 'RATING_DESC' | 'BOOKINGS_DESC' | 'NAME_ASC'): void {
    this.sortBy.set(val);
    this.pageIndex.set(0);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.statusTab.set('ALL');
    this.typeFilter.set('ALL');
    this.cityFilter.set('ALL');
    this.planFilter.set('ALL');
    this.sortBy.set('GMV_DESC');
    this.pageIndex.set(0);
  }

  hasActiveFilters(): boolean {
    return (
      this.searchQuery().trim().length > 0 ||
      this.statusTab() !== 'ALL' ||
      this.typeFilter() !== 'ALL' ||
      this.planFilter() !== 'ALL' ||
      this.cityFilter() !== 'ALL'
    );
  }

  triggerSuspend(h: EnrichedHostItem): void {
    this.onSuspendHost.emit(h.rawHostRef || h);
    if (h.rawHostRef?.status === 'SUSPENDED' || !this.onSuspendHost.observed) {
      this.statusOverrides.update(map => ({ ...map, [h.id]: 'SUSPENDED' }));
      if (this.selectedHost()?.id === h.id) {
        this.selectedHost.set({ ...h, status: 'SUSPENDED' });
      }
    }
  }

  triggerReactivate(h: EnrichedHostItem): void {
    this.onReactivateHost.emit(h.rawHostRef || h);
    this.statusOverrides.update(map => ({ ...map, [h.id]: 'ACTIVE' }));
    if (this.selectedHost()?.id === h.id) {
      this.selectedHost.set({ ...h, status: 'ACTIVE' });
    }
  }

  openHostDetail(h: EnrichedHostItem): void {
    this.selectedHost.set(h);
  }

  closeHostDetail(): void {
    this.selectedHost.set(null);
  }

  getPropertyTypeLabel(type: string): string {
    const map: Record<string, string> = {
      HOTEL: 'Khách sạn',
      HOMESTAY: 'Homestay',
      RESORT: 'Resort',
      VILLA: 'Biệt thự (Villa)',
      RENTAL_HOUSE: 'Nhà nguyên căn',
      APARTMENT: 'Căn hộ dịch vụ'
    };
    return map[String(type || '').toUpperCase()] || type || 'Cơ sở lưu trú';
  }

  getInitials(name: string): string {
    const parts = String(name || 'SS').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return String(name || 'SS').slice(0, 2).toUpperCase();
  }

  exportHostsCsv(): void {
    const rows = this.displayHosts();
    const header = [
      'ID', 'Tên cơ sở', 'Loại hình', 'Tỉnh/Thành', 'Chủ sở hữu', 'Username',
      'Số điện thoại', 'Email', 'Số phòng', 'Tin OTA', 'Đơn đặt phòng',
      'Doanh thu GMV (VNĐ)', 'Đánh giá TB', 'Khiếu nại', 'Trạng thái', 'Ngày tham gia'
    ];
    const escape = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      header.map(escape).join(','),
      ...rows.map(h => [
        h.id, h.propertyName, this.getPropertyTypeLabel(h.propertyType), h.city,
        h.fullName, h.username, h.phone, h.email, h.totalRooms, h.listingsCount,
        h.bookingsCount, h.gmvRevenue, h.avgRating ? h.avgRating.toFixed(1) : '0',
        h.complaintsCount, h.status === 'ACTIVE' ? 'Hoạt động' : 'Đình chỉ', h.joinedDate
      ].map(escape).join(','))
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartstay-partner-hosts-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
