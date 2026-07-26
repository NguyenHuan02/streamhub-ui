import { Component, inject, signal, effect, OnDestroy } from '@angular/core';
import { RouterOutlet, Router } from '@angular/router';
import { NgFor, NgClass, NgIf } from '@angular/common';
import { ToastService } from './core/services/toast.service';
import { NotificationService } from './core/services/notification.service';
import { AuthService } from './core/services/auth.service';
import { UserService } from './core/services/user.service';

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
  private readonly router = inject(Router);

  readonly toasts = this.toastService.toasts;
  protected readonly title = signal('streamhub-ui');
  readonly isLoggingOut = this.authService.isLoggingOut;

  // Downgrade modal states
  readonly isDowngradeModalOpen = signal<boolean>(false);
  readonly alertType = signal<'DOWNGRADE' | 'LOCK'>('DOWNGRADE');
  readonly countdown = signal<number>(30);
  private countdownInterval: any;

  constructor() {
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
            else if (latestUser.role !== user.role) {
              this.authService.updateCurrentUserSignal(latestUser);
              if (latestUser.role === 'USER') {
                this.alertType.set('DOWNGRADE');
                this.triggerDowngradeAlert();
              }
            }
          }
        },
        error: (err) => {
          // Nếu backend trả về lỗi 401 (nghĩa là tài khoản đã bị khóa không thể truy cập)
          if (err.status === 401) {
            this.alertType.set('LOCK');
            this.triggerDowngradeAlert();
          }
        }
      });
    }

    // Listen to role downgrade, account lock, and general real-time notification events
    effect(() => {
      const notif = this.notifService.latestReceived();
      const currentUser = this.authService.currentUserSignal();
      
      if (notif && currentUser) {
        if (notif.type === 'ROLE_DOWNGRADED') {
          this.alertType.set('DOWNGRADE');
          this.triggerDowngradeAlert();
        } else if (notif.type === 'ACCOUNT_LOCKED') {
          this.alertType.set('LOCK');
          this.triggerDowngradeAlert();
        } else {
          // Hiển thị thông báo Toast real-time trên giao diện cho người dùng
          this.toastService.show(`${notif.title}: ${notif.message}`, 'info');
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

  ngOnDestroy(): void {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
  }
}
