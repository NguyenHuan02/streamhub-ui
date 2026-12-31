import { Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges, computed, effect, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { ToastService } from '../../../core/services/toast.service';
import { NotificationService } from '../../../core/services/notification.service';
import { environment } from '../../../../environments/environment';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';

export interface PropertyAutomationConfig {
  id?: number;
  propertyId: number;
  defaultCheckInTime: string;
  defaultCheckOutTime: string;
  autoCancelNoShowEnabled: boolean;
  lateCheckInGraceMinutes: number;
  autoCheckoutEnabled: boolean;
  lateCheckOutGraceMinutes: number;
  lateCheckOutAction: 'AUTO_CHECKOUT_AND_CLEANING' | 'NOTIFY_OVERSTAY_ONLY';
  autoCancelUnpaidEnabled: boolean;
  unpaidHoldMinutes: number;
  preCheckInReminderEnabled: boolean;
  autoAssignOnlineBookingEnabled: boolean;
  onlineBookingTargetRoomState: 'BOOKED_READY_CHECKIN' | 'AUTO_CHECKIN_OCCUPIED';
  updatedBy?: string;
  updatedAt?: string;
}

export interface RoomAuditLogItem {
  id: number;
  propertyId: number;
  roomId?: number;
  roomNumber?: string;
  bookingId?: number;
  eventType: string;
  previousRoomStatus?: string;
  newRoomStatus?: string;
  previousBookingStatus?: string;
  newBookingStatus?: string;
  actorType: 'SYSTEM_JOB' | 'STAFF' | 'CUSTOMER' | string;
  actorUsername: string;
  actorRole?: string;
  customerName?: string;
  summary: string;
  createdAt: string;
}

export interface ScheduledJobItem {
  id: number;
  jobType: string;
  displayName: string;
  description: string;
  enabled: boolean;
  intervalSeconds: number;
  lastRunAt?: string;
  lastStatus?: string;
  lastScannedCount?: number;
  lastAffectedCount?: number;
  lastDurationMs?: number;
  lastMessage?: string;
}

@Component({
  selector: 'app-host-automation',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  templateUrl: './host-automation.component.html',
  styleUrls: ['../agent-portal.css', './host-automation.component.css'],
  providers: [DatePipe]
})
export class HostAutomationComponent implements OnInit, OnChanges, OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly toastService = inject(ToastService);
  private readonly notifService = inject(NotificationService);

  private autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
  private activeSaveSub: Subscription | null = null;
  private editSeq = 0;
  private lastHandledAlertTs = 0;

  constructor() {
    effect(() => {
      const alert = this.notifService.realtimeAlert();
      if (!alert || alert._ts <= this.lastHandledAlertTs) return;
      this.lastHandledAlertTs = alert._ts;
      if (alert.type?.startsWith('AUTO_') || alert.type?.includes('OVERSTAY')) {
        this.loadScheduledJobs();
        this.loadAuditLogs();
      }
    });
  }

  @Input() propertyId: number | null = null;
  @Input() propertyName = '';

  activeSubTab = signal<'CONFIG' | 'AUDIT_HISTORY'>('CONFIG');

  // Automation Config State
  config = signal<PropertyAutomationConfig>({
    propertyId: 0,
    defaultCheckInTime: '14:00',
    defaultCheckOutTime: '12:00',
    autoCancelNoShowEnabled: false,
    lateCheckInGraceMinutes: 120,
    autoCheckoutEnabled: false,
    lateCheckOutGraceMinutes: 60,
    lateCheckOutAction: 'AUTO_CHECKOUT_AND_CLEANING',
    autoCancelUnpaidEnabled: false,
    unpaidHoldMinutes: 30,
    preCheckInReminderEnabled: true,
    autoAssignOnlineBookingEnabled: true,
    onlineBookingTargetRoomState: 'BOOKED_READY_CHECKIN'
  });
  isLoadingConfig = signal<boolean>(false);
  isSavingConfig = signal<boolean>(false);
  hasDirtyChanges = signal<boolean>(false);
  lastSavedAt = signal<string | null>(null);

  // Background Scheduled Jobs State
  scheduledJobs = signal<ScheduledJobItem[]>([]);
  runningJobType = signal<string | null>(null);

  // Immutable Read-Only System & Room Audit Logs State
  auditLogs = signal<RoomAuditLogItem[]>([]);
  isLoadingLogs = signal<boolean>(false);
  actorFilter = signal<'ALL' | 'SYSTEM_JOB' | 'STAFF' | 'CUSTOMER'>('ALL');
  moduleFilter = signal<'ALL' | 'ROOM' | 'BOOKING' | 'OTA_PRICE' | 'FINANCE_OPS'>('ALL');
  searchKeyword = signal<string>('');

  jobPageIndex = signal<number>(0);
  jobPageSize = signal<number>(10);
  auditPageIndex = signal<number>(0);
  auditPageSize = signal<number>(10);

  readonly paginatedJobs = computed(() => slicePage(this.scheduledJobs(), this.jobPageIndex(), this.jobPageSize()));
  readonly paginatedAuditLogs = computed(() => slicePage(this.filteredAuditLogs(), this.auditPageIndex(), this.auditPageSize()));

  readonly gracePresets = [
    { label: '0 phút', value: 0 },
    { label: '15 phút', value: 15 },
    { label: '30 phút', value: 30 },
    { label: '1 giờ', value: 60 },
    { label: '2 giờ', value: 120 },
    { label: '4 giờ', value: 240 }
  ];

  readonly checkoutGracePresets = [
    { label: '0 phút', value: 0 },
    { label: '5 phút', value: 5 },
    { label: '15 phút', value: 15 },
    { label: '30 phút', value: 30 },
    { label: '1 giờ', value: 60 },
    { label: '2 giờ', value: 120 }
  ];

  readonly filteredAuditLogs = computed(() => {
    const actor = this.actorFilter();
    const mod = this.moduleFilter();
    const kw = this.searchKeyword().trim().toLowerCase();
    return this.auditLogs().filter(item => {
      if (actor !== 'ALL' && (item.actorType || '').toUpperCase() !== actor) return false;
      if (mod !== 'ALL' && this.getModuleCategory(item.eventType) !== mod) return false;
      if (kw) {
        const modLabel = this.getModuleBadge(item).label;
        const evtLabel = this.getEventBadge(item.eventType).label;
        const hay = `${item.roomNumber || ''} ${item.bookingId || ''} ${item.actorUsername || ''} ${item.actorRole || ''} ${item.customerName || ''} ${item.summary || ''} ${item.eventType || ''} ${modLabel} ${evtLabel}`.toLowerCase();
        return hay.includes(kw);
      }
      return true;
    });
  });

  readonly systemJobCount = computed(() => this.auditLogs().filter(l => l.actorType === 'SYSTEM_JOB').length);
  readonly staffActionCount = computed(() => this.auditLogs().filter(l => l.actorType === 'STAFF').length);

  ngOnInit(): void {
    this.loadAll();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['propertyId'] && !changes['propertyId'].firstChange) {
      const prevId = changes['propertyId'].previousValue;
      const nextId = changes['propertyId'].currentValue;
      if (prevId !== nextId) {
        if (prevId && this.hasDirtyChanges()) {
          this.flushPendingAutoSave(Number(prevId));
        }
        this.loadAll();
      }
    }
  }

  ngOnDestroy(): void {
    if (this.autoSaveTimer) {
      clearTimeout(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
    if (this.propertyId && this.hasDirtyChanges()) {
      this.flushPendingAutoSave(this.propertyId);
    }
  }

  loadAll(): void {
    this.loadConfig();
    this.loadScheduledJobs();
    this.loadAuditLogs();
  }

  loadConfig(): void {
    if (!this.propertyId) return;
    const reqSeq = this.editSeq;
    this.isLoadingConfig.set(true);
    this.http.get<PropertyAutomationConfig>(
      `${environment.apiUrl}/stay-manager/properties/${this.propertyId}/automation-config`
    ).subscribe({
      next: res => {
        // Only apply loaded snapshot if the user hasn't started editing in the meantime
        if (res && this.editSeq === reqSeq) {
          this.config.set(res);
          this.hasDirtyChanges.set(false);
          if (res.updatedAt) {
            this.lastSavedAt.set(res.updatedAt);
          }
        }
        this.isLoadingConfig.set(false);
      },
      error: () => this.isLoadingConfig.set(false)
    });
  }

  private buildSavePayload(targetPropertyId: number): Partial<PropertyAutomationConfig> {
    const cur = this.config();
    const validTime = (val: string | undefined, fallback: string) =>
      val && /^([01]\d|2[0-3]):([0-5]\d)$/.test(val.trim()) ? val.trim() : fallback;

    return {
      propertyId: targetPropertyId,
      defaultCheckInTime: validTime(cur.defaultCheckInTime, '14:00'),
      defaultCheckOutTime: validTime(cur.defaultCheckOutTime, '12:00'),
      autoCancelNoShowEnabled: Boolean(cur.autoCancelNoShowEnabled),
      lateCheckInGraceMinutes: Math.max(0, Math.min(1440, Number.isFinite(+cur.lateCheckInGraceMinutes) ? Math.round(+cur.lateCheckInGraceMinutes) : 120)),
      autoCheckoutEnabled: Boolean(cur.autoCheckoutEnabled),
      lateCheckOutGraceMinutes: Math.max(0, Math.min(720, Number.isFinite(+cur.lateCheckOutGraceMinutes) ? Math.round(+cur.lateCheckOutGraceMinutes) : 60)),
      lateCheckOutAction: cur.lateCheckOutAction === 'NOTIFY_OVERSTAY_ONLY' ? 'NOTIFY_OVERSTAY_ONLY' : 'AUTO_CHECKOUT_AND_CLEANING',
      autoCancelUnpaidEnabled: Boolean(cur.autoCancelUnpaidEnabled),
      unpaidHoldMinutes: Math.max(5, Math.min(1440, Number.isFinite(+cur.unpaidHoldMinutes) && +cur.unpaidHoldMinutes >= 5 ? Math.round(+cur.unpaidHoldMinutes) : 30)),
      preCheckInReminderEnabled: cur.preCheckInReminderEnabled !== false,
      autoAssignOnlineBookingEnabled: cur.autoAssignOnlineBookingEnabled !== false,
      onlineBookingTargetRoomState: cur.onlineBookingTargetRoomState === 'AUTO_CHECKIN_OCCUPIED' ? 'AUTO_CHECKIN_OCCUPIED' : 'BOOKED_READY_CHECKIN'
    };
  }

  private flushPendingAutoSave(targetPropertyId: number): void {
    if (this.autoSaveTimer) {
      clearTimeout(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
    const payload = this.buildSavePayload(targetPropertyId);
    this.http.put<PropertyAutomationConfig>(
      `${environment.apiUrl}/stay-manager/properties/${targetPropertyId}/automation-config`,
      payload
    ).subscribe({
      next: () => {},
      error: () => {}
    });
  }

  saveConfig(showSuccessToast = true, onDone?: () => void): void {
    if (!this.propertyId) return;
    if (this.autoSaveTimer) {
      clearTimeout(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
    if (this.activeSaveSub) {
      this.activeSaveSub.unsubscribe();
      this.activeSaveSub = null;
    }

    const targetPropId = this.propertyId;
    const seqAtSave = this.editSeq;
    const payload = this.buildSavePayload(targetPropId);

    this.isSavingConfig.set(true);
    this.activeSaveSub = this.http.put<PropertyAutomationConfig>(
      `${environment.apiUrl}/stay-manager/properties/${targetPropId}/automation-config`,
      payload
    ).subscribe({
      next: saved => {
        this.activeSaveSub = null;
        this.isSavingConfig.set(false);
        this.lastSavedAt.set(saved?.updatedAt || new Date().toISOString());
        // Only sync server response back if no newer edit happened while HTTP request was in flight
        if (this.editSeq === seqAtSave) {
          if (saved) this.config.set(saved);
          this.hasDirtyChanges.set(false);
        }
        this.loadAuditLogs();
        if (showSuccessToast) {
          this.toastService.success('Đã lưu cấu hình Auto-Job & giờ Check-in/Check-out thành công!');
        }
        if (onDone) onDone();
      },
      error: err => {
        this.activeSaveSub = null;
        this.isSavingConfig.set(false);
        this.toastService.error(err?.error?.message || 'Không thể lưu cấu hình tự động hóa.');
      }
    });
  }

  loadScheduledJobs(): void {
    this.http.get<ScheduledJobItem[]>(`${environment.apiUrl}/jobs/scheduled`).subscribe({
      next: list => this.scheduledJobs.set(list || []),
      error: () => {}
    });
  }

  runJobNowForProperty(jobType: string): void {
    if (!this.propertyId) return;
    const executeSweep = () => {
      this.runningJobType.set(jobType);
      this.http.post<any>(
        `${environment.apiUrl}/jobs/scheduled/${jobType}/run-now?propertyId=${this.propertyId}`,
        {}
      ).subscribe({
        next: res => {
          this.runningJobType.set(null);
          this.toastService.success(res?.message || `Đã chạy quét ${jobType} thành công!`);
          this.loadScheduledJobs();
          this.loadAuditLogs();
        },
        error: err => {
          this.runningJobType.set(null);
          this.toastService.error(err?.error?.message || 'Không thể kích hoạt job quét ngay.');
        }
      });
    };

    // Always flush any unsaved toggle/grace changes to DB BEFORE running the sweep!
    if (this.hasDirtyChanges() || this.autoSaveTimer) {
      this.saveConfig(false, executeSweep);
    } else {
      executeSweep();
    }
  }

  loadAuditLogs(): void {
    if (!this.propertyId) return;
    this.isLoadingLogs.set(true);
    this.http.get<RoomAuditLogItem[]>(
      `${environment.apiUrl}/stay-manager/properties/${this.propertyId}/room-audit-logs?limit=150`
    ).subscribe({
      next: list => {
        this.auditLogs.set(list || []);
        this.isLoadingLogs.set(false);
      },
      error: () => this.isLoadingLogs.set(false)
    });
  }

  updateConfigField<K extends keyof PropertyAutomationConfig>(
    key: K,
    value: PropertyAutomationConfig[K],
    debounceMs?: number
  ): void {
    this.editSeq++;
    this.hasDirtyChanges.set(true);
    this.config.update(cur => ({ ...cur, [key]: value }));

    const isImmediateControl =
      typeof value === 'boolean' ||
      key === 'lateCheckOutAction' ||
      key === 'onlineBookingTargetRoomState';

    const delay = debounceMs !== undefined ? debounceMs : (isImmediateControl ? 180 : 550);

    if (this.autoSaveTimer) {
      clearTimeout(this.autoSaveTimer);
    }
    this.autoSaveTimer = setTimeout(() => {
      this.autoSaveTimer = null;
      this.saveConfig(isImmediateControl);
    }, delay);
  }

  getModuleCategory(eventType: string): 'ROOM' | 'BOOKING' | 'OTA_PRICE' | 'FINANCE_OPS' {
    const ev = (eventType || '').toUpperCase();
    if (ev.startsWith('ROOM_') || ev.startsWith('AMENITY_') || ev.startsWith('PROPERTY_')) {
      return 'ROOM';
    }
    if (ev.includes('BOOKING') || ev.includes('CHECKIN') || ev.includes('CHECKOUT') || ev.includes('CANCEL') || ev.includes('OVERSTAY') || ev.startsWith('INVOICE_')) {
      return 'BOOKING';
    }
    if (ev.startsWith('MARKETPLACE_') || ev.startsWith('PRICING_') || ev.startsWith('VOUCHER_')) {
      return 'OTA_PRICE';
    }
    return 'FINANCE_OPS';
  }

  getModuleBadge(log: RoomAuditLogItem): { label: string; icon: string } {
    const ev = (log.eventType || '').toUpperCase();
    if (ev.startsWith('ROOM_TYPE_')) return { label: 'Hạng Phòng', icon: 'fa-layer-group' };
    if (ev.startsWith('ROOM_')) return { label: 'Sơ Đồ Phòng', icon: 'fa-door-open' };
    if (ev.startsWith('AMENITY_')) return { label: 'Tiện Ích Cơ Sở', icon: 'fa-sparkles' };
    if (ev.startsWith('PROPERTY_')) return { label: 'Cơ Sở Lưu Trú', icon: 'fa-hotel' };
    if (ev.startsWith('INVOICE_')) return { label: 'Hóa Đơn & Trả Phòng', icon: 'fa-file-invoice-dollar' };
    if (ev.includes('BOOKING') || ev.includes('CHECKIN') || ev.includes('CHECKOUT') || ev.includes('CANCEL') || ev.includes('OVERSTAY')) {
      return { label: 'Đơn Đặt Phòng', icon: 'fa-calendar-check' };
    }
    if (ev.startsWith('MARKETPLACE_')) return { label: 'Quản Lý Sàn OTA', icon: 'fa-globe' };
    if (ev.startsWith('PRICING_')) return { label: 'Bảng Giá Linh Hoạt', icon: 'fa-tags' };
    if (ev.startsWith('VOUCHER_')) return { label: 'Voucher Khuyến Mãi', icon: 'fa-ticket' };
    if (ev.startsWith('SERVICE_')) return { label: 'Dịch Vụ & Minibar', icon: 'fa-concierge-bell' };
    if (ev.startsWith('LEDGER_')) return { label: 'Sổ Quỹ Thu Chi', icon: 'fa-wallet' };
    if (ev.startsWith('LEASE_')) return { label: 'Hợp Đồng Dài Hạn', icon: 'fa-file-contract' };
    if (ev.startsWith('MAINTENANCE_')) return { label: 'Bảo Trì & Sửa Chữa', icon: 'fa-screwdriver-wrench' };
    if (ev.startsWith('CUSTOMER_')) return { label: 'Hồ Sơ Khách Hàng', icon: 'fa-address-card' };
    if (ev.startsWith('AUTOMATION_')) return { label: 'Cấu Hình Auto-Job', icon: 'fa-robot' };
    return { label: 'Hệ Thống Host', icon: 'fa-gears' };
  }

  getEventBadge(eventType: string): { label: string; cls: string; icon: string } {
    switch ((eventType || '').toUpperCase()) {
      case 'AUTO_ASSIGN_ONLINE_BOOKING':
        return { label: 'Auto Gán Phòng Sàn OTA', cls: 'evt-info', icon: 'fa-globe' };
      case 'AUTO_CANCEL_NOSHOW':
        return { label: 'Auto Hủy No-Show', cls: 'evt-danger', icon: 'fa-robot' };
      case 'AUTO_CANCEL_UNPAID':
        return { label: 'Auto Hủy Quá Hạn Cọc', cls: 'evt-danger', icon: 'fa-clock' };
      case 'AUTO_CHECKOUT':
        return { label: 'Auto Check-out', cls: 'evt-indigo', icon: 'fa-right-from-bracket' };
      case 'OVERSTAY_WARNING':
        return { label: 'Cảnh Báo Quá Giờ', cls: 'evt-warn', icon: 'fa-triangle-exclamation' };
      case 'MANUAL_BOOKING_CREATE':
        return { label: 'Tạo Đơn Đặt Phòng', cls: 'evt-info', icon: 'fa-calendar-plus' };
      case 'BOOKING_UPDATE':
        return { label: 'Cập Nhật Đơn Phòng', cls: 'evt-info', icon: 'fa-pen-to-square' };
      case 'BOOKING_DELETE':
        return { label: 'Xóa Đơn Đặt Phòng', cls: 'evt-danger', icon: 'fa-trash' };
      case 'MANUAL_CHECKIN':
        return { label: 'Nhận Phòng (Check-in)', cls: 'evt-success', icon: 'fa-key' };
      case 'MANUAL_CHECKOUT':
      case 'INVOICE_CHECKOUT':
        return { label: 'Trả Phòng & Xuất HĐ', cls: 'evt-indigo', icon: 'fa-file-invoice-dollar' };
      case 'MANUAL_CANCEL':
        return { label: 'Hủy Đặt Phòng', cls: 'evt-danger', icon: 'fa-ban' };
      case 'ROOM_CREATE':
        return { label: 'Thêm Phòng Mới', cls: 'evt-success', icon: 'fa-plus-circle' };
      case 'ROOM_UPDATE':
        return { label: 'Cập Nhật Phòng', cls: 'evt-info', icon: 'fa-pen' };
      case 'ROOM_DELETE':
        return { label: 'Xóa Phòng', cls: 'evt-danger', icon: 'fa-trash' };
      case 'ROOM_TRANSFER':
        return { label: 'Đổi Phòng Lưu Trú', cls: 'evt-warn', icon: 'fa-right-left' };
      case 'ROOM_STATUS_CHANGE':
        return { label: 'Đổi Trạng Thái Phòng', cls: 'evt-neutral', icon: 'fa-arrows-rotate' };
      case 'ROOM_TYPE_CREATE':
        return { label: 'Tạo Hạng Phòng', cls: 'evt-success', icon: 'fa-layer-group' };
      case 'ROOM_TYPE_UPDATE':
        return { label: 'Sửa Hạng Phòng', cls: 'evt-info', icon: 'fa-pen' };
      case 'ROOM_TYPE_DELETE':
        return { label: 'Xóa Hạng Phòng', cls: 'evt-danger', icon: 'fa-trash' };
      case 'MARKETPLACE_CREATE':
        return { label: 'Đăng Bán Sàn OTA', cls: 'evt-success', icon: 'fa-cloud-arrow-up' };
      case 'MARKETPLACE_UPDATE':
        return { label: 'Sửa Giá / Bài Đăng Sàn', cls: 'evt-info', icon: 'fa-globe' };
      case 'MARKETPLACE_TOGGLE':
        return { label: 'Bật/Tắt Bán Trên Sàn', cls: 'evt-warn', icon: 'fa-power-off' };
      case 'MARKETPLACE_BOOST':
        return { label: 'Đẩy Tin Nổi Bật (Boost)', cls: 'evt-indigo', icon: 'fa-rocket' };
      case 'MARKETPLACE_DELETE':
        return { label: 'Gỡ Bài Đăng Sàn', cls: 'evt-danger', icon: 'fa-trash' };
      case 'PRICING_RULE_UPDATE':
        return { label: 'Cập Nhật Bảng Giá', cls: 'evt-warn', icon: 'fa-tags' };
      case 'VOUCHER_CREATE':
        return { label: 'Tạo Mã Voucher', cls: 'evt-success', icon: 'fa-ticket' };
      case 'VOUCHER_DELETE':
        return { label: 'Xóa Mã Voucher', cls: 'evt-danger', icon: 'fa-trash' };
      case 'SERVICE_ITEM_CREATE':
      case 'SERVICE_ITEM_UPDATE':
        return { label: 'Cập Nhật Menu Dịch Vụ', cls: 'evt-info', icon: 'fa-utensils' };
      case 'SERVICE_ITEM_DELETE':
        return { label: 'Xóa Dịch Vụ', cls: 'evt-danger', icon: 'fa-trash' };
      case 'SERVICE_ORDER_CREATE':
      case 'SERVICE_ORDER_UPDATE':
        return { label: 'Gọi Món / Dịch Vụ Phòng', cls: 'evt-warn', icon: 'fa-concierge-bell' };
      case 'LEDGER_CREATE':
        return { label: 'Lập Phiếu Sổ Quỹ', cls: 'evt-success', icon: 'fa-wallet' };
      case 'LEDGER_DELETE':
        return { label: 'Xóa Phiếu Sổ Quỹ', cls: 'evt-danger', icon: 'fa-trash' };
      case 'LEASE_CREATE':
        return { label: 'Tạo Hợp Đồng Thuê', cls: 'evt-indigo', icon: 'fa-file-contract' };
      case 'MAINTENANCE_CREATE':
      case 'MAINTENANCE_UPDATE':
        return { label: 'Phiếu Bảo Trì Phòng', cls: 'evt-warn', icon: 'fa-screwdriver-wrench' };
      case 'CUSTOMER_CREATE':
      case 'CUSTOMER_UPDATE':
        return { label: 'Cập Nhật Hồ Sơ Khách', cls: 'evt-info', icon: 'fa-user-pen' };
      case 'CUSTOMER_POLICE_REPORT':
        return { label: 'Khai Báo Tạm Trú CA', cls: 'evt-success', icon: 'fa-user-shield' };
      case 'AMENITY_UPDATE':
        return { label: 'Cập Nhật Tiện Ích', cls: 'evt-info', icon: 'fa-sparkles' };
      case 'PROPERTY_CREATE':
      case 'PROPERTY_UPDATE':
        return { label: 'Cập Nhật Cơ Sở', cls: 'evt-info', icon: 'fa-hotel' };
      case 'AUTOMATION_CONFIG_UPDATE':
        return { label: 'Lưu Cấu Hình Auto-Job', cls: 'evt-indigo', icon: 'fa-robot' };
      default:
        return { label: 'Thao Tác Hệ Thống', cls: 'evt-neutral', icon: 'fa-arrows-rotate' };
    }
  }
}
