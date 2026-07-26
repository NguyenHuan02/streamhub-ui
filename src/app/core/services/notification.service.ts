import { Injectable, signal, computed, inject, effect } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';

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

  private apiUrl = 'http://localhost:8080/api/v1/notifications';
  private eventSource?: EventSource;

  readonly isNotifOpen = signal<boolean>(false);
  readonly notifications = signal<AppNotification[]>([]);
  readonly latestReceived = signal<AppNotification | null>(null);

  readonly unreadCount = computed(() => 
    this.notifications().filter(n => !n.read).length
  );

  constructor() {
    this.loadNotifications();
    this.initSseStream();
    setInterval(() => this.loadNotifications(), 15000);

    // Reactively reconnect SSE stream when user logs in or changes account
    effect(() => {
      const user = this.authService.currentUserSignal();
      if (user) {
        this.loadNotifications();
        this.initSseStream();
      } else {
        this.clearNotifications();
      }
    });
  }

  clearNotifications(): void {
    this.notifications.set([]);
    this.latestReceived.set(null);
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = undefined;
    }
  }

  private initSseStream(): void {
    const user = this.authService.currentUserSignal();
    if (!user) {
      return;
    }
    const username = user.username;

    try {
      if (this.eventSource) {
        this.eventSource.close();
      }

      this.eventSource = new EventSource(`${this.apiUrl}/stream/${username}`);
      
      this.eventSource.addEventListener('NOTIFICATION', (event: any) => {
        try {
          const item = JSON.parse(event.data);
          const newNotif: AppNotification = {
            id: item.id,
            title: item.title,
            message: item.message,
            time: 'Vừa xong',
            read: item.isRead || false,
            type: item.type || 'system',
            icon: item.icon || 'fas fa-bell text-warning',
            bgClass: item.bgClass || 'bg-warning bg-opacity-20',
            targetUrl: item.targetUrl
          };

          // Instantly prepend new real-time notification to top of list!
          this.notifications.update(list => [newNotif, ...list.filter(n => n.id !== newNotif.id)]);
          this.latestReceived.set(newNotif);
        } catch (err) {
          console.error('Error parsing real-time SSE notification:', err);
        }
      });

      this.eventSource.onerror = () => {
        // EventSource handles reconnect automatically
      };
    } catch (err) {
      console.warn('Could not initialize SSE stream:', err);
    }
  }

  loadNotifications(): void {
    const user = this.authService.currentUserSignal();
    if (!user) {
      this.notifications.set([]);
      return;
    }
    const username = user.username;

    this.http.get<any[]>(`${this.apiUrl}/recipient/${username}`).subscribe({
      next: (data) => {
        if (data && Array.isArray(data)) {
          const mapped: AppNotification[] = data.map(item => ({
            id: item.id,
            title: item.title,
            message: item.message,
            time: item.createdAt ? this.formatTimeAgo(item.createdAt) : 'Mới đây',
            read: item.isRead || false,
            type: item.type || 'system',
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
    this.notifications.update(list => 
      list.map(n => n.id === item.id ? { ...n, read: true } : n)
    );
    this.http.put(`${this.apiUrl}/${item.id}/read`, {}).subscribe();
  }

  markAllAsRead(): void {
    const user = this.authService.currentUserSignal();
    const username = user?.username || 'agent';

    this.notifications.update(list => 
      list.map(n => ({ ...n, read: true }))
    );
    this.http.put(`${this.apiUrl}/recipient/${username}/read-all`, {}).subscribe();
  }

  deleteNotification(item: AppNotification, event?: Event): void {
    if (event) event.stopPropagation();
    this.notifications.update(list => list.filter(n => n.id !== item.id));
    this.http.delete(`${this.apiUrl}/${item.id}`).subscribe();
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
