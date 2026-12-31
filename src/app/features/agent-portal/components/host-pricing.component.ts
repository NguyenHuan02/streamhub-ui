import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DynamicPriceRule, PromotionVoucher } from '../../../shared/models/dashboard.models';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';

@Component({
  selector: 'app-host-pricing',
  standalone: true,
  imports: [CommonModule, TablePaginationComponent],
  styleUrl: '../agent-portal.css',
  template: `
    <div class="row g-3 mb-3">
      <!-- Dynamic price rules -->
      <div class="col-12 col-lg-7">
        <div class="modern-card h-100">
          <div class="d-flex align-items-center justify-content-between mb-3">
            <div>
              <h5 class="card-title-text mb-1"><i class="fas fa-sliders me-2"></i>Bảng Thiết Lập Giá Linh Hoạt (Ngày Thường / Cuối Tuần / Lễ)</h5>
              <p class="text-secondary micro-text mb-0">Tự động tăng giá phòng vào Thứ 6, Thứ 7, Chủ Nhật và ngày lễ để tối ưu doanh thu</p>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table table-modern align-middle">
              <thead>
                <tr>
                  <th>Loại Phòng</th>
                  <th class="text-end">Giá Ngày Thường</th>
                  <th class="text-end">Giá Cuối Tuần</th>
                  <th class="text-center">Chế Độ Thuế VAT</th>
                  <th class="text-center">Phí Sàn</th>
                  <th class="text-end">Host Thực Nhận (Dự kiến)</th>
                  <th class="text-end">Phụ Thu Lễ</th>
                  <th class="text-center" style="width: 80px;">Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let rule of paginatedRules()">
                  <td class="fw-bold">{{ rule.roomType }}</td>
                  <td class="fw-bold text-end text-cyan">{{ rule.weekdayPrice | number }}đ</td>
                  <td class="fw-bold text-end text-warning">{{ rule.weekendPrice | number }}đ</td>
                  <td class="text-center">
                    <span class="badge rounded-pill micro-text px-2-5 py-1"
                          [ngClass]="rule.vatInclusive !== false ? 'bg-info bg-opacity-15 text-info border border-info border-opacity-25' : 'bg-warning bg-opacity-15 text-warning border border-warning border-opacity-25'">
                      <i class="fas" [ngClass]="rule.vatInclusive !== false ? 'fa-check-circle me-1' : 'fa-plus-circle me-1'"></i>
                      {{ rule.vatInclusive !== false ? 'Đã gồm VAT (' + (vatRate || 10) + '%)' : 'Chưa gồm VAT (+' + (vatRate || 10) + '%)' }}
                    </span>
                  </td>
                  <td class="text-center">
                    <span class="badge bg-secondary bg-opacity-25 text-body fw-bold px-2 py-1 rounded-pill" title="Phí hoa hồng sàn theo quy định">
                      {{ commissionRate || 10 }}%
                    </span>
                  </td>
                  <td class="fw-bold text-end text-emerald">
                    {{ getHostNetWeekday(rule) | number }}đ
                    <div class="text-secondary micro-text" style="font-size: 0.65rem;">/ ngày thường</div>
                  </td>
                  <td class="text-end">
                    <span class="badge bg-danger bg-opacity-20 text-danger border border-danger border-opacity-25 fw-bold px-2 py-1 rounded-pill">
                      +{{ rule.holidaySurchargePercent }}%
                    </span>
                  </td>
                  <td class="text-center">
                    <button class="btn btn-outline-secondary btn-sm py-1 px-2 rounded-pill micro-text" (click)="onEditPricingRule.emit(rule)" title="Điều chỉnh giá">
                      <i class="fas fa-edit"></i> Sửa
                    </button>
                  </td>
                </tr>
                <tr *ngIf="!pricingRules || pricingRules.length === 0">
                  <td colspan="8" class="text-center text-secondary py-4 micro-text">
                    <i class="fas fa-layer-group text-muted mb-2 d-block fa-2x"></i>
                    Chưa có hạng phòng nào trong cơ sở này. Vui lòng tạo Hạng Phòng trong mục <strong>Quản Lý Hạng Phòng</strong> để hệ thống tự động khởi tạo bảng giá!
                  </td>
                </tr>
              </tbody>
            </table>

            <app-table-pagination
              [totalItems]="pricingRules.length"
              [pageIndex]="rulePageIndex()"
              [pageSize]="rulePageSize()"
              itemLabel="hạng phòng"
              (pageIndexChange)="rulePageIndex.set($event)"
              (pageSizeChange)="rulePageSize.set($event)">
            </app-table-pagination>
          </div>
        </div>
      </div>

      <!-- Vouchers and promotions -->
      <div class="col-12 col-lg-5">
        <div class="modern-card h-100">
          <div class="d-flex align-items-center justify-content-between mb-3">
            <h5 class="card-title-text"><i class="fas fa-ticket me-2"></i>Mã Khuyến Mãi / Voucher</h5>
            <button *ngIf="hasPermission('PRICING_VOUCHER_CREATE')" class="btn btn-primary btn-sm fw-bold rounded-pill px-3 micro-text" (click)="onOpenAddVoucher.emit()">
              <i class="fas fa-plus me-1"></i> Tạo Voucher
            </button>
          </div>

          <div class="d-flex flex-column gap-3">
            <div *ngIf="vouchers.length === 0" class="p-4 text-center text-secondary micro-text">
              <i class="fas fa-ticket fa-2x text-muted mb-2 d-block"></i>
              Chưa có mã ưu đãi / voucher nào được tạo.
              <div class="mt-2">
                <button *ngIf="hasPermission('PRICING_VOUCHER_CREATE')" class="btn btn-primary btn-sm rounded-pill fw-bold px-3 micro-text" (click)="onOpenAddVoucher.emit()">
                  <i class="fas fa-plus me-1"></i> Phát Hành Voucher Đầu Tiên
                </button>
              </div>
            </div>
            <div *ngFor="let v of sortedVouchers()" class="voucher-card p-3 rounded-3 border border-secondary border-opacity-25 position-relative">
              
              <!-- Code & Discount & Status -->
              <div class="d-flex align-items-center justify-content-between mb-2">
                <div class="d-flex align-items-center gap-2">
                  <span class="badge bg-primary text-white fw-bold px-2-5 py-1 rounded-pill">{{ v.code }}</span>
                  <span class="badge rounded-pill micro-text" [ngClass]="v.status === 'ACTIVE' ? 'bg-success text-white' : (v.status === 'UPCOMING' ? 'bg-secondary text-white' : 'bg-secondary bg-opacity-25 text-body')">
                    {{ v.status === 'ACTIVE' ? 'Đang áp dụng' : (v.status === 'UPCOMING' ? 'Sắp diễn ra' : (v.status === 'DEPLETED' ? 'Hết lượt' : 'Hết hạn')) }}
                  </span>
                </div>
                <span class="fw-bold fs-6">Giảm {{ v.discountPercent }}%</span>
              </div>

              <!-- Scope Badge & Applied Target -->
              <div class="voucher-target-box p-2 mb-2 rounded-3 border border-secondary border-opacity-25 micro-text">
                <div class="fw-bold">
                  {{ v.appliedTargetDisplay }}
                </div>
              </div>

              <!-- Validity Period & Limit Quantity -->
              <div class="d-flex flex-column gap-1 mb-2 micro-text">
                <div class="text-secondary">
                  <i class="fas fa-calendar-alt me-1"></i>Hiệu lực: <strong class="text-body">{{ v.validFrom }}</strong> ➔ <strong class="text-body">{{ v.validUntil }}</strong>
                </div>
                
                <div class="text-secondary">
                  <span *ngIf="v.usageLimitType === 'UNLIMITED'" class="fw-bold text-body">
                    <i class="fas fa-infinity me-1"></i>Không giới hạn số lượt (Đã dùng: {{ v.usedCount }} lượt)
                  </span>
                  <span *ngIf="v.usageLimitType === 'LIMITED'" class="fw-bold text-body">
                    <i class="fas fa-ticket me-1"></i>Giới hạn: {{ v.maxUsageCount }} lượt · Đã dùng {{ v.usedCount }}/{{ v.maxUsageCount }} (Còn {{ v.maxUsageCount! - v.usedCount }} lượt)
                  </span>
                </div>

                <!-- Progress Bar for Limited Vouchers -->
                <div *ngIf="v.usageLimitType === 'LIMITED'" class="progress bg-secondary bg-opacity-25 mt-1" style="height: 4px;">
                  <div class="progress-bar bg-primary" [style.width.%]="(v.usedCount / v.maxUsageCount!) * 100"></div>
                </div>
              </div>

              <div class="text-secondary micro-text mb-1">
                Đơn tối thiểu: <strong>{{ v.minBookingValue | number }}đ</strong> · Giảm tối đa: <strong class="text-body">{{ v.maxDiscount | number }}đ</strong>
              </div>

              <div class="d-flex justify-content-end align-items-center pt-2 border-top border-secondary border-opacity-25 mt-2">
                <button *ngIf="hasPermission('PRICING_VOUCHER_DELETE')" class="btn btn-outline-secondary btn-sm py-0 px-3 rounded-pill micro-text" (click)="onDeleteVoucher.emit(v)" title="Gỡ voucher">
                  <i class="fas fa-trash-alt me-1"></i> Xóa Voucher
                </button>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .voucher-card {
      background: rgba(17, 24, 39, 0.6);
      transition: all 0.2s ease;
    }
    .voucher-target-box {
      background: rgba(15, 23, 42, 0.6);
    }
    :host-context(body.theme-light) .voucher-card {
      background: #f8fafc;
      border-color: #e2e8f0 !important;
    }
    :host-context(body.theme-light) .voucher-target-box {
      background: #f1f5f9;
      border-color: #e2e8f0 !important;
    }
  `]
})
export class HostPricingComponent {
  @Input() hasPermission!: (actionCode: string) => boolean;
  @Input() pricingRules: DynamicPriceRule[] = [];
  @Input() vouchers: PromotionVoucher[] = [];
  @Input() commissionRate: number = 10;
  @Input() vatRate: number = 10;

  @Output() onOpenAddVoucher = new EventEmitter<void>();
  @Output() onDeleteVoucher = new EventEmitter<PromotionVoucher>();
  @Output() onEditPricingRule = new EventEmitter<DynamicPriceRule>();

  rulePageIndex = signal<number>(0);
  rulePageSize = signal<number>(10);

  paginatedRules(): DynamicPriceRule[] {
    return slicePage(this.pricingRules, this.rulePageIndex(), this.rulePageSize());
  }

  sortedVouchers(): PromotionVoucher[] {
    return [...(this.vouchers || [])].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  }

  getHostNetWeekday(rule: DynamicPriceRule): number {
    const base = Number(rule.weekdayPrice) || 0;
    const comm = Math.round(base * ((this.commissionRate || 10) / 100));
    const vat = Math.round(base * ((this.vatRate || 10) / 100));
    if (rule.vatInclusive !== false) {
      return Math.max(0, base - comm - vat);
    } else {
      return Math.max(0, base - comm);
    }
  }
}
