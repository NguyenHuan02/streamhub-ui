import { Component, Input, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../core/services/toast.service';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';

export interface DestinationProfileItem {
  id: number;
  cityKey: string;
  cityName: string;
  code: string;
  region: 'NORTH' | 'CENTRAL' | 'SOUTH';
  slogan: string;
  imageUrl: string;
  seasonLabel: string;
  highlights: string;
  isPopular: boolean;
  isActive: boolean;
  hotelCount: number;
  listingCount: number;
  bookingVolume: number;
  updatedAt?: string;
}

@Component({
  selector: 'app-admin-locations',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  styleUrl: '../admin-portal.css',
  styles: [`
    .kpi-card-minimal {
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      padding: 1rem;
      display: flex;
      align-items: center;
      gap: 12px;
      transition: all 0.2s ease;
    }
    .kpi-card-minimal:hover {
      background: rgba(30, 41, 59, 0.7);
      border-color: rgba(255, 255, 255, 0.15);
      transform: translateY(-2px);
    }
    .kpi-card-minimal.kpi-active-pill {
      border-color: #6366f1 !important;
      background: rgba(99, 102, 241, 0.12) !important;
      box-shadow: 0 0 15px rgba(99, 102, 241, 0.22) !important;
    }
    .kpi-icon-minimal {
      width: 42px;
      height: 42px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.08);
      color: #94a3b8;
      font-size: 1.05rem;
      flex-shrink: 0;
    }
    .kpi-label-text { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #94a3b8; }
    .kpi-value-text { font-size: 1.45rem; font-weight: 800; color: #ffffff; line-height: 1.1; }

    .view-mode-segmented-pills {
      display: inline-flex;
      flex-wrap: wrap;
      background: rgba(15, 23, 42, 0.7);
      border: 1px solid rgba(255, 255, 255, 0.08);
      padding: 3px;
      border-radius: 10px;
      gap: 3px;
    }
    .seg-pill-btn {
      border: none;
      background: transparent;
      color: #94a3b8;
      font-size: 0.75rem;
      font-weight: 600;
      padding: 6px 12px;
      border-radius: 7px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      transition: all 0.16s ease;
    }
    .seg-pill-btn:hover { color: #ffffff; background: rgba(255, 255, 255, 0.05); }
    .seg-pill-btn.active {
      background: #4f46e5 !important;
      color: #ffffff !important;
      box-shadow: 0 2px 8px rgba(79, 70, 229, 0.3) !important;
    }
    .seg-count-badge {
      font-size: 0.65rem;
      padding: 1px 6px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
      font-weight: 700;
    }
    .seg-pill-btn.active .seg-count-badge { background: rgba(255, 255, 255, 0.24) !important; color: #ffffff !important; }

    .search-icon-addon, .locations-search-input {
      background-color: #0f172a;
      border-color: rgba(255, 255, 255, 0.1);
      color: #ffffff;
    }
    .locations-search-input:focus {
      border-color: #6366f1;
      background-color: #0f172a;
      color: #ffffff;
    }
    .locations-toolbar-divider { border-color: rgba(255, 255, 255, 0.08) !important; }

    .table-modern thead th {
      background: rgba(15, 23, 42, 0.85);
      color: #94a3b8;
      font-size: 0.71rem;
      font-weight: 700;
      text-transform: uppercase;
      padding: 12px 14px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .table-modern tbody tr { border-bottom: 1px solid rgba(255, 255, 255, 0.05); }
    .table-modern tbody tr:hover { background-color: rgba(255, 255, 255, 0.03); }
    .table-modern tbody td { padding: 11px 14px; font-size: 0.82rem; }

    .dest-thumb {
      width: 68px;
      height: 44px;
      border-radius: 8px;
      object-fit: cover;
      border: 1px solid rgba(148, 163, 184, 0.25);
      flex-shrink: 0;
      background: #1e293b;
    }
    .dest-slogan-cell {
      max-width: 300px;
      font-size: 0.78rem;
      line-height: 1.4;
      color: #cbd5e1;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .btn-action-icon {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.76rem;
      border: 1px solid transparent;
      background: rgba(255, 255, 255, 0.05);
      color: #94a3b8;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .btn-action-icon:hover { background: rgba(79, 70, 229, 0.22); color: #ffffff; border-color: rgba(129, 140, 248, 0.4); }

    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 10px;
      border-radius: 20px;
      font-size: 0.71rem;
      font-weight: 700;
    }
    .status-pill.status-active { background: rgba(16, 185, 129, 0.12); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.28); }
    .status-pill.status-locked { background: rgba(239, 68, 68, 0.12); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.28); }

    /* Destination Edit Modal Preview Card */
    .dest-edit-grid {
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 18px;
      align-items: start;
    }
    .dest-preview-card {
      position: relative;
      border-radius: 16px;
      overflow: hidden;
      height: 250px;
      background: #0f172a;
      border: 1px solid rgba(148, 163, 184, 0.22);
    }
    .dest-preview-card img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .dest-preview-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(15, 23, 42, 0.92) 0%, rgba(15, 23, 42, 0.35) 55%, rgba(15, 23, 42, 0.15) 100%);
    }
    .dest-preview-top {
      position: relative;
      z-index: 2;
      padding: 12px;
      display: flex;
      justify-content: space-between;
      gap: 6px;
    }
    .dest-preview-pill {
      padding: 3px 9px;
      border-radius: 999px;
      background: rgba(15, 23, 42, 0.65);
      border: 1px solid rgba(255, 255, 255, 0.2);
      color: #ffffff !important;
      font-size: 0.68rem;
      font-weight: 700;
    }
    .dest-preview-bottom {
      position: absolute;
      z-index: 2;
      inset: auto 0 0 0;
      padding: 14px 16px;
    }
    .dest-preview-bottom h6 {
      margin: 0 0 4px;
      font-size: 1.15rem;
      font-weight: 800;
      color: #ffffff !important;
    }
    .dest-preview-bottom p {
      margin: 0;
      font-size: 0.76rem;
      line-height: 1.4;
      color: rgba(241, 245, 249, 0.9) !important;
    }
    .dest-upload-drop {
      margin-top: 12px;
      padding: 12px;
      border-radius: 12px;
      border: 1.5px dashed rgba(99, 102, 241, 0.45);
      background: rgba(99, 102, 241, 0.08);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .dest-upload-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 14px;
      border-radius: 9px;
      border: none;
      background: #4f46e5;
      color: #ffffff !important;
      font-size: 0.76rem;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .dest-upload-btn:hover { background: #4338ca; }
    .dest-upload-btn:disabled { opacity: 0.6; cursor: not-allowed; }

    /* LIGHT THEME PARITY */
    :host-context(.light-mode) .kpi-card-minimal,
    :host-context(body.theme-light) .kpi-card-minimal {
      background: #ffffff !important;
      border: 1px solid #e2e8f0 !important;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04) !important;
    }
    :host-context(.light-mode) .kpi-icon-minimal,
    :host-context(body.theme-light) .kpi-icon-minimal {
      background: #f1f5f9 !important;
      border-color: #e2e8f0 !important;
      color: #475569 !important;
    }
    :host-context(.light-mode) .kpi-label-text,
    :host-context(body.theme-light) .kpi-label-text { color: #64748b !important; }
    :host-context(.light-mode) .kpi-value-text,
    :host-context(body.theme-light) .kpi-value-text { color: #0f172a !important; }
    :host-context(.light-mode) .kpi-card-minimal.kpi-active-pill,
    :host-context(body.theme-light) .kpi-card-minimal.kpi-active-pill {
      background: #eef2ff !important;
      border: 1.5px solid #4f46e5 !important;
    }
    :host-context(.light-mode) .view-mode-segmented-pills,
    :host-context(body.theme-light) .view-mode-segmented-pills { background: #f1f5f9 !important; border: 1px solid #e2e8f0 !important; }
    :host-context(.light-mode) .seg-pill-btn,
    :host-context(body.theme-light) .seg-pill-btn { color: #64748b !important; }
    :host-context(.light-mode) .seg-pill-btn.active,
    :host-context(body.theme-light) .seg-pill-btn.active { background: #4f46e5 !important; color: #ffffff !important; }
    :host-context(.light-mode) .seg-pill-btn.active *,
    :host-context(body.theme-light) .seg-pill-btn.active * { color: #ffffff !important; }
    :host-context(.light-mode) .seg-count-badge,
    :host-context(body.theme-light) .seg-count-badge { background: #e2e8f0 !important; color: #475569 !important; }
    :host-context(.light-mode) .locations-control-card,
    :host-context(body.theme-light) .locations-control-card,
    :host-context(.light-mode) .locations-table-wrapper,
    :host-context(body.theme-light) .locations-table-wrapper { background: #ffffff !important; border: 1px solid #e2e8f0 !important; }
    :host-context(.light-mode) .locations-toolbar-divider,
    :host-context(body.theme-light) .locations-toolbar-divider { border-color: #e2e8f0 !important; }
    :host-context(.light-mode) .search-icon-addon,
    :host-context(body.theme-light) .search-icon-addon { background-color: #f8fafc !important; border-color: #cbd5e1 !important; color: #64748b !important; }
    :host-context(.light-mode) .locations-search-input,
    :host-context(body.theme-light) .locations-search-input { background-color: #ffffff !important; border-color: #cbd5e1 !important; color: #0f172a !important; }
    :host-context(.light-mode) .table-modern thead th,
    :host-context(body.theme-light) .table-modern thead th { background: #f8fafc !important; color: #475569 !important; border-bottom: 1px solid #e2e8f0 !important; }
    :host-context(.light-mode) .table-modern tbody tr,
    :host-context(body.theme-light) .table-modern tbody tr { border-bottom: 1px solid #f1f5f9 !important; }
    :host-context(.light-mode) .table-modern tbody tr:hover,
    :host-context(body.theme-light) .table-modern tbody tr:hover { background-color: #f8fafc !important; }
    :host-context(.light-mode) .table-modern tbody td,
    :host-context(body.theme-light) .table-modern tbody td { color: #334155 !important; }
    :host-context(.light-mode) .dest-slogan-cell,
    :host-context(body.theme-light) .dest-slogan-cell { color: #475569 !important; }
    :host-context(.light-mode) .btn-action-icon,
    :host-context(body.theme-light) .btn-action-icon { background: #f1f5f9 !important; color: #475569 !important; }
    :host-context(.light-mode) .btn-action-icon:hover,
    :host-context(body.theme-light) .btn-action-icon:hover { background: #eef2ff !important; color: #4f46e5 !important; }
    :host-context(.light-mode) .status-pill.status-active,
    :host-context(body.theme-light) .status-pill.status-active { background: #ecfdf5 !important; color: #047857 !important; border-color: #a7f3d0 !important; }
    :host-context(.light-mode) .status-pill.status-locked,
    :host-context(body.theme-light) .status-pill.status-locked { background: #fff1f2 !important; color: #be123c !important; border-color: #fecdd3 !important; }
    :host-context(.light-mode) .dest-upload-drop,
    :host-context(body.theme-light) .dest-upload-drop { background: #eef2ff !important; border-color: #c7d2fe !important; }

    @media (max-width: 768px) {
      .dest-edit-grid { grid-template-columns: 1fr; }
    }
  `],
  template: `
    <!-- Top KPIs -->
    <div class="row g-3 mb-4">
      <div class="col-12 col-sm-6 col-xl-3">
        <div
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="selectedFilter() === 'ALL'"
          (click)="setFilter('ALL')">
          <div class="kpi-icon-minimal"><i class="fas fa-earth-asia"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">TỈNH / THÀNH ĐÃ CẤU HÌNH</div>
            <div class="kpi-value-text mt-1">{{ destinations().length }}</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="selectedFilter() === 'POPULAR'"
          (click)="setFilter('POPULAR')">
          <div class="kpi-icon-minimal"><i class="fas fa-fire"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">ĐIỂM ĐẾN NỔI BẬT (HOT)</div>
            <div class="kpi-value-text mt-1">{{ popularCount() }}</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="kpi-card-minimal">
          <div class="kpi-icon-minimal"><i class="fas fa-hotel"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">TỔNG CƠ SỞ ĐANG PHỦ</div>
            <div class="kpi-value-text mt-1">{{ totalCoveredHotels() | number }}</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="kpi-card-minimal">
          <div class="kpi-icon-minimal"><i class="fas fa-image"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">ẢNH ĐẶC TRƯNG CỤC BỘ</div>
            <div class="kpi-value-text mt-1">{{ localPhotoCount() }} / {{ destinations().length }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Main Control Card -->
    <div class="modern-card mb-4 p-3 locations-control-card">
      <!-- Toolbar Header -->
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3 pb-3 border-bottom locations-toolbar-divider">
        <div class="view-mode-segmented-pills">
          <button type="button" class="seg-pill-btn" [class.active]="selectedFilter() === 'ALL'" (click)="setFilter('ALL')">
            <i class="fas fa-globe"></i>
            <span>Toàn quốc</span>
            <span class="seg-count-badge">{{ destinations().length }}</span>
          </button>
          <button type="button" class="seg-pill-btn" [class.active]="selectedFilter() === 'NORTH'" (click)="setFilter('NORTH')">
            <span>Miền Bắc</span>
            <span class="seg-count-badge">{{ regionCount('NORTH') }}</span>
          </button>
          <button type="button" class="seg-pill-btn" [class.active]="selectedFilter() === 'CENTRAL'" (click)="setFilter('CENTRAL')">
            <span>Miền Trung</span>
            <span class="seg-count-badge">{{ regionCount('CENTRAL') }}</span>
          </button>
          <button type="button" class="seg-pill-btn" [class.active]="selectedFilter() === 'SOUTH'" (click)="setFilter('SOUTH')">
            <span>Miền Nam</span>
            <span class="seg-count-badge">{{ regionCount('SOUTH') }}</span>
          </button>
          <button type="button" class="seg-pill-btn" [class.active]="selectedFilter() === 'POPULAR'" (click)="setFilter('POPULAR')">
            <i class="fas fa-star"></i>
            <span>Nổi bật</span>
            <span class="seg-count-badge">{{ popularCount() }}</span>
          </button>
        </div>

        <div class="d-flex align-items-center gap-2">
          <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3 micro-text fw-bold" (click)="loadDestinations()">
            <i class="fas fa-rotate" [class.fa-spin]="isLoading()"></i> Làm mới
          </button>
          <button *ngIf="canEdit" type="button" class="btn btn-primary-minimal btn-sm rounded-pill px-3 micro-text fw-bold" (click)="openCreateModal()">
            <i class="fas fa-plus me-1"></i> Thêm Tỉnh / Địa Danh
          </button>
        </div>
      </div>

      <!-- Search Bar -->
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div class="input-group input-group-sm modern-search-wrap" style="max-width: 360px;">
          <span class="input-group-text search-icon-addon"><i class="fas fa-search"></i></span>
          <input
            type="text"
            class="form-control locations-search-input micro-text"
            placeholder="Tìm theo tên tỉnh/thành, mã code, slogan..."
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event); pageIndex.set(0)">
        </div>
        <div class="micro-text text-secondary">
          <i class="fas fa-circle-info me-1 text-primary"></i>
          Ảnh đại diện & Slogan cập nhật tại đây sẽ đồng bộ ngay lập tức ra <strong>Trang chủ</strong> & <strong>Khám Phá Dải Đất Hình Chữ S</strong>.
        </div>
      </div>

      <!-- Table -->
      <div class="modern-card border-0 p-0 shadow-lg overflow-hidden position-relative mb-0 locations-table-wrapper">
        <div class="table-responsive">
          <table class="table table-modern align-middle mb-0">
            <thead>
              <tr>
                <th class="ps-3" style="width: 240px;">Tỉnh / Thành Phố</th>
                <th style="width: 310px;">Slogan Đặc Trưng & Mùa Đẹp</th>
                <th style="width: 110px;">Vùng Miền</th>
                <th class="text-center" style="width: 110px;">Cơ Sở / Đơn</th>
                <th class="text-center" style="width: 85px;">Nổi Bật</th>
                <th class="text-center" style="width: 115px;">Hiển Thị</th>
                <th *ngIf="canEdit" class="text-end pe-3" style="width: 120px;">Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let loc of paginatedDestinations()">
                <td class="ps-3">
                  <div class="d-flex align-items-center gap-2.5">
                    <img
                      [src]="loc.imageUrl"
                      [alt]="loc.cityName"
                      class="dest-thumb"
                      loading="lazy"
                      (error)="onThumbError($event)">
                    <div class="overflow-hidden">
                      <div class="fw-bold d-flex align-items-center gap-1.5">
                        <span>{{ loc.cityName }}</span>
                        <span class="badge-scope-pill scope-user font-monospace text-3xs">{{ loc.code }}</span>
                      </div>
                      <div class="text-secondary micro-text font-monospace">{{ loc.cityKey }}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <div class="dest-slogan-cell" [title]="loc.slogan">{{ loc.slogan || 'Chưa thiết lập slogan' }}</div>
                  <div class="text-secondary mt-1" style="font-size: 0.7rem;" *ngIf="loc.seasonLabel">
                    <i class="far fa-calendar me-1"></i>{{ loc.seasonLabel }}
                  </div>
                </td>
                <td>
                  <span class="badge-scope-pill scope-admin">{{ regionLabel(loc.region) }}</span>
                </td>
                <td class="text-center">
                  <div class="fw-bold font-monospace">{{ loc.hotelCount }} KS</div>
                  <div class="text-secondary" style="font-size: 0.7rem;">{{ loc.bookingVolume }} lượt đặt</div>
                </td>
                <td class="text-center">
                  <button
                    type="button"
                    [disabled]="!canEdit"
                    (click)="canEdit && togglePopular(loc)"
                    class="btn btn-link p-0 text-decoration-none shadow-none"
                    title="Đánh dấu điểm đến nổi bật">
                    <i [class]="loc.isPopular ? 'fas fa-star text-warning fs-6' : 'far fa-star text-secondary fs-6'"></i>
                  </button>
                </td>
                <td class="text-center">
                  <span class="status-pill" [ngClass]="loc.isActive ? 'status-active' : 'status-locked'">
                    <span class="status-dot" [ngClass]="loc.isActive ? 'active-dot' : 'locked-dot'"></span>
                    {{ loc.isActive ? 'ĐANG HIỆN' : 'TẠM ẨN' }}
                  </span>
                </td>
                <td *ngIf="canEdit" class="text-end pe-3">
                  <div class="d-inline-flex align-items-center gap-1">
                    <button type="button" class="btn-action-icon" title="Đổi ảnh & Slogan" (click)="openEditModal(loc)">
                      <i class="fas fa-pen-to-square"></i>
                    </button>
                    <button type="button" class="btn-action-icon" [title]="loc.isActive ? 'Tạm ẩn điểm đến' : 'Mở hiển thị'" (click)="toggleActive(loc)">
                      <i class="fas" [ngClass]="loc.isActive ? 'fa-eye-slash' : 'fa-eye'"></i>
                    </button>
                    <button type="button" class="btn-action-icon" title="Xóa" (click)="deleteDestination(loc)">
                      <i class="fas fa-trash"></i>
                    </button>
                  </div>
                </td>
              </tr>

              <tr *ngIf="!isLoading() && filteredDestinations().length === 0">
                <td [attr.colspan]="canEdit ? 7 : 6" class="text-center py-5 text-secondary">
                  <i class="fas fa-map-location-dot fs-1 mb-2 d-block opacity-25"></i>
                  Không tìm thấy tỉnh/thành nào phù hợp
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <app-table-pagination
          [totalItems]="filteredDestinations().length"
          [pageIndex]="pageIndex()"
          [pageSize]="pageSize()"
          itemLabel="tỉnh/thành"
          (pageIndexChange)="pageIndex.set($event)"
          (pageSizeChange)="pageSize.set($event); pageIndex.set(0)">
        </app-table-pagination>
      </div>
    </div>

    <!-- Modal Edit / Create Destination Photo & Slogan -->
    <div class="adm-backdrop" *ngIf="isModalOpen()" (click)="closeModal()">
      <div class="adm-dialog adm-dialog-lg" style="max-width: 860px;" (click)="$event.stopPropagation()">
        <div class="adm-header">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <span class="adm-head-ico"><i class="fas fa-map-location-dot"></i></span>
            <div class="min-w-0">
              <h5 class="adm-title">
                {{ editingId() ? ('Chỉnh sửa địa danh · ' + formData.cityName) : 'Thêm tỉnh / địa danh mới' }}
              </h5>
              <div class="adm-sub">Cập nhật ảnh danh thắng đặc trưng và slogan hiển thị trên Khám Phá Toàn Quốc & Trang chủ</div>
            </div>
          </div>
          <button type="button" class="adm-close" (click)="closeModal()" title="Đóng">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <div class="adm-body">
          <form id="adminDestinationForm" (ngSubmit)="saveDestination()">
            <div class="dest-edit-grid">
              <!-- Left Column: Form Inputs -->
              <div class="adm-card mb-0">
                <div class="row g-3">
                  <div class="col-12 col-sm-8">
                    <label class="adm-label">Tên Tỉnh / Thành Phố <span class="adm-req">*</span></label>
                    <input type="text" [(ngModel)]="formData.cityName" name="cityName" required class="adm-input" placeholder="VD: Hà Nội, Đà Nẵng, Lào Cai..."/>
                  </div>
                  <div class="col-12 col-sm-4">
                    <label class="adm-label">Mã Code <span class="adm-req">*</span></label>
                    <input type="text" [(ngModel)]="formData.code" name="code" required class="adm-input font-monospace text-uppercase" placeholder="HAN, DAD..."/>
                  </div>

                  <div class="col-12">
                    <label class="adm-label">Slogan / Mô tả đặc trưng <span class="adm-req">*</span></label>
                    <textarea
                      [(ngModel)]="formData.slogan"
                      name="slogan"
                      rows="3"
                      required
                      class="adm-input"
                      style="height: auto; padding-top: 9px; padding-bottom: 9px;"
                      placeholder="VD: Nghìn năm văn hiến, Hồ Hoàn Kiếm & nét thanh lịch 36 phố cổ..."></textarea>
                  </div>

                  <div class="col-12 col-sm-6">
                    <label class="adm-label">Vùng Miền</label>
                    <select [(ngModel)]="formData.region" name="region" class="adm-select">
                      <option value="NORTH">Miền Bắc</option>
                      <option value="CENTRAL">Miền Trung & Tây Nguyên</option>
                      <option value="SOUTH">Miền Nam & ĐBSCL</option>
                    </select>
                  </div>
                  <div class="col-12 col-sm-6">
                    <label class="adm-label">Mùa đẹp nhất</label>
                    <input type="text" [(ngModel)]="formData.seasonLabel" name="seasonLabel" class="adm-input" placeholder="VD: T11 – T4, Thu – Đông..."/>
                  </div>

                  <div class="col-12">
                    <label class="adm-label">Trải nghiệm nổi bật (phân cách bằng dấu phẩy)</label>
                    <input type="text" [(ngModel)]="formData.highlights" name="highlights" class="adm-input" placeholder="VD: Hồ Hoàn Kiếm, Phố cổ 36 phố phường, Ẩm thực đường phố"/>
                  </div>

                  <div class="col-12">
                    <label class="adm-label">URL Ảnh đại diện (tự điền khi Upload hoặc dán link)</label>
                    <input type="text" [(ngModel)]="formData.imageUrl" name="imageUrl" class="adm-input font-monospace" style="font-size: 0.76rem;" placeholder="http://localhost:8080/api/v1/media/images/destinations/..."/>
                  </div>

                  <div class="col-12 d-flex flex-wrap align-items-center gap-4 pt-1">
                    <label class="adm-check-row" for="destPopular">
                      <input type="checkbox" [(ngModel)]="formData.isPopular" id="destPopular" name="isPopular" class="form-check-input m-0"/>
                      <span>Điểm đến nổi bật (Hot)</span>
                    </label>
                    <label class="adm-check-row" for="destActive">
                      <input type="checkbox" [(ngModel)]="formData.isActive" id="destActive" name="isActive" class="form-check-input m-0"/>
                      <span>Hiển thị công khai trên sàn</span>
                    </label>
                  </div>
                </div>
              </div>

              <!-- Right Column: Live Card Preview & Direct Image Upload -->
              <div>
                <div class="adm-label mb-2">Xem trước thẻ tỉnh trên /destinations</div>
                <div class="dest-preview-card">
                  <img
                    [src]="formData.imageUrl || 'http://localhost:8080/api/v1/media/images/destinations/ha-noi.jpg'"
                    [alt]="formData.cityName || 'Preview'"
                    (error)="onThumbError($event)">
                  <div class="dest-preview-scrim"></div>
                  <div class="dest-preview-top">
                    <span class="dest-preview-pill"><i class="far fa-calendar me-1"></i>{{ formData.seasonLabel || 'Quanh năm' }}</span>
                    <span class="dest-preview-pill">{{ regionLabel(formData.region) }}</span>
                  </div>
                  <div class="dest-preview-bottom">
                    <h6>{{ formData.cityName || 'Tên tỉnh / thành phố' }}</h6>
                    <p>{{ formData.slogan || 'Nhập slogan đặc trưng để hiển thị sinh động trên bản đồ điểm đến...' }}</p>
                  </div>
                </div>

                <!-- Upload Photo Directly to Local Media Server -->
                <div class="dest-upload-drop">
                  <div class="min-w-0">
                    <div class="fw-bold" style="font-size: 0.78rem;">Tải ảnh đặc trưng mới lên Server</div>
                    <div class="text-secondary" style="font-size: 0.7rem;">
                      Lưu tại <code>images/destinations/{{ formData.cityKey || 'tinh-thanh' }}/</code> (JPG/PNG/WEBP ≤ 15MB)
                    </div>
                  </div>
                  <input
                    #destFileInput
                    type="file"
                    accept="image/*"
                    style="display: none;"
                    (change)="onUploadDestinationPhoto($event)">
                  <button
                    type="button"
                    class="dest-upload-btn"
                    [disabled]="isUploadingPhoto()"
                    (click)="destFileInput.click()">
                    <i class="fas" [ngClass]="isUploadingPhoto() ? 'fa-spinner fa-spin' : 'fa-cloud-arrow-up'"></i>
                    <span>{{ isUploadingPhoto() ? 'Đang tải...' : 'Chọn ảnh' }}</span>
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>

        <div class="adm-footer">
          <span class="adm-hint m-0">Thay đổi sẽ cập nhật trực tiếp vào PostgreSQL và đồng bộ ngay ra Storefront</span>
          <div class="d-flex align-items-center gap-2">
            <button type="button" (click)="closeModal()" class="adm-btn adm-btn-ghost">Hủy</button>
            <button type="submit" form="adminDestinationForm" class="adm-btn adm-btn-primary" [disabled]="isSaving() || isUploadingPhoto()">
              <i class="fas" [ngClass]="isSaving() ? 'fa-spinner fa-spin' : 'fa-check'"></i>
              <span>{{ isSaving() ? 'Đang lưu...' : 'Lưu thay đổi' }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class AdminLocationsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly apiBase = `${environment.apiUrl}/stay-manager/destinations`;
  private readonly uploadApi = `${environment.apiUrl}/media/images/upload`;

  @Input() canEdit = true;

  destinations = signal<DestinationProfileItem[]>([]);
  isLoading = signal<boolean>(false);
  isSaving = signal<boolean>(false);
  isUploadingPhoto = signal<boolean>(false);

  selectedFilter = signal<'ALL' | 'NORTH' | 'CENTRAL' | 'SOUTH' | 'POPULAR'>('ALL');
  searchQuery = signal<string>('');
  pageIndex = signal<number>(0);
  pageSize = signal<number>(10);

  popularCount = computed(() => this.destinations().filter(d => d.isPopular).length);
  totalCoveredHotels = computed(() => this.destinations().reduce((sum, d) => sum + (d.hotelCount || 0), 0));
  localPhotoCount = computed(() => this.destinations().filter(d => (d.imageUrl || '').includes('/media/images/destinations/')).length);

  filteredDestinations = computed(() => {
    const f = this.selectedFilter();
    const q = this.searchQuery().trim().toLowerCase();
    return this.destinations().filter(d => {
      if (f === 'POPULAR' && !d.isPopular) return false;
      if ((f === 'NORTH' || f === 'CENTRAL' || f === 'SOUTH') && d.region !== f) return false;
      if (q) {
        const hay = `${d.cityName} ${d.code} ${d.cityKey} ${d.slogan || ''} ${d.highlights || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  paginatedDestinations = computed(() => slicePage(this.filteredDestinations(), this.pageIndex(), this.pageSize()));

  isModalOpen = signal<boolean>(false);
  editingId = signal<number | null>(null);
  formData: Partial<DestinationProfileItem> = {};

  ngOnInit(): void {
    this.loadDestinations();
  }

  loadDestinations(): void {
    this.isLoading.set(true);
    this.http.get<DestinationProfileItem[]>(this.apiBase).subscribe({
      next: (rows) => {
        this.destinations.set(Array.isArray(rows) ? rows : []);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.toast.error('Không thể tải danh sách địa danh từ server.');
      }
    });
  }

  setFilter(f: 'ALL' | 'NORTH' | 'CENTRAL' | 'SOUTH' | 'POPULAR'): void {
    this.selectedFilter.set(f);
    this.pageIndex.set(0);
  }

  regionCount(region: 'NORTH' | 'CENTRAL' | 'SOUTH'): number {
    return this.destinations().filter(d => d.region === region).length;
  }

  regionLabel(region?: string): string {
    if (region === 'NORTH') return 'Miền Bắc';
    if (region === 'CENTRAL') return 'Miền Trung';
    return 'Miền Nam';
  }

  openCreateModal(): void {
    this.editingId.set(null);
    this.formData = {
      cityName: '',
      cityKey: '',
      code: '',
      region: 'NORTH',
      slogan: '',
      imageUrl: '',
      seasonLabel: 'Quanh năm',
      highlights: '',
      isPopular: false,
      isActive: true
    };
    this.isModalOpen.set(true);
  }

  openEditModal(loc: DestinationProfileItem): void {
    this.editingId.set(loc.id);
    this.formData = { ...loc };
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
  }

  onUploadDestinationPhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const slug = (this.formData.cityKey || this.slugify(this.formData.cityName || '') || 'custom');
    const fd = new FormData();
    fd.append('files', file);
    fd.append('category', `destinations/${slug}`);

    this.isUploadingPhoto.set(true);
    this.http.post<string[]>(this.uploadApi, fd).subscribe({
      next: (urls) => {
        if (Array.isArray(urls) && urls.length > 0) {
          this.formData.imageUrl = urls[0];
          this.toast.success('Đã tải ảnh đặc trưng lên server! Nhấn "Lưu thay đổi" để áp dụng.');
        }
        this.isUploadingPhoto.set(false);
        input.value = '';
      },
      error: (err) => {
        this.isUploadingPhoto.set(false);
        input.value = '';
        this.toast.error(err?.error?.error || 'Không thể tải ảnh lên server.');
      }
    });
  }

  saveDestination(): void {
    if (!this.formData.cityName?.trim()) {
      this.toast.warning('Vui lòng nhập tên Tỉnh / Thành phố.');
      return;
    }
    this.isSaving.set(true);
    const id = this.editingId();
    const req$ = id
      ? this.http.put<DestinationProfileItem>(`${this.apiBase}/${id}`, this.formData)
      : this.http.post<DestinationProfileItem>(this.apiBase, this.formData);

    req$.subscribe({
      next: () => {
        this.isSaving.set(false);
        this.toast.success(id ? 'Đã cập nhật ảnh & slogan địa danh thành công!' : 'Đã thêm địa danh mới thành công!');
        this.closeModal();
        this.loadDestinations();
      },
      error: (err) => {
        this.isSaving.set(false);
        this.toast.error(err?.error?.message || 'Không thể lưu địa danh.');
      }
    });
  }

  togglePopular(loc: DestinationProfileItem): void {
    const nextVal = !loc.isPopular;
    this.http.put(`${this.apiBase}/${loc.id}`, { isPopular: nextVal }).subscribe({
      next: () => {
        this.destinations.update(list => list.map(i => i.id === loc.id ? { ...i, isPopular: nextVal } : i));
        this.toast.success(nextVal ? `Đã đánh dấu ${loc.cityName} là Điểm đến nổi bật.` : `Đã bỏ nổi bật ${loc.cityName}.`);
      },
      error: () => this.toast.error('Không thể cập nhật trạng thái nổi bật.')
    });
  }

  toggleActive(loc: DestinationProfileItem): void {
    const nextVal = !loc.isActive;
    this.http.put(`${this.apiBase}/${loc.id}`, { isActive: nextVal }).subscribe({
      next: () => {
        this.destinations.update(list => list.map(i => i.id === loc.id ? { ...i, isActive: nextVal } : i));
        this.toast.success(nextVal ? `Đã mở hiển thị ${loc.cityName}.` : `Đã tạm ẩn ${loc.cityName} khỏi bản đồ.`);
      },
      error: () => this.toast.error('Không thể cập nhật trạng thái hiển thị.')
    });
  }

  deleteDestination(loc: DestinationProfileItem): void {
    if (!confirm(`Bạn có chắc muốn xóa cấu hình địa danh "${loc.cityName}"?`)) return;
    this.http.delete(`${this.apiBase}/${loc.id}`).subscribe({
      next: () => {
        this.destinations.update(list => list.filter(i => i.id !== loc.id));
        this.toast.success(`Đã xóa địa danh ${loc.cityName}.`);
      },
      error: () => this.toast.error('Không thể xóa địa danh.')
    });
  }

  onThumbError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img && !img.dataset['fallback']) {
      img.dataset['fallback'] = '1';
      img.src = `${environment.apiUrl}/media/images/destinations/ha-noi.jpg`;
    }
  }

  private slugify(val: string): string {
    return val
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}
