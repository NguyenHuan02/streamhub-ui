import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ServiceItem } from '../../../shared/models/dashboard.models';

@Component({
  selector: 'app-service-item-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    :host {
      --sim-surface: #0f172a;
      --sim-subtle: #111c32;
      --sim-card: #152038;
      --sim-hover: #1e293b;
      --sim-border: #1e293b;
      --sim-border-strong: #334155;
      --sim-text: #f8fafc;
      --sim-secondary: #cbd5e1;
      --sim-muted: #94a3b8;
      --sim-accent: #6366f1;
      --sim-accent-hover: #4f46e5;
      --sim-accent-soft: rgba(99, 102, 241, 0.14);
      --sim-accent-border: rgba(129, 140, 248, 0.36);
      --sim-danger: #f87171;
      --sim-shadow: 0 28px 64px rgba(0, 0, 0, 0.56);
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
    }

    :host-context(body.theme-light),
    :host-context([data-theme="light"]),
    :host-context(.light-mode) {
      --sim-surface: #ffffff;
      --sim-subtle: #f8fafc;
      --sim-card: #ffffff;
      --sim-hover: #f1f5f9;
      --sim-border: #e2e8f0;
      --sim-border-strong: #cbd5e1;
      --sim-text: #0f172a;
      --sim-secondary: #334155;
      --sim-muted: #64748b;
      --sim-accent: #4f46e5;
      --sim-accent-hover: #4338ca;
      --sim-accent-soft: #eef2ff;
      --sim-accent-border: #c7d2fe;
      --sim-danger: #dc2626;
      --sim-shadow: 0 24px 60px rgba(15, 23, 42, 0.18);
    }

    .sim-backdrop {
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
      animation: simFade 0.16s ease both;
    }

    :host-context(body.theme-light) .sim-backdrop,
    :host-context([data-theme="light"]) .sim-backdrop,
    :host-context(.light-mode) .sim-backdrop {
      background: rgba(15, 23, 42, 0.4);
    }

    @keyframes simFade {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .sim-dialog {
      width: min(560px, 94vw);
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      border-radius: 18px;
      background: var(--sim-surface);
      border: 1px solid var(--sim-border-strong);
      box-shadow: var(--sim-shadow);
      color: var(--sim-text);
      overflow: hidden;
      animation: simPop 0.2s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    .sim-dialog-order {
      width: min(620px, 94vw);
    }

    @keyframes simPop {
      from { opacity: 0; transform: scale(0.97) translateY(8px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }

    /* Header */
    .sim-header {
      padding: 18px 24px;
      border-bottom: 1px solid var(--sim-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-shrink: 0;
    }

    .sim-head-ico {
      width: 40px;
      height: 40px;
      border-radius: 11px;
      background: var(--sim-accent-soft);
      border: 1px solid var(--sim-accent-border);
      color: var(--sim-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
      flex-shrink: 0;
    }

    .sim-title {
      font-size: 1.04rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--sim-text);
      margin: 0;
    }

    .sim-sub {
      font-size: 0.76rem;
      color: var(--sim-muted);
      margin-top: 2px;
    }

    .sim-close {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      border: 1px solid var(--sim-border);
      background: transparent;
      color: var(--sim-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
      transition: background 0.15s ease, color 0.15s ease;
    }

    .sim-close:hover {
      background: var(--sim-subtle);
      color: var(--sim-text);
    }

    /* Body */
    .sim-body {
      padding: 20px 24px;
      background: var(--sim-subtle);
      overflow-y: auto;
      flex: 1;
    }

    .sim-card {
      background: var(--sim-card);
      border: 1px solid var(--sim-border);
      border-radius: 14px;
      padding: 18px;
    }

    .sim-label {
      display: block;
      font-size: 0.76rem;
      font-weight: 600;
      color: var(--sim-secondary);
      margin-bottom: 5px;
    }

    .sim-req {
      color: var(--sim-danger);
    }

    .sim-input-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .sim-input,
    .sim-select,
    .sim-textarea {
      width: 100%;
      padding: 0 12px;
      border-radius: 9px;
      border: 1px solid var(--sim-border-strong);
      background: var(--sim-surface);
      color: var(--sim-text);
      font-size: 0.83rem;
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .sim-input,
    .sim-select {
      height: 40px;
    }

    .sim-textarea {
      padding: 10px 12px;
      resize: vertical;
    }

    .sim-input::placeholder,
    .sim-textarea::placeholder {
      color: var(--sim-muted);
      opacity: 0.75;
    }

    .sim-input:focus,
    .sim-select:focus,
    .sim-textarea:focus {
      border-color: var(--sim-accent);
      box-shadow: 0 0 0 3px var(--sim-accent-soft);
    }

    .sim-unit {
      position: absolute;
      right: 12px;
      font-size: 0.76rem;
      font-weight: 600;
      color: var(--sim-muted);
      pointer-events: none;
    }

    /* Icon Picker */
    .sim-icon-trigger {
      width: 100%;
      height: 40px;
      padding: 0 10px;
      border-radius: 9px;
      border: 1px solid var(--sim-border-strong);
      background: var(--sim-surface);
      color: var(--sim-text);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      cursor: pointer;
      transition: border-color 0.15s ease;
    }

    .sim-icon-trigger:hover {
      border-color: var(--sim-accent);
    }

    .sim-icon-preview {
      width: 26px;
      height: 26px;
      border-radius: 7px;
      background: var(--sim-accent-soft);
      color: var(--sim-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.8rem;
      flex-shrink: 0;
    }

    .sim-icon-popover {
      margin-top: 8px;
      padding: 12px;
      border-radius: 12px;
      background: var(--sim-surface);
      border: 1px solid var(--sim-border-strong);
      box-shadow: var(--sim-shadow);
    }

    .sim-icon-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(36px, 1fr));
      gap: 6px;
      max-height: 152px;
      overflow-y: auto;
    }

    .sim-icon-cell {
      height: 36px;
      border-radius: 8px;
      border: 1px solid var(--sim-border);
      background: var(--sim-subtle);
      color: var(--sim-secondary);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.88rem;
      cursor: pointer;
      transition: all 0.14s ease;
    }

    .sim-icon-cell:hover {
      border-color: var(--sim-accent);
      color: var(--sim-accent);
      background: var(--sim-accent-soft);
    }

    .sim-icon-cell.active {
      background: var(--sim-accent);
      border-color: var(--sim-accent);
      color: #ffffff;
    }

    /* Order Modal Item Rows */
    .sim-order-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 300px;
      overflow-y: auto;
    }

    .sim-order-row {
      padding: 10px 12px;
      border-radius: 11px;
      border: 1px solid var(--sim-border);
      background: var(--sim-card);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      transition: border-color 0.15s ease, background 0.15s ease;
    }

    .sim-order-row.has-qty {
      border-color: var(--sim-accent-border);
      background: var(--sim-accent-soft);
    }

    .sim-order-ico {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      background: var(--sim-subtle);
      border: 1px solid var(--sim-border);
      color: var(--sim-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
      flex-shrink: 0;
    }

    .sim-order-row.has-qty .sim-order-ico {
      background: var(--sim-accent);
      border-color: var(--sim-accent);
      color: #ffffff;
    }

    .sim-stepper {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }

    .sim-step-btn {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      border: 1px solid var(--sim-border-strong);
      background: var(--sim-surface);
      color: var(--sim-text);
      font-size: 0.84rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.14s ease;
    }

    .sim-step-btn:hover {
      border-color: var(--sim-accent);
      color: var(--sim-accent);
      background: var(--sim-accent-soft);
    }

    .sim-step-qty {
      min-width: 24px;
      text-align: center;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.85rem;
      font-weight: 700;
      color: var(--sim-text);
    }

    .sim-empty {
      padding: 28px 16px;
      text-align: center;
      border-radius: 12px;
      border: 1px dashed var(--sim-border-strong);
      background: var(--sim-card);
      color: var(--sim-muted);
      font-size: 0.8rem;
    }

    .sim-pill {
      display: inline-flex;
      align-items: center;
      padding: 2px 9px;
      border-radius: 999px;
      font-size: 0.7rem;
      font-weight: 600;
      background: var(--sim-accent-soft);
      border: 1px solid var(--sim-accent-border);
      color: var(--sim-accent);
    }

    /* Footer & Buttons */
    .sim-footer {
      padding: 14px 24px;
      background: var(--sim-surface);
      border-top: 1px solid var(--sim-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      flex-shrink: 0;
    }

    .sim-btn {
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

    .sim-btn-primary {
      background: var(--sim-accent);
      border-color: var(--sim-accent);
      color: #ffffff;
    }
    .sim-btn-primary:hover:not(:disabled) {
      background: var(--sim-accent-hover);
      border-color: var(--sim-accent-hover);
    }
    .sim-btn-primary:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .sim-btn-ghost {
      background: transparent;
      border-color: var(--sim-border);
      color: var(--sim-muted);
    }
    .sim-btn-ghost:hover {
      background: var(--sim-subtle);
      color: var(--sim-text);
    }
  `],
  template: `
  <!-- 1. THÊM / CHỈNH SỬA MÓN / DỊCH VỤ MỚI -->
  <div class="sim-backdrop" *ngIf="isOpen" (click)="onClose.emit()">
    <div class="sim-dialog" (click)="$event.stopPropagation()">

      <div class="sim-header">
        <div class="d-flex align-items-center gap-3 min-w-0">
          <span class="sim-head-ico"><i class="fas fa-concierge-bell"></i></span>
          <div class="min-w-0">
            <h5 class="sim-title">{{ isEdit ? 'Chỉnh sửa dịch vụ / Menu' : 'Thêm món / Dịch vụ mới' }}</h5>
            <div class="sim-sub">Thiết lập tên sản phẩm, đơn giá và phân loại cho menu Minibar &amp; dịch vụ phòng.</div>
          </div>
        </div>
        <button type="button" class="sim-close" (click)="onClose.emit()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>

      <div class="sim-body">
        <form id="serviceItemForm" (ngSubmit)="onSubmit.emit(form)">
          <div class="sim-card">
            <div class="row g-3">
              <div class="col-12">
                <label class="sim-label">Tên món / Dịch vụ <span class="sim-req">*</span></label>
                <input type="text" class="sim-input" [(ngModel)]="form.name" name="name" placeholder="VD: Bia Tiger lon 330ml, Giặt ủi 1kg..." required>
              </div>

              <div class="col-6">
                <label class="sim-label">Danh mục <span class="sim-req">*</span></label>
                <select class="sim-select" [(ngModel)]="form.category" name="category" required>
                  <option value="DRINK">Đồ uống (Drink)</option>
                  <option value="FOOD">Đồ ăn (Food)</option>
                  <option value="LAUNDRY">Giặt ủi (Laundry)</option>
                  <option value="VEHICLE">Thuê xe (Vehicle)</option>
                  <option value="OTHER">Dịch vụ khác</option>
                </select>
              </div>

              <div class="col-6">
                <label class="sim-label">Đơn vị tính <span class="sim-req">*</span></label>
                <input type="text" class="sim-input" [(ngModel)]="form.unit" name="unit" placeholder="Lon / Chai / Kg / Ngày" required>
              </div>

              <div class="col-6">
                <label class="sim-label">Đơn giá bán <span class="sim-req">*</span></label>
                <div class="sim-input-wrap">
                  <input type="number" class="sim-input font-monospace" style="padding-right: 36px; font-weight: 600;" [(ngModel)]="form.price" name="price" placeholder="25000" required>
                  <span class="sim-unit">đ</span>
                </div>
              </div>

              <div class="col-6">
                <label class="sim-label">Biểu tượng (Icon)</label>
                <button
                  type="button"
                  class="sim-icon-trigger"
                  (click)="isIconPickerOpen = !isIconPickerOpen"
                  title="Bấm để chọn biểu tượng"
                >
                  <span class="d-flex align-items-center gap-2 min-w-0">
                    <span class="sim-icon-preview">
                      <i class="fas {{ form.icon || 'fa-concierge-bell' }}"></i>
                    </span>
                    <span class="text-truncate" style="font-size: 0.78rem; font-weight: 500;">{{ getSelectedIconName(form.icon) }}</span>
                  </span>
                  <i class="fas" [ngClass]="isIconPickerOpen ? 'fa-chevron-up' : 'fa-chevron-down'" style="font-size: 0.7rem; color: var(--sim-muted);"></i>
                </button>
              </div>

              <!-- Collapsible Icon Grid -->
              <div class="col-12" *ngIf="isIconPickerOpen">
                <div class="sim-icon-popover">
                  <div class="d-flex align-items-center justify-content-between mb-2">
                    <span style="font-size: 0.74rem; font-weight: 600; color: var(--sim-secondary);">Chọn biểu tượng món</span>
                    <button type="button" style="background: none; border: none; color: var(--sim-muted); font-size: 0.74rem; cursor: pointer;" (click)="isIconPickerOpen = false">Đóng</button>
                  </div>
                  <div class="sim-icon-grid">
                    <button
                      type="button"
                      *ngFor="let ic of availableServiceIcons"
                      class="sim-icon-cell"
                      [class.active]="form.icon === ic.code"
                      (click)="selectIcon(ic.code)"
                      [title]="ic.name"
                    >
                      <i class="fas {{ ic.code }}"></i>
                    </button>
                  </div>
                </div>
              </div>

              <div class="col-12">
                <label class="sim-label">Mô tả ngắn</label>
                <textarea class="sim-textarea" [(ngModel)]="form.description" name="description" rows="2" placeholder="Ghi chú thêm về thành phần, quy cách..."></textarea>
              </div>
            </div>
          </div>
        </form>
      </div>

      <div class="sim-footer">
        <span style="font-size: 0.74rem; color: var(--sim-muted);">Các mục <span class="sim-req">*</span> là bắt buộc</span>
        <div class="d-flex align-items-center gap-2">
          <button type="button" class="sim-btn sim-btn-ghost" (click)="onClose.emit()">Hủy</button>
          <button type="submit" form="serviceItemForm" class="sim-btn sim-btn-primary">
            <i class="fas fa-check"></i>
            <span>Lưu thông tin</span>
          </button>
        </div>
      </div>

    </div>
  </div>

  <!-- 2. GỌI DỊCH VỤ / MINIBAR VÀO PHÒNG -->
  <div class="sim-backdrop" *ngIf="isOrderOpen" (click)="onCloseOrder.emit()">
    <div class="sim-dialog sim-dialog-order" (click)="$event.stopPropagation()">

      <div class="sim-header">
        <div class="d-flex align-items-center gap-3 min-w-0">
          <span class="sim-head-ico"><i class="fas fa-cart-plus"></i></span>
          <div class="min-w-0">
            <h5 class="sim-title">Gọi dịch vụ / Minibar vào phòng</h5>
            <div class="sim-sub">Chọn phòng đang lưu trú và số lượng món để tự động cộng vào hóa đơn trả phòng.</div>
          </div>
        </div>
        <button type="button" class="sim-close" (click)="onCloseOrder.emit()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>

      <div class="sim-body">
        <!-- Room Select -->
        <div class="sim-card mb-3">
          <label class="sim-label">Chọn phòng gọi món <span class="sim-req">*</span></label>
          <select class="sim-select font-monospace" style="font-weight: 600;" [(ngModel)]="selectedRoomNumberForOrder" (ngModelChange)="onRoomSelectedForOrder($event)">
            <option value="" disabled>-- Chọn phòng --</option>
            <option *ngFor="let r of activeRooms" [value]="r.roomNumber">
              Phòng {{ r.roomNumber }} — {{ r.roomType }} ({{ r.guestName ? ('Khách: ' + r.guestName) : (r.status === 'OCCUPIED' ? 'Đang ở' : r.status) }})
            </option>
          </select>
        </div>

        <!-- Menu Selection -->
        <div>
          <div class="d-flex align-items-center justify-content-between mb-2">
            <span class="sim-label mb-0">Danh sách menu Minibar &amp; dịch vụ</span>
            <span class="sim-pill" *ngIf="getSelectedItemsCount() > 0">{{ getSelectedItemsCount() }} món đã chọn</span>
          </div>

          <div *ngIf="catalog.length === 0" class="sim-empty">
            Chưa có món nào trong menu. Vui lòng thêm món trước khi gọi dịch vụ.
          </div>

          <div *ngIf="catalog.length > 0" class="sim-order-list">
            <div *ngFor="let item of catalog" class="sim-order-row" [class.has-qty]="getOrderItemQuantity(item) > 0">
              <div class="d-flex align-items-center gap-3 min-w-0">
                <span class="sim-order-ico">
                  <i class="fas {{ item.icon }}"></i>
                </span>
                <div class="min-w-0">
                  <div class="text-truncate" style="font-size: 0.84rem; font-weight: 600; color: var(--sim-text);">{{ item.name }}</div>
                  <div class="font-monospace" style="font-size: 0.74rem; color: var(--sim-muted);">{{ item.price | number }}đ / {{ item.unit }}</div>
                </div>
              </div>

              <div class="sim-stepper">
                <button type="button" class="sim-step-btn" (click)="adjustOrderItemQuantity(item, -1)">−</button>
                <span class="sim-step-qty">{{ getOrderItemQuantity(item) }}</span>
                <button type="button" class="sim-step-btn" (click)="adjustOrderItemQuantity(item, 1)">+</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="sim-footer">
        <div>
          <div style="font-size: 0.7rem; color: var(--sim-muted); text-transform: uppercase; letter-spacing: 0.04em; font-weight: 600;">Tạm tính</div>
          <div class="font-monospace" style="font-size: 1.05rem; font-weight: 700; color: var(--sim-accent);">{{ calculateOrderTotal() | number }}đ</div>
        </div>

        <div class="d-flex align-items-center gap-2">
          <button type="button" class="sim-btn sim-btn-ghost" (click)="onCloseOrder.emit()">Hủy</button>
          <button type="button" class="sim-btn sim-btn-primary" [disabled]="!selectedRoomNumberForOrder || calculateOrderTotal() === 0" (click)="submitOrder()">
            <i class="fas fa-check"></i>
            <span>Xác nhận thêm vào bill</span>
          </button>
        </div>
      </div>

    </div>
  </div>
  `
})
export class ServiceItemModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() isEdit = false;
  @Input() form: any = {};
  @Input() isOrderOpen = false;
  @Input() catalog: ServiceItem[] = [];
  @Input() activeRooms: any[] = [];

  @Output() onClose = new EventEmitter<void>();
  @Output() onSubmit = new EventEmitter<any>();
  @Output() onCloseOrder = new EventEmitter<void>();
  @Output() onSubmitOrder = new EventEmitter<any>();

  selectedRoomNumberForOrder = '';
  selectedOrderItems: Record<number, number> = {};

  isIconPickerOpen = false;

  availableServiceIcons = [
    { code: 'fa-wine-bottle', name: 'Rượu vang / Rượu mạnh' },
    { code: 'fa-beer-mug-empty', name: 'Bia tươi / Bia lon' },
    { code: 'fa-bottle-water', name: 'Nước suối / Nước khoáng' },
    { code: 'fa-mug-hot', name: 'Cà phê / Trà nóng' },
    { code: 'fa-glass-water', name: 'Nước ép / Sinh tố' },
    { code: 'fa-martini-glass-citrus', name: 'Cocktail / Mocktail' },
    { code: 'fa-champagne-glasses', name: 'Champagne / Rượu mừng' },
    { code: 'fa-utensils', name: 'Món ăn chính / Cơm' },
    { code: 'fa-bowl-food', name: 'Phở / Bún / Mì gói' },
    { code: 'fa-burger', name: 'Burger / Bánh mì' },
    { code: 'fa-pizza-slice', name: 'Pizza / Bánh nướng' },
    { code: 'fa-drumstick-bite', name: 'Gà rán / Đồ chiên' },
    { code: 'fa-cookie', name: 'Bánh ngọt / Snack bim bim' },
    { code: 'fa-apple-whole', name: 'Đĩa trái cây tươi' },
    { code: 'fa-ice-cream', name: 'Kem / Tráng miệng' },
    { code: 'fa-shirt', name: 'Giặt sấy quần áo' },
    { code: 'fa-socks', name: 'Ủi / Là hơi nước' },
    { code: 'fa-hands-bubbles', name: 'Giặt khô cao cấp' },
    { code: 'fa-spa', name: 'Massage trị liệu' },
    { code: 'fa-heart-pulse', name: 'Vé phòng tập Gym' },
    { code: 'fa-water-ladder', name: 'Vé hồ bơi' },
    { code: 'fa-motorcycle', name: 'Thuê xe máy tay ga/số' },
    { code: 'fa-car', name: 'Thuê xe ô tô tự lái' },
    { code: 'fa-taxi', name: 'Đưa đón sân bay' },
    { code: 'fa-bicycle', name: 'Thuê xe đạp' },
    { code: 'fa-bell-concierge', name: 'Dịch vụ phòng 24/7' },
    { code: 'fa-broom', name: 'Dọn phòng theo yêu cầu' },
    { code: 'fa-gift', name: 'Gói trang trí sinh nhật/kỷ niệm' },
    { code: 'fa-ticket', name: 'Vé tour du lịch / Tham quan' },
    { code: 'fa-box', name: 'Giao nhận hàng hộ' }
  ];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOrderOpen'] && this.isOrderOpen) {
      this.selectedOrderItems = {};
      if (this.activeRooms && this.activeRooms.length > 0 && !this.selectedRoomNumberForOrder) {
        this.selectedRoomNumberForOrder = this.activeRooms[0].roomNumber;
      }
    }
    if (changes['activeRooms'] && this.activeRooms && this.activeRooms.length > 0 && !this.selectedRoomNumberForOrder) {
      this.selectedRoomNumberForOrder = this.activeRooms[0].roomNumber;
    }
  }

  selectIcon(iconCode: string): void {
    this.form.icon = iconCode;
    this.isIconPickerOpen = false;
  }

  getSelectedIconName(iconCode?: string): string {
    if (!iconCode) return 'Chọn biểu tượng...';
    const found = this.availableServiceIcons.find(i => i.code === iconCode);
    return found ? found.name : iconCode;
  }

  onRoomSelectedForOrder(roomNumber: string): void {
    this.selectedRoomNumberForOrder = roomNumber;
  }

  adjustOrderItemQuantity(item: ServiceItem, delta: number): void {
    const cur = this.selectedOrderItems[item.id] || 0;
    const next = Math.max(0, cur + delta);
    if (next === 0) {
      delete this.selectedOrderItems[item.id];
    } else {
      this.selectedOrderItems[item.id] = next;
    }
  }

  getOrderItemQuantity(item: ServiceItem): number {
    return this.selectedOrderItems[item.id] || 0;
  }

  getSelectedItemsCount(): number {
    return Object.values(this.selectedOrderItems).reduce((s, q) => s + q, 0);
  }

  calculateOrderTotal(): number {
    let sum = 0;
    for (const item of this.catalog) {
      const q = this.selectedOrderItems[item.id] || 0;
      sum += q * item.price;
    }
    return sum;
  }

  submitOrder(): void {
    if (!this.selectedRoomNumberForOrder) return;
    this.onSubmitOrder.emit({
      roomNumber: this.selectedRoomNumberForOrder,
      items: this.selectedOrderItems
    });
  }
}
