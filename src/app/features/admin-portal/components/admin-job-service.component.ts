import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { timeout } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../core/services/toast.service';
import { AuthService } from '../../../core/services/auth.service';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';

export interface JobServiceRuntimeConfig {
  id?: number;
  engineEnabled: boolean;
  maxRamMb: number;
  maxHeapUsagePercent: number;
  maxCpuLoadPercent: number;
  workerCoreThreads: number;
  workerMaxThreads: number;
  schedulerPoolSize: number;
  maxConcurrentJobs: number;
  dispatcherTickSeconds: number;
  maxUploadFileSizeMb: number;
  failureBackoffSeconds: number;
  pauseBatchJobsWhenStopped: boolean;
  autoSafeModeEnabled: boolean;
  safeModeTriggerStrikes: number;
  historyRetentionDays: number;
  updatedBy?: string;
  updatedAt?: string;
}

export interface JobServiceStatusDTO {
  engineEnabled: boolean;
  state: 'RUNNING' | 'STOPPED' | 'THROTTLED' | 'SAFE_MODE' | string;
  stateMessage: string;
  usedRamMb: number;
  committedRamMb: number;
  jvmMaxRamMb: number;
  configuredMaxRamMb: number;
  effectiveRamLimitMb: number;
  ramUsagePercent: number;
  nonHeapUsedMb: number;
  processCpuPercent: number;
  systemCpuPercent: number;
  availableProcessors: number;
  activeWorkerThreads: number;
  workerPoolSize: number;
  workerQueueSize: number;
  schedulerPoolSize: number;
  activeJobs: number;
  maxConcurrentJobs: number;
  throttledCount: number;
  consecutiveOverloadStrikes?: number;
  safeModeTriggered?: boolean;
  lastThrottleReason?: string;
  lastThrottleAt?: string;
  engineStartedAt?: string;
  engineStoppedAt?: string;
  uptimeSeconds: number;
  recommendedJvmArgs: string;
  jvmExceedsConfiguredRam: boolean;
  config: JobServiceRuntimeConfig;
}

export interface ScheduledJobConfigItem {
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

export interface FleetHardwareInfoDTO {
  totalPhysicalRamMb: number;
  freePhysicalRamMb: number;
  cpuCores: number;
  osName: string;
  osArch: string;
  safeTotalHeapBudgetMb: number;
  configuredTotalMinRamMb: number;
  configuredTotalMaxRamMb: number;
  configuredTotalMetaspaceMb: number;
  liveTotalUsedHeapMb: number;
  onlineServiceCount: number;
  totalServiceCount: number;
  budgetUsagePercent: number;
  exceedsSafeHardwareBudget: boolean;
  hardwareRecommendation: string;
}

export interface ServiceLiveResourceDTO {
  serviceKey: string;
  displayName: string;
  port: number;
  tier: string;
  minRamMb: number;
  maxRamMb: number;
  maxMetaspaceMb: number;
  maxThreads: number;
  maxDbPool: number;
  vmOptions: string;
  updatedBy?: string;
  updatedAt?: string;
  online: boolean;
  usedHeapMb: number;
  committedHeapMb: number;
  actualJvmMaxMb: number;
  cpuPercent: number;
  liveThreads: number;
  jvmLimitMismatch: boolean;
}

export interface FleetResourceOverviewDTO {
  hardware: FleetHardwareInfoDTO;
  services: ServiceLiveResourceDTO[];
}

export interface ResourceMetricPointDTO {
  timestamp: string;
  usedRamMb: number;
  effectiveRamLimitMb: number;
  ramPercent: number;
  processCpuPercent: number;
  systemCpuPercent: number;
  activeJobs: number;
  engineEnabled: boolean;
}

export interface RowErrorDetailItem {
  rowNumber: number;
  identifier: string;
  field: string;
  errorMessage: string;
  rawValue: string;
}

export interface JobHistoryItemDTO {
  id: number;
  jobCode: string;
  jobType: string;
  agentUsername: string;
  propertyId: number;
  fileName: string;
  status: string;
  totalRecords: number;
  processedRecords: number;
  successCount: number;
  failedCount: number;
  progressPercent: number;
  errorSummary?: string;
  errorDetails?: RowErrorDetailItem[];
  executionTimeMs?: number;
  createdAt?: string;
  completedAt?: string;
}

export interface ResourceAuditLogItem {
  id: number;
  actor: string;
  action: string;
  targetService: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL' | string;
  summary: string;
  createdAt: string;
}

export type JobSectionKey = 'HUB' | 'FLEET' | 'AUTO_JOBS' | 'ENGINE_SAFEMODE' | 'HISTORY' | 'AUDIT';

@Component({
  selector: 'app-admin-job-service',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  styleUrl: '../admin-portal.css',
  styles: [`
    :host {
      display: block;
      --jb-card: #111c33;
      --jb-soft: #17233b;
      --jb-hover: rgba(148, 163, 184, 0.07);
      --jb-border: rgba(148, 163, 184, 0.16);
      --jb-border-strong: rgba(148, 163, 184, 0.28);
      --jb-text: #f8fafc;
      --jb-secondary: #cbd5e1;
      --jb-muted: #94a3b8;
      --jb-accent: #6366f1;
      --jb-accent-soft: rgba(99, 102, 241, 0.15);
      --jb-info: #38bdf8;
      --jb-info-soft: rgba(14, 165, 233, 0.15);
      --jb-success: #34d399;
      --jb-success-soft: rgba(16, 185, 129, 0.15);
      --jb-warn: #fbbf24;
      --jb-warn-soft: rgba(245, 158, 11, 0.15);
      --jb-danger: #f87171;
      --jb-danger-soft: rgba(239, 68, 68, 0.15);
      --jb-shadow: 0 8px 24px rgba(2, 6, 23, 0.24);
      color: var(--jb-text);
    }

    :host-context(.light-mode),
    :host-context(body.theme-light) {
      --jb-card: #ffffff;
      --jb-soft: #f8fafc;
      --jb-hover: #f8fafc;
      --jb-border: #e2e8f0;
      --jb-border-strong: #cbd5e1;
      --jb-text: #0f172a;
      --jb-secondary: #334155;
      --jb-muted: #64748b;
      --jb-accent: #4f46e5;
      --jb-accent-soft: #eef2ff;
      --jb-info: #0284c7;
      --jb-info-soft: #e0f2fe;
      --jb-success: #059669;
      --jb-success-soft: #ecfdf5;
      --jb-warn: #d97706;
      --jb-warn-soft: #fffbeb;
      --jb-danger: #dc2626;
      --jb-danger-soft: #fef2f2;
      --jb-shadow: 0 1px 3px rgba(15, 23, 42, 0.05), 0 6px 20px rgba(15, 23, 42, 0.04);
    }

    .jb-shell { display: flex; flex-direction: column; gap: 16px; }
    .jb-num { font-variant-numeric: tabular-nums; }
    .jb-muted { color: var(--jb-muted); }
    .jb-text-accent { color: var(--jb-accent) !important; }
    .jb-text-success { color: var(--jb-success) !important; }
    .jb-text-warn { color: var(--jb-warn) !important; }
    .jb-text-danger { color: var(--jb-danger) !important; }

    /* ===== HUB HEADER & SUB-PAGE BREADCRUMB (MATCHES ADMIN FINANCE) ===== */
    .jb-hub-header {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px;
      padding: 20px 22px; border-radius: 16px;
      background: var(--jb-card); border: 1px solid var(--jb-border); box-shadow: var(--jb-shadow);
    }
    .jb-title-row { display: flex; align-items: center; flex-wrap: wrap; gap: 9px; margin-bottom: 4px; }
    .jb-title { margin: 0; font-size: 1.06rem; font-weight: 800; letter-spacing: -0.015em; color: var(--jb-text); }
    .jb-subtitle { margin: 0; font-size: 0.79rem; color: var(--jb-muted); }
    .jb-top-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }

    .jb-subbar {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px;
      padding: 15px 18px; border-radius: 16px;
      background: var(--jb-card); border: 1px solid var(--jb-border); box-shadow: var(--jb-shadow);
    }
    .jb-subbar-left { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
    .jb-subbar-right { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
    .jb-subbar-heading { display: flex; flex-direction: column; gap: 2px; }
    .jb-subbar-title { display: inline-flex; align-items: center; gap: 8px; font-size: 0.94rem; color: var(--jb-text); }
    .jb-subbar-title i { color: var(--jb-accent); }
    .jb-subbar-sub { font-size: 0.74rem; color: var(--jb-muted); }
    .jb-crumb-sep { color: var(--jb-muted); font-size: 0.85rem; }

    .jb-back-btn {
      display: inline-flex; align-items: center; gap: 7px; height: 36px; padding: 0 14px; border-radius: 10px;
      border: 1px solid var(--jb-border-strong); background: var(--jb-soft); color: var(--jb-text);
      font-size: 0.79rem; font-weight: 700; cursor: pointer; transition: all 0.15s ease;
    }
    .jb-back-btn:hover { border-color: var(--jb-accent); color: var(--jb-accent); background: var(--jb-accent-soft); }

    /* ===== BUTTONS ===== */
    .jb-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 7px;
      height: 36px; padding: 0 14px; border-radius: 10px;
      font-size: 0.79rem; font-weight: 650; cursor: pointer; border: 1px solid transparent;
      transition: all 0.15s ease; white-space: nowrap;
    }
    .jb-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .jb-btn-sm { height: 30px; padding: 0 11px; font-size: 0.74rem; border-radius: 8px; }
    .jb-btn-ghost { background: var(--jb-soft); border-color: var(--jb-border-strong); color: var(--jb-text); }
    .jb-btn-ghost:hover:not(:disabled) { border-color: var(--jb-accent); color: var(--jb-accent); }
    .jb-btn-primary { background: #4f46e5; color: #ffffff; }
    .jb-btn-primary:hover:not(:disabled) { background: #4338ca; }
    .jb-btn-danger-soft { background: var(--jb-danger-soft); border-color: rgba(239, 68, 68, 0.35); color: var(--jb-danger); }
    .jb-btn-danger-soft:hover:not(:disabled) { border-color: var(--jb-danger); }

    .jb-ico-btn {
      width: 30px; height: 30px; border-radius: 8px; border: 1px solid var(--jb-border-strong);
      background: var(--jb-soft); color: var(--jb-text); font-size: 0.74rem; cursor: pointer;
      display: inline-flex; align-items: center; justify-content: center; transition: all 0.14s ease;
    }
    .jb-ico-btn:hover:not(:disabled) { border-color: var(--jb-accent); color: var(--jb-accent); }
    .jb-ico-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .jb-ico-btn.is-primary { background: #4f46e5; border-color: #4f46e5; color: #ffffff; }
    .jb-ico-btn.is-primary:hover:not(:disabled) { background: #4338ca; color: #ffffff; }
    .jb-ico-btn.is-danger { color: var(--jb-danger); border-color: rgba(239, 68, 68, 0.35); }
    .jb-ico-btn.is-danger:hover:not(:disabled) { background: var(--jb-danger-soft); border-color: var(--jb-danger); }

    /* ===== STATUS PILLS & DOTS ===== */
    .jb-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; flex-shrink: 0; background: var(--jb-muted); }
    .jb-dot.on { background: var(--jb-success); }
    .jb-dot.warn { background: var(--jb-warn); }
    .jb-dot.err { background: var(--jb-danger); }

    .jb-pill {
      display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 999px;
      font-size: 0.7rem; font-weight: 750; white-space: nowrap;
      background: var(--jb-soft); border: 1px solid var(--jb-border); color: var(--jb-secondary);
    }
    .jb-pill.is-ok { background: var(--jb-success-soft); color: var(--jb-success); border-color: transparent; }
    .jb-pill.is-warn { background: var(--jb-warn-soft); color: var(--jb-warn); border-color: transparent; }
    .jb-pill.is-danger { background: var(--jb-danger-soft); color: var(--jb-danger); border-color: transparent; }
    .jb-pill.is-accent { background: var(--jb-accent-soft); color: var(--jb-accent); border-color: transparent; }
    .jb-pill.is-info { background: var(--jb-info-soft); color: var(--jb-info); border-color: transparent; }

    /* ===== OFFLINE BANNER ===== */
    .jb-offline-banner {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px;
      padding: 16px 18px; border-radius: 16px;
      background: var(--jb-card); border: 1px solid rgba(239, 68, 68, 0.42); box-shadow: var(--jb-shadow);
    }
    .jb-offline-left { display: flex; align-items: flex-start; gap: 12px; flex: 1 1 320px; }
    .jb-offline-ico {
      width: 40px; height: 40px; border-radius: 11px; flex-shrink: 0;
      display: inline-flex; align-items: center; justify-content: center;
      background: var(--jb-danger-soft); color: var(--jb-danger); font-size: 1rem;
    }
    .jb-offline-title { font-size: 0.85rem; font-weight: 800; color: var(--jb-text); }
    .jb-offline-desc { font-size: 0.76rem; color: var(--jb-muted); margin-top: 3px; line-height: 1.5; }

    /* ===== 4-METRIC EXECUTIVE PULSE STRIP ===== */
    .jb-pulse-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
    .jb-pulse-card {
      text-align: left; width: 100%; padding: 16px 18px; border-radius: 14px;
      background: var(--jb-card); border: 1px solid var(--jb-border); box-shadow: var(--jb-shadow);
      display: flex; flex-direction: column; gap: 5px; cursor: pointer;
      transition: border-color 0.15s ease, transform 0.15s ease;
    }
    .jb-pulse-card:hover { border-color: var(--jb-accent); transform: translateY(-1px); }
    .jb-pulse-card.is-alert { border-color: rgba(239, 68, 68, 0.45); }
    .jb-pulse-card.is-static { cursor: default; }
    .jb-pulse-card.is-static:hover { border-color: var(--jb-border); transform: none; }
    .jb-pulse-lbl {
      font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--jb-muted);
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
    }
    .jb-pulse-card strong { font-size: 1.2rem; font-weight: 850; color: var(--jb-text); line-height: 1.25; }
    .jb-pulse-card small { font-size: 0.72rem; color: var(--jb-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    /* ===== HUB GROUPED BOX GRID ===== */
    .jb-hub-section { display: flex; flex-direction: column; gap: 10px; margin-top: 2px; }
    .jb-hub-section-head { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 8px; padding: 0 2px; }
    .jb-hub-section-title { font-size: 0.8rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: var(--jb-secondary); }
    .jb-hub-section-hint { font-size: 0.74rem; color: var(--jb-muted); }

    .jb-hub-grid { display: grid; gap: 14px; }
    .jb-hub-grid-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .jb-hub-grid-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }

    .jb-hub-box {
      text-align: left; width: 100%; padding: 20px 20px 18px; border-radius: 16px;
      background: var(--jb-card); border: 1px solid var(--jb-border); box-shadow: var(--jb-shadow);
      cursor: pointer; display: flex; flex-direction: column; gap: 10px;
      transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
    }
    .jb-hub-box:hover {
      transform: translateY(-2px); border-color: var(--jb-accent);
      box-shadow: 0 12px 28px rgba(79, 70, 229, 0.14);
    }
    .jb-hub-box:hover .jb-hub-arrow { transform: translateX(4px); color: var(--jb-accent); }
    .jb-hub-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .jb-hub-ico {
      width: 42px; height: 42px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center;
      font-size: 1.02rem; background: var(--jb-soft); color: var(--jb-secondary); border: 1px solid var(--jb-border);
    }
    .jb-hub-ico.is-accent { background: var(--jb-accent-soft); color: var(--jb-accent); border-color: transparent; }
    .jb-hub-ico.is-success { background: var(--jb-success-soft); color: var(--jb-success); border-color: transparent; }
    .jb-hub-ico.is-info { background: var(--jb-info-soft); color: var(--jb-info); border-color: transparent; }
    .jb-hub-ico.is-warn { background: var(--jb-warn-soft); color: var(--jb-warn); border-color: transparent; }
    .jb-hub-ico.is-danger { background: var(--jb-danger-soft); color: var(--jb-danger); border-color: transparent; }

    .jb-hub-title { margin: 2px 0 0; font-size: 0.96rem; font-weight: 800; color: var(--jb-text); letter-spacing: -0.01em; }
    .jb-hub-desc { margin: 0; font-size: 0.78rem; line-height: 1.5; color: var(--jb-muted); flex: 1 1 auto; }
    .jb-hub-foot {
      margin-top: 4px; padding-top: 12px; border-top: 1px solid var(--jb-border);
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      font-size: 0.75rem; color: var(--jb-muted);
    }
    .jb-hub-foot strong { color: var(--jb-text); }
    .jb-hub-cta { display: inline-flex; align-items: center; gap: 5px; font-weight: 700; color: var(--jb-accent); white-space: nowrap; }
    .jb-hub-arrow { font-size: 0.78rem; color: var(--jb-muted); transition: transform 0.16s ease, color 0.16s ease; }

    /* ===== PANELS, TOOLBARS, SEGMENTED FILTERS & TABLES ===== */
    .jb-panel {
      background: var(--jb-card); border: 1px solid var(--jb-border); border-radius: 16px;
      box-shadow: var(--jb-shadow); overflow: hidden;
    }
    .jb-panel-head {
      padding: 15px 18px; border-bottom: 1px solid var(--jb-border);
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
    }
    .jb-panel-title { margin: 0; font-size: 0.92rem; font-weight: 800; color: var(--jb-text); }
    .jb-panel-sub { margin-top: 2px; font-size: 0.74rem; color: var(--jb-muted); }
    .jb-panel-body { padding: 18px; }

    .jb-toolbar {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
      padding: 12px 18px; border-bottom: 1px solid var(--jb-border);
    }
    .jb-search-box { position: relative; flex: 1 1 240px; max-width: 360px; }
    .jb-search-box i { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); font-size: 0.74rem; color: var(--jb-muted); }

    .jb-seg-group {
      display: inline-flex; flex-wrap: wrap; padding: 3px; border-radius: 10px;
      background: var(--jb-soft); border: 1px solid var(--jb-border); gap: 3px;
    }
    .jb-seg-btn {
      border: none; background: transparent; color: var(--jb-muted); padding: 5px 11px; border-radius: 8px;
      font-size: 0.75rem; font-weight: 650; cursor: pointer; transition: all 0.14s ease;
    }
    .jb-seg-btn:hover { color: var(--jb-text); }
    .jb-seg-btn.active { background: #4f46e5; color: #ffffff; }

    .jb-input {
      width: 100%; height: 34px; padding: 0 11px; border-radius: 9px;
      border: 1px solid var(--jb-border-strong); background: var(--jb-soft); color: var(--jb-text);
      font-size: 0.8rem; outline: none; transition: border-color 0.14s ease;
    }
    .jb-input:focus { border-color: var(--jb-accent); box-shadow: 0 0 0 2px var(--jb-accent-soft); }
    .jb-input:disabled { opacity: 0.55; cursor: not-allowed; }
    .jb-search-box .jb-input { padding-left: 32px; }

    .jb-num-group {
      display: flex; align-items: stretch; border-radius: 8px; overflow: hidden;
      border: 1px solid var(--jb-border-strong); background: var(--jb-soft);
    }
    .jb-num-group:focus-within { border-color: var(--jb-accent); box-shadow: 0 0 0 2px var(--jb-accent-soft); }
    .jb-num-group input {
      width: 100%; min-width: 0; height: 31px; padding: 0 8px; border: none; background: transparent;
      color: var(--jb-text); font-size: 0.79rem; font-weight: 600; outline: none;
      font-variant-numeric: tabular-nums;
    }
    .jb-num-group input:disabled { opacity: 0.55; }
    .jb-num-addon {
      display: inline-flex; align-items: center; justify-content: center; padding: 0 8px;
      font-size: 0.71rem; font-weight: 700; color: var(--jb-muted);
      background: rgba(148, 163, 184, 0.09); border-left: 1px solid var(--jb-border); white-space: nowrap;
    }
    .jb-num-sep {
      display: inline-flex; align-items: center; padding: 0 6px; font-size: 0.74rem; color: var(--jb-muted);
      border-left: 1px solid var(--jb-border); border-right: 1px solid var(--jb-border);
    }

    .jb-table-wrap { width: 100%; overflow-x: auto; }
    .jb-table { width: 100%; border-collapse: collapse; font-size: 0.81rem; }
    .jb-table thead th {
      padding: 11px 16px; font-size: 0.69rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;
      color: var(--jb-muted); background: var(--jb-soft); border-bottom: 1px solid var(--jb-border); white-space: nowrap;
      text-align: left;
    }
    .jb-table thead th.text-end { text-align: right; }
    .jb-table tbody td {
      padding: 12px 16px; border-bottom: 1px solid var(--jb-border); vertical-align: middle; color: var(--jb-text);
    }
    .jb-table tbody tr:hover { background: var(--jb-hover); }
    .jb-table tbody tr:last-child td { border-bottom: none; }
    .jb-cell-primary { font-weight: 700; color: var(--jb-text); font-size: 0.82rem; }
    .jb-cell-sub { font-size: 0.72rem; color: var(--jb-muted); margin-top: 2px; }
    .jb-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 36px 16px; color: var(--jb-muted); font-size: 0.82rem; }
    .jb-empty i { font-size: 1.35rem; opacity: 0.55; }

    /* ===== METER, SPARKLINE & FORM GRID ===== */
    .jb-meter-track { height: 6px; border-radius: 999px; background: rgba(148, 163, 184, 0.22); overflow: hidden; margin: 5px 0 2px; }
    .jb-meter-fill { height: 100%; border-radius: 999px; background: var(--jb-accent); transition: width 0.3s ease; }
    .jb-meter-fill.is-danger { background: var(--jb-danger); }
    .jb-meter-fill.is-ok { background: var(--jb-success); }

    .jb-spark-wrap {
      background: var(--jb-soft); border: 1px solid var(--jb-border); border-radius: 12px; padding: 14px 16px;
    }
    .jb-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; font-size: 0.74rem; color: var(--jb-muted); }
    .jb-legend-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; margin-right: 5px; }

    .jb-form-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
    .jb-field { display: flex; flex-direction: column; gap: 6px; }
    .jb-field label { font-size: 0.73rem; font-weight: 700; color: var(--jb-secondary); }

    .jb-switch-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 14px; }
    .jb-switch-card {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 12px 14px; border-radius: 12px; background: var(--jb-soft); border: 1px solid var(--jb-border);
    }
    .jb-switch-card strong { display: block; font-size: 0.8rem; color: var(--jb-text); }
    .jb-switch-card span { display: block; font-size: 0.72rem; color: var(--jb-muted); margin-top: 2px; }

    .jb-panel-foot {
      padding: 14px 18px; border-top: 1px solid var(--jb-border); background: var(--jb-soft);
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
    }

    .jb-err-detail-box {
      padding: 14px 18px; background: var(--jb-soft);
      border-left: 3px solid var(--jb-danger);
    }

    @media (max-width: 1199px) {
      .jb-pulse-4, .jb-hub-grid-2, .jb-hub-grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .jb-form-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 767px) {
      .jb-pulse-4, .jb-hub-grid-2, .jb-hub-grid-3, .jb-form-grid, .jb-switch-grid { grid-template-columns: 1fr; }
    }
  `],
  template: `
    <div class="jb-shell">
      <!-- ===== 1. MAIN HUB HEADER (SHOWN ONLY ON HUB) ===== -->
      <header class="jb-hub-header" *ngIf="activeSection() === 'HUB'">
        <div>
          <div class="jb-title-row">
            <h5 class="jb-title">Trung tâm Job Service &amp; Điều tiết Tài nguyên Cụm</h5>
            <span class="jb-pill is-accent">{{ canEdit ? 'Toàn quyền' : 'Chỉ xem' }}</span>
            <span *ngIf="serviceOffline()" class="jb-pill is-danger">
              <span class="jb-dot err"></span>Mất kết nối (:8085)
            </span>
            <span *ngIf="!serviceOffline() && status() as st" class="jb-pill"
                  [class.is-ok]="st.state === 'RUNNING'"
                  [class.is-warn]="st.state === 'THROTTLED'"
                  [class.is-danger]="st.state === 'SAFE_MODE'">
              <span class="jb-dot"
                    [class.on]="st.state === 'RUNNING'"
                    [class.warn]="st.state === 'THROTTLED'"
                    [class.err]="st.state === 'SAFE_MODE'"></span>
              {{ st.state === 'RUNNING' ? 'Đang chạy (ON)' : st.state === 'SAFE_MODE' ? 'Safe-Mode (Đã tắt)' : st.state === 'THROTTLED' ? 'Đang giới hạn' : 'Đang tắt (OFF)' }}
            </span>
          </div>
          <p class="jb-subtitle">
            <ng-container *ngIf="serviceOffline(); else onlineSubTpl">
              Không kết nối được tới dịch vụ nền job-service (cổng 8085).
            </ng-container>
            <ng-template #onlineSubTpl>
              <ng-container *ngIf="fleet()?.hardware as hw; else statusMsgTpl">
                Máy chủ: <strong>{{ formatGb(hw.totalPhysicalRamMb) }} GB RAM</strong> · <strong>{{ hw.cpuCores }} CPU</strong> ({{ hw.osName }} {{ hw.osArch }}) · Chọn phân hệ bên dưới để điều tiết tài nguyên hoặc theo dõi Auto-Job.
              </ng-container>
              <ng-template #statusMsgTpl>
                {{ status()?.stateMessage || 'Chọn phân hệ bên dưới để quản lý cụm Microservices, Auto-Job và Safe-Mode.' }}
              </ng-template>
            </ng-template>
          </p>
        </div>

        <div class="jb-top-actions">
          <button *ngIf="canEdit" type="button"
                  class="jb-btn"
                  [ngClass]="status()?.engineEnabled ? 'jb-btn-ghost' : 'jb-btn-primary'"
                  [disabled]="isToggling() || serviceOffline() || !status()"
                  (click)="toggleEngine()">
            <i class="fas" [ngClass]="isToggling() ? 'fa-spinner fa-spin' : (status()?.engineEnabled ? 'fa-power-off' : 'fa-play')"></i>
            <span>{{ status()?.engineEnabled ? 'Tắt Job Service' : 'Bật Job Service' }}</span>
          </button>

          <button *ngIf="canEdit" type="button" class="jb-btn jb-btn-ghost"
                  [disabled]="isRunningGc() || serviceOffline()" (click)="triggerGc()">
            <i class="fas" [ngClass]="isRunningGc() ? 'fa-spinner fa-spin' : 'fa-broom'"></i>
            <span>Dọn RAM (GC)</span>
          </button>

          <button type="button" class="jb-btn jb-btn-ghost" (click)="toggleAutoRefresh()">
            <span class="jb-dot" [class.on]="autoRefreshEnabled()"></span>
            <span>Auto 5s: {{ autoRefreshEnabled() ? 'ON' : 'OFF' }}</span>
          </button>

          <button type="button" class="jb-btn jb-btn-ghost"
                  [disabled]="isLoading() || isLoadingFleet()" (click)="refreshAll()">
            <i class="fas fa-rotate" [class.fa-spin]="isLoading() || isLoadingFleet()"></i>
            <span>Làm mới</span>
          </button>
        </div>
      </header>

      <!-- ===== 2. DEDICATED SUB-PAGE BREADCRUMB HEADER ===== -->
      <header class="jb-subbar" *ngIf="activeSection() !== 'HUB'">
        <div class="jb-subbar-left">
          <button type="button" class="jb-back-btn" (click)="backToHub()">
            <i class="fas fa-arrow-left"></i>
            <span>Job Service</span>
          </button>
          <span class="jb-crumb-sep">/</span>
          <div class="jb-subbar-heading">
            <div class="jb-subbar-title">
              <i class="fas" [ngClass]="getActiveSectionMeta().icon"></i>
              <strong>{{ getActiveSectionMeta().title }}</strong>
            </div>
            <div class="jb-subbar-sub">{{ getActiveSectionMeta().subtitle }}</div>
          </div>
        </div>

        <div class="jb-subbar-right">
          <span *ngIf="!serviceOffline() && status() as st" class="jb-pill"
                [class.is-ok]="st.state === 'RUNNING'"
                [class.is-warn]="st.state === 'THROTTLED'"
                [class.is-danger]="st.state === 'SAFE_MODE'">
            <span class="jb-dot"
                  [class.on]="st.state === 'RUNNING'"
                  [class.warn]="st.state === 'THROTTLED'"
                  [class.err]="st.state === 'SAFE_MODE'"></span>
            {{ st.state === 'RUNNING' ? 'Engine ON' : st.state }}
          </span>

          <button *ngIf="canEdit" type="button"
                  class="jb-btn jb-btn-sm"
                  [ngClass]="status()?.engineEnabled ? 'jb-btn-ghost' : 'jb-btn-primary'"
                  [disabled]="isToggling() || serviceOffline() || !status()"
                  (click)="toggleEngine()">
            <i class="fas" [ngClass]="isToggling() ? 'fa-spinner fa-spin' : (status()?.engineEnabled ? 'fa-power-off' : 'fa-play')"></i>
            <span>{{ status()?.engineEnabled ? 'Tắt Engine' : 'Bật Engine' }}</span>
          </button>

          <button *ngIf="canEdit && activeSection() === 'ENGINE_SAFEMODE'" type="button"
                  class="jb-btn jb-btn-ghost jb-btn-sm"
                  [disabled]="isRunningGc() || serviceOffline()" (click)="triggerGc()">
            <i class="fas" [ngClass]="isRunningGc() ? 'fa-spinner fa-spin' : 'fa-broom'"></i>
            <span>Dọn RAM</span>
          </button>

          <button type="button" class="jb-btn jb-btn-ghost jb-btn-sm" (click)="toggleAutoRefresh()">
            <span class="jb-dot" [class.on]="autoRefreshEnabled()"></span>
            <span>Auto 5s</span>
          </button>

          <button type="button" class="jb-btn jb-btn-ghost jb-btn-sm"
                  [disabled]="isLoading() || isLoadingFleet()" (click)="refreshAll()">
            <i class="fas fa-rotate" [class.fa-spin]="isLoading() || isLoadingFleet()"></i>
            <span>Làm mới</span>
          </button>
        </div>
      </header>

      <!-- ===== OFFLINE NOTICE BANNER (WHEN :8085 IS DOWN) ===== -->
      <div *ngIf="serviceOffline()" class="jb-offline-banner">
        <div class="jb-offline-left">
          <div class="jb-offline-ico">
            <i class="fas fa-plug-circle-xmark"></i>
          </div>
          <div>
            <div class="jb-offline-title">Job Service (:8085) hiện đang tắt — tạm dừng tự động tải để tránh treo trang</div>
            <div class="jb-offline-desc">
              Dịch vụ nền <code class="font-monospace">job-service</code> trên cổng <strong>8085</strong> chưa được khởi chạy, nên dữ liệu Fleet RAM, Auto-Job và Lịch sử Job tạm thời chưa khả dụng.
              Hệ thống đã tự động tạm ngưng vòng lặp 5s (sẽ chỉ kiểm tra lại mỗi 30s hoặc khi bạn bấm <strong>Thử kết nối lại</strong>).
            </div>
          </div>
        </div>
        <button type="button" class="jb-btn jb-btn-primary" [disabled]="isLoading()" (click)="refreshAll(true)">
          <i class="fas" [ngClass]="isLoading() ? 'fa-spinner fa-spin' : 'fa-rotate-right'"></i>
          <span>Thử kết nối lại</span>
        </button>
      </div>

      <!-- ======================================================================
           MAIN HUB VIEW: 4-METRIC PULSE STRIP + GROUPED BOX LAUNCHPAD
           ====================================================================== -->
      <ng-container *ngIf="activeSection() === 'HUB'">
        <!-- 4-Metric Executive Pulse Strip (Clickable) -->
        <section class="jb-pulse-4">
          <button type="button" class="jb-pulse-card" (click)="openSection('FLEET')">
            <span class="jb-pulse-lbl">Cụm Microservices</span>
            <strong class="jb-num" [class.jb-text-success]="fleet()?.hardware?.onlineServiceCount === fleet()?.hardware?.totalServiceCount && (fleet()?.hardware?.totalServiceCount || 0) > 0">
              {{ fleet()?.hardware?.onlineServiceCount ?? '—' }} / {{ fleet()?.hardware?.totalServiceCount ?? '—' }} online
            </strong>
            <small class="jb-num">
              RAM dùng thực tế: {{ fleet()?.hardware?.liveTotalUsedHeapMb ?? 0 }} MB · Máy {{ formatGb(fleet()?.hardware?.totalPhysicalRamMb || 0) }} GB
            </small>
          </button>

          <button type="button" class="jb-pulse-card" [class.is-alert]="fleet()?.hardware?.exceedsSafeHardwareBudget"
                  (click)="openSection('FLEET')">
            <span class="jb-pulse-lbl">Ngân sách Heap toàn cụm</span>
            <strong class="jb-num" [class.jb-text-danger]="fleet()?.hardware?.exceedsSafeHardwareBudget">
              {{ fleet()?.hardware?.configuredTotalMaxRamMb ?? 0 }} / {{ fleet()?.hardware?.safeTotalHeapBudgetMb ?? 0 }} MB
            </strong>
            <small class="jb-num">
              Tỷ lệ {{ fleet()?.hardware?.budgetUsagePercent ?? 0 }}% · Min {{ fleet()?.hardware?.configuredTotalMinRamMb ?? 0 }} MB · Meta {{ fleet()?.hardware?.configuredTotalMetaspaceMb ?? 0 }} MB
            </small>
          </button>

          <button type="button" class="jb-pulse-card" (click)="openSection('ENGINE_SAFEMODE')">
            <span class="jb-pulse-lbl">Job Engine RAM &amp; CPU</span>
            <strong class="jb-num">
              {{ status()?.usedRamMb ?? 0 }} / {{ status()?.effectiveRamLimitMb ?? 0 }} MB
            </strong>
            <small class="jb-num">
              Heap {{ status()?.ramUsagePercent ?? 0 }}% · CPU Job {{ status()?.processCpuPercent ?? 0 }}% · CPU Máy {{ status()?.systemCpuPercent ?? 0 }}%
            </small>
          </button>

          <button type="button" class="jb-pulse-card" [class.is-alert]="failedScheduledJobsCount() > 0 || failedJobHistoryCount() > 0"
                  (click)="openSection('AUTO_JOBS')">
            <span class="jb-pulse-lbl">Luồng Auto-Job Định kỳ</span>
            <strong class="jb-num jb-text-accent">
              {{ enabledScheduledJobsCount() }} / {{ scheduledJobs().length }} đang bật
            </strong>
            <small class="jb-num">
              {{ failedScheduledJobsCount() > 0 ? (failedScheduledJobsCount() + ' luồng lỗi gần nhất') : 'Tất cả luồng ổn định' }} · {{ jobHistory().length }} lịch sử batch
            </small>
          </button>
        </section>

        <!-- GROUP 1: VẬN HÀNH CỤM & TỰ ĐỘNG HÓA (2 LARGE BOXES) -->
        <div class="jb-hub-section">
          <div class="jb-hub-section-head">
            <span class="jb-hub-section-title">Vận hành Cụm &amp; Tự động hóa</span>
            <span class="jb-hub-section-hint">Điều phối 8 Microservices, phân bổ RAM Min/Max và kiểm soát luồng Auto-Job chạy ngầm</span>
          </div>

          <section class="jb-hub-grid jb-hub-grid-2">
            <!-- Box 1: Fleet Services & RAM -->
            <button type="button" class="jb-hub-box" (click)="openSection('FLEET')">
              <div class="jb-hub-top">
                <span class="jb-hub-ico is-accent"><i class="fas fa-server"></i></span>
                <span class="jb-pill jb-num"
                      [class.is-ok]="(fleet()?.hardware?.onlineServiceCount || 0) > 0 && !fleet()?.hardware?.exceedsSafeHardwareBudget"
                      [class.is-warn]="fleet()?.hardware?.exceedsSafeHardwareBudget">
                  {{ fleet()?.hardware ? (fleet()!.hardware.onlineServiceCount + '/' + fleet()!.hardware.totalServiceCount + ' Online') : 'Đang tải...' }}
                </span>
              </div>
              <h6 class="jb-hub-title">Microservices &amp; Phân bổ RAM Cụm</h6>
              <p class="jb-hub-desc">
                Giám sát trạng thái trực tiếp các service, điều chỉnh Min/Max Heap (-Xms/-Xmx), Metaspace, Auto-Tune tài nguyên, đồng bộ cấu hình và Start/Stop/Restart tiến trình.
              </p>
              <div class="jb-hub-foot jb-num">
                <span>
                  Heap thực: <strong>{{ fleet()?.hardware?.liveTotalUsedHeapMb ?? 0 }} MB</strong> ·
                  Ngân sách: <strong>{{ fleet()?.hardware?.budgetUsagePercent ?? 0 }}%</strong>
                </span>
                <span class="jb-hub-cta">Mở mục <i class="fas fa-arrow-right jb-hub-arrow"></i></span>
              </div>
            </button>

            <!-- Box 2: Scheduled Auto-Jobs -->
            <button type="button" class="jb-hub-box" (click)="openSection('AUTO_JOBS')">
              <div class="jb-hub-top">
                <span class="jb-hub-ico is-success"><i class="fas fa-clock"></i></span>
                <span class="jb-pill jb-num" [class.is-ok]="enabledScheduledJobsCount() > 0" [class.is-warn]="failedScheduledJobsCount() > 0">
                  {{ enabledScheduledJobsCount() }}/{{ scheduledJobs().length }} Đang bật
                </span>
              </div>
              <h6 class="jb-hub-title">Luồng Auto-Job Định kỳ</h6>
              <p class="jb-hub-desc">
                Bật/tắt từng luồng tác vụ ngầm (quyết toán Host, ăn chia No-Show, thu công nợ tiền mặt, gia hạn gói thuê bao...), chỉnh chu kỳ chạy theo giây và kích hoạt chạy ngay.
              </p>
              <div class="jb-hub-foot jb-num">
                <span>
                  <strong>{{ scheduledJobs().length }}</strong> luồng ·
                  Lỗi gần nhất: <strong [class.jb-text-danger]="failedScheduledJobsCount() > 0">{{ failedScheduledJobsCount() }}</strong>
                </span>
                <span class="jb-hub-cta">Mở mục <i class="fas fa-arrow-right jb-hub-arrow"></i></span>
              </div>
            </button>
          </section>
        </div>

        <!-- GROUP 2: GIÁM SÁT, BẢO VỆ & KIỂM TOÁN (3 BOXES) -->
        <div class="jb-hub-section">
          <div class="jb-hub-section-head">
            <span class="jb-hub-section-title">Giám sát, Bảo vệ &amp; Kiểm toán Hệ thống</span>
            <span class="jb-hub-section-hint">Biểu đồ tài nguyên thời gian thực, cơ chế phanh Safe-Mode, lịch sử batch và nhật ký truy vết</span>
          </div>

          <section class="jb-hub-grid jb-hub-grid-3">
            <!-- Box 3: Realtime Chart & Safe-Mode -->
            <button type="button" class="jb-hub-box" (click)="openSection('ENGINE_SAFEMODE')">
              <div class="jb-hub-top">
                <span class="jb-hub-ico is-info"><i class="fas fa-chart-line"></i></span>
                <span class="jb-pill" [class.is-ok]="form.autoSafeModeEnabled" [class.is-warn]="!form.autoSafeModeEnabled">
                  Safe-Mode {{ form.autoSafeModeEnabled ? 'ON' : 'OFF' }}
                </span>
              </div>
              <h6 class="jb-hub-title">Biểu đồ Realtime &amp; Safe-Mode</h6>
              <p class="jb-hub-desc">
                Theo dõi biểu đồ RAM Heap, Process CPU &amp; System CPU trực tiếp, nạp preset ECO/BALANCED/HIGH và cấu hình ngưỡng tự ngắt chống quá tải.
              </p>
              <div class="jb-hub-foot jb-num">
                <span>Ngưỡng: <strong>{{ form.maxHeapUsagePercent }}% RAM</strong> · <strong>{{ form.maxCpuLoadPercent }}% CPU</strong></span>
                <i class="fas fa-arrow-right jb-hub-arrow"></i>
              </div>
            </button>

            <!-- Box 4: Job Execution History -->
            <button type="button" class="jb-hub-box" (click)="openSection('HISTORY')">
              <div class="jb-hub-top">
                <span class="jb-hub-ico is-warn"><i class="fas fa-clock-rotate-left"></i></span>
                <span class="jb-pill jb-num" [class.is-warn]="failedJobHistoryCount() > 0" [class.is-ok]="failedJobHistoryCount() === 0 && jobHistory().length > 0">
                  {{ jobHistory().length }} bản ghi
                </span>
              </div>
              <h6 class="jb-hub-title">Lịch sử Thực thi Job &amp; Batch</h6>
              <p class="jb-hub-desc">
                Tra cứu tiến độ &amp; kết quả tác vụ batch, import Excel, mở rộng chi tiết từng dòng lỗi và dọn dẹp dữ liệu lịch sử quá hạn.
              </p>
              <div class="jb-hub-foot jb-num">
                <span>Lỗi: <strong [class.jb-text-danger]="failedJobHistoryCount() > 0">{{ failedJobHistoryCount() }}</strong> · Lưu {{ form.historyRetentionDays }} ngày</span>
                <i class="fas fa-arrow-right jb-hub-arrow"></i>
              </div>
            </button>

            <!-- Box 5: Resource Audit Logs -->
            <button type="button" class="jb-hub-box" (click)="openSection('AUDIT')">
              <div class="jb-hub-top">
                <span class="jb-hub-ico is-danger"><i class="fas fa-shield-halved"></i></span>
                <span class="jb-pill jb-num" [class.is-danger]="criticalAuditCount() > 0">
                  {{ auditLogs().length }} bản ghi
                </span>
              </div>
              <h6 class="jb-hub-title">Nhật ký Audit Tài nguyên</h6>
              <p class="jb-hub-desc">
                Truy vết mọi thao tác bật/tắt dịch vụ, điều chỉnh giới hạn RAM, kích hoạt Safe-Mode hoặc dọn lịch sử theo tài khoản &amp; mức độ nghiêm trọng.
              </p>
              <div class="jb-hub-foot jb-num">
                <span>Nghiêm trọng: <strong [class.jb-text-danger]="criticalAuditCount() > 0">{{ criticalAuditCount() }}</strong></span>
                <i class="fas fa-arrow-right jb-hub-arrow"></i>
              </div>
            </button>
          </section>
        </div>
      </ng-container>

      <!-- ======================================================================
           SUB-PAGE 1: FLEET SERVICES & RAM MIN/MAX
           ====================================================================== -->
      <ng-container *ngIf="activeSection() === 'FLEET'">
        <section class="jb-pulse-4" *ngIf="fleet()?.hardware as hw">
          <div class="jb-pulse-card is-static">
            <span class="jb-pulse-lbl">Phần cứng máy chủ</span>
            <strong class="jb-num">{{ formatGb(hw.totalPhysicalRamMb) }} GB <span style="font-size: 0.78rem; font-weight: 600; color: var(--jb-muted);">RAM</span></strong>
            <small class="jb-num">{{ hw.cpuCores }} nhân CPU · Trống {{ formatGb(hw.freePhysicalRamMb) }} GB · {{ hw.osName }}</small>
          </div>

          <div class="jb-pulse-card is-static" [class.is-alert]="hw.exceedsSafeHardwareBudget">
            <span class="jb-pulse-lbl">
              <span>Tổng Max Heap</span>
              <span class="jb-pill jb-num" [class.is-accent]="!hw.exceedsSafeHardwareBudget" [class.is-danger]="hw.exceedsSafeHardwareBudget">{{ hw.budgetUsagePercent }}%</span>
            </span>
            <strong class="jb-num">{{ hw.configuredTotalMaxRamMb }} <span style="font-size: 0.78rem; font-weight: 600; color: var(--jb-muted);">/ {{ hw.safeTotalHeapBudgetMb }} MB</span></strong>
            <div class="jb-meter-track">
              <div class="jb-meter-fill" [class.is-danger]="hw.exceedsSafeHardwareBudget" [style.width.%]="Math.min(100, hw.budgetUsagePercent)"></div>
            </div>
            <small class="jb-num">Min {{ hw.configuredTotalMinRamMb }} MB · Metaspace {{ hw.configuredTotalMetaspaceMb }} MB</small>
          </div>

          <div class="jb-pulse-card is-static">
            <span class="jb-pulse-lbl">RAM thực tế đang dùng</span>
            <strong class="jb-num">{{ hw.liveTotalUsedHeapMb }} <span style="font-size: 0.78rem; font-weight: 600; color: var(--jb-muted);">MB</span></strong>
            <small class="jb-num">Đang hoạt động: <strong style="font-size: 0.74rem;">{{ hw.onlineServiceCount }}/{{ hw.totalServiceCount }}</strong> microservices</small>
          </div>

          <div class="jb-pulse-card is-static">
            <span class="jb-pulse-lbl">Đánh giá tài nguyên</span>
            <div style="font-size: 0.76rem; line-height: 1.5; color: var(--jb-secondary); margin-top: 2px;">
              <span class="jb-dot me-1" [class.on]="!hw.exceedsSafeHardwareBudget" [class.err]="hw.exceedsSafeHardwareBudget"></span>
              {{ hw.hardwareRecommendation }}
            </div>
          </div>
        </section>

        <div class="jb-panel">
          <div class="jb-panel-head">
            <div>
              <h6 class="jb-panel-title">Phân bổ RAM Min/Max &amp; Điều khiển Microservices ({{ filteredFleetServices().length }})</h6>
              <div class="jb-panel-sub">Chỉnh trực tiếp -Xms, -Xmx, Metaspace rồi bấm Lưu từng dòng hoặc Auto-Tune toàn cụm &amp; Đồng bộ cấu hình.</div>
            </div>
            <div *ngIf="canEdit" class="d-flex flex-wrap align-items-center gap-2">
              <button type="button" class="jb-btn jb-btn-ghost jb-btn-sm" [disabled]="isAutoTuning() || serviceOffline()" (click)="autoTuneFleet('ECO')">
                Tiết kiệm (14%)
              </button>
              <button type="button" class="jb-btn jb-btn-ghost jb-btn-sm" [disabled]="isAutoTuning() || serviceOffline()" (click)="autoTuneFleet('BALANCED')">
                Cân bằng (20%)
              </button>
              <button type="button" class="jb-btn jb-btn-ghost jb-btn-sm" [disabled]="isAutoTuning() || serviceOffline()" (click)="autoTuneFleet('HIGH')">
                Hiệu năng (32%)
              </button>
              <button type="button" class="jb-btn jb-btn-primary jb-btn-sm"
                      [disabled]="isSyncingConfigs() || serviceOffline()" (click)="syncFleetConfigs()"
                      title="Ghi thẳng -Xms/-Xmx vào pom.xml, IntelliJ và docker-compose.yml">
                <i class="fas" [ngClass]="isSyncingConfigs() ? 'fa-spinner fa-spin' : 'fa-arrows-rotate'"></i>
                <span>Đồng bộ cấu hình</span>
              </button>
            </div>
          </div>

          <div class="jb-toolbar">
            <div class="jb-search-box">
              <i class="fas fa-search"></i>
              <input type="text" class="jb-input" [(ngModel)]="fleetSearchQuery" placeholder="Tìm tên service, key hoặc cổng (vd: 8084)..." />
            </div>
            <div class="jb-seg-group">
              <button type="button" class="jb-seg-btn" [class.active]="fleetStatusFilter === 'ALL'" (click)="fleetStatusFilter = 'ALL'">
                Tất cả ({{ fleetServices().length }})
              </button>
              <button type="button" class="jb-seg-btn" [class.active]="fleetStatusFilter === 'ONLINE'" (click)="fleetStatusFilter = 'ONLINE'">
                Online ({{ onlineServicesCount() }})
              </button>
              <button type="button" class="jb-seg-btn" [class.active]="fleetStatusFilter === 'OFFLINE'" (click)="fleetStatusFilter = 'OFFLINE'">
                Offline ({{ fleetServices().length - onlineServicesCount() }})
              </button>
            </div>
          </div>

          <div class="jb-table-wrap">
            <table class="jb-table">
              <thead>
                <tr>
                  <th>Microservice</th>
                  <th>Trạng thái &amp; RAM thực</th>
                  <th style="width: 118px;">Min (-Xms)</th>
                  <th style="width: 118px;">Max (-Xmx)</th>
                  <th style="width: 112px;">Metaspace</th>
                  <th style="width: 165px;">Tiến trình</th>
                  <th class="text-end" style="width: 105px;">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let svc of filteredFleetServices()">
                  <td>
                    <div class="d-flex align-items-center gap-2">
                      <span class="jb-dot" [class.on]="svc.online"></span>
                      <div>
                        <div class="jb-cell-primary">{{ svc.displayName }}</div>
                        <div class="jb-cell-sub font-monospace">{{ svc.serviceKey }} :{{ svc.port }}</div>
                      </div>
                    </div>
                  </td>

                  <td class="jb-num">
                    <ng-container *ngIf="svc.online; else offlineTpl">
                      <div style="font-size: 0.79rem;">
                        <strong>{{ svc.usedHeapMb }}M</strong> / {{ svc.actualJvmMaxMb > 0 ? (svc.actualJvmMaxMb + 'M') : 'N/A' }}
                        <span class="jb-muted"> · CPU {{ svc.cpuPercent }}%</span>
                      </div>
                      <div *ngIf="svc.jvmLimitMismatch" class="jb-cell-sub jb-text-warn">
                        Lệch trần {{ svc.maxRamMb }}M (Restart để áp dụng)
                      </div>
                    </ng-container>
                    <ng-template #offlineTpl>
                      <span class="jb-pill">Offline</span>
                    </ng-template>
                  </td>

                  <td>
                    <div class="jb-num-group">
                      <input type="number" [disabled]="!canEdit" [(ngModel)]="svc.minRamMb" min="32" max="2048" step="16">
                      <span class="jb-num-addon">M</span>
                    </div>
                  </td>

                  <td>
                    <div class="jb-num-group">
                      <input type="number" [disabled]="!canEdit" [(ngModel)]="svc.maxRamMb" min="64" max="4096" step="16">
                      <span class="jb-num-addon">M</span>
                    </div>
                  </td>

                  <td>
                    <div class="jb-num-group">
                      <input type="number" [disabled]="!canEdit" [(ngModel)]="svc.maxMetaspaceMb" min="64" max="512" step="16">
                      <span class="jb-num-addon">M</span>
                    </div>
                  </td>

                  <td>
                    <ng-container *ngIf="canEdit; else readOnlySvcState">
                      <div class="d-flex align-items-center gap-1" *ngIf="svc.serviceKey !== 'job-service'; else selfJobNote">
                        <button *ngIf="!svc.online" type="button" class="jb-btn jb-btn-primary jb-btn-sm"
                                [disabled]="actingServiceKey() === svc.serviceKey"
                                (click)="controlService(svc, 'START')">
                          <i class="fas" [ngClass]="actingServiceKey() === svc.serviceKey ? 'fa-spinner fa-spin' : 'fa-play'"></i>
                          <span>Start</span>
                        </button>
                        <button *ngIf="svc.online" type="button" class="jb-ico-btn is-danger"
                                [disabled]="actingServiceKey() === svc.serviceKey"
                                (click)="controlService(svc, 'STOP')" title="Dừng service">
                          <i class="fas" [ngClass]="actingServiceKey() === svc.serviceKey ? 'fa-spinner fa-spin' : 'fa-stop'"></i>
                        </button>
                        <button *ngIf="svc.online" type="button" class="jb-btn jb-btn-ghost jb-btn-sm"
                                [disabled]="actingServiceKey() === svc.serviceKey"
                                (click)="controlService(svc, 'RESTART')">
                          <i class="fas" [ngClass]="actingServiceKey() === svc.serviceKey ? 'fa-spinner fa-spin' : 'fa-rotate'"></i>
                          <span>Restart</span>
                        </button>
                      </div>
                      <ng-template #selfJobNote>
                        <span class="jb-pill is-accent">Nút ON/OFF trên</span>
                      </ng-template>
                    </ng-container>
                    <ng-template #readOnlySvcState>
                      <span class="jb-pill" [class.is-ok]="svc.online">{{ svc.online ? 'Đang chạy' : 'Offline' }}</span>
                    </ng-template>
                  </td>

                  <td class="text-end">
                    <div class="d-inline-flex gap-1">
                      <button *ngIf="canEdit" type="button" class="jb-ico-btn is-primary"
                              [disabled]="savingServiceKey() === svc.serviceKey || serviceOffline()" (click)="saveServicePolicy(svc)" title="Lưu cấu hình RAM">
                        <i class="fas" [ngClass]="savingServiceKey() === svc.serviceKey ? 'fa-spinner fa-spin' : 'fa-check'"></i>
                      </button>
                      <button type="button" class="jb-ico-btn"
                              (click)="copyServiceVmOptions(svc)" [title]="svc.vmOptions">
                        <i class="fas fa-copy"></i>
                      </button>
                    </div>
                  </td>
                </tr>
                <tr *ngIf="filteredFleetServices().length === 0">
                  <td colspan="7">
                    <div class="jb-empty">
                      <i class="fas" [ngClass]="isLoadingFleet() ? 'fa-spinner fa-spin' : 'fa-server'"></i>
                      <span>
                        {{ isLoadingFleet() ? 'Đang lấy thông số RAM & trạng thái các Microservices...' : (serviceOffline() ? 'Không có dữ liệu vì Job Service (:8085) đang tắt.' : 'Không tìm thấy dịch vụ nào khớp bộ lọc.') }}
                      </span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </ng-container>

      <!-- ======================================================================
           SUB-PAGE 2: SCHEDULED AUTO-JOBS (DEDICATED CLEAN MODULE)
           ====================================================================== -->
      <ng-container *ngIf="activeSection() === 'AUTO_JOBS'">
        <section class="jb-pulse-4">
          <div class="jb-pulse-card is-static">
            <span class="jb-pulse-lbl">Tổng luồng Auto-Job</span>
            <strong class="jb-num">{{ scheduledJobs().length }} luồng</strong>
            <small>Đăng ký tự động trong Job Dispatcher</small>
          </div>
          <div class="jb-pulse-card is-static">
            <span class="jb-pulse-lbl">Đang bật (ON)</span>
            <strong class="jb-num jb-text-success">{{ enabledScheduledJobsCount() }} luồng</strong>
            <small>Đang tự động quét theo chu kỳ cấu hình</small>
          </div>
          <div class="jb-pulse-card is-static">
            <span class="jb-pulse-lbl">Đang tạm tắt (OFF)</span>
            <strong class="jb-num">{{ scheduledJobs().length - enabledScheduledJobsCount() }} luồng</strong>
            <small>Không chạy định kỳ (vẫn có thể Chạy ngay)</small>
          </div>
          <div class="jb-pulse-card is-static" [class.is-alert]="failedScheduledJobsCount() > 0">
            <span class="jb-pulse-lbl">Trạng thái gần nhất</span>
            <strong class="jb-num" [class.jb-text-danger]="failedScheduledJobsCount() > 0" [class.jb-text-success]="failedScheduledJobsCount() === 0">
              {{ failedScheduledJobsCount() > 0 ? (failedScheduledJobsCount() + ' luồng lỗi') : 'Ổn định 100%' }}
            </strong>
            <small>Cập nhật tự động mỗi 5 giây khi mở trang</small>
          </div>
        </section>

        <div class="jb-panel">
          <div class="jb-panel-head">
            <div>
              <h6 class="jb-panel-title">Danh sách Luồng Auto-Job Định kỳ ({{ filteredScheduledJobs().length }})</h6>
              <div class="jb-panel-sub">Bật/tắt từng luồng, chỉnh chu kỳ giây hoặc bấm Chạy ngay để thực thi tức thì.</div>
            </div>
            <button type="button" class="jb-btn jb-btn-ghost jb-btn-sm" [disabled]="serviceOffline()" (click)="loadScheduledJobs()">
              <i class="fas fa-rotate"></i>
              <span>Tải lại luồng</span>
            </button>
          </div>

          <div class="jb-toolbar">
            <div class="jb-search-box">
              <i class="fas fa-search"></i>
              <input type="text" class="jb-input" [(ngModel)]="autoJobSearchQuery" placeholder="Tìm tên luồng, mã jobType hoặc mô tả..." />
            </div>
            <div class="jb-seg-group">
              <button type="button" class="jb-seg-btn" [class.active]="autoJobFilter === 'ALL'" (click)="autoJobFilter = 'ALL'">
                Tất cả ({{ scheduledJobs().length }})
              </button>
              <button type="button" class="jb-seg-btn" [class.active]="autoJobFilter === 'ON'" (click)="autoJobFilter = 'ON'">
                Đang bật ({{ enabledScheduledJobsCount() }})
              </button>
              <button type="button" class="jb-seg-btn" [class.active]="autoJobFilter === 'OFF'" (click)="autoJobFilter = 'OFF'">
                Đang tắt ({{ scheduledJobs().length - enabledScheduledJobsCount() }})
              </button>
            </div>
          </div>

          <div class="jb-table-wrap">
            <table class="jb-table">
              <thead>
                <tr>
                  <th>Luồng Job</th>
                  <th style="width: 90px;">Bật/Tắt</th>
                  <th style="width: 175px;">Chu kỳ (giây)</th>
                  <th style="width: 165px;">Lần chạy cuối</th>
                  <th>Kết quả &amp; Thông điệp</th>
                  <th class="text-end" style="width: 130px;">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let job of filteredScheduledJobs()">
                  <td>
                    <div class="jb-cell-primary">{{ job.displayName }}</div>
                    <div class="jb-cell-sub font-monospace">{{ job.jobType }}</div>
                    <div *ngIf="job.description" class="jb-cell-sub" style="max-width: 310px;">{{ job.description }}</div>
                  </td>
                  <td>
                    <div class="form-check form-switch mb-0">
                      <input class="form-check-input" type="checkbox" [checked]="job.enabled"
                             [disabled]="!canEdit || updatingJobType() === job.jobType || serviceOffline()"
                             (change)="canEdit && toggleSingleJob(job, $any($event.target).checked)">
                    </div>
                  </td>
                  <td>
                    <div class="d-flex align-items-center gap-1" style="max-width: 155px;">
                      <div class="jb-num-group flex-grow-1">
                        <input type="number" [disabled]="!canEdit" [(ngModel)]="job.intervalSeconds" min="30" max="86400" step="30">
                        <span class="jb-num-addon">s</span>
                      </div>
                      <button *ngIf="canEdit" type="button" class="jb-ico-btn"
                              [disabled]="updatingJobType() === job.jobType || serviceOffline()"
                              (click)="saveSingleJobInterval(job)" title="Lưu chu kỳ">
                        <i class="fas" [ngClass]="updatingJobType() === job.jobType ? 'fa-spinner fa-spin' : 'fa-check'"></i>
                      </button>
                    </div>
                  </td>
                  <td class="jb-num">
                    <div style="font-size: 0.78rem;">{{ job.lastRunAt ? formatDateTime(job.lastRunAt) : 'Chưa chạy' }}</div>
                    <div *ngIf="job.lastDurationMs !== undefined" class="jb-cell-sub">{{ job.lastDurationMs }} ms</div>
                  </td>
                  <td>
                    <span class="jb-pill"
                          [class.is-ok]="job.lastStatus === 'SUCCESS'"
                          [class.is-danger]="job.lastStatus === 'FAILED'">
                      <span class="jb-dot" [class.on]="job.lastStatus === 'SUCCESS'" [class.err]="job.lastStatus === 'FAILED'"></span>
                      {{ job.lastStatus || 'IDLE' }}
                    </span>
                    <div class="jb-cell-sub text-truncate" style="max-width: 260px;" [title]="job.lastMessage || ''">{{ job.lastMessage || '—' }}</div>
                  </td>
                  <td class="text-end">
                    <button *ngIf="canEdit" type="button" class="jb-btn jb-btn-ghost jb-btn-sm"
                            [disabled]="runningJobType() === job.jobType || serviceOffline()" (click)="runJobNow(job)">
                      <i class="fas" [ngClass]="runningJobType() === job.jobType ? 'fa-spinner fa-spin' : 'fa-play'"></i>
                      <span>Chạy ngay</span>
                    </button>
                    <span *ngIf="!canEdit" class="jb-cell-sub">Chỉ xem</span>
                  </td>
                </tr>
                <tr *ngIf="filteredScheduledJobs().length === 0">
                  <td colspan="6">
                    <div class="jb-empty">
                      <i class="fas fa-clock"></i>
                      <span>{{ serviceOffline() ? 'Không có dữ liệu vì Job Service (:8085) đang tắt.' : 'Không có luồng Auto-Job nào khớp bộ lọc.' }}</span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </ng-container>

      <!-- ======================================================================
           SUB-PAGE 3: REALTIME CHART & SAFE-MODE LIMITS
           ====================================================================== -->
      <ng-container *ngIf="activeSection() === 'ENGINE_SAFEMODE'">
        <section class="jb-pulse-4" *ngIf="status() as st">
          <div class="jb-pulse-card is-static" [class.is-alert]="st.ramUsagePercent >= form.maxHeapUsagePercent">
            <span class="jb-pulse-lbl">
              <span>RAM Heap Job Engine</span>
              <span class="jb-pill jb-num" [class.is-danger]="st.ramUsagePercent >= form.maxHeapUsagePercent" [class.is-ok]="st.ramUsagePercent < form.maxHeapUsagePercent">{{ st.ramUsagePercent }}%</span>
            </span>
            <strong class="jb-num">{{ st.usedRamMb }} / {{ st.effectiveRamLimitMb }} MB</strong>
            <div class="jb-meter-track">
              <div class="jb-meter-fill" [class.is-danger]="st.ramUsagePercent >= form.maxHeapUsagePercent" [style.width.%]="Math.min(100, st.ramUsagePercent)"></div>
            </div>
            <small class="jb-num">Committed {{ st.committedRamMb }} MB · Non-Heap {{ st.nonHeapUsedMb }} MB</small>
          </div>

          <div class="jb-pulse-card is-static">
            <span class="jb-pulse-lbl">Tải CPU Realtime</span>
            <strong class="jb-num">{{ st.processCpuPercent }}% <span style="font-size: 0.78rem; font-weight: 600; color: var(--jb-muted);">Job</span></strong>
            <small class="jb-num">System CPU: {{ st.systemCpuPercent }}% · {{ st.availableProcessors }} nhân CPU</small>
          </div>

          <div class="jb-pulse-card is-static">
            <span class="jb-pulse-lbl">Worker Pool &amp; Tác vụ</span>
            <strong class="jb-num">{{ st.activeJobs }} / {{ st.maxConcurrentJobs }} job</strong>
            <small class="jb-num">Threads: {{ st.activeWorkerThreads }}/{{ st.workerPoolSize }} · Queue: {{ st.workerQueueSize }}</small>
          </div>

          <div class="jb-pulse-card is-static" [class.is-alert]="(st.consecutiveOverloadStrikes || 0) > 0">
            <span class="jb-pulse-lbl">Overload Streak &amp; Uptime</span>
            <strong class="jb-num">{{ st.consecutiveOverloadStrikes || 0 }} / {{ st.config.safeModeTriggerStrikes || 3 }} lần</strong>
            <small class="jb-num">Uptime: {{ formatUptime(st.uptimeSeconds) }} · Phanh: {{ st.throttledCount }} lần</small>
          </div>
        </section>

        <!-- Realtime Chart Panel -->
        <div class="jb-panel">
          <div class="jb-panel-head">
            <div>
              <h6 class="jb-panel-title">Biểu đồ RAM &amp; CPU Realtime ({{ metricsHistory().length }} mẫu gần nhất)</h6>
              <div class="jb-panel-sub">Tự động cập nhật mỗi 5 giây cùng đường ngưỡng cảnh báo Safe-Mode.</div>
            </div>
            <div class="jb-legend">
              <span><span class="jb-legend-dot" style="background: #6366f1;"></span>RAM Heap (%)</span>
              <span><span class="jb-legend-dot" style="background: #38bdf8;"></span>Process CPU (%)</span>
              <span><span class="jb-legend-dot" style="background: #94a3b8;"></span>System CPU (%)</span>
              <span><span class="jb-legend-dot" style="background: #ef4444;"></span>Ngưỡng phanh ({{ form.maxHeapUsagePercent }}%)</span>
            </div>
          </div>

          <div class="jb-panel-body">
            <div class="jb-spark-wrap">
              <svg viewBox="0 0 600 140" class="w-100" style="height: 145px; display: block;">
                <line x1="0" y1="25" x2="600" y2="25" stroke="rgba(148,163,184,0.18)" stroke-dasharray="4 4"></line>
                <line x1="0" y1="68" x2="600" y2="68" stroke="rgba(148,163,184,0.18)" stroke-dasharray="4 4"></line>
                <line x1="0" y1="112" x2="600" y2="112" stroke="rgba(148,163,184,0.18)" stroke-dasharray="4 4"></line>
                <line x1="0" [attr.y1]="126 - (form.maxHeapUsagePercent * 1.1)" x2="600" [attr.y2]="126 - (form.maxHeapUsagePercent * 1.1)"
                      stroke="rgba(239,68,68,0.55)" stroke-dasharray="6 3"></line>
                <polyline *ngIf="ramChartPoints()" [attr.points]="ramChartPoints()" fill="none" stroke="#6366f1" stroke-width="2.5" stroke-linejoin="round"></polyline>
                <polyline *ngIf="sysCpuChartPoints()" [attr.points]="sysCpuChartPoints()" fill="none" stroke="#94a3b8" stroke-width="1.6" stroke-dasharray="3 2"></polyline>
                <polyline *ngIf="procCpuChartPoints()" [attr.points]="procCpuChartPoints()" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linejoin="round"></polyline>
              </svg>
              <div class="d-flex justify-content-between flex-wrap gap-2 mt-2 jb-num" style="font-size: 0.74rem; color: var(--jb-muted);">
                <span>Đường nét đứt đỏ: Ngưỡng phanh RAM {{ form.maxHeapUsagePercent }}%</span>
                <span *ngIf="status() as st">
                  RAM: <strong style="color: var(--jb-text);">{{ st.usedRamMb }}/{{ st.effectiveRamLimitMb }} MB ({{ st.ramUsagePercent }}%)</strong> ·
                  CPU Job: <strong style="color: var(--jb-text);">{{ st.processCpuPercent }}%</strong> ·
                  CPU Máy: <strong style="color: var(--jb-text);">{{ st.systemCpuPercent }}%</strong>
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Runtime Config & Safe-Mode Panel -->
        <div class="jb-panel">
          <div class="jb-panel-head">
            <div>
              <h6 class="jb-panel-title">Giới hạn Tài nguyên &amp; Auto Safe-Mode</h6>
              <div class="jb-panel-sub">Áp dụng tức thì cho Job Engine mà không cần khởi động lại toàn hệ thống.</div>
            </div>
            <div *ngIf="canEdit" class="d-flex flex-wrap gap-2">
              <button type="button" class="jb-btn jb-btn-ghost jb-btn-sm" (click)="applyPreset('ECO')">Tiết kiệm (192M)</button>
              <button type="button" class="jb-btn jb-btn-ghost jb-btn-sm" (click)="applyPreset('BALANCED')">Cân bằng (256M)</button>
              <button type="button" class="jb-btn jb-btn-ghost jb-btn-sm" (click)="applyPreset('HIGH')">Hiệu năng (512M)</button>
            </div>
          </div>

          <div class="jb-panel-body">
            <fieldset [disabled]="!canEdit" class="border-0 p-0 m-0">
              <div class="jb-form-grid">
                <div class="jb-field">
                  <label>Max RAM Job Service</label>
                  <div class="jb-num-group">
                    <input type="number" [(ngModel)]="form.maxRamMb" min="64" max="4096" step="32">
                    <span class="jb-num-addon">MB</span>
                  </div>
                </div>
                <div class="jb-field">
                  <label>Ngưỡng % RAM phanh</label>
                  <div class="jb-num-group">
                    <input type="number" [(ngModel)]="form.maxHeapUsagePercent" min="40" max="95" step="5">
                    <span class="jb-num-addon">%</span>
                  </div>
                </div>
                <div class="jb-field">
                  <label>Ngưỡng % CPU tối đa</label>
                  <div class="jb-num-group">
                    <input type="number" [(ngModel)]="form.maxCpuLoadPercent" min="20" max="95" step="5">
                    <span class="jb-num-addon">%</span>
                  </div>
                </div>
                <div class="jb-field">
                  <label>Chu kỳ Dispatcher</label>
                  <div class="jb-num-group">
                    <input type="number" [(ngModel)]="form.dispatcherTickSeconds" min="15" max="600" step="15">
                    <span class="jb-num-addon">giây</span>
                  </div>
                </div>

                <div class="jb-field">
                  <label>Job song song tối đa</label>
                  <div class="jb-num-group">
                    <input type="number" [(ngModel)]="form.maxConcurrentJobs" min="1" max="16">
                    <span class="jb-num-addon">job</span>
                  </div>
                </div>
                <div class="jb-field">
                  <label>Worker Core / Max Threads</label>
                  <div class="jb-num-group">
                    <input type="number" [(ngModel)]="form.workerCoreThreads" min="1" max="16">
                    <span class="jb-num-sep">/</span>
                    <input type="number" [(ngModel)]="form.workerMaxThreads" min="1" max="32">
                  </div>
                </div>
                <div class="jb-field">
                  <label>Số lần quá tải bật Safe-Mode</label>
                  <div class="jb-num-group">
                    <input type="number" [(ngModel)]="form.safeModeTriggerStrikes" min="2" max="20">
                    <span class="jb-num-addon">lần</span>
                  </div>
                </div>
                <div class="jb-field">
                  <label>Tự dọn lịch sử DB sau</label>
                  <div class="jb-num-group">
                    <input type="number" [(ngModel)]="form.historyRetentionDays" min="1" max="365">
                    <span class="jb-num-addon">ngày</span>
                  </div>
                </div>
              </div>

              <div class="jb-switch-grid">
                <label class="jb-switch-card" for="safeModeSwitch">
                  <div>
                    <strong>Bật Auto Safe-Mode</strong>
                    <span>Tự động tắt Job Service nếu vượt ngưỡng RAM/CPU liên tiếp theo số lần cấu hình.</span>
                  </div>
                  <div class="form-check form-switch mb-0">
                    <input class="form-check-input" type="checkbox" id="safeModeSwitch" [(ngModel)]="form.autoSafeModeEnabled">
                  </div>
                </label>

                <label class="jb-switch-card" for="pauseBatchSwitch">
                  <div>
                    <strong>Chặn Import Excel / Batch khi tắt Engine</strong>
                    <span>Từ chối nhận batch job mới khi Job Service đang ở trạng thái STOPPED hoặc SAFE_MODE.</span>
                  </div>
                  <div class="form-check form-switch mb-0">
                    <input class="form-check-input" type="checkbox" id="pauseBatchSwitch" [(ngModel)]="form.pauseBatchJobsWhenStopped">
                  </div>
                </label>
              </div>
            </fieldset>
          </div>

          <div *ngIf="canEdit" class="jb-panel-foot">
            <span class="jb-cell-sub">
              <ng-container *ngIf="form.updatedAt">Cập nhật lần cuối: {{ formatDateTime(form.updatedAt) }} bởi <strong>{{ form.updatedBy || 'system' }}</strong></ng-container>
              <ng-container *ngIf="!form.updatedAt">Thay đổi sẽ được lưu xuống cơ sở dữ liệu và áp dụng ngay.</ng-container>
            </span>
            <button type="button" class="jb-btn jb-btn-primary"
                    [disabled]="isSavingConfig() || serviceOffline()" (click)="saveResourceConfig()">
              <i class="fas" [ngClass]="isSavingConfig() ? 'fa-spinner fa-spin' : 'fa-check'"></i>
              <span>Lưu &amp; Áp dụng</span>
            </button>
          </div>
        </div>
      </ng-container>

      <!-- ======================================================================
           SUB-PAGE 4: JOB EXECUTION HISTORY
           ====================================================================== -->
      <ng-container *ngIf="activeSection() === 'HISTORY'">
        <div class="jb-panel">
          <div class="jb-panel-head">
            <div>
              <h6 class="jb-panel-title">Lịch sử Thực thi Job &amp; Batch ({{ filteredJobHistory().length }})</h6>
              <div class="jb-panel-sub">Sắp xếp mới nhất trước · Hỗ trợ xem chi tiết từng dòng lỗi import &amp; dọn rác lịch sử cũ.</div>
            </div>
            <div class="d-flex flex-wrap align-items-center gap-2">
              <button *ngIf="canEdit" type="button" class="jb-btn jb-btn-danger-soft jb-btn-sm"
                      [disabled]="isCleaningDb() || serviceOffline()" (click)="runHistoryCleanup()">
                <i class="fas" [ngClass]="isCleaningDb() ? 'fa-spinner fa-spin' : 'fa-trash-can'"></i>
                <span>Dọn lịch sử &gt; {{ form.historyRetentionDays }} ngày</span>
              </button>
              <button type="button" class="jb-btn jb-btn-ghost jb-btn-sm" [disabled]="serviceOffline()" (click)="loadJobHistory()">
                <i class="fas fa-rotate"></i>
                <span>Tải lại</span>
              </button>
            </div>
          </div>

          <div class="jb-toolbar">
            <div class="jb-search-box">
              <i class="fas fa-search"></i>
              <input type="text" class="jb-input" [(ngModel)]="historySearchQuery" (ngModelChange)="historyPageIndex.set(0)"
                     placeholder="Tìm mã job, loại job, người chạy hoặc tên file..." />
            </div>
            <div class="jb-seg-group">
              <button type="button" class="jb-seg-btn" [class.active]="historyStatusFilter === 'ALL'"
                      (click)="historyStatusFilter = 'ALL'; historyPageIndex.set(0)">Tất cả</button>
              <button type="button" class="jb-seg-btn" [class.active]="historyStatusFilter === 'COMPLETED'"
                      (click)="historyStatusFilter = 'COMPLETED'; historyPageIndex.set(0)">COMPLETED</button>
              <button type="button" class="jb-seg-btn" [class.active]="historyStatusFilter === 'FAILED'"
                      (click)="historyStatusFilter = 'FAILED'; historyPageIndex.set(0)">FAILED</button>
              <button type="button" class="jb-seg-btn" [class.active]="historyStatusFilter === 'PROCESSING'"
                      (click)="historyStatusFilter = 'PROCESSING'; historyPageIndex.set(0)">PROCESSING</button>
            </div>
          </div>

          <div class="jb-table-wrap">
            <table class="jb-table">
              <thead>
                <tr>
                  <th>Mã Job &amp; Loại</th>
                  <th>Người chạy</th>
                  <th>Trạng thái</th>
                  <th>Kết quả</th>
                  <th>Thời lượng</th>
                  <th>Thời gian</th>
                  <th class="text-end">Chi tiết lỗi</th>
                </tr>
              </thead>
              <tbody>
                <ng-container *ngFor="let item of paginatedJobHistory()">
                  <tr>
                    <td>
                      <div class="jb-cell-primary font-monospace">{{ item.jobCode }}</div>
                      <div class="jb-cell-sub">{{ item.jobType }} · {{ item.fileName || '—' }}</div>
                    </td>
                    <td style="font-size: 0.78rem;">{{ item.agentUsername }} <span class="jb-muted">(Prop #{{ item.propertyId }})</span></td>
                    <td>
                      <span class="jb-pill"
                            [class.is-ok]="item.status === 'COMPLETED'"
                            [class.is-danger]="item.status === 'FAILED'"
                            [class.is-warn]="item.status === 'PROCESSING'">
                        <span class="jb-dot" [class.on]="item.status === 'COMPLETED'" [class.err]="item.status === 'FAILED'" [class.warn]="item.status === 'PROCESSING'"></span>
                        {{ item.status }}
                      </span>
                    </td>
                    <td class="jb-num" style="font-size: 0.78rem;">
                      <div>OK: <strong class="jb-text-success">{{ item.successCount }}</strong> · Lỗi: <strong [class.jb-text-danger]="item.failedCount > 0">{{ item.failedCount }}</strong> / {{ item.totalRecords }}</div>
                      <div *ngIf="item.errorSummary" class="jb-cell-sub jb-text-danger text-truncate" style="max-width: 240px;" [title]="item.errorSummary">{{ item.errorSummary }}</div>
                    </td>
                    <td class="jb-num jb-muted" style="font-size: 0.78rem;">{{ item.executionTimeMs || 0 }} ms</td>
                    <td class="jb-num jb-muted" style="font-size: 0.78rem; white-space: nowrap;">{{ formatDateTime(item.createdAt) }}</td>
                    <td class="text-end">
                      <button *ngIf="item.errorDetails && item.errorDetails.length > 0"
                              type="button" class="jb-btn jb-btn-danger-soft jb-btn-sm"
                              (click)="toggleErrorExpand(item.jobCode)">
                        <i class="fas" [ngClass]="expandedJobCode() === item.jobCode ? 'fa-chevron-up' : 'fa-chevron-down'"></i>
                        <span>{{ item.errorDetails.length }} dòng lỗi</span>
                      </button>
                      <span *ngIf="!item.errorDetails || item.errorDetails.length === 0" class="jb-muted">—</span>
                    </td>
                  </tr>
                  <tr *ngIf="expandedJobCode() === item.jobCode && item.errorDetails?.length">
                    <td colspan="7" style="padding: 0;">
                      <div class="jb-err-detail-box">
                        <div class="jb-cell-primary mb-2">Chi tiết lỗi từng dòng ({{ item.jobCode }}):</div>
                        <div *ngFor="let err of item.errorDetails" class="jb-cell-sub font-monospace mb-1">
                          • Dòng <strong>#{{ err.rowNumber }}</strong> [{{ err.identifier }}] — Cột <strong>{{ err.field }}</strong>: {{ err.errorMessage }} ("{{ err.rawValue }}")
                        </div>
                      </div>
                    </td>
                  </tr>
                </ng-container>
                <tr *ngIf="filteredJobHistory().length === 0">
                  <td colspan="7">
                    <div class="jb-empty">
                      <i class="fas fa-clock-rotate-left"></i>
                      <span>Chưa có bản ghi lịch sử thực thi job nào khớp bộ lọc.</span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <app-table-pagination
            [totalItems]="filteredJobHistory().length"
            [pageIndex]="historyPageIndex()"
            [pageSize]="historyPageSize()"
            itemLabel="bản ghi job"
            (pageIndexChange)="historyPageIndex.set($event)"
            (pageSizeChange)="historyPageSize.set($event); historyPageIndex.set(0)">
          </app-table-pagination>
        </div>
      </ng-container>

      <!-- ======================================================================
           SUB-PAGE 5: RESOURCE AUDIT LOGS
           ====================================================================== -->
      <ng-container *ngIf="activeSection() === 'AUDIT'">
        <div class="jb-panel">
          <div class="jb-panel-head">
            <div>
              <h6 class="jb-panel-title">Nhật ký Audit Thay đổi Tài nguyên ({{ filteredAuditLogs().length }})</h6>
              <div class="jb-panel-sub">Ghi nhận mọi thao tác điều chỉnh RAM, bật/tắt dịch vụ và kích hoạt Safe-Mode.</div>
            </div>
            <button type="button" class="jb-btn jb-btn-ghost jb-btn-sm" [disabled]="serviceOffline()" (click)="loadAuditLogs()">
              <i class="fas fa-rotate"></i>
              <span>Tải lại</span>
            </button>
          </div>

          <div class="jb-toolbar">
            <div class="jb-search-box">
              <i class="fas fa-search"></i>
              <input type="text" class="jb-input" [(ngModel)]="auditSearchQuery" (ngModelChange)="auditPageIndex.set(0)"
                     placeholder="Tìm tài khoản, hành động, dịch vụ hoặc nội dung..." />
            </div>
            <div class="jb-seg-group">
              <button type="button" class="jb-seg-btn" [class.active]="auditSeverityFilter === 'ALL'"
                      (click)="auditSeverityFilter = 'ALL'; auditPageIndex.set(0)">Tất cả</button>
              <button type="button" class="jb-seg-btn" [class.active]="auditSeverityFilter === 'INFO'"
                      (click)="auditSeverityFilter = 'INFO'; auditPageIndex.set(0)">INFO</button>
              <button type="button" class="jb-seg-btn" [class.active]="auditSeverityFilter === 'WARNING'"
                      (click)="auditSeverityFilter = 'WARNING'; auditPageIndex.set(0)">WARNING</button>
              <button type="button" class="jb-seg-btn" [class.active]="auditSeverityFilter === 'CRITICAL'"
                      (click)="auditSeverityFilter = 'CRITICAL'; auditPageIndex.set(0)">CRITICAL</button>
            </div>
          </div>

          <div class="jb-table-wrap">
            <table class="jb-table">
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Tài khoản</th>
                  <th>Hành động</th>
                  <th>Dịch vụ</th>
                  <th>Mức độ</th>
                  <th>Chi tiết thay đổi</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let log of paginatedAuditLogs()">
                  <td class="jb-num jb-muted" style="font-size: 0.78rem; white-space: nowrap;">{{ formatDateTime(log.createdAt) }}</td>
                  <td class="jb-cell-primary">{{ log.actor }}</td>
                  <td class="font-monospace" style="font-size: 0.77rem;">{{ log.action }}</td>
                  <td class="font-monospace jb-muted" style="font-size: 0.77rem;">{{ log.targetService }}</td>
                  <td>
                    <span class="jb-pill"
                          [class.is-danger]="log.severity === 'CRITICAL'"
                          [class.is-warn]="log.severity === 'WARNING'"
                          [class.is-ok]="log.severity === 'INFO'">
                      <span class="jb-dot" [class.err]="log.severity === 'CRITICAL'" [class.warn]="log.severity === 'WARNING'" [class.on]="log.severity === 'INFO'"></span>
                      {{ log.severity }}
                    </span>
                  </td>
                  <td style="font-size: 0.79rem; color: var(--jb-secondary);">{{ log.summary }}</td>
                </tr>
                <tr *ngIf="filteredAuditLogs().length === 0">
                  <td colspan="6">
                    <div class="jb-empty">
                      <i class="fas fa-shield-halved"></i>
                      <span>Chưa có nhật ký thay đổi tài nguyên nào khớp bộ lọc.</span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <app-table-pagination
            [totalItems]="filteredAuditLogs().length"
            [pageIndex]="auditPageIndex()"
            [pageSize]="auditPageSize()"
            itemLabel="nhật ký audit"
            (pageIndexChange)="auditPageIndex.set($event)"
            (pageSizeChange)="auditPageSize.set($event); auditPageIndex.set(0)">
          </app-table-pagination>
        </div>
      </ng-container>
    </div>
  `
})
export class AdminJobServiceComponent implements OnInit, OnDestroy {
  @Input() canEdit = true;
  protected readonly Math = Math;

  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly authService = inject(AuthService);

  @Output() statusChanged = new EventEmitter<JobServiceStatusDTO>();

  readonly isStrictSuperAdmin = computed(() => {
    const user = this.authService.currentUserSignal();
    const primary = (this.authService.userRole() || '').toUpperCase();
    const sub = (this.authService.currentUserSubRole() || '').toUpperCase();
    if (!user) return false;
    if (sub === 'SUPER_ADMIN' || user.username === 'admin') return true;
    return primary === 'ADMIN' && (!sub || sub === 'ADMIN');
  });

  activeSection = signal<JobSectionKey>('HUB');
  status = signal<JobServiceStatusDTO | null>(null);
  scheduledJobs = signal<ScheduledJobConfigItem[]>([]);
  fleet = signal<FleetResourceOverviewDTO | null>(null);
  fleetServices = signal<ServiceLiveResourceDTO[]>([]);
  metricsHistory = signal<ResourceMetricPointDTO[]>([]);
  jobHistory = signal<JobHistoryItemDTO[]>([]);
  auditLogs = signal<ResourceAuditLogItem[]>([]);
  expandedJobCode = signal<string | null>(null);

  fleetSearchQuery = '';
  fleetStatusFilter: 'ALL' | 'ONLINE' | 'OFFLINE' = 'ALL';
  autoJobSearchQuery = '';
  autoJobFilter: 'ALL' | 'ON' | 'OFF' = 'ALL';

  historySearchQuery = '';
  historyStatusFilter = 'ALL';
  historyPageIndex = signal<number>(0);
  historyPageSize = signal<number>(10);
  auditSeverityFilter = 'ALL';
  auditSearchQuery = '';
  auditPageIndex = signal<number>(0);
  auditPageSize = signal<number>(10);

  serviceOffline = signal<boolean>(false);
  isLoading = signal<boolean>(false);
  isLoadingFleet = signal<boolean>(false);
  isToggling = signal<boolean>(false);
  isSavingConfig = signal<boolean>(false);
  isRunningGc = signal<boolean>(false);
  isAutoTuning = signal<boolean>(false);
  isSyncingConfigs = signal<boolean>(false);
  isCleaningDb = signal<boolean>(false);
  savingServiceKey = signal<string | null>(null);
  actingServiceKey = signal<string | null>(null);
  updatingJobType = signal<string | null>(null);
  runningJobType = signal<string | null>(null);
  autoRefreshEnabled = signal<boolean>(true);

  form: JobServiceRuntimeConfig = {
    engineEnabled: false,
    maxRamMb: 256,
    maxHeapUsagePercent: 75,
    maxCpuLoadPercent: 70,
    workerCoreThreads: 2,
    workerMaxThreads: 4,
    schedulerPoolSize: 2,
    maxConcurrentJobs: 2,
    dispatcherTickSeconds: 60,
    maxUploadFileSizeMb: 20,
    failureBackoffSeconds: 120,
    pauseBatchJobsWhenStopped: false,
    autoSafeModeEnabled: true,
    safeModeTriggerStrikes: 3,
    historyRetentionDays: 30
  };

  readonly ramChartPoints = computed(() => this.buildSvgPolyline(this.metricsHistory().map(p => p.ramPercent)));
  readonly procCpuChartPoints = computed(() => this.buildSvgPolyline(this.metricsHistory().map(p => p.processCpuPercent)));
  readonly sysCpuChartPoints = computed(() => this.buildSvgPolyline(this.metricsHistory().map(p => p.systemCpuPercent)));

  readonly onlineServicesCount = computed(() => this.fleetServices().filter(s => s.online).length);
  readonly enabledScheduledJobsCount = computed(() => this.scheduledJobs().filter(j => j.enabled).length);
  readonly failedScheduledJobsCount = computed(() => this.scheduledJobs().filter(j => j.lastStatus === 'FAILED').length);
  readonly failedJobHistoryCount = computed(() => this.jobHistory().filter(j => j.status === 'FAILED').length);
  readonly criticalAuditCount = computed(() => this.auditLogs().filter(l => (l.severity || '').toUpperCase() === 'CRITICAL').length);

  filteredFleetServices(): ServiceLiveResourceDTO[] {
    let list = this.fleetServices();
    if (this.fleetStatusFilter === 'ONLINE') list = list.filter(s => s.online);
    else if (this.fleetStatusFilter === 'OFFLINE') list = list.filter(s => !s.online);
    const kw = this.fleetSearchQuery.trim().toLowerCase();
    if (kw) {
      list = list.filter(s =>
        `${s.displayName || ''} ${s.serviceKey || ''} ${s.port || ''}`.toLowerCase().includes(kw)
      );
    }
    return list;
  }

  filteredScheduledJobs(): ScheduledJobConfigItem[] {
    let list = this.scheduledJobs();
    if (this.autoJobFilter === 'ON') list = list.filter(j => j.enabled);
    else if (this.autoJobFilter === 'OFF') list = list.filter(j => !j.enabled);
    const kw = this.autoJobSearchQuery.trim().toLowerCase();
    if (kw) {
      list = list.filter(j =>
        `${j.displayName || ''} ${j.jobType || ''} ${j.description || ''} ${j.lastMessage || ''}`.toLowerCase().includes(kw)
      );
    }
    return list;
  }

  filteredJobHistory(): JobHistoryItemDTO[] {
    let list = this.jobHistory();
    if (this.historyStatusFilter !== 'ALL') {
      list = list.filter(i => i.status === this.historyStatusFilter);
    }
    const kw = this.historySearchQuery.trim().toLowerCase();
    if (kw) {
      list = list.filter(i =>
        `${i.jobCode || ''} ${i.jobType || ''} ${i.agentUsername || ''} ${i.fileName || ''} ${i.errorSummary || ''}`.toLowerCase().includes(kw)
      );
    }
    return [...list].sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (!isNaN(tb) && !isNaN(ta) && tb !== ta) return tb - ta;
      return String(b.jobCode || '').localeCompare(String(a.jobCode || ''));
    });
  }

  paginatedJobHistory(): JobHistoryItemDTO[] {
    return slicePage(this.filteredJobHistory(), this.historyPageIndex(), this.historyPageSize());
  }

  filteredAuditLogs(): ResourceAuditLogItem[] {
    let list = this.auditLogs();
    if (this.auditSeverityFilter !== 'ALL') {
      list = list.filter(l => (l.severity || '').toUpperCase() === this.auditSeverityFilter);
    }
    const kw = this.auditSearchQuery.trim().toLowerCase();
    if (kw) {
      list = list.filter(l =>
        `${l.actor || ''} ${l.action || ''} ${l.targetService || ''} ${l.summary || ''}`.toLowerCase().includes(kw)
      );
    }
    return [...list].sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (!isNaN(tb) && !isNaN(ta) && tb !== ta) return tb - ta;
      return (Number(b.id) || 0) - (Number(a.id) || 0);
    });
  }

  paginatedAuditLogs(): ResourceAuditLogItem[] {
    return slicePage(this.filteredAuditLogs(), this.auditPageIndex(), this.auditPageSize());
  }

  private formHydrated = false;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private offlinePollTicks = 0;
  private loadedSections = new Set<string>();
  private readonly REQUEST_TIMEOUT_MS = 5000;

  ngOnInit(): void {
    this.refreshAll(true);
    this.startPolling();
  }

  ngOnDestroy(): void {
    this.stopPolling();
  }

  openSection(section: JobSectionKey): void {
    this.activeSection.set(section);
    if (this.serviceOffline()) return;
    this.loadActiveSectionData(section, false);
  }

  backToHub(): void {
    this.activeSection.set('HUB');
  }

  getActiveSectionMeta(): { title: string; subtitle: string; icon: string } {
    switch (this.activeSection()) {
      case 'FLEET':
        return {
          title: 'Microservices & Phân bổ RAM Cụm',
          subtitle: 'Điều khiển tiến trình, tùy chỉnh -Xms/-Xmx/Metaspace và đồng bộ cấu hình cụm',
          icon: 'fa-server'
        };
      case 'AUTO_JOBS':
        return {
          title: 'Luồng Auto-Job Định kỳ',
          subtitle: 'Bật/tắt tác vụ chạy ngầm, điều chỉnh chu kỳ giây và kích hoạt chạy ngay',
          icon: 'fa-clock'
        };
      case 'ENGINE_SAFEMODE':
        return {
          title: 'Biểu đồ Realtime & Giới hạn Safe-Mode',
          subtitle: 'Giám sát RAM/CPU trực tiếp, áp dụng preset tài nguyên và ngưỡng tự bảo vệ quá tải',
          icon: 'fa-chart-line'
        };
      case 'HISTORY':
        return {
          title: 'Lịch sử Thực thi Job & Batch',
          subtitle: 'Theo dõi kết quả batch job, chi tiết từng dòng lỗi và dọn dẹp dữ liệu quá hạn',
          icon: 'fa-clock-rotate-left'
        };
      case 'AUDIT':
        return {
          title: 'Nhật ký Audit Tài nguyên',
          subtitle: 'Truy vết thao tác cấu hình cụm, bật/tắt dịch vụ và cảnh báo an toàn hệ thống',
          icon: 'fa-shield-halved'
        };
      default:
        return {
          title: 'Trung tâm Job Service & Điều tiết Tài nguyên',
          subtitle: 'Chọn phân hệ để quản lý cụm Microservices, Auto-Job và Safe-Mode',
          icon: 'fa-microchip'
        };
    }
  }

  private loadActiveSectionData(section: JobSectionKey, force = false): void {
    if (section === 'HUB') {
      if (force || !this.loadedSections.has('FLEET') || this.fleetServices().length === 0) {
        this.loadFleet(force || this.fleetServices().length === 0);
      }
      if (force || !this.loadedSections.has('AUTO_JOBS')) {
        this.loadScheduledJobs();
        this.loadedSections.add('AUTO_JOBS');
      }
      if (force || !this.loadedSections.has('HISTORY')) {
        this.loadJobHistory();
        this.loadedSections.add('HISTORY');
      }
      if (force || !this.loadedSections.has('AUDIT')) {
        this.loadAuditLogs();
        this.loadedSections.add('AUDIT');
      }
      return;
    }
    if (section === 'FLEET') {
      if (force || !this.loadedSections.has('FLEET') || this.fleetServices().length === 0) {
        this.loadFleet(force || this.fleetServices().length === 0);
      }
      return;
    }
    if (section === 'AUTO_JOBS') {
      if (force || !this.loadedSections.has('AUTO_JOBS')) {
        this.loadScheduledJobs();
        this.loadedSections.add('AUTO_JOBS');
      }
      return;
    }
    if (section === 'ENGINE_SAFEMODE') {
      if (force || !this.loadedSections.has('ENGINE_SAFEMODE')) {
        this.loadMetricsHistory();
        this.loadedSections.add('ENGINE_SAFEMODE');
      }
      return;
    }
    if (section === 'HISTORY') {
      if (force || !this.loadedSections.has('HISTORY')) {
        this.loadJobHistory();
        this.loadedSections.add('HISTORY');
      }
      return;
    }
    if (section === 'AUDIT') {
      if (force || !this.loadedSections.has('AUDIT')) {
        this.loadAuditLogs();
        this.loadedSections.add('AUDIT');
      }
    }
  }

  private startPolling(): void {
    this.stopPolling();
    this.pollTimer = setInterval(() => {
      if (!this.autoRefreshEnabled() || document.hidden) return;
      if (this.serviceOffline()) {
        this.offlinePollTicks++;
        if (this.offlinePollTicks < 6) return;
        this.offlinePollTicks = 0;
        this.loadStatus(false, true);
        return;
      }
      this.loadStatus(false, false);
      const sec = this.activeSection();
      if (sec === 'HUB' || sec === 'FLEET') this.loadFleet(false);
      else if (sec === 'AUTO_JOBS') this.loadScheduledJobs();
      else if (sec === 'ENGINE_SAFEMODE') this.loadMetricsHistory();
    }, 5000);
  }

  private stopPolling(): void {
    if (this.pollTimer) { clearInterval(this.pollTimer); this.pollTimer = null; }
  }

  toggleAutoRefresh(): void { this.autoRefreshEnabled.set(!this.autoRefreshEnabled()); }

  refreshAll(hydrateForm = false): void {
    this.offlinePollTicks = 0;
    this.loadedSections.clear();
    this.loadStatus(hydrateForm, true);
  }

  loadStatus(hydrateForm = false, cascadeActiveSection = false): void {
    if (this.isLoading()) return;
    this.isLoading.set(true);
    this.http.get<JobServiceStatusDTO>(`${environment.apiUrl}/jobs/system/status`).pipe(
      timeout(this.REQUEST_TIMEOUT_MS)
    ).subscribe({
      next: res => {
        this.isLoading.set(false);
        const wasOffline = this.serviceOffline();
        this.serviceOffline.set(false);
        this.offlinePollTicks = 0;
        this.status.set(res);
        this.statusChanged.emit(res);
        if ((hydrateForm || !this.formHydrated) && res.config) {
          this.form = { ...this.form, ...res.config };
          this.formHydrated = true;
        }
        if (cascadeActiveSection || wasOffline) {
          this.loadActiveSectionData(this.activeSection(), true);
        }
      },
      error: err => {
        this.isLoading.set(false);
        if (err?.status === 403) this.toast.error(err?.error?.message || 'Chỉ SUPER_ADMIN mới có quyền truy cập.');
        else this.serviceOffline.set(true);
      }
    });
  }

  loadMetricsHistory(): void {
    if (this.serviceOffline()) return;
    this.http.get<ResourceMetricPointDTO[]>(`${environment.apiUrl}/jobs/system/metrics-history`).pipe(
      timeout(this.REQUEST_TIMEOUT_MS)
    ).subscribe({
      next: list => this.metricsHistory.set(list || []),
      error: () => {}
    });
  }

  loadJobHistory(): void {
    if (this.serviceOffline()) return;
    this.http.get<JobHistoryItemDTO[]>(`${environment.apiUrl}/jobs/system/history`).pipe(
      timeout(this.REQUEST_TIMEOUT_MS)
    ).subscribe({
      next: list => this.jobHistory.set(list || []),
      error: () => {}
    });
  }

  loadAuditLogs(): void {
    if (this.serviceOffline()) return;
    this.http.get<ResourceAuditLogItem[]>(`${environment.apiUrl}/jobs/system/audit-logs`).pipe(
      timeout(this.REQUEST_TIMEOUT_MS)
    ).subscribe({
      next: list => this.auditLogs.set(list || []),
      error: () => {}
    });
  }

  loadFleet(overwriteEdits = true): void {
    if (this.serviceOffline() || this.isLoadingFleet()) return;
    this.isLoadingFleet.set(true);
    this.http.get<FleetResourceOverviewDTO>(`${environment.apiUrl}/jobs/system/fleet`).pipe(
      timeout(8000)
    ).subscribe({
      next: res => {
        this.isLoadingFleet.set(false);
        this.loadedSections.add('FLEET');
        this.fleet.set(res);
        if (overwriteEdits || this.fleetServices().length === 0) {
          this.fleetServices.set((res.services || []).map(s => ({ ...s })));
        } else {
          const currentMap = new Map(this.fleetServices().map(s => [s.serviceKey, s]));
          this.fleetServices.set((res.services || []).map(fresh => {
            const prev = currentMap.get(fresh.serviceKey);
            return prev ? { ...fresh, minRamMb: prev.minRamMb, maxRamMb: prev.maxRamMb, maxMetaspaceMb: prev.maxMetaspaceMb } : { ...fresh };
          }));
        }
      },
      error: () => this.isLoadingFleet.set(false)
    });
  }

  loadScheduledJobs(): void {
    if (this.serviceOffline()) return;
    this.http.get<ScheduledJobConfigItem[]>(`${environment.apiUrl}/jobs/scheduled`).pipe(
      timeout(this.REQUEST_TIMEOUT_MS)
    ).subscribe({
      next: list => this.scheduledJobs.set(list || []),
      error: () => {}
    });
  }

  controlService(svc: ServiceLiveResourceDTO, action: 'START' | 'STOP' | 'RESTART'): void {
    this.actingServiceKey.set(svc.serviceKey);
    this.http.post<any>(`${environment.apiUrl}/jobs/system/fleet/${svc.serviceKey}/action`, { action }).subscribe({
      next: res => {
        this.actingServiceKey.set(null);
        this.toast.success(res?.message || `Đã gửi lệnh ${action} cho ${svc.serviceKey}.`);
        setTimeout(() => this.loadFleet(false), 3000);
      },
      error: err => {
        this.actingServiceKey.set(null);
        this.toast.error(err?.error?.message || `Không thể ${action} dịch vụ ${svc.serviceKey}.`);
      }
    });
  }

  saveServicePolicy(svc: ServiceLiveResourceDTO): void {
    if (Number(svc.minRamMb) > Number(svc.maxRamMb)) {
      this.toast.error(`[${svc.serviceKey}] Min RAM (-Xms) không được lớn hơn Max RAM (-Xmx)!`);
      return;
    }
    this.savingServiceKey.set(svc.serviceKey);
    this.http.put<any>(`${environment.apiUrl}/jobs/system/fleet/${svc.serviceKey}`, {
      minRamMb: Number(svc.minRamMb),
      maxRamMb: Number(svc.maxRamMb),
      maxMetaspaceMb: Number(svc.maxMetaspaceMb),
      maxThreads: Number(svc.maxThreads),
      maxDbPool: Number(svc.maxDbPool)
    }).subscribe({
      next: () => {
        this.savingServiceKey.set(null);
        this.toast.success(`Đã lưu giới hạn RAM cho [${svc.serviceKey}]: ${svc.minRamMb}M – ${svc.maxRamMb}M!`);
        this.loadFleet(true);
        if (svc.serviceKey === 'job-service') this.loadStatus(true);
      },
      error: err => {
        this.savingServiceKey.set(null);
        this.toast.error(err?.error?.message || 'Không thể lưu cấu hình RAM service.');
      }
    });
  }

  autoTuneFleet(profile: 'ECO' | 'BALANCED' | 'HIGH'): void {
    this.isAutoTuning.set(true);
    this.http.post<FleetResourceOverviewDTO>(`${environment.apiUrl}/jobs/system/fleet/auto-tune?profile=${profile}`, {}).subscribe({
      next: res => {
        this.isAutoTuning.set(false);
        this.fleet.set(res);
        this.fleetServices.set((res.services || []).map(s => ({ ...s })));
        this.loadStatus(true);
        this.toast.success(`Đã tự động chia lại Min/Max RAM cho cả 8 services (${profile}). Bấm "Đồng bộ cấu hình" để ghi file!`);
      },
      error: err => {
        this.isAutoTuning.set(false);
        this.toast.error(err?.error?.message || 'Không thể tự động chia RAM.');
      }
    });
  }

  syncFleetConfigs(): void {
    this.isSyncingConfigs.set(true);
    this.http.post<any>(`${environment.apiUrl}/jobs/system/fleet/sync-configs`, {}).subscribe({
      next: res => {
        this.isSyncingConfigs.set(false);
        this.toast.success(res?.message || 'Đã đồng bộ cấu hình vào IntelliJ, Maven & Docker!');
      },
      error: err => {
        this.isSyncingConfigs.set(false);
        this.toast.error(err?.error?.message || 'Không thể đồng bộ file cấu hình.');
      }
    });
  }

  runHistoryCleanup(): void {
    this.isCleaningDb.set(true);
    this.http.delete<any>(`${environment.apiUrl}/jobs/system/history/cleanup?retentionDays=${this.form.historyRetentionDays}`).subscribe({
      next: res => {
        this.isCleaningDb.set(false);
        this.toast.success(res?.message || 'Đã dọn dẹp dữ liệu lịch sử cũ.');
        this.loadJobHistory();
        this.loadAuditLogs();
      },
      error: err => {
        this.isCleaningDb.set(false);
        this.toast.error(err?.error?.message || 'Không thể dọn dẹp lịch sử.');
      }
    });
  }

  toggleErrorExpand(jobCode: string): void {
    this.expandedJobCode.set(this.expandedJobCode() === jobCode ? null : jobCode);
  }

  copyServiceVmOptions(svc: ServiceLiveResourceDTO): void {
    const opts = `-Xms${svc.minRamMb}m -Xmx${svc.maxRamMb}m -XX:MaxMetaspaceSize=${svc.maxMetaspaceMb}m -XX:+UseG1GC -XX:MaxGCPauseMillis=100 -XX:SoftRefLRUPolicyMSPerMB=0`;
    navigator.clipboard?.writeText(opts).then(() => this.toast.success(`Đã copy VM Options (${svc.serviceKey})`));
  }

  toggleEngine(): void {
    const current = this.status();
    if (!current) return;
    const endpoint = current.engineEnabled ? 'stop' : 'start';
    this.isToggling.set(true);
    this.http.post<JobServiceStatusDTO>(`${environment.apiUrl}/jobs/system/${endpoint}`, {}).subscribe({
      next: res => {
        this.isToggling.set(false);
        this.status.set(res);
        this.form.engineEnabled = res.engineEnabled;
        this.statusChanged.emit(res);
        this.toast.success(res.engineEnabled ? 'Đã BẬT Job Service!' : 'Đã TẮT Job Service (0% CPU nền).');
      },
      error: err => {
        this.isToggling.set(false);
        this.toast.error(err?.error?.message || 'Không thể bật/tắt Job Service.');
      }
    });
  }

  applyPreset(mode: 'ECO' | 'BALANCED' | 'HIGH'): void {
    if (mode === 'ECO') {
      this.form = { ...this.form, maxRamMb: 192, maxHeapUsagePercent: 70, maxCpuLoadPercent: 55, workerCoreThreads: 1, workerMaxThreads: 2, schedulerPoolSize: 1, maxConcurrentJobs: 1, dispatcherTickSeconds: 120 };
    } else if (mode === 'BALANCED') {
      this.form = { ...this.form, maxRamMb: 256, maxHeapUsagePercent: 75, maxCpuLoadPercent: 70, workerCoreThreads: 2, workerMaxThreads: 4, schedulerPoolSize: 2, maxConcurrentJobs: 2, dispatcherTickSeconds: 60 };
    } else {
      this.form = { ...this.form, maxRamMb: 512, maxHeapUsagePercent: 85, maxCpuLoadPercent: 85, workerCoreThreads: 4, workerMaxThreads: 8, schedulerPoolSize: 4, maxConcurrentJobs: 4, dispatcherTickSeconds: 30 };
    }
    this.toast.info(`Đã nạp preset ${mode}. Bấm "Lưu & Áp dụng".`);
  }

  saveResourceConfig(): void {
    this.isSavingConfig.set(true);
    this.http.put<JobServiceStatusDTO>(`${environment.apiUrl}/jobs/system/config`, {
      maxRamMb: Number(this.form.maxRamMb),
      maxHeapUsagePercent: Number(this.form.maxHeapUsagePercent),
      maxCpuLoadPercent: Number(this.form.maxCpuLoadPercent),
      workerCoreThreads: Number(this.form.workerCoreThreads),
      workerMaxThreads: Number(this.form.workerMaxThreads),
      schedulerPoolSize: Number(this.form.schedulerPoolSize),
      maxConcurrentJobs: Number(this.form.maxConcurrentJobs),
      dispatcherTickSeconds: Number(this.form.dispatcherTickSeconds),
      maxUploadFileSizeMb: Number(this.form.maxUploadFileSizeMb),
      failureBackoffSeconds: Number(this.form.failureBackoffSeconds),
      pauseBatchJobsWhenStopped: Boolean(this.form.pauseBatchJobsWhenStopped),
      autoSafeModeEnabled: Boolean(this.form.autoSafeModeEnabled),
      safeModeTriggerStrikes: Number(this.form.safeModeTriggerStrikes),
      historyRetentionDays: Number(this.form.historyRetentionDays)
    }).subscribe({
      next: res => {
        this.isSavingConfig.set(false);
        this.status.set(res);
        if (res.config) this.form = { ...this.form, ...res.config };
        this.statusChanged.emit(res);
        this.toast.success('Đã lưu & áp dụng giới hạn tài nguyên!');
      },
      error: err => {
        this.isSavingConfig.set(false);
        this.toast.error(err?.error?.message || 'Không thể lưu cấu hình.');
      }
    });
  }

  triggerGc(): void {
    this.isRunningGc.set(true);
    this.http.post<any>(`${environment.apiUrl}/jobs/system/gc`, {}).subscribe({
      next: res => {
        this.isRunningGc.set(false);
        if (res?.status) { this.status.set(res.status); this.statusChanged.emit(res.status); }
        this.loadMetricsHistory();
        this.toast.success(res?.message || 'Đã giải phóng RAM JVM.');
      },
      error: err => {
        this.isRunningGc.set(false);
        this.toast.error(err?.error?.message || 'Không thể dọn RAM.');
      }
    });
  }

  toggleSingleJob(job: ScheduledJobConfigItem, enabled: boolean): void {
    this.updatingJobType.set(job.jobType);
    this.http.put<ScheduledJobConfigItem>(`${environment.apiUrl}/jobs/scheduled/${job.jobType}`, { enabled }).subscribe({
      next: updated => {
        this.updatingJobType.set(null);
        this.scheduledJobs.update(list => list.map(j => j.jobType === updated.jobType ? updated : j));
        this.toast.success(`${updated.displayName}: đã ${updated.enabled ? 'BẬT' : 'TẮT'}.`);
      },
      error: err => {
        this.updatingJobType.set(null);
        this.toast.error(err?.error?.message || 'Không thể cập nhật job.');
        this.loadScheduledJobs();
      }
    });
  }

  saveSingleJobInterval(job: ScheduledJobConfigItem): void {
    this.updatingJobType.set(job.jobType);
    this.http.put<ScheduledJobConfigItem>(`${environment.apiUrl}/jobs/scheduled/${job.jobType}`, { intervalSeconds: Number(job.intervalSeconds) }).subscribe({
      next: updated => {
        this.updatingJobType.set(null);
        this.scheduledJobs.update(list => list.map(j => j.jobType === updated.jobType ? updated : j));
        this.toast.success(`Đã cập nhật chu kỳ [${updated.displayName}] thành ${updated.intervalSeconds}s.`);
      },
      error: err => {
        this.updatingJobType.set(null);
        this.toast.error(err?.error?.message || 'Không thể cập nhật chu kỳ.');
      }
    });
  }

  runJobNow(job: ScheduledJobConfigItem): void {
    this.runningJobType.set(job.jobType);
    this.http.post<any>(`${environment.apiUrl}/jobs/scheduled/${job.jobType}/run-now`, {}).subscribe({
      next: res => {
        this.runningJobType.set(null);
        this.toast.success(res?.message || `Đã chạy ${job.displayName} thành công!`);
        this.loadScheduledJobs();
        this.loadStatus(false);
      },
      error: err => {
        this.runningJobType.set(null);
        this.toast.error(err?.error?.message || 'Không thể chạy ngay job này.');
      }
    });
  }

  private buildSvgPolyline(values: number[]): string {
    if (!values || values.length === 0) return '';
    if (values.length === 1) {
      const y = Math.max(8, Math.min(126, 126 - (Math.min(100, Math.max(0, values[0])) * 1.1)));
      return `0,${y} 600,${y}`;
    }
    const stepX = 600 / (values.length - 1);
    return values.map((v, i) => {
      const x = Math.round(i * stepX * 10) / 10;
      const clamped = Math.min(100, Math.max(0, Number(v) || 0));
      const y = Math.round((126 - clamped * 1.1) * 10) / 10;
      return `${x},${y}`;
    }).join(' ');
  }

  formatGb(mb: number): string { return mb ? (mb / 1024).toFixed(1).replace(/\.0$/, '') : '0'; }

  formatUptime(seconds?: number): string {
    const s = Math.max(0, Number(seconds) || 0);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (h > 0) return `${h}g ${m}p`;
    return `${m}p ${s % 60}s`;
  }

  formatDateTime(iso?: string): string {
    if (!iso) return '—';
    try { return new Date(iso).toLocaleString('vi-VN'); } catch { return iso; }
  }
}
