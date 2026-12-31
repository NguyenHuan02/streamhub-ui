import { Component, Input, Output, EventEmitter, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../core/services/toast.service';
import { LocationService, LocationProvince, LocationWard, LocationStats } from '../../../core/services/location.service';
import { VipLoyaltyService, VipTierSpec, VipPassSpec } from '../../../core/services/vip-loyalty.service';
import { TablePaginationComponent } from '../../../shared/components/table-pagination.component';

export type CampaignFeatureType =
  | 'ALL_FEATURES'
  | 'ROOM_BOOKING'
  | 'LONG_TERM_LEASE'
  | 'SERVICE_ADDON'
  | 'FLASH_DEAL'
  | 'FIRST_BOOKING'
  | 'VIP_LOYALTY';

export type CampaignGeoScopeType = 'ALL_VIETNAM' | 'BY_REGION' | 'BY_PROVINCE' | 'BY_PROPERTY';
export type VietnamRegionCode = 'NORTH' | 'CENTRAL' | 'SOUTH';

export interface SystemPropertyOption {
  id: number;
  name: string;
  propertyType: string;
  city: string;
  address?: string;
  totalRooms?: number;
}

export interface AdminPromotionItem {
  id: number;
  campaignName: string;
  description?: string;
  code: string;
  discountPercent: number;
  maxDiscount: number;
  minBookingValue: number;
  validFrom: string;
  validTo: string;
  eligibleScope: string;
  targetFeature?: CampaignFeatureType;
  geoScopeType?: CampaignGeoScopeType;
  targetRegions?: VietnamRegionCode[];
  targetProvinceCodes?: string[];
  targetProvinceNames?: string[];
  targetWardCodes?: string[];
  targetWardNames?: string[];
  targetPropertyIds?: number[];
  targetPropertyNames?: string[];
  targetPropertyTypes?: string[];
  usageLimit: number;
  usedCount: number;
  budgetTotal: number;
  stackableWithVip?: boolean;
  status: 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'PAUSED';
}

interface ProvinceWithRegion extends LocationProvince {
  region: VietnamRegionCode;
  legacyAliases: string;
  mergedHint: string;
}

const MERGED_PROVINCE_HINTS: Record<string, string> = {
  '31': '+Hải Dương',
  '24': '+Bắc Giang',
  '33': '+Thái Bình',
  '37': '+Hà Nam, Nam Định',
  '25': '+Vĩnh Phúc, Hoà Bình',
  '19': '+Bắc Kạn',
  '08': '+Hà Giang',
  '15': '+Yên Bái, Sapa',
  '44': '+Quảng Bình',
  '48': '+Quảng Nam, Hội An',
  '51': '+Kon Tum',
  '52': '+Bình Định, Quy Nhơn',
  '66': '+Phú Yên',
  '56': '+Ninh Thuận, Nha Trang',
  '68': '+Bình Thuận, Đắk Nông, Đà Lạt',
  '79': '+Bình Dương, BR-VT',
  '75': '+Bình Phước',
  '80': '+Long An',
  '92': '+Sóc Trăng, Hậu Giang',
  '82': '+Tiền Giang',
  '86': '+Bến Tre, Trà Vinh',
  '91': '+Kiên Giang, Phú Quốc',
  '96': '+Bạc Liêu'
};

const NORTH_CODES = new Set(['01', '04', '08', '11', '12', '14', '15', '19', '20', '22', '24', '25', '31', '33', '37']);
const CENTRAL_CODES = new Set(['38', '40', '42', '44', '46', '48', '51', '52', '56', '66', '68']);

const LEGACY_SEARCH_ALIASES: Record<string, string> = {
  '01': 'ha noi hanoi hn',
  '31': 'hai phong hai duong cat ba',
  '22': 'quang ninh ha long halong',
  '24': 'bac ninh bac giang',
  '33': 'hung yen thai binh',
  '37': 'ninh binh ha nam nam dinh',
  '25': 'phu tho vinh phuc hoa binh tam dao',
  '19': 'thai nguyen bac kan',
  '08': 'tuyen quang ha giang',
  '15': 'lao cai yen bai sapa sa pa',
  '14': 'son la moc chau',
  '44': 'quang tri quang binh phong nha',
  '46': 'hue thua thien hue',
  '48': 'da nang quang nam hoi an',
  '51': 'quang ngai kon tum mang den',
  '52': 'gia lai binh dinh quy nhon',
  '66': 'dak lak phu yen buon ma thuot',
  '56': 'khanh hoa ninh thuan nha trang cam ranh',
  '68': 'lam dong dak nong binh thuan da lat dalat phan thiet mui ne',
  '79': 'ho chi minh tphcm sai gon binh duong ba ria vung tau con dao',
  '75': 'dong nai binh phuoc bien hoa',
  '80': 'tay ninh long an',
  '92': 'can tho soc trang hau giang',
  '82': 'dong thap tien giang my tho',
  '86': 'vinh long ben tre tra vinh',
  '91': 'an giang kien giang phu quoc ha tien',
  '96': 'ca mau bac lieu'
};

@Component({
  selector: 'app-admin-promotions',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  styleUrl: '../admin-portal.css',
  template: `
    <!-- MODULE SECTION SWITCH: CAMPAIGNS vs VIP CONFIG -->
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
      <div class="view-mode-segmented-pills">
        <button type="button" class="seg-pill-btn"
          [class.active]="activeSection() === 'CAMPAIGNS'"
          (click)="setActiveSection('CAMPAIGNS')">
          <i class="fas fa-bullhorn"></i>
          <span>Chiến dịch &amp; Mã ưu đãi</span>
          <span class="seg-count-badge">{{ totalPromotionsCount() }}</span>
        </button>
        <button type="button" class="seg-pill-btn"
          [class.active]="activeSection() === 'VIP_CONFIG'"
          (click)="setActiveSection('VIP_CONFIG')">
          <i class="fas fa-crown"></i>
          <span>Cấu hình Hạng &amp; Gói VIP</span>
        </button>
      </div>
      <div *ngIf="activeSection() === 'VIP_CONFIG' && vipConfigMeta().updatedBy" class="micro-text text-muted">
        Cập nhật lần cuối bởi <strong>{{ vipConfigMeta().updatedBy }}</strong>
        <span *ngIf="vipConfigMeta().updatedAt"> · {{ vipConfigMeta().updatedAt | date:'dd/MM/yyyy HH:mm' }}</span>
      </div>
    </div>

    <!-- ================================================================
         SECTION B: MANUAL VIP TIERS, CAPS, QUOTAS & PASS PACKAGES CONFIG
         ================================================================ -->
    <div *ngIf="activeSection() === 'VIP_CONFIG'" class="d-flex flex-column gap-4">
      <div class="modern-card p-4">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 pb-3 mb-4 border-bottom promo-toolbar-divider">
          <div>
            <h5 class="fw-bold mb-1">Chính sách Chiết khấu VIP, Hạn mức &amp; Gói VIP kỳ hạn</h5>
            <div class="micro-text text-muted">
              Admin có thể tùy chỉnh thủ công toàn bộ điều kiện lên hạng, trần giảm/đơn, hạn mức số đơn VIP mỗi tháng và bảng giá gói VIP. Mọi thay đổi áp dụng tức thì lên hóa đơn đặt phòng.
            </div>
          </div>
          <div *ngIf="canEdit" class="d-flex align-items-center gap-2">
            <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3 micro-text fw-semibold"
              [disabled]="savingVipConfig()" (click)="resetVipConfig()">
              <i class="fas fa-rotate-left me-1"></i> Mặc định
            </button>
            <button type="button" class="btn btn-primary-minimal btn-sm rounded-pill px-4 micro-text fw-bold"
              [disabled]="savingVipConfig()" (click)="saveVipConfig()">
              <i class="fas me-1" [ngClass]="savingVipConfig() ? 'fa-spinner fa-spin' : 'fa-save'"></i>
              Lưu cấu hình VIP
            </button>
          </div>
        </div>

        <div *ngIf="loadingVipConfig()" class="text-center py-5 text-muted micro-text">
          <i class="fas fa-spinner fa-spin me-2"></i>Đang tải cấu hình VIP từ máy chủ...
        </div>

        <ng-container *ngIf="!loadingVipConfig()">
          <!-- Global Discount Cap -->
          <div class="builder-section mb-4">
            <div class="row align-items-center g-3">
              <div class="col-md-8">
                <div class="fw-bold small mb-1">Trần tổng chiết khấu tối đa trên mỗi hóa đơn (Global Cap)</div>
                <div class="micro-text text-muted">
                  Dù khách vừa có VIP vừa áp mã khuyến mãi (cộng dồn nối tiếp), tổng số tiền giảm không bao giờ vượt quá tỷ lệ % này của giá phòng gốc để bảo vệ biên lợi nhuận của chủ cơ sở và sàn.
                </div>
              </div>
              <div class="col-md-4 d-flex align-items-center justify-content-md-end gap-2">
                <label class="micro-text fw-bold text-muted mb-0">Trần tối đa (%):</label>
                <input type="number" min="5" max="80" class="form-control form-control-sm promo-search-input font-monospace text-center"
                  style="width: 90px;" [disabled]="!canEdit"
                  [(ngModel)]="vipConfigForm.globalMaxDiscountPercent">
              </div>
            </div>
          </div>

          <!-- VIP Tiers Table -->
          <div class="mb-4">
            <div class="fw-bold small mb-2">1. Cấu hình 4 Hạng VIP (Điều kiện cày chay, % giảm, trần/đơn &amp; lượt/tháng)</div>
            <div class="table-responsive">
              <table class="table table-modern align-middle mb-0">
                <thead>
                  <tr>
                    <th class="ps-3">Hạng VIP</th>
                    <th style="width: 135px;">Chuyến CHECKED_OUT</th>
                    <th style="width: 175px;">Chi tiêu tối thiểu (đ)</th>
                    <th style="width: 110px;">Giảm (%)</th>
                    <th style="width: 165px;">Trần giảm / đơn (đ)</th>
                    <th style="width: 160px;">Lượt VIP / tháng <span class="fw-normal text-muted">(-1 = KGH)</span></th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let t of editableVipTiers()">
                    <td class="ps-3">
                      <div class="fw-bold small">{{ t.name }}</div>
                      <div class="micro-text text-muted font-monospace">{{ t.code }} · {{ (t.minSpentVnd / 10000) | number:'1.0-0' }} điểm</div>
                    </td>
                    <td>
                      <input type="number" min="1" class="form-control form-control-sm promo-search-input font-monospace"
                        [disabled]="!canEdit" [(ngModel)]="t.minTrips">
                    </td>
                    <td>
                      <input type="number" min="0" step="1000000" class="form-control form-control-sm promo-search-input font-monospace"
                        [disabled]="!canEdit" [(ngModel)]="t.minSpentVnd">
                    </td>
                    <td>
                      <input type="number" min="0" max="50" class="form-control form-control-sm promo-search-input font-monospace"
                        [disabled]="!canEdit" [(ngModel)]="t.autoDiscountPercent">
                    </td>
                    <td>
                      <input type="number" min="0" step="50000" class="form-control form-control-sm promo-search-input font-monospace"
                        [disabled]="!canEdit" [(ngModel)]="t.maxDiscountPerBookingVnd">
                    </td>
                    <td>
                      <input type="number" min="-1" class="form-control form-control-sm promo-search-input font-monospace"
                        [disabled]="!canEdit" [(ngModel)]="t.monthlyVipDiscountLimit">
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Dynamic VIP Pass Packages — 3-Column Square Card Grid + Modal Editor -->
          <div>
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <div>
                <div class="fw-bold small">2. Quản lý động các Gói VIP kỳ hạn (Fast-Track Pass)</div>
                <div class="micro-text text-muted">Nhấn vào từng thẻ gói để mở popup chỉnh sửa chi tiết, hoặc thêm mới gói kỳ hạn bất kỳ.</div>
              </div>
              <button *ngIf="canEdit" type="button" class="btn btn-primary-minimal btn-sm rounded-pill px-3 micro-text fw-bold" (click)="openCreateVipPassModal()">
                <i class="fas fa-plus me-1"></i> Thêm gói VIP mới
              </button>
            </div>

            <div class="row g-3">
              <div class="col-12 col-md-6 col-xl-4" *ngFor="let p of vipConfigForm.passes; let idx = index">
                <div class="vip-pass-admin-tile h-100 d-flex flex-column justify-content-between"
                  [style.cursor]="canEdit ? 'pointer' : 'default'"
                  (click)="canEdit && openEditVipPassModal(idx)"
                  [title]="canEdit ? 'Nhấn để chỉnh sửa gói VIP này' : 'Chế độ chỉ xem'">
                  <div>
                    <div class="d-flex align-items-center justify-content-between gap-2 mb-3">
                      <span class="badge bg-primary bg-opacity-10 text-primary font-monospace micro-text px-2 py-1">{{ p.targetTier }}</span>
                      <span class="micro-text text-muted font-monospace fw-semibold">{{ p.passCode }}</span>
                    </div>

                    <div class="fw-bold mb-1 vip-tile-title">{{ p.name || 'Gói VIP chưa đặt tên' }}</div>
                    <div class="vip-tile-price mb-2">
                      {{ p.priceVnd | number:'1.0-0' }}đ
                      <span class="micro-text text-muted fw-normal">/ {{ p.durationMonths }} tháng</span>
                    </div>

                    <p class="micro-text text-muted mb-3" style="line-height: 1.45;">{{ p.tagline }}</p>

                    <ul *ngIf="p.benefits && p.benefits.length > 0" class="list-unstyled d-flex flex-column gap-1 mb-3 micro-text">
                      <li *ngFor="let b of p.benefits | slice:0:3" class="d-flex align-items-start gap-2">
                        <i class="fas fa-check text-primary mt-1" style="font-size: 0.68rem;"></i>
                        <span>{{ b }}</span>
                      </li>
                      <li *ngIf="p.benefits.length > 3" class="text-muted" style="font-size: 0.7rem;">
                        +{{ p.benefits.length - 3 }} đặc quyền khác...
                      </li>
                    </ul>
                  </div>

                  <div class="d-flex align-items-center justify-content-between pt-2 border-top promo-toolbar-divider">
                    <span class="micro-text fw-semibold" [class.text-primary]="(p.bonusPoints || 0) > 0" [class.text-muted]="!(p.bonusPoints > 0)">
                      {{ (p.bonusPoints || 0) > 0 ? ('Quà +' + (p.bonusPoints | number) + ' điểm') : 'Ưu đãi kỳ hạn' }}
                    </span>
                    <span *ngIf="canEdit" class="micro-text fw-semibold text-primary">
                      Chỉnh sửa <i class="fas fa-pen ms-1" style="font-size: 0.68rem;"></i>
                    </span>
                  </div>
                </div>
              </div>

              <!-- Add New Package Square Tile -->
              <div *ngIf="canEdit" class="col-12 col-md-6 col-xl-4">
                <button type="button" class="vip-pass-add-tile w-100 h-100" (click)="openCreateVipPassModal()">
                  <span class="vip-pass-add-ico"><i class="fas fa-plus"></i></span>
                  <span class="fw-bold small mt-2">Thêm gói VIP mới</span>
                  <span class="micro-text text-muted mt-1">Tạo gói 1 tháng, Kim Cương hoặc ưu đãi lễ Tết</span>
                </button>
              </div>
            </div>
          </div>
        </ng-container>
      </div>

      <!-- MODAL: CREATE / EDIT VIP PASS PACKAGE -->
      <div class="adm-backdrop" *ngIf="vipPassModalOpen()" (click)="closeVipPassModal()">
        <div class="adm-dialog adm-dialog-md" (click)="$event.stopPropagation()">
          <div class="adm-header">
            <div class="d-flex align-items-center gap-3 min-w-0">
              <span class="adm-head-ico"><i class="fas fa-crown"></i></span>
              <div class="min-w-0">
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <h5 class="adm-title text-truncate">{{ vipPassDraft.name || 'Thiết lập gói VIP kỳ hạn' }}</h5>
                  <span class="adm-pill accent font-monospace">
                    {{ editingPassIndex() !== null ? 'CHỈNH SỬA' : 'TẠO MỚI' }}
                  </span>
                </div>
                <div class="adm-sub">Cấu hình giá gói, thời hạn và danh sách đặc quyền hội viên VIP</div>
              </div>
            </div>
            <button type="button" class="adm-close" (click)="closeVipPassModal()" title="Đóng">
              <i class="fas fa-xmark"></i>
            </button>
          </div>

          <div class="adm-body">
            <div class="adm-card">
              <div class="row g-3">
                <div class="col-12 col-sm-5">
                  <label class="adm-label">Mã gói <span class="adm-req">*</span></label>
                  <input type="text" class="adm-input font-monospace text-uppercase"
                    [(ngModel)]="vipPassDraft.passCode" placeholder="VD: GOLD_1M, DIAMOND_12M">
                </div>
                <div class="col-12 col-sm-7">
                  <label class="adm-label">Tên gói hiển thị <span class="adm-req">*</span></label>
                  <input type="text" class="adm-input"
                    [(ngModel)]="vipPassDraft.name" placeholder="VD: Gói VIP Vàng 6 Tháng">
                </div>

                <div class="col-6 col-sm-4">
                  <label class="adm-label">Hạng áp dụng</label>
                  <select class="adm-select"
                    [(ngModel)]="vipPassDraft.targetTier" (ngModelChange)="syncPassBenefitsFromTier(vipPassDraft)">
                    <option value="SILVER">SILVER (VIP Bạc)</option>
                    <option value="GOLD">GOLD (VIP Vàng)</option>
                    <option value="PLATINUM">PLATINUM (Bạch Kim)</option>
                    <option value="DIAMOND">DIAMOND (Kim Cương)</option>
                  </select>
                </div>
                <div class="col-6 col-sm-2">
                  <label class="adm-label">Số tháng</label>
                  <input type="number" min="1" max="36" class="adm-input font-monospace"
                    [(ngModel)]="vipPassDraft.durationMonths">
                </div>
                <div class="col-6 col-sm-3">
                  <label class="adm-label">Giá gói (đ)</label>
                  <input type="number" min="10000" step="10000" class="adm-input font-monospace"
                    [(ngModel)]="vipPassDraft.priceVnd">
                </div>
                <div class="col-6 col-sm-3">
                  <label class="adm-label">Điểm quà tặng</label>
                  <input type="number" min="0" max="5000" class="adm-input font-monospace"
                    [(ngModel)]="vipPassDraft.bonusPoints">
                </div>

                <div class="col-12">
                  <label class="adm-label">Mô tả ngắn</label>
                  <input type="text" class="adm-input"
                    [(ngModel)]="vipPassDraft.tagline" placeholder="Mô tả hiển thị trên thẻ gói VIP ngoài trang cá nhân user...">
                </div>

                <div class="col-12">
                  <div class="d-flex align-items-center justify-content-between mb-1 flex-wrap gap-2">
                    <label class="adm-label m-0">Danh sách đặc quyền (mỗi dòng 1 quyền lợi)</label>
                    <button type="button" class="btn btn-link btn-sm p-0 micro-text text-decoration-none fw-semibold"
                      style="color: var(--am-accent);"
                      (click)="syncPassBenefitsFromTier(vipPassDraft)">
                      <i class="fas fa-wand-magic-sparkles me-1"></i>Lấy tự động theo hạng {{ vipPassDraft.targetTier }}
                    </button>
                  </div>
                  <textarea rows="4" class="adm-textarea"
                    [(ngModel)]="vipPassDraft.benefitsText"
                    placeholder="Giảm tự động 5% mọi đơn đặt phòng&#10;Nhận phòng sớm / trả phòng muộn 2 giờ..."></textarea>
                </div>
              </div>
            </div>
          </div>

          <div class="adm-footer">
            <div>
              <button *ngIf="editingPassIndex() !== null" type="button" class="adm-btn adm-btn-danger"
                [disabled]="savingVipConfig()" (click)="deleteEditingVipPass()">
                <i class="far fa-trash-can"></i>
                <span>Xóa gói này</span>
              </button>
            </div>
            <div class="d-flex align-items-center gap-2">
              <button type="button" class="adm-btn adm-btn-ghost" (click)="closeVipPassModal()">Hủy</button>
              <button type="button" class="adm-btn adm-btn-primary"
                [disabled]="savingVipConfig()" (click)="saveVipPassFromModal()">
                <i class="fas" [ngClass]="savingVipConfig() ? 'fa-spinner fa-spin' : 'fa-check'"></i>
                <span>{{ editingPassIndex() !== null ? 'Lưu thay đổi' : 'Tạo & Lưu gói VIP' }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ================================================================
         SECTION A: CAMPAIGNS & VOUCHERS
         ================================================================ -->
    <ng-container *ngIf="activeSection() === 'CAMPAIGNS'">
    <!-- ================================================================
         TOP CAMPAIGN KPI CARDS
         ================================================================ -->
    <div class="row g-3 mb-4">
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="kpi-card-minimal cursor-pointer" [class.kpi-active-pill]="statusFilter() === 'ALL'" (click)="setStatusFilter('ALL')">
          <div class="kpi-icon-minimal"><i class="fas fa-bullhorn"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">TỔNG CHIẾN DỊCH SÀN</div>
            <div class="kpi-value-text mt-1">{{ totalPromotionsCount() }}</div>
            <div class="kpi-subtext mt-1">{{ nationwideCount() }} toàn quốc · {{ geoTargetedCount() }} theo khu vực/tỉnh</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="kpi-card-minimal cursor-pointer" [class.kpi-active-pill]="statusFilter() === 'ACTIVE'" (click)="setStatusFilter('ACTIVE')">
          <div class="kpi-icon-minimal"><i class="fas fa-circle-check"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">ĐANG KÍCH HOẠT</div>
            <div class="kpi-value-text mt-1">{{ activeCount() }}</div>
            <div class="kpi-subtext mt-1">Đang áp dụng trên Storefront</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="kpi-card-minimal">
          <div class="kpi-icon-minimal"><i class="fas fa-map-location-dot"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">PHỦ SÓNG ĐỊA LÝ</div>
            <div class="kpi-value-text mt-1">{{ allProvinces().length || 34 }} Tỉnh/TP</div>
            <div class="kpi-subtext mt-1">3 Miền (Bắc · Trung · Nam) · 63 tỉnh cũ</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="kpi-card-minimal">
          <div class="kpi-icon-minimal"><i class="fas fa-money-bill-wave"></i></div>
          <div class="flex-grow-1">
            <div class="kpi-label-text">NGÂN SÁCH TÀI TRỢ</div>
            <div class="kpi-value-text mt-1">{{ totalBudget() | number:'1.0-0' }}đ</div>
            <div class="kpi-subtext mt-1">{{ totalUsedCount() | number }} lượt đã sử dụng</div>
          </div>
        </div>
      </div>
    </div>

    <!-- ================================================================
         CONTROL TOOLBAR & MULTI-DIMENSIONAL FILTERS
         ================================================================ -->
    <div class="modern-card mb-4 p-3 promo-control-card">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3 pb-3 border-bottom promo-toolbar-divider">
        <div class="view-mode-segmented-pills flex-wrap">
          <button type="button" class="seg-pill-btn" [class.active]="statusFilter() === 'ALL'" (click)="setStatusFilter('ALL')">
            <i class="fas fa-layer-group"></i><span>Tất cả</span>
            <span class="seg-count-badge">{{ totalPromotionsCount() }}</span>
          </button>
          <button type="button" class="seg-pill-btn" [class.active]="statusFilter() === 'ACTIVE'" (click)="setStatusFilter('ACTIVE')">
            <i class="fas fa-fire"></i><span>Đang chạy</span>
            <span class="seg-count-badge">{{ activeCount() }}</span>
          </button>
          <button type="button" class="seg-pill-btn" [class.active]="statusFilter() === 'SCHEDULED'" (click)="setStatusFilter('SCHEDULED')">
            <i class="fas fa-clock"></i><span>Lên lịch</span>
            <span class="seg-count-badge">{{ scheduledCount() }}</span>
          </button>
          <button type="button" class="seg-pill-btn" [class.active]="statusFilter() === 'PAUSED'" (click)="setStatusFilter('PAUSED')">
            <i class="fas fa-pause"></i><span>Tạm dừng</span>
            <span class="seg-count-badge">{{ pausedCount() }}</span>
          </button>
          <button type="button" class="seg-pill-btn" [class.active]="statusFilter() === 'EXPIRED'" (click)="setStatusFilter('EXPIRED')">
            <i class="fas fa-calendar-xmark"></i><span>Hết hạn</span>
            <span class="seg-count-badge">{{ expiredCount() }}</span>
          </button>
        </div>

        <div class="d-flex align-items-center gap-2 flex-wrap">
          <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3 micro-text fw-semibold btn-export" (click)="exportCampaignsCsv()">
            <i class="fas fa-file-excel me-1 text-success"></i> Xuất CSV
          </button>
          <button *ngIf="canEdit" type="button" class="btn btn-primary-minimal btn-sm rounded-pill px-3 micro-text fw-bold" (click)="openCreateModal()">
            <i class="fas fa-plus me-1"></i> Tạo Chiến Dịch Mới
          </button>
        </div>
      </div>

      <div class="row g-2 align-items-center">
        <div class="col-12 col-lg-4">
          <div class="input-group input-group-sm modern-search-wrap">
            <span class="input-group-text search-icon-addon"><i class="fas fa-search"></i></span>
            <input type="text" class="form-control promo-search-input micro-text"
              placeholder="Tìm tên chiến dịch, mã code, tỉnh thành..."
              [ngModel]="searchQuery()" (ngModelChange)="onSearchChange($event)">
            <button *ngIf="searchQuery()" class="btn btn-outline-secondary search-clear-btn micro-text" type="button" (click)="onSearchChange('')">
              <i class="fas fa-times"></i>
            </button>
          </div>
        </div>

        <div class="col-6 col-lg-3">
          <select class="form-select form-select-sm promo-filter-select micro-text"
            [ngModel]="featureFilter()" (ngModelChange)="featureFilter.set($event); pageIndex.set(0)">
            <option value="ALL">Tất cả tính năng áp dụng</option>
            <option *ngFor="let f of featureOptions" [value]="f.code">{{ f.label }}</option>
          </select>
        </div>

        <div class="col-6 col-lg-3">
          <select class="form-select form-select-sm promo-filter-select micro-text"
            [ngModel]="geoFilter()" (ngModelChange)="geoFilter.set($event); pageIndex.set(0)">
            <option value="ALL">Tất cả phạm vi địa lý</option>
            <option value="ALL_VIETNAM">Toàn quốc (Apply All)</option>
            <option value="NORTH">Khu vực Miền Bắc</option>
            <option value="CENTRAL">Khu vực Miền Trung & Tây Nguyên</option>
            <option value="SOUTH">Khu vực Miền Nam</option>
            <option value="BY_PROVINCE">Chỉ chiến dịch theo Tỉnh/TP cụ thể</option>
            <option value="BY_PROPERTY">Chỉ chiến dịch theo Khách sạn cụ thể</option>
          </select>
        </div>

        <div class="col-12 col-lg-2 d-flex justify-content-lg-end">
          <button *ngIf="searchQuery() || statusFilter() !== 'ALL' || featureFilter() !== 'ALL' || geoFilter() !== 'ALL'"
            type="button" class="btn btn-outline-secondary btn-sm rounded-pill micro-text btn-reset-filter w-100"
            (click)="resetFilters()">
            <i class="fas fa-rotate-left me-1"></i> Xóa bộ lọc
          </button>
        </div>
      </div>
    </div>

    <!-- ================================================================
         CAMPAIGNS TABLE
         ================================================================ -->
    <div class="modern-card border-0 p-0 shadow-lg overflow-hidden position-relative mb-4 promo-table-wrapper">
      <div class="table-responsive">
        <table class="table table-modern align-middle mb-0">
          <thead>
            <tr>
              <th class="ps-3" style="min-width: 220px;">Chiến Dịch & Mã Voucher</th>
              <th style="min-width: 165px;">Tính Năng & Loại Hình</th>
              <th style="min-width: 210px;">Phạm Vi Địa Lý (Khu Vực / Tỉnh)</th>
              <th style="min-width: 135px;">Mức Giảm Giá</th>
              <th style="min-width: 145px;">Hiệu Lực & Lượt Dùng</th>
              <th class="text-center" style="width: 120px;">Trạng Thái</th>
              <th *ngIf="canEdit" class="text-end pe-3" style="width: 125px;">Thao Tác</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let p of paginatedPromotions(); trackBy: trackById">
              <td class="ps-3">
                <div class="fw-bold promo-name-text">{{ p.campaignName }}</div>
                <div class="d-flex align-items-center gap-2 mt-1 flex-wrap">
                  <span class="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 font-monospace px-2 py-0.5 rounded-pill micro-text fw-bold cursor-pointer"
                    (click)="copyCode(p.code)" title="Click để sao chép mã">
                    <i class="fas fa-ticket me-1"></i>{{ p.code }}
                  </span>
                </div>
                <div *ngIf="p.description" class="micro-text text-muted mt-1 text-truncate" style="max-width: 240px;" [title]="p.description">
                  {{ p.description }}
                </div>
              </td>

              <!-- Feature & Property Types -->
              <td>
                <span class="feature-badge" [ngClass]="'feat-' + (p.targetFeature || 'ALL_FEATURES').toLowerCase()">
                  <i class="fas {{ getFeatureIcon(p.targetFeature || 'ALL_FEATURES') }} me-1"></i>
                  {{ getFeatureLabel(p.targetFeature || 'ALL_FEATURES') }}
                </span>
                <div class="micro-text text-muted mt-1">
                  <i class="fas fa-building me-1"></i>{{ formatPropertyTypes(p.targetPropertyTypes || ['ALL']) }}
                </div>
              </td>

              <!-- Geo Scope -->
              <td>
                <ng-container *ngIf="!p.geoScopeType || p.geoScopeType === 'ALL_VIETNAM'">
                  <span class="geo-badge geo-all">
                    <i class="fas fa-earth-asia me-1"></i>Toàn quốc (Apply All)
                  </span>
                  <div class="micro-text text-muted mt-1">Áp dụng mọi tỉnh/thành Việt Nam</div>
                </ng-container>

                <ng-container *ngIf="p.geoScopeType === 'BY_REGION'">
                  <div class="d-flex flex-wrap gap-1">
                    <span *ngFor="let r of (p.targetRegions || [])" class="geo-badge geo-region">
                      <i class="fas fa-compass me-1"></i>{{ getRegionLabel(r) }}
                    </span>
                  </div>
                  <div class="micro-text text-muted mt-1">Theo khu vực / vùng miền</div>
                </ng-container>

                <ng-container *ngIf="p.geoScopeType === 'BY_PROVINCE'">
                  <div class="d-flex flex-wrap gap-1" [title]="(p.targetProvinceNames || []).join(', ')">
                    <span *ngFor="let name of (p.targetProvinceNames || []).slice(0, 3)" class="geo-badge geo-province">
                      <i class="fas fa-location-dot me-1"></i>{{ name }}
                    </span>
                    <span *ngIf="(p.targetProvinceNames || []).length > 3" class="geo-badge geo-more">
                      +{{ (p.targetProvinceNames || []).length - 3 }} tỉnh
                    </span>
                  </div>
                  <div class="micro-text text-muted mt-1">{{ (p.targetProvinceNames || []).length }} tỉnh/thành mục tiêu</div>
                </ng-container>

                <ng-container *ngIf="p.geoScopeType === 'BY_PROPERTY'">
                  <div class="d-flex flex-wrap gap-1" [title]="(p.targetPropertyNames || []).join(', ')">
                    <span *ngFor="let hname of (p.targetPropertyNames || []).slice(0, 2)" class="geo-badge geo-hotel">
                      <i class="fas fa-hotel me-1"></i>{{ hname }}
                    </span>
                    <span *ngIf="(p.targetPropertyNames || []).length > 2" class="geo-badge geo-more">
                      +{{ (p.targetPropertyNames || []).length - 2 }} cơ sở
                    </span>
                  </div>
                  <div class="micro-text text-muted mt-1">{{ (p.targetPropertyNames || []).length }} khách sạn / cơ sở cụ thể</div>
                </ng-container>
              </td>

              <!-- Discount -->
              <td>
                <div class="fw-extrabold text-primary fs-6 font-monospace">-{{ p.discountPercent }}%</div>
                <div class="micro-text text-muted">Tối đa {{ p.maxDiscount | number:'1.0-0' }}đ</div>
                <div class="micro-text text-muted">Đơn từ {{ p.minBookingValue | number:'1.0-0' }}đ</div>
                <div class="mt-1">
                  <span class="badge rounded-pill micro-text"
                    [ngClass]="p.stackableWithVip ? 'bg-primary bg-opacity-10 text-primary' : 'bg-secondary bg-opacity-15 text-secondary'">
                    {{ p.stackableWithVip ? 'Cộng dồn VIP (nối tiếp)' : 'Không cộng dồn VIP' }}
                  </span>
                </div>
              </td>

              <!-- Validity & Usage -->
              <td>
                <div class="promo-date-text micro-text font-monospace fw-semibold">{{ p.validFrom }} → {{ p.validTo }}</div>
                <div class="d-flex align-items-center justify-content-between micro-text mt-1">
                  <span class="text-muted">Đã dùng</span>
                  <strong class="font-monospace promo-usage-text">{{ p.usedCount }} / {{ p.usageLimit }}</strong>
                </div>
                <div class="progress mt-1" style="height: 4px; background: rgba(148,163,184,0.2);">
                  <div class="progress-bar bg-primary" [style.width.%]="p.usageLimit > 0 ? mathMin(100, (p.usedCount / p.usageLimit) * 100) : 0"></div>
                </div>
              </td>

              <!-- Status -->
              <td class="text-center">
                <span class="status-pill" [ngClass]="getStatusPillClass(p.status)">
                  <span class="status-dot" [ngClass]="getStatusDotClass(p.status)"></span>
                  {{ getStatusLabel(p.status) }}
                </span>
              </td>

              <!-- Actions -->
              <td *ngIf="canEdit" class="text-end pe-3">
                <div class="d-inline-flex align-items-center gap-1">
                  <button type="button" class="btn-action-icon btn-view" title="Chỉnh sửa chiến dịch" (click)="openEditModal(p)">
                    <i class="fas fa-pen"></i>
                  </button>
                  <button type="button" class="btn-action-icon btn-view"
                    [title]="p.status === 'ACTIVE' ? 'Tạm dừng chiến dịch' : 'Kích hoạt chiến dịch'"
                    (click)="toggleStatus(p)">
                    <i class="fas" [class.fa-pause]="p.status === 'ACTIVE'" [class.fa-play]="p.status !== 'ACTIVE'"></i>
                  </button>
                  <button type="button" class="btn-action-icon btn-danger-icon" title="Xóa chiến dịch" (click)="deletePromotion(p)">
                    <i class="fas fa-trash"></i>
                  </button>
                </div>
              </td>
            </tr>

            <tr *ngIf="filteredPromotions().length === 0">
              <td colspan="7" class="text-center py-5">
                <div class="text-secondary opacity-40 mb-2"><i class="fas fa-tags fs-1"></i></div>
                <div class="empty-state-title fw-bold">Không tìm thấy chiến dịch nào khớp bộ lọc</div>
                <div class="empty-state-subtitle micro-text mt-1">Thử thay đổi bộ lọc khu vực/tính năng hoặc bấm "Tạo Chiến Dịch Mới".</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <app-table-pagination
        [totalItems]="filteredPromotions().length"
        [pageIndex]="pageIndex()"
        [pageSize]="pageSize()"
        itemLabel="chiến dịch"
        (pageIndexChange)="setPage($event)"
        (pageSizeChange)="onPageSizeChange($event)">
      </app-table-pagination>
    </div>
    </ng-container>

    <!-- ================================================================
         MODAL: CAMPAIGN BUILDER (CREATE & EDIT — FEATURE + REGION + PROVINCES)
         ================================================================ -->
    <div class="adm-backdrop" *ngIf="isModalOpen()" (click)="closeModal()">
      <div class="adm-dialog adm-dialog-xl" (click)="$event.stopPropagation()">
        <div class="adm-header">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <span class="adm-head-ico"><i class="fas fa-bullhorn"></i></span>
            <div class="min-w-0">
              <h5 class="adm-title">
                {{ editingId() ? 'Chỉnh sửa chiến dịch marketing' : 'Tạo chiến dịch khuyến mãi theo tính năng & địa lý' }}
              </h5>
              <div class="adm-sub">
                Cấu hình mục tiêu theo tính năng hệ thống, khu vực (Bắc · Trung · Nam), từng tỉnh/thành hoặc khách sạn cụ thể
              </div>
            </div>
          </div>
          <button type="button" class="adm-close" (click)="closeModal()" title="Đóng">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <div class="adm-body">
        <form id="adminCampaignBuilderForm" (ngSubmit)="submitCampaign()">
          <div class="row g-3">
            <!-- LEFT COLUMN: BASIC INFO + FEATURE + PROPERTY TYPES -->
            <div class="col-12 col-lg-6">
              <div class="builder-section mb-3">
                <div class="builder-section-title"><i class="fas fa-sliders me-1" style="color: var(--am-accent);"></i> 1. Thông tin &amp; mức ưu đãi</div>

                <div class="mb-2">
                  <label class="form-label modal-subtitle-text micro-text fw-bold">Tên Chiến Dịch *</label>
                  <input type="text" class="form-control form-control-sm promo-search-input"
                    [(ngModel)]="form.campaignName" name="campaignName"
                    placeholder="VD: Biển Xanh Miền Trung — Giảm 20% Đặt Phòng" required>
                </div>

                <div class="row g-2 mb-2">
                  <div class="col-7">
                    <label class="form-label modal-subtitle-text micro-text fw-bold">Mã Voucher (Code) *</label>
                    <div class="input-group input-group-sm">
                      <input type="text" class="form-control promo-search-input font-monospace text-uppercase fw-bold"
                        [(ngModel)]="form.code" name="code" placeholder="VD: DANANG20" required>
                      <button type="button" class="btn btn-outline-primary" (click)="generateSmartCode()" title="Tự sinh mã theo khu vực/tính năng">
                        <i class="fas fa-wand-magic-sparkles"></i>
                      </button>
                    </div>
                  </div>
                  <div class="col-5">
                    <label class="form-label modal-subtitle-text micro-text fw-bold">Trạng Thái</label>
                    <select class="form-select form-select-sm promo-filter-select" [(ngModel)]="form.status" name="status">
                      <option value="ACTIVE">Kích hoạt ngay</option>
                      <option value="SCHEDULED">Lên lịch chạy</option>
                      <option value="PAUSED">Tạm dừng</option>
                    </select>
                  </div>
                </div>

                <div class="row g-2 mb-2">
                  <div class="col-4">
                    <label class="form-label modal-subtitle-text micro-text fw-bold">% Giảm</label>
                    <input type="number" min="1" max="100" class="form-control form-control-sm promo-search-input font-monospace"
                      [(ngModel)]="form.discountPercent" name="discountPercent" required>
                  </div>
                  <div class="col-4">
                    <label class="form-label modal-subtitle-text micro-text fw-bold">Giảm tối đa (đ)</label>
                    <input type="number" class="form-control form-control-sm promo-search-input font-monospace"
                      [(ngModel)]="form.maxDiscount" name="maxDiscount">
                  </div>
                  <div class="col-4">
                    <label class="form-label modal-subtitle-text micro-text fw-bold">Đơn tối thiểu (đ)</label>
                    <input type="number" class="form-control form-control-sm promo-search-input font-monospace"
                      [(ngModel)]="form.minBookingValue" name="minBookingValue">
                  </div>
                </div>

                <div class="row g-2 mb-2">
                  <div class="col-4">
                    <label class="form-label modal-subtitle-text micro-text fw-bold">Từ ngày</label>
                    <input type="date" class="form-control form-control-sm promo-search-input" [(ngModel)]="form.validFrom" name="validFrom">
                  </div>
                  <div class="col-4">
                    <label class="form-label modal-subtitle-text micro-text fw-bold">Đến ngày</label>
                    <input type="date" class="form-control form-control-sm promo-search-input" [(ngModel)]="form.validTo" name="validTo">
                  </div>
                  <div class="col-4">
                    <label class="form-label modal-subtitle-text micro-text fw-bold">Tổng lượt dùng</label>
                    <input type="number" min="1" class="form-control form-control-sm promo-search-input font-monospace"
                      [(ngModel)]="form.usageLimit" name="usageLimit">
                  </div>
                </div>

                <div class="mb-2">
                  <label class="form-label modal-subtitle-text micro-text fw-bold">Mô tả / Điều kiện chiến dịch</label>
                  <input type="text" class="form-control form-control-sm promo-search-input"
                    [(ngModel)]="form.description" name="description"
                    placeholder="VD: Áp dụng cho đơn đặt phòng cuối tuần từ 2 đêm trở lên...">
                </div>

                <div class="form-check form-switch mt-2">
                  <input class="form-check-input" type="checkbox" id="stackableWithVipSwitch"
                    [(ngModel)]="form.stackableWithVip" name="stackableWithVip">
                  <label class="form-check-label micro-text fw-semibold" for="stackableWithVipSwitch">
                    Cho phép cộng dồn với ưu đãi VIP (tính nối tiếp sau khi trừ VIP)
                  </label>
                  <div class="tiny-desc text-muted">
                    Tắt tùy chọn này với Flash Sale / chiến dịch giảm sâu — hệ thống sẽ tự chọn mức giảm cao hơn giữa VIP và mã khuyến mãi (không cộng chồng).
                  </div>
                </div>
              </div>

              <!-- FEATURE TARGETING -->
              <div class="builder-section mb-3">
                <div class="builder-section-title"><i class="fas fa-cubes me-1" style="color: var(--am-accent);"></i> 2. Tính năng áp dụng (Feature Targeting)</div>
                <div class="feature-choice-grid">
                  <button *ngFor="let f of featureOptions" type="button"
                    class="feature-choice-btn"
                    [class.selected]="form.targetFeature === f.code"
                    (click)="form.targetFeature = f.code">
                    <i class="fas {{ f.icon }}"></i>
                    <div>
                      <div class="fw-bold micro-text">{{ f.label }}</div>
                      <div class="tiny-desc">{{ f.desc }}</div>
                    </div>
                  </button>
                </div>
              </div>

              <!-- PROPERTY TYPE TARGETING -->
              <div class="builder-section">
                <div class="builder-section-title"><i class="fas fa-hotel me-1" style="color: var(--am-accent);"></i> 3. Loại hình cơ sở áp dụng</div>
                <div class="d-flex flex-wrap gap-1">
                  <button type="button" class="prop-type-chip"
                    [class.active]="isAllPropertyTypesSelected()"
                    (click)="selectAllPropertyTypes()">
                    <i class="fas fa-check-double me-1"></i> Tất cả (Apply All)
                  </button>
                  <button *ngFor="let pt of propertyTypeOptions" type="button"
                    class="prop-type-chip"
                    [class.active]="!isAllPropertyTypesSelected() && form.targetPropertyTypes.includes(pt.code)"
                    (click)="togglePropertyType(pt.code)">
                    {{ pt.label }}
                  </button>
                </div>
              </div>
            </div>

            <!-- RIGHT COLUMN: GEO-TARGETING (APPLY ALL / REGION / PROVINCES) -->
            <div class="col-12 col-lg-6">
              <div class="builder-section h-100 d-flex flex-column">
                <div class="builder-section-title">
                  <i class="fas fa-map-location-dot me-1" style="color: var(--am-accent);"></i> 4. Phạm vi địa lý — Khu vực &amp; Tỉnh/Thành Việt Nam
                </div>

                <!-- 4 Geo Scope Mode Buttons -->
                <div class="geo-mode-tabs mb-3">
                  <button type="button" class="geo-mode-btn" [class.active]="form.geoScopeType === 'ALL_VIETNAM'" (click)="setGeoScope('ALL_VIETNAM')">
                    <i class="fas fa-earth-asia"></i>
                    <span>Toàn quốc</span>
                  </button>
                  <button type="button" class="geo-mode-btn" [class.active]="form.geoScopeType === 'BY_REGION'" (click)="setGeoScope('BY_REGION')">
                    <i class="fas fa-compass"></i>
                    <span>Khu vực / Miền</span>
                  </button>
                  <button type="button" class="geo-mode-btn" [class.active]="form.geoScopeType === 'BY_PROVINCE'" (click)="setGeoScope('BY_PROVINCE')">
                    <i class="fas fa-location-dot"></i>
                    <span>Tỉnh / TP</span>
                  </button>
                  <button type="button" class="geo-mode-btn" [class.active]="form.geoScopeType === 'BY_PROPERTY'" (click)="setGeoScope('BY_PROPERTY')">
                    <i class="fas fa-hotel"></i>
                    <span>Khách sạn</span>
                  </button>
                </div>

                <!-- MODE A: ALL VIETNAM -->
                <div *ngIf="form.geoScopeType === 'ALL_VIETNAM'" class="geo-all-card flex-grow-1 d-flex flex-column align-items-center justify-content-center text-center p-4">
                  <div class="geo-all-icon mb-2"><i class="fas fa-earth-asia"></i></div>
                  <h6 class="fw-bold mb-1">Áp Dụng Toàn Quốc (Apply All)</h6>
                  <p class="micro-text text-muted mb-3">
                    Chiến dịch tự động có hiệu lực tại <strong>toàn bộ {{ allProvinces().length || 34 }} Tỉnh/Thành phố</strong>
                    (tương thích đầy đủ 63 tỉnh thành trước sáp nhập và cả 3 miền Bắc – Trung – Nam).
                  </p>
                  <span class="badge bg-success bg-opacity-25 text-success px-3 py-2 rounded-pill micro-text fw-bold">
                    <i class="fas fa-check-circle me-1"></i> Không giới hạn địa lý
                  </span>
                </div>

                <!-- MODE B: BY REGION -->
                <div *ngIf="form.geoScopeType === 'BY_REGION'" class="flex-grow-1 d-flex flex-column gap-2">
                  <div class="d-flex justify-content-between align-items-center mb-1">
                    <span class="micro-text text-muted">Chọn 1 hoặc nhiều khu vực muốn chạy chiến dịch:</span>
                    <button type="button" class="btn btn-outline-primary btn-xs rounded-pill px-2" (click)="selectAllRegions()">
                      Chọn cả 3 miền
                    </button>
                  </div>

                  <div *ngFor="let reg of regionMeta" class="region-card"
                    [class.selected]="form.targetRegions.includes(reg.code)"
                    (click)="toggleRegion(reg.code)">
                    <div class="d-flex align-items-center justify-content-between">
                      <div class="d-flex align-items-center gap-2">
                        <span class="region-check">
                          <i class="fas" [class.fa-check]="form.targetRegions.includes(reg.code)"></i>
                        </span>
                        <div>
                          <div class="fw-bold">{{ reg.label }}</div>
                          <div class="tiny-desc">{{ reg.highlights }}</div>
                        </div>
                      </div>
                      <span class="badge bg-primary bg-opacity-15 text-primary rounded-pill">
                        {{ getProvincesByRegion(reg.code).length }} tỉnh/TP
                      </span>
                    </div>
                  </div>
                </div>

                <!-- MODE C: BY SPECIFIC PROVINCES (FROM LOCATION-SERVICE) -->
                <div *ngIf="form.geoScopeType === 'BY_PROVINCE'" class="flex-grow-1 d-flex flex-column" style="min-height: 0;">
                  <div class="merged-info-banner mb-2">
                    <i class="fas fa-circle-info text-info me-1"></i>
                    <span>
                      Đồng bộ trực tiếp từ <strong>Location Service</strong> (chung nguồn đăng ký Host):
                      <strong>{{ locationStats()?.provincesCount || allProvinces().length || 34 }} Tỉnh/TP</strong>
                      (sáp nhập từ 63 tỉnh theo {{ locationStats()?.latestDecree || '388/NQ-UBTVQH16' }}) ·
                      <strong>{{ (locationStats()?.wardsCount || 3321) | number }} Phường/Xã</strong>.
                    </span>
                  </div>

                  <!-- Province Search & Quick Region Selectors -->
                  <div class="input-group input-group-sm mb-2">
                    <span class="input-group-text search-icon-addon"><i class="fas fa-search"></i></span>
                    <input type="text" class="form-control promo-search-input micro-text"
                      [ngModel]="provinceSearch()" (ngModelChange)="provinceSearch.set($event)"
                      [ngModelOptions]="{standalone: true}"
                      placeholder="Tìm theo tên tỉnh mới hoặc 63 tỉnh cũ (VD: Bình Dương, Quảng Nam, Phú Quốc, Đà Lạt...)">
                    <button *ngIf="provinceSearch()" type="button" class="btn btn-outline-secondary" (click)="provinceSearch.set('')">
                      <i class="fas fa-times"></i>
                    </button>
                  </div>

                  <div class="d-flex flex-wrap align-items-center justify-content-between gap-1 mb-2">
                    <div class="d-flex flex-wrap gap-1">
                      <button type="button" class="quick-geo-btn" (click)="selectAllProvinces()">Apply All ({{ allProvinces().length }})</button>
                      <button type="button" class="quick-geo-btn" (click)="toggleRegionProvinces('NORTH')">+ Miền Bắc</button>
                      <button type="button" class="quick-geo-btn" (click)="toggleRegionProvinces('CENTRAL')">+ Miền Trung</button>
                      <button type="button" class="quick-geo-btn" (click)="toggleRegionProvinces('SOUTH')">+ Miền Nam</button>
                    </div>
                    <button *ngIf="form.targetProvinceCodes.length > 0" type="button" class="quick-geo-btn danger" (click)="clearProvinces()">
                      Bỏ chọn ({{ form.targetProvinceCodes.length }})
                    </button>
                  </div>

                  <!-- Grouped Scrollable Province Picker -->
                  <div class="province-picker-scroll flex-grow-1">
                    <div *ngFor="let reg of regionMeta" class="mb-2">
                      <ng-container *ngIf="filteredProvincesForRegion(reg.code) as list">
                        <div *ngIf="list.length > 0">
                          <div class="province-group-title">
                            <span>{{ reg.label }}</span>
                            <span class="opacity-75">({{ list.length }})</span>
                          </div>
                          <div class="province-pill-grid">
                            <button *ngFor="let prov of list" type="button"
                              class="province-pill"
                              [class.selected]="form.targetProvinceCodes.includes(prov.code)"
                              [title]="prov.fullName + (prov.mergedHint ? ' (' + prov.mergedHint + ')' : '')"
                              (click)="toggleProvince(prov)">
                              <i class="fas" [class.fa-check]="form.targetProvinceCodes.includes(prov.code)" [class.fa-location-dot]="!form.targetProvinceCodes.includes(prov.code)"></i>
                              <span>{{ prov.name }}</span>
                              <span *ngIf="prov.mergedHint" class="merged-hint-tag">{{ prov.mergedHint }}</span>
                            </button>
                          </div>
                        </div>
                      </ng-container>
                    </div>
                  </div>

                  <!-- Optional Ward/Commune Drill-Down (same Location Service as Host Registration) -->
                  <div *ngIf="form.targetProvinceCodes.length > 0" class="ward-drilldown-box mt-2">
                    <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
                      <div class="tiny-desc fw-bold">
                        <i class="fas fa-sitemap text-info me-1"></i>
                        Chọn sâu Phường/Xã (tuỳ chọn — bỏ trống = áp dụng toàn tỉnh):
                      </div>
                      <select class="form-select form-select-sm promo-filter-select" style="width: auto; max-width: 170px; font-size: 0.7rem;"
                        [ngModel]="activeWardProvinceCode()" (ngModelChange)="loadWardsForProvince($event)"
                        [ngModelOptions]="{standalone: true}">
                        <option value="">-- Xem Phường/Xã của tỉnh --</option>
                        <option *ngFor="let pc of form.targetProvinceCodes; let i = index" [value]="pc">
                          {{ form.targetProvinceNames[i] }}
                        </option>
                      </select>
                    </div>

                    <div *ngIf="activeWardProvinceCode()" class="mt-1">
                      <input type="text" class="form-control form-control-sm promo-search-input mb-1" style="font-size: 0.72rem;"
                        [ngModel]="wardSearch()" (ngModelChange)="wardSearch.set($event)"
                        [ngModelOptions]="{standalone: true}"
                        placeholder="Lọc nhanh tên Phường / Xã / Đặc khu...">
                      <div class="ward-pill-list">
                        <span *ngIf="isLoadingWards()" class="tiny-desc"><i class="fas fa-spinner fa-spin me-1"></i>Đang tải Phường/Xã...</span>
                        <button *ngFor="let w of filteredActiveWards()" type="button"
                          class="province-pill"
                          [class.selected]="form.targetWardCodes.includes(w.code)"
                          (click)="toggleWard(w)">
                          <i class="fas" [class.fa-check]="form.targetWardCodes.includes(w.code)" [class.fa-map-pin]="!form.targetWardCodes.includes(w.code)"></i>
                          <span>{{ w.fullName }}</span>
                        </button>
                      </div>
                    </div>

                    <div *ngIf="form.targetWardNames.length > 0" class="d-flex flex-wrap align-items-center gap-1 mt-1">
                      <span class="tiny-desc fw-bold text-info">Đã chọn {{ form.targetWardNames.length }} Phường/Xã:</span>
                      <span *ngFor="let wn of form.targetWardNames.slice(0, 4)" class="badge bg-info bg-opacity-20 text-info" style="font-size: 0.66rem;">{{ wn }}</span>
                      <span *ngIf="form.targetWardNames.length > 4" class="tiny-desc">+{{ form.targetWardNames.length - 4 }}</span>
                      <button type="button" class="quick-geo-btn danger ms-auto" (click)="clearWards()">Xóa lọc Xã</button>
                    </div>
                  </div>
                </div>

                <!-- MODE D: BY SPECIFIC HOTELS / PROPERTIES -->
                <div *ngIf="form.geoScopeType === 'BY_PROPERTY'" class="flex-grow-1 d-flex flex-column" style="min-height: 0;">
                  <div class="row g-1 mb-2">
                    <div class="col-7">
                      <div class="input-group input-group-sm">
                        <span class="input-group-text search-icon-addon"><i class="fas fa-search"></i></span>
                        <input type="text" class="form-control promo-search-input micro-text"
                          [ngModel]="propertySearch()" (ngModelChange)="propertySearch.set($event)"
                          [ngModelOptions]="{standalone: true}"
                          placeholder="Tìm tên khách sạn, homestay, villa...">
                      </div>
                    </div>
                    <div class="col-5">
                      <select class="form-select form-select-sm promo-filter-select micro-text"
                        [ngModel]="propertyCityFilter()" (ngModelChange)="propertyCityFilter.set($event)"
                        [ngModelOptions]="{standalone: true}">
                        <option value="ALL">Tất cả tỉnh/TP ({{ allProperties().length }})</option>
                        <option *ngFor="let c of propertyCities()" [value]="c">{{ c }}</option>
                      </select>
                    </div>
                  </div>

                  <div class="d-flex flex-wrap align-items-center justify-content-between gap-1 mb-2">
                    <div class="d-flex gap-1">
                      <button type="button" class="quick-geo-btn" (click)="selectAllFilteredProperties()">
                        Chọn tất cả đang lọc ({{ filteredPropertiesList().length }})
                      </button>
                      <button type="button" class="quick-geo-btn" (click)="selectAllProperties()">
                        Apply All ({{ allProperties().length }} KS)
                      </button>
                    </div>
                    <button *ngIf="form.targetPropertyIds.length > 0" type="button" class="quick-geo-btn danger" (click)="clearProperties()">
                      Bỏ chọn ({{ form.targetPropertyIds.length }})
                    </button>
                  </div>

                  <div class="province-picker-scroll flex-grow-1">
                    <div *ngIf="filteredPropertiesList().length === 0" class="text-center py-4 micro-text text-muted">
                      Không tìm thấy khách sạn / cơ sở nào khớp bộ lọc.
                    </div>
                    <div class="hotel-pick-list">
                      <button *ngFor="let prop of filteredPropertiesList()" type="button"
                        class="hotel-pick-card"
                        [class.selected]="form.targetPropertyIds.includes(prop.id)"
                        (click)="toggleProperty(prop)">
                        <span class="region-check">
                          <i class="fas" [class.fa-check]="form.targetPropertyIds.includes(prop.id)"></i>
                        </span>
                        <div class="flex-grow-1 text-start" style="min-width: 0;">
                          <div class="fw-bold micro-text text-truncate">{{ prop.name }}</div>
                          <div class="tiny-desc d-flex align-items-center gap-2">
                            <span><i class="fas fa-location-dot me-1"></i>{{ prop.city }}</span>
                            <span>•</span>
                            <span>{{ prop.propertyType }}</span>
                            <span *ngIf="prop.totalRooms">• {{ prop.totalRooms }} phòng</span>
                          </div>
                        </div>
                        <span class="badge bg-secondary bg-opacity-25 font-monospace tiny-desc">#{{ prop.id }}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <!-- Live Summary Preview Box -->
                <div class="scope-preview-bar mt-3">
                  <div class="tiny-desc text-uppercase fw-bold opacity-75">Tóm tắt phạm vi áp dụng:</div>
                  <div class="micro-text fw-bold text-primary mt-0.5">{{ liveScopePreview() }}</div>
                </div>
              </div>
            </div>
          </div>

        </form>
        </div>

        <div class="adm-footer">
          <span class="adm-hint m-0">Các mục có dấu * là bắt buộc</span>
          <div class="d-flex align-items-center gap-2">
            <button type="button" class="adm-btn adm-btn-ghost" (click)="closeModal()">Hủy</button>
            <button type="submit" form="adminCampaignBuilderForm" class="adm-btn adm-btn-primary" [disabled]="isSubmitting()">
              <i class="fas" [ngClass]="isSubmitting() ? 'fa-spinner fa-spin' : 'fa-check'"></i>
              <span>{{ editingId() ? 'Cập nhật chiến dịch' : 'Phát hành chiến dịch' }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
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
    .kpi-card-minimal:hover { background: rgba(30, 41, 59, 0.7); border-color: rgba(255, 255, 255, 0.15); transform: translateY(-2px); }
    .kpi-card-minimal.kpi-active-pill { border-color: #6366f1 !important; background: rgba(99, 102, 241, 0.12) !important; }
    .kpi-icon-minimal {
      width: 42px; height: 42px; border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
      background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.08);
      color: #94a3b8; font-size: 1.1rem; flex-shrink: 0;
    }
    .kpi-label-text { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; color: #94a3b8; }
    .kpi-value-text { font-size: 1.4rem; font-weight: 800; color: #ffffff; line-height: 1.15; }
    .kpi-subtext { font-size: 0.72rem; font-weight: 600; color: #94a3b8; }
    .kpi-subtext.positive { color: #34d399; }

    .view-mode-segmented-pills {
      display: inline-flex; background: rgba(15, 23, 42, 0.7);
      border: 1px solid rgba(255, 255, 255, 0.08); padding: 3px; border-radius: 10px; gap: 3px;
    }
    .seg-pill-btn {
      border: none; background: transparent; color: #94a3b8; font-size: 0.75rem; font-weight: 600;
      padding: 6px 11px; border-radius: 7px; display: inline-flex; align-items: center; gap: 6px; cursor: pointer;
    }
    .seg-pill-btn.active { background: rgba(99, 102, 241, 0.25) !important; color: #ffffff !important; border: 1px solid rgba(99, 102, 241, 0.45) !important; }
    .seg-count-badge { font-size: 0.65rem; padding: 1px 6px; border-radius: 10px; background: rgba(255, 255, 255, 0.08); color: #cbd5e1; font-weight: 700; }
    .seg-pill-btn.active .seg-count-badge { background: #6366f1 !important; color: #fff !important; }

    .search-icon-addon, .promo-search-input, .promo-filter-select {
      background-color: #0f172a; border-color: rgba(255, 255, 255, 0.12); color: #ffffff;
    }
    .promo-search-input:focus, .promo-filter-select:focus { border-color: #6366f1; background-color: #0f172a; color: #ffffff; }
    .promo-toolbar-divider { border-color: rgba(255, 255, 255, 0.08) !important; }

    /* Feature & Geo Badges — Calm Monochrome Neutral */
    .feature-badge,
    .feature-badge.feat-all_features,
    .feature-badge.feat-flash_deal,
    .feature-badge.feat-service_addon,
    .feature-badge.feat-long_term_lease {
      display: inline-flex; align-items: center; padding: 3px 9px; border-radius: 99px;
      font-size: 0.7rem; font-weight: 600;
      background: rgba(148, 163, 184, 0.12); color: #cbd5e1; border: 1px solid rgba(148, 163, 184, 0.22);
    }

    .geo-badge,
    .geo-badge.geo-all,
    .geo-badge.geo-region,
    .geo-badge.geo-province,
    .geo-badge.geo-hotel,
    .geo-badge.geo-more {
      display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 6px;
      font-size: 0.7rem; font-weight: 600;
      background: rgba(148, 163, 184, 0.12); color: #cbd5e1; border: 1px solid rgba(148, 163, 184, 0.22);
    }
    .geo-badge.geo-all {
      background: rgba(79, 70, 229, 0.14); color: #a5b4fc; border-color: rgba(79, 70, 229, 0.3);
    }

    .table-modern thead th {
      background: rgba(15, 23, 42, 0.85); color: #94a3b8; font-size: 0.72rem; font-weight: 700;
      text-transform: uppercase; padding: 12px 14px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .table-modern tbody tr { border-bottom: 1px solid rgba(255, 255, 255, 0.04); }
    .table-modern tbody tr:hover { background-color: rgba(255, 255, 255, 0.03); }
    .table-modern tbody td { padding: 11px 14px; font-size: 0.82rem; }
    .promo-name-text, .promo-usage-text { color: #ffffff; }
    .promo-date-text { color: #cbd5e1; }

    .status-pill { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 20px; font-size: 0.72rem; font-weight: 600; border: 1px solid rgba(148, 163, 184, 0.22); background: rgba(148, 163, 184, 0.08); color: #cbd5e1; }
    .status-pill.status-active { color: #e2e8f0; }
    .status-pill.status-pending { color: #cbd5e1; }
    .status-pill.status-locked { color: #cbd5e1; }
    .status-pill.status-neutral { color: #94a3b8; }
    .status-dot { width: 6px; height: 6px; border-radius: 50%; }
    .status-dot.active-dot { background-color: #10b981; }
    .status-dot.pending-dot { background-color: #f59e0b; }
    .status-dot.locked-dot { background-color: #ef4444; }
    .status-dot.neutral-dot { background-color: #94a3b8; }

    .btn-action-icon {
      width: 28px; height: 28px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center;
      font-size: 0.75rem; border: 1px solid transparent; background: rgba(255, 255, 255, 0.05); color: #94a3b8; cursor: pointer;
    }
    .btn-action-icon:hover { background: rgba(255, 255, 255, 0.14); color: #ffffff; }
    .btn-action-icon.btn-danger-icon:hover { background: rgba(239, 68, 68, 0.2); color: #f87171; }

    /* Campaign Builder Modal */
    .modal-backdrop-glass {
      position: fixed !important; inset: 0 !important; z-index: 99999 !important;
      background: rgba(11, 15, 25, 0.78) !important; backdrop-filter: blur(8px) !important;
      display: flex !important; align-items: center !important; justify-content: center !important; padding: 16px !important;
    }
    .modal-box-modern.modal-campaign-xl {
      background: #111827; border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 18px;
      width: min(1220px, 95vw) !important; max-width: 1220px !important;
      max-height: 92vh; overflow-y: auto; padding: 26px 30px !important; color: #f8fafc;
      box-shadow: 0 25px 60px rgba(0, 0, 0, 0.7);
    }
    .builder-section {
      padding: 13px; border-radius: 12px;
      background: rgba(15, 23, 42, 0.55); border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .builder-section-title { font-size: 0.76rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; margin-bottom: 10px; color: #e2e8f0; }
    .tiny-desc { font-size: 0.68rem; color: #94a3b8; }

    .feature-choice-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }
    .feature-choice-btn {
      display: flex; align-items: center; gap: 9px; text-align: left; padding: 8px 10px;
      border-radius: 9px; border: 1px solid rgba(255, 255, 255, 0.1);
      background: rgba(30, 41, 59, 0.5); color: #e2e8f0; cursor: pointer; transition: all 0.15s ease;
    }
    .feature-choice-btn i { width: 20px; text-align: center; color: #94a3b8; font-size: 0.9rem; }
    .feature-choice-btn.selected {
      background: rgba(99, 102, 241, 0.22); border-color: #6366f1; color: #ffffff;
    }
    .feature-choice-btn.selected i { color: #818cf8; }

    .prop-type-chip {
      border: 1px solid rgba(255, 255, 255, 0.12); background: rgba(30, 41, 59, 0.5);
      color: #cbd5e1; font-size: 0.72rem; font-weight: 600; padding: 4px 10px; border-radius: 99px; cursor: pointer;
    }
    .prop-type-chip.active { background: #6366f1; border-color: #6366f1; color: #ffffff; }

    .geo-mode-tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
    .hotel-pick-list { display: flex; flex-direction: column; gap: 6px; }
    .hotel-pick-card {
      width: 100%; display: flex; align-items: center; gap: 9px; padding: 8px 10px;
      border-radius: 9px; border: 1px solid rgba(255, 255, 255, 0.1);
      background: rgba(30, 41, 59, 0.55); color: #e2e8f0; cursor: pointer; transition: all 0.14s ease;
    }
    .hotel-pick-card:hover { border-color: #6366f1; }
    .hotel-pick-card.selected { border-color: #4f46e5; background: rgba(79, 70, 229, 0.14); color: #ffffff; }
    .hotel-pick-card.selected .region-check { background: #4f46e5; border-color: #4f46e5; color: #ffffff; }
    .geo-mode-btn {
      display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 9px 6px;
      border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.1);
      background: rgba(30, 41, 59, 0.5); color: #94a3b8; font-size: 0.72rem; font-weight: 700; cursor: pointer;
    }
    .geo-mode-btn.active { background: rgba(79, 70, 229, 0.16); border-color: #4f46e5; color: #a5b4fc; }

    .geo-all-card { border-radius: 12px; border: 1px dashed rgba(79, 70, 229, 0.35); background: rgba(79, 70, 229, 0.06); }
    .geo-all-icon { width: 52px; height: 52px; border-radius: 50%; background: rgba(79, 70, 229, 0.16); color: #818cf8; display: flex; align-items: center; justify-content: center; font-size: 22px; }

    .region-card {
      padding: 12px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.1);
      background: rgba(30, 41, 59, 0.45); cursor: pointer; transition: all 0.15s ease;
    }
    .region-card.selected { border-color: #4f46e5; background: rgba(79, 70, 229, 0.14); }
    .region-check {
      width: 22px; height: 22px; border-radius: 6px; border: 1px solid rgba(255, 255, 255, 0.25);
      display: inline-flex; align-items: center; justify-content: center; font-size: 11px; color: #fff;
    }
    .region-card.selected .region-check { background: #4f46e5; border-color: #4f46e5; }

    .quick-geo-btn {
      border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(30, 41, 59, 0.7);
      color: #cbd5e1; border-radius: 6px; padding: 2px 8px; font-size: 0.69rem; font-weight: 600; cursor: pointer;
    }
    .quick-geo-btn:hover { border-color: #6366f1; color: #fff; }
    .quick-geo-btn.danger { color: #f87171; border-color: rgba(239, 68, 68, 0.35); }

    .province-picker-scroll {
      max-height: 380px; overflow-y: auto; padding-right: 4px;
      border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; padding: 12px;
      background: rgba(2, 6, 23, 0.35);
    }
    .province-group-title {
      font-size: 0.68rem; font-weight: 700; text-transform: uppercase; color: #94a3b8;
      margin-bottom: 6px; display: flex; gap: 6px;
    }
    .province-pill-grid { display: flex; flex-wrap: wrap; gap: 5px; }
    .province-pill {
      display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px; border-radius: 99px;
      border: 1px solid rgba(255, 255, 255, 0.12); background: rgba(30, 41, 59, 0.65);
      color: #cbd5e1; font-size: 0.72rem; cursor: pointer; transition: all 0.12s ease;
    }
    .province-pill:hover { border-color: #818cf8; color: #fff; }
    .province-pill.selected { background: #6366f1; border-color: #6366f1; color: #ffffff; font-weight: 600; }
    .merged-hint-tag { font-size: 0.63rem; opacity: 0.72; font-weight: 500; }
    .merged-info-banner {
      padding: 7px 10px; border-radius: 8px; font-size: 0.7rem; line-height: 1.4;
      background: rgba(148, 163, 184, 0.08); border: 1px solid rgba(148, 163, 184, 0.2); color: #cbd5e1;
    }
    .ward-drilldown-box {
      padding: 8px 10px; border-radius: 9px;
      background: rgba(15, 23, 42, 0.5); border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .ward-pill-list { display: flex; flex-wrap: wrap; gap: 4px; max-height: 110px; overflow-y: auto; }

    .scope-preview-bar {
      padding: 10px 12px; border-radius: 10px;
      background: rgba(99, 102, 241, 0.12); border: 1px solid rgba(99, 102, 241, 0.3);
    }

    /* LIGHT MODE OVERRIDES */
    :host-context(.light-mode) .kpi-card-minimal, :host-context(body.theme-light) .kpi-card-minimal { background: #ffffff !important; border-color: #e2e8f0 !important; }
    :host-context(.light-mode) .kpi-value-text, :host-context(body.theme-light) .kpi-value-text { color: #0f172a !important; }
    :host-context(.light-mode) .promo-control-card, :host-context(body.theme-light) .promo-control-card,
    :host-context(.light-mode) .promo-table-wrapper, :host-context(body.theme-light) .promo-table-wrapper { background: #ffffff !important; border: 1px solid #e2e8f0 !important; }
    :host-context(.light-mode) .view-mode-segmented-pills, :host-context(body.theme-light) .view-mode-segmented-pills { background: #f1f5f9 !important; border-color: #e2e8f0 !important; }
    :host-context(.light-mode) .seg-pill-btn, :host-context(body.theme-light) .seg-pill-btn { color: #475569 !important; }
    :host-context(.light-mode) .seg-pill-btn.active, :host-context(body.theme-light) .seg-pill-btn.active { background: #4f46e5 !important; color: #fff !important; }
    :host-context(.light-mode) .promo-search-input, :host-context(body.theme-light) .promo-search-input,
    :host-context(.light-mode) .promo-filter-select, :host-context(body.theme-light) .promo-filter-select { background: #ffffff !important; border-color: #cbd5e1 !important; color: #0f172a !important; }
    :host-context(.light-mode) .search-icon-addon, :host-context(body.theme-light) .search-icon-addon { background: #f8fafc !important; border-color: #cbd5e1 !important; color: #64748b !important; }
    :host-context(.light-mode) .table-modern thead th, :host-context(body.theme-light) .table-modern thead th { background: #f8fafc !important; color: #475569 !important; border-color: #e2e8f0 !important; }
    :host-context(.light-mode) .promo-name-text, :host-context(body.theme-light) .promo-name-text,
    :host-context(.light-mode) .promo-usage-text, :host-context(body.theme-light) .promo-usage-text { color: #0f172a !important; }
    :host-context(.light-mode) .promo-date-text, :host-context(body.theme-light) .promo-date-text { color: #334155 !important; }
    :host-context(.light-mode) .modal-box-modern.modal-campaign-xl, :host-context(body.theme-light) .modal-box-modern.modal-campaign-xl { background: #ffffff !important; color: #0f172a !important; border-color: #e2e8f0 !important; }
    :host-context(.light-mode) .builder-section, :host-context(body.theme-light) .builder-section { background: #f8fafc !important; border-color: #e2e8f0 !important; }
    :host-context(.light-mode) .builder-section-title, :host-context(body.theme-light) .builder-section-title { color: #0f172a !important; }
    :host-context(.light-mode) .feature-choice-btn, :host-context(body.theme-light) .feature-choice-btn,
    :host-context(.light-mode) .region-card, :host-context(body.theme-light) .region-card,
    :host-context(.light-mode) .geo-mode-btn, :host-context(body.theme-light) .geo-mode-btn,
    :host-context(.light-mode) .province-pill, :host-context(body.theme-light) .province-pill,
    :host-context(.light-mode) .prop-type-chip, :host-context(body.theme-light) .prop-type-chip,
    :host-context(.light-mode) .quick-geo-btn, :host-context(body.theme-light) .quick-geo-btn { background: #ffffff !important; border-color: #cbd5e1 !important; color: #1e293b !important; }
    :host-context(.light-mode) .province-picker-scroll, :host-context(body.theme-light) .province-picker-scroll { background: #f1f5f9 !important; border-color: #e2e8f0 !important; }
    :host-context(.light-mode) .feature-choice-btn.selected, :host-context(body.theme-light) .feature-choice-btn.selected { background: #eef2ff !important; border-color: #4f46e5 !important; color: #312e81 !important; }
    :host-context(.light-mode) .province-pill.selected, :host-context(body.theme-light) .province-pill.selected,
    :host-context(.light-mode) .prop-type-chip.active, :host-context(body.theme-light) .prop-type-chip.active { background: #4f46e5 !important; border-color: #4f46e5 !important; color: #ffffff !important; }
    :host-context(.light-mode) .geo-mode-btn.active, :host-context(body.theme-light) .geo-mode-btn.active { background: #eef2ff !important; border-color: #4f46e5 !important; color: #4f46e5 !important; }
    :host-context(.light-mode) .region-card.selected, :host-context(body.theme-light) .region-card.selected { background: #eef2ff !important; border-color: #4f46e5 !important; }
    :host-context(.light-mode) .hotel-pick-card, :host-context(body.theme-light) .hotel-pick-card { background: #ffffff !important; border-color: #cbd5e1 !important; color: #1e293b !important; }
    :host-context(.light-mode) .hotel-pick-card.selected, :host-context(body.theme-light) .hotel-pick-card.selected { background: #eef2ff !important; border-color: #4f46e5 !important; color: #312e81 !important; }
    :host-context(.light-mode) .merged-info-banner, :host-context(body.theme-light) .merged-info-banner { background: #f8fafc !important; border-color: #e2e8f0 !important; color: #475569 !important; }
    :host-context(.light-mode) .feature-badge, :host-context(body.theme-light) .feature-badge,
    :host-context(.light-mode) .geo-badge, :host-context(body.theme-light) .geo-badge { background: #f1f5f9 !important; border-color: #e2e8f0 !important; color: #334155 !important; }
    :host-context(.light-mode) .geo-badge.geo-all, :host-context(body.theme-light) .geo-badge.geo-all { background: #eef2ff !important; border-color: #c7d2fe !important; color: #4338ca !important; }
    :host-context(.light-mode) .status-pill, :host-context(body.theme-light) .status-pill { background: #f8fafc !important; border-color: #e2e8f0 !important; color: #334155 !important; }
    :host-context(.light-mode) .ward-drilldown-box, :host-context(body.theme-light) .ward-drilldown-box { background: #ffffff !important; border-color: #e2e8f0 !important; }

    /* 3-Column VIP Pass Square Admin Tiles */
    .vip-pass-admin-tile {
      padding: 20px;
      border-radius: 16px;
      border: 1px solid rgba(148, 163, 184, 0.18);
      background: rgba(15, 23, 42, 0.55);
      min-height: 270px;
      cursor: pointer;
      transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
    }
    .vip-pass-admin-tile:hover {
      border-color: #4f46e5;
      box-shadow: 0 10px 24px -12px rgba(79, 70, 229, 0.35);
      transform: translateY(-2px);
    }
    .vip-tile-title {
      font-size: 1rem;
      letter-spacing: -0.015em;
    }
    .vip-tile-price {
      font-size: 1.35rem;
      font-weight: 800;
      letter-spacing: -0.02em;
    }
    .vip-pass-add-tile {
      min-height: 270px;
      padding: 24px;
      border-radius: 16px;
      border: 1.5px dashed rgba(148, 163, 184, 0.32);
      background: transparent;
      color: inherit;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      cursor: pointer;
      transition: border-color 0.16s ease, background 0.16s ease;
    }
    .vip-pass-add-tile:hover {
      border-color: #4f46e5;
      background: rgba(79, 70, 229, 0.06);
    }
    .vip-pass-add-ico {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: rgba(79, 70, 229, 0.14);
      color: #818cf8;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1rem;
    }
    :host-context(.light-mode) .vip-pass-admin-tile,
    :host-context(body.theme-light) .vip-pass-admin-tile {
      background: #ffffff !important;
      border-color: #e2e8f0 !important;
      color: #0f172a !important;
    }
    :host-context(.light-mode) .vip-pass-admin-tile:hover,
    :host-context(body.theme-light) .vip-pass-admin-tile:hover {
      border-color: #4f46e5 !important;
      box-shadow: 0 10px 24px -12px rgba(79, 70, 229, 0.22) !important;
    }
    :host-context(.light-mode) .vip-pass-add-tile,
    :host-context(body.theme-light) .vip-pass-add-tile {
      border-color: #cbd5e1 !important;
      background: #f8fafc !important;
      color: #0f172a !important;
    }
    :host-context(.light-mode) .vip-pass-add-tile:hover,
    :host-context(body.theme-light) .vip-pass-add-tile:hover {
      border-color: #4f46e5 !important;
      background: #eef2ff !important;
    }
    :host-context(.light-mode) .vip-pass-add-ico,
    :host-context(body.theme-light) .vip-pass-add-ico {
      background: #eef2ff !important;
      color: #4f46e5 !important;
    }
  `]
})
export class AdminPromotionsComponent implements OnInit {
  @Input() canEdit = true;
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly locationService = inject(LocationService);
  private readonly vipService = inject(VipLoyaltyService);

  activeSection = signal<'CAMPAIGNS' | 'VIP_CONFIG'>('CAMPAIGNS');
  loadingVipConfig = signal<boolean>(false);
  savingVipConfig = signal<boolean>(false);
  vipConfigMeta = signal<{ updatedBy?: string; updatedAt?: string }>({});
  vipConfigForm: {
    globalMaxDiscountPercent: number;
    tiers: VipTierSpec[];
    passes: (VipPassSpec & { benefitsText?: string })[];
  } = {
    globalMaxDiscountPercent: 30,
    tiers: [],
    passes: []
  };

  editableVipTiers(): VipTierSpec[] {
    return (this.vipConfigForm.tiers || []).filter(t => t.code !== 'MEMBER');
  }

  private mapPassesWithText(passes: VipPassSpec[]): (VipPassSpec & { benefitsText?: string })[] {
    return (passes || []).map(p => ({
      ...p,
      benefits: [...(p.benefits || [])],
      benefitsText: (p.benefits || []).join('\n')
    }));
  }

  vipPassModalOpen = signal<boolean>(false);
  editingPassIndex = signal<number | null>(null);
  vipPassDraft: VipPassSpec & { benefitsText?: string } = {
    passCode: '',
    name: '',
    targetTier: 'SILVER',
    durationMonths: 1,
    priceVnd: 149000,
    bonusPoints: 30,
    tagline: '',
    benefits: [],
    benefitsText: ''
  };

  openCreateVipPassModal(): void {
    const seq = this.vipConfigForm.passes.length + 1;
    const defaultTier = this.vipConfigForm.tiers.find(t => t.code === 'SILVER') || this.vipConfigForm.tiers[1];
    const defaultBenefits = defaultTier?.perks ? [...defaultTier.perks] : [
      'Giảm tự động 3% mọi đơn đặt phòng trong kỳ hạn',
      'Mở khóa toàn bộ mã ưu đãi VIP độc quyền'
    ];
    this.editingPassIndex.set(null);
    this.vipPassDraft = {
      passCode: `VIP_CUSTOM_${seq}M`,
      name: `Gói VIP Mới #${seq}`,
      targetTier: 'SILVER',
      durationMonths: 1,
      priceVnd: 149000,
      bonusPoints: 30,
      tagline: 'Gói trải nghiệm đặc quyền VIP linh hoạt theo kỳ hạn.',
      benefits: defaultBenefits,
      benefitsText: defaultBenefits.join('\n')
    };
    this.vipPassModalOpen.set(true);
  }

  openEditVipPassModal(index: number): void {
    const target = this.vipConfigForm.passes[index];
    if (!target) return;
    this.editingPassIndex.set(index);
    this.vipPassDraft = {
      ...target,
      benefits: [...(target.benefits || [])],
      benefitsText: target.benefitsText ?? (target.benefits || []).join('\n')
    };
    this.vipPassModalOpen.set(true);
  }

  closeVipPassModal(): void {
    this.vipPassModalOpen.set(false);
  }

  saveVipPassFromModal(): void {
    const code = (this.vipPassDraft.passCode || '').trim().toUpperCase();
    const name = (this.vipPassDraft.name || '').trim();
    if (!code || !name) {
      this.toast.warning('Vui lòng nhập đầy đủ Mã gói và Tên gói hiển thị.');
      return;
    }
    const cleanedBenefits = (this.vipPassDraft.benefitsText || '')
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);
    const updatedItem: VipPassSpec & { benefitsText?: string } = {
      passCode: code,
      name,
      targetTier: this.vipPassDraft.targetTier,
      durationMonths: Math.max(1, Number(this.vipPassDraft.durationMonths) || 1),
      priceVnd: Math.max(10000, Number(this.vipPassDraft.priceVnd) || 100000),
      bonusPoints: Math.max(0, Number(this.vipPassDraft.bonusPoints) || 0),
      tagline: (this.vipPassDraft.tagline || '').trim(),
      benefits: cleanedBenefits,
      benefitsText: cleanedBenefits.join('\n')
    };
    const idx = this.editingPassIndex();
    if (idx !== null && idx >= 0 && idx < this.vipConfigForm.passes.length) {
      this.vipConfigForm.passes = this.vipConfigForm.passes.map((item, i) => i === idx ? updatedItem : item);
    } else {
      this.vipConfigForm.passes = [...this.vipConfigForm.passes, updatedItem];
    }
    this.vipPassModalOpen.set(false);
    this.saveVipConfig();
  }

  deleteEditingVipPass(): void {
    const idx = this.editingPassIndex();
    if (idx === null) return;
    const target = this.vipConfigForm.passes[idx];
    if (!target) return;
    if (!confirm(`Xóa vĩnh viễn gói "${target.name}" (${target.passCode})?`)) return;
    this.vipConfigForm.passes = this.vipConfigForm.passes.filter((_, i) => i !== idx);
    this.vipPassModalOpen.set(false);
    this.saveVipConfig();
  }

  syncPassBenefitsFromTier(p: VipPassSpec & { benefitsText?: string }): void {
    const tier = this.vipConfigForm.tiers.find(t => t.code === p.targetTier);
    if (!tier) return;
    const limitLabel = (tier.monthlyVipDiscountLimit ?? 0) < 0
      ? 'không giới hạn lượt/tháng'
      : `tối đa ${tier.monthlyVipDiscountLimit || 3} đơn/tháng`;
    const capLabel = (tier.maxDiscountPerBookingVnd || 0) > 0
      ? `tối đa ${(tier.maxDiscountPerBookingVnd || 0).toLocaleString('vi-VN')}đ/đơn`
      : 'không giới hạn mức giảm';
    const basePerks = tier.perks?.length ? [...tier.perks] : [];
    const firstLine = `Giảm tự động ${tier.autoDiscountPercent}% (${capLabel} · ${limitLabel})`;
    if (basePerks.length > 0) basePerks[0] = firstLine;
    else basePerks.push(firstLine);
    p.benefits = basePerks;
    p.benefitsText = basePerks.join('\n');
  }

  setActiveSection(section: 'CAMPAIGNS' | 'VIP_CONFIG'): void {
    this.activeSection.set(section);
    if (section === 'VIP_CONFIG' && this.vipConfigForm.tiers.length === 0) {
      this.loadVipConfig();
    }
  }

  loadVipConfig(): void {
    this.loadingVipConfig.set(true);
    this.vipService.getAdminVipConfig().subscribe({
      next: res => {
        this.vipConfigForm = {
          globalMaxDiscountPercent: res?.globalMaxDiscountPercent ?? 30,
          tiers: (res?.tiers || []).map(t => ({ ...t })),
          passes: this.mapPassesWithText(res?.passes || [])
        };
        this.vipConfigMeta.set({ updatedBy: res?.updatedBy, updatedAt: res?.updatedAt });
        this.loadingVipConfig.set(false);
      },
      error: () => {
        this.loadingVipConfig.set(false);
        this.toast.error('Không thể tải cấu hình Hạng & Gói VIP.');
      }
    });
  }

  saveVipConfig(): void {
    this.savingVipConfig.set(true);
    const preparedPasses: VipPassSpec[] = this.vipConfigForm.passes.map(p => ({
      passCode: (p.passCode || '').trim().toUpperCase(),
      name: (p.name || '').trim(),
      targetTier: p.targetTier,
      durationMonths: Number(p.durationMonths) || 1,
      priceVnd: Number(p.priceVnd) || 100000,
      bonusPoints: Math.max(0, Number(p.bonusPoints) || 0),
      tagline: (p.tagline || '').trim(),
      benefits: (p.benefitsText || '')
        .split('\n')
        .map(s => s.trim())
        .filter(Boolean)
    }));

    this.vipService.updateAdminVipConfig({
      globalMaxDiscountPercent: Number(this.vipConfigForm.globalMaxDiscountPercent) || 30,
      tiers: this.vipConfigForm.tiers,
      passes: preparedPasses
    }).subscribe({
      next: res => {
        this.savingVipConfig.set(false);
        this.vipConfigForm = {
          globalMaxDiscountPercent: res?.globalMaxDiscountPercent ?? 30,
          tiers: (res?.tiers || []).map((t: VipTierSpec) => ({ ...t })),
          passes: this.mapPassesWithText(res?.passes || [])
        };
        this.vipConfigMeta.set({ updatedBy: res?.updatedBy, updatedAt: res?.updatedAt });
        this.toast.success('Đã lưu cấu hình Hạng & Gói VIP — áp dụng tức thì trên toàn hệ thống!');
      },
      error: err => {
        this.savingVipConfig.set(false);
        this.toast.error(err?.error?.message || 'Không thể lưu cấu hình VIP.');
      }
    });
  }

  resetVipConfig(): void {
    if (!confirm('Khôi phục toàn bộ cấu hình Hạng VIP, hạn mức và Gói VIP về mặc định ban đầu?')) return;
    this.savingVipConfig.set(true);
    this.vipService.resetAdminVipConfig().subscribe({
      next: res => {
        this.savingVipConfig.set(false);
        this.vipConfigForm = {
          globalMaxDiscountPercent: res?.globalMaxDiscountPercent ?? 30,
          tiers: (res?.tiers || []).map((t: VipTierSpec) => ({ ...t })),
          passes: this.mapPassesWithText(res?.passes || [])
        };
        this.vipConfigMeta.set({ updatedBy: res?.updatedBy, updatedAt: res?.updatedAt });
        this.toast.info('Đã khôi phục cấu hình VIP về mặc định.');
      },
      error: () => {
        this.savingVipConfig.set(false);
        this.toast.error('Không thể khôi phục cấu hình mặc định.');
      }
    });
  }

  promotionsList = signal<AdminPromotionItem[]>([]);
  allProvinces = signal<ProvinceWithRegion[]>([]);
  allProperties = signal<SystemPropertyOption[]>([]);
  locationStats = signal<LocationStats | null>(null);
  activeWardProvinceCode = signal<string>('');
  activeWards = signal<LocationWard[]>([]);
  wardSearch = signal<string>('');
  isLoadingWards = signal<boolean>(false);

  @Input() set promotions(v: AdminPromotionItem[]) {
    if (v && Array.isArray(v) && v.length > 0 && this.promotionsList().length === 0) {
      this.promotionsList.set(v);
    }
  }
  get promotions(): AdminPromotionItem[] {
    return this.promotionsList();
  }

  @Output() onExportCsv = new EventEmitter<void>();
  @Output() onCreatePromotion = new EventEmitter<AdminPromotionItem>();

  readonly featureOptions: { code: CampaignFeatureType; label: string; desc: string; icon: string }[] = [
    { code: 'ALL_FEATURES', label: 'Toàn bộ tính năng (Apply All)', desc: 'Áp dụng tất cả dịch vụ trên sàn', icon: 'fa-sparkles' },
    { code: 'ROOM_BOOKING', label: 'Đặt phòng lưu trú', desc: 'Khách sạn, Homestay, Villa, Resort', icon: 'fa-bed' },
    { code: 'LONG_TERM_LEASE', label: 'Thuê dài hạn / Tháng', desc: 'Hợp đồng thuê dài hạn & căn hộ', icon: 'fa-file-contract' },
    { code: 'SERVICE_ADDON', label: 'Dịch vụ phụ trợ', desc: 'Đưa đón sân bay, Ăn sáng, Spa', icon: 'fa-bell-concierge' },
    { code: 'FLASH_DEAL', label: 'Flash Sale / Cuối tuần', desc: 'Kích cầu giờ vàng & dịp lễ', icon: 'fa-bolt' },
    { code: 'FIRST_BOOKING', label: 'Khách đặt lần đầu', desc: 'Thu hút người dùng mới', icon: 'fa-user-plus' },
    { code: 'VIP_LOYALTY', label: 'Thành viên VIP', desc: 'Tri ân khách hàng thân thiết', icon: 'fa-crown' }
  ];

  readonly propertyTypeOptions = [
    { code: 'HOTEL', label: 'Khách sạn' },
    { code: 'HOMESTAY', label: 'Homestay' },
    { code: 'VILLA', label: 'Villa' },
    { code: 'RESORT', label: 'Resort' },
    { code: 'RENTAL_HOUSE', label: 'Nhà cho thuê' }
  ];

  readonly regionMeta: { code: VietnamRegionCode; label: string; highlights: string }[] = [
    { code: 'NORTH', label: 'Miền Bắc', highlights: 'Hà Nội, Hải Phòng, Quảng Ninh (Hạ Long), Lào Cai (Sapa), Ninh Bình...' },
    { code: 'CENTRAL', label: 'Miền Trung & Tây Nguyên', highlights: 'Đà Nẵng (Hội An), Huế, Khánh Hoà (Nha Trang), Lâm Đồng (Đà Lạt, Mũi Né), Gia Lai...' },
    { code: 'SOUTH', label: 'Miền Nam', highlights: 'TP.HCM (Vũng Tàu, Bình Dương), Cần Thơ, An Giang (Phú Quốc), Đồng Nai, Cà Mau...' }
  ];

  // Filters & Pagination
  searchQuery = signal<string>('');
  statusFilter = signal<string>('ALL');
  featureFilter = signal<string>('ALL');
  geoFilter = signal<string>('ALL');
  pageIndex = signal<number>(0);
  pageSize = signal<number>(10);

  // Modal State
  isModalOpen = signal<boolean>(false);
  editingId = signal<number | null>(null);
  isSubmitting = signal<boolean>(false);
  provinceSearch = signal<string>('');
  propertySearch = signal<string>('');
  propertyCityFilter = signal<string>('ALL');

  form: {
    campaignName: string;
    description: string;
    code: string;
    discountPercent: number;
    maxDiscount: number;
    minBookingValue: number;
    validFrom: string;
    validTo: string;
    usageLimit: number;
    status: 'ACTIVE' | 'SCHEDULED' | 'PAUSED';
    stackableWithVip: boolean;
    targetFeature: CampaignFeatureType;
    geoScopeType: CampaignGeoScopeType;
    targetRegions: VietnamRegionCode[];
    targetProvinceCodes: string[];
    targetProvinceNames: string[];
    targetWardCodes: string[];
    targetWardNames: string[];
    targetPropertyIds: number[];
    targetPropertyNames: string[];
    targetPropertyTypes: string[];
  } = this.createEmptyForm();

  mathMin = Math.min;

  ngOnInit(): void {
    this.loadVouchers();
    this.loadProvinces();
    this.loadProperties();
  }

  private loadProperties(): void {
    this.http.get<SystemPropertyOption[]>(`${environment.apiUrl}/stay-manager/properties`).subscribe({
      next: rows => this.allProperties.set(rows || []),
      error: () => {}
    });
  }

  private loadProvinces(): void {
    this.locationService.getStats().subscribe({
      next: st => this.locationStats.set(st),
      error: () => {}
    });
    this.locationService.getProvinces().subscribe({
      next: list => {
        const enriched: ProvinceWithRegion[] = (list || []).map(p => ({
          ...p,
          region: this.resolveRegionFromCode(p.code),
          legacyAliases: LEGACY_SEARCH_ALIASES[p.code] || '',
          mergedHint: MERGED_PROVINCE_HINTS[p.code] || ''
        }));
        this.allProvinces.set(enriched);
      },
      error: () => {}
    });
  }

  private resolveRegionFromCode(code: string): VietnamRegionCode {
    if (NORTH_CODES.has(code)) return 'NORTH';
    if (CENTRAL_CODES.has(code)) return 'CENTRAL';
    return 'SOUTH';
  }

  loadVouchers(): void {
    this.http.get<any[]>(`${environment.apiUrl}/stay-manager/vouchers`).subscribe({
      next: rows => {
        const mapped: AdminPromotionItem[] = (rows || []).map(v => {
          const maxDisc = Number(v.maxDiscount || 0);
          const limit = Number(v.maxUsageCount || 100);
          const regions = v.targetRegions
            ? String(v.targetRegions).split(',').map((s: string) => s.trim().toUpperCase()).filter(Boolean) as VietnamRegionCode[]
            : [];
          const provCodes = v.targetProvinceCodes
            ? String(v.targetProvinceCodes).split(',').map((s: string) => s.trim()).filter(Boolean)
            : [];
          const provNames = v.targetProvinceNames
            ? String(v.targetProvinceNames).split(',').map((s: string) => s.trim()).filter(Boolean)
            : [];
          const wardCodes = v.targetWardCodes
            ? String(v.targetWardCodes).split(',').map((s: string) => s.trim()).filter(Boolean)
            : [];
          const wardNames = v.targetWardNames
            ? String(v.targetWardNames).split(',').map((s: string) => s.trim()).filter(Boolean)
            : [];
          const propIds = v.targetPropertyIds
            ? String(v.targetPropertyIds).split(',').map((s: string) => Number(s.trim())).filter((n: number) => !isNaN(n) && n > 0)
            : [];
          const propNames = v.targetPropertyNames
            ? String(v.targetPropertyNames).split(',').map((s: string) => s.trim()).filter(Boolean)
            : [];
          const propTypes = v.targetPropertyTypes
            ? String(v.targetPropertyTypes).split(',').map((s: string) => s.trim().toUpperCase()).filter(Boolean)
            : ['ALL'];

          return {
            id: v.id,
            campaignName: v.campaignName || v.appliedTargetDisplay || `Chiến dịch ${v.code}`,
            description: v.description || '',
            code: v.code,
            discountPercent: Number(v.discountPercent || 0),
            maxDiscount: maxDisc,
            minBookingValue: Number(v.minBookingValue || 0),
            validFrom: v.validFrom || '',
            validTo: v.validUntil || '',
            eligibleScope: v.appliedTargetDisplay || 'Toàn quốc (Apply All)',
            targetFeature: (v.targetFeature || 'ALL_FEATURES') as CampaignFeatureType,
            geoScopeType: (v.geoScopeType || 'ALL_VIETNAM') as CampaignGeoScopeType,
            targetRegions: regions,
            targetProvinceCodes: provCodes,
            targetProvinceNames: provNames,
            targetWardCodes: wardCodes,
            targetWardNames: wardNames,
            targetPropertyIds: propIds,
            targetPropertyNames: propNames,
            targetPropertyTypes: propTypes,
            usageLimit: limit,
            usedCount: Number(v.usedCount || 0),
            budgetTotal: maxDisc * limit,
            stackableWithVip: v.stackableWithVip !== undefined && v.stackableWithVip !== null
              ? Boolean(v.stackableWithVip)
              : (v.targetFeature === 'VIP_LOYALTY' || (v.targetFeature !== 'FLASH_DEAL' && Number(v.discountPercent || 0) < 20)),
            status: (v.status === 'UPCOMING' ? 'SCHEDULED' : (v.status || 'ACTIVE')) as any
          };
        });
        mapped.sort((a, b) => (b.id || 0) - (a.id || 0));
        this.promotionsList.set(mapped);
      },
      error: () => {}
    });
  }

  // Computed KPIs
  totalPromotionsCount = computed(() => this.promotionsList().length);
  activeCount = computed(() => this.promotionsList().filter(p => p.status === 'ACTIVE').length);
  scheduledCount = computed(() => this.promotionsList().filter(p => p.status === 'SCHEDULED').length);
  pausedCount = computed(() => this.promotionsList().filter(p => p.status === 'PAUSED').length);
  expiredCount = computed(() => this.promotionsList().filter(p => p.status === 'EXPIRED').length);
  nationwideCount = computed(() => this.promotionsList().filter(p => p.geoScopeType === 'ALL_VIETNAM').length);
  geoTargetedCount = computed(() => this.promotionsList().filter(p => p.geoScopeType !== 'ALL_VIETNAM').length);
  totalBudget = computed(() => this.promotionsList().reduce((acc, p) => acc + (p.budgetTotal || 0), 0));
  totalUsedCount = computed(() => this.promotionsList().reduce((acc, p) => acc + (p.usedCount || 0), 0));

  filteredPromotions = computed(() => {
    let list = this.promotionsList();
    const q = this.normalizeVi(this.searchQuery());
    const st = this.statusFilter();
    const feat = this.featureFilter();
    const geo = this.geoFilter();

    if (st !== 'ALL') list = list.filter(p => p.status === st);
    if (feat !== 'ALL') list = list.filter(p => p.targetFeature === feat);
    if (geo === 'ALL_VIETNAM') {
      list = list.filter(p => !p.geoScopeType || p.geoScopeType === 'ALL_VIETNAM');
    } else if (geo === 'BY_PROVINCE') {
      list = list.filter(p => p.geoScopeType === 'BY_PROVINCE');
    } else if (geo === 'BY_PROPERTY') {
      list = list.filter(p => p.geoScopeType === 'BY_PROPERTY');
    } else if (geo === 'NORTH' || geo === 'CENTRAL' || geo === 'SOUTH') {
      list = list.filter(p =>
        (p.geoScopeType === 'BY_REGION' && (p.targetRegions || []).includes(geo as VietnamRegionCode)) ||
        (p.geoScopeType === 'BY_PROVINCE' && (p.targetProvinceCodes || []).some(c => this.resolveRegionFromCode(c) === geo))
      );
    }

    if (q) {
      list = list.filter(p =>
        this.normalizeVi(p.campaignName).includes(q) ||
        this.normalizeVi(p.code).includes(q) ||
        this.normalizeVi(p.description || '').includes(q) ||
        this.normalizeVi((p.targetProvinceNames || []).join(' ')).includes(q) ||
        this.normalizeVi((p.targetPropertyNames || []).join(' ')).includes(q) ||
        this.normalizeVi(p.eligibleScope).includes(q)
      );
    }
    return [...list].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  paginatedPromotions = computed(() => {
    const list = this.filteredPromotions();
    const start = this.pageIndex() * this.pageSize();
    return list.slice(start, start + this.pageSize());
  });

  setStatusFilter(st: string): void { this.statusFilter.set(st); this.pageIndex.set(0); }
  onSearchChange(val: string): void { this.searchQuery.set(val); this.pageIndex.set(0); }
  onPageSizeChange(val: number): void { this.pageSize.set(Number(val)); this.pageIndex.set(0); }
  setPage(p: number): void { this.pageIndex.set(p); }

  resetFilters(): void {
    this.searchQuery.set('');
    this.statusFilter.set('ALL');
    this.featureFilter.set('ALL');
    this.geoFilter.set('ALL');
    this.pageIndex.set(0);
  }

  trackById(index: number, item: AdminPromotionItem): any { return item.id ?? index; }

  // =========================================================================
  // MODAL FORM HELPERS (GEO + FEATURE + PROPERTY TYPES)
  // =========================================================================
  private createEmptyForm() {
    const today = new Date().toISOString().split('T')[0];
    return {
      campaignName: '',
      description: '',
      code: '',
      discountPercent: 15,
      maxDiscount: 300000,
      minBookingValue: 800000,
      validFrom: today,
      validTo: '2026-12-31',
      usageLimit: 300,
      status: 'ACTIVE' as 'ACTIVE' | 'SCHEDULED' | 'PAUSED',
      stackableWithVip: true,
      targetFeature: 'ALL_FEATURES' as CampaignFeatureType,
      geoScopeType: 'ALL_VIETNAM' as CampaignGeoScopeType,
      targetRegions: [] as VietnamRegionCode[],
      targetProvinceCodes: [] as string[],
      targetProvinceNames: [] as string[],
      targetWardCodes: [] as string[],
      targetWardNames: [] as string[],
      targetPropertyIds: [] as number[],
      targetPropertyNames: [] as string[],
      targetPropertyTypes: ['ALL'] as string[]
    };
  }

  openCreateModal(): void {
    this.editingId.set(null);
    this.form = this.createEmptyForm();
    this.provinceSearch.set('');
    this.propertySearch.set('');
    this.propertyCityFilter.set('ALL');
    this.activeWardProvinceCode.set('');
    this.activeWards.set([]);
    this.wardSearch.set('');
    this.isModalOpen.set(true);
  }

  openEditModal(p: AdminPromotionItem): void {
    this.editingId.set(p.id);
    this.form = {
      campaignName: p.campaignName,
      description: p.description || '',
      code: p.code,
      discountPercent: p.discountPercent,
      maxDiscount: p.maxDiscount,
      minBookingValue: p.minBookingValue,
      validFrom: p.validFrom,
      validTo: p.validTo,
      usageLimit: p.usageLimit,
      status: p.status === 'EXPIRED' ? 'PAUSED' : p.status,
      stackableWithVip: p.stackableWithVip !== undefined ? Boolean(p.stackableWithVip) : true,
      targetFeature: p.targetFeature || 'ALL_FEATURES',
      geoScopeType: p.geoScopeType || 'ALL_VIETNAM',
      targetRegions: [...(p.targetRegions || [])],
      targetProvinceCodes: [...(p.targetProvinceCodes || [])],
      targetProvinceNames: [...(p.targetProvinceNames || [])],
      targetWardCodes: [...(p.targetWardCodes || [])],
      targetWardNames: [...(p.targetWardNames || [])],
      targetPropertyIds: [...(p.targetPropertyIds || [])],
      targetPropertyNames: [...(p.targetPropertyNames || [])],
      targetPropertyTypes: p.targetPropertyTypes?.length ? [...p.targetPropertyTypes] : ['ALL']
    };
    this.provinceSearch.set('');
    this.propertySearch.set('');
    this.propertyCityFilter.set('ALL');
    this.activeWardProvinceCode.set('');
    this.activeWards.set([]);
    this.wardSearch.set('');
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
  }

  generateSmartCode(): void {
    let prefix = 'STAY';
    if (this.form.geoScopeType === 'BY_REGION' && this.form.targetRegions.length === 1) {
      prefix = this.form.targetRegions[0] === 'NORTH' ? 'BAC' : (this.form.targetRegions[0] === 'CENTRAL' ? 'TRUNG' : 'NAM');
    } else if (this.form.geoScopeType === 'BY_PROVINCE' && this.form.targetProvinceNames.length > 0) {
      prefix = this.normalizeVi(this.form.targetProvinceNames[0]).replace(/\s+/g, '').toUpperCase().slice(0, 6);
    } else if (this.form.targetFeature !== 'ALL_FEATURES') {
      prefix = this.form.targetFeature.split('_')[0];
    }
    this.form.code = `${prefix}${this.form.discountPercent || 15}`;
  }

  isAllPropertyTypesSelected(): boolean {
    return this.form.targetPropertyTypes.length === 0 || this.form.targetPropertyTypes.includes('ALL');
  }

  selectAllPropertyTypes(): void {
    this.form.targetPropertyTypes = ['ALL'];
  }

  togglePropertyType(code: string): void {
    let next = this.form.targetPropertyTypes.filter(t => t !== 'ALL');
    if (next.includes(code)) next = next.filter(t => t !== code);
    else next.push(code);
    this.form.targetPropertyTypes = next.length === 0 ? ['ALL'] : next;
  }

  setGeoScope(scope: CampaignGeoScopeType): void {
    this.form.geoScopeType = scope;
    if (scope === 'BY_REGION' && this.form.targetRegions.length === 0) {
      this.form.targetRegions = ['CENTRAL'];
    }
  }

  toggleRegion(code: VietnamRegionCode): void {
    if (this.form.targetRegions.includes(code)) {
      this.form.targetRegions = this.form.targetRegions.filter(r => r !== code);
    } else {
      this.form.targetRegions = [...this.form.targetRegions, code];
    }
  }

  selectAllRegions(): void {
    this.form.targetRegions = ['NORTH', 'CENTRAL', 'SOUTH'];
  }

  getProvincesByRegion(region: VietnamRegionCode): ProvinceWithRegion[] {
    return this.allProvinces().filter(p => p.region === region);
  }

  filteredProvincesForRegion(region: VietnamRegionCode): ProvinceWithRegion[] {
    const q = this.normalizeVi(this.provinceSearch());
    return this.allProvinces().filter(p => {
      if (p.region !== region) return false;
      if (!q) return true;
      return (
        this.normalizeVi(p.name).includes(q) ||
        this.normalizeVi(p.fullName).includes(q) ||
        p.code.includes(q) ||
        p.legacyAliases.includes(q)
      );
    });
  }

  toggleProvince(prov: ProvinceWithRegion): void {
    const exists = this.form.targetProvinceCodes.includes(prov.code);
    if (exists) {
      const idx = this.form.targetProvinceCodes.indexOf(prov.code);
      this.form.targetProvinceCodes = this.form.targetProvinceCodes.filter(c => c !== prov.code);
      this.form.targetProvinceNames = this.form.targetProvinceNames.filter((_, i) => i !== idx);
    } else {
      this.form.targetProvinceCodes = [...this.form.targetProvinceCodes, prov.code];
      this.form.targetProvinceNames = [...this.form.targetProvinceNames, prov.name];
    }
  }

  selectAllProvinces(): void {
    const all = this.allProvinces();
    this.form.targetProvinceCodes = all.map(p => p.code);
    this.form.targetProvinceNames = all.map(p => p.name);
  }

  toggleRegionProvinces(region: VietnamRegionCode): void {
    const regionProvs = this.getProvincesByRegion(region);
    const codeSet = new Set(this.form.targetProvinceCodes);
    const allIn = regionProvs.every(p => codeSet.has(p.code));
    if (allIn) {
      const removeSet = new Set(regionProvs.map(p => p.code));
      const kept = this.allProvinces().filter(p => codeSet.has(p.code) && !removeSet.has(p.code));
      this.form.targetProvinceCodes = kept.map(p => p.code);
      this.form.targetProvinceNames = kept.map(p => p.name);
    } else {
      for (const p of regionProvs) {
        if (!codeSet.has(p.code)) {
          this.form.targetProvinceCodes = [...this.form.targetProvinceCodes, p.code];
          this.form.targetProvinceNames = [...this.form.targetProvinceNames, p.name];
          codeSet.add(p.code);
        }
      }
    }
  }

  clearProvinces(): void {
    this.form.targetProvinceCodes = [];
    this.form.targetProvinceNames = [];
    this.clearWards();
  }

  loadWardsForProvince(provinceCode: string): void {
    this.activeWardProvinceCode.set(provinceCode);
    this.wardSearch.set('');
    this.activeWards.set([]);
    if (!provinceCode) return;
    this.isLoadingWards.set(true);
    this.locationService.getWards(provinceCode).subscribe({
      next: list => {
        this.activeWards.set(list || []);
        this.isLoadingWards.set(false);
      },
      error: () => this.isLoadingWards.set(false)
    });
  }

  filteredActiveWards(): LocationWard[] {
    const q = this.normalizeVi(this.wardSearch());
    return this.activeWards().filter(w =>
      !q || this.normalizeVi(w.fullName).includes(q) || this.normalizeVi(w.name).includes(q)
    ).slice(0, 80);
  }

  toggleWard(w: LocationWard): void {
    const idx = this.form.targetWardCodes.indexOf(w.code);
    if (idx >= 0) {
      this.form.targetWardCodes = this.form.targetWardCodes.filter(c => c !== w.code);
      this.form.targetWardNames = this.form.targetWardNames.filter((_, i) => i !== idx);
    } else {
      this.form.targetWardCodes = [...this.form.targetWardCodes, w.code];
      this.form.targetWardNames = [...this.form.targetWardNames, w.fullName];
    }
  }

  clearWards(): void {
    this.form.targetWardCodes = [];
    this.form.targetWardNames = [];
    this.activeWardProvinceCode.set('');
    this.activeWards.set([]);
  }

  // Specific Hotels / Properties Picker Helpers
  propertyCities = computed(() => {
    const set = new Set<string>();
    for (const p of this.allProperties()) {
      if (p.city) set.add(p.city.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  });

  filteredPropertiesList = computed(() => {
    const q = this.normalizeVi(this.propertySearch());
    const city = this.propertyCityFilter();
    return this.allProperties().filter(p => {
      if (city !== 'ALL' && (p.city || '').trim() !== city) return false;
      if (!q) return true;
      return (
        this.normalizeVi(p.name).includes(q) ||
        this.normalizeVi(p.city || '').includes(q) ||
        this.normalizeVi(p.propertyType || '').includes(q) ||
        String(p.id) === q
      );
    });
  });

  toggleProperty(prop: SystemPropertyOption): void {
    const idx = this.form.targetPropertyIds.indexOf(prop.id);
    if (idx >= 0) {
      this.form.targetPropertyIds = this.form.targetPropertyIds.filter(id => id !== prop.id);
      this.form.targetPropertyNames = this.form.targetPropertyNames.filter((_, i) => i !== idx);
    } else {
      this.form.targetPropertyIds = [...this.form.targetPropertyIds, prop.id];
      this.form.targetPropertyNames = [...this.form.targetPropertyNames, prop.name];
    }
  }

  selectAllFilteredProperties(): void {
    const idSet = new Set(this.form.targetPropertyIds);
    for (const p of this.filteredPropertiesList()) {
      if (!idSet.has(p.id)) {
        this.form.targetPropertyIds = [...this.form.targetPropertyIds, p.id];
        this.form.targetPropertyNames = [...this.form.targetPropertyNames, p.name];
        idSet.add(p.id);
      }
    }
  }

  selectAllProperties(): void {
    const all = this.allProperties();
    this.form.targetPropertyIds = all.map(p => p.id);
    this.form.targetPropertyNames = all.map(p => p.name);
  }

  clearProperties(): void {
    this.form.targetPropertyIds = [];
    this.form.targetPropertyNames = [];
  }

  liveScopePreview(): string {
    const feat = this.getFeatureLabel(this.form.targetFeature);
    const prop = this.formatPropertyTypes(this.form.targetPropertyTypes);
    let geo = 'Toàn quốc (Apply All)';
    if (this.form.geoScopeType === 'BY_REGION') {
      geo = this.form.targetRegions.length
        ? this.form.targetRegions.map(r => this.getRegionLabel(r)).join(', ')
        : 'Chưa chọn khu vực';
    } else if (this.form.geoScopeType === 'BY_PROVINCE') {
      const n = this.form.targetProvinceNames.length;
      if (n === 0) geo = 'Chưa chọn tỉnh/thành';
      else if (n === this.allProvinces().length && n > 0) geo = `Toàn bộ ${n} Tỉnh/TP (Apply All)`;
      else if (n <= 4) geo = this.form.targetProvinceNames.join(', ');
      else geo = `${this.form.targetProvinceNames.slice(0, 3).join(', ')} và +${n - 3} tỉnh khác`;
    } else if (this.form.geoScopeType === 'BY_PROPERTY') {
      const n = this.form.targetPropertyNames.length;
      if (n === 0) geo = 'Chưa chọn khách sạn / cơ sở nào';
      else if (n <= 2) geo = this.form.targetPropertyNames.join(', ');
      else geo = `${this.form.targetPropertyNames.slice(0, 2).join(', ')} và +${n - 2} cơ sở khác`;
    }
    return `${feat} · ${prop} · ${geo}`;
  }

  submitCampaign(): void {
    const code = (this.form.code || '').trim().toUpperCase();
    if (!this.form.campaignName.trim() || !code) {
      this.toast.warning('Vui lòng nhập đầy đủ Tên chiến dịch và Mã Voucher.');
      return;
    }
    if (this.form.geoScopeType === 'BY_REGION' && this.form.targetRegions.length === 0) {
      this.toast.warning('Vui lòng chọn ít nhất 1 khu vực (Miền Bắc / Trung / Nam) hoặc chuyển sang Toàn quốc.');
      return;
    }
    if (this.form.geoScopeType === 'BY_PROVINCE' && this.form.targetProvinceCodes.length === 0) {
      this.toast.warning('Vui lòng chọn ít nhất 1 tỉnh/thành hoặc chuyển sang Toàn quốc (Apply All).');
      return;
    }
    if (this.form.geoScopeType === 'BY_PROPERTY' && this.form.targetPropertyIds.length === 0) {
      this.toast.warning('Vui lòng chọn ít nhất 1 khách sạn / cơ sở hoặc chuyển sang Toàn quốc (Apply All).');
      return;
    }

    const effectiveGeoScope: CampaignGeoScopeType =
      this.form.geoScopeType === 'BY_REGION' && this.form.targetRegions.length === 3
        ? 'ALL_VIETNAM'
        : this.form.geoScopeType;

    const payload = {
      campaignName: this.form.campaignName.trim(),
      description: this.form.description.trim(),
      code,
      discountPercent: Number(this.form.discountPercent) || 10,
      maxDiscount: Number(this.form.maxDiscount) || 200000,
      minBookingValue: Number(this.form.minBookingValue) || 0,
      validFrom: this.form.validFrom || new Date().toISOString().split('T')[0],
      validUntil: this.form.validTo || '2026-12-31',
      usageLimitType: 'LIMITED',
      maxUsageCount: Number(this.form.usageLimit) || 300,
      status: this.form.status,
      stackableWithVip: Boolean(this.form.stackableWithVip),
      scopeType: 'ALL_ROOMS',
      targetFeature: this.form.targetFeature,
      geoScopeType: effectiveGeoScope,
      targetRegions: effectiveGeoScope === 'BY_REGION' ? this.form.targetRegions.join(',') : null,
      targetProvinceCodes: effectiveGeoScope === 'BY_PROVINCE' ? this.form.targetProvinceCodes.join(',') : null,
      targetProvinceNames: effectiveGeoScope === 'BY_PROVINCE' ? this.form.targetProvinceNames.join(',') : null,
      targetWardCodes: effectiveGeoScope === 'BY_PROVINCE' && this.form.targetWardCodes.length ? this.form.targetWardCodes.join(',') : null,
      targetWardNames: effectiveGeoScope === 'BY_PROVINCE' && this.form.targetWardNames.length ? this.form.targetWardNames.join(',') : null,
      targetPropertyIds: effectiveGeoScope === 'BY_PROPERTY' ? this.form.targetPropertyIds.join(',') : null,
      targetPropertyNames: effectiveGeoScope === 'BY_PROPERTY' ? this.form.targetPropertyNames.join(',') : null,
      targetPropertyTypes: this.isAllPropertyTypesSelected() ? 'ALL' : this.form.targetPropertyTypes.join(',')
    };

    this.isSubmitting.set(true);
    const id = this.editingId();
    const req$ = id
      ? this.http.put<any>(`${environment.apiUrl}/stay-manager/vouchers/${id}`, payload)
      : this.http.post<any>(`${environment.apiUrl}/stay-manager/vouchers`, payload);

    req$.subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.toast.success(id ? `Đã cập nhật chiến dịch [${code}]!` : `Đã phát hành chiến dịch [${code}] thành công!`);
        this.loadVouchers();
        this.closeModal();
      },
      error: err => {
        this.isSubmitting.set(false);
        this.toast.error(err?.error?.message || 'Không thể lưu chiến dịch (kiểm tra trùng mã Voucher).');
      }
    });
  }

  toggleStatus(p: AdminPromotionItem): void {
    const nextStatus = p.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    this.http.put<any>(`${environment.apiUrl}/stay-manager/vouchers/${p.id}/status`, { status: nextStatus }).subscribe({
      next: () => {
        this.promotionsList.update(list => list.map(item => item.id === p.id ? { ...item, status: nextStatus as any } : item));
        this.toast.success(`Đã chuyển [${p.code}] sang trạng thái ${this.getStatusLabel(nextStatus)}.`);
      },
      error: err => this.toast.error(err?.error?.message || 'Không thể cập nhật trạng thái.')
    });
  }

  deletePromotion(p: AdminPromotionItem): void {
    if (!confirm(`Xóa vĩnh viễn chiến dịch "${p.campaignName}" (${p.code})?`)) return;
    this.http.delete(`${environment.apiUrl}/stay-manager/vouchers/${p.id}`).subscribe({
      next: () => {
        this.promotionsList.update(list => list.filter(i => i.id !== p.id));
        this.toast.success(`Đã xóa chiến dịch [${p.code}].`);
      },
      error: () => this.toast.error('Không thể xóa chiến dịch.')
    });
  }

  copyCode(code: string): void {
    navigator.clipboard.writeText(code);
    this.toast.info(`Đã sao chép mã: ${code}`);
  }

  exportCampaignsCsv(): void {
    const rows = this.filteredPromotions();
    const header = ['Ma Code', 'Ten Chien Dich', 'Tinh Nang', 'Loai Hinh', 'Pham Vi Dia Ly', 'Khu Vuc / Tinh Thanh', 'Giam %', 'Giam Toi Da', 'Don Toi Thieu', 'Hieu Luc', 'Da Dung', 'Trang Thai'];
    const lines = [
      header.join(','),
      ...rows.map(p => [
        p.code,
        `"${(p.campaignName || '').replace(/"/g, '""')}"`,
        `"${this.getFeatureLabel(p.targetFeature || 'ALL_FEATURES')}"`,
        `"${this.formatPropertyTypes(p.targetPropertyTypes || ['ALL'])}"`,
        p.geoScopeType || 'ALL_VIETNAM',
        `"${!p.geoScopeType || p.geoScopeType === 'ALL_VIETNAM' ? 'Toàn quốc' : (p.geoScopeType === 'BY_REGION' ? (p.targetRegions || []).map(r => this.getRegionLabel(r)).join('; ') : (p.geoScopeType === 'BY_PROPERTY' ? (p.targetPropertyNames || []).join('; ') : (p.targetProvinceNames || []).join('; ')))}"`,
        p.discountPercent, p.maxDiscount, p.minBookingValue,
        `${p.validFrom} - ${p.validTo}`,
        `${p.usedCount}/${p.usageLimit}`,
        p.status
      ].join(','))
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartstay-campaigns-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.toast.success(`Đã xuất ${rows.length} chiến dịch ra CSV.`);
  }

  // Labels & Helpers
  getFeatureLabel(code: CampaignFeatureType): string {
    return this.featureOptions.find(f => f.code === code)?.label || code;
  }

  getFeatureIcon(code: CampaignFeatureType): string {
    return this.featureOptions.find(f => f.code === code)?.icon || 'fa-tag';
  }

  getRegionLabel(code: VietnamRegionCode): string {
    return this.regionMeta.find(r => r.code === code)?.label || code;
  }

  formatPropertyTypes(types: string[]): string {
    if (!types || types.length === 0 || types.includes('ALL')) return 'Tất cả loại hình';
    return types.map(t => this.propertyTypeOptions.find(o => o.code === t)?.label || t).join(', ');
  }

  getStatusPillClass(status: string): string {
    if (status === 'ACTIVE') return 'status-active';
    if (status === 'SCHEDULED') return 'status-pending';
    if (status === 'PAUSED') return 'status-locked';
    return 'status-neutral';
  }

  getStatusDotClass(status: string): string {
    if (status === 'ACTIVE') return 'active-dot';
    if (status === 'SCHEDULED') return 'pending-dot';
    if (status === 'PAUSED') return 'locked-dot';
    return 'neutral-dot';
  }

  getStatusLabel(status: string): string {
    if (status === 'ACTIVE') return 'Đang chạy';
    if (status === 'SCHEDULED') return 'Lên lịch';
    if (status === 'PAUSED') return 'Tạm dừng';
    if (status === 'EXPIRED') return 'Hết hạn';
    return status;
  }

  private normalizeVi(s: string): string {
    return (s || '')
      .toLowerCase()
      .replace(/đ/g, 'd')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }
}
