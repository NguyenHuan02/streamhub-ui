import { Component, Input, Output, EventEmitter, Signal, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MarketplaceListing, RoomType } from '../../../shared/models/dashboard.models';

export interface RoomTypePromoInfo {
  hasDiscount: boolean;
  discountPercent: number;
  discountedPrice: number;
  voucherCode?: string;
}

@Component({
  selector: 'app-host-room-types',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './host-room-types.component.html',
  styleUrls: ['../agent-portal.css', './host-room-types.component.css']
})
export class HostRoomTypesComponent {
  @Input() roomTypes: Signal<RoomType[]> = (() => []) as any;
  @Input() vouchers: any[] = [];
  @Input() marketplaceListings: MarketplaceListing[] = [];
  @Input() getPropertyName!: (id: any) => string;
  @Input() activePropertyId: Signal<number | 'ALL'> = (() => 'ALL') as any;
  @Input() hasPermission!: (actionCode: string) => boolean;
  @Input() commissionRate: number = 10;
  @Input() vatRate: number = 10;

  @Output() onOpenRoomTypeBatch = new EventEmitter<void>();
  @Output() onOpenPostMarketplace = new EventEmitter<RoomType>();
  @Output() onEditMarketplaceListing = new EventEmitter<MarketplaceListing>();
  @Output() onToggleMarketplaceListing = new EventEmitter<MarketplaceListing>();
  @Output() onEditRoomType = new EventEmitter<RoomType>();
  @Output() onDeleteRoomType = new EventEmitter<number>();

  readonly searchQuery = signal<string>('');
  readonly filterMode = signal<'ALL' | 'OTA_LIVE' | 'OTA_UNLISTED' | 'PROMO' | 'VAT_IN' | 'VAT_EX'>('ALL');
  readonly sortBy = signal<'DEFAULT' | 'PRICE_ASC' | 'PRICE_DESC' | 'AREA_DESC'>('DEFAULT');
  readonly viewMode = signal<'GRID' | 'LIST'>('GRID');

  getOtaListing(rt: RoomType): MarketplaceListing | undefined {
    const listings = this.marketplaceListings || [];
    if (listings.length === 0) return undefined;
    const byId = rt.id != null
      ? listings.find(l => l.roomTypeId != null && Number(l.roomTypeId) === Number(rt.id))
      : undefined;
    if (byId) return byId;
    return listings.find(l =>
      l.propertyId == rt.propertyId &&
      !!l.roomType &&
      !!rt.name &&
      l.roomType.trim().toLowerCase() === rt.name.trim().toLowerCase()
    );
  }

  getOtaStatus(rt: RoomType): 'LIVE' | 'PAUSED' | 'UNLISTED' {
    const listing = this.getOtaListing(rt);
    if (!listing) return 'UNLISTED';
    return listing.isListedOnline ? 'LIVE' : 'PAUSED';
  }

  listedOnlineCount(): number {
    return this.baseScopedRoomTypes().filter(rt => this.getOtaStatus(rt) === 'LIVE').length;
  }

  pausedOtaCount(): number {
    return this.baseScopedRoomTypes().filter(rt => this.getOtaStatus(rt) === 'PAUSED').length;
  }

  unlistedOtaCount(): number {
    return this.baseScopedRoomTypes().filter(rt => this.getOtaStatus(rt) === 'UNLISTED').length;
  }

  private baseScopedRoomTypes(): RoomType[] {
    let list = this.roomTypes() || [];
    const propId = this.activePropertyId();
    if (propId !== 'ALL') {
      list = list.filter(rt => rt.propertyId == propId);
    }
    return list;
  }

  getFilteredRoomTypes(): RoomType[] {
    let list = [...this.baseScopedRoomTypes()];

    const q = this.searchQuery().toLowerCase().trim();
    if (q) {
      list = list.filter(rt =>
        (rt.name || '').toLowerCase().includes(q) ||
        (rt.code || '').toLowerCase().includes(q) ||
        (this.getPropertyName?.(rt.propertyId) || '').toLowerCase().includes(q)
      );
    }

    const mode = this.filterMode();
    if (mode === 'OTA_LIVE') {
      list = list.filter(rt => this.getOtaStatus(rt) === 'LIVE');
    } else if (mode === 'OTA_UNLISTED') {
      list = list.filter(rt => this.getOtaStatus(rt) !== 'LIVE');
    } else if (mode === 'PROMO') {
      list = list.filter(rt => this.getPromoInfo(rt).hasDiscount);
    } else if (mode === 'VAT_IN') {
      list = list.filter(rt => rt.vatInclusive !== false);
    } else if (mode === 'VAT_EX') {
      list = list.filter(rt => rt.vatInclusive === false);
    }

    const sort = this.sortBy();
    if (sort === 'PRICE_ASC') {
      list.sort((a, b) => (a.basePrice || 0) - (b.basePrice || 0));
    } else if (sort === 'PRICE_DESC') {
      list.sort((a, b) => (b.basePrice || 0) - (a.basePrice || 0));
    } else if (sort === 'AREA_DESC') {
      list.sort((a, b) => (b.areaSquareMeter || 0) - (a.areaSquareMeter || 0));
    }

    return list;
  }

  totalScopedCount(): number {
    return this.baseScopedRoomTypes().length;
  }

  promoCount(): number {
    return this.baseScopedRoomTypes().filter(rt => this.getPromoInfo(rt).hasDiscount).length;
  }

  averagePrice(): number {
    const list = this.baseScopedRoomTypes();
    if (list.length === 0) return 0;
    const total = list.reduce((sum, rt) => sum + (Number(rt.basePrice) || 0), 0);
    return Math.round(total / list.length);
  }

  amenityList(rt: RoomType): string[] {
    if (!rt.amenities) return [];
    return rt.amenities.split(',').map(s => s.trim()).filter(Boolean);
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (img && !img.dataset['fallbackApplied']) {
      img.dataset['fallbackApplied'] = '1';
      img.style.display = 'none';
    }
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.filterMode.set('ALL');
    this.sortBy.set('DEFAULT');
  }

  getPromoInfo(rt: RoomType): RoomTypePromoInfo {
    if (!this.vouchers || this.vouchers.length === 0 || !rt.basePrice) {
      return { hasDiscount: false, discountPercent: 0, discountedPrice: rt.basePrice || 0 };
    }

    const todayStr = new Date().toISOString().split('T')[0];

    const matchingVouchers = this.vouchers.filter(v => {
      if (v.status && v.status !== 'ACTIVE') return false;
      if (v.validFrom && v.validFrom > todayStr) return false;
      if (v.validUntil && v.validUntil < todayStr) return false;

      if (v.scopeType === 'ALL_ROOMS') return true;
      if (v.scopeType === 'SPECIFIC_ROOM_TYPES') {
        const types = v.appliedRoomTypes || [];
        return (
          (rt.code && types.includes(rt.code)) ||
          (rt.name && types.includes(rt.name)) ||
          (rt.id && types.includes(String(rt.id)))
        );
      }
      return false;
    });

    if (matchingVouchers.length === 0) {
      return { hasDiscount: false, discountPercent: 0, discountedPrice: rt.basePrice };
    }

    matchingVouchers.sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
    const bestVoucher = matchingVouchers[0];
    const discountPercent = bestVoucher.discountPercent || 0;
    const discountAmount = Math.min(
      Math.round((rt.basePrice * discountPercent) / 100),
      bestVoucher.maxDiscount || Infinity
    );
    const discountedPrice = Math.max(0, rt.basePrice - discountAmount);

    return {
      hasDiscount: discountPercent > 0 && discountedPrice < rt.basePrice,
      discountPercent,
      discountedPrice,
      voucherCode: bestVoucher.code
    };
  }

  deleteRoomType(rt: RoomType): void {
    if (!rt.id) return;
    if (
      confirm(
        `Bạn có chắc muốn xóa hạng phòng "${rt.name}"? LƯU Ý: Hành động này không thể hoàn tác và có thể lỗi nếu đã có phòng vật lý gắn với hạng này.`
      )
    ) {
      this.onDeleteRoomType.emit(rt.id);
    }
  }
}
