import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { CommonModule, NgIf, NgClass, DatePipe } from '@angular/common';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { UserService } from '../../core/services/user.service';
import { FollowService } from '../../core/services/follow.service';
import { AgentUpgradeService } from '../../core/services/agent-upgrade.service';
import { ToastService } from '../../core/services/toast.service';
import { FollowUser, FollowStats } from '../../core/models/follow.model';
import { AgentUpgradeRequest } from '../../core/models/agent-upgrade.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, NgIf, NgClass, DatePipe, RouterLink],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
  providers: [DatePipe]
})
export class Profile implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly upgradeService = inject(AgentUpgradeService);
  readonly themeService = inject(ThemeService);
  readonly followService = inject(FollowService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  readonly currentUser = this.authService.currentUserSignal;
  readonly isDarkMode = this.themeService.isDarkMode;
  readonly isAdminView = computed(() => this.router.url.includes('/admin'));

  // Follow System Signals
  readonly followersList = signal<FollowUser[]>([]);
  readonly followingList = signal<FollowUser[]>([]);
  readonly followStats = signal<FollowStats | null>(null);
  activeFollowTab = signal<'followers' | 'following'>('followers');

  // Upgrade Request State
  isUpgradeModalOpen = false;
  readonly channelNameInput = signal<string>('');
  readonly upgradeReasonInput = signal<string>('');
  readonly upgradeStatus = signal<AgentUpgradeRequest | null>(null);
  readonly isSubmittingUpgrade = signal<boolean>(false);

  readonly avatarInitials = computed(() => {
    const user = this.currentUser();
    if (!user) return '??';
    const f = user.firstName ? user.firstName.trim().charAt(0) : '';
    const l = user.lastName ? user.lastName.trim().charAt(0) : '';
    return (f + l).toUpperCase() || user.username.slice(0, 2).toUpperCase();
  });

  profileForm!: FormGroup;
  readonly isLoading = signal(false);
  readonly successMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  private readonly route = inject(ActivatedRoute);

  ngOnInit(): void {
    this.initForm();
    this.loadFollowData();
    this.checkUpgradeStatus();

    this.route.queryParams.subscribe(params => {
      if (params['upgrade'] === 'true') {
        setTimeout(() => this.openUpgradeModal(), 100);
      }
    });
  }

  checkUpgradeStatus(): void {
    this.upgradeService.getMyStatus().subscribe({
      next: (req) => this.upgradeStatus.set(req),
      error: () => {}
    });
  }

  loadFollowData(): void {
    const user = this.currentUser();
    if (!user || !user.username) return;

    const username = user.username;
    this.followService.getFollowers(username).subscribe({
      next: (data) => this.followersList.set(data),
      error: () => {}
    });

    this.followService.getFollowing(username).subscribe({
      next: (data) => this.followingList.set(data),
      error: () => {}
    });

    this.followService.getFollowStats(username).subscribe({
      next: (stats) => this.followStats.set(stats),
      error: () => {}
    });
  }

  openUpgradeModal(): void {
    const u = this.currentUser();
    this.channelNameInput.set(`${u?.username || 'Creator'} Channel`);
    this.upgradeReasonInput.set('Tôi muốn đăng video và sáng tạo nội dung trên hệ thống.');
    this.isUpgradeModalOpen = true;
    this.checkUpgradeStatus();
  }

  closeUpgradeModal(): void {
    this.isUpgradeModalOpen = false;
  }

  submitUpgradeRequest(): void {
    if (!this.channelNameInput().trim()) {
      this.toastService.error('Vui lòng nhập tên kênh muốn tạo.');
      return;
    }
    this.isSubmittingUpgrade.set(true);
    this.upgradeService.submitRequest(this.channelNameInput(), this.upgradeReasonInput()).subscribe({
      next: (req) => {
        this.upgradeStatus.set(req);
        this.isSubmittingUpgrade.set(false);
        this.toastService.success('Đã gửi phiếu yêu cầu nâng cấp tới Admin! Vui lòng chờ phê duyệt.');
      },
      error: (err) => {
        this.isSubmittingUpgrade.set(false);
        this.toastService.error(err?.error?.message || 'Không thể gửi phiếu yêu cầu.');
      }
    });
  }

  toggleFollow(targetUsername: string, isCurrentlyFollowing: boolean): void {
    if (isCurrentlyFollowing) {
      this.followService.unfollowUser(targetUsername).subscribe({
        next: () => {
          this.toastService.info(`Đã hủy theo dõi @${targetUsername}`);
          this.loadFollowData();
        },
        error: () => this.toastService.error('Không thể thực hiện thao tác')
      });
    } else {
      this.followService.followUser(targetUsername).subscribe({
        next: () => {
          this.toastService.success(`Đã theo dõi @${targetUsername}! 🔔`);
          this.loadFollowData();
        },
        error: () => this.toastService.error('Không thể thực hiện thao tác')
      });
    }
  }

  initForm(): void {
    const user = this.currentUser();
    this.profileForm = this.fb.group({
      username: [{ value: user?.username || '', disabled: true }],
      email: [user?.email || '', [Validators.required, Validators.email]],
      firstName: [user?.firstName || '', [Validators.required, Validators.maxLength(50)]],
      lastName: [user?.lastName || '', [Validators.required, Validators.maxLength(50)]],
      role: [{ value: user?.role || '', disabled: true }],
      birthDate: [user?.birthDate || '']
    });
  }

  onSubmit(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.successMessage.set(null);
    this.errorMessage.set(null);

    const user = this.currentUser();
    if (!user?.id) {
      this.errorMessage.set('User ID missing.');
      this.isLoading.set(false);
      return;
    }

    const payload = {
      firstName: this.profileForm.get('firstName')?.value,
      lastName: this.profileForm.get('lastName')?.value,
      email: this.profileForm.get('email')?.value,
      birthDate: this.profileForm.get('birthDate')?.value
    };

    this.userService.updateUser(user.id, payload).subscribe({
      next: (updatedUser: any) => {
        this.authService.updateCurrentUserSignal(updatedUser);
        this.isLoading.set(false);
        this.toastService.success('Profile updated successfully!');
      },
      error: (err: any) => {
        this.isLoading.set(false);
        const errorMsg = err?.error?.message || 'Failed to update profile. Please try again.';
        this.toastService.error(errorMsg);
      }
    });
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.profileForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  onLogout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.toastService.success('Logged out successfully.');
        this.router.navigate(['/auth/login']);
      },
      error: () => {
        this.authService.clearSession();
        this.router.navigate(['/auth/login']);
      }
    });
  }
}
