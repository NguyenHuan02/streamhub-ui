import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Property, RoomType } from '../../../shared/models/dashboard.models';

@Component({
  selector: 'app-room-form-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    :host {
      --rfm-surface: #0f172a;
      --rfm-subtle: #111c32;
      --rfm-card: #152038;
      --rfm-border: #1e293b;
      --rfm-border-strong: #334155;
      --rfm-text: #f8fafc;
      --rfm-secondary: #cbd5e1;
      --rfm-muted: #94a3b8;
      --rfm-accent: #6366f1;
      --rfm-accent-hover: #4f46e5;
      --rfm-accent-soft: rgba(99, 102, 241, 0.14);
      --rfm-accent-border: rgba(129, 140, 248, 0.36);
      --rfm-danger: #f87171;
      --rfm-shadow: 0 28px 64px rgba(0, 0, 0, 0.56);
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
    }

    :host-context(body.theme-light),
    :host-context([data-theme="light"]),
    :host-context(.light-mode) {
      --rfm-surface: #ffffff;
      --rfm-subtle: #f8fafc;
      --rfm-card: #ffffff;
      --rfm-border: #e2e8f0;
      --rfm-border-strong: #cbd5e1;
      --rfm-text: #0f172a;
      --rfm-secondary: #334155;
      --rfm-muted: #64748b;
      --rfm-accent: #4f46e5;
      --rfm-accent-hover: #4338ca;
      --rfm-accent-soft: #eef2ff;
      --rfm-accent-border: #c7d2fe;
      --rfm-danger: #dc2626;
      --rfm-shadow: 0 24px 60px rgba(15, 23, 42, 0.18);
    }

    input[type=number]::-webkit-outer-spin-button,
    input[type=number]::-webkit-inner-spin-button {
      -webkit-appearance: none;
      margin: 0;
    }
    input[type=number] { -moz-appearance: textfield; }

    .rfm-backdrop {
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
      animation: rfmFade 0.16s ease both;
    }

    :host-context(body.theme-light) .rfm-backdrop,
    :host-context([data-theme="light"]) .rfm-backdrop,
    :host-context(.light-mode) .rfm-backdrop {
      background: rgba(15, 23, 42, 0.4);
    }

    @keyframes rfmFade {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .rfm-dialog {
      width: min(600px, 94vw);
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      border-radius: 18px;
      background: var(--rfm-surface);
      border: 1px solid var(--rfm-border-strong);
      box-shadow: var(--rfm-shadow);
      color: var(--rfm-text);
      overflow: hidden;
      animation: rfmPop 0.2s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    @keyframes rfmPop {
      from { opacity: 0; transform: scale(0.97) translateY(8px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }

    .rfm-header {
      padding: 18px 24px;
      border-bottom: 1px solid var(--rfm-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-shrink: 0;
    }

    .rfm-head-ico {
      width: 40px;
      height: 40px;
      border-radius: 11px;
      background: var(--rfm-accent-soft);
      border: 1px solid var(--rfm-accent-border);
      color: var(--rfm-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
      flex-shrink: 0;
    }

    .rfm-title {
      font-size: 1.04rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--rfm-text);
      margin: 0;
    }

    .rfm-sub {
      font-size: 0.76rem;
      color: var(--rfm-muted);
      margin-top: 2px;
    }

    .rfm-close {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      border: 1px solid var(--rfm-border);
      background: transparent;
      color: var(--rfm-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
      transition: background 0.15s ease, color 0.15s ease;
    }

    .rfm-close:hover {
      background: var(--rfm-subtle);
      color: var(--rfm-text);
    }

    .rfm-body {
      padding: 20px 24px;
      background: var(--rfm-subtle);
      overflow-y: auto;
      flex: 1;
    }

    .rfm-card {
      background: var(--rfm-card);
      border: 1px solid var(--rfm-border);
      border-radius: 14px;
      padding: 18px;
    }

    .rfm-label {
      display: block;
      font-size: 0.76rem;
      font-weight: 600;
      color: var(--rfm-secondary);
      margin-bottom: 5px;
    }

    .rfm-req { color: var(--rfm-danger); }

    .rfm-input-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .rfm-input,
    .rfm-select {
      width: 100%;
      height: 40px;
      padding: 0 12px;
      border-radius: 9px;
      border: 1px solid var(--rfm-border-strong);
      background: var(--rfm-surface);
      color: var(--rfm-text);
      font-size: 0.83rem;
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .rfm-input::placeholder {
      color: var(--rfm-muted);
      opacity: 0.75;
    }

    .rfm-input:focus,
    .rfm-select:focus {
      border-color: var(--rfm-accent);
      box-shadow: 0 0 0 3px var(--rfm-accent-soft);
    }

    .rfm-select:disabled {
      opacity: 0.68;
      cursor: not-allowed;
    }

    .rfm-unit {
      position: absolute;
      right: 12px;
      font-size: 0.73rem;
      font-weight: 600;
      color: var(--rfm-muted);
      pointer-events: none;
    }

    .rfm-note {
      margin-top: 14px;
      padding: 11px 14px;
      border-radius: 10px;
      background: var(--rfm-accent-soft);
      border: 1px solid var(--rfm-accent-border);
      color: var(--rfm-secondary);
      font-size: 0.76rem;
      display: flex;
      align-items: flex-start;
      gap: 8px;
      line-height: 1.45;
    }

    .rfm-note i {
      color: var(--rfm-accent);
      margin-top: 2px;
      flex-shrink: 0;
    }

    .rfm-footer {
      padding: 14px 24px;
      background: var(--rfm-surface);
      border-top: 1px solid var(--rfm-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-shrink: 0;
    }

    .rfm-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 38px;
      padding: 0 16px;
      border-radius: 9px;
      font-size: 0.81rem;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.15s ease;
      white-space: nowrap;
    }

    .rfm-btn-primary {
      background: var(--rfm-accent);
      border-color: var(--rfm-accent);
      color: #ffffff;
    }
    .rfm-btn-primary:hover:not(:disabled) {
      background: var(--rfm-accent-hover);
      border-color: var(--rfm-accent-hover);
    }
    .rfm-btn-primary:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .rfm-btn-ghost {
      background: transparent;
      border-color: var(--rfm-border);
      color: var(--rfm-muted);
    }
    .rfm-btn-ghost:hover {
      background: var(--rfm-subtle);
      color: var(--rfm-text);
    }
  `],
  template: `
  <div class="rfm-backdrop" *ngIf="isOpen" (click)="onClose.emit()">
    <div class="rfm-dialog" (click)="$event.stopPropagation()">

      <div class="rfm-header">
        <div class="d-flex align-items-center gap-3 min-w-0">
          <span class="rfm-head-ico">
            <i class="fas" [ngClass]="isEdit ? 'fa-pen-to-square' : 'fa-door-open'"></i>
          </span>
          <div class="min-w-0">
            <h5 class="rfm-title">{{ isEdit ? 'Cập nhật phòng nội bộ' : 'Thêm phòng mới' }}</h5>
            <div class="rfm-sub">Quản lý số phòng, vị trí tầng, trạng thái vận hành và đơn giá điện nước.</div>
          </div>
        </div>
        <button type="button" class="rfm-close" (click)="onClose.emit()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>

      <div class="rfm-body">
        <form id="roomEditCreateForm" (ngSubmit)="onSave.emit(form)">
          <div class="rfm-card">
            <div class="row g-3">
              <div class="col-12 col-md-6">
                <label class="rfm-label">Cơ sở lưu trú <span class="rfm-req">*</span></label>
                <select class="rfm-select" [(ngModel)]="form.propertyId" name="propertyId" required [disabled]="isEdit">
                  <option *ngFor="let p of properties" [value]="p.id">{{ p.name }}</option>
                </select>
              </div>

              <div class="col-12 col-md-6">
                <label class="rfm-label">Hạng phòng Master <span class="rfm-req">*</span></label>
                <select class="rfm-select" style="font-weight: 600;" [(ngModel)]="form.roomTypeId" name="roomTypeId" required>
                  <option value="" disabled>-- Chọn hạng phòng --</option>
                  <option *ngFor="let rt of getRoomTypesForProperty(form.propertyId)" [value]="rt.id">
                    {{ rt.name }} ({{ rt.basePrice | number }}đ)
                  </option>
                </select>
              </div>

              <div class="col-6 col-md-4">
                <label class="rfm-label">Số phòng <span class="rfm-req">*</span></label>
                <input type="text" class="rfm-input font-monospace" style="font-weight: 700;"
                       [(ngModel)]="form.roomNumber" name="roomNumber" placeholder="VD: P101" required>
              </div>

              <div class="col-6 col-md-4">
                <label class="rfm-label">Tầng <span class="rfm-req">*</span></label>
                <input type="number" class="rfm-input font-monospace"
                       [(ngModel)]="form.floor" name="floor" placeholder="1" required>
              </div>

              <div class="col-12 col-md-4">
                <label class="rfm-label">Trạng thái</label>
                <select class="rfm-select" [(ngModel)]="form.status" name="status">
                  <option value="AVAILABLE">Phòng trống</option>
                  <option value="OCCUPIED">Đang có khách</option>
                  <option value="BOOKED">Đã đặt trước</option>
                  <option value="CLEANING">Đang dọn dẹp</option>
                  <option value="MAINTENANCE">Đang bảo trì</option>
                </select>
              </div>

              <div class="col-6">
                <label class="rfm-label">Giá điện áp dụng</label>
                <div class="rfm-input-wrap">
                  <input type="number" class="rfm-input font-monospace" style="padding-right: 54px;"
                         [(ngModel)]="form.electricityRate" name="electricityRate" placeholder="3500">
                  <span class="rfm-unit">đ/kWh</span>
                </div>
              </div>

              <div class="col-6">
                <label class="rfm-label">Giá nước áp dụng</label>
                <div class="rfm-input-wrap">
                  <input type="number" class="rfm-input font-monospace" style="padding-right: 50px;"
                         [(ngModel)]="form.waterRate" name="waterRate" placeholder="20000">
                  <span class="rfm-unit">đ/m³</span>
                </div>
              </div>
            </div>

            <div class="rfm-note">
              <i class="fas fa-circle-info"></i>
              <span>Phòng này tự động kế thừa giá bán, bộ ảnh và danh mục tiện ích từ Hạng phòng Master đã chọn.</span>
            </div>
          </div>
        </form>
      </div>

      <div class="rfm-footer">
        <span style="font-size: 0.74rem; color: var(--rfm-muted);">Các mục <span class="rfm-req">*</span> là bắt buộc</span>
        <div class="d-flex align-items-center gap-2">
          <button type="button" class="rfm-btn rfm-btn-ghost" (click)="onClose.emit()">Hủy</button>
          <button type="submit" form="roomEditCreateForm" class="rfm-btn rfm-btn-primary"
                  [disabled]="!form.propertyId || !form.roomTypeId || !form.roomNumber || !form.floor">
            <i class="fas fa-check"></i>
            <span>Lưu phòng</span>
          </button>
        </div>
      </div>

    </div>
  </div>
  `
})
export class RoomFormModalComponent {
  @Input() isOpen = false;
  @Input() isEdit = false;
  @Input() form: any = {};
  @Input() properties: Property[] = [];
  @Input() roomTypesMaster: RoomType[] = [];

  @Output() onClose = new EventEmitter<void>();
  @Output() onSave = new EventEmitter<any>();

  getRoomTypesForProperty(propertyId: any): RoomType[] {
    if (!this.roomTypesMaster || this.roomTypesMaster.length === 0) return [];
    if (!propertyId) return this.roomTypesMaster;
    const filtered = this.roomTypesMaster.filter(rt => String(rt.propertyId) === String(propertyId));
    return filtered.length > 0 ? filtered : this.roomTypesMaster;
  }
}
