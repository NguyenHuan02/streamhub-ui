import { Component, Input, Output, EventEmitter, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TablePaginationComponent } from '../../../shared/components/table-pagination.component';

export interface AdminBookingItem {
  id: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  hotelName: string;
  hostName: string;
  roomName: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  totalAmount: number;
  commissionAmount: number;
  paymentStatus: 'PAID' | 'UNPAID' | 'REFUNDED';
  bookingStatus: 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED' | 'REFUND_PENDING' | 'REFUNDED' | 'NO_SHOW';
  createdAt: string;
  notes?: string;
}

@Component({
  selector: 'app-admin-bookings',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  styleUrl: '../admin-portal.css',
  template: `
    <!-- Top Booking KPIs -->
    <div class="row g-3 mb-4">
      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="statusFilter() === 'ALL'"
          (click)="setStatusFilter('ALL')"
        >
          <div class="kpi-icon-minimal"><i class="fas fa-calendar-check"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">TỔNG ĐƠN ĐẶT PHÒNG</div>
            <div class="kpi-value-text mt-1">{{ totalBookingsCount() }}</div>
            <div class="kpi-subtext positive mt-1"><i class="fas fa-arrow-up me-1"></i>Toàn bộ booking trên sàn</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="statusFilter() === 'CHECKED_IN'"
          (click)="setStatusFilter('CHECKED_IN')"
        >
          <div class="kpi-icon-minimal success-icon"><i class="fas fa-key"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">ĐANG LƯU TRÚ (CHECKED-IN)</div>
            <div class="kpi-value-text mt-1">{{ checkedInCount() }}</div>
            <div class="kpi-subtext success mt-1">Khách đang ở tại cơ sở</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="statusFilter() === 'PENDING'"
          (click)="setStatusFilter('PENDING')"
        >
          <div class="kpi-icon-minimal warning-icon"><i class="fas fa-clock"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">CHỜ XÁC NHẬN</div>
            <div class="kpi-value-text mt-1">{{ pendingCount() }}</div>
            <div class="kpi-subtext warning mt-1">Đang chờ Host nhận đơn</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="statusFilter() === 'REFUND_PENDING'"
          (click)="setStatusFilter('REFUND_PENDING')"
        >
          <div class="kpi-icon-minimal danger-icon"><i class="fas fa-hand-holding-dollar"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">YÊU CẦU HOÀN TIỀN</div>
            <div class="kpi-value-text mt-1">{{ refundPendingCount() }}</div>
            <div class="kpi-subtext danger mt-1">{{ refundPendingCount() > 0 ? 'Cần Super Admin xử lý' : 'Không có yêu cầu' }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Booking Control Card -->
    <div class="modern-card mb-4 p-3 booking-control-card">
      
      <!-- Toolbar Header -->
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3 pb-3 border-bottom booking-toolbar-divider">
        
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
            <span class="seg-count-badge">{{ totalBookingsCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="statusFilter() === 'CONFIRMED'"
            (click)="setStatusFilter('CONFIRMED')"
          >
            <i class="fas fa-circle-check text-success"></i>
            <span>Đã xác nhận</span>
            <span class="seg-count-badge">{{ confirmedCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="statusFilter() === 'CHECKED_IN'"
            (click)="setStatusFilter('CHECKED_IN')"
          >
            <i class="fas fa-key text-primary"></i>
            <span>Đang lưu trú</span>
            <span class="seg-count-badge">{{ checkedInCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="statusFilter() === 'REFUND_PENDING'"
            (click)="setStatusFilter('REFUND_PENDING')"
          >
            <i class="fas fa-rotate-left text-warning"></i>
            <span>Chờ hoàn tiền</span>
            <span class="seg-count-badge">{{ refundPendingCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="statusFilter() === 'CANCELLED'"
            (click)="setStatusFilter('CANCELLED')"
          >
            <i class="fas fa-ban text-danger"></i>
            <span>Đã hủy</span>
            <span class="seg-count-badge">{{ cancelledCount() }}</span>
          </button>
        </div>

        <!-- Global Actions -->
        <div class="d-flex align-items-center gap-2">
          <button class="btn btn-outline-secondary btn-sm rounded-pill px-3 micro-text fw-semibold btn-export" (click)="onExportCsv.emit()">
            <i class="fas fa-file-excel me-1 text-success"></i> Xuất Báo Cáo Booking (CSV)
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
              class="form-control booking-search-input micro-text" 
              placeholder="Tìm theo Mã #BOOK, Khách hàng, SĐT, Khách sạn, Host..." 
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
          <!-- Payment Filter -->
          <select 
            class="form-select form-select-sm booking-filter-select micro-text" 
            style="width: auto; min-width: 150px;" 
            [ngModel]="paymentFilter()" 
            (ngModelChange)="onPaymentFilterChange($event)"
          >
            <option value="ALL">Tất cả thanh toán</option>
            <option value="PAID">🟢 Đã thanh toán (PAID)</option>
            <option value="UNPAID">🟡 Chưa thanh toán (UNPAID)</option>
            <option value="REFUNDED">🔴 Đã hoàn tiền (REFUNDED)</option>
          </select>

          <!-- Status Filter -->
          <select 
            class="form-select form-select-sm booking-filter-select micro-text" 
            style="width: auto; min-width: 150px;" 
            [ngModel]="statusFilter()" 
            (ngModelChange)="onStatusFilterChange($event)"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="PENDING">🟡 PENDING (Chờ duyệt)</option>
            <option value="CONFIRMED">🔵 CONFIRMED (Đã xác nhận)</option>
            <option value="CHECKED_IN">🟢 CHECKED_IN (Đang ở)</option>
            <option value="CHECKED_OUT">⚪ CHECKED_OUT (Hoàn tất)</option>
            <option value="REFUND_PENDING">🟠 REFUND_PENDING (Chờ hoàn)</option>
            <option value="REFUNDED">🟣 REFUNDED (Đã hoàn tiền)</option>
            <option value="CANCELLED">🔴 CANCELLED (Đã hủy)</option>
          </select>

          <!-- Reset Filter Button -->
          <button 
            *ngIf="hasActiveFilters()"
            type="button" 
            class="btn btn-outline-secondary btn-sm rounded-pill micro-text btn-reset-filter" 
            (click)="resetFilters()"
            title="Xóa tất cả bộ lọc"
          >
            <i class="fas fa-rotate-left me-1"></i> Reset
          </button>
        </div>
      </div>

      <!-- Date & Month Range Filter Bar -->
      <div class="booking-time-bar mt-3 pt-3 border-top booking-toolbar-divider">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <!-- Mode Switch + Target Field -->
          <div class="d-flex flex-wrap align-items-center gap-2">
            <span class="time-bar-lbl">
              <i class="fas fa-calendar-days me-1"></i>Thời gian:
            </span>

            <div class="time-mode-pills">
              <button type="button" class="time-mode-btn" [class.active]="timeFilterMode() === 'ALL'" (click)="setTimeFilterMode('ALL')">
                Tất cả
              </button>
              <button type="button" class="time-mode-btn" [class.active]="timeFilterMode() === 'DATE_RANGE'" (click)="setTimeFilterMode('DATE_RANGE')">
                Theo ngày
              </button>
              <button type="button" class="time-mode-btn" [class.active]="timeFilterMode() === 'MONTH_RANGE'" (click)="setTimeFilterMode('MONTH_RANGE')">
                Theo tháng
              </button>
            </div>

            <select
              *ngIf="timeFilterMode() !== 'ALL'"
              class="form-select form-select-sm booking-filter-select micro-text"
              style="width: auto; min-width: 145px;"
              [ngModel]="dateTargetField()"
              (ngModelChange)="onDateTargetChange($event)"
            >
              <option value="CHECK_IN">Mốc: Ngày nhận phòng</option>
              <option value="CREATED_AT">Mốc: Ngày tạo đơn</option>
              <option value="CHECK_OUT">Mốc: Ngày trả phòng</option>
            </select>

            <!-- DATE RANGE INPUTS -->
            <div *ngIf="timeFilterMode() === 'DATE_RANGE'" class="time-range-inputs">
              <div class="time-input-group">
                <span class="time-input-lbl">Từ ngày</span>
                <input
                  type="date"
                  class="form-control form-control-sm booking-search-input micro-text font-monospace"
                  [ngModel]="dateFrom()"
                  (ngModelChange)="onDateFromChange($event)"
                >
              </div>
              <span class="time-range-arrow">→</span>
              <div class="time-input-group">
                <span class="time-input-lbl">Đến ngày</span>
                <input
                  type="date"
                  class="form-control form-control-sm booking-search-input micro-text font-monospace"
                  [ngModel]="dateTo()"
                  (ngModelChange)="onDateToChange($event)"
                >
              </div>
            </div>

            <!-- MONTH RANGE INPUTS -->
            <div *ngIf="timeFilterMode() === 'MONTH_RANGE'" class="time-range-inputs">
              <div class="time-input-group">
                <span class="time-input-lbl">Từ tháng</span>
                <input
                  type="month"
                  class="form-control form-control-sm booking-search-input micro-text font-monospace"
                  [ngModel]="monthFrom()"
                  (ngModelChange)="onMonthFromChange($event)"
                >
              </div>
              <span class="time-range-arrow">→</span>
              <div class="time-input-group">
                <span class="time-input-lbl">Đến tháng</span>
                <input
                  type="month"
                  class="form-control form-control-sm booking-search-input micro-text font-monospace"
                  [ngModel]="monthTo()"
                  (ngModelChange)="onMonthToChange($event)"
                >
              </div>
            </div>
          </div>

          <!-- Quick Presets + Live Range Summary -->
          <div class="d-flex flex-wrap align-items-center gap-1.5">
            <ng-container *ngIf="timeFilterMode() === 'DATE_RANGE'">
              <button type="button" class="time-preset-chip" (click)="applyDatePreset('TODAY')">Hôm nay</button>
              <button type="button" class="time-preset-chip" (click)="applyDatePreset('LAST_7_DAYS')">7 ngày</button>
              <button type="button" class="time-preset-chip" (click)="applyDatePreset('LAST_30_DAYS')">30 ngày</button>
              <button type="button" class="time-preset-chip" (click)="applyDatePreset('THIS_MONTH_DAYS')">Tháng này</button>
            </ng-container>

            <ng-container *ngIf="timeFilterMode() === 'MONTH_RANGE'">
              <button type="button" class="time-preset-chip" (click)="applyMonthPreset('THIS_MONTH')">Tháng này</button>
              <button type="button" class="time-preset-chip" (click)="applyMonthPreset('LAST_3_MONTHS')">3 tháng</button>
              <button type="button" class="time-preset-chip" (click)="applyMonthPreset('LAST_6_MONTHS')">6 tháng</button>
              <button type="button" class="time-preset-chip" (click)="applyMonthPreset('THIS_YEAR')">Cả năm nay</button>
            </ng-container>

            <span *ngIf="timeFilterMode() !== 'ALL'" class="time-range-summary font-monospace">
              {{ filteredBookings().length }} đơn · {{ filteredTotalAmount() | number:'1.0-0' }}đ
            </span>
          </div>
        </div>
      </div>

    </div>

    <!-- Booking Table Card -->
    <div class="modern-card border-0 p-0 shadow-lg overflow-hidden position-relative mb-4 booking-table-wrapper">
      <div class="table-responsive">
        <table class="table table-modern align-middle mb-0">
          <thead>
            <tr>
              <th class="ps-3" style="width: 150px;">Mã Đặt Phòng</th>
              <th style="width: 200px;">Khách Hàng</th>
              <th style="width: 210px;">Khách Sạn & Phòng</th>
              <th style="width: 170px;">Thời Gian Lưu Trú</th>
              <th class="text-end" style="width: 130px;">Tổng Tiền</th>
              <th class="text-end" style="width: 110px;">Hoa Hồng (10%)</th>
              <th class="text-center" style="width: 120px;">Thanh Toán</th>
              <th class="text-center" style="width: 130px;">Trạng Thái</th>
              <th class="text-end pe-3" style="width: 130px;">Chi Tiết</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let b of paginatedBookings(); trackBy: trackById">
              
              <!-- Booking ID -->
              <td class="ps-3">
                <div class="fw-bold font-monospace booking-id-text">#BK-{{ b.id }}</div>
                <div class="micro-text font-monospace text-muted">{{ b.createdAt }}</div>
              </td>

              <!-- Customer -->
              <td>
                <div class="fw-semibold booking-cust-name text-truncate">{{ b.customerName }}</div>
                <div class="booking-cust-phone micro-text font-monospace">
                  <i class="fas fa-phone-alt contact-icon me-1"></i>{{ b.customerPhone }}
                </div>
              </td>

              <!-- Hotel & Room -->
              <td>
                <div class="fw-semibold booking-hotel-name text-truncate" [title]="b.hotelName">
                  <i class="fas fa-hotel property-icon me-1"></i>{{ b.hotelName }}
                </div>
                <div class="booking-room-name micro-text text-truncate">
                  Phòng: {{ b.roomName }} · Host: {{ b.hostName }}
                </div>
              </td>

              <!-- Stay Dates -->
              <td>
                <div class="booking-dates-text fw-medium micro-text font-monospace">
                  {{ b.checkInDate }} ➔ {{ b.checkOutDate }}
                </div>
                <div class="booking-nights-text micro-text font-monospace text-muted">
                  {{ b.nights }} đêm
                </div>
              </td>

              <!-- Total Amount -->
              <td class="text-end font-monospace fw-bold booking-amount-text">
                {{ b.totalAmount | number }}đ
              </td>

              <!-- Commission -->
              <td class="text-end font-monospace text-primary fw-semibold">
                {{ b.commissionAmount | number }}đ
              </td>

              <!-- Payment Status -->
              <td class="text-center">
                <span 
                  class="status-pill"
                  [ngClass]="b.paymentStatus === 'PAID' ? 'status-active' : (b.paymentStatus === 'UNPAID' ? 'status-pending' : 'status-locked')"
                >
                  <span class="status-dot" [ngClass]="b.paymentStatus === 'PAID' ? 'active-dot' : (b.paymentStatus === 'UNPAID' ? 'pending-dot' : 'locked-dot')"></span>
                  {{ b.paymentStatus === 'PAID' ? 'Đã thu tiền' : (b.paymentStatus === 'UNPAID' ? 'Chưa thu' : 'Đã hoàn') }}
                </span>
              </td>

              <!-- Booking Status -->
              <td class="text-center">
                <span 
                  class="badge-scope-pill"
                  [ngClass]="getBookingStatusBadgeClass(b.bookingStatus)"
                >
                  {{ getBookingStatusLabel(b.bookingStatus) }}
                </span>
              </td>

              <!-- Actions -->
              <td class="text-end pe-3">
                <button 
                  type="button" 
                  class="btn-action-icon btn-view" 
                  (click)="openDetailModal(b)" 
                  title="Xem chi tiết đơn đặt phòng"
                >
                  <i class="fas fa-eye"></i>
                </button>
              </td>

            </tr>

            <!-- Empty State -->
            <tr *ngIf="filteredBookings().length === 0">
              <td colspan="9" class="text-center py-5">
                <div class="text-secondary opacity-40 mb-2">
                  <i class="fas fa-calendar-xmark fs-1"></i>
                </div>
                <div class="empty-state-title fw-bold">Không tìm thấy đơn đặt phòng nào</div>
                <div class="empty-state-subtitle micro-text mt-1">Hãy thử thay đổi từ khóa tìm kiếm hoặc lọc theo trạng thái khác.</div>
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
        [totalItems]="filteredBookings().length"
        [pageIndex]="pageIndex()"
        [pageSize]="pageSize()"
        itemLabel="đơn"
        (pageIndexChange)="setPage($event)"
        (pageSizeChange)="onPageSizeChange($event)">
      </app-table-pagination>

    </div>

    <!-- MODAL: CHI TIẾT BOOKING TOÀN SÀN (CALM LUXURY) -->
    <div class="modal-backdrop-glass" *ngIf="selectedBooking() as b" (click)="closeDetailModal()">
      <div class="abk-dialog" (click)="$event.stopPropagation()">
        <div class="abk-header">
          <div>
            <div class="d-flex align-items-center flex-wrap gap-2">
              <h5 class="abk-title mb-0">Chi tiết đơn đặt phòng</h5>
              <span class="abk-id-tag">#BK-{{ b.id }}</span>
              <span class="abk-status-pill"
                    [class.st-active]="b.bookingStatus === 'CHECKED_IN' || b.bookingStatus === 'CONFIRMED'"
                    [class.st-danger]="b.bookingStatus === 'CANCELLED' || b.bookingStatus === 'REFUND_PENDING'">
                <span class="abk-status-dot"></span>
                <span>{{ getBookingStatusLabel(b.bookingStatus) }}</span>
              </span>
            </div>
            <div class="abk-meta font-monospace mt-1">Tạo lúc {{ b.createdAt }}</div>
          </div>
          <button type="button" class="abk-close-btn" (click)="closeDetailModal()" title="Đóng">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <div class="abk-body">
          <!-- Stay Summary -->
          <div class="abk-panel">
            <div class="abk-hotel">{{ b.hotelName }}</div>
            <div class="abk-sub mt-1">{{ b.roomName }} · Host: {{ b.hostName }}</div>
            <div class="abk-stay-strip mt-3">
              <div>
                <div class="abk-stay-lbl">Nhận phòng</div>
                <div class="abk-stay-val font-monospace">{{ b.checkInDate }}</div>
              </div>
              <span class="abk-nights-pill">{{ b.nights }} đêm</span>
              <div class="text-end">
                <div class="abk-stay-lbl">Trả phòng</div>
                <div class="abk-stay-val font-monospace">{{ b.checkOutDate }}</div>
              </div>
            </div>
          </div>

          <!-- Customer Info -->
          <div class="abk-panel">
            <div class="abk-sec-title">Thông tin khách hàng</div>
            <div class="abk-kv">
              <span class="abk-k">Họ và tên</span>
              <span class="abk-v">{{ b.customerName }}</span>
            </div>
            <div class="abk-kv">
              <span class="abk-k">Điện thoại</span>
              <span class="abk-v font-monospace">{{ b.customerPhone }}</span>
            </div>
            <div class="abk-kv">
              <span class="abk-k">Email</span>
              <span class="abk-v font-monospace">{{ b.customerEmail || 'customer@smartstay.vn' }}</span>
            </div>
            <div class="abk-kv" *ngIf="b.notes">
              <span class="abk-k">Ghi chú</span>
              <span class="abk-v">{{ b.notes }}</span>
            </div>
          </div>

          <!-- Financial Breakdown -->
          <div class="abk-panel">
            <div class="abk-sec-title">Doanh thu &amp; Hoa hồng sàn</div>
            <div class="abk-kv">
              <span class="abk-k">Tổng tiền thanh toán của khách</span>
              <span class="abk-v font-monospace">{{ b.totalAmount | number }}đ</span>
            </div>
            <div class="abk-kv">
              <span class="abk-k">Hoa hồng sàn thu về (10%)</span>
              <span class="abk-v font-monospace abk-v-accent">+{{ b.commissionAmount | number }}đ</span>
            </div>
            <div class="abk-total-row">
              <span>Host thực nhận (chờ đối soát)</span>
              <span class="font-monospace">{{ (b.totalAmount - b.commissionAmount) | number }}đ</span>
            </div>
          </div>
        </div>

        <div class="abk-footer">
          <button type="button" class="abk-btn-ghost" (click)="closeDetailModal()">Đóng</button>
          <button
            *ngIf="canEdit && b.bookingStatus === 'REFUND_PENDING'"
            type="button"
            class="abk-btn-primary"
            (click)="processRefund(b); closeDetailModal()"
          >
            <i class="fas fa-check"></i>
            <span>Phê duyệt hoàn tiền</span>
          </button>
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

    .search-icon-addon, .booking-search-input, .booking-filter-select {
      background-color: #0f172a;
      border-color: rgba(255, 255, 255, 0.1);
      color: #ffffff;
    }
    .booking-search-input:focus, .booking-filter-select:focus {
      border-color: #6366f1;
      background-color: #0f172a;
      color: #ffffff;
    }
    .search-clear-btn { border-color: rgba(255, 255, 255, 0.1); color: #94a3b8; }
    .booking-toolbar-divider { border-color: rgba(255, 255, 255, 0.08) !important; }

    /* Date & Month Range Filter Bar */
    .time-bar-lbl {
      font-size: 0.74rem;
      font-weight: 700;
      color: #94a3b8;
      white-space: nowrap;
    }
    .time-mode-pills {
      display: inline-flex;
      background: rgba(15, 23, 42, 0.75);
      border: 1px solid rgba(255, 255, 255, 0.09);
      padding: 2px;
      border-radius: 8px;
      gap: 2px;
    }
    .time-mode-btn {
      border: none;
      background: transparent;
      color: #94a3b8;
      font-size: 0.73rem;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.14s ease;
    }
    .time-mode-btn:hover { color: #ffffff; }
    .time-mode-btn.active {
      background: #4f46e5;
      color: #ffffff;
    }
    .time-range-inputs {
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }
    .time-input-group {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .time-input-lbl {
      font-size: 0.72rem;
      font-weight: 600;
      color: #94a3b8;
      white-space: nowrap;
    }
    .time-input-group input {
      width: auto;
      min-width: 136px;
    }
    .time-range-arrow {
      color: #64748b;
      font-weight: 700;
      font-size: 0.8rem;
    }
    .time-preset-chip {
      border: 1px solid rgba(255, 255, 255, 0.12);
      background: rgba(255, 255, 255, 0.04);
      color: #cbd5e1;
      font-size: 0.71rem;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      cursor: pointer;
      transition: all 0.14s ease;
    }
    .time-preset-chip:hover {
      border-color: #6366f1;
      color: #ffffff;
      background: rgba(99, 102, 241, 0.18);
    }
    .time-range-summary {
      display: inline-flex;
      align-items: center;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 700;
      background: rgba(99, 102, 241, 0.16);
      border: 1px solid rgba(99, 102, 241, 0.35);
      color: #a5b4fc;
    }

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

    .booking-id-text, .booking-cust-name, .booking-hotel-name, .booking-dates-text, .booking-amount-text {
      color: #ffffff;
    }
    .booking-cust-phone, .booking-room-name, .booking-nights-text, .contact-icon, .property-icon {
      color: #94a3b8;
    }

    .badge-scope-pill {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 6px;
      font-size: 0.67rem;
      font-weight: 700;
    }
    .scope-admin { background: rgba(99, 102, 241, 0.12); color: #818cf8; border: 1px solid rgba(99, 102, 241, 0.25); }
    .scope-agent { background: rgba(16, 185, 129, 0.12); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.25); }
    .scope-user { background: rgba(148, 163, 184, 0.12); color: #94a3b8; border: 1px solid rgba(148, 163, 184, 0.25); }
    .scope-warning { background: rgba(245, 158, 11, 0.12); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.25); }
    .scope-danger { background: rgba(239, 68, 68, 0.12); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.25); }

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
    :host-context(.light-mode) .scope-admin,
    :host-context(body.theme-light) .scope-admin { background: #eef2ff !important; color: #4338ca !important; border-color: #c7d2fe !important; }
    :host-context(.light-mode) .scope-agent,
    :host-context(body.theme-light) .scope-agent { background: #ecfdf5 !important; color: #047857 !important; border-color: #a7f3d0 !important; }
    :host-context(.light-mode) .scope-user,
    :host-context(body.theme-light) .scope-user { background: #f1f5f9 !important; color: #334155 !important; border-color: #cbd5e1 !important; }
    :host-context(.light-mode) .scope-warning,
    :host-context(body.theme-light) .scope-warning { background: #fffbeb !important; color: #b45309 !important; border-color: #fde68a !important; }
    :host-context(.light-mode) .scope-danger,
    :host-context(body.theme-light) .scope-danger { background: #fff1f2 !important; color: #be123c !important; border-color: #fecdd3 !important; }

    :host-context(.light-mode) .booking-control-card,
    :host-context(body.theme-light) .booking-control-card,
    :host-context(.light-mode) .booking-table-wrapper,
    :host-context(body.theme-light) .booking-table-wrapper {
      background: #ffffff !important;
      border: 1px solid #e2e8f0 !important;
    }
    :host-context(.light-mode) .booking-toolbar-divider,
    :host-context(body.theme-light) .booking-toolbar-divider { border-color: #e2e8f0 !important; }
    :host-context(.light-mode) .time-bar-lbl,
    :host-context(body.theme-light) .time-bar-lbl,
    :host-context(.light-mode) .time-input-lbl,
    :host-context(body.theme-light) .time-input-lbl { color: #475569 !important; }
    :host-context(.light-mode) .time-mode-pills,
    :host-context(body.theme-light) .time-mode-pills { background: #f1f5f9 !important; border-color: #e2e8f0 !important; }
    :host-context(.light-mode) .time-mode-btn,
    :host-context(body.theme-light) .time-mode-btn { color: #64748b !important; }
    :host-context(.light-mode) .time-mode-btn.active,
    :host-context(body.theme-light) .time-mode-btn.active { background: #4f46e5 !important; color: #ffffff !important; }
    :host-context(.light-mode) .time-preset-chip,
    :host-context(body.theme-light) .time-preset-chip { background: #f8fafc !important; border-color: #cbd5e1 !important; color: #334155 !important; }
    :host-context(.light-mode) .time-preset-chip:hover,
    :host-context(body.theme-light) .time-preset-chip:hover { background: #eef2ff !important; border-color: #4f46e5 !important; color: #4f46e5 !important; }
    :host-context(.light-mode) .time-range-summary,
    :host-context(body.theme-light) .time-range-summary { background: #eef2ff !important; border-color: #c7d2fe !important; color: #4338ca !important; }
    :host-context(.light-mode) .search-icon-addon,
    :host-context(body.theme-light) .search-icon-addon { background-color: #f8fafc !important; border-color: #cbd5e1 !important; color: #64748b !important; }
    :host-context(.light-mode) .booking-search-input,
    :host-context(body.theme-light) .booking-search-input,
    :host-context(.light-mode) .booking-filter-select,
    :host-context(body.theme-light) .booking-filter-select { background-color: #ffffff !important; border-color: #cbd5e1 !important; color: #0f172a !important; }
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
    :host-context(.light-mode) .booking-id-text,
    :host-context(body.theme-light) .booking-id-text,
    :host-context(.light-mode) .booking-cust-name,
    :host-context(body.theme-light) .booking-cust-name,
    :host-context(.light-mode) .booking-hotel-name,
    :host-context(body.theme-light) .booking-hotel-name,
    :host-context(.light-mode) .booking-dates-text,
    :host-context(body.theme-light) .booking-dates-text,
    :host-context(.light-mode) .booking-amount-text,
    :host-context(body.theme-light) .booking-amount-text { color: #0f172a !important; }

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

    /* Calm Luxury Admin Booking Detail Dialog */
    .abk-dialog {
      --abk-surface: #0f172a;
      --abk-subtle: #111c32;
      --abk-card: #152038;
      --abk-border: #1e293b;
      --abk-border-strong: #334155;
      --abk-text: #f8fafc;
      --abk-secondary: #cbd5e1;
      --abk-muted: #94a3b8;
      --abk-accent: #6366f1;
      --abk-accent-hover: #4f46e5;
      --abk-accent-soft: rgba(99, 102, 241, 0.14);
      --abk-accent-border: rgba(129, 140, 248, 0.32);

      width: min(580px, 94vw);
      max-height: 88vh;
      display: flex;
      flex-direction: column;
      border-radius: 18px;
      background: var(--abk-surface);
      border: 1px solid var(--abk-border-strong);
      box-shadow: 0 28px 64px rgba(0, 0, 0, 0.52);
      overflow: hidden;
    }
    :host-context(.light-mode) .abk-dialog,
    :host-context(body.theme-light) .abk-dialog {
      --abk-surface: #ffffff;
      --abk-subtle: #f8fafc;
      --abk-card: #ffffff;
      --abk-border: #e2e8f0;
      --abk-border-strong: #cbd5e1;
      --abk-text: #0f172a;
      --abk-secondary: #334155;
      --abk-muted: #64748b;
      --abk-accent: #4f46e5;
      --abk-accent-hover: #4338ca;
      --abk-accent-soft: #eef2ff;
      --abk-accent-border: #c7d2fe;
      box-shadow: 0 24px 60px rgba(15, 23, 42, 0.18);
    }
    .abk-header {
      padding: 18px 22px;
      border-bottom: 1px solid var(--abk-border);
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .abk-title { font-size: 1.02rem; font-weight: 700; color: var(--abk-text); letter-spacing: -0.02em; }
    .abk-id-tag {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.75rem;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 7px;
      background: var(--abk-accent-soft);
      border: 1px solid var(--abk-accent-border);
      color: var(--abk-accent);
    }
    .abk-status-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.7rem;
      font-weight: 600;
      padding: 2px 9px;
      border-radius: 999px;
      background: var(--abk-subtle);
      border: 1px solid var(--abk-border-strong);
      color: var(--abk-secondary);
    }
    .abk-status-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--abk-muted); }
    .abk-status-pill.st-active { background: var(--abk-accent-soft); border-color: var(--abk-accent-border); color: var(--abk-accent); }
    .abk-status-pill.st-active .abk-status-dot { background: var(--abk-accent); }
    .abk-status-pill.st-danger { background: rgba(239, 68, 68, 0.12); border-color: rgba(248, 113, 113, 0.35); color: #ef4444; }
    .abk-status-pill.st-danger .abk-status-dot { background: #ef4444; }
    .abk-meta { font-size: 0.74rem; color: var(--abk-muted); }
    .abk-close-btn {
      width: 32px; height: 32px; border-radius: 8px; border: 1px solid var(--abk-border);
      background: transparent; color: var(--abk-muted); cursor: pointer;
      display: inline-flex; align-items: center; justify-content: center;
    }
    .abk-close-btn:hover { background: var(--abk-subtle); color: var(--abk-text); }
    .abk-body {
      padding: 18px 22px;
      background: var(--abk-subtle);
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .abk-panel {
      padding: 14px 16px;
      border-radius: 12px;
      background: var(--abk-card);
      border: 1px solid var(--abk-border);
    }
    .abk-hotel { font-size: 0.94rem; font-weight: 700; color: var(--abk-text); }
    .abk-sub { font-size: 0.77rem; color: var(--abk-muted); }
    .abk-stay-strip {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 10px;
      background: var(--abk-subtle);
      border: 1px solid var(--abk-border);
    }
    .abk-stay-lbl { font-size: 0.66rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--abk-muted); }
    .abk-stay-val { font-size: 0.84rem; font-weight: 700; color: var(--abk-text); margin-top: 2px; }
    .abk-nights-pill {
      padding: 3px 10px; border-radius: 999px; font-size: 0.72rem; font-weight: 700;
      background: var(--abk-accent-soft); color: var(--abk-accent);
    }
    .abk-sec-title {
      font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em;
      color: var(--abk-muted); margin-bottom: 8px;
    }
    .abk-kv {
      display: flex; align-items: baseline; justify-content: space-between; gap: 12px;
      padding: 6px 0; border-bottom: 1px solid var(--abk-border); font-size: 0.81rem;
    }
    .abk-kv:last-child { border-bottom: none; padding-bottom: 0; }
    .abk-k { color: var(--abk-muted); font-weight: 500; }
    .abk-v { color: var(--abk-text); font-weight: 600; text-align: right; }
    .abk-v-accent { color: var(--abk-accent); }
    .abk-total-row {
      display: flex; align-items: center; justify-content: space-between;
      padding-top: 10px; margin-top: 4px; border-top: 1px solid var(--abk-border-strong);
      font-size: 0.86rem; font-weight: 700; color: var(--abk-text);
    }
    .abk-footer {
      padding: 14px 22px;
      border-top: 1px solid var(--abk-border);
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
    }
    .abk-btn-ghost {
      height: 35px; padding: 0 14px; border-radius: 9px; font-size: 0.8rem; font-weight: 600;
      background: transparent; border: 1px solid var(--abk-border-strong); color: var(--abk-secondary); cursor: pointer;
    }
    .abk-btn-ghost:hover { background: var(--abk-subtle); color: var(--abk-text); }
    .abk-btn-primary {
      display: inline-flex; align-items: center; gap: 6px;
      height: 35px; padding: 0 16px; border-radius: 9px; font-size: 0.8rem; font-weight: 600;
      background: var(--abk-accent); border: 1px solid var(--abk-accent); color: #ffffff; cursor: pointer;
    }
    .abk-btn-primary:hover { background: var(--abk-accent-hover); }
  `]
})
export class AdminBookingsComponent {
  @Input() canEdit = true;
  bookingsList = signal<AdminBookingItem[]>([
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
  ]);

  @Input() set bookings(v: AdminBookingItem[]) {
    if (Array.isArray(v)) {
      this.bookingsList.set(v);
    }
  }
  get bookings(): AdminBookingItem[] {
    return this.bookingsList();
  }

  @Output() onExportCsv = new EventEmitter<void>();
  @Output() onProcessRefund = new EventEmitter<AdminBookingItem>();
  @Output() onDateRangeChange = new EventEmitter<{ dateFrom?: string; dateTo?: string; dateField?: string }>();

  searchQuery = signal<string>('');
  paymentFilter = signal<string>('ALL');
  statusFilter = signal<string>('ALL');

  // Date & Month Range Filters
  timeFilterMode = signal<'ALL' | 'DATE_RANGE' | 'MONTH_RANGE'>('ALL');
  dateTargetField = signal<'CHECK_IN' | 'CREATED_AT' | 'CHECK_OUT'>('CHECK_IN');
  dateFrom = signal<string>('');
  dateTo = signal<string>('');
  monthFrom = signal<string>('');
  monthTo = signal<string>('');

  pageIndex = signal<number>(0);
  pageSize = signal<number>(10);
  pageSizeOptions = [5, 10, 20, 50, 100];

  selectedBooking = signal<AdminBookingItem | null>(null);

  mathMin = Math.min;

  totalBookingsCount = computed(() => this.bookingsList().length);
  confirmedCount = computed(() => this.bookingsList().filter(b => b.bookingStatus === 'CONFIRMED').length);
  checkedInCount = computed(() => this.bookingsList().filter(b => b.bookingStatus === 'CHECKED_IN').length);
  pendingCount = computed(() => this.bookingsList().filter(b => b.bookingStatus === 'PENDING').length);
  refundPendingCount = computed(() => this.bookingsList().filter(b => b.bookingStatus === 'REFUND_PENDING').length);
  cancelledCount = computed(() => this.bookingsList().filter(b => b.bookingStatus === 'CANCELLED').length);

  private extractIsoDate(raw?: string): string {
    if (!raw) return '';
    const m = String(raw).match(/\d{4}-\d{2}-\d{2}/);
    if (m) return m[0];
    const d = new Date(raw);
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  private getTargetDateIso(b: AdminBookingItem): string {
    const field = this.dateTargetField();
    if (field === 'CREATED_AT') return this.extractIsoDate(b.createdAt);
    if (field === 'CHECK_OUT') return this.extractIsoDate(b.checkOutDate);
    return this.extractIsoDate(b.checkInDate);
  }

  filteredBookings = computed(() => {
    let list = this.bookingsList();
    const q = this.searchQuery().trim().toLowerCase();
    const pay = this.paymentFilter();
    const st = this.statusFilter();
    const mode = this.timeFilterMode();

    if (pay !== 'ALL') {
      list = list.filter(b => b.paymentStatus === pay);
    }
    if (st !== 'ALL') {
      list = list.filter(b => b.bookingStatus === st);
    }

    if (mode === 'DATE_RANGE') {
      let from = this.dateFrom().trim();
      let to = this.dateTo().trim();
      if (from && to && from > to) [from, to] = [to, from];
      if (from || to) {
        list = list.filter(b => {
          const iso = this.getTargetDateIso(b);
          if (!iso) return false;
          if (from && iso < from) return false;
          if (to && iso > to) return false;
          return true;
        });
      }
    } else if (mode === 'MONTH_RANGE') {
      let from = this.monthFrom().trim();
      let to = this.monthTo().trim();
      if (from && to && from > to) [from, to] = [to, from];
      if (from || to) {
        list = list.filter(b => {
          const iso = this.getTargetDateIso(b);
          const ym = iso ? iso.slice(0, 7) : '';
          if (!ym) return false;
          if (from && ym < from) return false;
          if (to && ym > to) return false;
          return true;
        });
      }
    }

    if (q) {
      list = list.filter(b =>
        (b.id && ('#BK-' + b.id).toLowerCase().includes(q)) ||
        (b.customerName && b.customerName.toLowerCase().includes(q)) ||
        (b.customerPhone && b.customerPhone.includes(q)) ||
        (b.hotelName && b.hotelName.toLowerCase().includes(q)) ||
        (b.hostName && b.hostName.toLowerCase().includes(q))
      );
    }
    return [...list].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  filteredTotalAmount = computed(() =>
    this.filteredBookings().reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0)
  );

  paginatedBookings = computed(() => {
    const list = this.filteredBookings();
    const start = this.pageIndex() * this.pageSize();
    return list.slice(start, start + this.pageSize());
  });

  totalPages = computed(() => Math.ceil(this.filteredBookings().length / this.pageSize()) || 1);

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

  onPaymentFilterChange(val: string): void {
    this.paymentFilter.set(val);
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

  hasActiveFilters(): boolean {
    return !!(
      this.searchQuery() ||
      this.paymentFilter() !== 'ALL' ||
      this.statusFilter() !== 'ALL' ||
      this.timeFilterMode() !== 'ALL'
    );
  }

  private fmtDate(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  private fmtMonth(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  }

  private emitBackendDateFilter(): void {
    const mode = this.timeFilterMode();
    const field = this.dateTargetField();
    if (mode === 'ALL') {
      this.onDateRangeChange.emit({ dateFrom: undefined, dateTo: undefined, dateField: field });
      return;
    }
    if (mode === 'DATE_RANGE') {
      let from = this.dateFrom().trim();
      let to = this.dateTo().trim();
      if (from && to && from > to) [from, to] = [to, from];
      this.onDateRangeChange.emit({
        dateFrom: from || undefined,
        dateTo: to || undefined,
        dateField: field
      });
      return;
    }
    if (mode === 'MONTH_RANGE') {
      let from = this.monthFrom().trim();
      let to = this.monthTo().trim();
      if (from && to && from > to) [from, to] = [to, from];
      let dateFrom: string | undefined;
      let dateTo: string | undefined;
      if (from && /^\d{4}-\d{2}$/.test(from)) dateFrom = `${from}-01`;
      if (to && /^\d{4}-\d{2}$/.test(to)) {
        const [y, m] = to.split('-').map(Number);
        const lastDay = new Date(y, m, 0).getDate();
        dateTo = `${to}-${String(lastDay).padStart(2, '0')}`;
      }
      this.onDateRangeChange.emit({ dateFrom, dateTo, dateField: field });
    }
  }

  setTimeFilterMode(mode: 'ALL' | 'DATE_RANGE' | 'MONTH_RANGE'): void {
    this.timeFilterMode.set(mode);
    const now = new Date();
    if (mode === 'DATE_RANGE' && !this.dateFrom() && !this.dateTo()) {
      const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      this.dateFrom.set(this.fmtDate(firstOfMonth));
      this.dateTo.set(this.fmtDate(now));
    } else if (mode === 'MONTH_RANGE' && !this.monthFrom() && !this.monthTo()) {
      const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      this.monthFrom.set(this.fmtMonth(start));
      this.monthTo.set(this.fmtMonth(now));
    }
    this.pageIndex.set(0);
    this.emitBackendDateFilter();
  }

  onDateTargetChange(val: 'CHECK_IN' | 'CREATED_AT' | 'CHECK_OUT'): void {
    this.dateTargetField.set(val);
    this.pageIndex.set(0);
    if (this.timeFilterMode() !== 'ALL') this.emitBackendDateFilter();
  }

  onDateFromChange(val: string): void {
    this.dateFrom.set(val || '');
    this.pageIndex.set(0);
    this.emitBackendDateFilter();
  }

  onDateToChange(val: string): void {
    this.dateTo.set(val || '');
    this.pageIndex.set(0);
    this.emitBackendDateFilter();
  }

  onMonthFromChange(val: string): void {
    this.monthFrom.set(val || '');
    this.pageIndex.set(0);
    this.emitBackendDateFilter();
  }

  onMonthToChange(val: string): void {
    this.monthTo.set(val || '');
    this.pageIndex.set(0);
    this.emitBackendDateFilter();
  }

  applyDatePreset(preset: 'TODAY' | 'LAST_7_DAYS' | 'LAST_30_DAYS' | 'THIS_MONTH_DAYS'): void {
    const now = new Date();
    this.timeFilterMode.set('DATE_RANGE');
    if (preset === 'TODAY') {
      const s = this.fmtDate(now);
      this.dateFrom.set(s);
      this.dateTo.set(s);
    } else if (preset === 'LAST_7_DAYS') {
      const d = new Date(now);
      d.setDate(d.getDate() - 6);
      this.dateFrom.set(this.fmtDate(d));
      this.dateTo.set(this.fmtDate(now));
    } else if (preset === 'LAST_30_DAYS') {
      const d = new Date(now);
      d.setDate(d.getDate() - 29);
      this.dateFrom.set(this.fmtDate(d));
      this.dateTo.set(this.fmtDate(now));
    } else {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      this.dateFrom.set(this.fmtDate(first));
      this.dateTo.set(this.fmtDate(last));
    }
    this.pageIndex.set(0);
    this.emitBackendDateFilter();
  }

  applyMonthPreset(preset: 'THIS_MONTH' | 'LAST_3_MONTHS' | 'LAST_6_MONTHS' | 'THIS_YEAR'): void {
    const now = new Date();
    this.timeFilterMode.set('MONTH_RANGE');
    if (preset === 'THIS_MONTH') {
      const m = this.fmtMonth(now);
      this.monthFrom.set(m);
      this.monthTo.set(m);
    } else if (preset === 'LAST_3_MONTHS') {
      const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      this.monthFrom.set(this.fmtMonth(start));
      this.monthTo.set(this.fmtMonth(now));
    } else if (preset === 'LAST_6_MONTHS') {
      const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
      this.monthFrom.set(this.fmtMonth(start));
      this.monthTo.set(this.fmtMonth(now));
    } else {
      this.monthFrom.set(`${now.getFullYear()}-01`);
      this.monthTo.set(`${now.getFullYear()}-12`);
    }
    this.pageIndex.set(0);
    this.emitBackendDateFilter();
  }

  resetFilters(): void {
    const hadTimeFilter = this.timeFilterMode() !== 'ALL';
    this.searchQuery.set('');
    this.paymentFilter.set('ALL');
    this.statusFilter.set('ALL');
    this.timeFilterMode.set('ALL');
    this.dateTargetField.set('CHECK_IN');
    this.dateFrom.set('');
    this.dateTo.set('');
    this.monthFrom.set('');
    this.monthTo.set('');
    this.pageIndex.set(0);
    if (hadTimeFilter) this.emitBackendDateFilter();
  }

  trackById(index: number, item: AdminBookingItem): any {
    return item.id ?? index;
  }

  openDetailModal(item: AdminBookingItem): void {
    this.selectedBooking.set(item);
  }

  closeDetailModal(): void {
    this.selectedBooking.set(null);
  }

  processRefund(item: AdminBookingItem): void {
    item.bookingStatus = 'REFUNDED';
    item.paymentStatus = 'REFUNDED';
    this.onProcessRefund.emit(item);
  }

  getBookingStatusBadgeClass(st: string): string {
    switch (st) {
      case 'CONFIRMED': return 'scope-admin';
      case 'CHECKED_IN': return 'scope-agent';
      case 'PENDING': return 'scope-warning';
      case 'REFUND_PENDING': return 'scope-danger';
      case 'REFUNDED': return 'scope-user';
      case 'CANCELLED': return 'scope-danger';
      default: return 'scope-user';
    }
  }

  getBookingStatusLabel(st: string): string {
    switch (st) {
      case 'CONFIRMED': return 'Đã xác nhận';
      case 'CHECKED_IN': return 'Đang ở';
      case 'CHECKED_OUT': return 'Đã trả phòng';
      case 'PENDING': return 'Chờ duyệt';
      case 'REFUND_PENDING': return 'Chờ hoàn tiền';
      case 'REFUNDED': return 'Đã hoàn tiền';
      case 'CANCELLED': return 'Đã hủy';
      case 'NO_SHOW': return 'Vắng mặt';
      default: return st;
    }
  }
}
