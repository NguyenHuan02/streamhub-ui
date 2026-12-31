import { Component, Input, Output, EventEmitter, WritableSignal, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';
import { UserAccountRecord } from '../../../shared/models/dashboard.models';

@Component({
  selector: 'app-admin-rbac',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  host: {
    '[class.rb-light]': "theme === 'light'"
  },
  styles: [`
    :host {
      --rb-canvas: #0b1120;
      --rb-surface: #111827;
      --rb-subtle: #1e293b;
      --rb-hover: rgba(148, 163, 184, 0.08);
      --rb-border: #1e293b;
      --rb-border-strong: #334155;
      --rb-text: #f8fafc;
      --rb-secondary: #cbd5e1;
      --rb-muted: #94a3b8;
      --rb-accent: #6366f1;
      --rb-accent-hover: #4f46e5;
      --rb-accent-soft: rgba(99, 102, 241, 0.14);
      --rb-accent-border: rgba(129, 140, 248, 0.34);
      --rb-success: #34d399;
      --rb-success-soft: rgba(16, 185, 129, 0.14);
      --rb-shadow: 0 10px 28px rgba(0, 0, 0, 0.24);
      display: block;
    }

    :host.rb-light {
      --rb-canvas: #f8fafc;
      --rb-surface: #ffffff;
      --rb-subtle: #f1f5f9;
      --rb-hover: #f8fafc;
      --rb-border: #e2e8f0;
      --rb-border-strong: #cbd5e1;
      --rb-text: #0f172a;
      --rb-secondary: #334155;
      --rb-muted: #64748b;
      --rb-accent: #4f46e5;
      --rb-accent-hover: #4338ca;
      --rb-accent-soft: #eef2ff;
      --rb-accent-border: #c7d2fe;
      --rb-success: #059669;
      --rb-success-soft: #ecfdf5;
      --rb-shadow: 0 1px 3px rgba(15, 23, 42, 0.05), 0 8px 24px rgba(15, 23, 42, 0.04);
    }

    /* Header */
    .rb-top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 16px;
    }

    .rb-title {
      font-size: 1.08rem;
      font-weight: 800;
      letter-spacing: -0.015em;
      color: var(--rb-text);
      margin: 0 0 3px;
    }

    .rb-sub {
      font-size: 0.78rem;
      color: var(--rb-muted);
    }

    /* Unified 2-Column Enterprise RBAC Frame */
    .rb-shell {
      display: grid;
      grid-template-columns: 310px minmax(0, 1fr);
      background: var(--rb-surface);
      border: 1px solid var(--rb-border);
      border-radius: 16px;
      box-shadow: var(--rb-shadow);
      overflow: hidden;
      min-height: 620px;
    }

    /* Left Rail: Platform Roles */
    .rb-rail {
      border-right: 1px solid var(--rb-border);
      display: flex;
      flex-direction: column;
      background: var(--rb-surface);
    }

    .rb-rail-head {
      padding: 14px 16px;
      border-bottom: 1px solid var(--rb-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .rb-rail-label {
      font-size: 0.72rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--rb-muted);
    }

    .rb-role-row {
      position: relative;
      padding: 13px 16px;
      border-bottom: 1px solid var(--rb-border);
      cursor: pointer;
      transition: background 0.14s ease;
    }

    .rb-role-row:hover {
      background: var(--rb-hover);
    }

    .rb-role-row.active {
      background: var(--rb-accent-soft);
    }

    .rb-role-row.active::before {
      content: '';
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 3px;
      background: var(--rb-accent);
    }

    .rb-role-ico {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      background: var(--rb-subtle);
      border: 1px solid var(--rb-border-strong);
      color: var(--rb-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.84rem;
      flex-shrink: 0;
    }

    .rb-role-row.active .rb-role-ico {
      background: var(--rb-accent);
      border-color: var(--rb-accent);
      color: #ffffff;
    }

    .rb-role-bar {
      height: 3px;
      border-radius: 999px;
      background: var(--rb-subtle);
      overflow: hidden;
      margin-top: 8px;
    }

    .rb-role-bar-fill {
      height: 100%;
      background: var(--rb-accent);
      border-radius: 999px;
      transition: width 0.2s ease;
    }

    /* Right Workspace: Role Inspector + Matrix Table */
    .rb-main {
      display: flex;
      flex-direction: column;
      min-width: 0;
      background: var(--rb-surface);
    }

    .rb-role-banner {
      padding: 18px 22px;
      border-bottom: 1px solid var(--rb-border);
      background: var(--rb-canvas);
    }

    .rb-toolbar {
      padding: 12px 22px;
      border-bottom: 1px solid var(--rb-border);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .rb-seg {
      display: inline-flex;
      gap: 2px;
      padding: 3px;
      border-radius: 8px;
      background: var(--rb-subtle);
    }

    .rb-seg-btn {
      border: none;
      background: transparent;
      color: var(--rb-muted);
      font-size: 0.73rem;
      font-weight: 600;
      padding: 5px 10px;
      border-radius: 6px;
      cursor: pointer;
    }

    .rb-seg-btn.active {
      background: var(--rb-surface);
      color: var(--rb-text);
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
    }

    .rb-search-wrap {
      position: relative;
      width: 240px;
    }

    .rb-search-wrap i {
      position: absolute;
      left: 10px;
      top: 50%;
      transform: translateY(-50%);
      font-size: 0.74rem;
      color: var(--rb-muted);
    }

    .rb-search {
      width: 100%;
      height: 33px;
      padding: 0 10px 0 30px;
      border-radius: 8px;
      border: 1px solid var(--rb-border-strong);
      background: var(--rb-canvas);
      color: var(--rb-text);
      font-size: 0.78rem;
      outline: none;
    }

    .rb-search:focus {
      border-color: var(--rb-accent);
    }

    /* Clean Unified Table */
    .rb-table {
      width: 100%;
      border-collapse: collapse;
    }

    .rb-table thead th {
      padding: 10px 16px;
      font-size: 0.69rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--rb-muted);
      background: var(--rb-canvas);
      border-bottom: 1px solid var(--rb-border);
      white-space: nowrap;
    }

    .rb-table tbody td {
      padding: 11px 16px;
      border-bottom: 1px solid var(--rb-border);
      font-size: 0.8rem;
      color: var(--rb-text);
      vertical-align: middle;
    }

    .rb-table tbody tr:hover {
      background: var(--rb-hover);
    }

    .rb-mod-ico {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      background: var(--rb-subtle);
      color: var(--rb-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.76rem;
      flex-shrink: 0;
    }

    .rb-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: 6px;
      font-size: 0.68rem;
      font-weight: 700;
      border: 1px solid var(--rb-border-strong);
      background: var(--rb-surface);
      color: var(--rb-secondary);
      white-space: nowrap;
    }

    .rb-badge-accent {
      background: var(--rb-accent-soft);
      border-color: var(--rb-accent-border);
      color: var(--rb-accent);
    }

    /* Permission Toggle Buttons */
    .rb-toggle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      min-width: 96px;
      height: 30px;
      padding: 0 11px;
      border-radius: 8px;
      border: 1px solid var(--rb-border-strong);
      background: transparent;
      color: var(--rb-muted);
      font-size: 0.73rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.14s ease;
    }

    .rb-toggle:hover:not(:disabled) {
      border-color: var(--rb-accent-border);
      color: var(--rb-accent);
      background: var(--rb-accent-soft);
    }

    .rb-toggle.on-view {
      border-color: rgba(16, 185, 129, 0.35);
      background: var(--rb-success-soft);
      color: var(--rb-success);
    }

    .rb-toggle.on-full {
      border-color: var(--rb-accent);
      background: var(--rb-accent);
      color: #ffffff;
    }

    .rb-toggle:disabled {
      opacity: 0.75;
      cursor: default;
    }

    .rb-footer {
      padding: 10px 20px;
      border-top: 1px solid var(--rb-border);
    }

    @media (max-width: 1199.98px) {
      .rb-shell {
        grid-template-columns: 1fr;
      }
      .rb-rail {
        border-right: none;
        border-bottom: 1px solid var(--rb-border);
      }
    }
  `],
  template: `
    <!-- Clean Top Header -->
    <div class="rb-top">
      <div>
        <h4 class="rb-title">Phân Quyền RBAC &amp; Ma Trận Data Scope</h4>
        <div class="rb-sub">Thiết lập quyền truy cập phân hệ và phạm vi dữ liệu cho từng vai trò Quản trị viên cấp Sàn SmartStay.</div>
      </div>
      <div class="d-flex align-items-center gap-2">
        <span class="rb-badge rb-badge-accent font-monospace">{{ filteredRbacRoles.length }} Vai trò Sàn</span>
        <span class="rb-badge font-monospace">{{ rbacModulesList.length }} Phân hệ</span>
      </div>
    </div>

    <!-- Unified 2-Column Enterprise Frame -->
    <div class="rb-shell">
      <!-- LEFT RAIL: PLATFORM ROLES -->
      <aside class="rb-rail">
        <div class="rb-rail-head">
          <span class="rb-rail-label">Vai trò Quản trị Sàn</span>
          <span class="rb-badge font-monospace">{{ filteredRbacRoles.length }}</span>
        </div>

        <div class="flex-grow-1 overflow-auto">
          <div *ngFor="let role of filteredRbacRoles"
               class="rb-role-row"
               [class.active]="selectedRbacRole?.code === role.code"
               (click)="selectRole(role)">
            <div class="d-flex align-items-start gap-2">
              <span class="rb-role-ico"><i class="fas {{ role.icon || 'fa-shield-halved' }}"></i></span>
              <div class="min-w-0 flex-grow-1">
                <div class="d-flex align-items-center justify-content-between gap-1">
                  <span class="fw-bold text-truncate" style="font-size: 0.82rem; color: var(--rb-text);">{{ role.name }}</span>
                </div>
                <div class="d-flex align-items-center justify-content-between gap-1 mt-1">
                  <span class="font-monospace" style="font-size: 0.69rem; color: var(--rb-accent); font-weight: 700;">{{ role.code }}</span>
                  <span style="font-size: 0.69rem; color: var(--rb-muted);">
                    {{ getAssignedAccountsForRole(role.code).length }} TK · {{ getGrantedModuleCount(role) }}/{{ rbacModulesList.length }}
                  </span>
                </div>
                <div class="rb-role-bar">
                  <div class="rb-role-bar-fill" [style.width.%]="getCoveragePercent(role)"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <!-- RIGHT WORKSPACE: ACTIVE ROLE MATRIX -->
      <section class="rb-main" *ngIf="selectedRbacRole as role">
        <!-- Role Identity & Assigned Accounts -->
        <div class="rb-role-banner">
          <div class="d-flex flex-wrap align-items-start justify-content-between gap-3">
            <div class="d-flex align-items-start gap-3">
              <span class="rb-role-ico" style="width: 44px; height: 44px; font-size: 1.05rem; background: var(--rb-accent); border-color: var(--rb-accent); color: #ffffff;">
                <i class="fas {{ role.icon || 'fa-shield-halved' }}"></i>
              </span>
              <div>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <h5 class="fw-bold mb-0" style="font-size: 1rem; color: var(--rb-text);">{{ role.name }}</h5>
                  <span class="rb-badge rb-badge-accent font-monospace">{{ role.code }}</span>
                  <span class="rb-badge font-monospace">Scope: {{ role.scope || 'ALL' }}</span>
                </div>
                <div class="mt-1" style="font-size: 0.78rem; color: var(--rb-muted);">{{ role.description }}</div>

                <!-- Assigned Admin Accounts for this Role -->
                <div class="d-flex flex-wrap align-items-center gap-1 mt-2">
                  <span style="font-size: 0.72rem; color: var(--rb-muted); margin-right: 4px;">Tài khoản đang gán:</span>
                  <ng-container *ngIf="getAssignedAccountsForRole(role.code) as assigned">
                    <span *ngFor="let acc of assigned" class="rb-badge">
                      <i class="fas fa-user-shield" style="color: var(--rb-accent);"></i>
                      <strong>{{ acc.fullName || acc.username }}</strong>
                      <span class="font-monospace" style="color: var(--rb-muted);">&#64;{{ acc.username }}</span>
                    </span>
                    <span *ngIf="assigned.length === 0" style="font-size: 0.72rem; color: var(--rb-muted); font-style: italic;">
                      Chưa có tài khoản nào được gán
                    </span>
                  </ng-container>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Matrix Filter Toolbar -->
        <div class="rb-toolbar">
          <div class="rb-seg">
            <button type="button" class="rb-seg-btn" [class.active]="permFilter() === 'ALL'" (click)="setPermFilter('ALL')">
              Tất cả ({{ rbacModulesList.length }})
            </button>
            <button type="button" class="rb-seg-btn" [class.active]="permFilter() === 'GRANTED'" (click)="setPermFilter('GRANTED')">
              Đã cấp quyền ({{ getGrantedModuleCount(role) }})
            </button>
            <button type="button" class="rb-seg-btn" [class.active]="permFilter() === 'DENIED'" (click)="setPermFilter('DENIED')">
              Chưa cấp
            </button>
          </div>

          <div class="rb-search-wrap">
            <i class="fas fa-magnifying-glass"></i>
            <input type="text" class="rb-search"
                   [ngModel]="moduleSearch()" (ngModelChange)="moduleSearch.set($event); pageIndex.set(0)"
                   placeholder="Tìm phân hệ, mã module...">
          </div>
        </div>

        <!-- Resource x Action Matrix Table -->
        <div class="table-responsive flex-grow-1">
          <table class="rb-table">
            <thead>
              <tr>
                <th>Phân hệ tài nguyên (Resource)</th>
                <th class="text-center" style="width: 130px;">Quyền Xem</th>
                <th class="text-center" style="width: 140px;">Toàn Quyền</th>
                <th class="text-center" style="width: 100px;">Data Scope</th>
                <th>Hiệu lực nghiệp vụ</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let mod of paginatedModules">
                <td>
                  <div class="d-flex align-items-center gap-2">
                    <span class="rb-mod-ico"><i class="fas {{ mod.icon }}"></i></span>
                    <div>
                      <div class="fw-semibold" style="font-size: 0.82rem; color: var(--rb-text);">{{ mod.label }}</div>
                      <div class="font-monospace" style="font-size: 0.69rem; color: var(--rb-muted);">{{ mod.key }}</div>
                    </div>
                  </div>
                </td>
                <td class="text-center">
                  <button type="button" class="rb-toggle"
                          [class.on-view]="hasRolePermission(role, mod.key, 'VIEW')"
                          [disabled]="!canEdit || role.code === 'SUPER_ADMIN'"
                          (click)="canEdit && onTogglePermission.emit({ code: role.code, resource: mod.key, action: 'VIEW' })">
                    <i class="fas" [ngClass]="hasRolePermission(role, mod.key, 'VIEW') ? 'fa-check' : 'fa-minus'"></i>
                    <span>{{ hasRolePermission(role, mod.key, 'VIEW') ? 'Cho phép' : 'Chặn' }}</span>
                  </button>
                </td>
                <td class="text-center">
                  <button type="button" class="rb-toggle"
                          [class.on-full]="hasRolePermission(role, mod.key, 'FULL')"
                          [disabled]="!canEdit || role.code === 'SUPER_ADMIN'"
                          (click)="canEdit && onTogglePermission.emit({ code: role.code, resource: mod.key, action: 'FULL' })">
                    <i class="fas" [ngClass]="hasRolePermission(role, mod.key, 'FULL') ? 'fa-shield-halved' : 'fa-lock'"></i>
                    <span>{{ hasRolePermission(role, mod.key, 'FULL') ? 'Toàn quyền' : 'Hạn chế' }}</span>
                  </button>
                </td>
                <td class="text-center">
                  <span class="rb-badge font-monospace">{{ role.scope || 'ALL' }}</span>
                </td>
                <td style="font-size: 0.76rem;">
                  <span *ngIf="hasRolePermission(role, mod.key, 'FULL')" style="color: var(--rb-text); font-weight: 600;">
                    Xem, tạo, chỉnh sửa, duyệt &amp; quản trị đầy đủ.
                  </span>
                  <span *ngIf="hasRolePermission(role, mod.key, 'VIEW') && !hasRolePermission(role, mod.key, 'FULL')" style="color: var(--rb-secondary);">
                    Chỉ xem số liệu &amp; tra cứu (không chỉnh sửa).
                  </span>
                  <span *ngIf="!hasRolePermission(role, mod.key, 'VIEW')" style="color: var(--rb-muted); font-style: italic;">
                    Không có quyền truy cập phân hệ này.
                  </span>
                </td>
              </tr>
              <tr *ngIf="paginatedModules.length === 0">
                <td colspan="5" class="text-center py-4" style="color: var(--rb-muted); font-size: 0.8rem;">
                  Không tìm thấy phân hệ phù hợp với bộ lọc hiện tại.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="rb-footer">
          <app-table-pagination
            [totalItems]="filteredModules.length"
            [pageIndex]="pageIndex()"
            [pageSize]="pageSize()"
            itemLabel="phân hệ"
            (pageIndexChange)="pageIndex.set($event)"
            (pageSizeChange)="pageSize.set($event); pageIndex.set(0)">
          </app-table-pagination>
        </div>
      </section>
    </div>
  `
})
export class AdminRbacComponent {
  @Input() theme: 'dark' | 'light' = 'dark';
  @Input() canEdit = true;
  @Input() userAccounts: UserAccountRecord[] = [];
  @Input() rbacCategoryFilter!: WritableSignal<string>;
  @Input() filteredRbacRoles: any[] = [];
  @Input() selectedRbacRole: any;
  @Input() rbacModulesList: any[] = [];
  @Input() hasRolePermission: (role: any, resource: string, action: 'VIEW' | 'FULL') => boolean = () => false;

  @Output() onSelectRole = new EventEmitter<any>();
  @Output() onTogglePermission = new EventEmitter<{ code: string, resource: string, action: 'VIEW' | 'FULL' }>();

  pageIndex = signal<number>(0);
  pageSize = signal<number>(10);
  permFilter = signal<'ALL' | 'GRANTED' | 'DENIED'>('ALL');
  moduleSearch = signal<string>('');

  selectRole(role: any): void {
    this.pageIndex.set(0);
    this.onSelectRole.emit(role);
  }

  setPermFilter(f: 'ALL' | 'GRANTED' | 'DENIED'): void {
    this.permFilter.set(f);
    this.pageIndex.set(0);
  }

  get filteredModules(): any[] {
    const role = this.selectedRbacRole;
    const f = this.permFilter();
    const q = this.moduleSearch().trim().toLowerCase();
    return (this.rbacModulesList || []).filter(mod => {
      const granted = role ? this.hasRolePermission(role, mod.key, 'VIEW') : false;
      if (f === 'GRANTED' && !granted) return false;
      if (f === 'DENIED' && granted) return false;
      if (q && !(mod.label.toLowerCase().includes(q) || mod.key.toLowerCase().includes(q))) return false;
      return true;
    });
  }

  get paginatedModules(): any[] {
    return slicePage(this.filteredModules, this.pageIndex(), this.pageSize());
  }

  getGrantedModuleCount(role: any): number {
    if (!role || !this.rbacModulesList) return 0;
    return this.rbacModulesList.filter(m => this.hasRolePermission(role, m.key, 'VIEW')).length;
  }

  getCoveragePercent(role: any): number {
    if (!this.rbacModulesList || this.rbacModulesList.length === 0) return 0;
    return Math.round((this.getGrantedModuleCount(role) / this.rbacModulesList.length) * 100);
  }

  getAssignedAccountsForRole(roleCode: string): UserAccountRecord[] {
    const target = (roleCode || '').toUpperCase();
    return (this.userAccounts || []).filter(u => {
      const r = (u.role || '').toUpperCase();
      if (target === 'SUPER_ADMIN') return r === 'SUPER_ADMIN' || r === 'ADMIN';
      return r === target;
    });
  }
}
