import { Component, inject } from '@angular/core';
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

  // Kế thừa các tín hiệu (Signals) phản ứng trực tiếp từ Service quản lý thông báo
  readonly isNotifOpen = this.notifService.isNotifOpen;
  readonly notifications = this.notifService.notifications;
  readonly unreadCount = this.notifService.unreadCount;

  /**
   * Bật/tắt trạng thái ẩn hiện của ngăn kéo thông báo
   */
  toggleNotifications(): void {
    this.notifService.toggleNotifications();
  }

  /**
   * Đánh dấu một thông báo cụ thể là Đã đọc.
   * Nếu có đường dẫn đính kèm và không phải thông báo hệ thống, tự động điều hướng người dùng.
   */
  markAsRead(item: AppNotification): void {
    this.notifService.markAsRead(item);
    // Chặn điều hướng đối với các thông báo hệ thống hoặc nâng cấp tài khoản
    if (item.type?.toLowerCase() === 'system' || item.type === 'AGENT_UPGRADE') {
      return;
    }
    if (item.targetUrl) {
      this.notifService.isNotifOpen.set(false);
      this.router.navigateByUrl(item.targetUrl);
    }
  }

  /**
   * Đánh dấu tất cả thông báo hiện có của người dùng là Đã đọc
   */
  markAllAsRead(): void {
    this.notifService.markAllAsRead();
  }

  /**
   * Xóa vĩnh viễn một thông báo khỏi danh sách hiển thị
   */
  deleteNotification(item: AppNotification, event: Event): void {
    this.notifService.deleteNotification(item, event);
  }
}
