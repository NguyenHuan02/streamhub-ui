import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { LedgerTransaction } from '../../../shared/models/dashboard.models';
import { environment } from '../../../../environments/environment';

export interface HostAmountDueItem {
  ledgerId?: number;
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

export interface PartnerTaxProfileDTO {
  legalName: string;
  entityType: 'COMPANY' | 'HOUSEHOLD' | 'INDIVIDUAL' | string;
  taxCode: string;
  taxAddress: string;
  invoiceEmail: string;
  verificationStatus: 'VERIFIED' | 'PENDING_VERIFY' | 'REJECTED' | string;
}

export interface PartnerSubscriptionDTO {
  id: number;
  subscriptionCode: string;
  planCode: string;
  planName: string;
  monthlyPrice: number;
  maxRooms?: number;
  maxStaff?: number;
  status: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  autoRenew: boolean;
}

export interface PartnerPlanOption {
  planCode: string;
  name: string;
  monthlyPrice: number;
  maxRooms?: number;
  maxStaff?: number;
  features?: string;
}

export interface PartnerSubInvoice {
  invoiceCode: string;
  planCode: string;
  billingPeriod: string;
  amount: number;
  taxAmount: number;
  totalAmount: number;
  status: string;
  paidAt?: string;
}

export interface PartnerJournalLine {
  id: number;
  journalEntryId: number;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  memo?: string;
}

export interface HostPayoutPolicyDTO {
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
}

export interface HostPayoutScheduleItem {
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
  scheduleStatus: 'PAID_CHECKIN' | 'PAID_NOSHOW_CANCEL' | 'READY_TODAY' | 'PENDING_CHECKIN' | 'SCHEDULED_UPCOMING' | string;
  scheduledPayoutAt: string;
  paidAt?: string | null;
  walletCode?: string;
}

export interface WalletTransferHistoryItem {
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

export interface HostFinanceDashboard {
  hostId: string;
  hostName: string;
  walletCode?: string;
  totalBookingValue: number;
  totalCommission: number;
  commissionVat: number;
  amountDue: number;
  paidAmount: number;
  pendingPayment: number;
  refundAmount: number;
  netEarnings: number;
  // 5 Wallet Categories (Partner Finance Architecture §5)
  pendingBalance?: number;
  availablePayoutBalance: number;
  pendingPayoutAmount: number;
  reservedBalance?: number;
  totalWithdrawnAmount: number;
  openingBalance: number;
  closingBalance: number;
  // Bank & Verification (§13)
  bankName?: string;
  bankAccount?: string;
  maskedBankAccount?: string;
  bankOwner?: string;
  bankVerificationStatus?: string;
  debtWarningSentAt?: string;
  debtLockDeadline?: string;
  debtLockStatus?: 'CLEAR' | 'WARNING_2D' | 'LOCKED' | string;
  // Tax Profile, Subscription & Partner Double-Entry Sub-Ledger
  taxProfile?: PartnerTaxProfileDTO;
  activeSubscription?: PartnerSubscriptionDTO | null;
  availablePlans?: PartnerPlanOption[];
  subscriptionInvoices?: PartnerSubInvoice[];
  partnerJournalLines?: PartnerJournalLine[];
  recentTransactions?: any[];
  payoutPolicy?: HostPayoutPolicyDTO;
  payoutSchedule?: HostPayoutScheduleItem[];
  walletTransferHistory?: WalletTransferHistoryItem[];
}

export interface HostSettlementItem {
  id: number;
  settlementCode: string;
  hostId: string;
  hostName: string;
  walletCode?: string;
  totalGmv: number;
  totalCommission: number;
  totalTax: number;
  amountDue: number;
  payoutAmount: number;
  paymentMethod: string;
  settlementType: string;
  status: string;
  bankName?: string;
  bankAccount?: string;
  bankOwner?: string;
  note?: string;
  rejectReason?: string;
  holdReason?: string;
  paidAt?: string;
  createdAt: string;
}

export interface HostPlatformLedgerEntry {
  id: number;
  transactionId: string;
  bookingId?: string;
  hostId?: string;
  transactionType: string;
  direction: 'CREDIT' | 'DEBIT';
  amount: number;
  taxAmount: number;
  netAmount: number;
  status: string;
  description?: string;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class HostLedgerService {
  private readonly http = inject(HttpClient);
  private readonly stayApiBaseUrl = environment.apiUrl + '/stay-manager';
  private readonly financeApiBaseUrl = environment.apiUrl + '/finance';

  transactions = signal<LedgerTransaction[]>([]);
  hostDashboard = signal<HostFinanceDashboard | null>(null);
  amountDueList = signal<HostAmountDueItem[]>([]);
  hostSettlements = signal<HostSettlementItem[]>([]);
  platformLedger = signal<HostPlatformLedgerEntry[]>([]);
  loadingFinance = signal<boolean>(false);

  private buildQuery(params: Record<string, string | undefined | null>): string {
    const parts: string[] = [];
    for (const [k, v] of Object.entries(params)) {
      if (v != null && String(v).trim() !== '' && v !== 'ALL') {
        parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v).trim())}`);
      }
    }
    return parts.length ? '?' + parts.join('&') : '';
  }

  loadTransactions(propertyId: number, range?: { dateFrom?: string; dateTo?: string }): void {
    const qs = this.buildQuery({
      propertyId: String(propertyId),
      dateFrom: range?.dateFrom,
      dateTo: range?.dateTo
    });
    this.http.get<LedgerTransaction[]>(`${this.stayApiBaseUrl}/transactions${qs}`).subscribe({
      next: res => { if (res) this.transactions.set(res); },
      error: () => {}
    });
  }

  loadHostDashboard(hostId: string, opts?: {
    transferDateFrom?: string;
    transferDateTo?: string;
    scheduleDateFrom?: string;
    scheduleDateTo?: string;
    invDateFrom?: string;
    invDateTo?: string;
  }): void {
    if (!hostId) return;
    const qs = this.buildQuery({
      transferDateFrom: opts?.transferDateFrom,
      transferDateTo: opts?.transferDateTo,
      scheduleDateFrom: opts?.scheduleDateFrom,
      scheduleDateTo: opts?.scheduleDateTo,
      invDateFrom: opts?.invDateFrom,
      invDateTo: opts?.invDateTo
    });
    this.http.get<HostFinanceDashboard>(`${this.financeApiBaseUrl}/host/${encodeURIComponent(hostId)}/dashboard${qs}`).subscribe({
      next: res => { if (res) this.hostDashboard.set(res); },
      error: () => {}
    });
  }

  loadHostAmountDue(hostId: string, range?: { dateFrom?: string; dateTo?: string }): void {
    if (!hostId) return;
    const qs = this.buildQuery({ dateFrom: range?.dateFrom, dateTo: range?.dateTo });
    this.http.get<HostAmountDueItem[]>(`${this.financeApiBaseUrl}/host/${encodeURIComponent(hostId)}/amount-due${qs}`).subscribe({
      next: res => { if (res) this.amountDueList.set(res); },
      error: () => {}
    });
  }

  loadPlatformLedger(hostId: string, range?: { dateFrom?: string; dateTo?: string }): void {
    if (!hostId) return;
    const qs = this.buildQuery({
      hostId,
      dateFrom: range?.dateFrom,
      dateTo: range?.dateTo
    });
    this.http.get<HostPlatformLedgerEntry[]>(`${this.financeApiBaseUrl}/ledger${qs}`).subscribe({
      next: res => {
        if (res) this.platformLedger.set(res);
        this.loadingFinance.set(false);
      },
      error: () => this.loadingFinance.set(false)
    });
  }

  loadHostFinance(hostId: string): void {
    if (!hostId) return;
    this.loadingFinance.set(true);

    this.loadHostDashboard(hostId);
    this.loadHostAmountDue(hostId);

    this.http.get<HostSettlementItem[]>(`${this.financeApiBaseUrl}/settlements?hostId=${encodeURIComponent(hostId)}`).subscribe({
      next: res => { if (res) this.hostSettlements.set(res); },
      error: () => {}
    });

    this.loadPlatformLedger(hostId);
  }

  createTransaction(payload: any) {
    return this.http.post<LedgerTransaction>(`${this.stayApiBaseUrl}/transactions`, payload);
  }

  saveBankAccount(hostId: string, payload: {
    hostName?: string;
    bankName?: string;
    bankAccount?: string;
    bankOwner?: string;
    legalName?: string;
    entityType?: string;
    taxCode?: string;
    taxAddress?: string;
    invoiceEmail?: string;
    subscribePlanCode?: string;
    autoRenewSubscription?: boolean;
  }): Observable<any> {
    return this.http.put(`${this.financeApiBaseUrl}/host/${encodeURIComponent(hostId)}/bank-account`, payload).pipe(
      tap(() => this.loadHostFinance(hostId))
    );
  }

  requestPayoutWithdrawal(payload: {
    hostId: string;
    hostName?: string;
    payoutAmount: number;
    bankName: string;
    bankAccount: string;
    bankOwner: string;
    note?: string;
  }): Observable<HostSettlementItem> {
    return this.http.post<HostSettlementItem>(`${this.financeApiBaseUrl}/settlements`, {
      ...payload,
      settlementType: 'PLATFORM_PAYOUT',
      paymentMethod: 'BANK_TRANSFER'
    }).pipe(
      tap(() => this.loadHostFinance(payload.hostId))
    );
  }

  payCommissionToPlatform(payload: {
    hostId: string;
    hostName?: string;
    bookingIds?: string[];
    amount: number;
    paymentMethod: string;
    transactionNote?: string;
  }): Observable<any> {
    return this.http.post(`${this.financeApiBaseUrl}/host/pay-commission`, payload).pipe(
      tap(() => this.loadHostFinance(payload.hostId))
    );
  }

  estimateCommission(payload: { roomAmount: number; discountAmount?: number; hostId?: string }): Observable<any> {
    return this.http.post(`${this.financeApiBaseUrl}/calculate-commission`, payload);
  }
}
