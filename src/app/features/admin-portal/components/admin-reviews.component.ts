import { Component, Input, Output, EventEmitter, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../core/services/toast.service';
import { TablePaginationComponent } from '../../../shared/components/table-pagination.component';

export interface AdminReviewItem {
  id: number;
  userName: string;
  hotelName: string;
  bookingId: number;
  rating: number;
  comment: string;
  createdDate: string;
  status: 'PUBLISHED' | 'PENDING' | 'HIDDEN' | 'REPORTED' | 'REMOVED';
  hostReply?: string;
}

@Component({
  selector: 'app-admin-reviews',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  styleUrl: '../admin-portal.css',
  template: `
    <!-- Top Review KPIs (Minimalist Slate / Indigo Theme) -->
    <div class="row g-3 mb-4">
      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="statusFilter() === 'ALL'"
          (click)="setStatusFilter('ALL')"
        >
          <div class="kpi-icon-minimal"><i class="fas fa-star-half-stroke"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">TỔNG ĐÁNH GIÁ SÀN</div>
            <div class="kpi-value-text mt-1">{{ totalReviewsCount() }}</div>
            <div class="kpi-subtext positive mt-1"><i class="fas fa-comments me-1"></i>Toàn bộ phản hồi từ khách</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="statusFilter() === 'PUBLISHED'"
          (click)="setStatusFilter('PUBLISHED')"
        >
          <div class="kpi-icon-minimal"><i class="fas fa-circle-check text-slate-300"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">ĐIỂM TRUNG BÌNH SÀN</div>
            <div class="kpi-value-text mt-1 d-flex align-items-center gap-1">
              <span>{{ avgRating() }}</span>
              <span class="fs-6 text-warning"><i class="fas fa-star"></i></span>
            </div>
            <div class="kpi-subtext positive mt-1">{{ publishedCount() }} đánh giá công khai</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="statusFilter() === 'REPORTED'"
          (click)="setStatusFilter('REPORTED')"
        >
          <div class="kpi-icon-minimal"><i class="fas fa-triangle-exclamation text-slate-300"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">BỊ BÁO CÁO VI PHẠM</div>
            <div class="kpi-value-text mt-1">{{ reportedCount() }}</div>
            <div class="kpi-subtext mt-1 font-monospace" [class.text-danger]="reportedCount() > 0">
              {{ reportedCount() > 0 ? 'Cần kiểm tra xử lý' : 'Không có vi phạm' }}
            </div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="statusFilter() === 'PENDING'"
          (click)="setStatusFilter('PENDING')"
        >
          <div class="kpi-icon-minimal"><i class="fas fa-clock text-slate-300"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">CHỜ KIỂM DUYỆT</div>
            <div class="kpi-value-text mt-1">{{ pendingCount() }}</div>
            <div class="kpi-subtext mt-1 text-slate-400">Đánh giá mới gửi lên</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Control Card -->
    <div class="modern-card mb-4 p-3 review-control-card">
      
      <!-- Toolbar Header -->
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3 pb-3 border-bottom review-toolbar-divider">
        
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
            <span class="seg-count-badge">{{ totalReviewsCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="statusFilter() === 'PUBLISHED'"
            (click)="setStatusFilter('PUBLISHED')"
          >
            <i class="fas fa-globe"></i>
            <span>Hiển thị</span>
            <span class="seg-count-badge">{{ publishedCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="statusFilter() === 'PENDING'"
            (click)="setStatusFilter('PENDING')"
          >
            <i class="fas fa-clock"></i>
            <span>Chờ duyệt</span>
            <span class="seg-count-badge">{{ pendingCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="statusFilter() === 'REPORTED'"
            (click)="setStatusFilter('REPORTED')"
          >
            <i class="fas fa-flag"></i>
            <span>Báo cáo</span>
            <span class="seg-count-badge">{{ reportedCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="statusFilter() === 'HIDDEN'"
            (click)="setStatusFilter('HIDDEN')"
          >
            <i class="fas fa-eye-slash"></i>
            <span>Đã ẩn</span>
            <span class="seg-count-badge">{{ hiddenCount() }}</span>
          </button>
        </div>

        <!-- Global Actions -->
        <div class="d-flex align-items-center gap-2">
          <button class="btn btn-outline-secondary btn-sm rounded-pill px-3 micro-text fw-semibold btn-export" (click)="onExportCsv.emit()">
            <i class="fas fa-file-excel me-1"></i> Xuất Báo Cáo (CSV)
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
              class="form-control review-search-input micro-text" 
              placeholder="Tìm theo Khách hàng, Khách sạn, Nhận xét..." 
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
          <!-- Rating Filter -->
          <select 
            class="form-select form-select-sm review-filter-select micro-text" 
            style="width: auto; min-width: 150px;" 
            [ngModel]="ratingFilter()" 
            (ngModelChange)="onRatingFilterChange($event)"
          >
            <option value="ALL">Tất cả mức đánh giá</option>
            <option value="5">5 sao (Xuất sắc)</option>
            <option value="4">4 sao (Tốt)</option>
            <option value="3">3 sao (Trung bình)</option>
            <option value="2">2 sao (Kém)</option>
            <option value="1">1 sao (Rất kém)</option>
          </select>

          <!-- Status Filter -->
          <select 
            class="form-select form-select-sm review-filter-select micro-text" 
            style="width: auto; min-width: 170px;" 
            [ngModel]="statusFilter()" 
            (ngModelChange)="onStatusFilterChange($event)"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="PUBLISHED">Đang hiển thị (PUBLISHED)</option>
            <option value="PENDING">Chờ kiểm duyệt (PENDING)</option>
            <option value="REPORTED">Bị báo cáo (REPORTED)</option>
            <option value="HIDDEN">Đã ẩn (HIDDEN)</option>
          </select>

          <!-- Reset Filter Button -->
          <button 
            *ngIf="searchQuery() || ratingFilter() !== 'ALL' || statusFilter() !== 'ALL'"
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

    <!-- Review Table Card -->
    <div class="modern-card border-0 p-0 shadow-lg overflow-hidden position-relative mb-4 review-table-wrapper">
      <div class="table-responsive">
        <table class="table table-modern align-middle mb-0">
          <thead>
            <tr>
              <th class="ps-3" style="width: 180px;">Khách Hàng</th>
              <th style="width: 200px;">Khách Sạn & Booking</th>
              <th class="text-center" style="width: 100px;">Điểm Sao</th>
              <th>Nội Dung Nhận Xét & Phản Hồi</th>
              <th class="text-center" style="width: 130px;">Thời Gian</th>
              <th class="text-center" style="width: 120px;">Trạng Thái</th>
              <th class="text-end pe-3" style="width: 130px;">Hành Động</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let r of paginatedReviews(); trackBy: trackById">
              
              <!-- User -->
              <td class="ps-3">
                <div class="fw-bold review-cust-name text-truncate">{{ r.userName }}</div>
                <div class="micro-text text-muted font-monospace">#ID-{{ r.id }}</div>
              </td>

              <!-- Hotel & Booking ID -->
              <td>
                <div class="fw-semibold review-hotel-name text-truncate" [title]="r.hotelName">
                  {{ r.hotelName }}
                </div>
                <div class="micro-text font-monospace text-primary">#BK-{{ r.bookingId }}</div>
              </td>

              <!-- Star Rating -->
              <td class="text-center">
                <div class="d-inline-flex align-items-center gap-1">
                  <i class="fas fa-star text-warning" style="font-size: 0.85rem;"></i>
                  <span class="fw-bold font-monospace review-star-score">{{ r.rating }}.0</span>
                </div>
              </td>

              <!-- Content -->
              <td>
                <div class="review-comment-text micro-text mb-1">{{ r.comment }}</div>
                <div *ngIf="r.hostReply" class="ps-2 border-start border-2 border-primary border-opacity-50 micro-text text-slate-400 mt-1">
                  <strong class="text-primary font-monospace me-1">Host phản hồi:</strong>{{ r.hostReply }}
                </div>
              </td>

              <!-- Created Date -->
              <td class="text-center micro-text font-monospace text-muted">
                {{ r.createdDate }}
              </td>

              <!-- Status -->
              <td class="text-center">
                <span 
                  class="status-pill"
                  [ngClass]="getStatusPillClass(r.status)"
                >
                  <span class="status-dot" [ngClass]="getStatusDotClass(r.status)"></span>
                  {{ getStatusLabel(r.status) }}
                </span>
              </td>

              <!-- Actions -->
              <td class="text-end pe-3">
                <div *ngIf="canEdit" class="d-inline-flex align-items-center gap-1">
                  <button 
                    *ngIf="r.status !== 'PUBLISHED'"
                    type="button" 
                    class="btn-action-icon btn-approve" 
                    (click)="updateStatus(r, 'PUBLISHED')" 
                    title="Phê duyệt hiển thị công khai"
                  >
                    <i class="fas fa-check"></i>
                  </button>

                  <button 
                    *ngIf="r.status === 'PUBLISHED'"
                    type="button" 
                    class="btn-action-icon btn-suspend" 
                    (click)="updateStatus(r, 'HIDDEN')" 
                    title="Ẩn đánh giá này"
                  >
                    <i class="fas fa-eye-slash"></i>
                  </button>

                  <button 
                    type="button" 
                    class="btn-action-icon btn-approve" 
                    (click)="replyToReview(r)" 
                    title="Phản hồi đánh giá khách hàng"
                  >
                    <i class="fas fa-reply"></i>
                  </button>

                  <button 
                    type="button" 
                    class="btn-action-icon btn-delete" 
                    (click)="deleteReview(r)" 
                    title="Xóa đánh giá vi phạm"
                  >
                    <i class="fas fa-trash-alt"></i>
                  </button>
                </div>
                <span *ngIf="!canEdit" class="micro-text text-muted">Chỉ xem</span>
              </td>

            </tr>

            <!-- Empty State -->
            <tr *ngIf="filteredReviews().length === 0">
              <td colspan="7" class="text-center py-5">
                <div class="text-secondary opacity-40 mb-2">
                  <i class="fas fa-comments fs-1"></i>
                </div>
                <div class="empty-state-title fw-bold">Không tìm thấy đánh giá nào</div>
                <div class="empty-state-subtitle micro-text mt-1">Hãy thử thay đổi từ khóa tìm kiếm hoặc lọc theo số sao khác.</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination Bar -->
      <app-table-pagination
        [totalItems]="filteredReviews().length"
        [pageIndex]="pageIndex()"
        [pageSize]="pageSize()"
        itemLabel="đánh giá"
        (pageIndexChange)="setPage($event)"
        (pageSizeChange)="onPageSizeChange($event)">
      </app-table-pagination>

    </div>
  `,
  styles: [`
    /* DARK THEME */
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
    .kpi-label-text { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; color: #94a3b8; }
    .kpi-value-text { font-size: 1.45rem; font-weight: 800; color: #ffffff; line-height: 1.1; }
    .kpi-subtext { font-size: 0.72rem; font-weight: 600; color: #94a3b8; }
    .kpi-subtext.positive { color: #34d399; }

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

    .search-icon-addon, .review-search-input, .review-filter-select {
      background-color: #0f172a;
      border-color: rgba(255, 255, 255, 0.1);
      color: #ffffff;
    }
    .review-search-input:focus, .review-filter-select:focus {
      border-color: #6366f1;
      background-color: #0f172a;
      color: #ffffff;
    }
    .search-clear-btn { border-color: rgba(255, 255, 255, 0.1); color: #94a3b8; }
    .review-toolbar-divider { border-color: rgba(255, 255, 255, 0.08) !important; }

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

    .review-cust-name, .review-hotel-name { color: #ffffff; }
    .review-comment-text { color: #cbd5e1; }
    .review-star-score { color: #f59e0b; }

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
    .status-pill.status-neutral { background: rgba(148, 163, 184, 0.1); color: #94a3b8; border: 1px solid rgba(148, 163, 184, 0.25); }

    .status-dot { width: 6px; height: 6px; border-radius: 50%; display: inline-block; }
    .status-dot.active-dot { background-color: #10b981; }
    .status-dot.pending-dot { background-color: #f59e0b; }
    .status-dot.locked-dot { background-color: #ef4444; }
    .status-dot.neutral-dot { background-color: #94a3b8; }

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
    .btn-action-icon:hover { background: rgba(255, 255, 255, 0.12); color: #ffffff; }
    .btn-action-icon.btn-approve:hover { background: #10b981; color: #ffffff; }
    .btn-action-icon.btn-suspend:hover { background: #f59e0b; color: #ffffff; }
    .btn-action-icon.btn-delete:hover { background: #ef4444; color: #ffffff; }

    .pagination-container { border-color: rgba(255, 255, 255, 0.08) !important; color: #94a3b8; }
    .page-size-select, .custom-page-btn, .custom-page-num {
      background-color: #0f172a;
      border-color: rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
      border-radius: 6px;
      padding: 4px 10px;
    }
    .custom-page-num.active-page { background-color: #6366f1 !important; color: #ffffff !important; font-weight: 700; }

    /* LIGHT THEME */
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
    :host-context(body.theme-light) .kpi-card-minimal.kpi-active-pill .kpi-label-text { color: #4338ca !important; font-weight: 800 !important; }
    :host-context(.light-mode) .kpi-card-minimal.kpi-active-pill .kpi-value-text,
    :host-context(body.theme-light) .kpi-card-minimal.kpi-active-pill .kpi-value-text { color: #312e81 !important; }

    :host-context(.light-mode) .view-mode-segmented-pills,
    :host-context(body.theme-light) .view-mode-segmented-pills { background: #f1f5f9 !important; border: 1px solid #e2e8f0 !important; }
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

    :host-context(.light-mode) .review-control-card,
    :host-context(body.theme-light) .review-control-card,
    :host-context(.light-mode) .review-table-wrapper,
    :host-context(body.theme-light) .review-table-wrapper {
      background: #ffffff !important;
      border: 1px solid #e2e8f0 !important;
    }
    :host-context(.light-mode) .review-toolbar-divider,
    :host-context(body.theme-light) .review-toolbar-divider { border-color: #e2e8f0 !important; }
    :host-context(.light-mode) .search-icon-addon,
    :host-context(body.theme-light) .search-icon-addon { background-color: #f8fafc !important; border-color: #cbd5e1 !important; color: #64748b !important; }
    :host-context(.light-mode) .review-search-input,
    :host-context(body.theme-light) .review-search-input,
    :host-context(.light-mode) .review-filter-select,
    :host-context(body.theme-light) .review-filter-select { background-color: #ffffff !important; border-color: #cbd5e1 !important; color: #0f172a !important; }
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
    :host-context(.light-mode) .review-cust-name,
    :host-context(body.theme-light) .review-cust-name,
    :host-context(.light-mode) .review-hotel-name,
    :host-context(body.theme-light) .review-hotel-name { color: #0f172a !important; }
    :host-context(.light-mode) .review-comment-text,
    :host-context(body.theme-light) .review-comment-text { color: #334155 !important; }

    :host-context(.light-mode) .status-pill.status-active,
    :host-context(body.theme-light) .status-pill.status-active { background: #ecfdf5 !important; color: #047857 !important; border-color: #a7f3d0 !important; }
    :host-context(.light-mode) .status-pill.status-pending,
    :host-context(body.theme-light) .status-pill.status-pending { background: #fffbeb !important; color: #b45309 !important; border-color: #fde68a !important; }
    :host-context(.light-mode) .status-pill.status-locked,
    :host-context(body.theme-light) .status-pill.status-locked { background: #fff1f2 !important; color: #be123c !important; border-color: #fecdd3 !important; }
    :host-context(.light-mode) .status-pill.status-neutral,
    :host-context(body.theme-light) .status-pill.status-neutral { background: #f1f5f9 !important; color: #475569 !important; border-color: #cbd5e1 !important; }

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
  `]
})
export class AdminReviewsComponent implements OnInit {
  @Input() canEdit = true;
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);

  reviewsList = signal<AdminReviewItem[]>([]);

  ngOnInit(): void {
    this.loadReviews();
  }

  loadReviews(): void {
    this.http.get<any[]>(`${environment.apiUrl}/stay-manager/reviews/admin`).subscribe({
      next: rows => {
        const mapped: AdminReviewItem[] = (rows || []).map(r => ({
          id: r.id,
          userName: r.userName || r.username || 'Khách hàng',
          hotelName: r.hotelName || 'SmartStay Property',
          bookingId: r.bookingId || 0,
          rating: r.rating || 5,
          comment: r.comment || '',
          createdDate: r.createdAt ? new Date(r.createdAt).toLocaleString('vi-VN') : '',
          status: (r.status || 'PUBLISHED') as any,
          hostReply: r.hostReply
        }));
        this.reviewsList.set(mapped);
        this.emitPendingCount();
      },
      error: () => {}
    });
  }

  @Input() set reviews(v: AdminReviewItem[]) {
    if (v && Array.isArray(v)) {
      this.reviewsList.set(v);
    }
  }
  get reviews(): AdminReviewItem[] {
    return this.reviewsList();
  }

  @Output() onExportCsv = new EventEmitter<void>();
  @Output() pendingCountChange = new EventEmitter<number>();

  private emitPendingCount(): void {
    const cnt = this.reviewsList().filter(r => {
      const st = String(r.status || '').toUpperCase();
      return st === 'PENDING' || st === 'REPORTED' || st === 'FLAGGED';
    }).length;
    this.pendingCountChange.emit(cnt);
  }

  searchQuery = signal<string>('');
  ratingFilter = signal<string>('ALL');
  statusFilter = signal<string>('ALL');

  pageIndex = signal<number>(0);
  pageSize = signal<number>(10);
  pageSizeOptions = [5, 10, 20, 50, 100];

  mathMin = Math.min;

  totalReviewsCount = computed(() => this.reviewsList().length);
  publishedCount = computed(() => this.reviewsList().filter(r => r.status === 'PUBLISHED').length);
  reportedCount = computed(() => this.reviewsList().filter(r => r.status === 'REPORTED').length);
  pendingCount = computed(() => this.reviewsList().filter(r => r.status === 'PENDING').length);
  hiddenCount = computed(() => this.reviewsList().filter(r => r.status === 'HIDDEN').length);

  avgRating = computed(() => {
    const pub = this.reviewsList().filter(r => r.status === 'PUBLISHED');
    if (pub.length === 0) return '5.0';
    const sum = pub.reduce((acc, r) => acc + r.rating, 0);
    return (sum / pub.length).toFixed(1);
  });

  filteredReviews = computed(() => {
    let list = this.reviewsList();
    const q = this.searchQuery().trim().toLowerCase();
    const rate = this.ratingFilter();
    const st = this.statusFilter();

    if (rate !== 'ALL') {
      list = list.filter(r => r.rating === Number(rate));
    }
    if (st !== 'ALL') {
      list = list.filter(r => r.status === st);
    }
    if (q) {
      list = list.filter(r =>
        (r.userName && r.userName.toLowerCase().includes(q)) ||
        (r.hotelName && r.hotelName.toLowerCase().includes(q)) ||
        (r.comment && r.comment.toLowerCase().includes(q))
      );
    }
    return [...list].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  paginatedReviews = computed(() => {
    const list = this.filteredReviews();
    const start = this.pageIndex() * this.pageSize();
    return list.slice(start, start + this.pageSize());
  });

  totalPages = computed(() => Math.ceil(this.filteredReviews().length / this.pageSize()) || 1);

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

  onRatingFilterChange(val: string): void {
    this.ratingFilter.set(val);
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
    this.ratingFilter.set('ALL');
    this.statusFilter.set('ALL');
    this.pageIndex.set(0);
  }

  trackById(index: number, item: AdminReviewItem): any {
    return item.id ?? index;
  }

  updateStatus(r: AdminReviewItem, status: any): void {
    this.http.put<any>(`${environment.apiUrl}/stay-manager/reviews/${r.id}/status`, { status }).subscribe({
      next: () => {
        this.reviewsList.update(list => list.map(item => item.id === r.id ? { ...item, status } : item));
        this.emitPendingCount();
        this.toast.success(`Đã cập nhật trạng thái đánh giá #${r.id} sang ${this.getStatusLabel(status)}.`);
      },
      error: err => this.toast.error(err?.error?.message || 'Không thể cập nhật trạng thái đánh giá.')
    });
  }

  replyToReview(r: AdminReviewItem): void {
    const reply = window.prompt(`Nhập phản hồi cho đánh giá của ${r.userName}:`, r.hostReply || '');
    if (reply === null || !reply.trim()) return;
    this.http.put<any>(`${environment.apiUrl}/stay-manager/reviews/${r.id}/reply`, { hostReply: reply.trim() }).subscribe({
      next: updated => {
        this.reviewsList.update(list => list.map(item => item.id === r.id ? { ...item, hostReply: updated.hostReply } : item));
        this.toast.success('Đã lưu phản hồi đánh giá vào cơ sở dữ liệu!');
      },
      error: err => this.toast.error(err?.error?.message || 'Không thể lưu phản hồi.')
    });
  }

  deleteReview(r: AdminReviewItem): void {
    if (!confirm(`Xác nhận xóa vĩnh viễn đánh giá #${r.id} của ${r.userName}?`)) return;
    this.http.delete(`${environment.apiUrl}/stay-manager/reviews/${r.id}`).subscribe({
      next: () => {
        this.reviewsList.update(list => list.filter(item => item.id !== r.id));
        this.emitPendingCount();
        this.toast.success(`Đã xóa đánh giá #${r.id}.`);
      },
      error: err => this.toast.error(err?.error?.message || 'Không thể xóa đánh giá.')
    });
  }

  getStatusPillClass(status: string): string {
    switch (status) {
      case 'PUBLISHED': return 'status-active';
      case 'PENDING': return 'status-pending';
      case 'REPORTED': return 'status-locked';
      default: return 'status-neutral';
    }
  }

  getStatusDotClass(status: string): string {
    switch (status) {
      case 'PUBLISHED': return 'active-dot';
      case 'PENDING': return 'pending-dot';
      case 'REPORTED': return 'locked-dot';
      default: return 'neutral-dot';
    }
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'PUBLISHED': return 'Hiển thị';
      case 'PENDING': return 'Chờ duyệt';
      case 'REPORTED': return 'Bị báo cáo';
      case 'HIDDEN': return 'Đã ẩn';
      case 'REMOVED': return 'Đã xóa';
      default: return status;
    }
  }
}
