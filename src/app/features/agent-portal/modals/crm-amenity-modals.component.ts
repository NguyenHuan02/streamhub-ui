import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Amenity } from '../../../shared/models/dashboard.models';

@Component({
  selector: 'app-crm-amenity-modals',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    :host {
      --cam-surface: #0f172a;
      --cam-subtle: #111c32;
      --cam-card: #152038;
      --cam-hover: #1e293b;
      --cam-border: #1e293b;
      --cam-border-strong: #334155;
      --cam-text: #f8fafc;
      --cam-secondary: #cbd5e1;
      --cam-muted: #94a3b8;
      --cam-accent: #6366f1;
      --cam-accent-hover: #4f46e5;
      --cam-accent-soft: rgba(99, 102, 241, 0.14);
      --cam-accent-border: rgba(129, 140, 248, 0.36);
      --cam-danger: #f87171;
      --cam-danger-soft: rgba(239, 68, 68, 0.12);
      --cam-shadow: 0 28px 64px rgba(0, 0, 0, 0.56);
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
    }

    :host-context(body.theme-light),
    :host-context([data-theme="light"]),
    :host-context(.light-mode) {
      --cam-surface: #ffffff;
      --cam-subtle: #f8fafc;
      --cam-card: #ffffff;
      --cam-hover: #f1f5f9;
      --cam-border: #e2e8f0;
      --cam-border-strong: #cbd5e1;
      --cam-text: #0f172a;
      --cam-secondary: #334155;
      --cam-muted: #64748b;
      --cam-accent: #4f46e5;
      --cam-accent-hover: #4338ca;
      --cam-accent-soft: #eef2ff;
      --cam-accent-border: #c7d2fe;
      --cam-danger: #dc2626;
      --cam-danger-soft: #fef2f2;
      --cam-shadow: 0 24px 60px rgba(15, 23, 42, 0.18);
    }

    .cam-backdrop {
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
      animation: camFade 0.16s ease both;
    }

    :host-context(body.theme-light) .cam-backdrop,
    :host-context([data-theme="light"]) .cam-backdrop,
    :host-context(.light-mode) .cam-backdrop {
      background: rgba(15, 23, 42, 0.4);
    }

    @keyframes camFade {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .cam-dialog {
      width: min(580px, 94vw);
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      border-radius: 18px;
      background: var(--cam-surface);
      border: 1px solid var(--cam-border-strong);
      box-shadow: var(--cam-shadow);
      color: var(--cam-text);
      overflow: hidden;
      animation: camPop 0.2s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    .cam-dialog-sm { width: min(500px, 94vw); }
    .cam-dialog-lg { width: min(650px, 94vw); }
    .cam-dialog-xl { width: min(960px, 95vw); }

    @keyframes camPop {
      from { opacity: 0; transform: scale(0.97) translateY(8px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }

    .cam-header {
      padding: 18px 24px;
      border-bottom: 1px solid var(--cam-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-shrink: 0;
    }

    .cam-head-ico {
      width: 40px;
      height: 40px;
      border-radius: 11px;
      background: var(--cam-accent-soft);
      border: 1px solid var(--cam-accent-border);
      color: var(--cam-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
      flex-shrink: 0;
    }

    .cam-title {
      font-size: 1.04rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--cam-text);
      margin: 0;
    }

    .cam-sub {
      font-size: 0.76rem;
      color: var(--cam-muted);
      margin-top: 2px;
    }

    .cam-close {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      border: 1px solid var(--cam-border);
      background: transparent;
      color: var(--cam-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
      transition: background 0.15s ease, color 0.15s ease;
    }

    .cam-close:hover {
      background: var(--cam-subtle);
      color: var(--cam-text);
    }

    .cam-body {
      padding: 20px 24px;
      background: var(--cam-subtle);
      overflow-y: auto;
      flex: 1;
    }

    .cam-card {
      background: var(--cam-card);
      border: 1px solid var(--cam-border);
      border-radius: 14px;
      padding: 18px;
    }

    .cam-label {
      display: block;
      font-size: 0.76rem;
      font-weight: 600;
      color: var(--cam-secondary);
      margin-bottom: 5px;
    }

    .cam-req { color: var(--cam-danger); }

    .cam-input,
    .cam-select {
      width: 100%;
      height: 40px;
      padding: 0 12px;
      border-radius: 9px;
      border: 1px solid var(--cam-border-strong);
      background: var(--cam-surface);
      color: var(--cam-text);
      font-size: 0.83rem;
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .cam-input:focus,
    .cam-select:focus {
      border-color: var(--cam-accent);
      box-shadow: 0 0 0 3px var(--cam-accent-soft);
    }

    .cam-kv {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 0;
      border-bottom: 1px solid var(--cam-border);
      font-size: 0.82rem;
    }

    .cam-kv:last-child { border-bottom: none; padding-bottom: 0; }
    .cam-k { color: var(--cam-muted); }
    .cam-v { color: var(--cam-text); font-weight: 600; text-align: right; }

    .cam-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 600;
      background: var(--cam-accent-soft);
      border: 1px solid var(--cam-accent-border);
      color: var(--cam-accent);
    }

    /* Amenity Manager 2-Column Modern Workspace */
    .cam-am-split {
      display: grid;
      grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.95fr);
      gap: 18px;
      align-items: stretch;
    }

    .cam-am-panel {
      background: var(--cam-card);
      border: 1px solid var(--cam-border);
      border-radius: 14px;
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-width: 0;
    }

    .cam-am-sec-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .cam-am-sec-title {
      font-size: 0.75rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--cam-muted);
    }

    .cam-am-preview {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 13px;
      border-radius: 11px;
      background: var(--cam-subtle);
      border: 1px dashed var(--cam-border-strong);
    }

    .cam-am-preview-lbl {
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--cam-muted);
    }

    .cam-am-preview-chip {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 5px 12px;
      border-radius: 999px;
      background: var(--cam-accent-soft);
      border: 1px solid var(--cam-accent-border);
      color: var(--cam-accent);
      font-size: 0.78rem;
      font-weight: 700;
      max-width: 240px;
    }

    .cam-am-preview-chip span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .cam-am-presets {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .cam-preset-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid var(--cam-border);
      background: var(--cam-subtle);
      color: var(--cam-secondary);
      font-size: 0.72rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.14s ease;
    }

    .cam-preset-btn:hover {
      border-color: var(--cam-accent-border);
      background: var(--cam-accent-soft);
      color: var(--cam-accent);
    }

    .cam-preset-btn i {
      font-size: 0.68rem;
      color: var(--cam-accent);
    }

    .cam-icon-tools {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .cam-mini-search {
      position: relative;
      display: flex;
      align-items: center;
    }

    .cam-mini-search > i {
      position: absolute;
      left: 11px;
      font-size: 0.74rem;
      color: var(--cam-muted);
      pointer-events: none;
    }

    .cam-mini-search input {
      width: 100%;
      height: 34px;
      padding: 0 28px 0 30px;
      border-radius: 9px;
      border: 1px solid var(--cam-border);
      background: var(--cam-surface);
      color: var(--cam-text);
      font-size: 0.78rem;
      outline: none;
    }

    .cam-mini-search input:focus {
      border-color: var(--cam-accent);
      box-shadow: 0 0 0 3px var(--cam-accent-soft);
    }

    .cam-mini-search button {
      position: absolute;
      right: 7px;
      border: none;
      background: transparent;
      color: var(--cam-muted);
      font-size: 0.72rem;
      cursor: pointer;
    }

    .cam-cat-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }

    .cam-cat-tab {
      padding: 4px 10px;
      border-radius: 8px;
      border: 1px solid var(--cam-border);
      background: transparent;
      color: var(--cam-muted);
      font-size: 0.72rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.14s ease;
    }

    .cam-cat-tab:hover {
      color: var(--cam-text);
      border-color: var(--cam-border-strong);
    }

    .cam-cat-tab.active {
      background: var(--cam-accent-soft);
      border-color: var(--cam-accent-border);
      color: var(--cam-accent);
    }

    /* Amenity Icon Palette */
    .cam-icon-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(42px, 1fr));
      gap: 6px;
      max-height: 176px;
      overflow-y: auto;
      padding: 9px;
      border-radius: 11px;
      background: var(--cam-subtle);
      border: 1px solid var(--cam-border);
    }

    .cam-icon-btn {
      height: 40px;
      border-radius: 9px;
      border: 1px solid var(--cam-border);
      background: var(--cam-surface);
      color: var(--cam-secondary);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.96rem;
      cursor: pointer;
      transition: all 0.14s ease;
    }

    .cam-icon-btn:hover {
      border-color: var(--cam-accent);
      color: var(--cam-accent);
      background: var(--cam-accent-soft);
    }

    .cam-icon-btn.active {
      background: var(--cam-accent);
      border-color: var(--cam-accent);
      color: #ffffff !important;
      box-shadow: 0 2px 8px rgba(79, 70, 229, 0.35);
    }

    .cam-icon-btn.active i {
      color: #ffffff !important;
    }

    /* Right Column: Clean Scannable Amenity List */
    .cam-am-list {
      display: flex;
      flex-direction: column;
      gap: 7px;
      overflow-y: auto;
      max-height: 410px;
      padding-right: 2px;
      flex: 1;
    }

    .cam-am-row {
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 9px 11px;
      border-radius: 11px;
      border: 1px solid var(--cam-border);
      background: var(--cam-subtle);
      transition: border-color 0.14s ease, background 0.14s ease;
    }

    .cam-am-row:hover {
      border-color: var(--cam-accent-border);
      background: var(--cam-hover);
    }

    .cam-am-row-ico {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      background: var(--cam-accent-soft);
      color: var(--cam-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.84rem;
      flex-shrink: 0;
    }

    .cam-am-row-name {
      flex: 1;
      min-width: 0;
      font-size: 0.83rem;
      font-weight: 650;
      color: var(--cam-text);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .cam-am-row-del {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--cam-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.76rem;
      cursor: pointer;
      flex-shrink: 0;
      transition: all 0.14s ease;
    }

    .cam-am-row-del:hover {
      background: var(--cam-danger-soft);
      border-color: rgba(239, 68, 68, 0.25);
      color: var(--cam-danger);
    }

    .cam-am-empty {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 36px 16px;
      color: var(--cam-muted);
      font-size: 0.8rem;
      gap: 8px;
    }

    .cam-am-empty-ico {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: var(--cam-accent-soft);
      color: var(--cam-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.1rem;
    }

    .cam-btn-primary:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    @media (max-width: 820px) {
      .cam-am-split {
        grid-template-columns: 1fr;
      }
      .cam-am-list {
        max-height: 260px;
      }
    }

    .cam-sig-pad {
      height: 170px;
      border-radius: 12px;
      background: var(--cam-card);
      border: 1.5px dashed var(--cam-border-strong);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--cam-muted);
      font-size: 0.82rem;
      font-style: italic;
    }

    .cam-footer {
      padding: 14px 24px;
      background: var(--cam-surface);
      border-top: 1px solid var(--cam-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-shrink: 0;
    }

    .cam-btn {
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

    .cam-btn-primary {
      background: var(--cam-accent);
      border-color: var(--cam-accent);
      color: #ffffff;
    }
    .cam-btn-primary:hover {
      background: var(--cam-accent-hover);
      border-color: var(--cam-accent-hover);
    }

    .cam-btn-ghost {
      background: transparent;
      border-color: var(--cam-border);
      color: var(--cam-muted);
    }
    .cam-btn-ghost:hover {
      background: var(--cam-subtle);
      color: var(--cam-text);
    }
  `],
  template: `
  <!-- 1. MODAL THÊM HỒ SƠ KHÁCH HÀNG CRM -->
  <div class="cam-backdrop" *ngIf="isAddGuestOpen" (click)="onCloseGuest.emit()">
    <div class="cam-dialog" (click)="$event.stopPropagation()">
      <div class="cam-header">
        <div class="d-flex align-items-center gap-3 min-w-0">
          <span class="cam-head-ico"><i class="fas fa-user-plus"></i></span>
          <div class="min-w-0">
            <h5 class="cam-title">Thêm khách hàng vào CRM</h5>
            <div class="cam-sub">Lưu hồ sơ lưu trú, giấy tờ tùy thân và phân hạng khách hàng thân thiết.</div>
          </div>
        </div>
        <button type="button" class="cam-close" (click)="onCloseGuest.emit()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>

      <div class="cam-body">
        <form id="crmGuestForm" (ngSubmit)="onSubmitGuest.emit(guestForm)">
          <div class="cam-card">
            <div class="row g-3">
              <div class="col-12 col-sm-6">
                <label class="cam-label">Họ và tên <span class="cam-req">*</span></label>
                <input type="text" class="cam-input" [(ngModel)]="guestForm.fullName" name="gName" placeholder="VD: Nguyễn Văn An" required>
              </div>
              <div class="col-12 col-sm-6">
                <label class="cam-label">Số CCCD / Hộ chiếu <span class="cam-req">*</span></label>
                <input type="text" class="cam-input font-monospace" [(ngModel)]="guestForm.identityCard" name="gId" placeholder="079201000123" required>
              </div>
              <div class="col-12 col-sm-6">
                <label class="cam-label">Số điện thoại <span class="cam-req">*</span></label>
                <input type="tel" class="cam-input font-monospace" [(ngModel)]="guestForm.phone" name="gPhone" placeholder="0901234567" required>
              </div>
              <div class="col-12 col-sm-6">
                <label class="cam-label">Phân hạng thành viên</label>
                <select class="cam-select" [(ngModel)]="guestForm.tier" name="gTier">
                  <option value="STANDARD">Standard</option>
                  <option value="SILVER">Silver</option>
                  <option value="GOLD">Gold</option>
                  <option value="VIP">VIP</option>
                </select>
              </div>
              <div class="col-12">
                <label class="cam-label">Địa chỉ thường trú</label>
                <input type="text" class="cam-input" [(ngModel)]="guestForm.address" name="gAddr" placeholder="Hà Nội / TP.HCM...">
              </div>
            </div>
          </div>
        </form>
      </div>

      <div class="cam-footer">
        <span style="font-size: 0.74rem; color: var(--cam-muted);">Các mục <span class="cam-req">*</span> là bắt buộc</span>
        <div class="d-flex align-items-center gap-2">
          <button type="button" class="cam-btn cam-btn-ghost" (click)="onCloseGuest.emit()">Hủy</button>
          <button type="submit" form="crmGuestForm" class="cam-btn cam-btn-primary">
            <i class="fas fa-check"></i>
            <span>Lưu hồ sơ</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- 2. MODAL BIÊN NHẬN HÓA ĐƠN -->
  <div class="cam-backdrop" *ngIf="isInvoiceReceiptOpen" (click)="onCloseInvoiceReceipt.emit()">
    <div class="cam-dialog cam-dialog-sm" (click)="$event.stopPropagation()">
      <div class="cam-header">
        <div class="d-flex align-items-center gap-3 min-w-0">
          <span class="cam-head-ico"><i class="fas fa-file-invoice"></i></span>
          <div class="min-w-0">
            <div class="d-flex align-items-center gap-2">
              <h5 class="cam-title">Biên nhận hóa đơn</h5>
              <span class="cam-pill font-monospace">#INV-{{ invoiceReceipt?.id }}</span>
            </div>
            <div class="cam-sub">Chứng từ thanh toán hoàn tất</div>
          </div>
        </div>
        <button type="button" class="cam-close" (click)="onCloseInvoiceReceipt.emit()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>

      <div class="cam-body">
        <div class="cam-card">
          <div class="cam-kv">
            <span class="cam-k">Phòng lưu trú</span>
            <span class="cam-v">{{ invoiceReceipt?.roomNumber }}</span>
          </div>
          <div class="cam-kv">
            <span class="cam-k">Khách hàng</span>
            <span class="cam-v">{{ invoiceReceipt?.customerName }}</span>
          </div>
          <div class="cam-kv">
            <span class="cam-k">Tiền phòng</span>
            <span class="cam-v font-monospace">{{ invoiceReceipt?.roomCharge | number }}đ</span>
          </div>
          <div class="cam-kv">
            <span class="cam-k">Phí dịch vụ</span>
            <span class="cam-v font-monospace" style="color: var(--cam-muted);">+{{ (invoiceReceipt?.serviceFee || 0) | number }}đ</span>
          </div>
          <div class="d-flex align-items-center justify-content-between pt-3 mt-2" style="border-top: 1px solid var(--cam-border-strong);">
            <span style="font-weight: 700; color: var(--cam-text); font-size: 0.88rem;">Tổng thanh toán</span>
            <strong class="font-monospace" style="font-size: 1.15rem; color: var(--cam-accent);">{{ invoiceReceipt?.totalAmount | number }}đ</strong>
          </div>
        </div>
      </div>

      <div class="cam-footer">
        <span></span>
        <div class="d-flex align-items-center gap-2">
          <button type="button" class="cam-btn cam-btn-ghost" (click)="onCloseInvoiceReceipt.emit()">Đóng</button>
          <button type="button" class="cam-btn cam-btn-primary" (click)="onPrintInvoice.emit(invoiceReceipt)">
            <i class="fas fa-print"></i>
            <span>In hóa đơn</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- 3. MODAL BẢNG KÝ TÊN ĐIỆN TỬ -->
  <div class="cam-backdrop" *ngIf="isSignaturePadOpen" (click)="onCloseSignaturePad.emit()">
    <div class="cam-dialog cam-dialog-sm" (click)="$event.stopPropagation()">
      <div class="cam-header">
        <div class="d-flex align-items-center gap-3">
          <span class="cam-head-ico"><i class="fas fa-signature"></i></span>
          <div>
            <h5 class="cam-title">Ký tên xác nhận điện tử</h5>
            <div class="cam-sub">Xác nhận chữ ký đối tác hoặc khách lưu trú cho hợp đồng</div>
          </div>
        </div>
        <button type="button" class="cam-close" (click)="onCloseSignaturePad.emit()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>

      <div class="cam-body">
        <div class="cam-sig-pad">Vùng ký tên cảm ứng</div>
      </div>

      <div class="cam-footer">
        <span></span>
        <div class="d-flex align-items-center gap-2">
          <button type="button" class="cam-btn cam-btn-ghost" (click)="onCloseSignaturePad.emit()">Hủy</button>
          <button type="button" class="cam-btn cam-btn-primary" (click)="onSubmitSignature.emit()">
            <i class="fas fa-check"></i>
            <span>Xác nhận chữ ký</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- 4. MODAL QUẢN LÝ TIỆN ÍCH TÙY CHỈNH -->
  <div class="cam-backdrop" *ngIf="isAmenityManagerOpen" (click)="onCloseAmenityManager.emit()">
    <div class="cam-dialog cam-dialog-xl" (click)="$event.stopPropagation()">
      <div class="cam-header">
        <div class="d-flex align-items-center gap-3 min-w-0">
          <span class="cam-head-ico"><i class="fas fa-sliders"></i></span>
          <div class="min-w-0">
            <h5 class="cam-title">Quản lý tiện ích tùy chỉnh</h5>
            <div class="cam-sub">Tạo nhanh các tiện ích nổi bật riêng của cơ sở — hiển thị đồng bộ trên hạng phòng và trang đặt phòng.</div>
          </div>
        </div>
        <button type="button" class="cam-close" (click)="onCloseAmenityManager.emit()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>

      <div class="cam-body">
        <div class="cam-am-split">

          <!-- LEFT: CREATE NEW AMENITY + CATEGORIZED ICON PICKER -->
          <form (ngSubmit)="submitNewAmenity()" class="cam-am-panel">
            <div class="cam-am-sec-head">
              <span class="cam-am-sec-title">Tạo tiện ích mới</span>
              <span class="cam-pill" *ngIf="newAmenityForm.icon">
                <i class="fas {{ newAmenityForm.icon }}"></i>
                <span>{{ getSelectedIconName() }}</span>
              </span>
            </div>

            <div>
              <label class="cam-label">Tên tiện ích <span class="cam-req">*</span></label>
              <input
                type="text"
                class="cam-input"
                [(ngModel)]="newAmenityForm.name"
                name="amName"
                placeholder="VD: Bồn tắm sục Jacuzzi, Ban công view biển..."
                required />
            </div>

            <!-- Live Preview -->
            <div class="cam-am-preview">
              <span class="cam-am-preview-lbl">Xem trước hiển thị</span>
              <span class="cam-am-preview-chip">
                <i class="fas" [ngClass]="newAmenityForm.icon || getAmenityIcon(newAmenityForm.name || '')"></i>
                <span>{{ newAmenityForm.name?.trim() || 'Tên tiện ích của bạn' }}</span>
              </span>
            </div>

            <!-- Quick 1-Click Presets -->
            <div *ngIf="availableQuickPresets().length > 0">
              <label class="cam-label">Gợi ý thêm nhanh</label>
              <div class="cam-am-presets">
                <button
                  type="button"
                  *ngFor="let preset of availableQuickPresets()"
                  class="cam-preset-btn"
                  (click)="applyQuickPreset(preset)">
                  <i class="fas {{ preset.icon }}"></i>
                  <span>{{ preset.name }}</span>
                </button>
              </div>
            </div>

            <!-- Categorized & Searchable Icon Picker -->
            <div class="cam-icon-tools">
              <label class="cam-label mb-0">Biểu tượng (Icon)</label>

              <div class="cam-mini-search">
                <i class="fas fa-magnifying-glass"></i>
                <input
                  type="text"
                  [(ngModel)]="iconSearchQuery"
                  name="iconSearch"
                  placeholder="Tìm icon (VD: wifi, bồn tắm, bếp, biển...)" />
                <button *ngIf="iconSearchQuery" type="button" (click)="iconSearchQuery = ''" aria-label="Xóa tìm kiếm">
                  <i class="fas fa-xmark"></i>
                </button>
              </div>

              <div class="cam-cat-tabs">
                <button
                  type="button"
                  *ngFor="let cat of iconCategories"
                  class="cam-cat-tab"
                  [class.active]="selectedIconCategory === cat.key"
                  (click)="selectedIconCategory = cat.key">
                  {{ cat.label }}
                </button>
              </div>

              <div class="cam-icon-grid">
                <button
                  type="button"
                  *ngFor="let ic of getFilteredIcons()"
                  class="cam-icon-btn"
                  [class.active]="newAmenityForm.icon === ic.code"
                  (click)="newAmenityForm.icon = ic.code"
                  [title]="ic.name">
                  <i class="fas {{ ic.code }}"></i>
                </button>
                <div *ngIf="getFilteredIcons().length === 0" style="grid-column: 1 / -1; text-align: center; padding: 18px 8px; font-size: 0.76rem; color: var(--cam-muted);">
                  Không tìm thấy icon khớp "{{ iconSearchQuery }}"
                </div>
              </div>
            </div>

            <div class="d-flex justify-content-end pt-2 mt-auto" style="border-top: 1px solid var(--cam-border);">
              <button type="submit" class="cam-btn cam-btn-primary" [disabled]="!newAmenityForm.name?.trim()">
                <i class="fas fa-plus"></i>
                <span>Thêm tiện ích</span>
              </button>
            </div>
          </form>

          <!-- RIGHT: SCANNABLE ACTIVE AMENITIES LIST -->
          <div class="cam-am-panel">
            <div class="cam-am-sec-head">
              <span class="cam-am-sec-title">Tiện ích đang hoạt động</span>
              <span class="cam-pill">{{ customAmenities.length }} tiện ích</span>
            </div>

            <div *ngIf="customAmenities.length > 4" class="cam-mini-search">
              <i class="fas fa-magnifying-glass"></i>
              <input
                type="text"
                [(ngModel)]="amenityListFilter"
                name="amenityListFilter"
                placeholder="Lọc nhanh tiện ích đã tạo..." />
              <button *ngIf="amenityListFilter" type="button" (click)="amenityListFilter = ''" aria-label="Xóa lọc">
                <i class="fas fa-xmark"></i>
              </button>
            </div>

            <div *ngIf="getFilteredCustomAmenities().length > 0" class="cam-am-list">
              <div *ngFor="let am of getFilteredCustomAmenities()" class="cam-am-row">
                <span class="cam-am-row-ico">
                  <i class="fas" [ngClass]="getAmenityIcon(am.name, am.icon)"></i>
                </span>
                <span class="cam-am-row-name" [title]="am.name">{{ am.name }}</span>
                <button type="button" class="cam-am-row-del" (click)="onDeleteAmenity.emit(am)" title="Xóa tiện ích">
                  <i class="fas fa-trash-can"></i>
                </button>
              </div>
            </div>

            <div *ngIf="getFilteredCustomAmenities().length === 0" class="cam-am-empty">
              <span class="cam-am-empty-ico"><i class="fas fa-list-check"></i></span>
              <strong style="color: var(--cam-text); font-size: 0.86rem;">
                {{ customAmenities.length === 0 ? 'Chưa có tiện ích tùy chỉnh' : 'Không tìm thấy tiện ích phù hợp' }}
              </strong>
              <span>
                {{ customAmenities.length === 0
                  ? 'Nhập tên tiện ích bên trái hoặc chọn nhanh từ gợi ý để bắt đầu.'
                  : 'Thử nhập từ khóa lọc khác.' }}
              </span>
            </div>
          </div>

        </div>
      </div>

      <div class="cam-footer">
        <span style="font-size: 0.75rem; color: var(--cam-muted);">
          <i class="fas fa-rotate me-1" style="color: var(--cam-accent);"></i>
          Tự động đồng bộ vào trang Hạng phòng &amp; trang đặt phòng khách hàng
        </span>
        <button type="button" class="cam-btn cam-btn-primary" (click)="onCloseAmenityManager.emit()">
          <i class="fas fa-check"></i>
          <span>Xong &amp; Đóng</span>
        </button>
      </div>
    </div>
  </div>
  `
})
export class CrmAmenityModalsComponent {

  @Input() isAddGuestOpen = false;
  @Input() guestForm: any = {};

  @Input() isInvoiceReceiptOpen = false;
  @Input() invoiceReceipt: any = null;

  @Input() isSignaturePadOpen = false;

  @Input() isAmenityManagerOpen = false;
  @Input() newAmenityForm: any = {};
  @Input() customAmenities: Amenity[] = [];

  iconSearchQuery = '';
  selectedIconCategory: 'ALL' | 'ROOM' | 'TECH' | 'BATH_KITCHEN' | 'LEISURE' = 'ALL';
  amenityListFilter = '';

  readonly iconCategories: Array<{ key: 'ALL' | 'ROOM' | 'TECH' | 'BATH_KITCHEN' | 'LEISURE'; label: string }> = [
    { key: 'ALL', label: 'Tất cả' },
    { key: 'ROOM', label: 'Phòng' },
    { key: 'TECH', label: 'Công nghệ' },
    { key: 'BATH_KITCHEN', label: 'Tắm & Bếp' },
    { key: 'LEISURE', label: 'Thư giãn & View' }
  ];

  readonly quickPresets = [
    { name: 'Bồn tắm sục Jacuzzi', icon: 'fa-bath' },
    { name: 'Ban công view biển', icon: 'fa-water' },
    { name: 'Máy chiếu rạp Mini', icon: 'fa-film' },
    { name: 'Trạm sạc xe điện', icon: 'fa-charging-station' },
    { name: 'Hồ bơi vô cực', icon: 'fa-water-ladder' },
    { name: 'Bếp nấu ăn đầy đủ', icon: 'fa-kitchen-set' }
  ];

  availableQuickPresets() {
    const existing = new Set((this.customAmenities || []).map(a => (a.name || '').trim().toLowerCase()));
    return this.quickPresets.filter(p => !existing.has(p.name.toLowerCase()));
  }

  applyQuickPreset(preset: { name: string; icon: string }): void {
    this.newAmenityForm.name = preset.name;
    this.newAmenityForm.icon = preset.icon;
  }

  submitNewAmenity(): void {
    if (!this.newAmenityForm?.name?.trim()) return;
    if (!this.newAmenityForm.icon) {
      this.newAmenityForm.icon = this.getAmenityIcon(this.newAmenityForm.name);
    }
    this.onCreateAmenity.emit(this.newAmenityForm);
  }

  getFilteredIcons() {
    const q = this.iconSearchQuery.trim().toLowerCase();
    return this.availableAmenityIcons.filter(ic => {
      if (this.selectedIconCategory !== 'ALL' && ic.cat !== this.selectedIconCategory) {
        return false;
      }
      if (!q) return true;
      return ic.name.toLowerCase().includes(q) || ic.code.toLowerCase().includes(q);
    });
  }

  getFilteredCustomAmenities(): Amenity[] {
    const q = this.amenityListFilter.trim().toLowerCase();
    if (!q) return this.customAmenities || [];
    return (this.customAmenities || []).filter(am => (am.name || '').toLowerCase().includes(q));
  }

  getSelectedIconName(): string {
    if (!this.newAmenityForm.icon) return '';
    const found = this.availableAmenityIcons.find(ic => ic.code === this.newAmenityForm.icon);
    return found ? found.name : this.newAmenityForm.icon;
  }

  getAmenityIcon(name: string, customIcon?: string): string {
    if (customIcon && customIcon.startsWith('fa-')) return customIcon;
    const lower = (name || '').toLowerCase();
    if (lower.includes('wifi')) return 'fa-wifi';
    if (lower.includes('điều hòa') || lower.includes('lạnh') || lower.includes('bình tắm')) return 'fa-snowflake';
    if (lower.includes('tv')) return 'fa-tv';
    if (lower.includes('tủ lạnh') || lower.includes('minibar')) return 'fa-wine-glass';
    if (lower.includes('bồn tắm') || lower.includes('jacuzzi')) return 'fa-bath';
    if (lower.includes('bảo vệ') || lower.includes('lễ tân') || lower.includes('khóa')) return 'fa-shield-halved';
    if (lower.includes('thang máy')) return 'fa-elevator';
    if (lower.includes('bãi đỗ') || lower.includes('xe')) return 'fa-square-parking';
    if (lower.includes('dọn phòng')) return 'fa-broom';
    if (lower.includes('giặt')) return 'fa-shirt';
    if (lower.includes('sân bay') || lower.includes('đưa đón')) return 'fa-van-shuttle';
    if (lower.includes('bữa sáng') || lower.includes('nhà hàng') || lower.includes('bar') || lower.includes('ăn')) return 'fa-utensils';
    if (lower.includes('hồ bơi') || lower.includes('bể bơi')) return 'fa-person-swimming';
    if (lower.includes('gym') || lower.includes('fitness')) return 'fa-dumbbell';
    if (lower.includes('trẻ em')) return 'fa-child-reaching';
    if (lower.includes('bbq') || lower.includes('sân vườn')) return 'fa-fire-burner';
    if (lower.includes('thú cưng')) return 'fa-paw';
    if (lower.includes('ban công') || lower.includes('view') || lower.includes('cửa')) return 'fa-door-open';
    if (lower.includes('sấy') || lower.includes('ủi')) return 'fa-wind';
    return 'fa-circle-check';
  }

  availableAmenityIcons: Array<{ code: string; name: string; cat: 'ROOM' | 'TECH' | 'BATH_KITCHEN' | 'LEISURE' }> = [
    { code: 'fa-bed', name: 'Giường King / Đôi cao cấp', cat: 'ROOM' },
    { code: 'fa-couch', name: 'Sofa / Ghế thư giãn', cat: 'ROOM' },
    { code: 'fa-chair', name: 'Bàn ghế làm việc', cat: 'ROOM' },
    { code: 'fa-door-closed', name: 'Tủ quần áo lớn', cat: 'ROOM' },
    { code: 'fa-fan', name: 'Quạt trần / Quạt máy', cat: 'ROOM' },
    { code: 'fa-snowflake', name: 'Điều hòa / Máy lạnh 2 chiều', cat: 'ROOM' },
    { code: 'fa-temperature-arrow-up', name: 'Máy sưởi ấm', cat: 'ROOM' },
    { code: 'fa-volume-xmark', name: 'Cách âm chống ồn', cat: 'ROOM' },
    { code: 'fa-sun', name: 'Rèm cửa chắn sáng', cat: 'ROOM' },
    { code: 'fa-shield-halved', name: 'Két sắt an toàn', cat: 'ROOM' },
    { code: 'fa-key', name: 'Khóa cửa thẻ từ / Vân tay', cat: 'ROOM' },
    { code: 'fa-smoking-ban', name: 'Phòng không hút thuốc', cat: 'ROOM' },
    { code: 'fa-wifi', name: 'Wifi tốc độ cao', cat: 'TECH' },
    { code: 'fa-tv', name: 'Smart TV 4K / Netflix', cat: 'TECH' },
    { code: 'fa-desktop', name: 'Máy tính bàn PC', cat: 'TECH' },
    { code: 'fa-laptop', name: 'Khu vực làm việc Laptop', cat: 'TECH' },
    { code: 'fa-plug', name: 'Ổ cắm sạc đa năng', cat: 'TECH' },
    { code: 'fa-charging-station', name: 'Trạm sạc xe điện', cat: 'TECH' },
    { code: 'fa-gamepad', name: 'Máy chơi game PS5', cat: 'TECH' },
    { code: 'fa-music', name: 'Loa Bluetooth / Âm thanh', cat: 'TECH' },
    { code: 'fa-headphones', name: 'Tai nghe', cat: 'TECH' },
    { code: 'fa-film', name: 'Máy chiếu phim rạp Mini', cat: 'TECH' },
    { code: 'fa-camera', name: 'Camera an ninh hành lang', cat: 'TECH' },
    { code: 'fa-bath', name: 'Bồn tắm nằm / Bồn Jacuzzi', cat: 'BATH_KITCHEN' },
    { code: 'fa-shower', name: 'Vòi sen tắm đứng', cat: 'BATH_KITCHEN' },
    { code: 'fa-toilet', name: 'Bồn cầu thông minh', cat: 'BATH_KITCHEN' },
    { code: 'fa-soap', name: 'Đồ dùng vệ sinh miễn phí', cat: 'BATH_KITCHEN' },
    { code: 'fa-wind', name: 'Máy sấy tóc', cat: 'BATH_KITCHEN' },
    { code: 'fa-kitchen-set', name: 'Bếp nấu ăn đầy đủ dụng cụ', cat: 'BATH_KITCHEN' },
    { code: 'fa-fire-burner', name: 'Bếp điện / Bếp từ', cat: 'BATH_KITCHEN' },
    { code: 'fa-fire', name: 'Lò nướng / BBQ', cat: 'BATH_KITCHEN' },
    { code: 'fa-mug-hot', name: 'Ấm siêu tốc / Cà phê & Trà', cat: 'BATH_KITCHEN' },
    { code: 'fa-champagne-glasses', name: 'Ly rượu vang', cat: 'BATH_KITCHEN' },
    { code: 'fa-wine-glass', name: 'Quầy Minibar cao cấp', cat: 'BATH_KITCHEN' },
    { code: 'fa-glass-water', name: 'Nước khoáng đóng chai', cat: 'BATH_KITCHEN' },
    { code: 'fa-utensils', name: 'Bữa sáng phục vụ tại phòng', cat: 'BATH_KITCHEN' },
    { code: 'fa-shirt', name: 'Máy giặt / Giặt ủi', cat: 'BATH_KITCHEN' },
    { code: 'fa-water-ladder', name: 'Hồ bơi vô cực', cat: 'LEISURE' },
    { code: 'fa-spa', name: 'Dịch vụ Massage & Spa', cat: 'LEISURE' },
    { code: 'fa-dumbbell', name: 'Phòng tập thể hình Gym', cat: 'LEISURE' },
    { code: 'fa-heart-pulse', name: 'Ghế Massage toàn thân', cat: 'LEISURE' },
    { code: 'fa-bicycle', name: 'Xe đạp dạo phố miễn phí', cat: 'LEISURE' },
    { code: 'fa-person-swimming', name: 'Bãi biển riêng', cat: 'LEISURE' },
    { code: 'fa-tree', name: 'Ban công / Sân vườn', cat: 'LEISURE' },
    { code: 'fa-mountain-sun', name: 'View ngắm núi / Đồi', cat: 'LEISURE' },
    { code: 'fa-water', name: 'View hướng biển / Sông', cat: 'LEISURE' },
    { code: 'fa-city', name: 'View toàn cảnh thành phố', cat: 'LEISURE' },
    { code: 'fa-umbrella-beach', name: 'Ghế tắm nắng', cat: 'LEISURE' },
    { code: 'fa-campground', name: 'Khu cắm trại Glamping', cat: 'LEISURE' },
    { code: 'fa-car', name: 'Bãi đỗ xe ô tô', cat: 'LEISURE' },
    { code: 'fa-motorcycle', name: 'Chỗ gửi xe máy', cat: 'LEISURE' },
    { code: 'fa-elevator', name: 'Thang máy di chuyển', cat: 'LEISURE' },
    { code: 'fa-wheelchair', name: 'Lối đi cho người khuyết tật', cat: 'LEISURE' },
    { code: 'fa-bell-concierge', name: 'Lễ tân 24/7', cat: 'LEISURE' },
    { code: 'fa-paw', name: 'Cho phép mang thú cưng', cat: 'LEISURE' },
    { code: 'fa-briefcase', name: 'Dịch vụ giữ hành lý', cat: 'LEISURE' }
  ];

  @Output() onCloseGuest = new EventEmitter<void>();
  @Output() onSubmitGuest = new EventEmitter<any>();

  @Output() onCloseInvoiceReceipt = new EventEmitter<void>();
  @Output() onPrintInvoice = new EventEmitter<any>();

  @Output() onCloseSignaturePad = new EventEmitter<void>();
  @Output() onSubmitSignature = new EventEmitter<void>();

  @Output() onCloseAmenityManager = new EventEmitter<void>();
  @Output() onCreateAmenity = new EventEmitter<any>();
  @Output() onDeleteAmenity = new EventEmitter<Amenity>();
}
