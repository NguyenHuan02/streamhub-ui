import { Component, Input, Output, EventEmitter, WritableSignal, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';
import { AgentStateService } from '../services/agent-state.service';
import { HostLedgerService } from '../services/host-ledger.service';
import { LanguageService } from '../../../core/i18n/language.service';

export type AnalyticsRange = 'TODAY' | '7D' | '30D' | 'QUARTER' | 'ALL';
type FrontDeskTab = 'PENDING_CHECKIN' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';
type RightPerfTab = 'SERVICES' | 'TRANSACTIONS';

interface DailyBucket {
  key: string;
  label: string;
  subLabel: string;
  roomRevenue: number;
  serviceRevenue: number;
  totalRevenue: number;
  bookingsCount: number;
  barHeightPercent: number;
}

interface RealRoomPerformance {
  roomId: number;
  roomNumber: string;
  roomType: string;
  floor: number;
  status: string;
  bookingsCount: number;
  nightsSold: number;
  occupancyPercent: number;
  revenue: number;
}

interface RealServicePerformance {
  name: string;
  category: string;
  quantity: number;
  ordersCount: number;
  revenue: number;
}

interface FrontDeskBookingRow {
  id: number;
  code: string;
  guestName: string;
  guestPhone: string;
  roomNumber: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  channel: 'OTA' | 'DIRECT';
  status: string;
  totalAmount: number;
  paidOnline: boolean;
}

@Component({
  selector: 'app-host-analytics',
  standalone: true,
  imports: [CommonModule, TablePaginationComponent],
  styleUrl: '../agent-portal.css',
  styles: [`
    :host {
      --ha-bg: #0b1120;
      --ha-card: #111827;
      --ha-subtle: #0f172a;
      --ha-hover: #1e293b;
      --ha-border: rgba(148, 163, 184, 0.15);
      --ha-border-strong: rgba(148, 163, 184, 0.28);
      --ha-text: #f8fafc;
      --ha-secondary: #cbd5e1;
      --ha-muted: #94a3b8;
      --ha-accent: #6366f1;
      --ha-accent-soft: rgba(99, 102, 241, 0.14);
      --ha-accent-border: rgba(129, 140, 248, 0.34);
      --ha-ok: #10b981;
      --ha-ok-soft: rgba(16, 185, 129, 0.12);
      --ha-warn: #f59e0b;
      --ha-warn-soft: rgba(245, 158, 11, 0.13);
      --ha-danger: #ef4444;
      --ha-danger-soft: rgba(239, 68, 68, 0.12);
      --ha-bar-secondary: #475569;
      display: block;
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
    }

    :host-context(.light-mode),
    :host-context(body.theme-light) {
      --ha-bg: #f8fafc;
      --ha-card: #ffffff;
      --ha-subtle: #f8fafc;
      --ha-hover: #f1f5f9;
      --ha-border: #e2e8f0;
      --ha-border-strong: #cbd5e1;
      --ha-text: #0f172a;
      --ha-secondary: #334155;
      --ha-muted: #64748b;
      --ha-accent: #4f46e5;
      --ha-accent-soft: #eef2ff;
      --ha-accent-border: #c7d2fe;
      --ha-ok: #059669;
      --ha-ok-soft: #ecfdf5;
      --ha-warn: #d97706;
      --ha-warn-soft: #fffbeb;
      --ha-danger: #dc2626;
      --ha-danger-soft: #fef2f2;
      --ha-bar-secondary: #cbd5e1;
    }

    .ha-num {
      font-variant-numeric: tabular-nums;
    }

    /* 1. HEADER TOOLBAR */
    .ha-toolbar {
      background: var(--ha-card);
      border: 1px solid var(--ha-border);
      border-radius: 16px;
      padding: 16px 20px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      margin-bottom: 16px;
    }

    .ha-title-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }

    .ha-page-title {
      font-size: 1.08rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--ha-text);
      margin: 0;
    }

    .ha-page-sub {
      font-size: 0.77rem;
      color: var(--ha-muted);
      margin-top: 3px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }

    .ha-range-group {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      padding: 3px;
      border-radius: 10px;
      background: var(--ha-subtle);
      border: 1px solid var(--ha-border);
    }

    .ha-range-btn {
      border: 1px solid transparent;
      background: transparent;
      color: var(--ha-muted);
      font-size: 0.74rem;
      font-weight: 600;
      padding: 5px 11px;
      border-radius: 7px;
      cursor: pointer;
      transition: all 0.15s ease;
      white-space: nowrap;
    }

    .ha-range-btn:hover { color: var(--ha-text); }
    .ha-range-btn.active {
      background: var(--ha-accent);
      color: #ffffff;
      border-color: var(--ha-accent);
    }

    .ha-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 33px;
      padding: 0 12px;
      border-radius: 9px;
      border: 1px solid var(--ha-border-strong);
      background: var(--ha-card);
      color: var(--ha-secondary);
      font-size: 0.75rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
      white-space: nowrap;
    }

    .ha-btn:hover {
      border-color: var(--ha-accent);
      color: var(--ha-accent);
      background: var(--ha-accent-soft);
    }

    .ha-btn-primary {
      background: var(--ha-accent);
      border-color: var(--ha-accent);
      color: #ffffff;
    }
    .ha-btn-primary:hover {
      opacity: 0.92;
      background: var(--ha-accent);
      color: #ffffff;
    }

    /* ALERT STRIP */
    .ha-alert-bar {
      background: var(--ha-danger-soft);
      border: 1px solid rgba(239, 68, 68, 0.32);
      border-radius: 13px;
      padding: 12px 16px;
      margin-bottom: 16px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .ha-alert-bar.is-warn {
      background: var(--ha-warn-soft);
      border-color: rgba(245, 158, 11, 0.34);
    }

    .ha-alert-text {
      font-size: 0.8rem;
      color: var(--ha-text);
      display: flex;
      align-items: center;
      gap: 10px;
    }

    /* 2. EXECUTIVE KPI GRID */
    .ha-kpi-card {
      background: var(--ha-card);
      border: 1px solid var(--ha-border);
      border-radius: 15px;
      padding: 17px 18px;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      cursor: pointer;
      transition: border-color 0.18s ease, transform 0.18s ease;
    }

    .ha-kpi-card:hover {
      border-color: var(--ha-accent);
      transform: translateY(-2px);
    }

    .ha-kpi-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
    }

    .ha-kpi-lbl {
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--ha-muted);
    }

    .ha-kpi-ico {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      background: var(--ha-accent-soft);
      color: var(--ha-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.82rem;
      flex-shrink: 0;
    }

    .ha-kpi-ico.is-ok { background: var(--ha-ok-soft); color: var(--ha-ok); }
    .ha-kpi-ico.is-warn { background: var(--ha-warn-soft); color: var(--ha-warn); }

    .ha-kpi-val {
      font-size: 1.48rem;
      font-weight: 700;
      letter-spacing: -0.025em;
      color: var(--ha-text);
      line-height: 1.18;
    }

    .ha-kpi-sub {
      font-size: 0.73rem;
      color: var(--ha-muted);
      margin-top: 5px;
    }

    .ha-kpi-foot {
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--ha-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 0.73rem;
      color: var(--ha-muted);
    }

    .ha-kpi-foot strong {
      color: var(--ha-secondary);
      font-weight: 600;
    }

    /* PILLS & DOTS */
    .ha-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 0.69rem;
      font-weight: 600;
      background: var(--ha-subtle);
      border: 1px solid var(--ha-border);
      color: var(--ha-secondary);
      white-space: nowrap;
    }

    .ha-pill-accent { background: var(--ha-accent-soft); border-color: var(--ha-accent-border); color: var(--ha-accent); }
    .ha-pill-ok { background: var(--ha-ok-soft); border-color: rgba(16, 185, 129, 0.28); color: var(--ha-ok); }
    .ha-pill-warn { background: var(--ha-warn-soft); border-color: rgba(245, 158, 11, 0.3); color: var(--ha-warn); }
    .ha-pill-danger { background: var(--ha-danger-soft); border-color: rgba(239, 68, 68, 0.3); color: var(--ha-danger); }

    .ha-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      display: inline-block;
      flex-shrink: 0;
    }

    /* SECTION CARDS */
    .ha-card {
      background: var(--ha-card);
      border: 1px solid var(--ha-border);
      border-radius: 16px;
      padding: 18px 20px;
      height: 100%;
    }

    .ha-card-head {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 14px;
    }

    .ha-card-title {
      font-size: 0.92rem;
      font-weight: 700;
      color: var(--ha-text);
      letter-spacing: -0.015em;
      margin: 0;
    }

    .ha-card-sub {
      font-size: 0.74rem;
      color: var(--ha-muted);
      margin-top: 2px;
    }

    .ha-link-btn {
      border: none;
      background: transparent;
      color: var(--ha-accent);
      font-size: 0.75rem;
      font-weight: 600;
      padding: 2px 4px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .ha-link-btn:hover { text-decoration: underline; }

    /* FRONT DESK TABS */
    .ha-fd-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 12px;
    }

    .ha-fd-tab {
      border: 1px solid var(--ha-border);
      background: var(--ha-subtle);
      color: var(--ha-secondary);
      border-radius: 9px;
      padding: 6px 11px;
      font-size: 0.74rem;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.15s ease;
    }

    .ha-fd-tab:hover { border-color: var(--ha-border-strong); color: var(--ha-text); }
    .ha-fd-tab.active {
      background: var(--ha-accent-soft);
      border-color: var(--ha-accent-border);
      color: var(--ha-accent);
    }

    .ha-fd-count {
      font-size: 0.68rem;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 999px;
      background: var(--ha-card);
      color: var(--ha-text);
      border: 1px solid var(--ha-border);
    }

    .ha-fd-tab.active .ha-fd-count {
      background: var(--ha-accent);
      border-color: var(--ha-accent);
      color: #ffffff;
    }

    /* ROOM STATUS 5-TILE MATRIX */
    .ha-room-matrix {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 8px;
      margin-bottom: 12px;
    }

    @media (max-width: 767px) {
      .ha-room-matrix { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }

    .ha-rm-tile {
      background: var(--ha-subtle);
      border: 1px solid var(--ha-border);
      border-radius: 11px;
      padding: 10px 8px;
      text-align: center;
      cursor: pointer;
      transition: border-color 0.15s ease;
    }

    .ha-rm-tile:hover { border-color: var(--ha-accent); }

    .ha-rm-val {
      font-size: 1.15rem;
      font-weight: 700;
      color: var(--ha-text);
      line-height: 1.15;
    }

    .ha-rm-lbl {
      font-size: 0.67rem;
      color: var(--ha-muted);
      margin-top: 3px;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* ACTION CHECKLIST ROWS */
    .ha-ops-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 14px;
    }

    .ha-ops-row {
      background: var(--ha-subtle);
      border: 1px solid var(--ha-border);
      border-radius: 11px;
      padding: 10px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease;
    }

    .ha-ops-row:hover {
      border-color: var(--ha-accent);
      background: var(--ha-hover);
    }

    .ha-ops-ico {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      background: var(--ha-card);
      border: 1px solid var(--ha-border);
      color: var(--ha-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.78rem;
      flex-shrink: 0;
    }

    .ha-ops-name {
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--ha-text);
      line-height: 1.25;
    }

    .ha-ops-hint {
      font-size: 0.7rem;
      color: var(--ha-muted);
    }

    /* CHART */
    .ha-legend {
      display: flex;
      align-items: center;
      gap: 14px;
      font-size: 0.72rem;
      color: var(--ha-muted);
    }

    .ha-legend-dot {
      width: 9px;
      height: 9px;
      border-radius: 3px;
      display: inline-block;
      margin-right: 5px;
    }

    .ha-chart-grid {
      height: 205px;
      display: flex;
      align-items: flex-end;
      gap: 10px;
      padding: 10px 4px 4px;
      border-bottom: 1px solid var(--ha-border);
    }

    .ha-bar-col {
      flex: 1;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
      min-width: 0;
    }

    .ha-bar-top-val {
      font-size: 0.67rem;
      font-weight: 600;
      color: var(--ha-muted);
      margin-bottom: 5px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 100%;
    }

    .ha-bar-track {
      width: 100%;
      max-width: 42px;
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      align-items: stretch;
    }

    .ha-bar-fill {
      width: 100%;
      border-radius: 7px 7px 3px 3px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      background: var(--ha-subtle);
      border: 1px solid var(--ha-border);
      transition: height 0.3s ease, border-color 0.15s ease;
      cursor: pointer;
    }

    .ha-bar-fill:hover { border-color: var(--ha-accent); }
    .ha-bar-seg-service { background: var(--ha-bar-secondary); width: 100%; }
    .ha-bar-seg-room { background: var(--ha-accent); width: 100%; }

    .ha-bar-labels {
      display: flex;
      gap: 10px;
      padding: 7px 4px 0;
    }

    .ha-bar-lbl-col { flex: 1; text-align: center; min-width: 0; }
    .ha-bar-day { font-size: 0.72rem; font-weight: 600; color: var(--ha-secondary); }
    .ha-bar-date { font-size: 0.65rem; color: var(--ha-muted); }

    .ha-chart-foot {
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--ha-border);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 0.74rem;
      color: var(--ha-muted);
    }

    .ha-chart-foot strong { color: var(--ha-text); font-weight: 600; }

    /* PROGRESS & MINI BOXES */
    .ha-prog-row { margin-bottom: 12px; }
    .ha-prog-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 0.75rem;
      margin-bottom: 4px;
    }
    .ha-prog-lbl { color: var(--ha-secondary); font-weight: 500; }
    .ha-prog-val { color: var(--ha-text); font-weight: 600; }
    .ha-prog-track {
      height: 6px;
      border-radius: 999px;
      background: var(--ha-subtle);
      border: 1px solid var(--ha-border);
      overflow: hidden;
    }
    .ha-prog-fill {
      height: 100%;
      border-radius: 999px;
      background: var(--ha-accent);
      transition: width 0.3s ease;
    }
    .ha-prog-fill.fill-muted { background: var(--ha-bar-secondary); }
    .ha-prog-fill.fill-ok { background: var(--ha-ok); }

    .ha-mini-box {
      padding: 11px 12px;
      border-radius: 11px;
      background: var(--ha-subtle);
      border: 1px solid var(--ha-border);
      height: 100%;
    }
    .ha-mini-lbl { font-size: 0.69rem; color: var(--ha-muted); font-weight: 600; }
    .ha-mini-val { font-size: 0.94rem; font-weight: 700; color: var(--ha-text); margin-top: 3px; }
    .ha-mini-sub { font-size: 0.68rem; color: var(--ha-muted); margin-top: 2px; }

    .ha-seg-bar {
      height: 8px;
      border-radius: 999px;
      overflow: hidden;
      display: flex;
      gap: 2px;
      background: var(--ha-subtle);
      border: 1px solid var(--ha-border);
    }
    .ha-seg-part { height: 100%; transition: width 0.3s ease; }

    /* COMPACT TABLES */
    .ha-table {
      width: 100%;
      border-collapse: collapse;
    }
    .ha-table thead th {
      padding: 8px 10px;
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--ha-muted);
      border-bottom: 1px solid var(--ha-border);
      white-space: nowrap;
    }
    .ha-table tbody td {
      padding: 10px 10px;
      font-size: 0.79rem;
      color: var(--ha-secondary);
      border-bottom: 1px solid var(--ha-border);
      vertical-align: middle;
    }
    .ha-table tbody tr:last-child td { border-bottom: none; }
    .ha-table tbody tr:hover td { background: var(--ha-hover); }

    .ha-rank {
      width: 22px;
      height: 22px;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.7rem;
      font-weight: 700;
      background: var(--ha-subtle);
      border: 1px solid var(--ha-border);
      color: var(--ha-muted);
    }
    .ha-rank.top { background: var(--ha-accent); border-color: var(--ha-accent); color: #ffffff; }

    .ha-empty {
      text-align: center;
      padding: 28px 14px;
      font-size: 0.78rem;
      color: var(--ha-muted);
    }
  `],
  template: `
    <!-- 1. EXECUTIVE HEADER & FILTER TOOLBAR -->
    <div class="ha-toolbar">
      <div>
        <div class="ha-title-row">
          <h5 class="ha-page-title">{{ state.getCurrentAgentPropertyName() }}</h5>
          <span *ngIf="activePlan() as plan"
                class="ha-pill ha-pill-accent cursor-pointer"
                (click)="navigate('HOST_LEDGER')"
                title="Xem gói thuê bao & hạn mức phòng/nhân sự">
            <i class="fas fa-crown" style="font-size: 0.65rem;"></i>
            {{ plan.planName || plan.planCode }}
            <span *ngIf="plan.maxRooms">· {{ totalRoomsCount() }}/{{ plan.maxRooms }} phòng</span>
          </span>
          <span *ngIf="hostFinance()?.walletCode"
                class="ha-pill font-monospace cursor-pointer"
                (click)="navigate('HOST_LEDGER')"
                title="Mã Ví điện tử SmartStay nhận tiền từ sàn">
            <i class="fas fa-wallet" style="font-size: 0.65rem;"></i>
            {{ hostFinance()?.walletCode }}
          </span>
        </div>
        <div class="ha-page-sub">
          <span><i class="fas fa-calendar-day me-1"></i>{{ todayDisplay }}</span>
          <span>·</span>
          <span>Tổng hợp thời gian thực từ Lễ tân, Kho phòng, Sổ quỹ và Ví điện tử Host</span>
        </div>
      </div>

      <div class="d-flex flex-wrap align-items-center gap-2">
        <div class="ha-range-group">
          <button type="button" class="ha-range-btn" [class.active]="activeRange() === 'TODAY'" (click)="selectRange('TODAY')">Hôm nay</button>
          <button type="button" class="ha-range-btn" [class.active]="activeRange() === '7D'" (click)="selectRange('7D')">7 ngày</button>
          <button type="button" class="ha-range-btn" [class.active]="activeRange() === '30D'" (click)="selectRange('30D')">30 ngày</button>
          <button type="button" class="ha-range-btn" [class.active]="activeRange() === 'QUARTER'" (click)="selectRange('QUARTER')">Quý này</button>
          <button type="button" class="ha-range-btn" [class.active]="activeRange() === 'ALL'" (click)="selectRange('ALL')">Tất cả</button>
        </div>

        <button *ngIf="hasPermission('ANALYTICS_EXPORT')" type="button" class="ha-btn" (click)="exportCsvReport()">
          <i class="fas fa-file-export"></i>
          <span>Xuất CSV</span>
        </button>

        <button type="button" class="ha-btn" (click)="refreshDashboard()">
          <i class="fas fa-arrows-rotate"></i>
          <span>Làm mới</span>
        </button>
      </div>
    </div>

    <!-- OPTIONAL URGENT FINANCE ALERT STRIP (ONLY WHEN DEBT WARNING/LOCK EXISTS) -->
    <div *ngIf="hostDebtStatus() === 'WARNING_2D' || hostDebtStatus() === 'LOCKED'"
         class="ha-alert-bar"
         [class.is-warn]="hostDebtStatus() === 'WARNING_2D'">
      <div class="ha-alert-text">
        <i class="fas fa-triangle-exclamation"
           [style.color]="hostDebtStatus() === 'LOCKED' ? 'var(--ha-danger)' : 'var(--ha-warn)'"></i>
        <span>
          <strong *ngIf="hostDebtStatus() === 'LOCKED'">Tài khoản đang tạm khóa do công nợ phí sàn quá hạn:</strong>
          <strong *ngIf="hostDebtStatus() === 'WARNING_2D'">Cảnh báo công nợ phí sàn cuối tháng (Hạn 2 ngày):</strong>
          Hiện còn nợ <strong>{{ hostPlatformDebt() | number }}đ</strong> · Số dư Ví hiện tại: <strong>{{ hostWalletBalance() | number }}đ</strong>.
        </span>
      </div>
      <button type="button" class="ha-btn ha-btn-primary" (click)="navigate('HOST_LEDGER')">
        <span>Thanh toán công nợ</span>
        <i class="fas fa-arrow-right"></i>
      </button>
    </div>

    <!-- 2. FOUR EXECUTIVE KPI CARDS -->
    <div class="row g-3 mb-3">
      <!-- KPI 1: Revenue & ADR -->
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="ha-kpi-card" (click)="navigate('HOST_LEDGER')">
          <div>
            <div class="ha-kpi-head">
              <span class="ha-kpi-lbl">Doanh thu vận hành</span>
              <span class="ha-kpi-ico"><i class="fas fa-coins"></i></span>
            </div>
            <div class="ha-kpi-val ha-num">{{ periodTotalRevenue() | number }}đ</div>
            <div class="ha-kpi-sub ha-num">
              Phòng {{ periodRoomRevenue() | number }}đ · Dịch vụ {{ periodServiceRevenue() | number }}đ
            </div>
          </div>
          <div class="ha-kpi-foot ha-num">
            <span>ADR: <strong>{{ averageBookingValue() | number:'1.0-0' }}đ</strong>/đơn</span>
            <span class="ha-pill ha-pill-accent">{{ periodValidBookings().length }} đơn · {{ periodNightsSold() }} đêm</span>
          </div>
        </div>
      </div>

      <!-- KPI 2: Occupancy & RevPAR -->
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="ha-kpi-card" (click)="navigate('HOST_ROOMS')">
          <div>
            <div class="ha-kpi-head">
              <span class="ha-kpi-lbl">Công suất phòng hiện tại</span>
              <span class="ha-kpi-ico is-ok"><i class="fas fa-bed"></i></span>
            </div>
            <div class="ha-kpi-val ha-num">{{ liveOccupancyRate() }}%</div>
            <div class="ha-prog-track mt-2">
              <div class="ha-prog-fill fill-ok" [style.width.%]="liveOccupancyRate()"></div>
            </div>
          </div>
          <div class="ha-kpi-foot ha-num">
            <span>Ở: <strong>{{ occupiedRoomsCount() }}</strong> · Đặt: <strong>{{ bookedRoomsCount() }}</strong> · Trống: <strong>{{ availableRoomsCount() }}</strong></span>
            <span class="ha-pill">RevPAR {{ revPar() | number:'1.0-0' }}đ</span>
          </div>
        </div>
      </div>

      <!-- KPI 3: Host Electronic Wallet & Platform Settlement -->
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="ha-kpi-card" (click)="navigate('HOST_LEDGER')">
          <div>
            <div class="ha-kpi-head">
              <span class="ha-kpi-lbl">Số dư Ví điện tử Host</span>
              <span class="ha-kpi-ico"><i class="fas fa-wallet"></i></span>
            </div>
            <div class="ha-kpi-val ha-num">{{ hostWalletBalance() | number }}đ</div>
            <div class="ha-kpi-sub ha-num">
              Chờ sàn trả (18:00): <strong>{{ hostPendingPayout() | number }}đ</strong>
            </div>
          </div>
          <div class="ha-kpi-foot ha-num">
            <span>Công nợ sàn: <strong [style.color]="hostPlatformDebt() > 0 ? 'var(--ha-danger)' : ''">{{ hostPlatformDebt() | number }}đ</strong></span>
            <span class="ha-pill" [ngClass]="hostPlatformDebt() > 0 ? 'ha-pill-danger' : 'ha-pill-ok'">
              {{ hostPlatformDebt() > 0 ? 'Cần đối soát' : 'Sạch nợ' }}
            </span>
          </div>
        </div>
      </div>

      <!-- KPI 4: Net Profit & Cashflow -->
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="ha-kpi-card" (click)="navigate('HOST_LEDGER')">
          <div>
            <div class="ha-kpi-head">
              <span class="ha-kpi-lbl">Dòng tiền ròng sổ quỹ</span>
              <span class="ha-kpi-ico is-warn"><i class="fas fa-scale-balanced"></i></span>
            </div>
            <div class="ha-kpi-val ha-num">{{ periodNetProfit() | number }}đ</div>
            <div class="ha-kpi-sub ha-num">
              Thu {{ periodTotalRevenue() | number }}đ · Chi {{ periodExpenses() | number }}đ
            </div>
          </div>
          <div class="ha-kpi-foot ha-num">
            <span>Ưu đãi đã trừ: <strong>{{ periodDiscountsTotal() | number }}đ</strong></span>
            <span class="ha-pill" [ngClass]="profitMarginPercent() >= 50 ? 'ha-pill-ok' : 'ha-pill-accent'">
              Biên {{ profitMarginPercent() }}%
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 3. FRONT-DESK COMMAND CENTER & LIVE ROOM / OPS STATUS -->
    <div class="row g-3 mb-3">
      <!-- Left: Front-Desk Queue & Latest Bookings -->
      <div class="col-12 col-xl-7">
        <div class="ha-card d-flex flex-column justify-content-between">
          <div>
            <div class="ha-card-head">
              <div>
                <h6 class="ha-card-title">Bàn điều phối Lễ tân &amp; Đơn đặt phòng</h6>
                <div class="ha-card-sub">Theo dõi nhanh khách sắp nhận phòng, đang lưu trú và các đơn cần xử lý</div>
              </div>
              <button type="button" class="ha-link-btn" (click)="navigate('HOST_BOOKINGS')">
                <span>Quản lý tất cả đơn</span>
                <i class="fas fa-arrow-right"></i>
              </button>
            </div>

            <div class="ha-fd-tabs">
              <button type="button" class="ha-fd-tab" [class.active]="frontDeskTab() === 'PENDING_CHECKIN'" (click)="frontDeskTab.set('PENDING_CHECKIN')">
                <span class="ha-dot" style="background: var(--ha-warn);"></span>
                <span>Chờ nhận phòng</span>
                <span class="ha-fd-count ha-num">{{ pendingCheckInRows().length }}</span>
              </button>
              <button type="button" class="ha-fd-tab" [class.active]="frontDeskTab() === 'CHECKED_IN'" (click)="frontDeskTab.set('CHECKED_IN')">
                <span class="ha-dot" style="background: var(--ha-ok);"></span>
                <span>Đang lưu trú</span>
                <span class="ha-fd-count ha-num">{{ checkedInRows().length }}</span>
              </button>
              <button type="button" class="ha-fd-tab" [class.active]="frontDeskTab() === 'CHECKED_OUT'" (click)="frontDeskTab.set('CHECKED_OUT')">
                <span class="ha-dot" style="background: var(--ha-accent);"></span>
                <span>Đã trả phòng</span>
                <span class="ha-fd-count ha-num">{{ checkedOutRows().length }}</span>
              </button>
              <button type="button" class="ha-fd-tab" [class.active]="frontDeskTab() === 'CANCELLED'" (click)="frontDeskTab.set('CANCELLED')">
                <span class="ha-dot" style="background: var(--ha-danger);"></span>
                <span>Hủy / No-Show</span>
                <span class="ha-fd-count ha-num">{{ cancelledRows().length }}</span>
              </button>
            </div>

            <div class="table-responsive">
              <table class="ha-table">
                <thead>
                  <tr>
                    <th>Mã đơn &amp; Khách</th>
                    <th>Phòng</th>
                    <th>Nhận → Trả</th>
                    <th class="text-center">Kênh</th>
                    <th class="text-end">Tổng tiền</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let b of activeFrontDeskRows()" class="cursor-pointer" (click)="navigate('HOST_BOOKINGS')">
                    <td>
                      <div class="d-flex align-items-center gap-2">
                        <span class="font-monospace fw-bold" style="color: var(--ha-text); font-size: 0.77rem;">{{ b.code }}</span>
                        <span class="fw-semibold text-truncate" style="color: var(--ha-text); max-width: 150px;">{{ b.guestName }}</span>
                      </div>
                      <div class="ha-card-sub ha-num" *ngIf="b.guestPhone">{{ b.guestPhone }}</div>
                    </td>
                    <td>
                      <span class="ha-pill ha-num">P.{{ b.roomNumber || '—' }}</span>
                    </td>
                    <td class="ha-num" style="white-space: nowrap; font-size: 0.76rem;">
                      {{ b.checkInDate }} → {{ b.checkOutDate }}
                      <div class="ha-card-sub">{{ b.nights }} đêm</div>
                    </td>
                    <td class="text-center">
                      <span class="ha-pill" [ngClass]="b.channel === 'OTA' ? 'ha-pill-accent' : ''">
                        {{ b.channel === 'OTA' ? 'Sàn OTA' : 'Tại quầy' }}
                      </span>
                    </td>
                    <td class="text-end ha-num">
                      <div class="fw-bold" style="color: var(--ha-text);">{{ b.totalAmount | number }}đ</div>
                      <div class="ha-card-sub" *ngIf="b.paidOnline" style="color: var(--ha-ok);">Đã TT online</div>
                    </td>
                  </tr>
                  <tr *ngIf="activeFrontDeskRows().length === 0">
                    <td colspan="5" class="ha-empty">
                      Không có đơn đặt phòng nào trong mục này.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="ha-chart-foot ha-num">
            <span>Tổng toàn cơ sở: <strong>{{ state.bookings().length }}</strong> đơn (OTA: <strong>{{ periodOtaCount() }}</strong> · Quầy: <strong>{{ periodDirectCount() }}</strong> trong kỳ)</span>
            <span *ngIf="cancelledRows().length > 0">Tỷ lệ hủy/No-Show: <strong>{{ cancelRatePercent() }}%</strong></span>
          </div>
        </div>
      </div>

      <!-- Right: Realtime Room Inventory Matrix & Operational Checklist -->
      <div class="col-12 col-xl-5">
        <div class="ha-card d-flex flex-column justify-content-between">
          <div>
            <div class="ha-card-head">
              <div>
                <h6 class="ha-card-title">Kho phòng trực tiếp &amp; Việc cần xử lý</h6>
                <div class="ha-card-sub">Tình trạng {{ totalRoomsCount() }} phòng và các đầu việc vận hành trong ngày</div>
              </div>
              <button type="button" class="ha-link-btn" (click)="navigate('HOST_ROOMS')">
                <span>Sơ đồ phòng</span>
                <i class="fas fa-arrow-right"></i>
              </button>
            </div>

            <!-- 5 Room Status Tiles -->
            <div class="ha-room-matrix">
              <div class="ha-rm-tile" (click)="navigate('HOST_ROOMS')">
                <div class="ha-rm-val ha-num" style="color: var(--ha-ok);">{{ availableRoomsCount() }}</div>
                <div class="ha-rm-lbl">Phòng trống</div>
              </div>
              <div class="ha-rm-tile" (click)="navigate('HOST_ROOMS')">
                <div class="ha-rm-val ha-num" style="color: var(--ha-accent);">{{ occupiedRoomsCount() }}</div>
                <div class="ha-rm-lbl">Đang có khách</div>
              </div>
              <div class="ha-rm-tile" (click)="navigate('HOST_ROOMS')">
                <div class="ha-rm-val ha-num">{{ bookedRoomsCount() }}</div>
                <div class="ha-rm-lbl">Đã đặt trước</div>
              </div>
              <div class="ha-rm-tile" (click)="navigate('HOST_HOUSEKEEPING')">
                <div class="ha-rm-val ha-num" [style.color]="onlyCleaningRoomsCount() > 0 ? 'var(--ha-warn)' : ''">{{ onlyCleaningRoomsCount() }}</div>
                <div class="ha-rm-lbl">Đang dọn</div>
              </div>
              <div class="ha-rm-tile" (click)="navigate('HOST_HOUSEKEEPING')">
                <div class="ha-rm-val ha-num" [style.color]="maintenanceRoomsCount() > 0 ? 'var(--ha-danger)' : ''">{{ maintenanceRoomsCount() }}</div>
                <div class="ha-rm-lbl">Bảo trì</div>
              </div>
            </div>

            <!-- Segmented Bar -->
            <div class="ha-seg-bar">
              <div class="ha-seg-part" [style.width.%]="roomStatusPct('OCCUPIED')" style="background: var(--ha-accent);" title="Đang ở"></div>
              <div class="ha-seg-part" [style.width.%]="roomStatusPct('BOOKED')" style="background: #818cf8; opacity: 0.72;" title="Đã đặt trước"></div>
              <div class="ha-seg-part" [style.width.%]="roomStatusPct('CLEANING')" style="background: var(--ha-warn);" title="Đang dọn / Bảo trì"></div>
              <div class="ha-seg-part" [style.width.%]="roomStatusPct('AVAILABLE')" style="background: var(--ha-ok); opacity: 0.45;" title="Sẵn sàng đón khách"></div>
            </div>

            <!-- Actionable Operations Checklist -->
            <div class="ha-ops-list">
              <div class="ha-ops-row" (click)="navigate('HOST_HOUSEKEEPING')">
                <div class="d-flex align-items-center gap-3 min-w-0">
                  <span class="ha-ops-ico"><i class="fas fa-broom"></i></span>
                  <div class="min-w-0">
                    <div class="ha-ops-name">Buồng phòng &amp; Bảo trì kỹ thuật</div>
                    <div class="ha-ops-hint">{{ pendingHousekeepingCount() }} phòng chờ dọn · {{ openMaintenanceCount() }} phiếu sửa chữa</div>
                  </div>
                </div>
                <span class="ha-pill ha-num" [ngClass]="pendingHousekeepingAndMaintCount() > 0 ? 'ha-pill-warn' : 'ha-pill-ok'">
                  {{ pendingHousekeepingAndMaintCount() }} việc
                </span>
              </div>

              <div class="ha-ops-row" (click)="navigate('HOST_MARKETPLACE')">
                <div class="d-flex align-items-center gap-3 min-w-0">
                  <span class="ha-ops-ico"><i class="fas fa-globe"></i></span>
                  <div class="min-w-0">
                    <div class="ha-ops-name">Tin đăng trên sàn SmartStay OTA</div>
                    <div class="ha-ops-hint">{{ totalListingViews() | number }} lượt xem · {{ activeVouchersCount() }} voucher đang chạy</div>
                  </div>
                </div>
                <span class="ha-pill ha-pill-accent ha-num">
                  {{ activeListingsCount() }}/{{ state.marketplaceListings().length }} live
                </span>
              </div>

              <div class="ha-ops-row" (click)="navigate('HOST_LEASES')">
                <div class="d-flex align-items-center gap-3 min-w-0">
                  <span class="ha-ops-ico"><i class="fas fa-file-signature"></i></span>
                  <div class="min-w-0">
                    <div class="ha-ops-name">Hợp đồng thuê dài hạn &amp; Cư dân</div>
                    <div class="ha-ops-hint">{{ state.guestProfiles().length }} hồ sơ khách CRM · {{ state.agentStaffList().length }} nhân sự</div>
                  </div>
                </div>
                <span class="ha-pill ha-num">{{ activeLeasesCount() }} HĐ hiệu lực</span>
              </div>

              <div class="ha-ops-row" (click)="navigate('HOST_LEDGER')">
                <div class="d-flex align-items-center gap-3 min-w-0">
                  <span class="ha-ops-ico"><i class="fas fa-money-bill-transfer"></i></span>
                  <div class="min-w-0">
                    <div class="ha-ops-name">Lịch sàn giải ngân về Ví Host</div>
                    <div class="ha-ops-hint">Tự động 18:00 hàng ngày · {{ hostPendingPayoutCount() }} đơn chờ chi trả</div>
                  </div>
                </div>
                <span class="ha-pill ha-pill-ok ha-num">{{ hostPendingPayout() | number }}đ</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 4. REVENUE TREND CHART & REVENUE / CHANNEL BREAKDOWN -->
    <div class="row g-3 mb-3">
      <!-- Left: Revenue Bar Chart -->
      <div class="col-12 col-xl-8">
        <div class="ha-card d-flex flex-column justify-content-between">
          <div>
            <div class="ha-card-head">
              <div>
                <h6 class="ha-card-title">Biến động doanh thu theo thời gian</h6>
                <div class="ha-card-sub">Phân tách tiền phòng lưu trú và doanh thu dịch vụ / Minibar</div>
              </div>
              <div class="ha-legend">
                <span><span class="ha-legend-dot" style="background: var(--ha-accent);"></span>Tiền phòng</span>
                <span><span class="ha-legend-dot" style="background: var(--ha-bar-secondary);"></span>Dịch vụ / Minibar</span>
              </div>
            </div>

            <div class="ha-chart-grid">
              <div class="ha-bar-col" *ngFor="let bucket of dailyBuckets()">
                <div class="ha-bar-top-val ha-num">
                  {{ bucket.totalRevenue > 0 ? formatShortMoney(bucket.totalRevenue) : '—' }}
                </div>
                <div class="ha-bar-track">
                  <div
                    class="ha-bar-fill"
                    [style.height.%]="bucket.barHeightPercent"
                    [title]="bucket.label + ' (' + bucket.subLabel + '): ' + (bucket.totalRevenue | number) + 'đ · ' + bucket.bookingsCount + ' đơn'"
                  >
                    <div *ngIf="bucket.totalRevenue > 0 && bucket.serviceRevenue > 0"
                         class="ha-bar-seg-service"
                         [style.height.%]="(bucket.serviceRevenue / bucket.totalRevenue) * 100"></div>
                    <div *ngIf="bucket.totalRevenue > 0 && bucket.roomRevenue > 0"
                         class="ha-bar-seg-room"
                         [style.height.%]="(bucket.roomRevenue / bucket.totalRevenue) * 100"></div>
                  </div>
                </div>
              </div>
            </div>

            <div class="ha-bar-labels">
              <div class="ha-bar-lbl-col" *ngFor="let bucket of dailyBuckets()">
                <div class="ha-bar-day">{{ bucket.label }}</div>
                <div class="ha-bar-date">{{ bucket.subLabel }}</div>
              </div>
            </div>
          </div>

          <div class="ha-chart-foot ha-num">
            <div *ngIf="peakBucket() as peak">
              Cao điểm: <strong>{{ peak.label }} ({{ peak.subLabel }})</strong> — <strong>{{ peak.totalRevenue | number }}đ</strong> ({{ peak.bookingsCount }} đơn)
            </div>
            <div *ngIf="!peakBucket()">
              Chưa phát sinh doanh thu trong khoảng thời gian đã chọn.
            </div>
            <div>
              Trung bình mỗi mốc: <strong>{{ averageBucketRevenue() | number:'1.0-0' }}đ</strong>
            </div>
          </div>
        </div>
      </div>

      <!-- Right: Revenue Structure & Channel Split -->
      <div class="col-12 col-xl-4">
        <div class="ha-card d-flex flex-column justify-content-between">
          <div>
            <div class="ha-card-head">
              <div>
                <h6 class="ha-card-title">Cơ cấu nguồn thu &amp; Kênh bán</h6>
                <div class="ha-card-sub">Phân bổ tỷ trọng doanh thu và hiệu quả kênh đặt phòng</div>
              </div>
            </div>

            <div class="ha-prog-row">
              <div class="ha-prog-head ha-num">
                <span class="ha-prog-lbl">Tiền phòng lưu trú</span>
                <span class="ha-prog-val">{{ periodRoomRevenue() | number }}đ ({{ roomRevenueShare() }}%)</span>
              </div>
              <div class="ha-prog-track">
                <div class="ha-prog-fill" [style.width.%]="roomRevenueShare()"></div>
              </div>
            </div>

            <div class="ha-prog-row">
              <div class="ha-prog-head ha-num">
                <span class="ha-prog-lbl">Dịch vụ &amp; Minibar F&amp;B</span>
                <span class="ha-prog-val">{{ periodServiceRevenue() | number }}đ ({{ serviceRevenueShare() }}%)</span>
              </div>
              <div class="ha-prog-track">
                <div class="ha-prog-fill fill-muted" [style.width.%]="serviceRevenueShare()"></div>
              </div>
            </div>

            <div class="ha-prog-row">
              <div class="ha-prog-head ha-num">
                <span class="ha-prog-lbl">Đặt phòng qua Sàn OTA</span>
                <span class="ha-prog-val">{{ periodOtaCount() }}/{{ periodValidBookings().length }} đơn ({{ otaChannelShare() }}%)</span>
              </div>
              <div class="ha-prog-track">
                <div class="ha-prog-fill fill-ok" [style.width.%]="otaChannelShare()"></div>
              </div>
            </div>

            <div class="row g-2 mt-2">
              <div class="col-6">
                <div class="ha-mini-box ha-num">
                  <div class="ha-mini-lbl">Đặt trực tiếp tại quầy</div>
                  <div class="ha-mini-val">{{ periodDirectCount() }} đơn</div>
                  <div class="ha-mini-sub">{{ 100 - otaChannelShare() }}% tổng lượt đặt</div>
                </div>
              </div>
              <div class="col-6">
                <div class="ha-mini-box ha-num">
                  <div class="ha-mini-lbl">Ưu đãi Voucher / VIP</div>
                  <div class="ha-mini-val">-{{ periodDiscountsTotal() | number }}đ</div>
                  <div class="ha-mini-sub">{{ periodDiscountedBookingsCount() }} đơn áp dụng</div>
                </div>
              </div>
              <div class="col-6">
                <div class="ha-mini-box ha-num">
                  <div class="ha-mini-lbl">Đã rút về ngân hàng</div>
                  <div class="ha-mini-val">{{ hostWithdrawnTotal() | number }}đ</div>
                  <div class="ha-mini-sub">{{ hostFinance()?.bankName || 'Chưa liên kết NH' }}</div>
                </div>
              </div>
              <div class="col-6">
                <div class="ha-mini-box ha-num">
                  <div class="ha-mini-lbl">Hoa hồng &amp; VAT sàn</div>
                  <div class="ha-mini-val">{{ state.platformCommissionRate() }}% · {{ state.platformVatRate() }}%</div>
                  <div class="ha-mini-sub">Cấu hình áp dụng hiện tại</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 5. DETAILED PERFORMANCE TABLES (TOP ROOMS + SERVICES / RECENT CASHFLOW) -->
    <div class="row g-3">
      <!-- Left: Top Performing Rooms -->
      <div class="col-12 col-xl-7">
        <div class="ha-card">
          <div class="ha-card-head">
            <div>
              <h6 class="ha-card-title">Hiệu suất khai thác theo phòng</h6>
              <div class="ha-card-sub">Xếp hạng doanh thu, số đêm đã bán và tỷ lệ lấp đầy thực tế</div>
            </div>
            <span class="ha-pill ha-num">{{ realTopRooms().length }} phòng</span>
          </div>

          <div class="table-responsive">
            <table class="ha-table">
              <thead>
                <tr>
                  <th style="width: 44px;" class="text-center">#</th>
                  <th>Phòng</th>
                  <th>Hạng phòng</th>
                  <th class="text-center">Đơn / Đêm</th>
                  <th class="text-center">Trạng thái</th>
                  <th class="text-end">Doanh thu</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngIf="paginatedTopRooms().length === 0">
                  <td colspan="6" class="ha-empty">Chưa có dữ liệu phòng trong cơ sở này.</td>
                </tr>
                <tr *ngFor="let room of paginatedTopRooms(); let i = index">
                  <td class="text-center">
                    <span class="ha-rank" [class.top]="(topRoomsPageIndex() * topRoomsPageSize() + i) === 0">
                      {{ topRoomsPageIndex() * topRoomsPageSize() + i + 1 }}
                    </span>
                  </td>
                  <td>
                    <div class="fw-bold" style="color: var(--ha-text);">Phòng {{ room.roomNumber }}</div>
                    <div class="ha-card-sub">Tầng {{ room.floor || 1 }} · Công suất {{ room.occupancyPercent }}%</div>
                  </td>
                  <td><span class="ha-pill">{{ room.roomType }}</span></td>
                  <td class="text-center ha-num">
                    <strong style="color: var(--ha-text);">{{ room.bookingsCount }}</strong> đơn · {{ room.nightsSold }} đêm
                  </td>
                  <td class="text-center">
                    <span class="ha-pill"
                          [ngClass]="room.status === 'OCCUPIED' ? 'ha-pill-accent' : (room.status === 'AVAILABLE' ? 'ha-pill-ok' : 'ha-pill-warn')">
                      {{ formatRoomStatus(room.status) }}
                    </span>
                  </td>
                  <td class="text-end ha-num fw-bold" style="color: var(--ha-text);">
                    {{ room.revenue | number }}đ
                  </td>
                </tr>
              </tbody>
            </table>

            <app-table-pagination
              *ngIf="realTopRooms().length > 0"
              [totalItems]="realTopRooms().length"
              [pageIndex]="topRoomsPageIndex()"
              [pageSize]="topRoomsPageSize()"
              itemLabel="phòng"
              (pageIndexChange)="topRoomsPageIndex.set($event)"
              (pageSizeChange)="topRoomsPageSize.set($event)">
            </app-table-pagination>
          </div>
        </div>
      </div>

      <!-- Right: Switchable Top Services & Recent Cashflow -->
      <div class="col-12 col-xl-5">
        <div class="ha-card">
          <div class="ha-card-head">
            <div>
              <h6 class="ha-card-title">
                {{ rightPerfTab() === 'SERVICES' ? 'Dịch vụ & Minibar bán chạy' : 'Giao dịch sổ quỹ gần nhất' }}
              </h6>
              <div class="ha-card-sub">
                {{ rightPerfTab() === 'SERVICES' ? 'Thống kê thực tế từ các đơn gọi dịch vụ' : 'Thu / chi mới nhất phát sinh tại cơ sở' }}
              </div>
            </div>
            <div class="ha-range-group">
              <button type="button" class="ha-range-btn" [class.active]="rightPerfTab() === 'SERVICES'" (click)="rightPerfTab.set('SERVICES')">Dịch vụ</button>
              <button type="button" class="ha-range-btn" [class.active]="rightPerfTab() === 'TRANSACTIONS'" (click)="rightPerfTab.set('TRANSACTIONS')">Sổ quỹ</button>
            </div>
          </div>

          <!-- Sub-view A: Top Services -->
          <div *ngIf="rightPerfTab() === 'SERVICES'" class="table-responsive">
            <table class="ha-table">
              <thead>
                <tr>
                  <th>Sản phẩm / Dịch vụ</th>
                  <th class="text-center">SL</th>
                  <th class="text-end">Doanh thu</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngIf="paginatedTopMinibar().length === 0">
                  <td colspan="3" class="ha-empty">Chưa có đơn dịch vụ / Minibar trong kỳ này.</td>
                </tr>
                <tr *ngFor="let item of paginatedTopMinibar()">
                  <td>
                    <div class="fw-bold" style="color: var(--ha-text);">{{ item.name }}</div>
                    <div class="ha-card-sub">{{ item.category }} · {{ item.ordersCount }} lượt gọi</div>
                  </td>
                  <td class="text-center ha-num fw-bold" style="color: var(--ha-text);">x{{ item.quantity }}</td>
                  <td class="text-end ha-num fw-bold" style="color: var(--ha-text);">{{ item.revenue | number }}đ</td>
                </tr>
              </tbody>
            </table>

            <app-table-pagination
              *ngIf="realTopServices().length > 0"
              [totalItems]="realTopServices().length"
              [pageIndex]="topMinibarPageIndex()"
              [pageSize]="topMinibarPageSize()"
              itemLabel="món"
              (pageIndexChange)="topMinibarPageIndex.set($event)"
              (pageSizeChange)="topMinibarPageSize.set($event)">
            </app-table-pagination>
          </div>

          <!-- Sub-view B: Recent Cashflow Transactions -->
          <div *ngIf="rightPerfTab() === 'TRANSACTIONS'" class="table-responsive">
            <table class="ha-table">
              <thead>
                <tr>
                  <th>Nội dung &amp; Ngày</th>
                  <th class="text-center">Loại</th>
                  <th class="text-end">Số tiền</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngIf="recentTransactions().length === 0">
                  <td colspan="3" class="ha-empty">Chưa có giao dịch sổ quỹ trong kỳ này.</td>
                </tr>
                <tr *ngFor="let tx of recentTransactions()" class="cursor-pointer" (click)="navigate('HOST_LEDGER')">
                  <td>
                    <div class="fw-semibold text-truncate" style="color: var(--ha-text); max-width: 210px;" [title]="tx.description || ''">
                      {{ tx.description || tx.category || 'Giao dịch sổ quỹ' }}
                    </div>
                    <div class="ha-card-sub ha-num">{{ formatShortDate(tx.date) }} · {{ tx.paymentMethod || 'CASH' }}</div>
                  </td>
                  <td class="text-center">
                    <span class="ha-pill" [ngClass]="tx.type === 'INCOME' ? 'ha-pill-ok' : 'ha-pill-danger'">
                      {{ tx.type === 'INCOME' ? 'Thu' : 'Chi' }}
                    </span>
                  </td>
                  <td class="text-end ha-num fw-bold" [style.color]="tx.type === 'INCOME' ? 'var(--ha-ok)' : 'var(--ha-danger)'">
                    {{ tx.type === 'INCOME' ? '+' : '-' }}{{ (tx.amount || 0) | number }}đ
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `
})
export class HostAnalyticsComponent {
  readonly state = inject(AgentStateService);
  readonly ledgerService = inject(HostLedgerService);
  private readonly langService = inject(LanguageService);

  @Input() hasPermission: (actionCode: string) => boolean = () => true;
  @Input() agentAnalyticsTimeRange!: WritableSignal<AnalyticsRange>;
  @Input() agentGrandTotalRevenue: () => number = () => 0;
  @Input() agentTotalRoomRevenue: () => number = () => 0;
  @Input() agentTotalServiceRevenue: () => number = () => 0;
  @Input() agentAverageOccupancyRate: () => number = () => 0;
  @Input() occupiedRooms: () => number = () => 0;
  @Input() totalRooms: () => number = () => 0;
  @Input() availableRooms: () => number = () => 0;
  @Input() agentTotalCheckIns: () => number = () => 0;
  @Input() agentTotalCheckOuts: () => number = () => 0;
  @Input() agentNetProfitEstimate: () => number = () => 0;
  @Input() agentOperatingCostEstimate: () => number = () => 0;
  @Input() agentDailyPerformances: any[] = [];
  @Input() agentTopPerformingRooms: any[] = [];
  @Input() agentTopSellingMinibar: any[] = [];
  @Input() serviceCatalogCount: number = 0;
  @Input() pendingHousekeepingCount: () => number = () => 0;

  @Output() onSetTimeRange = new EventEmitter<AnalyticsRange>();
  @Output() onExportCsv = new EventEmitter<void>();
  @Output() onRefresh = new EventEmitter<void>();
  @Output() onNavigateTab = new EventEmitter<string>();

  readonly todayDisplay = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  localRange = signal<AnalyticsRange>('30D');
  frontDeskTab = signal<FrontDeskTab>('PENDING_CHECKIN');
  rightPerfTab = signal<RightPerfTab>('SERVICES');
  topRoomsPageIndex = signal<number>(0);
  topRoomsPageSize = signal<number>(5);
  topMinibarPageIndex = signal<number>(0);
  topMinibarPageSize = signal<number>(5);

  activeRange = computed<AnalyticsRange>(() => {
    return this.agentAnalyticsTimeRange ? this.agentAnalyticsTimeRange() : this.localRange();
  });

  hostFinance = computed(() => this.ledgerService.hostDashboard());
  activePlan = computed(() => this.hostFinance()?.activeSubscription || null);
  hostWalletBalance = computed(() => Number(this.hostFinance()?.availablePayoutBalance || 0));
  hostPendingPayout = computed(() => Number(this.hostFinance()?.payoutPolicy?.pendingPayoutTotal ?? this.hostFinance()?.pendingBalance ?? 0));
  hostPendingPayoutCount = computed(() => Number(this.hostFinance()?.payoutPolicy?.pendingPayoutCount ?? 0));
  hostPlatformDebt = computed(() => Number(this.hostFinance()?.amountDue || 0));
  hostWithdrawnTotal = computed(() => Number(this.hostFinance()?.totalWithdrawnAmount || 0));
  hostDebtStatus = computed(() => String(this.hostFinance()?.debtLockStatus || 'CLEAR').toUpperCase());

  selectRange(r: AnalyticsRange): void {
    this.localRange.set(r);
    this.topRoomsPageIndex.set(0);
    this.topMinibarPageIndex.set(0);
    this.onSetTimeRange.emit(r);
  }

  refreshDashboard(): void {
    this.ledgerService.loadHostFinance(String(this.state.getCurrentMainAgentId()));
    this.onRefresh.emit();
  }

  navigate(tab: string): void {
    this.onNavigateTab.emit(tab);
  }

  private getRangeStartDate(): Date | null {
    const r = this.activeRange();
    if (r === 'ALL') return null;
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (r === 'TODAY') return start;
    if (r === '7D') { start.setDate(start.getDate() - 6); return start; }
    if (r === '30D') { start.setDate(start.getDate() - 29); return start; }
    if (r === 'QUARTER') { start.setDate(start.getDate() - 89); return start; }
    return null;
  }

  private isInRange(rawDate?: string | null): boolean {
    const start = this.getRangeStartDate();
    if (!start) return true;
    if (!rawDate) return true;
    const d = new Date(rawDate);
    if (isNaN(d.getTime())) return true;
    return d >= start;
  }

  // Scoped rooms
  scopedRooms = computed(() => {
    const selProp = this.state.selectedProperty();
    const rooms = this.state.rooms();
    if (!selProp) return rooms;
    const matched = rooms.filter(r => Number(r.propertyId) === Number(selProp.id));
    return matched.length > 0 ? matched : rooms;
  });

  totalRoomsCount = computed(() => this.scopedRooms().length || this.totalRooms());
  occupiedRoomsCount = computed(() => this.scopedRooms().filter(r => r.status === 'OCCUPIED').length);
  bookedRoomsCount = computed(() => this.scopedRooms().filter(r => r.status === 'BOOKED').length);
  availableRoomsCount = computed(() => this.scopedRooms().filter(r => r.status === 'AVAILABLE').length);
  onlyCleaningRoomsCount = computed(() => this.scopedRooms().filter(r => r.status === 'CLEANING').length);
  maintenanceRoomsCount = computed(() => this.scopedRooms().filter(r => r.status === 'MAINTENANCE').length);
  cleaningRoomsCount = computed(() => this.onlyCleaningRoomsCount() + this.maintenanceRoomsCount());

  liveOccupancyRate = computed(() => {
    const total = this.totalRoomsCount();
    if (total === 0) return 0;
    return Math.round((this.occupiedRoomsCount() / total) * 100);
  });

  revPar = computed(() => {
    const total = this.totalRoomsCount();
    if (total === 0) return 0;
    const days = this.activeRange() === 'TODAY' ? 1 : this.activeRange() === '7D' ? 7 : this.activeRange() === 'QUARTER' ? 90 : 30;
    return this.periodRoomRevenue() / (total * days);
  });

  roomStatusPct(status: 'OCCUPIED' | 'BOOKED' | 'CLEANING' | 'AVAILABLE'): number {
    const total = this.totalRoomsCount();
    if (total === 0) return 0;
    const count = status === 'OCCUPIED'
      ? this.occupiedRoomsCount()
      : status === 'BOOKED'
        ? this.bookedRoomsCount()
        : status === 'AVAILABLE'
          ? this.availableRoomsCount()
          : this.cleaningRoomsCount();
    return Math.round((count / total) * 100);
  }

  // Front-Desk Booking Rows
  private mapBookingRow(b: any): FrontDeskBookingRow {
    const st = String(b.status || '').toUpperCase();
    const isOta = this.isOtaBooking(b);
    const depositPaid = Number(b.depositPaid || 0);
    return {
      id: Number(b.id || 0),
      code: `BK-${b.id}`,
      guestName: b.customerName || b.guestName || 'Khách lưu trú',
      guestPhone: b.customerPhone || b.guestPhone || '',
      roomNumber: b.roomNumber || '',
      checkInDate: this.formatShortDate(b.checkInDate),
      checkOutDate: this.formatShortDate(b.checkOutDate),
      nights: Number(b.nightsCount || 1),
      channel: isOta ? 'OTA' : 'DIRECT',
      status: st,
      totalAmount: Number(b.totalAmount || 0),
      paidOnline: isOta && depositPaid > 0
    };
  }

  private sortBookingsDesc(list: any[]): FrontDeskBookingRow[] {
    return [...list]
      .sort((a, b) => Number(b.id || 0) - Number(a.id || 0))
      .map(b => this.mapBookingRow(b));
  }

  pendingCheckInRows = computed(() =>
    this.sortBookingsDesc((this.state.bookings() || []).filter(b => {
      const st = String(b.status || '').toUpperCase();
      return st === 'CONFIRMED' || st === 'BOOKED' || st === 'PENDING';
    }))
  );

  checkedInRows = computed(() =>
    this.sortBookingsDesc((this.state.bookings() || []).filter(b => String(b.status || '').toUpperCase() === 'CHECKED_IN'))
  );

  checkedOutRows = computed(() =>
    this.sortBookingsDesc((this.state.bookings() || []).filter(b => String(b.status || '').toUpperCase() === 'CHECKED_OUT'))
  );

  cancelledRows = computed(() =>
    this.sortBookingsDesc((this.state.bookings() || []).filter(b => {
      const st = String(b.status || '').toUpperCase();
      return st === 'CANCELLED' || st === 'NO_SHOW';
    }))
  );

  activeFrontDeskRows = computed(() => {
    switch (this.frontDeskTab()) {
      case 'CHECKED_IN': return this.checkedInRows().slice(0, 6);
      case 'CHECKED_OUT': return this.checkedOutRows().slice(0, 6);
      case 'CANCELLED': return this.cancelledRows().slice(0, 6);
      default: return this.pendingCheckInRows().slice(0, 6);
    }
  });

  cancelRatePercent = computed(() => {
    const total = (this.state.bookings() || []).length;
    if (total === 0) return 0;
    return Math.round((this.cancelledRows().length / total) * 100);
  });

  // Period filtered collections
  periodValidBookings = computed(() => {
    return (this.state.bookings() || []).filter(b => {
      const st = String(b.status || '').toUpperCase();
      if (st === 'CANCELLED' || st === 'NO_SHOW') return false;
      return this.isInRange(b.createdAt || b.checkInDate);
    });
  });

  periodTransactions = computed(() => {
    return (this.state.transactions() || []).filter(t => this.isInRange(t.date));
  });

  recentTransactions = computed(() => {
    return [...this.periodTransactions()]
      .sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime())
      .slice(0, 6);
  });

  periodServiceOrders = computed(() => {
    return (this.state.serviceOrders() || []).filter(o => this.isInRange(o.orderedAt));
  });

  // Financial KPIs
  periodRoomRevenue = computed(() => {
    const ledgerRoom = this.periodTransactions()
      .filter(t => t.type === 'INCOME' && t.category === 'ROOM_RENT')
      .reduce((s, t) => s + (Number(t.amount) || 0), 0);
    if (ledgerRoom > 0) return ledgerRoom;
    return this.periodValidBookings().reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);
  });

  periodServiceRevenue = computed(() => {
    const ledgerSvc = this.periodTransactions()
      .filter(t => t.type === 'INCOME' && t.category === 'SERVICE')
      .reduce((s, t) => s + (Number(t.amount) || 0), 0);
    if (ledgerSvc > 0) return ledgerSvc;
    return this.periodServiceOrders().reduce((s, o) => s + (Number(o.totalPrice) || 0), 0);
  });

  periodTotalRevenue = computed(() => {
    const ledgerIncome = this.periodTransactions()
      .filter(t => t.type === 'INCOME')
      .reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const derived = this.periodRoomRevenue() + this.periodServiceRevenue();
    return Math.max(ledgerIncome, derived);
  });

  periodExpenses = computed(() => {
    return this.periodTransactions()
      .filter(t => t.type === 'EXPENSE')
      .reduce((s, t) => s + (Number(t.amount) || 0), 0);
  });

  periodNetProfit = computed(() => this.periodTotalRevenue() - this.periodExpenses());

  profitMarginPercent = computed(() => {
    const rev = this.periodTotalRevenue();
    if (rev <= 0) return 0;
    return Math.round((this.periodNetProfit() / rev) * 100);
  });

  roomRevenueShare = computed(() => {
    const total = this.periodRoomRevenue() + this.periodServiceRevenue();
    if (total <= 0) return 0;
    return Math.round((this.periodRoomRevenue() / total) * 100);
  });

  serviceRevenueShare = computed(() => {
    const total = this.periodRoomRevenue() + this.periodServiceRevenue();
    if (total <= 0) return 0;
    return Math.max(0, 100 - this.roomRevenueShare());
  });

  isOtaBooking(b: any): boolean {
    if (!b) return false;
    if (b.bookingSource === 'ONLINE_MARKETPLACE' || b.bookingSource === 'ONLINE_OTA') return true;
    const notes = String(b.notes || '').toLowerCase();
    return notes.includes('storefront') || notes.includes('sàn ota') || notes.includes('đặt hạng phòng');
  }

  periodOtaCount = computed(() => this.periodValidBookings().filter(b => this.isOtaBooking(b)).length);
  periodDirectCount = computed(() => this.periodValidBookings().length - this.periodOtaCount());

  otaChannelShare = computed(() => {
    const total = this.periodValidBookings().length;
    if (total === 0) return 0;
    return Math.round((this.periodOtaCount() / total) * 100);
  });

  periodNightsSold = computed(() => {
    return this.periodValidBookings().reduce((s, b) => s + (Number(b.nightsCount) || 1), 0);
  });

  periodDiscountsTotal = computed(() => {
    return this.periodValidBookings().reduce(
      (s, b) => s + (Number(b.discountAmount) || 0) + (Number(b.vipDiscountAmount) || 0),
      0
    );
  });

  periodDiscountedBookingsCount = computed(() => {
    return this.periodValidBookings().filter(
      b => (Number(b.discountAmount) || 0) > 0 || (Number(b.vipDiscountAmount) || 0) > 0
    ).length;
  });

  averageBookingValue = computed(() => {
    const count = this.periodValidBookings().length;
    if (count === 0) return 0;
    return this.periodRoomRevenue() / count;
  });

  // Live operational metrics
  openMaintenanceCount = computed(() =>
    (this.state.maintenanceTickets() || []).filter(m => m.status !== 'RESOLVED').length
  );

  pendingHousekeepingAndMaintCount = computed(() =>
    this.pendingHousekeepingCount() + this.openMaintenanceCount()
  );

  activeListingsCount = computed(() =>
    (this.state.marketplaceListings() || []).filter(l => (l as any).isPublished !== false && (l as any).status !== 'INACTIVE').length
  );

  activeVouchersCount = computed(() =>
    (this.state.vouchers() || []).filter(v => String((v as any).status || 'ACTIVE').toUpperCase() === 'ACTIVE').length
  );

  activeLeasesCount = computed(() =>
    (this.state.leases() || []).filter(l => String(l.status || '').toUpperCase() === 'ACTIVE').length
  );

  totalListingViews = computed(() =>
    (this.state.marketplaceListings() || []).reduce((s, l: any) => s + (Number(l.viewsCount || l.views) || 0), 0)
  );

  // Chart buckets
  dailyBuckets = computed<DailyBucket[]>(() => {
    const range = this.activeRange();
    const dayCount = range === 'TODAY' ? 7 : range === '7D' ? 7 : range === '30D' ? 10 : 7;
    const stepDays = range === '30D' ? 3 : range === 'QUARTER' ? 13 : 1;
    const today = new Date();
    const endOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);

    const bookings = this.periodValidBookings();
    const transactions = this.periodTransactions().filter(t => t.type === 'INCOME');
    const orders = this.periodServiceOrders();
    const useLedger = transactions.some(t => t.category === 'ROOM_RENT');

    const buckets: DailyBucket[] = [];
    for (let i = dayCount - 1; i >= 0; i--) {
      const bucketEnd = new Date(endOfToday);
      bucketEnd.setDate(bucketEnd.getDate() - i * stepDays);
      const bucketStart = new Date(bucketEnd.getFullYear(), bucketEnd.getMonth(), bucketEnd.getDate());
      bucketStart.setDate(bucketStart.getDate() - (stepDays - 1));

      const inBucket = (raw?: string | null) => {
        if (!raw) return false;
        const d = new Date(raw);
        if (isNaN(d.getTime())) return false;
        return d >= bucketStart && d <= bucketEnd;
      };

      const bList = bookings.filter(b => inBucket(b.createdAt || b.checkInDate));
      const roomRev = useLedger
        ? transactions.filter(t => t.category === 'ROOM_RENT' && inBucket(t.date)).reduce((s, t) => s + (Number(t.amount) || 0), 0)
        : bList.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);

      const svcLedger = transactions.filter(t => t.category === 'SERVICE' && inBucket(t.date)).reduce((s, t) => s + (Number(t.amount) || 0), 0);
      const svcOrders = orders.filter(o => inBucket(o.orderedAt)).reduce((s, o) => s + (Number(o.totalPrice) || 0), 0);
      const serviceRev = svcLedger > 0 ? svcLedger : svcOrders;

      const label = stepDays === 1
        ? ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][bucketEnd.getDay()]
        : `${bucketStart.getDate()}/${bucketStart.getMonth() + 1}`;
      const subLabel = stepDays === 1
        ? bucketEnd.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
        : `–${bucketEnd.getDate()}/${bucketEnd.getMonth() + 1}`;

      buckets.push({
        key: bucketStart.toISOString(),
        label,
        subLabel,
        roomRevenue: roomRev,
        serviceRevenue: serviceRev,
        totalRevenue: roomRev + serviceRev,
        bookingsCount: bList.length,
        barHeightPercent: 6
      });
    }

    const maxRev = Math.max(...buckets.map(b => b.totalRevenue), 0);
    buckets.forEach(b => {
      b.barHeightPercent = maxRev === 0 ? 6 : Math.max(8, Math.round((b.totalRevenue / maxRev) * 100));
    });
    return buckets;
  });

  peakBucket = computed<DailyBucket | null>(() => {
    const list = this.dailyBuckets();
    const withRev = list.filter(b => b.totalRevenue > 0);
    if (withRev.length === 0) return null;
    return withRev.reduce((best, cur) => (cur.totalRevenue > best.totalRevenue ? cur : best), withRev[0]);
  });

  averageBucketRevenue = computed(() => {
    const list = this.dailyBuckets();
    if (list.length === 0) return 0;
    return list.reduce((s, b) => s + b.totalRevenue, 0) / list.length;
  });

  // Top Performing Rooms
  realTopRooms = computed<RealRoomPerformance[]>(() => {
    const rooms = this.scopedRooms();
    const roomTypes = this.state.roomTypes();
    const bookings = this.periodValidBookings();

    const rtMap = new Map<number, string>();
    roomTypes.forEach(rt => rtMap.set(Number(rt.id), rt.name));

    const statsByRoomId = new Map<number, { count: number; nights: number; revenue: number }>();
    bookings.forEach(b => {
      const rId = Number(b.roomId);
      if (!rId) return;
      const prev = statsByRoomId.get(rId) || { count: 0, nights: 0, revenue: 0 };
      prev.count += 1;
      prev.nights += Number(b.nightsCount) || 1;
      prev.revenue += Number(b.totalAmount) || 0;
      statsByRoomId.set(rId, prev);
    });

    const periodDays = this.activeRange() === 'TODAY' ? 1 : this.activeRange() === '7D' ? 7 : this.activeRange() === 'QUARTER' ? 90 : 30;

    return rooms
      .map(r => {
        const st = statsByRoomId.get(Number(r.id)) || { count: 0, nights: 0, revenue: 0 };
        const rtName = (r.roomTypeId && rtMap.get(Number(r.roomTypeId))) || r.roomType || 'Tiêu chuẩn';
        return {
          roomId: r.id,
          roomNumber: r.roomNumber,
          roomType: rtName,
          floor: r.floor || 1,
          status: r.status || 'AVAILABLE',
          bookingsCount: st.count,
          nightsSold: st.nights,
          occupancyPercent: Math.min(100, Math.round((st.nights / periodDays) * 100)),
          revenue: st.revenue
        };
      })
      .sort((a, b) => b.revenue - a.revenue || b.nightsSold - a.nightsSold);
  });

  // Top Services & Minibar
  realTopServices = computed<RealServicePerformance[]>(() => {
    const orders = this.periodServiceOrders();
    const map = new Map<string, RealServicePerformance>();

    orders.forEach(o => {
      const key = (o.itemName || 'Dịch vụ khác').trim();
      const prev = map.get(key) || {
        name: key,
        category: this.formatCategory(o.category),
        quantity: 0,
        ordersCount: 0,
        revenue: 0
      };
      prev.quantity += Number(o.quantity) || 1;
      prev.ordersCount += 1;
      prev.revenue += Number(o.totalPrice) || 0;
      map.set(key, prev);
    });

    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue || b.quantity - a.quantity);
  });

  paginatedTopRooms(): RealRoomPerformance[] {
    return slicePage(this.realTopRooms(), this.topRoomsPageIndex(), this.topRoomsPageSize());
  }

  paginatedTopMinibar(): RealServicePerformance[] {
    return slicePage(this.realTopServices(), this.topMinibarPageIndex(), this.topMinibarPageSize());
  }

  formatShortMoney(val: number): string {
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1).replace(/\.0$/, '')}tr`;
    if (val >= 1_000) return `${Math.round(val / 1_000)}k`;
    return `${val}đ`;
  }

  formatShortDate(raw?: string | null): string {
    if (!raw) return '—';
    const d = new Date(raw);
    if (isNaN(d.getTime())) return String(raw).slice(0, 10);
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  }

  formatRoomStatus(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'OCCUPIED': return 'Đang ở';
      case 'BOOKED': return 'Đã đặt';
      case 'CLEANING': return 'Đang dọn';
      case 'MAINTENANCE': return 'Bảo trì';
      default: return 'Trống';
    }
  }

  formatCategory(cat?: string): string {
    switch ((cat || '').toUpperCase()) {
      case 'DRINK': return 'Đồ uống';
      case 'FOOD': return 'Ẩm thực';
      case 'LAUNDRY': return 'Giặt ủi';
      case 'VEHICLE': return 'Thuê xe';
      default: return 'Dịch vụ';
    }
  }

  exportCsvReport(): void {
    const lang = this.langService.currentLang();
    const isEn = lang === 'en';
    const isJa = lang === 'ja';
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const fileName = `host_dashboard_${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.csv`;

    const rows: string[][] = [
      [isEn ? 'HOST OPERATIONS DASHBOARD REPORT' : isJa ? 'ホスト運営ダッシュボードレポート' : 'BÁO CÁO TỔNG QUAN VẬN HÀNH CƠ SỞ', this.state.getCurrentAgentPropertyName()],
      [isEn ? 'Period' : isJa ? '期間' : 'Kỳ thống kê', this.activeRange(), isEn ? 'Exported At' : isJa ? '出力日時' : 'Thời điểm xuất', now.toLocaleString(isEn ? 'en-US' : isJa ? 'ja-JP' : 'vi-VN')],
      [isEn ? 'Total Revenue (VND)' : isJa ? '総売上 (VND)' : 'Tổng doanh thu (VND)', String(this.periodTotalRevenue()), isEn ? 'Net Cashflow (VND)' : isJa ? '純キャッシュフロー (VND)' : 'Dòng tiền ròng (VND)', String(this.periodNetProfit())],
      [isEn ? 'Host Wallet Balance (VND)' : isJa ? 'ホストウォレット残高 (VND)' : 'Số dư Ví Host (VND)', String(this.hostWalletBalance()), isEn ? 'Platform Debt (VND)' : isJa ? 'プラットフォーム未収金 (VND)' : 'Công nợ phí sàn (VND)', String(this.hostPlatformDebt())],
      [],
      isEn
        ? ['Room', 'Room Type', 'Bookings', 'Nights Sold', 'Occupancy (%)', 'Status', 'Revenue (VND)']
        : isJa
          ? ['部屋番号', '部屋タイプ', '予約数', '販売泊数', '稼働率 (%)', 'ステータス', '売上 (VND)']
          : ['Phòng', 'Hạng Phòng', 'Số Đơn', 'Số Đêm', 'Công Suất (%)', 'Trạng Thái', 'Doanh Thu (VND)'],
      ...this.realTopRooms().map(r => [
        `P.${r.roomNumber}`,
        r.roomType,
        String(r.bookingsCount),
        String(r.nightsSold),
        String(r.occupancyPercent),
        this.formatRoomStatus(r.status),
        String(r.revenue)
      ])
    ];

    const csv = '\uFEFF' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    this.onExportCsv.emit();
  }
}
