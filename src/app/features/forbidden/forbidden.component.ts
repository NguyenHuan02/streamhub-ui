import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-forbidden',
  standalone: true,
  imports: [CommonModule],
  host: {
    '[class.is-dark]': 'themeService.isDarkMode()'
  },
  styles: [`
    :host {
      --fb-bg: #f8fafc;
      --fb-surface: #ffffff;
      --fb-subtle: #f1f5f9;
      --fb-border: #e2e8f0;
      --fb-border-strong: #cbd5e1;
      --fb-text: #0f172a;
      --fb-secondary: #475569;
      --fb-muted: #64748b;
      --fb-accent: #4f46e5;
      --fb-accent-hover: #4338ca;
      --fb-accent-soft: #eef2ff;
      --fb-accent-border: #c7d2fe;
      display: block;
      min-height: 100vh;
      background: var(--fb-bg);
      color: var(--fb-text);
    }

    :host.is-dark {
      --fb-bg: #0b1120;
      --fb-surface: #111827;
      --fb-subtle: #1e293b;
      --fb-border: #1e293b;
      --fb-border-strong: #334155;
      --fb-text: #f8fafc;
      --fb-secondary: #cbd5e1;
      --fb-muted: #94a3b8;
      --fb-accent: #6366f1;
      --fb-accent-hover: #4f46e5;
      --fb-accent-soft: rgba(99, 102, 241, 0.14);
      --fb-accent-border: rgba(129, 140, 248, 0.34);
    }

    .fb-shell {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }

    .fb-card {
      width: 100%;
      max-width: 500px;
      background: var(--fb-surface);
      border: 1px solid var(--fb-border);
      border-radius: 18px;
      padding: 40px 36px 32px;
      text-align: center;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04), 0 12px 32px rgba(15, 23, 42, 0.06);
    }

    .fb-brand {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 24px;
      font-size: 0.9rem;
      font-weight: 800;
      color: var(--fb-text);
      letter-spacing: -0.01em;
    }

    .fb-brand-ico {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: var(--fb-accent);
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.78rem;
    }

    .fb-code-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 999px;
      background: var(--fb-accent-soft);
      border: 1px solid var(--fb-accent-border);
      color: var(--fb-accent);
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      margin-bottom: 16px;
    }

    .fb-code-display {
      font-size: 4.25rem;
      font-weight: 800;
      letter-spacing: -0.04em;
      line-height: 1;
      color: var(--fb-text);
      margin-bottom: 14px;
    }

    .fb-title {
      font-size: 1.2rem;
      font-weight: 700;
      color: var(--fb-text);
      margin: 0 0 10px;
      letter-spacing: -0.01em;
    }

    .fb-desc {
      font-size: 0.86rem;
      line-height: 1.6;
      color: var(--fb-muted);
      margin: 0 auto 22px;
      max-width: 400px;
    }

    .fb-identity-box {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      max-width: 100%;
      padding: 7px 14px;
      border-radius: 9px;
      background: var(--fb-subtle);
      border: 1px solid var(--fb-border);
      color: var(--fb-secondary);
      font-size: 0.78rem;
      margin-bottom: 26px;
    }

    .fb-identity-role {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-weight: 700;
      color: var(--fb-accent);
    }

    .fb-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 10px;
    }

    .fb-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      height: 40px;
      padding: 0 18px;
      border-radius: 10px;
      font-size: 0.83rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .fb-btn-primary {
      background: var(--fb-accent);
      border: 1px solid var(--fb-accent);
      color: #ffffff;
    }

    .fb-btn-primary:hover {
      background: var(--fb-accent-hover);
      border-color: var(--fb-accent-hover);
    }

    .fb-btn-ghost {
      background: transparent;
      border: 1px solid var(--fb-border-strong);
      color: var(--fb-secondary);
    }

    .fb-btn-ghost:hover {
      border-color: var(--fb-accent-border);
      background: var(--fb-accent-soft);
      color: var(--fb-accent);
    }

    .fb-switch-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-top: 16px;
      background: transparent;
      border: none;
      padding: 0;
      color: var(--fb-muted);
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
      transition: color 0.14s ease;
    }

    .fb-switch-link:hover {
      color: var(--fb-accent);
      text-decoration: underline;
    }

    .fb-foot {
      margin-top: 24px;
      padding-top: 16px;
      border-top: 1px solid var(--fb-border);
      font-size: 0.73rem;
      color: var(--fb-muted);
    }
  `],
  template: `
    <div class="fb-shell">
      <div class="fb-card">
        <div class="fb-brand">
          <span class="fb-brand-ico"><i class="fas fa-hotel"></i></span>
          <span>SmartStay</span>
        </div>

        <div>
          <span class="fb-code-badge">
            <i class="fas fa-shield-halved"></i>
            <span>LỖI 403 · QUYỀN TRUY CẬP BỊ HẠN CHẾ</span>
          </span>
        </div>

        <div class="fb-code-display">403</div>
        <h1 class="fb-title">Bạn không có quyền truy cập trang này</h1>
        <p class="fb-desc">
          Tài khoản hiện tại chưa được cấp quyền truy cập phân hệ hoặc tài nguyên bạn vừa mở. Vui lòng quay lại khu vực được phép hoặc liên hệ Quản trị viên để cấp quyền.
        </p>

        <div *ngIf="currentUser() as u" class="fb-identity-box">
          <i class="fas fa-user-lock" style="font-size: 0.76rem; color: var(--fb-muted);"></i>
          <span>&#64;{{ u.username }}</span>
          <span style="opacity: 0.45;">·</span>
          <span class="fb-identity-role">{{ u.subRole || u.role || 'USER' }}</span>
        </div>

        <div class="fb-actions">
          <button type="button" class="fb-btn fb-btn-primary" (click)="goHome()">
            <i class="fas fa-house"></i>
            <span>{{ primaryActionLabel() }}</span>
          </button>
          <button type="button" class="fb-btn fb-btn-ghost" (click)="goBack()">
            <i class="fas fa-arrow-left"></i>
            <span>Quay lại</span>
          </button>
        </div>

        <div>
          <button type="button" class="fb-switch-link" (click)="switchAccount()">
            <i class="fas fa-right-to-bracket"></i>
            <span>Đăng nhập bằng tài khoản khác</span>
          </button>
        </div>

        <div class="fb-foot">
          SmartStay Platform · Hệ thống phân quyền bảo mật RBAC
        </div>
      </div>
    </div>
  `
})
export class ForbiddenComponent {
  readonly themeService = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  readonly currentUser = computed(() => this.authService.currentUserSignal());

  readonly primaryActionLabel = computed(() => {
    const role = (this.authService.userRole() || '').toUpperCase();
    if (role === 'ADMIN') return 'Về Admin Portal';
    if (role === 'AGENT') return 'Về Agent Portal';
    return 'Về trang chủ';
  });

  goBack(): void {
    window.history.back();
  }

  goHome(): void {
    const role = (this.authService.userRole() || '').toUpperCase();
    if (role === 'ADMIN') {
      this.router.navigate(['/admin']);
    } else if (role === 'AGENT') {
      this.router.navigate(['/agent']);
    } else {
      this.router.navigate(['/']);
    }
  }

  switchAccount(): void {
    this.authService.clearSession();
    this.router.navigate(['/auth/login']);
  }
}
