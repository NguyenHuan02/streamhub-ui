import { Component, Input, Output, EventEmitter, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MarketplaceListing } from '../../../shared/models/dashboard.models';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';

@Component({
  selector: 'app-host-marketplace',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TablePaginationComponent],
  styleUrl: '../agent-portal.css',
  styles: [`
    /* ===== DARK MODE (DEFAULT) ===== */
    .ota-kpi-card {
      background: linear-gradient(145deg, rgba(30, 41, 59, 0.7), rgba(15, 23, 42, 0.85));
      border: 1px solid rgba(148, 163, 184, 0.15);
      border-radius: 16px;
      backdrop-filter: blur(12px);
      transition: all 0.25s ease;
      position: relative;
      overflow: hidden;
    }
    .ota-kpi-card:hover {
      transform: translateY(-2px);
      border-color: rgba(56, 189, 248, 0.35);
      box-shadow: 0 12px 24px -10px rgba(0, 0, 0, 0.5);
    }
    .ota-kpi-card::before {
      content: '';
      position: absolute;
      top: 0; left: 0; right: 0; height: 3px;
      background: var(--kpi-accent, #3b82f6);
      opacity: 0.8;
    }
    .btn-action-pill {
      border-radius: 20px;
      padding: 4px 12px;
      font-size: 0.75rem;
      font-weight: 600;
      transition: all 0.2s ease;
    }
    .btn-action-pill:hover {
      transform: translateY(-1px);
    }
    .room-thumb-wrapper {
      width: 76px;
      height: 54px;
      border-radius: 10px;
      overflow: hidden;
      flex-shrink: 0;
      border: 1px solid rgba(148, 163, 184, 0.2);
      position: relative;
    }
    .price-tag-card {
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(148, 163, 184, 0.15);
      border-radius: 10px;
      padding: 6px 10px;
    }
    .btn-gradient-add {
      background: linear-gradient(135deg, #3b82f6, #6366f1);
      color: #ffffff;
      border: none;
      box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
      transition: all 0.2s ease;
    }
    .btn-gradient-add:hover {
      background: linear-gradient(135deg, #2563eb, #4f46e5);
      transform: translateY(-1px);
      box-shadow: 0 6px 16px rgba(59, 130, 246, 0.45);
    }

    /* ===== LIGHT MODE OVERRIDES ===== */
    :host-context(.light-mode) .ota-kpi-card,
    body.theme-light .ota-kpi-card {
      background: #ffffff !important;
      border: 1px solid #e2e8f0 !important;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05) !important;
    }
    :host-context(.light-mode) .text-white:not(.btn):not(.btn *):not(.badge):not(.badge *),
    body.theme-light .text-white:not(.btn):not(.btn *):not(.badge):not(.badge *) {
      color: #0f172a !important;
    }
    :host-context(.light-mode) .text-slate-300,
    :host-context(.light-mode) .text-slate-400,
    body.theme-light .text-slate-300,
    body.theme-light .text-slate-400 {
      color: #64748b !important;
    }
    :host-context(.light-mode) .price-tag-card,
    body.theme-light .price-tag-card {
      background: #f8fafc !important;
      border: 1px solid #e2e8f0 !important;
    }
    :host-context(.light-mode) .bg-dark,
    body.theme-light .bg-dark {
      background-color: #f1f5f9 !important;
      border-color: #e2e8f0 !important;
      color: #0f172a !important;
    }
    :host-context(.light-mode) .border-secondary,
    body.theme-light .border-secondary {
      border-color: #e2e8f0 !important;
    }
  `],
  template: `
    <!-- Top Metrics for OTA / Marketplace -->
    <div class="row g-3 mb-4">
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="ota-kpi-card h-100 d-flex align-items-center justify-content-between p-3" style="--kpi-accent: #10b981;">
          <div>
            <div class="text-slate-400 micro-text fw-bold text-uppercase mb-1 tracking-wider">Phòng đang mở bán</div>
            <div class="d-flex align-items-baseline gap-1.5">
              <span class="fs-3 fw-extrabold text-white">{{ totalOnlineListedCount() }}</span>
              <span class="text-slate-400 micro-text fw-semibold">phòng active</span>
            </div>
          </div>
          <div class="d-flex align-items-center justify-content-center rounded-3 bg-success bg-opacity-10 text-success border border-success border-opacity-25" style="width: 48px; height: 48px;">
            <i class="fas fa-globe fs-5"></i>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="ota-kpi-card h-100 d-flex align-items-center justify-content-between p-3" style="--kpi-accent: #f59e0b;">
          <div>
            <div class="text-slate-400 micro-text fw-bold text-uppercase mb-1 tracking-wider">Tạm ẩn khỏi sàn</div>
            <div class="d-flex align-items-baseline gap-1.5">
              <span class="fs-3 fw-extrabold text-white">{{ totalOfflineHiddenCount() }}</span>
              <span class="text-slate-400 micro-text fw-semibold">phòng ẩn</span>
            </div>
          </div>
          <div class="d-flex align-items-center justify-content-center rounded-3 bg-warning bg-opacity-10 text-warning border border-warning border-opacity-25" style="width: 48px; height: 48px;">
            <i class="fas fa-eye-slash fs-5"></i>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="ota-kpi-card h-100 d-flex align-items-center justify-content-between p-3" style="--kpi-accent: #38bdf8;">
          <div>
            <div class="text-slate-400 micro-text fw-bold text-uppercase mb-1 tracking-wider">Lượt xem tin phòng</div>
            <div class="d-flex align-items-baseline gap-1.5">
              <span class="fs-3 fw-extrabold text-white">{{ totalOnlineViewsCount() | number }}</span>
              <span class="text-slate-400 micro-text fw-semibold">lượt xem</span>
            </div>
          </div>
          <div class="d-flex align-items-center justify-content-center rounded-3 bg-info bg-opacity-10 text-info border border-info border-opacity-25" style="width: 48px; height: 48px;">
            <i class="fas fa-chart-line fs-5"></i>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="ota-kpi-card h-100 d-flex align-items-center justify-content-between p-3" style="--kpi-accent: #8b5cf6;">
          <div>
            <div class="text-slate-400 micro-text fw-bold text-uppercase mb-1 tracking-wider">Đơn chốt từ sàn</div>
            <div class="d-flex align-items-baseline gap-1.5">
              <span class="fs-3 fw-extrabold text-white">{{ totalOnlineBookingsCount() }}</span>
              <span class="text-slate-400 micro-text fw-semibold">đơn online</span>
            </div>
          </div>
          <div class="d-flex align-items-center justify-content-center rounded-3 bg-purple bg-opacity-10 text-purple border border-purple border-opacity-25" style="width: 48px; height: 48px; color: #a855f7;">
            <i class="fas fa-cart-check fs-5"></i>
          </div>
        </div>
      </div>
    </div>

    <!-- Main Marketplace Table Card -->
    <div class="modern-card">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3 pb-3 border-bottom border-secondary border-opacity-20">
        <div>
          <div class="d-flex align-items-center gap-2">
            <h5 class="card-title-text mb-0 fw-bold">
              <i class="fas fa-store text-primary me-2"></i>Quản Lý Tin Đăng & Kênh Bán SmartStay OTA
            </h5>
            <span class="badge bg-primary bg-opacity-20 text-info border border-primary border-opacity-30 rounded-pill px-2.5 py-0.5 micro-text">
              Commission sàn: {{ commissionRate || 10 }}%
            </span>
          </div>
          <div class="text-secondary micro-text mt-1">Cấu hình giá niêm yết, bật/tắt bán phòng trực tuyến và kiểm soát hoa hồng sàn</div>
        </div>

        <div class="d-flex flex-wrap gap-2">
          <button *ngIf="hasPermission('AMENITY_MANAGE')" class="btn btn-outline-secondary btn-sm rounded-pill fw-semibold px-3 micro-text" (click)="onOpenAmenityManager.emit()">
            <i class="fas fa-sparkles me-1 text-warning"></i> Tiện Ích
          </button>
          <a routerLink="/stay-manager" class="btn btn-outline-primary btn-sm rounded-pill fw-semibold px-3 micro-text" target="_blank">
            <i class="fas fa-external-link-alt me-1"></i> Xem Gian Hàng Sàn
          </a>
          <button *ngIf="hasPermission('ROOM_MARKETPLACE_POST')" class="btn btn-gradient-add btn-sm rounded-pill fw-bold px-3.5 micro-text" (click)="onOpenPostMarketplace.emit()">
            <i class="fas fa-plus me-1.5"></i> Đăng Loại Phòng Lên Sàn
          </button>
        </div>
      </div>

      <!-- Filter / Search toolbar -->
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 px-1">
        <div class="d-flex align-items-center gap-2 flex-grow-1" style="max-width: 380px;">
          <div class="input-group input-group-sm">
            <span class="input-group-text bg-dark border-secondary border-opacity-25 text-slate-400">
              <i class="fas fa-search"></i>
            </span>
            <input type="text" class="form-control bg-dark text-white border-secondary border-opacity-25 micro-text"
              placeholder="Tìm kiếm tin đăng, hạng phòng..."
              [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)">
          </div>
        </div>

        <!-- Filter buttons -->
        <div class="d-flex align-items-center gap-1.5">
          <button class="btn btn-sm btn-action-pill" [ngClass]="statusFilter() === 'ALL' ? 'btn-primary' : 'btn-outline-secondary'" (click)="statusFilter.set('ALL')">
            Tất Cả ({{ listings.length }})
          </button>
          <button class="btn btn-sm btn-action-pill" [ngClass]="statusFilter() === 'ONLINE' ? 'btn-success' : 'btn-outline-secondary'" (click)="statusFilter.set('ONLINE')">
            🟢 Đang Bán ({{ totalOnlineListedCount() }})
          </button>
          <button class="btn btn-sm btn-action-pill" [ngClass]="statusFilter() === 'OFFLINE' ? 'btn-warning text-dark' : 'btn-outline-secondary'" (click)="statusFilter.set('OFFLINE')">
            🟡 Tạm Ẩn ({{ totalOfflineHiddenCount() }})
          </button>
        </div>
      </div>

      <div class="table-responsive">
        <table class="table table-modern align-middle mb-0">
          <thead>
            <tr>
              <th>Hạng Phòng & Cơ Sở</th>
              <th>Giá Sàn & Thực Thu</th>
              <th class="text-center">Trạng Thái Sàn</th>
              <th class="text-center">Đặt Tức Thì</th>
              <th>Hiệu Suất</th>
              <th>Đẩy Top OTA</th>
              <th class="text-end">Thao Tác</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngIf="displayedListings().length === 0">
              <td colspan="7" class="text-center py-5">
                <div class="text-secondary micro-text mb-2">
                  <i class="fas fa-store-slash fa-3x text-muted mb-3 d-block opacity-50"></i>
                  Chưa tìm thấy tin đăng phòng nào phù hợp
                </div>
                <button *ngIf="hasPermission('ROOM_MARKETPLACE_POST')" class="btn btn-gradient-add btn-sm rounded-pill fw-bold px-3.5 micro-text mt-2" (click)="onOpenPostMarketplace.emit()">
                  <i class="fas fa-plus me-1.5"></i> Đăng Loại Phòng Lên Sàn Ngay
                </button>
              </td>
            </tr>
            <tr *ngFor="let l of paginatedListings()">
              
              <!-- Room info & Thumbnail -->
              <td>
                <div class="d-flex align-items-center gap-3">
                  <div class="room-thumb-wrapper">
                    <img [src]="l.imageUrl || 'assets/default-room.jpg'" class="w-100 h-100 object-fit-cover" [alt]="l.title || l.roomNumber"
                      onerror="this.src='https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=400&q=80'">
                    <span *ngIf="l.isListedOnline" class="position-absolute top-0 start-0 m-1 p-1 bg-success border border-white rounded-circle"></span>
                  </div>
                  <div>
                    <div class="fw-bold text-white fs-6 mb-1 text-truncate" style="max-width: 240px;" [title]="l.title || l.roomNumber">
                      {{ l.title || l.roomNumber || ('Phòng ' + l.roomType) }}
                    </div>
                    <div class="d-flex align-items-center gap-2">
                      <span class="badge bg-secondary bg-opacity-20 text-slate-300 rounded-pill px-2 py-0.5 micro-text">
                        {{ getRoomTypeLabel(l.roomTypeId || l.roomType) }}
                      </span>
                      <span class="text-secondary micro-text" style="font-size: 0.72rem;">
                        <i class="fas fa-building me-1 text-primary"></i>{{ l.propertyName }}
                      </span>
                    </div>
                  </div>
                </div>
              </td>

              <!-- Online Price & Tax / Commission Breakdown -->
              <td>
                <div class="d-flex flex-column gap-1">
                  <div class="d-flex align-items-baseline gap-2">
                    <span class="fw-bold text-white fs-6">{{ (l.otaPrice || l.finalOnlinePrice) | number }}đ</span>
                    <span class="text-secondary micro-text">/ đêm</span>
                  </div>
                  <div class="d-flex align-items-center gap-1.5 micro-text text-secondary flex-wrap" style="font-size: 0.72rem;">
                    <span>{{ l.vatInclusive !== false ? 'Đã gồm VAT (' + (vatRate || 10) + '%)' : '+ VAT (' + (vatRate || 10) + '%)' }}</span>
                    <span>·</span>
                    <span>Phí sàn {{ commissionRate || 10 }}%</span>
                    <span *ngIf="isCommissionBoostActive(l)" class="badge bg-warning bg-opacity-20 text-warning border border-warning border-opacity-30 rounded-pill px-1.5 py-0">
                      +{{ l.boostExtraCommissionPercent }}% Đẩy Top
                    </span>
                  </div>
                  <div class="micro-text fw-bold text-success d-flex align-items-center gap-1" style="font-size: 0.75rem;">
                    <span>Thực nhận:</span>
                    <span>{{ getEffectiveNetAmount(l) | number:'1.0-0' }} đ</span>
                  </div>
                </div>
              </td>

              <!-- Online Status Toggle Switch -->
              <td class="text-center">
                <button *ngIf="hasPermission('MARKETPLACE_EDIT')" 
                  class="btn btn-sm rounded-pill fw-semibold px-3 py-1 micro-text" 
                  [ngClass]="l.isListedOnline ? 'btn-outline-success active' : 'btn-outline-secondary'" 
                  (click)="onToggleOnline.emit(l)">
                  <i class="fas me-1" [ngClass]="l.isListedOnline ? 'fa-circle-check text-success' : 'fa-circle-pause text-secondary'"></i>
                  {{ l.isListedOnline ? 'Đang Mở Bán' : 'Tạm Ẩn Sàn' }}
                </button>
              </td>

              <!-- Instant Booking Toggle -->
              <td class="text-center">
                <button *ngIf="hasPermission('MARKETPLACE_EDIT')" 
                  class="btn btn-sm rounded-pill fw-semibold px-2.5 py-1 micro-text" 
                  [ngClass]="l.instantBooking ? 'btn-outline-primary active' : 'btn-outline-secondary'" 
                  (click)="onToggleInstantBooking.emit(l)">
                  <i class="fas me-1" [ngClass]="l.instantBooking ? 'fa-bolt text-warning' : 'fa-clock text-secondary'"></i>
                  {{ l.instantBooking ? 'Tức Thì' : 'Cần Duyệt' }}
                </button>
              </td>

              <!-- Performance: Views, Wishlist, Bookings -->
              <td>
                <div class="text-slate-300 micro-text fw-semibold">
                  <i class="fas fa-eye me-1 text-info"></i>{{ l.viewsCount | number }} xem · <i class="fas fa-heart me-1 text-danger"></i>{{ l.wishlistCount }} thích
                </div>
                <div class="text-secondary micro-text mt-1" style="font-size: 0.72rem;">
                  <i class="fas fa-star me-1 text-warning"></i>{{ l.rating || 5.0 }} ({{ l.reviewsCount || 0 }} review) · 🛒 {{ l.totalBookingsCount || 0 }} đơn
                </div>
              </td>

              <!-- Rank Badge & Dual-Option Boost -->
              <td>
                <div class="mb-1 d-flex align-items-center gap-1 flex-wrap">
                  <span *ngIf="isPrepaidBoostActive(l)" class="badge rounded-pill px-2 py-0.5 micro-text fw-bold"
                        style="background: rgba(139, 92, 246, 0.22); color: #c4b5fd; border: 1px solid rgba(139, 92, 246, 0.4);">
                    <i class="fas fa-gem me-1"></i>{{ getBoostStatusText(l) }}
                  </span>
                  <span *ngIf="isCommissionBoostActive(l)" class="badge bg-warning bg-opacity-20 text-warning border border-warning border-opacity-40 rounded-pill px-2 py-0.5 micro-text fw-bold">
                    <i class="fas fa-rocket me-1"></i>{{ getBoostStatusText(l) }}
                  </span>
                  <span *ngIf="!isBoostActive(l)" class="badge bg-secondary bg-opacity-20 text-slate-300 rounded-pill px-2 py-0.5 micro-text">
                    {{ l.rankBadge || 'Tiêu chuẩn' }}
                  </span>
                </div>
                <button *ngIf="hasPermission('MARKETPLACE_EDIT')"
                  type="button"
                  class="btn btn-sm rounded-pill px-2.5 py-0.5 micro-text fw-semibold"
                  [ngClass]="isBoostActive(l) ? 'btn-outline-warning active' : 'btn-outline-secondary'"
                  (click)="onOpenBoostModal.emit(l)">
                  <i class="fas me-1" [ngClass]="isPrepaidBoostActive(l) ? 'fa-sliders' : 'fa-rocket'"></i>
                  {{ isBoostActive(l) ? 'Quản lý Đẩy Top' : 'Đẩy Top OTA' }}
                </button>
              </td>

              <!-- Actions -->
              <td class="text-end">
                <div class="d-flex justify-content-end gap-1.5">
                  <button *ngIf="hasPermission('MARKETPLACE_EDIT')" 
                    class="btn btn-outline-secondary btn-sm rounded-pill fw-semibold px-3 py-1 micro-text" 
                    (click)="onEditListing.emit(l)" title="Chỉnh sửa thông tin phòng trên sàn">
                    <i class="fas fa-pen-to-square me-1 text-primary"></i> Sửa Tin
                  </button>
                  <button *ngIf="hasPermission('MARKETPLACE_DELETE')" 
                    class="btn btn-outline-secondary btn-sm rounded-pill px-2.5 py-1 micro-text" 
                    (click)="onDelete.emit(l)" title="Gỡ tin này khỏi sàn">
                    <i class="fas fa-trash-alt text-danger"></i>
                  </button>
                </div>
              </td>

            </tr>
          </tbody>
        </table>

        <app-table-pagination
          [totalItems]="displayedListings().length"
          [pageIndex]="pageIndex()"
          [pageSize]="pageSize()"
          itemLabel="tin đăng"
          (pageIndexChange)="pageIndex.set($event)"
          (pageSizeChange)="pageSize.set($event)">
        </app-table-pagination>
      </div>
    </div>
  `
})
export class HostMarketplaceComponent {
  @Input() hasPermission!: (actionCode: string) => boolean;
  listingsSignal = signal<MarketplaceListing[]>([]);
  @Input() set listings(val: MarketplaceListing[]) {
    this.listingsSignal.set(val || []);
  }
  get listings(): MarketplaceListing[] {
    return this.listingsSignal();
  }

  @Input() commissionRate: number = 10;
  @Input() vatRate: number = 10;
  @Input() totalOnlineListedCount: () => number = () => 0;
  @Input() totalOfflineHiddenCount: () => number = () => 0;
  @Input() totalOnlineViewsCount: () => number = () => 0;
  @Input() totalOnlineBookingsCount: () => number = () => 0;
  @Input() getRoomTypeLabel: (type: any) => string = (t) => String(t);

  @Output() onOpenAmenityManager = new EventEmitter<void>();
  @Output() onOpenPostMarketplace = new EventEmitter<void>();
  @Output() onToggleOnline = new EventEmitter<MarketplaceListing>();
  @Output() onToggleInstantBooking = new EventEmitter<MarketplaceListing>();
  @Output() onToggleBoost = new EventEmitter<MarketplaceListing>();
  @Output() onOpenBoostModal = new EventEmitter<MarketplaceListing>();
  @Output() onEditListing = new EventEmitter<MarketplaceListing>();
  @Output() onEditPrice = new EventEmitter<MarketplaceListing>();
  @Output() onDelete = new EventEmitter<MarketplaceListing>();

  isBoostActive(l: MarketplaceListing): boolean {
    if (!l?.isFeaturedBoosted) return false;
    if (l.boostMode === 'PREPAID_PACKAGE' && l.boostExpiresAt) {
      return new Date(l.boostExpiresAt).getTime() > Date.now();
    }
    return true;
  }

  isPrepaidBoostActive(l: MarketplaceListing): boolean {
    return this.isBoostActive(l) && l.boostMode === 'PREPAID_PACKAGE';
  }

  isCommissionBoostActive(l: MarketplaceListing): boolean {
    return this.isBoostActive(l) && l.boostMode !== 'PREPAID_PACKAGE';
  }

  getRemainingBoostDays(l: MarketplaceListing): number {
    if (!l.boostExpiresAt) return 0;
    const diff = new Date(l.boostExpiresAt).getTime() - Date.now();
    return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }

  getBoostStatusText(l: MarketplaceListing): string {
    if (this.isPrepaidBoostActive(l)) {
      return `Gói cố định · Còn ${this.getRemainingBoostDays(l)} ngày`;
    }
    if (this.isCommissionBoostActive(l)) {
      const pct = l.boostExtraCommissionPercent || 5;
      return `Đẩy Top +${pct}% HH`;
    }
    return l.rankBadge || 'Tiêu chuẩn';
  }

  getEffectiveNetAmount(l: MarketplaceListing): number {
    const price = l.otaPrice || l.finalOnlinePrice || 0;
    const baseComm = this.commissionRate || 10;
    const extraComm = this.isCommissionBoostActive(l) ? (l.boostExtraCommissionPercent || 0) : 0;
    const vat = l.vatInclusive !== false ? (this.vatRate || 10) : 0;
    return Math.max(0, Math.round(price * (1 - (baseComm + extraComm + vat) / 100)));
  }

  searchQuery = signal<string>('');
  statusFilter = signal<'ALL' | 'ONLINE' | 'OFFLINE'>('ALL');
  pageIndex = signal<number>(0);
  pageSize = signal<number>(10);

  paginatedListings = computed(() => slicePage(this.displayedListings(), this.pageIndex(), this.pageSize()));

  displayedListings = computed(() => {
    let list = this.listingsSignal() || [];
    const q = this.searchQuery().trim().toLowerCase();
    const st = this.statusFilter();

    if (st === 'ONLINE') {
      list = list.filter(l => l.isListedOnline);
    } else if (st === 'OFFLINE') {
      list = list.filter(l => !l.isListedOnline);
    }

    if (q) {
      list = list.filter(l => 
        (l.title && l.title.toLowerCase().includes(q)) ||
        (l.roomNumber && l.roomNumber.toLowerCase().includes(q)) ||
        (l.propertyName && l.propertyName.toLowerCase().includes(q))
      );
    }

    return [...list].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });
}
