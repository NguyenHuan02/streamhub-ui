import { Component, Input, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  BlogCategorySpec,
  BlogPackageSpec,
  BlogPost,
  BlogPricingConfig,
  BlogService
} from '../../../core/services/blog.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { BlogBlockEditorComponent, BlogEditorSubmitEvent } from '../../../shared/components/blog-block-editor/blog-block-editor.component';
import { BlogArticleRendererComponent } from '../../../shared/components/blog-article-renderer/blog-article-renderer.component';

@Component({
  selector: 'app-host-blog',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, BlogBlockEditorComponent, BlogArticleRendererComponent],
  providers: [DatePipe, DecimalPipe],
  template: `
    <div class="hb-root" [class.hb-light]="theme === 'light'">
      <!-- DYNAMIC EDITOR VIEW -->
      <ng-container *ngIf="isEditorOpen()">
        <app-blog-block-editor
          [role]="'AGENT'"
          [theme]="theme"
          [initialPost]="editingPost()"
          [categories]="categories()"
          [packages]="packages()"
          [saving]="isSaving()"
          (save)="onSaveAgentPost($event)"
          (cancel)="closeEditor()">
        </app-blog-block-editor>
      </ng-container>

      <!-- MAIN MY ARTICLES VIEW -->
      <ng-container *ngIf="!isEditorOpen()">
        <!-- Pricing Packages Overview Strip -->
        <div class="hb-hero-strip mb-3">
          <div>
            <h5 class="fw-bold mb-1" style="font-size: 1rem;">Bài Báo PR &amp; Tin Tức Quảng Bá Cơ Sở</h5>
            <div class="small opacity-75">
              Tự thiết kế bài báo động (upload ảnh, chọn vị trí ảnh, font chữ, cỡ chữ, nút đặt phòng) — Thanh toán phí Online &amp; gửi Admin duyệt xuất bản lên sàn SmartStay.
            </div>
          </div>
          <div class="d-flex gap-2">
            <button type="button" class="hb-btn-outline" (click)="refreshAll()">
              <i class="fas fa-rotate"></i> Làm mới
            </button>
            <button type="button" class="hb-btn-primary" (click)="openCreateEditor()">
              <i class="fas fa-pen-nib"></i> Viết bài báo mới
            </button>
          </div>
        </div>

        <!-- Dynamic Posting Packages Cards -->
        <div class="row g-3 mb-3" *ngIf="packages().length > 0">
          <div class="col-md-4" *ngFor="let pkg of packages()">
            <div class="hb-pkg-box" [class.featured]="pkg.featured">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="fw-bold small">{{ pkg.name }}</span>
                <span class="hb-pkg-price">{{ pkg.priceVnd | number }}đ/bài</span>
              </div>
              <div class="small opacity-75" style="font-size: 0.76rem;">{{ pkg.description }}</div>
            </div>
          </div>
        </div>

        <!-- My Articles Table -->
        <div class="hb-card">
          <div class="table-responsive">
            <table class="hb-table">
              <thead>
                <tr>
                  <th>Bài viết của bạn</th>
                  <th>Gói &amp; Phí</th>
                  <th>Trạng thái duyệt</th>
                  <th>Lượt đọc</th>
                  <th class="text-end">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngIf="myPosts().length === 0">
                  <td colspan="5" class="text-center py-5 opacity-75">
                    Bạn chưa viết bài báo nào. Nhấn <strong>"Viết bài báo mới"</strong> để quảng bá khách sạn của bạn lên chuyên mục Tin tức SmartStay.
                  </td>
                </tr>
                <tr *ngFor="let p of myPosts()">
                  <td>
                    <div class="d-flex align-items-center gap-2">
                      <img *ngIf="p.coverImageUrl" [src]="blogService.resolveMediaUrl(p.coverImageUrl)" class="hb-thumb" alt="Thumb">
                      <div>
                        <div class="fw-bold">{{ p.title }}</div>
                        <div class="small opacity-75">{{ getCategoryLabel(p.category) }} · {{ p.createdAt | date:'dd/MM/yyyy HH:mm' }}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div class="fw-bold" style="color: #6366f1;">{{ (p.feeAmount || 0) | number }}đ</div>
                    <div class="small opacity-75">{{ p.packageName || 'Gói Tiêu Chuẩn' }}</div>
                    <div class="small opacity-75" *ngIf="p.paymentStatus === 'PAID'">Đã thanh toán</div>
                    <div class="small text-warning" *ngIf="p.paymentStatus === 'WAITING_VERIFY'">Chờ xác minh GD</div>
                  </td>
                  <td>
                    <span class="hb-status" [ngClass]="'st-' + p.status.toLowerCase()">{{ getStatusLabel(p.status) }}</span>
                    <div *ngIf="p.status === 'REJECTED' && p.rejectionReason" class="small text-danger mt-1">
                      Lý do: {{ p.rejectionReason }}
                    </div>
                  </td>
                  <td class="fw-semibold">{{ (p.viewCount || 0) | number }}</td>
                  <td class="text-end">
                    <div class="d-inline-flex align-items-center gap-1">
                      <a *ngIf="p.status === 'PUBLISHED'" [routerLink]="['/blog', p.slug]" target="_blank" class="hb-ico-btn" title="Xem bài trên sàn">
                        <i class="fas fa-arrow-up-right-from-square"></i>
                      </a>
                      <button type="button" class="hb-ico-btn" title="Xem trước" (click)="previewPost.set(p)">
                        <i class="fas fa-eye"></i>
                      </button>
                      <button *ngIf="p.status !== 'PUBLISHED'" type="button" class="hb-ico-btn" title="Chỉnh sửa" (click)="openEditEditor(p)">
                        <i class="fas fa-pen"></i>
                      </button>
                      <button *ngIf="p.status === 'DRAFT' || p.status === 'PENDING_PAYMENT' || p.status === 'REJECTED'"
                              type="button" class="hb-btn-pay-sm" (click)="openPaymentModal(p)">
                        <i class="fas fa-qrcode"></i> {{ p.paymentStatus === 'PAID' ? 'Gửi duyệt lại' : 'Thanh toán & Gửi duyệt' }}
                      </button>
                      <button *ngIf="p.status !== 'PUBLISHED'" type="button" class="hb-ico-btn danger" title="Xóa bài" (click)="onDelete(p)">
                        <i class="fas fa-trash"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </ng-container>

      <!-- VIETQR ONLINE PAYMENT & SUBMIT REVIEW MODAL -->
      <div *ngIf="payingPost() as payP" class="hb-modal-backdrop" (click)="payingPost.set(null)">
        <div class="hb-modal" style="max-width: 560px;" (click)="$event.stopPropagation()">
          <div class="hb-modal-head">
            <strong><i class="fas fa-qrcode me-2" style="color: #6366f1;"></i>Thanh toán phí đăng bài &amp; Gửi Admin duyệt</strong>
            <button type="button" class="hb-ico-btn" (click)="payingPost.set(null)"><i class="fas fa-xmark"></i></button>
          </div>
          <div class="hb-modal-body">
            <div class="small mb-2">Bài viết: <strong>{{ payP.title }}</strong></div>

            <!-- Package Switcher before transfer -->
            <div class="mb-3" *ngIf="packages().length > 0">
              <label class="small opacity-75 d-block mb-1">Chọn gói đăng bài</label>
              <div class="d-flex gap-2 flex-wrap">
                <button *ngFor="let pkg of packages()"
                        type="button"
                        class="hb-pkg-chip"
                        [class.active]="selectedPayPkg() === pkg.code"
                        (click)="onChangePayPackage(payP, pkg.code)">
                  {{ pkg.name }} ({{ pkg.priceVnd | number }}đ)
                </button>
              </div>
            </div>

            <div class="hb-qr-box text-center mb-3" *ngIf="payP.paymentQrUrl">
              <img [src]="payP.paymentQrUrl" alt="VietQR" class="hb-qr-img">
              <div class="mt-2 small">
                <div>Số tiền: <strong style="color: #6366f1; font-size: 1rem;">{{ (payP.feeAmount || 0) | number }}đ</strong></div>
                <div>Ngân hàng: <strong>{{ config()?.bankName }}</strong> · STK: <strong class="font-monospace">{{ config()?.bankAccount }}</strong></div>
                <div>Nội dung CK: <strong class="font-monospace">{{ payP.paymentOrderCode }}</strong></div>
              </div>
            </div>

            <div>
              <label class="small fw-semibold d-block mb-1">Mã giao dịch chuyển khoản Online (sau khi quét QR)</label>
              <input type="text" class="hb-input" [ngModel]="paymentRefInput()" (ngModelChange)="paymentRefInput.set($event)"
                     [placeholder]="'VD: FT2612... hoặc ' + (payP.paymentOrderCode || '')">
            </div>
          </div>
          <div class="hb-modal-foot">
            <button type="button" class="hb-btn-outline" (click)="payingPost.set(null)">Đóng</button>
            <button type="button" class="hb-btn-primary" [disabled]="isSubmittingPay()" (click)="confirmPaymentAndSubmit()">
              <i class="fas fa-paper-plane"></i> {{ isSubmittingPay() ? 'Đang gửi...' : 'Xác nhận đã chuyển khoản & Gửi duyệt' }}
            </button>
          </div>
        </div>
      </div>

      <!-- PREVIEW MODAL -->
      <div *ngIf="previewPost() as pp" class="hb-modal-backdrop" (click)="previewPost.set(null)">
        <div class="hb-modal" style="max-width: 900px;" (click)="$event.stopPropagation()">
          <div class="hb-modal-head">
            <strong>Xem trước bài báo của bạn</strong>
            <button type="button" class="hb-ico-btn" (click)="previewPost.set(null)"><i class="fas fa-xmark"></i></button>
          </div>
          <div class="hb-modal-body">
            <app-blog-article-renderer
              [title]="pp.title"
              [summary]="pp.summary || ''"
              [coverImageUrl]="pp.coverImageUrl || ''"
              [blocks]="blogService.parseBlocks(pp.blocksJson)"
              [themeConfig]="blogService.parseThemeConfig(pp.themeConfigJson)"
              [dark]="theme === 'dark'"
              [previewMode]="true">
            </app-blog-article-renderer>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .hb-root {
      --h-card: #111c33;
      --h-soft: #1e293b;
      --h-border: rgba(148, 163, 184, 0.22);
      --h-text: #f1f5f9;
      --h-muted: #94a3b8;
      color: var(--h-text);
    }
    .hb-root.hb-light {
      --h-card: #ffffff;
      --h-soft: #f8fafc;
      --h-border: #e2e8f0;
      --h-text: #0f172a;
      --h-muted: #64748b;
    }

    .hb-hero-strip {
      background: var(--h-card);
      border: 1px solid var(--h-border);
      border-radius: 14px;
      padding: 16px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
    }

    .hb-pkg-box {
      background: var(--h-card);
      border: 1px solid var(--h-border);
      border-radius: 13px;
      padding: 13px 15px;
      height: 100%;
    }
    .hb-pkg-box.featured { border-color: rgba(99, 102, 241, 0.5); }
    .hb-pkg-price { color: #6366f1; font-weight: 800; font-size: 0.9rem; }

    .hb-btn-primary, .hb-btn-outline, .hb-btn-pay-sm {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 10px;
      font-size: 0.82rem;
      font-weight: 650;
      cursor: pointer;
      border: 1px solid transparent;
    }
    .hb-btn-primary { background: #4f46e5; color: #fff; }
    .hb-btn-outline { background: var(--h-soft); border-color: var(--h-border); color: var(--h-text); }
    .hb-btn-pay-sm {
      padding: 5px 10px;
      font-size: 0.74rem;
      background: #4f46e5;
      color: #fff;
      border-radius: 8px;
    }

    .hb-card {
      background: var(--h-card);
      border: 1px solid var(--h-border);
      border-radius: 15px;
      padding: 16px;
    }
    .hb-table { width: 100%; border-collapse: collapse; font-size: 0.83rem; }
    .hb-table th {
      text-align: left;
      padding: 10px 12px;
      font-size: 0.72rem;
      text-transform: uppercase;
      color: var(--h-muted);
      border-bottom: 1px solid var(--h-border);
    }
    .hb-table td { padding: 12px; border-bottom: 1px solid var(--h-border); vertical-align: middle; }
    .hb-thumb { width: 60px; height: 42px; object-fit: cover; border-radius: 8px; flex-shrink: 0; }

    .hb-status {
      display: inline-block;
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 700;
    }
    .st-published { background: rgba(16, 185, 129, 0.16); color: #10b981; }
    .st-pending_review { background: rgba(245, 158, 11, 0.16); color: #f59e0b; }
    .st-pending_payment { background: rgba(99, 102, 241, 0.16); color: #818cf8; }
    .st-draft { background: rgba(148, 163, 184, 0.16); color: #94a3b8; }
    .st-rejected { background: rgba(239, 68, 68, 0.16); color: #ef4444; }

    .hb-ico-btn {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      border: 1px solid var(--h-border);
      background: var(--h-soft);
      color: var(--h-text);
      font-size: 0.75rem;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      text-decoration: none;
    }
    .hb-ico-btn.danger:hover { color: #ef4444; border-color: #ef4444; }

    .hb-input {
      width: 100%;
      padding: 9px 12px;
      border-radius: 9px;
      border: 1px solid var(--h-border);
      background: var(--h-soft);
      color: var(--h-text);
      font-size: 0.84rem;
      outline: none;
    }
    .hb-pkg-chip {
      padding: 6px 11px;
      border-radius: 9px;
      border: 1px solid var(--h-border);
      background: var(--h-soft);
      color: var(--h-text);
      font-size: 0.76rem;
      font-weight: 600;
      cursor: pointer;
    }
    .hb-pkg-chip.active { background: #4f46e5; border-color: #4f46e5; color: #fff; }
    .hb-qr-box {
      padding: 14px;
      border-radius: 12px;
      background: var(--h-soft);
      border: 1px solid var(--h-border);
    }
    .hb-qr-img { width: 220px; max-width: 100%; border-radius: 10px; background: #fff; padding: 6px; }

    .hb-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1060;
      background: rgba(2, 6, 23, 0.68);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .hb-modal {
      width: 100%;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      background: var(--h-card);
      border: 1px solid var(--h-border);
      border-radius: 16px;
      overflow: hidden;
    }
    .hb-modal-head {
      padding: 14px 18px;
      border-bottom: 1px solid var(--h-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .hb-modal-body { padding: 18px; overflow-y: auto; flex: 1; }
    .hb-modal-foot {
      padding: 12px 18px;
      border-top: 1px solid var(--h-border);
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
  `]
})
export class HostBlogComponent implements OnInit {
  readonly blogService = inject(BlogService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  @Input() theme: 'light' | 'dark' = 'dark';
  @Input() currentPropertyId: number | null = null;
  @Input() currentPropertyName = '';
  @Input() currentPropertyCity = '';

  readonly myPosts = signal<BlogPost[]>([]);
  readonly config = signal<BlogPricingConfig | null>(null);
  readonly isEditorOpen = signal(false);
  readonly editingPost = signal<BlogPost | null>(null);
  readonly isSaving = signal(false);
  readonly previewPost = signal<BlogPost | null>(null);
  readonly payingPost = signal<BlogPost | null>(null);
  readonly selectedPayPkg = signal('STANDARD_POST');
  readonly paymentRefInput = signal('');
  readonly isSubmittingPay = signal(false);

  readonly categories = computed<BlogCategorySpec[]>(() => this.blogService.parseCategories(this.config()));
  readonly packages = computed<BlogPackageSpec[]>(() => this.blogService.parsePackages(this.config()));

  private get currentUsername(): string {
    return this.authService.currentUserSignal()?.username || '';
  }

  private get currentDisplayName(): string {
    const u = this.authService.currentUserSignal();
    const full = [u?.firstName, u?.lastName].filter(Boolean).join(' ').trim();
    return full || u?.username || '';
  }

  ngOnInit(): void {
    this.refreshAll();
  }

  refreshAll(): void {
    this.blogService.getConfig().subscribe({ next: c => this.config.set(c), error: () => {} });
    this.blogService.listAgentMyPosts(this.currentUsername).subscribe({
      next: list => this.myPosts.set([...(list || [])].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0))),
      error: () => this.toast.error('Không thể tải danh sách bài viết của bạn.')
    });
  }

  openCreateEditor(): void {
    this.editingPost.set(null);
    this.isEditorOpen.set(true);
  }

  openEditEditor(post: BlogPost): void {
    this.editingPost.set(post);
    this.isEditorOpen.set(true);
  }

  closeEditor(): void {
    this.isEditorOpen.set(false);
    this.editingPost.set(null);
  }

  onSaveAgentPost(ev: BlogEditorSubmitEvent): void {
    this.isSaving.set(true);
    const enriched = {
      ...ev.payload,
      authorUsername: this.currentUsername,
      authorName: this.currentDisplayName,
      propertyId: this.currentPropertyId,
      propertyName: this.currentPropertyName,
      city: ev.payload.city || this.currentPropertyCity
    };
    const existing = this.editingPost();
    const obs = existing
      ? this.blogService.updateAgentPost(existing.id, enriched)
      : this.blogService.createAgentPost(enriched);

    obs.subscribe({
      next: saved => {
        this.isSaving.set(false);
        this.closeEditor();
        this.refreshAll();
        if (ev.mode === 'SUBMIT_PAID') {
          this.openPaymentModal(saved, ev.payload.packageCode);
        } else {
          this.toast.success('Đã lưu bản nháp bài báo!');
        }
      },
      error: err => {
        this.isSaving.set(false);
        this.toast.error(err?.error?.message || 'Không thể lưu bài viết.');
      }
    });
  }

  openPaymentModal(post: BlogPost, forcePkgCode?: string): void {
    const pkgCode = forcePkgCode || post.packageCode || (this.packages()[0]?.code || 'STANDARD_POST');
    this.selectedPayPkg.set(pkgCode);
    this.blogService.initiateAgentPayment(post.id, pkgCode, this.currentUsername).subscribe({
      next: updated => {
        if (updated.status === 'PENDING_REVIEW') {
          this.toast.success('Bài viết đã được gửi lại cho Admin phê duyệt!');
          this.refreshAll();
          return;
        }
        this.payingPost.set(updated);
        this.paymentRefInput.set(updated.paymentReference || '');
        this.refreshAll();
      },
      error: err => this.toast.error(err?.error?.message || 'Không thể khởi tạo thanh toán.')
    });
  }

  onChangePayPackage(post: BlogPost, pkgCode: string): void {
    this.selectedPayPkg.set(pkgCode);
    this.blogService.initiateAgentPayment(post.id, pkgCode, this.currentUsername).subscribe({
      next: updated => this.payingPost.set(updated),
      error: () => {}
    });
  }

  confirmPaymentAndSubmit(): void {
    const post = this.payingPost();
    if (!post) return;
    this.isSubmittingPay.set(true);
    const ref = this.paymentRefInput().trim() || post.paymentOrderCode || `ONLINE-${post.id}`;
    this.blogService.submitAgentReview(post.id, ref, this.currentUsername).subscribe({
      next: () => {
        this.isSubmittingPay.set(false);
        this.payingPost.set(null);
        this.toast.success('Đã gửi thông tin thanh toán & chuyển bài viết cho Admin phê duyệt!');
        this.refreshAll();
      },
      error: err => {
        this.isSubmittingPay.set(false);
        this.toast.error(err?.error?.message || 'Gửi duyệt thất bại.');
      }
    });
  }

  onDelete(p: BlogPost): void {
    if (!confirm(`Xóa bài viết "${p.title}"?`)) return;
    this.blogService.deleteAgentPost(p.id, this.currentUsername).subscribe({
      next: () => {
        this.toast.success('Đã xóa bài viết.');
        this.refreshAll();
      },
      error: () => this.toast.error('Không thể xóa bài viết.')
    });
  }

  getCategoryLabel(code: string): string {
    return this.categories().find(c => c.code === code)?.label || code;
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      DRAFT: 'Bản nháp',
      PENDING_PAYMENT: 'Chờ thanh toán',
      PENDING_REVIEW: 'Chờ Admin duyệt',
      PUBLISHED: 'Đã xuất bản',
      REJECTED: 'Bị từ chối',
      HIDDEN: 'Đang ẩn'
    };
    return map[status] || status;
  }
}
