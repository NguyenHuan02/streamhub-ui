import { Injectable, inject, signal } from '@angular/core';
import { Video } from '../models/video.model';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

export interface HistoryItem {
  video: Video;
  watchedAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserActivityService {
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);

  readonly likedVideos = signal<Video[]>([]);
  readonly watchLaterVideos = signal<Video[]>([]);
  readonly historyVideos = signal<HistoryItem[]>([]);

  constructor() {
    this.loadFromStorage();
  }

  private getUserPrefix(): string {
    const user = this.authService.currentUserSignal();
    return user ? `user_${user.username}_` : 'guest_';
  }

  private loadFromStorage(): void {
    const prefix = this.getUserPrefix();
    try {
      const likedStr = localStorage.getItem(`${prefix}liked_videos`);
      if (likedStr) this.likedVideos.set(JSON.parse(likedStr));

      const watchLaterStr = localStorage.getItem(`${prefix}watch_later_videos`);
      if (watchLaterStr) this.watchLaterVideos.set(JSON.parse(watchLaterStr));

      const historyStr = localStorage.getItem(`${prefix}history_videos`);
      if (historyStr) this.historyVideos.set(JSON.parse(historyStr));
    } catch (e) {
      console.error('Error loading user activity from storage', e);
    }
  }

  private saveToStorage(): void {
    const prefix = this.getUserPrefix();
    try {
      localStorage.setItem(`${prefix}liked_videos`, JSON.stringify(this.likedVideos()));
      localStorage.setItem(`${prefix}watch_later_videos`, JSON.stringify(this.watchLaterVideos()));
      localStorage.setItem(`${prefix}history_videos`, JSON.stringify(this.historyVideos()));
    } catch (e) {
      console.error('Error saving user activity to storage', e);
    }
  }

  toggleLike(video: Video): boolean {
    const current = this.likedVideos();
    const exists = current.some(v => v.id === video.id);
    let updated: Video[];

    if (exists) {
      updated = current.filter(v => v.id !== video.id);
      this.toastService.info(`Đã bỏ thích "${video.title}".`);
    } else {
      updated = [video, ...current];
      this.toastService.success(`Đã thích "${video.title}" ❤️`);
    }

    this.likedVideos.set(updated);
    this.saveToStorage();
    return !exists;
  }

  isLiked(videoId?: number): boolean {
    if (!videoId) return false;
    return this.likedVideos().some(v => v.id === videoId);
  }

  toggleWatchLater(video: Video): boolean {
    const current = this.watchLaterVideos();
    const exists = current.some(v => v.id === video.id);
    let updated: Video[];

    if (exists) {
      updated = current.filter(v => v.id !== video.id);
      this.toastService.info(`Đã xóa "${video.title}" khỏi Xem Sau.`);
    } else {
      updated = [video, ...current];
      this.toastService.success(`Đã thêm "${video.title}" vào danh sách Xem Sau 🕒`);
    }

    this.watchLaterVideos.set(updated);
    this.saveToStorage();
    return !exists;
  }

  isWatchLater(videoId?: number): boolean {
    if (!videoId) return false;
    return this.watchLaterVideos().some(v => v.id === videoId);
  }

  addToHistory(video: Video): void {
    const current = this.historyVideos();
    // Remove if already in history to move to top
    const filtered = current.filter(h => h.video.id !== video.id);
    const newItem: HistoryItem = {
      video,
      watchedAt: new Date().toISOString()
    };
    const updated = [newItem, ...filtered];
    this.historyVideos.set(updated);
    this.saveToStorage();
  }

  removeFromHistory(videoId: number): void {
    const updated = this.historyVideos().filter(h => h.video.id !== videoId);
    this.historyVideos.set(updated);
    this.saveToStorage();
    this.toastService.info('Đã xóa khỏi lịch sử xem.');
  }

  clearHistory(): void {
    this.historyVideos.set([]);
    this.saveToStorage();
    this.toastService.success('Đã xóa toàn bộ lịch sử xem.');
  }
}
