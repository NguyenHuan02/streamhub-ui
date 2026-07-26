import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { VideoService } from '../../core/services/video.service';
import { FollowService } from '../../core/services/follow.service';
import { UserActivityService } from '../../core/services/user-activity.service';
import { ToastService } from '../../core/services/toast.service';
import { NotificationService } from '../../core/services/notification.service';
import { NotificationDrawerComponent } from '../../shared/components/notification-drawer/notification-drawer';
import { Video } from '../../core/models/video.model';

export interface TrendingTab {
  id: string;
  name: string;
  icon: string;
  description: string;
}

@Component({
  selector: 'app-trending',
  standalone: true,
  imports: [CommonModule, DecimalPipe, RouterLink, FormsModule, NotificationDrawerComponent],
  templateUrl: './trending.html',
  styleUrl: './trending.css'
})
export class Trending implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly videoService = inject(VideoService);
  readonly followService = inject(FollowService);
  readonly userActivity = inject(UserActivityService);
  readonly themeService = inject(ThemeService);
  private readonly toastService = inject(ToastService);
  private readonly notifService = inject(NotificationService);
  private readonly router = inject(Router);

  readonly currentUser = this.authService.currentUserSignal;
  readonly isLoggedIn = this.authService.isLoggedIn;
  readonly isAdmin = this.authService.isAdmin;
  readonly isAgent = this.authService.isAgent;
  readonly isDarkMode = this.themeService.isDarkMode;

  readonly isNotifOpen = this.notifService.isNotifOpen;
  readonly notifications = this.notifService.notifications;
  readonly unreadCount = this.notifService.unreadCount;

  readonly videos = signal<Video[]>([]);
  readonly isLoading = signal<boolean>(false);
  selectedTab = signal<string>('now');

  followingList = signal<any[]>([]);
  showAllSubscriptions = signal<boolean>(false);
  activeNavTab = 'trending';

  searchQuery = '';
  isLoginModalOpen = false;
  loginActionName = 'thực hiện thao tác này';

  trendingTabs: TrendingTab[] = [
    { id: 'now', name: '🔥 Bảng Xếp Hạng Mới', icon: 'fas fa-fire', description: 'Video có tốc độ tăng trưởng lượt xem & tương tác cao nhất hệ thống' },
    { id: 'music', name: '🎵 Âm Nhạc Hot', icon: 'fas fa-music', description: 'MV ca nhạc, giai điệu bắt xịu & âm thanh xu hướng TikTok' },
    { id: 'gaming', name: '🎮 Gaming Highlight', icon: 'fas fa-gamepad', description: 'Pha highlight đỉnh cao, livestream esport & game bùng nổ' },
    { id: 'tech', name: '💻 Công Nghệ & AI', icon: 'fas fa-laptop-code', description: 'Đột phá AI, review thiết bị công nghệ & lập trình mới nhất' },
    { id: 'movies', name: '🎬 Phim & Giải Trí', icon: 'fas fa-film', description: 'Trailer phim bom tấn, hài hước & nội dung sáng tạo thịnh hành' }
  ];

  // Shorts / TikTok Viral Reel Items
  tiktokReels = computed(() => {
    const list = this.videos().filter(v => v.videoType === 'SHORT');
    return list.map((v, idx) => ({
      ...v,
      heatScore: Math.floor((v.views || 1000) * 1.5 + (idx + 1) * 250),
      rank: idx + 1
    }));
  });

  // Top 3 Spotlight Champion Videos
  topSpotlights = computed(() => {
    const sorted = [...this.videos()]
      .filter(v => v.videoType !== 'SHORT')
      .sort((a, b) => (b.views || 0) - (a.views || 0));
    return sorted.slice(0, 3);
  });

  // Remaining Ranked Videos
  rankedVideos = computed(() => {
    const tab = this.selectedTab();
    let list = [...this.videos()].filter(v => v.videoType !== 'SHORT');

    if (tab === 'music') {
      list = list.filter(v => (v.category?.name || '').toLowerCase().includes('music') || (v.category?.name || '').toLowerCase().includes('âm nhạc'));
    } else if (tab === 'gaming') {
      list = list.filter(v => (v.category?.name || '').toLowerCase().includes('game') || (v.category?.name || '').toLowerCase().includes('trò chơi'));
    } else if (tab === 'tech') {
      list = list.filter(v => (v.category?.name || '').toLowerCase().includes('tech') || (v.category?.name || '').toLowerCase().includes('công nghệ'));
    } else if (tab === 'movies') {
      list = list.filter(v => (v.category?.name || '').toLowerCase().includes('entertain') || (v.category?.name || '').toLowerCase().includes('giải trí'));
    }

    if (list.length === 0) {
      list = [...this.videos()].filter(v => v.videoType !== 'SHORT');
    }

    list.sort((a, b) => (b.views || 0) - (a.views || 0));
    return list;
  });

  ngOnInit(): void {
    this.loadTrendingVideos();
    this.loadUserFollowing();
  }

  loadUserFollowing(): void {
    const user = this.currentUser();
    if (user && user.username) {
      this.followService.getFollowing(user.username).subscribe({
        next: (res) => this.followingList.set(res || []),
        error: () => this.followingList.set([])
      });
    } else {
      this.followingList.set([]);
    }
  }

  getDisplayedSubscriptions(): any[] {
    const list = this.followingList();
    return this.showAllSubscriptions() ? list : list.slice(0, 7);
  }

  loadTrendingVideos(): void {
    this.isLoading.set(true);
    this.videoService.getVideos(0, 50, this.searchQuery).subscribe({
      next: (res) => {
        let list = res.content || [];
        if (list.length === 0) list = this.getFallbackVideos();
        list.sort((a, b) => (b.views || 0) - (a.views || 0));
        this.videos.set(list);
        this.isLoading.set(false);
      },
      error: () => {
        const fallback = this.getFallbackVideos();
        fallback.sort((a, b) => (b.views || 0) - (a.views || 0));
        this.videos.set(fallback);
        this.isLoading.set(false);
      }
    });
  }

  onSearch(): void {
    this.loadTrendingVideos();
  }

  setNavTab(tab: string): void {
    this.activeNavTab = tab;
    if (tab === 'home') {
      this.router.navigate(['/']);
    } else {
      this.loadTrendingVideos();
    }
  }

  selectTab(tabId: string): void {
    this.selectedTab.set(tabId);
  }

  playVideo(video: Video): void {
    if (video && video.id) {
      this.router.navigate(['/watch', video.id]);
    }
  }

  navigateToChannel(uploaderUsername?: string, event?: Event): void {
    if (event) event.stopPropagation();
    const username = uploaderUsername || 'admin';
    this.router.navigate(['/channel', username]);
  }

  isOwnContent(uploaderUsername?: string): boolean {
    const user = this.currentUser();
    if (!user || !user.username || !uploaderUsername) return false;
    const current = user.username.trim().toLowerCase();
    const target = uploaderUsername.trim().toLowerCase();
    if (current === target) return true;
    const isCurrentAgent = current === 'agent' || current === 'nguyen_agent' || current === 'admin';
    const isTargetAgent = target === 'agent' || target === 'nguyen_agent' || target === 'admin';
    return isCurrentAgent && isTargetAgent;
  }

  onUpgradeToAgent(): void {
    this.router.navigate(['/profile'], { queryParams: { upgrade: 'true' } });
  }

  onLikeVideo(video: Video, event?: Event): void {
    if (event) event.stopPropagation();
    if (this.isOwnContent(video.uploaderUsername)) {
      this.toastService.warning('Bạn không thể thích video của chính mình.');
      return;
    }
    if (!this.requireLogin('yêu thích video này')) return;
    const isNowLiked = this.userActivity.toggleLike(video);
    if (isNowLiked) {
      const liker = this.currentUser()?.username || 'user';
      this.videoService.likeVideo(video.id, liker).subscribe();
    }
  }

  onWatchLater(video: Video, event?: Event): void {
    if (event) event.stopPropagation();
    if (this.isOwnContent(video.uploaderUsername)) {
      this.toastService.warning('Bạn không thể thêm video của chính mình vào Xem Sau.');
      return;
    }
    if (!this.requireLogin('thêm video vào danh sách Xem Sau')) return;
    this.userActivity.toggleWatchLater(video);
  }

  requireLogin(actionName: string): boolean {
    if (this.isLoggedIn()) return true;
    this.loginActionName = actionName;
    this.isLoginModalOpen = true;
    return false;
  }

  closeLoginModal(): void {
    this.isLoginModalOpen = false;
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  toggleNotifications(): void {
    this.notifService.toggleNotifications();
  }

  isLiked(videoId?: number): boolean {
    return this.userActivity.isLiked(videoId);
  }

  isWatchLater(videoId?: number): boolean {
    return this.userActivity.isWatchLater(videoId);
  }

  onLogout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.toastService.success('Đã đăng xuất thành công.');
        this.router.navigate(['/']);
      },
      error: () => {
        this.authService.clearSession();
        this.router.navigate(['/']);
      }
    });
  }

  getMediaUrl(url?: string): string {
    if (!url) return 'https://picsum.photos/400/225';
    if (url.startsWith('/')) return `http://localhost:8080${url}`;
    return url;
  }

  getUploaderFullName(video?: Video): string {
    if (!video) return 'Nguyen Agent';
    if (video.uploaderFullName && video.uploaderFullName.trim() && !video.uploaderFullName.includes('StreamHub Admin')) {
      return video.uploaderFullName.trim();
    }
    if (video.uploaderUsername) {
      const u = video.uploaderUsername.trim().toLowerCase();
      if (u === 'admin' || u === 'agent' || u === 'nguyen_agent') return 'Nguyen Agent';
      return u.split(/[_.]/).map(s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()).join(' ');
    }
    return 'Nguyen Agent';
  }

  formatDuration(seconds?: number): string {
    if (!seconds) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  getFallbackVideos(): Video[] {
    return [
      {
        id: 101,
        title: 'Building Microservices Architecture with Spring Boot & RabbitMQ 2026',
        description: 'Hướng dẫn thiết kế kiến trúc Microservices chuyên nghiệp, xử lý bất đồng bộ và RabbitMQ.',
        thumbnailUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&auto=format&fit=crop',
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        category: { id: 1, name: 'Technology' },
        uploaderUsername: 'admin',
        uploaderFullName: 'Huan Nguyen',
        duration: 840,
        views: 89400,
        status: 'PUBLISHED',
        isActive: true,
        createdAt: '2026-07-01'
      },
      {
        id: 102,
        title: 'Angular 18 & Reactive Signals Deep Dive Masterclass',
        description: 'Lập trình ứng dụng Web hiện đại với Angular Signals, Standalone Components & Dark Mode Glassmorphism.',
        thumbnailUrl: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&auto=format&fit=crop',
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        category: { id: 1, name: 'Technology' },
        uploaderUsername: 'john_doe',
        uploaderFullName: 'John Doe',
        duration: 620,
        views: 65200,
        status: 'PUBLISHED',
        isActive: true,
        createdAt: '2026-07-05'
      },
      {
        id: 103,
        title: 'Cinematic Nature & Wildlife 4K Documentary Highlights',
        description: 'Thước phim thiên nhiên hoang dã 4K bùng nổ âm thanh sống động.',
        thumbnailUrl: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=600&auto=format&fit=crop',
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        category: { id: 2, name: 'Entertainment' },
        uploaderUsername: 'nature_studio',
        uploaderFullName: 'Nature Channel',
        duration: 1200,
        views: 45300,
        status: 'PUBLISHED',
        isActive: true,
        createdAt: '2026-06-20'
      },
      {
        id: 104,
        title: 'UI/UX Design Masterclass 2026: Glassmorphism & Animations',
        description: 'Nghệ thuật thiết kế giao diện cao cấp cuốn hút người dùng ngay từ cái nhìn đầu tiên.',
        thumbnailUrl: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=600&auto=format&fit=crop',
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        category: { id: 3, name: 'Education' },
        uploaderUsername: 'ui_expert',
        uploaderFullName: 'UI Academy',
        duration: 950,
        views: 32100,
        status: 'PUBLISHED',
        isActive: true,
        createdAt: '2026-07-10'
      }
    ];
  }
}
