import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../../core/services/theme.service';
import { AuthService } from '../../core/services/auth.service';
import { UserSupportCenterComponent } from '../../shared/components/user-support-center/user-support-center.component';

@Component({
  selector: 'app-user-support-page',
  standalone: true,
  imports: [CommonModule, RouterLink, UserSupportCenterComponent],
  host: {
    '[class.is-dark]': 'themeService.isDarkMode()'
  },
  styles: [`
    :host {
      --sp-bg: #f8fafc;
      --sp-surface: #ffffff;
      --sp-border: #e2e8f0;
      --sp-text: #0f172a;
      --sp-secondary: #475569;
      --sp-muted: #64748b;
      --sp-accent: #4f46e5;
      --sp-accent-soft: #eef2ff;
      --sp-accent-border: #c7d2fe;
      display: flex;
      flex-direction: column;
      min-height: 100vh;
      background: var(--sp-bg);
      color: var(--sp-text);
    }

    :host.is-dark {
      --sp-bg: #0b1120;
      --sp-surface: #0f172a;
      --sp-border: #1e293b;
      --sp-text: #f8fafc;
      --sp-secondary: #cbd5e1;
      --sp-muted: #94a3b8;
      --sp-accent: #6366f1;
      --sp-accent-soft: rgba(99, 102, 241, 0.14);
      --sp-accent-border: rgba(129, 140, 248, 0.32);
    }

    .sp-topbar {
      position: sticky;
      top: 0;
      z-index: 40;
      height: 60px;
      background: var(--sp-surface);
      border-bottom: 1px solid var(--sp-border);
      display: flex;
      align-items: center;
    }

    .sp-topbar-inner {
      width: 100%;
      max-width: 1380px;
      margin: 0 auto;
      padding: 0 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .sp-brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
    }

    .sp-brand-mark {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      background: var(--sp-accent);
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
    }

    .sp-brand-name {
      font-size: 0.94rem;
      font-weight: 800;
      letter-spacing: -0.01em;
      color: var(--sp-text);
    }

    .sp-brand-divider {
      width: 1px;
      height: 18px;
      background: var(--sp-border);
    }

    .sp-page-tag {
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--sp-muted);
    }

    .sp-action-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 34px;
      padding: 0 12px;
      border-radius: 8px;
      border: 1px solid var(--sp-border);
      background: transparent;
      color: var(--sp-secondary);
      font-size: 0.78rem;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .sp-action-btn:hover {
      border-color: var(--sp-accent-border);
      background: var(--sp-accent-soft);
      color: var(--sp-accent);
    }

    .sp-action-btn-accent {
      border-color: var(--sp-accent-border);
      background: var(--sp-accent-soft);
      color: var(--sp-accent);
    }

    .sp-icon-btn {
      width: 34px;
      height: 34px;
      padding: 0;
      justify-content: center;
    }

    .sp-main {
      flex: 1;
      width: 100%;
      max-width: 1380px;
      margin: 0 auto;
      padding: 18px 20px 24px;
      display: flex;
      flex-direction: column;
    }

    @media (max-width: 767.98px) {
      .sp-main {
        padding: 12px;
      }
      .sp-topbar-inner {
        padding: 0 12px;
      }
    }
  `],
  template: `
    <header class="sp-topbar">
      <div class="sp-topbar-inner">
        <div class="d-flex align-items-center gap-3 min-w-0">
          <a routerLink="/" class="sp-action-btn" title="Quay về trang chủ SmartStay">
            <i class="fas fa-arrow-left"></i>
            <span class="d-none d-sm-inline">Trang chủ</span>
          </a>
          <a routerLink="/" class="sp-brand">
            <span class="sp-brand-mark"><i class="fas fa-hotel"></i></span>
            <span class="sp-brand-name">SmartStay</span>
          </a>
          <span class="sp-brand-divider d-none d-md-inline-block"></span>
          <span class="sp-page-tag d-none d-md-inline-block text-truncate">
            Trung tâm Khiếu nại, Hoàn tiền Online &amp; Chat CSKH
          </span>
        </div>

        <div class="d-flex align-items-center gap-2">
          <a routerLink="/profile" [queryParams]="{ tab: 'bookings' }" class="sp-action-btn">
            <i class="fas fa-suitcase-rolling"></i>
            <span class="d-none d-md-inline">Đơn đặt phòng</span>
          </a>
          <a *ngIf="currentUser()?.role === 'ADMIN'" routerLink="/admin/support" class="sp-action-btn sp-action-btn-accent">
            <i class="fas fa-gauge-high"></i>
            <span class="d-none d-md-inline">Admin CSKH</span>
          </a>
          <button type="button" class="sp-action-btn sp-icon-btn" (click)="themeService.toggleTheme()"
                  [title]="themeService.isDarkMode() ? 'Giao diện Sáng' : 'Giao diện Tối'">
            <i [class]="themeService.isDarkMode() ? 'fas fa-sun' : 'fas fa-moon'"></i>
          </button>
        </div>
      </div>
    </header>

    <main class="sp-main">
      <app-user-support-center [fullPageMode]="true"></app-user-support-center>
    </main>
  `
})
export class UserSupportPageComponent {
  readonly themeService = inject(ThemeService);
  private readonly authService = inject(AuthService);
  readonly currentUser = this.authService.currentUserSignal;
}
