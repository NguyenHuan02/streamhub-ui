import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LeaseContract, Property } from '../../../shared/models/dashboard.models';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';

@Component({
  selector: 'app-host-leases',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  styleUrl: '../agent-portal.css',
  styles: [`
    :host {
      --ls-surface: #0f172a;
      --ls-subtle: #10182b;
      --ls-card: #131d33;
      --ls-hover: #1b2847;
      --ls-border: rgba(148, 163, 184, 0.16);
      --ls-border-strong: rgba(148, 163, 184, 0.28);
      --ls-text: #f8fafc;
      --ls-secondary: #cbd5e1;
      --ls-muted: #94a3b8;
      --ls-accent: #6366f1;
      --ls-accent-hover: #4f46e5;
      --ls-accent-soft: rgba(99, 102, 241, 0.14);
      --ls-accent-border: rgba(99, 102, 241, 0.34);
      --ls-danger: #f87171;
      --ls-danger-soft: rgba(248, 113, 113, 0.12);
      --ls-danger-border: rgba(248, 113, 113, 0.28);
      --ls-success: #34d399;
      --ls-success-soft: rgba(52, 211, 153, 0.12);
      --ls-success-border: rgba(52, 211, 153, 0.28);
      display: block;
    }

    :host-context(body.theme-light) {
      --ls-surface: #ffffff;
      --ls-subtle: #f8fafc;
      --ls-card: #ffffff;
      --ls-hover: #f1f5f9;
      --ls-border: #e2e8f0;
      --ls-border-strong: #cbd5e1;
      --ls-text: #0f172a;
      --ls-secondary: #334155;
      --ls-muted: #64748b;
      --ls-accent: #4f46e5;
      --ls-accent-hover: #4338ca;
      --ls-accent-soft: rgba(79, 70, 229, 0.08);
      --ls-accent-border: rgba(79, 70, 229, 0.24);
      --ls-danger: #dc2626;
      --ls-danger-soft: rgba(220, 38, 38, 0.07);
      --ls-danger-border: rgba(220, 38, 38, 0.24);
      --ls-success: #059669;
      --ls-success-soft: rgba(5, 150, 105, 0.08);
      --ls-success-border: rgba(5, 150, 105, 0.24);
    }

    .ls-kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 14px;
      margin-bottom: 18px;
    }

    @media (max-width: 1100px) {
      .ls-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 576px) {
      .ls-kpi-grid { grid-template-columns: 1fr; }
    }

    .ls-kpi-card {
      background: var(--ls-card);
      border: 1px solid var(--ls-border);
      border-radius: 14px;
      padding: 16px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .ls-kpi-lbl { font-size: 0.73rem; font-weight: 600; color: var(--ls-muted); margin-bottom: 4px; }
    .ls-kpi-val { font-size: 1.38rem; font-weight: 700; color: var(--ls-text); letter-spacing: -0.02em; line-height: 1.15; }
    .ls-kpi-sub { font-size: 0.7rem; color: var(--ls-muted); margin-top: 4px; }

    .ls-kpi-ico {
      width: 40px;
      height: 40px;
      border-radius: 11px;
      background: var(--ls-accent-soft);
      border: 1px solid var(--ls-accent-border);
      color: var(--ls-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
      flex-shrink: 0;
    }

    .ls-panel {
      background: var(--ls-card);
      border: 1px solid var(--ls-border);
      border-radius: 16px;
      padding: 20px;
    }

    .ls-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 14px;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--ls-border);
    }

    .ls-pill-btn {
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 600;
      border: 1px solid var(--ls-border);
      background: transparent;
      color: var(--ls-muted);
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .ls-pill-btn:hover { border-color: var(--ls-border-strong); color: var(--ls-text); }
    .ls-pill-btn.active {
      background: var(--ls-accent-soft);
      border-color: var(--ls-accent-border);
      color: var(--ls-accent);
    }

    .ls-search {
      height: 34px;
      padding: 0 12px;
      border-radius: 9px;
      border: 1px solid var(--ls-border-strong);
      background: var(--ls-subtle);
      color: var(--ls-text);
      font-size: 0.78rem;
      min-width: 220px;
      outline: none;
    }

    .ls-search:focus { border-color: var(--ls-accent); }

    .ls-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 0.71rem;
      font-weight: 600;
      border: 1px solid var(--ls-border-strong);
      background: var(--ls-subtle);
      color: var(--ls-secondary);
      white-space: nowrap;
    }

    .ls-badge.accent { background: var(--ls-accent-soft); border-color: var(--ls-accent-border); color: var(--ls-accent); }
    .ls-badge.success { background: var(--ls-success-soft); border-color: var(--ls-success-border); color: var(--ls-success); }
    .ls-badge.danger { background: var(--ls-danger-soft); border-color: var(--ls-danger-border); color: var(--ls-danger); }

    .ls-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 36px;
      padding: 0 15px;
      border-radius: 9px;
      font-size: 0.79rem;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.15s ease;
      white-space: nowrap;
    }

    .ls-btn-primary { background: var(--ls-accent); border-color: var(--ls-accent); color: #ffffff; }
    .ls-btn-primary:hover { background: var(--ls-accent-hover); border-color: var(--ls-accent-hover); }
    .ls-btn-ghost { background: transparent; border-color: var(--ls-border-strong); color: var(--ls-secondary); }
    .ls-btn-ghost:hover { background: var(--ls-hover); color: var(--ls-text); }
    .ls-btn-danger { background: var(--ls-danger-soft); border-color: var(--ls-danger-border); color: var(--ls-danger); }
    .ls-btn-danger:hover { background: #dc2626; border-color: #dc2626; color: #ffffff; }

    .ls-ico-btn {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      border: 1px solid var(--ls-border);
      background: transparent;
      color: var(--ls-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .ls-ico-btn:hover { background: var(--ls-accent-soft); border-color: var(--ls-accent-border); color: var(--ls-accent); }
    .ls-ico-btn.danger:hover { background: var(--ls-danger-soft); border-color: var(--ls-danger-border); color: var(--ls-danger); }

    /* Contract Viewer Modal */
    .ls-backdrop {
      position: fixed;
      inset: 0;
      z-index: 10060;
      background: rgba(2, 6, 23, 0.72);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    :host-context(body.theme-light) .ls-backdrop {
      background: rgba(15, 23, 42, 0.42);
    }

    .ls-dialog {
      width: min(880px, 95vw);
      max-height: 90vh;
      background: var(--ls-surface);
      border: 1px solid var(--ls-border-strong);
      border-radius: 18px;
      box-shadow: 0 24px 64px -16px rgba(0, 0, 0, 0.65);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      color: var(--ls-text);
    }

    .ls-dialog-head {
      padding: 16px 24px;
      border-bottom: 1px solid var(--ls-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-shrink: 0;
    }

    .ls-dialog-body {
      padding: 20px 24px;
      background: var(--ls-subtle);
      overflow-y: auto;
      flex: 1;
    }

    .ls-dialog-foot {
      padding: 14px 24px;
      border-top: 1px solid var(--ls-border);
      background: var(--ls-surface);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      flex-shrink: 0;
    }

    .ls-doc-card {
      background: var(--ls-card);
      border: 1px solid var(--ls-border);
      border-radius: 14px;
      padding: 18px 20px;
    }

    .ls-clause-title {
      font-size: 0.78rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      color: var(--ls-accent);
      margin-bottom: 6px;
    }

    .ls-clause-text {
      font-size: 0.81rem;
      color: var(--ls-secondary);
      line-height: 1.58;
      white-space: pre-line;
    }

    .ls-kv {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 7px 0;
      border-bottom: 1px solid var(--ls-border);
      font-size: 0.79rem;
    }

    .ls-kv:last-child { border-bottom: none; padding-bottom: 0; }
    .ls-kv-k { color: var(--ls-muted); }
    .ls-kv-v { color: var(--ls-text); font-weight: 600; text-align: right; }
  `],
  template: `
    <!-- TOP KPI STRIP (100% LIVE DATA) -->
    <div class="ls-kpi-grid">
      <div class="ls-kpi-card">
        <div>
          <div class="ls-kpi-lbl">Hợp đồng đang hiệu lực</div>
          <div class="ls-kpi-val">{{ activeLeasesCount }}</div>
          <div class="ls-kpi-sub">Tổng cộng {{ leases.length }} hợp đồng</div>
        </div>
        <span class="ls-kpi-ico"><i class="fas fa-file-contract"></i></span>
      </div>

      <div class="ls-kpi-card">
        <div>
          <div class="ls-kpi-lbl">Tổng tiền cọc đang giữ</div>
          <div class="ls-kpi-val font-monospace">{{ totalDepositHeld | number }}đ</div>
          <div class="ls-kpi-sub">Từ các hợp đồng đang hiệu lực</div>
        </div>
        <span class="ls-kpi-ico"><i class="fas fa-vault"></i></span>
      </div>

      <div class="ls-kpi-card">
        <div>
          <div class="ls-kpi-lbl">Doanh thu thuê / tháng</div>
          <div class="ls-kpi-val font-monospace">{{ totalMonthlyRent | number }}đ</div>
          <div class="ls-kpi-sub">Dòng tiền định kỳ từ hợp đồng</div>
        </div>
        <span class="ls-kpi-ico"><i class="fas fa-coins"></i></span>
      </div>

      <div class="ls-kpi-card">
        <div>
          <div class="ls-kpi-lbl">Sắp hết hạn (≤ 30 ngày)</div>
          <div class="ls-kpi-val">{{ expiringLeasesCount() }}</div>
          <div class="ls-kpi-sub">Cần liên hệ gia hạn hoặc thanh lý</div>
        </div>
        <span class="ls-kpi-ico"><i class="fas fa-clock"></i></span>
      </div>
    </div>

    <!-- MAIN TABLE PANEL -->
    <div class="ls-panel">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
        <div>
          <h5 class="fw-bold mb-1" style="font-size: 1rem; color: var(--ls-text);">
            <i class="fas fa-file-signature me-2" style="color: var(--ls-accent);"></i>Quản lý hợp đồng thuê dài hạn &amp; điều khoản
          </h5>
          <div style="font-size: 0.76rem; color: var(--ls-muted);">
            Lưu trữ đầy đủ thông tin Bên A/Bên B, đơn giá điện nước, tài sản bàn giao và toàn văn điều khoản pháp lý
          </div>
        </div>
        <button *ngIf="hasPermission('LEASE_CREATE')" type="button" class="ls-btn ls-btn-primary" (click)="onOpenAddLease.emit()">
          <i class="fas fa-plus"></i>
          <span>Tạo hợp đồng mới</span>
        </button>
      </div>

      <!-- Filter Toolbar -->
      <div class="ls-toolbar">
        <div class="d-flex align-items-center gap-2 flex-wrap">
          <button type="button" class="ls-pill-btn" [class.active]="statusFilter === 'ALL'" (click)="setStatusFilter('ALL')">
            Tất cả ({{ leases.length }})
          </button>
          <button type="button" class="ls-pill-btn" [class.active]="statusFilter === 'ACTIVE'" (click)="setStatusFilter('ACTIVE')">
            Hiệu lực ({{ activeLeasesCount }})
          </button>
          <button type="button" class="ls-pill-btn" [class.active]="statusFilter === 'EXPIRING'" (click)="setStatusFilter('EXPIRING')">
            Sắp hết hạn ({{ expiringLeasesCount() }})
          </button>
          <button type="button" class="ls-pill-btn" [class.active]="statusFilter === 'TERMINATED'" (click)="setStatusFilter('TERMINATED')">
            Đã thanh lý ({{ terminatedLeasesCount }})
          </button>
        </div>

        <input
          type="text"
          class="ls-search"
          [(ngModel)]="searchQuery"
          (ngModelChange)="pageIndex.set(0)"
          placeholder="Tìm mã HĐ, số phòng, tên / SĐT khách...">
      </div>

      <div class="table-responsive">
        <table class="table table-modern align-middle">
          <thead>
            <tr>
              <th>Số hợp đồng</th>
              <th>Phòng</th>
              <th>Khách thuê (Bên B)</th>
              <th>SĐT / CCCD</th>
              <th>Thời hạn &amp; chu kỳ</th>
              <th class="text-end">Giá thuê / tháng</th>
              <th class="text-end">Tiền cọc</th>
              <th>Còn lại</th>
              <th>Trạng thái</th>
              <th class="text-end">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngIf="filteredLeases.length === 0">
              <td colspan="10" class="text-center py-5" style="color: var(--ls-muted); font-size: 0.82rem;">
                <i class="fas fa-file-contract fa-2x mb-2 d-block" style="opacity: 0.5; color: var(--ls-accent);"></i>
                Chưa có hợp đồng thuê nào phù hợp bộ lọc.
                <div class="mt-3" *ngIf="leases.length === 0 && hasPermission('LEASE_CREATE')">
                  <button type="button" class="ls-btn ls-btn-primary" (click)="onOpenAddLease.emit()">
                    <i class="fas fa-plus"></i> Tạo hợp đồng đầu tiên
                  </button>
                </div>
              </td>
            </tr>

            <tr *ngFor="let lease of paginatedLeases()" style="cursor: pointer;" (click)="openContractViewer(lease)">
              <td class="font-monospace fw-bold" style="color: var(--ls-accent);">{{ lease.contractCode }}</td>
              <td class="fw-bold">Phòng {{ lease.roomNumber }}</td>
              <td>
                <div class="fw-semibold">{{ lease.tenantName }}</div>
                <div class="micro-text text-secondary">{{ lease.occupantsCount || 1 }} người lưu trú</div>
              </td>
              <td class="micro-text font-monospace">
                <div>{{ lease.phone }}</div>
                <div class="text-secondary">{{ lease.identityCard || 'Chưa cập nhật CCCD' }}</div>
              </td>
              <td class="micro-text">
                <div class="font-monospace">{{ lease.startDate }} → {{ lease.endDate }}</div>
                <div class="text-secondary">Đóng {{ lease.paymentCycleMonths || 1 }} tháng/lần · Hạn ngày {{ lease.paymentDueDay || 5 }}</div>
              </td>
              <td class="fw-bold font-monospace text-end">{{ lease.monthlyRent | number }}đ</td>
              <td class="fw-semibold font-monospace text-end">{{ lease.depositAmount | number }}đ</td>
              <td>
                <span class="ls-badge font-monospace"
                  [ngClass]="lease.status === 'TERMINATED' ? '' : (getDaysRemaining(lease) <= 30 ? 'danger' : 'accent')">
                  {{ lease.status === 'TERMINATED' ? 'Đã kết thúc' : 'Còn ' + getDaysRemaining(lease) + ' ngày' }}
                </span>
              </td>
              <td>
                <span class="ls-badge"
                  [ngClass]="lease.status === 'TERMINATED' ? 'danger' : (getDaysRemaining(lease) <= 30 ? 'accent' : 'success')">
                  {{ lease.status === 'TERMINATED' ? 'Đã thanh lý' : (getDaysRemaining(lease) <= 30 ? 'Sắp hết hạn' : 'Hiệu lực') }}
                </span>
              </td>
              <td class="text-end" (click)="$event.stopPropagation()">
                <div class="d-inline-flex align-items-center gap-1">
                  <button type="button" class="ls-ico-btn" title="Xem &amp; In toàn văn hợp đồng" (click)="openContractViewer(lease)">
                    <i class="fas fa-eye" style="font-size: 0.76rem;"></i>
                  </button>
                  <button *ngIf="lease.status !== 'TERMINATED' && (hasPermission('LEASE_CREATE') || hasPermission('LEASE_DELETE'))"
                    type="button" class="ls-ico-btn" title="Thanh lý hợp đồng" (click)="onTerminateLease.emit(lease)">
                    <i class="fas fa-file-circle-check" style="font-size: 0.76rem;"></i>
                  </button>
                  <button *ngIf="hasPermission('LEASE_DELETE')"
                    type="button" class="ls-ico-btn danger" title="Xóa hợp đồng" (click)="onDeleteLease.emit(lease)">
                    <i class="fas fa-trash-can" style="font-size: 0.74rem;"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <app-table-pagination
          [totalItems]="filteredLeases.length"
          [pageIndex]="pageIndex()"
          [pageSize]="pageSize()"
          itemLabel="hợp đồng"
          (pageIndexChange)="pageIndex.set($event)"
          (pageSizeChange)="pageSize.set($event); pageIndex.set(0)">
        </app-table-pagination>
      </div>
    </div>

    <!-- FULL CONTRACT VIEWER & PRINT MODAL -->
    <div class="ls-backdrop" *ngIf="selectedLease() as l" (click)="selectedLease.set(null)">
      <div class="ls-dialog" (click)="$event.stopPropagation()">
        <div class="ls-dialog-head">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <span class="ls-kpi-ico"><i class="fas fa-file-signature"></i></span>
            <div class="min-w-0">
              <div class="d-flex align-items-center gap-2 flex-wrap">
                <h5 class="fw-bold mb-0" style="font-size: 1.02rem; color: var(--ls-text);">Hợp đồng thuê phòng #{{ l.roomNumber }}</h5>
                <span class="ls-badge accent font-monospace">{{ l.contractCode }}</span>
                <span class="ls-badge" [ngClass]="l.status === 'TERMINATED' ? 'danger' : 'success'">
                  {{ l.status === 'TERMINATED' ? 'Đã thanh lý' : 'Đang hiệu lực' }}
                </span>
              </div>
              <div style="font-size: 0.75rem; color: var(--ls-muted); margin-top: 2px;">
                {{ selectedProperty?.name || 'Cơ sở lưu trú SmartStay' }} · Hiệu lực {{ l.startDate }} → {{ l.endDate }}
              </div>
            </div>
          </div>
          <button type="button" class="ls-ico-btn" (click)="selectedLease.set(null)" title="Đóng">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <div class="ls-dialog-body">
          <!-- Legal Title Banner -->
          <div class="ls-doc-card text-center mb-3" style="padding: 14px 18px;">
            <div style="font-size: 0.72rem; font-weight: 700; letter-spacing: 0.06em; color: var(--ls-muted);">
              CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM · Độc lập - Tự do - Hạnh phúc
            </div>
            <div style="font-size: 1.05rem; font-weight: 800; color: var(--ls-text); margin-top: 4px;">
              HỢP ĐỒNG THUÊ PHÒNG LƯU TRÚ DÀI HẠN
            </div>
            <div style="font-size: 0.75rem; color: var(--ls-muted); margin-top: 2px;" class="font-monospace">
              Số hợp đồng: {{ l.contractCode }} · Ngày hiệu lực: {{ l.startDate }}
            </div>
          </div>

          <!-- Parties 2-Col -->
          <div class="row g-3 mb-3">
            <div class="col-12 col-md-6">
              <div class="ls-doc-card h-100">
                <div class="ls-clause-title">Bên A — Bên cho thuê</div>
                <div class="ls-kv"><span class="ls-kv-k">Cơ sở lưu trú</span><span class="ls-kv-v">{{ selectedProperty?.name || 'SmartStay Partner' }}</span></div>
                <div class="ls-kv"><span class="ls-kv-k">Đại diện</span><span class="ls-kv-v">{{ l.landlordName || 'Chủ cơ sở' }}</span></div>
                <div class="ls-kv"><span class="ls-kv-k">Số điện thoại</span><span class="ls-kv-v font-monospace">{{ l.landlordPhone || selectedProperty?.phone || '—' }}</span></div>
                <div class="ls-kv"><span class="ls-kv-k">Địa chỉ cơ sở</span><span class="ls-kv-v" style="max-width: 65%;">{{ selectedProperty?.address || '—' }}</span></div>
              </div>
            </div>
            <div class="col-12 col-md-6">
              <div class="ls-doc-card h-100">
                <div class="ls-clause-title">Bên B — Bên thuê phòng</div>
                <div class="ls-kv"><span class="ls-kv-k">Họ và tên</span><span class="ls-kv-v">{{ l.tenantName }}</span></div>
                <div class="ls-kv"><span class="ls-kv-k">Số điện thoại</span><span class="ls-kv-v font-monospace">{{ l.phone }}</span></div>
                <div class="ls-kv"><span class="ls-kv-k">CCCD / Hộ chiếu</span><span class="ls-kv-v font-monospace">{{ l.identityCard || 'Chưa cập nhật' }}</span></div>
                <div class="ls-kv"><span class="ls-kv-k">Thường trú / Số người</span><span class="ls-kv-v" style="max-width: 65%;">{{ l.tenantAddress || '—' }} ({{ l.occupantsCount || 1 }} người)</span></div>
              </div>
            </div>
          </div>

          <!-- Clauses 1 & 2: Pricing & Utilities -->
          <div class="ls-doc-card mb-3">
            <div class="ls-clause-title">Điều 1 &amp; 2 · Thời hạn thuê, giá phòng &amp; biểu phí dịch vụ</div>
            <div class="row g-3 mt-1">
              <div class="col-12 col-md-6">
                <div class="ls-kv"><span class="ls-kv-k">Phòng cho thuê</span><span class="ls-kv-v">Phòng {{ l.roomNumber }}</span></div>
                <div class="ls-kv"><span class="ls-kv-k">Thời hạn hợp đồng</span><span class="ls-kv-v font-monospace">{{ l.startDate }} → {{ l.endDate }}</span></div>
                <div class="ls-kv"><span class="ls-kv-k">Chu kỳ &amp; hạn thanh toán</span><span class="ls-kv-v">{{ l.paymentCycleMonths || 1 }} tháng/lần · Ngày {{ l.paymentDueDay || 5 }}</span></div>
                <div class="ls-kv"><span class="ls-kv-k">Báo trước chấm dứt</span><span class="ls-kv-v font-monospace">{{ l.noticePeriodDays ?? 30 }} ngày</span></div>
              </div>
              <div class="col-12 col-md-6">
                <div class="ls-kv"><span class="ls-kv-k">Tiền thuê hàng tháng</span><span class="ls-kv-v font-monospace" style="color: var(--ls-accent);">{{ l.monthlyRent | number }}đ/tháng</span></div>
                <div class="ls-kv"><span class="ls-kv-k">Tiền đặt cọc</span><span class="ls-kv-v font-monospace">{{ l.depositAmount | number }}đ</span></div>
                <div class="ls-kv"><span class="ls-kv-k">Đơn giá Điện / Nước</span><span class="ls-kv-v font-monospace">{{ (l.electricityRate ?? 3500) | number }}đ/kWh · {{ (l.waterRate ?? 20000) | number }}đ/m³</span></div>
                <div class="ls-kv"><span class="ls-kv-k">Phí dịch vụ / Wifi / Rác</span><span class="ls-kv-v font-monospace">{{ (l.serviceFee ?? 0) | number }}đ/tháng</span></div>
              </div>
            </div>
          </div>

          <!-- Clauses 3, 4, 5, 6 -->
          <div class="ls-doc-card d-flex flex-column gap-3">
            <div>
              <div class="ls-clause-title">Điều 3 · Quy định tiền đặt cọc &amp; hoàn trả</div>
              <div class="ls-clause-text">{{ l.depositPolicy || 'Hoàn trả 100% tiền cọc sau khi thanh lý đúng hạn, thanh toán đủ chi phí điện nước và bàn giao nguyên trạng phòng.' }}</div>
            </div>
            <div style="border-top: 1px solid var(--ls-border); padding-top: 12px;">
              <div class="ls-clause-title">Điều 4 · Danh mục tài sản &amp; nội thất bàn giao</div>
              <div class="ls-clause-text">{{ l.handoverAssets || 'Bàn giao đầy đủ nội thất tiêu chuẩn của phòng kèm chìa khóa và thẻ từ.' }}</div>
            </div>
            <div style="border-top: 1px solid var(--ls-border); padding-top: 12px;">
              <div class="ls-clause-title">Điều 5 · Nội quy lưu trú &amp; trách nhiệm các bên</div>
              <div class="ls-clause-text">{{ l.houseRules || 'Tuân thủ nội quy cơ sở, giữ gìn vệ sinh chung, đảm bảo an toàn PCCC và đăng ký tạm trú theo quy định.' }}</div>
            </div>
            <div style="border-top: 1px solid var(--ls-border); padding-top: 12px;">
              <div class="ls-clause-title">Điều 6 · Điều khoản chung &amp; cam kết thỏa thuận</div>
              <div class="ls-clause-text">{{ l.termsAndConditions || 'Hai bên cam kết thực hiện đúng các điều khoản đã thỏa thuận trong hợp đồng này.' }}</div>
            </div>

            <!-- Electronic Signatures Block -->
            <div *ngIf="l.landlordSignature || l.tenantSignature" style="border-top: 1px solid var(--ls-border); padding-top: 12px; margin-top: 12px;">
              <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
                <div class="ls-clause-title mb-0">Xác thực chữ ký điện tử hai bên</div>
                <span *ngIf="l.signedAt" class="ls-badge accent font-monospace">
                  <i class="fas fa-check-double"></i> Đã ký lúc {{ l.signedAt | date:'dd/MM/yyyy HH:mm' }}
                </span>
              </div>
              <div class="row g-3">
                <div class="col-12 col-sm-6">
                  <div style="border: 1px solid var(--ls-border); border-radius: 10px; padding: 10px; text-align: center;">
                    <div style="font-size: 0.72rem; font-weight: 700; color: var(--ls-muted); text-transform: uppercase;">Đại diện Bên A (Cho thuê)</div>
                    <div style="background: #ffffff; border-radius: 8px; padding: 6px; margin: 8px 0; min-height: 82px; display: flex; align-items: center; justify-content: center;">
                      <img *ngIf="l.landlordSignature" [src]="l.landlordSignature" alt="Chữ ký Bên A" style="max-height: 76px; max-width: 100%; object-fit: contain;">
                      <span *ngIf="!l.landlordSignature" style="font-size: 0.72rem; color: #94a3b8;">Chưa ký điện tử</span>
                    </div>
                    <div style="font-size: 0.78rem; font-weight: 700; color: var(--ls-text);">{{ l.landlordName || 'Chủ cơ sở' }}</div>
                  </div>
                </div>
                <div class="col-12 col-sm-6">
                  <div style="border: 1px solid var(--ls-border); border-radius: 10px; padding: 10px; text-align: center;">
                    <div style="font-size: 0.72rem; font-weight: 700; color: var(--ls-muted); text-transform: uppercase;">Đại diện Bên B (Khách thuê)</div>
                    <div style="background: #ffffff; border-radius: 8px; padding: 6px; margin: 8px 0; min-height: 82px; display: flex; align-items: center; justify-content: center;">
                      <img *ngIf="l.tenantSignature" [src]="l.tenantSignature" alt="Chữ ký Bên B" style="max-height: 76px; max-width: 100%; object-fit: contain;">
                      <span *ngIf="!l.tenantSignature" style="font-size: 0.72rem; color: #94a3b8;">Chưa ký điện tử</span>
                    </div>
                    <div style="font-size: 0.78rem; font-weight: 700; color: var(--ls-text);">{{ l.tenantName }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="ls-dialog-foot">
          <button type="button" class="ls-btn ls-btn-ghost" (click)="selectedLease.set(null)">Đóng</button>
          <div class="d-flex align-items-center gap-2">
            <button *ngIf="l.status !== 'TERMINATED' && (hasPermission('LEASE_CREATE') || hasPermission('LEASE_DELETE'))"
              type="button" class="ls-btn ls-btn-danger" (click)="onTerminateLease.emit(l); selectedLease.set(null)">
              <i class="fas fa-file-circle-check"></i>
              <span>Thanh lý hợp đồng</span>
            </button>
            <button type="button" class="ls-btn ls-btn-primary" (click)="printLeaseContract(l)">
              <i class="fas fa-print"></i>
              <span>In / Lưu PDF hợp đồng</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class HostLeasesComponent {
  @Input() hasPermission!: (actionCode: string) => boolean;
  @Input() leases: LeaseContract[] = [];
  @Input() selectedProperty: Property | null = null;
  @Input() expiringLeasesCount: () => number = () => 0;

  @Output() onOpenAddLease = new EventEmitter<void>();
  @Output() onTerminateLease = new EventEmitter<LeaseContract>();
  @Output() onDeleteLease = new EventEmitter<LeaseContract>();

  pageIndex = signal<number>(0);
  pageSize = signal<number>(10);
  selectedLease = signal<LeaseContract | null>(null);

  statusFilter: 'ALL' | 'ACTIVE' | 'EXPIRING' | 'TERMINATED' = 'ALL';
  searchQuery = '';

  get activeLeasesCount(): number {
    return (this.leases || []).filter(l => l.status !== 'TERMINATED' && l.status !== 'EXPIRED').length;
  }

  get terminatedLeasesCount(): number {
    return (this.leases || []).filter(l => l.status === 'TERMINATED' || l.status === 'EXPIRED').length;
  }

  get totalDepositHeld(): number {
    return (this.leases || [])
      .filter(l => l.status !== 'TERMINATED' && l.status !== 'EXPIRED')
      .reduce((sum, l) => sum + (Number(l.depositAmount) || 0), 0);
  }

  get totalMonthlyRent(): number {
    return (this.leases || [])
      .filter(l => l.status !== 'TERMINATED' && l.status !== 'EXPIRED')
      .reduce((sum, l) => sum + (Number(l.monthlyRent) || 0), 0);
  }

  get filteredLeases(): LeaseContract[] {
    const q = (this.searchQuery || '').trim().toLowerCase();
    return (this.leases || []).filter(l => {
      if (this.statusFilter === 'ACTIVE' && (l.status === 'TERMINATED' || l.status === 'EXPIRED')) return false;
      if (this.statusFilter === 'TERMINATED' && l.status !== 'TERMINATED' && l.status !== 'EXPIRED') return false;
      if (this.statusFilter === 'EXPIRING' && (l.status === 'TERMINATED' || l.status === 'EXPIRED' || this.getDaysRemaining(l) > 30)) return false;
      if (q) {
        const hay = `${l.contractCode || ''} ${l.roomNumber || ''} ${l.tenantName || ''} ${l.phone || ''} ${l.identityCard || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  }

  setStatusFilter(s: 'ALL' | 'ACTIVE' | 'EXPIRING' | 'TERMINATED'): void {
    this.statusFilter = s;
    this.pageIndex.set(0);
  }

  paginatedLeases(): LeaseContract[] {
    return slicePage(this.filteredLeases, this.pageIndex(), this.pageSize());
  }

  getDaysRemaining(lease: LeaseContract): number {
    if (lease.daysRemaining !== undefined && lease.daysRemaining !== null) {
      return Number(lease.daysRemaining);
    }
    if (!lease.endDate) return 0;
    const diff = new Date(lease.endDate).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / 86400000));
  }

  openContractViewer(lease: LeaseContract): void {
    this.selectedLease.set(lease);
  }

  printLeaseContract(l: LeaseContract): void {
    const fmt = (n: any) => (Number(n) || 0).toLocaleString('vi-VN');
    const esc = (s: any) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Hợp đồng ${esc(l.contractCode)}</title>
      <style>
        body { font-family: "Times New Roman", serif; color: #111; line-height: 1.55; margin: 28px 36px; font-size: 13.5px; }
        .center { text-align: center; }
        h1 { font-size: 18px; margin: 8px 0 4px; text-transform: uppercase; }
        h2 { font-size: 14px; margin: 14px 0 6px; text-transform: uppercase; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin: 10px 0; }
        .box { border: 1px solid #cbd5e1; padding: 10px 14px; border-radius: 6px; }
        .pre { white-space: pre-line; }
        .signs { display: grid; grid-template-columns: 1fr 1fr; text-align: center; margin-top: 32px; }
        .sign-space { height: 70px; }
      </style></head><body>
      <div class="center">
        <div><strong>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</strong></div>
        <div><strong>Độc lập - Tự do - Hạnh phúc</strong></div>
        <div>──────────</div>
        <h1>HỢP ĐỒNG THUÊ PHÒNG LƯU TRÚ DÀI HẠN</h1>
        <div>Số: <strong>${esc(l.contractCode)}</strong> · Ngày hiệu lực: ${esc(l.startDate)}</div>
      </div>
      <div class="grid">
        <div class="box">
          <strong>BÊN A (BÊN CHO THUÊ)</strong><br>
          Cơ sở: ${esc(this.selectedProperty?.name || 'SmartStay Partner')}<br>
          Đại diện: ${esc(l.landlordName || 'Chủ cơ sở')}<br>
          SĐT: ${esc(l.landlordPhone || this.selectedProperty?.phone || '—')}<br>
          Địa chỉ: ${esc(this.selectedProperty?.address || '—')}
        </div>
        <div class="box">
          <strong>BÊN B (BÊN THUÊ PHÒNG)</strong><br>
          Họ tên: <strong>${esc(l.tenantName)}</strong><br>
          SĐT: ${esc(l.phone)} · CCCD: ${esc(l.identityCard || '—')}<br>
          Địa chỉ: ${esc(l.tenantAddress || '—')}<br>
          Số người ở: ${l.occupantsCount || 1} người
        </div>
      </div>
      <h2>Điều 1. Đối tượng &amp; Thời hạn thuê</h2>
      <div>Bên A đồng ý cho Bên B thuê <strong>Phòng ${esc(l.roomNumber)}</strong> từ ngày <strong>${esc(l.startDate)}</strong> đến ngày <strong>${esc(l.endDate)}</strong>. Hai bên cần thông báo trước ít nhất <strong>${l.noticePeriodDays ?? 30} ngày</strong> nếu chấm dứt hợp đồng trước hạn.</div>
      <h2>Điều 2. Giá thuê, Tiền cọc &amp; Biểu phí dịch vụ</h2>
      <div>
        • Tiền thuê phòng: <strong>${fmt(l.monthlyRent)} VNĐ/tháng</strong> (Thanh toán ${l.paymentCycleMonths || 1} tháng/lần, hạn trước ngày ${l.paymentDueDay || 5} hàng tháng).<br>
        • Tiền đặt cọc: <strong>${fmt(l.depositAmount)} VNĐ</strong>.<br>
        • Đơn giá điện: <strong>${fmt(l.electricityRate ?? 3500)} đ/kWh</strong> · Đơn giá nước: <strong>${fmt(l.waterRate ?? 20000)} đ/m³</strong> · Phí dịch vụ/Wifi: <strong>${fmt(l.serviceFee ?? 0)} đ/tháng</strong>.
      </div>
      <h2>Điều 3. Quy định tiền đặt cọc &amp; hoàn trả</h2>
      <div class="pre">${esc(l.depositPolicy || 'Hoàn trả 100% tiền cọc sau khi thanh lý đúng hạn và bàn giao nguyên trạng phòng.')}</div>
      <h2>Điều 4. Tài sản &amp; nội thất bàn giao</h2>
      <div class="pre">${esc(l.handoverAssets || 'Bàn giao đầy đủ nội thất tiêu chuẩn của phòng kèm chìa khóa.')}</div>
      <h2>Điều 5. Nội quy lưu trú</h2>
      <div class="pre">${esc(l.houseRules || 'Tuân thủ nội quy cơ sở, PCCC và khai báo tạm trú theo quy định.')}</div>
      <h2>Điều 6. Điều khoản chung &amp; cam kết</h2>
      <div class="pre">${esc(l.termsAndConditions || 'Hai bên cam kết thực hiện đúng các điều khoản đã ký kết.')}</div>
      <div class="signs">
        <div>
          <strong>ĐẠI DIỆN BÊN A</strong><br>
          <em>(Ký và ghi rõ họ tên)</em>
          <div class="sign-space" style="display:flex;align-items:center;justify-content:center;">
            ${l.landlordSignature ? `<img src="${l.landlordSignature}" style="max-height:66px;max-width:220px;object-fit:contain;">` : ''}
          </div>
          <div><strong>${esc(l.landlordName || '')}</strong></div>
        </div>
        <div>
          <strong>ĐẠI DIỆN BÊN B</strong><br>
          <em>(Ký và ghi rõ họ tên)</em>
          <div class="sign-space" style="display:flex;align-items:center;justify-content:center;">
            ${l.tenantSignature ? `<img src="${l.tenantSignature}" style="max-height:66px;max-width:220px;object-fit:contain;">` : ''}
          </div>
          <div><strong>${esc(l.tenantName)}</strong></div>
        </div>
      </div>
      <script>window.onload = () => { window.print(); };</script>
      </body></html>`;
    const win = window.open('', '_blank', 'width=900,height=780');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    }
  }
}
