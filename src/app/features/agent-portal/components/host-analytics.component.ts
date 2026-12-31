import { Component, Input, Output, EventEmitter, WritableSignal, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';
import { AgentStateService } from '../services/agent-state.service';

export type AnalyticsRange = 'TODAY' | '7D' | '30D' | 'QUARTER' | 'ALL';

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

@Component({
  selector: 'app-host-analytics',
  standalone: true,
  imports: [CommonModule, TablePaginationComponent],
  styleUrl: '../agent-portal.css',
  styles: [`
    :host {
      --ha-surface: #0f172a;
      --ha-card: #131d33;
      --ha-subtle: #11192c;
      --ha-hover: #1a2642;
      --ha-border: rgba(148, 163, 184, 0.16);
      --ha-border-strong: rgba(148, 163, 184, 0.28);
      --ha-text: #f8fafc;
      --ha-secondary: #cbd5e1;
      --ha-muted: #94a3b8;
      --ha-accent: #6366f1;
      --ha-accent-hover: #4f46e5;
      --ha-accent-soft: rgba(99, 102, 241, 0.14);
      --ha-accent-border: rgba(129, 140, 248, 0.34);
      --ha-bar-secondary: #475569;
      display: block;
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
    }

    :host-context(.light-mode),
    :host-context(body.theme-light) {
      --ha-surface: #f8fafc;
      --ha-card: #ffffff;
      --ha-subtle: #f8fafc;
      --ha-hover: #f1f5f9;
      --ha-border: #e2e8f0;
      --ha-border-strong: #cbd5e1;
      --ha-text: #0f172a;
      --ha-secondary: #334155;
      --ha-muted: #64748b;
      --ha-accent: #4f46e5;
      --ha-accent-hover: #4338ca;
      --ha-accent-soft: #eef2ff;
      --ha-accent-border: #c7d2fe;
      --ha-bar-secondary: #cbd5e1;
    }

    /* Top Control Bar */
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
      margin-bottom: 18px;
    }

    .ha-page-title {
      font-size: 1.08rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--ha-text);
      margin: 0;
    }

    .ha-page-sub {
      font-size: 0.78rem;
      color: var(--ha-muted);
      margin-top: 2px;
    }

    .ha-range-group {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 4px;
      border-radius: 11px;
      background: var(--ha-subtle);
      border: 1px solid var(--ha-border);
    }

    .ha-range-btn {
      border: 1px solid transparent;
      background: transparent;
      color: var(--ha-muted);
      font-size: 0.76rem;
      font-weight: 600;
      padding: 6px 12px;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.15s ease;
      white-space: nowrap;
    }

    .ha-range-btn:hover {
      color: var(--ha-text);
    }

    .ha-range-btn.active {
      background: var(--ha-accent);
      color: #ffffff;
      border-color: var(--ha-accent);
    }

    .ha-action-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 34px;
      padding: 0 13px;
      border-radius: 9px;
      border: 1px solid var(--ha-border-strong);
      background: var(--ha-card);
      color: var(--ha-secondary);
      font-size: 0.76rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .ha-action-btn:hover {
      border-color: var(--ha-accent);
      color: var(--ha-accent);
      background: var(--ha-accent-soft);
    }

    /* Executive KPI Cards */
    .ha-kpi-card {
      background: var(--ha-card);
      border: 1px solid var(--ha-border);
      border-radius: 15px;
      padding: 18px 20px;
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
      margin-bottom: 10px;
    }

    .ha-kpi-lbl {
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: var(--ha-muted);
    }

    .ha-kpi-ico {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      background: var(--ha-accent-soft);
      color: var(--ha-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
      flex-shrink: 0;
    }

    .ha-kpi-val {
      font-size: 1.52rem;
      font-weight: 700;
      letter-spacing: -0.025em;
      color: var(--ha-text);
      font-variant-numeric: tabular-nums;
      line-height: 1.2;
    }

    .ha-kpi-foot {
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--ha-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 0.74rem;
      color: var(--ha-muted);
    }

    .ha-kpi-foot strong {
      color: var(--ha-secondary);
      font-weight: 600;
    }

    .ha-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 0.7rem;
      font-weight: 600;
      background: var(--ha-subtle);
      border: 1px solid var(--ha-border);
      color: var(--ha-secondary);
    }

    .ha-pill-accent {
      background: var(--ha-accent-soft);
      border-color: var(--ha-accent-border);
      color: var(--ha-accent);
    }

    /* Section Card */
    .ha-card {
      background: var(--ha-card);
      border: 1px solid var(--ha-border);
      border-radius: 16px;
      padding: 20px;
      height: 100%;
    }

    .ha-card-head {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 16px;
    }

    .ha-card-title {
      font-size: 0.92rem;
      font-weight: 700;
      color: var(--ha-text);
      letter-spacing: -0.015em;
      margin: 0;
    }

    .ha-card-sub {
      font-size: 0.75rem;
      color: var(--ha-muted);
      margin-top: 2px;
    }

    /* Chart */
    .ha-legend {
      display: flex;
      align-items: center;
      gap: 14px;
      font-size: 0.73rem;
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
      height: 215px;
      display: flex;
      align-items: flex-end;
      gap: 10px;
      padding: 12px 4px 4px;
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
      font-variant-numeric: tabular-nums;
      margin-bottom: 6px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 100%;
    }

    .ha-bar-track {
      width: 100%;
      max-width: 44px;
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      align-items: stretch;
    }

    .ha-bar-fill {
      width: 100%;
      border-radius: 8px 8px 4px 4px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      background: var(--ha-subtle);
      border: 1px solid var(--ha-border);
      transition: height 0.3s ease, border-color 0.15s ease;
      cursor: pointer;
    }

    .ha-bar-fill:hover {
      border-color: var(--ha-accent);
    }

    .ha-bar-seg-service {
      background: var(--ha-bar-secondary);
      width: 100%;
    }

    .ha-bar-seg-room {
      background: var(--ha-accent);
      width: 100%;
    }

    .ha-bar-labels {
      display: flex;
      gap: 10px;
      padding: 8px 4px 0;
    }

    .ha-bar-lbl-col {
      flex: 1;
      text-align: center;
      min-width: 0;
    }

    .ha-bar-day {
      font-size: 0.73rem;
      font-weight: 600;
      color: var(--ha-secondary);
    }

    .ha-bar-date {
      font-size: 0.66rem;
      color: var(--ha-muted);
    }

    .ha-chart-foot {
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px solid var(--ha-border);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 0.76rem;
      color: var(--ha-muted);
    }

    .ha-chart-foot strong {
      color: var(--ha-text);
      font-weight: 600;
    }

    /* Progress Bars */
    .ha-prog-row {
      margin-bottom: 13px;
    }

    .ha-prog-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 0.77rem;
      margin-bottom: 5px;
    }

    .ha-prog-lbl {
      color: var(--ha-secondary);
      font-weight: 500;
    }

    .ha-prog-val {
      color: var(--ha-text);
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }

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

    .ha-prog-fill.fill-muted {
      background: var(--ha-bar-secondary);
    }

    .ha-mini-box {
      padding: 12px;
      border-radius: 12px;
      background: var(--ha-subtle);
      border: 1px solid var(--ha-border);
    }

    .ha-mini-lbl {
      font-size: 0.71rem;
      color: var(--ha-muted);
      font-weight: 500;
    }

    .ha-mini-val {
      font-size: 0.96rem;
      font-weight: 700;
      color: var(--ha-text);
      font-variant-numeric: tabular-nums;
      margin-top: 3px;
    }

    .ha-mini-sub {
      font-size: 0.69rem;
      color: var(--ha-muted);
      margin-top: 2px;
    }

    /* Operational Quick Strip */
    .ha-op-card {
      background: var(--ha-card);
      border: 1px solid var(--ha-border);
      border-radius: 13px;
      padding: 14px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      cursor: pointer;
      transition: border-color 0.16s ease, background 0.16s ease;
    }

    .ha-op-card:hover {
      border-color: var(--ha-accent);
      background: var(--ha-hover);
    }

    .ha-op-ico {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: var(--ha-subtle);
      border: 1px solid var(--ha-border);
      color: var(--ha-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
      flex-shrink: 0;
    }

    .ha-op-title {
      font-size: 0.74rem;
      color: var(--ha-muted);
      font-weight: 500;
    }

    .ha-op-val {
      font-size: 1.05rem;
      font-weight: 700;
      color: var(--ha-text);
      line-height: 1.2;
      margin-top: 2px;
    }

    .ha-op-arrow {
      font-size: 0.72rem;
      color: var(--ha-muted);
    }

    /* Clean Tables */
    .ha-table {
      width: 100%;
      border-collapse: collapse;
    }

    .ha-table thead th {
      padding: 9px 10px;
      font-size: 0.69rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--ha-muted);
      border-bottom: 1px solid var(--ha-border);
      white-space: nowrap;
    }

    .ha-table tbody td {
      padding: 11px 10px;
      font-size: 0.81rem;
      color: var(--ha-secondary);
      border-bottom: 1px solid var(--ha-border);
      vertical-align: middle;
    }

    .ha-table tbody tr:last-child td {
      border-bottom: none;
    }

    .ha-table tbody tr:hover td {
      background: var(--ha-hover);
    }

    .ha-rank {
      width: 24px;
      height: 24px;
      border-radius: 7px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.72rem;
      font-weight: 700;
      background: var(--ha-subtle);
      border: 1px solid var(--ha-border);
      color: var(--ha-muted);
    }

    .ha-rank.top {
      background: var(--ha-accent);
      border-color: var(--ha-accent);
      color: #ffffff;
    }

    .ha-empty {
      text-align: center;
      padding: 28px 14px;
      font-size: 0.8rem;
      color: var(--ha-muted);
    }

    /* Room Inventory Segmented Bar */
    .ha-seg-bar {
      height: 10px;
      border-radius: 999px;
      overflow: hidden;
      display: flex;
      gap: 2px;
      background: var(--ha-subtle);
      border: 1px solid var(--ha-border);
    }

    .ha-seg-part {
      height: 100%;
      transition: width 0.3s ease;
    }
  `],
  template: `
    <!-- 1. TOP TOOLBAR -->
    <div class="ha-toolbar">
      <div>
        <h5 class="ha-page-title">Tổng quan &amp; Thống kê vận hành</h5>
        <div class="ha-page-sub">
          {{ state.getCurrentAgentPropertyName() }} · Dữ liệu tổng hợp trực tiếp từ đơn đặt phòng, hóa đơn, dịch vụ và sổ quỹ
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

        <button *ngIf="hasPermission('ANALYTICS_EXPORT')" type="button" class="ha-action-btn" (click)="exportCsvReport()">
          <i class="fas fa-download"></i>
          <span>Xuất CSV</span>
        </button>

        <button type="button" class="ha-action-btn" (click)="onRefresh.emit()">
          <i class="fas fa-arrows-rotate"></i>
          <span>Làm mới</span>
        </button>
      </div>
    </div>

    <!-- 2. FOUR EXECUTIVE KPI CARDS -->
    <div class="row g-3 mb-3">
      <!-- KPI 1: Revenue -->
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="ha-kpi-card" (click)="navigate('HOST_LEDGER')">
          <div>
            <div class="ha-kpi-head">
              <span class="ha-kpi-lbl">Doanh thu vận hành</span>
              <span class="ha-kpi-ico"><i class="fas fa-coins"></i></span>
            </div>
            <div class="ha-kpi-val">{{ periodTotalRevenue() | number }}đ</div>
          </div>
          <div class="ha-kpi-foot">
            <span>Phòng: <strong>{{ periodRoomRevenue() | number }}đ</strong></span>
            <span class="ha-pill ha-pill-accent">{{ periodValidBookings().length }} đơn</span>
          </div>
        </div>
      </div>

      <!-- KPI 2: Occupancy -->
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="ha-kpi-card" (click)="navigate('HOST_ROOMS')">
          <div>
            <div class="ha-kpi-head">
              <span class="ha-kpi-lbl">Công suất phòng hiện tại</span>
              <span class="ha-kpi-ico"><i class="fas fa-bed"></i></span>
            </div>
            <div class="ha-kpi-val">{{ liveOccupancyRate() }}%</div>
          </div>
          <div class="ha-kpi-foot">
            <span>Đang ở: <strong>{{ occupiedRoomsCount() }}/{{ totalRoomsCount() }}</strong></span>
            <span>Trống: <strong>{{ availableRoomsCount() }}</strong></span>
          </div>
        </div>
      </div>

      <!-- KPI 3: Bookings & Channel -->
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="ha-kpi-card" (click)="navigate('HOST_BOOKINGS')">
          <div>
            <div class="ha-kpi-head">
              <span class="ha-kpi-lbl">Lượt đặt &amp; Lưu trú</span>
              <span class="ha-kpi-ico"><i class="fas fa-calendar-check"></i></span>
            </div>
            <div class="ha-kpi-val">{{ periodValidBookings().length }} đơn</div>
          </div>
          <div class="ha-kpi-foot">
            <span>OTA: <strong>{{ periodOtaCount() }}</strong> · Quầy: <strong>{{ periodDirectCount() }}</strong></span>
            <span>{{ periodNightsSold() }} đêm</span>
          </div>
        </div>
      </div>

      <!-- KPI 4: Net Profit -->
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="ha-kpi-card" (click)="navigate('HOST_LEDGER')">
          <div>
            <div class="ha-kpi-head">
              <span class="ha-kpi-lbl">Dòng tiền ròng sổ quỹ</span>
              <span class="ha-kpi-ico"><i class="fas fa-wallet"></i></span>
            </div>
            <div class="ha-kpi-val">{{ periodNetProfit() | number }}đ</div>
          </div>
          <div class="ha-kpi-foot">
            <span>Chi phí: <strong>{{ periodExpenses() | number }}đ</strong></span>
            <span class="ha-pill">Biên {{ profitMarginPercent() }}%</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 3. OPERATIONAL QUICK STRIP (4 LIVE STATUS METRICS) -->
    <div class="row g-3 mb-3">
      <div class="col-6 col-xl-3">
        <div class="ha-op-card" (click)="navigate('HOST_BOOKINGS')">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <span class="ha-op-ico"><i class="fas fa-key"></i></span>
            <div class="min-w-0">
              <div class="ha-op-title text-truncate">Chờ nhận phòng</div>
              <div class="ha-op-val">{{ pendingCheckInCount() }} đơn</div>
            </div>
          </div>
          <i class="fas fa-chevron-right ha-op-arrow"></i>
        </div>
      </div>

      <div class="col-6 col-xl-3">
        <div class="ha-op-card" (click)="navigate('HOST_HOUSEKEEPING')">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <span class="ha-op-ico"><i class="fas fa-broom"></i></span>
            <div class="min-w-0">
              <div class="ha-op-title text-truncate">Buồng phòng / Bảo trì</div>
              <div class="ha-op-val">{{ pendingHousekeepingAndMaintCount() }} việc</div>
            </div>
          </div>
          <i class="fas fa-chevron-right ha-op-arrow"></i>
        </div>
      </div>

      <div class="col-6 col-xl-3">
        <div class="ha-op-card" (click)="navigate('HOST_MARKETPLACE')">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <span class="ha-op-ico"><i class="fas fa-globe"></i></span>
            <div class="min-w-0">
              <div class="ha-op-title text-truncate">Tin đăng sàn OTA</div>
              <div class="ha-op-val">{{ activeListingsCount() }}/{{ state.marketplaceListings().length }} live</div>
            </div>
          </div>
          <i class="fas fa-chevron-right ha-op-arrow"></i>
        </div>
      </div>

      <div class="col-6 col-xl-3">
        <div class="ha-op-card" (click)="navigate('HOST_CUSTOMERS')">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <span class="ha-op-ico"><i class="fas fa-users"></i></span>
            <div class="min-w-0">
              <div class="ha-op-title text-truncate">Khách lưu trú &amp; Nhân sự</div>
              <div class="ha-op-val">{{ state.guestProfiles().length }} khách · {{ state.agentStaffList().length }} NV</div>
            </div>
          </div>
          <i class="fas fa-chevron-right ha-op-arrow"></i>
        </div>
      </div>
    </div>

    <!-- 4. CHART & REVENUE COMPOSITION -->
    <div class="row g-3 mb-3">
      <!-- Left: Revenue Chart -->
      <div class="col-12 col-xl-8">
        <div class="ha-card d-flex flex-column justify-content-between">
          <div>
            <div class="ha-card-head">
              <div>
                <h6 class="ha-card-title">Biến động doanh thu theo thời gian</h6>
                <div class="ha-card-sub">Tổng hợp tiền phòng và dịch vụ phát sinh theo từng mốc thời gian thực</div>
              </div>
              <div class="ha-legend">
                <span><span class="ha-legend-dot" style="background: var(--ha-accent);"></span>Tiền phòng</span>
                <span><span class="ha-legend-dot" style="background: var(--ha-bar-secondary);"></span>Dịch vụ / Minibar</span>
              </div>
            </div>

            <div class="ha-chart-grid">
              <div class="ha-bar-col" *ngFor="let bucket of dailyBuckets()">
                <div class="ha-bar-top-val">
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

          <div class="ha-chart-foot">
            <div *ngIf="peakBucket() as peak">
              Cao điểm nhất: <strong>{{ peak.label }} ({{ peak.subLabel }})</strong> — <strong>{{ peak.totalRevenue | number }}đ</strong> ({{ peak.bookingsCount }} đơn)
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
                <div class="ha-card-sub">Phân bổ tỷ trọng doanh thu và nguồn đặt phòng</div>
              </div>
            </div>

            <!-- Room Revenue Share -->
            <div class="ha-prog-row">
              <div class="ha-prog-head">
                <span class="ha-prog-lbl">Tiền phòng lưu trú</span>
                <span class="ha-prog-val">{{ periodRoomRevenue() | number }}đ ({{ roomRevenueShare() }}%)</span>
              </div>
              <div class="ha-prog-track">
                <div class="ha-prog-fill" [style.width.%]="roomRevenueShare()"></div>
              </div>
            </div>

            <!-- Service / Minibar Revenue Share -->
            <div class="ha-prog-row">
              <div class="ha-prog-head">
                <span class="ha-prog-lbl">Dịch vụ &amp; Minibar F&amp;B</span>
                <span class="ha-prog-val">{{ periodServiceRevenue() | number }}đ ({{ serviceRevenueShare() }}%)</span>
              </div>
              <div class="ha-prog-track">
                <div class="ha-prog-fill fill-muted" [style.width.%]="serviceRevenueShare()"></div>
              </div>
            </div>

            <!-- OTA vs Direct Channel Share -->
            <div class="ha-prog-row">
              <div class="ha-prog-head">
                <span class="ha-prog-lbl">Tỷ trọng đặt qua Sàn OTA</span>
                <span class="ha-prog-val">{{ periodOtaCount() }}/{{ periodValidBookings().length }} đơn ({{ otaChannelShare() }}%)</span>
              </div>
              <div class="ha-prog-track">
                <div class="ha-prog-fill" [style.width.%]="otaChannelShare()"></div>
              </div>
            </div>

            <!-- 2 Real Mini Stat Boxes -->
            <div class="row g-2 mt-2">
              <div class="col-6">
                <div class="ha-mini-box">
                  <div class="ha-mini-lbl">Ưu đãi Voucher / VIP</div>
                  <div class="ha-mini-val">-{{ periodDiscountsTotal() | number }}đ</div>
                  <div class="ha-mini-sub">{{ periodDiscountedBookingsCount() }} đơn áp dụng</div>
                </div>
              </div>
              <div class="col-6">
                <div class="ha-mini-box">
                  <div class="ha-mini-lbl">Giá trị đơn TB (ADR)</div>
                  <div class="ha-mini-val">{{ averageBookingValue() | number:'1.0-0' }}đ</div>
                  <div class="ha-mini-sub">{{ totalListingViews() | number }} lượt xem OTA</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Room Inventory Status Strip -->
          <div class="mt-3 pt-3" style="border-top: 1px solid var(--ha-border);">
            <div class="d-flex align-items-center justify-content-between mb-2" style="font-size: 0.74rem;">
              <span style="color: var(--ha-muted); font-weight: 600;">Trạng thái kho phòng ({{ totalRoomsCount() }})</span>
              <span style="color: var(--ha-secondary); font-weight: 600;">{{ occupiedRoomsCount() }} ở · {{ bookedRoomsCount() }} đặt · {{ availableRoomsCount() }} trống</span>
            </div>
            <div class="ha-seg-bar">
              <div class="ha-seg-part" [style.width.%]="roomStatusPct('OCCUPIED')" style="background: var(--ha-accent);" title="Đang ở"></div>
              <div class="ha-seg-part" [style.width.%]="roomStatusPct('BOOKED')" style="background: #818cf8; opacity: 0.7;" title="Đã đặt trước"></div>
              <div class="ha-seg-part" [style.width.%]="roomStatusPct('CLEANING')" style="background: var(--ha-bar-secondary);" title="Đang dọn / Bảo trì"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 5. TOP PERFORMING ROOMS & TOP SERVICES TABLES -->
    <div class="row g-3">
      <!-- Left: Top Performing Rooms -->
      <div class="col-12 col-xl-7">
        <div class="modern-card border border-secondary border-opacity-25 shadow-lg rounded-4 p-4 h-100">
          <div class="d-flex align-items-center justify-content-between mb-3">
            <div>
              <h5 class="card-title-text mb-0">Hiệu Suất Khai Thác Theo Phòng</h5>
              <div class="text-secondary micro-text">Xếp hạng doanh thu và số đêm đã bán thực tế của từng phòng</div>
            </div>
            <span class="ha-pill">{{ realTopRooms().length }} phòng</span>
          </div>

          <div class="table-responsive">
            <table class="table table-modern align-middle">
              <thead>
                <tr>
                  <th style="width: 48px;" class="text-center">#</th>
                  <th>Phòng</th>
                  <th>Hạng Phòng</th>
                  <th class="text-center">Đơn / Đêm</th>
                  <th class="text-center">Trạng Thái</th>
                  <th class="text-end">Doanh Thu</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngIf="paginatedTopRooms().length === 0">
                  <td colspan="6" class="text-center py-5 text-secondary micro-text">Chưa có dữ liệu phòng trong cơ sở này.</td>
                </tr>
                <tr *ngFor="let room of paginatedTopRooms(); let i = index">
                  <td class="text-center">
                    <span class="ha-rank" [class.top]="(topRoomsPageIndex() * topRoomsPageSize() + i) === 0">
                      {{ topRoomsPageIndex() * topRoomsPageSize() + i + 1 }}
                    </span>
                  </td>
                  <td>
                    <div class="fw-bold" style="color: var(--ha-text);">Phòng {{ room.roomNumber }}</div>
                    <div class="text-secondary micro-text">Tầng {{ room.floor || 1 }}</div>
                  </td>
                  <td><span class="ha-pill">{{ room.roomType }}</span></td>
                  <td class="text-center font-monospace">
                    <strong style="color: var(--ha-text);">{{ room.bookingsCount }}</strong> đơn · {{ room.nightsSold }} đêm
                  </td>
                  <td class="text-center">
                    <span class="ha-pill" [class.ha-pill-accent]="room.status === 'OCCUPIED'">
                      {{ formatRoomStatus(room.status) }}
                    </span>
                  </td>
                  <td class="text-end font-monospace fw-bold" style="color: var(--ha-text);">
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

      <!-- Right: Top Selling Services & Minibar -->
      <div class="col-12 col-xl-5">
        <div class="modern-card border border-secondary border-opacity-25 shadow-lg rounded-4 p-4 h-100">
          <div class="d-flex align-items-center justify-content-between mb-3">
            <div>
              <h5 class="card-title-text mb-0">Dịch Vụ &amp; Minibar Bán Chạy</h5>
              <div class="text-secondary micro-text">Thống kê thực tế từ các đơn dịch vụ đã ghi nhận</div>
            </div>
            <span class="ha-pill">{{ state.services().length }} danh mục</span>
          </div>

          <div class="table-responsive">
            <table class="table table-modern align-middle">
              <thead>
                <tr>
                  <th>Sản Phẩm / Dịch Vụ</th>
                  <th class="text-center">Số Lượng</th>
                  <th class="text-end">Doanh Thu</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngIf="paginatedTopMinibar().length === 0">
                  <td colspan="3" class="text-center py-5 text-secondary micro-text">
                    Chưa có đơn dịch vụ / Minibar phát sinh trong kỳ này.
                  </td>
                </tr>
                <tr *ngFor="let item of paginatedTopMinibar()">
                  <td>
                    <div class="fw-bold" style="color: var(--ha-text);">{{ item.name }}</div>
                    <div class="text-secondary micro-text">{{ item.category }} · {{ item.ordersCount }} lượt gọi</div>
                  </td>
                  <td class="text-center font-monospace fw-bold" style="color: var(--ha-text);">x{{ item.quantity }}</td>
                  <td class="text-end font-monospace fw-bold" style="color: var(--ha-text);">{{ item.revenue | number }}đ</td>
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
        </div>
      </div>
    </div>
  `
})
export class HostAnalyticsComponent {
  readonly state = inject(AgentStateService);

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

  localRange = signal<AnalyticsRange>('30D');
  topRoomsPageIndex = signal<number>(0);
  topRoomsPageSize = signal<number>(5);
  topMinibarPageIndex = signal<number>(0);
  topMinibarPageSize = signal<number>(5);

  activeRange = computed<AnalyticsRange>(() => {
    return this.agentAnalyticsTimeRange ? this.agentAnalyticsTimeRange() : this.localRange();
  });

  selectRange(r: AnalyticsRange): void {
    this.localRange.set(r);
    this.topRoomsPageIndex.set(0);
    this.topMinibarPageIndex.set(0);
    this.onSetTimeRange.emit(r);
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
  cleaningRoomsCount = computed(() => this.scopedRooms().filter(r => r.status === 'CLEANING' || r.status === 'MAINTENANCE').length);

  liveOccupancyRate = computed(() => {
    const total = this.totalRoomsCount();
    if (total === 0) return 0;
    return Math.round((this.occupiedRoomsCount() / total) * 100);
  });

  roomStatusPct(status: 'OCCUPIED' | 'BOOKED' | 'CLEANING'): number {
    const total = this.totalRoomsCount();
    if (total === 0) return 0;
    const count = status === 'OCCUPIED'
      ? this.occupiedRoomsCount()
      : status === 'BOOKED'
        ? this.bookedRoomsCount()
        : this.cleaningRoomsCount();
    return Math.round((count / total) * 100);
  }

  // Period filtered collections
  periodValidBookings = computed(() => {
    return (this.state.bookings() || []).filter(b => {
      const st = String(b.status || '').toUpperCase();
      if (st === 'CANCELLED') return false;
      return this.isInRange(b.createdAt || b.checkInDate);
    });
  });

  periodTransactions = computed(() => {
    return (this.state.transactions() || []).filter(t => this.isInRange(t.date));
  });

  periodServiceOrders = computed(() => {
    return (this.state.serviceOrders() || []).filter(o => this.isInRange(o.orderedAt));
  });

  // Financial KPIs (Real ledger OR fallback to real bookings + service orders)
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
    if (b.bookingSource === 'ONLINE_MARKETPLACE') return true;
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

  // Live operational counts
  pendingCheckInCount = computed(() => {
    return (this.state.bookings() || []).filter(b => {
      const st = String(b.status || '').toUpperCase();
      return st === 'CONFIRMED' || st === 'BOOKED' || st === 'PENDING';
    }).length;
  });

  pendingHousekeepingAndMaintCount = computed(() => {
    const hk = this.pendingHousekeepingCount();
    const maint = (this.state.maintenanceTickets() || []).filter(m => m.status !== 'RESOLVED').length;
    return hk + maint;
  });

  activeListingsCount = computed(() => {
    return (this.state.marketplaceListings() || []).filter(l => (l as any).isPublished !== false && (l as any).status !== 'INACTIVE').length;
  });

  totalListingViews = computed(() => {
    return (this.state.marketplaceListings() || []).reduce((s, l: any) => s + (Number(l.viewsCount || l.views) || 0), 0);
  });

  // Real Chart Buckets (7 daily bars for TODAY/7D/30D/ALL recent 7d, or 10 grouped buckets for 30D/QUARTER)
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
    const sum = list.reduce((s, b) => s + b.totalRevenue, 0);
    return sum / list.length;
  });

  // Real Top Performing Rooms (Computed from actual Rooms + Bookings)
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

  // Real Top Services & Minibar (Computed from actual ServiceOrders)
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
    const rows: string[][] = [
      ['Báo cáo Thống kê Agent Portal', this.state.selectedProperty()?.name || 'SmartStay'],
      ['Khoảng thời gian', this.activeRange()],
      ['Tổng doanh thu (VNĐ)', String(this.periodTotalRevenue())],
      ['Tiền phòng (VNĐ)', String(this.periodRoomRevenue())],
      ['Dịch vụ & Minibar (VNĐ)', String(this.periodServiceRevenue())],
      ['Chi phí sổ quỹ (VNĐ)', String(this.periodExpenses())],
      ['Dòng tiền ròng (VNĐ)', String(this.periodNetProfit())],
      ['Số đơn đặt phòng', String(this.periodValidBookings().length)],
      [],
      ['Phòng', 'Hạng phòng', 'Số đơn', 'Số đêm', 'Doanh thu (VNĐ)'],
      ...this.realTopRooms().map(r => [
        `Phòng ${r.roomNumber}`,
        r.roomType,
        String(r.bookingsCount),
        String(r.nightsSold),
        String(r.revenue)
      ])
    ];

    const csv = '\uFEFF' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smartstay-host-analytics-${this.activeRange().toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    this.onExportCsv.emit();
  }
}
