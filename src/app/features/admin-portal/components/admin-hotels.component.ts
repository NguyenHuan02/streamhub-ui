import { Component, Input, Output, EventEmitter, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Property } from '../../../shared/models/dashboard.models';
import { TablePaginationComponent } from '../../../shared/components/table-pagination.component';

export interface AdminHotelItem {
  id: number;
  name: string;
  propertyType: string;
  hostName: string;
  hostEmail?: string;
  hostPhone?: string;
  address: string;
  city: string;
  totalRooms: number;
  rating: number;
  bookingCount: number;
  revenue: number;
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'PUBLISHED' | 'UNPUBLISHED' | 'SUSPENDED' | 'REJECTED';
  createdDate: string;
  coverImage?: string;
  description?: string;
}

@Component({
  selector: 'app-admin-hotels',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  styleUrl: '../admin-portal.css',
  template: `
    <!-- Top Hotel KPIs -->
    <div class="row g-3 mb-4">
      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="statusFilter() === 'ALL'"
          (click)="setStatusFilter('ALL')"
        >
          <div class="kpi-icon-minimal"><i class="fas fa-hotel"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">TỔNG KHÁCH SẠN / CƠ SỞ</div>
            <div class="kpi-value-text mt-1">{{ totalHotelsCount() }}</div>
            <div class="kpi-subtext positive mt-1"><i class="fas fa-arrow-up me-1"></i>Toàn bộ cơ sở trên sàn</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="statusFilter() === 'PUBLISHED'"
          (click)="setStatusFilter('PUBLISHED')"
        >
          <div class="kpi-icon-minimal success-icon"><i class="fas fa-circle-check"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">ĐANG NIÊM YẾT (PUBLISHED)</div>
            <div class="kpi-value-text mt-1">{{ publishedCount() }}</div>
            <div class="kpi-subtext success mt-1">Sẵn sàng nhận khách đặt</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="statusFilter() === 'PENDING_APPROVAL'"
          (click)="setStatusFilter('PENDING_APPROVAL')"
        >
          <div class="kpi-icon-minimal warning-icon"><i class="fas fa-hourglass-half"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">CHỜ DUYỆT NIÊM YẾT</div>
            <div class="kpi-value-text mt-1">{{ pendingCount() }}</div>
            <div class="kpi-subtext warning mt-1">{{ pendingCount() > 0 ? 'Cần Super Admin kiểm duyệt' : 'Đã duyệt hết' }}</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="statusFilter() === 'SUSPENDED'"
          (click)="setStatusFilter('SUSPENDED')"
        >
          <div class="kpi-icon-minimal danger-icon"><i class="fas fa-ban"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">TẠM ĐÌNH CHỈ</div>
            <div class="kpi-value-text mt-1">{{ suspendedCount() }}</div>
            <div class="kpi-subtext danger mt-1">Vi phạm tiêu chuẩn / tạm khóa</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Control Card -->
    <div class="modern-card mb-4 p-3 hotel-control-card">
      
      <!-- Toolbar Header -->
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3 pb-3 border-bottom hotel-toolbar-divider">
        
        <!-- Segmented Pills -->
        <div class="view-mode-segmented-pills">
          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="statusFilter() === 'ALL'"
            (click)="setStatusFilter('ALL')"
          >
            <i class="fas fa-layer-group"></i>
            <span>Tất cả</span>
            <span class="seg-count-badge">{{ totalHotelsCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="statusFilter() === 'PUBLISHED'"
            (click)="setStatusFilter('PUBLISHED')"
          >
            <i class="fas fa-globe text-success"></i>
            <span>Đang niêm yết</span>
            <span class="seg-count-badge">{{ publishedCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="statusFilter() === 'PENDING_APPROVAL'"
            (click)="setStatusFilter('PENDING_APPROVAL')"
          >
            <i class="fas fa-clock text-warning"></i>
            <span>Chờ duyệt</span>
            <span class="seg-count-badge">{{ pendingCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="statusFilter() === 'SUSPENDED'"
            (click)="setStatusFilter('SUSPENDED')"
          >
            <i class="fas fa-ban text-danger"></i>
            <span>Đình chỉ</span>
            <span class="seg-count-badge">{{ suspendedCount() }}</span>
          </button>
        </div>

        <!-- Global Actions -->
        <div class="d-flex align-items-center gap-2">
          <button class="btn btn-outline-secondary btn-sm rounded-pill px-3 micro-text fw-semibold btn-export" (click)="onExportCsv.emit()">
            <i class="fas fa-file-excel me-1 text-success"></i> Xuất Danh Sách Khách Sạn (CSV)
          </button>
        </div>
      </div>

      <!-- Search & Filters Row -->
      <div class="row g-2 align-items-center justify-content-between">
        <div class="col-12 col-md-5 col-lg-4">
          <div class="input-group input-group-sm modern-search-wrap">
            <span class="input-group-text search-icon-addon">
              <i class="fas fa-search"></i>
            </span>
            <input 
              type="text" 
              class="form-control hotel-search-input micro-text" 
              placeholder="Tìm theo Tên khách sạn, Host, Địa chỉ, Thành phố..." 
              [ngModel]="searchQuery()" 
              (ngModelChange)="onSearchChange($event)"
            >
            <button 
              *ngIf="searchQuery()" 
              class="btn btn-outline-secondary search-clear-btn micro-text" 
              type="button" 
              (click)="onSearchChange('')"
            >
              <i class="fas fa-times"></i>
            </button>
          </div>
        </div>

        <div class="col-12 col-md-7 col-lg-6 d-flex flex-wrap align-items-center justify-content-md-end gap-2">
          <!-- City Filter -->
          <select 
            class="form-select form-select-sm hotel-filter-select micro-text" 
            style="width: auto; min-width: 140px;" 
            [ngModel]="cityFilter()" 
            (ngModelChange)="onCityFilterChange($event)"
          >
            <option value="ALL">Tất cả thành phố</option>
            <option *ngFor="let c of availableCities()" [value]="c">{{ c }}</option>
          </select>

          <!-- Status Filter -->
          <select 
            class="form-select form-select-sm hotel-filter-select micro-text" 
            style="width: auto; min-width: 150px;" 
            [ngModel]="statusFilter()" 
            (ngModelChange)="onStatusFilterChange($event)"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="PUBLISHED">🟢 PUBLISHED (Đang hiển thị)</option>
            <option value="PENDING_APPROVAL">🟡 PENDING (Chờ duyệt)</option>
            <option value="APPROVED">🔵 APPROVED (Đã duyệt)</option>
            <option value="SUSPENDED">🔴 SUSPENDED (Đình chỉ)</option>
            <option value="UNPUBLISHED">⚪ UNPUBLISHED (Tạm ẩn)</option>
          </select>

          <!-- Reset Filter Button -->
          <button 
            *ngIf="searchQuery() || cityFilter() !== 'ALL' || statusFilter() !== 'ALL'"
            type="button" 
            class="btn btn-outline-secondary btn-sm rounded-pill micro-text btn-reset-filter" 
            (click)="resetFilters()"
            title="Xóa tất cả bộ lọc"
          >
            <i class="fas fa-rotate-left me-1"></i> Reset
          </button>
        </div>
      </div>

    </div>

    <!-- Hotel Table Card -->
    <div class="modern-card border-0 p-0 shadow-lg overflow-hidden position-relative mb-4 hotel-table-wrapper">
      <div class="table-responsive">
        <table class="table table-modern align-middle mb-0">
          <thead>
            <tr>
              <th class="ps-3" style="width: 260px;">Khách Sạn / Cơ Sở</th>
              <th style="width: 190px;">Đối Tác Quản Lý (Host)</th>
              <th style="width: 180px;">Địa Điểm & Thành Phố</th>
              <th class="text-center" style="width: 100px;">Quy Mô</th>
              <th class="text-center" style="width: 110px;">Đánh Giá</th>
              <th class="text-end" style="width: 140px;">Doanh Thu</th>
              <th class="text-center" style="width: 130px;">Trạng Thái</th>
              <th class="text-end pe-3" style="width: 170px;">Hành Động</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let h of paginatedHotels(); trackBy: trackById">
              
              <!-- Hotel Name & Type -->
              <td class="ps-3">
                <div class="d-flex align-items-center gap-2">
                  <div class="avatar-hotel-icon">
                    <i class="fas fa-hotel text-primary"></i>
                  </div>
                  <div class="overflow-hidden">
                    <div class="fw-bold hotel-name-text text-truncate" [title]="h.name">{{ h.name }}</div>
                    <div class="d-flex align-items-center gap-1 mt-0.5">
                      <span class="badge-scope-pill scope-user">{{ h.propertyType }}</span>
                      <span class="micro-text font-monospace text-muted">ID: #HT-{{ h.id }}</span>
                    </div>
                  </div>
                </div>
              </td>

              <!-- Host Info -->
              <td>
                <div class="fw-semibold host-name-text text-truncate">
                  <i class="fas fa-user-tie contact-icon me-1"></i>{{ h.hostName }}
                </div>
                <div class="host-email-text micro-text text-truncate">{{ h.hostEmail || ('host_' + h.id + '@smartstay.vn') }}</div>
              </td>

              <!-- Location -->
              <td>
                <div class="hotel-city-text fw-semibold">
                  <i class="fas fa-location-dot contact-icon me-1 text-danger"></i>{{ h.city }}
                </div>
                <div class="hotel-address-text micro-text text-truncate" [title]="h.address">{{ h.address }}</div>
              </td>

              <!-- Rooms Count -->
              <td class="text-center font-monospace fw-bold hotel-rooms-text">
                {{ h.totalRooms }} phòng
              </td>

              <!-- Rating -->
              <td class="text-center">
                <span class="badge bg-warning bg-opacity-15 text-warning px-2 py-1 rounded-pill micro-text fw-bold">
                  <i class="fas fa-star me-1"></i>{{ h.rating || 4.8 }}
                </span>
              </td>

              <!-- Revenue -->
              <td class="text-end font-monospace fw-bold hotel-revenue-text">
                {{ (h.revenue || (h.bookingCount * 1200000)) | number }}đ
              </td>

              <!-- Status -->
              <td class="text-center">
                <span 
                  class="status-pill"
                  [ngClass]="getStatusPillClass(h.status)"
                >
                  <span class="status-dot" [ngClass]="getStatusDotClass(h.status)"></span>
                  {{ getStatusLabel(h.status) }}
                </span>
              </td>

              <!-- Actions -->
              <td class="text-end pe-3">
                <div class="d-inline-flex align-items-center gap-1">
                  <button 
                    type="button" 
                    class="btn-action-icon btn-view" 
                    (click)="openDetailModal(h)" 
                    title="Xem hồ sơ chi tiết khách sạn"
                  >
                    <i class="fas fa-eye"></i>
                  </button>

                  <button 
                    *ngIf="canEdit && h.status === 'PENDING_APPROVAL'"
                    type="button" 
                    class="btn-action-icon btn-approve" 
                    (click)="updateStatus(h, 'PUBLISHED')" 
                    title="Duyệt và Niêm yết lên sàn"
                  >
                    <i class="fas fa-check"></i>
                  </button>

                  <button 
                    *ngIf="canEdit && h.status === 'PUBLISHED'"
                    type="button" 
                    class="btn-action-icon btn-suspend" 
                    (click)="updateStatus(h, 'SUSPENDED')" 
                    title="Đình chỉ niêm yết"
                  >
                    <i class="fas fa-ban"></i>
                  </button>

                  <button 
                    *ngIf="canEdit && h.status === 'SUSPENDED'"
                    type="button" 
                    class="btn-action-icon btn-approve" 
                    (click)="updateStatus(h, 'PUBLISHED')" 
                    title="Mở lại niêm yết"
                  >
                    <i class="fas fa-rotate-right"></i>
                  </button>
                </div>
              </td>

            </tr>

            <!-- Empty State -->
            <tr *ngIf="filteredHotels().length === 0">
              <td colspan="8" class="text-center py-5">
                <div class="text-secondary opacity-40 mb-2">
                  <i class="fas fa-hotel fs-1"></i>
                </div>
                <div class="empty-state-title fw-bold">Không tìm thấy khách sạn phù hợp</div>
                <div class="empty-state-subtitle micro-text mt-1">Hãy thử thay đổi từ khóa tìm kiếm hoặc chọn thành phố khác.</div>
                <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill mt-3 micro-text" (click)="resetFilters()">
                  <i class="fas fa-rotate-left me-1"></i> Xóa tất cả bộ lọc
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination Bar -->
      <app-table-pagination
        [totalItems]="filteredHotels().length"
        [pageIndex]="pageIndex()"
        [pageSize]="pageSize()"
        itemLabel="cơ sở"
        (pageIndexChange)="setPage($event)"
        (pageSizeChange)="onPageSizeChange($event)">
      </app-table-pagination>

    </div>

    <!-- MODAL: CHI TIẾT KHÁCH SẠN / CƠ SỞ -->
    <div class="adm-backdrop" *ngIf="selectedHotel() as h" (click)="closeDetailModal()">
      <div class="adm-dialog adm-dialog-md" (click)="$event.stopPropagation()">
        <div class="adm-header">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <span class="adm-head-ico"><i class="fas fa-hotel"></i></span>
            <div class="min-w-0">
              <div class="d-flex align-items-center gap-2 flex-wrap">
                <h5 class="adm-title text-truncate">{{ h.name }}</h5>
                <span class="adm-pill font-monospace">#HT-{{ h.id }}</span>
              </div>
              <div class="adm-sub">{{ h.propertyType }} · {{ h.city }}</div>
            </div>
          </div>
          <button type="button" class="adm-close" (click)="closeDetailModal()" title="Đóng">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <div class="adm-body">
          <!-- Performance KPI Strip -->
          <div class="adm-kpi-row cols-3 mb-3">
            <div class="adm-kpi-box">
              <div class="adm-kpi-lbl">Tổng số phòng</div>
              <div class="adm-kpi-val font-monospace">{{ h.totalRooms }}</div>
            </div>
            <div class="adm-kpi-box highlight">
              <div class="adm-kpi-lbl">Lượt đặt phòng</div>
              <div class="adm-kpi-val font-monospace">{{ h.bookingCount }}</div>
            </div>
            <div class="adm-kpi-box">
              <div class="adm-kpi-lbl">Đánh giá sàn</div>
              <div class="adm-kpi-val font-monospace"><i class="fas fa-star me-1" style="font-size: 0.85rem; color: var(--am-accent);"></i>{{ h.rating }}</div>
            </div>
          </div>

          <!-- General Info -->
          <div class="adm-card mb-3">
            <div class="d-flex align-items-center justify-content-between gap-2 mb-2 pb-2" style="border-bottom: 1px solid var(--am-border);">
              <span class="adm-sec-title">Thông tin cơ sở lưu trú</span>
              <span class="adm-pill" [ngClass]="h.status === 'PUBLISHED' ? 'success' : (h.status === 'SUSPENDED' ? 'danger' : 'accent')">
                {{ getStatusLabel(h.status) }}
              </span>
            </div>
            <div class="adm-kv-row">
              <span class="adm-kv-k">Địa chỉ</span>
              <span class="adm-kv-v" style="max-width: 72%;">{{ h.address }}, {{ h.city }}</span>
            </div>
            <div class="adm-kv-row">
              <span class="adm-kv-k">Mô tả</span>
              <span class="adm-kv-v fw-normal" style="max-width: 72%; color: var(--am-secondary);">
                {{ h.description || 'Cơ sở lưu trú tiêu chuẩn trên hệ sinh thái SmartStay.' }}
              </span>
            </div>
          </div>

          <!-- Host Info -->
          <div class="adm-card">
            <div class="adm-sec-head">
              <span class="adm-sec-num">02</span>
              <span class="adm-sec-title">Thông tin chủ sở hữu (Host)</span>
            </div>
            <div class="adm-kv-row">
              <span class="adm-kv-k">Họ và tên</span>
              <span class="adm-kv-v">{{ h.hostName }}</span>
            </div>
            <div class="adm-kv-row">
              <span class="adm-kv-k">Email liên hệ</span>
              <span class="adm-kv-v font-monospace">{{ h.hostEmail || 'host@smartstay.vn' }}</span>
            </div>
            <div class="adm-kv-row">
              <span class="adm-kv-k">Số điện thoại</span>
              <span class="adm-kv-v font-monospace" style="color: var(--am-accent);">{{ h.hostPhone || '0901234567' }}</span>
            </div>
          </div>
        </div>

        <div class="adm-footer">
          <button type="button" class="adm-btn adm-btn-ghost" (click)="closeDetailModal()">Đóng</button>
          <div *ngIf="canEdit" class="d-flex align-items-center gap-2">
            <button
              *ngIf="h.status !== 'SUSPENDED'"
              type="button"
              class="adm-btn adm-btn-danger"
              (click)="updateStatus(h, 'SUSPENDED'); closeDetailModal()">
              <i class="fas fa-ban"></i>
              <span>Đình chỉ</span>
            </button>
            <button
              *ngIf="h.status !== 'PUBLISHED'"
              type="button"
              class="adm-btn adm-btn-primary"
              (click)="updateStatus(h, 'PUBLISHED'); closeDetailModal()">
              <i class="fas fa-globe"></i>
              <span>Xuất bản lên sàn</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    /* DARK THEME (DEFAULT) */
    .kpi-card-minimal {
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      padding: 1rem;
      display: flex;
      align-items: center;
      gap: 12px;
      transition: all 0.2s ease;
    }
    .kpi-card-minimal:hover {
      background: rgba(30, 41, 59, 0.7);
      border-color: rgba(255, 255, 255, 0.15);
      transform: translateY(-2px);
    }
    .kpi-card-minimal.kpi-active-pill {
      border-color: #6366f1 !important;
      background: rgba(99, 102, 241, 0.12) !important;
      box-shadow: 0 0 15px rgba(99, 102, 241, 0.25) !important;
    }
    .kpi-icon-minimal {
      width: 42px;
      height: 42px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.08);
      color: #94a3b8;
      font-size: 1.1rem;
      flex-shrink: 0;
    }
    .kpi-icon-minimal.warning-icon { color: #fbbf24; background: rgba(245, 158, 11, 0.12); border-color: rgba(245, 158, 11, 0.25); }
    .kpi-icon-minimal.success-icon { color: #34d399; background: rgba(16, 185, 129, 0.12); border-color: rgba(16, 185, 129, 0.25); }
    .kpi-icon-minimal.danger-icon { color: #f87171; background: rgba(239, 68, 68, 0.12); border-color: rgba(239, 68, 68, 0.25); }
    .kpi-label-text { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; color: #94a3b8; }
    .kpi-value-text { font-size: 1.45rem; font-weight: 800; color: #ffffff; line-height: 1.1; }
    .kpi-subtext { font-size: 0.72rem; font-weight: 600; }
    .kpi-subtext.positive { color: #34d399; }
    .kpi-subtext.success { color: #34d399; }
    .kpi-subtext.warning { color: #fbbf24; }
    .kpi-subtext.danger { color: #f87171; }

    .view-mode-segmented-pills {
      display: inline-flex;
      background: rgba(15, 23, 42, 0.7);
      border: 1px solid rgba(255, 255, 255, 0.08);
      padding: 3px;
      border-radius: 10px;
      gap: 3px;
    }
    .seg-pill-btn {
      border: none;
      background: transparent;
      color: #94a3b8;
      font-size: 0.75rem;
      font-weight: 600;
      padding: 6px 12px;
      border-radius: 7px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      transition: all 0.18s ease;
    }
    .seg-pill-btn:hover { color: #ffffff; background: rgba(255, 255, 255, 0.05); }
    .seg-pill-btn.active {
      background: rgba(99, 102, 241, 0.22) !important;
      color: #ffffff !important;
      border: 1px solid rgba(99, 102, 241, 0.45) !important;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2) !important;
    }
    .seg-count-badge {
      font-size: 0.65rem;
      padding: 1px 6px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.08);
      color: #cbd5e1;
      font-weight: 700;
    }
    .seg-pill-btn.active .seg-count-badge { background: #6366f1 !important; color: #ffffff !important; }

    .search-icon-addon, .hotel-search-input, .hotel-filter-select {
      background-color: #0f172a;
      border-color: rgba(255, 255, 255, 0.1);
      color: #ffffff;
    }
    .hotel-search-input:focus, .hotel-filter-select:focus {
      border-color: #6366f1;
      background-color: #0f172a;
      color: #ffffff;
    }
    .search-clear-btn { border-color: rgba(255, 255, 255, 0.1); color: #94a3b8; }
    .hotel-toolbar-divider { border-color: rgba(255, 255, 255, 0.08) !important; }

    .table-modern thead th {
      background: rgba(15, 23, 42, 0.85);
      color: #94a3b8;
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      padding: 12px 14px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .table-modern tbody tr { border-bottom: 1px solid rgba(255, 255, 255, 0.04); }
    .table-modern tbody tr:hover { background-color: rgba(255, 255, 255, 0.03); }
    .table-modern tbody td { padding: 11px 14px; font-size: 0.82rem; }

    .avatar-hotel-icon {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(99, 102, 241, 0.12);
      border: 1px solid rgba(99, 102, 241, 0.25);
      flex-shrink: 0;
    }
    .hotel-name-text { color: #ffffff; }
    .host-name-text { color: #ffffff; }
    .host-email-text { color: #94a3b8; }
    .hotel-city-text { color: #ffffff; }
    .hotel-address-text { color: #94a3b8; }
    .hotel-rooms-text { color: #ffffff; }
    .hotel-revenue-text { color: #34d399; }
    .contact-icon { color: #94a3b8; }

    .badge-scope-pill {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 6px;
      font-size: 0.67rem;
      font-weight: 700;
    }
    .scope-admin { background: rgba(99, 102, 241, 0.12); color: #818cf8; border: 1px solid rgba(99, 102, 241, 0.25); }
    .scope-user { background: rgba(148, 163, 184, 0.12); color: #94a3b8; border: 1px solid rgba(148, 163, 184, 0.25); }

    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 10px;
      border-radius: 20px;
      font-size: 0.72rem;
      font-weight: 600;
    }
    .status-pill.status-active { background: rgba(16, 185, 129, 0.1); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.25); }
    .status-pill.status-pending { background: rgba(245, 158, 11, 0.1); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.25); }
    .status-pill.status-locked { background: rgba(239, 68, 68, 0.1); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.25); }
    .status-pill.status-muted { background: rgba(148, 163, 184, 0.1); color: #94a3b8; border: 1px solid rgba(148, 163, 184, 0.25); }

    .status-dot { width: 6px; height: 6px; border-radius: 50%; display: inline-block; }
    .status-dot.active-dot { background-color: #10b981; box-shadow: 0 0 6px rgba(16, 185, 129, 0.6); }
    .status-dot.pending-dot { background-color: #f59e0b; box-shadow: 0 0 6px rgba(245, 158, 11, 0.6); }
    .status-dot.locked-dot { background-color: #ef4444; }

    .btn-action-icon {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.75rem;
      border: 1px solid transparent;
      background: rgba(255, 255, 255, 0.04);
      color: #94a3b8;
      transition: all 0.15s ease;
    }
    .btn-action-icon:hover { background: rgba(255, 255, 255, 0.12); color: #ffffff; transform: translateY(-1px); }
    .btn-action-icon.btn-view { background: rgba(99, 102, 241, 0.12); color: #818cf8; border-color: rgba(99, 102, 241, 0.25); }
    .btn-action-icon.btn-view:hover { background: #6366f1; color: #ffffff; }
    .btn-action-icon.btn-approve { background: rgba(16, 185, 129, 0.12); color: #34d399; border-color: rgba(16, 185, 129, 0.25); }
    .btn-action-icon.btn-approve:hover { background: #10b981; color: #ffffff; }
    .btn-action-icon.btn-suspend { background: rgba(239, 68, 68, 0.12); color: #f87171; border-color: rgba(239, 68, 68, 0.25); }
    .btn-action-icon.btn-suspend:hover { background: #ef4444; color: #ffffff; }

    .pagination-container { border-color: rgba(255, 255, 255, 0.08) !important; color: #94a3b8; }
    .page-size-select, .custom-page-btn, .custom-page-num {
      background-color: #0f172a;
      border-color: rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
      border-radius: 6px;
      padding: 4px 10px;
    }
    .custom-page-num.active-page { background-color: #6366f1 !important; color: #ffffff !important; font-weight: 700; }

    .modal-header-divider, .modal-footer-divider { border-color: rgba(255, 255, 255, 0.1) !important; }
    .modal-title-text, .modal-item-title { color: #ffffff; }
    .modal-subtitle-text { color: #94a3b8; }
    .modal-detail-panel { background: rgba(255, 255, 255, 0.03); border-color: rgba(255, 255, 255, 0.08) !important; }
    .modal-inner-divider { border-color: rgba(255, 255, 255, 0.08) !important; }
    .modal-close-btn { filter: invert(1); }

    /* LIGHT THEME SPECIALIZATION */
    :host-context(.light-mode) .kpi-card-minimal,
    :host-context(body.theme-light) .kpi-card-minimal {
      background: #ffffff !important;
      border: 1px solid #e2e8f0 !important;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04) !important;
    }
    :host-context(.light-mode) .kpi-icon-minimal,
    :host-context(body.theme-light) .kpi-icon-minimal {
      background: #f1f5f9 !important;
      border-color: #e2e8f0 !important;
      color: #475569 !important;
    }
    :host-context(.light-mode) .kpi-label-text,
    :host-context(body.theme-light) .kpi-label-text { color: #64748b !important; }
    :host-context(.light-mode) .kpi-value-text,
    :host-context(body.theme-light) .kpi-value-text { color: #0f172a !important; }

    :host-context(.light-mode) .kpi-card-minimal.kpi-active-pill,
    :host-context(body.theme-light) .kpi-card-minimal.kpi-active-pill {
      background: #eef2ff !important;
      border: 1.5px solid #6366f1 !important;
      box-shadow: 0 4px 14px rgba(99, 102, 241, 0.16) !important;
    }
    :host-context(.light-mode) .kpi-card-minimal.kpi-active-pill .kpi-label-text,
    :host-context(body.theme-light) .kpi-card-minimal.kpi-active-pill .kpi-label-text {
      color: #4338ca !important;
      font-weight: 800 !important;
    }
    :host-context(.light-mode) .kpi-card-minimal.kpi-active-pill .kpi-value-text,
    :host-context(body.theme-light) .kpi-card-minimal.kpi-active-pill .kpi-value-text {
      color: #312e81 !important;
    }

    :host-context(.light-mode) .view-mode-segmented-pills,
    :host-context(body.theme-light) .view-mode-segmented-pills {
      background: #f1f5f9 !important;
      border: 1px solid #e2e8f0 !important;
    }
    :host-context(.light-mode) .seg-pill-btn,
    :host-context(body.theme-light) .seg-pill-btn { color: #64748b !important; background: transparent !important; }
    :host-context(.light-mode) .seg-pill-btn.active,
    :host-context(body.theme-light) .seg-pill-btn.active {
      background: linear-gradient(135deg, #4f46e5, #2563eb) !important;
      color: #ffffff !important;
      border: 1px solid #4338ca !important;
      box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3) !important;
      font-weight: 700 !important;
    }
    :host-context(.light-mode) .seg-pill-btn.active *,
    :host-context(body.theme-light) .seg-pill-btn.active * {
      color: #ffffff !important;
    }
    :host-context(.light-mode) .seg-count-badge,
    :host-context(body.theme-light) .seg-count-badge { background: #e2e8f0 !important; color: #475569 !important; }
    :host-context(.light-mode) .seg-pill-btn.active .seg-count-badge,
    :host-context(body.theme-light) .seg-pill-btn.active .seg-count-badge {
      background: rgba(255, 255, 255, 0.24) !important;
      color: #ffffff !important;
    }
    :host-context(.light-mode) .scope-admin,
    :host-context(body.theme-light) .scope-admin { background: #eef2ff !important; color: #4338ca !important; border-color: #c7d2fe !important; }
    :host-context(.light-mode) .scope-user,
    :host-context(body.theme-light) .scope-user { background: #f1f5f9 !important; color: #334155 !important; border-color: #cbd5e1 !important; }
    :host-context(.light-mode) .status-pill.status-muted,
    :host-context(body.theme-light) .status-pill.status-muted { background: #f1f5f9 !important; color: #334155 !important; border-color: #cbd5e1 !important; }

    :host-context(.light-mode) .hotel-control-card,
    :host-context(body.theme-light) .hotel-control-card,
    :host-context(.light-mode) .hotel-table-wrapper,
    :host-context(body.theme-light) .hotel-table-wrapper {
      background: #ffffff !important;
      border: 1px solid #e2e8f0 !important;
    }
    :host-context(.light-mode) .hotel-toolbar-divider,
    :host-context(body.theme-light) .hotel-toolbar-divider { border-color: #e2e8f0 !important; }
    :host-context(.light-mode) .search-icon-addon,
    :host-context(body.theme-light) .search-icon-addon { background-color: #f8fafc !important; border-color: #cbd5e1 !important; color: #64748b !important; }
    :host-context(.light-mode) .hotel-search-input,
    :host-context(body.theme-light) .hotel-search-input,
    :host-context(.light-mode) .hotel-filter-select,
    :host-context(body.theme-light) .hotel-filter-select { background-color: #ffffff !important; border-color: #cbd5e1 !important; color: #0f172a !important; }
    :host-context(.light-mode) .btn-export,
    :host-context(body.theme-light) .btn-export,
    :host-context(.light-mode) .btn-reset-filter,
    :host-context(body.theme-light) .btn-reset-filter { background-color: #ffffff !important; border-color: #cbd5e1 !important; color: #475569 !important; }

    :host-context(.light-mode) .table-modern thead th,
    :host-context(body.theme-light) .table-modern thead th { background: #f8fafc !important; color: #475569 !important; border-bottom: 1px solid #e2e8f0 !important; }
    :host-context(.light-mode) .table-modern tbody tr,
    :host-context(body.theme-light) .table-modern tbody tr { border-bottom: 1px solid #f1f5f9 !important; }
    :host-context(.light-mode) .table-modern tbody tr:hover,
    :host-context(body.theme-light) .table-modern tbody tr:hover { background-color: #f8fafc !important; }
    :host-context(.light-mode) .table-modern tbody td,
    :host-context(body.theme-light) .table-modern tbody td { color: #334155 !important; border-bottom: 1px solid #f1f5f9 !important; }
    :host-context(.light-mode) .hotel-name-text,
    :host-context(body.theme-light) .hotel-name-text,
    :host-context(.light-mode) .host-name-text,
    :host-context(body.theme-light) .host-name-text,
    :host-context(.light-mode) .hotel-city-text,
    :host-context(body.theme-light) .hotel-city-text,
    :host-context(.light-mode) .hotel-rooms-text,
    :host-context(body.theme-light) .hotel-rooms-text { color: #0f172a !important; }
    :host-context(.light-mode) .hotel-revenue-text,
    :host-context(body.theme-light) .hotel-revenue-text { color: #059669 !important; }

    :host-context(.light-mode) .status-pill.status-active,
    :host-context(body.theme-light) .status-pill.status-active { background: #ecfdf5 !important; color: #047857 !important; border-color: #a7f3d0 !important; }
    :host-context(.light-mode) .status-pill.status-pending,
    :host-context(body.theme-light) .status-pill.status-pending { background: #fffbeb !important; color: #b45309 !important; border-color: #fde68a !important; }
    :host-context(.light-mode) .status-pill.status-locked,
    :host-context(body.theme-light) .status-pill.status-locked { background: #fff1f2 !important; color: #be123c !important; border-color: #fecdd3 !important; }
    :host-context(.light-mode) .btn-action-icon,
    :host-context(body.theme-light) .btn-action-icon { background: #f1f5f9 !important; border-color: #e2e8f0 !important; color: #475569 !important; }

    :host-context(.light-mode) .pagination-container,
    :host-context(body.theme-light) .pagination-container { border-color: #e2e8f0 !important; color: #64748b !important; }
    :host-context(.light-mode) .page-size-select,
    :host-context(body.theme-light) .page-size-select,
    :host-context(.light-mode) .custom-page-btn,
    :host-context(body.theme-light) .custom-page-btn,
    :host-context(.light-mode) .custom-page-num,
    :host-context(body.theme-light) .custom-page-num { background-color: #ffffff !important; border-color: #cbd5e1 !important; color: #475569 !important; }
    :host-context(.light-mode) .custom-page-num.active-page,
    :host-context(body.theme-light) .custom-page-num.active-page { background-color: #4f46e5 !important; border-color: #4f46e5 !important; color: #ffffff !important; }

    :host-context(.light-mode) .modal-box-modern,
    :host-context(body.theme-light) .modal-box-modern { background: #ffffff !important; border: 1px solid #e2e8f0 !important; }
    :host-context(.light-mode) .modal-title-text,
    :host-context(body.theme-light) .modal-title-text,
    :host-context(.light-mode) .modal-item-title,
    :host-context(body.theme-light) .modal-item-title { color: #0f172a !important; }
    :host-context(.light-mode) .modal-detail-panel,
    :host-context(body.theme-light) .modal-detail-panel { background: #f8fafc !important; border-color: #e2e8f0 !important; }
    :host-context(.light-mode) .modal-close-btn,
    :host-context(body.theme-light) .modal-close-btn { filter: none !important; }
  `]
})
export class AdminHotelsComponent {
  @Input() canEdit = true;
  hotelsList = signal<AdminHotelItem[]>([]);

  @Input() set hotels(v: AdminHotelItem[]) {
    if (v && Array.isArray(v) && v.length > 0) {
      this.hotelsList.set(v);
    }
  }
  get hotels(): AdminHotelItem[] {
    return this.hotelsList();
  }

  @Output() onExportCsv = new EventEmitter<void>();
  @Output() onStatusChange = new EventEmitter<{ hotel: AdminHotelItem, status: string }>();

  searchQuery = signal<string>('');
  cityFilter = signal<string>('ALL');
  statusFilter = signal<string>('ALL');

  pageIndex = signal<number>(0);
  pageSize = signal<number>(10);
  pageSizeOptions = [5, 10, 20, 50, 100];

  selectedHotel = signal<AdminHotelItem | null>(null);

  mathMin = Math.min;

  totalHotelsCount = computed(() => this.hotelsList().length);
  publishedCount = computed(() => this.hotelsList().filter(h => h.status === 'PUBLISHED').length);
  pendingCount = computed(() => this.hotelsList().filter(h => h.status === 'PENDING_APPROVAL').length);
  suspendedCount = computed(() => this.hotelsList().filter(h => h.status === 'SUSPENDED').length);

  availableCities = computed(() => {
    const set = new Set<string>();
    this.hotelsList().forEach(h => { if (h.city) set.add(h.city); });
    return Array.from(set);
  });

  filteredHotels = computed(() => {
    let list = this.hotelsList();
    const q = this.searchQuery().trim().toLowerCase();
    const city = this.cityFilter();
    const st = this.statusFilter();

    if (st !== 'ALL') {
      list = list.filter(h => h.status === st);
    }
    if (city !== 'ALL') {
      list = list.filter(h => h.city === city);
    }
    if (q) {
      list = list.filter(h =>
        (h.name && h.name.toLowerCase().includes(q)) ||
        (h.hostName && h.hostName.toLowerCase().includes(q)) ||
        (h.address && h.address.toLowerCase().includes(q)) ||
        (h.city && h.city.toLowerCase().includes(q))
      );
    }
    return [...list].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  paginatedHotels = computed(() => {
    const list = this.filteredHotels();
    const start = this.pageIndex() * this.pageSize();
    return list.slice(start, start + this.pageSize());
  });

  totalPages = computed(() => Math.ceil(this.filteredHotels().length / this.pageSize()) || 1);

  pageNumbers = computed(() => {
    const total = this.totalPages();
    const current = this.pageIndex();
    const maxVisible = 5;
    const pages: number[] = [];

    let start = Math.max(0, current - Math.floor(maxVisible / 2));
    let end = Math.min(total - 1, start + maxVisible - 1);

    if (end - start + 1 < maxVisible) {
      start = Math.max(0, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  });

  setStatusFilter(st: string): void {
    this.statusFilter.set(st);
    this.pageIndex.set(0);
  }

  onSearchChange(val: string): void {
    this.searchQuery.set(val);
    this.pageIndex.set(0);
  }

  onCityFilterChange(val: string): void {
    this.cityFilter.set(val);
    this.pageIndex.set(0);
  }

  onStatusFilterChange(val: string): void {
    this.statusFilter.set(val);
    this.pageIndex.set(0);
  }

  onPageSizeChange(val: number): void {
    this.pageSize.set(Number(val));
    this.pageIndex.set(0);
  }

  setPage(p: number): void {
    if (p >= 0 && p < this.totalPages()) {
      this.pageIndex.set(p);
    }
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.cityFilter.set('ALL');
    this.statusFilter.set('ALL');
    this.pageIndex.set(0);
  }

  trackById(index: number, item: AdminHotelItem): any {
    return item.id ?? index;
  }

  openDetailModal(item: AdminHotelItem): void {
    this.selectedHotel.set(item);
  }

  closeDetailModal(): void {
    this.selectedHotel.set(null);
  }

  updateStatus(hotel: AdminHotelItem, status: any): void {
    hotel.status = status;
    this.onStatusChange.emit({ hotel, status });
  }

  getStatusPillClass(status?: string): string {
    switch (status) {
      case 'PUBLISHED': return 'status-active';
      case 'PENDING_APPROVAL': return 'status-pending';
      case 'APPROVED': return 'status-active';
      case 'SUSPENDED': case 'REJECTED': return 'status-locked';
      default: return 'status-muted';
    }
  }

  getStatusDotClass(status?: string): string {
    switch (status) {
      case 'PUBLISHED': case 'APPROVED': return 'active-dot';
      case 'PENDING_APPROVAL': return 'pending-dot';
      case 'SUSPENDED': case 'REJECTED': return 'locked-dot';
      default: return '';
    }
  }

  getStatusLabel(status?: string): string {
    switch (status) {
      case 'PUBLISHED': return 'Đang niêm yết';
      case 'PENDING_APPROVAL': return 'Chờ duyệt';
      case 'APPROVED': return 'Đã phê duyệt';
      case 'SUSPENDED': return 'Đã đình chỉ';
      case 'UNPUBLISHED': return 'Tạm ẩn';
      case 'REJECTED': return 'Từ chối';
      default: return status || 'Chưa rõ';
    }
  }
}
