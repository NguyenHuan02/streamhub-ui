import { Injectable, NgZone, inject, signal } from '@angular/core';

export interface Toast {
  id: number;
  message: string;
  type: 'success' | 'danger' | 'warning' | 'info';
}

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private readonly ngZone = inject(NgZone);
  readonly toasts = signal<Toast[]>([]);
  private nextId = 0;
  private timers = new Map<number, ReturnType<typeof setTimeout>>();

  show(message: string, type: 'success' | 'danger' | 'warning' | 'info' = 'success', durationMs = 4000): void {
    const cleanMsg = (message || '').trim();
    if (!cleanMsg) return;

    // Deduplicate identical message currently visible so toasts never stack endlessly
    const existing = this.toasts().find(t => t.message === cleanMsg && t.type === type);
    if (existing) {
      this.resetTimer(existing.id, durationMs);
      return;
    }

    const id = ++this.nextId;
    this.toasts.update(list => {
      const next = [...list, { id, message: cleanMsg, type }];
      // Cap max simultaneous toasts to 3 (evict oldest if exceeded)
      while (next.length > 3) {
        const evicted = next.shift();
        if (evicted) this.clearTimer(evicted.id);
      }
      return next;
    });

    this.resetTimer(id, durationMs);
  }

  private resetTimer(id: number, durationMs: number): void {
    this.clearTimer(id);
    const timer = setTimeout(() => {
      this.ngZone.run(() => this.remove(id));
    }, durationMs);
    this.timers.set(id, timer);
  }

  private clearTimer(id: number): void {
    const existing = this.timers.get(id);
    if (existing) {
      clearTimeout(existing);
      this.timers.delete(id);
    }
  }

  success(message: string): void {
    this.show(message, 'success');
  }

  error(message: string): void {
    this.show(message, 'danger');
  }

  warning(message: string): void {
    this.show(message, 'warning');
  }

  info(message: string): void {
    this.show(message, 'info');
  }

  remove(id: number): void {
    this.clearTimer(id);
    this.toasts.update(list => list.filter(t => t.id !== id));
  }

  clearAll(): void {
    this.timers.forEach(t => clearTimeout(t));
    this.timers.clear();
    this.toasts.set([]);
  }
}
