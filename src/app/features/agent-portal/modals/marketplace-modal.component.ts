import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MarketplaceListing, Room, RoomType, Amenity } from '../../../shared/models/dashboard.models';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-marketplace-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    :host {
      --mm-surface: #0f172a;
      --mm-subtle: #111c32;
      --mm-card: #152038;
      --mm-border: #1e293b;
      --mm-border-strong: #334155;
      --mm-text: #f8fafc;
      --mm-secondary: #cbd5e1;
      --mm-muted: #94a3b8;
      --mm-accent: #6366f1;
      --mm-accent-hover: #4f46e5;
      --mm-accent-soft: rgba(99, 102, 241, 0.14);
      --mm-accent-border: rgba(129, 140, 248, 0.36);
      --mm-danger: #f87171;
      --mm-shadow: 0 28px 64px rgba(0, 0, 0, 0.56);
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
    }

    :host-context(body.theme-light),
    :host-context([data-theme="light"]),
    :host-context(.light-mode) {
      --mm-surface: #ffffff;
      --mm-subtle: #f8fafc;
      --mm-card: #ffffff;
      --mm-border: #e2e8f0;
      --mm-border-strong: #cbd5e1;
      --mm-text: #0f172a;
      --mm-secondary: #334155;
      --mm-muted: #64748b;
      --mm-accent: #4f46e5;
      --mm-accent-hover: #4338ca;
      --mm-accent-soft: #eef2ff;
      --mm-accent-border: #c7d2fe;
      --mm-danger: #dc2626;
      --mm-shadow: 0 24px 60px rgba(15, 23, 42, 0.18);
    }

    input[type=number]::-webkit-outer-spin-button,
    input[type=number]::-webkit-inner-spin-button {
      -webkit-appearance: none;
      margin: 0;
    }
    input[type=number] { -moz-appearance: textfield; }

    .mm-backdrop {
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
      animation: mmFade 0.16s ease both;
    }

    :host-context(body.theme-light) .mm-backdrop,
    :host-context([data-theme="light"]) .mm-backdrop,
    :host-context(.light-mode) .mm-backdrop {
      background: rgba(15, 23, 42, 0.4);
    }

    @keyframes mmFade {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .mm-dialog {
      width: min(880px, 95vw);
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      border-radius: 18px;
      background: var(--mm-surface);
      border: 1px solid var(--mm-border-strong);
      box-shadow: var(--mm-shadow);
      color: var(--mm-text);
      overflow: hidden;
      animation: mmPop 0.2s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    .mm-dialog-sm {
      width: min(460px, 94vw);
    }

    .mm-sec-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 13px;
      padding-bottom: 9px;
      border-bottom: 1px solid var(--mm-border);
    }

    .mm-sec-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .mm-sec-num {
      width: 22px;
      height: 22px;
      border-radius: 6px;
      background: var(--mm-accent-soft);
      color: var(--mm-accent);
      font-size: 0.7rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .mm-sec-title {
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: var(--mm-secondary);
    }

    @keyframes mmPop {
      from { opacity: 0; transform: scale(0.97) translateY(8px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }

    .mm-header {
      padding: 18px 24px;
      border-bottom: 1px solid var(--mm-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-shrink: 0;
    }

    .mm-head-ico {
      width: 40px;
      height: 40px;
      border-radius: 11px;
      background: var(--mm-accent-soft);
      border: 1px solid var(--mm-accent-border);
      color: var(--mm-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
      flex-shrink: 0;
    }

    .mm-title {
      font-size: 1.04rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--mm-text);
      margin: 0;
    }

    .mm-sub {
      font-size: 0.76rem;
      color: var(--mm-muted);
      margin-top: 2px;
    }

    .mm-close {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      border: 1px solid var(--mm-border);
      background: transparent;
      color: var(--mm-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
      transition: background 0.15s ease, color 0.15s ease;
    }

    .mm-close:hover {
      background: var(--mm-subtle);
      color: var(--mm-text);
    }

    .mm-body {
      padding: 20px 24px;
      background: var(--mm-subtle);
      overflow-y: auto;
      flex: 1;
    }

    .mm-card {
      background: var(--mm-card);
      border: 1px solid var(--mm-border);
      border-radius: 14px;
      padding: 16px 18px;
    }

    .mm-label {
      display: block;
      font-size: 0.76rem;
      font-weight: 600;
      color: var(--mm-secondary);
      margin-bottom: 5px;
    }

    .mm-req { color: var(--mm-danger); }

    .mm-input-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .mm-input,
    .mm-select {
      width: 100%;
      height: 40px;
      padding: 0 12px;
      border-radius: 9px;
      border: 1px solid var(--mm-border-strong);
      background: var(--mm-surface);
      color: var(--mm-text);
      font-size: 0.83rem;
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .mm-input::placeholder {
      color: var(--mm-muted);
      opacity: 0.75;
    }

    .mm-input:focus,
    .mm-select:focus {
      border-color: var(--mm-accent);
      box-shadow: 0 0 0 3px var(--mm-accent-soft);
    }

    .mm-unit {
      position: absolute;
      right: 12px;
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--mm-muted);
      pointer-events: none;
    }

    .mm-pill {
      display: inline-flex;
      align-items: center;
      padding: 2px 9px;
      border-radius: 999px;
      font-size: 0.7rem;
      font-weight: 600;
      background: var(--mm-subtle);
      border: 1px solid var(--mm-border-strong);
      color: var(--mm-muted);
    }

    .mm-ledger {
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid var(--mm-border);
      display: flex;
      flex-direction: column;
      gap: 7px;
      font-size: 0.8rem;
    }

    .mm-ledger-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      color: var(--mm-muted);
    }

    .mm-ledger-val {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-weight: 600;
      color: var(--mm-text);
    }

    .mm-net-box {
      margin-top: 6px;
      padding: 12px 14px;
      border-radius: 11px;
      background: var(--mm-accent-soft);
      border: 1px solid var(--mm-accent-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .mm-net-val {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 1.08rem;
      font-weight: 800;
      color: var(--mm-accent);
    }

    .mm-switch-box {
      display: flex;
      align-items: center;
      gap: 10px;
      height: 40px;
      padding: 0 12px;
      border-radius: 9px;
      border: 1px solid var(--mm-border);
      background: var(--mm-subtle);
      cursor: pointer;
    }

    .form-switch .form-check-input {
      width: 2.5em;
      height: 1.35em;
      cursor: pointer;
      background-color: var(--mm-border-strong) !important;
      border: 1px solid var(--mm-border-strong) !important;
      background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='-4 -4 8 8'%3e%3ccircle r='3' fill='%23ffffff'/%3e%3c/svg%3e") !important;
      background-position: left center;
      transition: all 0.2s ease;
    }
    .form-switch .form-check-input:checked {
      background-color: var(--mm-accent) !important;
      border-color: var(--mm-accent) !important;
      background-position: right center;
    }

    .mm-footer {
      padding: 14px 24px;
      background: var(--mm-surface);
      border-top: 1px solid var(--mm-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-shrink: 0;
    }

    .mm-btn {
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

    .mm-btn-primary {
      background: var(--mm-accent);
      border-color: var(--mm-accent);
      color: #ffffff;
    }
    .mm-btn-primary:hover:not(:disabled) {
      background: var(--mm-accent-hover);
      border-color: var(--mm-accent-hover);
    }
    .mm-btn-primary:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .mm-btn-ghost {
      background: transparent;
      border-color: var(--mm-border);
      color: var(--mm-muted);
    }
    .mm-btn-ghost:hover {
      background: var(--mm-subtle);
      color: var(--mm-text);
    }
  `],
  template: `
  <!-- 1. POST / EDIT OTA LISTING MODAL -->
  <div class="mm-backdrop" *ngIf="isPostOpen" (click)="onClosePost.emit()">
    <div class="mm-dialog" (click)="$event.stopPropagation()">

      <div class="mm-header">
        <div class="d-flex align-items-center gap-3 min-w-0">
          <span class="mm-head-ico">
            <i class="fas" [ngClass]="postForm?.id ? 'fa-pen-to-square' : 'fa-cloud-arrow-up'"></i>
          </span>
          <div class="min-w-0">
            <h5 class="mm-title">
              {{ postForm?.id ? 'Chỉnh sửa hạng phòng trên sàn OTA' : 'Đăng bán hạng phòng lên sàn SmartStay OTA' }}
            </h5>
            <div class="mm-sub">Tự động kế thừa hình ảnh, tiện ích và diện tích từ Hạng phòng Master.</div>
          </div>
        </div>
        <button type="button" class="mm-close" (click)="onClosePost.emit()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>

      <div class="mm-body" style="padding: 18px 24px;">
        <form id="otaPostForm" (ngSubmit)="submitForm()">
          <div class="row g-3 align-items-stretch">
            <!-- LEFT COLUMN: ROOM TYPE, TITLE & POLICIES -->
            <div class="col-12 col-lg-7">
              <div class="mm-card h-100 d-flex flex-column justify-content-between">
                <div>
                  <div class="mm-sec-head">
                    <div class="mm-sec-left">
                      <span class="mm-sec-num">01</span>
                      <span class="mm-sec-title">Thông tin hạng phòng &amp; chính sách bán</span>
                    </div>
                  </div>

                  <div class="row g-3">
                    <div class="col-12">
                      <label class="mm-label">Chọn hạng phòng đăng sàn <span class="mm-req">*</span></label>
                      <select class="mm-select" style="font-weight: 600;"
                        [(ngModel)]="postForm.roomTypeId" name="roomTypeId"
                        (ngModelChange)="onRoomTypeSelected()" required>
                        <option value="" disabled>-- Chọn hạng phòng master --</option>
                        <option *ngFor="let rt of roomTypesMaster" [value]="rt.id">
                          {{ rt.name }} (Giá gốc: {{ (rt.basePrice || 0) | number }}đ · {{ rt.vatInclusive !== false ? 'Đã gồm VAT' : 'Chưa gồm VAT' }})
                        </option>
                      </select>
                    </div>

                    <div class="col-12">
                      <label class="mm-label">Tiêu đề nổi bật trên sàn <span class="mm-req">*</span></label>
                      <input type="text" class="mm-input"
                        [(ngModel)]="postForm.highlightTitle" name="highlightTitle"
                        placeholder="VD: Phòng King View Biển Ban Công Riêng" required>
                    </div>

                    <div class="col-12 col-sm-6">
                      <label class="mm-label">Chính sách hủy phòng</label>
                      <select class="mm-select" [(ngModel)]="postForm.cancellationPolicy" name="cancellationPolicy">
                        <option value="FREE_24H">Miễn phí hủy trước 24H</option>
                        <option value="NON_REFUNDABLE">Không hoàn tiền</option>
                        <option value="FLEXIBLE">Linh hoạt</option>
                      </select>
                    </div>

                    <div class="col-12 col-sm-6">
                      <label class="mm-label">Đặt phòng tức thì</label>
                      <label class="mm-switch-box" for="instantBookingSwitch">
                        <div class="form-check form-switch m-0 p-0 d-flex align-items-center">
                          <input class="form-check-input m-0" type="checkbox" [(ngModel)]="postForm.instantBooking" name="instantBooking" id="instantBookingSwitch">
                        </div>
                        <span style="font-size: 0.78rem; font-weight: 600; color: var(--mm-text);">Bật Instant Booking</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div class="mt-3 pt-2" style="border-top: 1px solid var(--mm-border); font-size: 0.73rem; color: var(--mm-muted);">
                  <i class="fas fa-circle-info me-1" style="color: var(--mm-accent);"></i>
                  Ảnh đại diện, thư viện ảnh, video và danh sách tiện ích sẽ tự động đồng bộ từ Hạng phòng Master.
                </div>
              </div>
            </div>

            <!-- RIGHT COLUMN: PRICING, VAT & NET EARNING -->
            <div class="col-12 col-lg-5">
              <div class="mm-card h-100 d-flex flex-column justify-content-between">
                <div>
                  <div class="mm-sec-head">
                    <div class="mm-sec-left">
                      <span class="mm-sec-num">02</span>
                      <span class="mm-sec-title">Giá bán &amp; thực nhận</span>
                    </div>
                    <span class="mm-pill">HH {{ commissionRate || 10 }}% · VAT {{ vatRate || 10 }}%</span>
                  </div>

                  <div class="row g-2">
                    <div class="col-12">
                      <label class="mm-label">Giá bán trên sàn / đêm <span class="mm-req">*</span></label>
                      <div class="mm-input-wrap">
                        <input type="text" class="mm-input font-monospace text-end" style="padding-right: 40px; font-weight: 700;"
                          [value]="getFormattedPostPrice()" (input)="onPostPriceInput($event)" name="otaPrice" required>
                        <span class="mm-unit">đ</span>
                      </div>
                    </div>

                    <div class="col-12">
                      <label class="mm-label">Chính sách thuế VAT ({{ vatRate || 10 }}%)</label>
                      <label class="mm-switch-box" for="vatSwitchPost">
                        <div class="form-check form-switch m-0 p-0 d-flex align-items-center">
                          <input class="form-check-input m-0" type="checkbox" [(ngModel)]="postForm.vatInclusive" name="vatInclusive" id="vatSwitchPost">
                        </div>
                        <span style="font-size: 0.78rem; font-weight: 600; color: var(--mm-text);">
                          {{ postForm.vatInclusive !== false ? 'Đã gồm VAT' : 'Cộng thêm +' + (vatRate || 10) + '% VAT' }}
                        </span>
                      </label>
                    </div>
                  </div>

                  <div class="mm-ledger">
                    <div class="mm-ledger-row">
                      <span>Khách trả trên sàn</span>
                      <span class="mm-ledger-val">{{ getPostCustomerPayAmount() | number }}đ</span>
                    </div>
                    <div class="mm-ledger-row">
                      <span>Thuế VAT ({{ vatRate || 10 }}%)</span>
                      <span class="mm-ledger-val" style="font-weight: 500; color: var(--mm-muted);">
                        {{ postForm.vatInclusive !== false ? 'Đã gồm (' + (getPostVatAmount() | number) + 'đ)' : '+' + (getPostVatAmount() | number) + 'đ' }}
                      </span>
                    </div>
                    <div class="mm-ledger-row">
                      <span>Hoa hồng sàn ({{ commissionRate || 10 }}%)</span>
                      <span class="mm-ledger-val" style="color: var(--mm-muted);">-{{ getPostCommissionAmount() | number }}đ</span>
                    </div>
                  </div>
                </div>

                <div class="mm-net-box mt-3">
                  <div>
                    <div style="font-size: 0.78rem; font-weight: 700; color: var(--mm-text);">Thực nhận về ví</div>
                    <div style="font-size: 0.69rem; color: var(--mm-muted);">Sau thuế VAT &amp; phí sàn</div>
                  </div>
                  <span class="mm-net-val">{{ getPostHostNetEarning() | number }}đ</span>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>

      <div class="mm-footer">
        <span style="font-size: 0.74rem; color: var(--mm-muted);">Hiển thị ngay trên sàn tìm kiếm SmartStay</span>
        <div class="d-flex align-items-center gap-2">
          <button type="button" class="mm-btn mm-btn-ghost" (click)="onClosePost.emit()">Hủy</button>
          <button type="submit" form="otaPostForm" class="mm-btn mm-btn-primary"
                  [disabled]="!postForm.roomTypeId || !postForm.highlightTitle || !postForm.otaPrice">
            <i class="fas" [ngClass]="postForm?.id ? 'fa-check' : 'fa-cloud-arrow-up'"></i>
            <span>{{ postForm?.id ? 'Lưu thay đổi' : 'Xuất bản lên sàn' }}</span>
          </button>
        </div>
      </div>

    </div>
  </div>

  <!-- 2. EDIT OTA PRICE MODAL -->
  <div class="mm-backdrop" *ngIf="isEditPriceOpen" (click)="onCloseEditPrice.emit()">
    <div class="mm-dialog mm-dialog-sm" (click)="$event.stopPropagation()">

      <div class="mm-header">
        <div class="d-flex align-items-center gap-3 min-w-0">
          <span class="mm-head-ico"><i class="fas fa-tags"></i></span>
          <div class="min-w-0">
            <h5 class="mm-title">Chỉnh giá nhanh trên sàn</h5>
            <div class="mm-sub text-truncate">{{ listing?.title }}</div>
          </div>
        </div>
        <button type="button" class="mm-close" (click)="onCloseEditPrice.emit()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>

      <div class="mm-body">
        <form id="otaEditPriceForm" (ngSubmit)="submitEditForm()">
          <div class="mm-card">
            <label class="mm-label">Giá bán niêm yết sàn (VNĐ / đêm) <span class="mm-req">*</span></label>
            <div class="mm-input-wrap">
              <input type="text" class="mm-input font-monospace text-end" style="padding-right: 36px; font-weight: 700;"
                [value]="getFormattedEditPrice()" (input)="onEditPriceInput($event)" name="otaPrice" required>
              <span class="mm-unit">đ</span>
            </div>

            <div class="mm-ledger">
              <div class="mm-ledger-row">
                <span>Thuế VAT ({{ vatRate || 10 }}%)</span>
                <span class="mm-ledger-val" style="font-weight: 500; color: var(--mm-muted);">
                  {{ form.vatInclusive !== false ? 'Trích -' + (getEditVatAmount() | number) + 'đ' : 'Khách trả +' + (getEditVatAmount() | number) + 'đ' }}
                </span>
              </div>
              <div class="mm-ledger-row">
                <span>Phí hoa hồng sàn ({{ form.commissionRatePercent || commissionRate || 10 }}%)</span>
                <span class="mm-ledger-val" style="color: var(--mm-muted);">-{{ getEditCommissionAmount() | number }}đ</span>
              </div>
              <div class="mm-net-box">
                <span style="font-size: 0.78rem; font-weight: 700; color: var(--mm-text);">Thực nhận về ví</span>
                <span class="mm-net-val">{{ getEditHostNetEarning() | number }}đ</span>
              </div>
            </div>
          </div>
        </form>
      </div>

      <div class="mm-footer">
        <span></span>
        <div class="d-flex align-items-center gap-2">
          <button type="button" class="mm-btn mm-btn-ghost" (click)="onCloseEditPrice.emit()">Hủy</button>
          <button type="submit" form="otaEditPriceForm" class="mm-btn mm-btn-primary">
            <i class="fas fa-check"></i>
            <span>Lưu cập nhật</span>
          </button>
        </div>
      </div>

    </div>
  </div>
  `
})
export class MarketplaceModalComponent {
  private http = inject(HttpClient);
  private toastService = inject(ToastService);

  @Input() isEditPriceOpen = false;
  @Input() isPostOpen = false;
  @Input() listing: MarketplaceListing | null = null;
  @Input() form: any = {};
  @Input() postForm: any = {};
  @Input() commissionRate: number = 10;
  @Input() vatRate: number = 10;
  @Input() availableRooms: Room[] = [];
  @Input() roomTypesMaster: RoomType[] = [];
  @Input() customAmenities: Amenity[] = [];

  @Output() onCloseEditPrice = new EventEmitter<void>();
  @Output() onSubmitEditPrice = new EventEmitter<any>();
  @Output() onClosePost = new EventEmitter<void>();
  @Output() onSubmitPost = new EventEmitter<any>();

  getFormattedPostPrice(): string {
    if (!this.postForm.otaPrice) return '';
    return this.postForm.otaPrice.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  onPostPriceInput(event: any): void {
    const rawValue = event.target.value.replace(/[^0-9]/g, '');
    if (!rawValue) {
      this.postForm.otaPrice = null;
      event.target.value = '';
      return;
    }
    this.postForm.otaPrice = parseInt(rawValue, 10);
    event.target.value = this.postForm.otaPrice.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  getFormattedEditPrice(): string {
    if (!this.form.otaPrice) return '';
    return this.form.otaPrice.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  onEditPriceInput(event: any): void {
    const rawValue = event.target.value.replace(/[^0-9]/g, '');
    if (!rawValue) {
      this.form.otaPrice = null;
      event.target.value = '';
      return;
    }
    this.form.otaPrice = parseInt(rawValue, 10);
    event.target.value = this.form.otaPrice.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  getPostVatAmount(): number {
    const p = Number(this.postForm.otaPrice) || 0;
    const vRate = Number(this.vatRate) || 8;
    if (vRate <= 0 || p <= 0) return 0;
    return this.postForm.vatInclusive !== false
      ? Math.round((p * vRate) / (100 + vRate))
      : Math.round((p * vRate) / 100);
  }

  getPostCommissionAmount(): number {
    const p = Number(this.postForm.otaPrice) || 0;
    const cRate = Number(this.commissionRate) || 10;
    return Math.round(p * (cRate / 100));
  }

  getPostCustomerPayAmount(): number {
    const p = Number(this.postForm.otaPrice) || 0;
    return this.postForm.vatInclusive !== false ? p : p + this.getPostVatAmount();
  }

  getPostHostNetEarning(): number {
    const p = Number(this.postForm.otaPrice) || 0;
    const comm = this.getPostCommissionAmount();
    const vat = this.getPostVatAmount();
    if (this.postForm.vatInclusive !== false) {
      return Math.max(0, p - comm - vat);
    }
    return Math.max(0, p - comm);
  }

  getEditVatAmount(): number {
    const p = Number(this.form.otaPrice) || 0;
    const vRate = Number(this.vatRate) || 8;
    if (vRate <= 0 || p <= 0) return 0;
    return this.form.vatInclusive !== false
      ? Math.round((p * vRate) / (100 + vRate))
      : Math.round((p * vRate) / 100);
  }

  getEditCommissionAmount(): number {
    const p = Number(this.form.otaPrice) || 0;
    const cRate = Number(this.form.commissionRatePercent || this.commissionRate) || 10;
    return Math.round(p * (cRate / 100));
  }

  getEditHostNetEarning(): number {
    const p = Number(this.form.otaPrice) || 0;
    const comm = this.getEditCommissionAmount();
    const vat = this.getEditVatAmount();
    if (this.form.vatInclusive !== false) {
      return Math.max(0, p - comm - vat);
    }
    return Math.max(0, p - comm);
  }

  onRoomTypeSelected(): void {
    const rt = this.roomTypesMaster.find(r => r.id == this.postForm.roomTypeId);
    if (rt) {
      this.postForm.highlightTitle = `Cho thuê ${rt.name} siêu đẹp`;
      this.postForm.otaPrice = rt.basePrice || 500000;
      this.postForm.commissionRatePercent = this.commissionRate || 10;
      this.postForm.vatRate = this.vatRate || 10;
      this.postForm.vatInclusive = rt.vatInclusive !== false;
      this.postForm.discountPercent = 0;
      this.postForm.cancellationPolicy = 'FREE_24H';
      this.postForm.instantBooking = true;
      this.postForm.propertyId = rt.propertyId;
      this.postForm.imageUrl = rt.imageUrl || '';
      this.postForm.galleryImages = rt.galleryImages || '';
      this.postForm.videoUrl = rt.videoUrl || '';
      this.postForm.amenities = rt.amenities || '';
    }
  }

  submitForm(): void {
    const payload = {
      ...this.postForm,
      commissionRatePercent: this.commissionRate || 10,
      vatRate: this.vatRate || 10,
      vatInclusive: this.postForm.vatInclusive !== false,
      discountPercent: 0,
      finalOnlinePrice: this.postForm.otaPrice,
      title: this.postForm.highlightTitle || this.postForm.title
    };
    this.onSubmitPost.emit(payload);
  }

  submitEditForm(): void {
    const payload = {
      ...this.form,
      vatRate: this.vatRate || 10,
      finalOnlinePrice: this.form.otaPrice
    };
    this.onSubmitEditPrice.emit(payload);
  }
}
