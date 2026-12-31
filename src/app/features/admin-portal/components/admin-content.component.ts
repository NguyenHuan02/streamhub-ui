import { Component, Input, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../core/services/toast.service';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';

export interface ContentBanner {
  id: string;
  dbId?: number;
  title: string;
  subtitle: string;
  placement: 'HERO_HOME' | 'DEALS_SECTION' | 'POPULAR_DESTINATIONS' | 'ANNOUNCEMENT_BAR' | 'POPUP_MODAL';
  targetUrl: string;
  imageUrl: string;
  buttonText: string;
  displayOrder: number;
  isActive: boolean;
  startDate: string;
  endDate: string;
  clicks: number;
  impressions: number;
}

@Component({
  selector: 'app-admin-content',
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
      box-shadow: 0 0 15px rgba(99, 102, 241, 0.25) !important;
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
      font-size: 1.1rem;
      flex-shrink: 0;
    }
    .kpi-label-text { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; color: #94a3b8; }
    .kpi-value-text { font-size: 1.45rem; font-weight: 800; color: #ffffff; line-height: 1.1; }

    .view-mode-segmented-pills {
      display: inline-flex;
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
      transition: all 0.18s ease;
    }
    .seg-pill-btn:hover { color: #ffffff; background: rgba(255, 255, 255, 0.05); }
    .seg-pill-btn.active {
      background: rgba(99, 102, 241, 0.22) !important;
      color: #ffffff !important;
      border: 1px solid rgba(99, 102, 241, 0.45) !important;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2) !important;
    }
    .seg-count-badge {
      font-size: 0.65rem;
      padding: 1px 6px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.08);
      color: #cbd5e1;
      font-weight: 700;
    }
    .seg-pill-btn.active .seg-count-badge { background: #6366f1 !important; color: #ffffff !important; }

    .search-icon-addon, .content-search-input {
      background-color: #0f172a;
      border-color: rgba(255, 255, 255, 0.1);
      color: #ffffff;
    }
    .content-search-input:focus {
      border-color: #6366f1;
      background-color: #0f172a;
      color: #ffffff;
    }
    .content-toolbar-divider { border-color: rgba(255, 255, 255, 0.08) !important; }

    .table-modern thead th {
      background: rgba(15, 23, 42, 0.85);
      color: #94a3b8;
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      padding: 12px 14px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .table-modern tbody tr { border-bottom: 1px solid rgba(255, 255, 255, 0.04); }
    .table-modern tbody tr:hover { background-color: rgba(255, 255, 255, 0.03); }
    .table-modern tbody td { padding: 11px 14px; font-size: 0.82rem; }

    .btn-action-icon {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.75rem;
      border: 1px solid transparent;
      background: rgba(255, 255, 255, 0.04);
      color: #94a3b8;
      transition: all 0.15s ease;
    }
    .btn-action-icon:hover { background: rgba(255, 255, 255, 0.12); color: #ffffff; }

    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 10px;
      border-radius: 20px;
      font-size: 0.72rem;
      font-weight: 600;
    }
    .status-pill.status-active { background: rgba(16, 185, 129, 0.1); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.25); }
    .status-pill.status-locked { background: rgba(239, 68, 68, 0.1); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.25); }

    /* LIGHT THEME */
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
      border: 1.5px solid #6366f1 !important;
      box-shadow: 0 4px 14px rgba(99, 102, 241, 0.16) !important;
    }
    :host-context(.light-mode) .kpi-card-minimal.kpi-active-pill .kpi-label-text,
    :host-context(body.theme-light) .kpi-card-minimal.kpi-active-pill .kpi-label-text { color: #4338ca !important; font-weight: 800 !important; }
    :host-context(.light-mode) .kpi-card-minimal.kpi-active-pill .kpi-value-text,
    :host-context(body.theme-light) .kpi-card-minimal.kpi-active-pill .kpi-value-text { color: #312e81 !important; }

    :host-context(.light-mode) .view-mode-segmented-pills,
    :host-context(body.theme-light) .view-mode-segmented-pills { background: #f1f5f9 !important; border: 1px solid #e2e8f0 !important; }
    :host-context(.light-mode) .seg-pill-btn,
    :host-context(body.theme-light) .seg-pill-btn { color: #64748b !important; background: transparent !important; }
    :host-context(.light-mode) .seg-pill-btn.active,
    :host-context(body.theme-light) .seg-pill-btn.active {
      background: linear-gradient(135deg, #4f46e5, #2563eb) !important;
      color: #ffffff !important;
      border: 1px solid #4338ca !important;
      box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3) !important;
      font-weight: 700 !important;
    }
    :host-context(.light-mode) .seg-pill-btn.active *,
    :host-context(body.theme-light) .seg-pill-btn.active * {
      color: #ffffff !important;
    }
    :host-context(.light-mode) .seg-count-badge,
    :host-context(body.theme-light) .seg-count-badge { background: #e2e8f0 !important; color: #475569 !important; }
    :host-context(.light-mode) .seg-pill-btn.active .seg-count-badge,
    :host-context(body.theme-light) .seg-pill-btn.active .seg-count-badge {
      background: rgba(255, 255, 255, 0.24) !important;
      color: #ffffff !important;
    }

    :host-context(.light-mode) .content-control-card,
    :host-context(body.theme-light) .content-control-card,
    :host-context(.light-mode) .content-table-wrapper,
    :host-context(body.theme-light) .content-table-wrapper {
      background: #ffffff !important;
      border: 1px solid #e2e8f0 !important;
    }
    :host-context(.light-mode) .content-toolbar-divider,
    :host-context(body.theme-light) .content-toolbar-divider { border-color: #e2e8f0 !important; }
    :host-context(.light-mode) .search-icon-addon,
    :host-context(body.theme-light) .search-icon-addon { background-color: #f8fafc !important; border-color: #cbd5e1 !important; color: #64748b !important; }
    :host-context(.light-mode) .content-search-input,
    :host-context(body.theme-light) .content-search-input { background-color: #ffffff !important; border-color: #cbd5e1 !important; color: #0f172a !important; }

    :host-context(.light-mode) .table-modern thead th,
    :host-context(body.theme-light) .table-modern thead th { background: #f8fafc !important; color: #475569 !important; border-bottom: 1px solid #e2e8f0 !important; }
    :host-context(.light-mode) .table-modern tbody tr,
    :host-context(body.theme-light) .table-modern tbody tr { border-bottom: 1px solid #f1f5f9 !important; }
    :host-context(.light-mode) .table-modern tbody tr:hover,
    :host-context(body.theme-light) .table-modern tbody tr:hover { background-color: #f8fafc !important; }
    :host-context(.light-mode) .table-modern tbody td,
    :host-context(body.theme-light) .table-modern tbody td { color: #334155 !important; border-bottom: 1px solid #f1f5f9 !important; }

    :host-context(.light-mode) .status-pill.status-active,
    :host-context(body.theme-light) .status-pill.status-active { background: #ecfdf5 !important; color: #047857 !important; border-color: #a7f3d0 !important; }
    :host-context(.light-mode) .status-pill.status-locked,
    :host-context(body.theme-light) .status-pill.status-locked { background: #fff1f2 !important; color: #be123c !important; border-color: #fecdd3 !important; }

    .cms-preview-card {
      position: relative;
      border-radius: 12px;
      overflow: hidden;
      min-height: 150px;
      background: linear-gradient(135deg, #0f172a 0%, #312e81 100%);
      border: 1px solid rgba(148, 163, 184, 0.25);
    }
    .cms-preview-img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      opacity: 0.55;
    }
    .cms-preview-overlay {
      position: relative;
      z-index: 1;
      padding: 16px 18px;
      background: linear-gradient(90deg, rgba(15, 23, 42, 0.86) 0%, rgba(15, 23, 42, 0.45) 100%);
      min-height: 150px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .cms-ann-preview {
      border-radius: 10px;
      padding: 10px 14px;
      background: #4f46e5;
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 0.78rem;
    }
    .cms-quick-chip {
      border: 1px solid rgba(148, 163, 184, 0.35);
      background: transparent;
      color: inherit;
      font-size: 0.7rem;
      padding: 2px 8px;
      border-radius: 999px;
      cursor: pointer;
    }
    .cms-quick-chip:hover {
      border-color: #6366f1;
      color: #6366f1;
    }
    .status-pill.status-scheduled { background: rgba(99, 102, 241, 0.14); color: #818cf8; border: 1px solid rgba(99, 102, 241, 0.3); }
    .status-pill.status-expired { background: rgba(148, 163, 184, 0.14); color: #94a3b8; border: 1px solid rgba(148, 163, 184, 0.3); }
    :host-context(.light-mode) .status-pill.status-scheduled,
    :host-context(body.theme-light) .status-pill.status-scheduled { background: #eef2ff !important; color: #4338ca !important; border-color: #c7d2fe !important; }
    :host-context(.light-mode) .status-pill.status-expired,
    :host-context(body.theme-light) .status-pill.status-expired { background: #f1f5f9 !important; color: #475569 !important; border-color: #cbd5e1 !important; }

    :host-context(.light-mode) .modal-box-modern,
    :host-context(body.theme-light) .modal-box-modern { background: #ffffff !important; border: 1px solid #e2e8f0 !important; }
    :host-context(.light-mode) .modal-close-btn,
    :host-context(body.theme-light) .modal-close-btn { filter: none !important; }
  `],
  template: `
    <!-- Top KPIs -->
    <div class="row g-3 mb-4">
      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="selectedPlacement() === 'ALL'"
          (click)="selectedPlacement.set('ALL')"
        >
          <div class="kpi-icon-minimal"><i class="fas fa-layer-group"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">TỔNG BANNER PLATFORM</div>
            <div class="kpi-value-text mt-1">{{ banners().length }}</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div 
          class="kpi-card-minimal cursor-pointer"
          [class.kpi-active-pill]="selectedScheduleFilter() === 'LIVE'"
          (click)="selectedScheduleFilter.set(selectedScheduleFilter() === 'LIVE' ? 'ALL' : 'LIVE'); pageIndex.set(0)"
        >
          <div class="kpi-icon-minimal"><i class="fas fa-broadcast-tower"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">ĐANG CHẠY LIVE</div>
            <div class="kpi-value-text mt-1">{{ liveBannersCount() }} <span class="micro-text fw-normal text-secondary">/ {{ banners().length }}</span></div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="kpi-card-minimal">
          <div class="kpi-icon-minimal"><i class="fas fa-eye"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">LƯỢT HIỂN THỊ (IMPR.)</div>
            <div class="kpi-value-text mt-1">{{ totalImpressions() | number }}</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="kpi-card-minimal">
          <div class="kpi-icon-minimal"><i class="fas fa-arrow-pointer"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">LƯỢT CLICK &amp; CTR</div>
            <div class="kpi-value-text mt-1">
              {{ totalClicks() | number }}
              <span class="micro-text fw-bold ms-1" style="color: #6366f1;">({{ overallCtr() }}%)</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Control Card -->
    <div class="modern-card mb-4 p-3 content-control-card">
      
      <!-- Toolbar Header -->
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3 pb-3 border-bottom content-toolbar-divider">
        
        <!-- All 5 Placement Segmented Pills -->
        <div class="view-mode-segmented-pills flex-wrap">
          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="selectedPlacement() === 'ALL'"
            (click)="selectedPlacement.set('ALL'); pageIndex.set(0)"
          >
            <i class="fas fa-layer-group"></i>
            <span>Tất cả</span>
            <span class="seg-count-badge">{{ banners().length }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="selectedPlacement() === 'HERO_HOME'"
            (click)="selectedPlacement.set('HERO_HOME'); pageIndex.set(0)"
          >
            <i class="fas fa-star"></i>
            <span>Hero Trang Chủ</span>
            <span class="seg-count-badge">{{ countByPlacement('HERO_HOME') }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="selectedPlacement() === 'DEALS_SECTION'"
            (click)="selectedPlacement.set('DEALS_SECTION'); pageIndex.set(0)"
          >
            <i class="fas fa-tags"></i>
            <span>Mục Ưu Đãi</span>
            <span class="seg-count-badge">{{ countByPlacement('DEALS_SECTION') }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="selectedPlacement() === 'POPULAR_DESTINATIONS'"
            (click)="selectedPlacement.set('POPULAR_DESTINATIONS'); pageIndex.set(0)"
          >
            <i class="fas fa-compass"></i>
            <span>Điểm Đến Hot</span>
            <span class="seg-count-badge">{{ countByPlacement('POPULAR_DESTINATIONS') }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="selectedPlacement() === 'ANNOUNCEMENT_BAR'"
            (click)="selectedPlacement.set('ANNOUNCEMENT_BAR'); pageIndex.set(0)"
          >
            <i class="fas fa-bullhorn"></i>
            <span>Thanh Thông Báo</span>
            <span class="seg-count-badge">{{ countByPlacement('ANNOUNCEMENT_BAR') }}</span>
          </button>

          <button 
            type="button"
            class="seg-pill-btn" 
            [class.active]="selectedPlacement() === 'POPUP_MODAL'"
            (click)="selectedPlacement.set('POPUP_MODAL'); pageIndex.set(0)"
          >
            <i class="fas fa-window-restore"></i>
            <span>Popup Vào Trang</span>
            <span class="seg-count-badge">{{ countByPlacement('POPUP_MODAL') }}</span>
          </button>
        </div>

        <!-- Global Actions -->
        <div class="d-flex align-items-center gap-2">
          <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3 micro-text fw-semibold" (click)="loadBanners()">
            <i class="fas fa-arrows-rotate me-1"></i> Làm mới
          </button>
          <button *ngIf="canEdit" class="btn btn-primary-minimal btn-sm rounded-pill px-3 micro-text fw-bold" (click)="openCreateModal()">
            <i class="fas fa-plus me-1"></i> Tạo Banner Mới
          </button>
        </div>
      </div>

      <!-- Filters & Search Bar -->
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div class="input-group input-group-sm modern-search-wrap" style="max-width: 340px;">
          <span class="input-group-text search-icon-addon">
            <i class="fas fa-search"></i>
          </span>
          <input 
            type="text" 
            class="form-control content-search-input micro-text" 
            placeholder="Tìm theo mã, tiêu đề, nút CTA, liên kết..." 
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event); pageIndex.set(0)"
          >
        </div>

        <div class="d-flex align-items-center gap-2">
          <select class="form-select form-select-sm content-search-input micro-text" style="width: auto; min-width: 165px;"
                  [ngModel]="selectedScheduleFilter()" (ngModelChange)="selectedScheduleFilter.set($event); pageIndex.set(0)">
            <option value="ALL">Mọi trạng thái lịch</option>
            <option value="LIVE">Đang chạy Live</option>
            <option value="SCHEDULED">Đã lên lịch (sắp chạy)</option>
            <option value="EXPIRED">Đã hết hạn</option>
            <option value="HIDDEN">Đang tạm ẩn</option>
          </select>
        </div>
      </div>

      <!-- Banners Table -->
      <div class="modern-card border-0 p-0 shadow-lg overflow-hidden position-relative mb-0 content-table-wrapper">
        <div class="table-responsive">
          <table class="table table-modern align-middle mb-0">
            <thead>
              <tr>
                <th class="ps-3" style="min-width: 260px;">Ảnh &amp; Nội Dung Banner</th>
                <th style="width: 155px;">Vị Trí Hiển Thị</th>
                <th style="width: 160px;">Lịch Hiển Thị</th>
                <th class="text-center" style="width: 105px;">Thứ Tự</th>
                <th class="text-center" style="width: 145px;">Hiệu Suất (CTR)</th>
                <th class="text-center" style="width: 120px;">Trạng Thái</th>
                <th class="text-end pe-3" style="width: 175px;">Hành Động</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let b of paginatedBanners()">
                <td class="ps-3">
                  <div class="d-flex align-items-center gap-2">
                    <img *ngIf="b.imageUrl" [src]="resolveImageUrl(b.imageUrl)" [alt]="b.title" class="rounded border border-secondary border-opacity-25 flex-shrink-0" style="width: 56px; height: 36px; object-fit: cover;" onerror="this.src='https://images.unsplash.com/photo-1566073771259-6a8506099945?w=500&auto=format&fit=crop&q=60'"/>
                    <div *ngIf="!b.imageUrl" class="rounded border border-secondary border-opacity-25 d-flex align-items-center justify-content-center flex-shrink-0" style="width: 56px; height: 36px; background: rgba(99,102,241,0.12); color: #6366f1;">
                      <i class="fas fa-bullhorn"></i>
                    </div>
                    <div class="overflow-hidden">
                      <div class="fw-bold text-truncate" style="max-width: 220px;" [title]="b.title">{{ b.title }}</div>
                      <div class="micro-text text-secondary text-truncate" style="max-width: 220px;">{{ b.subtitle || b.targetUrl }}</div>
                      <div class="d-flex align-items-center gap-1 mt-1">
                        <span class="font-monospace micro-text" style="color: #6366f1; font-weight: 700;">{{ b.id }}</span>
                        <span *ngIf="b.buttonText" class="micro-text text-secondary">· CTA: {{ b.buttonText }}</span>
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  <span class="badge-scope-pill scope-admin">
                    {{ getPlacementLabel(b.placement) }}
                  </span>
                  <div class="micro-text font-monospace text-secondary text-truncate mt-1" style="max-width: 145px;" [title]="b.targetUrl">
                    {{ b.targetUrl }}
                  </div>
                </td>
                <td class="micro-text font-monospace text-secondary">
                  <div>{{ b.startDate || 'Ngay lập tức' }}</div>
                  <div class="opacity-75">→ {{ b.endDate || 'Không giới hạn' }}</div>
                </td>
                <td class="text-center">
                  <div class="d-inline-flex align-items-center gap-1">
                    <span class="font-monospace fw-bold">#{{ b.displayOrder }}</span>
                    <ng-container *ngIf="canEdit">
                      <button type="button" class="btn-action-icon" style="width: 22px; height: 22px; font-size: 0.65rem;" title="Đẩy lên trước" [disabled]="b.displayOrder <= 1" (click)="nudgeOrder(b, -1)">
                        <i class="fas fa-chevron-up"></i>
                      </button>
                      <button type="button" class="btn-action-icon" style="width: 22px; height: 22px; font-size: 0.65rem;" title="Đẩy xuống sau" (click)="nudgeOrder(b, 1)">
                        <i class="fas fa-chevron-down"></i>
                      </button>
                    </ng-container>
                  </div>
                </td>
                <td class="text-center">
                  <div class="fw-bold micro-text font-monospace">{{ b.clicks | number }} <span class="text-secondary fw-normal">/ {{ b.impressions | number }}</span></div>
                  <div class="micro-text font-monospace" style="color: #6366f1; font-weight: 700;">CTR {{ getBannerCtr(b) }}%</div>
                </td>
                <td class="text-center">
                  <span class="status-pill"
                        [class.status-active]="getScheduleState(b) === 'LIVE'"
                        [class.status-scheduled]="getScheduleState(b) === 'SCHEDULED'"
                        [class.status-expired]="getScheduleState(b) === 'EXPIRED'"
                        [class.status-locked]="getScheduleState(b) === 'HIDDEN'">
                    <span class="status-dot" [ngClass]="getScheduleState(b) === 'LIVE' ? 'active-dot' : 'locked-dot'"></span>
                    {{ getScheduleStateLabel(b) }}
                  </span>
                </td>
                <td class="text-end pe-3">
                  <div class="d-inline-flex align-items-center gap-1">
                    <button type="button" class="btn-action-icon" title="Xem trước hiển thị trên Storefront" (click)="previewBanner.set(b)">
                      <i class="fas fa-desktop"></i>
                    </button>
                    <ng-container *ngIf="canEdit">
                      <button type="button" class="btn-action-icon" [title]="b.isActive ? 'Tạm ẩn' : 'Kích hoạt'" (click)="toggleActive(b)">
                        <i class="fas" [ngClass]="b.isActive ? 'fa-eye-slash' : 'fa-eye'"></i>
                      </button>
                      <button type="button" class="btn-action-icon" title="Nhân bản làm bản nháp" (click)="duplicateBanner(b)">
                        <i class="fas fa-copy"></i>
                      </button>
                      <button type="button" class="btn-action-icon" title="Chỉnh sửa" (click)="editBanner(b)">
                        <i class="fas fa-pencil"></i>
                      </button>
                      <button type="button" class="btn-action-icon" title="Xóa" (click)="deleteBanner(b.id)">
                        <i class="fas fa-trash"></i>
                      </button>
                    </ng-container>
                  </div>
                </td>
              </tr>

              <tr *ngIf="filteredBanners().length === 0">
                <td colspan="7" class="text-center py-5 text-secondary">
                  <i class="fas fa-inbox fs-1 mb-2 d-block opacity-25"></i>
                  Không tìm thấy banner hoặc nội dung phù hợp
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <app-table-pagination
          [totalItems]="filteredBanners().length"
          [pageIndex]="pageIndex()"
          [pageSize]="pageSize()"
          itemLabel="banner"
          (pageIndexChange)="pageIndex.set($event)"
          (pageSizeChange)="pageSize.set($event); pageIndex.set(0)">
        </app-table-pagination>
      </div>
    </div>

    <!-- Modal Create / Edit Banner -->
    <div class="adm-backdrop" *ngIf="isModalOpen()" (click)="closeModal()">
      <div class="adm-dialog adm-dialog-lg" (click)="$event.stopPropagation()">
        <div class="adm-header">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <span class="adm-head-ico"><i class="fas fa-pen-nib"></i></span>
            <div class="min-w-0">
              <h5 class="adm-title">{{ editingId() ? 'Chỉnh sửa banner CMS' : 'Tạo mới banner nền tảng' }}</h5>
              <div class="adm-sub">Cấu hình vị trí hiển thị, lịch chạy, hình ảnh, nút CTA và liên kết đích trên Storefront</div>
            </div>
          </div>
          <button type="button" class="adm-close" (click)="closeModal()" title="Đóng">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <div class="adm-body">
          <form id="adminBannerForm" (ngSubmit)="saveBanner()">
            <!-- Live Storefront Preview -->
            <div class="mb-3">
              <div class="adm-label mb-2">Xem trước trực tiếp trên Storefront ({{ getPlacementLabel(formData.placement || 'HERO_HOME') }})</div>
              <div *ngIf="formData.placement === 'ANNOUNCEMENT_BAR'" class="cms-ann-preview">
                <div class="text-truncate">
                  <i class="fas fa-bullhorn me-2"></i>
                  <strong>{{ formData.title || 'Tiêu đề thanh thông báo toàn sàn...' }}</strong>
                  <span *ngIf="formData.subtitle" class="ms-1 opacity-75">— {{ formData.subtitle }}</span>
                </div>
                <span class="badge bg-white text-dark rounded-pill px-2 py-1 flex-shrink-0" style="font-size: 0.7rem;">
                  {{ formData.buttonText || 'Xem Ngay' }}
                </span>
              </div>
              <div *ngIf="formData.placement !== 'ANNOUNCEMENT_BAR'" class="cms-preview-card">
                <img *ngIf="formData.imageUrl" [src]="resolveImageUrl(formData.imageUrl)" alt="Preview" class="cms-preview-img">
                <div class="cms-preview-overlay">
                  <div>
                    <span class="badge bg-primary rounded-pill mb-2" style="font-size: 0.66rem;">
                      {{ getPlacementLabel(formData.placement || 'HERO_HOME') }}
                    </span>
                    <div class="fw-bold text-white" style="font-size: 1rem;">{{ formData.title || 'Tiêu đề banner nổi bật...' }}</div>
                    <div class="small text-white-50 mt-1" style="max-width: 520px;">{{ formData.subtitle || 'Phụ đề / mô tả ngắn chiến dịch...' }}</div>
                  </div>
                  <div class="mt-3">
                    <span class="badge bg-white text-dark rounded-pill px-3 py-1.5 fw-bold" style="font-size: 0.74rem;">
                      {{ formData.buttonText || 'Khám Phá Ngay' }} <i class="fas fa-arrow-right ms-1"></i>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div class="adm-card">
              <div class="row g-3">
                <div class="col-12 col-md-8">
                  <label class="adm-label">Tiêu đề banner <span class="adm-req">*</span></label>
                  <input type="text" [(ngModel)]="formData.title" name="title" required class="adm-input" placeholder="VD: Khám phá mùa hè rực rỡ 2026 — Giảm 35%"/>
                </div>

                <div class="col-12 col-md-4">
                  <label class="adm-label">Chữ nút kêu gọi (CTA)</label>
                  <input type="text" [(ngModel)]="formData.buttonText" name="buttonText" class="adm-input" placeholder="VD: Khám Phá Ngay"/>
                </div>

                <div class="col-12">
                  <label class="adm-label">Phụ đề / mô tả ngắn</label>
                  <input type="text" [(ngModel)]="formData.subtitle" name="subtitle" class="adm-input" placeholder="Giảm tới 35% cho khách sạn, villa và homestay trên toàn quốc"/>
                </div>

                <div class="col-12 col-md-6">
                  <label class="adm-label">Vị trí hiển thị trên Storefront</label>
                  <select [(ngModel)]="formData.placement" name="placement" class="adm-select">
                    <option value="HERO_HOME">Hero Banner Trang Chủ</option>
                    <option value="DEALS_SECTION">Khu Vực Khuyến Mãi Hot</option>
                    <option value="POPULAR_DESTINATIONS">Điểm Đến Hấp Dẫn (Thịnh Hành)</option>
                    <option value="ANNOUNCEMENT_BAR">Thanh Thông Báo Toàn Sàn</option>
                    <option value="POPUP_MODAL">Popup Khuyến Mãi Khi Vào Trang</option>
                  </select>
                </div>

                <div class="col-12 col-md-2">
                  <label class="adm-label">Thứ tự</label>
                  <input type="number" [(ngModel)]="formData.displayOrder" name="displayOrder" class="adm-input font-monospace" min="1"/>
                </div>

                <div class="col-6 col-md-2">
                  <label class="adm-label">Từ ngày</label>
                  <input type="date" [(ngModel)]="formData.startDate" name="startDate" class="adm-input font-monospace"/>
                </div>

                <div class="col-6 col-md-2">
                  <label class="adm-label">Đến ngày</label>
                  <input type="date" [(ngModel)]="formData.endDate" name="endDate" class="adm-input font-monospace"/>
                </div>

                <!-- Image Upload + URL -->
                <div class="col-12" *ngIf="formData.placement !== 'ANNOUNCEMENT_BAR'">
                  <div class="d-flex align-items-center justify-content-between mb-1">
                    <label class="adm-label mb-0">Ảnh banner (Upload từ máy hoặc dán URL)</label>
                    <label class="cms-quick-chip mb-0" style="color: #6366f1; border-color: rgba(99,102,241,0.45);">
                      <i class="fas me-1" [ngClass]="uploadingImage() ? 'fa-spinner fa-spin' : 'fa-upload'"></i>
                      {{ uploadingImage() ? 'Đang tải ảnh...' : 'Tải ảnh từ máy (≤ 5MB)' }}
                      <input type="file" accept="image/*" hidden (change)="onUploadBannerImage($event)">
                    </label>
                  </div>
                  <input type="text" [(ngModel)]="formData.imageUrl" name="imageUrl" class="adm-input font-monospace" placeholder="https://images.unsplash.com/... hoặc dùng nút Tải ảnh từ máy"/>
                </div>

                <!-- Target URL + Quick Presets -->
                <div class="col-12">
                  <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
                    <label class="adm-label mb-0">Liên kết khi click (Target URL) <span class="adm-req">*</span></label>
                    <div class="d-flex flex-wrap gap-1">
                      <button type="button" class="cms-quick-chip" (click)="formData.targetUrl = '/search'">/search</button>
                      <button type="button" class="cms-quick-chip" (click)="formData.targetUrl = '/search?city=Đà Nẵng'">Đà Nẵng</button>
                      <button type="button" class="cms-quick-chip" (click)="formData.targetUrl = '/search?city=Phú Quốc'">Phú Quốc</button>
                      <button type="button" class="cms-quick-chip" (click)="formData.targetUrl = '/search?city=Đà Lạt'">Đà Lạt</button>
                      <button type="button" class="cms-quick-chip" (click)="formData.targetUrl = '/profile'">Hồ sơ VIP</button>
                      <button type="button" class="cms-quick-chip" (click)="formData.targetUrl = '/support'">CSKH</button>
                    </div>
                  </div>
                  <input type="text" [(ngModel)]="formData.targetUrl" name="targetUrl" required class="adm-input font-monospace" placeholder="/search?city=Đà Nẵng"/>
                </div>

                <div class="col-12 pt-1">
                  <label class="adm-check-row" for="bannerActive">
                    <input type="checkbox" [(ngModel)]="formData.isActive" id="bannerActive" name="isActive" class="form-check-input m-0"/>
                    <span>Kích hoạt hiển thị trên Storefront (trong khung lịch ngày đã chọn)</span>
                  </label>
                </div>
              </div>
            </div>
          </form>
        </div>

        <div class="adm-footer">
          <span class="adm-hint m-0">Các mục <span class="adm-req">*</span> là bắt buộc</span>
          <div class="d-flex align-items-center gap-2">
            <button type="button" (click)="closeModal()" class="adm-btn adm-btn-ghost">Hủy</button>
            <button type="submit" form="adminBannerForm" class="adm-btn adm-btn-primary" [disabled]="uploadingImage()">
              <i class="fas fa-check"></i>
              <span>Lưu &amp; Đồng bộ Storefront</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal: Read-Only Live Storefront Preview -->
    <div class="adm-backdrop" *ngIf="previewBanner() as pb" (click)="previewBanner.set(null)">
      <div class="adm-dialog adm-dialog-md" (click)="$event.stopPropagation()">
        <div class="adm-header">
          <div class="d-flex align-items-center gap-2">
            <span class="adm-head-ico"><i class="fas fa-desktop"></i></span>
            <div>
              <h5 class="adm-title">Xem trước hiển thị Storefront</h5>
              <div class="adm-sub font-monospace">{{ pb.id }} · {{ getPlacementLabel(pb.placement) }}</div>
            </div>
          </div>
          <button type="button" class="adm-close" (click)="previewBanner.set(null)"><i class="fas fa-xmark"></i></button>
        </div>
        <div class="adm-body">
          <div *ngIf="pb.placement === 'ANNOUNCEMENT_BAR'" class="cms-ann-preview mb-3">
            <div>
              <i class="fas fa-bullhorn me-2"></i>
              <strong>{{ pb.title }}</strong>
              <span *ngIf="pb.subtitle" class="ms-1 opacity-75">— {{ pb.subtitle }}</span>
            </div>
            <span class="badge bg-white text-dark rounded-pill px-2 py-1">{{ pb.buttonText || 'Xem Ngay' }}</span>
          </div>
          <div *ngIf="pb.placement !== 'ANNOUNCEMENT_BAR'" class="cms-preview-card mb-3" style="min-height: 200px;">
            <img *ngIf="pb.imageUrl" [src]="resolveImageUrl(pb.imageUrl)" [alt]="pb.title" class="cms-preview-img">
            <div class="cms-preview-overlay" style="min-height: 200px;">
              <div>
                <span class="badge bg-primary rounded-pill mb-2">{{ getPlacementLabel(pb.placement) }}</span>
                <h5 class="fw-bold text-white mb-1">{{ pb.title }}</h5>
                <p class="small text-white-50 mb-0">{{ pb.subtitle }}</p>
              </div>
              <div class="mt-3">
                <span class="badge bg-white text-dark rounded-pill px-3 py-2 fw-bold">
                  {{ pb.buttonText || 'Khám Phá Ngay' }} <i class="fas fa-arrow-right ms-1"></i>
                </span>
              </div>
            </div>
          </div>
          <div class="adm-card">
            <div class="adm-kv-row"><span class="adm-kv-k">Liên kết đích</span><span class="adm-kv-v font-monospace">{{ pb.targetUrl }}</span></div>
            <div class="adm-kv-row"><span class="adm-kv-k">Lịch hiển thị</span><span class="adm-kv-v font-monospace">{{ pb.startDate || '—' }} → {{ pb.endDate || '—' }}</span></div>
            <div class="adm-kv-row"><span class="adm-kv-k">Hiệu suất thực</span><span class="adm-kv-v font-monospace">{{ pb.clicks | number }} click / {{ pb.impressions | number }} lượt xem (CTR {{ getBannerCtr(pb) }}%)</span></div>
          </div>
        </div>
        <div class="adm-footer">
          <button type="button" class="adm-btn adm-btn-ghost" (click)="previewBanner.set(null)">Đóng</button>
          <button *ngIf="canEdit" type="button" class="adm-btn adm-btn-primary" (click)="previewBanner.set(null); editBanner(pb)">
            <i class="fas fa-pencil"></i> Chỉnh sửa
          </button>
        </div>
      </div>
    </div>
  `
})
export class AdminContentComponent implements OnInit {
  @Input() canEdit = true;
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);

  banners = signal<ContentBanner[]>([]);

  ngOnInit(): void {
    this.loadBanners();
  }

  loadBanners(): void {
    this.http.get<any[]>(`${environment.apiUrl}/stay-manager/cms/banners`).subscribe({
      next: rows => {
        const mapped: ContentBanner[] = (rows || []).map(r => ({
          id: r.code || `BN-${r.id}`,
          dbId: r.id,
          title: r.title || '',
          subtitle: r.subtitle || '',
          placement: (r.placement || 'HERO_HOME') as any,
          targetUrl: r.targetUrl || '/search',
          imageUrl: r.imageUrl || '',
          buttonText: r.buttonText || 'Khám Phá',
          displayOrder: r.displayOrder || 1,
          isActive: Boolean(r.isActive),
          startDate: r.startDate || '',
          endDate: r.endDate || '',
          clicks: Number(r.clicks || 0),
          impressions: Number(r.impressions || 0)
        }));
        this.banners.set(mapped);
      },
      error: () => {}
    });
  }

  selectedPlacement = signal<string>('ALL');
  selectedScheduleFilter = signal<'ALL' | 'LIVE' | 'SCHEDULED' | 'EXPIRED' | 'HIDDEN'>('ALL');
  searchQuery = signal<string>('');
  previewBanner = signal<ContentBanner | null>(null);
  uploadingImage = signal<boolean>(false);

  pageIndex = signal<number>(0);
  pageSize = signal<number>(10);

  heroCount = computed(() => this.banners().filter(b => b.placement === 'HERO_HOME').length);
  activeBannersCount = computed(() => this.banners().filter(b => b.isActive).length);
  liveBannersCount = computed(() => this.banners().filter(b => this.getScheduleState(b) === 'LIVE').length);
  totalImpressions = computed(() => this.banners().reduce((sum, b) => sum + b.impressions, 0));
  totalClicks = computed(() => this.banners().reduce((sum, b) => sum + b.clicks, 0));
  overallCtr = computed(() => {
    const impr = this.totalImpressions();
    if (!impr) return '0.0';
    return ((this.totalClicks() / impr) * 100).toFixed(1);
  });

  countByPlacement(p: string): number {
    return this.banners().filter(b => b.placement === p).length;
  }

  getBannerCtr(b: ContentBanner): string {
    if (!b.impressions) return '0.0';
    return ((b.clicks / b.impressions) * 100).toFixed(1);
  }

  getScheduleState(b: ContentBanner): 'LIVE' | 'SCHEDULED' | 'EXPIRED' | 'HIDDEN' {
    if (!b.isActive) return 'HIDDEN';
    const today = new Date().toISOString().slice(0, 10);
    if (b.startDate && b.startDate.slice(0, 10) > today) return 'SCHEDULED';
    if (b.endDate && b.endDate.slice(0, 10) < today) return 'EXPIRED';
    return 'LIVE';
  }

  getScheduleStateLabel(b: ContentBanner): string {
    switch (this.getScheduleState(b)) {
      case 'LIVE': return 'ĐANG CHẠY';
      case 'SCHEDULED': return 'LÊN LỊCH';
      case 'EXPIRED': return 'HẾT HẠN';
      default: return 'TẠM ẨN';
    }
  }

  resolveImageUrl(url?: string): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
    const origin = environment.apiUrl.replace(/\/api\/v1\/?$/, '');
    return `${origin}${url.startsWith('/') ? url : '/' + url}`;
  }

  filteredBanners = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const sf = this.selectedScheduleFilter();
    return this.banners().filter(b => {
      const matchPlacement = this.selectedPlacement() === 'ALL' || b.placement === this.selectedPlacement();
      const matchSchedule = sf === 'ALL' || this.getScheduleState(b) === sf;
      const matchSearch = !q ||
        b.id.toLowerCase().includes(q) ||
        b.title.toLowerCase().includes(q) ||
        (b.subtitle || '').toLowerCase().includes(q) ||
        (b.buttonText || '').toLowerCase().includes(q) ||
        b.targetUrl.toLowerCase().includes(q);
      return matchPlacement && matchSchedule && matchSearch;
    });
  });

  paginatedBanners = computed(() => slicePage(this.filteredBanners(), this.pageIndex(), this.pageSize()));

  getPlacementLabel(p: string): string {
    const map: Record<string, string> = {
      'HERO_HOME': 'Hero Trang Chủ',
      'DEALS_SECTION': 'Mục Ưu Đãi',
      'POPULAR_DESTINATIONS': 'Điểm Đến Hot',
      'ANNOUNCEMENT_BAR': 'Thanh Thông Báo',
      'POPUP_MODAL': 'Popup Vào Trang'
    };
    return map[p] || p;
  }

  isModalOpen = signal(false);
  editingId = signal<string | null>(null);

  formData: Partial<ContentBanner> = {
    title: '',
    subtitle: '',
    placement: 'HERO_HOME',
    targetUrl: '/search',
    imageUrl: '',
    buttonText: 'Khám Phá Ngay',
    displayOrder: 1,
    startDate: '',
    endDate: '',
    isActive: true
  };

  openCreateModal(): void {
    const today = new Date().toISOString().slice(0, 10);
    const next6m = new Date();
    next6m.setMonth(next6m.getMonth() + 6);
    this.editingId.set(null);
    this.editingDbId.set(null);
    this.formData = {
      title: '',
      subtitle: '',
      placement: this.selectedPlacement() !== 'ALL' ? (this.selectedPlacement() as any) : 'HERO_HOME',
      targetUrl: '/search',
      imageUrl: '',
      buttonText: 'Khám Phá Ngay',
      displayOrder: this.banners().length + 1,
      startDate: today,
      endDate: next6m.toISOString().slice(0, 10),
      isActive: true
    };
    this.isModalOpen.set(true);
  }

  editingDbId = signal<number | null>(null);

  editBanner(b: ContentBanner): void {
    this.editingId.set(b.id);
    this.editingDbId.set(b.dbId ?? null);
    this.formData = { ...b };
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
  }

  onUploadBannerImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    this.uploadingImage.set(true);
    this.http.post<{ url: string; filename: string }>(`${environment.apiUrl}/stay-manager/cms/banners/upload`, fd).subscribe({
      next: res => {
        this.uploadingImage.set(false);
        this.formData.imageUrl = res.url;
        this.toast.success('Đã tải ảnh banner lên máy chủ!');
        input.value = '';
      },
      error: err => {
        this.uploadingImage.set(false);
        this.toast.error(err?.error?.message || 'Không thể tải ảnh banner lên.');
        input.value = '';
      }
    });
  }

  nudgeOrder(b: ContentBanner, delta: number): void {
    if (!b.dbId) return;
    const nextOrder = Math.max(1, (b.displayOrder || 1) + delta);
    this.http.put<any>(`${environment.apiUrl}/stay-manager/cms/banners/${b.dbId}/order`, { displayOrder: nextOrder }).subscribe({
      next: () => {
        this.toast.success(`Đã cập nhật thứ tự hiển thị #${nextOrder} cho ${b.id}.`);
        this.loadBanners();
      },
      error: err => this.toast.error(err?.error?.message || 'Không thể cập nhật thứ tự.')
    });
  }

  duplicateBanner(b: ContentBanner): void {
    if (!b.dbId) return;
    this.http.post<any>(`${environment.apiUrl}/stay-manager/cms/banners/${b.dbId}/duplicate`, {}).subscribe({
      next: created => {
        this.toast.success(`Đã nhân bản thành bản nháp [${created.code || 'mới'}] (đang tạm ẩn).`);
        this.loadBanners();
      },
      error: err => this.toast.error(err?.error?.message || 'Không thể nhân bản banner.')
    });
  }

  saveBanner(): void {
    if (!this.formData.title?.trim()) {
      this.toast.warning('Vui lòng nhập tiêu đề banner.');
      return;
    }
    const payload = {
      title: this.formData.title.trim(),
      subtitle: this.formData.subtitle || '',
      placement: this.formData.placement || 'HERO_HOME',
      targetUrl: this.formData.targetUrl || '/search',
      imageUrl: this.formData.placement === 'ANNOUNCEMENT_BAR' ? '' : (this.formData.imageUrl || ''),
      buttonText: this.formData.buttonText || 'Khám Phá Ngay',
      displayOrder: Number(this.formData.displayOrder || 1),
      startDate: this.formData.startDate || '',
      endDate: this.formData.endDate || '',
      isActive: Boolean(this.formData.isActive)
    };

    const dbId = this.editingDbId();
    if (this.editingId() && dbId) {
      this.http.put<any>(`${environment.apiUrl}/stay-manager/cms/banners/${dbId}`, payload).subscribe({
        next: () => {
          this.toast.success('Đã cập nhật banner CMS vào cơ sở dữ liệu!');
          this.loadBanners();
          this.closeModal();
        },
        error: err => this.toast.error(err?.error?.message || 'Không thể cập nhật banner.')
      });
    } else {
      this.http.post<any>(`${environment.apiUrl}/stay-manager/cms/banners`, payload).subscribe({
        next: () => {
          this.toast.success('Đã tạo banner CMS mới và đồng bộ lên Storefront!');
          this.loadBanners();
          this.closeModal();
        },
        error: err => this.toast.error(err?.error?.message || 'Không thể tạo banner.')
      });
    }
  }

  toggleActive(b: ContentBanner): void {
    if (!b.dbId) return;
    this.http.put<any>(`${environment.apiUrl}/stay-manager/cms/banners/${b.dbId}/toggle`, {}).subscribe({
      next: updated => {
        this.banners.update(list => list.map(item => item.dbId === b.dbId ? { ...item, isActive: Boolean(updated.isActive) } : item));
        this.toast.success(`Banner [${b.id}] đã ${updated.isActive ? 'KÍCH HOẠT' : 'ẨN'}.`);
      },
      error: err => this.toast.error(err?.error?.message || 'Không thể đổi trạng thái banner.')
    });
  }

  deleteBanner(id: string): void {
    const target = this.banners().find(b => b.id === id);
    if (!target || !target.dbId) return;
    if (confirm('Bạn có chắc chắn muốn xóa banner nội dung này khỏi hệ thống?')) {
      this.http.delete(`${environment.apiUrl}/stay-manager/cms/banners/${target.dbId}`).subscribe({
        next: () => {
          this.banners.update(list => list.filter(b => b.dbId !== target.dbId));
          this.toast.success(`Đã xóa banner [${id}] khỏi cơ sở dữ liệu.`);
        },
        error: err => this.toast.error(err?.error?.message || 'Không thể xóa banner.')
      });
    }
  }
}
