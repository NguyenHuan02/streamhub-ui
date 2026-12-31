import { Injectable, signal, computed, inject, effect, NgZone } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

export interface AppNotification {
  id: number;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: string;
  icon: string;
  bgClass: string;
  targetUrl?: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private ngZone = inject(NgZone);

  private apiUrl = environment.apiUrl + '/notifications';
  private eventSource?: EventSource;
  private connectedUsername: string | null = null;
  private seenSseIds = new Set<number>();

  readonly isNotifOpen = signal<boolean>(false);
  readonly notifications = signal<AppNotification[]>([]);
  readonly latestReceived = signal<AppNotification | null>(null);
  readonly realtimeAlert = signal<(AppNotification & { _ts: number }) | null>(null);
  readonly isBellRinging = signal<boolean>(false);
  readonly hostRequestReceived = signal<any | null>(null);

  readonly unreadCount = computed(() =>
    this.notifications().filter(n => !n.read).length
  );

  constructor() {
    setInterval(() => this.loadNotifications(), 20000);

    // Reactively connect SSE stream ONLY when logged-in username changes (prevent duplicate streams)
    effect(() => {
      const user = this.authService.currentUserSignal();
      if (user?.username) {
        if (this.connectedUsername !== user.username) {
          this.loadNotifications();
          this.initSseStream(user.username);
        }
      } else {
        this.clearNotifications();
      }
    });
  }

  clearNotifications(): void {
    this.connectedUsername = null;
    this.seenSseIds.clear();
    this.notifications.set([]);
    this.latestReceived.set(null);
    this.realtimeAlert.set(null);
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = undefined;
    }
  }

  private initSseStream(username: string): void {
    if (!username) {
      return;
    }
    this.connectedUsername = username;

    try {
      if (this.eventSource) {
        this.eventSource.close();
      }

      this.eventSource = new EventSource(`${this.apiUrl}/stream/${encodeURIComponent(username)}`);

      const handleIncomingData = (dataStr: string) => {
        if (!dataStr || typeof dataStr !== 'string' || !dataStr.trim().startsWith('{')) {
          return;
        }
        this.ngZone.run(() => {
          try {
            const item = JSON.parse(dataStr);
            const notifId = Number(item.id || Date.now());
            // Deduplicate identical SSE notifications so the bell never double-rings
            if (item.id && this.seenSseIds.has(notifId)) {
              return;
            }
            if (item.id) {
              this.seenSseIds.add(notifId);
            }

            const newNotif: AppNotification = {
              id: notifId,
              title: item.title || 'Thông báo hệ thống',
              message: item.message || '',
              time: 'Vừa xong',
              read: Boolean(item.isRead),
              type: item.type || 'SYSTEM',
              icon: item.icon || 'fas fa-bell text-warning',
              bgClass: item.bgClass || 'bg-warning bg-opacity-20',
              targetUrl: item.targetUrl
            };

            // Prepend real-time notification to top of bell list immediately
            this.notifications.update(list => [newNotif, ...list.filter(n => n.id !== newNotif.id)]);
            this.latestReceived.set(newNotif);
            this.realtimeAlert.set({ ...newNotif, _ts: Date.now() });
            this.triggerBellRing();
            this.playSoftChime();

            const typeUpper = (item.type || '').toUpperCase();
            if (typeUpper.includes('HOST') || typeUpper.includes('REQUEST') || typeUpper.includes('UPGRADE')) {
              this.hostRequestReceived.set({ ...item, _receivedAt: Date.now() });
            }
          } catch (err) {
            console.error('Error parsing real-time SSE notification:', err);
          }
        });
      };

      this.eventSource.addEventListener('NOTIFICATION', (event: any) => {
        handleIncomingData(event.data);
      });

      this.eventSource.onmessage = (event: any) => {
        handleIncomingData(event.data);
      };

      this.eventSource.onerror = () => {
        // Browser EventSource automatically reconnects
      };
    } catch (err) {
      console.warn('Could not initialize SSE stream:', err);
    }
  }

  private triggerBellRing(): void {
    this.isBellRinging.set(true);
    setTimeout(() => this.isBellRinging.set(false), 1400);
  }

  private playSoftChime(): void {
    try {
      const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const playTone = (freq: number, startOffset: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(0.0001, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(0.08, now + startOffset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + duration + 0.02);
      };

      playTone(880, 0, 0.16);
      playTone(1174.66, 0.11, 0.24);
      setTimeout(() => ctx.close().catch(() => {}), 600);
    } catch {
      // Ignore if browser blocks audio before user gesture
    }
  }

  loadNotifications(): void {
    const user = this.authService.currentUserSignal();
    if (!user?.username) {
      this.notifications.set([]);
      return;
    }
    const username = user.username;

    this.http.get<any[]>(`${this.apiUrl}/recipient/${encodeURIComponent(username)}`).subscribe({
      next: (data) => {
        if (data && Array.isArray(data)) {
          const mapped: AppNotification[] = data.map(item => ({
            id: item.id,
            title: item.title,
            message: item.message,
            time: item.createdAt ? this.formatTimeAgo(item.createdAt) : 'Mới đây',
            read: Boolean(item.isRead),
            type: item.type || 'SYSTEM',
            icon: item.icon || 'fas fa-bell text-warning',
            bgClass: item.bgClass || 'bg-warning bg-opacity-20',
            targetUrl: item.targetUrl
          }));
          this.notifications.set(mapped);
        } else {
          this.notifications.set([]);
        }
      },
      error: () => {
        if (this.notifications().length === 0) {
          this.notifications.set([]);
        }
      }
    });
  }

  toggleNotifications(): void {
    this.isNotifOpen.set(!this.isNotifOpen());
    if (this.isNotifOpen()) {
      this.loadNotifications();
    }
  }

  markAsRead(item: AppNotification): void {
    if (!item.read) {
      this.notifications.update(list =>
        list.map(n => n.id === item.id ? { ...n, read: true } : n)
      );
      this.http.put(`${this.apiUrl}/${item.id}/read`, {}).subscribe();
    }
  }

  markAllAsRead(): void {
    const user = this.authService.currentUserSignal();
    const username = user?.username;
    if (!username) return;

    this.notifications.update(list =>
      list.map(n => ({ ...n, read: true }))
    );
    this.http.put(`${this.apiUrl}/recipient/${encodeURIComponent(username)}/read-all`, {}).subscribe();
  }

  deleteNotification(item: AppNotification, event?: Event): void {
    if (event) event.stopPropagation();
    this.notifications.update(list => list.filter(n => n.id !== item.id));
    this.http.delete(`${this.apiUrl}/${item.id}`).subscribe();
  }

  sendNotification(payload: {
    recipientUsername: string;
    title: string;
    message: string;
    type: string;
    icon: string;
    bgClass: string;
    targetUrl?: string;
  }): void {
    this.http.post(`${this.apiUrl}`, payload).subscribe({
      error: (err) => console.warn('Could not send notification:', err)
    });
  }

  private formatTimeAgo(dateStr: string): string {
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      if (diffMins < 1) return 'Vừa xong';
      if (diffMins < 60) return `${diffMins} phút trước`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours} giờ trước`;
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays} ngày trước`;
    } catch {
      return 'Vừa xong';
    }
  }
}
