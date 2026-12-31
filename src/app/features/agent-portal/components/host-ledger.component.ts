import { Component, Input, Output, EventEmitter, inject, signal, computed, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LedgerTransaction } from '../../../shared/models/dashboard.models';
import {
  HostLedgerService,
  HostAmountDueItem,
  HostPayoutScheduleItem,
  WalletTransferHistoryItem
} from '../services/host-ledger.service';
import { ToastService } from '../../../core/services/toast.service';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';
import {
  DateRangeFilterComponent,
  DateRangeFilterState,
  createEmptyDateRange,
  matchesDateRange,
  resolveDateRangeBounds
} from '../../../shared/components/date-range-filter.component';
import { AgentStateService } from '../services/agent-state.service';

export interface VietnamBankOption {
  code: string;
  shortName: string;
  fullName: string;
  bin: string;
  accent: string;
}

const VIETNAM_BANKS: VietnamBankOption[] = [
  { code: 'VCB', shortName: 'Vietcombank', fullName: 'TMCP Ngoại Thương Việt Nam', bin: '970436', accent: '#15803d' },
  { code: 'TCB', shortName: 'Techcombank', fullName: 'TMCP Kỹ Thương Việt Nam', bin: '970407', accent: '#dc2626' },
  { code: 'MB', shortName: 'MB Bank', fullName: 'TMCP Quân Đội', bin: '970422', accent: '#1d4ed8' },
  { code: 'BIDV', shortName: 'BIDV', fullName: 'TMCP Đầu tư & Phát triển VN', bin: '970418', accent: '#0369a1' },
  { code: 'CTG', shortName: 'VietinBank', fullName: 'TMCP Công Thương Việt Nam', bin: '970415', accent: '#0284c7' },
  { code: 'ACB', shortName: 'ACB', fullName: 'TMCP Á Châu', bin: '970416', accent: '#2563eb' },
  { code: 'VPB', shortName: 'VPBank', fullName: 'TMCP Việt Nam Thịnh Vượng', bin: '970432', accent: '#16a34a' },
  { code: 'TPB', shortName: 'TPBank', fullName: 'TMCP Tiên Phong', bin: '970423', accent: '#7c3aed' },
  { code: 'STB', shortName: 'Sacombank', fullName: 'TMCP Sài Gòn Thương Tín', bin: '970403', accent: '#0e7490' },
  { code: 'VIB', shortName: 'VIB', fullName: 'TMCP Quốc Tế Việt Nam', bin: '970441', accent: '#ea580c' },
  { code: 'HDB', shortName: 'HDBank', fullName: 'TMCP Phát triển TP.HCM', bin: '970437', accent: '#b91c1c' },
  { code: 'OCB', shortName: 'OCB', fullName: 'TMCP Phương Đông', bin: '970448', accent: '#059669' },
  { code: 'MSB', shortName: 'MSB', fullName: 'TMCP Hàng Hải Việt Nam', bin: '970426', accent: '#c2410c' },
  { code: 'SHB', shortName: 'SHB', fullName: 'TMCP Sài Gòn - Hà Nội', bin: '970443', accent: '#d97706' },
  { code: 'AGR', shortName: 'Agribank', fullName: 'Nông nghiệp & PTNT Việt Nam', bin: '970405', accent: '#991b1b' },
  { code: 'LPB', shortName: 'LPBank', fullName: 'TMCP Lộc Phát Việt Nam', bin: '970449', accent: '#b45309' }
];

type PartnerFinanceTab =
  | 'HUB'
  | 'OVERVIEW_WALLET'
  | 'SETTLEMENTS_PAYOUTS'
  | 'INTERNAL_LEDGER'
  | 'PARTNER_LEDGER'
  | 'SUBSCRIPTION'
  | 'BANK_TAX';

@Component({
  selector: 'app-host-ledger',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent, DateRangeFilterComponent],
  templateUrl: './host-ledger.component.html',
  styleUrls: ['../agent-portal.css', './host-ledger.component.css']
})
export class HostLedgerComponent implements OnInit, OnChanges {
  readonly hostLedgerService = inject(HostLedgerService);
  private readonly agentState = inject(AgentStateService);
  private readonly toast = inject(ToastService);

  @Input() hasPermission!: (actionCode: string) => boolean;
  @Input() transactions: LedgerTransaction[] = [];
  @Input() totalIncomeMonthly: () => number = () => 0;
  @Input() totalExpenseMonthly: () => number = () => 0;
  @Input() netProfitMonthly: () => number = () => 0;
  @Input() currentHostId: string = '6';
  @Input() currentHostName: string = '';
  @Input() initialTab: PartnerFinanceTab | null = null;

  @Output() onOpenAddTransaction = new EventEmitter<void>();

  // Hub-and-Spoke Partner Finance Navigation (Starts at clean Box Grid Hub)
  activeTab = signal<PartnerFinanceTab>('HUB');
  settlementSubView = signal<'TRANSFERS' | 'SCHEDULE' | 'AMOUNT_DUE'>('TRANSFERS');
  ledgerSubView = signal<'STATEMENT' | 'SUB_LEDGER'>('STATEMENT');

  openPartnerSection(
    tab: PartnerFinanceTab,
    sub?: 'TRANSFERS' | 'SCHEDULE' | 'AMOUNT_DUE'
  ): void {
    this.activeTab.set(tab);
    if (sub) {
      this.settlementSubView.set(sub);
    }
    this.settlePageIndex.set(0);
    this.schedulePageIndex.set(0);
    this.duePageIndex.set(0);
  }

  backToPartnerHub(): void {
    this.activeTab.set('HUB');
  }

  getActivePartnerSectionMeta(): { title: string; icon: string } {
    const t = this.activeTab();
    if (t === 'OVERVIEW_WALLET') return { title: 'Ví điện tử 5 trạng thái & Tổng quan Doanh thu', icon: 'fa-wallet' };
    if (t === 'SETTLEMENTS_PAYOUTS') {
      const sub = this.settlementSubView();
      if (sub === 'SCHEDULE') return { title: 'Lịch tiền Ăn chia từ Sàn về Ví (18:00)', icon: 'fa-calendar-check' };
      if (sub === 'AMOUNT_DUE') return { title: 'Công nợ Phí sàn (Đơn Tiền mặt)', icon: 'fa-receipt' };
      return { title: 'Lịch sử Chuyển & Nhận tiền Ví điện tử', icon: 'fa-arrows-left-right' };
    }
    if (t === 'INTERNAL_LEDGER') return { title: 'Sổ quỹ Thu / Chi Nội bộ Cơ sở', icon: 'fa-book-open' };
    if (t === 'PARTNER_LEDGER') return { title: 'Sổ cái Đối tác & Ước tính Thực nhận', icon: 'fa-file-invoice-dollar' };
    if (t === 'SUBSCRIPTION') return { title: 'Gói thuê bao Khách sạn', icon: 'fa-layer-group' };
    if (t === 'BANK_TAX') return { title: 'Ngân hàng nhận tiền & Hồ sơ Thuế', icon: 'fa-building-columns' };
    return { title: 'Trung tâm Tài chính Đối tác', icon: 'fa-wallet' };
  }

  // Per-table Date / Month Range Filters
  transferDateRange = signal<DateRangeFilterState>(createEmptyDateRange());
  scheduleDateRange = signal<DateRangeFilterState>(createEmptyDateRange());
  dueDateRange = signal<DateRangeFilterState>(createEmptyDateRange());
  cashbookDateRange = signal<DateRangeFilterState>(createEmptyDateRange());
  stmtDateRange = signal<DateRangeFilterState>(createEmptyDateRange());
  subInvoiceDateRange = signal<DateRangeFilterState>(createEmptyDateRange());

  // Wallet Transfer History & Payout Schedule filters
  transferCategoryFilter = signal<'ALL' | 'PLATFORM_TO_WALLET' | 'WALLET_TO_BANK' | 'PLATFORM_FEE_PAYMENT'>('ALL');
  transferSearch = signal<string>('');
  selectedTransferReceipt = signal<WalletTransferHistoryItem | null>(null);
  scheduleStatusFilter = signal<'ALL' | 'PENDING' | 'PAID'>('ALL');
  schedulePageIndex = signal<number>(0);
  schedulePageSize = signal<number>(10);

  // Cashbook filters
  cashbookSearch = signal<string>('');
  cashbookTypeFilter = signal<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');
  ledgerPageIndex = signal<number>(0);
  ledgerPageSize = signal<number>(10);

  // Pagination for other tabs
  settlePageIndex = signal<number>(0);
  settlePageSize = signal<number>(10);
  duePageIndex = signal<number>(0);
  duePageSize = signal<number>(10);
  stmtPageIndex = signal<number>(0);
  stmtPageSize = signal<number>(10);

  // Bank Account Config & Vietnamese Bank Linking Directory
  readonly Math = Math;
  readonly vietnamBanks = VIETNAM_BANKS;
  showFullBankNumber = signal<boolean>(false);
  bankSearchQuery = signal<string>('');
  linkingBank = signal<VietnamBankOption | null>(null);
  bankLinkConfirmed = signal<boolean>(true);
  bankForm = {
    bankName: 'Vietcombank (VCB)',
    bankAccount: '',
    bankOwner: ''
  };
  linkDraft = {
    bankAccount: '',
    bankOwner: '',
    branchName: ''
  };
  savingBank = signal<boolean>(false);

  readonly filteredVietnamBanks = computed<VietnamBankOption[]>(() => {
    const q = this.bankSearchQuery().trim().toLowerCase();
    if (!q) return this.vietnamBanks;
    return this.vietnamBanks.filter(b =>
      `${b.code} ${b.shortName} ${b.fullName} ${b.bin}`.toLowerCase().includes(q)
    );
  });

  readonly activeLinkedBankMeta = computed<VietnamBankOption | null>(() => {
    const name = (this.hostLedgerService.hostDashboard()?.bankName || this.bankForm.bankName || '').toLowerCase();
    if (!name) return null;
    return this.vietnamBanks.find(b =>
      name.includes(b.shortName.toLowerCase()) || name.includes(`(${b.code.toLowerCase()})`) || name === b.code.toLowerCase()
    ) || null;
  });

  // Partner Tax Profile Form (§9.1)
  taxForm = {
    legalName: '',
    entityType: 'COMPANY',
    taxCode: '',
    taxAddress: '',
    invoiceEmail: ''
  };
  savingTax = signal<boolean>(false);
  changingPlan = signal<string | null>(null);
  togglingAutoRenew = signal<boolean>(false);

  // Withdraw Modal
  showWithdrawModal = signal<boolean>(false);
  withdrawAmount = signal<number>(0);
  withdrawNote = signal<string>('');
  submittingWithdraw = signal<boolean>(false);

  // Commission Payment Modal
  showPayModal = signal<boolean>(false);
  payingSingleItem = signal<HostAmountDueItem | null>(null);
  payMethod = signal<string>('VIETQR');
  payNote = signal<string>('');
  submittingPayment = signal<boolean>(false);

  // Host Fee Estimator
  estRoomPrice = signal<number>(2500000);
  estDiscount = signal<number>(0);
  estResult = signal<any>(null);

  ngOnInit(): void {
    if (this.initialTab) {
      this.activeTab.set(this.initialTab);
    }
    this.loadHostData();
    this.runHostEstimate();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['initialTab'] && this.initialTab) {
      this.activeTab.set(this.initialTab);
    }
    if (changes['currentHostId'] && !changes['currentHostId'].firstChange) {
      this.loadHostData();
    }
  }

  private loadHostData(): void {
    this.hostLedgerService.loadHostFinance(this.currentHostId);
    setTimeout(() => this.syncFormsFromDashboard(), 480);
  }

  private syncFormsFromDashboard(): void {
    const dash = this.hostLedgerService.hostDashboard();
    if (!dash) return;
    if (dash.bankName) this.bankForm.bankName = dash.bankName;
    if (dash.bankAccount) this.bankForm.bankAccount = dash.bankAccount;
    if (dash.bankOwner) this.bankForm.bankOwner = dash.bankOwner;
    if (dash.taxProfile) {
      this.taxForm.legalName = dash.taxProfile.legalName || dash.hostName || '';
      this.taxForm.entityType = dash.taxProfile.entityType || 'COMPANY';
      this.taxForm.taxCode = dash.taxProfile.taxCode || '';
      this.taxForm.taxAddress = dash.taxProfile.taxAddress || '';
      this.taxForm.invoiceEmail = dash.taxProfile.invoiceEmail || '';
    }
  }

  refreshHostFinance(): void {
    this.reloadHostDashboardWithFilters();
    this.hostLedgerService.loadHostAmountDue(this.currentHostId, resolveDateRangeBounds(this.dueDateRange()));
    this.hostLedgerService.loadPlatformLedger(this.currentHostId, resolveDateRangeBounds(this.stmtDateRange()));
    const cashB = resolveDateRangeBounds(this.cashbookDateRange());
    this.agentState.loadFilteredTransactions(cashB.dateFrom, cashB.dateTo);
    setTimeout(() => this.syncFormsFromDashboard(), 480);
    this.toast.info('Đã đồng bộ Ví điện tử, Sổ cái đối tác, Gói thuê bao và Hồ sơ thuế.');
  }

  // ===== SERVER-SIDE DATE / MONTH FILTER HANDLERS =====
  private reloadHostDashboardWithFilters(): void {
    const trB = resolveDateRangeBounds(this.transferDateRange());
    const scB = resolveDateRangeBounds(this.scheduleDateRange());
    const invB = resolveDateRangeBounds(this.subInvoiceDateRange());
    this.hostLedgerService.loadHostDashboard(this.currentHostId, {
      transferDateFrom: trB.dateFrom,
      transferDateTo: trB.dateTo,
      scheduleDateFrom: scB.dateFrom,
      scheduleDateTo: scB.dateTo,
      invDateFrom: invB.dateFrom,
      invDateTo: invB.dateTo
    });
  }

  onTransferDateChange(v: DateRangeFilterState): void {
    this.transferDateRange.set(v);
    this.settlePageIndex.set(0);
    this.reloadHostDashboardWithFilters();
  }

  onScheduleDateChange(v: DateRangeFilterState): void {
    this.scheduleDateRange.set(v);
    this.schedulePageIndex.set(0);
    this.reloadHostDashboardWithFilters();
  }

  onDueDateChange(v: DateRangeFilterState): void {
    this.dueDateRange.set(v);
    this.duePageIndex.set(0);
    this.hostLedgerService.loadHostAmountDue(this.currentHostId, resolveDateRangeBounds(v));
  }

  onCashbookDateChange(v: DateRangeFilterState): void {
    this.cashbookDateRange.set(v);
    this.ledgerPageIndex.set(0);
    const b = resolveDateRangeBounds(v);
    this.agentState.loadFilteredTransactions(b.dateFrom, b.dateTo);
  }

  onStmtDateChange(v: DateRangeFilterState): void {
    this.stmtDateRange.set(v);
    this.stmtPageIndex.set(0);
    this.hostLedgerService.loadPlatformLedger(this.currentHostId, resolveDateRangeBounds(v));
  }

  onSubInvoiceDateChange(v: DateRangeFilterState): void {
    this.subInvoiceDateRange.set(v);
    this.reloadHostDashboardWithFilters();
  }

  copyWalletCode(): void {
    const code = this.hostLedgerService.hostDashboard()?.walletCode;
    if (!code) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).then(
        () => this.toast.success(`Đã sao chép mã ví điện tử: ${code}`),
        () => this.toast.info(`Mã ví điện tử của bạn: ${code}`)
      );
    } else {
      this.toast.info(`Mã ví điện tử của bạn: ${code}`);
    }
  }

  getSettlementTypeLabel(type?: string): string {
    const t = (type || '').toUpperCase();
    if (t === 'PLATFORM_WALLET_PAYOUT') return 'Sàn → Ví điện tử';
    if (t === 'PLATFORM_PAYOUT') return 'Rút Ví → Ngân hàng';
    return 'Nộp hoa hồng sàn';
  }

  // ===== 5 LEDGER-DERIVED WALLET CATEGORIES (§5) =====
  readonly wallet = computed(() => {
    const d = this.hostLedgerService.hostDashboard();
    return {
      pending: Number(d?.pendingBalance || 0),
      available: Number(d?.availablePayoutBalance || 0),
      processing: Number(d?.pendingPayoutAmount || 0),
      reserved: Number(d?.reservedBalance || 0),
      paid: Number(d?.totalWithdrawnAmount || 0),
      grossBooking: Number(d?.totalBookingValue || 0),
      commission: Number(d?.totalCommission || 0),
      vat: Number(d?.commissionVat || 0),
      refunds: Number(d?.refundAmount || 0),
      netEarnings: Number(d?.netEarnings || 0),
      amountDue: Number(d?.amountDue || 0)
    };
  });

  availablePayout = computed(() => this.wallet().available);

  readonly walletMix = computed(() => {
    const w = this.wallet();
    const sum = Math.max(1, w.available + w.processing + w.reserved + w.pending + w.paid);
    return {
      availPct: Math.round((w.available * 100) / sum),
      procPct: Math.round((w.processing * 100) / sum),
      resPct: Math.round((w.reserved * 100) / sum),
      pendPct: Math.round((w.pending * 100) / sum),
      paidPct: Math.round((w.paid * 100) / sum)
    };
  });

  readonly earningsMix = computed(() => {
    const w = this.wallet();
    const gross = Math.max(1, w.grossBooking);
    const ded = w.commission + w.vat + w.refunds;
    return {
      netPct: w.grossBooking > 0 ? Math.min(100, Math.round((w.netEarnings * 100) / gross)) : 0,
      commPct: w.grossBooking > 0 ? Math.min(100, Math.round((w.commission * 100) / gross)) : 0,
      otherDedPct: w.grossBooking > 0 ? Math.min(100, Math.round(((w.vat + w.refunds) * 100) / gross)) : 0,
      totalDeductions: ded
    };
  });

  readonly recentPlatformEntries = computed(() =>
    this.hostLedgerService.platformLedger().slice(0, 4)
  );

  // Live Platform Split Policy, Payout Schedule & Unified Wallet Transfer History
  readonly payoutPolicy = computed(() => this.hostLedgerService.hostDashboard()?.payoutPolicy || null);
  readonly payoutScheduleList = computed<HostPayoutScheduleItem[]>(() =>
    this.hostLedgerService.hostDashboard()?.payoutSchedule || []
  );
  readonly walletTransfers = computed<WalletTransferHistoryItem[]>(() =>
    this.hostLedgerService.hostDashboard()?.walletTransferHistory || []
  );

  readonly recentWalletTransfers = computed<WalletTransferHistoryItem[]>(() =>
    this.walletTransfers().slice(0, 5)
  );

  readonly filteredWalletTransfers = computed<WalletTransferHistoryItem[]>(() => {
    let list = this.walletTransfers();
    const cat = this.transferCategoryFilter();
    const kw = this.transferSearch().trim().toLowerCase();
    const dr = this.transferDateRange();
    if (cat !== 'ALL') {
      list = list.filter(item => item.category === cat);
    }
    list = list.filter(item => matchesDateRange(item.createdAt || item.completedAt, dr));
    if (kw) {
      list = list.filter(item =>
        `${item.code || ''} ${item.categoryLabel || ''} ${item.sourceLabel || ''} ${item.destinationLabel || ''} ${item.note || ''}`
          .toLowerCase()
          .includes(kw)
      );
    }
    return [...list].sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (!isNaN(tb) && !isNaN(ta) && tb !== ta) return tb - ta;
      const na = Number(String(a.id || '').replace(/\D+/g, '')) || 0;
      const nb = Number(String(b.id || '').replace(/\D+/g, '')) || 0;
      return nb - na;
    });
  });

  readonly filteredPayoutSchedule = computed<HostPayoutScheduleItem[]>(() => {
    const list = this.payoutScheduleList();
    const st = this.scheduleStatusFilter();
    const dr = this.scheduleDateRange();
    const filtered = (st === 'PAID'
      ? list.filter(i => i.scheduleStatus === 'PAID_CHECKIN' || i.scheduleStatus === 'PAID_NOSHOW_CANCEL')
      : (st === 'PENDING'
        ? list.filter(i => i.scheduleStatus !== 'PAID_CHECKIN' && i.scheduleStatus !== 'PAID_NOSHOW_CANCEL')
        : list)
    ).filter(i => matchesDateRange(i.checkInDate || i.paidAt, dr));
    return [...filtered].sort((a, b) => (Number(b.bookingId) || 0) - (Number(a.bookingId) || 0));
  });

  readonly filteredAmountDue = computed<HostAmountDueItem[]>(() => {
    const dr = this.dueDateRange();
    return this.hostLedgerService.amountDueList()
      .filter(item => matchesDateRange(item.bookingDate, dr))
      .sort((a, b) => (Number(b.ledgerId) || 0) - (Number(a.ledgerId) || 0));
  });

  readonly filteredStatement = computed(() => {
    const dr = this.stmtDateRange();
    return this.hostLedgerService.platformLedger()
      .filter(st => matchesDateRange(st.createdAt, dr))
      .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  readonly filteredSubInvoices = computed(() => {
    const dr = this.subInvoiceDateRange();
    const list = this.hostLedgerService.hostDashboard()?.subscriptionInvoices || [];
    return [...list]
      .filter((inv: any) => matchesDateRange(inv.paidAt || inv.createdAt || inv.billingPeriod, dr))
      .sort((a: any, b: any) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  openPayoutScheduleTab(): void {
    this.activeTab.set('SETTLEMENTS_PAYOUTS');
    this.settlementSubView.set('SCHEDULE');
  }

  openTransferHistoryTab(cat: 'ALL' | 'PLATFORM_TO_WALLET' | 'WALLET_TO_BANK' | 'PLATFORM_FEE_PAYMENT' = 'ALL'): void {
    this.activeTab.set('SETTLEMENTS_PAYOUTS');
    this.settlementSubView.set('TRANSFERS');
    this.transferCategoryFilter.set(cat);
    this.settlePageIndex.set(0);
  }

  unpaidDueCount = computed(() =>
    this.hostLedgerService.amountDueList().filter(i => i.status !== 'SETTLED').length
  );

  totalHostAmountDue = computed(() =>
    this.hostLedgerService.amountDueList()
      .filter(i => i.status !== 'SETTLED')
      .reduce((sum, item) => sum + (item.totalAmountDue || 0), 0)
  );

  payAmount = computed(() => {
    const single = this.payingSingleItem();
    return single ? single.totalAmountDue : this.totalHostAmountDue();
  });

  // Cashbook filtering
  filteredCashbook(): LedgerTransaction[] {
    let list = this.transactions || [];
    const type = this.cashbookTypeFilter();
    const q = this.cashbookSearch().trim().toLowerCase();
    const dr = this.cashbookDateRange();
    if (type !== 'ALL') list = list.filter(t => t.type === type);
    list = list.filter(t => matchesDateRange(t.date, dr));
    if (q) {
      list = list.filter(t =>
        (t.category || '').toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (t.paymentMethod || '').toLowerCase().includes(q) ||
        (t.date || '').toLowerCase().includes(q)
      );
    }
    return [...list].sort((a, b) => {
      const da = a.date ? new Date(a.date).getTime() : 0;
      const db = b.date ? new Date(b.date).getTime() : 0;
      if (!isNaN(db) && !isNaN(da) && db !== da) return db - da;
      return (Number(b.id) || 0) - (Number(a.id) || 0);
    });
  }

  filteredIncomeSum(): number {
    return this.filteredCashbook().filter(t => t.type === 'INCOME').reduce((s, t) => s + (t.amount || 0), 0);
  }

  filteredExpenseSum(): number {
    return this.filteredCashbook().filter(t => t.type === 'EXPENSE').reduce((s, t) => s + (t.amount || 0), 0);
  }

  paginatedTransactions(): LedgerTransaction[] {
    return slicePage(this.filteredCashbook(), this.ledgerPageIndex(), this.ledgerPageSize());
  }

  paginatedHostSettlements() {
    const sorted = [...this.hostLedgerService.hostSettlements()].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
    return slicePage(sorted, this.settlePageIndex(), this.settlePageSize());
  }

  paginatedWalletTransfers(): WalletTransferHistoryItem[] {
    return slicePage(this.filteredWalletTransfers(), this.settlePageIndex(), this.settlePageSize());
  }

  paginatedPayoutSchedule(): HostPayoutScheduleItem[] {
    return slicePage(this.filteredPayoutSchedule(), this.schedulePageIndex(), this.schedulePageSize());
  }

  paginatedAmountDue(): HostAmountDueItem[] {
    return slicePage(this.filteredAmountDue(), this.duePageIndex(), this.duePageSize());
  }

  paginatedStatement() {
    return slicePage(this.filteredStatement(), this.stmtPageIndex(), this.stmtPageSize());
  }

  // ===== BANK ACCOUNT & TAX PROFILE & SUBSCRIPTION ACTIONS =====
  openLinkBankModal(bank: VietnamBankOption): void {
    this.linkingBank.set(bank);
    const isSameBank = this.activeLinkedBankMeta()?.code === bank.code;
    this.linkDraft = {
      bankAccount: isSameBank ? (this.bankForm.bankAccount || '') : '',
      bankOwner: this.bankForm.bankOwner || '',
      branchName: ''
    };
    this.bankLinkConfirmed.set(true);
  }

  normalizeOwnerInput(val: string): void {
    const clean = (val || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toUpperCase();
    this.linkDraft.bankOwner = clean;
  }

  confirmLinkBankAccount(): void {
    const bank = this.linkingBank();
    if (!bank) return;
    const acc = (this.linkDraft.bankAccount || '').replace(/\s+/g, '').trim();
    const owner = (this.linkDraft.bankOwner || '').trim().toUpperCase();
    if (acc.length < 6) {
      this.toast.warning('Vui lòng nhập Số tài khoản ngân hàng hợp lệ (tối thiểu 6 ký tự).');
      return;
    }
    if (owner.length < 2) {
      this.toast.warning('Vui lòng nhập Tên chủ tài khoản (viết HOA không dấu).');
      return;
    }
    if (!this.bankLinkConfirmed()) {
      this.toast.warning('Vui lòng tích xác nhận thông tin tài khoản thụ hưởng chính xác.');
      return;
    }

    const formattedBankName = `${bank.shortName} (${bank.code})`;
    this.savingBank.set(true);
    this.hostLedgerService.saveBankAccount(this.currentHostId, {
      hostName: this.currentHostName || this.hostLedgerService.hostDashboard()?.hostName,
      bankName: formattedBankName,
      bankAccount: acc,
      bankOwner: owner
    }).subscribe({
      next: () => {
        this.bankForm.bankName = formattedBankName;
        this.bankForm.bankAccount = acc;
        this.bankForm.bankOwner = owner;
        this.savingBank.set(false);
        this.linkingBank.set(null);
        this.toast.success(`Đã liên kết thành công tài khoản ${formattedBankName} · ${acc}. Bạn có thể rút tiền 24/7 ngay lập tức!`);
      },
      error: () => {
        this.savingBank.set(false);
        this.toast.error('Không thể liên kết tài khoản ngân hàng. Vui lòng thử lại.');
      }
    });
  }

  formatGroupedAccount(acc?: string | null): string {
    const clean = (acc || '').replace(/\s+/g, '');
    if (!clean) return '—';
    return clean.replace(/(.{4})/g, '$1 ').trim();
  }

  saveBankAccount(): void {
    if (!this.bankForm.bankName.trim() || !this.bankForm.bankAccount.trim()) {
      this.toast.warning('Vui lòng nhập đầy đủ Tên ngân hàng và Số tài khoản.');
      return;
    }
    this.savingBank.set(true);
    this.hostLedgerService.saveBankAccount(this.currentHostId, {
      hostName: this.currentHostName || this.hostLedgerService.hostDashboard()?.hostName,
      bankName: this.bankForm.bankName,
      bankAccount: this.bankForm.bankAccount,
      bankOwner: this.bankForm.bankOwner
    }).subscribe({
      next: () => {
        this.savingBank.set(false);
        this.toast.success('Đã lưu tài khoản ngân hàng nhận tiền.');
      },
      error: () => {
        this.savingBank.set(false);
        this.toast.error('Không thể lưu thông tin tài khoản ngân hàng.');
      }
    });
  }

  saveTaxProfile(): void {
    if (!this.taxForm.legalName.trim() || !this.taxForm.taxCode.trim()) {
      this.toast.warning('Vui lòng nhập Tên pháp nhân và Mã số thuế (MST).');
      return;
    }
    this.savingTax.set(true);
    this.hostLedgerService.saveBankAccount(this.currentHostId, {
      hostName: this.currentHostName || this.hostLedgerService.hostDashboard()?.hostName,
      legalName: this.taxForm.legalName,
      entityType: this.taxForm.entityType,
      taxCode: this.taxForm.taxCode,
      taxAddress: this.taxForm.taxAddress,
      invoiceEmail: this.taxForm.invoiceEmail
    }).subscribe({
      next: () => {
        this.savingTax.set(false);
        this.toast.success('Đã cập nhật Hồ sơ thuế & Pháp nhân xuất hóa đơn.');
      },
      error: () => {
        this.savingTax.set(false);
        this.toast.error('Không thể lưu hồ sơ thuế.');
      }
    });
  }

  switchSubscriptionPlan(planCode: string, planName: string): void {
    if (!confirm(`Xác nhận đăng ký / chuyển đổi sang gói "${planName}" và phát hành hóa đơn kỳ 30 ngày?`)) return;
    this.changingPlan.set(planCode);
    this.hostLedgerService.saveBankAccount(this.currentHostId, {
      hostName: this.currentHostName || this.hostLedgerService.hostDashboard()?.hostName,
      subscribePlanCode: planCode
    }).subscribe({
      next: () => {
        this.changingPlan.set(null);
        this.toast.success(`Đã kích hoạt / gia hạn gói ${planName} thành công! Hóa đơn mới đã được cập nhật.`);
      },
      error: () => {
        this.changingPlan.set(null);
        this.toast.error('Không thể chuyển đổi gói thuê bao.');
      }
    });
  }

  toggleSubscriptionAutoRenew(currentState: boolean): void {
    const nextState = !currentState;
    this.togglingAutoRenew.set(true);
    this.hostLedgerService.saveBankAccount(this.currentHostId, {
      hostName: this.currentHostName || this.hostLedgerService.hostDashboard()?.hostName,
      autoRenewSubscription: nextState
    }).subscribe({
      next: () => {
        this.togglingAutoRenew.set(false);
        this.toast.success(
          nextState
            ? 'Đã BẬT tự động gia hạn hàng tháng — Auto-Job sẽ tự trừ tiền từ Ví điện tử khi đến kỳ.'
            : 'Đã TẮT tự động gia hạn — khi hết hạn bạn sẽ chủ động gia hạn thủ công.'
        );
      },
      error: () => {
        this.togglingAutoRenew.set(false);
        this.toast.error('Không thể cập nhật trạng thái tự động gia hạn.');
      }
    });
  }

  // Payout Withdrawal
  openWithdrawModal(): void {
    this.syncFormsFromDashboard();
    this.withdrawAmount.set(this.availablePayout());
    this.withdrawNote.set('');
    this.showWithdrawModal.set(true);
  }

  submitWithdrawRequest(): void {
    const amt = this.withdrawAmount();
    if (!amt || amt <= 0) {
      this.toast.warning('Số tiền rút phải lớn hơn 0.');
      return;
    }
    if (amt > this.availablePayout()) {
      this.toast.warning('Số tiền rút không được vượt quá số dư khả dụng (Available) hiện tại.');
      return;
    }
    if (!this.bankForm.bankAccount.trim()) {
      this.toast.warning('Vui lòng cấu hình tài khoản ngân hàng nhận tiền trước.');
      return;
    }

    this.submittingWithdraw.set(true);
    this.hostLedgerService.requestPayoutWithdrawal({
      hostId: this.currentHostId,
      hostName: this.currentHostName || this.hostLedgerService.hostDashboard()?.hostName,
      payoutAmount: amt,
      bankName: this.bankForm.bankName,
      bankAccount: this.bankForm.bankAccount,
      bankOwner: this.bankForm.bankOwner,
      note: this.withdrawNote() || 'Đối tác gửi yêu cầu rút tiền Payout'
    }).subscribe({
      next: res => {
        this.submittingWithdraw.set(false);
        this.showWithdrawModal.set(false);
        this.toast.success(
          `Rút tiền thành công ${amt.toLocaleString('vi-VN')}đ từ Ví về ${this.bankForm.bankName} (Mã ${res.settlementCode}) — tiền đã được giải ngân tức thì!`
        );
      },
      error: err => {
        this.submittingWithdraw.set(false);
        this.toast.error(err?.error?.message || 'Gửi yêu cầu rút tiền thất bại.');
      }
    });
  }

  // Commission Payment
  openPayModal(item?: HostAmountDueItem): void {
    this.payingSingleItem.set(item || null);
    this.payMethod.set('VIETQR');
    this.payNote.set('');
    this.showPayModal.set(true);
  }

  confirmPayment(): void {
    const amt = this.payAmount();
    if (!amt || amt <= 0) return;
    const single = this.payingSingleItem();
    this.submittingPayment.set(true);

    this.hostLedgerService.payCommissionToPlatform({
      hostId: this.currentHostId,
      hostName: this.currentHostName || this.hostLedgerService.hostDashboard()?.hostName,
      bookingIds: single ? [single.bookingId] : undefined,
      amount: amt,
      paymentMethod: this.payMethod(),
      transactionNote: this.payNote() || `Thanh toán hoa hồng tiền mặt qua ${this.payMethod()}`
    }).subscribe({
      next: () => {
        this.submittingPayment.set(false);
        this.showPayModal.set(false);
        this.toast.success(`Đã tất toán ${amt.toLocaleString('vi-VN')}đ hoa hồng cho Sàn!`);
      },
      error: err => {
        this.submittingPayment.set(false);
        this.toast.error(err?.error?.message || 'Thanh toán hoa hồng thất bại.');
      }
    });
  }

  runHostEstimate(): void {
    this.hostLedgerService.estimateCommission({
      roomAmount: this.estRoomPrice() || 0,
      discountAmount: this.estDiscount() || 0,
      hostId: this.currentHostId
    }).subscribe({
      next: res => this.estResult.set(res),
      error: () => {}
    });
  }

  // Labels & CSV Exports
  getLedgerTypeLabel(type?: string): string {
    const map: Record<string, string> = {
      BOOKING_PAYMENT: 'Thanh toán đặt phòng',
      COMMISSION: 'Hoa hồng sàn',
      HOST_PAYABLE: 'Công nợ tiền mặt',
      WALLET_CREDIT: 'Sàn chi trả vào Ví điện tử',
      HOST_SETTLEMENT: 'Nộp hoa hồng',
      HOST_PAYOUT: 'Rút Ví → Ngân hàng',
      REFUND: 'Hoàn tiền',
      ADJUSTMENT: 'Điều chỉnh'
    };
    return (type && map[type]) || type || '—';
  }

  getStatusLabel(st?: string): string {
    const map: Record<string, string> = {
      SETTLED: 'Hoàn tất', PAID: 'Đã thanh toán', PENDING: 'Chờ duyệt',
      PROCESSING: 'Đang xử lý', ON_HOLD: 'Tạm giữ (Hold)', OVERDUE: 'Quá hạn',
      REJECTED: 'Từ chối', ACTIVE: 'Đang hoạt động', TRIAL: 'Dùng thử',
      PAST_DUE: 'Quá hạn phí', GRACE_PERIOD: 'Ân hạn', SUSPENDED: 'Tạm ngưng',
      VERIFIED: 'Đã xác minh', PENDING_VERIFY: 'Chờ xác minh',
      PAID_CHECKIN: 'Đã trả ví (100%)',
      PAID_NOSHOW_CANCEL: 'Đã bồi hoàn ví',
      READY_TODAY: 'Chờ trả 18:00 hôm nay',
      PENDING_CHECKIN: 'Chờ khách nhận phòng',
      SCHEDULED_UPCOMING: 'Chờ ngày check-in'
    };
    return (st && map[st]) || st || '—';
  }

  getTransferStatusLabel(item: WalletTransferHistoryItem): string {
    const st = (item.status || '').toUpperCase();
    if (st === 'SETTLED' || st === 'PAID') {
      if (item.category === 'PLATFORM_TO_WALLET') return 'Đã cộng vào Ví';
      if (item.category === 'WALLET_TO_BANK') return 'Đã về Ngân hàng';
      return 'Đã tất toán';
    }
    return this.getStatusLabel(st);
  }

  getBookingStatusLabel(st?: string): string {
    const map: Record<string, string> = {
      CONFIRMED: 'Đã xác nhận',
      CHECKED_IN: 'Đã nhận phòng',
      CHECKED_OUT: 'Đã trả phòng',
      CANCELLED: 'Khách đã hủy',
      NO_SHOW: 'Không đến (No-show)'
    };
    return (st && map[st.toUpperCase()]) || st || '—';
  }

  openTransferReceipt(tx: WalletTransferHistoryItem): void {
    this.selectedTransferReceipt.set(tx);
  }

  closeTransferReceipt(): void {
    this.selectedTransferReceipt.set(null);
  }

  printTransferReceipt(): void {
    window.print();
  }

  copyTransferCode(code?: string): void {
    if (!code) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).then(
        () => this.toast.success(`Đã sao chép mã giao dịch: ${code}`),
        () => this.toast.info(`Mã giao dịch: ${code}`)
      );
    } else {
      this.toast.info(`Mã giao dịch: ${code}`);
    }
  }

  exportTransferHistoryCsv(): void {
    const rows = this.filteredWalletTransfers();
    const header = ['Ma GD', 'Chieu', 'Phan Loai', 'Nguon', 'Dich', 'Gia Tri Gross', 'Khau Tru', 'So Tien', 'So Du Truoc GD', 'So Du Sau GD', 'Trang Thai', 'Thoi Gian', 'Ghi Chu'];
    const lines = [
      header.join(','),
      ...rows.map(r => [
        r.code || r.id,
        r.direction,
        `"${(r.categoryLabel || '').replace(/"/g, '""')}"`,
        `"${(r.sourceLabel || '').replace(/"/g, '""')}"`,
        `"${(r.destinationLabel || '').replace(/"/g, '""')}"`,
        r.grossAmount || 0,
        r.deductionAmount || 0,
        r.direction === 'IN' ? r.amount : -r.amount,
        r.balanceBefore ?? '',
        r.balanceAfter ?? '',
        `"${this.getTransferStatusLabel(r)}"`,
        r.createdAt || '',
        `"${(r.note || '').replace(/"/g, '""')}"`
      ].join(','))
    ];
    this.downloadCsv(lines.join('\n'), `lich-su-vi-doi-tac-${this.currentHostId}-${new Date().toISOString().slice(0, 10)}.csv`);
  }

  getEntityTypeLabel(t?: string): string {
    const map: Record<string, string> = {
      COMPANY: 'Doanh nghiệp (Công ty)',
      HOUSEHOLD: 'Hộ kinh doanh',
      INDIVIDUAL: 'Cá nhân cho thuê'
    };
    return (t && map[t]) || t || 'Doanh nghiệp';
  }

  exportCashbookCsv(): void {
    const rows = this.filteredCashbook();
    const header = ['Ngay GD', 'Phan Loai', 'Hang Muc', 'Noi Dung', 'Phuong Thuc', 'So Tien'];
    const lines = [
      header.join(','),
      ...rows.map(t => [
        t.date, t.type, `"${(t.category || '').replace(/"/g, '""')}"`,
        `"${(t.description || '').replace(/"/g, '""')}"`, t.paymentMethod,
        t.type === 'INCOME' ? t.amount : -t.amount
      ].join(','))
    ];
    this.downloadCsv(lines.join('\n'), `so-quy-noi-bo-${new Date().toISOString().slice(0, 10)}.csv`);
  }

  exportStatementCsv(): void {
    const rows = this.hostLedgerService.platformLedger();
    const header = ['Ma GD', 'Loai', 'Booking', 'Chieu', 'So Tien', 'VAT', 'Thuc Nhan', 'Trang Thai', 'Mo Ta', 'Ngay'];
    const lines = [
      header.join(','),
      ...rows.map(r => [
        r.transactionId, r.transactionType, r.bookingId || '', r.direction,
        r.amount, r.taxAmount, r.netAmount, r.status,
        `"${(r.description || '').replace(/"/g, '""')}"`, r.createdAt
      ].join(','))
    ];
    this.downloadCsv(lines.join('\n'), `sao-ke-doi-tac-${this.currentHostId}-${new Date().toISOString().slice(0, 10)}.csv`);
  }

  private downloadCsv(content: string, filename: string): void {
    const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
