import { Component, Input, Output, EventEmitter, signal, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MarketplaceListing } from '../../../shared/models/dashboard.models';

export interface OtaBoostSubmitEvent {
  listing: MarketplaceListing;
  action: 'ACTIVATE' | 'STOP';
  boostMode?: 'COMMISSION_BOOST' | 'PREPAID_PACKAGE';
  packageCode?: string;
  paymentMethod?: 'HOST_WALLET' | 'VIETQR' | 'PAY_PER_BOOKING';
  onComplete?: () => void;
}

@Component({
  selector: 'app-ota-boost-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styleUrl: '../agent-portal.css',
  styles: [`
    .boost-full-backdrop {
      position: fixed !important;
      inset: 0 !important;
      top: 0 !important;
      left: 0 !important;
      right: 0 !important;
      bottom: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      z-index: 10050 !important;
      background: rgba(10, 15, 28, 0.76) !important;
      backdrop-filter: blur(12px) !important;
      -webkit-backdrop-filter: blur(12px) !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      padding: 16px !important;
      margin: 0 !important;
    }
    .boost-modal-dialog {
      width: min(880px, 96vw);
      max-height: 92vh;
      overflow-y: auto;
      background: #0f172a;
      color: #f8fafc;
      border: 1px solid rgba(148, 163, 184, 0.28);
      border-radius: 22px;
      padding: 24px 28px;
      box-shadow: 0 30px 70px rgba(0, 0, 0, 0.6);
    }
    .boost-option-card {
      width: 100%;
      text-align: left;
      border: 2px solid rgba(148, 163, 184, 0.25);
      border-radius: 16px;
      padding: 16px;
      cursor: pointer;
      transition: all 0.2s ease;
      background: rgba(30, 41, 59, 0.65);
      color: inherit;
    }
    .boost-option-card:hover {
      border-color: rgba(148, 163, 184, 0.55);
      transform: translateY(-1px);
    }
    .boost-option-card.active-opt1 {
      border-color: #f59e0b !important;
      background: rgba(245, 158, 11, 0.14) !important;
      box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.24) !important;
    }
    .boost-option-card.active-opt2 {
      border-color: #8b5cf6 !important;
      background: rgba(139, 92, 246, 0.16) !important;
      box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.24) !important;
    }

    /* Package / Tier Selection Cards */
    .boost-tier-card {
      width: 100%;
      text-align: left;
      display: flex;
      flex-direction: column;
      border: 2px solid rgba(148, 163, 184, 0.28);
      border-radius: 16px;
      padding: 14px 16px;
      cursor: pointer;
      transition: all 0.18s ease;
      background: rgba(15, 23, 42, 0.6);
      color: inherit;
      position: relative;
    }
    .boost-tier-card:hover {
      border-color: rgba(129, 140, 248, 0.65);
      transform: translateY(-2px);
    }
    .boost-tier-card.selected-comm {
      border-color: #f59e0b !important;
      background: rgba(245, 158, 11, 0.16) !important;
      box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.26), 0 8px 20px rgba(245, 158, 11, 0.15) !important;
    }
    .boost-tier-card.selected-pkg {
      border-color: #8b5cf6 !important;
      background: rgba(139, 92, 246, 0.18) !important;
      box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.26), 0 8px 20px rgba(139, 92, 246, 0.16) !important;
    }

    .boost-radio-dot {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      border: 2px solid #94a3b8;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: all 0.18s ease;
    }
    .boost-radio-dot.checked-comm {
      border-color: #f59e0b;
      background: #f59e0b;
      color: #0f172a;
    }
    .boost-radio-dot.checked-pkg {
      border-color: #8b5cf6;
      background: #8b5cf6;
      color: #ffffff;
    }

    .boost-sim-box {
      border-radius: 16px;
      padding: 16px 18px;
      background: rgba(15, 23, 42, 0.55);
      border: 1.5px dashed rgba(148, 163, 184, 0.35);
    }

    /* ===== LIGHT MODE SUPPORT (WITHOUT OVERRIDING SELECTED STATES!) ===== */
    :host-context(.light-mode) .boost-modal-dialog,
    :host-context(body.theme-light) .boost-modal-dialog {
      background: #ffffff;
      color: #0f172a;
      border-color: #cbd5e1;
      box-shadow: 0 30px 70px rgba(15, 23, 42, 0.32);
    }
    :host-context(.light-mode) .boost-option-card:not(.active-opt1):not(.active-opt2),
    :host-context(body.theme-light) .boost-option-card:not(.active-opt1):not(.active-opt2) {
      background: #f8fafc;
      border-color: #cbd5e1;
      color: #0f172a;
    }
    :host-context(.light-mode) .boost-option-card.active-opt1,
    :host-context(body.theme-light) .boost-option-card.active-opt1 {
      background: #fffbeb !important;
      border-color: #f59e0b !important;
      color: #0f172a !important;
    }
    :host-context(.light-mode) .boost-option-card.active-opt2,
    :host-context(body.theme-light) .boost-option-card.active-opt2 {
      background: #f5f3ff !important;
      border-color: #7c3aed !important;
      color: #0f172a !important;
    }
    :host-context(.light-mode) .boost-tier-card:not(.selected-comm):not(.selected-pkg),
    :host-context(body.theme-light) .boost-tier-card:not(.selected-comm):not(.selected-pkg) {
      background: #ffffff;
      border-color: #cbd5e1;
      color: #0f172a;
    }
    :host-context(.light-mode) .boost-tier-card.selected-comm,
    :host-context(body.theme-light) .boost-tier-card.selected-comm {
      background: #fffbeb !important;
      border-color: #f59e0b !important;
      color: #0f172a !important;
      box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.25) !important;
    }
    :host-context(.light-mode) .boost-tier-card.selected-pkg,
    :host-context(body.theme-light) .boost-tier-card.selected-pkg {
      background: #f5f3ff !important;
      border-color: #7c3aed !important;
      color: #0f172a !important;
      box-shadow: 0 0 0 3px rgba(124, 58, 237, 0.22) !important;
    }
    :host-context(.light-mode) .boost-sim-box,
    :host-context(body.theme-light) .boost-sim-box {
      background: #f8fafc;
      border-color: #cbd5e1;
      color: #0f172a;
    }
  `],
  template: `
    <div *ngIf="listing as target" class="boost-full-backdrop" (click)="close()">
      <div class="boost-modal-dialog" (click)="$event.stopPropagation()">

        <!-- Header -->
        <div class="d-flex align-items-start justify-content-between gap-3 pb-3 mb-3 border-bottom border-secondary border-opacity-25">
          <div>
            <div class="d-flex align-items-center gap-2 flex-wrap mb-1">
              <span class="badge bg-warning text-dark rounded-pill fw-bold px-2.5">
                <i class="fas fa-rocket me-1"></i>ĐẨY TOP OTA · SMARTRANK v2.0
              </span>
              <span *ngIf="isBoostActive(target)" class="badge bg-success rounded-pill px-2.5">
                Đang bật: {{ getBoostStatusText(target) }}
              </span>
            </div>
            <h5 class="fw-bold mb-0">{{ target.title || target.roomNumber || target.roomType }}</h5>
            <div class="small text-secondary mt-1">
              {{ target.propertyName }} · Giá niêm yết: <strong>{{ (target.finalOnlinePrice || target.otaPrice) | number }}đ/đêm</strong> · Hoa hồng sàn gốc: <strong>{{ commissionRate || 10 }}%</strong>
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-outline-secondary rounded-circle" style="width:34px;height:34px;" (click)="close()">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <!-- 2 OPTION CARDS -->
        <div class="row g-3 mb-4">
          <div class="col-12 col-md-6">
            <button type="button"
                    class="boost-option-card h-100"
                    [class.active-opt1]="selectedBoostMode() === 'COMMISSION_BOOST'"
                    (click)="selectBoostMode('COMMISSION_BOOST')">
              <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="badge bg-warning text-dark rounded-pill fw-bold">OPTION 1 · TRẢ SAU THEO ĐƠN</span>
                <span class="boost-radio-dot" [class.checked-comm]="selectedBoostMode() === 'COMMISSION_BOOST'">
                  <i *ngIf="selectedBoostMode() === 'COMMISSION_BOOST'" class="fas fa-check" style="font-size:0.65rem;"></i>
                </span>
              </div>
              <div class="fw-bold mb-1"><i class="fas fa-percent text-warning me-2"></i>Tăng Hoa Hồng Sàn (0đ Trả Trước)</div>
              <div class="small text-secondary">
                Bật miễn phí ngay — <strong>không có khách đặt = 0đ chi phí</strong>. Chỉ cộng thêm % hoa hồng khi có đơn đặt phòng thành công (kiểu Booking.com Visibility Booster).
              </div>
            </button>
          </div>

          <div class="col-12 col-md-6">
            <button type="button"
                    class="boost-option-card h-100"
                    [class.active-opt2]="selectedBoostMode() === 'PREPAID_PACKAGE'"
                    (click)="selectBoostMode('PREPAID_PACKAGE')">
              <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="badge rounded-pill fw-bold text-white" style="background: #7c3aed;">OPTION 2 · GÓI CỐ ĐỊNH</span>
                <span class="boost-radio-dot" [class.checked-pkg]="selectedBoostMode() === 'PREPAID_PACKAGE'">
                  <i *ngIf="selectedBoostMode() === 'PREPAID_PACKAGE'" class="fas fa-check" style="font-size:0.65rem;"></i>
                </span>
              </div>
              <div class="fw-bold mb-1"><i class="fas fa-gem me-2" style="color: #8b5cf6;"></i>Mua Gói Theo Thời Hạn (Giữ Nguyên Hoa Hồng)</div>
              <div class="small text-secondary">
                Trả phí gói 1 lần theo ngày (7 / 15 / 30 ngày), <strong>không tăng % hoa hồng</strong> trên từng đơn. Tự gắn nhãn <em>"Tài trợ"</em> &amp; tự tắt khi hết hạn.
              </div>
            </button>
          </div>
        </div>

        <!-- OPTION 1 PANEL: COMMISSION BOOST -->
        <div *ngIf="selectedBoostMode() === 'COMMISSION_BOOST'" class="mb-4">
          <div class="small fw-bold text-uppercase text-secondary mb-2">
            Chọn mức hoa hồng đẩy top (+% trên mỗi đơn chốt thành công)
          </div>
          <div class="row g-3 mb-3">
            <div class="col-12 col-md-4" *ngFor="let tier of commissionTiers">
              <button type="button"
                      class="boost-tier-card h-100"
                      [class.selected-comm]="selectedPackageCode() === tier.code"
                      (click)="selectedPackageCode.set(tier.code)">
                <div class="d-flex align-items-center justify-content-between w-100 mb-2">
                  <span class="fw-extrabold fs-4 text-warning">+{{ tier.extraPct }}%</span>
                  <div class="d-flex align-items-center gap-1.5">
                    <span *ngIf="selectedPackageCode() === tier.code" class="badge bg-warning text-dark rounded-pill fw-bold" style="font-size: 0.65rem;">
                      ✓ Đang chọn
                    </span>
                    <span *ngIf="selectedPackageCode() !== tier.code && tier.recommended" class="badge bg-primary rounded-pill" style="font-size: 0.65rem;">
                      Phổ biến
                    </span>
                    <span class="boost-radio-dot" [class.checked-comm]="selectedPackageCode() === tier.code">
                      <i *ngIf="selectedPackageCode() === tier.code" class="fas fa-check" style="font-size:0.65rem;"></i>
                    </span>
                  </div>
                </div>
                <div class="fw-bold small mb-1">{{ tier.label }}</div>
                <div class="text-success small fw-bold"><i class="fas fa-arrow-trend-up me-1"></i>+{{ tier.smartRankPts }} điểm SmartRank</div>
                <div class="text-secondary mt-1" style="font-size: 0.74rem;">{{ tier.desc }}</div>
              </button>
            </div>
          </div>

          <!-- Live Profit Simulator -->
          <div class="boost-sim-box">
            <div class="small fw-bold mb-2"><i class="fas fa-calculator text-warning me-2"></i>Mô phỏng thực thu mỗi đêm (khi có khách đặt)</div>
            <div class="row g-2 small">
              <div class="col-6 col-md-3">
                <div class="text-secondary">Giá bán sàn</div>
                <div class="fw-bold">{{ (target.finalOnlinePrice || target.otaPrice) | number:'1.0-0' }}đ</div>
              </div>
              <div class="col-6 col-md-3">
                <div class="text-secondary">Tổng phí sàn mới</div>
                <div class="fw-bold text-warning">{{ (commissionRate || 10) + selectedCommissionExtraPct() }}% ({{ commissionRate || 10 }}% + {{ selectedCommissionExtraPct() }}%)</div>
              </div>
              <div class="col-6 col-md-3">
                <div class="text-secondary">Chi phí trả trước</div>
                <div class="fw-bold text-info">0 đ (Miễn phí bật)</div>
              </div>
              <div class="col-6 col-md-3">
                <div class="text-secondary">Thực nhận / đêm</div>
                <div class="fw-bold text-success">{{ simulatedNetPerNight(target) | number:'1.0-0' }}đ</div>
              </div>
            </div>
          </div>
        </div>

        <!-- OPTION 2 PANEL: PREPAID PACKAGE -->
        <div *ngIf="selectedBoostMode() === 'PREPAID_PACKAGE'" class="mb-4">
          <div class="small fw-bold text-uppercase text-secondary mb-2">
            Chọn gói thời hạn Đẩy Top cố định (Bấm chọn 1 trong 3 gói bên dưới)
          </div>
          <div class="row g-3 mb-3">
            <div class="col-12 col-md-4" *ngFor="let pkg of prepaidPackages">
              <button type="button"
                      class="boost-tier-card h-100"
                      [class.selected-pkg]="selectedPackageCode() === pkg.code"
                      (click)="selectedPackageCode.set(pkg.code)">
                <div class="d-flex align-items-center justify-content-between w-100 mb-2">
                  <span class="fw-bold">{{ pkg.label }}</span>
                  <div class="d-flex align-items-center gap-1.5">
                    <span *ngIf="selectedPackageCode() === pkg.code" class="badge rounded-pill text-white fw-bold" style="background: #7c3aed; font-size: 0.65rem;">
                      ✓ Đang chọn
                    </span>
                    <span *ngIf="selectedPackageCode() !== pkg.code && pkg.savings" class="badge bg-success rounded-pill" style="font-size: 0.65rem;">
                      {{ pkg.savings }}
                    </span>
                    <span class="boost-radio-dot" [class.checked-pkg]="selectedPackageCode() === pkg.code">
                      <i *ngIf="selectedPackageCode() === pkg.code" class="fas fa-check" style="font-size:0.65rem;"></i>
                    </span>
                  </div>
                </div>
                <div class="fs-4 fw-extrabold mb-1" style="color: #7c3aed;">{{ pkg.price | number }}đ</div>
                <div class="text-success small fw-bold"><i class="fas fa-arrow-trend-up me-1"></i>+{{ pkg.smartRankPts }} điểm SmartRank</div>
                <div class="text-secondary mt-1" style="font-size: 0.74rem;">{{ pkg.desc }}</div>
              </button>
            </div>
          </div>

          <!-- Payment Method Selection -->
          <div class="boost-sim-box">
            <div class="row g-3 align-items-center">
              <div class="col-12 col-md-7">
                <div class="small fw-bold mb-2"><i class="fas fa-wallet text-primary me-2"></i>Phương thức thanh toán gói</div>
                <div class="d-flex gap-2 flex-wrap mb-2">
                  <button type="button" class="btn btn-sm rounded-pill px-3 fw-semibold"
                          [ngClass]="selectedPaymentMethod() === 'HOST_WALLET' ? 'btn-primary' : 'btn-outline-secondary'"
                          (click)="selectedPaymentMethod.set('HOST_WALLET')">
                    <i class="fas fa-book me-1"></i>Trừ Ví Chủ Nhà &amp; Ghi Sổ Quỹ
                  </button>
                  <button type="button" class="btn btn-sm rounded-pill px-3 fw-semibold"
                          [ngClass]="selectedPaymentMethod() === 'VIETQR' ? 'btn-primary' : 'btn-outline-secondary'"
                          (click)="selectedPaymentMethod.set('VIETQR')">
                    <i class="fas fa-qrcode me-1"></i>Chuyển khoản VietQR
                  </button>
                </div>
                <div class="small text-secondary">
                  <i class="fas fa-lightbulb text-warning me-1"></i>
                  Hoa hồng mỗi đơn giữ nguyên <strong>{{ commissionRate || 10 }}%</strong>. Phí gói <strong>{{ selectedPrepaidPackage().price | number }}đ</strong> ({{ selectedPrepaidPackage().label }}) tự động ghi nhận vào Chi phí Marketing trong Sổ quỹ cơ sở.
                </div>
              </div>
              <div class="col-12 col-md-5 text-center" *ngIf="selectedPaymentMethod() === 'VIETQR'">
                <img [src]="getBoostVietQrUrl(target)" alt="VietQR Boost Payment"
                     class="rounded-3 border bg-white p-1" style="width: 152px; height: 152px; object-fit: contain;">
                <div class="text-secondary mt-1" style="font-size: 0.72rem;">
                  Nội dung: <code>BOOST {{ target.id }} {{ selectedPackageCode() }}</code>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Modal Footer -->
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-3 border-top border-secondary border-opacity-25">
          <div>
            <button *ngIf="isBoostActive(target)" type="button"
                    class="btn btn-outline-danger btn-sm rounded-pill px-3 fw-semibold"
                    [disabled]="isSubmitting()"
                    (click)="stopBoost(target)">
              <i class="fas fa-power-off me-1"></i>Dừng Đẩy Top
            </button>
          </div>
          <div class="d-flex gap-2">
            <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" (click)="close()">Đóng</button>
            <button type="button" class="btn btn-primary btn-sm rounded-pill px-4 fw-bold"
                    [disabled]="isSubmitting()"
                    (click)="confirmActivate(target)">
              <i *ngIf="isSubmitting()" class="fas fa-spinner fa-spin me-1"></i>
              <i *ngIf="!isSubmitting()" class="fas fa-rocket me-1"></i>
              <ng-container *ngIf="selectedBoostMode() === 'COMMISSION_BOOST'">
                Bật Đẩy Top (+{{ selectedCommissionExtraPct() }}% Hoa Hồng)
              </ng-container>
              <ng-container *ngIf="selectedBoostMode() === 'PREPAID_PACKAGE'">
                Kích Hoạt {{ selectedPrepaidPackage().label }} ({{ selectedPrepaidPackage().price | number }}đ)
              </ng-container>
            </button>
          </div>
        </div>

      </div>
    </div>
  `
})
export class OtaBoostModalComponent implements OnChanges {
  @Input() listing: MarketplaceListing | null = null;
  @Input() commissionRate: number = 10;
  @Input() vatRate: number = 10;

  @Output() onClose = new EventEmitter<void>();
  @Output() onSubmit = new EventEmitter<OtaBoostSubmitEvent>();

  selectedBoostMode = signal<'COMMISSION_BOOST' | 'PREPAID_PACKAGE'>('COMMISSION_BOOST');
  selectedPackageCode = signal<string>('COMM_5');
  selectedPaymentMethod = signal<'HOST_WALLET' | 'VIETQR'>('HOST_WALLET');
  isSubmitting = signal<boolean>(false);

  readonly commissionTiers = [
    { code: 'COMM_3', extraPct: 3, label: 'Đẩy Tiêu Chuẩn', smartRankPts: 8, recommended: false, desc: 'Tăng nhẹ hiển thị, tối ưu biên lợi nhuận.' },
    { code: 'COMM_5', extraPct: 5, label: 'Đẩy Mạnh (Đề Xuất)', smartRankPts: 11, recommended: true, desc: 'Cân bằng tốt nhất giữa thứ hạng & lợi nhuận.' },
    { code: 'COMM_8', extraPct: 8, label: 'Đẩy Siêu Tốc', smartRankPts: 14, recommended: false, desc: 'Lấp phòng nhanh mùa thấp điểm / cuối tuần.' }
  ];

  readonly prepaidPackages = [
    { code: 'PKG_7D', days: 7, label: 'Gói 7 Ngày', price: 199000, smartRankPts: 10, savings: '', desc: 'Phù hợp chạy chiến dịch ngắn hạn cuối tuần.' },
    { code: 'PKG_15D', days: 15, label: 'Gói 15 Ngày', price: 349000, smartRankPts: 12, savings: 'Tiết kiệm 18%', desc: 'Nhãn Tài trợ · Ưu tiên cao trên trang chủ.' },
    { code: 'PKG_30D', days: 30, label: 'Gói VIP 30 Ngày', price: 599000, smartRankPts: 15, savings: 'Tiết kiệm 30%', desc: 'Điểm cộng tối đa +15đ SmartRank cả tháng.' }
  ];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['listing'] && this.listing) {
      this.isSubmitting.set(false);
      if (this.isPrepaidBoostActive(this.listing)) {
        this.selectedBoostMode.set('PREPAID_PACKAGE');
        this.selectedPackageCode.set(this.listing.boostPackageCode || 'PKG_15D');
      } else if (this.isCommissionBoostActive(this.listing)) {
        this.selectedBoostMode.set('COMMISSION_BOOST');
        this.selectedPackageCode.set(this.listing.boostPackageCode || 'COMM_5');
      } else {
        this.selectedBoostMode.set('COMMISSION_BOOST');
        this.selectedPackageCode.set('COMM_5');
      }
      this.selectedPaymentMethod.set('HOST_WALLET');
    }
  }

  close(): void {
    this.isSubmitting.set(false);
    this.onClose.emit();
  }

  selectBoostMode(mode: 'COMMISSION_BOOST' | 'PREPAID_PACKAGE'): void {
    this.selectedBoostMode.set(mode);
    this.selectedPackageCode.set(mode === 'PREPAID_PACKAGE' ? 'PKG_15D' : 'COMM_5');
  }

  selectedCommissionExtraPct(): number {
    return this.commissionTiers.find(t => t.code === this.selectedPackageCode())?.extraPct || 5;
  }

  selectedPrepaidPackage() {
    return this.prepaidPackages.find(p => p.code === this.selectedPackageCode()) || this.prepaidPackages[1];
  }

  simulatedNetPerNight(l: MarketplaceListing): number {
    const price = l.finalOnlinePrice || l.otaPrice || 0;
    const totalFeePct = (this.commissionRate || 10) + this.selectedCommissionExtraPct() + (l.vatInclusive !== false ? (this.vatRate || 10) : 0);
    return Math.max(0, Math.round(price * (1 - totalFeePct / 100)));
  }

  getBoostVietQrUrl(l: MarketplaceListing): string {
    const pkg = this.selectedPrepaidPackage();
    const info = encodeURIComponent(`BOOST ${l.id} ${pkg.code}`);
    return `https://img.vietqr.io/image/MB-0988888888-compact2.png?amount=${pkg.price}&addInfo=${info}&accountName=SMARTSTAY%20OTA`;
  }

  confirmActivate(listing: MarketplaceListing): void {
    this.isSubmitting.set(true);
    const mode = this.selectedBoostMode();
    this.onSubmit.emit({
      listing,
      action: 'ACTIVATE',
      boostMode: mode,
      packageCode: this.selectedPackageCode(),
      paymentMethod: mode === 'PREPAID_PACKAGE' ? this.selectedPaymentMethod() : 'PAY_PER_BOOKING',
      onComplete: () => {
        this.isSubmitting.set(false);
        this.onClose.emit();
      }
    });
  }

  stopBoost(listing: MarketplaceListing): void {
    this.isSubmitting.set(true);
    this.onSubmit.emit({
      listing,
      action: 'STOP',
      onComplete: () => {
        this.isSubmitting.set(false);
        this.onClose.emit();
      }
    });
  }

  isBoostActive(l: MarketplaceListing): boolean {
    if (!l?.isFeaturedBoosted) return false;
    if (l.boostMode === 'PREPAID_PACKAGE' && l.boostExpiresAt) {
      return new Date(l.boostExpiresAt).getTime() > Date.now();
    }
    return true;
  }

  isPrepaidBoostActive(l: MarketplaceListing): boolean {
    return this.isBoostActive(l) && l.boostMode === 'PREPAID_PACKAGE';
  }

  isCommissionBoostActive(l: MarketplaceListing): boolean {
    return this.isBoostActive(l) && l.boostMode !== 'PREPAID_PACKAGE';
  }

  getRemainingBoostDays(l: MarketplaceListing): number {
    if (!l.boostExpiresAt) return 0;
    const diff = new Date(l.boostExpiresAt).getTime() - Date.now();
    return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }

  getBoostStatusText(l: MarketplaceListing): string {
    if (this.isPrepaidBoostActive(l)) {
      return `Gói cố định · Còn ${this.getRemainingBoostDays(l)} ngày`;
    }
    if (this.isCommissionBoostActive(l)) {
      const pct = l.boostExtraCommissionPercent || 5;
      return `Đẩy Top +${pct}% HH`;
    }
    return l.rankBadge || 'Tiêu chuẩn';
  }
}
