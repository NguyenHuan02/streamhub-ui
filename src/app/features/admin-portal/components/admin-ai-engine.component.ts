import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../core/services/toast.service';

export interface AiEngineStatusDTO {
  aiEnabled: boolean;
  activeProvider: 'OLLAMA' | 'GEMINI' | string;
  ollamaUrl: string;
  ollamaModel: string;
  ollamaKeepAlive: string;
  ollamaReachable: boolean;
  ollamaBinaryAvailable: boolean;
  ollamaInstalledModels: string[];
  ollamaRunningModels: string[];
  geminiModel: string;
  geminiApiKeyConfigured: boolean;
  geminiApiKeyMasked: string;
  geminiKeyFromEnv: boolean;
  geminiAvailableModels?: string[];
  temperature: number;
  maxTokens: number;
  fallbackEnabled: boolean;
  effectiveStatus: 'READY' | 'OLLAMA_OFFLINE' | 'NEEDS_API_KEY' | 'DISABLED' | string;
  statusMessage: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface AiEngineTestResultDTO {
  success: boolean;
  provider: string;
  model: string;
  latencyMs: number;
  reply?: string;
  error?: string;
}

@Component({
  selector: 'app-admin-ai-engine',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styleUrl: '../admin-portal.css',
  styles: [`
    :host {
      --sys-accent: #4f46e5;
      --sys-accent-soft: rgba(79, 70, 229, 0.12);
      --sys-bg-card: rgba(15, 23, 42, 0.72);
      --sys-bg-subtle: rgba(255, 255, 255, 0.03);
      --sys-border: rgba(148, 163, 184, 0.16);
      --sys-border-strong: rgba(148, 163, 184, 0.28);
      --sys-text: #f8fafc;
      --sys-muted: #94a3b8;
      --sys-input-bg: #0b1120;
    }

    :host-context(.light-mode), :host-context(body.theme-light) {
      --sys-accent: #4f46e5;
      --sys-accent-soft: rgba(79, 70, 229, 0.08);
      --sys-bg-card: #ffffff;
      --sys-bg-subtle: #f8fafc;
      --sys-border: #e2e8f0;
      --sys-border-strong: #cbd5e1;
      --sys-text: #0f172a;
      --sys-muted: #64748b;
      --sys-input-bg: #ffffff;
    }

    .sys-card {
      background: var(--sys-bg-card);
      border: 1px solid var(--sys-border);
      border-radius: 14px;
      padding: 1.25rem 1.4rem;
      color: var(--sys-text);
    }

    .sys-kpi-strip {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 18px;
    }
    .sys-kpi {
      background: var(--sys-bg-card);
      border: 1px solid var(--sys-border);
      border-radius: 12px;
      padding: 14px 16px;
    }
    .sys-kpi-label {
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--sys-muted);
      margin-bottom: 6px;
    }
    .sys-kpi-val {
      font-size: 1.08rem;
      font-weight: 700;
      color: var(--sys-text);
      line-height: 1.3;
    }
    .sys-kpi-sub {
      font-size: 0.74rem;
      color: var(--sys-muted);
      margin-top: 3px;
    }

    .sys-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      padding-bottom: 16px;
      margin-bottom: 18px;
      border-bottom: 1px solid var(--sys-border);
    }
    .sys-title {
      font-size: 1.05rem;
      font-weight: 700;
      color: var(--sys-text);
      margin: 0;
    }
    .sys-desc {
      font-size: 0.8rem;
      color: var(--sys-muted);
      margin-top: 3px;
    }

    .sys-btn-primary {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 16px;
      border-radius: 9px;
      border: 1px solid var(--sys-accent);
      background: var(--sys-accent);
      color: #ffffff;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      transition: opacity 0.15s;
    }
    .sys-btn-primary:hover:not(:disabled) { opacity: 0.92; }
    .sys-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

    .sys-btn-neutral {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 14px;
      border-radius: 9px;
      border: 1px solid var(--sys-border-strong);
      background: var(--sys-bg-subtle);
      color: var(--sys-text);
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      transition: border-color 0.15s, background 0.15s;
    }
    .sys-btn-neutral:hover:not(:disabled) { border-color: var(--sys-accent); }
    .sys-btn-neutral:disabled { opacity: 0.45; cursor: not-allowed; }
    .sys-btn-sm { padding: 5px 11px; font-size: 0.75rem; }

    .sys-status-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 11px 14px;
      border-radius: 10px;
      background: var(--sys-bg-subtle);
      border: 1px solid var(--sys-border);
      font-size: 0.82rem;
      margin-bottom: 18px;
    }

    .sys-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      display: inline-block;
      flex-shrink: 0;
      background: #94a3b8;
    }
    .sys-dot.on { background: #10b981; }
    .sys-dot.warn { background: #f59e0b; }

    .sys-provider-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
      margin-bottom: 18px;
    }
    .sys-provider-card {
      background: var(--sys-bg-subtle);
      border: 1.5px solid var(--sys-border);
      border-radius: 14px;
      padding: 18px;
      cursor: pointer;
      transition: border-color 0.18s, box-shadow 0.18s;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .sys-provider-card:hover { border-color: var(--sys-border-strong); }
    .sys-provider-card.selected {
      border-color: var(--sys-accent);
      box-shadow: 0 0 0 3px var(--sys-accent-soft);
      background: var(--sys-bg-card);
    }
    .sys-provider-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .sys-provider-ico {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      background: var(--sys-bg-card);
      border: 1px solid var(--sys-border);
      color: var(--sys-text);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1rem;
      flex-shrink: 0;
    }
    .sys-provider-card.selected .sys-provider-ico {
      background: var(--sys-accent-soft);
      border-color: var(--sys-accent);
      color: var(--sys-accent);
    }
    .sys-radio {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      border: 2px solid var(--sys-border-strong);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .sys-provider-card.selected .sys-radio {
      border-color: var(--sys-accent);
      background: var(--sys-accent);
      color: #ffffff;
    }
    .sys-subpanel {
      background: var(--sys-bg-card);
      border: 1px solid var(--sys-border);
      border-radius: 10px;
      padding: 12px 14px;
    }

    .sys-label {
      display: block;
      font-size: 0.74rem;
      font-weight: 600;
      color: var(--sys-muted);
      margin-bottom: 5px;
    }
    .sys-input, .sys-select {
      width: 100%;
      background: var(--sys-input-bg);
      border: 1px solid var(--sys-border-strong);
      color: var(--sys-text);
      font-size: 0.82rem;
      border-radius: 9px;
      padding: 7px 11px;
      outline: none;
    }
    .sys-input:focus, .sys-select:focus {
      border-color: var(--sys-accent);
      box-shadow: 0 0 0 2px var(--sys-accent-soft);
    }
    .sys-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 2px 9px;
      border-radius: 999px;
      font-size: 0.7rem;
      font-weight: 600;
      border: 1px solid var(--sys-border);
      background: var(--sys-bg-card);
      color: var(--sys-muted);
    }
    .sys-pill.accent {
      border-color: var(--sys-accent);
      background: var(--sys-accent-soft);
      color: var(--sys-accent);
    }

    .sys-test-result {
      margin-top: 14px;
      padding: 12px 14px;
      border-radius: 10px;
      border: 1px solid var(--sys-border);
      background: var(--sys-bg-subtle);
      font-size: 0.82rem;
    }
    .sys-test-result.ok { border-left: 3px solid #10b981; }
    .sys-test-result.fail { border-left: 3px solid #ef4444; }

    @media (max-width: 992px) {
      .sys-kpi-strip { grid-template-columns: repeat(2, 1fr); }
      .sys-provider-grid { grid-template-columns: 1fr; }
    }
  `],
  template: `
    <!-- Clean 4-Metric Summary Strip -->
    <div class="sys-kpi-strip">
      <div class="sys-kpi">
        <div class="sys-kpi-label">AI Engine đang chọn</div>
        <div class="sys-kpi-val">{{ form.activeProvider === 'GEMINI' ? 'Google Gemini Cloud' : 'Ollama Local Server' }}</div>
        <div class="sys-kpi-sub">{{ form.activeProvider === 'GEMINI' ? 'Cloud API · 0% RAM máy chủ' : 'Chạy cục bộ trên máy chủ' }}</div>
      </div>

      <div class="sys-kpi">
        <div class="sys-kpi-label">Trạng thái kết nối</div>
        <div class="sys-kpi-val d-flex align-items-center gap-2">
          <span class="sys-dot"
                [class.on]="status()?.effectiveStatus === 'READY'"
                [class.warn]="status()?.effectiveStatus === 'OLLAMA_OFFLINE' || status()?.effectiveStatus === 'NEEDS_API_KEY'"></span>
          <span *ngIf="status()?.effectiveStatus === 'READY'">Sẵn sàng</span>
          <span *ngIf="status()?.effectiveStatus === 'OLLAMA_OFFLINE'">Ollama đang tắt</span>
          <span *ngIf="status()?.effectiveStatus === 'NEEDS_API_KEY'">Chưa có API Key</span>
          <span *ngIf="status()?.effectiveStatus === 'DISABLED'">Đang tạm tắt</span>
          <span *ngIf="!status()">Đang tải...</span>
        </div>
        <div class="sys-kpi-sub">Đồng bộ từ ai-service (:8088)</div>
      </div>

      <div class="sys-kpi">
        <div class="sys-kpi-label">Model hoạt động</div>
        <div class="sys-kpi-val font-monospace text-truncate" style="font-size: 0.94rem;">
          {{ form.activeProvider === 'GEMINI' ? form.geminiModel : form.ollamaModel }}
        </div>
        <div class="sys-kpi-sub">Temp {{ form.temperature }} · Max {{ form.maxTokens }} tokens</div>
      </div>

      <div class="sys-kpi">
        <div class="sys-kpi-label">Công tắc Trợ lý AI</div>
        <div class="d-flex align-items-center justify-content-between mt-1">
          <span class="sys-kpi-val">{{ form.aiEnabled ? 'Đang bật' : 'Đang tắt' }}</span>
          <div class="form-check form-switch m-0">
            <input class="form-check-input" type="checkbox" role="switch"
                   style="width: 2.4em; height: 1.25em; cursor: pointer;"
                   [(ngModel)]="form.aiEnabled" (change)="quickToggleAiEnabled()">
          </div>
        </div>
        <div class="sys-kpi-sub">Áp dụng tức thì cho toàn sàn</div>
      </div>
    </div>

    <!-- Main Settings Panel -->
    <div class="sys-card">
      <div class="sys-head">
        <div>
          <h5 class="sys-title">Quản Lý AI Bot &amp; LLM Engine</h5>
          <div class="sys-desc">
            Chọn 1 trong 2 nhà cung cấp AI cho trợ lý đặt phòng. Mọi thay đổi được lưu vào database và áp dụng ngay lập tức.
          </div>
        </div>
        <div class="d-flex align-items-center gap-2 flex-wrap">
          <button type="button" class="sys-btn-neutral" (click)="loadConfig()" [disabled]="loading()">
            <i class="fas fa-arrows-rotate" [class.fa-spin]="loading()"></i> Làm mới
          </button>
          <button type="button" class="sys-btn-neutral" (click)="testConnection()" [disabled]="testing() || saving()">
            <i class="fas" [class.fa-spinner]="testing()" [class.fa-spin]="testing()" [class.fa-plug-circle-check]="!testing()"></i>
            {{ testing() ? 'Đang kiểm tra...' : 'Kiểm tra kết nối' }}
          </button>
          <button *ngIf="canEdit" type="button" class="sys-btn-primary" (click)="saveConfig()" [disabled]="saving()">
            <i class="fas" [class.fa-spinner]="saving()" [class.fa-spin]="saving()" [class.fa-check]="!saving()"></i>
            {{ saving() ? 'Đang lưu...' : 'Lưu & Áp dụng' }}
          </button>
        </div>
      </div>

      <!-- Calm Status Bar -->
      <div *ngIf="status() as st" class="sys-status-bar">
        <div class="d-flex align-items-center gap-2">
          <span class="sys-dot"
                [class.on]="st.effectiveStatus === 'READY'"
                [class.warn]="st.effectiveStatus === 'OLLAMA_OFFLINE' || st.effectiveStatus === 'NEEDS_API_KEY'"></span>
          <span>{{ st.statusMessage }}</span>
        </div>
        <span style="font-size: 0.75rem; color: var(--sys-muted);" *ngIf="st.updatedAt">
          Cập nhật: {{ st.updatedAt }} · {{ st.updatedBy || 'admin' }}
        </span>
      </div>

      <!-- Two Provider Option Cards -->
      <div class="sys-provider-grid">

        <!-- OPTION 1: OLLAMA LOCAL SERVER -->
        <div class="sys-provider-card"
             [class.selected]="form.activeProvider === 'OLLAMA'"
             [style.cursor]="canEdit ? 'pointer' : 'default'"
             (click)="canEdit && selectProvider('OLLAMA')">
          <div class="sys-provider-top">
            <div class="d-flex align-items-start gap-3">
              <div class="sys-provider-ico"><i class="fas fa-server"></i></div>
              <div>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <span class="fw-bold" style="font-size: 0.94rem;">Option 1: Ollama Server (Local)</span>
                  <span class="sys-pill">
                    <span class="sys-dot" [class.on]="status()?.ollamaReachable"></span>
                    {{ status()?.ollamaReachable ? 'Đang chạy' : 'Đã tắt' }}
                  </span>
                </div>
                <div style="font-size: 0.78rem; color: var(--sys-muted); margin-top: 3px;">
                  Chạy trực tiếp trên máy chủ cục bộ, không cần API Key, dữ liệu riêng tư tuyệt đối.
                </div>
              </div>
            </div>
            <div class="sys-radio">
              <i *ngIf="form.activeProvider === 'OLLAMA'" class="fas fa-check" style="font-size: 0.62rem;"></i>
            </div>
          </div>

          <div class="sys-subpanel" (click)="$event.stopPropagation()">
            <div class="d-flex align-items-center justify-content-between flex-wrap gap-2">
              <div>
                <div class="fw-semibold" style="font-size: 0.8rem;">Tiến trình Ollama cục bộ</div>
                <div style="font-size: 0.74rem; color: var(--sys-muted);">
                  <span *ngIf="status()?.ollamaReachable">
                    Cổng 11434 đang mở · {{ status()?.ollamaInstalledModels?.length || 0 }} model sẵn có
                  </span>
                  <span *ngIf="!status()?.ollamaReachable">
                    Đang tắt hoàn toàn — 0 MB RAM
                  </span>
                </div>
              </div>
              <button *ngIf="canEdit && !status()?.ollamaReachable" type="button"
                      class="sys-btn-neutral sys-btn-sm"
                      (click)="startOllama()" [disabled]="togglingOllama()">
                <i class="fas" [class.fa-spinner]="togglingOllama()" [class.fa-spin]="togglingOllama()" [class.fa-play]="!togglingOllama()"></i>
                Bật Ollama
              </button>
              <button *ngIf="canEdit && status()?.ollamaReachable" type="button"
                      class="sys-btn-neutral sys-btn-sm"
                      (click)="stopOllama()" [disabled]="togglingOllama()">
                <i class="fas" [class.fa-spinner]="togglingOllama()" [class.fa-spin]="togglingOllama()" [class.fa-stop]="!togglingOllama()"></i>
                Tắt Ollama
              </button>
            </div>
          </div>

          <fieldset [disabled]="!canEdit" class="border-0 p-0 m-0">
          <div class="row g-2" (click)="$event.stopPropagation()">
            <div class="col-12">
              <label class="sys-label">Ollama Server URL</label>
              <input type="text" class="sys-input font-monospace" [(ngModel)]="form.ollamaUrl" placeholder="http://127.0.0.1:11434">
            </div>
            <div class="col-12 col-sm-7">
              <label class="sys-label">Model cục bộ</label>
              <select class="sys-select font-monospace" [(ngModel)]="form.ollamaModel">
                <option *ngFor="let m of availableOllamaModels()" [value]="m">{{ m }}</option>
              </select>
            </div>
            <div class="col-12 col-sm-5">
              <label class="sys-label">Tự giải phóng RAM</label>
              <select class="sys-select" [(ngModel)]="form.ollamaKeepAlive">
                <option value="2m">Sau 2 phút rảnh</option>
                <option value="5m">Sau 5 phút rảnh</option>
                <option value="10m">Sau 10 phút rảnh</option>
                <option value="0s">Ngay sau mỗi câu</option>
              </select>
            </div>
          </div>
          </fieldset>
        </div>

        <!-- OPTION 2: GOOGLE GEMINI CLOUD -->
        <div class="sys-provider-card"
             [class.selected]="form.activeProvider === 'GEMINI'"
             [style.cursor]="canEdit ? 'pointer' : 'default'"
             (click)="canEdit && selectProvider('GEMINI')">
          <div class="sys-provider-top">
            <div class="d-flex align-items-start gap-3">
              <div class="sys-provider-ico"><i class="fas fa-cloud"></i></div>
              <div>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <span class="fw-bold" style="font-size: 0.94rem;">Option 2: Google Gemini (Cloud)</span>
                  <span class="sys-pill" [class.accent]="status()?.geminiApiKeyConfigured">
                    {{ status()?.geminiApiKeyConfigured ? 'Đã cấu hình Key' : 'Chưa có Key' }}
                  </span>
                </div>
                <div style="font-size: 0.78rem; color: var(--sys-muted); margin-top: 3px;">
                  Chạy trên Cloud Google — phản hồi ~1 giây, không tốn RAM/CPU máy chủ.
                </div>
              </div>
            </div>
            <div class="sys-radio">
              <i *ngIf="form.activeProvider === 'GEMINI'" class="fas fa-check" style="font-size: 0.62rem;"></i>
            </div>
          </div>

          <div class="sys-subpanel" (click)="$event.stopPropagation()">
            <div class="d-flex align-items-center justify-content-between flex-wrap gap-2">
              <div>
                <div class="fw-semibold" style="font-size: 0.8rem;">Gemini API Key</div>
                <div style="font-size: 0.74rem; color: var(--sys-muted);">
                  <span *ngIf="status()?.geminiApiKeyConfigured" class="font-monospace">
                    {{ status()?.geminiApiKeyMasked }}
                  </span>
                  <span *ngIf="!status()?.geminiApiKeyConfigured">
                    Lấy miễn phí tại
                    <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" style="color: var(--sys-accent);">
                      aistudio.google.com/apikey
                    </a>
                  </span>
                </div>
              </div>
              <button *ngIf="canEdit && status()?.geminiApiKeyConfigured && !status()?.geminiKeyFromEnv" type="button"
                      class="sys-btn-neutral sys-btn-sm"
                      (click)="clearSavedGeminiKey()" [disabled]="saving()">
                <i class="fas fa-trash-can"></i> Xóa Key
              </button>
            </div>
          </div>

          <fieldset [disabled]="!canEdit" class="border-0 p-0 m-0">
          <div class="row g-2" (click)="$event.stopPropagation()">
            <div class="col-12">
              <label class="sys-label">
                {{ status()?.geminiApiKeyConfigured ? 'Đổi API Key mới (bỏ trống nếu giữ nguyên)' : 'Nhập Google Gemini API Key (*)' }}
              </label>
              <div class="d-flex gap-2">
                <input [type]="showApiKey() ? 'text' : 'password'"
                       class="sys-input font-monospace"
                       [(ngModel)]="form.newGeminiApiKey"
                       [placeholder]="status()?.geminiApiKeyConfigured ? '••••••••••••••••••••••••' : 'AIzaSy...'">
                <button type="button" class="sys-btn-neutral sys-btn-sm"
                        (click)="showApiKey.set(!showApiKey())" title="Ẩn / Hiện Key">
                  <i class="fas" [class.fa-eye]="!showApiKey()" [class.fa-eye-slash]="showApiKey()"></i>
                </button>
              </div>
            </div>
            <div class="col-12">
              <div class="d-flex align-items-center justify-content-between mb-1">
                <label class="sys-label mb-0">
                  Model Google Gemini
                  <span *ngIf="(status()?.geminiAvailableModels?.length || 0) > 0" style="font-weight: 500;">
                    ({{ status()?.geminiAvailableModels?.length }} model)
                  </span>
                </label>
                <button *ngIf="canEdit" type="button"
                        class="sys-btn-neutral sys-btn-sm"
                        style="padding: 3px 9px; font-size: 0.72rem;"
                        (click)="syncGeminiModelsFromGoogle()"
                        [disabled]="syncingGemini() || !status()?.geminiApiKeyConfigured">
                  <i class="fas fa-arrows-rotate" [class.fa-spin]="syncingGemini()"></i>
                  Đồng bộ từ Google
                </button>
              </div>
              <select class="sys-select font-monospace" [(ngModel)]="form.geminiModel">
                <option *ngFor="let gm of availableGeminiModels()" [value]="gm">{{ formatGeminiLabel(gm) }}</option>
              </select>
            </div>
          </div>
          </fieldset>
        </div>

      </div>

      <!-- Compact Shared Tuning Bar -->
      <fieldset [disabled]="!canEdit" class="border-0 p-0 m-0">
      <div class="sys-subpanel">
        <div class="row g-3 align-items-center">
          <div class="col-12 col-md-4">
            <div class="d-flex justify-content-between sys-label">
              <span>Độ sáng tạo (Temperature)</span>
              <span class="font-monospace" style="color: var(--sys-text);">{{ form.temperature }}</span>
            </div>
            <input type="range" class="form-range" min="0.1" max="1.0" step="0.05" [(ngModel)]="form.temperature">
          </div>
          <div class="col-12 col-md-4">
            <label class="sys-label">Độ dài câu trả lời tối đa</label>
            <select class="sys-select" [(ngModel)]="form.maxTokens">
              <option [ngValue]="260">260 tokens (Ngắn gọn)</option>
              <option [ngValue]="420">420 tokens (Cân bằng)</option>
              <option [ngValue]="650">650 tokens (Chi tiết)</option>
              <option [ngValue]="1000">1000 tokens (Chuyên sâu)</option>
            </select>
          </div>
          <div class="col-12 col-md-4">
            <div class="d-flex align-items-center justify-content-between gap-2 pt-md-3">
              <div>
                <div class="fw-semibold" style="font-size: 0.8rem;">Dự phòng tìm phòng nhanh</div>
                <div style="font-size: 0.73rem; color: var(--sys-muted);">Tự lọc phòng khi AI tạm ngoại tuyến</div>
              </div>
              <div class="form-check form-switch m-0">
                <input class="form-check-input" type="checkbox" role="switch" style="cursor: pointer;" [(ngModel)]="form.fallbackEnabled">
              </div>
            </div>
          </div>
        </div>
      </div>
      </fieldset>

      <!-- Clean Test Result Box -->
      <div *ngIf="testResult() as res" class="sys-test-result" [class.ok]="res.success" [class.fail]="!res.success">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-1">
          <div class="fw-bold">
            {{ res.success ? 'Kết nối thành công' : 'Kiểm tra kết nối thất bại' }}
          </div>
          <div class="font-monospace" style="font-size: 0.75rem; color: var(--sys-muted);">
            {{ res.provider }} · {{ res.model }} · {{ res.latencyMs }} ms
          </div>
        </div>
        <div *ngIf="res.success && res.reply" style="color: var(--sys-muted);">
          Phản hồi: <strong style="color: var(--sys-text);">"{{ res.reply }}"</strong>
        </div>
        <div *ngIf="!res.success && res.error" style="color: #ef4444;">
          {{ res.error }}
        </div>
      </div>
    </div>
  `
})
export class AdminAiEngineComponent implements OnInit {
  @Input() canEdit = true;
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);

  @Output() statusChanged = new EventEmitter<AiEngineStatusDTO>();

  private readonly baseUrl = `${environment.apiUrl}/stay-manager/ai-concierge/admin`;

  status = signal<AiEngineStatusDTO | null>(null);
  loading = signal<boolean>(false);
  saving = signal<boolean>(false);
  testing = signal<boolean>(false);
  togglingOllama = signal<boolean>(false);
  syncingGemini = signal<boolean>(false);
  showApiKey = signal<boolean>(false);
  testResult = signal<AiEngineTestResultDTO | null>(null);

  form = {
    aiEnabled: true,
    activeProvider: 'GEMINI' as 'OLLAMA' | 'GEMINI',
    ollamaUrl: 'http://127.0.0.1:11434',
    ollamaModel: 'qwen3:8b',
    ollamaKeepAlive: '5m',
    newGeminiApiKey: '',
    geminiModel: 'gemini-3.5-flash-lite',
    temperature: 0.65,
    maxTokens: 420,
    fallbackEnabled: true
  };

  ngOnInit(): void {
    this.loadConfig();
  }

  availableOllamaModels(): string[] {
    const defaults = ['qwen3:8b', 'qwen2.5-coder:7b', 'deepseek-r1:8b', 'llama3.1:8b', 'gemma3:4b'];
    const installed = this.status()?.ollamaInstalledModels || [];
    const merged = new Set<string>([...installed, this.form.ollamaModel, ...defaults]);
    return Array.from(merged).filter(Boolean);
  }

  availableGeminiModels(): string[] {
    const defaults = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest', 'gemini-flash-latest', 'gemini-pro-latest'];
    const live = this.status()?.geminiAvailableModels || [];
    const merged = new Set<string>([...live, ...defaults]);
    if (this.form.geminiModel && !['gemini-2.0-flash', 'gemini-2.5-flash'].includes(this.form.geminiModel)) {
      merged.add(this.form.geminiModel);
    }
    return Array.from(merged).filter(Boolean);
  }

  formatGeminiLabel(model: string): string {
    if (model === 'gemini-3.5-flash-lite') return 'gemini-3.5-flash-lite (Khuyên dùng · Nhanh ~1s)';
    if (model === 'gemini-3.5-flash') return 'gemini-3.5-flash (Thế hệ 3.5)';
    if (model === 'gemini-3.1-flash-lite') return 'gemini-3.1-flash-lite (Nhẹ & Nhanh)';
    if (model === 'gemini-flash-lite-latest') return 'gemini-flash-lite-latest (Tự động mới nhất)';
    if (model === 'gemini-flash-latest') return 'gemini-flash-latest (Tự động mới nhất)';
    if (model === 'gemini-pro-latest') return 'gemini-pro-latest (Chuyên sâu)';
    return model;
  }

  syncGeminiModelsFromGoogle(): void {
    this.syncingGemini.set(true);
    this.http.post<AiEngineStatusDTO>(`${this.baseUrl}/gemini/sync-models`, {}).subscribe({
      next: res => {
        this.applyStatus(res);
        this.syncingGemini.set(false);
        this.toast.success(`Đã đồng bộ ${res.geminiAvailableModels?.length || 0} model từ Google Gemini (${res.geminiModel}).`);
      },
      error: err => {
        this.syncingGemini.set(false);
        this.toast.error(err?.error?.message || 'Không thể đồng bộ model từ Google Gemini.');
      }
    });
  }

  selectProvider(provider: 'OLLAMA' | 'GEMINI'): void {
    this.form.activeProvider = provider;
    this.testResult.set(null);
  }

  loadConfig(): void {
    this.loading.set(true);
    this.http.get<AiEngineStatusDTO>(`${this.baseUrl}/config`).subscribe({
      next: res => {
        this.applyStatus(res);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.toast.error(err?.error?.message || 'Không tải được cấu hình AI Engine.');
      }
    });
  }

  quickToggleAiEnabled(): void {
    this.saveConfig();
  }

  saveConfig(): void {
    this.saving.set(true);
    this.testResult.set(null);
    const payload: Record<string, unknown> = {
      aiEnabled: this.form.aiEnabled,
      activeProvider: this.form.activeProvider,
      ollamaUrl: this.form.ollamaUrl.trim(),
      ollamaModel: this.form.ollamaModel.trim(),
      ollamaKeepAlive: this.form.ollamaKeepAlive,
      geminiModel: this.form.geminiModel,
      temperature: Number(this.form.temperature),
      maxTokens: Number(this.form.maxTokens),
      fallbackEnabled: this.form.fallbackEnabled
    };
    if (this.form.newGeminiApiKey && this.form.newGeminiApiKey.trim()) {
      payload['geminiApiKey'] = this.form.newGeminiApiKey.trim();
    }

    this.http.put<AiEngineStatusDTO>(`${this.baseUrl}/config`, payload).subscribe({
      next: res => {
        this.form.newGeminiApiKey = '';
        this.applyStatus(res);
        this.saving.set(false);
        this.toast.success(
          res.activeProvider === 'GEMINI'
            ? `Đã chuyển sang Google Gemini (${res.geminiModel}).`
            : `Đã chuyển sang Ollama Local (${res.ollamaModel}).`
        );
      },
      error: err => {
        this.saving.set(false);
        this.toast.error(err?.error?.message || 'Lưu cấu hình AI thất bại.');
      }
    });
  }

  clearSavedGeminiKey(): void {
    this.saving.set(true);
    this.http.put<AiEngineStatusDTO>(`${this.baseUrl}/config`, { clearGeminiApiKey: true }).subscribe({
      next: res => {
        this.applyStatus(res);
        this.saving.set(false);
        this.toast.info('Đã xóa Gemini API Key đã lưu.');
      },
      error: err => {
        this.saving.set(false);
        this.toast.error(err?.error?.message || 'Không thể xóa API Key.');
      }
    });
  }

  startOllama(): void {
    this.togglingOllama.set(true);
    this.http.post<AiEngineStatusDTO>(`${this.baseUrl}/ollama/start`, {}).subscribe({
      next: res => {
        this.applyStatus(res);
        this.togglingOllama.set(false);
        if (res.ollamaReachable) {
          this.toast.success('Đã khởi chạy Ollama Local Server (cổng 11434).');
        } else {
          this.toast.warning('Đã gửi lệnh khởi chạy Ollama — hãy bấm Làm mới sau vài giây.');
        }
      },
      error: err => {
        this.togglingOllama.set(false);
        this.toast.error(err?.error?.message || 'Không thể bật Ollama Server.');
      }
    });
  }

  stopOllama(): void {
    this.togglingOllama.set(true);
    this.http.post<AiEngineStatusDTO>(`${this.baseUrl}/ollama/stop`, {}).subscribe({
      next: res => {
        this.applyStatus(res);
        this.togglingOllama.set(false);
        this.toast.success('Đã tắt Ollama Local Server và giải phóng RAM.');
      },
      error: err => {
        this.togglingOllama.set(false);
        this.toast.error(err?.error?.message || 'Không thể tắt Ollama Server.');
      }
    });
  }

  testConnection(): void {
    const st = this.status();
    const needsSave = Boolean(this.form.newGeminiApiKey?.trim())
      || (st && (st.activeProvider !== this.form.activeProvider
        || st.geminiModel !== this.form.geminiModel
        || st.ollamaModel !== this.form.ollamaModel));

    const runPing = () => {
      this.testing.set(true);
      this.testResult.set(null);
      this.http.post<AiEngineTestResultDTO>(`${this.baseUrl}/test`, {
        provider: this.form.activeProvider
      }).subscribe({
        next: res => {
          this.testResult.set(res);
          this.testing.set(false);
          if (res.success) {
            this.toast.success(`Kết nối ${res.provider} thành công (${res.latencyMs}ms).`);
          } else {
            this.toast.warning(res.error || 'Kiểm tra kết nối chưa thành công.');
          }
        },
        error: err => {
          this.testing.set(false);
          this.testResult.set({
            success: false,
            provider: this.form.activeProvider,
            model: this.form.activeProvider === 'GEMINI' ? this.form.geminiModel : this.form.ollamaModel,
            latencyMs: 0,
            error: err?.error?.message || 'Lỗi kết nối tới server.'
          });
        }
      });
    };

    if (needsSave) {
      this.saving.set(true);
      const payload: Record<string, unknown> = {
        aiEnabled: this.form.aiEnabled,
        activeProvider: this.form.activeProvider,
        ollamaUrl: this.form.ollamaUrl.trim(),
        ollamaModel: this.form.ollamaModel.trim(),
        ollamaKeepAlive: this.form.ollamaKeepAlive,
        geminiModel: this.form.geminiModel,
        temperature: Number(this.form.temperature),
        maxTokens: Number(this.form.maxTokens),
        fallbackEnabled: this.form.fallbackEnabled
      };
      if (this.form.newGeminiApiKey?.trim()) {
        payload['geminiApiKey'] = this.form.newGeminiApiKey.trim();
      }
      this.http.put<AiEngineStatusDTO>(`${this.baseUrl}/config`, payload).subscribe({
        next: res => {
          this.form.newGeminiApiKey = '';
          this.applyStatus(res);
          this.saving.set(false);
          runPing();
        },
        error: err => {
          this.saving.set(false);
          this.toast.error(err?.error?.message || 'Lưu cấu hình trước khi kiểm tra thất bại.');
        }
      });
    } else {
      runPing();
    }
  }

  private applyStatus(res: AiEngineStatusDTO): void {
    this.status.set(res);
    this.form.aiEnabled = res.aiEnabled;
    this.form.activeProvider = (res.activeProvider === 'GEMINI' ? 'GEMINI' : 'OLLAMA');
    this.form.ollamaUrl = res.ollamaUrl || 'http://127.0.0.1:11434';
    this.form.ollamaModel = res.ollamaModel || 'qwen3:8b';
    this.form.ollamaKeepAlive = res.ollamaKeepAlive || '5m';
    this.form.geminiModel = (!res.geminiModel || ['gemini-2.0-flash', 'gemini-2.5-flash'].includes(res.geminiModel))
      ? 'gemini-3.5-flash-lite'
      : res.geminiModel;
    this.form.temperature = res.temperature ?? 0.65;
    this.form.maxTokens = res.maxTokens ?? 420;
    this.form.fallbackEnabled = res.fallbackEnabled ?? true;
    this.statusChanged.emit(res);
  }
}
