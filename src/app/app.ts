import { Component, inject, signal, effect, OnDestroy } from '@angular/core';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { NgFor, NgClass, NgIf } from '@angular/common';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { ToastService } from './core/services/toast.service';
import { NotificationService } from './core/services/notification.service';
import { AuthService } from './core/services/auth.service';
import { UserService } from './core/services/user.service';
import { ScrollAnimationService } from './core/services/scroll-animation.service';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NgFor, NgClass, NgIf],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnDestroy {
  private readonly toastService = inject(ToastService);
  private readonly notifService = inject(NotificationService);
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly scrollAnimService = inject(ScrollAnimationService);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private navTrafficSub?: Subscription;
  private lastTrackedPath = '';
  private lastTrackedAt = 0;

  readonly toasts = this.toastService.toasts;
  protected readonly title = signal('streamhub-ui');
  readonly isLoggingOut = this.authService.isLoggingOut;

  // Downgrade modal states
  readonly isDowngradeModalOpen = signal<boolean>(false);
  readonly alertType = signal<'DOWNGRADE' | 'LOCK'>('DOWNGRADE');
  readonly countdown = signal<number>(30);
  private countdownInterval: any;

  constructor() {
    // Khởi tạo Scroll Reveal Animation toàn cục
    this.scrollAnimService.init();

    // Ghi nhận lượt truy cập công khai trên storefront (bỏ qua các trang nội bộ Admin/Agent/Auth)
    this.navTrafficSub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(event => this.trackPublicPageVisit(event.urlAfterRedirects || event.url));

    // Thực hiện kiểm tra tính hợp lệ của tài khoản ngay khi khởi chạy ứng dụng
    const user = this.authService.currentUserSignal();
    if (user && user.username) {
      this.userService.getUserByUsername(user.username).subscribe({
        next: (latestUser) => {
          if (latestUser) {
            // Trường hợp tài khoản đã bị khóa/vô hiệu hóa
            if (latestUser.isActive === false) {
              this.alertType.set('LOCK');
              this.triggerDowngradeAlert();
            } 
            // Trường hợp quyền hạn tài khoản bị thay đổi (hạ cấp)
            else if (latestUser.role && latestUser.role !== user.role) {
              this.authService.updateCurrentUserSignal(latestUser);
              if (latestUser.role === 'USER') {
                this.alertType.set('DOWNGRADE');
                this.triggerDowngradeAlert();
              }
            }
          }
        },
        error: () => {
          // Không xóa phiên khi gặp lỗi kết nối nền để bảo lưu phiên đăng nhập 7 ngày
        }
      });
    }

    // Listen ONLY to critical security events (role downgrade / account lock)
    // Regular real-time notifications are delivered cleanly inside the Header Notification Bell
    effect(() => {
      const notif = this.notifService.latestReceived();
      const currentUser = this.authService.currentUserSignal();
      
      if (notif && currentUser) {
        if (notif.type === 'ROLE_DOWNGRADED') {
          if (currentUser.role === 'USER') return;
          this.alertType.set('DOWNGRADE');
          this.triggerDowngradeAlert();
        } else if (notif.type === 'ACCOUNT_LOCKED') {
          this.alertType.set('LOCK');
          this.triggerDowngradeAlert();
        }
      }
    });
  }

  triggerDowngradeAlert(): void {
    // Prevent double intervals
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
    
    this.countdown.set(30);
    this.isDowngradeModalOpen.set(true);

    this.countdownInterval = setInterval(() => {
      const current = this.countdown();
      if (current <= 1) {
        clearInterval(this.countdownInterval);
        this.performLogout();
      } else {
        this.countdown.set(current - 1);
      }
    }, 1000);
  }

  performLogout(): void {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
    this.isDowngradeModalOpen.set(false);
    
    // Log out and navigate to login
    this.authService.logout().subscribe({
      next: () => {
        this.router.navigate(['/auth/login']);
        // Refresh to ensure all states are clean
        window.location.reload();
      },
      error: () => {
        // Fallback clear session
        localStorage.clear();
        this.router.navigate(['/auth/login']);
        window.location.reload();
      }
    });
  }

  removeToast(id: number): void {
    this.toastService.remove(id);
  }

  private trackPublicPageVisit(rawUrl: string): void {
    const cleanPath = (rawUrl || '/').split('?')[0].split('#')[0] || '/';
    const lower = cleanPath.toLowerCase();
    // Skip internal portals & error/auth screens
    if (
      lower.startsWith('/admin') ||
      lower.startsWith('/smartstay/agent') ||
      lower.startsWith('/agent') ||
      lower.startsWith('/auth') ||
      lower === '/403' ||
      lower === '/404' ||
      lower === '/503'
    ) {
      return;
    }

    const now = Date.now();
    if (cleanPath === this.lastTrackedPath && now - this.lastTrackedAt < 10_000) {
      return;
    }
    this.lastTrackedPath = cleanPath;
    this.lastTrackedAt = now;

    const visitorId = this.getOrCreateVisitorId();
    const deviceType = this.detectDeviceType();

    this.http
      .post(`${environment.apiUrl}/stay-manager/public/traffic/track`, {
        path: cleanPath,
        visitorId,
        deviceType
      })
      .subscribe({ error: () => {} });
  }

  private getOrCreateVisitorId(): string {
    const key = 'smartstay_visitor_id';
    try {
      const existing = localStorage.getItem(key);
      if (existing && existing.length >= 8) return existing;
      const generated = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(key, generated);
      return generated;
    } catch {
      return `v_mem_${Date.now().toString(36)}`;
    }
  }

  private detectDeviceType(): 'DESKTOP' | 'MOBILE' | 'TABLET' {
    if (typeof window === 'undefined') return 'DESKTOP';
    const ua = (navigator.userAgent || '').toLowerCase();
    const w = window.innerWidth || 1280;
    if (/ipad|tablet|playbook|silk/.test(ua) || (w >= 768 && w <= 1024 && 'ontouchstart' in window)) {
      return 'TABLET';
    }
    if (/mobi|iphone|ipod|android.*mobile|windows phone/.test(ua) || w < 768) {
      return 'MOBILE';
    }
    return 'DESKTOP';
  }

  ngOnDestroy(): void {
    if (this.navTrafficSub) {
      this.navTrafficSub.unsubscribe();
    }
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
  }
}
