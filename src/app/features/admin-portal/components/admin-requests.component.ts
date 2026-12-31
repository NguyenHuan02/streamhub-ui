import { Component, Input, Output, EventEmitter, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OnboardingRequest } from '../../../shared/models/dashboard.models';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';

@Component({
  selector: 'app-admin-requests',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  styleUrl: '../admin-portal.css',
  template: `
    <!-- Top Minimalist Banner & Stats -->
    <div class="modern-card portal-top-banner mb-4 p-3 border-0">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div class="d-flex align-items-center gap-3">
          <div class="avatar-minimal text-slate-300 rounded-3 d-flex align-items-center justify-content-center" style="width: 44px; height: 44px; font-size: 1.25rem;">
            <i class="fas fa-file-signature text-primary"></i>
          </div>
          <div>
            <h5 class="fw-bold text-white mb-0">HỒ SƠ ĐĂNG KÝ ĐỐI TÁC LÊN SÀN</h5>
            <div class="text-secondary micro-text">Kiểm tra thông tin pháp lý, cơ sở lưu trú và phê duyệt đối tác kinh doanh trên hệ thống</div>
          </div>
        </div>

        <!-- Sleek Top Stat Chips -->
        <div class="d-flex align-items-center gap-2 flex-wrap">
          <div class="stat-pill-chip pending">
            <span class="stat-dot pending pulse"></span>
            <span class="stat-label">Cần duyệt:</span>
            <span class="stat-val font-monospace">{{ pendingCount() }}</span>
          </div>
          <div class="stat-pill-chip approved">
            <span class="stat-dot approved"></span>
            <span class="stat-label">Đã duyệt:</span>
            <span class="stat-val font-monospace">{{ approvedCount() }}</span>
          </div>
          <div class="stat-pill-chip rejected" *ngIf="rejectedCount() > 0">
            <span class="stat-dot rejected"></span>
            <span class="stat-label">Từ chối:</span>
            <span class="stat-val font-monospace">{{ rejectedCount() }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Filter & Search Toolbar -->
    <div class="modern-card mb-4 p-3 border border-secondary border-opacity-15">
      <div class="row g-2 align-items-center justify-content-between">
        
        <!-- Search Input -->
        <div class="col-12 col-md-5 col-lg-4">
          <div class="input-group input-group-sm modern-search-wrap">
            <span class="input-group-text bg-dark border-secondary text-secondary">
              <i class="fas fa-search"></i>
            </span>
            <input 
              type="text" 
              class="form-control bg-dark text-white border-secondary micro-text" 
              placeholder="Tìm kiếm cơ sở, chủ sở hữu, SĐT, email, TP..." 
              [ngModel]="searchQuery()" 
              (ngModelChange)="searchQuery.set($event)"
            >
            <button *ngIf="searchQuery()" class="btn btn-outline-secondary btn-sm" (click)="searchQuery.set('')">
              <i class="fas fa-times"></i>
            </button>
          </div>
        </div>

        <!-- Filter Pills & Dropdown -->
        <div class="col-12 col-md-7 col-lg-8">
          <div class="d-flex align-items-center justify-content-md-end gap-2 flex-wrap">
            
            <!-- Modern Segmented Tabs -->
            <div class="custom-filter-tabs">
              <button 
                type="button" 
                class="filter-tab-btn" 
                [class.active]="statusFilter() === 'ALL'"
                (click)="statusFilter.set('ALL')"
              >
                Tất cả <span class="tab-chip">{{ requests.length }}</span>
              </button>

              <button 
                type="button" 
                class="filter-tab-btn tab-pending" 
                [class.active]="statusFilter() === 'PENDING'"
                (click)="statusFilter.set('PENDING')"
              >
                <span class="tab-dot pending"></span>
                Duyệt <span class="tab-chip">{{ pendingCount() }}</span>
              </button>

              <button 
                type="button" 
                class="filter-tab-btn tab-approved" 
                [class.active]="statusFilter() === 'APPROVED'"
                (click)="statusFilter.set('APPROVED')"
              >
                <span class="tab-dot approved"></span>
                Đã duyệt <span class="tab-chip">{{ approvedCount() }}</span>
              </button>

              <button 
                type="button" 
                class="filter-tab-btn tab-rejected" 
                [class.active]="statusFilter() === 'REJECTED'"
                (click)="statusFilter.set('REJECTED')"
                *ngIf="rejectedCount() > 0"
              >
                <span class="tab-dot rejected"></span>
                Từ chối <span class="tab-chip">{{ rejectedCount() }}</span>
              </button>
            </div>

            <!-- Property Type Filter -->
            <select 
              class="form-select form-select-sm bg-dark text-white border-secondary micro-text custom-type-select" 
              [ngModel]="typeFilter()" 
              (ngModelChange)="typeFilter.set($event)"
            >
              <option value="ALL">Mọi loại hình</option>
              <option value="HOTEL">Khách Sạn</option>
              <option value="RESORT">Resort / Khu Nghỉ Dưỡng</option>
              <option value="HOMESTAY">Homestay</option>
              <option value="VILLA">Biệt Thự / Villa</option>
              <option value="APARTMENT">Căn Hộ Dịch Vụ</option>
              <option value="RENTAL_HOUSE">Nhà Trọ / Cho Thuê</option>
            </select>

          </div>
        </div>

      </div>
    </div>

    <!-- Empty State -->
    <div *ngIf="filteredRequests().length === 0" class="p-5 text-center empty-state-box rounded-4 border border-secondary border-opacity-20 my-4">
      <i class="fas fa-folder-open text-slate-400 mb-3 fs-1 opacity-50"></i>
      <h5 class="text-white fw-bold mb-1">Không tìm thấy đơn đăng ký nào</h5>
      <div class="text-secondary micro-text">
        {{ searchQuery() || statusFilter() !== 'ALL' || typeFilter() !== 'ALL' ? 'Không có hồ sơ nào khớp với bộ lọc hiện tại.' : 'Mọi hồ sơ đăng ký của đối tác mới đã được xử lý hoàn tất.' }}
      </div>
      <button 
        *ngIf="searchQuery() || statusFilter() !== 'ALL' || typeFilter() !== 'ALL'" 
        class="btn btn-outline-secondary btn-sm rounded-pill mt-3 px-3"
        (click)="resetFilters()"
      >
        <i class="fas fa-arrows-rotate me-1"></i> Đặt lại bộ lọc
      </button>
    </div>

    <!-- TABLE VIEW: DUYỆT ĐƠN LÊN SÀN -->
    <div class="modern-card p-0 border border-secondary border-opacity-15 overflow-hidden shadow-sm" *ngIf="filteredRequests().length > 0">
      <div class="table-responsive">
        <table class="table modern-table mb-0 align-middle">
          <thead>
            <tr>
              <th class="ps-3" style="width: 60px;">#ID</th>
              <th style="min-width: 240px;">CƠ SỞ LƯU TRÚ</th>
              <th style="min-width: 190px;">CHỦ SỞ HỮU & LIÊN HỆ</th>
              <th style="min-width: 170px;">ĐỊA ĐIỂM</th>
              <th style="min-width: 90px;" class="text-center">QUY MÔ</th>
              <th style="min-width: 110px;">NGÀY GỬI</th>
              <th class="pe-3 text-end" style="min-width: 200px;">TRẠNG THÁI / THAO TÁC</th>
            </tr>
          </thead>
          <tbody>
            <tr 
              *ngFor="let req of paginatedRequests(); trackBy: trackById"
            >
              <!-- ID -->
              <td class="ps-3 font-monospace text-secondary micro-text">
                #{{ req.id }}
              </td>

              <!-- Property Name & Type -->
              <td>
                <div class="d-flex align-items-center gap-2">
                  <div class="avatar-property-type" [ngClass]="getPropertyTypeClass(req.propertyType)">
                    <i class="fas" [ngClass]="getPropertyTypeIcon(req.propertyType)"></i>
                  </div>
                  <div>
                    <div class="fw-bold text-white text-truncate property-name-link" (click)="openDetailModal(req)" title="Xem chi tiết hồ sơ">
                      {{ req.propertyName }}
                    </div>
                    <div class="d-flex align-items-center gap-1 mt-1">
                      <span class="badge-scope-minimal micro-text px-2 py-0">
                        {{ formatPropertyType(req.propertyType) }}
                      </span>
                    </div>
                  </div>
                </div>
              </td>

              <!-- Owner & Contact -->
              <td>
                <div class="fw-semibold text-white">{{ req.ownerName }}</div>
                <div class="d-flex flex-column gap-1 mt-1 micro-text font-monospace text-slate-300">
                  <span *ngIf="req.phone">
                    <i class="fas fa-phone-alt text-slate-400 me-1"></i>{{ req.phone }}
                  </span>
                  <span *ngIf="req.email" class="text-truncate" style="max-width: 190px;" [title]="req.email">
                    <i class="fas fa-envelope text-slate-400 me-1"></i>{{ req.email }}
                  </span>
                </div>
              </td>

              <!-- Location -->
              <td>
                <div class="fw-semibold text-white">
                  <i class="fas fa-map-pin text-danger me-1"></i>{{ req.city || 'Chưa cập nhật' }}
                </div>
                <div class="text-secondary micro-text text-truncate mt-1" style="max-width: 200px;" [title]="req.address">
                  {{ req.address }}
                </div>
              </td>

              <!-- Scale / Total Rooms -->
              <td class="text-center">
                <span class="badge bg-dark border border-secondary border-opacity-30 text-white font-monospace px-2 py-1">
                  {{ req.totalRooms || 0 }} phòng
                </span>
              </td>

              <!-- Request Date -->
              <td class="text-secondary micro-text font-monospace">
                <i class="fas fa-calendar-day text-slate-400 me-1"></i>{{ req.requestDate || 'Hôm nay' }}
              </td>

              <!-- Status / Action Column -->
              <td class="pe-3 text-end">
                <!-- Khi chưa xử lý (PENDING): Hiện 2 nút [Duyệt] và [Từ chối] khi có Toàn Quyền -->
                <div class="d-inline-flex align-items-center gap-1" *ngIf="req.status === 'PENDING'">
                  <button *ngIf="canEdit"
                    class="btn-action-pill approve" 
                    (click)="onApprove.emit(req)"
                    title="Phê duyệt đưa cơ sở lên sàn"
                  >
                    <i class="fas fa-check me-1"></i> Duyệt
                  </button>
                  <button *ngIf="canEdit"
                    class="btn-action-pill reject" 
                    (click)="onReject.emit(req)"
                    title="Từ chối hồ sơ đăng ký"
                  >
                    <i class="fas fa-times me-1"></i> Từ chối
                  </button>
                  <span *ngIf="!canEdit" class="status-pill" style="background: rgba(245, 158, 11, 0.12); color: #fbbf24;">
                    <span class="status-dot pending"></span> Chờ duyệt
                  </span>
                  <button 
                    class="btn-action-pill detail" 
                    (click)="openDetailModal(req)"
                    title="Xem chi tiết"
                  >
                    <i class="fas fa-eye"></i>
                  </button>
                </div>

                <!-- Khi đã duyệt (APPROVED): Hiện badge [Đã duyệt] xanh -->
                <div class="d-inline-flex align-items-center gap-2" *ngIf="req.status === 'APPROVED'">
                  <span class="status-pill status-approved">
                    <span class="status-dot approved"></span>
                    Đã duyệt
                  </span>
                  <button 
                    class="btn-action-pill detail" 
                    (click)="openDetailModal(req)"
                    title="Xem chi tiết"
                  >
                    <i class="fas fa-eye"></i>
                  </button>
                </div>

                <!-- Khi bị từ chối (REJECTED): Hiện badge [Từ chối] đỏ -->
                <div class="d-inline-flex align-items-center gap-2" *ngIf="req.status === 'REJECTED'">
                  <span class="status-pill status-rejected">
                    <span class="status-dot rejected"></span>
                    Từ chối
                  </span>
                  <button 
                    class="btn-action-pill detail" 
                    (click)="openDetailModal(req)"
                    title="Xem chi tiết"
                  >
                    <i class="fas fa-eye"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <app-table-pagination
        [totalItems]="filteredRequests().length"
        [pageIndex]="pageIndex()"
        [pageSize]="pageSize()"
        itemLabel="đơn đăng ký"
        (pageIndexChange)="pageIndex.set($event)"
        (pageSizeChange)="pageSize.set($event); pageIndex.set(0)">
      </app-table-pagination>
    </div>

  `,
  styles: [`
    /* Top Stat Chips */
    .stat-pill-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 0.76rem;
      font-weight: 500;
    }
    .stat-pill-chip.pending {
      background: rgba(245, 158, 11, 0.08);
      border: 1px solid rgba(245, 158, 11, 0.2);
      color: #fbbf24;
    }
    .stat-pill-chip.approved {
      background: rgba(16, 185, 129, 0.08);
      border: 1px solid rgba(16, 185, 129, 0.2);
      color: #34d399;
    }
    .stat-pill-chip.rejected {
      background: rgba(239, 68, 68, 0.08);
      border: 1px solid rgba(239, 68, 68, 0.2);
      color: #f87171;
    }
    .stat-label {
      color: #94a3b8;
    }
    .stat-val {
      font-weight: 700;
    }

    /* Status Dot with Pulse Animation */
    .status-dot, .stat-dot, .tab-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      display: inline-block;
      flex-shrink: 0;
    }
    .status-dot.pending, .stat-dot.pending, .tab-dot.pending { background-color: #f59e0b; box-shadow: 0 0 6px rgba(245, 158, 11, 0.4); }
    .status-dot.approved, .stat-dot.approved, .tab-dot.approved { background-color: #10b981; box-shadow: 0 0 6px rgba(16, 185, 129, 0.4); }
    .status-dot.rejected, .stat-dot.rejected, .tab-dot.rejected { background-color: #ef4444; box-shadow: 0 0 6px rgba(239, 68, 68, 0.4); }

    .pulse {
      animation: pulse-glow 1.5s infinite;
    }
    @keyframes pulse-glow {
      0% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.4; transform: scale(0.85); }
      100% { opacity: 1; transform: scale(1); }
    }

    /* Modern Filter Segmented Tabs */
    .custom-filter-tabs {
      display: inline-flex;
      background: #111827;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 8px;
      padding: 3px;
      gap: 2px;
    }
    .filter-tab-btn {
      background: transparent;
      border: none;
      color: #94a3b8;
      font-size: 0.76rem;
      font-weight: 500;
      padding: 5px 12px;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .filter-tab-btn:hover {
      color: #f8fafc;
      background: rgba(255, 255, 255, 0.04);
    }
    .filter-tab-btn.active {
      background: rgba(255, 255, 255, 0.1);
      color: #ffffff;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
    }
    .filter-tab-btn.tab-pending.active {
      background: rgba(245, 158, 11, 0.15);
      color: #fbbf24;
    }
    .filter-tab-btn.tab-approved.active {
      background: rgba(16, 185, 129, 0.15);
      color: #34d399;
    }
    .filter-tab-btn.tab-rejected.active {
      background: rgba(239, 68, 68, 0.15);
      color: #f87171;
    }
    .tab-chip {
      background: rgba(0, 0, 0, 0.3);
      padding: 1px 6px;
      border-radius: 10px;
      font-size: 0.7rem;
      font-family: monospace;
    }

    .custom-type-select {
      width: auto;
      min-width: 140px;
      border-radius: 8px;
    }

    /* Minimalist Refined Status Pills */
    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 10px;
      border-radius: 20px;
      font-size: 0.74rem;
      font-weight: 500;
      letter-spacing: -0.01em;
      white-space: nowrap;
    }
    .status-pending {
      background: rgba(245, 158, 11, 0.1);
      border: 1px solid rgba(245, 158, 11, 0.22);
      color: #fbbf24;
    }
    .status-approved {
      background: rgba(16, 185, 129, 0.1);
      border: 1px solid rgba(16, 185, 129, 0.22);
      color: #34d399;
    }
    .status-rejected {
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.22);
      color: #f87171;
    }

    /* Action Pill Buttons */
    .btn-action-pill {
      background: transparent;
      border: 1px solid rgba(255, 255, 255, 0.1);
      font-size: 0.75rem;
      font-weight: 500;
      padding: 3px 8px;
      border-radius: 6px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      transition: all 0.15s ease;
    }
    .btn-action-pill.approve {
      background: rgba(16, 185, 129, 0.1);
      border-color: rgba(16, 185, 129, 0.25);
      color: #34d399;
    }
    .btn-action-pill.approve:hover {
      background: #10b981;
      color: #ffffff;
      border-color: #10b981;
      box-shadow: 0 0 10px rgba(16, 185, 129, 0.3);
    }
    .btn-action-pill.reject {
      background: rgba(239, 68, 68, 0.1);
      border-color: rgba(239, 68, 68, 0.25);
      color: #f87171;
    }
    .btn-action-pill.reject:hover {
      background: #ef4444;
      color: #ffffff;
      border-color: #ef4444;
      box-shadow: 0 0 10px rgba(239, 68, 68, 0.3);
    }
    .btn-action-pill.detail {
      background: rgba(255, 255, 255, 0.05);
      color: #cbd5e1;
    }
    .btn-action-pill.detail:hover {
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff;
    }

    /* Property Avatar */
    .avatar-property-type {
      width: 36px;
      height: 36px;
      border-radius: 9px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
      flex-shrink: 0;
    }
    .prop-hotel { background: rgba(59, 130, 246, 0.12); color: #3b82f6; border: 1px solid rgba(59, 130, 246, 0.25); }
    .prop-resort { background: rgba(16, 185, 129, 0.12); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.25); }
    .prop-homestay { background: rgba(245, 158, 11, 0.12); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.25); }
    .prop-villa { background: rgba(139, 92, 246, 0.12); color: #8b5cf6; border: 1px solid rgba(139, 92, 246, 0.25); }
    .prop-apartment { background: rgba(6, 182, 212, 0.12); color: #06b6d4; border: 1px solid rgba(6, 182, 212, 0.25); }
    .prop-other { background: rgba(148, 163, 184, 0.12); color: #94a3b8; border: 1px solid rgba(148, 163, 184, 0.25); }

    .property-name-link {
      cursor: pointer;
      transition: color 0.15s;
    }
    .property-name-link:hover {
      color: #38bdf8 !important;
      text-decoration: underline;
    }

    .table-row-pending {
      background: rgba(245, 158, 11, 0.02);
    }

    .modal-status-strip {
      padding: 10px 14px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .modal-status-strip.pending { background: rgba(245, 158, 11, 0.08); border: 1px solid rgba(245, 158, 11, 0.2); color: #fbbf24; }
    .modal-status-strip.approved { background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.2); color: #34d399; }
    .modal-status-strip.rejected { background: rgba(239, 68, 68, 0.08); border: 1px solid rgba(239, 68, 68, 0.2); color: #f87171; }

    .modal-backdrop-glass {
      position: fixed !important;
      inset: 0 !important;
      top: 0 !important;
      left: 0 !important;
      right: 0 !important;
      bottom: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      background: rgba(11, 15, 25, 0.78) !important;
      backdrop-filter: blur(12px) !important;
      -webkit-backdrop-filter: blur(12px) !important;
      z-index: 999999 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      padding: 20px !important;
    }

    .modal-box-modern {
      background: #111827 !important;
      border: 1px solid rgba(255, 255, 255, 0.12) !important;
      border-radius: 20px !important;
      width: 100% !important;
      max-width: 560px !important;
      padding: 24px 28px !important;
      box-shadow: 0 25px 60px -12px rgba(0, 0, 0, 0.7), 0 0 35px rgba(99, 102, 241, 0.15) !important;
      animation: modalScaleIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) !important;
      position: relative !important;
    }

    @keyframes modalScaleIn {
      from {
        opacity: 0;
        transform: scale(0.95) translateY(8px);
      }
      to {
        opacity: 1;
        transform: scale(1) translateY(0);
      }
    }

    /* ============================================================
       ☀️ LIGHT MODE OVERRIDES FOR ADMIN REQUESTS
       ============================================================ */
    :host-context(.light-mode) .custom-filter-tabs,
    :host-context(body.theme-light) .custom-filter-tabs {
      background: #e2e8f0 !important;
      border: 1px solid #cbd5e1 !important;
    }
    :host-context(.light-mode) .filter-tab-btn,
    :host-context(body.theme-light) .filter-tab-btn {
      color: #475569 !important;
    }
    :host-context(.light-mode) .filter-tab-btn:hover,
    :host-context(body.theme-light) .filter-tab-btn:hover {
      color: #0f172a !important;
      background: rgba(255, 255, 255, 0.7) !important;
    }
    :host-context(.light-mode) .filter-tab-btn.active,
    :host-context(body.theme-light) .filter-tab-btn.active {
      background: #4f46e5 !important;
      color: #ffffff !important;
      box-shadow: 0 2px 6px rgba(79, 70, 229, 0.25) !important;
    }
    :host-context(.light-mode) .filter-tab-btn.active *,
    :host-context(body.theme-light) .filter-tab-btn.active * {
      color: #ffffff !important;
    }
    :host-context(.light-mode) .filter-tab-btn.tab-pending.active,
    :host-context(body.theme-light) .filter-tab-btn.tab-pending.active {
      background: #d97706 !important;
      color: #ffffff !important;
    }
    :host-context(.light-mode) .filter-tab-btn.tab-approved.active,
    :host-context(body.theme-light) .filter-tab-btn.tab-approved.active {
      background: #059669 !important;
      color: #ffffff !important;
    }
    :host-context(.light-mode) .filter-tab-btn.tab-rejected.active,
    :host-context(body.theme-light) .filter-tab-btn.tab-rejected.active {
      background: #dc2626 !important;
      color: #ffffff !important;
    }
    :host-context(.light-mode) .tab-chip,
    :host-context(body.theme-light) .tab-chip {
      background: rgba(15, 23, 42, 0.1) !important;
      color: #334155 !important;
    }
    :host-context(.light-mode) .filter-tab-btn.active .tab-chip,
    :host-context(body.theme-light) .filter-tab-btn.active .tab-chip {
      background: rgba(255, 255, 255, 0.24) !important;
      color: #ffffff !important;
    }
    :host-context(.light-mode) .status-pending,
    :host-context(body.theme-light) .status-pending {
      background: #fef3c7 !important;
      border-color: #fbbf24 !important;
      color: #b45309 !important;
    }
    :host-context(.light-mode) .status-approved,
    :host-context(body.theme-light) .status-approved {
      background: #dcfce7 !important;
      border-color: #34d399 !important;
      color: #15803d !important;
    }
    :host-context(.light-mode) .status-rejected,
    :host-context(body.theme-light) .status-rejected {
      background: #fee2e2 !important;
      border-color: #f87171 !important;
      color: #b91c1c !important;
    }
    :host-context(.light-mode) .btn-action-pill.approve,
    :host-context(body.theme-light) .btn-action-pill.approve {
      background: #dcfce7 !important;
      border-color: #34d399 !important;
      color: #15803d !important;
    }
    :host-context(.light-mode) .btn-action-pill.approve:hover,
    :host-context(body.theme-light) .btn-action-pill.approve:hover {
      background: #16a34a !important;
      color: #ffffff !important;
    }
    :host-context(.light-mode) .btn-action-pill.reject,
    :host-context(body.theme-light) .btn-action-pill.reject {
      background: #fee2e2 !important;
      border-color: #f87171 !important;
      color: #b91c1c !important;
    }
    :host-context(.light-mode) .btn-action-pill.reject:hover,
    :host-context(body.theme-light) .btn-action-pill.reject:hover {
      background: #dc2626 !important;
      color: #ffffff !important;
    }
    :host-context(.light-mode) .btn-action-pill.detail,
    :host-context(body.theme-light) .btn-action-pill.detail {
      background: #f1f5f9 !important;
      border: 1px solid #cbd5e1 !important;
      color: #334155 !important;
    }
    :host-context(.light-mode) .btn-action-pill.detail:hover,
    :host-context(body.theme-light) .btn-action-pill.detail:hover {
      background: #e2e8f0 !important;
      color: #0f172a !important;
    }
    :host-context(.light-mode) .modal-box-modern,
    :host-context(body.theme-light) .modal-box-modern {
      background: #ffffff !important;
      border: 1px solid #cbd5e1 !important;
      color: #0f172a !important;
      box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.25) !important;
    }
  `]
})
export class AdminRequestsComponent {
  @Input() canEdit = true;
  @Input() requests: OnboardingRequest[] = [];
  @Input() pendingRequestsCount: () => number = () => 0;

  @Output() onApprove = new EventEmitter<OnboardingRequest>();
  @Output() onReject = new EventEmitter<OnboardingRequest>();
  @Output() onViewDetail = new EventEmitter<OnboardingRequest>();

  // Filter & Search Signals
  searchQuery = signal<string>('');
  statusFilter = signal<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  typeFilter = signal<string>('ALL');

  pageIndex = signal<number>(0);
  pageSize = signal<number>(10);

  // Counts
  pendingCount = computed(() => this.requests.filter(r => r.status === 'PENDING').length);
  approvedCount = computed(() => this.requests.filter(r => r.status === 'APPROVED').length);
  rejectedCount = computed(() => this.requests.filter(r => r.status === 'REJECTED').length);

  // Filtered Requests
  filteredRequests = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const status = this.statusFilter();
    const type = this.typeFilter();

    return this.requests.filter(r => {
      // Status match
      if (status !== 'ALL' && r.status !== status) return false;

      // Type match
      if (type !== 'ALL' && r.propertyType?.toUpperCase() !== type.toUpperCase()) return false;

      // Query match
      if (q) {
        const nameMatch = r.propertyName?.toLowerCase().includes(q);
        const ownerMatch = r.ownerName?.toLowerCase().includes(q);
        const phoneMatch = r.phone?.toLowerCase().includes(q);
        const emailMatch = r.email?.toLowerCase().includes(q);
        const cityMatch = r.city?.toLowerCase().includes(q);
        const addrMatch = r.address?.toLowerCase().includes(q);
        if (!nameMatch && !ownerMatch && !phoneMatch && !emailMatch && !cityMatch && !addrMatch) {
          return false;
        }
      }

      return true;
    }).sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  paginatedRequests = computed(() => slicePage(this.filteredRequests(), this.pageIndex(), this.pageSize()));

  resetFilters(): void {
    this.searchQuery.set('');
    this.statusFilter.set('ALL');
    this.typeFilter.set('ALL');
    this.pageIndex.set(0);
  }

  openDetailModal(req: OnboardingRequest): void {
    this.onViewDetail.emit(req);
  }

  trackById(index: number, req: OnboardingRequest): any {
    return req.id ?? index;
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
}
