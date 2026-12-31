import { Component, Input, Output, EventEmitter, inject, signal, computed, effect, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { SettlementRecord } from '../../../shared/models/dashboard.models';
import {
  AdminFinanceService,
  CommissionRule,
  TaxRule,
  FeeTaxConfigItem,
  FeeTaxSimulationResult,
  HostReceivable,
  HostAccountBalanceItem,
  SettlementEntity,
  CommissionCalculationResult,
  JournalEntryItem,
  PaymentCaptureItem,
  SubscriptionPlanItem,
  HotelSubscriptionItem,
  NoShowSplitItem,
  AdminHostWalletTransferItem,
  AdminHostPayoutScheduleItem,
  PlatformBankStatementTx
} from '../services/admin-finance.service';
import { ToastService } from '../../../core/services/toast.service';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';
import {
  DateRangeFilterComponent,
  DateRangeFilterState,
  createEmptyDateRange,
  matchesDateRange,
  resolveDateRangeBounds
} from '../../../shared/components/date-range-filter.component';

type FinanceModuleTab =
  | 'HUB'
  | 'OVERVIEW'
  | 'PLATFORM_BANK_STATEMENT'
  | 'SETTLEMENTS'
  | 'HOST_WALLET_DETAIL'
  | 'PAYMENTS_REFUNDS'
  | 'SUBSCRIPTIONS'
  | 'ACCOUNTING'
  | 'RULES'
  | 'RECONCILIATION';

@Component({
  selector: 'app-admin-finance',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent, DateRangeFilterComponent],
  templateUrl: './admin-finance.component.html',
  styleUrls: ['../admin-portal.css', './admin-finance.component.css']
})
export class AdminFinanceComponent implements OnInit {
  @Input() canEdit = true;
  readonly adminFinanceService = inject(AdminFinanceService);
  private readonly toast = inject(ToastService);

  // Kept for backwards compatibility with parent template inputs
  @Input() grossMerchandiseVolume: () => number = () => 0;
  @Input() platformCommissionRevenue: () => number = () => 0;
  @Input() totalPendingPayoutAmount: () => number = () => 0;
  @Input() pendingSettlementCount: () => number = () => 0;
  @Input() totalPaidPayoutAmount: () => number = () => 0;
  @Input() settlements: SettlementRecord[] = [];

  @Output() onExportCsv = new EventEmitter<void>();
  @Output() onApprovePayout = new EventEmitter<SettlementRecord>();
  @Output() onRejectPayout = new EventEmitter<SettlementRecord>();

  // Hub-and-Spoke Finance Navigation (Starts at clean Box Grid Hub)
  activeModule = signal<FinanceModuleTab>('HUB');

  openFinanceSection(
    module: FinanceModuleTab,
    sub?: 'SETTLEMENTS' | 'NOSHOW_SPLITS' | 'RECEIVABLES' | 'BALANCES'
  ): void {
    this.activeModule.set(module);
    if (sub) {
      this.settlementSubView.set(sub);
    }
    this.pageIndex.set(0);
  }

  backToHub(): void {
    if (this.activeModule() === 'HOST_WALLET_DETAIL') {
      this.activeModule.set('SETTLEMENTS');
      this.settlementSubView.set('BALANCES');
      return;
    }
    this.activeModule.set('HUB');
  }

  getActiveSectionMeta(): { title: string; subtitle: string; icon: string } {
    const m = this.activeModule();
    if (m === 'HOST_WALLET_DETAIL') {
      const target = this.selectedHostWallet();
      const detail = this.adminFinanceService.selectedHostWalletDetail();
      const hName = detail?.hostName || target?.hostName || 'Đối tác Host';
      const wCode = detail?.walletCode || target?.walletCode || '';
      return {
        title: wCode ? `Lịch sử Ví · ${hName} (${wCode})` : `Lịch sử Ví · ${hName}`,
        subtitle: `Toàn bộ dòng tiền sàn chi trả vào ví, rút ví về ngân hàng và lịch ăn chia của Host #${target?.hostId || detail?.hostId || ''}`,
        icon: 'fa-wallet'
      };
    }
    if (m === 'PLATFORM_BANK_STATEMENT') {
      return {
        title: 'Sao kê Chuyển & Nhận tiền Ngân hàng Sàn (TK 1010)',
        subtitle: 'Số dư tiền mặt hiện tại của Sàn, biến động thu/chi từng giao dịch và số dư trước/sau chuẩn sao kê ngân hàng',
        icon: 'fa-building-columns'
      };
    }
    if (m === 'OVERVIEW') return { title: 'Tổng quan KPIs & Báo cáo Kế toán', subtitle: 'GMV, doanh thu thuần, lợi nhuận ròng P&L, cân đối tài sản và ma trận Auto-Job vs Phê duyệt Cấp cao', icon: 'fa-chart-pie' };
    if (m === 'SETTLEMENTS') {
      const sub = this.settlementSubView();
      if (sub === 'NOSHOW_SPLITS') return { title: 'Ăn chia No-Show / Hủy phòng (Host ↔ Sàn)', subtitle: 'Chia trên tiền sau thuế VAT (không trừ hoa hồng sàn), Auto-Job 18:00 hàng ngày và chi tiết từng đơn Online', icon: 'fa-scale-unbalanced' };
      if (sub === 'RECEIVABLES') return { title: 'Công nợ Phí sàn Tiền mặt Host', subtitle: 'Theo dõi phí hoa hồng + VAT từ đơn thu tiền mặt, tự động trừ ví cuối tháng & cảnh báo quá hạn', icon: 'fa-file-invoice-dollar' };
      if (sub === 'BALANCES') return { title: 'Ví điện tử & Tài khoản Ngân hàng Host', subtitle: 'Quản lý mã ví điện tử SSW-H..., số dư khả dụng, nạp chi trả vào ví và tài khoản ngân hàng đối tác', icon: 'fa-wallet' };
      return { title: 'Quyết toán & Phê duyệt Giải ngân (2 cấp)', subtitle: 'Kiểm tra Cấp 1 và Cổng phê duyệt Cấp cao (CFO / Super Admin) trước khi xuất tiền ngân hàng', icon: 'fa-money-bill-transfer' };
    }
    if (m === 'PAYMENTS_REFUNDS') return { title: 'Thanh toán Cổng TT & Hoàn tiền', subtitle: 'Quản lý giao dịch VNPay / MoMo / VietQR và quy trình hoàn tiền chống trùng Idempotency Key', icon: 'fa-credit-card' };
    if (m === 'SUBSCRIPTIONS') return { title: 'Gói thuê bao Khách sạn (SaaS MRR)', subtitle: 'Quản lý gói Free / Basic / Standard / Pro, giới hạn phòng & nhân sự và hóa đơn thuê bao', icon: 'fa-layer-group' };
    if (m === 'ACCOUNTING') return { title: 'Kế toán Kép & Sổ cái (1000–5020)', subtitle: 'Sổ nhật ký bút toán kép, bảng cân đối thử, báo cáo tài chính và đảo bút toán bất biến', icon: 'fa-book' };
    if (m === 'RULES') return { title: 'Hoa hồng, Thuế VAT & Ngưỡng duyệt', subtitle: 'Nguồn chuẩn duy nhất cho tỷ lệ hoa hồng, thuế VAT pháp nhân, tỷ lệ No-Show và ngưỡng Cấp cao duyệt', icon: 'fa-sliders' };
    if (m === 'RECONCILIATION') return { title: 'Đối soát 3 chiều (Reconciliation)', subtitle: 'Đối chiếu Sổ cái nội bộ ↔ Cổng thanh toán ↔ Quyết toán ngân hàng và xử lý ngoại lệ lệch', icon: 'fa-scale-balanced' };
    return { title: 'Trung tâm Tài chính & Kế toán Sàn', subtitle: 'Chọn phân hệ nghiệp vụ tài chính bên dưới để quản trị chi tiết', icon: 'fa-landmark' };
  }

  // Sub-views inside modules
  overviewStatementTab = signal<'PNL' | 'BALANCE' | 'TRIAL'>('PNL');
  overviewBottomTab = signal<'HOSTS' | 'GOVERNANCE'>('HOSTS');
  settlementSubView = signal<'SETTLEMENTS' | 'NOSHOW_SPLITS' | 'RECEIVABLES' | 'BALANCES'>('SETTLEMENTS');
  paymentSubView = signal<'PAYMENTS' | 'REFUNDS'>('PAYMENTS');
  subscriptionSubView = signal<'SUBSCRIPTIONS' | 'PLANS' | 'INVOICES'>('SUBSCRIPTIONS');
  accountingSubView = signal<'JOURNALS' | 'TRIAL_BALANCE' | 'STATEMENTS' | 'RAW_LEDGER'>('JOURNALS');

  // No-Show / Cancelled Host <-> Platform Split Policy & Senior Approval Gate state
  editAutoPayoutEnabled = signal<boolean>(true);
  editPayoutTime = signal<string>('18:00');
  editNoShowHostPct = signal<number>(40);
  editSeniorThreshold = signal<number>(5000000);
  editRequireBankSenior = signal<boolean>(true);
  savingSplitPolicy = signal<boolean>(false);
  settlingNoShowId = signal<number | null>(null);
  noShowStatusFilter = signal<'ALL' | 'PENDING_SPLIT' | 'OVERDUE_UNMARKED' | 'SETTLED'>('ALL');
  noShowSearch = signal<string>('');
  noShowPageIndex = signal<number>(0);
  noShowPageSize = signal<number>(10);

  // Senior Approval Gate Modal (Tier-2 CFO / Super Admin sign-off)
  seniorApproveTarget = signal<SettlementEntity | null>(null);
  seniorApprovalNote = signal<string>('');

  constructor() {
    effect(() => {
      const p = this.adminFinanceService.payoutPolicy();
      this.editAutoPayoutEnabled.set(p.autoPayoutEnabled);
      this.editPayoutTime.set(p.hostPayoutTime || '18:00');
      this.editNoShowHostPct.set(Number(p.noShowCancelHostPayoutPercent ?? 40));
      this.editSeniorThreshold.set(Number(p.seniorApprovalThreshold ?? 5000000));
      this.editRequireBankSenior.set(p.requireSeniorApprovalForBankPayout !== false);
    });
  }

  // Per-table Date / Month Range Filter Signals
  settlementDateRange = signal<DateRangeFilterState>(createEmptyDateRange());
  noShowDateRange = signal<DateRangeFilterState>(createEmptyDateRange());
  receivableDateRange = signal<DateRangeFilterState>(createEmptyDateRange());
  paymentDateRange = signal<DateRangeFilterState>(createEmptyDateRange());
  refundDateRange = signal<DateRangeFilterState>(createEmptyDateRange());
  subDateRange = signal<DateRangeFilterState>(createEmptyDateRange());
  subInvoiceDateRange = signal<DateRangeFilterState>(createEmptyDateRange());
  journalDateRange = signal<DateRangeFilterState>(createEmptyDateRange());
  ledgerDateRange = signal<DateRangeFilterState>(createEmptyDateRange());
  reconDateRange = signal<DateRangeFilterState>(createEmptyDateRange());

  // Settlements filters & actions
  searchQuery = signal<string>('');
  statusFilter = signal<string>('ALL');
  settlementTypeFilter = signal<string>('ALL');
  pageIndex = signal<number>(0);
  pageSize = signal<number>(10);
  selectedSettlement = signal<SettlementEntity | null>(null);
  busyActionId = signal<number | null>(null);
  runningDailyBatch = signal<boolean>(false);

  // Hold & Reject Modals
  rejectTarget = signal<SettlementEntity | null>(null);
  rejectReason = signal<string>('');
  holdTarget = signal<SettlementEntity | null>(null);
  holdReason = signal<string>('');

  // Create Settlement Modal (Multi-Host Picker Box -> 1 separate settlement ticket per Host)
  showCreateSettlementModal = signal<boolean>(false);
  selectedNewSettleHostIds = signal<string[]>([]);
  newSettleType = signal<string>('PLATFORM_WALLET_PAYOUT');
  newSettleMethod = signal<string>('HOST_WALLET');
  newSettleGmv = signal<number>(10000000);
  newSettleNote = signal<string>('');
  submittingCreateSettlement = signal<boolean>(false);

  // Separate Host Multi-Select Picker Box Modal
  showHostPickerModal = signal<boolean>(false);
  hostPickerSearch = signal<string>('');
  hostPickerFilter = signal<'ALL' | 'HAS_BALANCE' | 'HAS_DEBT'>('ALL');
  hostPickerDraftIds = signal<string[]>([]);

  readonly selectedNewSettleHosts = computed<HostAccountBalanceItem[]>(() => {
    const ids = new Set(this.selectedNewSettleHostIds());
    if (ids.size === 0) return [];
    return this.adminFinanceService.hostBalances().filter(b => ids.has(String(b.hostId)));
  });

  readonly selectedNewSettleHost = computed<HostAccountBalanceItem | null>(() => {
    const list = this.selectedNewSettleHosts();
    return list.length === 1 ? list[0] : null;
  });

  readonly filteredHostPickerList = computed<HostAccountBalanceItem[]>(() => {
    const q = this.hostPickerSearch().trim().toLowerCase();
    const flt = this.hostPickerFilter();
    return this.adminFinanceService.hostBalances().filter(h => {
      if (flt === 'HAS_BALANCE' && Number(h.availablePayoutBalance || 0) <= 0) return false;
      if (flt === 'HAS_DEBT' && Number(h.netBalance || 0) <= 0) return false;
      if (q) {
        const hay = `${h.hostName || ''} ${h.hostId || ''} ${h.walletCode || ''} ${h.bankName || ''} ${h.bankAccount || ''} ${h.bankOwner || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  readonly allFilteredHostsDraftSelected = computed<boolean>(() => {
    const filtered = this.filteredHostPickerList();
    if (filtered.length === 0) return false;
    const draft = new Set(this.hostPickerDraftIds());
    return filtered.every(h => draft.has(String(h.hostId)));
  });

  readonly newSettleNeedsSeniorApproval = computed<boolean>(() => {
    const type = this.newSettleType();
    const amt = Number(this.newSettleGmv() || 0);
    const pol = this.adminFinanceService.payoutPolicy();
    // Host bank withdrawals (PLATFORM_PAYOUT) are instant self-service; Senior Approval applies to large platform wallet payouts
    return type === 'PLATFORM_WALLET_PAYOUT' && amt >= pol.seniorApprovalThreshold;
  });

  // Host Electronic Wallets Search, Pagination & Direct Credit Modal
  balanceSearch = signal<string>('');
  balancePageIndex = signal<number>(0);
  balancePageSize = signal<number>(10);
  creditWalletTarget = signal<HostAccountBalanceItem | null>(null);
  creditWalletAmount = signal<number>(5000000);
  creditWalletNote = signal<string>('');
  creditingWallet = signal<boolean>(false);
  runningMonthlyDebt = signal<boolean>(false);
  runningCheckInPayoutJob = signal<boolean>(false);

  // Dedicated Host Wallet Transfer History Page State
  selectedHostWallet = signal<HostAccountBalanceItem | null>(null);
  walletDetailSubTab = signal<'TRANSFERS' | 'SCHEDULE'>('TRANSFERS');
  walletTransferCategory = signal<'ALL' | 'PLATFORM_TO_WALLET' | 'WALLET_TO_BANK' | 'PLATFORM_FEE_PAYMENT'>('ALL');
  walletTransferSearch = signal<string>('');
  walletTransferDateRange = signal<DateRangeFilterState>(createEmptyDateRange());
  walletTransferPageIndex = signal<number>(0);
  walletTransferPageSize = signal<number>(10);
  walletScheduleStatus = signal<'ALL' | 'PENDING' | 'PAID'>('ALL');
  walletScheduleDateRange = signal<DateRangeFilterState>(createEmptyDateRange());
  walletSchedulePageIndex = signal<number>(0);
  walletSchedulePageSize = signal<number>(10);

  // Platform Bank Statement (Admin Treasury SSW-PLATFORM-1010) & Universal Bank Receipt Modal
  bankStmtDirection = signal<'ALL' | 'IN' | 'OUT' | 'INTERNAL'>('ALL');
  bankStmtCategory = signal<string>('ALL');
  bankStmtSearch = signal<string>('');
  bankStmtDateRange = signal<DateRangeFilterState>(createEmptyDateRange());
  bankStmtPageIndex = signal<number>(0);
  bankStmtPageSize = signal<number>(10);
  selectedReceipt = signal<{
    accountLabel: string;
    code: string;
    direction: 'IN' | 'OUT' | 'INTERNAL';
    categoryLabel: string;
    sourceLabel: string;
    destinationLabel: string;
    paymentMethod?: string;
    amount: number;
    grossAmount?: number;
    deductionAmount?: number;
    balanceBefore?: number;
    balanceAfter?: number;
    affectsBalance?: boolean;
    status: string;
    note?: string;
    createdAt?: string | null;
    completedAt?: string | null;
  } | null>(null);

  // Host Receivables filters
  receivableStatusFilter = signal<string>('ALL');
  receivableSearch = signal<string>('');
  recvPageIndex = signal<number>(0);
  recvPageSize = signal<number>(10);
  busyReceivableId = signal<number | null>(null);

  // Commission & Tax Rules + Unified Fee/Tax Matrix + Live Fee Simulator
  rulesSubTab = signal<'MATRIX' | 'LEGACY_RULES' | 'POLICY'>('MATRIX');
  feeTaxGroupFilter = signal<'ALL' | 'REVENUE' | 'COST_FEE'>('ALL');
  feeTaxSearch = signal<string>('');
  showFeeTaxModal = signal<boolean>(false);
  savingFeeTax = signal<boolean>(false);
  togglingTaxId = signal<number | null>(null);
  editingFeeTax = signal<FeeTaxConfigItem>({
    itemCode: '',
    itemName: '',
    itemGroup: 'COST_FEE',
    accountCode: '5020',
    payerType: 'PLATFORM',
    commissionEnabled: false,
    commissionRatePercent: 0,
    fixedFeeAmount: 0,
    taxEnabled: false,
    taxType: 'VAT',
    taxRatePercent: 0,
    taxInclusive: false,
    entityType: 'ALL',
    withholdingRequired: false,
    status: 'ACTIVE',
    description: ''
  });
  simItemCode = signal<string>('PLATFORM_COMMISSION');
  simMatrixResult = signal<FeeTaxSimulationResult | null>(null);

  showCommissionModal = signal<boolean>(false);
  editingCommission = signal<CommissionRule>({ name: '', commissionType: 'PERCENTAGE', ratePercent: 10, fixedFee: 0, status: 'ACTIVE' });
  showTaxModal = signal<boolean>(false);
  editingTax = signal<TaxRule>({ taxType: 'VAT', ratePercent: 8, isInclusive: false, applicableService: 'PLATFORM_COMMISSION', entityType: 'ALL', withholdingRequired: false, country: 'VN', status: 'ACTIVE' });
  simRoomAmount = signal<number>(2000000);
  simDiscount = signal<number>(0);
  simHostId = signal<string>('');
  simResult = signal<CommissionCalculationResult | null>(null);

  // Payments & Refunds Modal
  refundTarget = signal<PaymentCaptureItem | null>(null);
  refundAmount = signal<number>(0);
  refundReason = signal<string>('');
  refundIdempotencyKey = signal<string>('');
  processingRefund = signal<boolean>(false);

  // Subscription Modals & Filters
  subSearch = signal<string>('');
  subPlanFilter = signal<string>('ALL');
  subStatusFilter = signal<string>('ALL');
  subPageIndex = signal<number>(0);
  subPageSize = signal<number>(10);
  syncingSubHosts = signal<boolean>(false);
  runningSubAutoRenew = signal<boolean>(false);
  togglingSubAutoRenewId = signal<number | null>(null);
  showAssignSubModal = signal<boolean>(false);
  subAssignHostId = signal<string>('2');
  subAssignHostName = signal<string>('');
  subAssignPlanCode = signal<string>('STANDARD');
  subAssignStatus = signal<string>('ACTIVE');
  showPlanModal = signal<boolean>(false);
  editingPlan = signal<SubscriptionPlanItem>({ planCode: '', name: '', monthlyPrice: 499000, maxRooms: 100, maxStaff: 20, features: '', status: 'ACTIVE' });

  // Double-Entry Accounting: Journal Reversal & Raw Ledger
  expandedJournalId = signal<number | null>(null);
  reverseTarget = signal<JournalEntryItem | null>(null);
  reverseReason = signal<string>('');
  reversingJournal = signal<boolean>(false);
  ledgerTypeFilter = signal<string>('ALL');
  ledgerHostFilter = signal<string>('ALL');
  ledgerSearch = signal<string>('');
  ledgerPageIndex = signal<number>(0);
  ledgerPageSize = signal<number>(10);
  showManualLedgerModal = signal<boolean>(false);
  manualLedgerForm = {
    transactionType: 'ADJUSTMENT',
    direction: 'CREDIT' as 'CREDIT' | 'DEBIT',
    hostId: '',
    bookingId: '',
    amount: 0,
    taxAmount: 0,
    description: ''
  };

  // Reconciliation
  reconPageIndex = signal<number>(0);
  reconPageSize = signal<number>(10);
  runningRecon = signal<boolean>(false);

  ngOnInit(): void {
    this.adminFinanceService.loadAll();
    this.runFeeSimulation();
    this.runMatrixSimulation();
  }

  refreshAll(): void {
    this.adminFinanceService.loadDashboard();
    this.adminFinanceService.loadExecutiveOverview();
    this.adminFinanceService.loadHostBalances();
    this.adminFinanceService.loadCommissionRules();
    this.adminFinanceService.loadTaxRules();
    this.adminFinanceService.loadFeeTaxConfigs();
    this.adminFinanceService.loadAccountingStatements();
    this.adminFinanceService.loadPayoutPolicy();
    this.adminFinanceService.loadSettlements(resolveDateRangeBounds(this.settlementDateRange()));
    this.adminFinanceService.loadNoShowSplits(resolveDateRangeBounds(this.noShowDateRange()));
    this.adminFinanceService.loadHostReceivables(resolveDateRangeBounds(this.receivableDateRange()));
    const payB = resolveDateRangeBounds(this.paymentDateRange());
    const refB = resolveDateRangeBounds(this.refundDateRange());
    this.adminFinanceService.loadPaymentsAndRefunds({
      paymentDateFrom: payB.dateFrom,
      paymentDateTo: payB.dateTo,
      refundDateFrom: refB.dateFrom,
      refundDateTo: refB.dateTo
    });
    const subB = resolveDateRangeBounds(this.subDateRange());
    const invB = resolveDateRangeBounds(this.subInvoiceDateRange());
    this.adminFinanceService.loadSubscriptions({
      subDateFrom: subB.dateFrom,
      subDateTo: subB.dateTo,
      invDateFrom: invB.dateFrom,
      invDateTo: invB.dateTo
    });
    this.adminFinanceService.loadAccountingJournals(resolveDateRangeBounds(this.journalDateRange()));
    this.adminFinanceService.loadLedger(
      this.ledgerHostFilter(),
      this.ledgerTypeFilter(),
      resolveDateRangeBounds(this.ledgerDateRange())
    );
    this.adminFinanceService.loadReconciliations(resolveDateRangeBounds(this.reconDateRange()));
    this.reloadPlatformBankStatement();
    if (this.activeModule() === 'HOST_WALLET_DETAIL' && this.selectedHostWallet()) {
      this.reloadSelectedHostWalletDetail();
    }
    this.runFeeSimulation();
  }

  // ===== UNIFIED REVENUE / COST / TAX / COMMISSION MATRIX =====
  readonly revenueFeeTaxCount = computed(() =>
    this.adminFinanceService.feeTaxConfigs().filter(c => c.itemGroup === 'REVENUE').length
  );

  readonly costFeeTaxCount = computed(() =>
    this.adminFinanceService.feeTaxConfigs().filter(c => c.itemGroup === 'COST_FEE').length
  );

  readonly taxedFeeTaxCount = computed(() =>
    this.adminFinanceService.feeTaxConfigs().filter(c => c.taxEnabled && Number(c.taxRatePercent || 0) > 0).length
  );

  readonly exemptFeeTaxCount = computed(() =>
    this.adminFinanceService.feeTaxConfigs().filter(c => !c.taxEnabled || Number(c.taxRatePercent || 0) === 0).length
  );

  readonly filteredFeeTaxConfigs = computed<FeeTaxConfigItem[]>(() => {
    const grp = this.feeTaxGroupFilter();
    const q = this.feeTaxSearch().trim().toLowerCase();
    return this.adminFinanceService.feeTaxConfigs().filter(c => {
      if (grp !== 'ALL' && c.itemGroup !== grp) return false;
      if (q) {
        const hay = `${c.itemName || ''} ${c.itemCode || ''} ${c.accountCode || ''} ${c.description || ''} ${c.taxType || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  openFeeTaxModal(item?: FeeTaxConfigItem): void {
    if (item) {
      this.editingFeeTax.set({ ...item });
    } else {
      this.editingFeeTax.set({
        itemCode: '',
        itemName: '',
        itemGroup: 'COST_FEE',
        accountCode: '5020',
        payerType: 'PLATFORM',
        commissionEnabled: false,
        commissionRatePercent: 0,
        fixedFeeAmount: 0,
        taxEnabled: false,
        taxType: 'VAT',
        taxRatePercent: 0,
        taxInclusive: false,
        entityType: 'ALL',
        withholdingRequired: false,
        status: 'ACTIVE',
        description: ''
      });
    }
    this.showFeeTaxModal.set(true);
  }

  saveFeeTaxModal(): void {
    const draft = this.editingFeeTax();
    if (!draft.itemName?.trim()) {
      this.toast.warning('Vui lòng nhập tên nguồn thu hoặc loại chi phí.');
      return;
    }
    this.savingFeeTax.set(true);
    this.adminFinanceService.saveFeeTaxConfig(draft).subscribe({
      next: saved => {
        this.savingFeeTax.set(false);
        this.showFeeTaxModal.set(false);
        const taxText = saved.taxEnabled ? `Thuế ${saved.taxType} ${saved.taxRatePercent}%` : 'Không áp thuế (0%)';
        this.toast.success(`Đã lưu cấu hình "${saved.itemName}" (${taxText}).`);
        this.runMatrixSimulation();
        this.runFeeSimulation();
      },
      error: err => {
        this.savingFeeTax.set(false);
        this.toast.error(err?.error?.message || 'Lưu cấu hình nguồn thu / chi phí thất bại.');
      }
    });
  }

  quickToggleItemTax(item: FeeTaxConfigItem): void {
    if (!item.id || !this.canEdit) return;
    const nextEnabled = !item.taxEnabled;
    const nextRate = nextEnabled ? (Number(item.taxRatePercent || 0) > 0 ? Number(item.taxRatePercent) : 8) : 0;
    this.togglingTaxId.set(item.id);
    this.adminFinanceService.toggleFeeTaxConfigTax(item.id, nextEnabled, nextRate).subscribe({
      next: saved => {
        this.togglingTaxId.set(null);
        this.toast.success(
          saved.taxEnabled
            ? `Đã BẬT thuế ${saved.taxType} (${saved.taxRatePercent}%) cho "${saved.itemName}".`
            : `Đã TẮT thuế (0% — Miễn thuế) cho "${saved.itemName}".`
        );
        this.runMatrixSimulation();
        this.runFeeSimulation();
      },
      error: err => {
        this.togglingTaxId.set(null);
        this.toast.error(err?.error?.message || 'Cập nhật trạng thái thuế thất bại.');
      }
    });
  }

  deleteFeeTaxItem(item: FeeTaxConfigItem): void {
    if (!item.id) return;
    if (!confirm(`Xóa khoản mục cấu hình "${item.itemName}"?`)) return;
    this.adminFinanceService.deleteFeeTaxConfig(item.id).subscribe({
      next: () => this.toast.success(`Đã xóa khoản mục "${item.itemName}".`),
      error: err => this.toast.error(err?.error?.message || 'Không thể xóa khoản mục cốt lõi của sàn.')
    });
  }

  runMatrixSimulation(): void {
    this.adminFinanceService.simulateFeeTaxConfig({
      itemCode: this.simItemCode() || 'PLATFORM_COMMISSION',
      baseAmount: Number(this.simRoomAmount() || 0),
      discountAmount: Number(this.simDiscount() || 0)
    }).subscribe({
      next: res => this.simMatrixResult.set(res),
      error: () => {}
    });
  }

  getPayerLabel(p?: string): string {
    const map: Record<string, string> = {
      CUSTOMER: 'Khách hàng chịu',
      HOST: 'Host / Cơ sở chịu',
      PLATFORM: 'Sàn SmartStay chịu',
      SHARED: 'Chia sẻ Host ↔ Sàn'
    };
    return map[(p || '').toUpperCase()] || (p || '—');
  }

  getItemGroupLabel(g?: string): string {
    return g === 'COST_FEE' ? 'Chi phí / Phí khác' : 'Nguồn thu sàn';
  }

  // ===== PLATFORM BANK STATEMENT ACTIONS & COMPUTEDS =====
  reloadPlatformBankStatement(): void {
    const dr = resolveDateRangeBounds(this.bankStmtDateRange());
    this.adminFinanceService.loadPlatformBankStatement({
      dateFrom: dr.dateFrom,
      dateTo: dr.dateTo,
      direction: this.bankStmtDirection(),
      category: this.bankStmtCategory()
    });
  }

  onBankStmtDateChange(v: DateRangeFilterState): void {
    this.bankStmtDateRange.set(v);
    this.bankStmtPageIndex.set(0);
    this.reloadPlatformBankStatement();
  }

  onBankStmtDirectionChange(dir: 'ALL' | 'IN' | 'OUT' | 'INTERNAL'): void {
    this.bankStmtDirection.set(dir);
    this.bankStmtPageIndex.set(0);
    this.reloadPlatformBankStatement();
  }

  onBankStmtCategoryChange(cat: string): void {
    this.bankStmtCategory.set(cat || 'ALL');
    this.bankStmtPageIndex.set(0);
    this.reloadPlatformBankStatement();
  }

  readonly filteredPlatformBankTxs = computed<PlatformBankStatementTx[]>(() => {
    const list = this.adminFinanceService.platformBankStatement()?.transactions || [];
    const q = this.bankStmtSearch().trim().toLowerCase();
    if (!q) return list;
    return list.filter(tx =>
      `${tx.code || ''} ${tx.referenceCode || ''} ${tx.categoryLabel || ''} ${tx.counterpartyName || ''} ${tx.sourceLabel || ''} ${tx.destinationLabel || ''} ${tx.note || ''}`
        .toLowerCase()
        .includes(q)
    );
  });

  readonly paginatedPlatformBankTxs = computed(() =>
    slicePage(this.filteredPlatformBankTxs(), this.bankStmtPageIndex(), this.bankStmtPageSize())
  );

  openBankReceipt(tx: PlatformBankStatementTx | AdminHostWalletTransferItem, accountLabel: string): void {
    this.selectedReceipt.set({
      accountLabel,
      code: tx.code || tx.id,
      direction: tx.direction,
      categoryLabel: tx.categoryLabel,
      sourceLabel: tx.sourceLabel,
      destinationLabel: tx.destinationLabel,
      paymentMethod: tx.paymentMethod,
      amount: Number(tx.amount || 0),
      grossAmount: Number(tx.grossAmount || 0),
      deductionAmount: Number(tx.deductionAmount || 0),
      balanceBefore: tx.balanceBefore != null ? Number(tx.balanceBefore) : undefined,
      balanceAfter: tx.balanceAfter != null ? Number(tx.balanceAfter) : undefined,
      affectsBalance: tx.affectsBalance !== false,
      status: tx.status,
      note: tx.note,
      createdAt: tx.createdAt,
      completedAt: tx.completedAt
    });
  }

  closeBankReceipt(): void {
    this.selectedReceipt.set(null);
  }

  printBankReceipt(): void {
    window.print();
  }

  getPlatformFundMix(acct: { platformOwnedRevenue?: number; hostEscrowLiability?: number; vatTaxReserve?: number }): {
    ownPct: number;
    hostPct: number;
    vatPct: number;
  } {
    const own = Math.max(0, Number(acct?.platformOwnedRevenue || 0));
    const host = Math.max(0, Number(acct?.hostEscrowLiability || 0));
    const vat = Math.max(0, Number(acct?.vatTaxReserve || 0));
    const total = own + host + vat;
    if (total <= 0) return { ownPct: 34, hostPct: 33, vatPct: 33 };
    const ownPct = Math.round((own * 100) / total);
    const vatPct = Math.round((vat * 100) / total);
    const hostPct = Math.max(0, 100 - ownPct - vatPct);
    return { ownPct, hostPct, vatPct };
  }

  // ===== HOST WALLET TRANSFER HISTORY PAGE ACTIONS =====
  openHostWalletHistory(b: HostAccountBalanceItem): void {
    this.selectedHostWallet.set(b);
    this.walletDetailSubTab.set('TRANSFERS');
    this.walletTransferCategory.set('ALL');
    this.walletTransferSearch.set('');
    this.walletTransferDateRange.set(createEmptyDateRange());
    this.walletTransferPageIndex.set(0);
    this.walletScheduleStatus.set('ALL');
    this.walletScheduleDateRange.set(createEmptyDateRange());
    this.walletSchedulePageIndex.set(0);
    this.activeModule.set('HOST_WALLET_DETAIL');
    this.adminFinanceService.selectedHostWalletDetail.set(null);
    this.adminFinanceService.loadHostWalletDetail(b.hostId);
  }

  reloadSelectedHostWalletDetail(): void {
    const target = this.selectedHostWallet();
    if (!target) return;
    const trB = resolveDateRangeBounds(this.walletTransferDateRange());
    const scB = resolveDateRangeBounds(this.walletScheduleDateRange());
    this.adminFinanceService.loadHostWalletDetail(target.hostId, {
      transferDateFrom: trB.dateFrom,
      transferDateTo: trB.dateTo,
      scheduleDateFrom: scB.dateFrom,
      scheduleDateTo: scB.dateTo
    });
  }

  onWalletTransferDateChange(v: DateRangeFilterState): void {
    this.walletTransferDateRange.set(v);
    this.walletTransferPageIndex.set(0);
    this.reloadSelectedHostWalletDetail();
  }

  onWalletScheduleDateChange(v: DateRangeFilterState): void {
    this.walletScheduleDateRange.set(v);
    this.walletSchedulePageIndex.set(0);
    this.reloadSelectedHostWalletDetail();
  }

  copyHostWalletCode(code?: string): void {
    if (!code) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).then(
        () => this.toast.success(`Đã sao chép mã ví điện tử: ${code}`),
        () => this.toast.info(`Mã ví điện tử: ${code}`)
      );
    } else {
      this.toast.info(`Mã ví điện tử: ${code}`);
    }
  }

  readonly filteredHostWalletTransfers = computed<AdminHostWalletTransferItem[]>(() => {
    let list = this.adminFinanceService.selectedHostWalletDetail()?.walletTransferHistory || [];
    const cat = this.walletTransferCategory();
    const q = this.walletTransferSearch().trim().toLowerCase();
    const dr = this.walletTransferDateRange();
    if (cat !== 'ALL') {
      list = list.filter(it => it.category === cat);
    }
    list = list.filter(it => matchesDateRange(it.createdAt || it.completedAt, dr));
    if (q) {
      list = list.filter(it =>
        `${it.code || ''} ${it.categoryLabel || ''} ${it.sourceLabel || ''} ${it.destinationLabel || ''} ${it.note || ''} ${it.paymentMethod || ''}`
          .toLowerCase()
          .includes(q)
      );
    }
    return [...list].sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (!isNaN(tb) && !isNaN(ta) && tb !== ta) return tb - ta;
      return String(b.id || '').localeCompare(String(a.id || ''));
    });
  });

  readonly paginatedHostWalletTransfers = computed(() =>
    slicePage(this.filteredHostWalletTransfers(), this.walletTransferPageIndex(), this.walletTransferPageSize())
  );

  readonly filteredHostWalletSchedule = computed<AdminHostPayoutScheduleItem[]>(() => {
    let list = this.adminFinanceService.selectedHostWalletDetail()?.payoutSchedule || [];
    const st = this.walletScheduleStatus();
    const dr = this.walletScheduleDateRange();
    if (st === 'PAID') {
      list = list.filter(i => i.scheduleStatus === 'PAID_CHECKIN' || i.scheduleStatus === 'PAID_NOSHOW_CANCEL');
    } else if (st === 'PENDING') {
      list = list.filter(i => i.scheduleStatus !== 'PAID_CHECKIN' && i.scheduleStatus !== 'PAID_NOSHOW_CANCEL');
    }
    list = list.filter(i => matchesDateRange(i.checkInDate || i.paidAt, dr));
    return [...list].sort((a, b) => {
      const na = Number(String(a.bookingId || '').replace(/\D+/g, '')) || 0;
      const nb = Number(String(b.bookingId || '').replace(/\D+/g, '')) || 0;
      return nb - na;
    });
  });

  readonly paginatedHostWalletSchedule = computed(() =>
    slicePage(this.filteredHostWalletSchedule(), this.walletSchedulePageIndex(), this.walletSchedulePageSize())
  );

  // ===== SERVER-SIDE DATE / MONTH FILTER HANDLERS =====
  onSettlementDateChange(v: DateRangeFilterState): void {
    this.settlementDateRange.set(v);
    this.pageIndex.set(0);
    this.adminFinanceService.loadSettlements(resolveDateRangeBounds(v));
  }

  onNoShowDateChange(v: DateRangeFilterState): void {
    this.noShowDateRange.set(v);
    this.noShowPageIndex.set(0);
    this.adminFinanceService.loadNoShowSplits(resolveDateRangeBounds(v));
  }

  onReceivableDateChange(v: DateRangeFilterState): void {
    this.receivableDateRange.set(v);
    this.recvPageIndex.set(0);
    this.adminFinanceService.loadHostReceivables(resolveDateRangeBounds(v));
  }

  onPaymentDateChange(v: DateRangeFilterState): void {
    this.paymentDateRange.set(v);
    const payB = resolveDateRangeBounds(v);
    const refB = resolveDateRangeBounds(this.refundDateRange());
    this.adminFinanceService.loadPaymentsAndRefunds({
      paymentDateFrom: payB.dateFrom,
      paymentDateTo: payB.dateTo,
      refundDateFrom: refB.dateFrom,
      refundDateTo: refB.dateTo
    });
  }

  onRefundDateChange(v: DateRangeFilterState): void {
    this.refundDateRange.set(v);
    const payB = resolveDateRangeBounds(this.paymentDateRange());
    const refB = resolveDateRangeBounds(v);
    this.adminFinanceService.loadPaymentsAndRefunds({
      paymentDateFrom: payB.dateFrom,
      paymentDateTo: payB.dateTo,
      refundDateFrom: refB.dateFrom,
      refundDateTo: refB.dateTo
    });
  }

  onSubDateChange(v: DateRangeFilterState): void {
    this.subDateRange.set(v);
    this.subPageIndex.set(0);
    const subB = resolveDateRangeBounds(v);
    const invB = resolveDateRangeBounds(this.subInvoiceDateRange());
    this.adminFinanceService.loadSubscriptions({
      subDateFrom: subB.dateFrom,
      subDateTo: subB.dateTo,
      invDateFrom: invB.dateFrom,
      invDateTo: invB.dateTo
    });
  }

  onSubInvoiceDateChange(v: DateRangeFilterState): void {
    this.subInvoiceDateRange.set(v);
    const subB = resolveDateRangeBounds(this.subDateRange());
    const invB = resolveDateRangeBounds(v);
    this.adminFinanceService.loadSubscriptions({
      subDateFrom: subB.dateFrom,
      subDateTo: subB.dateTo,
      invDateFrom: invB.dateFrom,
      invDateTo: invB.dateTo
    });
  }

  onJournalDateChange(v: DateRangeFilterState): void {
    this.journalDateRange.set(v);
    this.adminFinanceService.loadAccountingJournals(resolveDateRangeBounds(v));
  }

  onLedgerDateChange(v: DateRangeFilterState): void {
    this.ledgerDateRange.set(v);
    this.ledgerPageIndex.set(0);
    this.adminFinanceService.loadLedger(
      this.ledgerHostFilter(),
      this.ledgerTypeFilter(),
      resolveDateRangeBounds(v)
    );
  }

  onReconDateChange(v: DateRangeFilterState): void {
    this.reconDateRange.set(v);
    this.reconPageIndex.set(0);
    this.adminFinanceService.loadReconciliations(resolveDateRangeBounds(v));
  }

  // ===== EXECUTIVE ARCHITECTURE KPIs (SECTION 15) =====
  readonly kpis = computed(() => {
    const ov = this.adminFinanceService.executiveOverview()?.kpis;
    const d = this.adminFinanceService.dashboard();
    return {
      gmv: Number(ov?.gmv ?? d?.totalGmv ?? 0),
      takeRatePct: Number(ov?.takeRatePct ?? 0),
      commissionRevenue: Number(ov?.commissionRevenue ?? d?.platformCommission ?? 0),
      subscriptionMrr: Number(ov?.subscriptionMrr ?? this.adminFinanceService.subscriptionMeta().mrr ?? 0),
      netRevenue: Number(ov?.netRevenue ?? (Number(d?.platformCommission || 0) + Number(this.adminFinanceService.subscriptionMeta().mrr || 0))),
      hotelPayable: Number(ov?.hotelPayable ?? 0),
      pendingPayout: Number(ov?.pendingPayout ?? d?.pendingPayoutAmount ?? 0),
      onHoldSettlementCount: Number(ov?.onHoldSettlementCount ?? 0),
      refundRatePct: Number(ov?.refundRatePct ?? this.adminFinanceService.paymentsMeta().refundRate ?? 0),
      paymentSuccessRatePct: Number(ov?.paymentSuccessRatePct ?? this.adminFinanceService.paymentsMeta().paymentSuccessRate ?? 100),
      reconciliationAccuracyPct: Number(ov?.reconciliationAccuracyPct ?? 100),
      totalMatchedItems: Number(ov?.totalMatchedItems ?? 0),
      totalMismatchedItems: Number(ov?.totalMismatchedItems ?? 0),
      commissionVat: Number(d?.commissionVat ?? 0),
      unpaidReceivable: Number(d?.unpaidCommissionReceivable ?? 0),
      pendingSettlementCount: Number(d?.pendingSettlementCount ?? 0)
    };
  });

  readonly statements = computed(() => this.adminFinanceService.accountingStatements());

  readonly pendingPayoutTabCount = computed(() =>
    this.adminFinanceService.settlements().filter(s => s.status === 'PENDING' || s.status === 'AWAITING_SENIOR_APPROVAL' || s.status === 'OVERDUE' || s.status === 'ON_HOLD').length
  );

  readonly awaitingSeniorCount = computed(() =>
    this.adminFinanceService.settlements().filter(s => s.status === 'AWAITING_SENIOR_APPROVAL').length
  );

  readonly unpaidReceivablesCount = computed(() =>
    this.adminFinanceService.hostReceivables().filter(r => r.status !== 'SETTLED').length
  );

  readonly pendingPayoutOnlyCount = computed(() =>
    this.adminFinanceService.settlements().filter(s => s.settlementType === 'PLATFORM_PAYOUT' && s.status === 'PENDING').length
  );

  readonly mismatchReconCount = computed(() =>
    this.adminFinanceService.reconciliations().filter(r => r.status === 'MISMATCH' || r.status === 'UNDER_REVIEW').length
  );

  // ===== NO-SHOW / CANCELLED HOST <-> PLATFORM SPLIT COMPUTEDS =====
  readonly editPlatformSharePct = computed(() => {
    const h = Math.max(0, Math.min(100, Number(this.editNoShowHostPct() || 0)));
    return Math.round((100 - h) * 100) / 100;
  });

  readonly noShowSummary = computed(() => {
    const s = this.adminFinanceService.noShowSplits()?.summary;
    return {
      totalCases: Number(s?.totalCases || 0),
      settledCount: Number(s?.settledCount || 0),
      pendingCount: Number(s?.pendingCount || 0),
      overdueUncheckedInCount: Number(s?.overdueUncheckedInCount || 0),
      totalCollectedOnline: Number(s?.totalCollectedOnline || 0),
      totalVatDeducted: Number(s?.totalVatDeducted || 0),
      totalCommissionDeducted: Number(s?.totalCommissionDeducted || 0),
      totalNetSplittable: Number(s?.totalNetSplittable || 0),
      totalHostShare: Number(s?.totalHostShare || 0),
      totalPlatformShare: Number(s?.totalPlatformShare || 0),
      settledHostShare: Number(s?.settledHostShare || 0),
      settledPlatformShare: Number(s?.settledPlatformShare || 0),
      pendingHostShare: Number(s?.pendingHostShare || 0),
      pendingPlatformShare: Number(s?.pendingPlatformShare || 0)
    };
  });

  readonly pendingNoShowSplitsCount = computed(() =>
    this.noShowSummary().pendingCount + this.noShowSummary().overdueUncheckedInCount
  );

  readonly totalOverviewActionCount = computed(() =>
    this.awaitingSeniorCount() +
    this.pendingPayoutOnlyCount() +
    this.kpis().onHoldSettlementCount +
    this.pendingNoShowSplitsCount() +
    this.unpaidReceivablesCount() +
    this.mismatchReconCount()
  );

  readonly filteredNoShowSplits = computed<NoShowSplitItem[]>(() => {
    const list = this.adminFinanceService.noShowSplits()?.items || [];
    const st = this.noShowStatusFilter();
    const q = this.noShowSearch().toLowerCase().trim();
    const dr = this.noShowDateRange();
    return list
      .filter(it => {
        if (st !== 'ALL' && it.payoutStatus !== st) return false;
        if (!matchesDateRange(it.checkInDate || it.paidAt, dr)) return false;
        if (q) {
          const hay = `${it.bookingCode} ${it.hostName} ${it.propertyName} ${it.walletCode} ${it.roomNumber}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (Number(b.bookingId) || 0) - (Number(a.bookingId) || 0));
  });

  readonly paginatedNoShowSplits = computed(() =>
    slicePage(this.filteredNoShowSplits(), this.noShowPageIndex(), this.noShowPageSize())
  );

  readonly recentJournals = computed(() =>
    this.adminFinanceService.accountingJournals().slice(0, 5)
  );

  readonly topHostBalances = computed(() =>
    [...this.adminFinanceService.hostBalances()]
      .sort((a, b) => (b.totalGmv || 0) - (a.totalGmv || 0))
      .slice(0, 6)
  );

  readonly totalPaidOutAllHosts = computed(() =>
    this.adminFinanceService.settlements()
      .filter(s => s.settlementType === 'PLATFORM_PAYOUT' && s.status === 'SETTLED')
      .reduce((sum, s) => sum + Number(s.payoutAmount || s.amountDue || 0), 0)
  );

  readonly revenueMix = computed(() => {
    const comm = Math.max(0, this.kpis().commissionRevenue);
    const mrr = Math.max(0, this.kpis().subscriptionMrr);
    const total = Math.max(1, comm + mrr);
    return {
      commPct: Math.round((comm * 100) / total),
      mrrPct: Math.round((mrr * 100) / total)
    };
  });

  readonly cashflowMix = computed(() => {
    const pnl = this.statements()?.profitAndLoss;
    const rev = Math.max(0, Number(pnl?.totalRevenue || this.kpis().netRevenue || 0));
    const exp = Math.max(0, Number(pnl?.totalExpense || 0));
    const total = Math.max(1, rev + exp);
    return {
      revPct: Math.round((rev * 100) / total),
      expPct: Math.round((exp * 100) / total),
      marginPct: rev > 0 ? Math.round(((rev - exp) * 100) / rev) : 100
    };
  });

  // ===== FILTERED SETTLEMENTS =====
  readonly filteredSettlements = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const st = this.statusFilter();
    const type = this.settlementTypeFilter();
    const dr = this.settlementDateRange();
    return this.adminFinanceService.settlements()
      .filter(s => {
        if (st !== 'ALL' && s.status !== st) return false;
        if (type !== 'ALL' && s.settlementType !== type) return false;
        if (!matchesDateRange(s.createdAt || s.paidAt, dr)) return false;
        if (q) {
          const hay = `${s.settlementCode} ${s.hostName} ${s.hostId} ${s.bankName || ''} ${s.bankAccount || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  readonly paginatedSettlements = computed(() =>
    slicePage(this.filteredSettlements(), this.pageIndex(), this.pageSize())
  );

  readonly filteredBalances = computed<HostAccountBalanceItem[]>(() => {
    const q = this.balanceSearch().trim().toLowerCase();
    return this.adminFinanceService.hostBalances().filter(b => {
      if (!q) return true;
      return `${b.hostName} ${b.hostId} ${b.walletCode || ''} ${b.bankName || ''} ${b.bankAccount || ''}`
        .toLowerCase()
        .includes(q);
    });
  });

  readonly paginatedBalances = computed(() =>
    slicePage(this.filteredBalances(), this.balancePageIndex(), this.balancePageSize())
  );

  // ===== FILTERED HOST RECEIVABLES =====
  readonly filteredReceivables = computed(() => {
    const st = this.receivableStatusFilter();
    const q = this.receivableSearch().toLowerCase().trim();
    const dr = this.receivableDateRange();
    return this.adminFinanceService.hostReceivables()
      .filter(r => {
        if (st !== 'ALL' && r.status !== st) return false;
        if (!matchesDateRange(r.bookingDate || r.dueDate, dr)) return false;
        if (q) {
          const hay = `${r.bookingId} ${r.hostName} ${r.hotelName} ${r.transactionId || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (Number(b.ledgerId) || 0) - (Number(a.ledgerId) || 0));
  });

  readonly paginatedReceivables = computed(() =>
    slicePage(this.filteredReceivables(), this.recvPageIndex(), this.recvPageSize())
  );

  // ===== FILTERED RAW LEDGER =====
  readonly filteredLedger = computed(() => {
    const type = this.ledgerTypeFilter();
    const host = this.ledgerHostFilter();
    const q = this.ledgerSearch().toLowerCase().trim();
    const dr = this.ledgerDateRange();
    return this.adminFinanceService.ledgerEntries()
      .filter(l => {
        if (type !== 'ALL' && l.transactionType !== type) return false;
        if (host !== 'ALL' && l.hostId !== host) return false;
        if (!matchesDateRange(l.createdAt, dr)) return false;
        if (q) {
          const hay = `${l.transactionId} ${l.bookingId || ''} ${l.description || ''} ${l.referenceId || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  readonly paginatedLedger = computed(() =>
    slicePage(this.filteredLedger(), this.ledgerPageIndex(), this.ledgerPageSize())
  );

  readonly filteredPayments = computed(() => {
    const dr = this.paymentDateRange();
    return this.adminFinanceService.paymentsList()
      .filter(p => matchesDateRange(p.createdAt, dr))
      .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  readonly filteredRefunds = computed(() => {
    const dr = this.refundDateRange();
    return this.adminFinanceService.refundsList()
      .filter(r => matchesDateRange(r.createdAt || r.completedAt, dr))
      .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  readonly filteredSubscriptionInvoices = computed(() => {
    const dr = this.subInvoiceDateRange();
    return this.adminFinanceService.subscriptionInvoices()
      .filter(inv => matchesDateRange(inv.paidAt || inv.createdAt || inv.billingPeriod, dr))
      .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  readonly filteredJournals = computed(() => {
    const dr = this.journalDateRange();
    return this.adminFinanceService.accountingJournals()
      .filter(je => matchesDateRange(je.postingDate || je.createdAt, dr))
      .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  readonly filteredReconciliations = computed(() => {
    const dr = this.reconDateRange();
    return this.adminFinanceService.reconciliations()
      .filter(rec => matchesDateRange(rec.reconciledAt || rec.period, dr))
      .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  readonly paginatedReconciliations = computed(() =>
    slicePage(this.filteredReconciliations(), this.reconPageIndex(), this.reconPageSize())
  );

  // ===== SETTLEMENT & DAILY BATCH ACTIONS =====
  runDailyBatch(): void {
    this.runningDailyBatch.set(true);
    this.adminFinanceService.runDailySettlementBatch().subscribe({
      next: res => {
        this.runningDailyBatch.set(false);
        const cnt = Number(res?.createdCount || 0);
        if (cnt > 0) this.toast.success(res.message || `Đã tạo ${cnt} phiếu quyết toán Daily Batch.`);
        else this.toast.info(res?.message || 'Không có Host nào đủ điều kiện mới cho kỳ quyết toán hôm nay.');
      },
      error: err => {
        this.runningDailyBatch.set(false);
        this.toast.error(err?.error?.message || 'Chạy Daily Settlement Batch thất bại.');
      }
    });
  }

  approveSettlementItem(s: SettlementEntity): void {
    this.busyActionId.set(s.id);
    this.adminFinanceService.approveSettlement(s.id).subscribe({
      next: res => {
        this.busyActionId.set(null);
        this.selectedSettlement.set(null);
        if (res?.status === 'AWAITING_SENIOR_APPROVAL') {
          this.toast.warning(
            `Đã kiểm tra Cấp 1 phiếu ${s.settlementCode} → Chuyển sang hàng đợi Chờ Bộ phận Cấp cao (CFO / Super Admin) phê duyệt trước khi giải ngân.`
          );
        } else {
          this.toast.success(`Đã duyệt tất toán ${s.settlementCode} & hạch toán bút toán kép tự động.`);
        }
      },
      error: err => {
        this.busyActionId.set(null);
        this.toast.error(err?.error?.message || 'Không thể phê duyệt hồ sơ quyết toán.');
      }
    });
  }

  openSeniorApproveModal(s: SettlementEntity): void {
    this.seniorApproveTarget.set(s);
    this.seniorApprovalNote.set('');
  }

  confirmSeniorApprove(): void {
    const s = this.seniorApproveTarget();
    if (!s) return;
    this.busyActionId.set(s.id);
    this.adminFinanceService.seniorApproveSettlement(s.id, this.seniorApprovalNote().trim() || undefined).subscribe({
      next: () => {
        this.busyActionId.set(null);
        this.seniorApproveTarget.set(null);
        this.selectedSettlement.set(null);
        this.toast.success(
          `Bộ phận Cấp cao đã ký duyệt & giải ngân phiếu ${s.settlementCode} thành công (đã hạch toán kép & trừ/cộng ví).`
        );
      },
      error: err => {
        this.busyActionId.set(null);
        this.toast.error(err?.error?.message || 'Phê duyệt Cấp cao thất bại (cần quyền CFO / Super Admin).');
      }
    });
  }

  openHoldModal(s: SettlementEntity): void {
    this.holdTarget.set(s);
    this.holdReason.set('');
  }

  confirmHold(): void {
    const s = this.holdTarget();
    if (!s) return;
    this.busyActionId.set(s.id);
    this.adminFinanceService.holdSettlement(s.id, this.holdReason().trim()).subscribe({
      next: () => {
        this.busyActionId.set(null);
        this.holdTarget.set(null);
        this.toast.warning(`Đã chuyển phiếu ${s.settlementCode} sang trạng thái ON_HOLD.`);
      },
      error: err => {
        this.busyActionId.set(null);
        this.toast.error(err?.error?.message || 'Không thể tạm giữ phiếu quyết toán.');
      }
    });
  }

  releaseHold(s: SettlementEntity): void {
    this.busyActionId.set(s.id);
    this.adminFinanceService.releaseSettlementHold(s.id).subscribe({
      next: () => {
        this.busyActionId.set(null);
        this.toast.success(`Đã gỡ tạm giữ phiếu ${s.settlementCode}.`);
      },
      error: err => {
        this.busyActionId.set(null);
        this.toast.error(err?.error?.message || 'Gỡ tạm giữ thất bại.');
      }
    });
  }

  openRejectModal(s: SettlementEntity): void {
    this.rejectTarget.set(s);
    this.rejectReason.set('');
  }

  confirmReject(): void {
    const s = this.rejectTarget();
    if (!s) return;
    this.busyActionId.set(s.id);
    this.adminFinanceService.rejectSettlement(s.id, this.rejectReason().trim() || 'Không đạt điều kiện giải ngân').subscribe({
      next: () => {
        this.busyActionId.set(null);
        this.rejectTarget.set(null);
        this.selectedSettlement.set(null);
        this.toast.warning(`Đã từ chối hồ sơ ${s.settlementCode}.`);
      },
      error: err => {
        this.busyActionId.set(null);
        this.toast.error(err?.error?.message || 'Không thể từ chối hồ sơ.');
      }
    });
  }

  openCreateSettlementModal(): void {
    this.showCreateSettlementModal.set(true);
  }

  openHostPickerModal(): void {
    this.hostPickerDraftIds.set([...this.selectedNewSettleHostIds()]);
    this.hostPickerSearch.set('');
    this.hostPickerFilter.set('ALL');
    this.showHostPickerModal.set(true);
  }

  closeHostPickerModal(): void {
    this.showHostPickerModal.set(false);
  }

  isHostDraftSelected(hostId: string | number): boolean {
    return this.hostPickerDraftIds().includes(String(hostId));
  }

  toggleHostDraft(hostId: string | number): void {
    const id = String(hostId);
    this.hostPickerDraftIds.update(list =>
      list.includes(id) ? list.filter(x => x !== id) : [...list, id]
    );
  }

  toggleSelectAllFilteredHostsDraft(): void {
    const filteredIds = this.filteredHostPickerList().map(h => String(h.hostId));
    if (filteredIds.length === 0) return;
    if (this.allFilteredHostsDraftSelected()) {
      const toRemove = new Set(filteredIds);
      this.hostPickerDraftIds.update(list => list.filter(id => !toRemove.has(id)));
    } else {
      const merged = new Set([...this.hostPickerDraftIds(), ...filteredIds]);
      this.hostPickerDraftIds.set(Array.from(merged));
    }
  }

  clearAllHostsDraft(): void {
    this.hostPickerDraftIds.set([]);
  }

  confirmHostPickerModal(): void {
    this.selectedNewSettleHostIds.set([...this.hostPickerDraftIds()]);
    this.showHostPickerModal.set(false);
  }

  removeSelectedNewSettleHost(hostId: string | number): void {
    const id = String(hostId);
    this.selectedNewSettleHostIds.update(list => list.filter(x => x !== id));
  }

  submitCreateSettlement(): void {
    const hosts = this.selectedNewSettleHosts();
    if (hosts.length === 0) {
      this.toast.warning('Vui lòng chọn ít nhất 1 Đối tác Host áp dụng.');
      this.openHostPickerModal();
      return;
    }
    const amount = Number(this.newSettleGmv() || 0);
    if (amount <= 0) {
      this.toast.warning('Vui lòng nhập giá trị phiếu lớn hơn 0đ.');
      return;
    }
    const type = this.newSettleType();
    const isWallet = type === 'PLATFORM_WALLET_PAYOUT';
    const customNote = this.newSettleNote().trim();

    this.submittingCreateSettlement.set(true);
    const requests = hosts.map(host =>
      this.adminFinanceService.createSettlementSilent({
        hostId: host.hostId,
        hostName: host.hostName || `Host #${host.hostId}`,
        settlementType: type,
        paymentMethod: isWallet ? 'HOST_WALLET' : (type === 'PLATFORM_PAYOUT' ? 'BANK_TRANSFER' : 'VIETQR'),
        totalGmv: amount,
        bankName: isWallet ? 'Ví điện tử SmartStay' : (host.bankName || 'Vietcombank (VCB)'),
        bankAccount: isWallet ? (host.walletCode || '') : (host.bankAccount || ''),
        bankOwner: host.bankOwner || host.hostName || '',
        note: customNote || (isWallet ? `Sàn chi trả vào Ví điện tử ${host.walletCode || ''}` : 'Tạo phiếu quyết toán từ Admin Finance')
      }).pipe(
        map(res => ({ ok: true as const, host, res })),
        catchError(err => of({ ok: false as const, host, err }))
      )
    );

    forkJoin(requests).subscribe({
      next: results => {
        this.submittingCreateSettlement.set(false);
        const succeeded = results.filter(r => r.ok);
        const failed = results.filter(r => !r.ok);
        this.refreshAll();

        if (succeeded.length > 0) {
          this.showCreateSettlementModal.set(false);
          this.newSettleNote.set('');
          this.selectedNewSettleHostIds.set([]);
          if (succeeded.length === 1 && failed.length === 0) {
            const first = succeeded[0] as { ok: true; host: HostAccountBalanceItem; res: SettlementEntity };
            this.toast.success(`Đã tạo phiếu quyết toán ${first.res.settlementCode} cho ${first.host.hostName}.`);
          } else if (failed.length === 0) {
            this.toast.success(`Đã tạo thành công ${succeeded.length} phiếu quyết toán riêng biệt cho ${succeeded.length} đối tác Host.`);
          } else {
            this.toast.warning(`Đã tạo ${succeeded.length}/${results.length} phiếu quyết toán (${failed.length} Host lỗi).`);
          }
        } else {
          const firstErr = failed[0] as { ok: false; err: any };
          this.toast.error(firstErr?.err?.error?.message || 'Tạo phiếu quyết toán thất bại.');
        }
      },
      error: err => {
        this.submittingCreateSettlement.set(false);
        this.toast.error(err?.error?.message || 'Tạo phiếu quyết toán thất bại.');
      }
    });
  }

  openCreditWalletModal(b: HostAccountBalanceItem): void {
    this.creditWalletTarget.set(b);
    this.creditWalletAmount.set(5000000);
    this.creditWalletNote.set(`Sàn chi trả doanh thu lưu trú vào Ví ${b.walletCode || ('Host #' + b.hostId)}`);
  }

  submitCreditWallet(): void {
    const target = this.creditWalletTarget();
    if (!target) return;
    const amt = Number(this.creditWalletAmount() || 0);
    if (amt <= 0) {
      this.toast.warning('Số tiền chi trả vào ví phải lớn hơn 0.');
      return;
    }
    this.creditingWallet.set(true);
    this.adminFinanceService.creditHostWallet(target.hostId, {
      amount: amt,
      note: this.creditWalletNote().trim() || undefined
    }).subscribe({
      next: res => {
        this.creditingWallet.set(false);
        this.creditWalletTarget.set(null);
        if (this.activeModule() === 'HOST_WALLET_DETAIL' && this.selectedHostWallet()?.hostId === target.hostId) {
          this.reloadSelectedHostWalletDetail();
        }
        this.toast.success(
          `Đã chi trả +${amt.toLocaleString('vi-VN')}đ vào Ví điện tử ${res.walletCode || target.walletCode} (${res.settlementCode}) & hạch toán kép TK 2000 → 2040.`
        );
      },
      error: err => {
        this.creditingWallet.set(false);
        this.toast.error(err?.error?.message || 'Chi trả vào ví điện tử Host thất bại.');
      }
    });
  }

  getSettlementTypeLabel(type?: string): string {
    const t = (type || '').toUpperCase();
    if (t === 'PLATFORM_WALLET_PAYOUT') return 'Sàn → Ví Host';
    if (t === 'PLATFORM_PAYOUT') return 'Rút Ví → Ngân hàng';
    return 'Host → Sàn';
  }

  triggerMonthlyDebtCollection(forceLockOverdueNow = false): void {
    const confirmMsg = forceLockOverdueNow
      ? 'Xác nhận kiểm tra & khóa ngay tài khoản các Host đang trong diện cảnh báo nợ nhưng chưa thanh toán?'
      : 'Chạy kỳ thu công nợ phí sàn cuối tháng?\n• Ví Host đủ tiền → tự động trừ thẳng vào Ví điện tử.\n• Ví Host không đủ tiền → gửi cảnh báo hệ thống (hạn 2 ngày trước khi khóa tài khoản Host).\n• Quá hạn 2 ngày → tự động khóa tài khoản chủ Host.';
    if (!confirm(confirmMsg)) return;
    this.runningMonthlyDebt.set(true);
    this.adminFinanceService.runMonthlyDebtCollection({ forceLockOverdueNow }).subscribe({
      next: res => {
        this.runningMonthlyDebt.set(false);
        this.toast.success(
          `Thu nợ cuối tháng hoàn tất: Trừ ví ${res.autoCollectedCount} Host (${(res.autoCollectedAmount || 0).toLocaleString('vi-VN')}đ) · Cảnh báo 2 ngày: ${res.warnedCount} Host · Khóa TK: ${res.lockedCount} Host.`
        );
      },
      error: err => {
        this.runningMonthlyDebt.set(false);
        this.toast.error(err?.error?.message || 'Chạy thu nợ cuối tháng thất bại.');
      }
    });
  }

  triggerDailyCheckInPayoutJob(): void {
    const pol = this.adminFinanceService.payoutPolicy();
    const pltPct = Math.max(0, 100 - Number(pol.noShowCancelHostPayoutPercent ?? 40));
    if (!confirm(
      `Chạy ngay Auto-Job chi trả tiền phòng vào Ví điện tử Host?\n` +
      `• Lịch tự động hàng ngày: ${pol.hostPayoutTime} (${pol.autoPayoutEnabled ? 'Đang bật' : 'Đang tắt'})\n` +
      `• Khách đã nhận phòng: trả 100% tiền sau thuế VAT & hoa hồng vào Ví Host.\n` +
      `• Khách không đến / hủy phòng: ăn chia Host ${pol.noShowCancelHostPayoutPercent}% (Ví Host) · Sàn ${pltPct}% (Doanh thu Sàn) trên tiền sau thuế VAT (không trừ hoa hồng sàn).`
    )) return;
    this.runningCheckInPayoutJob.set(true);
    this.adminFinanceService.runDailyCheckInPayoutJob(true).subscribe({
      next: res => {
        this.runningCheckInPayoutJob.set(false);
        this.toast.success(res.message || `Đã chi trả ${res.affectedCount || 0} đơn vào Ví điện tử Host.`);
      },
      error: err => {
        this.runningCheckInPayoutJob.set(false);
        this.toast.error(err?.error?.message || 'Chạy Auto-Job trả tiền check-in thất bại.');
      }
    });
  }

  saveSplitPolicy(): void {
    const hostPct = Math.max(0, Math.min(100, Number(this.editNoShowHostPct() ?? 40)));
    const timeVal = (this.editPayoutTime() || '18:00').trim();
    const thresholdVal = Math.max(0, Number(this.editSeniorThreshold() ?? 5000000));
    this.savingSplitPolicy.set(true);
    this.adminFinanceService.updatePayoutSplitPolicy({
      autoPayoutEnabled: this.editAutoPayoutEnabled(),
      hostPayoutTime: timeVal,
      noShowCancelHostPayoutPercent: hostPct,
      seniorApprovalThreshold: thresholdVal,
      requireSeniorApprovalForBankPayout: this.editRequireBankSenior()
    }).subscribe({
      next: () => {
        this.savingSplitPolicy.set(false);
        this.toast.success(
          `Đã lưu chính sách: Ăn chia Host ${hostPct}% / Sàn ${100 - hostPct}% (${timeVal}) · Ngưỡng duyệt cấp cao: ${thresholdVal.toLocaleString('vi-VN')}đ.`
        );
      },
      error: err => {
        this.savingSplitPolicy.set(false);
        this.toast.error(err?.error?.message || 'Lưu chính sách tài chính thất bại.');
      }
    });
  }

  settleNoShowNow(item: NoShowSplitItem): void {
    const label = item.isOverdueNoShowCandidate
      ? `Đánh dấu đơn ${item.bookingCode} là NO_SHOW (khách không đến nhận phòng) và chia tiền ngay?`
      : `Xác nhận chốt ăn chia ngay cho đơn ${item.bookingCode}?`;
    const msg = `${label}\n` +
      `• Khách đã thanh toán Online: ${item.collectedOnline.toLocaleString('vi-VN')}đ\n` +
      `• Tiền sau thuế VAT để chia (không trừ HH): ${item.netAfterTaxAndComm.toLocaleString('vi-VN')}đ\n` +
      `• Trả vào Ví Host ${item.walletCode} (${item.hostSharePercent}%): +${item.hostShareAmount.toLocaleString('vi-VN')}đ\n` +
      `• Sàn / Admin giữ lại (${item.platformSharePercent}%): +${item.platformShareAmount.toLocaleString('vi-VN')}đ`;
    if (!confirm(msg)) return;

    this.settlingNoShowId.set(item.bookingId);
    this.adminFinanceService.settleNoShowBooking(item.bookingId).subscribe({
      next: res => {
        this.settlingNoShowId.set(null);
        this.toast.success(res?.message || `Đã chốt ăn chia đơn ${item.bookingCode}.`);
      },
      error: err => {
        this.settlingNoShowId.set(null);
        this.toast.error(err?.error?.message || `Chốt ăn chia đơn ${item.bookingCode} thất bại.`);
      }
    });
  }

  confirmMarkReceivablePaid(r: HostReceivable): void {
    this.busyReceivableId.set(r.ledgerId);
    this.adminFinanceService.markReceivablePaid(r.ledgerId).subscribe({
      next: () => {
        this.busyReceivableId.set(null);
        this.toast.success(`Đã xác nhận thu ${r.totalAmountDue.toLocaleString('vi-VN')}đ công nợ ${r.bookingId}.`);
      },
      error: err => {
        this.busyReceivableId.set(null);
        this.toast.error(err?.error?.message || 'Xác nhận thu công nợ thất bại.');
      }
    });
  }

  // ===== PAYMENTS & REFUNDS ACTIONS =====
  openRefundModal(p: PaymentCaptureItem): void {
    this.refundTarget.set(p);
    this.refundAmount.set(p.refundableRemaining);
    this.refundReason.set('');
    this.refundIdempotencyKey.set(`RF-${p.transactionId}-${Date.now().toString().slice(-5)}`);
  }

  submitRefund(): void {
    const p = this.refundTarget();
    if (!p) return;
    if (this.refundAmount() <= 0 || this.refundAmount() > p.refundableRemaining) {
      this.toast.warning(`Số tiền hoàn phải từ 1đ đến ${p.refundableRemaining.toLocaleString('vi-VN')}đ.`);
      return;
    }
    this.processingRefund.set(true);
    this.adminFinanceService.createPaymentRefund(p.id, {
      amount: this.refundAmount(),
      reason: this.refundReason().trim() || 'Hoàn tiền theo yêu cầu hủy phòng',
      idempotencyKey: this.refundIdempotencyKey().trim() || undefined
    }).subscribe({
      next: res => {
        this.processingRefund.set(false);
        this.refundTarget.set(null);
        this.toast.success(`Đã hoàn tiền ${res.refundCode} (${res.amount.toLocaleString('vi-VN')}đ) & tự động hạch toán bút toán kép.`);
      },
      error: err => {
        this.processingRefund.set(false);
        this.toast.error(err?.error?.message || 'Xử lý hoàn tiền thất bại.');
      }
    });
  }

  readonly filteredSubscriptions = computed<HotelSubscriptionItem[]>(() => {
    const q = this.subSearch().trim().toLowerCase();
    const pl = this.subPlanFilter();
    const st = this.subStatusFilter();
    const dr = this.subDateRange();
    return this.adminFinanceService.hotelSubscriptions()
      .filter(sub => {
        if (pl !== 'ALL' && (sub.planCode || '').toUpperCase() !== pl) return false;
        if (st !== 'ALL' && (sub.status || '').toUpperCase() !== st) return false;
        if (!matchesDateRange(sub.currentPeriodStart || sub.currentPeriodEnd, dr)) return false;
        if (!q) return true;
        return `${sub.hostName} ${sub.hostId} ${sub.subscriptionCode} ${sub.planName} ${sub.planCode}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  readonly paginatedSubscriptions = computed(() =>
    slicePage(this.filteredSubscriptions(), this.subPageIndex(), this.subPageSize())
  );

  // ===== SUBSCRIPTION ACTIONS =====
  openPlanModal(existing?: SubscriptionPlanItem): void {
    this.editingPlan.set(existing ? { ...existing } : {
      planCode: '', name: '', monthlyPrice: 499000, maxRooms: 100, maxStaff: 20, features: '', status: 'ACTIVE'
    });
    this.showPlanModal.set(true);
  }

  savePlanModal(): void {
    const p = { ...this.editingPlan() };
    if (!p.name.trim()) {
      this.toast.warning('Vui lòng nhập tên gói thuê bao.');
      return;
    }
    this.adminFinanceService.saveSubscriptionPlan(p).subscribe({
      next: () => {
        this.showPlanModal.set(false);
        this.toast.success('Đã lưu cấu hình gói thuê bao khách sạn.');
      },
      error: () => this.toast.error('Lưu gói thuê bao thất bại.')
    });
  }

  openAssignSubModal(): void {
    const firstHost = this.adminFinanceService.hostBalances()[0];
    this.subAssignHostId.set(firstHost?.hostId || '6');
    this.subAssignHostName.set(firstHost?.hostName || '');
    this.subAssignPlanCode.set('STANDARD');
    this.subAssignStatus.set('ACTIVE');
    this.showAssignSubModal.set(true);
  }

  submitAssignSubscription(): void {
    const host = this.adminFinanceService.hostBalances().find(b => b.hostId === this.subAssignHostId());
    this.adminFinanceService.createHotelSubscription({
      hostId: this.subAssignHostId(),
      hostName: this.subAssignHostName().trim() || host?.hostName || `Host #${this.subAssignHostId()}`,
      planCode: this.subAssignPlanCode(),
      status: this.subAssignStatus()
    }).subscribe({
      next: res => {
        this.showAssignSubModal.set(false);
        this.toast.success(`Đã kích hoạt thuê bao ${res.subscriptionCode} (${res.planName}) & ghi nhận doanh thu MRR.`);
      },
      error: err => this.toast.error(err?.error?.message || 'Đăng ký thuê bao thất bại.')
    });
  }

  renewOrUpdateSub(sub: HotelSubscriptionItem, statusAction: string): void {
    this.adminFinanceService.updateSubscriptionAction(sub.id, { status: statusAction }).subscribe({
      next: () => {
        const msg = statusAction === 'RENEW'
          ? `Đã gia hạn 30 ngày cho ${sub.hostName}, phát hành hóa đơn & hạch toán doanh thu 4010.`
          : `Đã cập nhật trạng thái thuê bao ${sub.subscriptionCode} → ${statusAction}.`;
        this.toast.success(msg);
      },
      error: err => this.toast.error(err?.error?.message || 'Cập nhật thuê bao thất bại.')
    });
  }

  changeSubPlan(sub: HotelSubscriptionItem, newPlanCode: string): void {
    if (!newPlanCode || newPlanCode.toUpperCase() === (sub.planCode || '').toUpperCase()) return;
    this.adminFinanceService.updateSubscriptionAction(sub.id, { planCode: newPlanCode, status: 'ACTIVE' }).subscribe({
      next: () => {
        this.toast.success(`Đã đồng bộ chuyển gói ${sub.hostName} sang gói ${newPlanCode}.`);
      },
      error: err => this.toast.error(err?.error?.message || 'Không thể đổi gói cho Host.')
    });
  }

  toggleSubAutoRenew(sub: HotelSubscriptionItem): void {
    const nextVal = !sub.autoRenew;
    this.togglingSubAutoRenewId.set(sub.id);
    this.adminFinanceService.updateSubscriptionAction(sub.id, { status: 'TOGGLE_AUTO_RENEW', autoRenew: nextVal }).subscribe({
      next: () => {
        this.togglingSubAutoRenewId.set(null);
        this.toast.success(
          nextVal
            ? `Đã BẬT tự động gia hạn (trừ Ví) cho ${sub.hostName}.`
            : `Đã TẮT tự động gia hạn cho ${sub.hostName} (Host sẽ tự gia hạn khi hết hạn).`
        );
      },
      error: err => {
        this.togglingSubAutoRenewId.set(null);
        this.toast.error(err?.error?.message || 'Không thể đổi trạng thái tự động gia hạn.');
      }
    });
  }

  triggerSubscriptionAutoRenewJob(): void {
    this.runningSubAutoRenew.set(true);
    this.adminFinanceService.runSubscriptionAutoRenewJob().subscribe({
      next: res => {
        this.runningSubAutoRenew.set(false);
        this.toast.success(res?.message || 'Đã chạy Auto-Job gia hạn gói thuê bao hàng tháng.');
      },
      error: err => {
        this.runningSubAutoRenew.set(false);
        this.toast.error(err?.error?.message || 'Chạy Auto-Job gia hạn gói thuê bao thất bại.');
      }
    });
  }

  triggerSyncHostsSubscriptions(): void {
    this.syncingSubHosts.set(true);
    this.adminFinanceService.syncHostsWithSubscriptions().subscribe({
      next: res => {
        this.syncingSubHosts.set(false);
        this.toast.success(
          `Đồng bộ hoàn tất ${res.totalHosts} Host (thêm mới ${res.syncedNewHosts} Host gói Free, cập nhật giá/tên ${res.updatedSubscriptions} gói).`
        );
      },
      error: () => {
        this.syncingSubHosts.set(false);
        this.toast.error('Đồng bộ dữ liệu Host với gói thuê bao thất bại.');
      }
    });
  }

  // ===== ACCOUNTING: DOUBLE-ENTRY JOURNAL REVERSAL & RAW LEDGER =====
  toggleJournalExpand(id: number): void {
    this.expandedJournalId.set(this.expandedJournalId() === id ? null : id);
  }

  openReverseModal(je: JournalEntryItem): void {
    this.reverseTarget.set(je);
    this.reverseReason.set('');
  }

  confirmReverseJournal(): void {
    const je = this.reverseTarget();
    if (!je) return;
    this.reversingJournal.set(true);
    this.adminFinanceService.reverseJournal(je.id, this.reverseReason().trim() || 'Điều chỉnh nghiệp vụ kế toán').subscribe({
      next: () => {
        this.reversingJournal.set(false);
        this.reverseTarget.set(null);
        this.toast.success(`Đã tạo bút toán đảo ngược cân bằng cho ${je.journalCode} (bút toán gốc giữ nguyên bất biến).`);
      },
      error: err => {
        this.reversingJournal.set(false);
        this.toast.error(err?.error?.message || 'Không thể đảo bút toán.');
      }
    });
  }

  openManualLedgerModal(): void {
    this.manualLedgerForm = {
      transactionType: 'ADJUSTMENT', direction: 'CREDIT', hostId: '', bookingId: '', amount: 0, taxAmount: 0, description: ''
    };
    this.showManualLedgerModal.set(true);
  }

  submitManualLedger(): void {
    if (!this.manualLedgerForm.amount || this.manualLedgerForm.amount <= 0) {
      this.toast.warning('Số tiền bút toán phải lớn hơn 0.');
      return;
    }
    this.adminFinanceService.createManualLedgerEntry({
      ...this.manualLedgerForm,
      hostId: this.manualLedgerForm.hostId.trim() || undefined,
      bookingId: this.manualLedgerForm.bookingId.trim() || undefined
    }).subscribe({
      next: res => {
        this.showManualLedgerModal.set(false);
        this.toast.success(`Đã ghi bút toán ${res.transactionId}.`);
      },
      error: err => this.toast.error(err?.error?.message || 'Không thể tạo bút toán.')
    });
  }

  // ===== COMMISSION & TAX RULES (SINGLE SOURCE OF TRUTH) =====
  openCommissionModal(existing?: CommissionRule): void {
    this.editingCommission.set(existing ? { ...existing } : {
      name: '', commissionType: 'PERCENTAGE', ratePercent: 10, fixedFee: 0, hostId: '', status: 'ACTIVE'
    });
    this.showCommissionModal.set(true);
  }

  saveCommissionModal(): void {
    const rule = { ...this.editingCommission() };
    if (!rule.name.trim()) {
      this.toast.warning('Vui lòng nhập tên quy tắc hoa hồng.');
      return;
    }
    if (!rule.hostId?.trim()) delete rule.hostId;
    this.adminFinanceService.saveCommissionRule(rule).subscribe({
      next: () => {
        this.showCommissionModal.set(false);
        const isGlobalActive = !rule.hostId && (rule.status || 'ACTIVE') === 'ACTIVE';
        this.toast.success(isGlobalActive
          ? 'Đã lưu quy tắc hoa hồng & tự động đồng bộ sang Cấu hình sàn (Protected).'
          : 'Đã lưu quy tắc hoa hồng.');
        this.runFeeSimulation();
      },
      error: () => this.toast.error('Lỗi khi lưu quy tắc hoa hồng.')
    });
  }

  deleteCommissionRule(rule: CommissionRule): void {
    if (!rule.id || !confirm(`Xóa quy tắc hoa hồng "${rule.name}"?`)) return;
    this.adminFinanceService.deleteCommissionRule(rule.id).subscribe({
      next: () => this.toast.success('Đã xóa quy tắc hoa hồng.'),
      error: () => this.toast.error('Không thể xóa quy tắc.')
    });
  }

  runFeeSimulation(): void {
    this.adminFinanceService.calculateCommission({
      roomAmount: this.simRoomAmount() || 0,
      discountAmount: this.simDiscount() || 0,
      hostId: this.simHostId().trim() || undefined
    }).subscribe({
      next: res => this.simResult.set(res),
      error: () => {}
    });
  }

  openTaxModal(existing?: TaxRule): void {
    this.editingTax.set(existing ? { ...existing } : {
      taxType: 'VAT', ratePercent: 8, isInclusive: false, applicableService: 'PLATFORM_COMMISSION', entityType: 'ALL', withholdingRequired: false, country: 'VN', status: 'ACTIVE'
    });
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
        const isGlobalVat = (rule.status || 'ACTIVE') === 'ACTIVE'
          && (rule.applicableService === 'PLATFORM_COMMISSION' || rule.applicableService === 'ALL');
        this.toast.success(isGlobalVat
          ? 'Đã lưu quy tắc thuế VAT & đồng bộ sang Cấu hình sàn (Protected) + trang đặt phòng.'
          : 'Đã lưu quy tắc thuế VAT.');
        this.runFeeSimulation();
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

  // ===== RECONCILIATION =====
  triggerReconciliation(): void {
    this.runningRecon.set(true);
    this.adminFinanceService.runReconciliation({ reconciledBy: 'superadmin' }).subscribe({
      next: res => {
        this.runningRecon.set(false);
        this.toast.success(`Hoàn tất đối soát 3 chiều ${res.reconciliationCode} — Trạng thái: ${res.status}`);
      },
      error: () => {
        this.runningRecon.set(false);
        this.toast.error('Chạy đối soát thất bại.');
      }
    });
  }

  markReconResolved(id: number): void {
    this.adminFinanceService.resolveReconciliation(id, { resolvedBy: 'superadmin' }).subscribe({
      next: () => this.toast.success('Đã đánh dấu xử lý ngoại lệ đối soát.'),
      error: () => this.toast.error('Cập nhật trạng thái đối soát thất bại.')
    });
  }

  // ===== CSV EXPORT & LABEL HELPERS =====
  exportSettlementsCsv(): void {
    const rows = this.filteredSettlements();
    const header = ['Ma Quyet Toan', 'Loai', 'Host ID', 'Ten Host', 'GMV', 'Hoa Hong', 'VAT', 'So Tien Tat Toan', 'Ngan Hang', 'STK', 'Trang Thai', 'Ngay Tao'];
    const lines = [
      header.join(','),
      ...rows.map(s => [
        s.settlementCode, s.settlementType, s.hostId, `"${(s.hostName || '').replace(/"/g, '""')}"`,
        s.totalGmv, s.totalCommission, s.totalTax, s.payoutAmount || s.amountDue,
        `"${s.bankName || ''}"`, `"${s.bankAccount || ''}"`, s.status, s.createdAt
      ].join(','))
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartstay-finance-settlements-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  getStatusClass(st: string): string {
    const s = (st || '').toUpperCase();
    if (s === 'SETTLED' || s === 'PAID' || s === 'COMPLETED' || s === 'MATCHED' || s === 'ACTIVE' || s === 'POSTED') return 'st-settled';
    if (s === 'REJECTED' || s === 'FAILED' || s === 'OVERDUE' || s === 'SUSPENDED' || s === 'CANCELLED' || s === 'MISMATCH') return 'st-rejected';
    return 'st-pending';
  }

  getStatusLabel(st: string): string {
    const map: Record<string, string> = {
      SETTLED: 'Đã tất toán', PAID: 'Đã thanh toán', COMPLETED: 'Thành công',
      PENDING: 'Chờ duyệt (Cấp 1)', AWAITING_SENIOR_APPROVAL: 'Chờ Cấp cao duyệt', PROCESSING: 'Đang xử lý', OVERDUE: 'Quá hạn',
      REJECTED: 'Từ chối', ON_HOLD: 'Tạm giữ (Hold)',
      MATCHED: 'Khớp 100%', MISMATCH: 'Lệch số liệu', RESOLVED: 'Đã xử lý',
      POSTED: 'Đã ghi sổ', REVERSED: 'Đã đảo ngược',
      ACTIVE: 'Đang hoạt động', TRIAL: 'Dùng thử', RENEWAL_DUE: 'Sắp gia hạn',
      PAST_DUE: 'Quá hạn phí', GRACE_PERIOD: 'Gia hạn ân hạn', SUSPENDED: 'Tạm ngưng', CANCELLED: 'Đã hủy'
    };
    return map[st] || st;
  }

  getAccountTypeLabel(t: string): string {
    const map: Record<string, string> = {
      ASSET: 'Tài sản (Asset)', LIABILITY: 'Nợ phải trả (Liability)',
      REVENUE: 'Doanh thu (Revenue)', EXPENSE: 'Chi phí (Expense)'
    };
    return map[t] || t;
  }

  getEntityTypeLabel(e?: string): string {
    const map: Record<string, string> = {
      ALL: 'Tất cả pháp nhân', COMPANY: 'Doanh nghiệp (Công ty)',
      HOUSEHOLD: 'Hộ kinh doanh', INDIVIDUAL: 'Cá nhân cho thuê'
    };
    return map[e || 'ALL'] || (e || 'Tất cả');
  }

  getCommissionTypeLabel(type: string): string {
    const map: Record<string, string> = { PERCENTAGE: 'Phần trăm (%)', FIXED: 'Phí cố định', TIERED: 'Bậc thang' };
    return map[type] || type;
  }

  getServiceScopeLabel(scope: string): string {
    const map: Record<string, string> = {
      PLATFORM_COMMISSION: 'Hoa hồng sàn', ROOM_SERVICE: 'Dịch vụ lưu trú',
      SUBSCRIPTION: 'Gói thuê bao KS', ALL: 'Tất cả dịch vụ'
    };
    return map[scope] || scope;
  }

  getLedgerTypeLabel(type: string): string {
    const map: Record<string, string> = {
      BOOKING_PAYMENT: 'Thanh toán đặt phòng', COMMISSION: 'Hoa hồng sàn',
      HOST_PAYABLE: 'Công nợ Host', WALLET_CREDIT: 'Sàn trả vào Ví điện tử',
      HOST_PAYOUT: 'Rút Ví → Ngân hàng',
      NOSHOW_PLATFORM_SHARE: 'Sàn hưởng No-Show / Hủy',
      HOST_SETTLEMENT: 'Host nộp hoa hồng', ADJUSTMENT: 'Điều chỉnh thủ công', REFUND: 'Hoàn tiền'
    };
    return map[type] || type;
  }
}
