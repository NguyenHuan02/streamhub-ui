import { Component, EventEmitter, HostListener, Input, OnChanges, OnDestroy, Output, SimpleChanges, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface GalleryPhotoItem {
  url: string;
  name?: string;
}

@Component({
  selector: 'app-photo-gallery-modal',
  standalone: true,
  imports: [CommonModule],
  styles: [`
    /* ===== FULLSCREEN GALLERY SHEET (GRID MODE — AIRBNB EDITORIAL STYLE) ===== */
    .pg-sheet {
      position: fixed;
      inset: 0;
      z-index: 10050;
      background: #ffffff;
      color: #0f172a;
      display: flex;
      flex-direction: column;
      font-family: -apple-system, BlinkMacSystemFont, 'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif;
      animation: pgSlideUp 0.24s cubic-bezier(0.16, 1, 0.3, 1) both;
    }
    @keyframes pgSlideUp {
      from { opacity: 0; transform: translateY(18px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .pg-topbar {
      height: 62px;
      padding: 0 24px;
      border-bottom: 1px solid #f1f5f9;
      background: rgba(255, 255, 255, 0.94);
      backdrop-filter: blur(12px);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-shrink: 0;
    }
    .pg-back-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 7px 14px;
      border-radius: 999px;
      border: 1px solid #e2e8f0;
      background: #ffffff;
      color: #0f172a;
      font-size: 0.84rem;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s, border-color 0.15s;
    }
    .pg-back-btn:hover { background: #f8fafc; border-color: #cbd5e1; }

    .pg-topbar-center {
      text-align: center;
      min-width: 0;
      flex: 1;
    }
    .pg-title {
      font-size: 0.95rem;
      font-weight: 700;
      color: #0f172a;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .pg-subtitle {
      font-size: 0.75rem;
      color: #64748b;
    }

    .pg-mode-switch {
      display: inline-flex;
      padding: 3px;
      border-radius: 10px;
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      gap: 3px;
      flex-shrink: 0;
    }
    .pg-mode-switch button {
      border: none;
      background: transparent;
      color: #64748b;
      padding: 5px 12px;
      border-radius: 7px;
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.15s;
    }
    .pg-mode-switch button.active {
      background: #ffffff;
      color: #0f172a;
      box-shadow: 0 1px 4px rgba(15, 23, 42, 0.1);
    }

    /* Editorial Scrollable Magazine Grid */
    .pg-grid-scroll {
      flex: 1;
      overflow-y: auto;
      padding: 28px 24px 72px;
      background: #ffffff;
    }
    .pg-grid-wrap {
      max-width: 920px;
      margin: 0 auto;
    }
    .pg-video-banner {
      margin-bottom: 24px;
      border-radius: 16px;
      overflow: hidden;
      background: #09090b;
      border: 1px solid #e2e8f0;
    }
    .pg-video-banner video {
      width: 100%;
      max-height: 460px;
      display: block;
      object-fit: contain;
    }
    .pg-video-cap {
      padding: 10px 16px;
      background: #f8fafc;
      font-size: 0.8rem;
      font-weight: 600;
      color: #334155;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .pg-mosaic {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    .pg-item {
      position: relative;
      border-radius: 14px;
      overflow: hidden;
      background: #f1f5f9;
      cursor: pointer;
      aspect-ratio: 4 / 3;
    }
    .pg-item.wide {
      grid-column: span 2;
      aspect-ratio: 16 / 9.4;
    }
    .pg-item img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), filter 0.25s ease;
    }
    .pg-item:hover img {
      transform: scale(1.025);
      filter: brightness(0.95);
    }
    .pg-item-caption {
      position: absolute;
      left: 12px;
      bottom: 12px;
      padding: 5px 11px;
      border-radius: 999px;
      background: rgba(15, 23, 42, 0.72);
      backdrop-filter: blur(8px);
      color: #ffffff;
      font-size: 0.74rem;
      font-weight: 500;
      max-width: calc(100% - 24px);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      opacity: 0.92;
      transition: opacity 0.18s;
    }
    .pg-item:hover .pg-item-caption { opacity: 1; }

    /* ===== CINEMA SINGLE-PHOTO LIGHTBOX (VIEWER MODE) ===== */
    .pg-viewer {
      position: fixed;
      inset: 0;
      z-index: 10060;
      background: #09090b;
      color: #f8fafc;
      display: flex;
      flex-direction: column;
      font-family: -apple-system, BlinkMacSystemFont, 'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif;
      animation: pgFade 0.18s ease both;
    }
    @keyframes pgFade {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .pg-viewer-bar {
      height: 62px;
      padding: 0 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-shrink: 0;
    }
    .pg-viewer-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 7px 14px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: rgba(255, 255, 255, 0.06);
      color: #f8fafc;
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s, border-color 0.15s;
    }
    .pg-viewer-btn:hover {
      background: rgba(255, 255, 255, 0.14);
      border-color: rgba(255, 255, 255, 0.28);
    }
    .pg-viewer-counter {
      font-size: 0.86rem;
      font-weight: 600;
      color: #e2e8f0;
      letter-spacing: 0.02em;
    }

    .pg-viewer-stage {
      flex: 1;
      min-height: 0;
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 8px 72px;
    }
    .pg-viewer-img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      border-radius: 10px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
      user-select: none;
    }
    .pg-viewer-caption {
      margin-top: 12px;
      font-size: 0.84rem;
      color: #cbd5e1;
      text-align: center;
    }

    .pg-nav-arrow {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      width: 44px;
      height: 44px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(24, 24, 27, 0.72);
      backdrop-filter: blur(8px);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
      cursor: pointer;
      transition: background 0.15s, transform 0.15s;
    }
    .pg-nav-arrow:hover {
      background: #ffffff;
      color: #09090b;
      transform: translateY(-50%) scale(1.06);
    }
    .pg-nav-arrow.prev { left: 20px; }
    .pg-nav-arrow.next { right: 20px; }

    .pg-filmstrip {
      padding: 12px 24px 18px;
      display: flex;
      justify-content: center;
      gap: 8px;
      overflow-x: auto;
      flex-shrink: 0;
    }
    .pg-filmstrip::-webkit-scrollbar { height: 4px; }
    .pg-filmstrip::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.2); border-radius: 99px; }
    .pg-thumb {
      width: 68px;
      height: 48px;
      padding: 0;
      border-radius: 8px;
      overflow: hidden;
      border: 2px solid transparent;
      background: #18181b;
      opacity: 0.45;
      cursor: pointer;
      flex-shrink: 0;
      transition: opacity 0.15s, border-color 0.15s, transform 0.15s;
    }
    .pg-thumb:hover { opacity: 0.85; }
    .pg-thumb.active {
      border-color: #ffffff;
      opacity: 1;
      transform: translateY(-2px);
    }
    .pg-thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    @media (max-width: 768px) {
      .pg-topbar { padding: 0 14px; }
      .pg-grid-scroll { padding: 16px 14px 56px; }
      .pg-mosaic { grid-template-columns: 1fr; gap: 10px; }
      .pg-item.wide { grid-column: span 1; aspect-ratio: 4 / 3; }
      .pg-viewer-stage { padding: 8px 16px; }
      .pg-nav-arrow { width: 38px; height: 38px; }
      .pg-nav-arrow.prev { left: 10px; }
      .pg-nav-arrow.next { right: 10px; }
    }
  `],
  template: `
    <!-- MODE 1: FULL-PAGE EDITORIAL PHOTO TOUR (GRID) -->
    <div *ngIf="open && mode() === 'GRID'" class="pg-sheet" role="dialog" aria-modal="true">
      <header class="pg-topbar">
        <button type="button" class="pg-back-btn" (click)="handleClose()">
          <i class="fas fa-arrow-left"></i>
          <span>Quay lại</span>
        </button>

        <div class="pg-topbar-center">
          <div class="pg-title">{{ title || 'Thư viện hình ảnh' }}</div>
          <div class="pg-subtitle">{{ photos.length }} hình ảnh thực tế</div>
        </div>

        <div class="pg-mode-switch">
          <button type="button" [class.active]="mode() === 'GRID'" (click)="mode.set('GRID')">
            <i class="fas fa-grip"></i>
            <span class="d-none d-sm-inline">Lưới ảnh</span>
          </button>
          <button type="button" [class.active]="mode() === 'VIEWER'" (click)="openViewerAt(currentIndex())">
            <i class="fas fa-expand"></i>
            <span class="d-none d-sm-inline">Xem lớn</span>
          </button>
        </div>
      </header>

      <div class="pg-grid-scroll">
        <div class="pg-grid-wrap">
          <!-- Optional Video Tour Section -->
          <div *ngIf="videoUrl" class="pg-video-banner">
            <video [src]="videoUrl" controls playsinline></video>
            <div class="pg-video-cap">
              <i class="fas fa-video"></i>
              <span>Video Tour · {{ title }}</span>
            </div>
          </div>

          <!-- Alternating Editorial Magazine Grid (1 wide, 2 paired, repeat) -->
          <div class="pg-mosaic">
            <div *ngFor="let p of photos; let idx = index"
                 class="pg-item"
                 [class.wide]="isWideTile(idx)"
                 (click)="openViewerAt(idx)">
              <img [src]="p.url" [alt]="p.name || ('Ảnh ' + (idx + 1))" loading="lazy">
              <div class="pg-item-caption">
                {{ (idx + 1) < 10 ? ('0' + (idx + 1)) : (idx + 1) }} · {{ p.name || 'Không gian phòng' }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- MODE 2: CINEMA SINGLE-PHOTO VIEWER -->
    <div *ngIf="open && mode() === 'VIEWER'" class="pg-viewer" role="dialog" aria-modal="true">
      <header class="pg-viewer-bar">
        <button type="button" class="pg-viewer-btn" (click)="mode.set('GRID')">
          <i class="fas fa-grip"></i>
          <span>Tất cả ảnh ({{ photos.length }})</span>
        </button>

        <div class="pg-viewer-counter">
          {{ currentIndex() + 1 }} / {{ photos.length }}
        </div>

        <button type="button" class="pg-viewer-btn" (click)="handleClose()">
          <i class="fas fa-xmark"></i>
          <span class="d-none d-sm-inline">Đóng</span>
        </button>
      </header>

      <div class="pg-viewer-stage" (click)="handleClose()">
        <button *ngIf="photos.length > 1" type="button" class="pg-nav-arrow prev"
                (click)="$event.stopPropagation(); step(-1)" aria-label="Ảnh trước">
          <i class="fas fa-chevron-left"></i>
        </button>

        <img *ngIf="photos[currentIndex()] as active"
             [src]="active.url"
             [alt]="active.name || title"
             class="pg-viewer-img"
             (click)="$event.stopPropagation()">

        <div *ngIf="photos[currentIndex()] as active" class="pg-viewer-caption" (click)="$event.stopPropagation()">
          {{ active.name || title }}
        </div>

        <button *ngIf="photos.length > 1" type="button" class="pg-nav-arrow next"
                (click)="$event.stopPropagation(); step(1)" aria-label="Ảnh tiếp theo">
          <i class="fas fa-chevron-right"></i>
        </button>
      </div>

      <div *ngIf="photos.length > 1" class="pg-filmstrip">
        <button type="button"
                *ngFor="let p of photos; let idx = index"
                class="pg-thumb"
                [class.active]="currentIndex() === idx"
                (click)="currentIndex.set(idx)">
          <img [src]="p.url" [alt]="p.name || ('Ảnh ' + (idx + 1))">
        </button>
      </div>
    </div>
  `
})
export class PhotoGalleryModalComponent implements OnChanges, OnDestroy {
  @Input() open = false;
  @Input() photos: GalleryPhotoItem[] = [];
  @Input() title = '';
  @Input() videoUrl?: string;
  @Input() initialIndex = 0;
  @Input() initialMode: 'GRID' | 'VIEWER' = 'GRID';
  @Output() closed = new EventEmitter<void>();

  readonly mode = signal<'GRID' | 'VIEWER'>('GRID');
  readonly currentIndex = signal<number>(0);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']) {
      if (this.open) {
        this.mode.set(this.initialMode || 'GRID');
        const safeIdx = Math.max(0, Math.min(this.initialIndex || 0, Math.max(0, this.photos.length - 1)));
        this.currentIndex.set(safeIdx);
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    }
    if (changes['initialIndex'] && this.open) {
      const safeIdx = Math.max(0, Math.min(this.initialIndex || 0, Math.max(0, this.photos.length - 1)));
      this.currentIndex.set(safeIdx);
    }
  }

  ngOnDestroy(): void {
    document.body.style.overflow = '';
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(ev: KeyboardEvent): void {
    if (!this.open) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      if (this.mode() === 'VIEWER' && this.initialMode === 'GRID') {
        this.mode.set('GRID');
      } else {
        this.handleClose();
      }
    } else if (this.mode() === 'VIEWER' && ev.key === 'ArrowRight') {
      ev.preventDefault();
      this.step(1);
    } else if (this.mode() === 'VIEWER' && ev.key === 'ArrowLeft') {
      ev.preventDefault();
      this.step(-1);
    }
  }

  isWideTile(idx: number): boolean {
    // Magazine rhythm: index 0, 3, 6... are full-width; pairs (1,2), (4,5)... sit side-by-side
    // If last item is an orphan in a pair, make it wide too so there's never an awkward empty half-row!
    if (idx % 3 === 0) return true;
    if (idx === this.photos.length - 1 && idx % 3 === 1) return true;
    return false;
  }

  openViewerAt(idx: number): void {
    this.currentIndex.set(Math.max(0, Math.min(idx, Math.max(0, this.photos.length - 1))));
    this.mode.set('VIEWER');
  }

  step(delta: number): void {
    const n = this.photos.length;
    if (n <= 1) return;
    this.currentIndex.set((this.currentIndex() + delta + n) % n);
  }

  handleClose(): void {
    document.body.style.overflow = '';
    this.closed.emit();
  }
}
