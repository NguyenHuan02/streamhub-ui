import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../core/services/toast.service';

export interface HostPropertyReview {
  id: number;
  propertyId: number;
  hotelName: string;
  roomId?: number;
  listingId?: number;
  roomTypeId?: number;
  roomNumber?: string;
  roomTypeName?: string;
  bookingId?: number;
  checkInDate?: string;
  checkOutDate?: string;
  username?: string;
  userName: string;
  guestPhone?: string;
  guestEmail?: string;
  rating: number;
  comment: string;
  status: string;
  hostReply?: string;
  repliedBy?: string;
  repliedAt?: string;
  createdAt: string;
}

@Component({
  selector: 'app-host-reviews',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    .hr-card {
      background: rgba(15, 23, 42, 0.65);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 14px;
      padding: 1.15rem;
    }
    .hr-review-item {
      background: rgba(30, 41, 59, 0.48);
      border: 1px solid rgba(148, 163, 184, 0.2);
      border-radius: 14px;
      padding: 16px;
      transition: border-color 0.2s ease;
    }
    .hr-review-item:hover {
      border-color: rgba(99, 102, 241, 0.45);
    }
    .hr-avatar {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      background: linear-gradient(135deg, #4f46e5, #0ea5e9);
      color: #ffffff;
      font-weight: 800;
      font-size: 0.95rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .hr-room-strip {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      border-radius: 10px;
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(99, 102, 241, 0.24);
      margin-bottom: 10px;
      font-size: 0.78rem;
    }
    .hr-input {
      background: #0f172a;
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: #ffffff;
      border-radius: 10px;
      font-size: 0.82rem;
    }
    :host-context(.light-mode) .hr-card, :host-context(body.theme-light) .hr-card {
      background: #ffffff !important;
      border-color: #e2e8f0 !important;
    }
    :host-context(.light-mode) .hr-review-item, :host-context(body.theme-light) .hr-review-item {
      background: #f8fafc !important;
      border-color: #cbd5e1 !important;
    }
    :host-context(.light-mode) .hr-room-strip, :host-context(body.theme-light) .hr-room-strip {
      background: #eef2ff !important;
      border-color: #c7d2fe !important;
      color: #1e293b !important;
    }
    :host-context(.light-mode) .hr-input, :host-context(body.theme-light) .hr-input {
      background: #ffffff !important;
      border-color: #cbd5e1 !important;
      color: #0f172a !important;
    }
  `],
  template: `
    <div class="row g-3 mb-4">
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="hr-card">
          <div class="micro-text fw-bold text-uppercase text-secondary">Tổng Đánh Giá Cơ Sở</div>
          <div class="fs-3 fw-bold mt-1">{{ reviews().length }}</div>
          <div class="micro-text text-secondary">{{ propertyName || 'Cơ sở đang chọn' }}</div>
        </div>
      </div>
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="hr-card">
          <div class="micro-text fw-bold text-uppercase text-secondary">Điểm Trung Bình</div>
          <div class="fs-3 fw-bold mt-1 text-warning">{{ avgRating() }} <i class="fas fa-star fs-5"></i></div>
          <div class="micro-text text-secondary">Tính trên toàn bộ đánh giá</div>
        </div>
      </div>
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="hr-card">
          <div class="micro-text fw-bold text-uppercase text-secondary">Chưa Phản Hồi</div>
          <div class="fs-3 fw-bold mt-1" [class.text-warning]="unrepliedCount() > 0">{{ unrepliedCount() }}</div>
          <div class="micro-text text-secondary">Nên phản hồi trong 24h để tăng uy tín</div>
        </div>
      </div>
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="hr-card">
          <div class="micro-text fw-bold text-uppercase text-secondary">Đánh Giá 5 Sao</div>
          <div class="fs-3 fw-bold mt-1 text-success">{{ fiveStarCount() }}</div>
          <div class="micro-text text-secondary">Khách hàng rất hài lòng</div>
        </div>
      </div>
    </div>

    <div class="hr-card">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-3 border-bottom border-secondary border-opacity-25">
        <div>
          <h6 class="fw-bold mb-0"><i class="fas fa-star-half-stroke text-warning me-2"></i>Quản Lý Đánh Giá &amp; Phản Hồi Khách Lưu Trú</h6>
          <div class="micro-text text-secondary">Hiển thị rõ khách hàng nào đánh giá hạng phòng &amp; số phòng nào — phản hồi sẽ hiển thị công khai trên trang khách sạn.</div>
        </div>
        <div class="d-flex flex-wrap align-items-center gap-2">
          <input type="text" class="form-control form-control-sm hr-input" style="width: 210px;"
                 placeholder="Tìm khách, tên phòng, số phòng..."
                 [ngModel]="searchText()" (ngModelChange)="searchText.set($event)">
          <select class="form-select form-select-sm hr-input" style="width: 185px;"
                  [ngModel]="selectedRoomTypeFilter()" (ngModelChange)="selectedRoomTypeFilter.set($event)">
            <option value="ALL">Tất cả hạng phòng</option>
            <option *ngFor="let rt of distinctRoomTypes()" [value]="rt">{{ rt }}</option>
          </select>
          <select class="form-select form-select-sm hr-input" style="width: 155px;" [ngModel]="filterMode()" (ngModelChange)="filterMode.set($event)">
            <option value="ALL">Tất cả đánh giá</option>
            <option value="UNREPLIED">Chưa phản hồi</option>
            <option value="5">5 sao</option>
            <option value="LOW">Dưới 4 sao</option>
          </select>
          <button type="button" class="btn btn-outline-info btn-sm rounded-pill px-3 micro-text" (click)="loadReviews()">
            <i class="fas fa-arrows-rotate me-1" [class.fa-spin]="isLoading()"></i>Làm mới
          </button>
        </div>
      </div>

      <div *ngIf="filteredReviews().length === 0" class="text-center py-5 text-secondary small">
        <i class="fas fa-comments fs-2 opacity-50 d-block mb-2"></i>
        Chưa có đánh giá nào khớp bộ lọc cho cơ sở này.
      </div>

      <div class="d-flex flex-column gap-3" *ngIf="filteredReviews().length > 0">
        <div *ngFor="let rev of filteredReviews()" class="hr-review-item">
          <!-- Row 1: Guest Identity & Rating -->
          <div class="d-flex flex-wrap align-items-start justify-content-between gap-2 mb-2">
            <div class="d-flex align-items-center gap-2.5">
              <div class="hr-avatar">{{ getInitials(rev.userName) }}</div>
              <div>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <span class="fw-bold">{{ rev.userName }}</span>
                  <span *ngIf="rev.username" class="text-secondary micro-text font-monospace">&#64;{{ rev.username }}</span>
                  <span *ngIf="rev.bookingId" class="badge bg-success bg-opacity-20 text-success border border-success border-opacity-30 rounded-pill micro-text">
                    <i class="fas fa-badge-check me-1"></i>Đã xác thực lưu trú
                  </span>
                </div>
                <div class="d-flex align-items-center gap-2 flex-wrap micro-text text-secondary mt-0.5">
                  <span *ngIf="rev.guestPhone"><i class="fas fa-phone me-1"></i>{{ rev.guestPhone }}</span>
                  <span *ngIf="rev.guestEmail"><i class="fas fa-envelope me-1"></i>{{ rev.guestEmail }}</span>
                  <span><i class="fas fa-clock me-1"></i>Đánh giá lúc {{ rev.createdAt | date:'dd/MM/yyyy HH:mm' }}</span>
                </div>
              </div>
            </div>

            <div class="d-flex align-items-center gap-2">
              <span class="badge px-2.5 py-1 rounded-pill fw-bold"
                    [ngClass]="rev.rating >= 4 ? 'bg-warning bg-opacity-25 text-warning' : 'bg-danger bg-opacity-25 text-danger'">
                <i class="fas fa-star me-1"></i>{{ rev.rating }}.0 / 5
              </span>
              <span class="badge rounded-pill micro-text"
                    [ngClass]="rev.status === 'PUBLISHED' ? 'bg-success bg-opacity-20 text-success' : 'bg-secondary bg-opacity-25 text-secondary'">
                {{ rev.status }}
              </span>
            </div>
          </div>

          <!-- Row 2: Detailed Room / Room Type / Booking Attribution Strip -->
          <div class="hr-room-strip">
            <span class="fw-bold text-primary">
              <i class="fas fa-bed me-1"></i>Hạng phòng:
              <span class="ms-1">{{ rev.roomTypeName || 'Chưa gắn hạng phòng' }}</span>
            </span>
            <span *ngIf="rev.roomNumber" class="badge bg-primary text-white rounded-pill px-2.5">
              <i class="fas fa-door-open me-1"></i>Phòng {{ rev.roomNumber }}
            </span>
            <span *ngIf="rev.bookingId" class="badge bg-info bg-opacity-20 text-info border border-info border-opacity-30 rounded-pill px-2 font-monospace">
              Mã đơn #BK-{{ rev.bookingId }}
            </span>
            <span *ngIf="rev.checkInDate" class="text-secondary ms-auto">
              <i class="fas fa-calendar-days me-1 text-warning"></i>Lưu trú:
              <strong>{{ rev.checkInDate | date:'dd/MM/yyyy' }}</strong>
              <ng-container *ngIf="rev.checkOutDate"> → <strong>{{ rev.checkOutDate | date:'dd/MM/yyyy' }}</strong></ng-container>
            </span>
          </div>

          <!-- Row 3: Guest Comment -->
          <p class="small mb-2" style="line-height: 1.55;">"{{ rev.comment }}"</p>

          <!-- Row 4: Host Reply -->
          <div *ngIf="rev.hostReply && replyingId() !== rev.id" class="p-2.5 rounded-3 small mb-2"
               style="background: rgba(99, 102, 241, 0.12); border-left: 3px solid #6366f1;">
            <div class="d-flex align-items-center justify-content-between mb-1">
              <strong class="text-primary"><i class="fas fa-reply me-1"></i>Phản hồi của cơ sở ({{ rev.repliedBy || 'Host' }}):</strong>
              <span *ngIf="rev.repliedAt" class="micro-text text-secondary">{{ rev.repliedAt | date:'dd/MM/yyyy HH:mm' }}</span>
            </div>
            <div>{{ rev.hostReply }}</div>
          </div>

          <!-- Reply Editor -->
          <div *ngIf="replyingId() === rev.id" class="mt-2">
            <textarea rows="2" class="form-control hr-input mb-2" [(ngModel)]="replyDraft"
                      placeholder="Nhập lời cảm ơn hoặc giải đáp gửi tới khách {{ rev.userName }}..."></textarea>
            <div class="d-flex justify-content-end gap-2">
              <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3 micro-text" (click)="cancelReply()">Hủy</button>
              <button type="button" class="btn btn-primary btn-sm rounded-pill px-3 micro-text fw-bold"
                      [disabled]="isSavingReply()" (click)="submitReply(rev)">
                <i class="fas me-1" [ngClass]="isSavingReply() ? 'fa-spinner fa-spin' : 'fa-paper-plane'"></i>Gửi Phản Hồi
              </button>
            </div>
          </div>

          <div class="d-flex justify-content-end" *ngIf="replyingId() !== rev.id">
            <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3 micro-text" (click)="startReply(rev)">
              <i class="fas fa-reply me-1"></i>{{ rev.hostReply ? 'Sửa phản hồi' : 'Phản hồi khách' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class HostReviewsComponent implements OnChanges {
  @Input() propertyId: number | null = null;
  @Input() propertyName = '';
  @Output() unrepliedCountChange = new EventEmitter<number>();

  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);

  reviews = signal<HostPropertyReview[]>([]);
  isLoading = signal<boolean>(false);
  filterMode = signal<string>('ALL');
  selectedRoomTypeFilter = signal<string>('ALL');
  searchText = signal<string>('');
  replyingId = signal<number | null>(null);
  isSavingReply = signal<boolean>(false);
  replyDraft = '';

  avgRating = computed(() => {
    const list = this.reviews();
    if (list.length === 0) return '5.0';
    return (list.reduce((s, r) => s + (r.rating || 0), 0) / list.length).toFixed(1);
  });

  unrepliedCount = computed(() => this.reviews().filter(r => !r.hostReply || !r.hostReply.trim()).length);
  fiveStarCount = computed(() => this.reviews().filter(r => r.rating === 5).length);

  distinctRoomTypes = computed(() => {
    const set = new Set<string>();
    this.reviews().forEach(r => {
      if (r.roomTypeName && r.roomTypeName.trim()) set.add(r.roomTypeName.trim());
    });
    return Array.from(set).sort();
  });

  filteredReviews = computed(() => {
    const mode = this.filterMode();
    const rtFilter = this.selectedRoomTypeFilter();
    const q = this.searchText().trim().toLowerCase();

    return this.reviews().filter(r => {
      if (mode === 'UNREPLIED' && r.hostReply && r.hostReply.trim()) return false;
      if (mode === '5' && r.rating !== 5) return false;
      if (mode === 'LOW' && r.rating >= 4) return false;
      if (rtFilter !== 'ALL' && (r.roomTypeName || '').trim() !== rtFilter) return false;
      if (q) {
        const hay = `${r.userName || ''} ${r.username || ''} ${r.roomTypeName || ''} ${r.roomNumber || ''} ${r.comment || ''} ${r.bookingId || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['propertyId'] && this.propertyId) {
      this.selectedRoomTypeFilter.set('ALL');
      this.loadReviews();
    }
  }

  getInitials(name?: string): string {
    if (!name || !name.trim()) return 'KH';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  loadReviews(): void {
    if (!this.propertyId) return;
    this.isLoading.set(true);
    this.http.get<HostPropertyReview[]>(`${environment.apiUrl}/stay-manager/reviews/property/${this.propertyId}`).subscribe({
      next: rows => {
        this.reviews.set(rows || []);
        this.unrepliedCountChange.emit(this.unrepliedCount());
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  startReply(rev: HostPropertyReview): void {
    this.replyingId.set(rev.id);
    this.replyDraft = rev.hostReply || '';
  }

  cancelReply(): void {
    this.replyingId.set(null);
    this.replyDraft = '';
  }

  submitReply(rev: HostPropertyReview): void {
    const text = this.replyDraft.trim();
    if (!text) {
      this.toast.warning('Vui lòng nhập nội dung phản hồi.');
      return;
    }
    this.isSavingReply.set(true);
    this.http.put<HostPropertyReview>(`${environment.apiUrl}/stay-manager/reviews/${rev.id}/reply`, { hostReply: text }).subscribe({
      next: updated => {
        this.isSavingReply.set(false);
        this.reviews.update(list => list.map(item => item.id === rev.id ? {
          ...item,
          hostReply: updated.hostReply,
          repliedBy: updated.repliedBy,
          repliedAt: updated.repliedAt
        } : item));
        this.replyingId.set(null);
        this.replyDraft = '';
        this.unrepliedCountChange.emit(this.unrepliedCount());
        this.toast.success('Đã gửi phản hồi công khai cho khách hàng!');
      },
      error: err => {
        this.isSavingReply.set(false);
        this.toast.error(err?.error?.message || 'Không thể gửi phản hồi.');
      }
    });
  }
}
