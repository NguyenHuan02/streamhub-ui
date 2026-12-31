import { Component, Input, Output, EventEmitter, inject, signal, computed, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService, AppNotification } from '../../core/services/notification.service';

@Component({
  selector: 'app-portal-notification-bell',
  standalone: true,
  imports: [CommonModule],
  styles: [`
    :host {
      position: relative;
      display: inline-flex;
      align-items: center;
      --pnb-surface: #0f172a;
      --pnb-elevated: #162033;
      --pnb-hover: rgba(148, 163, 184, 0.08);
      --pnb-unread-bg: rgba(148, 163, 184, 0.06);
      --pnb-border: rgba(148, 163, 184, 0.16);
      --pnb-border-strong: rgba(148, 163, 184, 0.28);
      --pnb-text: #f8fafc;
      --pnb-secondary: #cbd5e1;
      --pnb-muted: #94a3b8;
      --pnb-accent: #6366f1;
      --pnb-accent-text: #a5b4fc;
      --pnb-warn: #f59e0b;
      --pnb-danger: #ef4444;
      --pnb-shadow: 0 20px 44px -12px rgba(2, 6, 23, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.04);
    }

    :host-context(.light-mode),
    :host-context(body.theme-light) {
      --pnb-surface: #ffffff;
      --pnb-elevated: #f8fafc;
      --pnb-hover: #f8fafc;
      --pnb-unread-bg: #f8fafc;
      --pnb-border: #e2e8f0;
      --pnb-border-strong: #cbd5e1;
      --pnb-text: #0f172a;
      --pnb-secondary: #334155;
      --pnb-muted: #64748b;
      --pnb-accent: #4f46e5;
      --pnb-accent-text: #4338ca;
      --pnb-warn: #d97706;
      --pnb-danger: #dc2626;
      --pnb-shadow: 0 18px 40px -12px rgba(15, 23, 42, 0.16), 0 2px 6px rgba(15, 23, 42, 0.06);
    }

    /* Trigger Button */
    .pnb-trigger-btn {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      border: 1px solid var(--pnb-border-strong);
      background: var(--pnb-elevated);
      color: var(--pnb-secondary);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      position: relative;
      cursor: pointer;
      transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
    }

    .pnb-trigger-btn:hover,
    .pnb-trigger-btn.open {
      border-color: var(--pnb-accent);
      color: var(--pnb-text);
      background: var(--pnb-hover);
    }

    .pnb-bell-icon {
      font-size: 0.94rem;
      transform-origin: top center;
    }

    .pnb-ringing .pnb-bell-icon {
      animation: pnbBellSwing 0.8s ease both;
    }

    @keyframes pnbBellSwing {
      0%, 100% { transform: rotate(0); }
      20% { transform: rotate(14deg); }
      40% { transform: rotate(-12deg); }
      60% { transform: rotate(8deg); }
      80% { transform: rotate(-5deg); }
    }

    .pnb-badge {
      position: absolute;
      top: -5px;
      right: -5px;
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      border-radius: 999px;
      background: var(--pnb-danger);
      color: #ffffff;
      font-size: 0.64rem;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 2px solid var(--pnb-surface);
    }

    /* Popover Panel */
    .pnb-popover {
      position: absolute;
      top: calc(100% + 10px);
      right: 0;
      width: 424px;
      max-width: calc(100vw - 24px);
      max-height: 580px;
      display: flex;
      flex-direction: column;
      background: var(--pnb-surface);
      border: 1px solid var(--pnb-border-strong);
      border-radius: 14px;
      box-shadow: var(--pnb-shadow);
      z-index: 105000;
      overflow: hidden;
      animation: pnbPopoverIn 0.16s ease-out;
    }

    @keyframes pnbPopoverIn {
      from { opacity: 0; transform: translateY(-6px); }
      to { opacity: 1; transform: translateY(0); }
    }

    /* Header */
    .pnb-header {
      padding: 15px 16px 0;
      border-bottom: 1px solid var(--pnb-border);
      background: var(--pnb-surface);
    }

    .pnb-head-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 12px;
    }

    .pnb-head-title-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .pnb-header-title {
      margin: 0;
      font-size: 0.94rem;
      font-weight: 800;
      letter-spacing: -0.01em;
      color: var(--pnb-text);
    }

    .pnb-unread-count {
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 0.68rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      background: var(--pnb-elevated);
      border: 1px solid var(--pnb-border);
      color: var(--pnb-secondary);
    }

    .pnb-mark-all-btn {
      border: none;
      background: transparent;
      color: var(--pnb-accent-text);
      font-size: 0.74rem;
      font-weight: 650;
      padding: 4px 6px;
      border-radius: 6px;
      cursor: pointer;
      transition: background 0.14s ease, color 0.14s ease;
    }

    .pnb-mark-all-btn:hover {
      background: var(--pnb-hover);
      text-decoration: underline;
    }

    /* Clean Underline Tabs */
    .pnb-tabs {
      display: flex;
      align-items: center;
      gap: 18px;
    }

    .pnb-tab-btn {
      border: none;
      border-bottom: 2px solid transparent;
      background: transparent;
      color: var(--pnb-muted);
      font-size: 0.76rem;
      font-weight: 650;
      padding: 0 2px 10px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: color 0.14s ease, border-color 0.14s ease;
    }

    .pnb-tab-btn:hover {
      color: var(--pnb-text);
    }

    .pnb-tab-btn.active {
      color: var(--pnb-text);
      border-bottom-color: var(--pnb-accent);
      font-weight: 750;
    }

    .pnb-tab-num {
      font-size: 0.69rem;
      font-variant-numeric: tabular-nums;
      color: var(--pnb-muted);
    }

    .pnb-tab-btn.active .pnb-tab-num {
      color: var(--pnb-accent-text);
    }

    /* List Body — Clean Hairline Feed (Zero Noisy Card-in-Card Clutter) */
    .pnb-body {
      overflow-y: auto;
      max-height: 410px;
      display: flex;
      flex-direction: column;
    }

    .pnb-item {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 13px 16px;
      border-bottom: 1px solid var(--pnb-border);
      background: transparent;
      cursor: pointer;
      position: relative;
      transition: background 0.14s ease;
    }

    .pnb-item:last-of-type {
      border-bottom: none;
    }

    .pnb-item:hover {
      background: var(--pnb-hover);
    }

    .pnb-item.unread {
      background: var(--pnb-unread-bg);
    }

    .pnb-item.unread:hover {
      background: var(--pnb-hover);
    }

    /* Calm Monochrome Icon Tile */
    .pnb-icon-wrap {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      border: 1px solid var(--pnb-border);
      background: var(--pnb-elevated);
      color: var(--pnb-secondary);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      font-size: 0.84rem;
      margin-top: 1px;
    }

    .pnb-icon-wrap.tone-warn {
      color: var(--pnb-warn);
      border-color: rgba(245, 158, 11, 0.32);
    }

    .pnb-icon-wrap.tone-danger {
      color: var(--pnb-danger);
      border-color: rgba(239, 68, 68, 0.32);
    }

    .pnb-icon-wrap.tone-accent {
      color: var(--pnb-accent-text);
      border-color: rgba(99, 102, 241, 0.3);
    }

    .pnb-content {
      flex: 1;
      min-width: 0;
      padding-right: 22px;
    }

    .pnb-title-row {
      display: flex;
      align-items: center;
      gap: 7px;
      margin-bottom: 3px;
    }

    .pnb-unread-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--pnb-accent);
      flex-shrink: 0;
    }

    .pnb-title {
      font-size: 0.83rem;
      font-weight: 650;
      color: var(--pnb-text);
      line-height: 1.35;
    }

    .pnb-item.unread .pnb-title {
      font-weight: 780;
    }

    .pnb-msg {
      font-size: 0.77rem;
      color: var(--pnb-secondary);
      line-height: 1.48;
      margin-bottom: 6px;
      word-break: break-word;
    }

    .pnb-meta {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 0.7rem;
      color: var(--pnb-muted);
      font-variant-numeric: tabular-nums;
    }

    .pnb-meta-cat {
      font-weight: 650;
      color: var(--pnb-secondary);
    }

    .pnb-meta-cat.is-warn {
      color: var(--pnb-warn);
    }

    .pnb-del-btn {
      position: absolute;
      top: 11px;
      right: 12px;
      width: 24px;
      height: 24px;
      border-radius: 6px;
      border: none;
      background: transparent;
      color: var(--pnb-muted);
      font-size: 0.72rem;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
      cursor: pointer;
      transition: opacity 0.14s ease, background 0.14s ease, color 0.14s ease;
    }

    .pnb-item:hover .pnb-del-btn {
      opacity: 1;
    }

    .pnb-del-btn:hover {
      background: rgba(239, 68, 68, 0.12);
      color: var(--pnb-danger);
    }

    .pnb-more-wrap {
      padding: 10px 16px;
      text-align: center;
      border-top: 1px solid var(--pnb-border);
    }

    .pnb-more-link {
      border: none;
      background: transparent;
      color: var(--pnb-accent-text);
      font-size: 0.75rem;
      font-weight: 650;
      cursor: pointer;
    }

    .pnb-more-link:hover {
      text-decoration: underline;
    }

    .pnb-empty {
      padding: 42px 24px;
      text-align: center;
      color: var(--pnb-muted);
    }

    .pnb-empty-ico {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: var(--pnb-elevated);
      border: 1px solid var(--pnb-border);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.05rem;
      margin-bottom: 10px;
      color: var(--pnb-muted);
    }

    .pnb-empty-title {
      font-size: 0.84rem;
      font-weight: 700;
      color: var(--pnb-text);
    }

    .pnb-empty-sub {
      font-size: 0.74rem;
      color: var(--pnb-muted);
      margin-top: 4px;
      line-height: 1.45;
    }

    /* Minimal Footer */
    .pnb-footer {
      padding: 9px 16px;
      border-top: 1px solid var(--pnb-border);
      background: var(--pnb-elevated);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 0.7rem;
      color: var(--pnb-muted);
    }

    .pnb-refresh-btn {
      border: none;
      background: transparent;
      color: var(--pnb-secondary);
      font-size: 0.71rem;
      font-weight: 650;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 2px 6px;
      border-radius: 6px;
    }

    .pnb-refresh-btn:hover {
      color: var(--pnb-text);
      background: var(--pnb-hover);
    }
  `],
  template: `
    <button
      type="button"
      class="pnb-trigger-btn"
      [class.open]="isOpen()"
      [class.pnb-ringing]="isBellRinging()"
      (click)="togglePopover($event)"
      title="Thông báo hệ thống">
      <i class="fas fa-bell pnb-bell-icon"></i>
      <span *ngIf="unreadCount() > 0" class="pnb-badge">
        {{ unreadCount() > 99 ? '99+' : unreadCount() }}
      </span>
    </button>

    <div *ngIf="isOpen()" class="pnb-popover" (click)="$event.stopPropagation()">
      <!-- Header -->
      <div class="pnb-header">
        <div class="pnb-head-top">
          <div class="pnb-head-title-wrap">
            <h6 class="pnb-header-title">Thông báo hệ thống</h6>
            <span *ngIf="unreadCount() > 0" class="pnb-unread-count">
              {{ unreadCount() }} chưa đọc
            </span>
          </div>

          <button
            *ngIf="unreadCount() > 0"
            type="button"
            class="pnb-mark-all-btn"
            (click)="markAllRead()">
            Đánh dấu đã đọc
          </button>
        </div>

        <div class="pnb-tabs">
          <button
            type="button"
            class="pnb-tab-btn"
            [class.active]="activeTab() === 'ALL'"
            (click)="setTab('ALL')">
            <span>Tất cả</span>
            <span class="pnb-tab-num">{{ notifications().length }}</span>
          </button>
          <button
            type="button"
            class="pnb-tab-btn"
            [class.active]="activeTab() === 'UNREAD'"
            (click)="setTab('UNREAD')">
            <span>Chưa đọc</span>
            <span class="pnb-tab-num">{{ unreadCount() }}</span>
          </button>
          <button
            *ngIf="showAutoJobTab"
            type="button"
            class="pnb-tab-btn"
            [class.active]="activeTab() === 'AUTO_JOB'"
            (click)="setTab('AUTO_JOB')">
            <span>Auto-Job</span>
            <span class="pnb-tab-num">{{ autoJobCount() }}</span>
          </button>
        </div>
      </div>

      <!-- Clean Feed List -->
      <div class="pnb-body">
        <div *ngIf="filteredList().length === 0" class="pnb-empty">
          <span class="pnb-empty-ico"><i class="far fa-bell"></i></span>
          <div class="pnb-empty-title">Không có thông báo nào</div>
          <div class="pnb-empty-sub">
            Các cập nhật về đơn đặt phòng, quyết toán, công nợ và tiến trình Auto-Job sẽ hiển thị tại đây.
          </div>
        </div>

        <div
          *ngFor="let item of visibleList()"
          class="pnb-item"
          [class.unread]="!item.read"
          (click)="handleItemClick(item)">
          <div class="pnb-icon-wrap" [ngClass]="getIconToneClass(item)">
            <i [class]="getCleanIconClass(item)"></i>
          </div>

          <div class="pnb-content">
            <div class="pnb-title-row">
              <span *ngIf="!item.read" class="pnb-unread-dot" aria-hidden="true"></span>
              <div class="pnb-title">{{ item.title }}</div>
            </div>
            <div class="pnb-msg">{{ item.message }}</div>
            <div class="pnb-meta">
              <span class="pnb-meta-cat" [class.is-warn]="isOverstayAlert(item)">
                {{ getCategoryLabel(item) }}
              </span>
              <span>·</span>
              <span>{{ item.time }}</span>
            </div>
          </div>

          <button
            type="button"
            class="pnb-del-btn"
            (click)="deleteItem(item, $event)"
            title="Xóa thông báo">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <div *ngIf="filteredList().length > visibleLimit()" class="pnb-more-wrap">
          <button type="button" class="pnb-more-link" (click)="loadMore()">
            Xem thêm {{ filteredList().length - visibleLimit() }} thông báo
          </button>
        </div>
      </div>

      <!-- Quiet Compact Footer -->
      <div class="pnb-footer">
        <span>Đồng bộ tự động · SmartStay</span>
        <button type="button" class="pnb-refresh-btn" (click)="refreshList()">
          <i class="fas fa-rotate"></i>
          <span>Làm mới</span>
        </button>
      </div>
    </div>
  `
})
export class PortalNotificationBellComponent {
  private readonly notifService = inject(NotificationService);
  private readonly elRef = inject(ElementRef);

  @Input() showAutoJobTab = true;
  @Output() selectNotification = new EventEmitter<AppNotification>();

  readonly isOpen = signal<boolean>(false);
  readonly activeTab = signal<'ALL' | 'UNREAD' | 'AUTO_JOB'>('ALL');
  readonly visibleLimit = signal<number>(10);

  readonly notifications = this.notifService.notifications;
  readonly unreadCount = this.notifService.unreadCount;
  readonly isBellRinging = this.notifService.isBellRinging;

  readonly autoJobCount = computed(() =>
    this.notifications().filter(n => this.isAutoJobItem(n)).length
  );

  readonly filteredList = computed(() => {
    const tab = this.activeTab();
    const list = this.notifications();
    if (tab === 'UNREAD') return list.filter(n => !n.read);
    if (tab === 'AUTO_JOB') return list.filter(n => this.isAutoJobItem(n));
    return list;
  });

  readonly visibleList = computed(() =>
    this.filteredList().slice(0, this.visibleLimit())
  );

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.isOpen() && !this.elRef.nativeElement.contains(event.target)) {
      this.isOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.isOpen.set(false);
  }

  togglePopover(event: MouseEvent): void {
    event.stopPropagation();
    const next = !this.isOpen();
    this.isOpen.set(next);
    if (next) {
      this.visibleLimit.set(10);
      this.notifService.loadNotifications();
    }
  }

  setTab(tab: 'ALL' | 'UNREAD' | 'AUTO_JOB'): void {
    this.activeTab.set(tab);
    this.visibleLimit.set(10);
  }

  loadMore(): void {
    this.visibleLimit.update(n => n + 10);
  }

  refreshList(): void {
    this.notifService.loadNotifications();
  }

  isOverstayAlert(item: AppNotification): boolean {
    const t = (item.type || '').toUpperCase();
    return t.includes('OVERSTAY');
  }

  isAutoJobItem(item: AppNotification): boolean {
    const t = (item.type || '').toUpperCase();
    return t.startsWith('AUTO_') || t.includes('OVERSTAY') || t.includes('NOSHOW') || t.includes('UNPAID') || t.includes('ONLINE_BOOKING');
  }

  getCategoryLabel(item: AppNotification): string {
    const t = (item.type || '').toUpperCase();
    if (t.includes('OVERSTAY')) return 'Nhắc phụ thu';
    if (t.includes('DEBT') || t.includes('LOCK')) return 'Công nợ & Cảnh báo';
    if (t.includes('SETTLEMENT') || t.includes('PAYOUT') || t.includes('WALLET')) return 'Tài chính & Ví';
    if (this.isAutoJobItem(item)) return 'Auto-Job';
    if (t.includes('BOOKING')) return 'Đặt phòng';
    return 'Hệ thống';
  }

  getIconToneClass(item: AppNotification): string {
    const t = (item.type || '').toUpperCase();
    if (t.includes('LOCK') || t.includes('REJECT') || t.includes('CANCEL') || t.includes('DEBT_LOCK')) return 'tone-danger';
    if (t.includes('OVERSTAY') || t.includes('WARN') || t.includes('DEBT')) return 'tone-warn';
    if (t.includes('SETTLEMENT') || t.includes('PAYOUT') || t.includes('WALLET') || this.isAutoJobItem(item)) return 'tone-accent';
    return '';
  }

  getCleanIconClass(item: AppNotification): string {
    const t = (item.type || '').toUpperCase();
    if (t.includes('OVERSTAY')) return 'fas fa-clock';
    if (t.includes('LOCK') || t.includes('DEBT')) return 'fas fa-triangle-exclamation';
    if (t.includes('SETTLEMENT') || t.includes('PAYOUT') || t.includes('WALLET')) return 'fas fa-wallet';
    if (this.isAutoJobItem(item)) return 'fas fa-robot';
    if (t.includes('BOOKING')) return 'fas fa-calendar-check';
    return 'far fa-bell';
  }

  handleItemClick(item: AppNotification): void {
    this.notifService.markAsRead(item);
    this.isOpen.set(false);
    this.selectNotification.emit(item);
  }

  markAllRead(): void {
    this.notifService.markAllAsRead();
  }

  deleteItem(item: AppNotification, event: Event): void {
    this.notifService.deleteNotification(item, event);
  }
}
