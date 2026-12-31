import { Component, computed, inject, signal } from '@angular/core';
import { NgIf, NgFor, NgClass } from '@angular/common';
import { Router } from '@angular/router';
import { NotificationService, AppNotification } from '../../../core/services/notification.service';

@Component({
  selector: 'app-notification-drawer',
  standalone: true,
  imports: [NgIf, NgFor, NgClass],
  templateUrl: './notification-drawer.html',
  styleUrl: './notification-drawer.css'
})
export class NotificationDrawerComponent {
  private readonly notifService = inject(NotificationService);
  private readonly router = inject(Router);

  readonly isNotifOpen = this.notifService.isNotifOpen;
  readonly notifications = this.notifService.notifications;
  readonly unreadCount = this.notifService.unreadCount;

  readonly activeFilter = signal<'ALL' | 'UNREAD'>('ALL');

  readonly displayedNotifications = computed(() => {
    const list = this.notifications();
    return this.activeFilter() === 'UNREAD' ? list.filter(n => !n.read) : list;
  });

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

  deleteNotification(item: AppNotification, event: Event): void {
    this.notifService.deleteNotification(item, event);
  }

  openNotificationCenter(): void {
    this.notifService.isNotifOpen.set(false);
    this.router.navigate(['/profile'], { queryParams: { tab: 'notifications' } });
  }
}
