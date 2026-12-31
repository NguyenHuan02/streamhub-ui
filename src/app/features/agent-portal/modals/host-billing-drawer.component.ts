import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActiveBillingReceipt, Room } from '../../../shared/models/dashboard.models';

@Component({
  selector: 'app-host-billing-drawer',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    :host {
      --bd-surface: #0f172a;
      --bd-subtle: #111c32;
      --bd-card: #152038;
      --bd-hover: #1e293b;
      --bd-border: #1e293b;
      --bd-border-strong: #334155;
      --bd-text: #f8fafc;
      --bd-secondary: #cbd5e1;
      --bd-muted: #94a3b8;
      --bd-accent: #6366f1;
      --bd-accent-hover: #4f46e5;
      --bd-accent-soft: rgba(99, 102, 241, 0.14);
      --bd-accent-border: rgba(129, 140, 248, 0.36);
      --bd-danger: #f87171;
      --bd-shadow: -16px 0 48px rgba(0, 0, 0, 0.55);
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
    }

    :host-context(body.theme-light),
    :host-context([data-theme="light"]),
    :host-context(.light-mode) {
      --bd-surface: #ffffff;
      --bd-subtle: #f8fafc;
      --bd-card: #ffffff;
      --bd-hover: #f1f5f9;
      --bd-border: #e2e8f0;
      --bd-border-strong: #cbd5e1;
      --bd-text: #0f172a;
      --bd-secondary: #334155;
      --bd-muted: #64748b;
      --bd-accent: #4f46e5;
      --bd-accent-hover: #4338ca;
      --bd-accent-soft: #eef2ff;
      --bd-accent-border: #c7d2fe;
      --bd-danger: #dc2626;
      --bd-shadow: -16px 0 44px rgba(15, 23, 42, 0.14);
    }

    .bd-overlay {
      position: fixed;
      inset: 0;
      z-index: 1070;
      background: rgba(2, 6, 23, 0.62);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      display: flex;
      justify-content: flex-end;
      animation: bdFade 0.18s ease-out;
    }

    :host-context(body.theme-light) .bd-overlay,
    :host-context([data-theme="light"]) .bd-overlay,
    :host-context(.light-mode) .bd-overlay {
      background: rgba(15, 23, 42, 0.38);
    }

    .bd-drawer {
      width: 100%;
      max-width: 620px;
      height: 100vh;
      background: var(--bd-surface);
      border-left: 1px solid var(--bd-border-strong);
      box-shadow: var(--bd-shadow);
      color: var(--bd-text);
      display: flex;
      flex-direction: column;
      animation: bdSlideIn 0.22s cubic-bezier(0.16, 1, 0.3, 1);
    }

    @keyframes bdFade {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes bdSlideIn {
      from { transform: translateX(100%); }
      to { transform: translateX(0); }
    }

    /* Header */
    .bd-head {
      padding: 18px 24px;
      background: var(--bd-surface);
      border-bottom: 1px solid var(--bd-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-shrink: 0;
    }

    .bd-room-pill {
      height: 40px;
      padding: 0 13px;
      border-radius: 10px;
      background: var(--bd-accent-soft);
      border: 1px solid var(--bd-accent-border);
      color: var(--bd-accent);
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.98rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .bd-title {
      font-size: 1.05rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--bd-text);
      line-height: 1.3;
    }

    .bd-sub {
      font-size: 0.76rem;
      color: var(--bd-muted);
      margin-top: 2px;
    }

    .bd-close {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      border: 1px solid var(--bd-border);
      background: transparent;
      color: var(--bd-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.15s ease, color 0.15s ease;
    }

    .bd-close:hover {
      background: var(--bd-subtle);
      color: var(--bd-text);
    }

    /* Body */
    .bd-body {
      flex: 1;
      overflow-y: auto;
      padding: 18px 24px;
      background: var(--bd-subtle);
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .bd-card {
      background: var(--bd-card);
      border: 1px solid var(--bd-border);
      border-radius: 14px;
      padding: 16px 18px;
    }

    .bd-card-transfer {
      border-color: var(--bd-accent-border);
      background: var(--bd-card);
    }

    .bd-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 14px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--bd-border);
    }

    .bd-sec-left {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }

    .bd-sec-num {
      width: 22px;
      height: 22px;
      border-radius: 6px;
      background: var(--bd-accent-soft);
      color: var(--bd-accent);
      font-size: 0.7rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .bd-sec-title {
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: var(--bd-secondary);
    }

    .bd-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 0.71rem;
      font-weight: 600;
      background: var(--bd-subtle);
      border: 1px solid var(--bd-border-strong);
      color: var(--bd-muted);
    }

    .bd-pill-accent {
      background: var(--bd-accent-soft);
      border-color: var(--bd-accent-border);
      color: var(--bd-accent);
    }

    .bd-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }

    /* Info Grid */
    .bd-info-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px 18px;
    }

    .bd-info-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .bd-info-item.full {
      grid-column: span 2;
    }

    .bd-info-lbl {
      font-size: 0.72rem;
      font-weight: 500;
      color: var(--bd-muted);
    }

    .bd-info-val {
      font-size: 0.83rem;
      font-weight: 600;
      color: var(--bd-text);
    }

    /* Stay Timeline */
    .bd-stay-grid {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 11px;
      background: var(--bd-subtle);
      border: 1px solid var(--bd-border);
      margin-bottom: 12px;
    }

    .bd-stay-lbl {
      font-size: 0.68rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--bd-muted);
    }

    .bd-stay-val {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.86rem;
      font-weight: 700;
      color: var(--bd-text);
      margin-top: 2px;
    }

    /* Nightly breakdown */
    .bd-sub-box {
      padding: 10px 12px;
      border-radius: 10px;
      background: var(--bd-subtle);
      border: 1px solid var(--bd-border);
      margin-bottom: 12px;
    }

    .bd-sub-head {
      font-size: 0.71rem;
      font-weight: 600;
      color: var(--bd-muted);
      margin-bottom: 6px;
    }

    .bd-line-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 5px 0;
      border-bottom: 1px solid var(--bd-border);
      font-size: 0.8rem;
    }

    .bd-line-row:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }

    .bd-subtotal {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 10px;
      border-top: 1px solid var(--bd-border);
      font-size: 0.82rem;
      color: var(--bd-muted);
    }

    .bd-subtotal strong {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.9rem;
      color: var(--bd-text);
    }

    /* Service Table */
    .bd-table-wrap {
      border: 1px solid var(--bd-border);
      border-radius: 10px;
      overflow: hidden;
      margin-bottom: 10px;
    }

    .bd-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.8rem;
    }

    .bd-table th {
      background: var(--bd-subtle);
      color: var(--bd-muted);
      font-size: 0.69rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding: 8px 12px;
      border-bottom: 1px solid var(--bd-border);
    }

    .bd-table td {
      padding: 9px 12px;
      border-bottom: 1px solid var(--bd-border);
      color: var(--bd-secondary);
    }

    .bd-table tr:last-child td {
      border-bottom: none;
    }

    .bd-empty {
      font-size: 0.79rem;
      color: var(--bd-muted);
      padding: 6px 0;
    }

    /* Settlement Ledger */
    .bd-ledger {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--bd-border);
      font-size: 0.82rem;
    }

    .bd-ledger-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .bd-ledger-lbl {
      color: var(--bd-muted);
    }

    .bd-ledger-val {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-weight: 600;
      color: var(--bd-text);
    }

    .bd-ledger-val.accent {
      color: var(--bd-accent);
    }

    .bd-ledger-val.muted {
      color: var(--bd-muted);
      font-weight: 500;
    }

    .bd-total-box {
      margin-top: 14px;
      padding: 14px 16px;
      border-radius: 12px;
      background: var(--bd-accent-soft);
      border: 1px solid var(--bd-accent-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
    }

    .bd-total-lbl {
      font-size: 0.76rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: var(--bd-text);
    }

    .bd-total-note {
      font-size: 0.72rem;
      color: var(--bd-muted);
      margin-top: 2px;
    }

    .bd-total-num {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 1.42rem;
      font-weight: 800;
      color: var(--bd-accent);
      font-variant-numeric: tabular-nums;
    }

    .bd-total-num span {
      font-size: 0.76rem;
      font-weight: 600;
      opacity: 0.8;
    }

    /* Host Payout Breakdown */
    .bd-payout-box {
      margin-top: 12px;
      padding: 12px 14px;
      border-radius: 10px;
      background: var(--bd-subtle);
      border: 1px solid var(--bd-border);
      font-size: 0.78rem;
    }

    .bd-payout-final {
      padding-top: 8px;
      margin-top: 6px;
      border-top: 1px solid var(--bd-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-weight: 700;
      color: var(--bd-text);
    }

    /* Payment Method Tiles */
    .bd-pay-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }

    .bd-pay-tile {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      padding: 11px 10px;
      border-radius: 10px;
      border: 1px solid var(--bd-border-strong);
      background: var(--bd-subtle);
      color: var(--bd-secondary);
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .bd-pay-tile:hover {
      border-color: var(--bd-accent);
      color: var(--bd-text);
    }

    .bd-pay-tile.active {
      background: var(--bd-accent-soft);
      border-color: var(--bd-accent);
      color: var(--bd-accent);
    }

    /* Room Transfer Controls */
    .bd-transfer-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
      max-height: 185px;
      overflow-y: auto;
      margin-bottom: 12px;
    }

    .bd-transfer-item {
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--bd-border-strong);
      background: var(--bd-subtle);
      cursor: pointer;
      transition: all 0.15s ease;
      font-size: 0.78rem;
    }

    .bd-transfer-item:hover {
      border-color: var(--bd-accent);
    }

    .bd-transfer-item.selected {
      background: var(--bd-accent-soft);
      border-color: var(--bd-accent);
    }

    .bd-label {
      display: block;
      font-size: 0.73rem;
      font-weight: 600;
      color: var(--bd-secondary);
      margin-bottom: 5px;
    }

    .bd-input,
    .bd-select {
      width: 100%;
      height: 36px;
      padding: 0 11px;
      border-radius: 8px;
      border: 1px solid var(--bd-border-strong);
      background: var(--bd-surface);
      color: var(--bd-text);
      font-size: 0.79rem;
      outline: none;
    }

    .bd-input:focus,
    .bd-select:focus {
      border-color: var(--bd-accent);
      box-shadow: 0 0 0 3px var(--bd-accent-soft);
    }

    /* Footer & Buttons */
    .bd-foot {
      padding: 14px 24px;
      background: var(--bd-surface);
      border-top: 1px solid var(--bd-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      flex-shrink: 0;
    }

    .bd-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 38px;
      padding: 0 15px;
      border-radius: 9px;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.15s ease;
      white-space: nowrap;
    }

    .bd-btn-sm {
      height: 32px;
      padding: 0 11px;
      font-size: 0.74rem;
    }

    .bd-btn-primary {
      background: var(--bd-accent);
      border-color: var(--bd-accent);
      color: #ffffff;
    }
    .bd-btn-primary:hover:not(:disabled) {
      background: var(--bd-accent-hover);
      border-color: var(--bd-accent-hover);
    }
    .bd-btn-primary:disabled {
      opacity: 0.52;
      cursor: not-allowed;
    }

    .bd-btn-outline {
      background: transparent;
      border-color: var(--bd-border-strong);
      color: var(--bd-secondary);
    }
    .bd-btn-outline:hover {
      border-color: var(--bd-accent);
      color: var(--bd-accent);
      background: var(--bd-accent-soft);
    }

    .bd-btn-outline.active {
      background: var(--bd-accent);
      border-color: var(--bd-accent);
      color: #ffffff;
    }

    .bd-btn-ghost {
      background: transparent;
      border-color: var(--bd-border);
      color: var(--bd-muted);
    }
    .bd-btn-ghost:hover {
      background: var(--bd-subtle);
      color: var(--bd-text);
    }

    @media (max-width: 575.98px) {
      .bd-head,
      .bd-body,
      .bd-foot {
        padding-left: 16px;
        padding-right: 16px;
      }
      .bd-pay-grid,
      .bd-transfer-grid,
      .bd-info-grid {
        grid-template-columns: 1fr;
      }
      .bd-info-item.full {
        grid-column: span 1;
      }
    }
  `],
  template: `
<div class="bd-overlay" *ngIf="isOpen" (click)="closeBillingDrawer()">
  <div class="bd-drawer" (click)="$event.stopPropagation()">

    <!-- HEADER -->
    <div class="bd-head">
      <div class="d-flex align-items-center gap-3 min-w-0">
        <div class="bd-room-pill">P.{{ activeBilling?.room?.roomNumber || '---' }}</div>
        <div class="min-w-0">
          <div class="bd-title text-truncate">Phiếu tính tiền &amp; Trả phòng</div>
          <div class="bd-sub text-truncate">
            {{ getPropertyName(activeBilling?.room?.propertyId || 1) }} · {{ getRoomTypeLabel(activeBilling?.room?.roomTypeId || activeBilling?.room?.roomType) || 'Standard' }}
          </div>
        </div>
      </div>

      <div class="d-flex align-items-center gap-2 flex-shrink-0">
        <button
          type="button"
          class="bd-btn bd-btn-sm bd-btn-outline"
          [class.active]="showTransferPanel"
          (click)="toggleTransferPanel()"
          title="Chuyển khách đang ở sang phòng trống khác">
          <i class="fas fa-right-left"></i>
          <span>{{ showTransferPanel ? 'Đóng đổi phòng' : 'Đổi phòng' }}</span>
        </button>

        <button type="button" class="bd-close" (click)="closeBillingDrawer()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>
    </div>

    <!-- BODY -->
    <div class="bd-body">

      <!-- COLLAPSIBLE ROOM TRANSFER PANEL -->
      <div class="bd-card bd-card-transfer" *ngIf="showTransferPanel">
        <div class="bd-card-head">
          <span class="bd-sec-left">
            <span class="bd-sec-num"><i class="fas fa-right-left"></i></span>
            <span class="bd-sec-title">Chuyển đổi phòng lưu trú (Phòng {{ activeBilling?.room?.roomNumber }})</span>
          </span>

          <div class="d-flex align-items-center gap-1">
            <button
              type="button"
              class="bd-btn bd-btn-sm bd-btn-outline"
              [class.active]="transferFilterMode === 'SAME_TYPE'"
              (click)="setTransferFilterMode('SAME_TYPE')">
              Cùng hạng ({{ sameTypeAvailableRooms.length }})
            </button>
            <button
              type="button"
              class="bd-btn bd-btn-sm bd-btn-outline"
              [class.active]="transferFilterMode === 'ALL_AVAILABLE'"
              (click)="setTransferFilterMode('ALL_AVAILABLE')">
              Tất cả trống ({{ allAvailableRoomsInProperty.length }})
            </button>
          </div>
        </div>

        <div style="font-size: 0.77rem; color: var(--bd-muted); margin-bottom: 10px;">
          Chọn phòng trống để chuyển khách <strong style="color: var(--bd-text);">{{ activeBilling?.customer?.fullName }}</strong> cùng toàn bộ tiền cọc và dịch vụ đã gọi sang phòng mới:
        </div>

        <div *ngIf="displayedTransferRooms.length === 0" class="bd-empty mb-2">
          Hiện không còn phòng trống ở chế độ lọc này.
          <button *ngIf="transferFilterMode === 'SAME_TYPE' && allAvailableRoomsInProperty.length > 0"
                  type="button"
                  style="background: none; border: none; color: var(--bd-accent); font-weight: 600; cursor: pointer; padding: 0; margin-left: 4px;"
                  (click)="setTransferFilterMode('ALL_AVAILABLE')">
            Xem {{ allAvailableRoomsInProperty.length }} phòng trống khác hạng
          </button>
        </div>

        <div *ngIf="displayedTransferRooms.length > 0" class="bd-transfer-grid">
          <div
            *ngFor="let candidate of displayedTransferRooms"
            class="bd-transfer-item"
            [class.selected]="selectedTargetRoomId === candidate.id"
            (click)="selectedTargetRoomId = candidate.id">
            <div class="d-flex align-items-center justify-content-between">
              <span style="font-weight: 700; color: var(--bd-text);">Phòng {{ candidate.roomNumber }}</span>
              <span style="font-size: 0.7rem; color: var(--bd-muted);">Tầng {{ candidate.floor }}</span>
            </div>
            <div class="text-truncate mt-1" style="font-size: 0.72rem; color: var(--bd-muted);">
              {{ getRoomTypeLabel(candidate.roomTypeId || candidate.roomType) }}
            </div>
            <div class="d-flex align-items-center justify-content-between mt-2 pt-1" style="border-top: 1px solid var(--bd-border);">
              <span class="font-monospace" style="font-weight: 700; color: var(--bd-text);">{{ candidate.basePrice | number }}đ</span>
              <span *ngIf="isSameRoomType(candidate)" class="bd-pill bd-pill-accent" style="font-size: 0.65rem; padding: 1px 7px;">Cùng hạng</span>
            </div>
          </div>
        </div>

        <div class="mb-2">
          <label class="bd-label">Trạng thái phòng cũ ({{ activeBilling?.room?.roomNumber }}) sau khi chuyển</label>
          <select class="bd-select" [(ngModel)]="previousRoomTargetStatus">
            <option value="MAINTENANCE">Bảo trì / Sửa chữa (Phòng có sự cố &amp; tạo phiếu báo hỏng)</option>
            <option value="CLEANING">Cần dọn dẹp buồng phòng (CLEANING)</option>
            <option value="AVAILABLE">Trống sẵn sàng đón khách (AVAILABLE)</option>
          </select>
        </div>

        <div class="mb-3">
          <label class="bd-label">Lý do đổi phòng / Ghi chú sự cố</label>
          <input type="text"
                 class="bd-input"
                 [(ngModel)]="transferReason"
                 placeholder="VD: Phòng hỏng máy lạnh, chuyển khách sang phòng cùng hạng..." />
        </div>

        <div class="d-flex align-items-center justify-content-between gap-2 pt-2" style="border-top: 1px solid var(--bd-border);">
          <span style="font-size: 0.72rem; color: var(--bd-muted);">Tự động ghi nhận vào Lịch sử hệ thống</span>
          <div class="d-flex gap-2">
            <button type="button" class="bd-btn bd-btn-sm bd-btn-ghost" (click)="showTransferPanel = false">Hủy</button>
            <button type="button"
                    class="bd-btn bd-btn-sm bd-btn-primary"
                    [disabled]="!selectedTargetRoom"
                    (click)="confirmRoomTransfer()">
              <i class="fas fa-check"></i>
              <span>Xác nhận đổi phòng</span>
            </button>
          </div>
        </div>
      </div>

      <!-- 01. THÔNG TIN KHÁCH HÀNG -->
      <div class="bd-card">
        <div class="bd-card-head">
          <span class="bd-sec-left">
            <span class="bd-sec-num">01</span>
            <span class="bd-sec-title">Thông tin khách hàng</span>
          </span>
          <div class="d-flex align-items-center gap-1 flex-wrap">
            <span class="bd-pill bd-pill-accent" *ngIf="activeBilling?.isOnlineBooking">
              <i class="fas fa-globe"></i>
              <span>{{ activeBilling?.isRoomFullyPrepaid ? 'Online · Đã thanh toán trước' : 'Đặt Online (OTA)' }}</span>
            </span>
            <span class="bd-pill" *ngIf="!activeBilling?.isOnlineBooking">
              <i class="fas fa-store"></i>
              <span>Đặt Offline / Tại quầy</span>
            </span>
            <span class="bd-pill bd-pill-accent">
              <span class="bd-dot"></span>
              <span>Đang lưu trú</span>
            </span>
          </div>
        </div>

        <div class="bd-info-grid">
          <div class="bd-info-item">
            <span class="bd-info-lbl">Họ và tên</span>
            <span class="bd-info-val">{{ activeBilling?.customer?.fullName || 'Khách vãng lai' }}</span>
          </div>
          <div class="bd-info-item">
            <span class="bd-info-lbl">CCCD / Hộ chiếu</span>
            <span class="bd-info-val font-monospace">{{ activeBilling?.customer?.identityCard || '---' }}</span>
          </div>
          <div class="bd-info-item">
            <span class="bd-info-lbl">Số điện thoại</span>
            <span class="bd-info-val font-monospace">{{ activeBilling?.customer?.phone || '---' }}</span>
          </div>
          <div class="bd-info-item">
            <span class="bd-info-lbl">Email</span>
            <span class="bd-info-val text-truncate" [title]="activeBilling?.customer?.email || ''">
              {{ activeBilling?.customer?.email || 'Chưa cung cấp' }}
            </span>
          </div>
          <div class="bd-info-item full" *ngIf="activeBilling?.customer?.address || activeBilling?.customer?.licensePlate">
            <span class="bd-info-lbl">Địa chỉ &amp; Phương tiện</span>
            <span class="bd-info-val">
              {{ activeBilling?.customer?.address || 'Việt Nam' }} · Xe: {{ activeBilling?.customer?.licensePlate || 'Không' }}
            </span>
          </div>
        </div>
      </div>

      <!-- 02. CHI TIẾT PHÒNG & LƯU TRÚ -->
      <div class="bd-card">
        <div class="bd-card-head">
          <span class="bd-sec-left">
            <span class="bd-sec-num">02</span>
            <span class="bd-sec-title">Chi tiết phòng &amp; Lưu trú</span>
          </span>
          <span class="bd-pill">{{ activeBilling?.stayDetails?.nightsCount || 1 }} đêm</span>
        </div>

        <div class="bd-stay-grid">
          <div>
            <div class="bd-stay-lbl">Nhận phòng</div>
            <div class="bd-stay-val">{{ activeBilling?.stayDetails?.checkInDate }}</div>
          </div>
          <span class="bd-pill bd-pill-accent">{{ activeBilling?.stayDetails?.nightsCount || 1 }} đêm</span>
          <div class="text-end">
            <div class="bd-stay-lbl">Trả phòng</div>
            <div class="bd-stay-val">{{ activeBilling?.stayDetails?.checkOutDate }}</div>
          </div>
        </div>

        <div *ngIf="activeBilling?.stayDetails?.nightlyBreakdown && (activeBilling?.stayDetails?.nightlyBreakdown?.length || 0) > 0" class="bd-sub-box">
          <div class="bd-sub-head">Biểu giá chi tiết theo từng đêm</div>
          <div *ngFor="let n of activeBilling?.stayDetails?.nightlyBreakdown" class="bd-line-row">
            <span style="color: var(--bd-secondary);">
              {{ n.dateStr }} ({{ n.dayName }})
              <span *ngIf="n.isHoliday" class="bd-pill ms-1" style="padding: 1px 6px; font-size: 0.65rem;">{{ n.holidayName || 'Ngày lễ' }}</span>
              <span *ngIf="!n.isHoliday && n.isWeekend" class="bd-pill ms-1" style="padding: 1px 6px; font-size: 0.65rem;">Cuối tuần</span>
            </span>
            <span class="font-monospace" style="font-weight: 600; color: var(--bd-text);">{{ n.finalPrice | number }}đ</span>
          </div>
        </div>

        <div class="bd-subtotal">
          <span>Tiền phòng ({{ activeBilling?.stayDetails?.nightsCount }} đêm)</span>
          <strong>{{ activeBilling?.stayDetails?.totalRoomCharge | number }}đ</strong>
        </div>
      </div>

      <!-- 03. DỊCH VỤ & MINIBAR -->
      <div class="bd-card">
        <div class="bd-card-head">
          <span class="bd-sec-left">
            <span class="bd-sec-num">03</span>
            <span class="bd-sec-title">Dịch vụ &amp; Minibar</span>
          </span>
          <button type="button" class="bd-btn bd-btn-sm bd-btn-outline" (click)="openAddServiceOrderModal()">
            <i class="fas fa-plus"></i>
            <span>Thêm món</span>
          </button>
        </div>

        <div *ngIf="(activeBilling?.servicesUsed?.length || 0) === 0" class="bd-empty">
          Không phát sinh dịch vụ phụ hoặc minibar.
        </div>

        <div *ngIf="(activeBilling?.servicesUsed?.length || 0) > 0">
          <div class="bd-table-wrap">
            <table class="bd-table">
              <thead>
                <tr>
                  <th>Món / Dịch vụ</th>
                  <th class="text-center">SL</th>
                  <th class="text-end">Đơn giá</th>
                  <th class="text-end">Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let s of activeBilling?.servicesUsed">
                  <td style="color: var(--bd-text); font-weight: 600;">{{ s.itemName }}</td>
                  <td class="text-center font-monospace">{{ s.quantity }}</td>
                  <td class="text-end font-monospace" style="color: var(--bd-muted);">{{ s.unitPrice | number }}đ</td>
                  <td class="text-end font-monospace" style="color: var(--bd-text); font-weight: 600;">{{ s.totalPrice | number }}đ</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="bd-subtotal">
            <span>Tổng tiền dịch vụ</span>
            <strong>{{ activeBilling?.totalServiceCharge | number }}đ</strong>
          </div>
        </div>
      </div>

      <!-- 04. QUYẾT TOÁN THANH TOÁN -->
      <div class="bd-card">
        <div class="bd-card-head">
          <span class="bd-sec-left">
            <span class="bd-sec-num">04</span>
            <span class="bd-sec-title">Quyết toán thanh toán</span>
          </span>
          <span class="bd-pill">
            {{ activeBilling?.stayDetails?.vatInclusive ? 'Giá đã gồm VAT' : ('Chưa gồm VAT (+' + (activeBilling?.stayDetails?.vatRate || 8) + '%)') }}
          </span>
        </div>

        <!-- Online Fully Prepaid Notice Banner -->
        <div *ngIf="activeBilling?.isRoomFullyPrepaid"
             style="padding: 11px 14px; border-radius: 10px; margin-bottom: 12px; background: rgba(16, 185, 129, 0.12); border: 1px solid rgba(16, 185, 129, 0.32); font-size: 0.78rem; color: var(--bd-text); display: flex; align-items: flex-start; gap: 9px; line-height: 1.45;">
          <i class="fas fa-circle-check" style="color: #10b981; margin-top: 2px; flex-shrink: 0;"></i>
          <div *ngIf="(activeBilling?.totalServiceCharge || 0) === 0">
            <strong>Đơn Online đã thanh toán 100% tiền phòng trước.</strong> Khách không sử dụng thêm dịch vụ tính phí — chỉ cần xác nhận <strong>Trả phòng (0đ)</strong>.
          </div>
          <div *ngIf="(activeBilling?.totalServiceCharge || 0) > 0">
            <strong>Tiền phòng đã thanh toán 100% trực tuyến.</strong> Khách chỉ cần thanh toán <strong>{{ activeBilling?.totalServiceCharge | number }}đ</strong> cho các dịch vụ phát sinh bên trên.
          </div>
        </div>

        <div class="bd-ledger">
          <div class="bd-ledger-row">
            <span class="bd-ledger-lbl">Tiền phòng lưu trú</span>
            <span class="bd-ledger-val">
              <ng-container *ngIf="activeBilling?.isRoomFullyPrepaid; else normalRoomCharge">
                <span style="text-decoration: line-through; opacity: 0.6; margin-right: 6px;">{{ activeBilling?.stayDetails?.totalRoomCharge | number }}đ</span>
                <strong style="color: #10b981;">Đã thanh toán Online</strong>
              </ng-container>
              <ng-template #normalRoomCharge>+ {{ activeBilling?.stayDetails?.totalRoomCharge | number }}đ</ng-template>
            </span>
          </div>

          <div *ngIf="activeBilling?.stayDetails?.discountAmount && (activeBilling?.stayDetails?.discountAmount || 0) > 0" class="bd-ledger-row">
            <span class="bd-ledger-lbl">Voucher ưu đãi ({{ activeBilling?.stayDetails?.appliedVoucherCode || 'PROMO' }})</span>
            <span class="bd-ledger-val accent">- {{ activeBilling?.stayDetails?.discountAmount | number }}đ</span>
          </div>

          <div class="bd-ledger-row">
            <span class="bd-ledger-lbl">Thuế VAT ({{ activeBilling?.stayDetails?.vatRate || 8 }}%)</span>
            <span class="bd-ledger-val muted" *ngIf="activeBilling?.stayDetails?.vatInclusive">
              Đã gồm trong giá ({{ activeBilling?.stayDetails?.vatAmount | number }}đ)
            </span>
            <span class="bd-ledger-val" *ngIf="!activeBilling?.stayDetails?.vatInclusive">
              + {{ activeBilling?.stayDetails?.vatAmount | number }}đ
            </span>
          </div>

          <div class="bd-ledger-row">
            <span class="bd-ledger-lbl">Tiền dịch vụ phát sinh</span>
            <span class="bd-ledger-val">+ {{ activeBilling?.totalServiceCharge | number }}đ</span>
          </div>

          <div class="bd-ledger-row">
            <span class="bd-ledger-lbl">{{ activeBilling?.isRoomFullyPrepaid ? 'Đã thanh toán trước (Online)' : 'Tiền cọc đã thanh toán' }}</span>
            <span class="bd-ledger-val muted">- {{ activeBilling?.depositPaid | number }}đ</span>
          </div>
        </div>

        <div class="bd-total-box">
          <div>
            <div class="bd-total-lbl">
              {{ activeBilling?.isRoomFullyPrepaid
                 ? ((activeBilling?.totalServiceCharge || 0) > 0 ? 'Tiền dịch vụ cần thu thêm' : 'Tổng cần thu thêm khi trả phòng')
                 : 'Tổng khách cần thanh toán' }}
            </div>
            <div class="bd-total-note">
              <ng-container *ngIf="activeBilling?.isRoomFullyPrepaid">
                {{ (activeBilling?.totalServiceCharge || 0) > 0 ? 'Tiền phòng đã thanh toán trước · Chỉ tính dịch vụ phụ' : 'Tiền phòng đã tất toán Online · Không cần thu thêm tiền' }}
              </ng-container>
              <ng-container *ngIf="!activeBilling?.isRoomFullyPrepaid">
                {{ activeBilling?.stayDetails?.vatInclusive ? 'Đã bao gồm thuế VAT và trừ tiền đặt cọc' : 'Đã cộng thêm thuế VAT và trừ tiền đặt cọc' }}
              </ng-container>
            </div>
          </div>
          <div class="bd-total-num">
            {{ activeBilling?.finalTotalDue | number }} <span>VND</span>
          </div>
        </div>

        <div class="bd-payout-box">
          <div class="bd-sub-head">Đối soát doanh thu &amp; Phí sàn (tạm tính)</div>
          <div class="bd-line-row" style="border-bottom: none; padding: 3px 0;">
            <span style="color: var(--bd-muted);">Hoa hồng sàn ({{ activeBilling?.stayDetails?.commissionRate || 10 }}%)</span>
            <span class="font-monospace" style="color: var(--bd-muted);">- {{ activeBilling?.stayDetails?.commissionAmount | number }}đ</span>
          </div>
          <div class="bd-line-row" *ngIf="!activeBilling?.isOnlineBooking" style="border-bottom: none; padding: 3px 0;">
            <span style="color: var(--bd-muted);">Thuế VAT trên phí sàn ({{ activeBilling?.stayDetails?.vatRate || 8 }}%)</span>
            <span class="font-monospace" style="color: var(--bd-muted);">- {{ activeBilling?.commissionVatAmount | number }}đ</span>
          </div>
          <div class="bd-line-row" *ngIf="activeBilling?.isOnlineBooking && activeBilling?.stayDetails?.vatInclusive" style="border-bottom: none; padding: 3px 0;">
            <span style="color: var(--bd-muted);">Thuế VAT khấu trừ (-{{ activeBilling?.stayDetails?.vatRate || 8 }}%)</span>
            <span class="font-monospace" style="color: var(--bd-muted);">- {{ activeBilling?.stayDetails?.vatAmount | number }}đ</span>
          </div>
          <div class="bd-payout-final" *ngIf="!activeBilling?.isOnlineBooking">
            <span>Ghi nợ sàn cuối tháng (Hoa hồng + VAT)</span>
            <span class="font-monospace">{{ activeBilling?.totalPlatformDebtEstimate | number }} VND</span>
          </div>
          <div class="bd-payout-final" *ngIf="activeBilling?.isOnlineBooking">
            <span>Host thực nhận ước tính</span>
            <span class="font-monospace">{{ activeBilling?.stayDetails?.hostNetEarning | number }} VND</span>
          </div>
          <div *ngIf="!activeBilling?.isOnlineBooking" style="font-size: 0.72rem; color: var(--bd-muted); margin-top: 6px; line-height: 1.4;">
            <i class="fas fa-circle-info me-1" style="color: var(--bd-accent);"></i>
            Đơn Offline: sau khi trả phòng, khoản hoa hồng + VAT sẽ được ghi nợ sàn và tự động trừ vào Ví điện tử Host cuối tháng.
          </div>
        </div>
      </div>

      <!-- 05. PHƯƠNG THỨC THANH TOÁN (Chỉ hiện khi còn số tiền cần thu > 0) -->
      <div class="bd-card" *ngIf="activeBilling && (activeBilling.finalTotalDue || 0) > 0">
        <div class="bd-card-head">
          <span class="bd-sec-left">
            <span class="bd-sec-num">05</span>
            <span class="bd-sec-title">{{ activeBilling.isRoomFullyPrepaid ? 'Phương thức thu tiền dịch vụ phát sinh' : 'Phương thức thanh toán' }}</span>
          </span>
        </div>

        <div class="bd-pay-grid">
          <label class="bd-pay-tile" [class.active]="activeBilling.paymentMethod === 'CASH'">
            <input type="radio" [(ngModel)]="activeBilling.paymentMethod" name="payMethod" value="CASH" class="d-none">
            <i class="fas fa-money-bill-wave"></i>
            <span>Tiền mặt tại quầy</span>
          </label>

          <label class="bd-pay-tile" [class.active]="activeBilling.paymentMethod === 'BANK_TRANSFER'">
            <input type="radio" [(ngModel)]="activeBilling.paymentMethod" name="payMethod" value="BANK_TRANSFER" class="d-none">
            <i class="fas fa-qrcode"></i>
            <span>VietQR / CK</span>
          </label>

          <label class="bd-pay-tile" [class.active]="activeBilling.paymentMethod === 'VNPAY' || activeBilling.paymentMethod === 'CREDIT_CARD'">
            <input type="radio" [(ngModel)]="activeBilling.paymentMethod" name="payMethod" value="VNPAY" class="d-none">
            <i class="fas fa-credit-card"></i>
            <span>Thẻ / Ví điện tử</span>
          </label>
        </div>
      </div>

    </div>

    <!-- FOOTER -->
    <div class="bd-foot">
      <button type="button" class="bd-btn bd-btn-outline" (click)="printInvoiceBill()">
        <i class="fas fa-print"></i>
        <span>In hóa đơn</span>
      </button>

      <div class="d-flex align-items-center gap-2">
        <button type="button" class="bd-btn bd-btn-ghost" (click)="closeBillingDrawer()">Đóng</button>
        <button type="button" class="bd-btn bd-btn-primary" (click)="confirmCheckoutPayment()">
          <i class="fas fa-check"></i>
          <span *ngIf="activeBilling?.isRoomFullyPrepaid && (activeBilling?.finalTotalDue || 0) === 0">
            Xác nhận Trả phòng (0đ)
          </span>
          <span *ngIf="activeBilling?.isRoomFullyPrepaid && (activeBilling?.finalTotalDue || 0) > 0">
            Thu dịch vụ ({{ activeBilling?.finalTotalDue | number }}đ) &amp; Trả phòng
          </span>
          <span *ngIf="!activeBilling?.isRoomFullyPrepaid">
            Xác nhận thanh toán &amp; Trả phòng
          </span>
        </button>
      </div>
    </div>

  </div>
</div>
  `
})
export class HostBillingDrawerComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() activeBilling: ActiveBillingReceipt | null = null;
  @Input() allRooms: Room[] = [];
  @Input() getRoomTypeLabel: (type: any) => string = (t) => String(t || '');
  @Input() getPropertyName: (id: number) => string = () => '';

  @Output() onClose = new EventEmitter<void>();
  @Output() onPrintBill = new EventEmitter<void>();
  @Output() onConfirmCheckout = new EventEmitter<void>();
  @Output() onOpenAddServiceOrder = new EventEmitter<void>();
  @Output() onTransferRoom = new EventEmitter<{
    targetRoom: Room;
    previousRoomTargetStatus: 'MAINTENANCE' | 'CLEANING' | 'AVAILABLE';
    reason: string;
  }>();

  showTransferPanel = false;
  transferFilterMode: 'SAME_TYPE' | 'ALL_AVAILABLE' = 'SAME_TYPE';
  selectedTargetRoomId: number | null = null;
  previousRoomTargetStatus: 'MAINTENANCE' | 'CLEANING' | 'AVAILABLE' = 'MAINTENANCE';
  transferReason = '';

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['isOpen'] && this.isOpen) || changes['activeBilling']) {
      this.showTransferPanel = false;
      this.previousRoomTargetStatus = 'MAINTENANCE';
      this.transferReason = '';
      this.autoSelectDefaultTargetRoom();
    }
  }

  get currentRoom(): Room | null {
    return this.activeBilling?.room || null;
  }

  isSameRoomType(candidate: Room): boolean {
    const cur = this.currentRoom;
    if (!cur || !candidate) return false;
    if (cur.roomTypeId && candidate.roomTypeId) {
      return Number(cur.roomTypeId) === Number(candidate.roomTypeId);
    }
    const curType = String(cur.roomType || '').trim().toLowerCase();
    const candType = String(candidate.roomType || '').trim().toLowerCase();
    return Boolean(curType && candType && curType === candType);
  }

  get allAvailableRoomsInProperty(): Room[] {
    const cur = this.currentRoom;
    if (!cur || !this.allRooms) return [];
    return this.allRooms.filter(
      r => r.id !== cur.id &&
           (!cur.propertyId || r.propertyId === cur.propertyId) &&
           r.status === 'AVAILABLE'
    );
  }

  get sameTypeAvailableRooms(): Room[] {
    return this.allAvailableRoomsInProperty.filter(r => this.isSameRoomType(r));
  }

  get displayedTransferRooms(): Room[] {
    return this.transferFilterMode === 'SAME_TYPE'
      ? this.sameTypeAvailableRooms
      : this.allAvailableRoomsInProperty;
  }

  get selectedTargetRoom(): Room | null {
    if (!this.selectedTargetRoomId) return null;
    return this.allAvailableRoomsInProperty.find(r => r.id === this.selectedTargetRoomId) || null;
  }

  toggleTransferPanel(): void {
    this.showTransferPanel = !this.showTransferPanel;
    if (this.showTransferPanel) {
      this.autoSelectDefaultTargetRoom();
    }
  }

  setTransferFilterMode(mode: 'SAME_TYPE' | 'ALL_AVAILABLE'): void {
    this.transferFilterMode = mode;
    const list = this.displayedTransferRooms;
    this.selectedTargetRoomId = list.length > 0 ? list[0].id : null;
  }

  private autoSelectDefaultTargetRoom(): void {
    if (this.sameTypeAvailableRooms.length > 0) {
      this.transferFilterMode = 'SAME_TYPE';
      this.selectedTargetRoomId = this.sameTypeAvailableRooms[0].id;
    } else if (this.allAvailableRoomsInProperty.length > 0) {
      this.transferFilterMode = 'ALL_AVAILABLE';
      this.selectedTargetRoomId = this.allAvailableRoomsInProperty[0].id;
    } else {
      this.selectedTargetRoomId = null;
    }
  }

  confirmRoomTransfer(): void {
    const target = this.selectedTargetRoom;
    const cur = this.currentRoom;
    if (!target || !cur) return;
    this.onTransferRoom.emit({
      targetRoom: target,
      previousRoomTargetStatus: this.previousRoomTargetStatus,
      reason: this.transferReason || `Phòng ${cur.roomNumber} gặp sự cố khi đang lưu trú, đổi khách sang phòng ${target.roomNumber}`
    });
    this.showTransferPanel = false;
  }

  closeBillingDrawer(): void {
    this.onClose.emit();
  }

  printInvoiceBill(): void {
    this.onPrintBill.emit();
  }

  confirmCheckoutPayment(): void {
    this.onConfirmCheckout.emit();
  }

  openAddServiceOrderModal(): void {
    this.onOpenAddServiceOrder.emit();
  }
}
