import {
  Component,
  OnInit,
  OnDestroy,
  signal,
  computed,
  inject,
  ElementRef,
  ViewChild,
  effect
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { FinderStorageService } from './finder-storage.service';
import {
  FinderItem,
  LiveServiceHealthItem,
  LogEntry,
  LogLevel
} from './finder.models';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { environment } from '../../../environments/environment';
import { TablePaginationComponent, slicePage } from '../../shared/components/table-pagination.component';

export type FinderWorkspaceTab = 'EXPLORER' | 'SERVICES' | 'CONSOLE' | 'SWAGGER';

interface QuickFolder {
  label: string;
  path: string;
  icon: string;
  accent: string;
}

@Component({
  selector: 'app-admin-finder',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TablePaginationComponent],
  templateUrl: './admin-finder.html',
  styleUrls: ['./admin-finder.css']
})
export class AdminFinderComponent implements OnInit, OnDestroy {
  readonly storage = inject(FinderStorageService);
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  @ViewChild('logTerminalBox') logTerminalBox?: ElementRef<HTMLDivElement>;
  @ViewChild('fileUploadInput') fileUploadInput?: ElementRef<HTMLInputElement>;

  currentUser = computed(() => this.auth.currentUserSignal());

  // Workspace tabs
  activeWorkspace = signal<FinderWorkspaceTab>('EXPLORER');

  // Store bindings
  currentPath = this.storage.currentPath;
  breadcrumbs = this.storage.breadcrumbs;
  items = this.storage.currentDirectoryItems;
  isLoadingDir = this.storage.isLoadingDir;
  isSearching = this.storage.isSearching;
  searchResults = this.storage.searchResults;
  searchQuery = this.storage.searchQuery;
  searchIncludeContent = this.storage.searchIncludeContent;
  selectedItem = this.storage.selectedItem;
  viewMode = this.storage.viewMode;
  sortBy = this.storage.sortBy;
  sortAsc = this.storage.sortAsc;
  systemStats = this.storage.systemStats;
  servicesHealth = this.storage.servicesHealth;
  isLoadingHealth = this.storage.isLoadingHealth;

  // Pagination
  pageIndex = signal<number>(0);
  pageSize = signal<number>(20);
  paginatedItems = computed(() => slicePage(this.items(), this.pageIndex(), this.pageSize()));

  // Multi-selection for batch zip/delete
  checkedPaths = signal<Set<string>>(new Set());

  // Quick access folders
  readonly quickFolders: QuickFolder[] = [
    { label: 'Thư mục gốc', path: '/', icon: 'fa-hard-drive', accent: 'currentColor' },
    { label: 'Logs hệ thống', path: '/logs', icon: 'fa-terminal', accent: 'currentColor' },
    { label: 'Media & Uploads', path: '/uploads', icon: 'fa-cloud-arrow-up', accent: 'currentColor' },
    { label: 'Bản sao lưu (.zip)', path: '/backups', icon: 'fa-box-archive', accent: 'currentColor' },
    { label: 'Cấu hình (Configs)', path: '/configs', icon: 'fa-sliders', accent: 'currentColor' },
    { label: 'Lưu trữ Job', path: '/job-storage', icon: 'fa-database', accent: 'currentColor' },
    { label: 'Thư mục tạm (/temp)', path: '/temp', icon: 'fa-broom', accent: 'currentColor' }
  ];

  // Live Inspector Thumbnail (authenticated Blob URL)
  inspectorThumbUrl = signal<string | null>(null);
  private lastThumbPath: string | null = null;

  // Drag & Drop upload state
  isDraggingOver = signal<boolean>(false);
  isUploading = signal<boolean>(false);

  // Job Service Quick Switch inside Services Hub
  jobServiceEnabled = signal<boolean | null>(null);
  jobServiceState = signal<string>('UNKNOWN');
  isTogglingJobService = signal<boolean>(false);
  busyServiceAction = signal<string | null>(null);

  // Real Live Log Console State
  consoleLogPath = signal<string>('/logs/gateway-service.log');
  consoleLogName = signal<string>('gateway-service.log');
  consoleRawContent = signal<string>('');
  consoleLineCount = signal<number>(0);
  consoleSizeBytes = signal<number>(0);
  consoleLastModified = signal<string>('');
  consoleTailLimit = signal<number>(400);
  consoleLoading = signal<boolean>(false);
  consoleError = signal<string | null>(null);
  logFilterLevel = signal<LogLevel>('ALL');
  logSearchText = signal<string>('');
  isLiveTailActive = signal<boolean>(false);
  autoScrollConsole = signal<boolean>(true);
  private liveTailInterval: ReturnType<typeof setInterval> | null = null;
  private healthPollInterval: ReturnType<typeof setInterval> | null = null;
  private searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

  // Code / Config Editor Modal
  isEditorOpen = signal<boolean>(false);
  editorMode = signal<'create' | 'edit'>('edit');
  editorPath = signal<string>('');
  editorFileName = signal<string>('');
  editorContent = signal<string>('');
  editorLoading = signal<boolean>(false);
  editorSaving = signal<boolean>(false);
  editorDirty = signal<boolean>(false);

  // Media Lightbox Modal (Image / Video)
  isMediaPreviewOpen = signal<boolean>(false);
  mediaPreviewItem = signal<FinderItem | null>(null);
  mediaPreviewUrl = signal<string | null>(null);
  mediaPreviewLoading = signal<boolean>(false);

  // Standard Modals
  isNewFolderModalOpen = signal<boolean>(false);
  newFolderName = signal<string>('');

  isRenameModalOpen = signal<boolean>(false);
  itemToRename = signal<FinderItem | null>(null);
  renameNewName = signal<string>('');

  isTransferModalOpen = signal<boolean>(false);
  transferMode = signal<'move' | 'copy'>('copy');
  itemToTransfer = signal<FinderItem | null>(null);
  transferTargetDir = signal<string>('/backups');
  transferNewName = signal<string>('');

  isDeleteModalOpen = signal<boolean>(false);
  itemToDelete = signal<FinderItem | null>(null);

  isNewChunkModalOpen = signal<boolean>(false);
  selectedChunkService = signal<string>('gateway-service');
  selectedChunkDate = signal<string>(new Date().toISOString().split('T')[0]);

  isCompressing = signal<boolean>(false);
  isCleaningTemp = signal<boolean>(false);

  // Theme State (Dark / Light)
  currentTheme = signal<'dark' | 'light'>(
    (localStorage.getItem('smartstay_theme') as 'dark' | 'light') || 'dark'
  );

  // Derived computations
  servicesList = computed<LiveServiceHealthItem[]>(() => this.servicesHealth()?.services || []);

  diskMetrics = computed(() => {
    const s = this.systemStats();
    const total = s.totalDiskSpaceBytes || 0;
    const used = s.usedDiskSpaceBytes || 0;
    const pct = total > 0 ? Math.min(100, Math.round((used * 100) / total)) : (s.diskUsagePercent || 0);
    return {
      usedText: total > 0 ? this.formatBytes(used) : this.formatBytes(s.totalBytes || 0),
      totalText: total > 0 ? this.formatBytes(total) : '--',
      pct
    };
  });

  parsedConsoleEntries = computed<LogEntry[]>(() => {
    const raw = this.consoleRawContent();
    if (!raw) return [];
    const entries = this.storage.parseLogEntries(raw);
    const lvl = this.logFilterLevel();
    const q = this.logSearchText().trim().toLowerCase();

    return entries.filter(e => {
      if (lvl !== 'ALL' && e.level !== lvl) return false;
      if (q) {
        return (
          e.message.toLowerCase().includes(q) ||
          e.logger.toLowerCase().includes(q) ||
          e.thread.toLowerCase().includes(q) ||
          e.timestamp.toLowerCase().includes(q)
        );
      }
      return true;
    });
  });

  consoleStats = computed(() => {
    const entries = this.storage.parseLogEntries(this.consoleRawContent());
    return {
      total: entries.length,
      info: entries.filter(e => e.level === 'INFO').length,
      warn: entries.filter(e => e.level === 'WARN').length,
      error: entries.filter(e => e.level === 'ERROR').length,
      debug: entries.filter(e => e.level === 'DEBUG' || e.level === 'TRACE').length
    };
  });

  constructor() {
    // Reset pagination when path or search changes
    effect(() => {
      this.currentPath();
      this.searchResults();
      this.pageIndex.set(0);
    });

    // Load authenticated thumbnail whenever selected item is an image
    effect(() => {
      const sel = this.selectedItem();
      if (sel && sel.type === 'image') {
        if (this.lastThumbPath !== sel.path) {
          this.lastThumbPath = sel.path;
          this.loadInspectorThumb(sel.path);
        }
      } else {
        this.lastThumbPath = null;
        this.revokeInspectorThumb();
      }
    });
  }

  ngOnInit(): void {
    const savedTheme = (localStorage.getItem('smartstay_theme') as 'dark' | 'light') || 'dark';
    this.applyTheme(savedTheme);

    const user = this.currentUser();
    const isSuperAdmin =
      user?.role === 'ADMIN' || user?.subRole === 'SUPER_ADMIN' || user?.username === 'admin';
    if (!isSuperAdmin) {
      this.toast.error('Truy cập bị từ chối. Chỉ Super Admin mới có quyền sử dụng System Finder.');
      this.router.navigate(['/admin']);
      return;
    }

    this.storage.refreshCurrentPathFromSystem();
    this.storage.loadRealSystemStats();
    this.storage.loadServicesLiveHealth();
    this.loadJobServiceStatus();

    // Background lightweight telemetry refresh every 15s
    this.healthPollInterval = setInterval(() => {
      if (this.activeWorkspace() === 'SERVICES' || this.activeWorkspace() === 'SWAGGER') {
        this.storage.loadServicesLiveHealth();
        this.loadJobServiceStatus();
      }
    }, 15000);
  }

  ngOnDestroy(): void {
    this.stopLiveTail();
    if (this.healthPollInterval) clearInterval(this.healthPollInterval);
    if (this.searchDebounceTimer) clearTimeout(this.searchDebounceTimer);
    this.revokeInspectorThumb();
    this.revokeMediaPreviewUrl();
  }

  // =========================================================================
  // THEME & WORKSPACE NAVIGATION
  // =========================================================================

  toggleTheme(): void {
    const next = this.currentTheme() === 'dark' ? 'light' : 'dark';
    this.applyTheme(next);
  }

  private applyTheme(theme: 'dark' | 'light'): void {
    this.currentTheme.set(theme);
    localStorage.setItem('smartstay_theme', theme);
    if (theme === 'light') {
      document.body.classList.add('theme-light');
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.body.classList.remove('theme-light');
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }

  switchWorkspace(tab: FinderWorkspaceTab): void {
    this.activeWorkspace.set(tab);
    if (tab === 'SERVICES' || tab === 'SWAGGER') {
      this.storage.loadServicesLiveHealth();
      this.loadJobServiceStatus();
    } else if (tab === 'CONSOLE') {
      if (!this.consoleRawContent()) {
        this.loadConsoleLog(this.consoleLogPath());
      }
    } else {
      this.stopLiveTail();
    }
  }

  onSelectQuickFolder(path: string): void {
    this.activeWorkspace.set('EXPLORER');
    this.checkedPaths.set(new Set());
    this.storage.navigateTo(path);
  }

  onSelectServiceInSidebar(svc: LiveServiceHealthItem): void {
    if (svc.hasLiveLogFile) {
      this.openServiceLiveConsole(svc);
    } else {
      this.activeWorkspace.set('EXPLORER');
      this.storage.navigateTo(`/logs/${svc.key}`);
    }
  }

  onNavigate(path: string): void {
    this.activeWorkspace.set('EXPLORER');
    this.checkedPaths.set(new Set());
    this.storage.navigateTo(path);
  }

  onNavigateBack(): void {
    this.activeWorkspace.set('EXPLORER');
    this.checkedPaths.set(new Set());
    this.storage.navigateBack();
  }

  onNavigateForward(): void {
    this.activeWorkspace.set('EXPLORER');
    this.checkedPaths.set(new Set());
    this.storage.navigateForward();
  }

  onNavigateUp(): void {
    this.activeWorkspace.set('EXPLORER');
    this.checkedPaths.set(new Set());
    this.storage.navigateUp();
  }

  onRefreshAll(): void {
    this.storage.refreshCurrentPathFromSystem();
    this.storage.loadRealSystemStats();
    this.storage.loadServicesLiveHealth();
    this.loadJobServiceStatus();
    if (this.activeWorkspace() === 'CONSOLE') {
      this.loadConsoleLog(this.consoleLogPath(), true);
    }
    this.toast.info('Đã đồng bộ dữ liệu tệp tin & trạng thái 8 microservices.');
  }

  // =========================================================================
  // SERVER-SIDE RECURSIVE SEARCH
  // =========================================================================

  onSearchInputChange(value: string): void {
    this.searchQuery.set(value);
    if (this.searchDebounceTimer) clearTimeout(this.searchDebounceTimer);
    if (!value.trim()) {
      this.storage.clearSearch();
      return;
    }
    this.activeWorkspace.set('EXPLORER');
    this.searchDebounceTimer = setTimeout(() => {
      this.storage.runServerSearch(value, this.searchIncludeContent());
    }, 320);
  }

  toggleSearchContent(): void {
    const next = !this.searchIncludeContent();
    this.searchIncludeContent.set(next);
    if (this.searchQuery().trim()) {
      this.storage.runServerSearch(this.searchQuery(), next);
    }
  }

  clearSearch(): void {
    this.storage.clearSearch();
  }

  // =========================================================================
  // SELECTION, SORTING & OPENING ITEMS
  // =========================================================================

  selectItem(item: FinderItem, event?: MouseEvent): void {
    if (event) event.stopPropagation();
    this.selectedItem.set(item);
  }

  clearSelection(): void {
    this.selectedItem.set(null);
  }

  isChecked(path: string): boolean {
    return this.checkedPaths().has(path);
  }

  toggleCheck(item: FinderItem, event: Event): void {
    event.stopPropagation();
    this.checkedPaths.update(set => {
      const next = new Set(set);
      if (next.has(item.path)) next.delete(item.path);
      else next.add(item.path);
      return next;
    });
  }

  toggleCheckAllOnPage(): void {
    const pageItems = this.paginatedItems();
    const current = this.checkedPaths();
    const allChecked = pageItems.length > 0 && pageItems.every(i => current.has(i.path));
    this.checkedPaths.update(set => {
      const next = new Set(set);
      for (const item of pageItems) {
        if (allChecked) next.delete(item.path);
        else next.add(item.path);
      }
      return next;
    });
  }

  get checkedCount(): number {
    return this.checkedPaths().size;
  }

  setSort(by: 'name' | 'date' | 'size' | 'type'): void {
    if (this.sortBy() === by) {
      this.sortAsc.update(a => !a);
    } else {
      this.sortBy.set(by);
      this.sortAsc.set(by === 'name' || by === 'type');
    }
  }

  openItem(item: FinderItem): void {
    if (item.type === 'folder') {
      this.onNavigate(item.path);
    } else if (item.type === 'log') {
      this.openLogFileInConsole(item);
    } else if (item.type === 'image' || item.type === 'video') {
      this.openMediaLightbox(item);
    } else if (item.type === 'archive') {
      this.downloadItem(item);
    } else {
      this.openFileEditor(item);
    }
  }

  // =========================================================================
  // INSPECTOR THUMBNAIL & MEDIA LIGHTBOX (AUTHENTICATED BLOB)
  // =========================================================================

  private loadInspectorThumb(path: string): void {
    this.revokeInspectorThumb();
    this.storage.fetchRawBlob(path).pipe(catchError(() => of(null))).subscribe(blob => {
      if (blob && this.lastThumbPath === path) {
        this.inspectorThumbUrl.set(URL.createObjectURL(blob));
      }
    });
  }

  private revokeInspectorThumb(): void {
    const prev = this.inspectorThumbUrl();
    if (prev) {
      URL.revokeObjectURL(prev);
      this.inspectorThumbUrl.set(null);
    }
  }

  openMediaLightbox(item: FinderItem): void {
    this.revokeMediaPreviewUrl();
    this.mediaPreviewItem.set(item);
    this.isMediaPreviewOpen.set(true);
    this.mediaPreviewLoading.set(true);
    this.storage.fetchRawBlob(item.path).pipe(catchError(() => of(null))).subscribe(blob => {
      this.mediaPreviewLoading.set(false);
      if (blob) {
        this.mediaPreviewUrl.set(URL.createObjectURL(blob));
      } else {
        this.toast.error(`Không thể tải tệp media: ${item.name}`);
      }
    });
  }

  closeMediaLightbox(): void {
    this.isMediaPreviewOpen.set(false);
    this.mediaPreviewItem.set(null);
    this.revokeMediaPreviewUrl();
  }

  private revokeMediaPreviewUrl(): void {
    const prev = this.mediaPreviewUrl();
    if (prev) {
      URL.revokeObjectURL(prev);
      this.mediaPreviewUrl.set(null);
    }
  }

  // =========================================================================
  // REAL CODE / CONFIG EDITOR (CREATE & SAVE TO DISK)
  // =========================================================================

  openCreateFileModal(): void {
    this.editorMode.set('create');
    this.editorPath.set('');
    this.editorFileName.set('');
    this.editorContent.set('');
    this.editorDirty.set(false);
    this.editorLoading.set(false);
    this.isEditorOpen.set(true);
  }

  openFileEditor(item: FinderItem): void {
    this.editorMode.set('edit');
    this.editorPath.set(item.path);
    this.editorFileName.set(item.name);
    this.editorContent.set('');
    this.editorDirty.set(false);
    this.editorLoading.set(true);
    this.isEditorOpen.set(true);

    this.storage.loadFileContent(item.path).subscribe({
      next: res => {
        this.editorLoading.set(false);
        this.editorContent.set(res?.content ?? '');
      },
      error: () => {
        this.editorLoading.set(false);
        this.toast.error(`Không thể đọc nội dung tệp "${item.name}".`);
      }
    });
  }

  onEditorContentChange(val: string): void {
    this.editorContent.set(val);
    this.editorDirty.set(true);
  }

  onEditorKeydown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      this.saveEditorFile();
    }
  }

  saveEditorFile(): void {
    if (this.editorSaving()) return;
    if (this.editorMode() === 'create') {
      const name = this.editorFileName().trim();
      if (!name) {
        this.toast.warning('Vui lòng nhập tên tệp (ví dụ: config.yml hoặc notes.md).');
        return;
      }
      this.editorSaving.set(true);
      this.storage.saveFile({
        parentPath: this.currentPath(),
        fileName: name,
        content: this.editorContent()
      }).subscribe({
        next: saved => {
          this.editorSaving.set(false);
          this.editorDirty.set(false);
          this.editorMode.set('edit');
          this.editorPath.set(saved.path);
          this.selectedItem.set(saved);
          this.toast.success(`Đã tạo và lưu tệp "${saved.name}".`);
        },
        error: err => {
          this.editorSaving.set(false);
          this.toast.error(err?.error?.message || 'Không thể tạo tệp mới.');
        }
      });
    } else {
      this.editorSaving.set(true);
      this.storage.saveFile({
        path: this.editorPath(),
        content: this.editorContent()
      }).subscribe({
        next: saved => {
          this.editorSaving.set(false);
          this.editorDirty.set(false);
          this.selectedItem.set(saved);
          this.toast.success(`Đã lưu thay đổi vào "${saved.name}".`);
        },
        error: err => {
          this.editorSaving.set(false);
          this.toast.error(err?.error?.message || 'Không thể lưu tệp.');
        }
      });
    }
  }

  closeEditor(): void {
    this.isEditorOpen.set(false);
  }

  // =========================================================================
  // REAL UPLOAD (BUTTON & DRAG-AND-DROP)
  // =========================================================================

  triggerUploadPicker(): void {
    this.fileUploadInput?.nativeElement.click();
  }

  onFileInputSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    this.uploadFiles(Array.from(input.files));
    input.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.activeWorkspace() === 'EXPLORER') {
      this.isDraggingOver.set(true);
    }
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver.set(false);
  }

  onDropFiles(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver.set(false);
    if (this.activeWorkspace() !== 'EXPLORER') return;
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.uploadFiles(Array.from(files));
    }
  }

  private uploadFiles(files: File[]): void {
    const targetDir = this.currentPath() || '/uploads';
    this.isUploading.set(true);
    const uploads = files.map(f =>
      this.storage.uploadFile(targetDir, f).pipe(catchError(() => of(null)))
    );
    forkJoin(uploads).subscribe(results => {
      this.isUploading.set(false);
      const okCount = results.filter(Boolean).length;
      if (okCount > 0) {
        this.toast.success(`Đã tải lên ${okCount}/${files.length} tệp vào "${targetDir}".`);
      } else {
        this.toast.error('Tải tệp lên thất bại. Kiểm tra kích thước hoặc quyền truy cập.');
      }
    });
  }

  // =========================================================================
  // REAL LIVE LOG CONSOLE (ZERO FAKE LOGS)
  // =========================================================================

  openServiceLiveConsole(svc: LiveServiceHealthItem): void {
    this.stopLiveTail();
    this.activeWorkspace.set('CONSOLE');
    this.consoleLogPath.set(svc.liveLogPath);
    this.consoleLogName.set(`${svc.key}.log`);
    this.logFilterLevel.set('ALL');
    this.logSearchText.set('');
    this.loadConsoleLog(svc.liveLogPath, false, true);
  }

  openLogFileInConsole(item: FinderItem): void {
    this.stopLiveTail();
    this.activeWorkspace.set('CONSOLE');
    this.consoleLogPath.set(item.path);
    this.consoleLogName.set(item.name);
    this.logFilterLevel.set('ALL');
    this.logSearchText.set('');
    this.loadConsoleLog(item.path, false, true);
  }

  onConsoleLogSelectorChange(path: string): void {
    this.stopLiveTail();
    this.consoleLogPath.set(path);
    const parts = path.split('/');
    this.consoleLogName.set(parts[parts.length - 1] || path);
    this.loadConsoleLog(path, false, true);
  }

  onConsoleTailLimitChange(limit: number): void {
    this.consoleTailLimit.set(Number(limit) || 400);
    this.loadConsoleLog(this.consoleLogPath(), false, true);
  }

  loadConsoleLog(path: string, silent = false, scrollBottom = false): void {
    if (!path) return;
    if (!silent) {
      this.consoleLoading.set(true);
      this.consoleError.set(null);
    }
    this.storage.tailLogFile(path, this.consoleTailLimit()).subscribe({
      next: res => {
        this.consoleLoading.set(false);
        this.consoleError.set(null);
        this.consoleRawContent.set(res?.content ?? '');
        this.consoleLineCount.set(res?.lineCount ?? 0);
        this.consoleSizeBytes.set(res?.sizeBytes ?? 0);
        this.consoleLastModified.set(res?.lastModified ?? '');
        if (scrollBottom || this.autoScrollConsole()) {
          setTimeout(() => this.scrollToBottom(), 40);
        }
      },
      error: () => {
        this.consoleLoading.set(false);
        if (!silent) {
          this.consoleRawContent.set('');
          this.consoleError.set(`Không tìm thấy tệp log "${path}" trên ổ đĩa (có thể service chưa ghi log).`);
        }
      }
    });
  }

  toggleLiveTail(): void {
    if (this.isLiveTailActive()) {
      this.stopLiveTail();
      this.toast.info('Đã tạm dừng Live Tail.');
    } else {
      this.isLiveTailActive.set(true);
      this.loadConsoleLog(this.consoleLogPath(), true, true);
      this.liveTailInterval = setInterval(() => {
        if (this.activeWorkspace() === 'CONSOLE' && this.consoleLogPath()) {
          this.loadConsoleLog(this.consoleLogPath(), true, this.autoScrollConsole());
        }
      }, 2500);
      this.toast.success('Đã bật Live Tail thật từ đĩa (cập nhật mỗi 2.5 giây).');
    }
  }

  private stopLiveTail(): void {
    this.isLiveTailActive.set(false);
    if (this.liveTailInterval) {
      clearInterval(this.liveTailInterval);
      this.liveTailInterval = null;
    }
  }

  truncateCurrentConsoleLog(): void {
    const path = this.consoleLogPath();
    if (!path) return;
    if (!confirm(`Làm sạch toàn bộ nội dung tệp log "${path}"? Hành động này không thể hoàn tác.`)) return;
    this.storage.truncateFile(path).subscribe({
      next: () => {
        this.toast.success(`Đã làm sạch tệp log "${path}".`);
        this.loadConsoleLog(path);
      },
      error: err => this.toast.error(err?.error?.message || 'Không thể làm sạch log.')
    });
  }

  truncateFileFromExplorer(item: FinderItem, event?: MouseEvent): void {
    if (event) event.stopPropagation();
    if (!confirm(`Làm sạch toàn bộ nội dung tệp "${item.name}" về 0 byte?`)) return;
    this.storage.truncateFile(item.path).subscribe({
      next: () => this.toast.success(`Đã làm sạch nội dung "${item.name}".`),
      error: err => this.toast.error(err?.error?.message || 'Không thể làm sạch tệp.')
    });
  }

  copyConsoleOutput(): void {
    const text = this.parsedConsoleEntries()
      .map(e => `${e.timestamp ? e.timestamp + ' ' : ''}[${e.level}] ${e.logger ? e.logger + ' : ' : ''}${e.message}`)
      .join('\n');
    navigator.clipboard.writeText(text || this.consoleRawContent());
    this.toast.success('Đã sao chép nội dung log vào clipboard.');
  }

  downloadCurrentConsoleLog(): void {
    const path = this.consoleLogPath();
    if (!path) return;
    this.storage.downloadRealFile({
      id: path,
      name: this.consoleLogName(),
      path,
      parentPath: '/logs',
      type: 'log',
      sizeBytes: this.consoleSizeBytes(),
      lastModified: this.consoleLastModified()
    });
  }

  private scrollToBottom(): void {
    if (this.logTerminalBox) {
      const el = this.logTerminalBox.nativeElement;
      el.scrollTop = el.scrollHeight;
    }
  }

  // =========================================================================
  // MICROSERVICES LIVE OPS & JOB SERVICE CONTROL
  // =========================================================================

  loadJobServiceStatus(): void {
    this.http.get<any>(`${environment.apiUrl}/jobs/system/status`).pipe(
      catchError(() => of(null))
    ).subscribe(res => {
      if (res) {
        this.jobServiceEnabled.set(Boolean(res.enabled));
        this.jobServiceState.set(res.state || (res.enabled ? 'RUNNING' : 'STOPPED'));
      }
    });
  }

  toggleJobServiceMaster(): void {
    if (this.isTogglingJobService()) return;
    const isCurrentlyOn = this.jobServiceEnabled() === true;
    const endpoint = isCurrentlyOn ? 'stop' : 'start';
    this.isTogglingJobService.set(true);
    this.http.post<any>(`${environment.apiUrl}/jobs/system/${endpoint}`, {}).subscribe({
      next: res => {
        this.isTogglingJobService.set(false);
        this.jobServiceEnabled.set(Boolean(res?.enabled));
        this.jobServiceState.set(res?.state || (res?.enabled ? 'RUNNING' : 'STOPPED'));
        this.toast.success(
          res?.enabled
            ? 'Đã BẬT Job Service thành công.'
            : 'Đã TẮT Job Service (0% CPU nền).'
        );
      },
      error: err => {
        this.isTogglingJobService.set(false);
        this.toast.error(err?.error?.message || 'Không thể điều khiển Job Service.');
      }
    });
  }

  controlService(svc: LiveServiceHealthItem, action: 'START' | 'STOP' | 'RESTART'): void {
    const key = `${svc.key}:${action}`;
    if (this.busyServiceAction()) return;
    if (action === 'STOP' && !confirm(`Dừng tiến trình "${svc.name}" (port ${svc.port})?`)) return;

    this.busyServiceAction.set(key);
    this.http.post<any>(`${environment.apiUrl}/jobs/system/fleet/${svc.key}/action`, { action }).subscribe({
      next: res => {
        this.busyServiceAction.set(null);
        this.toast.success(res?.message || `Đã gửi lệnh ${action} cho ${svc.key}.`);
        setTimeout(() => this.storage.loadServicesLiveHealth(), 1800);
        setTimeout(() => this.storage.loadServicesLiveHealth(), 5000);
      },
      error: err => {
        this.busyServiceAction.set(null);
        this.toast.error(err?.error?.message || `Không thể ${action} service ${svc.key}.`);
      }
    });
  }

  openExternalUrl(url: string): void {
    window.open(url, '_blank', 'noopener');
  }

  // =========================================================================
  // FILE OPERATIONS: MKDIR, RENAME, MOVE, COPY, ZIP, TEMP CLEANUP, DELETE
  // =========================================================================

  openNewFolderModal(): void {
    this.newFolderName.set('');
    this.isNewFolderModalOpen.set(true);
  }

  submitCreateFolder(): void {
    const name = this.newFolderName().trim();
    if (!name) return;
    this.storage.createFolder(name).subscribe({
      next: created => {
        this.isNewFolderModalOpen.set(false);
        this.selectedItem.set(created);
        this.toast.success(`Đã tạo thư mục "${name}".`);
      },
      error: err => this.toast.error(err?.error?.message || 'Lỗi khi tạo thư mục.')
    });
  }

  openRenameModal(item: FinderItem, event?: MouseEvent): void {
    if (event) event.stopPropagation();
    this.itemToRename.set(item);
    this.renameNewName.set(item.name);
    this.isRenameModalOpen.set(true);
  }

  submitRename(): void {
    const item = this.itemToRename();
    const newName = this.renameNewName().trim();
    if (!item || !newName) return;
    this.storage.renameItem(item, newName).subscribe({
      next: renamed => {
        this.isRenameModalOpen.set(false);
        this.selectedItem.set(renamed);
        this.toast.success(`Đã đổi tên thành "${newName}".`);
      },
      error: err => this.toast.error(err?.error?.message || 'Lỗi khi đổi tên.')
    });
  }

  openTransferModal(item: FinderItem, mode: 'move' | 'copy', event?: MouseEvent): void {
    if (event) event.stopPropagation();
    this.itemToTransfer.set(item);
    this.transferMode.set(mode);
    this.transferTargetDir.set(item.parentPath || '/');
    this.transferNewName.set(mode === 'copy' ? this.suggestCopyName(item.name) : item.name);
    this.isTransferModalOpen.set(true);
  }

  private suggestCopyName(name: string): string {
    const dot = name.lastIndexOf('.');
    if (dot > 0) return `${name.substring(0, dot)}_copy${name.substring(dot)}`;
    return `${name}_copy`;
  }

  submitTransfer(): void {
    const item = this.itemToTransfer();
    const targetDir = this.transferTargetDir().trim() || '/';
    const newName = this.transferNewName().trim() || undefined;
    if (!item) return;

    const req$ =
      this.transferMode() === 'move'
        ? this.storage.moveItem(item.path, targetDir, newName)
        : this.storage.copyItem(item.path, targetDir, newName);

    req$.subscribe({
      next: result => {
        this.isTransferModalOpen.set(false);
        this.selectedItem.set(result);
        this.toast.success(
          this.transferMode() === 'move'
            ? `Đã di chuyển "${item.name}" sang "${targetDir}".`
            : `Đã sao chép "${item.name}" sang "${targetDir}".`
        );
      },
      error: err => this.toast.error(err?.error?.message || 'Thao tác thất bại.')
    });
  }

  compressSelectedOrItem(singleItem?: FinderItem, event?: MouseEvent): void {
    if (event) event.stopPropagation();
    const paths = singleItem
      ? [singleItem.path]
      : Array.from(this.checkedPaths());

    if (paths.length === 0) {
      const sel = this.selectedItem();
      if (sel) paths.push(sel.path);
    }
    if (paths.length === 0) {
      this.toast.warning('Hãy chọn ít nhất 1 tệp hoặc thư mục để nén ZIP.');
      return;
    }

    const baseName = singleItem
      ? singleItem.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      : `bundle_${paths.length}_items`;
    const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const archiveName = `${baseName}_${ts}.zip`;

    this.isCompressing.set(true);
    this.storage.compressItems(paths, archiveName, '/backups').subscribe({
      next: zipItem => {
        this.isCompressing.set(false);
        this.checkedPaths.set(new Set());
        this.toast.success(`Đã nén thành công "${zipItem.name}" trong /backups (${this.formatBytes(zipItem.sizeBytes)}).`);
      },
      error: err => {
        this.isCompressing.set(false);
        this.toast.error(err?.error?.message || 'Nén ZIP thất bại.');
      }
    });
  }

  cleanupTempFolder(): void {
    if (this.isCleaningTemp()) return;
    if (!confirm('Dọn sạch toàn bộ tệp rác trong thư mục /temp?')) return;
    this.isCleaningTemp.set(true);
    this.storage.cleanupTempDir().subscribe({
      next: res => {
        this.isCleaningTemp.set(false);
        this.toast.success(
          `Đã dọn ${res?.deletedCount ?? 0} mục trong /temp (giải phóng ${this.formatBytes(res?.freedBytes ?? 0)}).`
        );
      },
      error: () => {
        this.isCleaningTemp.set(false);
        this.toast.error('Không thể dọn thư mục /temp.');
      }
    });
  }

  openNewChunkModal(): void {
    const current = this.currentPath();
    const match = current.match(/\/logs\/([a-zA-Z0-9_-]+)/);
    const services = this.servicesList();
    if (match && services.some(s => s.key === match[1])) {
      this.selectedChunkService.set(match[1]);
    }
    this.selectedChunkDate.set(new Date().toISOString().split('T')[0]);
    this.isNewChunkModalOpen.set(true);
  }

  submitCreateChunk(): void {
    const svc = this.selectedChunkService();
    const date = this.selectedChunkDate() || new Date().toISOString().split('T')[0];
    this.isNewChunkModalOpen.set(false);
    this.storage.rotateLogChunk(svc, date).subscribe({
      next: newLog => {
        this.toast.success(`Đã cắt phân đoạn log mới: "${newLog.name}".`);
        this.storage.navigateTo(`/logs/${svc}/${date}`);
        this.openLogFileInConsole(newLog);
      },
      error: () => this.toast.error('Không thể khởi tạo log chunk mới.')
    });
  }

  openDeleteModal(item: FinderItem, event?: MouseEvent): void {
    if (event) event.stopPropagation();
    this.itemToDelete.set(item);
    this.isDeleteModalOpen.set(true);
  }

  submitDelete(): void {
    const item = this.itemToDelete();
    if (!item) return;
    this.storage.deleteItem(item).subscribe({
      next: () => {
        this.isDeleteModalOpen.set(false);
        this.checkedPaths.update(s => {
          const next = new Set(s);
          next.delete(item.path);
          return next;
        });
        this.toast.success(`Đã xóa "${item.name}".`);
      },
      error: err => this.toast.error(err?.error?.error || 'Không thể xóa mục này.')
    });
  }

  downloadItem(item: FinderItem, event?: MouseEvent): void {
    if (event) event.stopPropagation();
    if (item.type === 'folder') {
      this.compressSelectedOrItem(item);
      return;
    }
    this.storage.downloadRealFile(item);
    this.toast.info(`Đang tải xuống: ${item.name}`);
  }

  copyPath(path: string, event?: MouseEvent): void {
    if (event) event.stopPropagation();
    navigator.clipboard.writeText(path);
    this.toast.success(`Đã sao chép đường dẫn: ${path}`);
  }

  // =========================================================================
  // FORMATTERS & ICON HELPERS
  // =========================================================================

  formatBytes(bytes?: number): string {
    if (!bytes || bytes <= 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(i >= 3 ? 1 : 2)) + ' ' + sizes[i];
  }

  formatDate(isoString?: string): string {
    if (!isoString) return '--';
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getItemIcon(item: FinderItem): string {
    if (item.type === 'folder') {
      if (item.path === '/logs' || item.parentPath === '/logs') return 'fa-folder-open text-cyan';
      if (item.path === '/uploads') return 'fa-cloud-arrow-up text-primary';
      if (item.path === '/backups') return 'fa-box-archive text-warning';
      if (item.path === '/configs') return 'fa-sliders text-emerald';
      if (item.path === '/temp') return 'fa-broom text-danger';
      return 'fa-folder text-amber';
    }
    if (item.type === 'log') return 'fa-file-lines text-cyan';
    if (item.type === 'image') return 'fa-file-image text-emerald';
    if (item.type === 'video') return 'fa-file-video text-purple';
    if (item.type === 'json') return 'fa-file-code text-warning';
    if (item.type === 'config') return 'fa-file-code text-indigo';
    if (item.type === 'archive') return 'fa-file-zipper text-danger';
    if (item.extension === 'pdf') return 'fa-file-pdf text-danger';
    return 'fa-file text-slate';
  }

  getItemBadge(item: FinderItem): string {
    if (item.type === 'folder') return 'FOLDER';
    if (item.type === 'log') return 'LOG';
    if (item.type === 'image') return 'IMAGE';
    if (item.type === 'video') return 'VIDEO';
    if (item.type === 'json') return 'JSON';
    if (item.type === 'config') return 'CONFIG';
    if (item.type === 'archive') return 'ARCHIVE';
    return (item.extension || 'FILE').toUpperCase();
  }

  getHeapPercent(svc: LiveServiceHealthItem): number {
    if (!svc.maxHeapMb || svc.maxHeapMb <= 0) return 0;
    return Math.min(100, Math.round((svc.usedHeapMb * 100) / svc.maxHeapMb));
  }
}
