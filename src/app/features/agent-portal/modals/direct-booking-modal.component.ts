import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Room, DynamicPriceRule, PromotionVoucher } from '../../../shared/models/dashboard.models';
import { calculateStayPricing, StayPricingBreakdown } from '../../../shared/utils/vietnam-holidays.util';

@Component({
  selector: 'app-direct-booking-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    :host {
      --dbm-surface: #0f172a;
      --dbm-subtle: #111c32;
      --dbm-card: #152038;
      --dbm-hover: #1e293b;
      --dbm-border: #1e293b;
      --dbm-border-strong: #334155;
      --dbm-text: #f8fafc;
      --dbm-secondary: #cbd5e1;
      --dbm-muted: #94a3b8;
      --dbm-accent: #6366f1;
      --dbm-accent-hover: #4f46e5;
      --dbm-accent-soft: rgba(99, 102, 241, 0.14);
      --dbm-accent-border: rgba(129, 140, 248, 0.36);
      --dbm-danger: #f87171;
      --dbm-shadow: 0 28px 64px rgba(0, 0, 0, 0.56);
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
    }

    :host-context(body.theme-light),
    :host-context([data-theme="light"]),
    :host-context(.light-mode) {
      --dbm-surface: #ffffff;
      --dbm-subtle: #f8fafc;
      --dbm-card: #ffffff;
      --dbm-hover: #f1f5f9;
      --dbm-border: #e2e8f0;
      --dbm-border-strong: #cbd5e1;
      --dbm-text: #0f172a;
      --dbm-secondary: #334155;
      --dbm-muted: #64748b;
      --dbm-accent: #4f46e5;
      --dbm-accent-hover: #4338ca;
      --dbm-accent-soft: #eef2ff;
      --dbm-accent-border: #c7d2fe;
      --dbm-danger: #dc2626;
      --dbm-shadow: 0 24px 60px rgba(15, 23, 42, 0.18);
    }

    .dbm-backdrop {
      position: fixed;
      inset: 0;
      z-index: 10050;
      background: rgba(2, 6, 23, 0.64);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      animation: dbmFade 0.16s ease both;
    }

    :host-context(body.theme-light) .dbm-backdrop,
    :host-context([data-theme="light"]) .dbm-backdrop,
    :host-context(.light-mode) .dbm-backdrop {
      background: rgba(15, 23, 42, 0.4);
    }

    @keyframes dbmFade {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .dbm-dialog {
      width: min(820px, 95vw);
      max-height: 92vh;
      display: flex;
      flex-direction: column;
      border-radius: 18px;
      background: var(--dbm-surface);
      border: 1px solid var(--dbm-border-strong);
      box-shadow: var(--dbm-shadow);
      color: var(--dbm-text);
      overflow: hidden;
      animation: dbmPop 0.2s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    @keyframes dbmPop {
      from { opacity: 0; transform: scale(0.97) translateY(8px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }

    /* Header */
    .dbm-header {
      padding: 18px 24px;
      border-bottom: 1px solid var(--dbm-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      flex-shrink: 0;
    }

    .dbm-room-pill {
      height: 40px;
      padding: 0 13px;
      border-radius: 10px;
      background: var(--dbm-accent-soft);
      border: 1px solid var(--dbm-accent-border);
      color: var(--dbm-accent);
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.94rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .dbm-title {
      font-size: 1.04rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--dbm-text);
      margin: 0;
    }

    .dbm-sub {
      font-size: 0.76rem;
      color: var(--dbm-muted);
      margin-top: 2px;
    }

    .dbm-close {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      border: 1px solid var(--dbm-border);
      background: transparent;
      color: var(--dbm-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.15s ease, color 0.15s ease;
    }

    .dbm-close:hover {
      background: var(--dbm-subtle);
      color: var(--dbm-text);
    }

    /* Body */
    .dbm-body {
      padding: 20px 24px;
      background: var(--dbm-subtle);
      overflow-y: auto;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .dbm-card {
      background: var(--dbm-card);
      border: 1px solid var(--dbm-border);
      border-radius: 14px;
      padding: 18px;
    }

    .dbm-card-transfer {
      border-color: var(--dbm-accent-border);
    }

    .dbm-sec-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 14px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--dbm-border);
    }

    .dbm-sec-left {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }

    .dbm-sec-num {
      width: 22px;
      height: 22px;
      border-radius: 6px;
      background: var(--dbm-accent-soft);
      color: var(--dbm-accent);
      font-size: 0.7rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .dbm-sec-title {
      font-size: 0.77rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: var(--dbm-secondary);
    }

    /* Inputs */
    .dbm-label {
      display: block;
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--dbm-secondary);
      margin-bottom: 5px;
    }

    .dbm-req { color: var(--dbm-danger); }

    .dbm-input,
    .dbm-select {
      width: 100%;
      height: 39px;
      padding: 0 11px;
      border-radius: 9px;
      border: 1px solid var(--dbm-border-strong);
      background: var(--dbm-surface);
      color: var(--dbm-text);
      font-size: 0.82rem;
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .dbm-input::placeholder {
      color: var(--dbm-muted);
      opacity: 0.75;
    }

    .dbm-input:focus,
    .dbm-select:focus {
      border-color: var(--dbm-accent);
      box-shadow: 0 0 0 3px var(--dbm-accent-soft);
    }

    /* Transfer Room Cards */
    .dbm-transfer-item {
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--dbm-border-strong);
      background: var(--dbm-subtle);
      cursor: pointer;
      transition: all 0.15s ease;
      font-size: 0.78rem;
    }

    .dbm-transfer-item:hover {
      border-color: var(--dbm-accent);
    }

    .dbm-transfer-item.selected {
      background: var(--dbm-accent-soft);
      border-color: var(--dbm-accent);
    }

    .dbm-pill {
      display: inline-flex;
      align-items: center;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 0.68rem;
      font-weight: 600;
      background: var(--dbm-subtle);
      border: 1px solid var(--dbm-border-strong);
      color: var(--dbm-muted);
    }

    .dbm-pill-accent {
      background: var(--dbm-accent-soft);
      border-color: var(--dbm-accent-border);
      color: var(--dbm-accent);
    }

    /* Breakdown Table */
    .dbm-breakdown-box {
      margin-top: 14px;
      padding: 14px;
      border-radius: 12px;
      background: var(--dbm-subtle);
      border: 1px solid var(--dbm-border);
    }

    .dbm-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.78rem;
    }

    .dbm-table th {
      padding: 8px 10px;
      font-size: 0.68rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--dbm-muted);
      border-bottom: 1px solid var(--dbm-border);
      white-space: nowrap;
    }

    .dbm-table td {
      padding: 8px 10px;
      border-bottom: 1px solid var(--dbm-border);
      color: var(--dbm-secondary);
    }

    .dbm-table tr:last-child td {
      border-bottom: none;
    }

    .dbm-ledger {
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid var(--dbm-border);
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 0.8rem;
    }

    .dbm-ledger-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      color: var(--dbm-muted);
    }

    .dbm-total-bar {
      margin-top: 6px;
      padding: 12px 14px;
      border-radius: 10px;
      background: var(--dbm-accent-soft);
      border: 1px solid var(--dbm-accent-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .dbm-total-val {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 1.12rem;
      font-weight: 800;
      color: var(--dbm-accent);
    }

    /* Footer & Buttons */
    .dbm-footer {
      padding: 14px 24px;
      background: var(--dbm-surface);
      border-top: 1px solid var(--dbm-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      flex-shrink: 0;
    }

    .dbm-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 38px;
      padding: 0 16px;
      border-radius: 9px;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.15s ease;
      white-space: nowrap;
    }

    .dbm-btn-sm {
      height: 32px;
      padding: 0 11px;
      font-size: 0.74rem;
    }

    .dbm-btn-primary {
      background: var(--dbm-accent);
      border-color: var(--dbm-accent);
      color: #ffffff;
    }
    .dbm-btn-primary:hover:not(:disabled) {
      background: var(--dbm-accent-hover);
      border-color: var(--dbm-accent-hover);
    }
    .dbm-btn-primary:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .dbm-btn-outline {
      background: transparent;
      border-color: var(--dbm-border-strong);
      color: var(--dbm-secondary);
    }
    .dbm-btn-outline:hover {
      border-color: var(--dbm-accent);
      color: var(--dbm-accent);
      background: var(--dbm-accent-soft);
    }
    .dbm-btn-outline.active {
      background: var(--dbm-accent);
      border-color: var(--dbm-accent);
      color: #ffffff;
    }

    .dbm-btn-ghost {
      background: transparent;
      border-color: var(--dbm-border);
      color: var(--dbm-muted);
    }
    .dbm-btn-ghost:hover {
      background: var(--dbm-subtle);
      color: var(--dbm-text);
    }

    @media (max-width: 575.98px) {
      .dbm-header, .dbm-body, .dbm-footer {
        padding-left: 16px;
        padding-right: 16px;
      }
    }
  `],
  template: `
  <div class="dbm-backdrop" *ngIf="isOpen" (click)="onClose.emit()">
    <div class="dbm-dialog" (click)="$event.stopPropagation()">

      <!-- Header -->
      <div class="dbm-header">
        <div class="d-flex align-items-center gap-3 min-w-0">
          <div class="dbm-room-pill">P.{{ room?.roomNumber || '---' }}</div>
          <div class="min-w-0">
            <h5 class="dbm-title text-truncate">Đặt phòng &amp; Bàn giao nhận phòng</h5>
            <div class="dbm-sub text-truncate">
              {{ getPropertyName(room?.propertyId || 1) }} · Hạng {{ getRoomTypeLabel(room?.roomTypeId || room?.roomType) }} · Tầng {{ room?.floor }}
            </div>
          </div>
        </div>

        <div class="d-flex align-items-center gap-2">
          <button
            *ngIf="canTransferRoom"
            type="button"
            class="dbm-btn dbm-btn-sm dbm-btn-outline"
            [class.active]="showTransferPanel"
            (click)="toggleTransferPanel()"
            title="Chuyển đơn đặt này sang phòng trống khác">
            <i class="fas fa-right-left"></i>
            <span>{{ showTransferPanel ? 'Đóng đổi phòng' : 'Đổi phòng khác' }}</span>
          </button>

          <button type="button" class="dbm-close" (click)="onClose.emit()" title="Đóng">
            <i class="fas fa-xmark"></i>
          </button>
        </div>
      </div>

      <!-- Scrollable Body -->
      <div class="dbm-body">

        <!-- Collapsible Room Transfer Tray -->
        <div *ngIf="showTransferPanel && canTransferRoom" class="dbm-card dbm-card-transfer">
          <div class="dbm-sec-head">
            <span class="dbm-sec-left">
              <span class="dbm-sec-num"><i class="fas fa-right-left"></i></span>
              <span class="dbm-sec-title">Chuyển đổi phòng trước khi nhận (Phòng {{ room?.roomNumber }})</span>
            </span>

            <div class="d-flex align-items-center gap-1">
              <button type="button" class="dbm-btn dbm-btn-sm dbm-btn-outline"
                      [class.active]="transferFilterMode === 'SAME_TYPE'"
                      (click)="setTransferFilterMode('SAME_TYPE')">
                Cùng hạng ({{ sameTypeAvailableRooms.length }})
              </button>
              <button type="button" class="dbm-btn dbm-btn-sm dbm-btn-outline"
                      [class.active]="transferFilterMode === 'ALL_AVAILABLE'"
                      (click)="setTransferFilterMode('ALL_AVAILABLE')">
                Tất cả trống ({{ allAvailableRoomsInProperty.length }})
              </button>
            </div>
          </div>

          <div *ngIf="displayedTransferRooms.length === 0" class="p-3 text-center rounded-3 mb-2" style="background: var(--dbm-subtle); border: 1px dashed var(--dbm-border-strong); font-size: 0.78rem; color: var(--dbm-muted);">
            Hiện không còn phòng trống thuộc chế độ lọc này.
            <button *ngIf="transferFilterMode === 'SAME_TYPE' && allAvailableRoomsInProperty.length > 0"
                    type="button"
                    style="background: none; border: none; color: var(--dbm-accent); font-weight: 600; cursor: pointer; padding: 0; margin-left: 4px;"
                    (click)="setTransferFilterMode('ALL_AVAILABLE')">
              Xem {{ allAvailableRoomsInProperty.length }} phòng trống hạng khác
            </button>
          </div>

          <div *ngIf="displayedTransferRooms.length > 0" class="row g-2 mb-3" style="max-height: 175px; overflow-y: auto;">
            <div class="col-6 col-md-4" *ngFor="let candidate of displayedTransferRooms">
              <div class="dbm-transfer-item"
                   [class.selected]="selectedTargetRoomId === candidate.id"
                   (click)="selectedTargetRoomId = candidate.id">
                <div class="d-flex align-items-center justify-content-between">
                  <span style="font-weight: 700; color: var(--dbm-text);">Phòng {{ candidate.roomNumber }}</span>
                  <span style="font-size: 0.69rem; color: var(--dbm-muted);">Tầng {{ candidate.floor }}</span>
                </div>
                <div class="text-truncate mt-1" style="font-size: 0.71rem; color: var(--dbm-muted);">
                  {{ getRoomTypeLabel(candidate.roomTypeId || candidate.roomType) }}
                </div>
                <div class="d-flex align-items-center justify-content-between mt-2 pt-1" style="border-top: 1px solid var(--dbm-border);">
                  <span class="font-monospace" style="font-weight: 700; color: var(--dbm-text);">{{ candidate.basePrice | number }}đ</span>
                  <span *ngIf="isSameRoomType(candidate)" class="dbm-pill dbm-pill-accent">Cùng hạng</span>
                </div>
              </div>
            </div>
          </div>

          <div class="row g-2 align-items-end">
            <div class="col-12 col-md-5">
              <label class="dbm-label">Trạng thái phòng cũ ({{ room?.roomNumber }})</label>
              <select class="dbm-select" [(ngModel)]="previousRoomTargetStatus" [ngModelOptions]="{standalone: true}">
                <option value="MAINTENANCE">Bảo trì / Sửa chữa (Tạo phiếu báo hỏng)</option>
                <option value="AVAILABLE">Trả về phòng trống (AVAILABLE)</option>
                <option value="CLEANING">Chuyển sang cần dọn dẹp (CLEANING)</option>
              </select>
            </div>
            <div class="col-12 col-md-5">
              <label class="dbm-label">Lý do đổi phòng</label>
              <input type="text" class="dbm-input" [(ngModel)]="transferReason" [ngModelOptions]="{standalone: true}"
                     placeholder="VD: Phòng có sự cố máy lạnh, đổi phòng cùng hạng..." />
            </div>
            <div class="col-12 col-md-2">
              <button type="button" class="dbm-btn dbm-btn-primary w-100" style="height: 39px;"
                      [disabled]="!selectedTargetRoom" (click)="confirmRoomTransfer()">
                Áp dụng
              </button>
            </div>
          </div>
        </div>

        <form id="directBookingFormId" (ngSubmit)="handleFormSubmit()" class="d-flex flex-column gap-3">

          <!-- Section 01: Guest Details -->
          <div class="dbm-card">
            <div class="dbm-sec-head">
              <span class="dbm-sec-left">
                <span class="dbm-sec-num">01</span>
                <span class="dbm-sec-title">Thông tin khách lưu trú</span>
              </span>
            </div>

            <div class="row g-3">
              <div class="col-12 col-md-6">
                <label class="dbm-label">Họ và tên khách <span class="dbm-req">*</span></label>
                <input type="text" class="dbm-input" [(ngModel)]="bookingForm.fullName" name="fullName" placeholder="VD: Nguyễn Văn An" required>
              </div>
              <div class="col-12 col-md-6">
                <label class="dbm-label">Số CCCD / Hộ chiếu <span class="dbm-req">*</span></label>
                <input type="text" class="dbm-input font-monospace" [(ngModel)]="bookingForm.identityCard" name="identityCard" placeholder="VD: 079201008899" required>
              </div>
              <div class="col-12 col-md-6">
                <label class="dbm-label">Số điện thoại <span class="dbm-req">*</span></label>
                <input type="tel" class="dbm-input font-monospace" [(ngModel)]="bookingForm.phone" name="phone" placeholder="VD: 0909123456" required>
              </div>
              <div class="col-12 col-md-6">
                <label class="dbm-label">Địa chỉ email</label>
                <input type="email" class="dbm-input" [(ngModel)]="bookingForm.email" name="email" placeholder="VD: an.nguyen@gmail.com">
              </div>
              <div class="col-12 col-md-6">
                <label class="dbm-label">Quê quán / Thường trú</label>
                <input type="text" class="dbm-input" [(ngModel)]="bookingForm.address" name="address" placeholder="VD: Hà Nội">
              </div>
              <div class="col-12 col-md-6">
                <label class="dbm-label">Biển số xe gửi tại cơ sở</label>
                <input type="text" class="dbm-input font-monospace" [(ngModel)]="bookingForm.licensePlate" name="licensePlate" placeholder="VD: 29A-123.45">
              </div>
            </div>
          </div>

          <!-- Section 02: Stay Schedule & Pricing -->
          <div class="dbm-card">
            <div class="dbm-sec-head">
              <span class="dbm-sec-left">
                <span class="dbm-sec-num">02</span>
                <span class="dbm-sec-title">Thời gian lưu trú &amp; Tiền phòng</span>
              </span>
              <span class="dbm-pill dbm-pill-accent" *ngIf="pricingBreakdown">{{ pricingBreakdown.nightsCount }} đêm</span>
            </div>

            <div class="row g-3">
              <div class="col-12 col-sm-6 col-md-3">
                <label class="dbm-label">Giờ Check-in</label>
                <input type="datetime-local" class="dbm-input font-monospace" style="font-size: 0.76rem;"
                       [(ngModel)]="bookingForm.checkInDate" (ngModelChange)="onStayDateChanged()" name="checkInDate">
              </div>
              <div class="col-12 col-sm-6 col-md-3">
                <label class="dbm-label">Giờ Check-out</label>
                <input type="datetime-local" class="dbm-input font-monospace" style="font-size: 0.76rem;"
                       [(ngModel)]="bookingForm.checkOutDate" (ngModelChange)="onStayDateChanged()" name="checkOutDate">
              </div>
              <div class="col-6 col-md-3">
                <label class="dbm-label">Số đêm ở</label>
                <input type="number" class="dbm-input font-monospace" [(ngModel)]="bookingForm.nightsCount"
                       (ngModelChange)="onNightsCountChanged()" name="nightsCount" min="1">
              </div>
              <div class="col-6 col-md-3">
                <label class="dbm-label">Tiền cọc trước (đ)</label>
                <input type="number" class="dbm-input font-monospace" [(ngModel)]="bookingForm.depositPaid" name="depositPaid">
              </div>

              <div class="col-12" *ngIf="availableVouchers.length > 0">
                <label class="dbm-label">Áp dụng voucher khuyến mãi</label>
                <select class="dbm-select" [(ngModel)]="selectedVoucherCode" (ngModelChange)="onVoucherSelected($event)" name="voucherCode">
                  <option value="">-- Không áp dụng voucher --</option>
                  <option *ngFor="let v of availableVouchers" [value]="v.code">
                    [{{ v.code }}] Giảm {{ v.discountPercent }}% (Tối đa {{ (v.maxDiscount || 0) | number }}đ · Đơn từ {{ (v.minBookingValue || 0) | number }}đ)
                  </option>
                </select>
              </div>
            </div>

            <!-- Nightly Pricing Breakdown -->
            <div *ngIf="pricingBreakdown" class="dbm-breakdown-box">
              <div class="d-flex align-items-center justify-content-between mb-2">
                <span style="font-size: 0.73rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; color: var(--dbm-secondary);">
                  Phân rã giá chi tiết từng đêm
                </span>
                <span class="dbm-pill">{{ pricingBreakdown.nightsCount }} đêm</span>
              </div>

              <div class="table-responsive">
                <table class="dbm-table">
                  <thead>
                    <tr>
                      <th>Đêm ngày</th>
                      <th>Thứ</th>
                      <th>Loại ngày</th>
                      <th>Giá gốc</th>
                      <th>Phụ thu</th>
                      <th class="text-end">Đơn giá</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr *ngFor="let n of pricingBreakdown.nightlyDetails">
                      <td class="font-monospace" style="font-weight: 600; color: var(--dbm-text);">{{ n.dateStr }}</td>
                      <td>{{ n.dayName }}</td>
                      <td>
                        <span *ngIf="n.isHoliday" class="dbm-pill dbm-pill-accent">{{ n.holidayName || 'Ngày lễ' }}</span>
                        <span *ngIf="!n.isHoliday && n.isWeekend" class="dbm-pill dbm-pill-accent">Cuối tuần</span>
                        <span *ngIf="!n.isHoliday && !n.isWeekend" class="dbm-pill">Ngày thường</span>
                      </td>
                      <td class="font-monospace">{{ n.basePrice | number }}đ</td>
                      <td class="font-monospace">
                        <span *ngIf="n.isHoliday && n.surchargePercent > 0" style="color: var(--dbm-accent); font-weight: 600;">+{{ n.surchargePercent }}%</span>
                        <span *ngIf="!n.isHoliday || n.surchargePercent === 0">—</span>
                      </td>
                      <td class="text-end font-monospace" style="font-weight: 700; color: var(--dbm-text);">{{ n.finalPrice | number }}đ</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div class="dbm-ledger">
                <div class="dbm-ledger-row">
                  <span>Tổng tiền phòng gốc</span>
                  <span class="font-monospace" style="font-weight: 600; color: var(--dbm-text);">{{ pricingBreakdown.totalStayPrice | number }}đ</span>
                </div>
                <div *ngIf="pricingBreakdown.discountAmount > 0" class="dbm-ledger-row">
                  <span>Voucher giảm giá ({{ selectedVoucherCode }})</span>
                  <span class="font-monospace" style="font-weight: 700; color: var(--dbm-accent);">-{{ pricingBreakdown.discountAmount | number }}đ</span>
                </div>
                <div class="dbm-ledger-row">
                  <span>Thuế VAT ({{ vatRate }}%)</span>
                  <span class="font-monospace" *ngIf="isVatInclusive">Đã gồm trong giá ({{ vatAmount | number }}đ)</span>
                  <span class="font-monospace" style="font-weight: 600; color: var(--dbm-text);" *ngIf="!isVatInclusive">+{{ vatAmount | number }}đ</span>
                </div>

                <div class="dbm-total-bar">
                  <div>
                    <div style="font-size: 0.8rem; font-weight: 700; color: var(--dbm-text);">Tổng tiền thanh toán</div>
                    <div style="font-size: 0.7rem; color: var(--dbm-muted);">
                      {{ isVatInclusive ? 'Đã bao gồm ' + vatRate + '% VAT' : 'Đã cộng thêm +' + vatRate + '% VAT' }}
                    </div>
                  </div>
                  <span class="dbm-total-val">{{ finalPayableAmount | number }} VND</span>
                </div>
              </div>
            </div>
          </div>

        </form>
      </div>

      <!-- Footer -->
      <div class="dbm-footer">
        <div>
          <button *ngIf="canTransferRoom" type="button" class="dbm-btn dbm-btn-outline" (click)="toggleTransferPanel()">
            <i class="fas fa-right-left"></i>
            <span>{{ showTransferPanel ? 'Ẩn đổi phòng' : 'Đổi sang phòng khác' }}</span>
          </button>
        </div>

        <div class="d-flex align-items-center gap-2 ms-auto">
          <button type="button" class="dbm-btn dbm-btn-ghost" (click)="onClose.emit()">Hủy</button>
          <button type="submit" form="directBookingFormId" class="dbm-btn dbm-btn-primary">
            <i class="fas fa-check"></i>
            <span>Xác nhận nhận phòng ({{ finalPayableAmount | number }}đ)</span>
          </button>
        </div>
      </div>

    </div>
  </div>
  `
})
export class DirectBookingModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() room: Room | null = null;
  @Input() allRooms: Room[] = [];
  @Input() getRoomTypeLabel: (type: any) => string = (t) => String(t || '');
  @Input() bookingForm: any = {};
  @Input() vouchers: any[] = [];
  @Input() pricingRules: DynamicPriceRule[] = [];
  @Input() platformVatRate = 10;
  @Input() getPropertyName: (id: number) => string = (id) => `Cơ sở #${id}`;

  @Output() onClose = new EventEmitter<void>();
  @Output() onSubmit = new EventEmitter<any>();
  @Output() onTransferRoom = new EventEmitter<{
    targetRoom: Room;
    previousRoomTargetStatus: 'MAINTENANCE' | 'CLEANING' | 'AVAILABLE';
    reason: string;
  }>();

  pricingBreakdown: StayPricingBreakdown | null = null;
  selectedVoucherCode: string = '';
  availableVouchers: PromotionVoucher[] = [];

  showTransferPanel = false;
  transferFilterMode: 'SAME_TYPE' | 'ALL_AVAILABLE' = 'SAME_TYPE';
  selectedTargetRoomId: number | null = null;
  previousRoomTargetStatus: 'MAINTENANCE' | 'CLEANING' | 'AVAILABLE' = 'MAINTENANCE';
  transferReason = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && this.isOpen) {
      this.initModalData();
    } else if (changes['room'] || changes['pricingRules'] || changes['vouchers'] || changes['bookingForm']) {
      if (this.isOpen) {
        this.initModalData();
      }
    }
  }

  private toLocalDateTimeInput(date: Date = new Date()): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  private initModalData(): void {
    this.showTransferPanel = false;
    this.transferFilterMode = 'SAME_TYPE';
    this.previousRoomTargetStatus = 'MAINTENANCE';
    this.transferReason = '';
    this.autoSelectDefaultTargetRoom();

    if (!this.bookingForm.checkInDate) {
      this.bookingForm.checkInDate = this.toLocalDateTimeInput(new Date());
    }
    if (!this.bookingForm.checkOutDate) {
      this.bookingForm.checkOutDate = this.toLocalDateTimeInput(new Date(Date.now() + 86400000));
    }
    if (!this.bookingForm.nightsCount || this.bookingForm.nightsCount < 1) {
      this.bookingForm.nightsCount = 1;
    }
    if (this.bookingForm.appliedVoucherCode) {
      this.selectedVoucherCode = this.bookingForm.appliedVoucherCode;
    } else {
      this.selectedVoucherCode = '';
    }

    this.filterApplicableVouchers();
    this.recalculateStayBreakdown();
  }

  findRuleForRoom(): DynamicPriceRule | undefined {
    if (!this.pricingRules || this.pricingRules.length === 0 || !this.room) return undefined;
    return this.pricingRules.find(r => {
      if (this.room?.roomTypeId && r.roomTypeId && Number(r.roomTypeId) === Number(this.room.roomTypeId)) return true;
      if (this.room?.roomType && r.roomType && r.roomType.trim().toLowerCase() === this.room.roomType.trim().toLowerCase()) return true;
      return false;
    });
  }

  filterApplicableVouchers(): void {
    if (!this.vouchers || this.vouchers.length === 0 || !this.room) {
      this.availableVouchers = [];
      return;
    }
    const todayStr = new Date().toISOString().split('T')[0];
    this.availableVouchers = this.vouchers.filter(v => {
      if (v.status && v.status !== 'ACTIVE') return false;
      if (v.validFrom && v.validFrom > todayStr) return false;
      if (v.validUntil && v.validUntil < todayStr) return false;

      if (v.scopeType === 'ALL_ROOMS') return true;
      if (v.scopeType === 'SPECIFIC_ROOMS') {
        const roomNumbers = v.appliedRoomNumbers || [];
        return roomNumbers.includes(this.room?.roomNumber);
      }
      if (v.scopeType === 'SPECIFIC_ROOM_TYPES') {
        const types = v.appliedRoomTypes || [];
        return types.includes(this.room?.roomType) || (this.room?.roomTypeId && types.includes(String(this.room.roomTypeId)));
      }
      return false;
    });
  }

  onVoucherSelected(code: string): void {
    this.selectedVoucherCode = code;
    this.recalculateStayBreakdown();
  }

  onStayDateChanged(): void {
    if (this.bookingForm.checkInDate && this.bookingForm.checkOutDate) {
      const inDate = new Date(this.bookingForm.checkInDate);
      const outDate = new Date(this.bookingForm.checkOutDate);
      const diffMs = outDate.getTime() - inDate.getTime();
      const nights = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)));
      this.bookingForm.nightsCount = nights;
    }
    this.recalculateStayBreakdown();
  }

  onNightsCountChanged(): void {
    if (this.bookingForm.checkInDate && this.bookingForm.nightsCount >= 1) {
      const inDate = new Date(this.bookingForm.checkInDate);
      const outDate = new Date(inDate.getTime() + this.bookingForm.nightsCount * 86400000);
      this.bookingForm.checkOutDate = this.toLocalDateTimeInput(outDate);
    }
    this.recalculateStayBreakdown();
  }

  get isVatInclusive(): boolean {
    const rule = this.findRuleForRoom();
    return rule?.vatInclusive ?? true;
  }

  get vatRate(): number {
    const rule = this.findRuleForRoom() as any;
    if (rule?.vatRate !== undefined && rule?.vatRate !== null) {
      return Number(rule.vatRate);
    }
    return this.platformVatRate || 10;
  }

  get vatAmount(): number {
    if (!this.pricingBreakdown) return 0;
    const amount = this.pricingBreakdown.finalAmount || 0;
    const r = this.vatRate || 0;
    if (r <= 0 || amount <= 0) return 0;
    return this.isVatInclusive
      ? Math.round((amount * r) / (100 + r))
      : Math.round((amount * r) / 100);
  }

  get finalPayableAmount(): number {
    if (!this.pricingBreakdown) return (this.room?.basePrice || 500000) * (this.bookingForm.nightsCount || 1);
    if (this.isVatInclusive) {
      return this.pricingBreakdown.finalAmount;
    }
    return this.pricingBreakdown.finalAmount + this.vatAmount;
  }

  recalculateStayBreakdown(): void {
    if (!this.room) return;
    const rule = this.findRuleForRoom();
    const fallbackBasePrice = this.room.basePrice || 500000;
    const selectedVoucher = this.availableVouchers.find(v => v.code === this.selectedVoucherCode) || null;

    const startDate = this.bookingForm.checkInDate ? new Date(this.bookingForm.checkInDate) : new Date();
    const nights = Math.max(1, Number(this.bookingForm.nightsCount) || 1);

    this.pricingBreakdown = calculateStayPricing(
      startDate,
      nights,
      rule,
      fallbackBasePrice,
      selectedVoucher
    );
  }

  handleFormSubmit(): void {
    const payload = {
      ...this.bookingForm,
      totalAmount: this.finalPayableAmount,
      originalStayAmount: this.pricingBreakdown?.totalStayPrice,
      discountAmount: this.pricingBreakdown?.discountAmount || 0,
      vatInclusive: this.isVatInclusive,
      vatAmount: this.vatAmount,
      appliedVoucherCode: this.selectedVoucherCode || null,
      pricingBreakdown: this.pricingBreakdown
    };
    this.onSubmit.emit(payload);
  }

  get canTransferRoom(): boolean {
    if (!this.room) return false;
    return Boolean(this.bookingForm?.bookingId) || this.room.status === 'BOOKED' || this.room.status === 'OCCUPIED';
  }

  isSameRoomType(candidate: Room): boolean {
    if (!this.room || !candidate) return false;
    if (this.room.roomTypeId && candidate.roomTypeId) {
      return Number(this.room.roomTypeId) === Number(candidate.roomTypeId);
    }
    const curType = String(this.room.roomType || '').trim().toLowerCase();
    const candType = String(candidate.roomType || '').trim().toLowerCase();
    return Boolean(curType && candType && curType === candType);
  }

  get allAvailableRoomsInProperty(): Room[] {
    if (!this.room || !this.allRooms) return [];
    return this.allRooms.filter(
      r => r.id !== this.room?.id &&
           (!this.room?.propertyId || r.propertyId === this.room?.propertyId) &&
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
    if (!target || !this.room) return;
    this.onTransferRoom.emit({
      targetRoom: target,
      previousRoomTargetStatus: this.previousRoomTargetStatus,
      reason: this.transferReason || `Phòng ${this.room.roomNumber} có sự cố, đổi khách sang phòng ${target.roomNumber}`
    });
    this.showTransferPanel = false;
  }
}
