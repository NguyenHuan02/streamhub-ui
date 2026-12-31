import { Injectable, inject, signal, computed, effect } from '@angular/core';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class WishlistService {
  private readonly authService = inject(AuthService);

  private readonly _ids = signal<number[]>([]);
  readonly ids = this._ids.asReadonly();
  readonly count = computed(() => this._ids().length);

  constructor() {
    // Reload user-scoped wishlist whenever logged-in user changes
    effect(() => {
      const user = this.authService.currentUserSignal();
      const key = this.getStorageKey(user?.username);
      this._ids.set(this.readFromStorage(key));
    });
  }

  private getStorageKey(username?: string): string {
    return username ? `smartstay_wishlist_${username}` : 'smartstay_wishlist_guest';
  }

  private readFromStorage(key: string): number[] {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(Number).filter(n => !isNaN(n)) : [];
    } catch {
      return [];
    }
  }

  private persist(ids: number[]): void {
    const key = this.getStorageKey(this.authService.currentUserSignal()?.username);
    try {
      localStorage.setItem(key, JSON.stringify(ids));
    } catch {}
  }

  isWishlisted(id: number): boolean {
    return this._ids().includes(id);
  }

  toggle(id: number): boolean {
    const exists = this._ids().includes(id);
    const next = exists ? this._ids().filter(x => x !== id) : [...this._ids(), id];
    this._ids.set(next);
    this.persist(next);
    return !exists;
  }

  remove(id: number): void {
    const next = this._ids().filter(x => x !== id);
    this._ids.set(next);
    this.persist(next);
  }

  clearAll(): void {
    this._ids.set([]);
    this.persist([]);
  }
}
