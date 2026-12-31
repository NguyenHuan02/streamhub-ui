import { Component, Input, Output, EventEmitter, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserAccountRecord } from '../../../shared/models/dashboard.models';
import { VipLoyaltyService, VipPassOrder, VipTierCode } from '../../../core/services/vip-loyalty.service';
import { ToastService } from '../../../core/services/toast.service';
import { TablePaginationComponent } from '../../../shared/components/table-pagination.component';

@Component({
  selector: 'app-admin-accounts',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  styleUrl: '../admin-portal.css',
  template: `
    <!-- Top Account KPIs -->
    <div class="row g-3 mb-4">
      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer" 
          [class.kpi-active-pill]="viewMode() === 'ALL'"
          (click)="setViewMode('ALL')"
        >
          <div class="kpi-icon-minimal"><i class="fas fa-users"></i></div>
          <div>
            <div class="kpi-label-text">Tổng tài khoản</div>
            <div class="kpi-value-text mt-1">{{ totalCount() }}</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer" 
          [class.kpi-active-pill]="viewMode() === 'ADMIN'"
          (click)="setViewMode('ADMIN')"
        >
          <div class="kpi-icon-minimal"><i class="fas fa-shield-halved"></i></div>
          <div>
            <div class="kpi-label-text">Quản trị viên sàn</div>
            <div class="kpi-value-text mt-1">{{ adminCount() }}</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer" 
          [class.kpi-active-pill]="viewMode() === 'AGENT'"
          (click)="setViewMode('AGENT')"
        >
          <div class="kpi-icon-minimal"><i class="fas fa-hotel"></i></div>
          <div>
            <div class="kpi-label-text">Đối tác Host & Staff</div>
            <div class="kpi-value-text mt-1">{{ agentCount() }}</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer" 
          [class.kpi-active-pill]="viewMode() === 'USER'"
          (click)="setViewMode('USER')"
        >
          <div class="kpi-icon-minimal"><i class="fas fa-user"></i></div>
          <div>
            <div class="kpi-label-text">Khách hàng (User)</div>
            <div class="kpi-value-text mt-1">{{ userCount() }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Main Account Management Control Card -->
    <div class="modern-card mb-4 p-3 accounts-control-card">
      
      <!-- Toolbar Header: Category Tabs + Action Buttons -->
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3 pb-3 border-bottom accounts-toolbar-divider">
        
        <!-- Category Segmented Control Pills -->
        <div class="view-mode-segmented-pills">
          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="viewMode() === 'ALL'"
            (click)="setViewMode('ALL')"
          >
            <i class="fas fa-layer-group"></i>
            <span>Tất cả</span>
            <span class="seg-count-badge">{{ totalCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="viewMode() === 'ADMIN'"
            (click)="setViewMode('ADMIN')"
          >
            <i class="fas fa-shield-halved"></i>
            <span>Quản trị sàn</span>
            <span class="seg-count-badge">{{ adminCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="viewMode() === 'AGENT'"
            (click)="setViewMode('AGENT')"
          >
            <i class="fas fa-hotel"></i>
            <span>Đối tác Host</span>
            <span class="seg-count-badge">{{ agentCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="viewMode() === 'USER'"
            (click)="setViewMode('USER')"
          >
            <i class="fas fa-users"></i>
            <span>Khách hàng</span>
            <span class="seg-count-badge">{{ userCount() }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="viewMode() === 'VIP_ORDERS'"
            (click)="setViewMode('VIP_ORDERS')"
          >
            <i class="fas fa-crown"></i>
            <span>Duyệt đơn VIP Pass</span>
            <span class="seg-count-badge">{{ vipWaitingCount() }}</span>
          </button>
        </div>

        <!-- Global Action Buttons -->
        <div class="d-flex align-items-center gap-2">
          <button class="btn btn-outline-secondary btn-sm rounded-pill px-3 micro-text fw-semibold btn-export" (click)="onExportCsv.emit()">
            <i class="fas fa-file-export me-1"></i> Xuất CSV
          </button>
          <button *ngIf="canEdit" class="btn btn-primary-minimal btn-sm rounded-pill px-3 micro-text fw-bold" (click)="onOpenCreateAccount.emit()">
            <i class="fas fa-plus me-1"></i> Tạo tài khoản mới
          </button>
        </div>
      </div>

      <!-- Search & Filters Row -->
      <div *ngIf="viewMode() !== 'VIP_ORDERS'" class="row g-2 align-items-center justify-content-between">
        <div class="col-12 col-md-5 col-lg-4">
          <div class="input-group input-group-sm modern-search-wrap">
            <span class="input-group-text search-icon-addon">
              <i class="fas fa-search"></i>
            </span>
            <input 
              type="text" 
              class="form-control account-search-input micro-text" 
              placeholder="Tìm theo Mã ID 10 số, Tên, Username, Email, SĐT, Cơ sở..." 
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
          <!-- Live Filtered Result Count -->
          <span class="micro-text text-muted me-1">
            Hiển thị <strong>{{ filteredAccounts().length }}</strong> / {{ totalCount() }} tài khoản
          </span>

          <!-- Role Filter -->
          <select 
            class="form-select form-select-sm account-filter-select micro-text" 
            style="width: auto; min-width: 175px;" 
            [ngModel]="roleFilter()" 
            (ngModelChange)="onRoleFilterChange($event)"
          >
            <option value="ALL">Tất cả vai trò</option>
            <optgroup *ngIf="viewMode() === 'ALL' || viewMode() === 'ADMIN'" label="Platform Admin">
              <option value="SUPER_ADMIN">SUPER_ADMIN (Chủ sàn)</option>
              <option value="SYSTEM_ADMIN">SYSTEM_ADMIN (Kỹ thuật)</option>
              <option value="CONTENT_ADMIN">CONTENT_ADMIN (Nội dung)</option>
              <option value="FINANCE_ADMIN">FINANCE_ADMIN (Tài chính)</option>
              <option value="BOOKING_ADMIN">BOOKING_ADMIN (Đặt phòng)</option>
              <option value="REPORT_ADMIN">REPORT_ADMIN (Báo cáo)</option>
              <option value="SUPPORT_ADMIN">SUPPORT_ADMIN (CSKH)</option>
            </optgroup>
            <optgroup *ngIf="viewMode() === 'ALL' || viewMode() === 'AGENT'" label="Đối tác Host">
              <option value="AGENT_ADMIN">AGENT_ADMIN (Chủ cơ sở)</option>
              <option value="BOOKING_STAFF">BOOKING_STAFF (Lễ tân)</option>
              <option value="PROPERTY_MANAGER">PROPERTY_MANAGER</option>
              <option value="CONTENT_STAFF">CONTENT_STAFF</option>
              <option value="FINANCE_STAFF">FINANCE_STAFF</option>
              <option value="REPORT_STAFF">REPORT_STAFF</option>
            </optgroup>
            <optgroup *ngIf="viewMode() === 'ALL' || viewMode() === 'USER'" label="Khách hàng">
              <option value="USER">USER (Khách hàng)</option>
              <option value="PENDING_AGENT">PENDING_AGENT (Chờ duyệt Host)</option>
            </optgroup>
          </select>

          <!-- Status Filter -->
          <select 
            class="form-select form-select-sm account-filter-select micro-text" 
            style="width: auto; min-width: 145px;" 
            [ngModel]="statusFilter()" 
            (ngModelChange)="onStatusFilterChange($event)"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang hoạt động</option>
            <option value="LOCKED">Đã khóa</option>
          </select>

          <!-- Reset Filter Button -->
          <button 
            *ngIf="searchQuery() || roleFilter() !== 'ALL' || statusFilter() !== 'ALL' || viewMode() !== 'ALL'"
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

    <!-- VIP Pass Approval Queue Card -->
    <div *ngIf="viewMode() === 'VIP_ORDERS'" class="modern-card border-0 p-3 shadow-lg mb-4">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div>
          <div class="fw-bold small">Danh sách đơn mua gói VIP Fast-Track Pass</div>
          <div class="text-muted micro-text">Đối soát chuyển khoản VietQR trước khi phê duyệt kích hoạt đặc quyền VIP theo kỳ hạn và cộng quà chào mừng.</div>
        </div>
        <div class="d-flex align-items-center gap-2">
          <select class="form-select form-select-sm account-filter-select micro-text" style="width: auto;"
            [ngModel]="vipOrderStatusFilter()"
            (ngModelChange)="onVipOrderFilterChange($event)">
            <option value="ALL">Tất cả trạng thái</option>
            <option value="WAITING_APPROVAL">Chờ duyệt ({{ vipWaitingCount() }})</option>
            <option value="PENDING_PAYMENT">Chờ thanh toán</option>
            <option value="APPROVED">Đã duyệt</option>
            <option value="REJECTED">Đã từ chối</option>
            <option value="CANCELLED">Đã hủy</option>
          </select>
          <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3 micro-text fw-semibold"
            [disabled]="loadingVipOrders()" (click)="loadVipPassOrders()">
            <i class="fas me-1" [ngClass]="loadingVipOrders() ? 'fa-spinner fa-spin' : 'fa-rotate'"></i> Làm mới
          </button>
        </div>
      </div>

      <div *ngIf="loadingVipOrders()" class="text-center py-4 text-muted micro-text">
        <i class="fas fa-spinner fa-spin me-2"></i>Đang tải danh sách đơn mua gói VIP...
      </div>

      <div *ngIf="!loadingVipOrders() && vipPassOrders().length === 0" class="text-center py-4 text-muted micro-text">
        Chưa có đơn mua gói VIP nào trong danh sách lọc hiện tại.
      </div>

      <div *ngIf="!loadingVipOrders() && vipPassOrders().length > 0" class="table-responsive">
        <table class="table table-modern align-middle mb-0">
          <thead>
            <tr>
              <th class="ps-3">Mã đơn</th>
              <th>Khách hàng</th>
              <th>Gói VIP</th>
              <th class="text-end">Số tiền</th>
              <th>Mã tham chiếu CK</th>
              <th class="text-center">Trạng thái</th>
              <th class="text-center">Thời gian</th>
              <th class="text-end pe-3">Phê duyệt</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let ord of vipPassOrders()">
              <td class="ps-3 font-monospace fw-bold small">{{ ord.orderCode }}</td>
              <td>
                <div class="fw-semibold small">{{ ord.fullName || ord.username }}</div>
                <div class="text-muted micro-text">&#64;{{ ord.username }}</div>
              </td>
              <td>
                <div class="fw-semibold small">{{ ord.passName }}</div>
                <div class="text-muted micro-text">Hạng {{ ord.targetTier }} · Hiệu lực {{ ord.durationMonths }} tháng<span *ngIf="ord.bonusPoints > 0"> · Quà +{{ ord.bonusPoints | number }} điểm</span></div>
              </td>
              <td class="text-end fw-bold small">{{ ord.priceVnd | number:'1.0-0' }}đ</td>
              <td class="micro-text font-monospace">{{ ord.transferReference || '—' }}</td>
              <td class="text-center">
                <span class="badge rounded-pill micro-text px-2 py-1"
                  [ngClass]="{
                    'bg-primary bg-opacity-15 text-primary': ord.status === 'WAITING_APPROVAL' || ord.status === 'APPROVED',
                    'bg-secondary bg-opacity-15 text-secondary': ord.status === 'PENDING_PAYMENT' || ord.status === 'CANCELLED',
                    'bg-danger bg-opacity-15 text-danger': ord.status === 'REJECTED'
                  }">
                  {{ getVipOrderStatusLabel(ord.status) }}
                </span>
              </td>
              <td class="text-center micro-text text-muted">{{ ord.createdAt | date:'dd/MM/yyyy HH:mm' }}</td>
              <td class="text-end pe-3">
                <div *ngIf="canEdit && (ord.status === 'WAITING_APPROVAL' || ord.status === 'PENDING_PAYMENT')" class="d-inline-flex gap-1">
                  <button type="button" class="btn btn-primary-minimal btn-sm rounded-pill px-2 micro-text fw-semibold"
                    [disabled]="busyVipOrderId() === ord.id"
                    (click)="approveVipOrder(ord)">
                    <i class="fas fa-check me-1"></i>Duyệt
                  </button>
                  <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-2 micro-text"
                    [disabled]="busyVipOrderId() === ord.id"
                    (click)="rejectVipOrder(ord)">
                    <i class="fas fa-xmark me-1"></i>Từ chối
                  </button>
                </div>
                <span *ngIf="!canEdit || (ord.status !== 'WAITING_APPROVAL' && ord.status !== 'PENDING_PAYMENT')" class="micro-text text-muted">
                  {{ ord.reviewedBy ? ('Bởi ' + ord.reviewedBy) : '—' }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Unified Enterprise Account Table Card -->
    <div *ngIf="viewMode() !== 'VIP_ORDERS'" class="modern-card border-0 p-0 shadow-lg overflow-hidden position-relative mb-4 account-table-wrapper">
      <div class="table-responsive">
        <table class="table table-modern align-middle mb-0">
          <thead>
            <tr>
              <th class="ps-3" style="width: 250px;">Người Dùng / Định Danh</th>
              <th style="width: 170px;">Phân Hệ & Vai Trò</th>
              <th style="width: 200px;">Cơ Sở Liên Kết</th>
              <th style="width: 210px;">Thông Tin Liên Hệ</th>
              <th class="text-center" style="width: 120px;">Trạng Thái</th>
              <th class="text-center" style="width: 120px;">Ngày Tạo</th>
              <th *ngIf="canEdit" class="text-end pe-3" style="width: 180px;">Thao Tác</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let acc of paginatedAccounts(); trackBy: trackById">
              
              <!-- User Identification -->
              <td class="ps-3">
                <div class="d-flex align-items-center gap-2">
                  <div class="avatar-user-initial" [ngClass]="getAvatarColorClass(acc.role)">
                    {{ getInitials(acc.fullName || acc.username) }}
                  </div>
                  <div class="overflow-hidden">
                    <div class="fw-semibold account-user-fullname d-flex align-items-center gap-1 text-truncate">
                      <span>{{ acc.fullName || acc.username }}</span>
                      <span *ngIf="acc.username === 'admin' || acc.role === 'SUPER_ADMIN'" class="badge bg-danger text-white rounded-pill px-1-5 py-0 micro-text font-monospace" style="font-size: 0.65rem;">ROOT</span>
                      <span *ngIf="acc.authProvider === 'GOOGLE'" class="badge rounded-pill px-1-5 py-0 micro-text"
                        style="background: rgba(66,133,244,0.16); color: #4285f4; font-size: 0.65rem; font-weight: 700;"
                        title="Tài khoản đăng nhập bằng Email Google">
                        <i class="fab fa-google me-1"></i>Google
                      </span>
                      <span *ngIf="acc.vipTier && acc.vipTier !== 'MEMBER'" class="badge rounded-pill px-1-5 py-0 micro-text"
                        [style.background]="vipService.getTierBadgeMeta(acc.vipTier).color + '26'"
                        [style.color]="vipService.getTierBadgeMeta(acc.vipTier).color"
                        style="font-size: 0.65rem; font-weight: 700;">
                        <i class="fas {{ vipService.getTierBadgeMeta(acc.vipTier).icon }} me-1"></i>{{ acc.vipTier }}
                      </span>
                    </div>
                    <div class="account-username-handle micro-text font-monospace text-truncate">
                      &#64;{{ acc.username }}
                      <span *ngIf="acc.userUid" class="ms-1 opacity-75" title="Mã User ID 10 chữ số cố định">· ID {{ acc.userUid }}</span>
                      <span *ngIf="(acc.vipPoints || 0) > 0" class="ms-1 text-warning">· {{ acc.vipPoints | number }}đ VIP</span>
                    </div>
                  </div>
                </div>
              </td>

              <!-- Scope & Role Badge -->
              <td>
                <div class="d-flex flex-column gap-1">
                  <span class="badge-scope-pill w-fit" [ngClass]="getScopeBadgeClass(acc.role)">
                    {{ getScopeDisplayName(acc.role) }}
                  </span>
                  <div class="account-role-tag micro-text font-monospace d-flex align-items-center gap-1">
                    <i class="fas" [ngClass]="getRoleIcon(acc.role)" style="font-size: 0.75rem;"></i>
                    <span>{{ acc.role || 'USER' }}</span>
                  </div>
                </div>
              </td>

              <!-- Linked Property -->
              <td>
                <div *ngIf="acc.propertyName" class="d-flex align-items-center gap-1 account-property-name micro-text text-truncate" [title]="acc.propertyName">
                  <i class="fas fa-hotel property-icon"></i>
                  <span class="fw-medium">{{ acc.propertyName }}</span>
                </div>
                <div *ngIf="!acc.propertyName" class="text-muted micro-text font-monospace">
                  —
                </div>
              </td>

              <!-- Contact (Email & Phone) -->
              <td>
                <div class="account-contact-email micro-text text-truncate" [title]="acc.email">
                  <i class="fas fa-envelope contact-icon me-1" style="font-size: 0.75rem;"></i>
                  <span>{{ acc.email || ('@' + acc.username) }}</span>
                </div>
                <div class="account-contact-phone micro-text font-monospace">
                  <i class="fas fa-phone-alt contact-icon me-1" style="font-size: 0.75rem;"></i>
                  <span>{{ acc.phone || 'Chưa cập nhật' }}</span>
                </div>
              </td>

              <!-- Status Badge -->
              <td class="text-center">
                <span class="status-pill" [ngClass]="acc.status === 'ACTIVE' ? 'status-active' : 'status-locked'">
                  <span class="status-dot" [ngClass]="acc.status === 'ACTIVE' ? 'active-dot' : 'locked-dot'"></span>
                  {{ acc.status === 'ACTIVE' ? 'Hoạt động' : 'Đã khóa' }}
                </span>
              </td>

              <!-- Registered Date -->
              <td class="text-center account-date-text micro-text font-monospace">
                {{ acc.registeredDate || '2026-09-12' }}
              </td>

              <!-- Action Column -->
              <td *ngIf="canEdit" class="pe-3 text-end">
                <div class="d-inline-flex align-items-center gap-1">
                  
                  <!-- Upgrade to Host (if customer USER) -->
                  <button 
                    *ngIf="isUserRole(acc.role)"
                    type="button"
                    class="btn-action-icon btn-upgrade" 
                    (click)="onUpgradeUserToAgent.emit(acc)" 
                    title="Nâng cấp tài khoản thành Đối tác Host"
                  >
                    <i class="fas fa-arrow-up-right-from-square"></i>
                  </button>

                  <!-- Manage VIP Tier & Points -->
                  <button
                    type="button"
                    class="btn-action-icon"
                    style="color: #f59e0b;"
                    (click)="openVipModal(acc)"
                    title="Cấp / Chỉnh Hạng VIP & Điểm thưởng"
                  >
                    <i class="fas fa-crown"></i>
                  </button>

                  <!-- Change Role Button -->
                  <button 
                    type="button"
                    class="btn-action-icon btn-role" 
                    (click)="openRoleModal(acc)" 
                    title="Phân quyền / Đổi vai trò tài khoản"
                  >
                    <i class="fas fa-user-gear"></i>
                  </button>

                  <!-- Lock / Unlock Toggle -->
                  <button 
                    type="button"
                    class="btn-action-icon" 
                    [ngClass]="acc.status === 'ACTIVE' ? 'btn-lock' : 'btn-unlock'"
                    (click)="onToggleAccountLock.emit(acc)" 
                    [title]="acc.status === 'ACTIVE' ? 'Khóa tài khoản này' : 'Mở khóa tài khoản này'"
                  >
                    <i class="fas" [class.fa-lock]="acc.status === 'ACTIVE'" [class.fa-lock-open]="acc.status !== 'ACTIVE'"></i>
                  </button>

                  <!-- Delete Account -->
                  <button 
                    type="button"
                    class="btn-action-icon btn-delete" 
                    (click)="onDeleteUserAccount.emit(acc)" 
                    title="Xóa vĩnh viễn tài khoản"
                  >
                    <i class="fas fa-trash-alt"></i>
                  </button>

                </div>
              </td>

            </tr>

            <!-- Empty Table State -->
            <tr *ngIf="filteredAccounts().length === 0">
              <td colspan="7" class="text-center py-5">
                <div class="text-secondary opacity-40 mb-2">
                  <i class="fas fa-user-slash fs-1"></i>
                </div>
                <div class="empty-state-title fw-bold">Không tìm thấy tài khoản phù hợp</div>
                <div class="empty-state-subtitle micro-text mt-1">Hãy thử thay đổi từ khóa tìm kiếm hoặc điều chỉnh bộ lọc phân hệ.</div>
                <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill mt-3 micro-text" (click)="resetFilters()">
                  <i class="fas fa-rotate-left me-1"></i> Xóa tất cả bộ lọc
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Unified Pagination Bar -->
      <app-table-pagination
        [totalItems]="filteredAccounts().length"
        [pageIndex]="pageIndex()"
        [pageSize]="pageSize()"
        itemLabel="tài khoản"
        (pageIndexChange)="setPage($event)"
        (pageSizeChange)="onPageSizeChange($event)">
      </app-table-pagination>

    </div>

    <!-- MODAL: PHÂN QUYỀN / ĐỔI VAI TRÒ TÀI KHOẢN -->
    <div class="adm-backdrop" *ngIf="selectedAccForRole() as racc" (click)="closeRoleModal()">
      <div class="adm-dialog adm-dialog-sm" (click)="$event.stopPropagation()">
        <div class="adm-header">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <span class="adm-head-ico"><i class="fas fa-user-gear"></i></span>
            <div class="min-w-0">
              <h5 class="adm-title">Phân quyền tài khoản</h5>
              <div class="adm-sub text-truncate">&#64;{{ racc.username }} · {{ racc.fullName }}</div>
            </div>
          </div>
          <button type="button" class="adm-close" (click)="closeRoleModal()" title="Đóng">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <div class="adm-body">
          <div class="adm-card">
            <label class="adm-label">Chọn vai trò (Role) mới <span class="adm-req">*</span></label>
            <select class="adm-select" [(ngModel)]="targetRole">
              <optgroup label="PLATFORM ADMIN (QUẢN TRỊ SÀN)">
                <option value="SUPER_ADMIN">SUPER_ADMIN (Toàn quyền sàn)</option>
                <option value="SYSTEM_ADMIN">SYSTEM_ADMIN (Quản trị hệ thống)</option>
                <option value="CONTENT_ADMIN">CONTENT_ADMIN (Quản trị nội dung)</option>
                <option value="FINANCE_ADMIN">FINANCE_ADMIN (Quản trị tài chính sàn)</option>
                <option value="BOOKING_ADMIN">BOOKING_ADMIN (Quản trị booking sàn)</option>
                <option value="REPORT_ADMIN">REPORT_ADMIN (Báo cáo số liệu)</option>
                <option value="SUPPORT_ADMIN">SUPPORT_ADMIN (Chăm sóc khách hàng)</option>
              </optgroup>
              <optgroup label="AGENT PARTNER (ĐỐI TÁC HOST)">
                <option value="AGENT_ADMIN">AGENT_ADMIN (Chủ cơ sở)</option>
                <option value="BOOKING_STAFF">BOOKING_STAFF (Lễ tân)</option>
                <option value="PROPERTY_MANAGER">PROPERTY_MANAGER (Quản lý chi nhánh)</option>
                <option value="CONTENT_STAFF">CONTENT_STAFF (Media &amp; Nội dung)</option>
                <option value="FINANCE_STAFF">FINANCE_STAFF (Kế toán cơ sở)</option>
                <option value="REPORT_STAFF">REPORT_STAFF (Báo cáo cơ sở)</option>
              </optgroup>
              <optgroup label="KHÁCH HÀNG">
                <option value="USER">USER (Khách hàng thông thường)</option>
              </optgroup>
            </select>

            <div class="adm-note mt-3">
              <i class="fas fa-circle-info"></i>
              <span>Khi thay đổi vai trò, toàn bộ quyền truy cập module và API của tài khoản sẽ tự động đồng bộ ngay lập tức.</span>
            </div>
          </div>
        </div>

        <div class="adm-footer">
          <span class="adm-hint m-0">Cập nhật quyền theo RBAC thực tế</span>
          <div class="d-flex align-items-center gap-2">
            <button type="button" class="adm-btn adm-btn-ghost" (click)="closeRoleModal()">Hủy</button>
            <button type="button" class="adm-btn adm-btn-primary" (click)="saveRoleChange()">
              <i class="fas fa-check"></i>
              <span>Lưu vai trò</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- MODAL: QUẢN LÝ HẠNG VIP & ĐIỂM THƯỞNG USER -->
    <div class="adm-backdrop" *ngIf="selectedAccForVip() as vacc" (click)="closeVipModal()">
      <div class="adm-dialog adm-dialog-sm" (click)="$event.stopPropagation()">
        <div class="adm-header">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <span class="adm-head-ico"><i class="fas fa-crown"></i></span>
            <div class="min-w-0">
              <h5 class="adm-title">Cấp hạng VIP &amp; điểm thưởng</h5>
              <div class="adm-sub text-truncate">{{ vacc.fullName }} (&#64;{{ vacc.username }})</div>
            </div>
          </div>
          <button type="button" class="adm-close" (click)="closeVipModal()" title="Đóng">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <div class="adm-body">
          <div class="adm-card">
            <div class="row g-3">
              <div class="col-12">
                <label class="adm-label">Hạng thành viên VIP</label>
                <select class="adm-select" [(ngModel)]="vipForm.vipTier">
                  <option value="MEMBER">MEMBER — Thành Viên Mới (0%)</option>
                  <option value="SILVER">SILVER — VIP Bạc (-3% tự động)</option>
                  <option value="GOLD">GOLD — VIP Vàng (-5% tự động)</option>
                  <option value="PLATINUM">PLATINUM — VIP Bạch Kim (-8% tự động)</option>
                  <option value="DIAMOND">DIAMOND — VIP Kim Cương (-12% tự động)</option>
                </select>
              </div>
              <div class="col-6">
                <label class="adm-label">Cộng / trừ điểm VIP</label>
                <input type="number" class="adm-input font-monospace" [(ngModel)]="vipForm.addPoints">
              </div>
              <div class="col-6">
                <label class="adm-label">Gia hạn VIP (tháng)</label>
                <input type="number" min="0" class="adm-input font-monospace" [(ngModel)]="vipForm.extendMonths">
              </div>
              <div class="col-12">
                <label class="adm-label">Ghi chú / Lý do điều chỉnh</label>
                <input type="text" class="adm-input" [(ngModel)]="vipForm.note" placeholder="VD: Quà tri ân khách VIP thân thiết...">
              </div>
            </div>
          </div>
        </div>

        <div class="adm-footer">
          <span class="adm-hint m-0">Áp dụng tức thì cho tài khoản khách</span>
          <div class="d-flex align-items-center gap-2">
            <button type="button" class="adm-btn adm-btn-ghost" (click)="closeVipModal()">Hủy</button>
            <button type="button" class="adm-btn adm-btn-primary" [disabled]="savingVip()" (click)="saveVipUpdate()">
              <i class="fas" [ngClass]="savingVip() ? 'fa-spinner fa-spin' : 'fa-check'"></i>
              <span>Lưu hạng VIP</span>
            </button>
          </div>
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
    .kpi-card-minimal.kpi-active-pill .kpi-icon-minimal {
      background: rgba(99, 102, 241, 0.2) !important;
      color: #818cf8 !important;
      border-color: rgba(99, 102, 241, 0.4) !important;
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
    .account-search-input {
      background-color: #0f172a;
      border-color: rgba(255, 255, 255, 0.1);
      color: #ffffff;
    }
    .account-search-input:focus {
      border-color: #6366f1;
      box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.2);
      background-color: #0f172a;
      color: #ffffff;
    }
    .search-clear-btn {
      border-color: rgba(255, 255, 255, 0.1);
      color: #94a3b8;
    }
    .account-filter-select {
      background-color: #0f172a;
      border-color: rgba(255, 255, 255, 0.1);
      color: #ffffff;
    }
    .account-filter-select:focus {
      border-color: #6366f1;
      color: #ffffff;
      background-color: #0f172a;
    }

    /* Table Styles */
    .accounts-toolbar-divider {
      border-color: rgba(255, 255, 255, 0.08) !important;
    }
    .table-modern {
      --bs-table-bg: transparent;
      --bs-table-color: #e2e8f0;
      border-collapse: separate;
      border-spacing: 0;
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

    .account-user-fullname {
      color: #ffffff;
    }
    .account-username-handle {
      color: #94a3b8;
    }
    .account-role-tag {
      color: #cbd5e1;
    }
    .account-property-name {
      color: #e2e8f0;
    }
    .property-icon, .contact-icon {
      color: #94a3b8;
    }
    .account-contact-email {
      color: #e2e8f0;
    }
    .account-contact-phone {
      color: #94a3b8;
    }
    .account-date-text {
      color: #94a3b8;
    }

    /* Avatars */
    .avatar-user-initial {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 0.8rem;
      flex-shrink: 0;
    }
    .avatar-admin { background: rgba(99, 102, 241, 0.15); color: #818cf8; border: 1px solid rgba(99, 102, 241, 0.3); }
    .avatar-agent { background: rgba(16, 185, 129, 0.15); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.3); }
    .avatar-user { background: rgba(148, 163, 184, 0.15); color: #cbd5e1; border: 1px solid rgba(148, 163, 184, 0.3); }

    /* Badges */
    .badge-scope-pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 6px;
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .scope-admin { background: rgba(99, 102, 241, 0.12); color: #818cf8; border: 1px solid rgba(99, 102, 241, 0.25); }
    .scope-agent { background: rgba(16, 185, 129, 0.12); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.25); }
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
    .status-pill.status-active {
      background: rgba(16, 185, 129, 0.1);
      color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.25);
    }
    .status-pill.status-locked {
      background: rgba(239, 68, 68, 0.1);
      color: #f87171;
      border: 1px solid rgba(239, 68, 68, 0.25);
    }

    .status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      display: inline-block;
    }
    .status-dot.active-dot { background-color: #10b981; box-shadow: 0 0 6px rgba(16, 185, 129, 0.6); }
    .status-dot.locked-dot { background-color: #ef4444; }

    /* Action Icon Buttons */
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
    .btn-action-icon:hover {
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff;
      transform: translateY(-1px);
    }
    .btn-action-icon.btn-upgrade {
      background: rgba(99, 102, 241, 0.12);
      color: #818cf8;
      border-color: rgba(99, 102, 241, 0.25);
    }
    .btn-action-icon.btn-upgrade:hover {
      background: #6366f1;
      color: #ffffff;
    }
    .btn-action-icon.btn-role {
      background: rgba(6, 182, 212, 0.1);
      color: #22d3ee;
      border-color: rgba(6, 182, 212, 0.25);
    }
    .btn-action-icon.btn-role:hover {
      background: #06b6d4;
      color: #ffffff;
    }
    .btn-action-icon.btn-lock {
      background: rgba(245, 158, 11, 0.1);
      color: #fbbf24;
      border-color: rgba(245, 158, 11, 0.25);
    }
    .btn-action-icon.btn-lock:hover {
      background: #f59e0b;
      color: #ffffff;
    }
    .btn-action-icon.btn-unlock {
      background: rgba(16, 185, 129, 0.1);
      color: #34d399;
      border-color: rgba(16, 185, 129, 0.25);
    }
    .btn-action-icon.btn-unlock:hover {
      background: #10b981;
      color: #ffffff;
    }
    .btn-action-icon.btn-delete:hover {
      background: #ef4444;
      color: #ffffff;
      border-color: #ef4444;
    }

    /* Empty state & Pagination */
    .empty-state-title {
      color: #ffffff;
    }
    .empty-state-subtitle {
      color: #94a3b8;
    }
    .pagination-container {
      border-color: rgba(255, 255, 255, 0.08) !important;
      color: #94a3b8;
    }
    .pagination-label {
      color: #94a3b8;
    }
    .pagination-summary strong {
      color: #ffffff;
    }
    .page-size-select {
      background-color: #0f172a;
      border-color: rgba(255, 255, 255, 0.1);
      color: #ffffff;
    }
    .custom-page-btn {
      background-color: #0f172a;
      border-color: rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
      border-radius: 6px;
      padding: 4px 8px;
    }
    .custom-page-num {
      background-color: #0f172a;
      border-color: rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
      border-radius: 6px;
      padding: 4px 10px;
    }
    .custom-page-num.active-page {
      background-color: #6366f1 !important;
      border-color: #6366f1 !important;
      color: #ffffff !important;
      font-weight: 700;
    }

    /* Modal */
    .modal-header-divider, .modal-footer-divider {
      border-color: rgba(255, 255, 255, 0.1) !important;
    }
    .modal-title-text {
      color: #ffffff;
    }
    .modal-subtitle-text {
      color: #94a3b8;
    }
    .modal-field-label {
      color: #cbd5e1;
    }
    .modal-role-select {
      background-color: #0f172a;
      border-color: rgba(255, 255, 255, 0.15);
      color: #ffffff;
    }
    .modal-note-box {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
      color: #94a3b8;
    }
    .modal-close-btn {
      filter: invert(1);
    }

    /* ========================================================
       LIGHT THEME SPECIALIZATION (HIGH CONTRAST & CLEAR READABILITY)
       ======================================================== */
    :host-context(.light-mode) .kpi-card-minimal,
    :host-context(body.theme-light) .kpi-card-minimal {
      background: #ffffff !important;
      border: 1px solid #e2e8f0 !important;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04) !important;
    }
    :host-context(.light-mode) .kpi-card-minimal:hover,
    :host-context(body.theme-light) .kpi-card-minimal:hover {
      background: #f8fafc !important;
      border-color: #cbd5e1 !important;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06) !important;
    }
    :host-context(.light-mode) .kpi-icon-minimal,
    :host-context(body.theme-light) .kpi-icon-minimal {
      background: #f1f5f9 !important;
      border-color: #e2e8f0 !important;
      color: #475569 !important;
    }
    :host-context(.light-mode) .kpi-label-text,
    :host-context(body.theme-light) .kpi-label-text {
      color: #64748b !important;
    }
    :host-context(.light-mode) .kpi-value-text,
    :host-context(body.theme-light) .kpi-value-text {
      color: #0f172a !important;
    }

    /* Active KPI Card in Light Mode */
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
    :host-context(.light-mode) .kpi-card-minimal.kpi-active-pill .kpi-icon-minimal,
    :host-context(body.theme-light) .kpi-card-minimal.kpi-active-pill .kpi-icon-minimal {
      background: #c7d2fe !important;
      color: #3730a3 !important;
      border-color: #a5b4fc !important;
    }

    /* Segmented Pills in Light Mode */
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

    /* Controls & Inputs in Light Mode */
    :host-context(.light-mode) .accounts-control-card,
    :host-context(body.theme-light) .accounts-control-card {
      background: #ffffff !important;
      border: 1px solid #e2e8f0 !important;
    }
    :host-context(.light-mode) .accounts-toolbar-divider,
    :host-context(body.theme-light) .accounts-toolbar-divider {
      border-color: #e2e8f0 !important;
    }
    :host-context(.light-mode) .search-icon-addon,
    :host-context(body.theme-light) .search-icon-addon {
      background-color: #f8fafc !important;
      border-color: #cbd5e1 !important;
      color: #64748b !important;
    }
    :host-context(.light-mode) .account-search-input,
    :host-context(body.theme-light) .account-search-input {
      background-color: #ffffff !important;
      border-color: #cbd5e1 !important;
      color: #0f172a !important;
    }
    :host-context(.light-mode) .account-search-input:focus,
    :host-context(body.theme-light) .account-search-input:focus {
      border-color: #6366f1 !important;
      background-color: #ffffff !important;
      color: #0f172a !important;
    }
    :host-context(.light-mode) .search-clear-btn,
    :host-context(body.theme-light) .search-clear-btn {
      border-color: #cbd5e1 !important;
      color: #64748b !important;
      background-color: #f8fafc !important;
    }
    :host-context(.light-mode) .account-filter-select,
    :host-context(body.theme-light) .account-filter-select {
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
    :host-context(.light-mode) .btn-export:hover,
    :host-context(body.theme-light) .btn-export:hover,
    :host-context(.light-mode) .btn-reset-filter:hover,
    :host-context(body.theme-light) .btn-reset-filter:hover {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
    }

    /* Table in Light Mode */
    :host-context(.light-mode) .account-table-wrapper,
    :host-context(body.theme-light) .account-table-wrapper {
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
    :host-context(.light-mode) .account-user-fullname,
    :host-context(body.theme-light) .account-user-fullname {
      color: #0f172a !important;
      font-weight: 600;
    }
    :host-context(.light-mode) .account-username-handle,
    :host-context(body.theme-light) .account-username-handle {
      color: #64748b !important;
    }
    :host-context(.light-mode) .account-role-tag,
    :host-context(body.theme-light) .account-role-tag {
      color: #475569 !important;
    }
    :host-context(.light-mode) .account-property-name,
    :host-context(body.theme-light) .account-property-name {
      color: #1e293b !important;
    }
    :host-context(.light-mode) .property-icon,
    :host-context(body.theme-light) .property-icon,
    :host-context(.light-mode) .contact-icon,
    :host-context(body.theme-light) .contact-icon {
      color: #64748b !important;
    }
    :host-context(.light-mode) .account-contact-email,
    :host-context(body.theme-light) .account-contact-email {
      color: #1e293b !important;
    }
    :host-context(.light-mode) .account-contact-phone,
    :host-context(body.theme-light) .account-contact-phone {
      color: #64748b !important;
    }
    :host-context(.light-mode) .account-date-text,
    :host-context(body.theme-light) .account-date-text {
      color: #64748b !important;
    }

    /* Avatars & Badges in Light Mode */
    :host-context(.light-mode) .avatar-admin,
    :host-context(body.theme-light) .avatar-admin {
      background: #e0e7ff !important;
      color: #4338ca !important;
      border-color: #c7d2fe !important;
    }
    :host-context(.light-mode) .avatar-agent,
    :host-context(body.theme-light) .avatar-agent {
      background: #dcfce7 !important;
      color: #15803d !important;
      border-color: #bbf7d0 !important;
    }
    :host-context(.light-mode) .avatar-user,
    :host-context(body.theme-light) .avatar-user {
      background: #f1f5f9 !important;
      color: #475569 !important;
      border-color: #e2e8f0 !important;
    }
    :host-context(.light-mode) .scope-admin,
    :host-context(body.theme-light) .scope-admin {
      background: #eef2ff !important;
      color: #4f46e5 !important;
      border-color: #c7d2fe !important;
    }
    :host-context(.light-mode) .scope-agent,
    :host-context(body.theme-light) .scope-agent {
      background: #ecfdf5 !important;
      color: #059669 !important;
      border-color: #a7f3d0 !important;
    }
    :host-context(.light-mode) .scope-user,
    :host-context(body.theme-light) .scope-user {
      background: #f8fafc !important;
      color: #64748b !important;
      border-color: #e2e8f0 !important;
    }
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
    :host-context(.light-mode) .btn-action-icon,
    :host-context(body.theme-light) .btn-action-icon {
      background: #f1f5f9 !important;
      border-color: #e2e8f0 !important;
      color: #475569 !important;
    }
    :host-context(.light-mode) .btn-action-icon:hover,
    :host-context(body.theme-light) .btn-action-icon:hover {
      background: #e2e8f0 !important;
      color: #0f172a !important;
    }

    /* Pagination in Light Mode */
    :host-context(.light-mode) .pagination-container,
    :host-context(body.theme-light) .pagination-container {
      border-color: #e2e8f0 !important;
      color: #64748b !important;
    }
    :host-context(.light-mode) .pagination-label,
    :host-context(body.theme-light) .pagination-label {
      color: #64748b !important;
    }
    :host-context(.light-mode) .pagination-summary strong,
    :host-context(body.theme-light) .pagination-summary strong {
      color: #0f172a !important;
    }
    :host-context(.light-mode) .page-size-select,
    :host-context(body.theme-light) .page-size-select {
      background-color: #ffffff !important;
      border-color: #cbd5e1 !important;
      color: #0f172a !important;
    }
    :host-context(.light-mode) .custom-page-btn,
    :host-context(body.theme-light) .custom-page-btn {
      background-color: #ffffff !important;
      border-color: #cbd5e1 !important;
      color: #475569 !important;
    }
    :host-context(.light-mode) .custom-page-btn:hover,
    :host-context(body.theme-light) .custom-page-btn:hover {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
    }
    :host-context(.light-mode) .custom-page-num,
    :host-context(body.theme-light) .custom-page-num {
      background-color: #ffffff !important;
      border-color: #cbd5e1 !important;
      color: #475569 !important;
    }
    :host-context(.light-mode) .custom-page-num:hover,
    :host-context(body.theme-light) .custom-page-num:hover {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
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
    :host-context(body.theme-light) .modal-title-text {
      color: #0f172a !important;
    }
    :host-context(.light-mode) .modal-subtitle-text,
    :host-context(body.theme-light) .modal-subtitle-text {
      color: #64748b !important;
    }
    :host-context(.light-mode) .modal-field-label,
    :host-context(body.theme-light) .modal-field-label {
      color: #334155 !important;
    }
    :host-context(.light-mode) .modal-role-select,
    :host-context(body.theme-light) .modal-role-select {
      background-color: #ffffff !important;
      border-color: #cbd5e1 !important;
      color: #0f172a !important;
    }
    :host-context(.light-mode) .modal-note-box,
    :host-context(body.theme-light) .modal-note-box {
      background: #f8fafc !important;
      border: 1px solid #e2e8f0 !important;
      color: #475569 !important;
    }
    :host-context(.light-mode) .modal-close-btn,
    :host-context(body.theme-light) .modal-close-btn {
      filter: none !important;
    }
    :host-context(.light-mode) .empty-state-title,
    :host-context(body.theme-light) .empty-state-title {
      color: #0f172a !important;
    }
    :host-context(.light-mode) .empty-state-subtitle,
    :host-context(body.theme-light) .empty-state-subtitle {
      color: #64748b !important;
    }
  `]
})
export class AdminAccountsComponent implements OnInit {
  @Input() canEdit = true;
  readonly vipService = inject(VipLoyaltyService);
  private readonly toast = inject(ToastService);

  private readonly accountsSignal = signal<UserAccountRecord[]>([]);

  @Input()
  set userAccounts(val: UserAccountRecord[]) {
    this.accountsSignal.set(Array.isArray(val) ? val : []);
  }
  get userAccounts(): UserAccountRecord[] {
    return this.accountsSignal();
  }

  @Output() onExportCsv = new EventEmitter<void>();
  @Output() onOpenCreateAccount = new EventEmitter<void>();
  @Output() onUpgradeUserToAgent = new EventEmitter<UserAccountRecord>();
  @Output() onChangeUserRole = new EventEmitter<{ acc: UserAccountRecord, role: string }>();
  @Output() onToggleAccountLock = new EventEmitter<UserAccountRecord>();
  @Output() onDeleteUserAccount = new EventEmitter<UserAccountRecord>();

  // Filter & View State Signals
  viewMode = signal<'ALL' | 'ADMIN' | 'AGENT' | 'USER' | 'VIP_ORDERS'>('ALL');
  searchQuery = signal<string>('');
  roleFilter = signal<string>('ALL');
  statusFilter = signal<string>('ALL');

  // VIP Pass Approval Queue Signals
  vipPassOrders = signal<VipPassOrder[]>([]);
  vipOrderStatusFilter = signal<string>('ALL');
  vipWaitingCount = signal<number>(0);
  loadingVipOrders = signal<boolean>(false);
  busyVipOrderId = signal<number | null>(null);

  ngOnInit(): void {
    this.loadVipPassOrders();
  }

  loadVipPassOrders(): void {
    this.loadingVipOrders.set(true);
    this.vipService.getAdminPassOrders(this.vipOrderStatusFilter()).subscribe({
      next: res => {
        const sortedOrders = [...(res?.orders || [])].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
        this.vipPassOrders.set(sortedOrders);
        this.vipWaitingCount.set((res?.waitingApprovalCount || 0) + (res?.pendingPaymentCount || 0));
        this.loadingVipOrders.set(false);
      },
      error: () => {
        this.loadingVipOrders.set(false);
      }
    });
  }

  onVipOrderFilterChange(status: string): void {
    this.vipOrderStatusFilter.set(status);
    this.loadVipPassOrders();
  }

  approveVipOrder(ord: VipPassOrder): void {
    if (!confirm(`Xác nhận đã nhận ${ord.priceVnd.toLocaleString()}đ và kích hoạt ${ord.passName} cho @${ord.username}?`)) return;
    this.busyVipOrderId.set(ord.id);
    this.vipService.approvePassOrder(ord.id).subscribe({
      next: res => {
        this.busyVipOrderId.set(null);
        this.toast.success(res?.message || `Đã duyệt đơn ${ord.orderCode}!`);
        const matched = this.userAccounts.find(u => u.id === ord.userId || u.username === ord.username);
        if (matched && res?.profile) {
          matched.vipTier = res.profile.vipTier;
          matched.vipPoints = res.profile.vipPoints;
        }
        this.loadVipPassOrders();
      },
      error: err => {
        this.busyVipOrderId.set(null);
        this.toast.error(err?.error?.message || 'Không thể phê duyệt đơn mua gói VIP.');
      }
    });
  }

  rejectVipOrder(ord: VipPassOrder): void {
    const reason = prompt(`Nhập lý do từ chối đơn ${ord.orderCode}:`, 'Chưa ghi nhận giao dịch chuyển khoản hợp lệ.');
    if (reason === null) return;
    this.busyVipOrderId.set(ord.id);
    this.vipService.rejectPassOrder(ord.id, reason).subscribe({
      next: res => {
        this.busyVipOrderId.set(null);
        this.toast.info(res?.message || `Đã từ chối đơn ${ord.orderCode}.`);
        this.loadVipPassOrders();
      },
      error: err => {
        this.busyVipOrderId.set(null);
        this.toast.error(err?.error?.message || 'Không thể từ chối đơn.');
      }
    });
  }

  getVipOrderStatusLabel(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'PENDING_PAYMENT': return 'Chờ thanh toán';
      case 'WAITING_APPROVAL': return 'Chờ duyệt';
      case 'APPROVED': return 'Đã duyệt';
      case 'REJECTED': return 'Đã từ chối';
      case 'CANCELLED': return 'Đã hủy';
      default: return status;
    }
  }

  // Pagination Signals
  pageIndex = signal<number>(0);
  pageSize = signal<number>(10);
  pageSizeOptions = [5, 10, 20, 50, 100];

  // Role Change Modal State
  selectedAccForRole = signal<UserAccountRecord | null>(null);
  targetRole: string = 'USER';

  // Math helper
  mathMin = Math.min;

  // Counts (Reactive to accountsSignal!)
  totalCount = computed(() => this.accountsSignal().length);
  adminCount = computed(() => this.accountsSignal().filter(u => this.isAdminRole(u.role)).length);
  agentCount = computed(() => this.accountsSignal().filter(u => this.isAgentRole(u.role)).length);
  userCount = computed(() => this.accountsSignal().filter(u => this.isUserRole(u.role)).length);

  // Filtered Accounts
  filteredAccounts = computed(() => {
    let list = this.accountsSignal();
    const view = this.viewMode();
    const query = this.searchQuery().trim().toLowerCase();
    const role = (this.roleFilter() || 'ALL').toUpperCase();
    const status = (this.statusFilter() || 'ALL').toUpperCase();

    // 1. Filter by category view mode
    if (view === 'ADMIN') {
      list = list.filter(u => this.isAdminRole(u.role));
    } else if (view === 'AGENT') {
      list = list.filter(u => this.isAgentRole(u.role));
    } else if (view === 'USER') {
      list = list.filter(u => this.isUserRole(u.role));
    }

    // 2. Filter by search query
    if (query) {
      list = list.filter(u => 
        (u.userUid && String(u.userUid).toLowerCase().includes(query)) ||
        (u.username && u.username.toLowerCase().includes(query)) ||
        (u.fullName && u.fullName.toLowerCase().includes(query)) ||
        (u.email && u.email.toLowerCase().includes(query)) ||
        (u.phone && String(u.phone).toLowerCase().includes(query)) ||
        (u.role && u.role.toLowerCase().includes(query)) ||
        (u.propertyName && u.propertyName.toLowerCase().includes(query))
      );
    }

    // 3. Filter by exact normalized role
    if (role !== 'ALL') {
      list = list.filter(u => this.normalizeRoleCode(u.role) === role);
    }

    // 4. Filter by normalized status
    if (status !== 'ALL') {
      list = list.filter(u => {
        const st = (u.status || '').toUpperCase();
        if (status === 'ACTIVE') return st === 'ACTIVE';
        if (status === 'LOCKED') return st === 'LOCKED' || st === 'SUSPENDED' || st === 'INACTIVE';
        return st === status;
      });
    }

    return [...list].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  // Paginated Slice
  paginatedAccounts = computed(() => {
    const list = this.filteredAccounts();
    const start = this.pageIndex() * this.pageSize();
    return list.slice(start, start + this.pageSize());
  });

  totalPages = computed(() => Math.ceil(this.filteredAccounts().length / this.pageSize()) || 1);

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

  // Methods
  setViewMode(mode: 'ALL' | 'ADMIN' | 'AGENT' | 'USER' | 'VIP_ORDERS'): void {
    this.viewMode.set(mode);
    this.roleFilter.set('ALL');
    this.pageIndex.set(0);
    if (mode === 'VIP_ORDERS') {
      this.loadVipPassOrders();
    }
  }

  onSearchChange(val: string): void {
    this.searchQuery.set(val);
    this.pageIndex.set(0);
  }

  onRoleFilterChange(val: string): void {
    const nextRole = (val || 'ALL').toUpperCase();
    this.roleFilter.set(nextRole);
    if (nextRole !== 'ALL') {
      if (this.isAdminRole(nextRole) && this.viewMode() !== 'ALL' && this.viewMode() !== 'ADMIN') {
        this.viewMode.set('ADMIN');
      } else if (this.isAgentRole(nextRole) && this.viewMode() !== 'ALL' && this.viewMode() !== 'AGENT') {
        this.viewMode.set('AGENT');
      } else if (this.isUserRole(nextRole) && this.viewMode() !== 'ALL' && this.viewMode() !== 'USER') {
        this.viewMode.set('USER');
      }
    }
    this.pageIndex.set(0);
  }

  normalizeRoleCode(role?: string): string {
    const r = (role || 'USER').trim().toUpperCase();
    if (r === 'ADMIN') return 'SUPER_ADMIN';
    if (r === 'AGENT' || r === 'HOST') return 'AGENT_ADMIN';
    return r;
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
    this.roleFilter.set('ALL');
    this.statusFilter.set('ALL');
    this.viewMode.set('ALL');
    this.pageIndex.set(0);
  }

  trackById(index: number, acc: UserAccountRecord): any {
    return acc.id ?? index;
  }

  openRoleModal(acc: UserAccountRecord): void {
    this.selectedAccForRole.set(acc);
    this.targetRole = acc.role || 'USER';
  }

  closeRoleModal(): void {
    this.selectedAccForRole.set(null);
  }

  saveRoleChange(): void {
    const acc = this.selectedAccForRole();
    if (acc) {
      this.onChangeUserRole.emit({ acc, role: this.targetRole });
      this.closeRoleModal();
    }
  }

  // Admin VIP Management Modal
  selectedAccForVip = signal<UserAccountRecord | null>(null);
  savingVip = signal<boolean>(false);
  vipForm: { vipTier: VipTierCode; addPoints: number; extendMonths: number; note: string } = {
    vipTier: 'GOLD',
    addPoints: 0,
    extendMonths: 6,
    note: ''
  };

  openVipModal(acc: UserAccountRecord): void {
    this.selectedAccForVip.set(acc);
    this.vipForm = {
      vipTier: ((acc.vipTier || 'MEMBER').toUpperCase() as VipTierCode),
      addPoints: 0,
      extendMonths: 0,
      note: ''
    };
  }

  closeVipModal(): void {
    this.selectedAccForVip.set(null);
  }

  saveVipUpdate(): void {
    const acc = this.selectedAccForVip();
    if (!acc) return;
    this.savingVip.set(true);
    this.vipService.adminUpdateUserVip(acc.id, {
      vipTier: this.vipForm.vipTier,
      addPoints: this.vipForm.addPoints || 0,
      extendMonths: this.vipForm.extendMonths || 0,
      note: this.vipForm.note
    }).subscribe({
      next: res => {
        this.savingVip.set(false);
        acc.vipTier = res?.vipTier || this.vipForm.vipTier;
        acc.vipPoints = res?.vipPoints ?? ((acc.vipPoints || 0) + (this.vipForm.addPoints || 0));
        this.toast.success(`Đã cập nhật VIP cho @${acc.username}: hạng ${acc.vipTier} (${acc.vipPoints} điểm).`);
        this.closeVipModal();
      },
      error: err => {
        this.savingVip.set(false);
        this.toast.error(err?.error?.message || 'Không thể cập nhật hạng VIP cho người dùng.');
      }
    });
  }

  // Helpers
  isAdminRole(role?: string): boolean {
    const r = (role || '').toUpperCase();
    return r.endsWith('_ADMIN') && !r.startsWith('AGENT_') || r === 'ADMIN' || r === 'SUPER_ADMIN';
  }

  isAgentRole(role?: string): boolean {
    const r = (role || '').toUpperCase();
    return r.startsWith('AGENT_') || r.endsWith('_STAFF') || r === 'PROPERTY_MANAGER' || r === 'AGENT' || r === 'HOST';
  }

  isUserRole(role?: string): boolean {
    return !this.isAdminRole(role) && !this.isAgentRole(role);
  }

  getScopeDisplayName(role?: string): string {
    if (this.isAdminRole(role)) return 'Platform Admin';
    if (this.isAgentRole(role)) return 'Đối Tác Host';
    return 'Khách Hàng';
  }

  getScopeBadgeClass(role?: string): string {
    if (this.isAdminRole(role)) return 'scope-admin';
    if (this.isAgentRole(role)) return 'scope-agent';
    return 'scope-user';
  }

  getAvatarColorClass(role?: string): string {
    if (this.isAdminRole(role)) return 'avatar-admin';
    if (this.isAgentRole(role)) return 'avatar-agent';
    return 'avatar-user';
  }

  getRoleIcon(role?: string): string {
    const r = (role || '').toUpperCase();
    if (r === 'SUPER_ADMIN') return 'fa-crown text-amber';
    if (r.endsWith('_ADMIN') && !r.startsWith('AGENT_')) return 'fa-shield-halved';
    if (r === 'AGENT_ADMIN') return 'fa-hotel text-emerald';
    if (r.endsWith('_STAFF') || r === 'PROPERTY_MANAGER') return 'fa-user-tie';
    return 'fa-user';
  }

  getInitials(name?: string): string {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
}
