import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FinderItem, FinderSystemStats, LogEntry, ServicesHealthOverview } from './finder.models';

@Injectable({
  providedIn: 'root'
})
export class FinderStorageService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiUrl + '/finder';

  private itemsStore = signal<FinderItem[]>([]);
  searchResults = signal<FinderItem[] | null>(null);
  isSearching = signal<boolean>(false);
  isLoadingDir = signal<boolean>(false);

  currentPath = signal<string>('/logs');
  history = signal<string[]>(['/logs']);
  historyIndex = signal<number>(0);

  searchQuery = signal<string>('');
  searchIncludeContent = signal<boolean>(false);

  selectedItem = signal<FinderItem | null>(null);
  viewMode = signal<'grid' | 'list'>('list');
  sortBy = signal<'name' | 'date' | 'size' | 'type'>('date');
  sortAsc = signal<boolean>(false);

  systemStats = signal<FinderSystemStats>({
    totalFiles: 0,
    totalFolders: 0,
    totalLogs: 0,
    totalImages: 0,
    totalBytes: 0,
    diskUsagePercent: 0
  });

  servicesHealth = signal<ServicesHealthOverview | null>(null);
  isLoadingHealth = signal<boolean>(false);

  constructor() {
    this.refreshCurrentPathFromSystem();
    this.loadRealSystemStats();
    this.loadServicesLiveHealth();
  }

  loadRealSystemStats(): void {
    this.http.get<FinderSystemStats>(`${this.apiBaseUrl}/system-stats`).pipe(
      catchError(() => of(null))
    ).subscribe(stats => {
      if (stats) this.systemStats.set(stats);
    });
  }

  loadServicesLiveHealth(): void {
    this.isLoadingHealth.set(true);
    this.http.get<ServicesHealthOverview>(`${this.apiBaseUrl}/services-health`).pipe(
      catchError(() => of(null))
    ).subscribe(health => {
      this.isLoadingHealth.set(false);
      if (health) this.servicesHealth.set(health);
    });
  }

  refreshCurrentPathFromSystem(targetPath?: string): void {
    const path = targetPath || this.currentPath();
    this.isLoadingDir.set(true);
    this.http.get<FinderItem[]>(`${this.apiBaseUrl}/items?path=${encodeURIComponent(path)}`).pipe(
      catchError(() => of([]))
    ).subscribe(realItems => {
      this.isLoadingDir.set(false);
      this.itemsStore.update(existing => {
        const filtered = existing.filter(item => item.parentPath !== path);
        return [...filtered, ...(realItems || [])];
      });
    });
  }

  runServerSearch(query: string, includeContent = false): void {
    const q = query.trim();
    this.searchQuery.set(query);
    if (!q) {
      this.searchResults.set(null);
      return;
    }
    this.isSearching.set(true);
    this.http.get<FinderItem[]>(
      `${this.apiBaseUrl}/search?q=${encodeURIComponent(q)}&path=/&includeContent=${includeContent}`
    ).pipe(
      catchError(() => of([]))
    ).subscribe(results => {
      this.isSearching.set(false);
      this.searchResults.set(results || []);
    });
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.searchResults.set(null);
  }

  currentDirectoryItems = computed(() => {
    const serverRes = this.searchResults();
    const path = this.currentPath();
    const items = serverRes !== null
      ? [...serverRes]
      : this.itemsStore().filter(item => item.parentPath === path);

    const sort = this.sortBy();
    const asc = this.sortAsc();

    return items.sort((a, b) => {
      if (a.type === 'folder' && b.type !== 'folder') return -1;
      if (a.type !== 'folder' && b.type === 'folder') return 1;

      let cmp = 0;
      if (sort === 'name') {
        cmp = a.name.localeCompare(b.name, undefined, { numeric: true });
      } else if (sort === 'date') {
        cmp = new Date(a.lastModified).getTime() - new Date(b.lastModified).getTime();
      } else if (sort === 'size') {
        cmp = (a.sizeBytes || 0) - (b.sizeBytes || 0);
      } else if (sort === 'type') {
        cmp = a.type.localeCompare(b.type);
      }
      return asc ? cmp : -cmp;
    });
  });

  breadcrumbs = computed(() => {
    const path = this.currentPath();
    if (path === '/' || !path) return [{ name: 'Root', path: '/' }];
    const segments = path.split('/').filter(Boolean);
    const crumbs = [{ name: 'Root', path: '/' }];
    let accum = '';
    for (const seg of segments) {
      accum += '/' + seg;
      crumbs.push({ name: seg, path: accum });
    }
    return crumbs;
  });

  navigateTo(path: string): void {
    this.clearSearch();
    if (this.currentPath() === path) {
      this.refreshCurrentPathFromSystem(path);
      return;
    }
    this.currentPath.set(path);
    this.selectedItem.set(null);
    const hist = this.history().slice(0, this.historyIndex() + 1);
    hist.push(path);
    this.history.set(hist);
    this.historyIndex.set(hist.length - 1);
    this.refreshCurrentPathFromSystem(path);
  }

  navigateBack(): void {
    if (this.historyIndex() > 0) {
      const idx = this.historyIndex() - 1;
      this.historyIndex.set(idx);
      const p = this.history()[idx];
      this.currentPath.set(p);
      this.selectedItem.set(null);
      this.clearSearch();
      this.refreshCurrentPathFromSystem(p);
    }
  }

  navigateForward(): void {
    if (this.historyIndex() < this.history().length - 1) {
      const idx = this.historyIndex() + 1;
      this.historyIndex.set(idx);
      const p = this.history()[idx];
      this.currentPath.set(p);
      this.selectedItem.set(null);
      this.clearSearch();
      this.refreshCurrentPathFromSystem(p);
    }
  }

  navigateUp(): void {
    const path = this.currentPath();
    if (path === '/' || !path) return;
    const segments = path.split('/').filter(Boolean);
    segments.pop();
    this.navigateTo(segments.length === 0 ? '/' : '/' + segments.join('/'));
  }

  // Real API Operations
  loadFileContent(path: string): Observable<any> {
    return this.http.get<any>(`${this.apiBaseUrl}/file-content?path=${encodeURIComponent(path)}`);
  }

  tailLogFile(path: string, lines = 400): Observable<any> {
    return this.http.get<any>(`${this.apiBaseUrl}/tail?path=${encodeURIComponent(path)}&lines=${lines}`);
  }

  fetchRawBlob(path: string): Observable<Blob> {
    return this.http.get(`${this.apiBaseUrl}/raw?path=${encodeURIComponent(path)}`, { responseType: 'blob' });
  }

  downloadRealFile(item: FinderItem): void {
    this.http.get(`${this.apiBaseUrl}/download?path=${encodeURIComponent(item.path)}`, { responseType: 'blob' }).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = item.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    });
  }

  createFolder(name: string): Observable<FinderItem> {
    const parent = this.currentPath();
    return this.http.post<FinderItem>(`${this.apiBaseUrl}/mkdir`, { parentPath: parent, name: name.trim() }).pipe(
      tap(() => {
        this.refreshCurrentPathFromSystem(parent);
        this.loadRealSystemStats();
      })
    );
  }

  saveFile(payload: { path?: string; parentPath?: string; fileName?: string; content: string }): Observable<FinderItem> {
    return this.http.post<FinderItem>(`${this.apiBaseUrl}/save-file`, payload).pipe(
      tap(() => {
        this.refreshCurrentPathFromSystem(this.currentPath());
        this.loadRealSystemStats();
      })
    );
  }

  uploadFile(targetDir: string, file: File): Observable<FinderItem> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<FinderItem>(`${this.apiBaseUrl}/upload?targetDir=${encodeURIComponent(targetDir)}`, formData).pipe(
      tap(() => {
        this.refreshCurrentPathFromSystem(targetDir);
        this.loadRealSystemStats();
      })
    );
  }

  rotateLogChunk(serviceKey: string, dateStr: string): Observable<FinderItem> {
    return this.http.post<FinderItem>(`${this.apiBaseUrl}/rotate-log`, { serviceKey, date: dateStr }).pipe(
      tap(() => {
        this.refreshCurrentPathFromSystem(this.currentPath());
        this.loadRealSystemStats();
      })
    );
  }

  truncateFile(path: string): Observable<any> {
    return this.http.post<any>(`${this.apiBaseUrl}/truncate`, { path }).pipe(
      tap(() => {
        this.refreshCurrentPathFromSystem(this.currentPath());
        this.loadRealSystemStats();
      })
    );
  }

  deleteItem(item: FinderItem): Observable<any> {
    return this.http.delete(`${this.apiBaseUrl}/delete?path=${encodeURIComponent(item.path)}`).pipe(
      tap(() => {
        this.itemsStore.update(items => items.filter(i => i.path !== item.path && !i.path.startsWith(item.path + '/')));
        if (this.selectedItem()?.path === item.path) this.selectedItem.set(null);
        this.loadRealSystemStats();
      })
    );
  }

  renameItem(item: FinderItem, newName: string): Observable<FinderItem> {
    return this.http.put<FinderItem>(`${this.apiBaseUrl}/rename`, { path: item.path, newName: newName.trim() }).pipe(
      tap(() => this.refreshCurrentPathFromSystem(this.currentPath()))
    );
  }

  moveItem(sourcePath: string, targetDir: string, newName?: string): Observable<FinderItem> {
    return this.http.post<FinderItem>(`${this.apiBaseUrl}/move`, { sourcePath, targetDir, newName }).pipe(
      tap(() => {
        this.refreshCurrentPathFromSystem(this.currentPath());
        this.loadRealSystemStats();
      })
    );
  }

  copyItem(sourcePath: string, targetDir: string, newName?: string): Observable<FinderItem> {
    return this.http.post<FinderItem>(`${this.apiBaseUrl}/copy`, { sourcePath, targetDir, newName }).pipe(
      tap(() => {
        this.refreshCurrentPathFromSystem(this.currentPath());
        this.loadRealSystemStats();
      })
    );
  }

  compressItems(paths: string[], archiveName?: string, targetDir = '/backups'): Observable<FinderItem> {
    return this.http.post<FinderItem>(`${this.apiBaseUrl}/compress`, { paths, archiveName, targetDir }).pipe(
      tap(() => {
        this.refreshCurrentPathFromSystem(this.currentPath());
        this.loadRealSystemStats();
      })
    );
  }

  cleanupTempDir(): Observable<any> {
    return this.http.post<any>(`${this.apiBaseUrl}/cleanup-temp`, {}).pipe(
      tap(() => {
        this.refreshCurrentPathFromSystem(this.currentPath());
        this.loadRealSystemStats();
      })
    );
  }

  /**
   * Smart log parser supporting BOTH Spring Boot default format:
   *   13:34:58.464 [http-nio-8085-exec-4] INFO  c.e.j.s.JobResourceGovernorService - message
   *   2026-12-13T13:29:13.838+07:00  INFO 11771 --- [payment-service] [main] c.s.p.App : message
   * AND Finder rotated format:
   *   2026-12-13 13:34:58.464 [INFO ] [main] com.smartstay.App : message
   */
  parseLogEntries(content: string): LogEntry[] {
    if (!content) return [];
    const lines = content.split('\n');
    const entries: LogEntry[] = [];

    lines.forEach((raw, idx) => {
      if (!raw) return;
      // 1. Finder rotated format
      const m1 = raw.match(/^(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}(?:\.\d+)?)\s+\[([A-Z]+)\s*\]\s+(\[[^\]]+\])?\s*([^\s:]+)\s*:\s*(.*)$/);
      if (m1) {
        entries.push({
          id: `l_${idx}`, lineNumber: idx + 1, timestamp: m1[1],
          level: this.normalizeLevel(m1[2]), thread: m1[3] || '[main]', logger: m1[4] || '', message: m1[5] || ''
        });
        return;
      }
      // 2. Spring Boot pattern "%d{HH:mm:ss.SSS} [%thread] %-5level %logger{36} - %msg"
      const m2 = raw.match(/^(\d{2}:\d{2}:\d{2}\.\d{3})\s+(\[[^\]]+\])\s+(INFO|WARN|ERROR|DEBUG|TRACE)\s+([^\s]+)\s+-\s+(.*)$/);
      if (m2) {
        entries.push({
          id: `l_${idx}`, lineNumber: idx + 1, timestamp: m2[1],
          level: this.normalizeLevel(m2[3]), thread: m2[2], logger: m2[4], message: m2[5]
        });
        return;
      }
      // 3. Spring Boot ISO default "2026-12-13T13:29:13.838+07:00  INFO 11771 --- [svc] [thread] logger : msg"
      const m3 = raw.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d+[^\s]*)\s+(INFO|WARN|ERROR|DEBUG|TRACE)\s+\d+\s+---\s+(?:\[[^\]]+\]\s+)?(\[[^\]]+\])\s+([^\s:]+)\s*:\s*(.*)$/);
      if (m3) {
        entries.push({
          id: `l_${idx}`, lineNumber: idx + 1, timestamp: m3[1].replace('T', ' ').substring(0, 23),
          level: this.normalizeLevel(m3[2]), thread: m3[3], logger: m3[4], message: m3[5]
        });
        return;
      }
      // Fallback: detect ERROR/WARN keywords for color coding
      const upper = raw.toUpperCase();
      const guessed: LogEntry['level'] =
        (upper.includes('ERROR') || upper.includes('EXCEPTION') || upper.includes('BUILD FAILURE')) ? 'ERROR' :
        upper.includes('WARN') ? 'WARN' :
        upper.includes('DEBUG') ? 'DEBUG' : 'INFO';
      entries.push({
        id: `l_${idx}`, lineNumber: idx + 1, timestamp: '', level: guessed, thread: '', logger: '', message: raw
      });
    });

    return entries;
  }

  private normalizeLevel(lvl: string): LogEntry['level'] {
    const u = (lvl || 'INFO').trim().toUpperCase();
    if (u === 'ERROR' || u === 'WARN' || u === 'DEBUG' || u === 'TRACE') return u;
    return 'INFO';
  }
}
