import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export const STANDARD_PAGE_SIZE_OPTIONS = [5, 10, 20, 50, 100];

export function slicePage<T>(items: T[] | null | undefined, pageIndex: number, pageSize: number): T[] {
  const list = items || [];
  const size = Number(pageSize) || 10;
  const totalPages = Math.max(1, Math.ceil(list.length / size));
  const safePage = Math.min(Math.max(0, pageIndex), totalPages - 1);
  const start = safePage * size;
  return list.slice(start, start + size);
}

@Component({
  selector: 'app-table-pagination',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    :host {
      display: block;
      width: 100%;
    }

    .uni-pagination-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding: 11px 16px;
      border-top: 1px solid rgba(148, 163, 184, 0.14);
      background: rgba(15, 23, 42, 0.42);
      border-radius: 0 0 14px 14px;
      font-size: 0.76rem;
      color: #94a3b8;
    }

    /* Left: Page size & record counter */
    .uni-meta-group {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    .uni-size-box {
      display: inline-flex;
      align-items: center;
      gap: 7px;
    }

    .uni-size-label {
      color: #94a3b8;
      font-weight: 600;
      white-space: nowrap;
    }

    .uni-page-select {
      width: 108px;
      height: 30px;
      padding: 2px 26px 2px 10px;
      border-radius: 8px;
      background-color: rgba(30, 41, 59, 0.85);
      border: 1px solid rgba(148, 163, 184, 0.22);
      color: #f8fafc;
      font-size: 0.75rem;
      font-weight: 700;
      cursor: pointer;
      transition: border-color 0.16s ease, box-shadow 0.16s ease;
    }

    .uni-page-select:hover {
      border-color: rgba(129, 140, 248, 0.5);
    }

    .uni-page-select:focus {
      border-color: #6366f1;
      outline: none;
      box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.22);
    }

    .uni-meta-dot {
      width: 1px;
      height: 14px;
      background: rgba(148, 163, 184, 0.2);
    }

    .uni-summary-text {
      font-variant-numeric: tabular-nums;
      color: #94a3b8;
    }

    .uni-summary-text strong {
      color: #f1f5f9;
      font-weight: 700;
    }

    /* Right: Sleek Segmented Pager Capsule */
    .uni-pager-shell {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 3px;
      border-radius: 10px;
      background: rgba(15, 23, 42, 0.72);
      border: 1px solid rgba(148, 163, 184, 0.18);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.03);
    }

    .uni-nav-sep {
      width: 1px;
      height: 16px;
      background: rgba(148, 163, 184, 0.16);
      margin: 0 2px;
      flex-shrink: 0;
    }

    /* Navigation Buttons: First, Prev, Next, Last */
    .uni-nav-btn {
      height: 28px;
      border-radius: 7px;
      border: 1px solid transparent;
      background: rgba(30, 41, 59, 0.55);
      color: #cbd5e1;
      font-size: 0.74rem;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      cursor: pointer;
      user-select: none;
      transition: all 0.16s cubic-bezier(0.16, 1, 0.3, 1);
      padding: 0;
      line-height: 1;
    }

    .uni-nav-btn.uni-edge-btn {
      width: 28px;
    }

    .uni-nav-btn.uni-step-btn {
      padding: 0 10px;
    }

    .uni-nav-btn svg {
      width: 14px;
      height: 14px;
      flex-shrink: 0;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
      fill: none;
      transition: transform 0.16s ease;
    }

    .uni-nav-btn:hover:not(:disabled) {
      background: rgba(99, 102, 241, 0.16);
      border-color: rgba(129, 140, 248, 0.38);
      color: #ffffff;
    }

    .uni-nav-btn.uni-prev-btn:hover:not(:disabled) svg {
      transform: translateX(-1.5px);
    }

    .uni-nav-btn.uni-next-btn:hover:not(:disabled) svg {
      transform: translateX(1.5px);
    }

    .uni-nav-btn:active:not(:disabled) {
      transform: scale(0.95);
    }

    .uni-nav-btn:disabled {
      opacity: 0.3;
      background: transparent;
      border-color: transparent;
      color: #64748b;
      cursor: not-allowed;
    }

    /* Numeric Page Pills */
    .uni-page-nums {
      display: inline-flex;
      align-items: center;
      gap: 2px;
    }

    .uni-num-btn {
      min-width: 28px;
      height: 28px;
      padding: 0 7px;
      border-radius: 7px;
      border: 1px solid transparent;
      background: transparent;
      color: #94a3b8;
      font-size: 0.75rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .uni-num-btn:hover:not(.active) {
      background: rgba(255, 255, 255, 0.07);
      color: #f8fafc;
    }

    .uni-num-btn.active {
      background: #6366f1 !important;
      border-color: rgba(129, 140, 248, 0.5) !important;
      color: #ffffff !important;
      box-shadow: 0 2px 8px rgba(99, 102, 241, 0.38);
    }

    .uni-ellipsis {
      min-width: 22px;
      height: 28px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #64748b;
      font-size: 0.75rem;
      font-weight: 700;
      user-select: none;
    }

    /* =========================================
       LIGHT MODE OVERRIDES
       ========================================= */
    :host-context(.light-mode) .uni-pagination-bar,
    :host-context(body.theme-light) .uni-pagination-bar {
      background: #f8fafc;
      border-top-color: #e2e8f0;
      color: #64748b;
    }

    :host-context(.light-mode) .uni-size-label,
    :host-context(body.theme-light) .uni-size-label {
      color: #475569;
    }

    :host-context(.light-mode) .uni-page-select,
    :host-context(body.theme-light) .uni-page-select {
      background-color: #ffffff;
      border-color: #cbd5e1;
      color: #0f172a;
    }

    :host-context(.light-mode) .uni-meta-dot,
    :host-context(body.theme-light) .uni-meta-dot {
      background: #cbd5e1;
    }

    :host-context(.light-mode) .uni-summary-text,
    :host-context(body.theme-light) .uni-summary-text {
      color: #64748b;
    }

    :host-context(.light-mode) .uni-summary-text strong,
    :host-context(body.theme-light) .uni-summary-text strong {
      color: #0f172a;
    }

    :host-context(.light-mode) .uni-pager-shell,
    :host-context(body.theme-light) .uni-pager-shell {
      background: #f1f5f9;
      border-color: #e2e8f0;
      box-shadow: none;
    }

    :host-context(.light-mode) .uni-nav-sep,
    :host-context(body.theme-light) .uni-nav-sep {
      background: #cbd5e1;
    }

    :host-context(.light-mode) .uni-nav-btn,
    :host-context(body.theme-light) .uni-nav-btn {
      background: #ffffff;
      border-color: #e2e8f0;
      color: #334155;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    }

    :host-context(.light-mode) .uni-nav-btn:hover:not(:disabled),
    :host-context(body.theme-light) .uni-nav-btn:hover:not(:disabled) {
      background: #eef2ff;
      border-color: #a5b4fc;
      color: #4338ca;
    }

    :host-context(.light-mode) .uni-nav-btn:disabled,
    :host-context(body.theme-light) .uni-nav-btn:disabled {
      background: transparent;
      border-color: transparent;
      box-shadow: none;
      color: #94a3b8;
      opacity: 0.45;
    }

    :host-context(.light-mode) .uni-num-btn,
    :host-context(body.theme-light) .uni-num-btn {
      color: #475569;
    }

    :host-context(.light-mode) .uni-num-btn:hover:not(.active),
    :host-context(body.theme-light) .uni-num-btn:hover:not(.active) {
      background: #ffffff;
      color: #0f172a;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
    }

    @media (max-width: 576px) {
      .uni-step-text {
        display: none;
      }
      .uni-nav-btn.uni-step-btn {
        width: 28px;
        padding: 0;
      }
      .uni-meta-dot {
        display: none;
      }
    }
  `],
  template: `
    <div class="uni-pagination-bar">
      <!-- Left: Rows per page + Summary -->
      <div class="uni-meta-group">
        <div class="uni-size-box">
          <span class="uni-size-label">Hiển thị</span>
          <select
            class="form-select form-select-sm uni-page-select"
            [ngModel]="pageSize"
            (ngModelChange)="handlePageSizeChange($event)">
            <option *ngFor="let opt of pageSizeOptions" [ngValue]="opt">{{ opt }} / trang</option>
          </select>
        </div>

        <span class="uni-meta-dot"></span>

        <div class="uni-summary-text">
          <strong>{{ startRecord }}–{{ endRecord }}</strong> / <strong>{{ totalItems }}</strong> {{ itemLabel }}
        </div>
      </div>

      <!-- Right: Redesigned First / Prev / Pages / Next / Last -->
      <nav aria-label="Phân trang bảng" class="uni-pager-shell">
        <!-- First Page (|<) -->
        <button
          type="button"
          class="uni-nav-btn uni-edge-btn"
          [disabled]="safePageIndex === 0"
          (click)="goToPage(0)"
          title="Trang đầu tiên">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6v12" />
            <path d="M18 18l-6-6 6-6" />
          </svg>
        </button>

        <!-- Previous Page (< Trước) -->
        <button
          type="button"
          class="uni-nav-btn uni-step-btn uni-prev-btn"
          [disabled]="safePageIndex === 0"
          (click)="goToPage(safePageIndex - 1)"
          title="Trang trước">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          <span class="uni-step-text">Trước</span>
        </button>

        <span class="uni-nav-sep"></span>

        <!-- Page Number Pills with Smart Ellipsis -->
        <div class="uni-page-nums">
          <ng-container *ngFor="let item of pageTokens">
            <span *ngIf="item === -1" class="uni-ellipsis">…</span>
            <button
              *ngIf="item !== -1"
              type="button"
              class="uni-num-btn"
              [class.active]="item === safePageIndex"
              (click)="goToPage(item)">
              {{ item + 1 }}
            </button>
          </ng-container>
        </div>

        <span class="uni-nav-sep"></span>

        <!-- Next Page (Sau >) -->
        <button
          type="button"
          class="uni-nav-btn uni-step-btn uni-next-btn"
          [disabled]="safePageIndex >= totalPages - 1"
          (click)="goToPage(safePageIndex + 1)"
          title="Trang tiếp theo">
          <span class="uni-step-text">Sau</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>

        <!-- Last Page (>|) -->
        <button
          type="button"
          class="uni-nav-btn uni-edge-btn"
          [disabled]="safePageIndex >= totalPages - 1"
          (click)="goToPage(totalPages - 1)"
          title="Trang cuối cùng">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 18l6-6-6-6" />
            <path d="M18 6v12" />
          </svg>
        </button>
      </nav>
    </div>
  `
})
export class TablePaginationComponent {
  @Input() totalItems: number = 0;
  @Input() pageIndex: number = 0;
  @Input() pageSize: number = 10;
  @Input() itemLabel: string = 'bản ghi';
  @Input() pageSizeOptions: number[] = STANDARD_PAGE_SIZE_OPTIONS;

  @Output() pageIndexChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();

  get totalPages(): number {
    const size = Number(this.pageSize) || 10;
    return Math.max(1, Math.ceil((this.totalItems || 0) / size));
  }

  get safePageIndex(): number {
    return Math.min(Math.max(0, this.pageIndex || 0), this.totalPages - 1);
  }

  get startRecord(): number {
    if (!this.totalItems || this.totalItems <= 0) return 0;
    return this.safePageIndex * (Number(this.pageSize) || 10) + 1;
  }

  get endRecord(): number {
    if (!this.totalItems || this.totalItems <= 0) return 0;
    return Math.min((this.safePageIndex + 1) * (Number(this.pageSize) || 10), this.totalItems);
  }

  /**
   * Returns 0-based page indices or -1 for ellipsis ('…')
   */
  get pageTokens(): number[] {
    const total = this.totalPages;
    const current = this.safePageIndex;

    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i);
    }

    const tokens: number[] = [0];

    if (current > 2) {
      tokens.push(-1);
    }

    const start = Math.max(1, Math.min(current - 1, total - 4));
    const end = Math.min(total - 2, Math.max(current + 1, 3));

    for (let i = start; i <= end; i++) {
      tokens.push(i);
    }

    if (current < total - 3) {
      tokens.push(-1);
    }

    tokens.push(total - 1);
    return tokens;
  }

  handlePageSizeChange(newSize: number): void {
    const parsed = Number(newSize) || 10;
    this.pageSizeChange.emit(parsed);
    this.pageIndexChange.emit(0);
  }

  goToPage(p: number): void {
    if (p >= 0 && p < this.totalPages && p !== this.safePageIndex) {
      this.pageIndexChange.emit(p);
    }
  }
}
