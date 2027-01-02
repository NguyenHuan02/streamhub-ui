import { Component, Input, Output, EventEmitter, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../core/services/toast.service';
import { LanguageService } from '../../../core/i18n/language.service';
import { AuditLogRecord } from '../../../shared/models/dashboard.models';
import { TablePaginationComponent } from '../../../shared/components/table-pagination.component';
import {
  DateRangeFilterComponent,
  DateRangeFilterState,
  createEmptyDateRange,
  resolveDateRangeBounds
} from '../../../shared/components/date-range-filter.component';

export interface AuditLogFilterParams {
  actionType?: string;
  targetResource?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  keyword?: string;
}

export interface AuditArchivedReportItem {
  relativePath: string;
  finderPath: string;
  jobType: string;
  year: string;
  month: string;
  day: string;
  folderPath: string;
  fileName: string;
  sizeBytes: number;
  modifiedAt: string;
}

@Component({
  selector: 'app-admin-audit-log',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent, DateRangeFilterComponent],
  styleUrl: '../admin-portal.css',
  template: `
    <!-- Top Security & Audit Metric Cards (Minimalist Slate / Indigo Theme) -->
    <div class="row g-3 mb-4">
      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="statusFilter() === 'ALL'"
          (click)="setStatusFilter('ALL')"
        >
          <div class="kpi-icon-minimal"><i class="fas fa-shield-halved"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">TỔNG NHẬT KÝ HỆ THỐNG</div>
            <div class="kpi-value-text mt-1">{{ totalLogsCount() }}</div>
            <div class="kpi-subtext neutral mt-1"><i class="fas fa-database me-1"></i>Truy vết toàn sàn 24/7</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="statusFilter() === 'SUCCESS'"
          (click)="setStatusFilter('SUCCESS')"
        >
          <div class="kpi-icon-minimal"><i class="fas fa-circle-check text-slate-300"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">THAO TÁC HỢP LỆ (SUCCESS)</div>
            <div class="kpi-value-text mt-1">{{ successCount() }}</div>
            <div class="kpi-subtext positive mt-1"><i class="fas fa-check-double me-1"></i>{{ successRate() }}% an toàn</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="statusFilter() === 'BLOCKED'"
          (click)="setStatusFilter('BLOCKED')"
        >
          <div class="kpi-icon-minimal"><i class="fas fa-shield-virus text-slate-300"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">CẢNH BÁO & BỊ CHẶN</div>
            <div class="kpi-value-text mt-1">{{ blockedCount() }}</div>
            <div class="kpi-subtext mt-1 font-monospace" [class.text-danger]="blockedCount() > 0">
              {{ blockedCount() > 0 ? 'Vi phạm Data Scope / Khóa' : 'Không có sự cố' }}
            </div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="kpi-card-minimal">
          <div class="kpi-icon-minimal"><i class="fas fa-network-wired text-slate-300"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">ĐỊA CHỈ IP ĐỘC LẬP</div>
            <div class="kpi-value-text mt-1">{{ uniqueIpsCount() }}</div>
            <div class="kpi-subtext neutral mt-1"><i class="fas fa-location-dot me-1"></i>Vùng mạng quản trị</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Audit Log Control Card -->
    <div class="modern-card mb-4 p-3 audit-control-card">
      
      <!-- Toolbar Header: Category Tabs + Action Buttons -->
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3 pb-3 border-bottom audit-toolbar-divider">
        
        <!-- Category Segmented Control Pills -->
        <div class="view-mode-segmented-pills">
          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="statusFilter() === 'ALL'"
            (click)="setStatusFilter('ALL')"
          >
            <i class="fas fa-layer-group"></i>
            <span>Tất cả sự kiện</span>
            <span class="seg-count-badge">{{ totalLogsCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="statusFilter() === 'SUCCESS'"
            (click)="setStatusFilter('SUCCESS')"
          >
            <i class="fas fa-circle-check"></i>
            <span>Thành công (SUCCESS)</span>
            <span class="seg-count-badge">{{ successCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="statusFilter() === 'WARNING'"
            (click)="setStatusFilter('WARNING')"
          >
            <i class="fas fa-triangle-exclamation"></i>
            <span>Cảnh báo (WARNING)</span>
            <span class="seg-count-badge">{{ warningCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="statusFilter() === 'BLOCKED'"
            (click)="setStatusFilter('BLOCKED')"
          >
            <i class="fas fa-ban"></i>
            <span>Bị chặn (BLOCKED)</span>
            <span class="seg-count-badge">{{ blockedCount() }}</span>
          </button>
        </div>

        <!-- Global Action Buttons -->
        <div class="d-flex flex-wrap align-items-center gap-2">
          <button
            type="button"
            class="btn btn-primary btn-sm rounded-pill px-3 micro-text fw-semibold"
            [disabled]="filteredLogs().length === 0"
            (click)="exportFilteredReportCsv()"
            title="Xuất đúng danh sách Audit Log đang khớp bộ lọc hiện tại ra file CSV/Excel (UTF-8)"
          >
            <i class="fas fa-file-export me-1"></i> Xuất Report ({{ filteredLogs().length }})
          </button>
          <button
            type="button"
            class="btn btn-outline-secondary btn-sm rounded-pill px-3 micro-text fw-semibold btn-export"
            [disabled]="isArchivingReport()"
            (click)="archiveFilteredReport()"
            title="Lưu báo cáo Audit Log đang lọc vào thư mục hệ thống finder/reports/SYSTEM_AUDIT_LOG/<YYYY>/<MM>/<DD>/"
          >
            <i class="fas me-1" [ngClass]="isArchivingReport() ? 'fa-spinner fa-spin' : 'fa-folder-plus'"></i>
            Lưu Kho Report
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
              class="form-control audit-search-input micro-text" 
              placeholder="Tìm theo Người thực hiện, IP, Tài nguyên, Nội dung..." 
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

        <div class="col-12 col-md-7 col-lg-8 d-flex flex-wrap align-items-center justify-content-md-end gap-2">
          <!-- Action Type Filter -->
          <select 
            class="form-select form-select-sm audit-filter-select micro-text" 
            style="width: auto; min-width: 170px;" 
            [ngModel]="actionFilter()" 
            (ngModelChange)="onActionFilterChange($event)"
          >
            <option value="ALL">Tất cả hành động ({{ availableActions().length }})</option>
            <option *ngFor="let a of availableActions()" [value]="a">{{ a }}</option>
          </select>

          <!-- Resource Filter -->
          <select 
            class="form-select form-select-sm audit-filter-select micro-text" 
            style="width: auto; min-width: 165px;" 
            [ngModel]="resourceFilter()" 
            (ngModelChange)="onResourceFilterChange($event)"
          >
            <option value="ALL">Tất cả tài nguyên ({{ availableResources().length }})</option>
            <option *ngFor="let r of availableResources()" [value]="r">{{ r }}</option>
          </select>

          <!-- Status Filter -->
          <select 
            class="form-select form-select-sm audit-filter-select micro-text" 
            style="width: auto; min-width: 165px;" 
            [ngModel]="statusFilter()" 
            (ngModelChange)="onStatusFilterChange($event)"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="SUCCESS">Thành công (SUCCESS)</option>
            <option value="WARNING">Cảnh báo (WARNING)</option>
            <option value="BLOCKED">Bị chặn / Vi phạm (BLOCKED)</option>
          </select>

          <!-- Reset Filter Button -->
          <button 
            *ngIf="hasActiveFilters()"
            type="button" 
            class="btn btn-outline-secondary btn-sm rounded-pill micro-text btn-reset-filter" 
            (click)="resetFilters()"
            title="Xóa tất cả bộ lọc"
          >
            <i class="fas fa-rotate-left me-1"></i> Xóa lọc
          </button>
        </div>
      </div>

      <!-- Date / Month Range Filter Row -->
      <div class="mt-3 pt-3 border-top audit-toolbar-divider">
        <app-date-range-filter
          label="Ngày ghi nhận Audit"
          [value]="dateRange()"
          [resultCount]="filteredLogs().length"
          countLabel="sự kiện"
          (valueChange)="onDateRangeChange($event)">
        </app-date-range-filter>
      </div>

    </div>

    <!-- Audit Log Table Card -->
    <div class="modern-card border-0 p-0 shadow-lg overflow-hidden position-relative mb-4 w-100 audit-table-wrapper">
      <div class="table-responsive w-100">
        <table class="table table-modern align-middle mb-0 w-100">
          <thead>
            <tr>
              <th class="ps-3" style="width: 140px;">Thời Gian & IP</th>
              <th style="width: 160px;">Người Thực Hiện</th>
              <th class="text-center" style="width: 110px;">Hành Động</th>
              <th style="width: 130px;">Tài Nguyên</th>
              <th class="text-center" style="width: 95px;">Data Scope</th>
              <th class="text-center" style="width: 100px;">Trạng Thái</th>
              <th>Chi Tiết Thao Tác & Nội Dung</th>
              <th class="text-end pe-3" style="width: 60px;">Chi Tiết</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let log of paginatedLogs(); trackBy: trackById">
              
              <!-- Timestamp & IP -->
              <td class="ps-3">
                <div class="fw-bold font-monospace audit-time-text text-nowrap">{{ log.timestamp }}</div>
                <div class="audit-ip-text micro-text font-monospace mt-0.5 text-nowrap">
                  <i class="fas fa-network-wired me-1 opacity-75"></i>{{ log.ipAddress }}
                </div>
              </td>

              <!-- Operator & Role -->
              <td>
                <div class="d-flex align-items-center gap-2">
                  <div class="avatar-user-initial">
                    {{ getInitials(log.operator) }}
                  </div>
                  <div class="overflow-hidden">
                    <div class="fw-bold audit-operator-name text-truncate" [title]="log.operator">&#64;{{ log.operator }}</div>
                    <div class="micro-text text-muted font-monospace text-truncate">{{ log.role }}</div>
                  </div>
                </div>
              </td>

              <!-- Action Code -->
              <td class="text-center">
                <span class="badge-action-pill font-monospace" [ngClass]="getActionBadgeClass(log.action)">
                  <i class="fas" [ngClass]="getActionIcon(log.action)" style="font-size: 0.7rem;"></i>
                  {{ log.action }}
                </span>
              </td>

              <!-- Resource & Target ID -->
              <td>
                <div class="audit-resource-text fw-bold micro-text d-flex align-items-center gap-1 text-nowrap">
                  <i class="fas" [ngClass]="getResourceIcon(log.resource)" style="font-size: 0.75rem;"></i>
                  <span>{{ log.resource }}</span>
                </div>
                <div class="audit-target-id font-monospace micro-text mt-0.5 text-truncate" [title]="log.targetId">{{ log.targetId }}</div>
              </td>

              <!-- Data Scope -->
              <td class="text-center">
                <span class="badge-scope-minimal font-monospace">
                  {{ log.scope }}
                </span>
              </td>

              <!-- Security Status -->
              <td class="text-center">
                <span 
                  class="status-pill"
                  [ngClass]="log.status === 'SUCCESS' ? 'status-active' : 'status-locked'"
                >
                  <span class="status-dot" [ngClass]="log.status === 'SUCCESS' ? 'active-dot' : 'locked-dot'"></span>
                  {{ log.status }}
                </span>
              </td>

              <!-- Details -->
              <td class="audit-details-cell">
                <div class="audit-details-box" [class.text-danger]="log.status === 'BLOCKED'">
                  {{ log.details }}
                </div>
              </td>

              <!-- Action Detail Button -->
              <td class="text-end pe-3">
                <button 
                  type="button" 
                  class="btn-action-icon" 
                  (click)="openDetailModal(log)" 
                  title="Xem nhật ký chi tiết JSON"
                >
                  <i class="fas fa-eye"></i>
                </button>
              </td>

            </tr>

            <!-- Empty Table State -->
            <tr *ngIf="filteredLogs().length === 0">
              <td colspan="8" class="text-center py-5">
                <div class="text-secondary opacity-40 mb-2">
                  <i class="fas fa-shield-slash fs-1"></i>
                </div>
                <div class="empty-state-title fw-bold">Không tìm thấy bản ghi nhật ký phù hợp</div>
                <div class="empty-state-subtitle micro-text mt-1">Hãy thử thay đổi từ khóa tìm kiếm hoặc chọn bộ lọc khác.</div>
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
        [totalItems]="filteredLogs().length"
        [pageIndex]="pageIndex()"
        [pageSize]="pageSize()"
        itemLabel="sự kiện"
        (pageIndexChange)="setPage($event)"
        (pageSizeChange)="onPageSizeChange($event)">
      </app-table-pagination>

    </div>

    <!-- MODAL: CHI TIẾT SỰ KIỆN AUDIT LOG & TRUY VẾT BẢO MẬT -->
    <div class="adm-backdrop" *ngIf="selectedLog() as l" (click)="closeDetailModal()">
      <div class="adm-dialog adm-dialog-lg" (click)="$event.stopPropagation()">
        <div class="adm-header">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <span class="adm-head-ico"><i class="fas fa-shield-halved"></i></span>
            <div class="min-w-0">
              <div class="d-flex align-items-center gap-2 flex-wrap">
                <h5 class="adm-title">Chi tiết sự kiện Audit Log</h5>
                <span class="adm-pill accent font-monospace">#AUDIT-{{ l.id }}</span>
                <span class="adm-pill" [ngClass]="l.status === 'SUCCESS' ? 'success' : 'danger'">
                  {{ l.status }}
                </span>
              </div>
              <div class="adm-sub font-monospace">{{ l.timestamp }}</div>
            </div>
          </div>
          <button type="button" class="adm-close" (click)="closeDetailModal()" title="Đóng">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <div class="adm-body">
          <!-- Event Summary -->
          <div class="adm-card mb-3">
            <div class="d-flex align-items-center gap-2 flex-wrap mb-2">
              <span class="adm-pill accent font-monospace">
                <i class="fas" [ngClass]="getActionIcon(l.action)"></i> {{ l.action }}
              </span>
              <span class="adm-pill font-monospace">{{ l.resource }}</span>
            </div>
            <div class="fw-semibold" style="color: var(--am-text); font-size: 0.88rem; line-height: 1.5;">
              {{ l.details }}
            </div>
          </div>

          <!-- Actor & Security Meta -->
          <div class="adm-card mb-3">
            <div class="adm-sec-head">
              <span class="adm-sec-num">01</span>
              <span class="adm-sec-title">Thông tin định danh &amp; phiên truy cập</span>
            </div>
            <div class="adm-kv-row">
              <span class="adm-kv-k">Người thực hiện (Operator)</span>
              <span class="adm-kv-v font-monospace">&#64;{{ l.operator }} ({{ l.role }})</span>
            </div>
            <div class="adm-kv-row">
              <span class="adm-kv-k">Địa chỉ IP nguồn</span>
              <span class="adm-kv-v font-monospace" style="color: var(--am-accent);">{{ l.ipAddress }}</span>
            </div>
            <div class="adm-kv-row">
              <span class="adm-kv-k">Tài nguyên tác động (Target ID)</span>
              <span class="adm-kv-v font-monospace">{{ l.targetId }}</span>
            </div>
            <div class="adm-kv-row">
              <span class="adm-kv-k">Phạm vi dữ liệu (Data Scope)</span>
              <span class="adm-kv-v font-monospace" style="color: var(--am-accent);">{{ l.scope }}</span>
            </div>
          </div>

          <!-- Raw Audit JSON Payload -->
          <div class="adm-card">
            <div class="adm-sec-head">
              <span class="adm-sec-num">02</span>
              <span class="adm-sec-title">Raw Event Payload (JSON)</span>
            </div>
            <pre class="adm-code-pre font-monospace">{{ l | json }}</pre>
          </div>
        </div>

        <div class="adm-footer">
          <span class="adm-hint m-0">Bản ghi nhật ký bất biến · Không thể chỉnh sửa</span>
          <button type="button" class="adm-btn adm-btn-ghost" (click)="closeDetailModal()">Đóng</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    /* ========================================================
       DARK THEME (DEFAULT)
       ======================================================== */
    .kpi-card-minimal {
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      padding: 1rem;
      display: flex;
      align-items: center;
      gap: 12px;
      transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1);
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
    .kpi-card-minimal.kpi-active-pill .kpi-label-text {
      color: #818cf8 !important;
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
      transition: all 0.2s ease;
    }
    .kpi-label-text {
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #94a3b8;
    }
    .kpi-value-text {
      font-size: 1.45rem;
      font-weight: 800;
      color: #ffffff;
      line-height: 1.1;
    }
    .kpi-subtext {
      font-size: 0.72rem;
      font-weight: 600;
      color: #94a3b8;
    }
    .kpi-subtext.positive { color: #34d399; }
    .kpi-subtext.neutral { color: #94a3b8; }

    /* Segmented Pills */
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
    .seg-pill-btn:hover {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.05);
    }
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
    .seg-pill-btn.active .seg-count-badge {
      background: #6366f1 !important;
      color: #ffffff !important;
    }

    /* Search & Inputs */
    .search-icon-addon {
      background-color: #0f172a;
      border-color: rgba(255, 255, 255, 0.1);
      color: #94a3b8;
    }
    .audit-search-input {
      background-color: #0f172a;
      border-color: rgba(255, 255, 255, 0.1);
      color: #ffffff;
    }
    .audit-search-input:focus {
      border-color: #6366f1;
      box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.2);
      background-color: #0f172a;
      color: #ffffff;
    }
    .search-clear-btn {
      border-color: rgba(255, 255, 255, 0.1);
      color: #94a3b8;
    }
    .audit-filter-select {
      background-color: #0f172a;
      border-color: rgba(255, 255, 255, 0.1);
      color: #ffffff;
    }
    .audit-filter-select:focus {
      border-color: #6366f1;
      color: #ffffff;
      background-color: #0f172a;
    }

    /* Table Styles */
    .audit-toolbar-divider {
      border-color: rgba(255, 255, 255, 0.08) !important;
    }
    .table-modern thead th {
      background: rgba(15, 23, 42, 0.85);
      color: #94a3b8;
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 12px 14px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .table-modern tbody tr {
      transition: background-color 0.15s ease;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
    }
    .table-modern tbody tr:hover {
      background-color: rgba(255, 255, 255, 0.03);
    }
    .table-modern tbody td {
      padding: 11px 14px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
      font-size: 0.82rem;
    }

    .audit-time-text { color: #ffffff; }
    .audit-ip-text { color: #94a3b8; }
    .audit-operator-name { color: #ffffff; font-size: 0.82rem; }
    .audit-resource-text { color: #ffffff; }
    .audit-target-id { color: #94a3b8; max-width: 130px; }
    .audit-details-cell {
      padding-top: 10px !important;
      padding-bottom: 10px !important;
    }
    .audit-details-box {
      color: #cbd5e1;
      font-size: 0.8125rem;
      line-height: 1.45;
      word-break: break-word;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* Avatars & Badges */
    .avatar-user-initial {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 0.75rem;
      flex-shrink: 0;
      background: rgba(255, 255, 255, 0.06);
      color: #cbd5e1;
      border: 1px solid rgba(255, 255, 255, 0.1);
    }

    .badge-action-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 7px;
      border-radius: 6px;
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
    }
    .action-create { background: rgba(255, 255, 255, 0.06); color: #e2e8f0; border-color: rgba(255, 255, 255, 0.12); }
    .action-update { background: rgba(255, 255, 255, 0.06); color: #e2e8f0; border-color: rgba(255, 255, 255, 0.12); }
    .action-delete { background: rgba(239, 68, 68, 0.08); color: #fca5a5; border-color: rgba(239, 68, 68, 0.2); }
    .action-warning { background: rgba(255, 255, 255, 0.06); color: #e2e8f0; border-color: rgba(255, 255, 255, 0.12); }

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
    .status-pill.status-locked { background: rgba(239, 68, 68, 0.1); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.25); }

    .status-dot { width: 6px; height: 6px; border-radius: 50%; display: inline-block; }
    .status-dot.active-dot { background-color: #10b981; }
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
    .btn-action-icon:hover { background: rgba(255, 255, 255, 0.12); color: #ffffff; }

    .pagination-container { border-color: rgba(255, 255, 255, 0.08) !important; color: #94a3b8; }
    .page-size-select, .custom-page-btn, .custom-page-num {
      background-color: #0f172a;
      border-color: rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
      border-radius: 6px;
      padding: 4px 10px;
    }
    .custom-page-num.active-page { background-color: #6366f1 !important; color: #ffffff !important; font-weight: 700; }
    
    /* Dedicated Modal Styles */
    .modal-backdrop-glass {
      position: fixed !important;
      inset: 0 !important;
      top: 0 !important;
      left: 0 !important;
      right: 0 !important;
      bottom: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      background: rgba(11, 15, 25, 0.75) !important;
      backdrop-filter: blur(10px) !important;
      -webkit-backdrop-filter: blur(10px) !important;
      z-index: 99999 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      padding: 24px !important;
    }
    .modal-box-modern {
      background: #111827;
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 16px;
      width: 100%;
      max-width: 820px !important;
      padding: 24px;
      box-shadow: 0 25px 60px -12px rgba(0, 0, 0, 0.7), 0 0 35px rgba(99, 102, 241, 0.15);
      color: #f8fafc;
      animation: modalFadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      max-height: 90vh;
      overflow-y: auto;
    }
    @keyframes modalFadeIn {
      from { opacity: 0; transform: scale(0.96); }
      to { opacity: 1; transform: scale(1); }
    }

    /* ========================================================
       LIGHT THEME (CONTRAST POLISHED)
       ======================================================== */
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

    /* Segmented pills in light mode */
    :host-context(.light-mode) .view-mode-segmented-pills,
    :host-context(body.theme-light) .view-mode-segmented-pills {
      background: #f1f5f9 !important;
      border: 1px solid #e2e8f0 !important;
    }
    :host-context(.light-mode) .seg-pill-btn,
    :host-context(body.theme-light) .seg-pill-btn {
      color: #64748b !important;
      background: transparent !important;
    }
    :host-context(.light-mode) .seg-pill-btn:hover,
    :host-context(body.theme-light) .seg-pill-btn:hover {
      color: #0f172a !important;
      background: rgba(255, 255, 255, 0.7) !important;
    }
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
    :host-context(body.theme-light) .seg-count-badge {
      background: #e2e8f0 !important;
      color: #475569 !important;
    }
    :host-context(.light-mode) .seg-pill-btn.active .seg-count-badge,
    :host-context(body.theme-light) .seg-pill-btn.active .seg-count-badge {
      background: rgba(255, 255, 255, 0.24) !important;
      color: #ffffff !important;
    }

    /* Card, Toolbar & Filters in light mode */
    :host-context(.light-mode) .audit-control-card,
    :host-context(body.theme-light) .audit-control-card {
      background: #ffffff !important;
      border: 1px solid #e2e8f0 !important;
    }
    :host-context(.light-mode) .audit-toolbar-divider,
    :host-context(body.theme-light) .audit-toolbar-divider {
      border-color: #e2e8f0 !important;
    }
    :host-context(.light-mode) .search-icon-addon,
    :host-context(body.theme-light) .search-icon-addon {
      background-color: #f8fafc !important;
      border-color: #cbd5e1 !important;
      color: #64748b !important;
    }
    :host-context(.light-mode) .audit-search-input,
    :host-context(body.theme-light) .audit-search-input {
      background-color: #ffffff !important;
      border-color: #cbd5e1 !important;
      color: #0f172a !important;
    }
    :host-context(.light-mode) .audit-filter-select,
    :host-context(body.theme-light) .audit-filter-select {
      background-color: #ffffff !important;
      border-color: #cbd5e1 !important;
      color: #0f172a !important;
    }
    :host-context(.light-mode) .btn-export,
    :host-context(body.theme-light) .btn-export,
    :host-context(.light-mode) .btn-reset-filter,
    :host-context(body.theme-light) .btn-reset-filter {
      background-color: #ffffff !important;
      border-color: #cbd5e1 !important;
      color: #475569 !important;
    }

    /* Table in Light Mode */
    :host-context(.light-mode) .audit-table-wrapper,
    :host-context(body.theme-light) .audit-table-wrapper {
      background: #ffffff !important;
      border: 1px solid #e2e8f0 !important;
    }
    :host-context(.light-mode) .table-modern thead th,
    :host-context(body.theme-light) .table-modern thead th {
      background: #f8fafc !important;
      color: #475569 !important;
      border-bottom: 1px solid #e2e8f0 !important;
    }
    :host-context(.light-mode) .table-modern tbody tr,
    :host-context(body.theme-light) .table-modern tbody tr {
      border-bottom: 1px solid #f1f5f9 !important;
    }
    :host-context(.light-mode) .table-modern tbody tr:hover,
    :host-context(body.theme-light) .table-modern tbody tr:hover {
      background-color: #f8fafc !important;
    }
    :host-context(.light-mode) .table-modern tbody td,
    :host-context(body.theme-light) .table-modern tbody td {
      border-bottom: 1px solid #f1f5f9 !important;
      color: #334155 !important;
    }
    :host-context(.light-mode) .audit-time-text,
    :host-context(body.theme-light) .audit-time-text {
      color: #0f172a !important;
    }
    :host-context(.light-mode) .audit-ip-text,
    :host-context(body.theme-light) .audit-ip-text {
      color: #64748b !important;
    }
    :host-context(.light-mode) .audit-operator-name,
    :host-context(body.theme-light) .audit-operator-name {
      color: #0f172a !important;
    }
    :host-context(.light-mode) .audit-resource-text,
    :host-context(body.theme-light) .audit-resource-text {
      color: #0f172a !important;
    }
    :host-context(.light-mode) .audit-target-id,
    :host-context(body.theme-light) .audit-target-id {
      color: #64748b !important;
    }
    :host-context(.light-mode) .audit-details-box,
    :host-context(body.theme-light) .audit-details-box {
      color: #334155 !important;
    }

    /* Avatars & Badges in light mode */
    :host-context(.light-mode) .avatar-user-initial,
    :host-context(body.theme-light) .avatar-user-initial {
      background: #f1f5f9 !important;
      color: #334155 !important;
      border-color: #e2e8f0 !important;
    }

    /* Action badges in light mode */
    :host-context(.light-mode) .action-create,
    :host-context(body.theme-light) .action-create,
    :host-context(.light-mode) .action-update,
    :host-context(body.theme-light) .action-update,
    :host-context(.light-mode) .action-warning,
    :host-context(body.theme-light) .action-warning {
      background: #f1f5f9 !important;
      color: #334155 !important;
      border-color: #cbd5e1 !important;
    }
    :host-context(.light-mode) .action-delete,
    :host-context(body.theme-light) .action-delete {
      background: #fff1f2 !important;
      color: #be123c !important;
      border-color: #fecdd3 !important;
    }

    /* Status Pills in light mode */
    :host-context(.light-mode) .status-pill.status-active,
    :host-context(body.theme-light) .status-pill.status-active {
      background: #ecfdf5 !important;
      color: #047857 !important;
      border-color: #a7f3d0 !important;
    }
    :host-context(.light-mode) .status-pill.status-locked,
    :host-context(body.theme-light) .status-pill.status-locked {
      background: #fff1f2 !important;
      color: #be123c !important;
      border-color: #fecdd3 !important;
    }

    /* Action icons in light mode */
    :host-context(.light-mode) .btn-action-icon,
    :host-context(body.theme-light) .btn-action-icon {
      background: #f1f5f9 !important;
      border-color: #e2e8f0 !important;
      color: #475569 !important;
    }

    /* Pagination in light mode */
    :host-context(.light-mode) .pagination-container,
    :host-context(body.theme-light) .pagination-container {
      border-color: #e2e8f0 !important;
      color: #64748b !important;
    }
    :host-context(.light-mode) .page-size-select,
    :host-context(body.theme-light) .page-size-select,
    :host-context(.light-mode) .custom-page-btn,
    :host-context(body.theme-light) .custom-page-btn,
    :host-context(.light-mode) .custom-page-num,
    :host-context(body.theme-light) .custom-page-num {
      background-color: #ffffff !important;
      border-color: #cbd5e1 !important;
      color: #475569 !important;
    }
    :host-context(.light-mode) .custom-page-num.active-page,
    :host-context(body.theme-light) .custom-page-num.active-page {
      background-color: #4f46e5 !important;
      border-color: #4f46e5 !important;
      color: #ffffff !important;
    }

    /* Modal in Light Mode */
    :host-context(.light-mode) .modal-box-modern,
    :host-context(body.theme-light) .modal-box-modern {
      background: #ffffff !important;
      border: 1px solid #e2e8f0 !important;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1) !important;
    }
    :host-context(.light-mode) .modal-header-divider,
    :host-context(body.theme-light) .modal-header-divider,
    :host-context(.light-mode) .modal-footer-divider,
    :host-context(body.theme-light) .modal-footer-divider {
      border-color: #e2e8f0 !important;
    }
    :host-context(.light-mode) .modal-title-text,
    :host-context(body.theme-light) .modal-title-text,
    :host-context(.light-mode) .modal-item-title,
    :host-context(body.theme-light) .modal-item-title {
      color: #0f172a !important;
    }
    :host-context(.light-mode) .modal-subtitle-text,
    :host-context(body.theme-light) .modal-subtitle-text {
      color: #64748b !important;
    }
    :host-context(.light-mode) .modal-detail-panel,
    :host-context(body.theme-light) .modal-detail-panel {
      background: #f8fafc !important;
      border-color: #e2e8f0 !important;
    }
    :host-context(.light-mode) .modal-inner-divider,
    :host-context(body.theme-light) .modal-inner-divider {
      border-color: #e2e8f0 !important;
    }
    :host-context(.light-mode) .modal-close-btn,
    :host-context(body.theme-light) .modal-close-btn {
      filter: none !important;
    }
  `]
})
export class AdminAuditLogComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly langService = inject(LanguageService);

  private _logsList = signal<AuditLogRecord[]>([]);
  private knownActions = signal<string[]>([]);
  private knownResources = signal<string[]>([]);

  archivedReports = signal<AuditArchivedReportItem[]>([]);
  isArchivingReport = signal<boolean>(false);
  downloadingReportPath = signal<string | null>(null);

  @Input() set auditLogs(v: AuditLogRecord[]) {
    if (v && Array.isArray(v)) {
      this._logsList.set(v);
      this.rememberFacets(v);
    }
  }
  get auditLogs(): AuditLogRecord[] {
    return this._logsList();
  }

  @Input() set filteredAuditLogs(v: AuditLogRecord[]) {
    if (v && Array.isArray(v) && this._logsList().length === 0) {
      this._logsList.set(v);
      this.rememberFacets(v);
    }
  }

  @Output() onExportCsv = new EventEmitter<void>();
  @Output() filterChange = new EventEmitter<AuditLogFilterParams>();

  // Filter & Search Signals
  searchQuery = signal<string>('');
  actionFilter = signal<string>('ALL');
  resourceFilter = signal<string>('ALL');
  statusFilter = signal<string>('ALL');
  dateRange = signal<DateRangeFilterState>(createEmptyDateRange());

  // Pagination Signals
  pageIndex = signal<number>(0);
  pageSize = signal<number>(10);
  pageSizeOptions = [5, 10, 20, 50, 100];

  // Detail Modal Signal
  selectedLog = signal<AuditLogRecord | null>(null);

  // Math helper
  mathMin = Math.min;

  ngOnInit(): void {
    this.loadArchivedReports();
  }

  private rememberFacets(rows: AuditLogRecord[]): void {
    const actSet = new Set(this.knownActions());
    const resSet = new Set(this.knownResources());
    let actChanged = false;
    let resChanged = false;
    for (const r of rows) {
      if (r.action && !actSet.has(r.action)) { actSet.add(r.action); actChanged = true; }
      if (r.resource && !resSet.has(r.resource)) { resSet.add(r.resource); resChanged = true; }
    }
    if (actChanged) this.knownActions.set(Array.from(actSet).sort());
    if (resChanged) this.knownResources.set(Array.from(resSet).sort());
  }

  // Counts & Metrics
  totalLogsCount = computed(() => this._logsList().length);
  successCount = computed(() => this._logsList().filter(l => l.status === 'SUCCESS').length);
  warningCount = computed(() => this._logsList().filter(l => l.status === 'WARNING').length);
  blockedCount = computed(() => this._logsList().filter(l => l.status === 'BLOCKED' || l.status === 'FAILED').length);
  successRate = computed(() => {
    const total = this.totalLogsCount();
    if (total === 0) return 100;
    return Math.round((this.successCount() / total) * 1000) / 10;
  });
  uniqueIpsCount = computed(() => {
    const set = new Set<string>();
    this._logsList().forEach(l => {
      if (l.ipAddress) set.add(l.ipAddress);
    });
    return set.size;
  });

  availableActions = computed(() => {
    const set = new Set<string>(this.knownActions());
    this._logsList().forEach(l => {
      if (l.action) set.add(l.action);
    });
    return Array.from(set).sort();
  });

  availableResources = computed(() => {
    const set = new Set<string>(this.knownResources());
    this._logsList().forEach(l => {
      if (l.resource) set.add(l.resource);
    });
    return Array.from(set).sort();
  });

  hasActiveFilters(): boolean {
    const bounds = resolveDateRangeBounds(this.dateRange());
    return this.searchQuery().trim() !== ''
      || this.actionFilter() !== 'ALL'
      || this.resourceFilter() !== 'ALL'
      || this.statusFilter() !== 'ALL'
      || !!bounds.dateFrom
      || !!bounds.dateTo;
  }

  // Filtered Logs
  filteredLogs = computed(() => {
    let list = this._logsList();
    const q = this.searchQuery().trim().toLowerCase();
    const act = this.actionFilter();
    const res = this.resourceFilter();
    const st = this.statusFilter();
    const bounds = resolveDateRangeBounds(this.dateRange());

    if (act !== 'ALL') {
      list = list.filter(l => (l.action || '').toUpperCase() === act.toUpperCase());
    }

    if (st !== 'ALL') {
      list = list.filter(l => {
        if (st === 'BLOCKED') return l.status === 'BLOCKED' || l.status === 'FAILED';
        return l.status === st;
      });
    }

    if (res !== 'ALL') {
      list = list.filter(l => l.resource === res);
    }

    if (bounds.dateFrom || bounds.dateTo) {
      const fromMs = bounds.dateFrom ? new Date(`${bounds.dateFrom}T00:00:00`).getTime() : -Infinity;
      const toMs = bounds.dateTo ? new Date(`${bounds.dateTo}T23:59:59.999`).getTime() : Infinity;
      list = list.filter(l => {
        const raw = l.createdAt || l.timestamp;
        if (!raw) return false;
        const ts = new Date(raw).getTime();
        return !isNaN(ts) && ts >= fromMs && ts <= toMs;
      });
    }

    if (q) {
      list = list.filter(l =>
        (l.operator && l.operator.toLowerCase().includes(q)) ||
        (l.role && l.role.toLowerCase().includes(q)) ||
        (l.action && l.action.toLowerCase().includes(q)) ||
        (l.resource && l.resource.toLowerCase().includes(q)) ||
        (l.targetId && l.targetId.toLowerCase().includes(q)) ||
        (l.ipAddress && l.ipAddress.includes(q)) ||
        (l.details && l.details.toLowerCase().includes(q))
      );
    }

    return [...list].sort((a, b) => {
      const ta = (a.createdAt || a.timestamp) ? new Date(a.createdAt || a.timestamp).getTime() : 0;
      const tb = (b.createdAt || b.timestamp) ? new Date(b.createdAt || b.timestamp).getTime() : 0;
      if (!isNaN(tb) && !isNaN(ta) && tb !== ta) return tb - ta;
      const na = Number(String(a.id || '').replace(/\D+/g, '')) || 0;
      const nb = Number(String(b.id || '').replace(/\D+/g, '')) || 0;
      return nb - na;
    });
  });

  filteredArchivedReports = computed(() => {
    let list = this.archivedReports();
    const bounds = resolveDateRangeBounds(this.dateRange());
    if (bounds.dateFrom || bounds.dateTo) {
      list = list.filter(r => {
        const ymd = r.year && r.month && r.day ? `${r.year}-${r.month}-${r.day}` : '';
        if (!ymd) return true;
        if (bounds.dateFrom && ymd < bounds.dateFrom) return false;
        if (bounds.dateTo && ymd > bounds.dateTo) return false;
        return true;
      });
    }
    const kw = this.searchQuery().trim().toLowerCase();
    if (kw) {
      list = list.filter(r =>
        `${r.fileName || ''} ${r.folderPath || ''}`.toLowerCase().includes(kw)
      );
    }
    return list;
  });

  // Paginated Logs
  paginatedLogs = computed(() => {
    const list = this.filteredLogs();
    const start = this.pageIndex() * this.pageSize();
    return list.slice(start, start + this.pageSize());
  });

  totalPages = computed(() => Math.ceil(this.filteredLogs().length / this.pageSize()) || 1);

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

  private buildFilterParams(): AuditLogFilterParams {
    const bounds = resolveDateRangeBounds(this.dateRange());
    return {
      actionType: this.actionFilter() !== 'ALL' ? this.actionFilter() : undefined,
      targetResource: this.resourceFilter() !== 'ALL' ? this.resourceFilter() : undefined,
      status: this.statusFilter() !== 'ALL' ? this.statusFilter() : undefined,
      dateFrom: bounds.dateFrom || undefined,
      dateTo: bounds.dateTo || undefined
    };
  }

  private emitFilterChange(): void {
    this.filterChange.emit(this.buildFilterParams());
  }

  // Filter Handlers
  setStatusFilter(st: string): void {
    this.statusFilter.set(st);
    this.pageIndex.set(0);
    this.emitFilterChange();
  }

  onSearchChange(val: string): void {
    this.searchQuery.set(val);
    this.pageIndex.set(0);
  }

  onActionFilterChange(val: string): void {
    this.actionFilter.set(val);
    this.pageIndex.set(0);
    this.emitFilterChange();
  }

  onResourceFilterChange(val: string): void {
    this.resourceFilter.set(val);
    this.pageIndex.set(0);
    this.emitFilterChange();
  }

  onStatusFilterChange(val: string): void {
    this.statusFilter.set(val);
    this.pageIndex.set(0);
    this.emitFilterChange();
  }

  onDateRangeChange(next: DateRangeFilterState): void {
    this.dateRange.set(next);
    this.pageIndex.set(0);
    this.emitFilterChange();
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
    this.actionFilter.set('ALL');
    this.resourceFilter.set('ALL');
    this.statusFilter.set('ALL');
    this.dateRange.set(createEmptyDateRange());
    this.pageIndex.set(0);
    this.emitFilterChange();
  }

  exportFilteredReportCsv(): void {
    const rows = this.filteredLogs();
    if (rows.length === 0) {
      this.toast.warning('Không có bản ghi Nhật ký Kiểm toán nào khớp bộ lọc để xuất report.');
      return;
    }

    const lang = this.langService.currentLang();
    const isEn = lang === 'en';
    const isJa = lang === 'ja';
    const bounds = resolveDateRangeBounds(this.dateRange());
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const datePart = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const timePart = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    const fileName = `audit_log_${datePart}_${timePart}.csv`;

    const esc = (v: unknown): string => {
      const s = v === null || v === undefined ? '' : String(v);
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rowLine = (cols: unknown[]) => cols.map(esc).join(',');

    const okCnt = rows.filter(r => r.status === 'SUCCESS').length;
    const warnCnt = rows.filter(r => r.status === 'WARNING').length;
    const blockedCnt = rows.filter(r => r.status === 'BLOCKED' || r.status === 'FAILED').length;
    const allTimeText = isEn ? 'All time' : isJa ? '全期間' : 'Toàn thời gian';
    const rangeText = (bounds.dateFrom || bounds.dateTo) ? `${bounds.dateFrom || '...'} -> ${bounds.dateTo || '...'}` : allTimeText;

    const lines: string[] = [
      rowLine([isEn ? 'SYSTEM AUDIT LOG REPORT' : isJa ? 'システム監査ログレポート' : 'BÁO CÁO NHẬT KÝ KIỂM TOÁN HỆ THỐNG']),
      rowLine(isEn
        ? ['Exported At', now.toLocaleString('en-US'), 'Filters', `${this.actionFilter()} | ${this.statusFilter()} | ${rangeText}`]
        : isJa
          ? ['出力日時', now.toLocaleString('ja-JP'), 'フィルター', `${this.actionFilter()} | ${this.statusFilter()} | ${rangeText}`]
          : ['Thời điểm xuất', now.toLocaleString('vi-VN'), 'Bộ lọc', `${this.actionFilter()} | ${this.statusFilter()} | ${rangeText}`]),
      rowLine(isEn
        ? ['Total Records', rows.length, 'Success / Warning / Blocked', `${okCnt} / ${warnCnt} / ${blockedCnt}`]
        : isJa
          ? ['総件数', rows.length, '成功 / 警告 / ブロック', `${okCnt} / ${warnCnt} / ${blockedCnt}`]
          : ['Tổng bản ghi', rows.length, 'Thành công / Cảnh báo / Bị chặn', `${okCnt} / ${warnCnt} / ${blockedCnt}`]),
      '',
      rowLine(isEn
        ? ['No.', 'Audit ID', 'Timestamp', 'Actor', 'Role', 'Action', 'Resource', 'IP Address', 'Status', 'Details']
        : isJa
          ? ['No.', '監査ID', '日時', '実行者', '権限', '操作', 'リソース', 'IPアドレス', 'ステータス', '詳細']
          : ['STT', 'Mã Audit', 'Thời Gian', 'Người Thực Hiện', 'Vai Trò', 'Hành Động', 'Tài Nguyên', 'IP', 'Trạng Thái', 'Chi Tiết'])
    ];

    rows.forEach((l, idx) => {
      lines.push(rowLine([
        idx + 1,
        l.id ? `AUD-${l.id}` : '',
        l.timestamp || '',
        l.operator || '',
        l.role || '',
        l.action || '',
        l.resource || '',
        l.ipAddress || '',
        l.status || '',
        l.details || ''
      ]));
    });

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    this.toast.success(`Đã xuất báo cáo ${rows.length} bản ghi Audit Log (${fileName}).`);
  }

  loadArchivedReports(): void {
    this.http.get<AuditArchivedReportItem[]>(`${environment.apiUrl}/users/audit-logs/reports`).subscribe({
      next: list => this.archivedReports.set(Array.isArray(list) ? list : []),
      error: () => {}
    });
  }

  archiveFilteredReport(): void {
    const params = this.buildFilterParams();
    this.isArchivingReport.set(true);
    this.http.post<any>(`${environment.apiUrl}/users/audit-logs/reports/archive`, {
      actionType: params.actionType || '',
      targetResource: params.targetResource || '',
      status: params.status || '',
      dateFrom: params.dateFrom || '',
      dateTo: params.dateTo || '',
      keyword: this.searchQuery().trim(),
      lang: this.langService.currentLang()
    }).subscribe({
      next: res => {
        this.isArchivingReport.set(false);
        this.toast.success(res?.message || 'Đã lưu báo cáo Audit Log vào kho hệ thống.');
        this.loadArchivedReports();
      },
      error: err => {
        this.isArchivingReport.set(false);
        this.toast.error(err?.error?.message || 'Không thể lưu báo cáo Audit Log vào hệ thống.');
      }
    });
  }

  downloadArchivedReport(reportPath: string): void {
    if (!reportPath) return;
    this.downloadingReportPath.set(reportPath);
    this.http.get(`${environment.apiUrl}/users/audit-logs/reports/download?path=${encodeURIComponent(reportPath)}`, {
      responseType: 'blob'
    }).subscribe({
      next: blob => {
        this.downloadingReportPath.set(null);
        const fileName = reportPath.split('/').pop() || 'audit-log-report.csv';
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        this.toast.success(`Đã tải file report: ${fileName}`);
      },
      error: err => {
        this.downloadingReportPath.set(null);
        this.toast.error(err?.error?.message || 'Không thể tải file report Audit Log này.');
      }
    });
  }

  formatFileSize(bytes?: number): string {
    const b = Number(bytes) || 0;
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  }

  formatDateTime(iso?: string): string {
    if (!iso) return '—';
    try { return new Date(iso).toLocaleString('vi-VN'); } catch { return iso; }
  }

  trackById(index: number, item: AuditLogRecord): any {
    return item.id ?? index;
  }

  // Modal Handlers
  openDetailModal(item: AuditLogRecord): void {
    this.selectedLog.set(item);
  }

  closeDetailModal(): void {
    this.selectedLog.set(null);
  }

  getActionBadgeClass(action?: string): string {
    const a = (action || '').toUpperCase();
    if (a.includes('APPROVE') || a.includes('CREATE') || a.includes('ADD')) return 'action-create';
    if (a.includes('UPDATE') || a.includes('EDIT') || a.includes('PRICE')) return 'action-update';
    if (a.includes('DELETE') || a.includes('SUSPEND') || a.includes('LOCK')) return 'action-delete';
    if (a.includes('ACCESS') || a.includes('VIOLATION') || a.includes('LOGIN') || a.includes('BLOCKED')) return 'action-warning';
    return '';
  }

  getActionIcon(action?: string): string {
    const a = (action || '').toUpperCase();
    if (a.includes('APPROVE')) return 'fa-circle-check';
    if (a.includes('SUSPEND') || a.includes('LOCK')) return 'fa-ban';
    if (a.includes('UPDATE') || a.includes('PRICE')) return 'fa-pen-to-square';
    if (a.includes('ACCESS')) return 'fa-shield-halved';
    if (a.includes('LOGIN')) return 'fa-arrow-right-to-bracket';
    return 'fa-bolt';
  }

  getResourceIcon(resource?: string): string {
    const r = (resource || '').toUpperCase();
    if (r === 'PROPERTY') return 'fa-hotel';
    if (r === 'AGENT' || r === 'USER') return 'fa-users';
    if (r === 'SETTLEMENT' || r === 'FINANCE') return 'fa-file-invoice-dollar';
    if (r === 'ROOM_PRICE' || r === 'PRICING') return 'fa-tags';
    if (r === 'AUTH') return 'fa-key';
    return 'fa-cube';
  }

  getInitials(name?: string): string {
    if (!name) return 'A';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
}
