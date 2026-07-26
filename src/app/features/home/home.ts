import { Component, inject, signal, computed, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { VideoService } from '../../core/services/video.service';
import { CommentService } from '../../core/services/comment.service';
import { FollowService } from '../../core/services/follow.service';
import { UserActivityService } from '../../core/services/user-activity.service';
import { ToastService } from '../../core/services/toast.service';
import { Video, Category, PageResponse } from '../../core/models/video.model';
import { Comment } from '../../core/models/comment.model';
import { FollowStats } from '../../core/models/follow.model';

import { NotificationService, AppNotification } from '../../core/services/notification.service';
import { AgentUpgradeService } from '../../core/services/agent-upgrade.service';
import { AgentUpgradeRequest } from '../../core/models/agent-upgrade.model';
import { NotificationDrawerComponent } from '../../shared/components/notification-drawer/notification-drawer';
import { catchError, of } from 'rxjs';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, DecimalPipe, RouterLink, FormsModule, NotificationDrawerComponent],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class Home implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly videoService = inject(VideoService);
  private readonly commentService = inject(CommentService);
  readonly followService = inject(FollowService);
  readonly userActivity = inject(UserActivityService);
  readonly themeService = inject(ThemeService);
  private readonly toastService = inject(ToastService);
  private readonly notifService = inject(NotificationService);
  private readonly router = inject(Router);

  @ViewChild('playerVideo') playerVideoRef?: ElementRef<HTMLVideoElement>;

  readonly currentUser = this.authService.currentUserSignal;
  readonly isLoggedIn = this.authService.isLoggedIn;
  readonly isAdmin = this.authService.isAdmin;
  readonly isAgent = this.authService.isAgent;
  readonly isDarkMode = this.themeService.isDarkMode;

  readonly isNotifOpen = this.notifService.isNotifOpen;
  readonly notifications = this.notifService.notifications;
  readonly unreadCount = this.notifService.unreadCount;

  // Video Streaming State
  readonly videos = signal<Video[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly selectedVideo = signal<Video | null>(null);

  // Comments State (Fullstack Backend Integration with Nested Replies)
  readonly comments = signal<Comment[]>([]);
  newCommentText = '';
  replyingToCommentId = signal<number | null>(null);
  replyInputTexts: { [key: number]: string } = {};

  searchQuery = '';
  selectedCategoryId: number | null = null;
  isPlayerModalOpen = false;

  // Login Modal Popup State
  isLoginModalOpen = false;
  loginActionName = 'thực hiện thao tác này';

  // Computed Related Videos
  readonly relatedVideos = computed(() => {
    const current = this.selectedVideo();
    const all = this.videos();
    if (!current) return [];

    return all
      .filter(v => v.id !== current.id)
      .sort((a, b) => {
        if (a.category?.id === current.category?.id) return -1;
        if (b.category?.id === current.category?.id) return 1;
        return 0;
      })
      .slice(0, 8);
  });

  readonly longVideos = computed(() => {
    return this.videos().filter(v => v.videoType !== 'SHORT');
  });

  readonly shortVideos = computed(() => {
    return this.videos().filter(v => v.videoType === 'SHORT');
  });

  getCategoryIcon(cat?: Category | null): string {
    if (!cat) return 'fas fa-fire';
    if (cat.icon && cat.icon.trim()) return cat.icon;
    const name = cat.name.toLowerCase();
    if (name.includes('tech') || name.includes('công nghệ')) return 'fas fa-laptop-code';
    if (name.includes('entertain') || name.includes('giải trí')) return 'fas fa-film';
    if (name.includes('educat') || name.includes('giáo dục')) return 'fas fa-graduation-cap';
    if (name.includes('music') || name.includes('âm nhạc')) return 'fas fa-music';
    if (name.includes('game') || name.includes('trò chơi')) return 'fas fa-gamepad';
    return 'fas fa-play';
  }

  getFeaturedVideo(): Video | null {
    const list = this.longVideos();
    return list.length > 0 ? list[0] : null;
  }

  ngOnInit(): void {
    this.loadCategories();
    this.loadVideos();
    this.loadUserFollowing();
  }

  // Subscriptions & Sidebar State
  readonly followingList = signal<any[]>([]);
  readonly showAllSubscriptions = signal<boolean>(false);
  activeNavTab = 'home';

  loadUserFollowing(): void {
    const user = this.currentUser();
    if (user && user.username) {
      this.followService.getFollowing(user.username).subscribe({
        next: (following) => {
          this.followingList.set(following || []);
          const set = new Set<string>();
          (following || []).forEach(f => set.add(f.username));
          this.followedChannels.set(set);
        },
        error: () => {
          this.followingList.set([]);
        }
      });
    } else {
      this.followingList.set([]);
    }
  }

  getDisplayedSubscriptions(): any[] {
    const list = this.followingList();
    if (this.showAllSubscriptions()) {
      return list;
    }
    return list.slice(0, 7);
  }

  setNavTab(tab: string): void {
    this.activeNavTab = tab;
    if (tab === 'trending') {
      this.router.navigate(['/trending']);
    } else {
      this.loadVideos();
    }
  }

  loadCategories(): void {
    this.videoService.getCategories().subscribe({
      next: (cats: Category[]) => this.categories.set(cats),
      error: (err: unknown) => console.error('Error fetching categories', err)
    });
  }

  loadVideos(): void {
    this.isLoading.set(true);
    this.videoService.getVideos(0, 50, this.searchQuery, this.selectedCategoryId || undefined).subscribe({
      next: (res: PageResponse<Video>) => {
        let list = res.content || [];
        if (list.length === 0 && !this.searchQuery && !this.selectedCategoryId) {
          list = this.getFallbackVideos();
        }
        this.videos.set(list);
        this.isLoading.set(false);
      },
      error: () => {
        this.videos.set(this.getFallbackVideos());
        this.isLoading.set(false);
      }
    });
  }

  onSearch(): void {
    this.loadVideos();
  }

  selectCategory(catId: number | null): void {
    this.selectedCategoryId = catId;
    this.loadVideos();
  }

  playVideo(video: Video): void {
    if (video && video.id) {
      this.router.navigate(['/watch', video.id]);
    }
  }

  navigateToChannel(video: Video, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    const uname = video.uploaderUsername || 'nguyen_agent';
    this.router.navigate(['/channel', uname]);
  }

  closePlayer(): void {
    this.isPlayerModalOpen = false;
    this.selectedVideo.set(null);
    this.comments.set([]);
    this.newCommentText = '';
    this.replyingToCommentId.set(null);
  }

  /* Comments Backend Logic */
  loadComments(videoId: number): void {
    this.commentService.getCommentsByVideoId(videoId).subscribe({
      next: (data: Comment[]) => {
        this.comments.set(data);
      },
      error: (err: unknown) => {
        console.error('Error fetching comments from API Gateway', err);
      }
    });
  }

  onAddComment(parentId?: number | null): void {
    const text = parentId ? this.replyInputTexts[parentId] : this.newCommentText;
    if (!text || !text.trim()) return;
    if (!this.requireLogin('bình luận về video này')) return;

    const video = this.selectedVideo();
    const user = this.currentUser();
    if (!video || !video.id) return;

    const fullName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : undefined;

    this.commentService.addComment(video.id, text.trim(), parentId, user?.id, fullName).subscribe({
      next: () => {
        if (parentId) {
          this.replyInputTexts[parentId] = '';
          this.replyingToCommentId.set(null);
        } else {
          this.newCommentText = '';
        }
        if (video.id) this.loadComments(video.id);
        this.toastService.success('Đã gửi bình luận!');
      },
      error: (err: unknown) => {
        console.error('Failed to post comment', err);
        this.toastService.error('Đăng bình luận thất bại. Vui lòng thử lại!');
      }
    });
  }

  toggleReplyInput(commentId: number, targetUser?: string): void {
    if (!this.requireLogin('trả lời bình luận này')) return;
    if (this.replyingToCommentId() === commentId && !targetUser) {
      this.replyingToCommentId.set(null);
    } else {
      this.replyingToCommentId.set(commentId);
      if (targetUser) {
        this.replyInputTexts[commentId] = `@${targetUser} `;
      } else if (!this.replyInputTexts[commentId]) {
        this.replyInputTexts[commentId] = '';
      }
    }
  }

  onDeleteComment(commentId: number): void {
    if (confirm('Bạn có chắc chắn muốn xóa bình luận này?')) {
      this.commentService.deleteComment(commentId).subscribe({
        next: () => {
          const video = this.selectedVideo();
          if (video && video.id) this.loadComments(video.id);
          this.toastService.info('Đã xóa bình luận.');
        },
        error: (err: unknown) => {
          console.error('Failed to delete comment', err);
          this.toastService.error('Không thể xóa bình luận này.');
        }
      });
    }
  }

  private readonly agentUpgradeService = inject(AgentUpgradeService);

  readonly isUpgradeModalOpen = signal<boolean>(false);
  readonly upgradeChannelName = signal<string>('');
  readonly upgradeReason = signal<string>('');
  readonly upgradeStatus = signal<AgentUpgradeRequest | null>(null);
  readonly isSubmittingUpgrade = signal<boolean>(false);

  followedChannels = signal<Set<string>>(new Set());

  onUpgradeToAgent(): void {
    this.router.navigate(['/profile'], { queryParams: { upgrade: 'true' } });
  }

  submitUpgradeRequest(): void {
    const name = this.upgradeChannelName().trim();
    const reason = this.upgradeReason().trim();
    if (!name) {
      this.toastService.error('Vui lòng nhập tên kênh muốn tạo.');
      return;
    }
    this.isSubmittingUpgrade.set(true);
    this.agentUpgradeService.submitRequest(name, reason).subscribe({
      next: (req) => {
        this.upgradeStatus.set(req);
        this.isSubmittingUpgrade.set(false);
        this.toastService.success('Đã gửi phiếu đăng ký nâng cấp tới Admin thành công! Vui lòng chờ phê duyệt.');
      },
      error: (err) => {
        this.isSubmittingUpgrade.set(false);
        this.toastService.error(err?.error?.message || 'Không thể gửi phiếu nâng cấp.');
      }
    });
  }

  toggleNotifications(): void {
    this.notifService.toggleNotifications();
  }

  onToggleFollow(targetUsername?: string, event?: Event): void {
    if (event) event.stopPropagation();
    if (!targetUsername) targetUsername = 'StreamHub Official';
    if (!this.requireLogin('theo dõi kênh này')) return;

    const current = this.followedChannels();
    const isFollowing = current.has(targetUsername);

    if (isFollowing) {
      this.followService.unfollowUser(targetUsername).subscribe({
        next: () => {
          const nextSet = new Set(current);
          nextSet.delete(targetUsername);
          this.followedChannels.set(nextSet);
          this.toastService.info(`Đã hủy theo dõi @${targetUsername}`);
        },
        error: () => {
          const nextSet = new Set(current);
          nextSet.delete(targetUsername);
          this.followedChannels.set(nextSet);
          this.toastService.info(`Đã hủy theo dõi @${targetUsername}`);
        }
      });
    } else {
      this.followService.followUser(targetUsername).subscribe({
        next: () => {
          const nextSet = new Set(current);
          nextSet.add(targetUsername);
          this.followedChannels.set(nextSet);
          this.toastService.success(`Đã theo dõi kênh @${targetUsername}! 🔔`);
        },
        error: () => {
          const nextSet = new Set(current);
          nextSet.add(targetUsername);
          this.followedChannels.set(nextSet);
          this.toastService.success(`Đã theo dõi kênh @${targetUsername}! 🔔`);
        }
      });
    }
  }

  isChannelFollowed(username?: string): boolean {
    if (!username) username = 'StreamHub Official';
    return this.followedChannels().has(username);
  }

  requireLogin(actionName: string): boolean {
    if (!this.isLoggedIn()) {
      this.loginActionName = actionName;
      this.isLoginModalOpen = true;
      return false;
    }
    return true;
  }

  closeLoginModal(): void {
    this.isLoginModalOpen = false;
  }

  goToLogin(): void {
    this.isLoginModalOpen = false;
    this.router.navigate(['/auth/login']);
  }

  goToRegister(): void {
    this.isLoginModalOpen = false;
    this.router.navigate(['/auth/register']);
  }

  onLikeVideo(video: Video, event?: Event): void {
    if (event) event.stopPropagation();
    if (!this.requireLogin('thích video này')) return;
    const isNowLiked = this.userActivity.toggleLike(video);
    if (isNowLiked) {
      const liker = this.currentUser()?.username || 'user';
      this.videoService.likeVideo(video.id, liker).subscribe({
        next: () => console.log(`Video liked via backend API by ${liker} for uploader ${video.uploaderUsername}`),
        error: () => {}
      });
    }
  }

  onWatchLater(video: Video, event?: Event): void {
    if (event) event.stopPropagation();
    if (!this.requireLogin('thêm video vào danh sách Xem Sau')) return;
    this.userActivity.toggleWatchLater(video);
  }

  onDownloadVideo(video: Video, event?: Event): void {
    if (event) event.stopPropagation();
    if (!this.requireLogin('tải video này xuống')) return;

    const fullUrl = this.getMediaUrl(video.videoUrl);
    const link = document.createElement('a');
    link.href = fullUrl;
    link.target = '_blank';
    link.download = video.title || 'video.mp4';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    this.toastService.success(`Đang mở liên kết tải video "${video.title}"... 📥`);
  }

  onShareVideo(video: Video, event?: Event): void {
    if (event) event.stopPropagation();
    const fullUrl = this.getMediaUrl(video.videoUrl);
    navigator.clipboard.writeText(fullUrl);
    this.toastService.info(`Đã sao chép liên kết video vào khay nhớ tạm! 📋`);
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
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

  getMediaUrl(url?: string): string {
    if (!url) return 'https://picsum.photos/400/225';
    if (url.startsWith('/')) {
      return `http://localhost:8080${url}`;
    }
    return url;
  }

  getUploaderUsername(video?: Video | null): string {
    if (!video) return 'admin';
    return video.uploaderUsername || 'admin';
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

  private getFallbackVideos(): Video[] {
    return [
      {
        id: 101,
        title: 'Building Microservices Architecture with Spring Boot',
        description: 'Comprehensive video tutorial on microservice design patterns, API Gateways, and event streaming.',
        thumbnailUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&auto=format&fit=crop',
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        category: { id: 1, name: 'Technology' },
        uploaderUsername: 'admin',
        uploaderFullName: 'Huan Nguyen',
        duration: 840,
        views: 14200,
        status: 'PUBLISHED',
        isActive: true,
        createdAt: '2026-07-01'
      },
      {
        id: 102,
        title: 'Angular 18 & Reactive Signals Deep Dive',
        description: 'Learn how to manage application state effortlessly using Angular 18 Signals and Standalone components.',
        thumbnailUrl: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&auto=format&fit=crop',
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        category: { id: 1, name: 'Technology' },
        uploaderUsername: 'john_doe',
        uploaderFullName: 'John Doe',
        duration: 620,
        views: 9850,
        status: 'PUBLISHED',
        isActive: true,
        createdAt: '2026-07-05'
      },
      {
        id: 103,
        title: 'Cinematic Nature & Wildlife 4K Documentary',
        description: 'Breathtaking footage of wildlife, rainforests, and natural landscapes around the world.',
        thumbnailUrl: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=600&auto=format&fit=crop',
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        category: { id: 2, name: 'Entertainment' },
        uploaderUsername: 'nature_studio',
        uploaderFullName: 'Nature Wildlife Channel',
        duration: 1200,
        views: 45300,
        status: 'PUBLISHED',
        isActive: true,
        createdAt: '2026-06-20'
      },
      {
        id: 104,
        title: 'UI/UX Design Masterclass 2026',
        description: 'Modern web UI design principles, color theory, typography, and interactive prototyping.',
        thumbnailUrl: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=600&auto=format&fit=crop',
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        category: { id: 3, name: 'Education' },
        uploaderUsername: 'ui_expert',
        uploaderFullName: 'UI/UX Academy',
        duration: 950,
        views: 22100,
        status: 'PUBLISHED',
        isActive: true,
        createdAt: '2026-07-10'
      }
    ];
  }
}
