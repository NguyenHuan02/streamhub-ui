import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { BlogBlock, BlogService, BlogThemeConfig } from '../../../core/services/blog.service';

@Component({
  selector: 'app-blog-article-renderer',
  standalone: true,
  imports: [CommonModule],
  template: `
    <article
      class="bar-article"
      [class.bar-dark]="dark"
      [class.bar-wide]="themeConfig?.maxWidth === 'wide'"
      [class.bar-editorial]="themeConfig?.maxWidth === 'editorial'"
      [style.font-family]="themeConfig?.fontFamily || 'Inter, sans-serif'"
      [style.font-size.px]="themeConfig?.baseFontSize || 16"
    >
      <div *ngIf="coverImageUrl && !hideCover" class="bar-cover-wrap">
        <img [src]="blogService.resolveMediaUrl(coverImageUrl)" [alt]="title || 'Ảnh bìa bài báo'" class="bar-cover-img">
      </div>

      <h1 *ngIf="title && !hideHeader" class="bar-title">{{ title }}</h1>
      <p *ngIf="summary && !hideHeader" class="bar-summary">{{ summary }}</p>

      <div class="bar-blocks">
        <ng-container *ngFor="let b of blocks">
          <!-- HEADING -->
          <ng-container *ngIf="b.type === 'heading'">
            <div
              [attr.id]="'sec-' + b.id"
              class="bar-heading"
              [style.font-family]="b.fontFamily || themeConfig?.fontFamily || 'Inter, sans-serif'"
              [style.font-size.px]="(b.fontSize || (b.level === 1 ? 30 : b.level === 3 ? 20 : 24)) + fontScaleOffset"
              [style.font-weight]="b.fontWeight || '700'"
              [style.font-style]="b.fontStyle || 'normal'"
              [style.text-decoration]="b.textDecoration || 'none'"
              [style.text-align]="b.textAlign || 'left'"
              [style.color]="resolveSafeTextColor(b.textColor)"
            >
              {{ b.text }}
            </div>
          </ng-container>

          <!-- PARAGRAPH -->
          <ng-container *ngIf="b.type === 'paragraph'">
            <p
              class="bar-paragraph"
              [style.font-family]="b.fontFamily || themeConfig?.fontFamily || 'Inter, sans-serif'"
              [style.font-size.px]="(b.fontSize || themeConfig?.baseFontSize || 16) + fontScaleOffset"
              [style.font-weight]="b.fontWeight || '400'"
              [style.font-style]="b.fontStyle || 'normal'"
              [style.text-decoration]="b.textDecoration || 'none'"
              [style.text-align]="b.textAlign || 'left'"
              [style.color]="resolveSafeTextColor(b.textColor)"
            >{{ b.text }}</p>
          </ng-container>

          <!-- IMAGE (FULL / CENTER / LEFT / RIGHT / GALLERY_2) -->
          <ng-container *ngIf="b.type === 'image'">
            <!-- FULL or CENTER -->
            <figure *ngIf="!b.imageLayout || b.imageLayout === 'FULL' || b.imageLayout === 'CENTER'"
                    class="bar-figure"
                    [class.bar-fig-center]="b.imageLayout === 'CENTER'">
              <img *ngIf="b.imageUrl"
                   [src]="blogService.resolveMediaUrl(b.imageUrl)"
                   [alt]="b.caption || 'Hình ảnh bài viết'"
                   class="bar-img"
                   [style.height.px]="b.imageHeight || 360"
                   [style.border-radius.px]="b.borderRadius ?? 14">
              <figcaption *ngIf="b.caption" class="bar-caption">{{ b.caption }}</figcaption>
            </figure>

            <!-- LEFT or RIGHT (Magazine Split) -->
            <div *ngIf="b.imageLayout === 'LEFT' || b.imageLayout === 'RIGHT'"
                 class="bar-split"
                 [class.bar-split-reverse]="b.imageLayout === 'RIGHT'">
              <figure class="bar-split-media">
                <img *ngIf="b.imageUrl"
                     [src]="blogService.resolveMediaUrl(b.imageUrl)"
                     [alt]="b.caption || 'Hình ảnh'"
                     class="bar-img"
                     [style.height.px]="b.imageHeight || 280"
                     [style.border-radius.px]="b.borderRadius ?? 14">
                <figcaption *ngIf="b.caption" class="bar-caption">{{ b.caption }}</figcaption>
              </figure>
              <div class="bar-split-text"
                   [style.font-family]="b.fontFamily || themeConfig?.fontFamily || 'Inter, sans-serif'"
                   [style.font-size.px]="b.fontSize || themeConfig?.baseFontSize || 16"
                   [style.text-align]="b.textAlign || 'left'"
                   [style.color]="resolveSafeTextColor(b.textColor)">
                {{ b.sideText || b.text || '' }}
              </div>
            </div>

            <!-- GALLERY_2 -->
            <div *ngIf="b.imageLayout === 'GALLERY_2'" class="bar-gallery-2">
              <figure class="bar-figure mb-0">
                <img *ngIf="b.imageUrl"
                     [src]="blogService.resolveMediaUrl(b.imageUrl)"
                     [alt]="b.caption || 'Ảnh 1'"
                     class="bar-img"
                     [style.height.px]="b.imageHeight || 260"
                     [style.border-radius.px]="b.borderRadius ?? 14">
              </figure>
              <figure class="bar-figure mb-0">
                <img *ngIf="b.imageUrl2"
                     [src]="blogService.resolveMediaUrl(b.imageUrl2)"
                     [alt]="b.caption || 'Ảnh 2'"
                     class="bar-img"
                     [style.height.px]="b.imageHeight || 260"
                     [style.border-radius.px]="b.borderRadius ?? 14">
              </figure>
              <div *ngIf="b.caption" class="bar-caption bar-gallery-cap">{{ b.caption }}</div>
            </div>
          </ng-container>

          <!-- QUOTE -->
          <blockquote *ngIf="b.type === 'quote'"
                      class="bar-quote"
                      [style.border-left-color]="themeConfig?.accentColor || '#4f46e5'"
                      [style.font-family]="b.fontFamily || 'Georgia, serif'"
                      [style.font-size.px]="b.fontSize || 19"
                      [style.text-align]="b.textAlign || 'left'"
                      [style.color]="resolveSafeTextColor(b.textColor)">
            “{{ b.text }}”
          </blockquote>

          <!-- CALLOUT -->
          <div *ngIf="b.type === 'callout'"
               class="bar-callout"
               [style.font-size.px]="b.fontSize || 15"
               [style.text-align]="b.textAlign || 'left'">
            <i class="fas fa-circle-info bar-callout-ico"></i>
            <div>{{ b.text }}</div>
          </div>

          <!-- DIVIDER -->
          <hr *ngIf="b.type === 'divider'" class="bar-divider">

          <!-- CTA BUTTON -->
          <div *ngIf="b.type === 'cta'" class="bar-cta-wrap" [style.text-align]="b.textAlign || 'center'">
            <button type="button"
                    class="bar-cta-btn"
                    [style.background]="themeConfig?.accentColor || '#4f46e5'"
                    (click)="navigateCta(b.ctaUrl)">
              <span>{{ b.ctaLabel || 'Khám phá ngay' }}</span>
              <i class="fas fa-arrow-right"></i>
            </button>
          </div>
        </ng-container>
      </div>
    </article>
  `,
  styles: [`
    .bar-article {
      max-width: 780px;
      margin: 0 auto;
      color: #1e293b;
      line-height: 1.75;
    }
    .bar-article.bar-wide { max-width: 980px; }
    .bar-article.bar-editorial { max-width: 680px; }
    .bar-article.bar-dark { color: #e2e8f0; }

    .bar-cover-wrap {
      margin-bottom: 24px;
      border-radius: 18px;
      overflow: hidden;
      border: 1px solid #e2e8f0;
    }
    .bar-dark .bar-cover-wrap { border-color: rgba(148,163,184,0.2); }
    .bar-cover-img {
      width: 100%;
      max-height: 440px;
      object-fit: cover;
      display: block;
    }

    .bar-title {
      font-size: 2rem;
      font-weight: 800;
      letter-spacing: -0.025em;
      line-height: 1.25;
      color: #0f172a;
      margin: 0 0 12px;
    }
    .bar-dark .bar-title { color: #f8fafc; }

    .bar-summary {
      font-size: 1.08rem;
      line-height: 1.65;
      color: #475569;
      margin: 0 0 26px;
      padding-bottom: 20px;
      border-bottom: 1px solid #e2e8f0;
    }
    .bar-dark .bar-summary { color: #94a3b8; border-bottom-color: rgba(148,163,184,0.2); }

    .bar-blocks {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .bar-heading {
      color: #0f172a;
      line-height: 1.32;
      margin-top: 6px;
    }
    .bar-dark .bar-heading { color: #f8fafc; }

    .bar-paragraph {
      margin: 0;
      white-space: pre-line;
      color: #334155;
    }
    .bar-dark .bar-paragraph { color: #cbd5e1; }

    .bar-figure { margin: 4px 0; }
    .bar-fig-center { max-width: 76%; margin: 4px auto; }
    .bar-img {
      width: 100%;
      object-fit: cover;
      display: block;
      border: 1px solid rgba(148, 163, 184, 0.22);
    }
    .bar-caption {
      font-size: 0.82rem;
      color: #64748b;
      text-align: center;
      margin-top: 8px;
      font-style: italic;
    }
    .bar-dark .bar-caption { color: #94a3b8; }

    .bar-split {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 22px;
      align-items: center;
    }
    .bar-split.bar-split-reverse .bar-split-media { order: 2; }
    .bar-split.bar-split-reverse .bar-split-text { order: 1; }
    .bar-split-media { margin: 0; }
    .bar-split-text {
      white-space: pre-line;
      line-height: 1.72;
      color: #334155;
    }
    .bar-dark .bar-split-text { color: #cbd5e1; }

    .bar-gallery-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }
    .bar-gallery-cap { grid-column: 1 / -1; margin-top: 0; }

    .bar-quote {
      margin: 6px 0;
      padding: 18px 22px;
      border-left: 4px solid #4f46e5;
      background: #f8fafc;
      border-radius: 0 12px 12px 0;
      font-style: italic;
      color: #0f172a;
    }
    .bar-dark .bar-quote {
      background: rgba(99, 102, 241, 0.1);
      color: #f1f5f9;
    }

    .bar-callout {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 15px 18px;
      border-radius: 12px;
      background: #eef2ff;
      border: 1px solid #c7d2fe;
      color: #1e293b;
      white-space: pre-line;
    }
    .bar-callout-ico { color: #4f46e5; margin-top: 4px; font-size: 1rem; flex-shrink: 0; }
    .bar-dark .bar-callout {
      background: rgba(99, 102, 241, 0.14);
      border-color: rgba(129, 140, 248, 0.3);
      color: #e2e8f0;
    }
    .bar-dark .bar-callout-ico { color: #818cf8; }

    .bar-divider {
      border: none;
      border-top: 1px solid #e2e8f0;
      margin: 8px 0;
    }
    .bar-dark .bar-divider { border-top-color: rgba(148,163,184,0.22); }

    .bar-cta-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 11px 22px;
      border-radius: 11px;
      border: none;
      color: #ffffff;
      font-size: 0.92rem;
      font-weight: 700;
      cursor: pointer;
      transition: opacity 0.15s, transform 0.15s;
    }
    .bar-cta-btn:hover { opacity: 0.92; transform: translateY(-1px); }

    @media (max-width: 768px) {
      .bar-split, .bar-gallery-2 { grid-template-columns: 1fr; }
      .bar-split.bar-split-reverse .bar-split-media,
      .bar-split.bar-split-reverse .bar-split-text { order: initial; }
      .bar-fig-center { max-width: 100%; }
      .bar-title { font-size: 1.55rem; }
    }
  `]
})
export class BlogArticleRendererComponent {
  readonly blogService = inject(BlogService);
  private readonly router = inject(Router);

  @Input() title = '';
  @Input() summary = '';
  @Input() coverImageUrl = '';
  @Input() blocks: BlogBlock[] = [];
  @Input() themeConfig: BlogThemeConfig | null | undefined = {};
  @Input() dark = false;
  @Input() previewMode = false;
  @Input() hideHeader = false;
  @Input() hideCover = false;
  @Input() fontScaleOffset = 0;

  resolveSafeTextColor(hex?: string | null): string | null {
    if (!hex || !hex.trim()) return null;
    const raw = hex.trim();
    if (!this.dark) return raw;
    // In Dark Mode, automatically skip dark custom hex colors so text never becomes unreadable on dark slate
    const m = /^#([0-9a-fA-F]{6})$/.exec(raw);
    if (m) {
      const r = parseInt(m[1].slice(0, 2), 16);
      const g = parseInt(m[1].slice(2, 4), 16);
      const b = parseInt(m[1].slice(4, 6), 16);
      const luminance = (0.299 * r + 0.587 * g + 0.114 * b);
      if (luminance < 110) return null;
    }
    return raw;
  }

  navigateCta(url?: string): void {
    if (this.previewMode || !url) return;
    if (url.startsWith('http://') || url.startsWith('https://')) {
      window.open(url, '_blank');
    } else {
      this.router.navigateByUrl(url);
    }
  }
}
