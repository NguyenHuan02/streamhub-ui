import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface CommissionRule {
  id?: number;
  name: string;
  hostId?: string;
  hotelId?: string;
  commissionType: 'PERCENTAGE' | 'FIXED' | 'TIERED';
  ratePercent: number;
  fixedFee?: number;
  minAmount?: number;
  maxAmount?: number;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface TaxRule {
  id?: number;
  taxType: string;
  ratePercent: number;
  isInclusive: boolean;
  applicableService: string;
  entityType?: 'ALL' | 'COMPANY' | 'HOUSEHOLD' | 'INDIVIDUAL' | string;
  withholdingRequired?: boolean;
  country?: string;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface FeeTaxConfigItem {
  id?: number;
  itemCode: string;
  itemName: string;
  itemGroup: 'REVENUE' | 'COST_FEE' | string;
  accountCode?: string;
  payerType: 'CUSTOMER' | 'HOST' | 'PLATFORM' | 'SHARED' | string;
  commissionEnabled: boolean;
  commissionRatePercent: number;
  fixedFeeAmount: number;
  taxEnabled: boolean;
  taxType: 'VAT' | 'NONE' | 'CIT' | 'PIT' | 'WHT' | 'CUSTOM' | string;
  taxRatePercent: number;
  taxInclusive: boolean;
  entityType: 'ALL' | 'COMPANY' | 'HOUSEHOLD' | 'INDIVIDUAL' | string;
  withholdingRequired: boolean;
  isSystemCore?: boolean;
  status: 'ACTIVE' | 'INACTIVE' | string;
  description?: string;
}

export interface FeeTaxSimulationResult {
  itemCode: string;
  itemName: string;
  itemGroup: string;
  payerType: string;
  accountCode?: string;
  eligibleBaseAmount: number;
  commissionEnabled: boolean;
  commissionRatePercent: number;
  fixedFeeAmount: number;
  feeAmount: number;
  taxEnabled: boolean;
  taxType: string;
  taxRatePercent: number;
  taxInclusive: boolean;
  taxableBase: number;
  taxAmount: number;
  totalCharge: number;
  netRemaining: number;
  taxOnFee: boolean;
}

export interface HostReceivable {
  ledgerId: number;
  transactionId?: string;
  bookingId: string;
  hostId: string;
  hostName: string;
  hotelName: string;
  paymentMethod: string;
  bookingAmount: number;
  commissionRate: number;
  commissionAmount: number;
  vatRate: number;
  vatAmount: number;
  totalAmountDue: number;
  status: string;
  daysOverdue: number;
  bookingDate: string;
  dueDate: string;
  description?: string;
}

export interface HostAccountBalanceItem {
  id: number;
  hostId: string;
  hostName: string;
  walletCode?: string;
  openingBalance: number;
  totalGmv: number;
  commissionDue: number;
  taxDue: number;
  paymentReceived: number;
  refundAdjustment: number;
  netBalance: number;
  availablePayoutBalance: number;
  bankName?: string;
  bankAccount?: string;
  bankOwner?: string;
  debtWarningSentAt?: string;
  debtLockDeadline?: string;
  debtLockStatus?: 'CLEAR' | 'WARNING_2D' | 'LOCKED' | string;
  currency: string;
  updatedAt: string;
}

export interface SettlementEntity {
  id: number;
  settlementCode: string;
  hostId: string;
  hostName: string;
  walletCode?: string;
  periodStart: string;
  periodEnd: string;
  totalGmv: number;
  totalCommission: number;
  totalTax: number;
  amountDue: number;
  payoutAmount: number;
  paymentMethod: string;
  settlementType: 'PLATFORM_PAYOUT' | 'HOST_PAYABLE_COMMISSION' | string;
  status: 'PENDING' | 'AWAITING_SENIOR_APPROVAL' | 'PROCESSING' | 'SETTLED' | 'OVERDUE' | 'REJECTED' | 'ON_HOLD' | string;
  dueDate?: string;
  paidAt?: string;
  note?: string;
  bankName?: string;
  bankAccount?: string;
  bankOwner?: string;
  rejectReason?: string;
  holdReason?: string;
  requiresSeniorApproval?: boolean;
  submittedBy?: string;
  submittedAt?: string;
  seniorApprovedBy?: string;
  seniorApprovedAt?: string;
  approvalNote?: string;
  createdAt: string;
}

export interface FinancialLedgerEntry {
  id: number;
  transactionId: string;
  bookingId?: string;
  hostId?: string;
  userId?: string;
  transactionType: string;
  direction: 'DEBIT' | 'CREDIT';
  currency: string;
  amount: number;
  taxAmount: number;
  netAmount: number;
  status: string;
  referenceType?: string;
  referenceId?: string;
  description?: string;
  createdAt: string;
}

export interface ReconciliationRecord {
  id: number;
  reconciliationCode: string;
  period: string;
  expectedAmount: number;
  receivedAmount: number;
  difference: number;
  status: 'MATCHED' | 'MISMATCH' | 'UNDER_REVIEW' | 'RESOLVED';
  matchedCount: number;
  mismatchedCount: number;
  reconciledBy: string;
  reconciledAt: string;
  notes: string;
}

export interface CommissionCalculationResult {
  hostId?: string;
  hotelId?: string;
  roomAmount: number;
  discountAmount?: number;
  eligibleBaseAmount?: number;
  commissionRatePercent?: number;
  commissionAmount?: number;
  taxRatePercent?: number;
  taxAmount?: number;
  totalHostOwesOrSettlement?: number;
}

export interface JournalLineItem {
  id: number;
  journalEntryId: number;
  accountCode: string;
  accountName: string;
  hostId?: string;
  debit: number;
  credit: number;
  currency: string;
  memo?: string;
}

export interface JournalEntryItem {
  id: number;
  journalCode: string;
  referenceType: string;
  referenceId: string;
  postingType: string;
  description: string;
  status: 'POSTED' | 'REVERSED' | string;
  reversedByJournalId?: number;
  totalDebit: number;
  totalCredit: number;
  balanced: boolean;
  currency: string;
  postingDate: string;
  createdBy: string;
  createdAt: string;
  lines: JournalLineItem[];
}

export interface TrialBalanceRow {
  accountCode: string;
  accountName: string;
  accountType: 'ASSET' | 'LIABILITY' | 'REVENUE' | 'EXPENSE' | string;
  normalBalance: 'DEBIT' | 'CREDIT' | string;
  description?: string;
  totalDebit: number;
  totalCredit: number;
  balance: number;
}

export interface AccountingStatementsDTO {
  trialBalance: TrialBalanceRow[];
  grandDebit: number;
  grandCredit: number;
  isBalanced: boolean;
  totalJournals: number;
  postedJournals: number;
  reversedJournals: number;
  profitAndLoss: {
    revenues: TrialBalanceRow[];
    expenses: TrialBalanceRow[];
    totalRevenue: number;
    totalExpense: number;
    netProfit: number;
  };
  balanceSheet: {
    assets: TrialBalanceRow[];
    liabilities: TrialBalanceRow[];
    totalAssets: number;
    totalLiabilities: number;
    retainedEarnings: number;
    liabilitiesPlusEquity: number;
    equationBalanced: boolean;
  };
}

export interface PaymentCaptureItem {
  id: number;
  transactionId: string;
  idempotencyKey: string;
  accountId: string;
  gateway: string;
  gatewayReference?: string;
  amount: number;
  refundedAmount: number;
  refundableRemaining: number;
  currency: string;
  status: string;
  createdAt: string;
}

export interface RefundRecordItem {
  id: number;
  refundCode: string;
  paymentId: number;
  paymentTransactionId: string;
  bookingId?: string;
  hostId?: string;
  amount: number;
  currency: string;
  refundType: 'FULL' | 'PARTIAL' | string;
  reason?: string;
  status: string;
  idempotencyKey: string;
  journalEntryId?: number;
  createdBy?: string;
  createdAt: string;
  completedAt?: string;
}

export interface SubscriptionPlanItem {
  id?: number;
  planCode: string;
  name: string;
  monthlyPrice: number;
  currency?: string;
  maxRooms?: number;
  maxStaff?: number;
  features?: string;
  status: 'ACTIVE' | 'INACTIVE' | string;
}

export interface HotelSubscriptionItem {
  id: number;
  subscriptionCode: string;
  hostId: string;
  hostName: string;
  planCode: string;
  planName: string;
  monthlyPrice: number;
  maxRooms?: number;
  maxStaff?: number;
  roomsUsed?: number;
  currency: string;
  status: 'TRIAL' | 'ACTIVE' | 'RENEWAL_DUE' | 'PAST_DUE' | 'GRACE_PERIOD' | 'SUSPENDED' | 'CANCELLED' | string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  autoRenew: boolean;
}

export interface SubscriptionInvoiceItem {
  id: number;
  invoiceCode: string;
  subscriptionId: number;
  hostId: string;
  hostName: string;
  planCode: string;
  amount: number;
  taxAmount: number;
  totalAmount: number;
  status: string;
  billingPeriod: string;
  journalEntryId?: number;
  paidAt?: string;
  createdAt: string;
}

export interface NoShowSplitItem {
  bookingId: number;
  bookingCode: string;
  hostId: string;
  hostName: string;
  walletCode: string;
  propertyName: string;
  roomNumber: string;
  checkInDate: string;
  bookingStatus: string;
  isOverdueNoShowCandidate: boolean;
  payoutStatus: 'SETTLED' | 'PENDING_SPLIT' | 'OVERDUE_UNMARKED';
  collectedOnline: number;
  vatAmount: number;
  commissionAmount: number;
  netAfterTaxAndComm: number;
  hostSharePercent: number;
  hostShareAmount: number;
  platformSharePercent: number;
  platformShareAmount: number;
  paidAt?: string | null;
}

export interface NoShowSplitsResponse {
  policy: {
    autoPayoutEnabled: boolean;
    hostPayoutTime: string;
    hostSharePercent: number;
    platformSharePercent: number;
    commissionRate: number;
    vatRate: number;
  };
  summary: {
    totalCases: number;
    settledCount: number;
    pendingCount: number;
    overdueUncheckedInCount: number;
    totalCollectedOnline: number;
    totalVatDeducted: number;
    totalCommissionDeducted: number;
    totalNetSplittable: number;
    totalHostShare: number;
    totalPlatformShare: number;
    settledHostShare: number;
    settledPlatformShare: number;
    pendingHostShare: number;
    pendingPlatformShare: number;
  };
  items: NoShowSplitItem[];
}

export interface AdminHostWalletTransferItem {
  id: string;
  code: string;
  direction: 'IN' | 'OUT';
  category: 'PLATFORM_TO_WALLET' | 'WALLET_TO_BANK' | 'PLATFORM_FEE_PAYMENT' | string;
  categoryLabel: string;
  sourceLabel: string;
  destinationLabel: string;
  paymentMethod?: string;
  walletCode?: string;
  grossAmount: number;
  deductionAmount: number;
  amount: number;
  balanceBefore?: number;
  balanceAfter?: number;
  affectsBalance?: boolean;
  currency?: string;
  status: string;
  note?: string;
  holdReason?: string;
  rejectReason?: string;
  createdAt?: string | null;
  completedAt?: string | null;
}

export interface PlatformBankStatementAccount {
  accountCode: string;
  accountName: string;
  bankName: string;
  currency: string;
  currentBalance: number;
  totalCreditIn: number;
  totalDebitOut: number;
  totalInternalAllocated: number;
  periodCreditIn: number;
  periodDebitOut: number;
  periodInternalAllocated: number;
  periodNetChange: number;
  platformOwnedRevenue: number;
  hostEscrowLiability: number;
  hostPendingReceivable: number;
  vatTaxReserve: number;
  totalTransactionsCount: number;
  filteredTransactionsCount: number;
}

export interface PlatformBankStatementTx {
  id: string;
  code: string;
  referenceCode?: string;
  hostId?: string;
  direction: 'IN' | 'OUT' | 'INTERNAL';
  category: string;
  categoryLabel: string;
  counterpartyName?: string;
  sourceLabel: string;
  destinationLabel: string;
  paymentMethod?: string;
  amount: number;
  grossAmount: number;
  deductionAmount: number;
  balanceBefore: number;
  balanceAfter: number;
  affectsBalance: boolean;
  currency: string;
  status: string;
  note?: string;
  createdAt?: string | null;
  completedAt?: string | null;
}

export interface PlatformBankStatementDTO {
  account: PlatformBankStatementAccount;
  transactions: PlatformBankStatementTx[];
}

export interface AdminHostPayoutScheduleItem {
  bookingId: string;
  propertyName?: string;
  roomNumber?: string;
  bookingStatus: string;
  checkInDate: string;
  checkOutDate: string;
  totalAmount: number;
  collectedOnline: number;
  commissionRate: number;
  commissionAmount: number;
  vatRate: number;
  vatAmount: number;
  netAfterTaxAndComm: number;
  payoutRatioPercent: number;
  payoutAmount: number;
  scheduleStatus: string;
  scheduledPayoutAt: string;
  paidAt?: string | null;
  walletCode?: string;
}

export interface AdminHostWalletDetailDTO {
  hostId: string;
  hostName: string;
  walletCode?: string;
  totalBookingValue: number;
  totalCommission: number;
  commissionVat: number;
  amountDue: number;
  paidAmount: number;
  refundAmount: number;
  netEarnings: number;
  pendingBalance?: number;
  availablePayoutBalance: number;
  pendingPayoutAmount: number;
  reservedBalance?: number;
  totalWithdrawnAmount: number;
  bankName?: string;
  bankAccount?: string;
  maskedBankAccount?: string;
  bankOwner?: string;
  bankVerificationStatus?: string;
  debtLockStatus?: string;
  debtLockDeadline?: string;
  payoutPolicy?: {
    hostPayoutTime: string;
    autoPayoutEnabled: boolean;
    defaultCommissionRate: number;
    vatTaxRate: number;
    checkInHostPayoutPercent: number;
    noShowCancelHostPayoutPercent: number;
    nextScheduledRunLabel: string;
    walletCode: string;
    pendingPayoutTotal: number;
    paidToWalletTotal: number;
    pendingPayoutCount: number;
    paidPayoutCount: number;
    totalInFromPlatform: number;
    totalOutToBank: number;
    totalFeePaid: number;
    processingOutAmount: number;
  };
  payoutSchedule?: AdminHostPayoutScheduleItem[];
  walletTransferHistory?: AdminHostWalletTransferItem[];
}

@Injectable({ providedIn: 'root' })
export class AdminFinanceService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiUrl + '/finance';

  dashboard = signal<any>(null);
  executiveOverview = signal<any>(null);
  hostBalances = signal<HostAccountBalanceItem[]>([]);
  hostReceivables = signal<HostReceivable[]>([]);
  commissionRules = signal<CommissionRule[]>([]);
  taxRules = signal<TaxRule[]>([]);
  feeTaxConfigs = signal<FeeTaxConfigItem[]>([]);
  ledgerEntries = signal<FinancialLedgerEntry[]>([]);
  reconciliations = signal<ReconciliationRecord[]>([]);
  settlements = signal<SettlementEntity[]>([]);
  accountingJournals = signal<JournalEntryItem[]>([]);
  accountingStatements = signal<AccountingStatementsDTO | null>(null);
  paymentsList = signal<PaymentCaptureItem[]>([]);
  refundsList = signal<RefundRecordItem[]>([]);
  paymentsMeta = signal<{ totalCaptured: number; totalRefunded: number; paymentSuccessRate: number; refundRate: number }>({
    totalCaptured: 0, totalRefunded: 0, paymentSuccessRate: 100, refundRate: 0
  });
  subscriptionPlans = signal<SubscriptionPlanItem[]>([]);
  hotelSubscriptions = signal<HotelSubscriptionItem[]>([]);
  subscriptionInvoices = signal<SubscriptionInvoiceItem[]>([]);
  subscriptionMeta = signal<{ mrr: number; arr: number; activeCount: number; freeCount: number; trialCount: number; pastDueCount: number; suspendedCount: number; totalHosts: number }>({
    mrr: 0, arr: 0, activeCount: 0, freeCount: 0, trialCount: 0, pastDueCount: 0, suspendedCount: 0, totalHosts: 0
  });
  payoutPolicy = signal<{
    autoPayoutEnabled: boolean;
    hostPayoutTime: string;
    noShowCancelHostPayoutPercent: number;
    seniorApprovalThreshold: number;
    requireSeniorApprovalForBankPayout: boolean;
  }>({
    autoPayoutEnabled: true,
    hostPayoutTime: '18:00',
    noShowCancelHostPayoutPercent: 40,
    seniorApprovalThreshold: 5000000,
    requireSeniorApprovalForBankPayout: true
  });
  noShowSplits = signal<NoShowSplitsResponse | null>(null);
  selectedHostWalletDetail = signal<AdminHostWalletDetailDTO | null>(null);
  loadingHostWalletDetail = signal<boolean>(false);
  platformBankStatement = signal<PlatformBankStatementDTO | null>(null);
  loadingBankStatement = signal<boolean>(false);
  loading = signal<boolean>(false);

  loadAll(): void {
    this.loading.set(true);
    this.loadDashboard();
    this.loadExecutiveOverview();
    this.loadHostBalances();
    this.loadHostReceivables();
    this.loadCommissionRules();
    this.loadTaxRules();
    this.loadFeeTaxConfigs();
    this.loadLedger();
    this.loadReconciliations();
    this.loadSettlements();
    this.loadAccountingJournals();
    this.loadAccountingStatements();
    this.loadPaymentsAndRefunds();
    this.loadSubscriptions();
    this.loadPayoutPolicy();
    this.loadNoShowSplits();
    this.loadPlatformBankStatement();
    setTimeout(() => this.loading.set(false), 450);
  }

  loadPlatformBankStatement(opts?: {
    dateFrom?: string;
    dateTo?: string;
    direction?: string;
    category?: string;
  }): void {
    this.loadingBankStatement.set(true);
    const qs = this.buildQuery({
      dateFrom: opts?.dateFrom,
      dateTo: opts?.dateTo,
      direction: opts?.direction && opts.direction !== 'ALL' ? opts.direction : undefined,
      category: opts?.category && opts.category !== 'ALL' ? opts.category : undefined
    });
    this.http.get<PlatformBankStatementDTO>(`${this.apiBaseUrl}/admin/bank-statement${qs}`).subscribe({
      next: res => {
        if (res) this.platformBankStatement.set(res);
        this.loadingBankStatement.set(false);
      },
      error: () => this.loadingBankStatement.set(false)
    });
  }

  loadDashboard(): void {
    this.http.get<any>(`${this.apiBaseUrl}/admin/dashboard`).subscribe({
      next: res => { if (res) this.dashboard.set(res); },
      error: () => {}
    });
  }

  loadExecutiveOverview(): void {
    this.http.get<any>(`${this.apiBaseUrl}/admin/overview`).subscribe({
      next: res => { if (res) this.executiveOverview.set(res); },
      error: () => {}
    });
  }

  private buildQuery(params: Record<string, string | undefined | null>): string {
    const parts: string[] = [];
    for (const [k, v] of Object.entries(params)) {
      if (v != null && String(v).trim() !== '' && v !== 'ALL') {
        parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v).trim())}`);
      }
    }
    return parts.length ? '?' + parts.join('&') : '';
  }

  loadAccountingJournals(range?: { dateFrom?: string; dateTo?: string }): void {
    const qs = this.buildQuery({ dateFrom: range?.dateFrom, dateTo: range?.dateTo });
    this.http.get<JournalEntryItem[]>(`${this.apiBaseUrl}/admin/accounting/journals${qs}`).subscribe({
      next: res => {
        if (Array.isArray(res)) {
          this.accountingJournals.set([...res].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0)));
        }
      },
      error: () => {}
    });
  }

  loadAccountingStatements(): void {
    this.http.get<AccountingStatementsDTO>(`${this.apiBaseUrl}/admin/accounting/statements`).subscribe({
      next: res => { if (res) this.accountingStatements.set(res); },
      error: () => {}
    });
  }

  reverseJournal(id: number, reason: string): Observable<any> {
    return this.http.post<any>(`${this.apiBaseUrl}/admin/accounting/journals/${id}/reverse`, { reason }).pipe(
      tap(() => {
        this.loadAccountingJournals();
        this.loadAccountingStatements();
        this.loadExecutiveOverview();
      })
    );
  }

  loadPaymentsAndRefunds(opts?: {
    paymentDateFrom?: string;
    paymentDateTo?: string;
    refundDateFrom?: string;
    refundDateTo?: string;
  }): void {
    const qs = this.buildQuery({
      paymentDateFrom: opts?.paymentDateFrom,
      paymentDateTo: opts?.paymentDateTo,
      refundDateFrom: opts?.refundDateFrom,
      refundDateTo: opts?.refundDateTo
    });
    this.http.get<any>(`${this.apiBaseUrl}/admin/payments-refunds${qs}`).subscribe({
      next: res => {
        if (res) {
          this.paymentsList.set(
            Array.isArray(res.payments) ? [...res.payments].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0)) : []
          );
          this.refundsList.set(
            Array.isArray(res.refunds) ? [...res.refunds].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0)) : []
          );
          this.paymentsMeta.set({
            totalCaptured: Number(res.totalCaptured || 0),
            totalRefunded: Number(res.totalRefunded || 0),
            paymentSuccessRate: Number(res.paymentSuccessRate || 100),
            refundRate: Number(res.refundRate || 0)
          });
        }
      },
      error: () => {}
    });
  }

  createPaymentRefund(paymentId: number, payload: { amount: number; reason: string; idempotencyKey?: string }): Observable<RefundRecordItem> {
    return this.http.post<RefundRecordItem>(`${this.apiBaseUrl}/admin/payments/${paymentId}/refund`, payload).pipe(
      tap(() => this.loadAll())
    );
  }

  loadSubscriptions(opts?: {
    subDateFrom?: string;
    subDateTo?: string;
    invDateFrom?: string;
    invDateTo?: string;
  }): void {
    const qs = this.buildQuery({
      subDateFrom: opts?.subDateFrom,
      subDateTo: opts?.subDateTo,
      invDateFrom: opts?.invDateFrom,
      invDateTo: opts?.invDateTo
    });
    this.http.get<any>(`${this.apiBaseUrl}/admin/subscriptions${qs}`).subscribe({
      next: res => {
        if (res) {
          this.subscriptionPlans.set(Array.isArray(res.plans) ? res.plans : []);
          this.hotelSubscriptions.set(
            Array.isArray(res.subscriptions) ? [...res.subscriptions].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0)) : []
          );
          this.subscriptionInvoices.set(
            Array.isArray(res.invoices) ? [...res.invoices].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0)) : []
          );
          this.subscriptionMeta.set({
            mrr: Number(res.mrr || 0),
            arr: Number(res.arr || 0),
            activeCount: Number(res.activeCount || 0),
            freeCount: Number(res.freeCount || 0),
            trialCount: Number(res.trialCount || 0),
            pastDueCount: Number(res.pastDueCount || 0),
            suspendedCount: Number(res.suspendedCount || 0),
            totalHosts: Number(res.totalHosts || (Array.isArray(res.subscriptions) ? res.subscriptions.length : 0))
          });
        }
      },
      error: () => {}
    });
  }

  saveSubscriptionPlan(plan: SubscriptionPlanItem): Observable<SubscriptionPlanItem> {
    return this.http.post<SubscriptionPlanItem>(`${this.apiBaseUrl}/admin/subscriptions/plans`, plan).pipe(
      tap(() => this.loadSubscriptions())
    );
  }

  createHotelSubscription(payload: { hostId: string; hostName: string; planCode: string; status: string }): Observable<HotelSubscriptionItem> {
    return this.http.post<HotelSubscriptionItem>(`${this.apiBaseUrl}/admin/subscriptions`, payload).pipe(
      tap(() => this.loadAll())
    );
  }

  updateSubscriptionAction(id: number, payload: { status?: string; planCode?: string; autoRenew?: boolean }): Observable<HotelSubscriptionItem> {
    return this.http.post<HotelSubscriptionItem>(`${this.apiBaseUrl}/admin/subscriptions/${id}/action`, payload).pipe(
      tap(() => this.loadAll())
    );
  }

  runSubscriptionAutoRenewJob(): Observable<{
    scannedCount: number;
    affectedCount: number;
    autoRenewedCount: number;
    insufficientWalletCount: number;
    manualDueCount: number;
    totalCharged: number;
    message: string;
  }> {
    return this.http.post<any>(`${this.apiBaseUrl}/admin/subscriptions/run-auto-renew`, {}).pipe(
      tap(() => this.loadAll())
    );
  }

  syncHostsWithSubscriptions(): Observable<{ syncedNewHosts: number; updatedSubscriptions: number; totalHosts: number }> {
    return this.http.post<{ syncedNewHosts: number; updatedSubscriptions: number; totalHosts: number }>(
      `${this.apiBaseUrl}/admin/subscriptions/sync-hosts`, {}
    ).pipe(
      tap(() => {
        this.loadSubscriptions();
        this.loadHostBalances();
        this.loadExecutiveOverview();
      })
    );
  }

  runDailySettlementBatch(): Observable<any> {
    return this.http.post<any>(`${this.apiBaseUrl}/admin/settlements/run-daily`, {}).pipe(
      tap(() => this.loadAll())
    );
  }

  holdSettlement(id: number, reason: string): Observable<SettlementEntity> {
    return this.http.post<SettlementEntity>(`${this.apiBaseUrl}/admin/settlements/${id}/hold`, { reason }).pipe(
      tap(() => this.loadAll())
    );
  }

  releaseSettlementHold(id: number): Observable<SettlementEntity> {
    return this.http.post<SettlementEntity>(`${this.apiBaseUrl}/admin/settlements/${id}/release`, {}).pipe(
      tap(() => this.loadAll())
    );
  }

  creditHostWallet(hostId: string, payload: { amount: number; note?: string }): Observable<SettlementEntity> {
    return this.http.post<SettlementEntity>(`${this.apiBaseUrl}/admin/wallets/${encodeURIComponent(hostId)}/credit`, payload).pipe(
      tap(() => this.loadAll())
    );
  }

  runMonthlyDebtCollection(payload?: { enforceExpiredLocksOnly?: boolean; forceLockOverdueNow?: boolean }): Observable<{
    autoCollectedCount: number;
    autoCollectedAmount: number;
    warnedCount: number;
    lockedCount: number;
    details: any[];
  }> {
    return this.http.post<any>(`${this.apiBaseUrl}/admin/debt-collection/run-monthly`, payload || {}).pipe(
      tap(() => this.loadAll())
    );
  }

  loadPayoutPolicy(): void {
    this.http.get<any>(`${this.apiBaseUrl}/platform-settings`).subscribe({
      next: res => {
        if (res) {
          this.payoutPolicy.set({
            autoPayoutEnabled: res.autoPayoutEnabled !== false,
            hostPayoutTime: res.hostPayoutTime || '18:00',
            noShowCancelHostPayoutPercent: Number(res.noShowCancelHostPayoutPercent ?? 40),
            seniorApprovalThreshold: Number(res.seniorApprovalThreshold ?? 5000000),
            requireSeniorApprovalForBankPayout: res.requireSeniorApprovalForBankPayout !== false
          });
        }
      },
      error: () => {}
    });
  }

  updatePayoutSplitPolicy(payload: {
    autoPayoutEnabled: boolean;
    hostPayoutTime: string;
    noShowCancelHostPayoutPercent: number;
    seniorApprovalThreshold?: number;
    requireSeniorApprovalForBankPayout?: boolean;
  }): Observable<any> {
    return this.http.post<any>(`${this.apiBaseUrl}/platform-settings`, payload).pipe(
      tap(res => {
        if (res) {
          this.payoutPolicy.set({
            autoPayoutEnabled: res.autoPayoutEnabled !== false,
            hostPayoutTime: res.hostPayoutTime || payload.hostPayoutTime,
            noShowCancelHostPayoutPercent: Number(res.noShowCancelHostPayoutPercent ?? payload.noShowCancelHostPayoutPercent),
            seniorApprovalThreshold: Number(res.seniorApprovalThreshold ?? payload.seniorApprovalThreshold ?? 5000000),
            requireSeniorApprovalForBankPayout: res.requireSeniorApprovalForBankPayout !== false
          });
        }
        this.loadNoShowSplits();
        this.loadSettlements();
      })
    );
  }

  loadNoShowSplits(range?: { dateFrom?: string; dateTo?: string }): void {
    const qs = this.buildQuery({ dateFrom: range?.dateFrom, dateTo: range?.dateTo });
    this.http.get<NoShowSplitsResponse>(`${this.apiBaseUrl}/admin/noshow-splits${qs}`).subscribe({
      next: res => { if (res) this.noShowSplits.set(res); },
      error: () => {}
    });
  }

  settleNoShowBooking(bookingId: number): Observable<any> {
    return this.http.post<any>(`${this.apiBaseUrl}/admin/noshow-splits/${bookingId}/settle`, {}).pipe(
      tap(() => this.loadAll())
    );
  }

  runDailyCheckInPayoutJob(force = true): Observable<{
    scannedCount: number;
    affectedCount: number;
    checkInPaidCount: number;
    noShowCancelPaidCount: number;
    totalDisbursed: number;
    hostPayoutTime: string;
    noShowCancelHostPayoutPercent: number;
    message: string;
  }> {
    return this.http.post<any>(`${this.apiBaseUrl}/admin/payouts/run-checkin-job`, { force }).pipe(
      tap(() => this.loadAll())
    );
  }

  loadHostBalances(): void {
    this.http.get<HostAccountBalanceItem[]>(`${this.apiBaseUrl}/host-balances`).subscribe({
      next: res => { if (res) this.hostBalances.set(res); },
      error: () => {}
    });
  }

  loadHostWalletDetail(hostId: string, opts?: {
    transferDateFrom?: string;
    transferDateTo?: string;
    scheduleDateFrom?: string;
    scheduleDateTo?: string;
  }): void {
    if (!hostId) return;
    this.loadingHostWalletDetail.set(true);
    const qs = this.buildQuery({
      transferDateFrom: opts?.transferDateFrom,
      transferDateTo: opts?.transferDateTo,
      scheduleDateFrom: opts?.scheduleDateFrom,
      scheduleDateTo: opts?.scheduleDateTo
    });
    this.http.get<AdminHostWalletDetailDTO>(`${this.apiBaseUrl}/host/${encodeURIComponent(hostId)}/dashboard${qs}`).subscribe({
      next: res => {
        if (res) this.selectedHostWalletDetail.set(res);
        this.loadingHostWalletDetail.set(false);
      },
      error: () => this.loadingHostWalletDetail.set(false)
    });
  }

  loadHostReceivables(range?: { dateFrom?: string; dateTo?: string }): void {
    const qs = this.buildQuery({ dateFrom: range?.dateFrom, dateTo: range?.dateTo });
    this.http.get<HostReceivable[]>(`${this.apiBaseUrl}/admin/host-receivables${qs}`).subscribe({
      next: res => { if (res) this.hostReceivables.set(res); },
      error: () => {}
    });
  }

  markReceivablePaid(ledgerId: number): Observable<HostReceivable> {
    return this.http.post<HostReceivable>(`${this.apiBaseUrl}/admin/receivables/${ledgerId}/mark-paid`, {}).pipe(
      tap(() => this.loadAll())
    );
  }

  loadCommissionRules(): void {
    this.http.get<CommissionRule[]>(`${this.apiBaseUrl}/commission-rules`).subscribe({
      next: res => {
        if (res) this.commissionRules.set([...res].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0)));
      },
      error: () => {}
    });
  }

  saveCommissionRule(rule: CommissionRule): Observable<CommissionRule> {
    return this.http.post<CommissionRule>(`${this.apiBaseUrl}/commission-rules`, rule).pipe(
      tap(() => this.loadCommissionRules())
    );
  }

  deleteCommissionRule(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiBaseUrl}/commission-rules/${id}`).pipe(
      tap(() => this.loadCommissionRules())
    );
  }

  calculateCommission(payload: { roomAmount: number; discountAmount?: number; hostId?: string }): Observable<CommissionCalculationResult> {
    return this.http.post<CommissionCalculationResult>(`${this.apiBaseUrl}/calculate-commission`, payload);
  }

  loadTaxRules(): void {
    this.http.get<TaxRule[]>(`${this.apiBaseUrl}/tax-rules`).subscribe({
      next: res => {
        if (res) this.taxRules.set([...res].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0)));
      },
      error: () => {}
    });
  }

  saveTaxRule(rule: TaxRule): Observable<TaxRule> {
    return this.http.post<TaxRule>(`${this.apiBaseUrl}/tax-rules`, rule).pipe(
      tap(() => this.loadTaxRules())
    );
  }

  deleteTaxRule(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiBaseUrl}/tax-rules/${id}`).pipe(
      tap(() => this.loadTaxRules())
    );
  }

  loadFeeTaxConfigs(): void {
    this.http.get<FeeTaxConfigItem[]>(`${this.apiBaseUrl}/fee-tax-configs`).subscribe({
      next: res => { if (Array.isArray(res)) this.feeTaxConfigs.set(res); },
      error: () => {}
    });
  }

  saveFeeTaxConfig(cfg: FeeTaxConfigItem): Observable<FeeTaxConfigItem> {
    return this.http.post<FeeTaxConfigItem>(`${this.apiBaseUrl}/fee-tax-configs`, cfg).pipe(
      tap(() => {
        this.loadFeeTaxConfigs();
        this.loadCommissionRules();
        this.loadTaxRules();
        this.loadPayoutPolicy();
      })
    );
  }

  toggleFeeTaxConfigTax(id: number, taxEnabled: boolean, taxRatePercent?: number): Observable<FeeTaxConfigItem> {
    return this.http.put<FeeTaxConfigItem>(`${this.apiBaseUrl}/fee-tax-configs/${id}/toggle-tax`, {
      taxEnabled,
      taxRatePercent
    }).pipe(
      tap(() => {
        this.loadFeeTaxConfigs();
        this.loadTaxRules();
        this.loadPayoutPolicy();
      })
    );
  }

  deleteFeeTaxConfig(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiBaseUrl}/fee-tax-configs/${id}`).pipe(
      tap(() => this.loadFeeTaxConfigs())
    );
  }

  simulateFeeTaxConfig(payload: { itemCode: string; baseAmount: number; discountAmount?: number }): Observable<FeeTaxSimulationResult> {
    return this.http.post<FeeTaxSimulationResult>(`${this.apiBaseUrl}/fee-tax-configs/simulate`, payload);
  }

  loadLedger(hostId?: string, type?: string, range?: { dateFrom?: string; dateTo?: string }): void {
    const qs = this.buildQuery({
      hostId: hostId && hostId !== 'ALL' ? hostId : undefined,
      type: type && type !== 'ALL' ? type : undefined,
      dateFrom: range?.dateFrom,
      dateTo: range?.dateTo
    });
    this.http.get<FinancialLedgerEntry[]>(`${this.apiBaseUrl}/ledger${qs}`).subscribe({
      next: res => { if (res) this.ledgerEntries.set(res); },
      error: () => {}
    });
  }

  createManualLedgerEntry(payload: {
    hostId?: string;
    bookingId?: string;
    transactionType: string;
    direction: 'CREDIT' | 'DEBIT';
    amount: number;
    taxAmount?: number;
    description: string;
  }): Observable<FinancialLedgerEntry> {
    return this.http.post<FinancialLedgerEntry>(`${this.apiBaseUrl}/ledger/manual-entry`, payload).pipe(
      tap(() => this.loadAll())
    );
  }

  loadSettlements(range?: { dateFrom?: string; dateTo?: string }): void {
    const qs = this.buildQuery({ dateFrom: range?.dateFrom, dateTo: range?.dateTo });
    this.http.get<SettlementEntity[]>(`${this.apiBaseUrl}/settlements${qs}`).subscribe({
      next: res => {
        if (res) this.settlements.set([...res].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0)));
      },
      error: () => {}
    });
  }

  createSettlement(payload: any): Observable<SettlementEntity> {
    return this.http.post<SettlementEntity>(`${this.apiBaseUrl}/settlements`, payload).pipe(
      tap(() => this.loadAll())
    );
  }

  createSettlementSilent(payload: any): Observable<SettlementEntity> {
    return this.http.post<SettlementEntity>(`${this.apiBaseUrl}/settlements`, payload);
  }

  approveSettlement(id: number, note?: string): Observable<SettlementEntity> {
    return this.http.put<SettlementEntity>(`${this.apiBaseUrl}/settlements/${id}/approve`, note ? { note } : {}).pipe(
      tap(() => this.loadAll())
    );
  }

  seniorApproveSettlement(id: number, note?: string): Observable<SettlementEntity> {
    return this.http.put<SettlementEntity>(`${this.apiBaseUrl}/settlements/${id}/senior-approve`, note ? { note } : {}).pipe(
      tap(() => this.loadAll())
    );
  }

  rejectSettlement(id: number, reason: string): Observable<SettlementEntity> {
    return this.http.put<SettlementEntity>(`${this.apiBaseUrl}/settlements/${id}/reject`, { reason }).pipe(
      tap(() => this.loadAll())
    );
  }

  loadReconciliations(range?: { dateFrom?: string; dateTo?: string }): void {
    const qs = this.buildQuery({ dateFrom: range?.dateFrom, dateTo: range?.dateTo });
    this.http.get<ReconciliationRecord[]>(`${this.apiBaseUrl}/reconciliations${qs}`).subscribe({
      next: res => { if (res) this.reconciliations.set(res); },
      error: () => {}
    });
  }

  runReconciliation(payload?: { period?: string; reconciledBy?: string; notes?: string }): Observable<ReconciliationRecord> {
    return this.http.post<ReconciliationRecord>(`${this.apiBaseUrl}/reconciliations/run`, payload || {}).pipe(
      tap(() => {
        this.loadReconciliations();
        this.loadExecutiveOverview();
      })
    );
  }

  resolveReconciliation(id: number, payload?: { resolvedBy?: string; notes?: string }): Observable<ReconciliationRecord> {
    return this.http.put<ReconciliationRecord>(`${this.apiBaseUrl}/reconciliations/${id}/resolve`, payload || {}).pipe(
      tap(() => {
        this.loadReconciliations();
        this.loadExecutiveOverview();
      })
    );
  }
}
