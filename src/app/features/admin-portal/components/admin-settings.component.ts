import { Component, Input, Output, EventEmitter, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../core/services/toast.service';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';
import {
  AdminFinanceService,
  CommissionRule,
  FeeTaxConfigItem,
  FeeTaxSimulationResult,
  SubscriptionPlanItem,
  TaxRule
} from '../services/admin-finance.service';
import { AdminAiEngineComponent } from './admin-ai-engine.component';
import { AdminJobServiceComponent } from './admin-job-service.component';

export interface PlatformSystemSettings {
  id?: number;
  version?: number;
  defaultCommissionRate: number;
  vatTaxRate: number;
  currency: string;
  autoPayoutEnabled: boolean;
  payoutHoldDays: number;
  hostPayoutTime?: string;
  noShowCancelHostPayoutPercent?: number;
  seniorApprovalThreshold?: number;
  requireSeniorApprovalForBankPayout?: boolean;
  autoApproveHotelRegistration: boolean;
  maxVoucherDiscountRate: number;
  supportEmail: string;
  supportHotline: string;
  paymentGateways: {
    vnpay: boolean;
    momo: boolean;
    zalopay: boolean;
    stripe: boolean;
  };
  cancellationPolicy: {
    freeCancelHoursBeforeCheckin: number;
    penaltyPercentAfterDeadline: number;
  };
  statusFlag?: number;
  createdAt?: string;
  invalidatedAt?: string;
  isUpdated?: boolean;
}

export type SettingsSectionKey =
  | 'HUB'
  | 'PAYOUT_POLICY'
  | 'GATEWAYS'
  | 'BOOKING_SUPPORT'
  | 'VERSIONS'
  | 'FEE_TAX_MATRIX'
  | 'COMMISSION_TAX_RULES'
  | 'SUBSCRIPTION_PLANS'
  | 'AI_ENGINE'
  | 'JOB_SYSTEM';

@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TablePaginationComponent,
    AdminAiEngineComponent,
    AdminJobServiceComponent
  ],
  templateUrl: './admin-settings.component.html',
  styleUrls: ['../admin-portal.css', './admin-settings.component.css']
})
export class AdminSettingsComponent implements OnInit {
  @Input() canEdit = true;
  @Output() onOpenFinance = new EventEmitter<void>();

  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  readonly adminFinanceService = inject(AdminFinanceService);
  private readonly apiBaseUrl = environment.apiUrl + '/finance/platform-settings';

  activeSection = signal<SettingsSectionKey>('HUB');
  loading = signal<boolean>(false);
  savingSettings = signal<boolean>(false);
  syncingHosts = signal<boolean>(false);
  busyFeeTaxId = signal<number | null>(null);

  historyList = signal<PlatformSystemSettings[]>([]);
  historyPageIndex = signal<number>(0);
  historyPageSize = signal<number>(10);
  paginatedHistory = computed(() => slicePage(this.historyList(), this.historyPageIndex(), this.historyPageSize()));

  // Fee & Tax Matrix Filters + Simulator
  feeTaxSearch = '';
  feeTaxGroupFilter: 'ALL' | 'REVENUE' | 'COST_FEE' = 'ALL';
  simItemCode = 'ROOM_SERVICE';
  simBaseAmount = 2000000;
  simDiscountAmount = 0;
  simFeeTaxResult = signal<FeeTaxSimulationResult | null>(null);

  // Modals
  showFeeTaxModal = signal<boolean>(false);
  editingFeeTax = signal<FeeTaxConfigItem>(this.createDefaultFeeTax());

  showCommissionModal = signal<boolean>(false);
  editingCommission = signal<CommissionRule>(this.createDefaultCommission());

  showTaxModal = signal<boolean>(false);
  editingTax = signal<TaxRule>(this.createDefaultTax());

  showPlanModal = signal<boolean>(false);
  editingPlan = signal<SubscriptionPlanItem>(this.createDefaultPlan());

  settings: PlatformSystemSettings = {
    defaultCommissionRate: 10,
    vatTaxRate: 8,
    currency: 'VND',
    autoPayoutEnabled: true,
    payoutHoldDays: 3,
    hostPayoutTime: '18:00',
    noShowCancelHostPayoutPercent: 40,
    seniorApprovalThreshold: 5000000,
    requireSeniorApprovalForBankPayout: true,
    autoApproveHotelRegistration: false,
    maxVoucherDiscountRate: 40,
    supportEmail: 'support@smartstay.vn',
    supportHotline: '1900 8899',
    paymentGateways: {
      vnpay: true,
      momo: true,
      zalopay: true,
      stripe: true
    },
    cancellationPolicy: {
      freeCancelHoursBeforeCheckin: 48,
      penaltyPercentAfterDeadline: 100
    }
  };

  readonly activeFeeTaxCount = computed(() =>
    this.adminFinanceService.feeTaxConfigs().filter(i => i.status === 'ACTIVE').length
  );

  readonly taxedFeeConfigsCount = computed(() =>
    this.adminFinanceService.feeTaxConfigs().filter(i => i.taxEnabled && Number(i.taxRatePercent || 0) > 0).length
  );

  ngOnInit(): void {
    this.refreshAll();
  }

  refreshAll(): void {
    this.loading.set(true);
    this.loadActiveSettings();
    this.loadHistory();
    this.adminFinanceService.loadFeeTaxConfigs();
    this.adminFinanceService.loadCommissionRules();
    this.adminFinanceService.loadTaxRules();
    this.adminFinanceService.loadSubscriptions();
    this.adminFinanceService.loadPayoutPolicy();
    setTimeout(() => this.loading.set(false), 350);
  }

  openSection(section: SettingsSectionKey): void {
    this.activeSection.set(section);
    if (section === 'VERSIONS') {
      this.loadHistory();
    } else if (section === 'FEE_TAX_MATRIX') {
      this.adminFinanceService.loadFeeTaxConfigs();
      this.runFeeTaxSimulation();
    } else if (section === 'COMMISSION_TAX_RULES') {
      this.adminFinanceService.loadCommissionRules();
      this.adminFinanceService.loadTaxRules();
    } else if (section === 'SUBSCRIPTION_PLANS') {
      this.adminFinanceService.loadSubscriptions();
    }
  }

  backToHub(): void {
    this.activeSection.set('HUB');
  }

  getActiveSectionMeta(): { title: string; subtitle: string; icon: string } {
    switch (this.activeSection()) {
      case 'PAYOUT_POLICY':
        return {
          title: 'Chính sách Chi trả Host, No-Show & Duyệt 2 cấp',
          subtitle: 'Giờ Auto-Job chi trả ví Host, tỷ lệ ăn chia No-Show/Hủy và ngưỡng phê duyệt Cấp cao',
          icon: 'fa-hand-holding-dollar'
        };
      case 'GATEWAYS':
        return {
          title: 'Cổng Thanh toán Trực tuyến',
          subtitle: 'Bật/tắt các cổng VNPay QR, MoMo, ZaloPay và Stripe trên toàn hệ thống',
          icon: 'fa-credit-card'
        };
      case 'BOOKING_SUPPORT':
        return {
          title: 'Quy chuẩn Đặt phòng, Hoàn hủy & CSKH',
          subtitle: 'Mốc hủy miễn phí, phạt hủy muộn, duyệt khách sạn mới, hotline CSKH và trần voucher',
          icon: 'fa-calendar-check'
        };
      case 'VERSIONS':
        return {
          title: 'Lịch sử Phiên bản Cấu hình Sàn',
          subtitle: 'Nhật ký bất biến Database Table Versioning (platform_system_settings)',
          icon: 'fa-code-branch'
        };
      case 'FEE_TAX_MATRIX':
        return {
          title: 'Ma trận Nguồn thu, Chi phí & Thuế ON/OFF',
          subtitle: 'Cấu hình thuế 0%–X%, hoa hồng & phí cố định cho từng nguồn thu và chi phí sàn',
          icon: 'fa-table-list'
        };
      case 'COMMISSION_TAX_RULES':
        return {
          title: 'Hoa hồng theo Host & Quy tắc Thuế Pháp nhân',
          subtitle: 'Quản lý mức hoa hồng theo đối tác và quy tắc thuế VAT theo pháp nhân',
          icon: 'fa-percent'
        };
      case 'SUBSCRIPTION_PLANS':
        return {
          title: 'Cấu hình Gói Thuê bao Khách sạn (SaaS)',
          subtitle: 'Thiết lập giá tháng, giới hạn phòng & nhân sự các gói Free / Basic / Standard / Pro',
          icon: 'fa-layer-group'
        };
      case 'AI_ENGINE':
        return {
          title: 'Cấu hình AI Bot & LLM Engine',
          subtitle: 'Quản lý Ollama nội bộ, Google Gemini, API Key và tham số sinh câu trả lời',
          icon: 'fa-robot'
        };
      case 'JOB_SYSTEM':
        return {
          title: 'Cấu hình Job Service, RAM Cụm & Auto-Job',
          subtitle: 'Điều tiết tài nguyên 8 Microservices, luồng Auto-Job định kỳ và ngưỡng Safe-Mode',
          icon: 'fa-microchip'
        };
      default:
        return {
          title: 'Trung tâm Cấu hình Hệ thống Sàn & Phí Nền tảng',
          subtitle: 'Quản trị tập trung toàn bộ thiết lập vận hành, phí, thuế và hạ tầng',
          icon: 'fa-sliders'
        };
    }
  }

  activeGatewaysCount(): number {
    const g = this.settings.paymentGateways;
    return [g.vnpay, g.momo, g.zalopay, g.stripe].filter(Boolean).length;
  }

  activeGatewayNamesLabel(): string {
    const g = this.settings.paymentGateways;
    const names: string[] = [];
    if (g.vnpay) names.push('VNPay');
    if (g.momo) names.push('MoMo');
    if (g.zalopay) names.push('ZaloPay');
    if (g.stripe) names.push('Stripe');
    return names.length ? names.join(' · ') : 'Tất cả cổng đang tắt';
  }

  loadActiveSettings(): void {
    this.http.get<PlatformSystemSettings>(this.apiBaseUrl).subscribe({
      next: res => {
        if (res) {
          this.settings = {
            ...res,
            hostPayoutTime: res.hostPayoutTime || '18:00',
            noShowCancelHostPayoutPercent: res.noShowCancelHostPayoutPercent ?? 40,
            seniorApprovalThreshold: res.seniorApprovalThreshold ?? 5000000,
            requireSeniorApprovalForBankPayout: res.requireSeniorApprovalForBankPayout !== false,
            paymentGateways: res.paymentGateways || { vnpay: true, momo: true, zalopay: true, stripe: true },
            cancellationPolicy: res.cancellationPolicy || { freeCancelHoursBeforeCheckin: 48, penaltyPercentAfterDeadline: 100 }
          };
        }
      },
      error: () => {}
    });
  }

  loadHistory(): void {
    this.http.get<PlatformSystemSettings[]>(`${this.apiBaseUrl}/history`).subscribe({
      next: res => {
        if (Array.isArray(res)) {
          this.historyList.set(res);
        }
      },
      error: () => {}
    });
  }

  saveSettings(): void {
    this.savingSettings.set(true);
    this.http.post<PlatformSystemSettings>(this.apiBaseUrl, this.settings).subscribe({
      next: res => {
        this.savingSettings.set(false);
        if (res.isUpdated) {
          this.settings = {
            ...res,
            hostPayoutTime: res.hostPayoutTime || '18:00',
            noShowCancelHostPayoutPercent: res.noShowCancelHostPayoutPercent ?? 40,
            seniorApprovalThreshold: res.seniorApprovalThreshold ?? 5000000,
            requireSeniorApprovalForBankPayout: res.requireSeniorApprovalForBankPayout !== false,
            paymentGateways: res.paymentGateways || this.settings.paymentGateways,
            cancellationPolicy: res.cancellationPolicy || this.settings.cancellationPolicy
          };
          this.loadHistory();
          this.adminFinanceService.loadPayoutPolicy();
          this.toast.success(`Đã lưu cấu hình sàn phiên bản v${res.version} (Status Flag = 1) và vô hiệu hóa bản cũ.`);
        } else {
          this.toast.info('Không có thay đổi nào trong cấu hình. Database giữ nguyên phiên bản hiện tại.');
        }
      },
      error: err => {
        this.savingSettings.set(false);
        this.toast.error(err?.error?.message || 'Không thể lưu cấu hình hệ thống sàn.');
      }
    });
  }

  resetDefaults(): void {
    if (!confirm('Khôi phục các thiết lập vận hành hệ thống về mặc định? (Hoa hồng & Thuế VAT được bảo vệ theo cấu hình Tài chính)')) {
      return;
    }
    this.settings = {
      ...this.settings,
      currency: 'VND',
      autoPayoutEnabled: true,
      payoutHoldDays: 3,
      hostPayoutTime: '18:00',
      noShowCancelHostPayoutPercent: 40,
      seniorApprovalThreshold: 5000000,
      requireSeniorApprovalForBankPayout: true,
      autoApproveHotelRegistration: false,
      maxVoucherDiscountRate: 40,
      supportEmail: 'support@smartstay.vn',
      supportHotline: '1900 8899',
      paymentGateways: { vnpay: true, momo: true, zalopay: true, stripe: true },
      cancellationPolicy: { freeCancelHoursBeforeCheckin: 48, penaltyPercentAfterDeadline: 100 }
    };
    this.saveSettings();
  }

  // ===== FEE & TAX MATRIX =====
  filteredFeeTaxConfigs(): FeeTaxConfigItem[] {
    let list = this.adminFinanceService.feeTaxConfigs();
    if (this.feeTaxGroupFilter !== 'ALL') {
      list = list.filter(i => i.itemGroup === this.feeTaxGroupFilter);
    }
    const kw = this.feeTaxSearch.trim().toLowerCase();
    if (kw) {
      list = list.filter(i =>
        `${i.itemCode || ''} ${i.itemName || ''} ${i.accountCode || ''} ${i.description || ''}`.toLowerCase().includes(kw)
      );
    }
    return list;
  }

  toggleFeeTaxItem(item: FeeTaxConfigItem): void {
    if (!item.id) return;
    const nextEnabled = !item.taxEnabled;
    const nextRate = nextEnabled && Number(item.taxRatePercent || 0) <= 0 ? (this.settings.vatTaxRate || 8) : item.taxRatePercent;
    this.busyFeeTaxId.set(item.id);
    this.adminFinanceService.toggleFeeTaxConfigTax(item.id, nextEnabled, nextRate).subscribe({
      next: () => {
        this.busyFeeTaxId.set(null);
        this.loadActiveSettings();
        this.runFeeTaxSimulation();
        this.toast.success(`Đã ${nextEnabled ? 'BẬT' : 'TẮT'} thuế cho "${item.itemName}".`);
      },
      error: () => {
        this.busyFeeTaxId.set(null);
        this.toast.error('Không thể cập nhật trạng thái thuế.');
      }
    });
  }

  openFeeTaxModal(existing?: FeeTaxConfigItem): void {
    this.editingFeeTax.set(existing ? { ...existing } : this.createDefaultFeeTax());
    this.showFeeTaxModal.set(true);
  }

  saveFeeTaxModal(): void {
    const cfg = { ...this.editingFeeTax() };
    if (!cfg.itemCode.trim() || !cfg.itemName.trim()) {
      this.toast.warning('Vui lòng nhập đầy đủ mã danh mục và tên hiển thị.');
      return;
    }
    this.adminFinanceService.saveFeeTaxConfig(cfg).subscribe({
      next: () => {
        this.showFeeTaxModal.set(false);
        this.loadActiveSettings();
        this.runFeeTaxSimulation();
        this.toast.success(`Đã lưu cấu hình "${cfg.itemName}" & đồng bộ sang Tài chính.`);
      },
      error: err => this.toast.error(err?.error?.message || 'Lỗi khi lưu danh mục phí & thuế.')
    });
  }

  deleteFeeTaxItem(item: FeeTaxConfigItem): void {
    if (!item.id || !confirm(`Xóa danh mục "${item.itemName}" (${item.itemCode})?`)) return;
    this.adminFinanceService.deleteFeeTaxConfig(item.id).subscribe({
      next: () => this.toast.success(`Đã xóa danh mục "${item.itemName}".`),
      error: err => this.toast.error(err?.error?.message || 'Không thể xóa danh mục này.')
    });
  }

  runFeeTaxSimulation(): void {
    if (!this.simItemCode) return;
    this.adminFinanceService.simulateFeeTaxConfig({
      itemCode: this.simItemCode,
      baseAmount: Number(this.simBaseAmount || 0),
      discountAmount: Number(this.simDiscountAmount || 0)
    }).subscribe({
      next: res => this.simFeeTaxResult.set(res),
      error: () => {}
    });
  }

  // ===== COMMISSION & TAX RULES =====
  openCommissionModal(existing?: CommissionRule): void {
    this.editingCommission.set(existing ? { ...existing } : this.createDefaultCommission());
    this.showCommissionModal.set(true);
  }

  saveCommissionModal(): void {
    const rule = { ...this.editingCommission() };
    if (!rule.name.trim()) {
      this.toast.warning('Vui lòng nhập tên quy tắc hoa hồng.');
      return;
    }
    this.adminFinanceService.saveCommissionRule(rule).subscribe({
      next: () => {
        this.showCommissionModal.set(false);
        this.loadActiveSettings();
        this.toast.success('Đã lưu quy tắc hoa hồng & đồng bộ toàn hệ thống.');
      },
      error: () => this.toast.error('Lỗi khi lưu quy tắc hoa hồng.')
    });
  }

  deleteCommissionRule(rule: CommissionRule): void {
    if (!rule.id || !confirm(`Xóa quy tắc hoa hồng "${rule.name}"?`)) return;
    this.adminFinanceService.deleteCommissionRule(rule.id).subscribe({
      next: () => this.toast.success('Đã xóa quy tắc hoa hồng.'),
      error: () => this.toast.error('Không thể xóa quy tắc hoa hồng.')
    });
  }

  openTaxModal(existing?: TaxRule): void {
    this.editingTax.set(existing ? { ...existing } : this.createDefaultTax());
    this.showTaxModal.set(true);
  }

  saveTaxModal(): void {
    const rule = { ...this.editingTax() };
    if (!rule.taxType.trim()) {
      this.toast.warning('Vui lòng nhập mã loại thuế.');
      return;
    }
    this.adminFinanceService.saveTaxRule(rule).subscribe({
      next: () => {
        this.showTaxModal.set(false);
        this.loadActiveSettings();
        this.toast.success('Đã lưu quy tắc thuế VAT & đồng bộ toàn hệ thống.');
      },
      error: () => this.toast.error('Lỗi khi lưu quy tắc thuế.')
    });
  }

  deleteTaxRule(rule: TaxRule): void {
    if (!rule.id || !confirm(`Xóa quy tắc thuế "${rule.taxType}" (${rule.ratePercent}%)?`)) return;
    this.adminFinanceService.deleteTaxRule(rule.id).subscribe({
      next: () => this.toast.success('Đã xóa quy tắc thuế.'),
      error: () => this.toast.error('Không thể xóa quy tắc thuế.')
    });
  }

  // ===== SUBSCRIPTION PLANS =====
  openPlanModal(existing?: SubscriptionPlanItem): void {
    this.editingPlan.set(existing ? { ...existing } : this.createDefaultPlan());
    this.showPlanModal.set(true);
  }

  savePlanModal(): void {
    const plan = { ...this.editingPlan() };
    if (!plan.planCode.trim() || !plan.name.trim()) {
      this.toast.warning('Vui lòng nhập mã gói và tên gói thuê bao.');
      return;
    }
    this.adminFinanceService.saveSubscriptionPlan(plan).subscribe({
      next: () => {
        this.showPlanModal.set(false);
        this.toast.success(`Đã lưu gói thuê bao "${plan.name}".`);
      },
      error: err => this.toast.error(err?.error?.message || 'Lỗi khi lưu gói thuê bao.')
    });
  }

  syncHostsWithPlans(): void {
    this.syncingHosts.set(true);
    this.adminFinanceService.syncHostsWithSubscriptions().subscribe({
      next: res => {
        this.syncingHosts.set(false);
        this.toast.success(`Đã đồng bộ ${res.totalHosts} Host (${res.syncedNewHosts} mới, ${res.updatedSubscriptions} cập nhật).`);
      },
      error: () => {
        this.syncingHosts.set(false);
        this.toast.error('Không thể đồng bộ dữ liệu Host với gói thuê bao.');
      }
    });
  }

  // ===== HELPERS =====
  getPayerLabel(p?: string): string {
    const map: Record<string, string> = {
      CUSTOMER: 'Khách hàng', HOST: 'Đối tác Host', PLATFORM: 'Sàn chịu', SHARED: 'Chia sẻ'
    };
    return map[p || ''] || (p || '—');
  }

  getServiceScopeLabel(scope?: string): string {
    const map: Record<string, string> = {
      PLATFORM_COMMISSION: 'Hoa hồng sàn', ROOM_SERVICE: 'Dịch vụ lưu trú',
      SUBSCRIPTION: 'Gói thuê bao KS', ALL: 'Tất cả dịch vụ'
    };
    return map[scope || ''] || (scope || '—');
  }

  getEntityTypeLabel(e?: string): string {
    const map: Record<string, string> = {
      ALL: 'Tất cả pháp nhân', COMPANY: 'Doanh nghiệp', HOUSEHOLD: 'Hộ kinh doanh', INDIVIDUAL: 'Cá nhân'
    };
    return map[e || 'ALL'] || (e || 'Tất cả');
  }

  private createDefaultFeeTax(): FeeTaxConfigItem {
    return {
      itemCode: '',
      itemName: '',
      itemGroup: 'REVENUE',
      accountCode: '4090',
      payerType: 'CUSTOMER',
      commissionEnabled: true,
      commissionRatePercent: 5,
      fixedFeeAmount: 0,
      taxEnabled: true,
      taxType: 'VAT',
      taxRatePercent: 8,
      taxInclusive: false,
      entityType: 'ALL',
      withholdingRequired: false,
      status: 'ACTIVE',
      description: ''
    };
  }

  private createDefaultCommission(): CommissionRule {
    return {
      name: '',
      hostId: '',
      commissionType: 'PERCENTAGE',
      ratePercent: 10,
      fixedFee: 0,
      status: 'ACTIVE'
    };
  }

  private createDefaultTax(): TaxRule {
    return {
      taxType: 'VAT',
      ratePercent: 8,
      isInclusive: false,
      applicableService: 'PLATFORM_COMMISSION',
      entityType: 'ALL',
      withholdingRequired: false,
      country: 'VN',
      status: 'ACTIVE'
    };
  }

  private createDefaultPlan(): SubscriptionPlanItem {
    return {
      planCode: '',
      name: '',
      monthlyPrice: 0,
      currency: 'VND',
      maxRooms: 50,
      maxStaff: 10,
      features: '',
      status: 'ACTIVE'
    };
  }
}
