import { Component, Input, Output, EventEmitter, WritableSignal, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AgentStaffMember, AgentRoleConfig, ModulePermissionConfig, ModuleApiAction } from '../../../shared/models/dashboard.models';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';

@Component({
  selector: 'app-host-staff',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  styleUrl: '../agent-portal.css',
  styles: [`
    :host {
      display: block;
    }
    .btn-primary,
    .btn-primary * {
      color: #ffffff !important;
    }
    .staff-subtab-btn.btn-primary,
    .staff-subtab-btn.btn-primary * {
      color: #ffffff !important;
    }
    :host-context(.light-mode) .staff-subtab-btn.btn-dark,
    :host-context(.light-mode) .staff-subtab-btn.btn-dark *,
    :host-context(body.theme-light) .staff-subtab-btn.btn-dark,
    :host-context(body.theme-light) .staff-subtab-btn.btn-dark * {
      background-color: transparent !important;
      border-color: transparent !important;
      color: #334155 !important;
    }
    :host-context(.light-mode) .staff-subtab-btn.btn-dark:hover,
    :host-context(.light-mode) .staff-subtab-btn.btn-dark:hover *,
    :host-context(body.theme-light) .staff-subtab-btn.btn-dark:hover,
    :host-context(body.theme-light) .staff-subtab-btn.btn-dark:hover * {
      background-color: #ffffff !important;
      color: #0f172a !important;
    }
    :host-context(.light-mode) .role-header-shield-icon,
    :host-context(body.theme-light) .role-header-shield-icon {
      background-color: #eef2ff !important;
      border-color: #c7d2fe !important;
      color: #4f46e5 !important;
    }
    :host-context(.light-mode) .role-header-shield-icon i,
    :host-context(body.theme-light) .role-header-shield-icon i {
      color: #4f46e5 !important;
    }

    /* Staff Table Minimal Tokens (Matches Lịch Sử Gọi Món & Dịch Vụ in Light & Dark) */
    .staff-avatar-badge {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: rgba(99, 102, 241, 0.16);
      border: 1px solid rgba(129, 140, 248, 0.35);
      color: #a5b4fc;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.76rem;
      font-weight: 700;
      flex-shrink: 0;
    }
    :host-context(.light-mode) .staff-avatar-badge,
    :host-context(body.theme-light) .staff-avatar-badge {
      background: #eef2ff;
      border-color: #c7d2fe;
      color: #4f46e5;
    }

    .staff-name-text {
      font-weight: 700;
      color: #f8fafc;
      font-size: 0.85rem;
      line-height: 1.3;
    }
    :host-context(.light-mode) .staff-name-text,
    :host-context(body.theme-light) .staff-name-text {
      color: #0f172a;
    }

    .staff-contact-main {
      color: #e2e8f0;
      font-size: 0.78rem;
    }
    :host-context(.light-mode) .staff-contact-main,
    :host-context(body.theme-light) .staff-contact-main {
      color: #1e293b;
    }

    .staff-pill-muted {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 600;
      background: rgba(148, 163, 184, 0.12);
      border: 1px solid rgba(148, 163, 184, 0.24);
      color: #cbd5e1;
    }
    :host-context(.light-mode) .staff-pill-muted,
    :host-context(body.theme-light) .staff-pill-muted {
      background: #f1f5f9;
      border-color: #cbd5e1;
      color: #334155;
    }

    .staff-pill-role {
      display: inline-flex;
      align-items: center;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 700;
      background: rgba(99, 102, 241, 0.15);
      border: 1px solid rgba(129, 140, 248, 0.34);
      color: #a5b4fc;
    }
    :host-context(.light-mode) .staff-pill-role,
    :host-context(body.theme-light) .staff-pill-role {
      background: #eef2ff;
      border-color: #c7d2fe;
      color: #4338ca;
    }

    .staff-status-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 600;
      background: rgba(148, 163, 184, 0.14);
      border: 1px solid rgba(148, 163, 184, 0.25);
      color: #94a3b8;
    }
    .staff-status-pill.is-active {
      background: rgba(99, 102, 241, 0.16);
      border-color: rgba(129, 140, 248, 0.35);
      color: #a5b4fc;
    }
    :host-context(.light-mode) .staff-status-pill,
    :host-context(body.theme-light) .staff-status-pill {
      background: #f1f5f9;
      border-color: #cbd5e1;
      color: #64748b;
    }
    :host-context(.light-mode) .staff-status-pill.is-active,
    :host-context(body.theme-light) .staff-status-pill.is-active {
      background: #eef2ff;
      border-color: #c7d2fe;
      color: #4f46e5;
    }
    .staff-status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }

    .staff-act-btn {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      border: 1px solid rgba(148, 163, 184, 0.26);
      background: transparent;
      color: #94a3b8;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.75rem;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .staff-act-btn:hover {
      border-color: #6366f1;
      color: #818cf8;
      background: rgba(99, 102, 241, 0.12);
    }
    .staff-act-btn.act-danger:hover {
      border-color: rgba(248, 113, 113, 0.45);
      color: #f87171;
      background: rgba(239, 68, 68, 0.12);
    }
    :host-context(.light-mode) .staff-act-btn,
    :host-context(body.theme-light) .staff-act-btn {
      border-color: #cbd5e1;
      color: #475569;
    }
    :host-context(.light-mode) .staff-act-btn:hover,
    :host-context(body.theme-light) .staff-act-btn:hover {
      border-color: #4f46e5;
      color: #4f46e5;
      background: #eef2ff;
    }
    :host-context(.light-mode) .staff-act-btn.act-danger:hover,
    :host-context(body.theme-light) .staff-act-btn.act-danger:hover {
      border-color: #fecaca;
      color: #dc2626;
      background: #fef2f2;
    }
    .staff-quota-chip {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 600;
      border: 1px solid rgba(148, 163, 184, 0.28);
      background: rgba(15, 23, 42, 0.5);
      color: #cbd5e1;
      cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease;
    }
    .staff-quota-chip:hover {
      border-color: rgba(129, 140, 248, 0.55);
      background: rgba(99, 102, 241, 0.14);
      color: #ffffff;
    }
    .staff-quota-chip.is-limit {
      border-color: rgba(248, 113, 113, 0.5);
      background: rgba(239, 68, 68, 0.14);
      color: #fca5a5;
    }
    .staff-quota-upgrade {
      color: #818cf8;
      font-weight: 700;
    }
    :host-context(.light-mode) .staff-quota-chip,
    :host-context(body.theme-light) .staff-quota-chip {
      background: #f8fafc;
      border-color: #cbd5e1;
      color: #334155;
    }
    :host-context(.light-mode) .staff-quota-chip:hover,
    :host-context(body.theme-light) .staff-quota-chip:hover {
      background: #eef2ff;
      border-color: #c7d2fe;
      color: #3730a3;
    }
    :host-context(.light-mode) .staff-quota-chip.is-limit,
    :host-context(body.theme-light) .staff-quota-chip.is-limit {
      background: #fef2f2;
      border-color: #fecaca;
      color: #b91c1c;
    }
    :host-context(.light-mode) .staff-quota-upgrade,
    :host-context(body.theme-light) .staff-quota-upgrade {
      color: #4f46e5;
    }
  `],
  template: `
    <!-- Top Sub-Navigation Tabs & Actions -->
    <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
      <div class="d-flex align-items-center gap-2 p-1 bg-dark rounded-pill border border-secondary border-opacity-25 shadow-sm">
        <button 
          class="btn btn-sm rounded-pill px-3 fw-bold micro-text transition-all staff-subtab-btn"
          [class.btn-primary]="staffManagementSubTab() === 'STAFF_LIST'"
          [class.btn-dark]="staffManagementSubTab() !== 'STAFF_LIST'"
          (click)="staffManagementSubTab.set('STAFF_LIST')"
        >
          <i class="fas fa-users me-1"></i> <span>Danh Sách Nhân Sự ({{ agentStaffList.length }})</span>
        </button>
        
        <button 
          class="btn btn-sm rounded-pill px-3 fw-bold micro-text transition-all staff-subtab-btn"
          [class.btn-primary]="staffManagementSubTab() === 'ROLE_PERMISSIONS_MATRIX'"
          [class.btn-dark]="staffManagementSubTab() !== 'ROLE_PERMISSIONS_MATRIX'"
          (click)="staffManagementSubTab.set('ROLE_PERMISSIONS_MATRIX')"
        >
          <i class="fas fa-shield-halved me-1"></i> <span>Ma Trận Phân Quyền Vai Trò ({{ agentRoleConfigs.length }})</span>
        </button>
      </div>

      <div class="d-flex align-items-center gap-2 flex-wrap">
        <button *ngIf="staffManagementSubTab() === 'STAFF_LIST' && subscriptionQuota"
                type="button"
                class="staff-quota-chip"
                [class.is-limit]="agentStaffList.length >= subscriptionQuota.maxStaff"
                (click)="onOpenQuotaModal.emit()"
                title="Xem hạn mức nhân sự gói thuê bao & nâng cấp">
          <i class="fas fa-layer-group"></i>
          <span>Gói {{ subscriptionQuota.planName }}: <strong>{{ agentStaffList.length }}/{{ subscriptionQuota.maxStaff }}</strong> nhân sự</span>
          <span class="staff-quota-upgrade">Nâng cấp</span>
        </button>

        <button *ngIf="staffManagementSubTab() === 'STAFF_LIST'" class="btn btn-primary btn-sm rounded-pill fw-bold px-3 micro-text text-white shadow-sm" (click)="onOpenAddStaff.emit()">
          <i class="fas fa-plus me-1"></i> + Thêm Nhân Viên Mới
        </button>

        <button *ngIf="staffManagementSubTab() === 'ROLE_PERMISSIONS_MATRIX'" class="btn btn-outline-primary btn-sm rounded-pill fw-bold px-3 micro-text shadow-sm" (click)="onOpenAddCustomRole.emit()">
          <i class="fas fa-plus me-1"></i> + Tạo Vai Trò Mới
        </button>

        <button *ngIf="staffManagementSubTab() === 'ROLE_PERMISSIONS_MATRIX'" class="btn btn-outline-secondary btn-sm rounded-pill fw-bold px-3 micro-text shadow-sm" (click)="onResetRolePermissions.emit()" title="Khôi phục quyền mặc định hệ thống">
          <i class="fas fa-rotate-left me-1"></i> Khôi Phục Mặc Định
        </button>
      </div>
    </div>

    <!-- SUB-TAB 1: DANH SÁCH NHÂN SỰ CƠ SỞ -->
    <ng-container *ngIf="staffManagementSubTab() === 'STAFF_LIST'">
      <!-- Top Staff KPIs -->
      <div class="row g-3 mb-3">
        <div class="col-12 col-sm-6 col-xl-3">
          <div class="kpi-card-glass">
            <div class="kpi-icon-glow"><i class="fas fa-users"></i></div>
            <div>
              <div class="text-secondary micro-text fw-bold">TỔNG NHÂN VIÊN</div>
              <div class="kpi-value-text text-white">{{ agentStaffList.length }} nhân sự</div>
              <div class="text-secondary micro-text mt-1">Đội ngũ cơ sở</div>
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div class="kpi-card-glass">
            <div class="kpi-icon-glow"><i class="fas fa-bell-concierge"></i></div>
            <div>
              <div class="text-secondary micro-text fw-bold">LỄ TÂN & ĐẶT PHÒNG</div>
              <div class="kpi-value-text text-white">Lễ Tân</div>
              <div class="text-secondary micro-text mt-1">Trực tiếp Check-in/out</div>
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div class="kpi-card-glass">
            <div class="kpi-icon-glow"><i class="fas fa-building"></i></div>
            <div>
              <div class="text-secondary micro-text fw-bold">QUẢN LÝ CHI NHÁNH</div>
              <div class="kpi-value-text text-white">Quản Lý</div>
              <div class="text-secondary micro-text mt-1">Phạm vi cơ sở phân công</div>
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div class="kpi-card-glass">
            <div class="kpi-icon-glow"><i class="fas fa-calculator"></i></div>
            <div>
              <div class="text-secondary micro-text fw-bold">KẾ TOÁN & TÀI CHÍNH</div>
              <div class="kpi-value-text text-white">Kế Toán</div>
              <div class="text-secondary micro-text mt-1">Sổ thu chi & hóa đơn</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Staff Management Control Card (Synced with Lịch Sử Gọi Món & Dịch Vụ table design) -->
      <div class="modern-card border border-secondary border-opacity-25 shadow-lg rounded-4 p-4">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
          <div>
            <h5 class="card-title-text mb-0">
              <i class="fas fa-users text-primary me-2"></i>Danh Bạ Nhân Sự: {{ currentAgentPropertyName }}
            </h5>
            <div class="text-secondary micro-text">Quản lý danh sách tài khoản và phân quyền vai trò nhân viên trực thuộc cơ sở</div>
          </div>

          <button class="btn btn-primary btn-sm fw-bold rounded-pill px-3 micro-text shadow-sm" (click)="onOpenAddStaff.emit()">
            <i class="fas fa-plus me-1"></i> Thêm Nhân Viên Mới
          </button>
        </div>

        <div class="table-responsive">
          <table class="table table-modern align-middle">
            <thead>
              <tr>
                <th>Họ Tên &amp; Tên Đăng Nhập</th>
                <th>Thông Tin Liên Hệ</th>
                <th class="text-center">Vai Trò Phân Công</th>
                <th>Phạm Vi Cơ Sở</th>
                <th class="text-center">Trạng Thái</th>
                <th class="text-center">Ngày Tham Gia</th>
                <th class="text-end">Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngIf="agentStaffList.length === 0">
                <td colspan="7" class="text-center py-5 text-secondary micro-text">
                  <i class="fas fa-users fa-2x text-muted mb-2 d-block opacity-50"></i>
                  Chưa có nhân viên nào trong danh sách. Bấm <strong>"+ Thêm Nhân Viên Mới"</strong> để tạo tài khoản phân quyền.
                </td>
              </tr>
              <tr *ngFor="let staff of paginatedStaff()">
                <td>
                  <div class="d-flex align-items-center gap-2">
                    <div class="staff-avatar-badge">
                      {{ staff.username.substring(0, 2).toUpperCase() }}
                    </div>
                    <div>
                      <div class="staff-name-text">{{ staff.fullName }}</div>
                      <div class="text-secondary micro-text font-monospace">
                        &#64;{{ staff.username }}
                        <span *ngIf="staff.userUid" class="ms-1 opacity-75" title="Mã User ID 10 chữ số cố định">· ID {{ staff.userUid }}</span>
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  <div class="staff-contact-main"><i class="fas fa-envelope text-secondary me-1"></i>{{ staff.email }}</div>
                  <div class="text-secondary micro-text font-monospace"><i class="fas fa-phone text-secondary me-1"></i>{{ staff.phone }}</div>
                </td>
                <td class="text-center">
                  <span class="staff-pill-role">{{ staff.role }}</span>
                </td>
                <td>
                  <span class="staff-pill-muted">
                    <i class="fas fa-map-pin"></i>
                    <span>{{ staff.assignedPropertyNames }}</span>
                  </span>
                </td>
                <td class="text-center">
                  <span class="staff-status-pill" [class.is-active]="staff.status === 'ACTIVE'">
                    <span class="staff-status-dot"></span>
                    <span>{{ staff.status === 'ACTIVE' ? 'Hoạt động' : 'Tạm khóa' }}</span>
                  </span>
                </td>
                <td class="text-center text-secondary micro-text font-monospace">
                  {{ staff.joinedDate }}
                </td>
                <td class="text-end">
                  <div class="d-inline-flex align-items-center justify-content-end gap-1">
                    <button
                      type="button"
                      class="staff-act-btn"
                      (click)="onEditStaff.emit(staff)"
                      title="Chỉnh sửa thông tin nhân viên"
                    >
                      <i class="fas fa-pen-to-square"></i>
                    </button>
                    <button
                      type="button"
                      class="staff-act-btn"
                      (click)="onToggleStaffStatus.emit(staff)"
                      [title]="staff.status === 'ACTIVE' ? 'Khóa tài khoản nhân viên' : 'Mở khóa tài khoản nhân viên'"
                    >
                      <i class="fas" [class.fa-lock]="staff.status === 'ACTIVE'" [class.fa-unlock]="staff.status === 'INACTIVE'"></i>
                    </button>
                    <button
                      type="button"
                      class="staff-act-btn act-danger"
                      (click)="onDeleteStaff.emit(staff)"
                      title="Ẩn / khóa tài khoản nhân viên (soft-delete)"
                    >
                      <i class="fas fa-trash-alt"></i>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <app-table-pagination
            [totalItems]="agentStaffList.length"
            [pageIndex]="staffPageIndex()"
            [pageSize]="staffPageSize()"
            itemLabel="nhân sự"
            (pageIndexChange)="staffPageIndex.set($event)"
            (pageSizeChange)="staffPageSize.set($event)">
          </app-table-pagination>
        </div>
      </div>
    </ng-container>

    <!-- SUB-TAB 2: MA TRẬN PHÂN QUYỀN VAI TRÒ & MODULE CƠ SỞ -->
    <ng-container *ngIf="staffManagementSubTab() === 'ROLE_PERMISSIONS_MATRIX'">
      
      <!-- Modern Enterprise Role Selector Cards Container -->
      <div class="modern-card mb-4 p-4 border border-secondary border-opacity-15 shadow-sm">
        
        <!-- Header Bar -->
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-4 pb-3 border-bottom border-secondary border-opacity-15">
          <div class="d-flex align-items-center gap-3">
            <div class="rounded-3 d-flex align-items-center justify-content-center shadow-sm bg-dark border border-secondary border-opacity-25 text-white role-header-shield-icon"
                 style="width: 44px; height: 44px; font-size: 1.2rem;">
              <i class="fas fa-shield-halved"></i>
            </div>
            <div>
              <div class="d-flex align-items-center gap-2">
                <h5 class="fw-bold text-white mb-0" style="letter-spacing: -0.01em;">CHỌN VAI TRÒ (ROLE) CẦN THIẾT LẬP</h5>
                <span class="badge bg-dark text-secondary border border-secondary border-opacity-30 rounded-pill px-2-5 py-0-5 micro-text fw-bold">
                  {{ agentRoleConfigs.length }} VAI TRÒ
                </span>
              </div>
              <div class="text-secondary micro-text mt-1">
                Lựa chọn vai trò nhân sự để tùy biến quyền truy cập các module và phạm vi dữ liệu vận hành
              </div>
            </div>
          </div>

          <!-- Active Role Indicator Pill -->
          <div *ngIf="getSelectedRoleConfig() as cur" 
               class="d-flex align-items-center gap-2 px-3 py-1-5 rounded-pill shadow-sm bg-dark border border-primary">
            <div class="rounded-circle d-flex align-items-center justify-content-center text-white micro-text fw-bold bg-primary"
                 style="width: 22px; height: 22px; font-size: 0.7rem;">
              <i class="fas {{ cur.icon }}"></i>
            </div>
            <span class="micro-text text-secondary">Đang chọn:</span>
            <strong class="micro-text fw-bold text-white">{{ cur.name }}</strong>
          </div>
        </div>

        <!-- Role Selection Cards Grid -->
        <div class="row g-3">
          <div class="col-6 col-sm-4 col-md-4 col-lg-2" *ngFor="let role of agentRoleConfigs">
            <div 
              class="role-select-card h-100 border border-secondary border-opacity-25"
              [class.active-role]="selectedEditingRoleCode() === role.code"
              (click)="selectedEditingRoleCode.set(role.code)"
            >
              <!-- Card Top: Icon & Selected / Custom Badge -->
              <div class="d-flex align-items-center justify-content-between mb-2">
                <div class="role-icon-box shadow-sm bg-dark border border-secondary border-opacity-25 text-white">
                  <i class="fas {{ role.icon }}"></i>
                </div>

                <div *ngIf="selectedEditingRoleCode() === role.code" 
                     class="active-check-badge text-white bg-primary">
                  <i class="fas fa-check"></i>
                </div>
                <span *ngIf="selectedEditingRoleCode() !== role.code && role.isCustom" 
                      class="badge bg-dark text-secondary border border-secondary border-opacity-30 rounded-pill micro-text" style="font-size: 0.65rem;">
                  Tùy biến
                </span>
              </div>

              <!-- Card Middle: Name & Scope -->
              <div class="mb-2">
                <div class="fw-bold text-white text-truncate role-card-name" [title]="role.name" style="font-size: 0.875rem;">
                  {{ role.name }}
                </div>
                <div class="text-secondary micro-text text-truncate mt-0-5" style="font-size: 0.7rem;">
                  {{ getDataScopeLabel(role.dataScope) }}
                </div>
              </div>

              <!-- Card Bottom: Module Coverage Progress -->
              <div>
                <div class="d-flex align-items-center justify-content-between micro-text mb-1" style="font-size: 0.68rem;">
                  <span class="text-secondary">Module</span>
                  <span class="fw-bold text-white">
                    {{ role.allowedModules.length }}/{{ allAgentModules.length }}
                  </span>
                </div>
                <div class="progress rounded-pill" style="height: 4px; background: rgba(148, 163, 184, 0.15);">
                  <div class="progress-bar rounded-pill bg-primary" 
                       [style.width.%]="(role.allowedModules.length / allAgentModules.length) * 100">
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>

      </div>

      <!-- Role Permissions Editor Detail Card -->
      <div class="modern-card mb-4 p-4 shadow-sm" *ngIf="getSelectedRoleConfig() as curRole">
        
        <!-- Role Header Bar with Action Buttons & Data Scope Selector -->
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4 pb-3 border-bottom border-secondary border-opacity-15">
          <div class="d-flex align-items-center gap-3">
            <div class="rounded-3 d-flex align-items-center justify-content-center fw-bold shadow-sm bg-dark border border-secondary border-opacity-25 text-white" 
                 style="width: 44px; height: 44px; font-size: 1.15rem;">
              <i class="fas {{ curRole.icon }}"></i>
            </div>
            <div>
              <div class="d-flex align-items-center gap-2 flex-wrap">
                <h5 class="fw-bold text-white mb-0">{{ curRole.name }}</h5>
                
                <!-- Data Scope Switcher Segmented Pills -->
                <div class="d-flex align-items-center gap-1 p-1 bg-dark rounded-pill border border-secondary border-opacity-25 ms-1">
                  <button 
                    type="button" 
                    class="btn btn-sm rounded-pill micro-text fw-bold py-1 px-2-5 transition-all"
                    [class.btn-primary]="curRole.dataScope === 'ALL_PROPERTIES'"
                    [class.text-white]="curRole.dataScope === 'ALL_PROPERTIES'"
                    [class.text-secondary]="curRole.dataScope !== 'ALL_PROPERTIES'"
                    [disabled]="curRole.code === 'AGENT_ADMIN'"
                    (click)="onSetRoleDataScope.emit({ roleCode: curRole.code, scope: 'ALL_PROPERTIES' })"
                  >
                    Toàn chuỗi
                  </button>
                  <button 
                    type="button" 
                    class="btn btn-sm rounded-pill micro-text fw-bold py-1 px-2-5 transition-all"
                    [class.btn-primary]="curRole.dataScope === 'ASSIGNED_PROPERTY'"
                    [class.text-white]="curRole.dataScope === 'ASSIGNED_PROPERTY'"
                    [class.text-secondary]="curRole.dataScope !== 'ASSIGNED_PROPERTY'"
                    [disabled]="curRole.code === 'AGENT_ADMIN'"
                    (click)="onSetRoleDataScope.emit({ roleCode: curRole.code, scope: 'ASSIGNED_PROPERTY' })"
                  >
                    Cơ sở phân công
                  </button>
                  <button 
                    type="button" 
                    class="btn btn-sm rounded-pill micro-text fw-bold py-1 px-2-5 transition-all"
                    [class.btn-primary]="curRole.dataScope === 'PERSONAL_RECORDS'"
                    [class.text-white]="curRole.dataScope === 'PERSONAL_RECORDS'"
                    [class.text-secondary]="curRole.dataScope !== 'PERSONAL_RECORDS'"
                    [disabled]="curRole.code === 'AGENT_ADMIN'"
                    (click)="onSetRoleDataScope.emit({ roleCode: curRole.code, scope: 'PERSONAL_RECORDS' })"
                  >
                    Cá nhân tạo
                  </button>
                </div>

                <span *ngIf="curRole.isCustom" class="badge bg-dark text-secondary border border-secondary border-opacity-30 rounded-pill micro-text fw-bold">Tùy biến</span>
              </div>
              <div class="text-secondary micro-text mt-1">{{ curRole.description }}</div>
            </div>
          </div>

          <!-- Quick Permissions Toolbar -->
          <div class="d-flex align-items-center gap-2 flex-wrap">
            <button 
              *ngIf="curRole.code !== 'AGENT_ADMIN'"
              class="btn btn-outline-primary btn-sm rounded-pill fw-bold px-3 micro-text" 
              (click)="onGrantAllModules.emit(curRole.code)"
            >
              <i class="fas fa-check-double me-1"></i> Cấp Tất Cả ({{ allAgentModules.length }})
            </button>

            <button 
              *ngIf="curRole.code !== 'AGENT_ADMIN'"
              class="btn btn-outline-secondary btn-sm rounded-pill fw-bold px-3 micro-text" 
              (click)="onClearAllModules.emit(curRole.code)"
            >
              <i class="fas fa-ban me-1"></i> Thu Hồi Về Cơ Bản
            </button>

            <button 
              *ngIf="curRole.isCustom"
              class="btn btn-outline-secondary btn-sm rounded-pill fw-bold px-3 micro-text" 
              (click)="onDeleteCustomRole.emit(curRole.code)"
            >
              <i class="fas fa-trash-alt me-1"></i> Xóa Vai Trò
            </button>

            <button class="btn btn-primary btn-sm rounded-pill fw-bold px-4 micro-text text-white shadow-sm" (click)="onSaveRoleConfigs.emit()">
              <i class="fas fa-save me-1"></i> Lưu Cấu Hình
            </button>
          </div>
        </div>

        <!-- Modules Permissions Grid -->
        <div class="row g-3">
          <div class="col-12 col-md-6 col-xl-4" *ngFor="let mod of allAgentModules">
            <div class="rbac-module-card h-100 d-flex flex-column justify-content-between border border-secondary border-opacity-20 rounded-3 p-3"
                 [class.module-granted]="isModuleAllowedForRole(curRole.code, mod.code)"
                 [class.opacity-50]="curRole.code === 'AGENT_ADMIN' ? false : !isModuleAllowedForRole(curRole.code, mod.code)">
              
              <div>
                <!-- Module Card Header -->
                <div class="d-flex align-items-center justify-content-between mb-2">
                  <div class="d-flex align-items-center gap-2-5">
                    <div class="rbac-module-icon-box shadow-sm bg-dark border border-secondary border-opacity-25 text-white">
                      <i class="fas {{ mod.icon }}"></i>
                    </div>
                    <div>
                      <div class="fw-bold text-white micro-text" style="font-size: 0.88rem;">{{ mod.name }}</div>
                      <span class="badge bg-dark text-secondary border border-secondary border-opacity-20 micro-text rounded-pill" style="font-size: 0.65rem;">{{ mod.category }}</span>
                    </div>
                  </div>

                  <div class="form-check form-switch m-0">
                    <input class="form-check-input cursor-pointer" type="checkbox" style="transform: scale(1.15);"
                           [checked]="isModuleAllowedForRole(curRole.code, mod.code)"
                           [disabled]="curRole.code === 'AGENT_ADMIN'"
                           (click)="$event.stopPropagation(); onToggleModuleForRole.emit({ roleCode: curRole.code, moduleCode: mod.code })">
                  </div>
                </div>

                <div class="text-secondary micro-text mb-3" style="font-size: 0.76rem; line-height: 1.45;">{{ mod.description }}</div>
              </div>
              
              <!-- Action Details Popup Trigger Button -->
              <div class="d-flex align-items-center justify-content-between pt-2-5 border-top border-secondary border-opacity-15 micro-text mt-2">
                <button 
                  type="button" 
                  class="btn btn-sm btn-outline-primary rounded-pill py-1 px-3 fw-semibold shadow-sm"
                  style="font-size: 0.7rem;"
                  (click)="onOpenActionPopup.emit({ module: mod, role: curRole })"
                  title="Xem chi tiết các quyền thao tác hành động con"
                >
                  <i class="fas fa-sliders me-1" style="font-size: 0.68rem;"></i>
                  Chi tiết ({{ getModuleActions(mod.code).length }})
                </button>

                <span class="fw-bold micro-text d-flex align-items-center gap-1" 
                      [class.text-white]="isModuleAllowedForRole(curRole.code, mod.code)" 
                      [class.text-secondary]="!isModuleAllowedForRole(curRole.code, mod.code)">
                  <i class="fas" [class.fa-circle-check]="isModuleAllowedForRole(curRole.code, mod.code)" [class.fa-lock]="!isModuleAllowedForRole(curRole.code, mod.code)"></i>
                  {{ isModuleAllowedForRole(curRole.code, mod.code) ? 'ĐÃ CẤP QUYỀN' : 'BỊ KHÓA' }}
                </span>
              </div>

            </div>
          </div>
        </div>

      </div>

      <!-- OVERVIEW MATRIX TABLE (Synced with table-modern standard) -->
      <div class="modern-card border border-secondary border-opacity-25 shadow-lg rounded-4 p-4">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
          <div>
            <h5 class="card-title-text mb-0">
              <i class="fas fa-table-cells text-primary me-2"></i>Bảng Tổng Hợp Ma Trận Phân Quyền Toàn Bộ Vai Trò
            </h5>
            <div class="text-secondary micro-text">Tổng quan so sánh quyền hạn các module hệ thống giữa tất cả các vị trí nhân sự</div>
          </div>

          <span class="staff-pill-muted">
            {{ allAgentModules.length }} Phân hệ × {{ agentRoleConfigs.length }} Vai trò
          </span>
        </div>

        <div class="table-responsive">
          <table class="table table-modern align-middle">
            <thead>
              <tr>
                <th style="min-width: 240px;">Danh Mục &amp; Phân Hệ Module</th>
                <th *ngFor="let r of agentRoleConfigs" class="text-center" style="min-width: 105px;">
                  <div class="role-header-icon-box staff-avatar-badge mx-auto"
                       [title]="r.name + ' (' + getDataScopeLabel(r.dataScope) + ')' + (r.description ? ': ' + r.description : '')">
                    <i class="fas {{ r.icon }}"></i>

                    <!-- Floating Tooltip on Hover -->
                    <div class="role-floating-tooltip shadow-lg bg-dark border border-secondary border-opacity-25">
                      <div class="fw-bold text-white mb-1 d-flex align-items-center gap-1-5">
                        <i class="fas {{ r.icon }} text-white"></i>
                        <span>{{ r.name }}</span>
                      </div>
                      <div class="text-secondary micro-text font-normal mb-1">{{ r.description }}</div>
                      <div class="pt-1 border-top border-secondary border-opacity-25 micro-text d-flex justify-content-between align-items-center">
                        <span class="text-secondary">Phạm vi:</span>
                        <strong class="text-white">{{ getDataScopeLabel(r.dataScope) }}</strong>
                      </div>
                    </div>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let mod of paginatedModules(); let idx = index">
                <td>
                  <div class="d-flex align-items-center gap-2">
                    <div class="staff-avatar-badge" style="border-radius: 9px;">
                      <i class="fas {{ mod.icon }}"></i>
                    </div>
                    <div>
                      <div class="staff-name-text">{{ mod.name }}</div>
                      <span class="staff-pill-muted mt-0-5" style="font-size: 0.66rem; padding: 1px 7px;">{{ mod.category }}</span>
                    </div>
                  </div>
                </td>
                <td *ngFor="let r of agentRoleConfigs" class="text-center">
                  <div class="form-check form-switch d-inline-flex align-items-center justify-content-center m-0">
                    <input 
                      class="form-check-input cursor-pointer" 
                      type="checkbox" 
                      style="transform: scale(1.15);"
                      [checked]="isModuleAllowedForRole(r.code, mod.code)"
                      [disabled]="r.code === 'AGENT_ADMIN'"
                      (click)="onToggleModuleForRole.emit({ roleCode: r.code, moduleCode: mod.code })"
                      [title]="isModuleAllowedForRole(r.code, mod.code) ? 'Đang bật' : 'Đang tắt'"
                    >
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <app-table-pagination
            [totalItems]="allAgentModules.length"
            [pageIndex]="matrixPageIndex()"
            [pageSize]="matrixPageSize()"
            itemLabel="phân hệ"
            (pageIndexChange)="matrixPageIndex.set($event)"
            (pageSizeChange)="matrixPageSize.set($event)">
          </app-table-pagination>
        </div>
      </div>

    </ng-container>
  `
})
export class HostStaffComponent {
  @Input() hasPermission!: (actionCode: string) => boolean;
  @Input() agentStaffList: AgentStaffMember[] = [];
  @Input() agentRoleConfigs: AgentRoleConfig[] = [];
  @Input() allAgentModules: ModulePermissionConfig[] = [];
  @Input() currentAgentPropertyName: string = '';

  @Input() staffManagementSubTab!: WritableSignal<'STAFF_LIST' | 'ROLE_PERMISSIONS_MATRIX'>;
  @Input() selectedEditingRoleCode!: WritableSignal<string>;

  @Input() getSelectedRoleConfig: () => AgentRoleConfig | undefined = () => undefined;
  @Input() isModuleAllowedForRole: (roleCode: string, moduleCode: string) => boolean = () => false;
  @Input() isActionAllowedForRole: (roleCode: string, actionCode: string) => boolean = () => false;
  @Input() getModuleActions: (moduleCode: string) => ModuleApiAction[] = () => [];
  @Input() subscriptionQuota?: { planName: string; maxRooms: number; maxStaff: number; roomsUsed: number; staffUsed: number };

  @Output() onOpenQuotaModal = new EventEmitter<void>();
  @Output() onOpenAddStaff = new EventEmitter<void>();
  @Output() onEditStaff = new EventEmitter<AgentStaffMember>();
  @Output() onOpenAddCustomRole = new EventEmitter<void>();
  @Output() onResetRolePermissions = new EventEmitter<void>();
  @Output() onToggleStaffStatus = new EventEmitter<AgentStaffMember>();
  @Output() onDeleteStaff = new EventEmitter<AgentStaffMember>();
  @Output() onGrantAllModules = new EventEmitter<string>();
  @Output() onClearAllModules = new EventEmitter<string>();
  @Output() onDeleteCustomRole = new EventEmitter<string>();
  @Output() onSaveRoleConfigs = new EventEmitter<void>();
  @Output() onSetRoleDataScope = new EventEmitter<{ roleCode: string, scope: 'ALL_PROPERTIES' | 'ASSIGNED_PROPERTY' | 'PERSONAL_RECORDS' }>();
  @Output() onToggleModuleForRole = new EventEmitter<{ roleCode: string, moduleCode: string }>();
  @Output() onToggleActionForRole = new EventEmitter<{ roleCode: string, actionCode: string }>();
  @Output() onOpenActionPopup = new EventEmitter<{ module: ModulePermissionConfig, role?: AgentRoleConfig }>();

  staffPageIndex = signal<number>(0);
  staffPageSize = signal<number>(10);
  matrixPageIndex = signal<number>(0);
  matrixPageSize = signal<number>(20);

  paginatedStaff(): AgentStaffMember[] {
    const sorted = [...(this.agentStaffList || [])].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
    return slicePage(sorted, this.staffPageIndex(), this.staffPageSize());
  }

  paginatedModules(): ModulePermissionConfig[] {
    return slicePage(this.allAgentModules, this.matrixPageIndex(), this.matrixPageSize());
  }

  getDataScopeLabel(scope?: string): string {
    switch (scope) {
      case 'ALL_PROPERTIES':
        return '🌐 Toàn chuỗi';
      case 'ASSIGNED_PROPERTY':
        return '🏢 Cơ sở';
      case 'PERSONAL_RECORDS':
        return '👤 Cá nhân';
      default:
        return '🏢 Cơ sở';
    }
  }
}
