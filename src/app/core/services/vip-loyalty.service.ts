import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, switchMap, tap, catchError } from 'rxjs';
import { environment } from '../../../environments/environment';

export type VipTierCode = 'MEMBER' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND';

export interface VipTierSpec {
  code: VipTierCode;
  name: string;
  level: number;
  minPoints: number;
  minSpentVnd: number;
  minTrips: number;
  autoDiscountPercent: number;
  maxDiscountPerBookingVnd?: number;
  monthlyVipDiscountLimit?: number; // 0 = none, >0 = cap/month, -1 = unlimited
  colorHex: string;
  badgeClass: string;
  icon: string;
  perks: string[];
}

export interface VipPassSpec {
  passCode: string;
  name: string;
  targetTier: VipTierCode;
  durationMonths: number;
  priceVnd: number;
  bonusPoints: number;
  tagline: string;
  benefits?: string[];
}

export interface VipPassPaymentInfo {
  bankId: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  amount: number;
  transferContent: string;
  qrUrl: string;
}

export interface VipPassOrder {
  id: number;
  orderCode: string;
  userId: number;
  username: string;
  fullName?: string;
  passCode: string;
  passName: string;
  targetTier: VipTierCode;
  durationMonths: number;
  priceVnd: number;
  bonusPoints: number;
  status: 'PENDING_PAYMENT' | 'WAITING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | string;
  paymentMethod?: string;
  transferReference?: string;
  adminNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt?: string;
  paymentInfo?: VipPassPaymentInfo;
}

export interface VipRewardPackSpec {
  packCode: string;
  title: string;
  pointsCost: number;
  discountPercent: number;
  maxDiscountVnd: number;
  minBookingVnd: number;
}

export interface VipPointTx {
  id: number;
  txType: string;
  pointsDelta: number;
  balanceAfter: number;
  tierAfter: string;
  referenceCode?: string;
  description: string;
  createdAt: string;
}

export interface VipProfile {
  userId: number;
  username: string;
  fullName: string;
  vipTier: VipTierCode;
  tierName: string;
  level: number;
  isVip: boolean;
  autoDiscountPercent: number;
  maxDiscountPerBookingVnd?: number;
  monthlyVipDiscountLimit?: number;
  globalMaxDiscountPercent?: number;
  badgeClass: string;
  icon: string;
  colorHex: string;
  perks: string[];
  vipPoints: number;
  lifetimePoints?: number;
  vipTotalSpent: number;
  vipCompletedTrips: number;
  vipExpiresAt?: string | null;
  organicTier?: VipTierCode;
  nextTier?: VipTierSpec | null;
  pointsToNextTier: number;
  spendToNextTier: number;
  tripsToNextTier?: number;
  tripProgressPercent?: number;
  spendProgressPercent?: number;
  progressPercent: number;
  tiers: VipTierSpec[];
  passes: VipPassSpec[];
  rewardPacks: VipRewardPackSpec[];
  passOrders?: VipPassOrder[];
  history: VipPointTx[];
}

@Injectable({ providedIn: 'root' })
export class VipLoyaltyService {
  private readonly http = inject(HttpClient);
  private readonly usersVipBase = environment.apiUrl + '/users/vip';
  private readonly stayApiBase = environment.apiUrl + '/stay-manager';

  profile = signal<VipProfile | null>(null);
  loading = signal<boolean>(false);
  monthlyVipUsedCount = signal<number>(0);

  vipTier = computed<VipTierCode>(() => this.profile()?.vipTier || 'MEMBER');
  isVip = computed<boolean>(() => Boolean(this.profile()?.isVip));
  autoDiscountPercent = computed<number>(() => this.profile()?.autoDiscountPercent || 0);
  maxDiscountPerBookingVnd = computed<number>(() => this.profile()?.maxDiscountPerBookingVnd || 0);
  monthlyVipDiscountLimit = computed<number>(() => this.profile()?.monthlyVipDiscountLimit ?? 0);
  globalMaxDiscountPercent = computed<number>(() => this.profile()?.globalMaxDiscountPercent || 30);
  vipPoints = computed<number>(() => this.profile()?.vipPoints || 0);

  hasRemainingMonthlyVipQuota = computed<boolean>(() => {
    const pct = this.autoDiscountPercent();
    if (!pct || pct <= 0) return false;
    const limit = this.monthlyVipDiscountLimit();
    if (limit < 0) return true; // Unlimited (DIAMOND)
    if (limit === 0) return false;
    return this.monthlyVipUsedCount() < limit;
  });

  loadMonthlyVipUsage(): Observable<{ usedCount: number; yearMonth?: string }> {
    return this.http.get<{ usedCount: number; yearMonth?: string }>(`${this.stayApiBase}/bookings/vip-monthly-usage`).pipe(
      tap(res => {
        this.monthlyVipUsedCount.set(Number(res?.usedCount || 0));
      }),
      catchError(() => of({ usedCount: 0 }))
    );
  }

  loadMyProfile(): Observable<VipProfile | null> {
    this.loading.set(true);
    return this.http.get<VipProfile>(`${this.usersVipBase}/me`).pipe(
      tap(p => {
        if (p) this.profile.set(p);
        this.loading.set(false);
      }),
      catchError(() => {
        this.loading.set(false);
        return of(null);
      })
    );
  }

  /**
   * Server-verified sync: backend directly queries CHECKED_OUT bookings in product-management-service.
   */
  syncFromBookings(): Observable<any> {
    return this.http.post<any>(`${this.usersVipBase}/sync-bookings`, {}).pipe(
      tap(p => { if (p?.vipTier) this.profile.set(p); })
    );
  }

  /**
   * Creates a PENDING_PAYMENT VIP Pass order with VietQR details (NEVER free instant upgrade).
   */
  createVipPassOrder(passCode: string): Observable<{ order: VipPassOrder; profile: VipProfile; message: string }> {
    return this.http.post<{ order: VipPassOrder; profile: VipProfile; message: string }>(
      `${this.usersVipBase}/pass-orders`,
      { passCode }
    ).pipe(
      tap(res => { if (res?.profile) this.profile.set(res.profile); })
    );
  }

  confirmVipPassPayment(orderId: number, transferReference?: string): Observable<{ order: VipPassOrder; profile: VipProfile; message: string }> {
    return this.http.post<{ order: VipPassOrder; profile: VipProfile; message: string }>(
      `${this.usersVipBase}/pass-orders/${orderId}/confirm-payment`,
      { transferReference: transferReference || '' }
    ).pipe(
      tap(res => { if (res?.profile) this.profile.set(res.profile); })
    );
  }

  cancelVipPassOrder(orderId: number): Observable<{ order: VipPassOrder; profile: VipProfile; message: string }> {
    return this.http.post<{ order: VipPassOrder; profile: VipProfile; message: string }>(
      `${this.usersVipBase}/pass-orders/${orderId}/cancel`,
      {}
    ).pipe(
      tap(res => { if (res?.profile) this.profile.set(res.profile); })
    );
  }

  /**
   * 1. Deducts real VIP points in user-management-service
   * 2. Persists a real 1-time personal VIP voucher in product-management-service so it works at checkout!
   */
  redeemPointsForVoucher(packCode: string): Observable<any> {
    return this.http.post<any>(`${this.usersVipBase}/redeem-points`, { packCode }).pipe(
      switchMap(res => {
        if (res?.profile) this.profile.set(res.profile);
        const pack = res?.rewardPack;
        if (!res?.voucherCode || !pack) return of(res);
        return this.http.post<any>(`${this.stayApiBase}/vouchers/vip-redeem`, {
          code: res.voucherCode,
          discountPercent: pack.discountPercent,
          maxDiscount: pack.maxDiscountVnd,
          minBookingValue: pack.minBookingVnd,
          username: this.profile()?.username || 'VIP'
        }).pipe(
          catchError(() => of(null)),
          switchMap(() => of(res))
        );
      })
    );
  }

  loadExclusiveVipVouchers(): Observable<any[]> {
    return this.http.get<any[]>(`${this.stayApiBase}/vouchers/public?featureType=VIP_LOYALTY`).pipe(
      catchError(() => of([]))
    );
  }

  adminUpdateUserVip(
    userId: number,
    payload: { vipTier: VipTierCode; addPoints?: number; setPoints?: number; extendMonths?: number; note?: string }
  ): Observable<any> {
    return this.http.put<any>(`${this.usersVipBase}/admin/${userId}`, payload);
  }

  getAdminVipOverview(): Observable<any> {
    return this.http.get<any>(`${this.usersVipBase}/admin/overview`).pipe(catchError(() => of(null)));
  }

  getAdminVipConfig(): Observable<{
    globalMaxDiscountPercent: number;
    tiers: VipTierSpec[];
    passes: VipPassSpec[];
    updatedBy?: string;
    updatedAt?: string;
  }> {
    return this.http.get<any>(`${this.usersVipBase}/admin/config`);
  }

  updateAdminVipConfig(payload: {
    globalMaxDiscountPercent: number;
    tiers: Partial<VipTierSpec>[];
    passes: Partial<VipPassSpec>[];
  }): Observable<any> {
    return this.http.put<any>(`${this.usersVipBase}/admin/config`, payload);
  }

  resetAdminVipConfig(): Observable<any> {
    return this.http.post<any>(`${this.usersVipBase}/admin/config/reset`, {});
  }

  getAdminPassOrders(status = 'ALL'): Observable<{
    orders: VipPassOrder[];
    waitingApprovalCount: number;
    pendingPaymentCount: number;
    approvedCount: number;
    totalCount: number;
  }> {
    const q = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
    return this.http.get<any>(`${this.usersVipBase}/admin/pass-orders${q}`);
  }

  approvePassOrder(orderId: number, adminNote?: string): Observable<any> {
    return this.http.post<any>(`${this.usersVipBase}/admin/pass-orders/${orderId}/approve`, {
      adminNote: adminNote || ''
    });
  }

  rejectPassOrder(orderId: number, adminNote?: string): Observable<any> {
    return this.http.post<any>(`${this.usersVipBase}/admin/pass-orders/${orderId}/reject`, {
      adminNote: adminNote || ''
    });
  }

  getTierBadgeMeta(tier?: string): { label: string; color: string; icon: string } {
    switch ((tier || 'MEMBER').toUpperCase()) {
      case 'SILVER': return { label: 'VIP Bạc', color: '#94a3b8', icon: 'fa-award' };
      case 'GOLD': return { label: 'VIP Vàng', color: '#f59e0b', icon: 'fa-medal' };
      case 'PLATINUM': return { label: 'VIP Bạch Kim', color: '#38bdf8', icon: 'fa-gem' };
      case 'DIAMOND': return { label: 'VIP Kim Cương', color: '#a855f7', icon: 'fa-crown' };
      default: return { label: 'Thành viên', color: '#64748b', icon: 'fa-user' };
    }
  }
}
