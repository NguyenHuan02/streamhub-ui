import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  HousekeepingTask,
  MaintenanceTicket,
  Room,
  AgentStaffMember
} from '../../../shared/models/dashboard.models';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';

@Component({
  selector: 'app-host-housekeeping',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  styleUrl: '../agent-portal.css',
  styles: [`
    :host {
      --hk-surface: #0f172a;
      --hk-card: #131d33;
      --hk-subtle: #10182b;
      --hk-item: #16213a;
      --hk-hover: #1b2847;
      --hk-border: rgba(148, 163, 184, 0.16);
      --hk-border-strong: rgba(148, 163, 184, 0.28);
      --hk-text: #f8fafc;
      --hk-secondary: #cbd5e1;
      --hk-muted: #94a3b8;
      --hk-accent: #6366f1;
      --hk-accent-hover: #4f46e5;
      --hk-accent-soft: rgba(99, 102, 241, 0.14);
      --hk-accent-border: rgba(99, 102, 241, 0.34);
      --hk-danger: #f87171;
      --hk-danger-soft: rgba(248, 113, 113, 0.12);
      --hk-danger-border: rgba(248, 113, 113, 0.28);
      --hk-success: #34d399;
      --hk-success-soft: rgba(52, 211, 153, 0.12);
      --hk-success-border: rgba(52, 211, 153, 0.28);
      display: block;
    }

    :host-context(body.theme-light) {
      --hk-surface: #ffffff;
      --hk-card: #ffffff;
      --hk-subtle: #f8fafc;
      --hk-item: #ffffff;
      --hk-hover: #f1f5f9;
      --hk-border: #e2e8f0;
      --hk-border-strong: #cbd5e1;
      --hk-text: #0f172a;
      --hk-secondary: #334155;
      --hk-muted: #64748b;
      --hk-accent: #4f46e5;
      --hk-accent-hover: #4338ca;
      --hk-accent-soft: rgba(79, 70, 229, 0.08);
      --hk-accent-border: rgba(79, 70, 229, 0.24);
      --hk-danger: #dc2626;
      --hk-danger-soft: rgba(220, 38, 38, 0.07);
      --hk-danger-border: rgba(220, 38, 38, 0.22);
      --hk-success: #059669;
      --hk-success-soft: rgba(5, 150, 105, 0.08);
      --hk-success-border: rgba(5, 150, 105, 0.24);
    }

    .hk-kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 14px;
      margin-bottom: 18px;
    }

    @media (max-width: 1100px) {
      .hk-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }

    @media (max-width: 576px) {
      .hk-kpi-grid { grid-template-columns: 1fr; }
    }

    .hk-kpi-card {
      background: var(--hk-card);
      border: 1px solid var(--hk-border);
      border-radius: 14px;
      padding: 16px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      transition: border-color 0.16s ease, transform 0.16s ease;
    }

    .hk-kpi-card:hover {
      border-color: var(--hk-border-strong);
      transform: translateY(-1px);
    }

    .hk-kpi-label {
      font-size: 0.74rem;
      font-weight: 600;
      color: var(--hk-muted);
      margin-bottom: 5px;
    }

    .hk-kpi-val {
      font-size: 1.45rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--hk-text);
      line-height: 1.1;
    }

    .hk-kpi-sub {
      font-size: 0.71rem;
      color: var(--hk-muted);
      margin-top: 4px;
    }

    .hk-kpi-ico {
      width: 40px;
      height: 40px;
      border-radius: 11px;
      background: var(--hk-accent-soft);
      border: 1px solid var(--hk-accent-border);
      color: var(--hk-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
      flex-shrink: 0;
    }

    .hk-panel {
      background: var(--hk-card);
      border: 1px solid var(--hk-border);
      border-radius: 16px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      height: 100%;
    }

    .hk-panel-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 12px;
      flex-wrap: wrap;
    }

    .hk-panel-title {
      font-size: 1rem;
      font-weight: 700;
      letter-spacing: -0.015em;
      color: var(--hk-text);
      margin: 0;
    }

    .hk-panel-ico {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: var(--hk-accent-soft);
      border: 1px solid var(--hk-accent-border);
      color: var(--hk-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.86rem;
      flex-shrink: 0;
    }

    .hk-panel-sub {
      font-size: 0.75rem;
      color: var(--hk-muted);
      margin-top: 2px;
    }

    /* Hyperlink to History Popup */
    .hk-history-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.76rem;
      font-weight: 600;
      color: var(--hk-accent);
      text-decoration: none;
      background: transparent;
      border: none;
      padding: 4px 0;
      cursor: pointer;
      transition: opacity 0.15s ease, color 0.15s ease;
    }

    .hk-history-link:hover {
      color: var(--hk-accent-hover);
      text-decoration: underline;
    }

    .hk-history-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      height: 19px;
      padding: 0 6px;
      border-radius: 999px;
      font-size: 0.69rem;
      font-weight: 700;
      background: var(--hk-accent-soft);
      border: 1px solid var(--hk-accent-border);
      color: var(--hk-accent);
    }

    .hk-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 7px 14px;
      border-radius: 9px;
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
      white-space: nowrap;
    }

    .hk-btn-sm {
      padding: 5px 11px;
      font-size: 0.74rem;
      border-radius: 8px;
    }

    .hk-btn-primary {
      background: var(--hk-accent);
      color: #ffffff;
      border-color: var(--hk-accent);
    }

    .hk-btn-primary:hover {
      background: var(--hk-accent-hover);
      border-color: var(--hk-accent-hover);
    }

    .hk-btn-ghost {
      background: transparent;
      color: var(--hk-secondary);
      border-color: var(--hk-border-strong);
    }

    .hk-btn-ghost:hover {
      background: var(--hk-hover);
      color: var(--hk-text);
    }

    .hk-btn-danger-ico {
      width: 30px;
      height: 30px;
      padding: 0;
      border-radius: 8px;
      background: transparent;
      border: 1px solid var(--hk-border);
      color: var(--hk-muted);
    }

    .hk-btn-danger-ico:hover {
      background: var(--hk-danger-soft);
      border-color: var(--hk-danger-border);
      color: var(--hk-danger);
    }

    .hk-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 14px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--hk-border);
    }

    .hk-pills {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .hk-pill {
      padding: 5px 11px;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 600;
      border: 1px solid var(--hk-border);
      background: transparent;
      color: var(--hk-muted);
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .hk-pill:hover {
      border-color: var(--hk-border-strong);
      color: var(--hk-text);
    }

    .hk-pill.active {
      background: var(--hk-accent-soft);
      border-color: var(--hk-accent-border);
      color: var(--hk-accent);
    }

    .hk-search {
      height: 32px;
      padding: 0 11px;
      border-radius: 8px;
      border: 1px solid var(--hk-border-strong);
      background: var(--hk-subtle);
      color: var(--hk-text);
      font-size: 0.77rem;
      min-width: 165px;
      outline: none;
    }

    .hk-search:focus {
      border-color: var(--hk-accent);
    }

    .hk-creator {
      background: var(--hk-subtle);
      border: 1px solid var(--hk-accent-border);
      border-radius: 12px;
      padding: 14px;
      margin-bottom: 14px;
    }

    .hk-label {
      display: block;
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--hk-secondary);
      margin-bottom: 4px;
    }

    .hk-input, .hk-select {
      width: 100%;
      height: 34px;
      padding: 0 10px;
      border-radius: 8px;
      border: 1px solid var(--hk-border-strong);
      background: var(--hk-card);
      color: var(--hk-text);
      font-size: 0.78rem;
      outline: none;
    }

    .hk-input:focus, .hk-select:focus {
      border-color: var(--hk-accent);
    }

    .hk-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      flex: 1;
    }

    .hk-item {
      background: var(--hk-item);
      border: 1px solid var(--hk-border);
      border-radius: 12px;
      padding: 14px 15px;
      transition: border-color 0.15s ease, background 0.15s ease;
    }

    .hk-item:hover {
      border-color: var(--hk-border-strong);
    }

    .hk-room-tag {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.9rem;
      font-weight: 700;
      color: var(--hk-text);
    }

    .hk-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 0.7rem;
      font-weight: 600;
      border: 1px solid var(--hk-border);
      background: var(--hk-subtle);
      color: var(--hk-secondary);
      white-space: nowrap;
    }

    .hk-badge-accent {
      background: var(--hk-accent-soft);
      border-color: var(--hk-accent-border);
      color: var(--hk-accent);
    }

    .hk-badge-done {
      background: var(--hk-success-soft);
      border-color: var(--hk-success-border);
      color: var(--hk-success);
    }

    .hk-badge-urgent {
      background: var(--hk-danger-soft);
      border-color: var(--hk-danger-border);
      color: var(--hk-danger);
    }

    .hk-meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      font-size: 0.75rem;
      color: var(--hk-muted);
      margin-top: 8px;
    }

    .hk-inline-select {
      height: 28px;
      padding: 0 8px;
      border-radius: 7px;
      border: 1px solid var(--hk-border-strong);
      background: var(--hk-subtle);
      color: var(--hk-text);
      font-size: 0.74rem;
      font-weight: 500;
      outline: none;
      max-width: 190px;
    }

    .hk-inline-select:focus {
      border-color: var(--hk-accent);
    }

    .hk-notes {
      font-size: 0.76rem;
      color: var(--hk-secondary);
      margin-top: 7px;
      line-height: 1.45;
    }

    .hk-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-top: 11px;
      padding-top: 10px;
      border-top: 1px solid var(--hk-border);
      flex-wrap: wrap;
    }

    .hk-empty {
      padding: 36px 20px;
      text-align: center;
      border: 1px dashed var(--hk-border-strong);
      border-radius: 12px;
      background: var(--hk-subtle);
      color: var(--hk-muted);
      font-size: 0.8rem;
    }

    .hk-empty i {
      font-size: 1.55rem;
      color: var(--hk-accent);
      opacity: 0.65;
      margin-bottom: 9px;
      display: block;
    }

    /* ============================================================
       HISTORY ARCHIVE POPUP MODAL (CLEAN TABLE + RICH FILTERS)
       ============================================================ */
    .hk-modal-backdrop {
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

    :host-context(body.theme-light) .hk-modal-backdrop {
      background: rgba(15, 23, 42, 0.42);
    }

    .hk-modal-dialog {
      width: min(1080px, 96vw);
      max-height: 90vh;
      background: var(--hk-surface);
      border: 1px solid var(--hk-border-strong);
      border-radius: 18px;
      box-shadow: 0 24px 64px -16px rgba(0, 0, 0, 0.68);
      color: var(--hk-text);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: hkModalPop 0.18s cubic-bezier(0.16, 1, 0.3, 1);
    }

    @keyframes hkModalPop {
      from { opacity: 0; transform: scale(0.97) translateY(8px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }

    .hk-modal-header {
      padding: 16px 24px;
      border-bottom: 1px solid var(--hk-border);
      background: var(--hk-surface);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-shrink: 0;
    }

    .hk-modal-close {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      border: 1px solid var(--hk-border);
      background: transparent;
      color: var(--hk-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
    }

    .hk-modal-close:hover {
      background: var(--hk-hover);
      color: var(--hk-text);
    }

    .hk-modal-body {
      padding: 18px 24px;
      background: var(--hk-subtle);
      overflow-y: auto;
      flex: 1;
    }

    .hk-modal-filters {
      background: var(--hk-card);
      border: 1px solid var(--hk-border);
      border-radius: 12px;
      padding: 14px 16px;
      margin-bottom: 14px;
    }

    .hk-modal-table-card {
      background: var(--hk-card);
      border: 1px solid var(--hk-border);
      border-radius: 14px;
      overflow: hidden;
    }

    .hk-modal-footer {
      padding: 13px 24px;
      border-top: 1px solid var(--hk-border);
      background: var(--hk-surface);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      flex-shrink: 0;
    }
  `],
  template: `
    <!-- TOP KPI STRIP -->
    <div class="hk-kpi-grid">
      <div class="hk-kpi-card">
        <div>
          <div class="hk-kpi-label">Phòng chờ dọn dẹp</div>
          <div class="hk-kpi-val">{{ pendingCleaningCount }}</div>
          <div class="hk-kpi-sub">Tự đồng bộ khi khách trả phòng</div>
        </div>
        <span class="hk-kpi-ico"><i class="fas fa-broom"></i></span>
      </div>

      <div class="hk-kpi-card">
        <div>
          <div class="hk-kpi-label">Đang tiến hành dọn</div>
          <div class="hk-kpi-val">{{ inProgressCleaningCount }}</div>
          <div class="hk-kpi-sub">
            <button type="button" class="hk-history-link p-0" style="font-size: 0.71rem;" (click)="openHkHistoryModal()">
              Đã hoàn tất: {{ completedCleaningCount }} lượt →
            </button>
          </div>
        </div>
        <span class="hk-kpi-ico"><i class="fas fa-sparkles"></i></span>
      </div>

      <div class="hk-kpi-card">
        <div>
          <div class="hk-kpi-label">Sự cố bảo trì đang mở</div>
          <div class="hk-kpi-val">{{ openMaintenanceCount }}</div>
          <div class="hk-kpi-sub">
            <button type="button" class="hk-history-link p-0" style="font-size: 0.71rem;" (click)="openMtHistoryModal()">
              Đã khắc phục: {{ resolvedMaintenanceCount }} phiếu →
            </button>
          </div>
        </div>
        <span class="hk-kpi-ico"><i class="fas fa-screwdriver-wrench"></i></span>
      </div>

      <div class="hk-kpi-card">
        <div>
          <div class="hk-kpi-label">Dự toán sửa chữa mở</div>
          <div class="hk-kpi-val font-monospace">{{ openMaintenanceCost | number }}đ</div>
          <div class="hk-kpi-sub">Tổng chi phí các phiếu chưa xong</div>
        </div>
        <span class="hk-kpi-ico"><i class="fas fa-coins"></i></span>
      </div>
    </div>

    <div class="row g-3">
      <!-- LEFT PANEL: ACTIVE HOUSEKEEPING ONLY -->
      <div class="col-12 col-xl-6">
        <div class="hk-panel">
          <div class="hk-panel-head">
            <div class="d-flex align-items-start gap-2 min-w-0">
              <span class="hk-panel-ico"><i class="fas fa-broom"></i></span>
              <div>
                <h5 class="hk-panel-title">Điều phối dọn dẹp buồng phòng</h5>
                <div class="hk-panel-sub">Chỉ hiển thị phòng cần xử lý · Báo sạch xong sẽ chuyển vào Lịch sử</div>
                <button type="button" class="hk-history-link mt-1" (click)="openHkHistoryModal()">
                  <i class="fas fa-clock-rotate-left"></i>
                  <span>Xem lịch sử dọn dẹp đã hoàn tất</span>
                  <span class="hk-history-count font-monospace">{{ completedCleaningCount }}</span>
                </button>
              </div>
            </div>
            <button
              *ngIf="canManageHousekeeping"
              type="button"
              class="hk-btn hk-btn-primary"
              (click)="toggleCreateHousekeeping()">
              <i class="fas" [ngClass]="showCreateHousekeeping ? 'fa-xmark' : 'fa-plus'"></i>
              <span>{{ showCreateHousekeeping ? 'Đóng form' : 'Tạo lệnh dọn' }}</span>
            </button>
          </div>

          <!-- INLINE CREATE HOUSEKEEPING FORM -->
          <div *ngIf="showCreateHousekeeping" class="hk-creator">
            <div class="row g-2">
              <div class="col-12 col-sm-6">
                <label class="hk-label">Chọn phòng *</label>
                <select class="hk-select" [(ngModel)]="newTaskForm.roomNumber">
                  <option value="">-- Chọn số phòng --</option>
                  <option *ngFor="let r of rooms" [value]="r.roomNumber">
                    Phòng {{ r.roomNumber }} · {{ r.roomType || 'Standard' }} ({{ getRoomStatusText(r.status) }})
                  </option>
                </select>
              </div>
              <div class="col-12 col-sm-6">
                <label class="hk-label">Loại công việc</label>
                <select class="hk-select" [(ngModel)]="newTaskForm.taskType">
                  <option value="CHECK_OUT_CLEANING">Dọn sau trả phòng</option>
                  <option value="DAILY_CLEANING">Dọn phòng hàng ngày</option>
                  <option value="LINEN_CHANGE">Thay ga gối / khăn tắm</option>
                  <option value="DEEP_CLEANING">Tổng vệ sinh định kỳ</option>
                </select>
              </div>
              <div class="col-12 col-sm-6">
                <label class="hk-label">Mức độ ưu tiên</label>
                <select class="hk-select" [(ngModel)]="newTaskForm.priority">
                  <option value="URGENT">Khẩn cấp (Đón khách sắp tới)</option>
                  <option value="HIGH">Cao</option>
                  <option value="NORMAL">Bình thường</option>
                </select>
              </div>
              <div class="col-12 col-sm-6">
                <label class="hk-label">Phân công nhân viên</label>
                <select class="hk-select" [(ngModel)]="newTaskForm.assignedStaff">
                  <option value="">-- Chưa phân công --</option>
                  <option *ngFor="let s of activeStaffOptions" [value]="s.fullName">
                    {{ s.fullName }} ({{ s.role }})
                  </option>
                </select>
              </div>
              <div class="col-12">
                <label class="hk-label">Ghi chú cho nhân viên buồng phòng</label>
                <input
                  type="text"
                  class="hk-input"
                  [(ngModel)]="newTaskForm.notes"
                  placeholder="VD: Bổ sung thêm 2 bộ bàn chải, khử mùi điều hòa...">
              </div>
              <div class="col-12 d-flex justify-content-end gap-2 mt-2">
                <button type="button" class="hk-btn hk-btn-ghost" (click)="showCreateHousekeeping = false">Hủy</button>
                <button type="button" class="hk-btn hk-btn-primary" (click)="submitCreateHousekeeping()">
                  <i class="fas fa-check"></i> Lưu lệnh dọn phòng
                </button>
              </div>
            </div>
          </div>

          <!-- ACTIVE FILTER TOOLBAR -->
          <div class="hk-toolbar">
            <div class="hk-pills">
              <button type="button" class="hk-pill" [class.active]="hkFilterStatus === 'ALL'" (click)="setHkFilter('ALL')">
                Cần xử lý ({{ activeCleaningCount }})
              </button>
              <button type="button" class="hk-pill" [class.active]="hkFilterStatus === 'PENDING'" (click)="setHkFilter('PENDING')">
                Chờ dọn ({{ pendingCleaningCount }})
              </button>
              <button type="button" class="hk-pill" [class.active]="hkFilterStatus === 'IN_PROGRESS'" (click)="setHkFilter('IN_PROGRESS')">
                Đang dọn ({{ inProgressCleaningCount }})
              </button>
            </div>
            <input
              type="text"
              class="hk-search"
              [(ngModel)]="hkSearch"
              (ngModelChange)="hkPage = 0"
              placeholder="Tìm số phòng, nhân viên...">
          </div>

          <!-- ACTIVE HOUSEKEEPING LIST -->
          <div class="hk-list">
            <div *ngIf="filteredActiveHousekeeping.length === 0" class="hk-empty">
              <i class="fas fa-circle-check"></i>
              <div class="fw-semibold" style="color: var(--hk-text); margin-bottom: 4px;">
                Tất cả các phòng hiện đều đã sạch sẽ
              </div>
              <div>
                Không có lệnh dọn phòng nào đang chờ xử lý.
                <button *ngIf="completedCleaningCount > 0" type="button" class="hk-history-link ms-1" (click)="openHkHistoryModal()">
                  Xem {{ completedCleaningCount }} lượt trong lịch sử dọn dẹp →
                </button>
              </div>
            </div>

            <div *ngFor="let task of pagedActiveHousekeeping" class="hk-item">
              <div class="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <span class="hk-room-tag">
                    <i class="fas fa-door-open" style="color: var(--hk-accent); font-size: 0.82rem;"></i>
                    Phòng {{ task.roomNumber }}
                  </span>
                  <span class="hk-badge">{{ getTaskTypeLabel(task.taskType) }}</span>
                  <span
                    *ngIf="task.priority === 'URGENT' || task.priority === 'HIGH'"
                    class="hk-badge"
                    [ngClass]="task.priority === 'URGENT' ? 'hk-badge-urgent' : 'hk-badge-accent'">
                    {{ task.priority === 'URGENT' ? 'Khẩn cấp' : 'Ưu tiên cao' }}
                  </span>
                </div>

                <span class="hk-badge" [ngClass]="task.status === 'IN_PROGRESS' ? 'hk-badge-accent' : ''">
                  <i class="fas" [ngClass]="task.status === 'IN_PROGRESS' ? 'fa-spinner' : 'fa-clock'"></i>
                  {{ getHkStatusLabel(task.status) }}
                </span>
              </div>

              <div class="hk-meta-row">
                <div class="d-flex align-items-center gap-2">
                  <i class="fas fa-user-check"></i>
                  <span>Phụ trách:</span>
                  <ng-container *ngIf="hasPermission('HOUSEKEEPING_DONE'); else staticStaff">
                    <select
                      class="hk-inline-select"
                      [ngModel]="task.assignedStaff || ''"
                      (ngModelChange)="onAssignHousekeepingStaff.emit({ task, assignedStaff: $event })">
                      <option value="">Chưa phân công</option>
                      <option *ngFor="let s of activeStaffOptions" [value]="s.fullName">{{ s.fullName }}</option>
                      <option *ngIf="task.assignedStaff && !isInStaffList(task.assignedStaff)" [value]="task.assignedStaff">
                        {{ task.assignedStaff }}
                      </option>
                    </select>
                  </ng-container>
                  <ng-template #staticStaff>
                    <strong style="color: var(--hk-text);">{{ task.assignedStaff || 'Chưa phân công' }}</strong>
                  </ng-template>
                </div>
                <span class="font-monospace" style="font-size: 0.72rem;">
                  <i class="far fa-clock me-1"></i>{{ formatDateTime(task.createdAt) }}
                </span>
              </div>

              <div *ngIf="task.notes" class="hk-notes">
                <i class="fas fa-note-sticky me-1" style="color: var(--hk-muted);"></i>{{ task.notes }}
              </div>

              <div class="hk-actions">
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <ng-container *ngIf="hasPermission('HOUSEKEEPING_DONE')">
                    <button
                      *ngIf="task.status !== 'IN_PROGRESS'"
                      type="button"
                      class="hk-btn hk-btn-ghost"
                      (click)="onUpdateHousekeepingStatus.emit({ task, status: 'IN_PROGRESS' })">
                      <i class="fas fa-play"></i> Bắt đầu dọn
                    </button>
                    <button
                      type="button"
                      class="hk-btn hk-btn-primary"
                      (click)="onUpdateHousekeepingStatus.emit({ task, status: 'COMPLETED' })">
                      <i class="fas fa-check"></i> Báo đã sạch
                    </button>
                  </ng-container>
                </div>

                <button
                  *ngIf="hasPermission('HOUSEKEEPING_DONE')"
                  type="button"
                  class="hk-btn hk-btn-danger-ico"
                  title="Xóa nhiệm vụ"
                  (click)="onDeleteHousekeepingTask.emit(task)">
                  <i class="fas fa-trash-can" style="font-size: 0.75rem;"></i>
                </button>
              </div>
            </div>
          </div>

          <div *ngIf="filteredActiveHousekeeping.length > hkPageSize" class="mt-3">
            <app-table-pagination
              [totalItems]="filteredActiveHousekeeping.length"
              [pageIndex]="hkPage"
              [pageSize]="hkPageSize"
              itemLabel="nhiệm vụ"
              (pageIndexChange)="hkPage = $event"
              (pageSizeChange)="hkPageSize = $event; hkPage = 0">
            </app-table-pagination>
          </div>
        </div>
      </div>

      <!-- RIGHT PANEL: ACTIVE MAINTENANCE ONLY -->
      <div class="col-12 col-xl-6">
        <div class="hk-panel">
          <div class="hk-panel-head">
            <div class="d-flex align-items-start gap-2 min-w-0">
              <span class="hk-panel-ico"><i class="fas fa-screwdriver-wrench"></i></span>
              <div>
                <h5 class="hk-panel-title">Sửa chữa &amp; Bảo trì thiết bị</h5>
                <div class="hk-panel-sub">Chỉ hiển thị sự cố đang mở · Sửa xong sẽ chuyển vào Lịch sử bảo trì</div>
                <button type="button" class="hk-history-link mt-1" (click)="openMtHistoryModal()">
                  <i class="fas fa-clock-rotate-left"></i>
                  <span>Xem lịch sử sửa chữa đã hoàn tất</span>
                  <span class="hk-history-count font-monospace">{{ resolvedMaintenanceCount }}</span>
                </button>
              </div>
            </div>
            <button
              *ngIf="hasPermission('MAINTENANCE_CREATE')"
              type="button"
              class="hk-btn hk-btn-primary"
              (click)="onOpenAddMaintenance.emit()">
              <i class="fas fa-plus"></i>
              <span>Báo hỏng thiết bị</span>
            </button>
          </div>

          <!-- ACTIVE FILTER TOOLBAR -->
          <div class="hk-toolbar">
            <div class="hk-pills">
              <button type="button" class="hk-pill" [class.active]="mtFilterStatus === 'ALL'" (click)="setMtFilter('ALL')">
                Đang mở ({{ openMaintenanceCount }})
              </button>
              <button type="button" class="hk-pill" [class.active]="mtFilterStatus === 'PENDING'" (click)="setMtFilter('PENDING')">
                Chờ xử lý ({{ pendingMaintenanceCount }})
              </button>
              <button type="button" class="hk-pill" [class.active]="mtFilterStatus === 'IN_PROGRESS'" (click)="setMtFilter('IN_PROGRESS')">
                Đang sửa ({{ fixingMaintenanceCount }})
              </button>
            </div>
            <input
              type="text"
              class="hk-search"
              [(ngModel)]="mtSearch"
              (ngModelChange)="mtPage = 0"
              placeholder="Tìm phòng, mô tả sự cố...">
          </div>

          <!-- ACTIVE MAINTENANCE LIST -->
          <div class="hk-list">
            <div *ngIf="filteredActiveMaintenance.length === 0" class="hk-empty">
              <i class="fas fa-circle-check"></i>
              <div class="fw-semibold" style="color: var(--hk-text); margin-bottom: 4px;">
                Không có sự cố thiết bị nào đang chờ xử lý
              </div>
              <div>
                Mọi thiết bị đều đang hoạt động ổn định.
                <button *ngIf="resolvedMaintenanceCount > 0" type="button" class="hk-history-link ms-1" (click)="openMtHistoryModal()">
                  Xem {{ resolvedMaintenanceCount }} phiếu trong lịch sử bảo trì →
                </button>
              </div>
            </div>

            <div *ngFor="let t of pagedActiveMaintenance" class="hk-item">
              <div class="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <span class="hk-room-tag">
                    <i class="fas fa-wrench" style="color: var(--hk-accent); font-size: 0.8rem;"></i>
                    Phòng {{ t.roomNumber }}
                  </span>
                  <span class="hk-badge">{{ t.category || 'ĐIỆN - NƯỚC' }}</span>
                  <span
                    class="hk-badge"
                    [ngClass]="t.priority === 'EMERGENCY' ? 'hk-badge-urgent' : (t.priority === 'HIGH' ? 'hk-badge-accent' : '')">
                    {{ getPriorityLabel(t.priority) }}
                  </span>
                </div>

                <span class="hk-badge" [ngClass]="isMtInProgress(t) ? 'hk-badge-accent' : ''">
                  <i class="fas" [ngClass]="isMtInProgress(t) ? 'fa-gear' : 'fa-clock'"></i>
                  {{ getMtStatusLabel(t.status) }}
                </span>
              </div>

              <div class="fw-semibold mt-2" style="color: var(--hk-text); font-size: 0.85rem;">
                {{ t.issueDescription || t.issueTitle }}
              </div>

              <div class="hk-meta-row">
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <span><i class="far fa-calendar me-1"></i>{{ t.reportedDate || 'Hôm nay' }}</span>
                  <span>·</span>
                  <span>Kỹ thuật:</span>
                  <ng-container *ngIf="hasPermission('MAINTENANCE_RESOLVE'); else staticTech">
                    <select
                      class="hk-inline-select"
                      [ngModel]="t.technicianName || ''"
                      (ngModelChange)="onAssignMaintenanceTechnician.emit({ ticket: t, technicianName: $event })">
                      <option value="">Chưa gán thợ</option>
                      <option *ngFor="let s of activeStaffOptions" [value]="s.fullName">{{ s.fullName }}</option>
                      <option *ngIf="t.technicianName && !isInStaffList(t.technicianName)" [value]="t.technicianName">
                        {{ t.technicianName }}
                      </option>
                    </select>
                  </ng-container>
                  <ng-template #staticTech>
                    <strong style="color: var(--hk-text);">{{ t.technicianName || 'Chưa gán' }}</strong>
                  </ng-template>
                </div>

                <span class="font-monospace fw-bold" style="color: var(--hk-text); font-size: 0.8rem;">
                  {{ (t.costEstimate || t.estimatedCost || 0) | number }}đ
                </span>
              </div>

              <div class="hk-actions">
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <ng-container *ngIf="hasPermission('MAINTENANCE_RESOLVE')">
                    <button
                      *ngIf="isMtPending(t)"
                      type="button"
                      class="hk-btn hk-btn-ghost"
                      (click)="onUpdateMaintenanceStatus.emit({ ticket: t, status: 'IN_PROGRESS' })">
                      <i class="fas fa-screwdriver-wrench"></i> Tiếp nhận sửa
                    </button>
                    <button
                      type="button"
                      class="hk-btn hk-btn-primary"
                      (click)="onResolveMaintenanceTicket.emit(t)">
                      <i class="fas fa-check"></i> Xác nhận đã sửa xong
                    </button>
                  </ng-container>
                </div>

                <button
                  *ngIf="hasPermission('MAINTENANCE_RESOLVE')"
                  type="button"
                  class="hk-btn hk-btn-danger-ico"
                  title="Xóa phiếu bảo trì"
                  (click)="onDeleteMaintenanceTicket.emit(t)">
                  <i class="fas fa-trash-can" style="font-size: 0.75rem;"></i>
                </button>
              </div>
            </div>
          </div>

          <div *ngIf="filteredActiveMaintenance.length > mtPageSize" class="mt-3">
            <app-table-pagination
              [totalItems]="filteredActiveMaintenance.length"
              [pageIndex]="mtPage"
              [pageSize]="mtPageSize"
              itemLabel="phiếu bảo trì"
              (pageIndexChange)="mtPage = $event"
              (pageSizeChange)="mtPageSize = $event; mtPage = 0">
            </app-table-pagination>
          </div>
        </div>
      </div>
    </div>

    <!-- ================================================================
         POPUP 1: LỊCH SỬ DỌN DẸP BUỒNG PHÒNG ĐÃ HOÀN TẤT (TABLE + FILTERS)
         ================================================================ -->
    <div class="hk-modal-backdrop" *ngIf="showHkHistoryModal" (click)="showHkHistoryModal = false">
      <div class="hk-modal-dialog" (click)="$event.stopPropagation()">
        <div class="hk-modal-header">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <span class="hk-panel-ico"><i class="fas fa-broom"></i></span>
            <div class="min-w-0">
              <div class="d-flex align-items-center gap-2 flex-wrap">
                <h5 class="hk-panel-title">Lịch sử dọn dẹp buồng phòng</h5>
                <span class="hk-badge hk-badge-done font-monospace">{{ filteredHkHistory.length }} / {{ completedCleaningCount }} lượt</span>
              </div>
              <div class="hk-panel-sub">Tra cứu toàn bộ các phòng đã dọn sạch, lọc theo ngày và nhân viên đã xử lý · Có thể yêu cầu dọn lại bất kỳ lúc nào</div>
            </div>
          </div>
          <button type="button" class="hk-modal-close" (click)="showHkHistoryModal = false" title="Đóng">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <div class="hk-modal-body">
          <!-- Full Filter Bar -->
          <div class="hk-modal-filters">
            <div class="row g-2 align-items-end">
              <div class="col-12 col-md-3">
                <label class="hk-label">Tìm kiếm phòng / ghi chú</label>
                <input type="text" class="hk-input" [(ngModel)]="hkHistSearch" (ngModelChange)="hkHistPage = 0" placeholder="Số phòng, ghi chú...">
              </div>
              <div class="col-6 col-md-3">
                <label class="hk-label">Nhân viên đã xử lý</label>
                <select class="hk-select" [(ngModel)]="hkHistStaff" (ngModelChange)="hkHistPage = 0">
                  <option value="ALL">Tất cả nhân viên ({{ hkHandledStaffOptions.length }})</option>
                  <option *ngFor="let st of hkHandledStaffOptions" [value]="st.name">
                    {{ st.label }} ({{ st.count }} lượt)
                  </option>
                </select>
              </div>
              <div class="col-6 col-md-2">
                <label class="hk-label">Loại dọn dẹp</label>
                <select class="hk-select" [(ngModel)]="hkHistType" (ngModelChange)="hkHistPage = 0">
                  <option value="ALL">Tất cả loại</option>
                  <option value="CHECK_OUT_CLEANING">Dọn trả phòng</option>
                  <option value="DAILY_CLEANING">Dọn hàng ngày</option>
                  <option value="LINEN_CHANGE">Thay ga gối</option>
                  <option value="DEEP_CLEANING">Tổng vệ sinh</option>
                </select>
              </div>
              <div class="col-6 col-md-2">
                <label class="hk-label">Từ ngày</label>
                <input type="date" class="hk-input font-monospace" [(ngModel)]="hkHistDateFrom" (ngModelChange)="hkHistPage = 0">
              </div>
              <div class="col-6 col-md-2">
                <label class="hk-label">Đến ngày</label>
                <input type="date" class="hk-input font-monospace" [(ngModel)]="hkHistDateTo" (ngModelChange)="hkHistPage = 0">
              </div>
            </div>
            <div class="d-flex align-items-center justify-content-between mt-2 pt-2" style="border-top: 1px solid var(--hk-border);" *ngIf="hasHkHistFilters">
              <span style="font-size: 0.74rem; color: var(--hk-muted);">
                Đang hiển thị <strong style="color: var(--hk-text);">{{ filteredHkHistory.length }}</strong> lượt phù hợp bộ lọc
              </span>
              <button type="button" class="hk-history-link p-0" (click)="resetHkHistoryFilters()">
                <i class="fas fa-rotate-left"></i> Xóa bộ lọc
              </button>
            </div>
          </div>

          <!-- Standardized Archive Table -->
          <div class="hk-modal-table-card">
            <div class="table-responsive">
              <table class="table table-modern align-middle mb-0">
                <thead>
                  <tr>
                    <th class="ps-3">Phòng</th>
                    <th>Loại công việc</th>
                    <th>Nhân viên xử lý</th>
                    <th>Ghi chú</th>
                    <th>Thời gian hoàn tất</th>
                    <th class="text-end pe-3">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngIf="filteredHkHistory.length === 0">
                    <td colspan="6" class="text-center py-5" style="color: var(--hk-muted); font-size: 0.81rem;">
                      <i class="fas fa-clock-rotate-left fa-2x mb-2 d-block" style="opacity: 0.45; color: var(--hk-accent);"></i>
                      Không có dữ liệu lịch sử dọn phòng nào khớp bộ lọc hiện tại.
                    </td>
                  </tr>
                  <tr *ngFor="let item of pagedHkHistory">
                    <td class="ps-3 fw-bold">Phòng {{ item.roomNumber }}</td>
                    <td><span class="hk-badge">{{ getTaskTypeLabel(item.taskType) }}</span></td>
                    <td>
                      <span class="fw-semibold" style="color: var(--hk-text);">{{ item.assignedStaff || 'Chưa gán nhân viên' }}</span>
                    </td>
                    <td style="max-width: 260px; font-size: 0.76rem; color: var(--hk-secondary);">
                      {{ item.notes || '—' }}
                    </td>
                    <td class="font-monospace" style="font-size: 0.74rem; color: var(--hk-muted);">
                      {{ formatFullDateTime(item.completedAt || item.createdAt) }}
                    </td>
                    <td class="text-end pe-3">
                      <div class="d-inline-flex align-items-center gap-2">
                        <button
                          *ngIf="hasPermission('HOUSEKEEPING_DONE')"
                          type="button"
                          class="hk-btn hk-btn-sm hk-btn-ghost"
                          (click)="reopenHousekeeping(item)">
                          <i class="fas fa-rotate-left"></i> Yêu cầu dọn lại
                        </button>
                        <button
                          *ngIf="hasPermission('HOUSEKEEPING_DONE')"
                          type="button"
                          class="hk-btn hk-btn-danger-ico"
                          title="Xóa bản ghi"
                          (click)="onDeleteHousekeepingTask.emit(item)">
                          <i class="fas fa-trash-can" style="font-size: 0.72rem;"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <app-table-pagination
              [totalItems]="filteredHkHistory.length"
              [pageIndex]="hkHistPage"
              [pageSize]="hkHistPageSize"
              itemLabel="lượt dọn phòng"
              (pageIndexChange)="hkHistPage = $event"
              (pageSizeChange)="hkHistPageSize = $event; hkHistPage = 0">
            </app-table-pagination>
          </div>
        </div>

        <div class="hk-modal-footer">
          <span style="font-size: 0.75rem; color: var(--hk-muted);">
            Bấm <strong>Yêu cầu dọn lại</strong> sẽ đưa phòng trở lại bảng Điều phối dọn dẹp ngay lập tức.
          </span>
          <button type="button" class="hk-btn hk-btn-ghost" (click)="showHkHistoryModal = false">Đóng</button>
        </div>
      </div>
    </div>

    <!-- ================================================================
         POPUP 2: LỊCH SỬ SỬA CHỮA & BẢO TRÌ ĐÃ HOÀN TẤT (TABLE + FILTERS)
         ================================================================ -->
    <div class="hk-modal-backdrop" *ngIf="showMtHistoryModal" (click)="showMtHistoryModal = false">
      <div class="hk-modal-dialog" (click)="$event.stopPropagation()">
        <div class="hk-modal-header">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <span class="hk-panel-ico"><i class="fas fa-screwdriver-wrench"></i></span>
            <div class="min-w-0">
              <div class="d-flex align-items-center gap-2 flex-wrap">
                <h5 class="hk-panel-title">Lịch sử sửa chữa &amp; bảo trì thiết bị</h5>
                <span class="hk-badge hk-badge-done font-monospace">{{ filteredMtHistory.length }} / {{ resolvedMaintenanceCount }} phiếu</span>
                <span class="hk-badge hk-badge-accent font-monospace">Tổng chi phí: {{ filteredMtHistoryCost | number }}đ</span>
              </div>
              <div class="hk-panel-sub">Quản lý toàn bộ phiếu bảo trì đã khắc phục, lọc theo ngày, hạng mục và nhân viên kỹ thuật đã xử lý</div>
            </div>
          </div>
          <button type="button" class="hk-modal-close" (click)="showMtHistoryModal = false" title="Đóng">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <div class="hk-modal-body">
          <!-- Full Filter Bar -->
          <div class="hk-modal-filters">
            <div class="row g-2 align-items-end">
              <div class="col-12 col-md-3">
                <label class="hk-label">Tìm kiếm phòng / sự cố</label>
                <input type="text" class="hk-input" [(ngModel)]="mtHistSearch" (ngModelChange)="mtHistPage = 0" placeholder="Số phòng, mô tả lỗi...">
              </div>
              <div class="col-6 col-md-3">
                <label class="hk-label">Nhân viên kỹ thuật xử lý</label>
                <select class="hk-select" [(ngModel)]="mtHistTech" (ngModelChange)="mtHistPage = 0">
                  <option value="ALL">Tất cả kỹ thuật viên ({{ mtHandledTechOptions.length }})</option>
                  <option *ngFor="let tc of mtHandledTechOptions" [value]="tc.name">
                    {{ tc.label }} ({{ tc.count }} phiếu)
                  </option>
                </select>
              </div>
              <div class="col-6 col-md-2">
                <label class="hk-label">Hạng mục</label>
                <select class="hk-select" [(ngModel)]="mtHistCategory" (ngModelChange)="mtHistPage = 0">
                  <option value="ALL">Tất cả hạng mục</option>
                  <option *ngFor="let cat of mtHandledCategoryOptions" [value]="cat">{{ cat }}</option>
                </select>
              </div>
              <div class="col-6 col-md-2">
                <label class="hk-label">Từ ngày</label>
                <input type="date" class="hk-input font-monospace" [(ngModel)]="mtHistDateFrom" (ngModelChange)="mtHistPage = 0">
              </div>
              <div class="col-6 col-md-2">
                <label class="hk-label">Đến ngày</label>
                <input type="date" class="hk-input font-monospace" [(ngModel)]="mtHistDateTo" (ngModelChange)="mtHistPage = 0">
              </div>
            </div>
            <div class="d-flex align-items-center justify-content-between mt-2 pt-2" style="border-top: 1px solid var(--hk-border);" *ngIf="hasMtHistFilters">
              <span style="font-size: 0.74rem; color: var(--hk-muted);">
                Đang hiển thị <strong style="color: var(--hk-text);">{{ filteredMtHistory.length }}</strong> phiếu · Tổng chi phí: <strong class="font-monospace" style="color: var(--hk-accent);">{{ filteredMtHistoryCost | number }}đ</strong>
              </span>
              <button type="button" class="hk-history-link p-0" (click)="resetMtHistoryFilters()">
                <i class="fas fa-rotate-left"></i> Xóa bộ lọc
              </button>
            </div>
          </div>

          <!-- Standardized Archive Table -->
          <div class="hk-modal-table-card">
            <div class="table-responsive">
              <table class="table table-modern align-middle mb-0">
                <thead>
                  <tr>
                    <th class="ps-3">Phòng</th>
                    <th>Sự cố &amp; hạng mục</th>
                    <th>Nhân viên xử lý</th>
                    <th>Ngày ghi nhận</th>
                    <th class="text-end">Chi phí</th>
                    <th class="text-end pe-3">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngIf="filteredMtHistory.length === 0">
                    <td colspan="6" class="text-center py-5" style="color: var(--hk-muted); font-size: 0.81rem;">
                      <i class="fas fa-tools fa-2x mb-2 d-block" style="opacity: 0.45; color: var(--hk-accent);"></i>
                      Không có phiếu bảo trì đã hoàn tất nào khớp bộ lọc hiện tại.
                    </td>
                  </tr>
                  <tr *ngFor="let t of pagedMtHistory">
                    <td class="ps-3 fw-bold">Phòng {{ t.roomNumber }}</td>
                    <td style="max-width: 280px;">
                      <div class="fw-semibold" style="color: var(--hk-text); font-size: 0.81rem;">{{ t.issueDescription || t.issueTitle }}</div>
                      <div class="d-flex align-items-center gap-1 mt-1">
                        <span class="hk-badge">{{ t.category || 'ĐIỆN - NƯỚC' }}</span>
                        <span class="hk-badge">{{ getPriorityLabel(t.priority) }}</span>
                      </div>
                    </td>
                    <td>
                      <span class="fw-semibold" style="color: var(--hk-text);">{{ t.technicianName || 'Chưa gán thợ' }}</span>
                    </td>
                    <td class="font-monospace" style="font-size: 0.74rem; color: var(--hk-muted);">
                      {{ t.reportedDate || '—' }}
                    </td>
                    <td class="text-end font-monospace fw-bold">
                      {{ (t.costEstimate || t.estimatedCost || 0) | number }}đ
                    </td>
                    <td class="text-end pe-3">
                      <div class="d-inline-flex align-items-center gap-2">
                        <button
                          *ngIf="hasPermission('MAINTENANCE_RESOLVE')"
                          type="button"
                          class="hk-btn hk-btn-sm hk-btn-ghost"
                          (click)="reopenMaintenance(t)">
                          <i class="fas fa-rotate-left"></i> Mở lại sự cố
                        </button>
                        <button
                          *ngIf="hasPermission('MAINTENANCE_RESOLVE')"
                          type="button"
                          class="hk-btn hk-btn-danger-ico"
                          title="Xóa phiếu"
                          (click)="onDeleteMaintenanceTicket.emit(t)">
                          <i class="fas fa-trash-can" style="font-size: 0.72rem;"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <app-table-pagination
              [totalItems]="filteredMtHistory.length"
              [pageIndex]="mtHistPage"
              [pageSize]="mtHistPageSize"
              itemLabel="phiếu bảo trì"
              (pageIndexChange)="mtHistPage = $event"
              (pageSizeChange)="mtHistPageSize = $event; mtHistPage = 0">
            </app-table-pagination>
          </div>
        </div>

        <div class="hk-modal-footer">
          <span style="font-size: 0.75rem; color: var(--hk-muted);">
            Bấm <strong>Mở lại sự cố</strong> nếu thiết bị tái lỗi — phiếu sẽ quay lại bảng bảo trì đang mở.
          </span>
          <button type="button" class="hk-btn hk-btn-ghost" (click)="showMtHistoryModal = false">Đóng</button>
        </div>
      </div>
    </div>
  `
})
export class HostHousekeepingComponent {
  @Input() hasPermission!: (actionCode: string) => boolean;
  @Input() housekeepingTasks: HousekeepingTask[] = [];
  @Input() maintenanceTickets: MaintenanceTicket[] = [];
  @Input() rooms: Room[] = [];
  @Input() staffList: AgentStaffMember[] = [];

  @Output() onCreateHousekeepingTask = new EventEmitter<Partial<HousekeepingTask>>();
  @Output() onUpdateHousekeepingStatus = new EventEmitter<{ task: HousekeepingTask; status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' }>();
  @Output() onAssignHousekeepingStaff = new EventEmitter<{ task: HousekeepingTask; assignedStaff: string }>();
  @Output() onDeleteHousekeepingTask = new EventEmitter<HousekeepingTask>();

  @Output() onOpenAddMaintenance = new EventEmitter<void>();
  @Output() onUpdateMaintenanceStatus = new EventEmitter<{ ticket: MaintenanceTicket; status: 'PENDING' | 'IN_PROGRESS' | 'RESOLVED' }>();
  @Output() onAssignMaintenanceTechnician = new EventEmitter<{ ticket: MaintenanceTicket; technicianName: string }>();
  @Output() onResolveMaintenanceTicket = new EventEmitter<MaintenanceTicket>();
  @Output() onDeleteMaintenanceTicket = new EventEmitter<MaintenanceTicket>();

  showCreateHousekeeping = false;
  newTaskForm: Partial<HousekeepingTask> = {
    roomNumber: '',
    taskType: 'CHECK_OUT_CLEANING',
    priority: 'HIGH',
    assignedStaff: '',
    notes: ''
  };

  // Active Board Filters
  hkFilterStatus: 'ALL' | 'PENDING' | 'IN_PROGRESS' = 'ALL';
  hkSearch = '';
  hkPage = 0;
  hkPageSize = 5;

  mtFilterStatus: 'ALL' | 'PENDING' | 'IN_PROGRESS' = 'ALL';
  mtSearch = '';
  mtPage = 0;
  mtPageSize = 5;

  // History Popup 1: Completed Housekeeping
  showHkHistoryModal = false;
  hkHistSearch = '';
  hkHistStaff = 'ALL';
  hkHistType = 'ALL';
  hkHistDateFrom = '';
  hkHistDateTo = '';
  hkHistPage = 0;
  hkHistPageSize = 10;

  // History Popup 2: Resolved Maintenance
  showMtHistoryModal = false;
  mtHistSearch = '';
  mtHistTech = 'ALL';
  mtHistCategory = 'ALL';
  mtHistDateFrom = '';
  mtHistDateTo = '';
  mtHistPage = 0;
  mtHistPageSize = 10;

  get canManageHousekeeping(): boolean {
    return this.hasPermission?.('HOUSEKEEPING_DONE') || this.hasPermission?.('MAINTENANCE_CREATE');
  }

  get activeStaffOptions(): AgentStaffMember[] {
    return (this.staffList || []).filter(s => s.status !== 'INACTIVE');
  }

  isInStaffList(name: string): boolean {
    return this.activeStaffOptions.some(s => s.fullName === name);
  }

  // ---- Status Helpers ----
  isHkCompleted(t: HousekeepingTask): boolean {
    const s = String(t.status || '').toUpperCase();
    return s === 'COMPLETED' || s === 'DONE' || s === 'CLEAN';
  }

  isMtPending(t: MaintenanceTicket): boolean {
    const s = String(t.status || '').toUpperCase();
    return s === 'PENDING' || s === 'REPORTED' || s === 'OPEN' || s === '';
  }

  isMtInProgress(t: MaintenanceTicket): boolean {
    const s = String(t.status || '').toUpperCase();
    return s === 'IN_PROGRESS' || s === 'FIXING';
  }

  isMtResolved(t: MaintenanceTicket): boolean {
    const s = String(t.status || '').toUpperCase();
    return s === 'RESOLVED' || s === 'COMPLETED' || s === 'DONE';
  }

  // ---- Counts ----
  get activeHousekeepingTasks(): HousekeepingTask[] {
    return (this.housekeepingTasks || []).filter(t => !this.isHkCompleted(t));
  }

  get completedHousekeepingTasks(): HousekeepingTask[] {
    return (this.housekeepingTasks || []).filter(t => this.isHkCompleted(t));
  }

  get activeCleaningCount(): number {
    return this.activeHousekeepingTasks.length;
  }

  get pendingCleaningCount(): number {
    return this.activeHousekeepingTasks.filter(t => String(t.status || '').toUpperCase() !== 'IN_PROGRESS').length;
  }

  get inProgressCleaningCount(): number {
    return this.activeHousekeepingTasks.filter(t => String(t.status || '').toUpperCase() === 'IN_PROGRESS').length;
  }

  get completedCleaningCount(): number {
    return this.completedHousekeepingTasks.length;
  }

  get activeMaintenanceTickets(): MaintenanceTicket[] {
    return (this.maintenanceTickets || []).filter(t => !this.isMtResolved(t));
  }

  get resolvedMaintenanceTickets(): MaintenanceTicket[] {
    return (this.maintenanceTickets || []).filter(t => this.isMtResolved(t));
  }

  get pendingMaintenanceCount(): number {
    return this.activeMaintenanceTickets.filter(t => this.isMtPending(t)).length;
  }

  get fixingMaintenanceCount(): number {
    return this.activeMaintenanceTickets.filter(t => this.isMtInProgress(t)).length;
  }

  get openMaintenanceCount(): number {
    return this.activeMaintenanceTickets.length;
  }

  get resolvedMaintenanceCount(): number {
    return this.resolvedMaintenanceTickets.length;
  }

  get openMaintenanceCost(): number {
    return this.activeMaintenanceTickets.reduce((sum, t) => sum + (Number(t.costEstimate || t.estimatedCost || 0) || 0), 0);
  }

  // ---- Active Board Filtered Lists ----
  get filteredActiveHousekeeping(): HousekeepingTask[] {
    const q = (this.hkSearch || '').trim().toLowerCase();
    return this.activeHousekeepingTasks.filter(t => {
      if (this.hkFilterStatus === 'PENDING' && String(t.status || '').toUpperCase() === 'IN_PROGRESS') return false;
      if (this.hkFilterStatus === 'IN_PROGRESS' && String(t.status || '').toUpperCase() !== 'IN_PROGRESS') return false;
      if (q) {
        const hay = `${t.roomNumber || ''} ${t.assignedStaff || ''} ${t.notes || ''} ${this.getTaskTypeLabel(t.taskType)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  }

  get pagedActiveHousekeeping(): HousekeepingTask[] {
    return slicePage(this.filteredActiveHousekeeping, this.hkPage, this.hkPageSize);
  }

  get filteredActiveMaintenance(): MaintenanceTicket[] {
    const q = (this.mtSearch || '').trim().toLowerCase();
    return this.activeMaintenanceTickets.filter(t => {
      if (this.mtFilterStatus === 'PENDING' && !this.isMtPending(t)) return false;
      if (this.mtFilterStatus === 'IN_PROGRESS' && !this.isMtInProgress(t)) return false;
      if (q) {
        const hay = `${t.roomNumber || ''} ${t.issueDescription || ''} ${t.issueTitle || ''} ${t.category || ''} ${t.technicianName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  }

  get pagedActiveMaintenance(): MaintenanceTicket[] {
    return slicePage(this.filteredActiveMaintenance, this.mtPage, this.mtPageSize);
  }

  // ---- Dynamic Staff & Category Options (ONLY staff who actually handled tasks/tickets) ----
  get hkHandledStaffOptions(): { name: string; label: string; count: number }[] {
    const counts = new Map<string, number>();
    for (const t of this.completedHousekeepingTasks) {
      const key = (t.assignedStaff || '').trim() || '__UNASSIGNED__';
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({
        name,
        label: name === '__UNASSIGNED__' ? 'Chưa gán nhân viên' : name,
        count
      }))
      .sort((a, b) => {
        if (a.name === '__UNASSIGNED__') return 1;
        if (b.name === '__UNASSIGNED__') return -1;
        return a.label.localeCompare(b.label, 'vi');
      });
  }

  get mtHandledTechOptions(): { name: string; label: string; count: number }[] {
    const counts = new Map<string, number>();
    for (const t of this.resolvedMaintenanceTickets) {
      const key = (t.technicianName || '').trim() || '__UNASSIGNED__';
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({
        name,
        label: name === '__UNASSIGNED__' ? 'Chưa gán kỹ thuật viên' : name,
        count
      }))
      .sort((a, b) => {
        if (a.name === '__UNASSIGNED__') return 1;
        if (b.name === '__UNASSIGNED__') return -1;
        return a.label.localeCompare(b.label, 'vi');
      });
  }

  get mtHandledCategoryOptions(): string[] {
    const set = new Set<string>();
    for (const t of this.resolvedMaintenanceTickets) {
      if (t.category && t.category.trim()) set.add(t.category.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }

  // ---- History Popup 1 Filtered List ----
  get hasHkHistFilters(): boolean {
    return !!(this.hkHistSearch.trim() || this.hkHistStaff !== 'ALL' || this.hkHistType !== 'ALL' || this.hkHistDateFrom || this.hkHistDateTo);
  }

  get filteredHkHistory(): HousekeepingTask[] {
    const q = (this.hkHistSearch || '').trim().toLowerCase();
    return this.completedHousekeepingTasks.filter(t => {
      if (this.hkHistStaff !== 'ALL') {
        const key = (t.assignedStaff || '').trim() || '__UNASSIGNED__';
        if (key !== this.hkHistStaff) return false;
      }
      if (this.hkHistType !== 'ALL' && String(t.taskType || '').toUpperCase() !== this.hkHistType) return false;
      const isoDate = this.extractIsoDate(t.completedAt || t.createdAt);
      if (this.hkHistDateFrom && (!isoDate || isoDate < this.hkHistDateFrom)) return false;
      if (this.hkHistDateTo && (!isoDate || isoDate > this.hkHistDateTo)) return false;
      if (q) {
        const hay = `${t.roomNumber || ''} ${t.assignedStaff || ''} ${t.notes || ''} ${this.getTaskTypeLabel(t.taskType)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  }

  get pagedHkHistory(): HousekeepingTask[] {
    return slicePage(this.filteredHkHistory, this.hkHistPage, this.hkHistPageSize);
  }

  // ---- History Popup 2 Filtered List ----
  get hasMtHistFilters(): boolean {
    return !!(this.mtHistSearch.trim() || this.mtHistTech !== 'ALL' || this.mtHistCategory !== 'ALL' || this.mtHistDateFrom || this.mtHistDateTo);
  }

  get filteredMtHistory(): MaintenanceTicket[] {
    const q = (this.mtHistSearch || '').trim().toLowerCase();
    return this.resolvedMaintenanceTickets.filter(t => {
      if (this.mtHistTech !== 'ALL') {
        const key = (t.technicianName || '').trim() || '__UNASSIGNED__';
        if (key !== this.mtHistTech) return false;
      }
      if (this.mtHistCategory !== 'ALL' && (t.category || '').trim() !== this.mtHistCategory) return false;
      const isoDate = this.extractIsoDate(t.reportedDate);
      if (this.mtHistDateFrom && (!isoDate || isoDate < this.mtHistDateFrom)) return false;
      if (this.mtHistDateTo && (!isoDate || isoDate > this.mtHistDateTo)) return false;
      if (q) {
        const hay = `${t.roomNumber || ''} ${t.issueDescription || ''} ${t.issueTitle || ''} ${t.category || ''} ${t.technicianName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  }

  get pagedMtHistory(): MaintenanceTicket[] {
    return slicePage(this.filteredMtHistory, this.mtHistPage, this.mtHistPageSize);
  }

  get filteredMtHistoryCost(): number {
    return this.filteredMtHistory.reduce((sum, t) => sum + (Number(t.costEstimate || t.estimatedCost || 0) || 0), 0);
  }

  // ---- Actions ----
  openHkHistoryModal(): void {
    this.hkHistPage = 0;
    this.showHkHistoryModal = true;
  }

  resetHkHistoryFilters(): void {
    this.hkHistSearch = '';
    this.hkHistStaff = 'ALL';
    this.hkHistType = 'ALL';
    this.hkHistDateFrom = '';
    this.hkHistDateTo = '';
    this.hkHistPage = 0;
  }

  openMtHistoryModal(): void {
    this.mtHistPage = 0;
    this.showMtHistoryModal = true;
  }

  resetMtHistoryFilters(): void {
    this.mtHistSearch = '';
    this.mtHistTech = 'ALL';
    this.mtHistCategory = 'ALL';
    this.mtHistDateFrom = '';
    this.mtHistDateTo = '';
    this.mtHistPage = 0;
  }

  reopenHousekeeping(task: HousekeepingTask): void {
    this.onUpdateHousekeepingStatus.emit({ task, status: 'PENDING' });
  }

  reopenMaintenance(ticket: MaintenanceTicket): void {
    this.onUpdateMaintenanceStatus.emit({ ticket, status: 'PENDING' });
  }

  setHkFilter(status: 'ALL' | 'PENDING' | 'IN_PROGRESS'): void {
    this.hkFilterStatus = status;
    this.hkPage = 0;
  }

  setMtFilter(status: 'ALL' | 'PENDING' | 'IN_PROGRESS'): void {
    this.mtFilterStatus = status;
    this.mtPage = 0;
  }

  toggleCreateHousekeeping(): void {
    this.showCreateHousekeeping = !this.showCreateHousekeeping;
    if (this.showCreateHousekeeping) {
      const cleaningRoom = (this.rooms || []).find(r => r.status === 'CLEANING');
      this.newTaskForm = {
        roomNumber: cleaningRoom?.roomNumber || '',
        taskType: cleaningRoom ? 'CHECK_OUT_CLEANING' : 'DAILY_CLEANING',
        priority: cleaningRoom ? 'HIGH' : 'NORMAL',
        assignedStaff: '',
        notes: ''
      };
    }
  }

  submitCreateHousekeeping(): void {
    if (!this.newTaskForm.roomNumber) return;
    this.onCreateHousekeepingTask.emit({ ...this.newTaskForm });
    this.showCreateHousekeeping = false;
  }

  // ---- Formatters ----
  private extractIsoDate(val?: string): string {
    if (!val) return '';
    const m = String(val).match(/\d{4}-\d{2}-\d{2}/);
    if (m) return m[0];
    const d = new Date(val);
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  getTaskTypeLabel(type?: string): string {
    const map: Record<string, string> = {
      CHECK_OUT_CLEANING: 'Dọn trả phòng',
      DAILY_CLEANING: 'Dọn hàng ngày',
      LINEN_CHANGE: 'Thay ga gối',
      DEEP_CLEANING: 'Tổng vệ sinh'
    };
    return map[String(type || '').toUpperCase()] || 'Dọn phòng';
  }

  getHkStatusLabel(status?: string): string {
    const map: Record<string, string> = {
      PENDING: 'Chờ dọn',
      IN_PROGRESS: 'Đang dọn',
      COMPLETED: 'Đã sạch'
    };
    return map[String(status || '').toUpperCase()] || 'Chờ dọn';
  }

  getMtStatusLabel(status?: string): string {
    if (this.isMtResolved({ status } as any)) return 'Đã sửa xong';
    if (this.isMtInProgress({ status } as any)) return 'Đang sửa';
    return 'Chờ xử lý';
  }

  getPriorityLabel(priority?: string): string {
    const map: Record<string, string> = {
      EMERGENCY: 'Khẩn cấp',
      HIGH: 'Ưu tiên cao',
      MEDIUM: 'Trung bình',
      NORMAL: 'Bình thường',
      LOW: 'Thấp'
    };
    return map[String(priority || '').toUpperCase()] || 'Trung bình';
  }

  getRoomStatusText(status?: string): string {
    const map: Record<string, string> = {
      AVAILABLE: 'Sẵn sàng',
      OCCUPIED: 'Đang có khách',
      BOOKED: 'Đã đặt',
      CLEANING: 'Chờ dọn',
      MAINTENANCE: 'Bảo trì'
    };
    return map[String(status || '').toUpperCase()] || status || '';
  }

  formatDateTime(val?: string): string {
    if (!val) return 'Vừa tạo';
    const d = new Date(val);
    if (isNaN(d.getTime())) return val;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())} · ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
  }

  formatFullDateTime(val?: string): string {
    if (!val) return '—';
    const d = new Date(val);
    if (isNaN(d.getTime())) return val;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())} · ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  }
}
