import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { UserActivityService, HistoryItem } from '../../core/services/user-activity.service';
import { ToastService } from '../../core/services/toast.service';
import { Video } from '../../core/models/video.model';

@Component({
  selector: 'app-my-videos',
  standalone: true,
  imports: [CommonModule, DecimalPipe, RouterLink],
  templateUrl: './my-videos.html',
  styleUrl: './my-videos.css'
})
export class MyVideos implements OnInit {
  private readonly authService = inject(AuthService);
  readonly userActivity = inject(UserActivityService);
  readonly themeService = inject(ThemeService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly currentUser = this.authService.currentUserSignal;
  readonly isLoggedIn = this.authService.isLoggedIn;
  readonly isAdmin = this.authService.isAdmin;
  readonly isAgent = this.authService.isAgent;
  readonly isDarkMode = this.themeService.isDarkMode;

  activeTab: 'liked' | 'watch-later' | 'history' = 'liked';
  selectedVideo = signal<Video | null>(null);
  isPlayerModalOpen = false;

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['tab'] === 'history') {
        this.activeTab = 'history';
      } else if (params['tab'] === 'watch-later') {
        this.activeTab = 'watch-later';
      } else {
        this.activeTab = 'liked';
      }
    });
  }

  setTab(tab: 'liked' | 'watch-later' | 'history'): void {
    this.activeTab = tab;
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  onUpgradeToAgent(): void {
    this.router.navigate(['/profile'], { queryParams: { upgrade: 'true' } });
  }

  playVideo(video: Video): void {
    if (video && video.id) {
      this.router.navigate(['/watch', video.id]);
    }
  }

  closePlayer(): void {
    this.isPlayerModalOpen = false;
    this.selectedVideo.set(null);
  }

  removeLiked(video: Video, event: Event): void {
    event.stopPropagation();
    this.userActivity.toggleLike(video);
  }

  removeWatchLater(video: Video, event: Event): void {
    event.stopPropagation();
    this.userActivity.toggleWatchLater(video);
  }

  removeHistory(videoId: number, event: Event): void {
    event.stopPropagation();
    this.userActivity.removeFromHistory(videoId);
  }

  clearHistory(): void {
    if (confirm('Bạn có chắc chắn muốn xóa toàn bộ lịch sử đã xem?')) {
      this.userActivity.clearHistory();
    }
  }

  onLogout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.toastService.success('Logged out successfully.');
        this.router.navigate(['/']);
      },
      error: () => {
        this.authService.clearSession();
        this.router.navigate(['/']);
      }
    });
  }

  formatDuration(seconds: number): string {
    if (!seconds) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  getUploaderFullName(video?: Video | null): string {
    if (!video) return 'Nguyen Agent';
    if (video.uploaderFullName && video.uploaderFullName.trim() && !video.uploaderFullName.includes('StreamHub Admin')) {
      return video.uploaderFullName.trim();
    }
    if (video.uploaderUsername) {
      const u = video.uploaderUsername.trim().toLowerCase();
      if (u === 'admin' || u === 'agent' || u === 'nguyen_agent') return 'Nguyen Agent';
      const parts = u.split(/[_.]/);
      return parts.map(p => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join(' ');
    }
    const user = this.currentUser();
    if (user && (user.firstName || user.lastName)) {
      return `${user.firstName || ''} ${user.lastName || ''}`.trim();
    }
    return 'Nguyen Agent';
  }

  getMediaUrl(url?: string): string {
    if (!url) return 'https://picsum.photos/400/225';
    if (url.startsWith('/')) {
      return `http://localhost:8080${url}`;
    }
    return url;
  }
}
