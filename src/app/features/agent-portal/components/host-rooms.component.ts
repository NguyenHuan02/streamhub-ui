import { Component, Input, Output, EventEmitter, WritableSignal, Signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Room, Property, DynamicPriceRule } from '../../../shared/models/dashboard.models';
import { calculateNightPrice, calculateStayPricing, NightPriceDetail } from '../../../shared/utils/vietnam-holidays.util';

@Component({
  selector: 'app-host-rooms',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styleUrl: '../agent-portal.css',
  styles: [`
    :host {
      display: block;
    }

    /* KPI Header Cards: Silky smooth floating entrance */
    .kpi-card-glass {
      animation: kpiSoftFloatIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) both;
      transition: transform 0.65s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.65s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.4s ease !important;
      will-change: transform, opacity, box-shadow;
    }
    .kpi-card-glass:hover {
      transform: translateY(-3.5px) !important;
      box-shadow: 0 16px 36px -10px rgba(0, 0, 0, 0.35), 0 0 20px rgba(99, 102, 241, 0.15) !important;
    }

    @keyframes kpiSoftFloatIn {
      0% {
        opacity: 0;
        transform: translateY(16px);
        filter: blur(4px);
      }
      100% {
        opacity: 1;
        transform: translateY(0);
        filter: blur(0px);
      }
    }

    /* Room Cards: Ultra-fluid, Apple-like soft spring & gentle cascade */
    .room-card-animate {
      animation: roomCardSoftCascade 0.75s cubic-bezier(0.16, 1, 0.3, 1) both;
      animation-delay: min(0.5s, calc(var(--room-i, 0) * 0.04s));
      transition: transform 0.65s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.65s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.4s ease !important;
      will-change: transform, opacity, box-shadow;
    }

    .room-card-animate:hover {
      transform: translateY(-4px) scale(1.006) !important;
      box-shadow: 0 18px 36px -10px rgba(0, 0, 0, 0.45), 0 0 22px rgba(99, 102, 241, 0.15) !important;
      border-color: rgba(99, 102, 241, 0.45) !important;
      z-index: 5;
    }

    @keyframes roomCardSoftCascade {
      0% {
        opacity: 0;
        transform: translateY(24px) scale(0.97);
        filter: blur(5px);
      }
      70% {
        opacity: 0.95;
        transform: translateY(-1.5px) scale(1.004);
        filter: blur(0px);
      }
      100% {
        opacity: 1;
        transform: translateY(0) scale(1);
        filter: blur(0px);
      }
    }
    .room-price-text {
      color: #ffffff;
      font-weight: 700;
      letter-spacing: -0.01em;
    }
    :host-context(body.theme-light) .room-price-text {
      color: #1e293b !important;
      font-weight: 700 !important;
    }
    :host-context(.light-mode) .room-price-text {
      color: #1e293b !important;
      font-weight: 700 !important;
    }
    .badge-rate-tag {
      font-size: 0.68rem;
      padding: 3px 8px;
      font-weight: 600;
      border-radius: 20px;
      display: inline-flex;
      align-items: center;
      letter-spacing: 0.02em;
    }
    .badge-rate-weekend {
      background: rgba(99, 102, 241, 0.12);
      color: #818cf8;
      border: 1px solid rgba(99, 102, 241, 0.25);
    }
    .badge-rate-holiday {
      background: rgba(239, 68, 68, 0.12);
      color: #f87171;
      border: 1px solid rgba(239, 68, 68, 0.25);
    }
    .badge-rate-weekday {
      background: rgba(148, 163, 184, 0.1);
      color: #94a3b8;
      border: 1px solid rgba(148, 163, 184, 0.2);
    }
    :host-context(body.theme-light) .badge-rate-weekend,
    :host-context(.light-mode) .badge-rate-weekend {
      background: #eef2ff !important;
      color: #4338ca !important;
      border-color: #c7d2fe !important;
    }
    :host-context(body.theme-light) .badge-rate-holiday,
    :host-context(.light-mode) .badge-rate-holiday {
      background: #fef2f2 !important;
      color: #b91c1c !important;
      border-color: #fecaca !important;
    }
    :host-context(body.theme-light) .badge-rate-weekday,
    :host-context(.light-mode) .badge-rate-weekday {
      background: #f1f5f9 !important;
      color: #475569 !important;
      border-color: #cbd5e1 !important;
    }
    .quota-chip-btn {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 600;
      border: 1px solid rgba(148, 163, 184, 0.28);
      background: rgba(15, 23, 42, 0.5);
      color: #cbd5e1;
      cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease;
    }
    .quota-chip-btn:hover {
      border-color: rgba(129, 140, 248, 0.55);
      background: rgba(99, 102, 241, 0.14);
      color: #ffffff;
    }
    .quota-chip-btn.is-limit {
      border-color: rgba(248, 113, 113, 0.5);
      background: rgba(239, 68, 68, 0.14);
      color: #fca5a5;
    }
    .quota-chip-upgrade {
      color: #818cf8;
      font-weight: 700;
    }
    :host-context(body.theme-light) .quota-chip-btn,
    :host-context(.light-mode) .quota-chip-btn {
      background: #f8fafc !important;
      border-color: #cbd5e1 !important;
      color: #334155 !important;
    }
    :host-context(body.theme-light) .quota-chip-btn:hover,
    :host-context(.light-mode) .quota-chip-btn:hover {
      background: #eef2ff !important;
      border-color: #c7d2fe !important;
      color: #3730a3 !important;
    }
    :host-context(body.theme-light) .quota-chip-btn.is-limit,
    :host-context(.light-mode) .quota-chip-btn.is-limit {
      background: #fef2f2 !important;
      border-color: #fecaca !important;
      color: #b91c1c !important;
    }
    :host-context(body.theme-light) .quota-chip-upgrade,
    :host-context(.light-mode) .quota-chip-upgrade {
      color: #4f46e5 !important;
    }
  `],
  template: `
    <!-- Top Room Metric Counters (Clean Minimalist Suite) -->
    <div class="row g-3 mb-3">
      <!-- Card 1: Tổng số phòng -->
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="kpi-card-glass h-100 d-flex align-items-center justify-content-between p-3 rounded-4">
          <div>
            <div class="text-secondary micro-text fw-bold text-uppercase mb-1" style="letter-spacing: 0.5px;">Tổng phòng trong kho</div>
            <div class="d-flex align-items-baseline gap-1">
              <span class="fs-4 fw-extrabold text-white">{{ totalRooms() }}</span>
              <span class="text-secondary micro-text fw-semibold">phòng</span>
            </div>
          </div>
          <div class="kpi-icon-glow">
            <i class="fas fa-th-large"></i>
          </div>
        </div>
      </div>

      <!-- Card 2: Phòng trống -->
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="kpi-card-glass h-100 d-flex align-items-center justify-content-between p-3 rounded-4">
          <div>
            <div class="text-secondary micro-text fw-bold text-uppercase mb-1" style="letter-spacing: 0.5px;">Phòng trống sẵn sàng</div>
            <div class="d-flex align-items-baseline gap-1">
              <span class="fs-4 fw-extrabold text-white">{{ availableRooms() }}</span>
              <span class="text-secondary micro-text fw-semibold">phòng</span>
            </div>
          </div>
          <div class="kpi-icon-glow">
            <i class="fas fa-door-open"></i>
          </div>
        </div>
      </div>

      <!-- Card 3: Đang có khách -->
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="kpi-card-glass h-100 d-flex align-items-center justify-content-between p-3 rounded-4">
          <div>
            <div class="text-secondary micro-text fw-bold text-uppercase mb-1" style="letter-spacing: 0.5px;">Đang có khách ở</div>
            <div class="d-flex align-items-baseline gap-1">
              <span class="fs-4 fw-extrabold text-white">{{ occupiedRooms() }}</span>
              <span class="text-secondary micro-text fw-semibold">phòng</span>
            </div>
          </div>
          <div class="kpi-icon-glow">
            <i class="fas fa-bed"></i>
          </div>
        </div>
      </div>

      <!-- Card 4: Đơn đặt trước -->
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="kpi-card-glass h-100 d-flex align-items-center justify-content-between p-3 rounded-4">
          <div>
            <div class="text-secondary micro-text fw-bold text-uppercase mb-1" style="letter-spacing: 0.5px;">Đơn đã đặt trước</div>
            <div class="d-flex align-items-baseline gap-1">
              <span class="fs-4 fw-extrabold text-white">{{ bookedRooms() }}</span>
              <span class="text-secondary micro-text fw-semibold">đơn</span>
            </div>
          </div>
          <div class="kpi-icon-glow">
            <i class="fas fa-calendar-check"></i>
          </div>
        </div>
      </div>
    </div>

    <!-- Action Bar & Controls -->
    <div class="modern-card mb-3">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <div class="d-flex align-items-center flex-wrap gap-2 mb-1">
            <h5 class="card-title-text mb-0"><i class="fas fa-hotel me-2"></i>Quản Lý Kho Phòng &amp; Sơ Đồ</h5>
            <button *ngIf="subscriptionQuota"
                    type="button"
                    class="quota-chip-btn"
                    [class.is-limit]="totalRooms() >= subscriptionQuota.maxRooms"
                    (click)="onOpenQuotaModal.emit()"
                    title="Xem hạn mức gói thuê bao & nâng cấp">
              <i class="fas fa-layer-group"></i>
              <span>Gói {{ subscriptionQuota.planName }}: <strong>{{ totalRooms() }}/{{ subscriptionQuota.maxRooms }}</strong> phòng</span>
              <span class="quota-chip-upgrade">Nâng cấp</span>
            </button>
          </div>
          <div class="text-secondary micro-text">Tìm kiếm, phân loại trạng thái, thêm phòng, quản lý tiện ích và cập nhật trạng thái phòng</div>
        </div>

        <div class="d-flex flex-wrap gap-2">
          <button class="btn btn-primary btn-sm fw-bold rounded-pill px-3 shadow-sm micro-text" style="background: linear-gradient(135deg, #3b82f6, #6366f1); border: none;" *ngIf="hasPermission('ROOM_MARKETPLACE_POST')" (click)="onOpenPostMarketplace.emit()" title="Đăng bán hạng phòng lên sàn SmartStay OTA">
            <i class="fas fa-cloud-arrow-up me-1"></i> Đăng Bán Sàn OTA
          </button>
          <button class="btn btn-outline-primary btn-sm fw-bold rounded-pill px-3 shadow-sm micro-text" *ngIf="hasPermission('AMENITY_MANAGE')" (click)="onOpenAmenityManager.emit()" title="Tự tạo tiện ích riêng cho cơ sở của mình">
            <i class="fas fa-sparkles me-1"></i> Quản Lý Tiện Ích Riêng
          </button>
          <button class="btn btn-outline-primary btn-sm fw-bold rounded-pill px-3 shadow-sm micro-text" *ngIf="hasPermission('ROOM_CREATE')" (click)="onOpenAddRoom.emit()" title="Thêm số phòng vào cơ sở để quản lý sơ đồ và tính tiền nội bộ (không cần ảnh)">
            <i class="fas fa-plus me-1"></i> + Thêm Phòng Nội Bộ
          </button>
          <button class="btn btn-outline-secondary btn-sm fw-bold rounded-pill px-3 shadow-sm micro-text" *ngIf="hasPermission('ROOM_IMPORT_EXCEL')" (click)="onOpenRoomImportJob.emit()" title="Nhập hàng loạt hàng trăm phòng bằng file Excel đa luồng bất đồng bộ (Multi-threading Async Job)">
            <i class="fas fa-file-excel me-1"></i> 📥 Nhập Phòng Excel
          </button>
          <button class="btn btn-outline-secondary btn-sm fw-bold rounded-pill px-3 micro-text" (click)="onRefresh.emit()">
            <i class="fas fa-sync-alt me-1"></i> Làm Mới
          </button>
        </div>
      </div>
    </div>

    <!-- Search & Multi-criteria Filter Toolbar -->
    <div class="modern-card mb-3 p-3">
      <div class="row g-2 align-items-center">
        
        <!-- Search input -->
        <div class="col-12 col-md-4 col-lg-4">
          <div class="input-group input-group-sm">
            <span class="input-group-text bg-dark border-secondary border-opacity-25 text-secondary">
              <i class="fas fa-search"></i>
            </span>
            <input 
              type="text" 
              class="form-control bg-dark text-white border-secondary border-opacity-25 micro-text" 
              [ngModel]="roomSearchQuery()" 
              (ngModelChange)="roomSearchQuery.set($event)"
              placeholder="Tìm số phòng, loại phòng, tiện ích..."
            >
            <button *ngIf="roomSearchQuery()" class="btn btn-outline-secondary btn-sm" (click)="roomSearchQuery.set('')">
              <i class="fas fa-times"></i>
            </button>
          </div>
        </div>

        <!-- Filter Room Type -->
        <div class="col-6 col-md-3 col-lg-3">
          <select class="form-select form-select-sm bg-dark text-white border-secondary border-opacity-25 micro-text" [ngModel]="roomFilterType()" (ngModelChange)="roomFilterType.set($event)">
            <option value="ALL">🛏️ Tất cả loại phòng</option>
            <option value="STANDARD">Phòng Tiêu Chuẩn (STANDARD)</option>
            <option value="SUPERIOR">Phòng Cao Cấp (SUPERIOR)</option>
            <option value="DELUXE">Phòng Sang Trọng (DELUXE)</option>
            <option value="EXECUTIVE">Phòng Doanh Nhân (EXECUTIVE)</option>
            <option value="SUITE">Hạng Sang (SUITE)</option>
            <option value="VIP_PRESIDENTIAL">Tổng Thống VIP (PRESIDENTIAL)</option>
            <option value="SINGLE">Phòng Đơn (SINGLE)</option>
            <option value="DOUBLE">Phòng Đôi (DOUBLE)</option>
          </select>
        </div>

        <!-- Filter Status -->
        <div class="col-6 col-md-2 col-lg-2">
          <select class="form-select form-select-sm bg-dark text-white border-secondary border-opacity-25 micro-text" [ngModel]="roomFilterStatus()" (ngModelChange)="roomFilterStatus.set($event)">
            <option value="ALL">📌 Tất cả trạng thái</option>
            <option value="AVAILABLE">Trống (Sẵn sàng)</option>
            <option value="OCCUPIED">Đang có khách</option>
            <option value="BOOKED">Đã đặt trước</option>
            <option value="CLEANING">Đang dọn dẹp</option>
            <option value="MAINTENANCE">Bảo trì sửa chữa</option>
          </select>
        </div>

        <!-- Sort by -->
        <div class="col-12 col-md-3 col-lg-3">
          <select class="form-select form-select-sm bg-dark text-white border-secondary border-opacity-25 micro-text" [ngModel]="roomSortBy()" (ngModelChange)="roomSortBy.set($event)">
            <option value="DEFAULT">↕️ Sắp xếp mặc định</option>
            <option value="PRICE_ASC">💵 Giá: Thấp ➔ Cao</option>
            <option value="PRICE_DESC">💎 Giá: Cao ➔ Thấp</option>
            <option value="FLOOR_ASC">🏢 Tầng: Thấp ➔ Cao</option>
            <option value="ROOM_NAME">🔤 Tên phòng: A ➔ Z</option>
          </select>
        </div>

      </div>

      <!-- Filter Results Counter & Reset Tag -->
      <div class="d-flex align-items-center justify-content-between pt-2 mt-2 border-top border-secondary border-opacity-25 micro-text">
        <div class="text-secondary">
          Tìm thấy: <strong class="text-white">{{ rooms.length }}</strong> / {{ totalRooms() }} phòng
          <span *ngIf="roomSearchQuery() || roomFilterType() !== 'ALL' || roomFilterStatus() !== 'ALL' || roomSortBy() !== 'DEFAULT'" class="badge bg-primary text-white rounded-pill ms-2">
            Đang lọc
          </span>
        </div>

        <button *ngIf="roomSearchQuery() || roomFilterType() !== 'ALL' || roomFilterStatus() !== 'ALL' || roomSortBy() !== 'DEFAULT'" class="btn btn-link text-primary p-0 text-decoration-none micro-text fw-bold" (click)="onResetFilters.emit()">
          <i class="fas fa-undo me-1"></i> Đặt lại bộ lọc
        </button>
      </div>
    </div>

    <!-- Room Grid View -->
    <div class="row g-3" *ngIf="rooms.length > 0">
      <div class="col-12 col-sm-6 col-lg-4 col-xl-3" *ngFor="let room of rooms; let i = index" [style.--room-i]="i">
        <div class="modern-card room-card-box room-card-animate p-3 h-100 d-flex flex-column justify-content-between position-relative border border-secondary border-opacity-25 rounded-3">
          
          <!-- Room Top Header: Room Number & Status Badge -->
          <div>
            <div class="d-flex align-items-center justify-content-between mb-2">
              <div class="d-flex align-items-center gap-2">
                <span class="fs-5 fw-bold text-white">Phòng {{ room.roomNumber }}</span>
                <span class="badge bg-dark text-secondary border border-secondary border-opacity-25 micro-text fw-bold">
                  Tầng {{ room.floor }}
                </span>
              </div>
              
                <!-- Clean Minimal Status Badge -->
              <span class="badge rounded-pill px-2-5 py-1 micro-text fw-bold border border-secondary border-opacity-25"
                    [ngClass]="{
                      'bg-dark text-white': getEffectiveRoomStatus(room) === 'AVAILABLE',
                      'bg-primary text-white': getEffectiveRoomStatus(room) === 'OCCUPIED',
                      'bg-warning text-dark': getEffectiveRoomStatus(room) === 'BOOKED',
                      'bg-secondary text-white': getEffectiveRoomStatus(room) === 'CLEANING' || getEffectiveRoomStatus(room) === 'MAINTENANCE'
                    }">
                {{ getEffectiveRoomStatus(room) === 'AVAILABLE' ? 'TRỐNG' : (getEffectiveRoomStatus(room) === 'OCCUPIED' ? 'ĐANG Ở' : (getEffectiveRoomStatus(room) === 'BOOKED' ? 'ĐÃ ĐẶT' : (getEffectiveRoomStatus(room) === 'CLEANING' ? 'DỌN DẸP' : 'BẢO TRÌ'))) }}
              </span>
            </div>

            <!-- Property & Room Type Info -->
            <div class="d-flex align-items-center gap-2 text-secondary micro-text mb-2">
              <span class="badge bg-dark text-secondary border border-secondary border-opacity-25 rounded-pill px-2 py-0 fw-bold">
                {{ getRoomTypeLabel(room.roomTypeId || room.roomType) }}
              </span>
              <span class="text-truncate">
                <i class="fas fa-hotel me-1 text-secondary"></i>{{ getPropertyName(room.propertyId) }}
              </span>
            </div>

            <!-- Price & Dynamic Rate Tag Row -->
            <div class="bg-dark bg-opacity-40 p-2 rounded-2 mb-2 border border-secondary border-opacity-20">
              <div class="d-flex align-items-center justify-content-between mb-1.5 flex-wrap gap-1">
                <div>
                  <div *ngIf="getTodayPricing(room) as todayRate">
                    <span *ngIf="todayRate.isHoliday" class="badge-rate-tag badge-rate-holiday" [title]="todayRate.holidayName || 'Ngày lễ'">
                      <i class="fas fa-flag me-1"></i>{{ todayRate.holidayName || 'Lễ' }} (+{{ todayRate.surchargePercent }}%)
                    </span>
                    <span *ngIf="!todayRate.isHoliday && todayRate.isWeekend" class="badge-rate-tag badge-rate-weekend">
                      <i class="fas fa-calendar-day me-1"></i>Cuối tuần (T7-CN)
                    </span>
                    <span *ngIf="!todayRate.isHoliday && !todayRate.isWeekend" class="badge-rate-tag badge-rate-weekday">
                      Ngày thường
                    </span>
                  </div>
                </div>

                <div class="text-end ms-auto">
                  <ng-container *ngIf="getPromoInfo(room) as promo">
                    <ng-container *ngIf="promo.hasDiscount">
                      <div class="d-flex align-items-center gap-1 justify-content-end mb-0-5">
                        <del class="text-secondary micro-text" style="font-size: 0.7rem;">{{ promo.originalNightPrice | number }}đ</del>
                        <span class="badge bg-danger text-white rounded-pill" style="font-size: 0.65rem; padding: 1px 5px;">
                          -{{ promo.discountPercent }}%
                        </span>
                      </div>
                      <div class="room-price-text fs-6 lh-1">
                        {{ promo.discountedPrice | number }}đ<span class="text-secondary fw-normal micro-text ms-0.5">/ngày</span>
                      </div>
                    </ng-container>
                    <ng-container *ngIf="!promo.hasDiscount">
                      <div class="room-price-text fs-6 lh-1">
                        {{ promo.originalNightPrice | number }}đ<span class="text-secondary fw-normal micro-text ms-0.5">/ngày</span>
                      </div>
                    </ng-container>
                  </ng-container>
                </div>
              </div>

              <div *ngIf="room.electricityRate > 0 || room.waterRate > 0" class="d-flex align-items-center justify-content-between text-secondary micro-text pt-1 border-top border-secondary border-opacity-20" style="font-size: 0.68rem;">
                <span>⚡ Điện: {{ room.electricityRate | number }}đ</span>
                <span>💧 Nước: {{ room.waterRate | number }}đ</span>
              </div>
            </div>
          </div>

          <!-- Actions Grid based on Room Status -->
          <div class="pt-2 border-top border-secondary border-opacity-25 d-flex flex-column gap-2 mt-auto">
            
            <!-- 1. IF ROOM IS AVAILABLE (TRỐNG): ĐẶT PHÒNG, SỬA, XÓA -->
            <ng-container *ngIf="getEffectiveRoomStatus(room) === 'AVAILABLE'">
              <button class="btn btn-primary btn-sm w-100 fw-bold rounded-pill py-1 micro-text shadow-sm" (click)="onOpenDirectBooking.emit(room)">
                <i class="fas fa-calendar-check me-1"></i> Đặt Phòng
              </button>
              <div class="d-flex gap-2">
                <button class="btn btn-outline-primary btn-sm flex-fill fw-bold rounded-pill micro-text py-1" *ngIf="hasPermission('ROOM_CREATE')" (click)="onOpenEditRoom.emit(room)">
                  <i class="fas fa-edit me-1"></i> Sửa
                </button>
                <button class="btn btn-outline-secondary btn-sm px-3 fw-bold rounded-pill micro-text py-1" *ngIf="hasPermission('ROOM_CREATE')" (click)="onDeleteRoom.emit(room)" title="Xóa phòng">
                  <i class="fas fa-trash-alt"></i>
                </button>
              </div>
            </ng-container>

            <!-- 2. IF ROOM IS OCCUPIED (ĐANG CÓ KHÁCH): GỌI MÓN, TÍNH TIỀN, SỬA, XÓA -->
            <ng-container *ngIf="getEffectiveRoomStatus(room) === 'OCCUPIED'">
              <div class="d-flex gap-2">
                <button class="btn btn-sm btn-outline-primary flex-fill fw-bold rounded-pill micro-text py-1" (click)="onOpenAddServiceOrder.emit(room.roomNumber)">
                  <i class="fas fa-concierge-bell me-1"></i> Dịch vụ
                </button>
                <button class="btn btn-sm btn-primary flex-fill fw-bold rounded-pill micro-text shadow-sm py-1" (click)="onOpenBillingDrawer.emit(room)">
                  <i class="fas fa-receipt me-1"></i> Tính Tiền
                </button>
              </div>
              <div class="d-flex gap-2">
                <button class="btn btn-outline-primary btn-sm flex-fill fw-bold rounded-pill micro-text py-1" *ngIf="hasPermission('ROOM_CREATE')" (click)="onOpenEditRoom.emit(room)">
                  <i class="fas fa-edit me-1"></i> Sửa
                </button>
                <button class="btn btn-outline-secondary btn-sm px-3 fw-bold rounded-pill micro-text py-1" *ngIf="hasPermission('ROOM_CREATE')" (click)="onDeleteRoom.emit(room)" title="Xóa phòng">
                  <i class="fas fa-trash-alt"></i>
                </button>
              </div>
            </ng-container>

            <!-- 3. IF ROOM IS BOOKED (ĐÃ ĐẶT): NHẬN PHÒNG (MỞ POPUP POPULATE DỮ LIỆU ĐÃ ĐẶT), HỦY, SỬA, XÓA -->
            <ng-container *ngIf="getEffectiveRoomStatus(room) === 'BOOKED'">
              <div class="d-flex gap-2">
                <button class="btn btn-warning btn-sm flex-fill fw-bold rounded-pill py-1 micro-text shadow-sm text-dark" (click)="onOpenDirectBooking.emit(room)">
                  <i class="fas fa-key me-1"></i> Nhận Phòng
                </button>
                <button class="btn btn-outline-danger btn-sm px-3 fw-bold rounded-pill micro-text py-1" (click)="onCancelBookedRoom.emit(room)" title="Hủy đơn đặt trước">
                  <i class="fas fa-times me-1"></i> Hủy
                </button>
              </div>
              <div class="d-flex gap-2">
                <button class="btn btn-outline-primary btn-sm flex-fill fw-bold rounded-pill micro-text py-1" *ngIf="hasPermission('ROOM_CREATE')" (click)="onOpenEditRoom.emit(room)">
                  <i class="fas fa-edit me-1"></i> Sửa
                </button>
                <button class="btn btn-outline-secondary btn-sm px-3 fw-bold rounded-pill micro-text py-1" *ngIf="hasPermission('ROOM_CREATE')" (click)="onDeleteRoom.emit(room)" title="Xóa phòng">
                  <i class="fas fa-trash-alt"></i>
                </button>
              </div>
            </ng-container>

            <!-- 4. IF ROOM IS CLEANING (DỌN DẸP): HOÀN TẤT DỌN PHÒNG -->
            <ng-container *ngIf="room.status === 'CLEANING'">
              <button class="btn btn-info btn-sm w-100 fw-bold rounded-pill py-1 micro-text shadow-sm text-white" (click)="onMarkRoomCleaned.emit(room)">
                <i class="fas fa-check-circle me-1"></i> Hoàn Tất Dọn Dẹp
              </button>
              <div class="d-flex gap-2">
                <button class="btn btn-outline-primary btn-sm flex-fill fw-bold rounded-pill micro-text py-1" *ngIf="hasPermission('ROOM_CREATE')" (click)="onOpenEditRoom.emit(room)">
                  <i class="fas fa-edit me-1"></i> Sửa
                </button>
                <button class="btn btn-outline-secondary btn-sm px-3 fw-bold rounded-pill micro-text py-1" *ngIf="hasPermission('ROOM_CREATE')" (click)="onDeleteRoom.emit(room)">
                  <i class="fas fa-trash-alt"></i>
                </button>
              </div>
            </ng-container>

            <!-- 5. IF ROOM IS MAINTENANCE (BẢO TRÌ): XONG BẢO TRÌ -->
            <ng-container *ngIf="room.status === 'MAINTENANCE'">
              <button class="btn btn-secondary btn-sm w-100 fw-bold rounded-pill py-1 micro-text shadow-sm" (click)="onMarkRoomRepaired.emit(room)">
                <i class="fas fa-tools me-1"></i> Hoàn Tất Sửa Chữa
              </button>
              <div class="d-flex gap-2">
                <button class="btn btn-outline-primary btn-sm flex-fill fw-bold rounded-pill micro-text py-1" *ngIf="hasPermission('ROOM_CREATE')" (click)="onOpenEditRoom.emit(room)">
                  <i class="fas fa-edit me-1"></i> Sửa
                </button>
                <button class="btn btn-outline-secondary btn-sm px-3 fw-bold rounded-pill micro-text py-1" *ngIf="hasPermission('ROOM_CREATE')" (click)="onDeleteRoom.emit(room)">
                  <i class="fas fa-trash-alt"></i>
                </button>
              </div>
            </ng-container>

          </div>

        </div>
      </div>
    </div>
  `
})
export class HostRoomsComponent {
  @Input() hasPermission!: (actionCode: string) => boolean;
  @Input() rooms: Room[] = [];
  @Input() bookings: any[] = [];
  @Input() properties: Property[] = [];
  @Input() vouchers: any[] = [];
  @Input() pricingRules: DynamicPriceRule[] = [];
  @Input() totalRooms: () => number = () => 0;
  @Input() availableRooms: () => number = () => 0;
  @Input() occupiedRooms: () => number = () => 0;
  @Input() bookedRooms: () => number = () => 0;
  @Input() getRoomTypeLabel: (type: any) => string = (t) => String(t);
  @Input() getPropertyName: (id: number) => string = (id) => `Cơ sở #${id}`;

  getActiveBooking(roomId: number): any {
    if (!this.bookings || this.bookings.length === 0) return null;
    const candidates = this.bookings.filter(b =>
      Number(b.roomId) === Number(roomId) &&
      (b.status === 'CHECKED_IN' || b.status === 'CONFIRMED' || b.status === 'BOOKED' || b.status === 'PENDING')
    );
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => {
      const aCheckedIn = a.status === 'CHECKED_IN' ? 1 : 0;
      const bCheckedIn = b.status === 'CHECKED_IN' ? 1 : 0;
      if (aCheckedIn !== bCheckedIn) return bCheckedIn - aCheckedIn;
      return (Number(b.id) || 0) - (Number(a.id) || 0);
    });
    return candidates[0];
  }

  isOnlineBooking(bk: any): boolean {
    if (!bk) return false;
    if (bk.bookingSource === 'ONLINE_MARKETPLACE') return true;
    const notes = String(bk.notes || '').toLowerCase();
    return notes.includes('storefront') || notes.includes('sàn ota') || notes.includes('đặt hạng phòng');
  }

  getEffectiveRoomStatus(room: Room): string {
    if (room.status === 'OCCUPIED') return 'OCCUPIED';
    if (room.status === 'CLEANING') return 'CLEANING';
    if (room.status === 'MAINTENANCE') return 'MAINTENANCE';
    const activeBk = this.getActiveBooking(room.id);
    if (activeBk && activeBk.status === 'CHECKED_IN') {
      return 'OCCUPIED';
    }
    if (room.status === 'BOOKED' || (activeBk && (activeBk.status === 'CONFIRMED' || activeBk.status === 'BOOKED' || activeBk.status === 'PENDING'))) {
      return 'BOOKED';
    }
    return 'AVAILABLE';
  }

  @Input() roomSearchQuery!: WritableSignal<string>;
  @Input() roomFilterType!: WritableSignal<string>;
  @Input() roomFilterStatus!: WritableSignal<string>;
  @Input() roomSortBy!: WritableSignal<string>;
  @Input() subscriptionQuota?: { planName: string; maxRooms: number; maxStaff: number; roomsUsed: number; staffUsed: number };

  @Output() onOpenQuotaModal = new EventEmitter<void>();
  @Output() onOpenAmenityManager = new EventEmitter<void>();
  @Output() onOpenAddRoom = new EventEmitter<void>();
  @Output() onOpenRoomImportJob = new EventEmitter<void>();
  @Output() onOpenRoomTypeBatch = new EventEmitter<void>();
  @Output() onOpenPostMarketplace = new EventEmitter<void>();
  @Output() onRefresh = new EventEmitter<void>();
  @Output() onResetFilters = new EventEmitter<void>();

  @Output() onOpenDirectBooking = new EventEmitter<Room>();
  @Output() onOpenEditRoom = new EventEmitter<Room>();
  @Output() onDeleteRoom = new EventEmitter<Room>();
  @Output() onOpenAddServiceOrder = new EventEmitter<string>();
  @Output() onOpenBillingDrawer = new EventEmitter<Room>();
  @Output() onCheckInBookedRoom = new EventEmitter<Room>();
  @Output() onCancelBookedRoom = new EventEmitter<Room>();
  @Output() onMarkRoomCleaned = new EventEmitter<Room>();
  @Output() onMarkRoomRepaired = new EventEmitter<Room>();

  findRuleForRoom(room: Room): DynamicPriceRule | undefined {
    if (!this.pricingRules || this.pricingRules.length === 0) return undefined;
    return this.pricingRules.find(r => {
      if (room.roomTypeId && r.roomTypeId && Number(r.roomTypeId) === Number(room.roomTypeId)) return true;
      if (room.roomType && r.roomType && r.roomType.trim().toLowerCase() === room.roomType.trim().toLowerCase()) return true;
      return false;
    });
  }

  getTodayPricing(room: Room): NightPriceDetail {
    const today = new Date();
    const rule = this.findRuleForRoom(room);
    return calculateNightPrice(today, rule, room.basePrice || 500000);
  }

  getPromoInfo(room: Room): { 
    hasDiscount: boolean; 
    discountPercent: number; 
    discountedPrice: number; 
    originalNightPrice: number;
    voucherCode?: string 
  } {
    const todayPriceDetail = this.getTodayPricing(room);
    const baseEffectivePrice = todayPriceDetail.finalPrice || room.basePrice || 0;

    if (!this.vouchers || this.vouchers.length === 0 || !baseEffectivePrice) {
      return { 
        hasDiscount: false, 
        discountPercent: 0, 
        discountedPrice: baseEffectivePrice,
        originalNightPrice: baseEffectivePrice
      };
    }

    const todayStr = new Date().toISOString().split('T')[0];

    // Find active vouchers that apply to this room
    const matchingVouchers = this.vouchers.filter(v => {
      if (v.status && v.status !== 'ACTIVE') return false;
      if (v.validFrom && v.validFrom > todayStr) return false;
      if (v.validUntil && v.validUntil < todayStr) return false;

      if (v.scopeType === 'ALL_ROOMS') return true;
      if (v.scopeType === 'SPECIFIC_ROOMS') {
        const roomNumbers = v.appliedRoomNumbers || [];
        return roomNumbers.includes(room.roomNumber);
      }
      if (v.scopeType === 'SPECIFIC_ROOM_TYPES') {
        const types = v.appliedRoomTypes || [];
        return types.includes(room.roomType) || (room.roomTypeId && types.includes(String(room.roomTypeId)));
      }
      return false;
    });

    if (matchingVouchers.length === 0) {
      return { 
        hasDiscount: false, 
        discountPercent: 0, 
        discountedPrice: baseEffectivePrice,
        originalNightPrice: baseEffectivePrice
      };
    }

    // Pick highest discount percent
    matchingVouchers.sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
    const bestVoucher = matchingVouchers[0];
    const discountPercent = bestVoucher.discountPercent || 0;
    const discountAmount = Math.min(
      Math.round((baseEffectivePrice * discountPercent) / 100),
      bestVoucher.maxDiscount || Infinity
    );
    const discountedPrice = Math.max(0, baseEffectivePrice - discountAmount);

    return {
      hasDiscount: discountPercent > 0 && discountedPrice < baseEffectivePrice,
      discountPercent,
      discountedPrice,
      originalNightPrice: baseEffectivePrice,
      voucherCode: bestVoucher.code
    };
  }
}
