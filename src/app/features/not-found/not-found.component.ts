import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [CommonModule],
  host: {
    '[class.is-dark]': 'themeService.isDarkMode()'
  },
  styles: [`
    :host {
      --nf-bg: #f8fafc;
      --nf-surface: #ffffff;
      --nf-subtle: #f1f5f9;
      --nf-border: #e2e8f0;
      --nf-border-strong: #cbd5e1;
      --nf-text: #0f172a;
      --nf-secondary: #475569;
      --nf-muted: #64748b;
      --nf-accent: #4f46e5;
      --nf-accent-hover: #4338ca;
      --nf-accent-soft: #eef2ff;
      --nf-accent-border: #c7d2fe;
      display: block;
      min-height: 100vh;
      background: var(--nf-bg);
      color: var(--nf-text);
    }

    :host.is-dark {
      --nf-bg: #0b1120;
      --nf-surface: #111827;
      --nf-subtle: #1e293b;
      --nf-border: #1e293b;
      --nf-border-strong: #334155;
      --nf-text: #f8fafc;
      --nf-secondary: #cbd5e1;
      --nf-muted: #94a3b8;
      --nf-accent: #6366f1;
      --nf-accent-hover: #4f46e5;
      --nf-accent-soft: rgba(99, 102, 241, 0.14);
      --nf-accent-border: rgba(129, 140, 248, 0.34);
    }

    .nf-shell {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }

    .nf-card {
      width: 100%;
      max-width: 500px;
      background: var(--nf-surface);
      border: 1px solid var(--nf-border);
      border-radius: 18px;
      padding: 40px 36px 32px;
      text-align: center;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04), 0 12px 32px rgba(15, 23, 42, 0.06);
    }

    .nf-brand {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 24px;
      font-size: 0.9rem;
      font-weight: 800;
      color: var(--nf-text);
      letter-spacing: -0.01em;
    }

    .nf-brand-ico {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: var(--nf-accent);
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.78rem;
    }

    .nf-code-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 999px;
      background: var(--nf-accent-soft);
      border: 1px solid var(--nf-accent-border);
      color: var(--nf-accent);
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      margin-bottom: 16px;
    }

    .nf-code-display {
      font-size: 4.25rem;
      font-weight: 800;
      letter-spacing: -0.04em;
      line-height: 1;
      color: var(--nf-text);
      margin-bottom: 14px;
    }

    .nf-title {
      font-size: 1.2rem;
      font-weight: 700;
      color: var(--nf-text);
      margin: 0 0 10px;
      letter-spacing: -0.01em;
    }

    .nf-desc {
      font-size: 0.86rem;
      line-height: 1.6;
      color: var(--nf-muted);
      margin: 0 auto 22px;
      max-width: 400px;
    }

    .nf-url-box {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      max-width: 100%;
      padding: 7px 13px;
      border-radius: 9px;
      background: var(--nf-subtle);
      border: 1px solid var(--nf-border);
      color: var(--nf-secondary);
      font-size: 0.78rem;
      margin-bottom: 26px;
    }

    .nf-url-box code {
      color: var(--nf-text);
      font-weight: 600;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .nf-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 10px;
    }

    .nf-btn {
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

    .nf-btn-primary {
      background: var(--nf-accent);
      border: 1px solid var(--nf-accent);
      color: #ffffff;
    }

    .nf-btn-primary:hover {
      background: var(--nf-accent-hover);
      border-color: var(--nf-accent-hover);
    }

    .nf-btn-ghost {
      background: transparent;
      border: 1px solid var(--nf-border-strong);
      color: var(--nf-secondary);
    }

    .nf-btn-ghost:hover {
      border-color: var(--nf-accent-border);
      background: var(--nf-accent-soft);
      color: var(--nf-accent);
    }

    .nf-foot {
      margin-top: 28px;
      padding-top: 16px;
      border-top: 1px solid var(--nf-border);
      font-size: 0.73rem;
      color: var(--nf-muted);
    }
  `],
  template: `
    <div class="nf-shell">
      <div class="nf-card">
        <div class="nf-brand">
          <span class="nf-brand-ico"><i class="fas fa-hotel"></i></span>
          <span>SmartStay</span>
        </div>

        <div>
          <span class="nf-code-badge">LỖI 404 · KHÔNG TÌM THẤY TRANG</span>
        </div>

        <div class="nf-code-display">404</div>
        <h1 class="nf-title">Đường dẫn không tồn tại</h1>
        <p class="nf-desc">
          Trang bạn truy cập không hợp lệ hoặc đã được di chuyển. Vì lý do bảo mật, phiên đăng nhập hiện tại đã được làm mới.
        </p>

        <div class="nf-url-box" [title]="currentUrl">
          <i class="fas fa-link" style="font-size: 0.72rem; color: var(--nf-muted);"></i>
          <code>{{ currentUrl }}</code>
        </div>

        <div class="nf-actions">
          <button type="button" class="nf-btn nf-btn-primary" (click)="returnToMainAndLogin()">
            <i class="fas fa-right-to-bracket"></i>
            <span>Đăng nhập lại</span>
          </button>
          <button type="button" class="nf-btn nf-btn-ghost" (click)="goHome()">
            <i class="fas fa-house"></i>
            <span>Về trang chủ</span>
          </button>
        </div>

        <div class="nf-foot">
          SmartStay Platform · Hệ thống lưu trú trực tuyến
        </div>
      </div>
    </div>
  `
})
export class NotFoundComponent implements OnInit {
  readonly themeService = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  currentUrl: string;

  constructor() {
    this.currentUrl = this.router.url;
  }

  ngOnInit(): void {
    this.authService.clearSession();
  }

  returnToMainAndLogin(): void {
    this.authService.clearSession();
    this.router.navigate(['/auth/login']);
  }

  goHome(): void {
    this.router.navigate(['/']);
  }
}
