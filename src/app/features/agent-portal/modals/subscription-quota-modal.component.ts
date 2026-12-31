import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PartnerPlanOption } from '../services/host-ledger.service';

export type SubscriptionQuotaModalMode = 'LIMIT_REACHED' | 'POST_CREATE_ADVISORY' | 'UPGRADE_OVERVIEW' | 'UPGRADE_SUCCESS';
export type SubscriptionQuotaResource = 'ROOM' | 'STAFF';

@Component({
  selector: 'app-subscription-quota-modal',
  standalone: true,
  imports: [CommonModule],
  styles: [`
    :host {
      --sqm-surface: #0f172a;
      --sqm-subtle: #111c32;
      --sqm-card: #152038;
      --sqm-border: #1e293b;
      --sqm-border-strong: #334155;
      --sqm-text: #f8fafc;
      --sqm-secondary: #cbd5e1;
      --sqm-muted: #94a3b8;
      --sqm-accent: #6366f1;
      --sqm-accent-hover: #4f46e5;
      --sqm-accent-soft: rgba(99, 102, 241, 0.14);
      --sqm-accent-border: rgba(129, 140, 248, 0.36);
      --sqm-success: #34d399;
      --sqm-success-soft: rgba(16, 185, 129, 0.14);
      --sqm-warn: #fbbf24;
      --sqm-warn-soft: rgba(245, 158, 11, 0.14);
      --sqm-danger: #f87171;
      --sqm-danger-soft: rgba(239, 68, 68, 0.14);
      --sqm-shadow: 0 30px 72px rgba(0, 0, 0, 0.62);
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
    }

    :host-context(body.theme-light),
    :host-context([data-theme="light"]),
    :host-context(.light-mode) {
      --sqm-surface: #ffffff;
      --sqm-subtle: #f8fafc;
      --sqm-card: #ffffff;
      --sqm-border: #e2e8f0;
      --sqm-border-strong: #cbd5e1;
      --sqm-text: #0f172a;
      --sqm-secondary: #334155;
      --sqm-muted: #64748b;
      --sqm-accent: #4f46e5;
      --sqm-accent-hover: #4338ca;
      --sqm-accent-soft: #eef2ff;
      --sqm-accent-border: #c7d2fe;
      --sqm-success: #059669;
      --sqm-success-soft: #ecfdf5;
      --sqm-warn: #d97706;
      --sqm-warn-soft: #fffbeb;
      --sqm-danger: #dc2626;
      --sqm-danger-soft: #fef2f2;
      --sqm-shadow: 0 28px 68px rgba(15, 23, 42, 0.22);
    }

    .sqm-backdrop {
      position: fixed;
      inset: 0;
      z-index: 10600;
      background: rgba(2, 6, 23, 0.72);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      animation: sqmFade 0.16s ease both;
    }

    :host-context(body.theme-light) .sqm-backdrop,
    :host-context([data-theme="light"]) .sqm-backdrop,
    :host-context(.light-mode) .sqm-backdrop {
      background: rgba(15, 23, 42, 0.44);
    }

    @keyframes sqmFade {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .sqm-dialog {
      width: min(640px, 95vw);
      max-height: 92vh;
      display: flex;
      flex-direction: column;
      border-radius: 20px;
      background: var(--sqm-surface);
      border: 1px solid var(--sqm-border-strong);
      box-shadow: var(--sqm-shadow);
      color: var(--sqm-text);
      overflow: hidden;
      animation: sqmPop 0.22s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    @keyframes sqmPop {
      from { opacity: 0; transform: scale(0.96) translateY(10px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }

    .sqm-header {
      padding: 20px 24px 18px;
      border-bottom: 1px solid var(--sqm-border);
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 14px;
      flex-shrink: 0;
    }

    .sqm-head-left {
      display: flex;
      align-items: flex-start;
      gap: 14px;
      min-width: 0;
    }

    .sqm-head-ico {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.05rem;
      flex-shrink: 0;
      background: var(--sqm-accent-soft);
      border: 1px solid var(--sqm-accent-border);
      color: var(--sqm-accent);
    }

    .sqm-head-ico.is-danger {
      background: var(--sqm-danger-soft);
      border-color: rgba(239, 68, 68, 0.32);
      color: var(--sqm-danger);
    }

    .sqm-head-ico.is-success {
      background: var(--sqm-success-soft);
      border-color: rgba(16, 185, 129, 0.32);
      color: var(--sqm-success);
    }

    .sqm-head-ico.is-warn {
      background: var(--sqm-warn-soft);
      border-color: rgba(245, 158, 11, 0.35);
      color: var(--sqm-warn);
    }

    .sqm-eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--sqm-muted);
      margin-bottom: 4px;
    }

    .sqm-eyebrow-pill {
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--sqm-accent-soft);
      color: var(--sqm-accent);
      border: 1px solid var(--sqm-accent-border);
    }

    .sqm-eyebrow-pill.is-danger {
      background: var(--sqm-danger-soft);
      color: var(--sqm-danger);
      border-color: rgba(239, 68, 68, 0.3);
    }

    .sqm-title {
      font-size: 1.08rem;
      font-weight: 750;
      letter-spacing: -0.02em;
      color: var(--sqm-text);
      margin: 0;
      line-height: 1.3;
    }

    .sqm-sub {
      font-size: 0.8rem;
      color: var(--sqm-muted);
      margin-top: 5px;
      line-height: 1.5;
    }

    .sqm-close {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      border: 1px solid var(--sqm-border);
      background: transparent;
      color: var(--sqm-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
      transition: background 0.15s ease, color 0.15s ease;
    }

    .sqm-close:hover {
      background: var(--sqm-subtle);
      color: var(--sqm-text);
    }

    .sqm-body {
      padding: 20px 24px;
      background: var(--sqm-subtle);
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .sqm-quota-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    @media (max-width: 560px) {
      .sqm-quota-grid {
        grid-template-columns: 1fr;
      }
    }

    .sqm-meter-card {
      background: var(--sqm-card);
      border: 1px solid var(--sqm-border);
      border-radius: 14px;
      padding: 14px 16px;
      transition: border-color 0.15s ease;
    }

    .sqm-meter-card.is-focus {
      border-color: var(--sqm-accent-border);
    }

    .sqm-meter-card.is-full {
      border-color: rgba(239, 68, 68, 0.45);
    }

    .sqm-meter-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
    }

    .sqm-meter-label {
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--sqm-muted);
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .sqm-meter-count {
      font-size: 0.92rem;
      font-weight: 750;
      color: var(--sqm-text);
      font-variant-numeric: tabular-nums;
    }

    .sqm-meter-count span {
      font-weight: 500;
      color: var(--sqm-muted);
      font-size: 0.78rem;
    }

    .sqm-bar-track {
      height: 7px;
      border-radius: 999px;
      background: var(--sqm-border);
      overflow: hidden;
      margin-bottom: 8px;
    }

    .sqm-bar-fill {
      height: 100%;
      border-radius: 999px;
      background: var(--sqm-accent);
      transition: width 0.35s ease;
    }

    .sqm-bar-fill.is-warn {
      background: var(--sqm-warn);
    }

    .sqm-bar-fill.is-full {
      background: var(--sqm-danger);
    }

    .sqm-meter-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.72rem;
      color: var(--sqm-muted);
      font-variant-numeric: tabular-nums;
    }

    .sqm-meter-foot strong.is-danger { color: var(--sqm-danger); }
    .sqm-meter-foot strong.is-warn { color: var(--sqm-warn); }
    .sqm-meter-foot strong.is-ok { color: var(--sqm-success); }

    .sqm-section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
    }

    .sqm-section-title {
      font-size: 0.78rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--sqm-secondary);
    }

    .sqm-section-hint {
      font-size: 0.72rem;
      color: var(--sqm-muted);
    }

    .sqm-plan-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .sqm-plan-option {
      background: var(--sqm-card);
      border: 1.5px solid var(--sqm-border);
      border-radius: 14px;
      padding: 14px 16px;
      cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease, transform 0.15s ease;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 14px;
    }

    .sqm-plan-option:hover {
      border-color: var(--sqm-accent-border);
    }

    .sqm-plan-option.is-selected {
      border-color: var(--sqm-accent);
      background: var(--sqm-accent-soft);
    }

    .sqm-plan-left {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      min-width: 0;
    }

    .sqm-radio {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      border: 2px solid var(--sqm-border-strong);
      margin-top: 2px;
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: border-color 0.15s ease;
    }

    .sqm-plan-option.is-selected .sqm-radio {
      border-color: var(--sqm-accent);
    }

    .sqm-radio-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--sqm-accent);
      display: none;
    }

    .sqm-plan-option.is-selected .sqm-radio-dot {
      display: block;
    }

    .sqm-plan-name-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .sqm-plan-name {
      font-size: 0.9rem;
      font-weight: 700;
      color: var(--sqm-text);
    }

    .sqm-rec-tag {
      font-size: 0.65rem;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 999px;
      background: var(--sqm-accent);
      color: #ffffff;
      letter-spacing: 0.02em;
    }

    .sqm-plan-quota {
      font-size: 0.77rem;
      font-weight: 600;
      color: var(--sqm-secondary);
      margin-top: 3px;
      font-variant-numeric: tabular-nums;
    }

    .sqm-plan-feat {
      font-size: 0.73rem;
      color: var(--sqm-muted);
      margin-top: 3px;
      line-height: 1.45;
    }

    .sqm-plan-price {
      text-align: right;
      flex-shrink: 0;
      font-variant-numeric: tabular-nums;
    }

    .sqm-plan-price-val {
      font-size: 0.94rem;
      font-weight: 750;
      color: var(--sqm-text);
      white-space: nowrap;
    }

    .sqm-plan-price-unit {
      font-size: 0.7rem;
      color: var(--sqm-muted);
    }

    .sqm-enterprise-note {
      background: var(--sqm-card);
      border: 1px solid var(--sqm-border);
      border-radius: 14px;
      padding: 16px;
      display: flex;
      align-items: flex-start;
      gap: 12px;
      font-size: 0.8rem;
      color: var(--sqm-secondary);
      line-height: 1.5;
    }

    .sqm-enterprise-note i {
      color: var(--sqm-accent);
      margin-top: 2px;
      flex-shrink: 0;
    }

    .sqm-footer {
      padding: 15px 24px;
      background: var(--sqm-surface);
      border-top: 1px solid var(--sqm-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      flex-shrink: 0;
    }

    .sqm-footer-right {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-left: auto;
    }

    .sqm-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      height: 39px;
      padding: 0 16px;
      border-radius: 10px;
      font-size: 0.81rem;
      font-weight: 650;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.15s ease;
      white-space: nowrap;
    }

    .sqm-btn-primary {
      background: var(--sqm-accent);
      border-color: var(--sqm-accent);
      color: #ffffff;
    }
    .sqm-btn-primary:hover:not(:disabled) {
      background: var(--sqm-accent-hover);
      border-color: var(--sqm-accent-hover);
    }
    .sqm-btn-primary:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .sqm-btn-ghost {
      background: transparent;
      border-color: var(--sqm-border-strong);
      color: var(--sqm-secondary);
    }
    .sqm-btn-ghost:hover {
      background: var(--sqm-subtle);
      color: var(--sqm-text);
    }

    .sqm-btn-link {
      background: transparent;
      border-color: transparent;
      color: var(--sqm-accent);
      padding: 0 8px;
    }
    .sqm-btn-link:hover {
      background: var(--sqm-accent-soft);
    }
  `],
  template: `
  <div class="sqm-backdrop" *ngIf="isOpen" (click)="onClose.emit()">
    <div class="sqm-dialog" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">

      <!-- Header -->
      <div class="sqm-header">
        <div class="sqm-head-left">
          <span class="sqm-head-ico"
                [class.is-danger]="mode === 'LIMIT_REACHED'"
                [class.is-warn]="mode === 'POST_CREATE_ADVISORY' && isNearLimit()"
                [class.is-success]="mode === 'UPGRADE_SUCCESS' || (mode === 'POST_CREATE_ADVISORY' && !isNearLimit())">
            <i class="fas"
               [ngClass]="mode === 'LIMIT_REACHED'
                 ? 'fa-lock'
                 : (mode === 'UPGRADE_SUCCESS'
                     ? 'fa-crown'
                     : (mode === 'POST_CREATE_ADVISORY'
                         ? (isNearLimit() ? 'fa-triangle-exclamation' : 'fa-circle-check')
                         : 'fa-layer-group'))"></i>
          </span>
          <div class="min-w-0">
            <div class="sqm-eyebrow">
              <span class="sqm-eyebrow-pill" [class.is-danger]="mode === 'LIMIT_REACHED'">
                {{ mode === 'LIMIT_REACHED' ? 'Đạt giới hạn gói' : (mode === 'UPGRADE_SUCCESS' ? 'Nâng cấp thành công' : ('Gói ' + currentPlanName)) }}
              </span>
              <span>{{ currentPlanPrice > 0 ? ((currentPlanPrice | number:'1.0-0') + 'đ/tháng') : 'Miễn phí (0đ)' }}</span>
            </div>
            <h5 class="sqm-title">{{ getModalTitle() }}</h5>
            <div class="sqm-sub">{{ getModalSubtitle() }}</div>
          </div>
        </div>
        <button type="button" class="sqm-close" (click)="onClose.emit()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>

      <!-- Body -->
      <div class="sqm-body">
        <!-- Dual Live Quota Meters -->
        <div class="sqm-quota-grid">
          <div class="sqm-meter-card"
               [class.is-focus]="resourceType === 'ROOM'"
               [class.is-full]="roomsUsed >= maxRooms">
            <div class="sqm-meter-top">
              <span class="sqm-meter-label"><i class="fas fa-bed"></i> Hạn mức kho phòng</span>
              <span class="sqm-meter-count">{{ roomsUsed }} <span>/ {{ maxRooms }} phòng</span></span>
            </div>
            <div class="sqm-bar-track">
              <div class="sqm-bar-fill"
                   [style.width.%]="getRoomPercent()"
                   [class.is-warn]="getRoomPercent() >= 80 && getRoomPercent() < 100"
                   [class.is-full]="getRoomPercent() >= 100"></div>
            </div>
            <div class="sqm-meter-foot">
              <span>Đã sử dụng {{ getRoomPercent() }}%</span>
              <strong [class.is-danger]="roomsRemaining() <= 0"
                      [class.is-warn]="roomsRemaining() > 0 && getRoomPercent() >= 80"
                      [class.is-ok]="getRoomPercent() < 80">
                {{ roomsRemaining() > 0 ? ('Còn trống ' + roomsRemaining() + ' phòng') : 'Đã hết suất phòng' }}
              </strong>
            </div>
          </div>

          <div class="sqm-meter-card"
               [class.is-focus]="resourceType === 'STAFF'"
               [class.is-full]="staffUsed >= maxStaff">
            <div class="sqm-meter-top">
              <span class="sqm-meter-label"><i class="fas fa-users"></i> Hạn mức nhân sự</span>
              <span class="sqm-meter-count">{{ staffUsed }} <span>/ {{ maxStaff }} người</span></span>
            </div>
            <div class="sqm-bar-track">
              <div class="sqm-bar-fill"
                   [style.width.%]="getStaffPercent()"
                   [class.is-warn]="getStaffPercent() >= 80 && getStaffPercent() < 100"
                   [class.is-full]="getStaffPercent() >= 100"></div>
            </div>
            <div class="sqm-meter-foot">
              <span>Đã sử dụng {{ getStaffPercent() }}%</span>
              <strong [class.is-danger]="staffRemaining() <= 0"
                      [class.is-warn]="staffRemaining() > 0 && getStaffPercent() >= 80"
                      [class.is-ok]="getStaffPercent() < 80">
                {{ staffRemaining() > 0 ? ('Còn trống ' + staffRemaining() + ' nhân sự') : 'Đã hết suất nhân sự' }}
              </strong>
            </div>
          </div>
        </div>

        <!-- Upgrade Tier Selection -->
        <div *ngIf="mode !== 'UPGRADE_SUCCESS' && upgradeCandidates().length > 0">
          <div class="sqm-section-head">
            <span class="sqm-section-title">Chọn gói nâng cấp phù hợp</span>
            <span class="sqm-section-hint">Mở rộng ngay lập tức · Kích hoạt 30 ngày</span>
          </div>

          <div class="sqm-plan-list">
            <div class="sqm-plan-option"
                 *ngFor="let pl of upgradeCandidates(); let idx = index"
                 [class.is-selected]="selectedPlan?.planCode === pl.planCode"
                 (click)="selectedPlan = pl">
              <div class="sqm-plan-left">
                <span class="sqm-radio"><span class="sqm-radio-dot"></span></span>
                <div class="min-w-0">
                  <div class="sqm-plan-name-row">
                    <span class="sqm-plan-name">Gói {{ pl.name }}</span>
                    <span class="sqm-rec-tag" *ngIf="idx === 0">Khuyên dùng</span>
                  </div>
                  <div class="sqm-plan-quota">
                    Tối đa {{ pl.maxRooms | number:'1.0-0' }} phòng · {{ pl.maxStaff | number:'1.0-0' }} nhân sự
                  </div>
                  <div class="sqm-plan-feat" *ngIf="pl.features">{{ pl.features }}</div>
                </div>
              </div>
              <div class="sqm-plan-price">
                <div class="sqm-plan-price-val">{{ pl.monthlyPrice > 0 ? ((pl.monthlyPrice | number:'1.0-0') + 'đ') : 'Miễn phí' }}</div>
                <div class="sqm-plan-price-unit">{{ pl.monthlyPrice > 0 ? '/ tháng' : '0đ / tháng' }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Scope Note -->
        <div style="font-size: 0.74rem; color: var(--sqm-muted); display: flex; align-items: center; gap: 7px;">
          <i class="fas fa-circle-info" style="color: var(--sqm-accent);"></i>
          <span>Hạn mức gói hiện áp dụng cho <strong>số lượng phòng &amp; nhân sự</strong>; các tính năng vận hành khác (đặt phòng, OTA, sổ quỹ, dịch vụ...) vẫn sử dụng bình thường.</span>
        </div>

        <!-- Top Tier Enterprise Note -->
        <div class="sqm-enterprise-note" *ngIf="mode !== 'UPGRADE_SUCCESS' && upgradeCandidates().length === 0">
          <i class="fas fa-crown"></i>
          <div>
            <strong>Bạn đang sử dụng gói cao nhất ({{ currentPlanName }}).</strong>
            Nếu chuỗi khách sạn cần mở rộng trên {{ maxRooms | number:'1.0-0' }} phòng hoặc {{ maxStaff | number:'1.0-0' }} nhân sự, vui lòng mở mục Gói thuê bao hoặc liên hệ bộ phận Enterprise SmartStay để cấp hạn mức riêng.
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="sqm-footer">
        <button type="button" class="sqm-btn sqm-btn-link" (click)="onOpenPlansPage.emit()">
          <i class="fas fa-table-list"></i>
          <span>Xem tất cả gói thuê bao</span>
        </button>

        <div class="sqm-footer-right">
          <button type="button" class="sqm-btn sqm-btn-ghost" (click)="onClose.emit()">
            {{ mode === 'LIMIT_REACHED' ? 'Để sau' : (mode === 'UPGRADE_SUCCESS' ? 'Đóng' : 'Đóng & Tiếp tục') }}
          </button>

          <button *ngIf="mode === 'UPGRADE_SUCCESS' && hasPendingAction"
                  type="button"
                  class="sqm-btn sqm-btn-primary"
                  (click)="onContinueAction.emit()">
            <i class="fas fa-plus"></i>
            <span>{{ resourceType === 'ROOM' ? 'Tiếp tục thêm phòng ngay' : 'Tiếp tục thêm nhân sự ngay' }}</span>
          </button>

          <button *ngIf="mode !== 'UPGRADE_SUCCESS' && selectedPlan"
                  type="button"
                  class="sqm-btn sqm-btn-primary"
                  [disabled]="!!upgradingPlanCode"
                  (click)="onUpgradePlan.emit(selectedPlan)">
            <i class="fas" [ngClass]="upgradingPlanCode === selectedPlan.planCode ? 'fa-spinner fa-spin' : 'fa-arrow-up-right-from-square'"></i>
            <span>{{ upgradingPlanCode === selectedPlan.planCode ? 'Đang kích hoạt...' : ('Nâng cấp gói ' + selectedPlan.name) }}</span>
          </button>
        </div>
      </div>

    </div>
  </div>
  `
})
export class SubscriptionQuotaModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() mode: SubscriptionQuotaModalMode = 'POST_CREATE_ADVISORY';
  @Input() resourceType: SubscriptionQuotaResource = 'ROOM';
  @Input() createdItemLabel = '';

  @Input() currentPlanCode = 'FREE';
  @Input() currentPlanName = 'Free';
  @Input() currentPlanPrice = 0;
  @Input() roomsUsed = 0;
  @Input() maxRooms = 20;
  @Input() staffUsed = 0;
  @Input() maxStaff = 5;
  @Input() availablePlans: PartnerPlanOption[] = [];
  @Input() upgradingPlanCode: string | null = null;
  @Input() hasPendingAction = false;

  @Output() onClose = new EventEmitter<void>();
  @Output() onUpgradePlan = new EventEmitter<PartnerPlanOption>();
  @Output() onOpenPlansPage = new EventEmitter<void>();
  @Output() onContinueAction = new EventEmitter<void>();

  selectedPlan: PartnerPlanOption | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] || changes['availablePlans'] || changes['currentPlanCode'] || changes['maxRooms'] || changes['maxStaff']) {
      const candidates = this.upgradeCandidates();
      if (!this.selectedPlan || !candidates.some(c => c.planCode === this.selectedPlan?.planCode)) {
        this.selectedPlan = candidates.length > 0 ? candidates[0] : null;
      }
    }
  }

  upgradeCandidates(): PartnerPlanOption[] {
    const curCode = (this.currentPlanCode || 'BASIC').toUpperCase();
    const sorted = [...(this.availablePlans || [])].sort((a, b) => (a.monthlyPrice || 0) - (b.monthlyPrice || 0));
    return sorted.filter(p => {
      if ((p.planCode || '').toUpperCase() === curCode) return false;
      const pRooms = Number(p.maxRooms || 0);
      const pStaff = Number(p.maxStaff || 0);
      return pRooms > this.maxRooms || pStaff > this.maxStaff || (p.monthlyPrice || 0) > (this.currentPlanPrice || 0);
    });
  }

  roomsRemaining(): number {
    return Math.max(0, (this.maxRooms || 0) - (this.roomsUsed || 0));
  }

  staffRemaining(): number {
    return Math.max(0, (this.maxStaff || 0) - (this.staffUsed || 0));
  }

  getRoomPercent(): number {
    if (!this.maxRooms || this.maxRooms <= 0) return 0;
    return Math.min(100, Math.round((this.roomsUsed / this.maxRooms) * 100));
  }

  getStaffPercent(): number {
    if (!this.maxStaff || this.maxStaff <= 0) return 0;
    return Math.min(100, Math.round((this.staffUsed / this.maxStaff) * 100));
  }

  isNearLimit(): boolean {
    return this.resourceType === 'ROOM'
      ? this.getRoomPercent() >= 80
      : this.getStaffPercent() >= 80;
  }

  getModalTitle(): string {
    if (this.mode === 'UPGRADE_SUCCESS') {
      return `Đã kích hoạt gói ${this.currentPlanName} thành công`;
    }
    if (this.mode === 'LIMIT_REACHED') {
      return this.resourceType === 'ROOM'
        ? `Đã đạt giới hạn ${this.maxRooms} phòng của gói ${this.currentPlanName}`
        : `Đã đạt giới hạn ${this.maxStaff} nhân sự của gói ${this.currentPlanName}`;
    }
    if (this.mode === 'POST_CREATE_ADVISORY') {
      const label = this.createdItemLabel?.trim();
      if (this.resourceType === 'ROOM') {
        return label ? `Đã thêm ${label} thành công` : 'Đã thêm phòng mới thành công';
      }
      return label ? `Đã thêm ${label} thành công` : 'Đã thêm nhân sự mới thành công';
    }
    return `Hạn mức sử dụng & Nâng cấp gói thuê bao`;
  }

  getModalSubtitle(): string {
    if (this.mode === 'UPGRADE_SUCCESS') {
      return `Hạn mức mới của cơ sở đã được mở rộng lên tối đa ${this.maxRooms} phòng và ${this.maxStaff} nhân sự. Hóa đơn thuê bao đã được ghi nhận trong mục Gói thuê bao.`;
    }
    if (this.mode === 'LIMIT_REACHED') {
      return this.resourceType === 'ROOM'
        ? `Cơ sở đã dùng hết ${this.roomsUsed}/${this.maxRooms} phòng trong gói ${this.currentPlanName}. Hãy nâng cấp gói thuê bao bên dưới để mở rộng số phòng và tiếp tục thêm phòng mới ngay lập tức.`
        : `Đội ngũ đã đạt tối đa ${this.staffUsed}/${this.maxStaff} nhân sự trong gói ${this.currentPlanName}. Hãy nâng cấp gói thuê bao bên dưới để thêm tài khoản nhân viên mới.`;
    }
    if (this.mode === 'POST_CREATE_ADVISORY') {
      if (this.isNearLimit()) {
        return this.resourceType === 'ROOM'
          ? `Kho phòng đã sử dụng ${this.roomsUsed}/${this.maxRooms} phòng (${this.getRoomPercent()}%). Bạn nên nâng cấp gói thuê bao sớm để mở rộng quy mô không gián đoạn.`
          : `Nhân sự đã sử dụng ${this.staffUsed}/${this.maxStaff} tài khoản (${this.getStaffPercent()}%). Bạn nên mua nâng cấp gói thuê bao để sẵn sàng bổ sung đội ngũ.`;
      }
      return `Gói ${this.currentPlanName} hiện còn trống ${this.roomsRemaining()} phòng và ${this.staffRemaining()} nhân sự. Nếu dự kiến mở rộng thêm phòng hoặc đội ngũ vận hành, bạn có thể nâng cấp gói ngay tại đây.`;
    }
    return `Theo dõi số lượng phòng và nhân sự đang hoạt động theo gói ${this.currentPlanName} hiện tại và nâng cấp nhanh khi cần mở rộng.`;
  }
}
