import { Component, Input, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  BlogAnalytics,
  BlogCategorySpec,
  BlogPackageSpec,
  BlogPost,
  BlogPricingConfig,
  BlogService
} from '../../../core/services/blog.service';
import { ToastService } from '../../../core/services/toast.service';
import { BlogBlockEditorComponent, BlogEditorSubmitEvent } from '../../../shared/components/blog-block-editor/blog-block-editor.component';
import { BlogArticleRendererComponent } from '../../../shared/components/blog-article-renderer/blog-article-renderer.component';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';

@Component({
  selector: 'app-admin-blog',
  standalone: true,
  imports: [CommonModule, FormsModule, BlogBlockEditorComponent, BlogArticleRendererComponent, TablePaginationComponent],
  providers: [DatePipe, DecimalPipe],
  template: `
    <div class="ab-root" [class.ab-light]="theme === 'light'">
      <!-- EDITOR VIEW -->
      <ng-container *ngIf="isEditorOpen()">
        <app-blog-block-editor
          [role]="'ADMIN'"
          [theme]="theme"
          [initialPost]="editingPost()"
          [categories]="categories()"
          [packages]="packages()"
          [saving]="isSaving()"
          (save)="onSaveAdminPost($event)"
          (cancel)="closeEditor()">
        </app-blog-block-editor>
      </ng-container>

      <!-- MAIN LIST + MODERATION + CONFIG VIEW -->
      <ng-container *ngIf="!isEditorOpen()">
        <!-- KPI Row -->
        <div class="ab-kpi-grid mb-3">
          <div class="ab-kpi">
            <span class="ab-kpi-lbl">Tổng bài báo</span>
            <strong class="ab-kpi-val">{{ analytics()?.totalPosts || 0 }}</strong>
          </div>
          <div class="ab-kpi">
            <span class="ab-kpi-lbl">Đang xuất bản</span>
            <strong class="ab-kpi-val text-success">{{ analytics()?.publishedCount || 0 }}</strong>
          </div>
          <div class="ab-kpi ab-kpi-warn" (click)="statusFilter.set('PENDING_REVIEW'); pageIndex.set(0); loadPosts()" style="cursor:pointer">
            <span class="ab-kpi-lbl">Chờ duyệt (Agent)</span>
            <strong class="ab-kpi-val" style="color: #f59e0b;">{{ analytics()?.pendingReviewCount || 0 }}</strong>
          </div>
          <div class="ab-kpi">
            <span class="ab-kpi-lbl">Tổng lượt đọc</span>
            <strong class="ab-kpi-val">{{ (analytics()?.totalViews || 0) | number }}</strong>
          </div>
          <div class="ab-kpi">
            <span class="ab-kpi-lbl">Doanh thu phí bài viết</span>
            <strong class="ab-kpi-val" style="color: #6366f1;">{{ (analytics()?.paidRevenueVnd || 0) | number }}đ</strong>
          </div>
        </div>

        <!-- Sub-tabs & Primary CTA -->
        <div class="ab-toolbar mb-3">
          <div class="ab-tabs">
            <button type="button" [class.active]="subTab() === 'POSTS'" (click)="subTab.set('POSTS')">
              <i class="fas fa-newspaper"></i> Quản lý &amp; Duyệt bài viết
              <span *ngIf="(analytics()?.pendingReviewCount || 0) > 0" class="ab-pill-warn">{{ analytics()?.pendingReviewCount }}</span>
            </button>
            <button type="button" [class.active]="subTab() === 'CONFIG'" (click)="subTab.set('CONFIG')">
              <i class="fas fa-coins"></i> Cấu hình Phí &amp; Gói đăng bài động
            </button>
          </div>

          <div class="d-flex align-items-center gap-2">
            <button type="button" class="ab-btn-outline" (click)="refreshAll()">
              <i class="fas fa-rotate"></i> Làm mới
            </button>
            <button *ngIf="canEdit && subTab() === 'POSTS'" type="button" class="ab-btn-primary" (click)="openCreateEditor()">
              <i class="fas fa-plus"></i> Đăng tin tức mới
            </button>
          </div>
        </div>

        <!-- TAB 1: POSTS & MODERATION -->
        <div *ngIf="subTab() === 'POSTS'" class="ab-card">
          <div class="ab-filters mb-3">
            <input type="text" class="ab-input" style="max-width: 280px;"
                   [ngModel]="keyword()" (ngModelChange)="keyword.set($event); pageIndex.set(0)"
                   placeholder="Tìm tiêu đề, tác giả, mã thanh toán...">

            <select class="ab-input" style="max-width: 185px;" [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event); pageIndex.set(0); loadPosts()">
              <option value="ALL">Tất cả trạng thái</option>
              <option value="PENDING_REVIEW">Chờ duyệt (Agent)</option>
              <option value="PUBLISHED">Đang xuất bản</option>
              <option value="DRAFT">Bản nháp</option>
              <option value="PENDING_PAYMENT">Chờ thanh toán</option>
              <option value="REJECTED">Đã từ chối</option>
              <option value="HIDDEN">Đang ẩn</option>
            </select>

            <select class="ab-input" style="max-width: 165px;" [ngModel]="authorRoleFilter()" (ngModelChange)="authorRoleFilter.set($event); pageIndex.set(0); loadPosts()">
              <option value="ALL">Tất cả tác giả</option>
              <option value="ADMIN">Admin Sàn</option>
              <option value="AGENT">Đối tác (Agent)</option>
            </select>

            <select class="ab-input" style="max-width: 180px;" [ngModel]="categoryFilter()" (ngModelChange)="categoryFilter.set($event); pageIndex.set(0); loadPosts()">
              <option value="ALL">Tất cả danh mục</option>
              <option *ngFor="let c of categories()" [value]="c.code">{{ c.label }}</option>
            </select>
          </div>

          <div class="table-responsive">
            <table class="ab-table">
              <thead>
                <tr>
                  <th>Bài viết</th>
                  <th>Nguồn / Tác giả</th>
                  <th>Phí đăng bài</th>
                  <th>Trạng thái</th>
                  <th>Lượt đọc</th>
                  <th class="text-end">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngIf="filteredPosts().length === 0">
                  <td colspan="6" class="text-center py-4 opacity-75">Không có bài viết nào phù hợp bộ lọc.</td>
                </tr>
                <tr *ngFor="let p of paginatedPosts()">
                  <td>
                    <div class="d-flex align-items-center gap-2">
                      <img *ngIf="p.coverImageUrl" [src]="blogService.resolveMediaUrl(p.coverImageUrl)" class="ab-thumb" alt="Thumb">
                      <div class="min-w-0">
                        <div class="fw-bold d-flex align-items-center gap-1 flex-wrap">
                          <span *ngIf="p.isFeatured" class="ab-badge-feat"><i class="fas fa-thumbtack"></i> Nổi bật</span>
                          <span>{{ p.title }}</span>
                        </div>
                        <div class="small opacity-75">
                          {{ getCategoryLabel(p.category) }} · {{ p.createdAt | date:'dd/MM/yyyy HH:mm' }}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span class="ab-role-pill" [class.agent]="p.authorRole === 'AGENT'">
                      {{ p.authorRole === 'AGENT' ? 'Đối tác' : 'Admin Sàn' }}
                    </span>
                    <div class="small fw-semibold mt-1">{{ p.authorName || p.authorUsername }}</div>
                    <div class="small opacity-75" *ngIf="p.propertyName">{{ p.propertyName }}</div>
                  </td>
                  <td>
                    <ng-container *ngIf="p.authorRole === 'AGENT'; else freeAdminTpl">
                      <div class="fw-bold" style="color: #6366f1;">{{ (p.feeAmount || 0) | number }}đ</div>
                      <div class="small opacity-75">{{ p.packageName || p.packageCode }}</div>
                      <div class="small font-monospace opacity-75" *ngIf="p.paymentReference">GD: {{ p.paymentReference }}</div>
                    </ng-container>
                    <ng-template #freeAdminTpl>
                      <span class="small opacity-75">Miễn phí (Admin)</span>
                    </ng-template>
                  </td>
                  <td>
                    <span class="ab-status" [ngClass]="'st-' + p.status.toLowerCase()">{{ getStatusLabel(p.status) }}</span>
                    <div class="small text-danger mt-1" *ngIf="p.status === 'REJECTED' && p.rejectionReason">{{ p.rejectionReason }}</div>
                  </td>
                  <td class="fw-semibold">{{ (p.viewCount || 0) | number }}</td>
                  <td class="text-end">
                    <div class="d-inline-flex align-items-center gap-1">
                      <button type="button" class="ab-ico-btn" title="Xem trước bài báo" (click)="previewPost.set(p)">
                        <i class="fas fa-eye"></i>
                      </button>
                      <ng-container *ngIf="canEdit">
                        <button *ngIf="p.status === 'PENDING_REVIEW'" type="button" class="ab-ico-btn ok" title="Phê duyệt & Xuất bản" (click)="onApprove(p)">
                          <i class="fas fa-check"></i>
                        </button>
                        <button *ngIf="p.status === 'PENDING_REVIEW'" type="button" class="ab-ico-btn warn" title="Từ chối bài viết" (click)="openRejectModal(p)">
                          <i class="fas fa-xmark"></i>
                        </button>
                        <button type="button" class="ab-ico-btn" [class.active]="p.isFeatured" title="Ghim / Bỏ ghim nổi bật" (click)="onToggleFeatured(p)">
                          <i class="fas fa-thumbtack"></i>
                        </button>
                        <button *ngIf="p.status === 'PUBLISHED' || p.status === 'HIDDEN'" type="button" class="ab-ico-btn" title="Ẩn / Hiện bài viết" (click)="onToggleVisibility(p)">
                          <i class="fas" [ngClass]="p.status === 'PUBLISHED' ? 'fa-eye-slash' : 'fa-globe'"></i>
                        </button>
                        <button type="button" class="ab-ico-btn" title="Chỉnh sửa bài viết" (click)="openEditEditor(p)">
                          <i class="fas fa-pen"></i>
                        </button>
                        <button type="button" class="ab-ico-btn danger" title="Xóa mềm bài viết" (click)="onDelete(p)">
                          <i class="fas fa-trash"></i>
                        </button>
                      </ng-container>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="ab-pagination-wrap">
            <app-table-pagination
              [totalItems]="filteredPosts().length"
              [pageIndex]="pageIndex()"
              [pageSize]="pageSize()"
              itemLabel="bài viết"
              (pageIndexChange)="pageIndex.set($event)"
              (pageSizeChange)="pageSize.set($event); pageIndex.set(0)">
            </app-table-pagination>
          </div>
        </div>

        <!-- TAB 2: DYNAMIC PRICING & PACKAGES CONFIG -->
        <div *ngIf="subTab() === 'CONFIG'" class="ab-card">
          <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
            <div>
              <h5 class="fw-bold mb-1" style="font-size: 0.98rem;">Cấu hình động Gói phí đăng bài cho Đối tác (Agent)</h5>
              <div class="small opacity-75">Admin tự thay đổi giá gói, thêm/xóa gói và cấu hình tài khoản VietQR nhận phí trực tuyến.</div>
            </div>
            <div class="d-flex gap-2" *ngIf="canEdit">
              <button type="button" class="ab-btn-outline" (click)="addDynamicPackage()">
                <i class="fas fa-plus"></i> Thêm gói mới
              </button>
              <button type="button" class="ab-btn-primary" [disabled]="isSavingConfig()" (click)="saveConfig()">
                <i class="fas fa-save"></i> {{ isSavingConfig() ? 'Đang lưu...' : 'Lưu cấu hình' }}
              </button>
            </div>
          </div>

          <div class="row g-3 mb-4">
            <div class="col-md-4" *ngFor="let pkg of editablePackages; let i = index">
              <div class="ab-pkg-card">
                <div class="d-flex justify-content-between align-items-center mb-2">
                  <span class="badge bg-primary bg-opacity-10 text-primary">{{ pkg.code }}</span>
                  <button *ngIf="canEdit && editablePackages.length > 1" type="button" class="ab-ico-btn danger" (click)="removePackage(i)">
                    <i class="fas fa-trash"></i>
                  </button>
                </div>
                <div class="mb-2">
                  <label class="small opacity-75">Tên gói đăng bài</label>
                  <input type="text" class="ab-input" [(ngModel)]="pkg.name" [disabled]="!canEdit">
                </div>
                <div class="mb-2">
                  <label class="small opacity-75">Phí mỗi bài (VNĐ)</label>
                  <input type="number" class="ab-input" [(ngModel)]="pkg.priceVnd" [disabled]="!canEdit">
                </div>
                <div class="mb-2">
                  <label class="small opacity-75">Mô tả quyền lợi gói</label>
                  <textarea rows="2" class="ab-input" [(ngModel)]="pkg.description" [disabled]="!canEdit"></textarea>
                </div>
                <label class="d-inline-flex align-items-center gap-2 small">
                  <input type="checkbox" [(ngModel)]="pkg.featured" [disabled]="!canEdit">
                  <span>Tự động ghim Nổi bật đầu trang Tin tức</span>
                </label>
              </div>
            </div>
          </div>

          <div class="row g-3">
            <div class="col-md-3">
              <label class="small opacity-75">Mã Ngân hàng VietQR</label>
              <input type="text" class="ab-input" [(ngModel)]="editableBankId" [disabled]="!canEdit" placeholder="MB, VCB, TCB...">
            </div>
            <div class="col-md-3">
              <label class="small opacity-75">Tên Ngân hàng</label>
              <input type="text" class="ab-input" [(ngModel)]="editableBankName" [disabled]="!canEdit">
            </div>
            <div class="col-md-3">
              <label class="small opacity-75">Số tài khoản nhận phí</label>
              <input type="text" class="ab-input" [(ngModel)]="editableBankAccount" [disabled]="!canEdit">
            </div>
            <div class="col-md-3">
              <label class="small opacity-75">Chủ tài khoản</label>
              <input type="text" class="ab-input" [(ngModel)]="editableBankHolder" [disabled]="!canEdit">
            </div>
          </div>
        </div>
      </ng-container>

      <!-- PREVIEW / MODERATION MODAL -->
      <div *ngIf="previewPost() as pp" class="ab-modal-backdrop" (click)="previewPost.set(null)">
        <div class="ab-modal ab-modal-lg" (click)="$event.stopPropagation()">
          <div class="ab-modal-head">
            <div>
              <span class="ab-status me-2" [ngClass]="'st-' + pp.status.toLowerCase()">{{ getStatusLabel(pp.status) }}</span>
              <strong>Xem trước &amp; Kiểm duyệt bài báo</strong>
            </div>
            <button type="button" class="ab-ico-btn" (click)="previewPost.set(null)"><i class="fas fa-xmark"></i></button>
          </div>
          <div class="ab-modal-body">
            <div *ngIf="pp.authorRole === 'AGENT'" class="ab-mod-banner mb-3">
              <div><strong>Tác giả Đối tác:</strong> {{ pp.authorName || pp.authorUsername }} <span *ngIf="pp.propertyName">({{ pp.propertyName }})</span></div>
              <div><strong>Gói &amp; Phí:</strong> {{ pp.packageName }} — <strong style="color:#6366f1">{{ (pp.feeAmount || 0) | number }}đ</strong> · Mã GD: <span class="font-monospace">{{ pp.paymentReference || pp.paymentOrderCode || 'Chưa gửi' }}</span></div>
            </div>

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
          <div class="ab-modal-foot" *ngIf="canEdit && pp.status === 'PENDING_REVIEW'">
            <button type="button" class="ab-btn-outline" (click)="openRejectModal(pp); previewPost.set(null)">
              <i class="fas fa-xmark"></i> Từ chối kèm lý do
            </button>
            <button type="button" class="ab-btn-primary" (click)="onApprove(pp); previewPost.set(null)">
              <i class="fas fa-check"></i> Phê duyệt &amp; Xuất bản ngay
            </button>
          </div>
        </div>
      </div>

      <!-- REJECT REASON MODAL -->
      <div *ngIf="rejectingPost() as rp" class="ab-modal-backdrop" (click)="rejectingPost.set(null)">
        <div class="ab-modal" style="max-width: 480px;" (click)="$event.stopPropagation()">
          <div class="ab-modal-head">
            <strong>Từ chối bài viết của Đối tác</strong>
            <button type="button" class="ab-ico-btn" (click)="rejectingPost.set(null)"><i class="fas fa-xmark"></i></button>
          </div>
          <div class="ab-modal-body">
            <p class="small opacity-75 mb-2">Bài viết: <strong>{{ rp.title }}</strong></p>
            <label class="small fw-semibold mb-1 d-block">Lý do từ chối (sẽ gửi thông báo trực tiếp tới Đối tác)</label>
            <textarea rows="3" class="ab-input" [ngModel]="rejectReason()" (ngModelChange)="rejectReason.set($event)"
                      placeholder="VD: Ảnh minh họa chưa rõ nét hoặc nội dung quảng cáo không đúng chính sách sàn..."></textarea>
          </div>
          <div class="ab-modal-foot">
            <button type="button" class="ab-btn-outline" (click)="rejectingPost.set(null)">Hủy</button>
            <button type="button" class="ab-btn-primary" style="background: #dc2626;" (click)="confirmReject()">
              Xác nhận từ chối
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .ab-root {
      --a-card: #111c33;
      --a-soft: #1e293b;
      --a-border: rgba(148, 163, 184, 0.22);
      --a-text: #f1f5f9;
      --a-muted: #94a3b8;
      color: var(--a-text);
    }
    .ab-root.ab-light {
      --a-card: #ffffff;
      --a-soft: #f8fafc;
      --a-border: #e2e8f0;
      --a-text: #0f172a;
      --a-muted: #64748b;
    }

    .ab-kpi-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 12px;
    }
    .ab-kpi {
      background: var(--a-card);
      border: 1px solid var(--a-border);
      border-radius: 13px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .ab-kpi-lbl { font-size: 0.74rem; color: var(--a-muted); font-weight: 600; }
    .ab-kpi-val { font-size: 1.3rem; font-weight: 800; }

    .ab-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
    }
    .ab-tabs {
      display: inline-flex;
      padding: 4px;
      border-radius: 11px;
      background: var(--a-card);
      border: 1px solid var(--a-border);
      gap: 4px;
    }
    .ab-tabs button {
      border: none;
      background: transparent;
      color: var(--a-muted);
      padding: 7px 14px;
      border-radius: 8px;
      font-size: 0.82rem;
      font-weight: 650;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .ab-tabs button.active { background: #4f46e5; color: #ffffff; }
    .ab-pill-warn {
      background: #f59e0b;
      color: #0f172a;
      padding: 1px 7px;
      border-radius: 999px;
      font-size: 0.7rem;
      font-weight: 800;
    }

    .ab-btn-primary, .ab-btn-outline {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 15px;
      border-radius: 10px;
      font-size: 0.82rem;
      font-weight: 650;
      cursor: pointer;
      border: 1px solid transparent;
    }
    .ab-btn-primary { background: #4f46e5; color: #fff; }
    .ab-btn-outline { background: var(--a-card); border-color: var(--a-border); color: var(--a-text); }

    .ab-card {
      background: var(--a-card);
      border: 1px solid var(--a-border);
      border-radius: 15px;
      padding: 18px;
      overflow: hidden;
    }

    .ab-pagination-wrap {
      margin: 12px -18px -18px;
    }

    .ab-filters { display: flex; flex-wrap: wrap; gap: 10px; }
    .ab-input {
      width: 100%;
      padding: 8px 11px;
      border-radius: 9px;
      border: 1px solid var(--a-border);
      background: var(--a-soft);
      color: var(--a-text);
      font-size: 0.83rem;
      outline: none;
    }

    .ab-table { width: 100%; border-collapse: collapse; font-size: 0.83rem; }
    .ab-table th {
      text-align: left;
      padding: 10px 12px;
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--a-muted);
      border-bottom: 1px solid var(--a-border);
    }
    .ab-table td {
      padding: 12px;
      border-bottom: 1px solid var(--a-border);
      vertical-align: middle;
    }
    .ab-thumb { width: 64px; height: 44px; object-fit: cover; border-radius: 8px; flex-shrink: 0; }
    .ab-badge-feat {
      background: rgba(79, 70, 229, 0.16);
      color: #6366f1;
      font-size: 0.68rem;
      padding: 2px 7px;
      border-radius: 999px;
      font-weight: 700;
    }
    .ab-role-pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 0.68rem;
      font-weight: 700;
      background: rgba(99, 102, 241, 0.15);
      color: #818cf8;
    }
    .ab-role-pill.agent { background: rgba(14, 165, 233, 0.15); color: #38bdf8; }

    .ab-status {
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
    .st-hidden { background: rgba(100, 116, 139, 0.2); color: #94a3b8; }

    .ab-ico-btn {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      border: 1px solid var(--a-border);
      background: var(--a-soft);
      color: var(--a-text);
      font-size: 0.76rem;
      cursor: pointer;
    }
    .ab-ico-btn.ok { color: #10b981; border-color: rgba(16, 185, 129, 0.4); }
    .ab-ico-btn.warn { color: #f59e0b; border-color: rgba(245, 158, 11, 0.4); }
    .ab-ico-btn.danger:hover { color: #ef4444; border-color: #ef4444; }
    .ab-ico-btn.active { background: #4f46e5; color: #fff; border-color: #4f46e5; }

    .ab-pkg-card {
      padding: 14px;
      border-radius: 13px;
      background: var(--a-soft);
      border: 1px solid var(--a-border);
      height: 100%;
    }

    .ab-modal-backdrop {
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
    .ab-modal {
      width: 100%;
      max-width: 920px;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      background: var(--a-card);
      border: 1px solid var(--a-border);
      border-radius: 16px;
      overflow: hidden;
    }
    .ab-modal-head {
      padding: 14px 18px;
      border-bottom: 1px solid var(--a-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .ab-modal-body { padding: 20px; overflow-y: auto; flex: 1; }
    .ab-modal-foot {
      padding: 12px 18px;
      border-top: 1px solid var(--a-border);
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
    .ab-mod-banner {
      padding: 12px 14px;
      border-radius: 11px;
      background: rgba(79, 70, 229, 0.12);
      border: 1px solid rgba(99, 102, 241, 0.3);
      font-size: 0.83rem;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    @media (max-width: 992px) {
      .ab-kpi-grid { grid-template-columns: repeat(2, 1fr); }
    }
  `]
})
export class AdminBlogComponent implements OnInit {
  readonly blogService = inject(BlogService);
  private readonly toast = inject(ToastService);

  @Input() canEdit = true;
  @Input() theme: 'light' | 'dark' = 'dark';

  readonly subTab = signal<'POSTS' | 'CONFIG'>('POSTS');
  readonly posts = signal<BlogPost[]>([]);
  readonly analytics = signal<BlogAnalytics | null>(null);
  readonly config = signal<BlogPricingConfig | null>(null);

  readonly statusFilter = signal('ALL');
  readonly authorRoleFilter = signal('ALL');
  readonly categoryFilter = signal('ALL');
  readonly keyword = signal('');
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);

  readonly isEditorOpen = signal(false);
  readonly editingPost = signal<BlogPost | null>(null);
  readonly isSaving = signal(false);
  readonly isSavingConfig = signal(false);
  readonly previewPost = signal<BlogPost | null>(null);
  readonly rejectingPost = signal<BlogPost | null>(null);
  readonly rejectReason = signal('');

  editablePackages: BlogPackageSpec[] = [];
  editableBankId = 'MB';
  editableBankName = 'MB Bank (Quân Đội)';
  editableBankAccount = '0988686888';
  editableBankHolder = 'CONG TY SMARTSTAY OTA';

  readonly categories = computed<BlogCategorySpec[]>(() => this.blogService.parseCategories(this.config()));
  readonly packages = computed<BlogPackageSpec[]>(() => this.blogService.parsePackages(this.config()));

  readonly filteredPosts = computed(() => {
    const kw = this.keyword().trim().toLowerCase();
    return this.posts()
      .filter(p => {
        if (!kw) return true;
        const hay = `${p.title} ${p.authorUsername} ${p.authorName || ''} ${p.propertyName || ''} ${p.paymentReference || ''} ${p.paymentOrderCode || ''}`.toLowerCase();
        return hay.includes(kw);
      })
      .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  });

  readonly paginatedPosts = computed(() =>
    slicePage(this.filteredPosts(), this.pageIndex(), this.pageSize())
  );

  ngOnInit(): void {
    this.refreshAll();
  }

  refreshAll(): void {
    this.loadPosts();
    this.blogService.getAdminAnalytics().subscribe({ next: a => this.analytics.set(a), error: () => {} });
    this.blogService.getConfig().subscribe({
      next: cfg => {
        this.config.set(cfg);
        this.editablePackages = this.blogService.parsePackages(cfg).map(p => ({ ...p }));
        this.editableBankId = cfg.bankId || 'MB';
        this.editableBankName = cfg.bankName || 'MB Bank';
        this.editableBankAccount = cfg.bankAccount || '';
        this.editableBankHolder = cfg.bankHolder || '';
      },
      error: () => {}
    });
  }

  loadPosts(): void {
    this.blogService.listAdminPosts({
      status: this.statusFilter(),
      authorRole: this.authorRoleFilter(),
      category: this.categoryFilter()
    }).subscribe({
      next: list => {
        const rows = list || [];
        this.posts.set(rows);
        const maxPage = Math.max(0, Math.ceil(rows.length / this.pageSize()) - 1);
        if (this.pageIndex() > maxPage) {
          this.pageIndex.set(maxPage);
        }
      },
      error: () => this.toast.error('Không thể tải danh sách bài viết từ Blog Service.')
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

  onSaveAdminPost(ev: BlogEditorSubmitEvent): void {
    this.isSaving.set(true);
    const existing = this.editingPost();
    const obs = existing
      ? this.blogService.updateAdminPost(existing.id, ev.payload)
      : this.blogService.createAdminPost(ev.payload);

    obs.subscribe({
      next: () => {
        this.isSaving.set(false);
        this.toast.success(ev.mode === 'PUBLISH' ? 'Đã xuất bản bài báo lên sàn thành công!' : 'Đã lưu nháp bài viết!');
        this.closeEditor();
        this.refreshAll();
      },
      error: err => {
        this.isSaving.set(false);
        this.toast.error(err?.error?.message || 'Lưu bài viết thất bại.');
      }
    });
  }

  onApprove(p: BlogPost): void {
    this.blogService.approvePost(p.id).subscribe({
      next: () => {
        this.toast.success(`Đã duyệt xuất bản bài viết "${p.title}"!`);
        this.refreshAll();
      },
      error: err => this.toast.error(err?.error?.message || 'Phê duyệt thất bại.')
    });
  }

  openRejectModal(p: BlogPost): void {
    this.rejectingPost.set(p);
    this.rejectReason.set('');
  }

  confirmReject(): void {
    const p = this.rejectingPost();
    if (!p) return;
    this.blogService.rejectPost(p.id, this.rejectReason()).subscribe({
      next: () => {
        this.toast.info('Đã từ chối bài viết và gửi thông báo tới Đối tác.');
        this.rejectingPost.set(null);
        this.refreshAll();
      },
      error: err => this.toast.error(err?.error?.message || 'Thao tác thất bại.')
    });
  }

  onToggleFeatured(p: BlogPost): void {
    this.blogService.toggleFeatured(p.id).subscribe({
      next: () => {
        this.toast.success('Đã cập nhật trạng thái ghim Nổi bật!');
        this.refreshAll();
      },
      error: () => this.toast.error('Không thể cập nhật trạng thái nổi bật.')
    });
  }

  onToggleVisibility(p: BlogPost): void {
    this.blogService.toggleVisibility(p.id).subscribe({
      next: () => {
        this.toast.success('Đã cập nhật trạng thái hiển thị bài viết!');
        this.refreshAll();
      },
      error: () => this.toast.error('Không thể đổi trạng thái hiển thị.')
    });
  }

  onDelete(p: BlogPost): void {
    if (!confirm(`Xác nhận xóa mềm bài viết "${p.title}"?`)) return;
    this.blogService.deleteAdminPost(p.id).subscribe({
      next: () => {
        this.toast.success('Đã xóa bài viết khỏi hệ thống hiển thị.');
        this.refreshAll();
      },
      error: () => this.toast.error('Xóa bài viết thất bại.')
    });
  }

  addDynamicPackage(): void {
    const idx = this.editablePackages.length + 1;
    this.editablePackages = [
      ...this.editablePackages,
      {
        code: `CUSTOM_PKG_${idx}`,
        name: `Gói Đăng Bài Mới #${idx}`,
        priceVnd: 149000,
        featured: false,
        badge: 'Gói mới',
        description: 'Mô tả quyền lợi gói đăng bài...'
      }
    ];
  }

  removePackage(idx: number): void {
    this.editablePackages = this.editablePackages.filter((_, i) => i !== idx);
  }

  saveConfig(): void {
    this.isSavingConfig.set(true);
    const stdFee = this.editablePackages[0]?.priceVnd || 99000;
    const featPkg = this.editablePackages.find(p => p.featured);
    this.blogService.updateAdminConfig({
      standardPostFeeVnd: stdFee,
      featuredPostFeeVnd: featPkg?.priceVnd || 249000,
      packages: this.editablePackages,
      bankId: this.editableBankId,
      bankName: this.editableBankName,
      bankAccount: this.editableBankAccount,
      bankHolder: this.editableBankHolder
    }).subscribe({
      next: cfg => {
        this.config.set(cfg);
        this.isSavingConfig.set(false);
        this.toast.success('Đã lưu cấu hình phí & gói đăng bài động!');
      },
      error: () => {
        this.isSavingConfig.set(false);
        this.toast.error('Lưu cấu hình thất bại.');
      }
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
      PUBLISHED: 'Đang xuất bản',
      REJECTED: 'Bị từ chối',
      HIDDEN: 'Đang ẩn'
    };
    return map[status] || status;
  }
}
