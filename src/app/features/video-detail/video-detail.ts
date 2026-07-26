import { Component, inject, signal, computed, OnInit, ElementRef, ViewChild } from '@angular/core';
import { CommonModule, DecimalPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { VideoService } from '../../core/services/video.service';
import { CommentService } from '../../core/services/comment.service';
import { FollowService } from '../../core/services/follow.service';
import { UserActivityService } from '../../core/services/user-activity.service';
import { ToastService } from '../../core/services/toast.service';
import { Video, Category } from '../../core/models/video.model';
import { Comment } from '../../core/models/comment.model';

import { NotificationService, AppNotification } from '../../core/services/notification.service';

@Component({
  selector: 'app-video-detail',
  standalone: true,
  imports: [CommonModule, DecimalPipe, DatePipe, RouterLink, FormsModule],
  templateUrl: './video-detail.html',
  styleUrl: './video-detail.css'
})
export class VideoDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly videoService = inject(VideoService);
  private readonly commentService = inject(CommentService);
  readonly followService = inject(FollowService);
  readonly userActivity = inject(UserActivityService);
  readonly themeService = inject(ThemeService);
  private readonly toastService = inject(ToastService);
  private readonly notifService = inject(NotificationService);

  @ViewChild('playerVideo') playerVideoRef?: ElementRef<HTMLVideoElement>;
  @ViewChild('shortsVideo') shortsVideoRef?: ElementRef<HTMLVideoElement>;
  @ViewChild('shortsHeartContainer') shortsHeartContainer?: ElementRef<HTMLDivElement>;

  isPlayIconVisible = signal<boolean>(false);
  isPauseIconVisible = signal<boolean>(false);

  readonly currentUser = this.authService.currentUserSignal;
  readonly isLoggedIn = this.authService.isLoggedIn;
  readonly isAdmin = this.authService.isAdmin;
  readonly isAgent = this.authService.isAgent;
  readonly isDarkMode = this.themeService.isDarkMode;

  readonly isNotifOpen = this.notifService.isNotifOpen;
  readonly notifications = this.notifService.notifications;
  readonly unreadCount = this.notifService.unreadCount;

  readonly video = signal<Video | null>(null);
  readonly relatedVideos = signal<Video[]>([]);
  readonly comments = signal<Comment[]>([]);
  readonly isLoading = signal<boolean>(true);

  newCommentText = '';
  newShortCommentText = '';
  replyingToCommentId = signal<number | null>(null);
  replyInputTexts: { [key: number]: string } = {};
  expandedShortsReplies: { [key: number]: boolean } = {};
  followedChannels = signal<Set<string>>(new Set());
  readonly followingList = signal<any[]>([]);
  readonly showAllSubscriptions = signal<boolean>(false);
  activeNavTab = 'home';

  // Shorts State & Methods
  isShortsPlaying = true;
  isShortsMuted = false;
  isShortsCommentsOpen = false;
  shortsProgress = signal<number>(0);
  shortsVolume = 0.5;

  readonly recommendedShorts = computed(() => {
    // Return all related videos that are of type SHORT
    return this.relatedVideos().filter(v => v.videoType === 'SHORT');
  });

  onShortsTimeUpdate(event: any): void {
    const videoEl = event.target;
    if (videoEl && videoEl.duration) {
      this.shortsProgress.set((videoEl.currentTime / videoEl.duration) * 100);
    }
  }

  readonly nextShortVideoId = computed(() => {
    const currentVideo = this.video();
    if (!currentVideo || currentVideo.videoType !== 'SHORT') return null;
    const related = this.relatedVideos();
    if (related.length === 0) return null;
    const index = related.findIndex(v => v.id === currentVideo.id);
    if (index === -1) {
      return related[0]?.id || null;
    }
    return related[(index + 1) % related.length]?.id || null;
  });

  readonly prevShortVideoId = computed(() => {
    const currentVideo = this.video();
    if (!currentVideo || currentVideo.videoType !== 'SHORT') return null;
    const related = this.relatedVideos();
    if (related.length === 0) return null;
    const index = related.findIndex(v => v.id === currentVideo.id);
    if (index === -1) {
      return related[related.length - 1]?.id || null;
    }
    return related[(index - 1 + related.length) % related.length]?.id || null;
  });

  togglePlayShorts(): void {
    const video = this.shortsVideoRef?.nativeElement;
    if (video) {
      if (!video.paused) {
        video.pause();
        this.isShortsPlaying = false;
        this.showPlayStateIcon(false);
      } else {
        video.play().then(() => {
          this.isShortsPlaying = true;
          this.showPlayStateIcon(true);
        }).catch(() => {
          this.isShortsPlaying = false;
        });
      }
    }
  }

  showPlayStateIcon(isPlaying: boolean): void {
    if (isPlaying) {
      this.isPlayIconVisible.set(true);
      this.isPauseIconVisible.set(false);
      setTimeout(() => this.isPlayIconVisible.set(false), 500);
    } else {
      this.isPauseIconVisible.set(true);
      this.isPlayIconVisible.set(false);
      setTimeout(() => this.isPauseIconVisible.set(false), 500);
    }
  }

  spawnFloatingHearts(): void {
    const container = this.shortsHeartContainer?.nativeElement;
    if (!container) return;

    for (let i = 0; i < 15; i++) {
      const heart = document.createElement('i');
      heart.className = 'fas fa-heart text-danger position-absolute';
      
      // Random starting position near bottom center
      const startX = 40 + Math.random() * 20; // % from left
      const startY = 80 + Math.random() * 10; // % from top
      const size = 15 + Math.random() * 20; // px
      const duration = 1 + Math.random() * 1.5; // s
      const delay = Math.random() * 0.3; // s
      const driftX = (Math.random() - 0.5) * 60; // px
      
      heart.style.left = `${startX}%`;
      heart.style.top = `${startY}%`;
      heart.style.fontSize = `${size}px`;
      heart.style.opacity = '0.9';
      heart.style.pointerEvents = 'none';
      heart.style.zIndex = '5';
      heart.style.transition = `transform ${duration}s ease-out, opacity ${duration}s ease-out`;
      heart.style.transitionDelay = `${delay}s`;
      
      container.appendChild(heart);
      
      setTimeout(() => {
        heart.style.transform = `translate(${driftX}px, -300px) scale(1.3) rotate(${driftX * 0.5}deg)`;
        heart.style.opacity = '0';
      }, 50);

      setTimeout(() => {
        heart.remove();
      }, (duration + delay) * 1000 + 100);
    }
  }

  toggleMuteShorts(): void {
    const video = this.shortsVideoRef?.nativeElement;
    if (video) {
      video.muted = !video.muted;
      this.isShortsMuted = video.muted;
    }
  }

  onShortsVolumeChange(event: any): void {
    const video = this.shortsVideoRef?.nativeElement;
    const val = parseFloat(event.target.value);
    this.shortsVolume = val;
    if (video) {
      video.volume = val;
      if (val === 0) {
        video.muted = true;
        this.isShortsMuted = true;
      } else {
        video.muted = false;
        this.isShortsMuted = false;
      }
    }
  }

  toggleShortsComments(): void {
    this.isShortsCommentsOpen = !this.isShortsCommentsOpen;
  }

  toggleReplies(commentId: number): void {
    this.expandedShortsReplies[commentId] = !this.expandedShortsReplies[commentId];
  }

  isRepliesExpanded(commentId: number): boolean {
    return !!this.expandedShortsReplies[commentId];
  }

  navigateToVideo(id: number): void {
    this.isShortsCommentsOpen = false;
    this.router.navigate(['/watch', id]);
  }

  // Login Modal State
  isLoginModalOpen = false;
  loginActionName = 'thực hiện thao tác này';

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      const id = +params['id'];
      if (id) {
        this.loadVideoDetail(id);
      }
    });
    this.loadUserFollowing();
  }

  loadVideoDetail(id: number): void {
    this.isLoading.set(true);
    this.videoService.getVideoById(id).subscribe({
      next: (videoData: Video) => {
        this.video.set(videoData);
        this.isLoading.set(false);
        this.loadComments(id);
        this.loadRelatedVideos(videoData);
        this.userActivity.addToHistory(videoData);

        // Auto volume 50%
        setTimeout(() => {
          const activeVideo = videoData.videoType === 'SHORT' ? this.shortsVideoRef?.nativeElement : this.playerVideoRef?.nativeElement;
          if (activeVideo) {
            activeVideo.volume = 0.5;
            if (videoData.videoType === 'SHORT') {
              activeVideo.muted = false;
              this.isShortsMuted = false;
              activeVideo.play().then(() => {
                this.isShortsPlaying = true;
              }).catch(() => {
                this.isShortsPlaying = false;
              });
            }
          }
        }, 150);

        this.videoService.incrementViews(id).subscribe({
          next: (updated: Video) => this.video.set(updated),
          error: () => {}
        });
      },
      error: () => {
        const fallback = this.getFallbackVideoById(id);
        if (fallback) {
          this.video.set(fallback);
          this.loadRelatedVideos(fallback);
          this.userActivity.addToHistory(fallback);
        } else {
          this.toastService.error('Không tìm thấy video');
          this.router.navigate(['/']);
        }
        this.isLoading.set(false);
      }
    });
  }

  onUpgradeToAgent(): void {
    this.router.navigate(['/profile'], { queryParams: { upgrade: 'true' } });
  }

  loadComments(videoId: number): void {
    this.commentService.getCommentsByVideoId(videoId).subscribe({
      next: (data) => {
        const processed = (data || []).map((c: any) => ({
          ...c,
          flatReplies: this.flattenReplies(c.replies)
        }));
        this.comments.set(processed);
      },
      error: () => {}
    });
  }

  flattenReplies(replies: any[]): any[] {
    if (!replies || replies.length === 0) return [];
    const flatList: any[] = [];
    const collect = (list: any[]) => {
      for (const r of list) {
        flatList.push(r);
        if (r.replies && r.replies.length > 0) {
          collect(r.replies);
        }
      }
    };
    collect(replies);
    flatList.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    return flatList;
  }

  trackByCommentId(index: number, item: any): number {
    return item.id;
  }

  loadRelatedVideos(currentVideo: Video): void {
    this.videoService.getVideos(0, 100).subscribe({
      next: (res) => {
        const list = res.content || [];
        if (currentVideo.videoType === 'SHORT') {
          this.relatedVideos.set(list.filter(v => v.videoType === 'SHORT'));
        } else {
          this.relatedVideos.set(list.filter(v => v.id !== currentVideo.id).slice(0, 8));
        }
      },
      error: () => {
        this.relatedVideos.set([]);
      }
    });
  }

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
    } else if (tab === 'home') {
      this.router.navigate(['/']);
    }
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

  isOwnComment(commentUsername?: string): boolean {
    return this.isOwnContent(commentUsername);
  }

  onToggleFollow(targetUsername?: string, event?: Event): void {
    if (event) event.stopPropagation();
    if (!targetUsername) targetUsername = 'admin';
    if (this.isOwnContent(targetUsername)) {
      this.toastService.warning('Bạn không thể theo dõi kênh của chính mình.');
      return;
    }
    if (!this.requireLogin('theo dõi kênh này')) return;

    const currentSet = this.followedChannels();
    const isFollowing = currentSet.has(targetUsername);

    if (isFollowing) {
      this.followService.unfollowUser(targetUsername).subscribe({
        next: () => {
          const nextSet = new Set(currentSet);
          nextSet.delete(targetUsername!);
          this.followedChannels.set(nextSet);
          this.toastService.info(`Đã hủy theo dõi kênh @${targetUsername}`);
        },
        error: () => {
          const nextSet = new Set(currentSet);
          nextSet.delete(targetUsername!);
          this.followedChannels.set(nextSet);
          this.toastService.info(`Đã hủy theo dõi kênh @${targetUsername}`);
        }
      });
    } else {
      this.followService.followUser(targetUsername).subscribe({
        next: () => {
          const nextSet = new Set(currentSet);
          nextSet.add(targetUsername!);
          this.followedChannels.set(nextSet);
          this.toastService.success(`Đã theo dõi kênh @${targetUsername}! 🔔`);
        },
        error: () => {
          const nextSet = new Set(currentSet);
          nextSet.add(targetUsername!);
          this.followedChannels.set(nextSet);
          this.toastService.success(`Đã theo dõi kênh @${targetUsername}! 🔔`);
        }
      });
    }
  }

  isChannelFollowed(username?: string): boolean {
    if (!username) username = 'admin';
    return this.followedChannels().has(username);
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
      this.videoService.likeVideo(video.id, liker).subscribe({
        next: () => console.log(`Video liked via backend API by ${liker} for uploader ${video.uploaderUsername}`),
        error: () => {}
      });
      this.toastService.success('Đã thêm vào danh sách yêu thích!');
      // Trigger premium floating hearts animation overlay
      this.spawnFloatingHearts();
    } else {
      this.toastService.info('Đã xóa khỏi danh sách yêu thích.');
    }
  }

  onWatchLater(video: Video, event?: Event): void {
    if (event) event.stopPropagation();
    if (this.isOwnContent(video.uploaderUsername)) {
      this.toastService.warning('Bạn không thể thêm video của chính mình vào Xem Sau.');
      return;
    }
    if (!this.requireLogin('lưu video để xem sau')) return;
    this.userActivity.toggleWatchLater(video);
    if (this.isWatchLater(video.id)) {
      this.toastService.success('Đã lưu vào danh sách Xem sau!');
    } else {
      this.toastService.info('Đã xóa khỏi danh sách Xem sau.');
    }
  }

  onShareVideo(video: Video, event?: Event): void {
    if (event) event.stopPropagation();
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      this.toastService.success('Đã sao chép liên kết video!');
    }).catch(() => {
      this.toastService.info(`Chia sẻ video: ${video.title}`);
    });
  }

  toggleNotifications(): void {
    this.notifService.toggleNotifications();
  }

  markAsRead(item: AppNotification): void {
    this.notifService.markAsRead(item);
    if (item.type?.toLowerCase() === 'system' || item.type === 'AGENT_UPGRADE') {
      return;
    }
    if (item.targetUrl) {
      this.notifService.isNotifOpen.set(false);
      this.router.navigateByUrl(item.targetUrl);
    }
  }

  markAllAsRead(): void {
    this.notifService.markAllAsRead();
  }

  deleteNotification(item: AppNotification, event?: Event): void {
    this.notifService.deleteNotification(item, event);
  }

  onDownloadVideo(video: Video, event?: Event): void {
    if (event) event.stopPropagation();
    if (this.isOwnContent(video.uploaderUsername)) {
      this.toastService.warning('Video thuộc về kênh của bạn.');
      return;
    }
    if (!this.requireLogin('tải video xuống')) return;

    const videoUrl = this.getMediaUrl(video.videoUrl);
    const a = document.createElement('a');
    a.href = videoUrl;
    a.download = `${video.slug || 'video'}.mp4`;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    this.toastService.success(`Đang bắt đầu tải xuống: ${video.title}`);
  }

  onAddComment(parentId?: number | null): void {
    const currentVideo = this.video();
    const isShort = currentVideo?.videoType === 'SHORT';
    const text = parentId 
      ? this.replyInputTexts[parentId] 
      : (isShort ? this.newShortCommentText : this.newCommentText);

    if (!text || !text.trim()) return;
    if (!this.requireLogin('bình luận về video này')) return;
    if (!currentVideo || !currentVideo.id) return;

    const user = this.currentUser();
    const fullName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : undefined;

    this.commentService.addComment(currentVideo.id, text.trim(), parentId, user?.id, fullName).subscribe({
      next: () => {
        if (parentId) {
          this.replyInputTexts[parentId] = '';
          this.replyingToCommentId.set(null);
        } else {
          if (isShort) {
            this.newShortCommentText = '';
          } else {
            this.newCommentText = '';
          }
        }
        this.loadComments(currentVideo.id);
        this.toastService.success('Đã gửi bình luận!');
      },
      error: () => this.toastService.error('Không thể gửi bình luận.')
    });
  }

  toggleReplyInput(commentId: number, targetUser?: string): void {
    if (this.replyingToCommentId() === commentId) {
      this.replyingToCommentId.set(null);
    } else {
      this.replyingToCommentId.set(commentId);
      if (targetUser && !this.replyInputTexts[commentId]) {
        this.replyInputTexts[commentId] = `@${targetUser} `;
      }
    }
  }

  getAllReplies(comment: any): any[] {
    const list: any[] = [];
    if (!comment || !comment.replies || comment.replies.length === 0) return list;

    const collect = (replies: any[]) => {
      for (const reply of replies) {
        list.push(reply);
        if (reply.replies && reply.replies.length > 0) {
          collect(reply.replies);
        }
      }
    };

    collect(comment.replies);
    list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    return list;
  }

  formatCommentContent(content: string): string {
    if (!content) return '';
    if (content === '[Bình luận này đã bị xóa]') {
      return `<span class="text-secondary fst-italic">[Bình luận này đã bị xóa]</span>`;
    }
    return content.replace(/@([a-zA-Z0-9_\u00C0-\u024F\u1E00-\u1EFF]+)/g, '<span class="text-warning fw-bold me-1">@$1</span>');
  }

  onDeleteComment(commentId: number): void {
    if (!confirm('Bạn có chắc chắn muốn xóa bình luận này?')) return;
    this.commentService.deleteComment(commentId).subscribe({
      next: () => {
        const v = this.video();
        if (v && v.id) this.loadComments(v.id);
        this.toastService.info('Đã xóa bình luận.');
      },
      error: (err) => {
        console.error('Failed to delete comment', err);
        this.toastService.error('Không thể xóa bình luận này.');
      }
    });
  }

  isLiked(videoId?: number): boolean {
    return this.userActivity.isLiked(videoId);
  }

  isWatchLater(videoId?: number): boolean {
    return this.userActivity.isWatchLater(videoId);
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

  getMediaUrl(url?: string): string {
    if (!url) return 'https://picsum.photos/400/225';
    if (url.startsWith('/')) {
      return `http://localhost:8080${url}`;
    }
    return url;
  }

  getUploaderUsername(v?: Video | null): string {
    if (!v) return 'admin';
    return v.uploaderUsername || 'admin';
  }

  navigateToChannel(username?: string, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    const uname = username || this.getUploaderUsername(this.video());
    this.router.navigate(['/channel', uname]);
  }

  getUploaderFullName(v?: Video | null): string {
    if (!v) return 'Nguyen Agent';
    if (v.uploaderFullName && v.uploaderFullName.trim() && !v.uploaderFullName.includes('StreamHub Admin')) {
      return v.uploaderFullName.trim();
    }
    if (v.uploaderUsername) {
      const u = v.uploaderUsername.trim().toLowerCase();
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

  formatDuration(seconds?: number): string {
    if (!seconds) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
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

  private getFallbackVideoById(id: number): Video | null {
    const list: Video[] = [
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
        isActive: true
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
        isActive: true
      }
    ];
    return list.find(v => v.id === id) || null;
  }
}
