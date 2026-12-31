import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface ClientSecurityConfig {
  antiDebugEnabled: boolean;
  blockShortcuts?: boolean;
  disableConsole?: boolean;
  freezeDebugger?: boolean;
  debuggerIntervalMs?: number;
}

@Injectable({
  providedIn: 'root'
})
export class AntiDebugService {
  private http = inject(HttpClient);
  private debugInterval: any = null;

  /**
   * Initializes anti-debug & protection based on backend configuration.
   */
  init(): Promise<void> {
    return new Promise((resolve) => {
      this.http.get<ClientSecurityConfig>(environment.apiUrl + '/system/client-config')
        .subscribe({
          next: (config) => {
            if (config && config.antiDebugEnabled) {
              this.applyProtection(config);
            }
            resolve();
          },
          error: () => {
            // Fail safely: if config cannot be retrieved, do not break the application.
            resolve();
          }
        });
    });
  }

  private applyProtection(config: ClientSecurityConfig): void {
    // 1. Chặn các phím tắt mở DevTools và click chuột phải
    if (config.blockShortcuts) {
      window.addEventListener('keydown', (e: KeyboardEvent) => {
        const isF12 = e.key === 'F12' || e.keyCode === 123;
        const isCtrlShiftI = (e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c', 'k'].includes(e.key.toLowerCase());
        const isCtrlU = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'u';
        const isCtrlS = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's';

        if (isF12 || isCtrlShiftI || isCtrlU || isCtrlS) {
          e.preventDefault();
          e.stopPropagation();
          return false;
        }
        return true;
      }, true);

      window.addEventListener('contextmenu', (e: MouseEvent) => {
        e.preventDefault();
        return false;
      }, true);
    }

    // 2. Vô hiệu hóa console trên browser
    if (config.disableConsole) {
      try {
        const noop = () => {};
        const methods = ['log', 'debug', 'info', 'warn', 'error', 'table', 'trace', 'dir', 'dirxml', 'group', 'groupEnd', 'time', 'timeEnd', 'profile', 'profileEnd', 'count'];
        methods.forEach((m) => {
          (console as any)[m] = noop;
        });
      } catch (e) {}
    }

    // 3. Vòng lặp đóng băng Debugger (Debugger Freeze Bomb)
    if (config.freezeDebugger) {
      const intervalMs = config.debuggerIntervalMs || 200;
      
      const debugCheck = () => {
        function check(i: number) {
          if (('' + i / i).length !== 1 || i % 20 === 0) {
            (function () {}['constructor']('debugger')());
          } else {
            (function () {}['constructor']('debugger')());
          }
          check(++i);
        }
        try {
          check(0);
        } catch (err) {}
      };

      this.debugInterval = setInterval(() => {
        try {
          (function () {
            return false;
          }['constructor']('debugger')['call']());
        } catch (err) {}
      }, intervalMs);

      // Kích hoạt thêm một worker thread ảo nhẹ
      try {
        setInterval(debugCheck, 1500);
      } catch (e) {}
    }
  }
}
