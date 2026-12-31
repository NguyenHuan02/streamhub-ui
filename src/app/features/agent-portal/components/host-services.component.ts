import { Component, Input, Output, EventEmitter, WritableSignal, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ServiceItem, ServiceOrder, Property, Amenity } from '../../../shared/models/dashboard.models';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';

interface FacilityGroup {
  title: string;
  icon: string;
  items: string[];
}

@Component({
  selector: 'app-host-services',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  templateUrl: './host-services.component.html',
  styleUrls: ['../agent-portal.css', './host-services.component.css']
})
export class HostServicesComponent {
  @Input() hasPermission!: (actionCode: string) => boolean;
  @Input() selectedProperty?: Property;
  @Input() customAmenities: Amenity[] = [];
  @Input() isAgentAdmin: boolean = true;
  @Input() serviceCatalog: ServiceItem[] = [];
  @Input() filteredServiceCatalog: ServiceItem[] = [];
  @Input() serviceOrders: ServiceOrder[] = [];
  @Input() serviceCatalogFilterCategory!: WritableSignal<string>;

  @Output() onOpenAddServiceItem = new EventEmitter<void>();
  @Output() onOpenEditServiceItem = new EventEmitter<ServiceItem>();
  @Output() onDeleteServiceItem = new EventEmitter<ServiceItem>();
  @Output() onOpenAddServiceOrder = new EventEmitter<void>();
  @Output() onUpdatePropertyFacilities = new EventEmitter<string>();
  @Output() onSeedDefaultServices = new EventEmitter<void>();

  readonly activeSection = signal<'MENU' | 'ORDERS' | 'FACILITIES'>('MENU');
  readonly menuSearch = signal<string>('');
  readonly orderSearch = signal<string>('');
  readonly orderStatusFilter = signal<'ALL' | 'PENDING' | 'DELIVERED' | 'BILLED'>('ALL');
  readonly facilitySearch = signal<string>('');

  readonly showFacilitiesModal = signal<boolean>(false);
  readonly orderPageIndex = signal<number>(0);
  readonly orderPageSize = signal<number>(10);
  readonly modalSelectedFacilities = signal<Set<string>>(new Set());

  readonly categoryOptions = [
    { key: 'ALL', label: 'Tất cả', icon: 'fa-border-all' },
    { key: 'DRINK', label: 'Đồ uống', icon: 'fa-mug-hot' },
    { key: 'FOOD', label: 'Đồ ăn', icon: 'fa-utensils' },
    { key: 'LAUNDRY', label: 'Giặt ủi', icon: 'fa-shirt' },
    { key: 'VEHICLE', label: 'Xe cộ', icon: 'fa-motorcycle' }
  ];

  readonly facilityGroups: FacilityGroup[] = [
    {
      title: 'Phòng nghỉ & Giải trí',
      icon: 'fa-bed',
      items: [
        'Wifi 5G Siêu Tốc',
        'Điều Hòa 2 Chiều',
        'Smart TV (Netflix/Youtube)',
        'Tủ Lạnh Minibar',
        'Bình Tắm Nóng Lạnh',
        'Máy Sấy Tóc & Bàn Ủi',
        'Ban Công / View Đẹp',
        'Bồn Tắm Sục (Jacuzzi)'
      ]
    },
    {
      title: 'An ninh & Vận hành',
      icon: 'fa-shield-halved',
      items: [
        'Khóa Cửa Thông Minh',
        'Lễ Tân & Bảo Vệ 24/7',
        'Thang Máy Hiện Đại',
        'Bãi Đỗ Xe (Ô tô & Xe máy)',
        'Dọn Phòng Hằng Ngày'
      ]
    },
    {
      title: 'Dịch vụ & Di chuyển',
      icon: 'fa-van-shuttle',
      items: [
        'Dịch Vụ Giặt Ủi',
        'Đưa Đón Sân Bay',
        'Cho Thuê Xe Gắn Máy',
        'Bữa Sáng Miễn Phí (Buffet)',
        'Nhà Hàng & Quầy Bar'
      ]
    },
    {
      title: 'Thư giãn & Tiện ích chung',
      icon: 'fa-person-swimming',
      items: [
        'Hồ Bơi / Bể Bơi Vô Cực',
        'Phòng Gym & Fitness',
        'Khu Vui Chơi Trẻ Em',
        'Sân Vườn & Khu BBQ',
        'Cho Phép Mang Thú Cưng'
      ]
    }
  ];

  readonly allStandardFacilities: string[] = this.facilityGroups.flatMap(g => g.items);

  get canManageFacilities(): boolean {
    return this.isAgentAdmin || this.hasPermission('PROPERTY_EDIT') || this.hasPermission('AMENITY_MANAGE');
  }

  get canCreateItem(): boolean {
    return this.isAgentAdmin || this.hasPermission('SERVICE_ITEM_CREATE');
  }

  get canEditItem(): boolean {
    return this.isAgentAdmin || this.hasPermission('SERVICE_ITEM_EDIT');
  }

  get canDeleteItem(): boolean {
    return this.isAgentAdmin || this.hasPermission('SERVICE_ITEM_DELETE');
  }

  get canCreateOrder(): boolean {
    return this.isAgentAdmin || this.hasPermission('SERVICE_ORDER_CREATE');
  }

  parsedPropertyFacilities(): string[] {
    if (this.customAmenities && this.customAmenities.length > 0) {
      return this.customAmenities.map(a => a.name);
    }
    return [];
  }

  totalServiceRevenue(): number {
    return (this.serviceOrders || []).reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);
  }

  pendingOrdersCount(): number {
    return (this.serviceOrders || []).filter(o => o.status !== 'DELIVERED' && o.status !== 'BILLED').length;
  }

  categoryCount(catKey: string): number {
    if (catKey === 'ALL') return this.serviceCatalog.length;
    return this.serviceCatalog.filter(i => (i.category || '').toUpperCase() === catKey).length;
  }

  categoryLabel(cat?: string): string {
    switch ((cat || '').toUpperCase()) {
      case 'DRINK': return 'Đồ uống';
      case 'FOOD': return 'Đồ ăn';
      case 'LAUNDRY': return 'Giặt ủi';
      case 'VEHICLE': return 'Xe cộ';
      default: return cat || 'Khác';
    }
  }

  visibleMenuItems(): ServiceItem[] {
    const q = this.menuSearch().trim().toLowerCase();
    const list = this.filteredServiceCatalog || [];
    if (!q) return list;
    return list.filter(item =>
      (item.name || '').toLowerCase().includes(q) ||
      (item.unit || '').toLowerCase().includes(q) ||
      this.categoryLabel(item.category).toLowerCase().includes(q)
    );
  }

  filteredOrders(): ServiceOrder[] {
    const q = this.orderSearch().trim().toLowerCase();
    const status = this.orderStatusFilter();
    return (this.serviceOrders || [])
      .filter(ord => {
        if (status === 'DELIVERED' && ord.status !== 'DELIVERED') return false;
        if (status === 'BILLED' && ord.status !== 'BILLED') return false;
        if (status === 'PENDING' && (ord.status === 'DELIVERED' || ord.status === 'BILLED')) return false;
        if (!q) return true;
        return (
          `#srv-${ord.id}`.includes(q) ||
          String(ord.id || '').includes(q) ||
          (ord.roomNumber || '').toLowerCase().includes(q) ||
          (ord.customerName || '').toLowerCase().includes(q) ||
          (ord.itemName || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  }

  paginatedOrders(): ServiceOrder[] {
    return slicePage(this.filteredOrders(), this.orderPageIndex(), this.orderPageSize());
  }

  setOrderStatusFilter(status: 'ALL' | 'PENDING' | 'DELIVERED' | 'BILLED'): void {
    this.orderStatusFilter.set(status);
    this.orderPageIndex.set(0);
  }

  onOrderSearchChange(val: string): void {
    this.orderSearch.set(val);
    this.orderPageIndex.set(0);
  }

  filteredFacilityGroups(): FacilityGroup[] {
    const q = this.facilitySearch().trim().toLowerCase();
    if (!q) return this.facilityGroups;
    return this.facilityGroups
      .map(g => ({
        ...g,
        items: g.items.filter(item => item.toLowerCase().includes(q))
      }))
      .filter(g => g.items.length > 0);
  }

  isFacilityActive(name: string): boolean {
    return this.parsedPropertyFacilities().includes(name);
  }

  getFacilityIcon(name: string): string {
    const lower = name.toLowerCase();
    if (lower.includes('wifi')) return 'fa-wifi';
    if (lower.includes('điều hòa') || lower.includes('lạnh')) return 'fa-snowflake';
    if (lower.includes('tv')) return 'fa-tv';
    if (lower.includes('tủ lạnh') || lower.includes('minibar')) return 'fa-wine-bottle';
    if (lower.includes('bồn tắm') || lower.includes('jacuzzi')) return 'fa-bath';
    if (lower.includes('máy sấy')) return 'fa-wind';
    if (lower.includes('ban công')) return 'fa-mountain-sun';
    if (lower.includes('bảo vệ') || lower.includes('lễ tân') || lower.includes('khóa')) return 'fa-shield-halved';
    if (lower.includes('thang máy')) return 'fa-elevator';
    if (lower.includes('bãi đỗ')) return 'fa-square-parking';
    if (lower.includes('xe gắn máy')) return 'fa-motorcycle';
    if (lower.includes('dọn phòng')) return 'fa-broom';
    if (lower.includes('giặt')) return 'fa-shirt';
    if (lower.includes('sân bay') || lower.includes('đưa đón')) return 'fa-van-shuttle';
    if (lower.includes('bữa sáng') || lower.includes('nhà hàng') || lower.includes('bar')) return 'fa-utensils';
    if (lower.includes('hồ bơi') || lower.includes('bể bơi')) return 'fa-person-swimming';
    if (lower.includes('gym') || lower.includes('fitness')) return 'fa-dumbbell';
    if (lower.includes('trẻ em')) return 'fa-child-reaching';
    if (lower.includes('bbq') || lower.includes('sân vườn')) return 'fa-fire-burner';
    if (lower.includes('thú cưng')) return 'fa-paw';
    return 'fa-circle-check';
  }

  openFacilitiesModal(): void {
    this.facilitySearch.set('');
    this.modalSelectedFacilities.set(new Set(this.parsedPropertyFacilities()));
    this.showFacilitiesModal.set(true);
  }

  closeFacilitiesModal(): void {
    this.showFacilitiesModal.set(false);
  }

  toggleFacilityInModal(fac: string): void {
    this.modalSelectedFacilities.update(set => {
      const next = new Set(set);
      if (next.has(fac)) next.delete(fac);
      else next.add(fac);
      return next;
    });
  }

  toggleFacilityDirectly(fac: string): void {
    if (!this.canManageFacilities) return;
    const next = new Set(this.parsedPropertyFacilities());
    if (next.has(fac)) next.delete(fac);
    else next.add(fac);
    this.onUpdatePropertyFacilities.emit(Array.from(next).join(', '));
  }

  selectAllFacilities(): void {
    this.modalSelectedFacilities.set(new Set(this.allStandardFacilities));
  }

  clearAllFacilities(): void {
    this.modalSelectedFacilities.set(new Set());
  }

  activateRecommendedFacilities(): void {
    const recommended =
      'Wifi 5G Siêu Tốc, Điều Hòa 2 Chiều, Bãi Đỗ Xe (Ô tô & Xe máy), Lễ Tân & Bảo Vệ 24/7, Thang Máy Hiện Đại, Dọn Phòng Hằng Ngày, Bữa Sáng Miễn Phí (Buffet)';
    this.onUpdatePropertyFacilities.emit(recommended);
  }

  saveFacilities(): void {
    const facilitiesStr = Array.from(this.modalSelectedFacilities()).join(', ');
    this.onUpdatePropertyFacilities.emit(facilitiesStr);
    this.closeFacilitiesModal();
  }
}
