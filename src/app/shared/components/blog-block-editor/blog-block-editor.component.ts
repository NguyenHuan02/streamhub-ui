import { Component, EventEmitter, Input, Output, OnChanges, SimpleChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  BlogBlock,
  BlogBlockType,
  BlogCategorySpec,
  BlogImageLayout,
  BlogPackageSpec,
  BlogPost,
  BlogService,
  BlogThemeConfig
} from '../../../core/services/blog.service';
import { BlogArticleRendererComponent } from '../blog-article-renderer/blog-article-renderer.component';
import { ToastService } from '../../../core/services/toast.service';

export interface BlogEditorSubmitEvent {
  mode: 'DRAFT' | 'PUBLISH' | 'SUBMIT_PAID';
  payload: any;
}

@Component({
  selector: 'app-blog-block-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, BlogArticleRendererComponent],
  template: `
    <div class="bbe-root" [class.bbe-light]="theme === 'light'">
      <!-- Top Action Bar -->
      <div class="bbe-topbar">
        <div class="d-flex align-items-center gap-2 flex-wrap">
          <button type="button" class="bbe-btn-ghost" (click)="cancel.emit()">
            <i class="fas fa-arrow-left"></i> Quay lại
          </button>
          <div class="bbe-mode-tabs">
            <button type="button" [class.active]="editorView() === 'EDIT'" (click)="editorView.set('EDIT')">
              <i class="fas fa-pen-nib"></i> Thiết kế bài viết
            </button>
            <button type="button" [class.active]="editorView() === 'PREVIEW'" (click)="editorView.set('PREVIEW')">
              <i class="fas fa-eye"></i> Xem trước (Live)
            </button>
          </div>
        </div>

        <div class="d-flex align-items-center gap-2 flex-wrap">
          <button type="button" class="bbe-btn-outline" [disabled]="saving" (click)="emitSave('DRAFT')">
            <i class="fas fa-floppy-disk"></i> Lưu nháp
          </button>

          <button *ngIf="role === 'ADMIN'" type="button" class="bbe-btn-primary" [disabled]="saving" (click)="emitSave('PUBLISH')">
            <i class="fas fa-paper-plane"></i> {{ saving ? 'Đang lưu...' : 'Xuất bản ngay' }}
          </button>

          <button *ngIf="role === 'AGENT'" type="button" class="bbe-btn-primary" [disabled]="saving" (click)="emitSave('SUBMIT_PAID')">
            <i class="fas fa-credit-card"></i> {{ saving ? 'Đang xử lý...' : 'Lưu & Thanh toán gửi duyệt' }}
          </button>
        </div>
      </div>

      <!-- EDIT MODE -->
      <div *ngIf="editorView() === 'EDIT'" class="bbe-grid">
        <!-- LEFT: METADATA & GLOBAL STYLE -->
        <aside class="bbe-meta-col">
          <div class="bbe-card">
            <div class="bbe-card-title"><i class="fas fa-newspaper"></i> Thông tin bài viết</div>

            <div class="bbe-field">
              <label>Tiêu đề bài báo *</label>
              <input type="text" [(ngModel)]="formTitle" placeholder="Nhập tiêu đề thu hút độc giả..." class="bbe-input">
            </div>

            <div class="bbe-field">
              <label>Tóm tắt mở đầu (Sapo)</label>
              <textarea [(ngModel)]="formSummary" rows="3" placeholder="Đoạn mô tả ngắn hiển thị ngoài danh sách tin tức..." class="bbe-input"></textarea>
            </div>

            <div class="bbe-row-2">
              <div class="bbe-field">
                <label>Danh mục</label>
                <select [(ngModel)]="formCategory" class="bbe-input">
                  <option *ngFor="let c of categories" [value]="c.code">{{ c.label }}</option>
                </select>
              </div>
              <div class="bbe-field">
                <label>Thành phố / Khu vực</label>
                <input type="text" [(ngModel)]="formCity" placeholder="VD: Đà Nẵng, Hà Nội..." class="bbe-input">
              </div>
            </div>

            <div class="bbe-field">
              <label>Thẻ từ khóa (Tags — phân cách dấu phẩy)</label>
              <input type="text" [(ngModel)]="formTags" placeholder="Du lịch, Khách sạn, Ưu đãi..." class="bbe-input">
            </div>

            <div class="bbe-field">
              <label>Ảnh bìa bài báo</label>
              <div class="d-flex gap-2">
                <input type="text" [(ngModel)]="formCoverUrl" placeholder="Dán URL ảnh hoặc tải ảnh lên..." class="bbe-input flex-grow-1">
                <label class="bbe-upload-btn" [class.disabled]="uploadingCover()">
                  <i class="fas" [ngClass]="uploadingCover() ? 'fa-spinner fa-spin' : 'fa-cloud-arrow-up'"></i>
                  <input type="file" accept="image/*" hidden (change)="onUploadCover($event)">
                </label>
              </div>
              <img *ngIf="formCoverUrl" [src]="blogService.resolveMediaUrl(formCoverUrl)" class="bbe-cover-thumb mt-2" alt="Cover preview">
            </div>

            <!-- Agent Paid Package Picker -->
            <div *ngIf="role === 'AGENT' && packages.length > 0" class="bbe-field mt-2">
              <label>Gói đăng bài trả phí (duyệt bởi Admin)</label>
              <div class="d-flex flex-column gap-2">
                <button *ngFor="let pkg of packages"
                        type="button"
                        class="bbe-pkg-option"
                        [class.active]="formPackageCode === pkg.code"
                        (click)="formPackageCode = pkg.code">
                  <div class="d-flex justify-content-between align-items-center w-100">
                    <span class="fw-bold">{{ pkg.name }}</span>
                    <span class="bbe-pkg-price">{{ pkg.priceVnd | number }}đ</span>
                  </div>
                  <div class="bbe-pkg-desc" *ngIf="pkg.description">{{ pkg.description }}</div>
                </button>
              </div>
            </div>

            <!-- Admin Featured Toggle -->
            <div *ngIf="role === 'ADMIN'" class="bbe-field">
              <label class="bbe-check">
                <input type="checkbox" [(ngModel)]="formIsFeatured">
                <span>Ghim bài viết Nổi bật (đầu trang Tin tức)</span>
              </label>
            </div>
          </div>

          <div class="bbe-card mt-3">
            <div class="bbe-card-title"><i class="fas fa-palette"></i> Kiểu dáng tổng thể bài báo</div>
            <div class="bbe-field">
              <label>Font chữ chủ đạo</label>
              <select [(ngModel)]="themeConfig.fontFamily" class="bbe-input">
                <option *ngFor="let f of fontOptions" [value]="f.value">{{ f.label }}</option>
              </select>
            </div>
            <div class="bbe-row-2">
              <div class="bbe-field">
                <label>Cỡ chữ gốc ({{ themeConfig.baseFontSize }}px)</label>
                <input type="range" min="14" max="20" step="1" [(ngModel)]="themeConfig.baseFontSize" class="w-100">
              </div>
              <div class="bbe-field">
                <label>Khổ trình bày</label>
                <select [(ngModel)]="themeConfig.maxWidth" class="bbe-input">
                  <option value="editorial">Tạp chí (680px)</option>
                  <option value="standard">Tiêu chuẩn (780px)</option>
                  <option value="wide">Rộng (980px)</option>
                </select>
              </div>
            </div>
            <div class="bbe-field mb-0">
              <label>Màu nhấn trích dẫn &amp; nút CTA</label>
              <div class="d-flex align-items-center gap-2">
                <input type="color" [(ngModel)]="themeConfig.accentColor" class="bbe-color-inp">
                <span class="small font-monospace opacity-75">{{ themeConfig.accentColor }}</span>
              </div>
            </div>
          </div>
        </aside>

        <!-- RIGHT: DYNAMIC BLOCK BUILDER -->
        <section class="bbe-blocks-col">
          <div class="bbe-palette">
            <span class="bbe-palette-lbl">Thêm khối nội dung:</span>
            <button type="button" (click)="addBlock('heading')"><i class="fas fa-heading"></i> Tiêu đề</button>
            <button type="button" (click)="addBlock('paragraph')"><i class="fas fa-paragraph"></i> Đoạn văn</button>
            <button type="button" (click)="addBlock('image')"><i class="fas fa-image"></i> Ảnh &amp; Vị trí</button>
            <button type="button" (click)="addBlock('quote')"><i class="fas fa-quote-left"></i> Trích dẫn</button>
            <button type="button" (click)="addBlock('callout')"><i class="fas fa-lightbulb"></i> Ghi chú</button>
            <button type="button" (click)="addBlock('cta')"><i class="fas fa-arrow-up-right-from-square"></i> Nút CTA</button>
            <button type="button" (click)="addBlock('divider')"><i class="fas fa-minus"></i> Đường kẻ</button>
          </div>

          <div *ngIf="blocks.length === 0" class="bbe-empty-blocks">
            <i class="fas fa-layer-group mb-2" style="font-size: 1.8rem; opacity: 0.45;"></i>
            <div>Chưa có khối nội dung nào. Hãy nhấn các nút phía trên để bắt đầu dựng bố cục bài báo.</div>
          </div>

          <div class="d-flex flex-column gap-3">
            <div *ngFor="let b of blocks; let idx = index; trackBy: trackByBlockId" class="bbe-block-card">
              <!-- Block Header & Controls -->
              <div class="bbe-block-head">
                <span class="bbe-block-type">
                  <span class="bbe-block-idx">#{{ idx + 1 }}</span>
                  {{ getBlockLabel(b.type) }}
                </span>

                <div class="bbe-block-actions">
                  <button type="button" title="Di chuyển lên" [disabled]="idx === 0" (click)="moveBlock(idx, -1)">
                    <i class="fas fa-arrow-up"></i>
                  </button>
                  <button type="button" title="Di chuyển xuống" [disabled]="idx === blocks.length - 1" (click)="moveBlock(idx, 1)">
                    <i class="fas fa-arrow-down"></i>
                  </button>
                  <button type="button" title="Nhân bản khối" (click)="duplicateBlock(idx)">
                    <i class="far fa-copy"></i>
                  </button>
                  <button type="button" class="danger" title="Xóa khối" (click)="removeBlock(idx)">
                    <i class="fas fa-trash"></i>
                  </button>
                </div>
              </div>

              <!-- Typography Style Toolbar (for text-bearing blocks) -->
              <div *ngIf="b.type === 'heading' || b.type === 'paragraph' || b.type === 'quote' || (b.type === 'image' && (b.imageLayout === 'LEFT' || b.imageLayout === 'RIGHT'))"
                   class="bbe-style-bar">
                <select *ngIf="b.type === 'heading'" [(ngModel)]="b.level" (ngModelChange)="onHeadingLevelChange(b)" class="bbe-mini-sel" title="Cấp tiêu đề">
                  <option [ngValue]="1">H1 Lớn</option>
                  <option [ngValue]="2">H2 Vừa</option>
                  <option [ngValue]="3">H3 Nhỏ</option>
                </select>

                <select [(ngModel)]="b.fontFamily" class="bbe-mini-sel" title="Font chữ">
                  <option *ngFor="let f of fontOptions" [value]="f.value">{{ f.label }}</option>
                </select>

                <div class="bbe-size-ctrl" title="Cỡ chữ (px)">
                  <span>Cỡ</span>
                  <input type="number" min="12" max="48" [(ngModel)]="b.fontSize" class="bbe-mini-num">
                  <span>px</span>
                </div>

                <div class="bbe-btn-group">
                  <button type="button" [class.active]="b.fontWeight === '700' || b.fontWeight === '800'"
                          (click)="b.fontWeight = (b.fontWeight === '700' || b.fontWeight === '800') ? '400' : '700'" title="In đậm">
                    <strong>B</strong>
                  </button>
                  <button type="button" [class.active]="b.fontStyle === 'italic'"
                          (click)="b.fontStyle = b.fontStyle === 'italic' ? 'normal' : 'italic'" title="In nghiêng">
                    <em>I</em>
                  </button>
                  <button type="button" [class.active]="b.textDecoration === 'underline'"
                          (click)="b.textDecoration = b.textDecoration === 'underline' ? 'none' : 'underline'" title="Gạch chân">
                    <u>U</u>
                  </button>
                </div>

                <div class="bbe-btn-group">
                  <button type="button" [class.active]="!b.textAlign || b.textAlign === 'left'" (click)="b.textAlign = 'left'" title="Căn trái">
                    <i class="fas fa-align-left"></i>
                  </button>
                  <button type="button" [class.active]="b.textAlign === 'center'" (click)="b.textAlign = 'center'" title="Căn giữa">
                    <i class="fas fa-align-center"></i>
                  </button>
                  <button type="button" [class.active]="b.textAlign === 'right'" (click)="b.textAlign = 'right'" title="Căn phải">
                    <i class="fas fa-align-right"></i>
                  </button>
                  <button type="button" [class.active]="b.textAlign === 'justify'" (click)="b.textAlign = 'justify'" title="Căn đều">
                    <i class="fas fa-align-justify"></i>
                  </button>
                </div>

                <div class="d-inline-flex align-items-center gap-1" title="Màu chữ">
                  <input type="color" [ngModel]="b.textColor || '#1e293b'" (ngModelChange)="b.textColor = $event" class="bbe-color-inp">
                  <button *ngIf="b.textColor" type="button" class="bbe-reset-color" (click)="b.textColor = ''" title="Đặt lại màu mặc định">×</button>
                </div>
              </div>

              <!-- BLOCK BODY BY TYPE -->
              <div class="bbe-block-body">
                <!-- HEADING -->
                <input *ngIf="b.type === 'heading'"
                       type="text"
                       [(ngModel)]="b.text"
                       placeholder="Nhập tiêu đề mục..."
                       class="bbe-input"
                       [style.font-family]="b.fontFamily || themeConfig.fontFamily"
                       [style.font-size.px]="b.fontSize || 24"
                       [style.font-weight]="b.fontWeight || '700'"
                       [style.font-style]="b.fontStyle || 'normal'"
                       [style.text-decoration]="b.textDecoration || 'none'"
                       [style.text-align]="b.textAlign || 'left'"
                       [style.color]="b.textColor || null">

                <!-- PARAGRAPH / QUOTE / CALLOUT -->
                <textarea *ngIf="b.type === 'paragraph' || b.type === 'quote' || b.type === 'callout'"
                          [(ngModel)]="b.text"
                          [rows]="b.type === 'paragraph' ? 4 : 2"
                          [placeholder]="b.type === 'quote' ? 'Nhập câu trích dẫn ấn tượng...' : b.type === 'callout' ? 'Nhập lưu ý, mẹo du lịch hoặc điểm nhấn...' : 'Nhập nội dung đoạn văn bản...'"
                          class="bbe-input"
                          [style.font-family]="b.fontFamily || themeConfig.fontFamily"
                          [style.font-size.px]="b.fontSize || 16"
                          [style.font-weight]="b.fontWeight || '400'"
                          [style.font-style]="b.fontStyle || 'normal'"
                          [style.text-decoration]="b.textDecoration || 'none'"
                          [style.text-align]="b.textAlign || 'left'"
                          [style.color]="b.textColor || null"></textarea>

                <!-- IMAGE BLOCK (UPLOAD + POSITION + LAYOUT + HEIGHT + RADIUS) -->
                <ng-container *ngIf="b.type === 'image'">
                  <div class="bbe-img-layout-bar">
                    <span class="small fw-semibold opacity-75">Vị trí ảnh:</span>
                    <button *ngFor="let lay of imageLayouts"
                            type="button"
                            [class.active]="(b.imageLayout || 'FULL') === lay.code"
                            (click)="b.imageLayout = lay.code">
                      <i class="fas" [ngClass]="lay.icon"></i> {{ lay.label }}
                    </button>
                  </div>

                  <div class="bbe-row-2 mt-2">
                    <div class="bbe-field mb-0">
                      <label>{{ b.imageLayout === 'GALLERY_2' ? 'Ảnh bên trái (Upload / URL)' : 'Ảnh chính (Upload / URL)' }}</label>
                      <div class="d-flex gap-2">
                        <input type="text" [(ngModel)]="b.imageUrl" placeholder="Dán URL hoặc tải ảnh từ máy..." class="bbe-input flex-grow-1">
                        <label class="bbe-upload-btn" [class.disabled]="uploadingBlockId() === b.id + '_1'">
                          <i class="fas" [ngClass]="uploadingBlockId() === b.id + '_1' ? 'fa-spinner fa-spin' : 'fa-upload'"></i>
                          <input type="file" accept="image/*" hidden (change)="onUploadBlockImage($event, b, 1)">
                        </label>
                      </div>
                    </div>

                    <div *ngIf="b.imageLayout === 'GALLERY_2'" class="bbe-field mb-0">
                      <label>Ảnh bên phải (Upload / URL)</label>
                      <div class="d-flex gap-2">
                        <input type="text" [(ngModel)]="b.imageUrl2" placeholder="Dán URL hoặc tải ảnh 2..." class="bbe-input flex-grow-1">
                        <label class="bbe-upload-btn" [class.disabled]="uploadingBlockId() === b.id + '_2'">
                          <i class="fas" [ngClass]="uploadingBlockId() === b.id + '_2' ? 'fa-spinner fa-spin' : 'fa-upload'"></i>
                          <input type="file" accept="image/*" hidden (change)="onUploadBlockImage($event, b, 2)">
                        </label>
                      </div>
                    </div>

                    <div *ngIf="b.imageLayout !== 'GALLERY_2'" class="bbe-field mb-0">
                      <label>Chú thích ảnh (Caption)</label>
                      <input type="text" [(ngModel)]="b.caption" placeholder="Mô tả ngắn dưới ảnh..." class="bbe-input">
                    </div>
                  </div>

                  <div *ngIf="b.imageLayout === 'GALLERY_2'" class="bbe-field mt-2 mb-0">
                    <label>Chú thích chung cho bộ 2 ảnh</label>
                    <input type="text" [(ngModel)]="b.caption" placeholder="Mô tả cho 2 ảnh song song..." class="bbe-input">
                  </div>

                  <div *ngIf="b.imageLayout === 'LEFT' || b.imageLayout === 'RIGHT'" class="bbe-field mt-2 mb-0">
                    <label>Nội dung văn bản nằm cạnh ảnh ({{ b.imageLayout === 'LEFT' ? 'Bên phải ảnh' : 'Bên trái ảnh' }})</label>
                    <textarea [(ngModel)]="b.sideText" rows="3" placeholder="Viết nội dung song hành bên cạnh ảnh..." class="bbe-input"></textarea>
                  </div>

                  <div class="bbe-row-2 mt-2">
                    <div class="bbe-field mb-0">
                      <label>Chiều cao ảnh: {{ b.imageHeight || 320 }}px</label>
                      <input type="range" min="180" max="520" step="10" [(ngModel)]="b.imageHeight" class="w-100">
                    </div>
                    <div class="bbe-field mb-0">
                      <label>Bo góc: {{ b.borderRadius ?? 14 }}px</label>
                      <input type="range" min="0" max="28" step="2" [(ngModel)]="b.borderRadius" class="w-100">
                    </div>
                  </div>

                  <div *ngIf="b.imageUrl" class="mt-2 d-flex gap-2">
                    <img [src]="blogService.resolveMediaUrl(b.imageUrl)" class="bbe-mini-preview" alt="Preview 1">
                    <img *ngIf="b.imageLayout === 'GALLERY_2' && b.imageUrl2" [src]="blogService.resolveMediaUrl(b.imageUrl2)" class="bbe-mini-preview" alt="Preview 2">
                  </div>
                </ng-container>

                <!-- CTA BLOCK -->
                <div *ngIf="b.type === 'cta'" class="bbe-row-2">
                  <div class="bbe-field mb-0">
                    <label>Nhãn nút bấm</label>
                    <input type="text" [(ngModel)]="b.ctaLabel" placeholder="VD: Đặt phòng ngay tại khách sạn..." class="bbe-input">
                  </div>
                  <div class="bbe-field mb-0">
                    <label>Đường dẫn đích (URL / Route trong sàn)</label>
                    <input type="text" [(ngModel)]="b.ctaUrl" placeholder="VD: /search?city=Đà Nẵng hoặc /hotels/8" class="bbe-input">
                  </div>
                </div>

                <!-- DIVIDER -->
                <div *ngIf="b.type === 'divider'" class="py-1 opacity-75 small text-center">
                  — Đường kẻ phân tách nội dung —
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- LIVE PREVIEW MODE -->
      <div *ngIf="editorView() === 'PREVIEW'" class="bbe-preview-wrap">
        <app-blog-article-renderer
          [title]="formTitle"
          [summary]="formSummary"
          [coverImageUrl]="formCoverUrl"
          [blocks]="blocks"
          [themeConfig]="themeConfig"
          [dark]="theme === 'dark'"
          [previewMode]="true">
        </app-blog-article-renderer>
      </div>
    </div>
  `,
  styles: [`
    .bbe-root {
      --b-bg: #0f172a;
      --b-card: #111c33;
      --b-soft: #1e293b;
      --b-border: rgba(148, 163, 184, 0.22);
      --b-text: #f1f5f9;
      --b-muted: #94a3b8;
      --b-accent: #4f46e5;
      color: var(--b-text);
    }
    .bbe-root.bbe-light {
      --b-bg: #f8fafc;
      --b-card: #ffffff;
      --b-soft: #f1f5f9;
      --b-border: #e2e8f0;
      --b-text: #0f172a;
      --b-muted: #64748b;
    }

    .bbe-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 12px 16px;
      border-radius: 14px;
      background: var(--b-card);
      border: 1px solid var(--b-border);
      margin-bottom: 16px;
    }

    .bbe-mode-tabs {
      display: inline-flex;
      padding: 3px;
      border-radius: 10px;
      background: var(--b-soft);
      gap: 3px;
    }
    .bbe-mode-tabs button {
      border: none;
      background: transparent;
      color: var(--b-muted);
      padding: 6px 13px;
      border-radius: 8px;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
    }
    .bbe-mode-tabs button.active {
      background: var(--b-accent);
      color: #ffffff;
    }

    .bbe-btn-primary, .bbe-btn-outline, .bbe-btn-ghost {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 14px;
      border-radius: 10px;
      font-size: 0.82rem;
      font-weight: 650;
      cursor: pointer;
      border: 1px solid transparent;
    }
    .bbe-btn-primary { background: var(--b-accent); color: #fff; }
    .bbe-btn-primary:hover { background: #4338ca; }
    .bbe-btn-outline { background: transparent; border-color: var(--b-border); color: var(--b-text); }
    .bbe-btn-ghost { background: var(--b-soft); color: var(--b-text); }

    .bbe-grid {
      display: grid;
      grid-template-columns: 350px minmax(0, 1fr);
      gap: 16px;
      align-items: start;
    }

    .bbe-card {
      background: var(--b-card);
      border: 1px solid var(--b-border);
      border-radius: 14px;
      padding: 16px;
    }
    .bbe-card-title {
      font-size: 0.84rem;
      font-weight: 750;
      color: var(--b-text);
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      gap: 7px;
    }
    .bbe-card-title i { color: #6366f1; }

    .bbe-field { margin-bottom: 11px; }
    .bbe-field label {
      display: block;
      font-size: 0.74rem;
      font-weight: 650;
      color: var(--b-muted);
      margin-bottom: 4px;
    }
    .bbe-input {
      width: 100%;
      padding: 8px 11px;
      border-radius: 9px;
      border: 1px solid var(--b-border);
      background: var(--b-soft);
      color: var(--b-text);
      font-size: 0.84rem;
      outline: none;
    }
    .bbe-input:focus { border-color: var(--b-accent); }

    .bbe-row-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }

    .bbe-upload-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 38px;
      height: 36px;
      border-radius: 9px;
      background: rgba(79, 70, 229, 0.14);
      border: 1px solid rgba(99, 102, 241, 0.35);
      color: #6366f1;
      cursor: pointer;
      flex-shrink: 0;
    }
    .bbe-upload-btn:hover { background: #4f46e5; color: #ffffff; }

    .bbe-cover-thumb {
      width: 100%;
      height: 120px;
      object-fit: cover;
      border-radius: 10px;
      border: 1px solid var(--b-border);
    }

    .bbe-pkg-option {
      text-align: left;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--b-border);
      background: var(--b-soft);
      color: var(--b-text);
      cursor: pointer;
      font-size: 0.8rem;
    }
    .bbe-pkg-option.active {
      border-color: #4f46e5;
      background: rgba(79, 70, 229, 0.12);
    }
    .bbe-pkg-price { color: #6366f1; font-weight: 800; }
    .bbe-pkg-desc { font-size: 0.72rem; color: var(--b-muted); margin-top: 3px; }

    .bbe-check {
      display: inline-flex !important;
      align-items: center;
      gap: 8px;
      font-size: 0.8rem !important;
      color: var(--b-text) !important;
      cursor: pointer;
    }

    .bbe-palette {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 7px;
      padding: 11px 14px;
      border-radius: 13px;
      background: var(--b-card);
      border: 1px solid var(--b-border);
      margin-bottom: 14px;
    }
    .bbe-palette-lbl { font-size: 0.76rem; font-weight: 700; color: var(--b-muted); margin-right: 4px; }
    .bbe-palette button {
      border: 1px solid var(--b-border);
      background: var(--b-soft);
      color: var(--b-text);
      padding: 5px 10px;
      border-radius: 8px;
      font-size: 0.76rem;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .bbe-palette button:hover { border-color: #4f46e5; color: #6366f1; }

    .bbe-empty-blocks {
      text-align: center;
      padding: 40px 20px;
      border-radius: 14px;
      border: 1px dashed var(--b-border);
      color: var(--b-muted);
      font-size: 0.86rem;
    }

    .bbe-block-card {
      background: var(--b-card);
      border: 1px solid var(--b-border);
      border-radius: 14px;
      overflow: hidden;
    }
    .bbe-block-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 13px;
      background: var(--b-soft);
      border-bottom: 1px solid var(--b-border);
    }
    .bbe-block-type {
      font-size: 0.76rem;
      font-weight: 750;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .bbe-block-idx {
      background: rgba(79, 70, 229, 0.16);
      color: #6366f1;
      padding: 1px 6px;
      border-radius: 6px;
      font-size: 0.7rem;
    }
    .bbe-block-actions { display: flex; gap: 4px; }
    .bbe-block-actions button {
      width: 27px;
      height: 27px;
      border-radius: 7px;
      border: 1px solid var(--b-border);
      background: var(--b-card);
      color: var(--b-muted);
      font-size: 0.72rem;
      cursor: pointer;
    }
    .bbe-block-actions button:hover:not(:disabled) { color: var(--b-text); border-color: #4f46e5; }
    .bbe-block-actions button.danger:hover { color: #ef4444; border-color: #ef4444; }
    .bbe-block-actions button:disabled { opacity: 0.35; cursor: not-allowed; }

    .bbe-style-bar {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 7px;
      padding: 8px 13px;
      border-bottom: 1px solid var(--b-border);
    }
    .bbe-mini-sel, .bbe-mini-num {
      padding: 4px 7px;
      border-radius: 7px;
      border: 1px solid var(--b-border);
      background: var(--b-soft);
      color: var(--b-text);
      font-size: 0.74rem;
      outline: none;
    }
    .bbe-mini-num { width: 54px; text-align: center; }
    .bbe-size-ctrl { display: inline-flex; align-items: center; gap: 4px; font-size: 0.72rem; color: var(--b-muted); }

    .bbe-btn-group {
      display: inline-flex;
      border: 1px solid var(--b-border);
      border-radius: 7px;
      overflow: hidden;
    }
    .bbe-btn-group button {
      border: none;
      background: var(--b-soft);
      color: var(--b-muted);
      padding: 4px 8px;
      font-size: 0.74rem;
      cursor: pointer;
    }
    .bbe-btn-group button.active { background: #4f46e5; color: #fff; }

    .bbe-color-inp {
      width: 26px;
      height: 26px;
      border: 1px solid var(--b-border);
      border-radius: 6px;
      padding: 1px;
      background: transparent;
      cursor: pointer;
    }
    .bbe-reset-color {
      border: none;
      background: transparent;
      color: var(--b-muted);
      font-weight: 800;
      cursor: pointer;
    }

    .bbe-block-body { padding: 12px 13px; }

    .bbe-img-layout-bar {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }
    .bbe-img-layout-bar button {
      border: 1px solid var(--b-border);
      background: var(--b-soft);
      color: var(--b-muted);
      padding: 4px 9px;
      border-radius: 8px;
      font-size: 0.74rem;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .bbe-img-layout-bar button.active {
      background: #4f46e5;
      border-color: #4f46e5;
      color: #ffffff;
    }

    .bbe-mini-preview {
      width: 120px;
      height: 76px;
      object-fit: cover;
      border-radius: 8px;
      border: 1px solid var(--b-border);
    }

    .bbe-preview-wrap {
      background: var(--b-card);
      border: 1px solid var(--b-border);
      border-radius: 16px;
      padding: 28px 24px;
    }

    @media (max-width: 992px) {
      .bbe-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class BlogBlockEditorComponent implements OnChanges {
  readonly blogService = inject(BlogService);
  private readonly toast = inject(ToastService);

  @Input() role: 'ADMIN' | 'AGENT' = 'ADMIN';
  @Input() theme: 'light' | 'dark' = 'dark';
  @Input() initialPost: BlogPost | null = null;
  @Input() categories: BlogCategorySpec[] = [];
  @Input() packages: BlogPackageSpec[] = [];
  @Input() saving = false;

  @Output() save = new EventEmitter<BlogEditorSubmitEvent>();
  @Output() cancel = new EventEmitter<void>();

  readonly editorView = signal<'EDIT' | 'PREVIEW'>('EDIT');
  readonly uploadingCover = signal(false);
  readonly uploadingBlockId = signal<string | null>(null);

  formTitle = '';
  formSummary = '';
  formCategory = 'NEWS';
  formCity = '';
  formTags = '';
  formCoverUrl = '';
  formIsFeatured = false;
  formPackageCode = 'STANDARD_POST';

  themeConfig: BlogThemeConfig = {
    fontFamily: 'Inter, sans-serif',
    baseFontSize: 16,
    maxWidth: 'standard',
    accentColor: '#4f46e5'
  };

  blocks: BlogBlock[] = [];

  readonly fontOptions = [
    { label: 'Inter (Hiện đại)', value: 'Inter, sans-serif' },
    { label: 'Georgia (Báo chí Serif)', value: 'Georgia, serif' },
    { label: 'Times New Roman', value: '"Times New Roman", serif' },
    { label: 'System Sans', value: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' },
    { label: 'Monospace', value: 'ui-monospace, SFMono-Regular, Menlo, monospace' }
  ];

  readonly imageLayouts: { code: BlogImageLayout; label: string; icon: string }[] = [
    { code: 'FULL', label: 'Tràn viền 100%', icon: 'fa-maximize' },
    { code: 'CENTER', label: 'Căn giữa', icon: 'fa-align-center' },
    { code: 'LEFT', label: 'Ảnh trái + Chữ phải', icon: 'fa-table-columns' },
    { code: 'RIGHT', label: 'Chữ trái + Ảnh phải', icon: 'fa-table-columns' },
    { code: 'GALLERY_2', label: '2 ảnh song song', icon: 'fa-grip' }
  ];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['initialPost'] || changes['role'] || changes['packages']) {
      this.hydrateFromPost();
    }
  }

  private hydrateFromPost(): void {
    if (this.initialPost) {
      this.formTitle = this.initialPost.title || '';
      this.formSummary = this.initialPost.summary || '';
      this.formCategory = this.initialPost.category || (this.role === 'AGENT' ? 'PARTNER_SPOTLIGHT' : 'NEWS');
      this.formCity = this.initialPost.city || '';
      this.formTags = this.initialPost.tags || '';
      this.formCoverUrl = this.initialPost.coverImageUrl || '';
      this.formIsFeatured = !!this.initialPost.isFeatured;
      this.formPackageCode = this.initialPost.packageCode || (this.packages[0]?.code || 'STANDARD_POST');
      this.themeConfig = this.blogService.parseThemeConfig(this.initialPost.themeConfigJson);
      this.blocks = this.blogService.parseBlocks(this.initialPost.blocksJson);
    } else {
      this.formTitle = '';
      this.formSummary = '';
      this.formCategory = this.role === 'AGENT' ? 'PARTNER_SPOTLIGHT' : 'NEWS';
      this.formCity = '';
      this.formTags = '';
      this.formCoverUrl = '';
      this.formIsFeatured = false;
      this.formPackageCode = this.packages[0]?.code || 'STANDARD_POST';
      this.themeConfig = { fontFamily: 'Inter, sans-serif', baseFontSize: 16, maxWidth: 'standard', accentColor: '#4f46e5' };
      this.blocks = [
        this.makeBlock('heading'),
        this.makeBlock('paragraph')
      ];
    }
  }

  trackByBlockId(_index: number, b: BlogBlock): string {
    return b.id;
  }

  getBlockLabel(type: BlogBlockType): string {
    const map: Record<BlogBlockType, string> = {
      heading: 'Tiêu đề',
      paragraph: 'Đoạn văn bản',
      image: 'Hình ảnh & Bố cục',
      quote: 'Trích dẫn nổi bật',
      callout: 'Hộp ghi chú',
      divider: 'Đường phân cách',
      cta: 'Nút kêu gọi hành động (CTA)'
    };
    return map[type] || type;
  }

  private makeBlock(type: BlogBlockType): BlogBlock {
    const id = 'blk-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
    switch (type) {
      case 'heading':
        return { id, type, level: 2, text: '', fontFamily: this.themeConfig.fontFamily, fontSize: 24, fontWeight: '700', fontStyle: 'normal', textDecoration: 'none', textAlign: 'left', textColor: '' };
      case 'paragraph':
        return { id, type, text: '', fontFamily: this.themeConfig.fontFamily, fontSize: this.themeConfig.baseFontSize || 16, fontWeight: '400', fontStyle: 'normal', textDecoration: 'none', textAlign: 'left', textColor: '' };
      case 'image':
        return { id, type, imageLayout: 'FULL', imageUrl: '', imageUrl2: '', imageHeight: 340, borderRadius: 14, caption: '', sideText: '', fontFamily: this.themeConfig.fontFamily, fontSize: 16, textAlign: 'left' };
      case 'quote':
        return { id, type, text: '', fontFamily: 'Georgia, serif', fontSize: 19, fontWeight: '500', fontStyle: 'italic', textAlign: 'center', textColor: '' };
      case 'callout':
        return { id, type, text: '', fontSize: 15, textAlign: 'left' };
      case 'cta':
        return { id, type, ctaLabel: 'Khám phá & Đặt phòng ngay', ctaUrl: '/search', textAlign: 'center' };
      default:
        return { id, type: 'divider' };
    }
  }

  addBlock(type: BlogBlockType): void {
    this.blocks = [...this.blocks, this.makeBlock(type)];
  }

  moveBlock(idx: number, delta: -1 | 1): void {
    const target = idx + delta;
    if (target < 0 || target >= this.blocks.length) return;
    const copy = [...this.blocks];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    this.blocks = copy;
  }

  duplicateBlock(idx: number): void {
    const src = this.blocks[idx];
    const clone: BlogBlock = { ...src, id: 'blk-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) };
    const copy = [...this.blocks];
    copy.splice(idx + 1, 0, clone);
    this.blocks = copy;
  }

  removeBlock(idx: number): void {
    this.blocks = this.blocks.filter((_, i) => i !== idx);
  }

  onHeadingLevelChange(b: BlogBlock): void {
    b.fontSize = b.level === 1 ? 30 : b.level === 3 ? 20 : 24;
  }

  onUploadCover(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.uploadingCover.set(true);
    this.blogService.uploadImage(file).subscribe({
      next: res => {
        this.formCoverUrl = res.url;
        this.uploadingCover.set(false);
        this.toast.success('Đã tải ảnh bìa lên thành công!');
      },
      error: err => {
        this.uploadingCover.set(false);
        this.toast.error(err?.error?.message || 'Không thể tải ảnh bìa lên.');
      }
    });
  }

  onUploadBlockImage(event: Event, b: BlogBlock, slot: 1 | 2): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const key = b.id + '_' + slot;
    this.uploadingBlockId.set(key);
    this.blogService.uploadImage(file).subscribe({
      next: res => {
        if (slot === 1) b.imageUrl = res.url;
        else b.imageUrl2 = res.url;
        this.uploadingBlockId.set(null);
        this.toast.success('Đã tải ảnh bài viết lên!');
      },
      error: err => {
        this.uploadingBlockId.set(null);
        this.toast.error(err?.error?.message || 'Lỗi tải ảnh lên.');
      }
    });
  }

  emitSave(mode: 'DRAFT' | 'PUBLISH' | 'SUBMIT_PAID'): void {
    if (!this.formTitle.trim()) {
      this.toast.warning('Vui lòng nhập tiêu đề bài báo!');
      return;
    }
    this.save.emit({
      mode,
      payload: {
        title: this.formTitle.trim(),
        summary: this.formSummary.trim(),
        coverImageUrl: this.formCoverUrl.trim(),
        category: this.formCategory,
        city: this.formCity.trim(),
        tags: this.formTags.trim(),
        isFeatured: this.formIsFeatured,
        packageCode: this.formPackageCode,
        blocksJson: JSON.stringify(this.blocks),
        themeConfigJson: JSON.stringify(this.themeConfig),
        status: mode === 'PUBLISH' ? 'PUBLISHED' : 'DRAFT'
      }
    });
  }
}
