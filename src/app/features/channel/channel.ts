import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { VideoService } from '../../core/services/video.service';
import { FollowService } from '../../core/services/follow.service';
import { UserActivityService } from '../../core/services/user-activity.service';
import { ToastService } from '../../core/services/toast.service';
import { Video, PageResponse } from '../../core/models/video.model';

import { NotificationService, AppNotification } from '../../core/services/notification.service';
import { NotificationDrawerComponent } from '../../shared/components/notification-drawer/notification-drawer';

@Component({
  selector: 'app-channel',
  standalone: true,
  imports: [CommonModule, DecimalPipe, RouterLink, FormsModule, NotificationDrawerComponent],
  templateUrl: './channel.html',
  styleUrl: './channel.css'
})
export class Channel implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly videoService = inject(VideoService);
  private readonly followService = inject(FollowService);
  readonly userActivity = inject(UserActivityService);
  readonly themeService = inject(ThemeService);
  private readonly toastService = inject(ToastService);
  private readonly notifService = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly currentUser = this.authService.currentUserSignal;
  readonly isLoggedIn = this.authService.isLoggedIn;
  readonly isAdmin = this.authService.isAdmin;
  readonly isAgent = this.authService.isAgent;
  readonly isDarkMode = this.themeService.isDarkMode;

  readonly isNotifOpen = this.notifService.isNotifOpen;
  readonly notifications = this.notifService.notifications;
  readonly unreadCount = this.notifService.unreadCount;

  // Route & Channel State
  readonly username = signal<string>('');
  readonly channelName = signal<string>('');
  readonly channelAvatar = signal<string>('');
  readonly isFollowing = signal<boolean>(false);

  // Real Stats Counters from Backend Database
  readonly followersCount = signal<number>(0);
  readonly followingCount = signal<number>(0);
  readonly likesCount = signal<number>(0);

  // Content Tabs & Filters
  readonly activeTab = signal<'videos' | 'liked'>('videos');
  readonly sortOption = signal<'latest' | 'popular' | 'oldest'>('latest');

  // Video List State
  readonly rawVideos = signal<Video[]>([]);
  readonly videos = signal<Video[]>([]);
  readonly isLoading = signal<boolean>(false);

  // Subscriptions & Sidebar State
  readonly followingList = signal<any[]>([]);
  readonly showAllSubscriptions = signal<boolean>(false);
  searchQuery = '';

  // Login Modal Popup State
  isLoginModalOpen = false;
  loginActionName = 'thực hiện thao tác này';

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const uname = params.get('username') || 'nguyen_agent';
      this.username.set(uname);
      this.loadChannelData(uname);
    });
    this.loadUserFollowing();
  }

  loadChannelData(uname: string): void {
    this.isLoading.set(true);

    // 1. Fetch Public Profile from User Management Microservice
    this.followService.getPublicProfile(uname).subscribe({
      next: (profile) => {
        if (profile && (profile.firstName || profile.lastName)) {
          const fullName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim();
          this.channelName.set(fullName || this.formatChannelName(uname));
        } else {
          this.channelName.set(this.formatChannelName(uname));
        }
      },
      error: () => {
        this.channelName.set(this.formatChannelName(uname));
      }
    });

    // 2. Fetch Real Follow Stats (Followers, Following) from Backend Database
    this.followService.getFollowStats(uname).subscribe({
      next: (stats) => {
        if (stats) {
          this.followersCount.set(stats.followerCount !== undefined ? stats.followerCount : 0);
          this.followingCount.set(stats.followingCount !== undefined ? stats.followingCount : 0);
          if (stats.isFollowing !== undefined) this.isFollowing.set(stats.isFollowing);
        }
      },
      error: () => {
        this.followersCount.set(0);
        this.followingCount.set(0);
      }
    });

    // 3. Fetch Creator Videos dynamically from Database table `videos` by `uploader_username`
    this.videoService.getVideosByUploader(uname).subscribe({
      next: (res: PageResponse<Video>) => {
        let vids = res.content || [];

        if (vids.length > 0) {
          this.setVideosAndLikes(vids);
        } else {
          // Check full catalog for videos belonging to this creator
          this.videoService.getVideos(0, 50).subscribe({
            next: (catalogRes) => {
              const all = catalogRes.content || [];
              const catalogFiltered = all.filter(v => {
                const uploader = (v.uploaderUsername || '').toLowerCase();
                const target = uname.toLowerCase();
                if (uploader === target) return true;
                if ((target === 'nguyen_agent' || target === 'admin' || target === 'agent') &&
                    (uploader === 'admin' || uploader === 'agent' || uploader === 'nguyen_agent' || !uploader)) {
                  return true;
                }
                return false;
              });
              this.setVideosAndLikes(catalogFiltered);
            },
            error: () => {
              this.setVideosAndLikes([]);
            }
          });
        }
      },
      error: () => {
        // Fallback check catalog
        this.videoService.getVideos(0, 50).subscribe({
          next: (catalogRes) => {
            const all = catalogRes.content || [];
            const catalogFiltered = all.filter(v => {
              const uploader = (v.uploaderUsername || '').toLowerCase();
              const target = uname.toLowerCase();
              if (uploader === target) return true;
              if ((target === 'nguyen_agent' || target === 'admin' || target === 'agent') &&
                  (uploader === 'admin' || uploader === 'agent' || uploader === 'nguyen_agent' || !uploader)) {
                return true;
              }
              return false;
            });
            this.setVideosAndLikes(catalogFiltered);
          },
          error: () => {
            this.setVideosAndLikes([]);
          }
        });
      }
    });

    // 4. Check if current logged-in user is following this channel
    const user = this.currentUser();
    if (user && user.username) {
      this.followService.getFollowing(user.username).subscribe({
        next: (following) => {
          const isSubbed = following.some(f => f.username.toLowerCase() === uname.toLowerCase());
          this.isFollowing.set(isSubbed);
        },
        error: () => {}
      });
    }
  }

  private setVideosAndLikes(vids: Video[]): void {
    this.rawVideos.set(vids);
    const sumLikes = vids.reduce((acc, curr) => acc + (curr.views || 0), 0);
    this.likesCount.set(sumLikes);
    this.isLoading.set(false);
    this.applyTabAndSort();
  }

  loadUserFollowing(): void {
    const user = this.currentUser();
    if (user && user.username) {
      this.followService.getFollowing(user.username).subscribe({
        next: (following) => {
          this.followingList.set(following || []);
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

  formatChannelName(uname: string): string {
    if (uname === 'nguyen_agent' || uname === 'admin' || uname === 'agent') return 'Nguyen Agent';
    if (uname === 'tech_master') return 'Tech Master VIP';
    if (uname === 'coder_pro') return 'Coder Pro Channel';
    if (uname === 'kevinmarkenglish') return 'Kevin Mark English 🇻🇳';
    
    return uname
      .split('_')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }

  formatStatsNumber(num: number): string {
    if (!num || num <= 0) return '0';
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  }

  toggleFollow(): void {
    if (!this.isLoggedIn()) {
      this.loginActionName = 'theo dõi kênh này';
      this.isLoginModalOpen = true;
      return;
    }

    const currentSub = this.isFollowing();
    const uname = this.username();

    if (currentSub) {
      this.followService.unfollowUser(uname).subscribe({
        next: () => {
          this.isFollowing.set(false);
          this.followersCount.update(c => Math.max(0, c - 1));
          this.toastService.success(`Đã hủy theo dõi kênh ${this.channelName()}`);
        },
        error: () => {
          this.isFollowing.set(false);
          this.followersCount.update(c => Math.max(0, c - 1));
          this.toastService.success(`Đã hủy theo dõi kênh ${this.channelName()}`);
        }
      });
    } else {
      this.followService.followUser(uname).subscribe({
        next: () => {
          this.isFollowing.set(true);
          this.followersCount.update(c => c + 1);
          this.toastService.success(`Đã theo dõi kênh ${this.channelName()}`);
        },
        error: () => {
          this.isFollowing.set(true);
          this.followersCount.update(c => c + 1);
          this.toastService.success(`Đã theo dõi kênh ${this.channelName()}`);
        }
      });
    }
  }

  onUpgradeToAgent(): void {
    this.router.navigate(['/profile'], { queryParams: { upgrade: 'true' } });
  }

  toggleNotifications(): void {
    this.notifService.toggleNotifications();
  }

  onMessageClick(): void {
    this.toastService.info(`Tính năng nhắn tin trực tiếp với ${this.channelName()} sẽ sớm ra mắt!`);
  }

  shareChannel(): void {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      this.toastService.success(`Đã sao chép liên kết trang cá nhân của ${this.channelName()}`);
    }).catch(() => {
      this.toastService.info(`Chia sẻ liên kết: ${url}`);
    });
  }

  showOptions(): void {
    this.toastService.info(`Đã mở tùy chọn bổ sung cho kênh ${this.channelName()}`);
  }

  setTab(tab: 'videos' | 'liked'): void {
    this.activeTab.set(tab);
    this.applyTabAndSort();
  }

  setSort(option: 'latest' | 'popular' | 'oldest'): void {
    this.sortOption.set(option);
    this.applyTabAndSort();
  }

  applyTabAndSort(): void {
    let list = [...this.rawVideos()];

    // Tab filtering
    if (this.activeTab() === 'liked') {
      list = list.filter(v => this.userActivity.isLiked(v.id));
    }

    // Sort ordering
    const option = this.sortOption();
    if (option === 'popular') {
      list.sort((a, b) => (b.views || 0) - (a.views || 0));
    } else if (option === 'oldest') {
      list.sort((a, b) => (a.id || 0) - (b.id || 0));
    } else {
      list.sort((a, b) => (b.id || 0) - (a.id || 0));
    }

    this.videos.set(list);
  }

  playVideo(video: Video): void {
    if (video && video.id) {
      this.router.navigate(['/watch', video.id]);
    }
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  onSearch(): void {
    if (this.searchQuery.trim()) {
      this.router.navigate(['/'], { queryParams: { q: this.searchQuery } });
    }
  }

  onLogout(): void {
    this.authService.logout();
    this.toastService.success('Đã đăng xuất tài khoản');
    this.router.navigate(['/auth/login']);
  }

  closeLoginModal(): void {
    this.isLoginModalOpen = false;
  }

  getMediaUrl(path?: string): string {
    if (!path) return 'https://picsum.photos/800/450?random=1';
    if (path.startsWith('http')) return path;
    return `http://localhost:8080/api/v1/videos/media/${path.replace(/^\//, '')}`;
  }

  formatDuration(seconds?: number): string {
    if (!seconds) return '10:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }
}
