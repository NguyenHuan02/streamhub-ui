import { Component, inject, computed } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { NgIf, NgClass } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgIf, NgClass],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css'
})
export class MainLayout {
  private readonly authService = inject(AuthService);
  readonly themeService = inject(ThemeService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  readonly currentUser = this.authService.currentUserSignal;
  readonly isAdmin = this.authService.isAdmin;
  readonly isAgent = this.authService.isAgent;
  readonly isUser = this.authService.isUser;
  readonly isDarkMode = this.themeService.isDarkMode;

  readonly userFullName = computed(() => {
    const user = this.currentUser();
    if (!user) return 'User';
    return `${user.firstName} ${user.lastName}`.trim() || user.username;
  });

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  onLogout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.toastService.success('Đăng xuất thành công.');
        this.router.navigate(['/auth/login']);
      },
      error: () => {
        this.authService.clearSession();
        this.toastService.success('Đăng xuất thành công (Offline).');
        this.router.navigate(['/auth/login']);
      }
    });
  }
}
