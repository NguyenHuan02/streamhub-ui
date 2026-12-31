import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Subscription, interval } from 'rxjs';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-service-unavailable',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="maint-viewport d-flex align-items-center justify-content-center min-vh-100 p-3 p-md-4">
      <div class="maint-card text-center p-4 p-sm-5 rounded-5 shadow-2xl position-relative">
        
        <!-- Subtle Glow Halo Behind Icon -->
        <div class="maint-halo"></div>

        <!-- Floating Minimal Hero Icon -->
        <div class="maint-icon-box mb-4 mx-auto">
          <div class="maint-icon-inner">
            <i class="fas fa-server"></i>
          </div>
          <span class="maint-status-beacon" [ngClass]="isOnline() ? 'beacon-online' : isChecking() ? 'beacon-checking' : 'beacon-offline'"></span>
        </div>

        <!-- 503 Pill Tag -->
        <div class="d-inline-flex align-items-center gap-2 px-3 py-1-5 rounded-pill mb-3 maint-pill">
          <span class="pulse-dot"></span>
          <span class="fw-bold tracking-wider micro-text text-uppercase text-indigo">Mã lỗi 503 · Dịch vụ gián đoạn</span>
        </div>

        <!-- Title & Subtitle -->
        <h2 class="maint-title fw-black text-slate-900 mb-2-5">
          Máy chủ đang tạm dừng kết nối
        </h2>
        <p class="maint-desc text-slate-500 mb-4 mx-auto">
          Không thể thiết lập kết nối đến hệ thống máy chủ dịch vụ. Hệ thống đang tự động kiểm tra và kết nối lại sau ít giây.
        </p>

        <!-- Live Status Bar -->
        <div class="maint-status-bar mb-4 p-3 rounded-4 d-flex flex-wrap align-items-center justify-content-between gap-2 text-start">
          <div class="d-flex align-items-center gap-2-5">
            <div class="status-indicator-wrap">
              <i class="fas" [ngClass]="isOnline() ? 'fa-circle-check text-emerald' : isChecking() ? 'fa-arrows-rotate fa-spin text-amber' : 'fa-triangle-exclamation text-rose'"></i>
            </div>
            <div>
              <div class="fw-bold text-slate-800 small mb-0-5">
                {{ isOnline() ? 'Đã kết nối máy chủ thành công!' : isChecking() ? 'Đang gửi tín hiệu kiểm tra...' : 'Máy chủ dịch vụ chưa phản hồi' }}
              </div>
              <div class="text-slate-400 micro-text">
                {{ isOnline() ? 'Đang tự động chuyển bạn về trang chủ...' : 'Tự động kiểm tra lại sau ' + retryCountdown() + ' giây' }}
              </div>
            </div>
          </div>

          <!-- Mini Countdown Bar -->
          <div class="maint-progress-wrap d-none d-sm-block">
            <div class="maint-progress-bar">
              <div class="maint-progress-fill" [style.width.%]="(retryCountdown() / 10) * 100"></div>
            </div>
          </div>
        </div>

        <!-- Actions -->
        <div class="d-flex flex-wrap align-items-center justify-content-center gap-2-5 mb-3-5">
          <button 
            type="button" 
            class="btn-maint-primary shadow-sm"
            [disabled]="isChecking()"
            (click)="checkGatewayHealth()"
          >
            <i class="fas" [ngClass]="isChecking() ? 'fa-spinner fa-spin me-2' : 'fa-rotate-right me-2'"></i>
            <span>{{ isChecking() ? 'Đang kiểm tra...' : 'Thử kết nối lại' }}</span>
          </button>

          <button 
            type="button" 
            class="btn-maint-secondary"
            (click)="refreshHome()"
          >
            <i class="fas fa-house me-2 text-indigo"></i>
            <span>Về trang chủ</span>
          </button>
        </div>

        <!-- Minimal Footer -->
        <div class="pt-3 border-top border-slate-100 text-slate-400 micro-text d-flex align-items-center justify-content-between">
          <span>SmartStay Platform · Zero-Trust Security Gateway</span>
          <span class="text-slate-400 font-medium">Bảo mật thông tin hệ thống</span>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .maint-viewport {
      background: #f8fafc;
      background-image: 
        radial-gradient(at 100% 0%, rgba(99, 102, 241, 0.08) 0px, transparent 50%),
        radial-gradient(at 0% 100%, rgba(59, 130, 246, 0.08) 0px, transparent 50%);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      min-height: 100vh;
    }

    .maint-card {
      background: #ffffff;
      border: 1px solid rgba(226, 232, 240, 0.8);
      max-width: 580px;
      width: 100%;
      border-radius: 28px !important;
      box-shadow: 0 20px 50px -12px rgba(15, 23, 42, 0.08), 0 0 0 1px rgba(15, 23, 42, 0.02);
    }

    .maint-halo {
      position: absolute;
      width: 180px;
      height: 180px;
      background: radial-gradient(circle, rgba(99, 102, 241, 0.15) 0%, rgba(99, 102, 241, 0) 70%);
      top: 40px;
      left: 50%;
      transform: translateX(-50%);
      border-radius: 50%;
      filter: blur(20px);
      pointer-events: none;
    }

    .maint-icon-box {
      width: 76px;
      height: 76px;
      border-radius: 24px;
      background: linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%);
      border: 1.5px solid #c7d2fe;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      box-shadow: 0 8px 20px rgba(99, 102, 241, 0.15);
    }

    .maint-icon-inner {
      font-size: 2rem;
      color: #4f46e5;
    }

    .maint-status-beacon {
      position: absolute;
      top: -3px;
      right: -3px;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      border: 3px solid #ffffff;
    }

    .beacon-offline {
      background: #f43f5e;
      box-shadow: 0 0 10px #f43f5e;
    }

    .beacon-checking {
      background: #f59e0b;
      box-shadow: 0 0 10px #f59e0b;
    }

    .beacon-online {
      background: #10b981;
      box-shadow: 0 0 10px #10b981;
    }

    .maint-pill {
      background: #eef2ff;
      border: 1px solid #e0e7ff;
    }

    .pulse-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #4f46e5;
      animation: pulse 1.8s infinite;
    }

    @keyframes pulse {
      0% { transform: scale(0.9); opacity: 0.7; }
      50% { transform: scale(1.3); opacity: 1; }
      100% { transform: scale(0.9); opacity: 0.7; }
    }

    .maint-title {
      font-size: 1.45rem;
      letter-spacing: -0.02em;
    }

    .maint-desc {
      font-size: 0.92rem;
      line-height: 1.6;
      max-width: 460px;
    }

    .maint-status-bar {
      background: #f8fafc;
      border: 1.5px solid #e2e8f0;
    }

    .status-indicator-wrap {
      width: 32px;
      height: 32px;
      border-radius: 10px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
      flex-shrink: 0;
    }

    .text-emerald { color: #10b981 !important; }
    .text-amber { color: #f59e0b !important; }
    .text-rose { color: #f43f5e !important; }
    .text-indigo { color: #4f46e5 !important; }

    .maint-progress-wrap {
      width: 80px;
    }

    .maint-progress-bar {
      height: 6px;
      background: #e2e8f0;
      border-radius: 10px;
      overflow: hidden;
    }

    .maint-progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #4f46e5, #3b82f6);
      transition: width 1s linear;
    }

    .btn-maint-primary {
      background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%);
      color: #ffffff;
      border: none;
      border-radius: 24px;
      padding: 10px 22px;
      font-size: 0.88rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .btn-maint-primary:hover:not(:disabled) {
      transform: translateY(-1px);
      box-shadow: 0 6px 16px rgba(79, 70, 229, 0.3) !important;
    }

    .btn-maint-secondary {
      background: #ffffff;
      color: #334155;
      border: 1.5px solid #cbd5e1;
      border-radius: 24px;
      padding: 9px 20px;
      font-size: 0.88rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .btn-maint-secondary:hover {
      background: #f8fafc;
      border-color: #94a3b8;
      color: #0f172a;
      transform: translateY(-1px);
    }

    .micro-text {
      font-size: 0.76rem;
    }
  `]
})
export class ServiceUnavailableComponent implements OnInit, OnDestroy {
  private readonly http = inject(HttpClient);

  readonly isChecking = signal<boolean>(false);
  readonly isOnline = signal<boolean>(false);
  readonly retryCountdown = signal<number>(10);

  private timerSub?: Subscription;

  ngOnInit(): void {
    this.startCountdown();
  }

  ngOnDestroy(): void {
    this.timerSub?.unsubscribe();
  }

  startCountdown(): void {
    this.timerSub = interval(1000).subscribe(() => {
      const current = this.retryCountdown();
      if (current <= 1) {
        this.retryCountdown.set(10);
        this.checkGatewayHealth();
      } else {
        this.retryCountdown.set(current - 1);
      }
    });
  }

  checkGatewayHealth(): void {
    this.isChecking.set(true);
    this.http.get(environment.apiUrl + '/system/client-config', { observe: 'response', responseType: 'text' })
      .subscribe({
        next: () => {
          this.isChecking.set(false);
          this.isOnline.set(true);
          setTimeout(() => {
            const returnUrl = localStorage.getItem('last_unreachable_url') || '/';
            localStorage.removeItem('last_unreachable_url');
            window.location.href = returnUrl;
          }, 1000);
        },
        error: (err) => {
          this.isChecking.set(false);
          if (err && err.status && err.status !== 0 && err.status !== 503 && err.status !== 502 && err.status !== 504) {
            this.isOnline.set(true);
            setTimeout(() => {
              const returnUrl = localStorage.getItem('last_unreachable_url') || '/';
              localStorage.removeItem('last_unreachable_url');
              window.location.href = returnUrl;
            }, 1000);
          } else {
            this.isOnline.set(false);
          }
        }
      });
  }

  refreshHome(): void {
    window.location.href = '/';
  }
}
