import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export type DateRangeMode = 'ALL' | 'DATE' | 'MONTH';

export interface DateRangeFilterState {
  mode: DateRangeMode;
  dateFrom: string;
  dateTo: string;
  monthFrom: string;
  monthTo: string;
}

export interface DateRangeBounds {
  dateFrom?: string;
  dateTo?: string;
}

export function resolveDateRangeBounds(filter?: DateRangeFilterState | null): DateRangeBounds {
  if (!filter || filter.mode === 'ALL') return {};
  if (filter.mode === 'DATE') {
    let from = (filter.dateFrom || '').trim();
    let to = (filter.dateTo || '').trim();
    if (!from && !to) return {};
    if (from && to && from > to) [from, to] = [to, from];
    const out: DateRangeBounds = {};
    if (from) out.dateFrom = from;
    if (to) out.dateTo = to;
    return out;
  }
  if (filter.mode === 'MONTH') {
    let from = (filter.monthFrom || '').trim();
    let to = (filter.monthTo || '').trim();
    if (!from && !to) return {};
    if (from && to && from > to) [from, to] = [to, from];
    const out: DateRangeBounds = {};
    if (from && /^\d{4}-\d{2}$/.test(from)) {
      out.dateFrom = `${from}-01`;
    }
    if (to && /^\d{4}-\d{2}$/.test(to)) {
      const [y, m] = to.split('-').map(Number);
      const lastDay = new Date(y, m, 0).getDate();
      out.dateTo = `${to}-${String(lastDay).padStart(2, '0')}`;
    }
    return out;
  }
  return {};
}

export function createEmptyDateRange(): DateRangeFilterState {
  return {
    mode: 'ALL',
    dateFrom: '',
    dateTo: '',
    monthFrom: '',
    monthTo: ''
  };
}

export function extractIsoDatePart(raw: any): string {
  if (raw == null || raw === '') return '';
  const s = String(raw).trim();
  // Match YYYY-MM-DD directly
  const isoDay = s.match(/(\d{4}-\d{2}-\d{2})/);
  if (isoDay) return isoDay[1];
  // Match dd/MM/yyyy -> YYYY-MM-DD
  const viDay = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (viDay) {
    return `${viDay[3]}-${viDay[2].padStart(2, '0')}-${viDay[1].padStart(2, '0')}`;
  }
  // Match YYYY-MM directly (e.g. billing period "2026-12")
  const ym = s.match(/(\d{4}-\d{2})/);
  if (ym) return `${ym[1]}-01`;

  const d = new Date(s);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function matchesDateRange(rawDate: any, filter?: DateRangeFilterState | null): boolean {
  if (!filter || filter.mode === 'ALL') return true;
  const iso = extractIsoDatePart(rawDate);
  if (filter.mode === 'DATE') {
    let from = (filter.dateFrom || '').trim();
    let to = (filter.dateTo || '').trim();
    if (!from && !to) return true;
    if (!iso) return false;
    if (from && to && from > to) [from, to] = [to, from];
    if (from && iso < from) return false;
    if (to && iso > to) return false;
    return true;
  }
  if (filter.mode === 'MONTH') {
    let from = (filter.monthFrom || '').trim();
    let to = (filter.monthTo || '').trim();
    if (!from && !to) return true;
    const ym = iso ? iso.slice(0, 7) : '';
    if (!ym) return false;
    if (from && to && from > to) [from, to] = [to, from];
    if (from && ym < from) return false;
    if (to && ym > to) return false;
    return true;
  }
  return true;
}

@Component({
  selector: 'app-date-range-filter',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="drf-bar" [class.is-embedded]="embedded">
      <div class="drf-left">
        <span class="drf-lbl">
          <i class="fas fa-calendar-days"></i>
          <span>{{ label }}:</span>
        </span>

        <div class="drf-seg">
          <button type="button" class="drf-seg-btn" [class.active]="value.mode === 'ALL'" (click)="setMode('ALL')">
            Tất cả
          </button>
          <button type="button" class="drf-seg-btn" [class.active]="value.mode === 'DATE'" (click)="setMode('DATE')">
            Theo ngày
          </button>
          <button type="button" class="drf-seg-btn" [class.active]="value.mode === 'MONTH'" (click)="setMode('MONTH')">
            Theo tháng
          </button>
        </div>

        <div class="drf-inputs" *ngIf="value.mode === 'DATE'">
          <input
            type="date"
            class="drf-input"
            [ngModel]="value.dateFrom"
            (ngModelChange)="patch({ dateFrom: $event || '' })"
            title="Từ ngày">
          <span class="drf-arrow">→</span>
          <input
            type="date"
            class="drf-input"
            [ngModel]="value.dateTo"
            (ngModelChange)="patch({ dateTo: $event || '' })"
            title="Đến ngày">
        </div>

        <div class="drf-inputs" *ngIf="value.mode === 'MONTH'">
          <input
            type="month"
            class="drf-input"
            [ngModel]="value.monthFrom"
            (ngModelChange)="patch({ monthFrom: $event || '' })"
            title="Từ tháng">
          <span class="drf-arrow">→</span>
          <input
            type="month"
            class="drf-input"
            [ngModel]="value.monthTo"
            (ngModelChange)="patch({ monthTo: $event || '' })"
            title="Đến tháng">
        </div>
      </div>

      <div class="drf-right" *ngIf="value.mode !== 'ALL'">
        <ng-container *ngIf="value.mode === 'DATE'">
          <button type="button" class="drf-chip" (click)="applyDatePreset('TODAY')">Hôm nay</button>
          <button type="button" class="drf-chip" (click)="applyDatePreset('LAST_7')">7 ngày</button>
          <button type="button" class="drf-chip" (click)="applyDatePreset('LAST_30')">30 ngày</button>
          <button type="button" class="drf-chip" (click)="applyDatePreset('THIS_MONTH')">Tháng này</button>
        </ng-container>

        <ng-container *ngIf="value.mode === 'MONTH'">
          <button type="button" class="drf-chip" (click)="applyMonthPreset('THIS_MONTH')">Tháng này</button>
          <button type="button" class="drf-chip" (click)="applyMonthPreset('LAST_3')">3 tháng</button>
          <button type="button" class="drf-chip" (click)="applyMonthPreset('LAST_6')">6 tháng</button>
          <button type="button" class="drf-chip" (click)="applyMonthPreset('THIS_YEAR')">Cả năm</button>
        </ng-container>

        <span *ngIf="resultCount !== null" class="drf-count">
          {{ resultCount }} {{ countLabel }}
        </span>

        <button type="button" class="drf-clear" (click)="setMode('ALL')" title="Bỏ lọc thời gian">
          <i class="fas fa-xmark"></i>
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      --drf-bg: rgba(15, 23, 42, 0.42);
      --drf-card: #111c33;
      --drf-soft: #17233b;
      --drf-border: rgba(148, 163, 184, 0.18);
      --drf-border-strong: rgba(148, 163, 184, 0.3);
      --drf-text: #f8fafc;
      --drf-secondary: #cbd5e1;
      --drf-muted: #94a3b8;
      --drf-accent: #6366f1;
      --drf-accent-soft: rgba(99, 102, 241, 0.16);
    }

    :host-context(.light-mode),
    :host-context(body.theme-light) {
      --drf-bg: #f8fafc;
      --drf-card: #ffffff;
      --drf-soft: #f1f5f9;
      --drf-border: #e2e8f0;
      --drf-border-strong: #cbd5e1;
      --drf-text: #0f172a;
      --drf-secondary: #334155;
      --drf-muted: #64748b;
      --drf-accent: #4f46e5;
      --drf-accent-soft: #eef2ff;
    }

    .drf-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 18px;
      background: var(--drf-bg);
      border-bottom: 1px solid var(--drf-border);
    }

    .drf-bar.is-embedded {
      padding: 8px 12px;
      border-radius: 10px;
      border: 1px solid var(--drf-border);
    }

    .drf-left,
    .drf-right,
    .drf-inputs {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 7px;
    }

    .drf-lbl {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.73rem;
      font-weight: 700;
      color: var(--drf-muted);
      white-space: nowrap;
    }

    .drf-seg {
      display: inline-flex;
      padding: 2px;
      border-radius: 8px;
      background: var(--drf-soft);
      border: 1px solid var(--drf-border);
      gap: 2px;
    }

    .drf-seg-btn {
      border: none;
      background: transparent;
      color: var(--drf-muted);
      font-size: 0.72rem;
      font-weight: 650;
      padding: 4px 10px;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.14s ease;
      white-space: nowrap;
    }

    .drf-seg-btn:hover {
      color: var(--drf-text);
    }

    .drf-seg-btn.active {
      background: #4f46e5;
      color: #ffffff;
    }

    .drf-input {
      height: 30px;
      padding: 0 9px;
      border-radius: 8px;
      border: 1px solid var(--drf-border-strong);
      background: var(--drf-card);
      color: var(--drf-text);
      font-size: 0.74rem;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      outline: none;
    }

    .drf-input:focus {
      border-color: var(--drf-accent);
    }

    .drf-arrow {
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--drf-muted);
    }

    .drf-chip {
      height: 26px;
      padding: 0 9px;
      border-radius: 999px;
      border: 1px solid var(--drf-border-strong);
      background: var(--drf-card);
      color: var(--drf-secondary);
      font-size: 0.7rem;
      font-weight: 650;
      cursor: pointer;
      transition: all 0.14s ease;
      white-space: nowrap;
    }

    .drf-chip:hover {
      border-color: var(--drf-accent);
      color: var(--drf-accent);
      background: var(--drf-accent-soft);
    }

    .drf-count {
      display: inline-flex;
      align-items: center;
      height: 26px;
      padding: 0 9px;
      border-radius: 999px;
      background: var(--drf-accent-soft);
      color: var(--drf-accent);
      font-size: 0.7rem;
      font-weight: 750;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .drf-clear {
      width: 26px;
      height: 26px;
      border-radius: 999px;
      border: 1px solid var(--drf-border-strong);
      background: var(--drf-card);
      color: var(--drf-muted);
      font-size: 0.72rem;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .drf-clear:hover {
      color: var(--drf-text);
      border-color: var(--drf-text);
    }
  `]
})
export class DateRangeFilterComponent {
  @Input() value: DateRangeFilterState = createEmptyDateRange();
  @Input() label = 'Lọc thời gian';
  @Input() resultCount: number | null = null;
  @Input() countLabel = 'bản ghi';
  @Input() embedded = false;

  @Output() valueChange = new EventEmitter<DateRangeFilterState>();

  private fmtDate(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  private fmtMonth(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  }

  patch(partial: Partial<DateRangeFilterState>): void {
    this.valueChange.emit({ ...this.value, ...partial });
  }

  setMode(mode: DateRangeMode): void {
    if (mode === 'ALL') {
      this.valueChange.emit(createEmptyDateRange());
      return;
    }
    const now = new Date();
    if (mode === 'DATE') {
      const from = this.value.dateFrom || this.fmtDate(new Date(now.getFullYear(), now.getMonth(), 1));
      const to = this.value.dateTo || this.fmtDate(now);
      this.valueChange.emit({ ...this.value, mode: 'DATE', dateFrom: from, dateTo: to });
    } else {
      const from = this.value.monthFrom || this.fmtMonth(new Date(now.getFullYear(), now.getMonth() - 2, 1));
      const to = this.value.monthTo || this.fmtMonth(now);
      this.valueChange.emit({ ...this.value, mode: 'MONTH', monthFrom: from, monthTo: to });
    }
  }

  applyDatePreset(preset: 'TODAY' | 'LAST_7' | 'LAST_30' | 'THIS_MONTH'): void {
    const now = new Date();
    if (preset === 'TODAY') {
      const s = this.fmtDate(now);
      this.patch({ mode: 'DATE', dateFrom: s, dateTo: s });
    } else if (preset === 'LAST_7') {
      const d = new Date(now);
      d.setDate(d.getDate() - 6);
      this.patch({ mode: 'DATE', dateFrom: this.fmtDate(d), dateTo: this.fmtDate(now) });
    } else if (preset === 'LAST_30') {
      const d = new Date(now);
      d.setDate(d.getDate() - 29);
      this.patch({ mode: 'DATE', dateFrom: this.fmtDate(d), dateTo: this.fmtDate(now) });
    } else {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      this.patch({ mode: 'DATE', dateFrom: this.fmtDate(first), dateTo: this.fmtDate(last) });
    }
  }

  applyMonthPreset(preset: 'THIS_MONTH' | 'LAST_3' | 'LAST_6' | 'THIS_YEAR'): void {
    const now = new Date();
    if (preset === 'THIS_MONTH') {
      const m = this.fmtMonth(now);
      this.patch({ mode: 'MONTH', monthFrom: m, monthTo: m });
    } else if (preset === 'LAST_3') {
      const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      this.patch({ mode: 'MONTH', monthFrom: this.fmtMonth(start), monthTo: this.fmtMonth(now) });
    } else if (preset === 'LAST_6') {
      const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
      this.patch({ mode: 'MONTH', monthFrom: this.fmtMonth(start), monthTo: this.fmtMonth(now) });
    } else {
      this.patch({ mode: 'MONTH', monthFrom: `${now.getFullYear()}-01`, monthTo: `${now.getFullYear()}-12` });
    }
  }
}
