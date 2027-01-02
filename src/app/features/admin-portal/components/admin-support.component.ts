import { Component, OnInit, OnDestroy, Input, ViewChild, ElementRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  SupportService,
  SupportTicketItem,
  SupportMessageItem,
  SupportMacroItem,
  SupportAnalyticsDTO
} from '../../../core/services/support.service';
import { ToastService } from '../../../core/services/toast.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-admin-support',
  standalone: true,
  imports: [CommonModule, FormsModule],
  host: {
    '[class.cs-light]': "theme === 'light'"
  },
  styles: [`
    :host {
      --cs-canvas: #0b1120;
      --cs-surface: #111827;
      --cs-elevated: #162033;
      --cs-subtle: #1e293b;
      --cs-hover: rgba(148, 163, 184, 0.08);
      --cs-border: #1e293b;
      --cs-border-strong: #334155;
      --cs-text: #f8fafc;
      --cs-secondary: #cbd5e1;
      --cs-muted: #94a3b8;
      --cs-accent: #6366f1;
      --cs-accent-hover: #4f46e5;
      --cs-accent-soft: rgba(99, 102, 241, 0.14);
      --cs-accent-border: rgba(129, 140, 248, 0.34);
      --cs-success: #34d399;
      --cs-success-soft: rgba(16, 185, 129, 0.14);
      --cs-danger: #f87171;
      --cs-danger-soft: rgba(239, 68, 68, 0.14);
      --cs-note-bg: rgba(245, 158, 11, 0.10);
      --cs-note-border: rgba(245, 158, 11, 0.35);
      --cs-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
      display: block;
    }

    :host.cs-light {
      --cs-canvas: #f8fafc;
      --cs-surface: #ffffff;
      --cs-elevated: #ffffff;
      --cs-subtle: #f1f5f9;
      --cs-hover: #f8fafc;
      --cs-border: #e2e8f0;
      --cs-border-strong: #cbd5e1;
      --cs-text: #0f172a;
      --cs-secondary: #334155;
      --cs-muted: #64748b;
      --cs-accent: #4f46e5;
      --cs-accent-hover: #4338ca;
      --cs-accent-soft: #eef2ff;
      --cs-accent-border: #c7d2fe;
      --cs-success: #059669;
      --cs-success-soft: #ecfdf5;
      --cs-danger: #dc2626;
      --cs-danger-soft: #fef2f2;
      --cs-note-bg: #fffbeb;
      --cs-note-border: #fcd34d;
      --cs-shadow: 0 1px 3px rgba(15, 23, 42, 0.05), 0 8px 24px rgba(15, 23, 42, 0.04);
    }

    /* ===== TOP BAR & COMPACT METRICS ===== */
    .cs-top-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 14px;
    }

    .cs-title {
      font-size: 1.08rem;
      font-weight: 800;
      letter-spacing: -0.015em;
      color: var(--cs-text);
      margin: 0;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .cs-live-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 0.68rem;
      font-weight: 700;
      border: 1px solid var(--cs-border);
      background: var(--cs-surface);
      color: var(--cs-muted);
    }

    .cs-live-pill.online {
      border-color: rgba(16, 185, 129, 0.32);
      background: var(--cs-success-soft);
      color: var(--cs-success);
    }

    .cs-metrics-strip {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      background: var(--cs-surface);
      border: 1px solid var(--cs-border);
      border-radius: 12px;
      margin-bottom: 14px;
      overflow: hidden;
    }

    .cs-metric-cell {
      padding: 10px 16px;
      border-right: 1px solid var(--cs-border);
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
    }

    .cs-metric-cell:last-child {
      border-right: none;
    }

    .cs-metric-lbl {
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--cs-muted);
    }

    .cs-metric-val {
      font-size: 1.05rem;
      font-weight: 800;
      color: var(--cs-text);
      letter-spacing: -0.02em;
    }

    /* ===== UNIFIED 3-COLUMN ENTERPRISE DESK FRAME ===== */
    .cs-desk {
      display: grid;
      grid-template-columns: 300px minmax(0, 1fr) 300px;
      grid-template-rows: minmax(0, 1fr);
      height: clamp(560px, calc(100vh - 205px), 820px);
      background: var(--cs-surface);
      border: 1px solid var(--cs-border);
      border-radius: 16px;
      box-shadow: var(--cs-shadow);
      overflow: hidden;
    }

    .cs-col {
      display: flex;
      flex-direction: column;
      height: 100%;
      max-height: 100%;
      min-height: 0;
      min-width: 0;
      overflow: hidden;
      position: relative;
    }

    .cs-col-left {
      border-right: 1px solid var(--cs-border);
      background: var(--cs-surface);
    }

    .cs-col-center {
      background: var(--cs-canvas);
    }

    .cs-col-right {
      border-left: 1px solid var(--cs-border);
      background: var(--cs-surface);
    }

    .cs-col-head {
      padding: 12px 14px;
      border-bottom: 1px solid var(--cs-border);
      background: var(--cs-surface);
      flex-shrink: 0;
    }

    .cs-scroll {
      flex: 1 1 0%;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
      scroll-behavior: smooth;
      scrollbar-width: thin;
      scrollbar-color: var(--cs-border-strong) transparent;
    }

    .cs-scroll::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }

    .cs-scroll::-webkit-scrollbar-track {
      background: transparent;
    }

    .cs-scroll::-webkit-scrollbar-thumb {
      background: var(--cs-border-strong);
      border-radius: 999px;
    }

    .cs-scroll::-webkit-scrollbar-thumb:hover {
      background: var(--cs-muted);
    }

    /* ===== CONTROLS & BUTTONS ===== */
    .cs-search-wrap {
      position: relative;
      margin-bottom: 9px;
    }

    .cs-search-wrap i {
      position: absolute;
      left: 10px;
      top: 50%;
      transform: translateY(-50%);
      font-size: 0.75rem;
      color: var(--cs-muted);
      pointer-events: none;
    }

    .cs-input,
    .cs-select,
    .cs-textarea {
      width: 100%;
      border-radius: 8px;
      border: 1px solid var(--cs-border-strong);
      background: var(--cs-canvas);
      color: var(--cs-text);
      font-size: 0.8rem;
      outline: none;
      transition: border-color 0.14s ease, box-shadow 0.14s ease;
    }

    .cs-input,
    .cs-select {
      height: 34px;
      padding: 0 10px;
    }

    .cs-search-input {
      padding-left: 30px;
      border-color: var(--cs-border);
    }

    .cs-textarea {
      padding: 9px 11px;
      resize: none;
      line-height: 1.5;
    }

    .cs-input:focus,
    .cs-select:focus,
    .cs-textarea:focus {
      border-color: var(--cs-accent);
      box-shadow: 0 0 0 3px var(--cs-accent-soft);
    }

    .cs-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 33px;
      padding: 0 12px;
      border-radius: 8px;
      border: 1px solid var(--cs-border-strong);
      background: var(--cs-surface);
      color: var(--cs-secondary);
      font-size: 0.77rem;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.14s ease;
    }

    .cs-btn:hover:not(:disabled) {
      border-color: var(--cs-accent-border);
      background: var(--cs-accent-soft);
      color: var(--cs-accent);
    }

    .cs-btn-primary {
      background: var(--cs-accent);
      border-color: var(--cs-accent);
      color: #ffffff;
    }

    .cs-btn-primary:hover:not(:disabled) {
      background: var(--cs-accent-hover);
      border-color: var(--cs-accent-hover);
      color: #ffffff;
    }

    .cs-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    /* Segmented Tabs */
    .cs-seg {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 2px;
      padding: 3px;
      border-radius: 8px;
      background: var(--cs-subtle);
    }

    .cs-seg-2 {
      grid-template-columns: repeat(2, 1fr);
    }

    .cs-seg-btn {
      border: none;
      background: transparent;
      color: var(--cs-muted);
      font-size: 0.7rem;
      font-weight: 600;
      padding: 5px 4px;
      border-radius: 6px;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.14s ease;
    }

    .cs-seg-btn.active {
      background: var(--cs-surface);
      color: var(--cs-text);
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
    }

    /* ===== LEFT INBOX THREAD ROWS ===== */
    .cs-thread {
      position: relative;
      display: flex;
      gap: 10px;
      padding: 12px 14px;
      border-bottom: 1px solid var(--cs-border);
      cursor: pointer;
      transition: background 0.14s ease;
    }

    .cs-thread:hover {
      background: var(--cs-hover);
    }

    .cs-thread.active {
      background: var(--cs-accent-soft);
    }

    .cs-thread.active::before {
      content: '';
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 3px;
      background: var(--cs-accent);
    }

    .cs-avatar {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: var(--cs-subtle);
      border: 1px solid var(--cs-border-strong);
      color: var(--cs-accent);
      font-size: 0.74rem;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      text-transform: uppercase;
    }

    .cs-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 7px;
      border-radius: 5px;
      font-size: 0.65rem;
      font-weight: 700;
      border: 1px solid var(--cs-border);
      background: var(--cs-canvas);
      color: var(--cs-secondary);
      white-space: nowrap;
    }

    .cs-badge-accent {
      background: var(--cs-accent-soft);
      border-color: var(--cs-accent-border);
      color: var(--cs-accent);
    }

    .cs-badge-success {
      background: var(--cs-success-soft);
      border-color: rgba(16, 185, 129, 0.32);
      color: var(--cs-success);
    }

    .cs-badge-danger {
      background: var(--cs-danger-soft);
      border-color: rgba(239, 68, 68, 0.32);
      color: var(--cs-danger);
    }

    .cs-unread-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--cs-accent);
      flex-shrink: 0;
    }

    /* ===== CENTER LIVE CHAT STREAM ===== */
    .cs-chat-wrap {
      flex: 1 1 0%;
      min-height: 0;
      position: relative;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .cs-chat-stream {
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
      gap: 13px;
    }

    .cs-msg {
      display: flex;
      gap: 9px;
      max-width: 78%;
    }

    .cs-msg.is-admin {
      margin-left: auto;
      flex-direction: row-reverse;
    }

    .cs-msg.is-sys {
      max-width: 100%;
      width: 100%;
    }

    .cs-msg-bubble {
      padding: 10px 14px;
      border-radius: 14px;
      font-size: 0.83rem;
      line-height: 1.52;
      white-space: pre-line;
      border: 1px solid var(--cs-border);
      background: var(--cs-surface);
      color: var(--cs-text);
    }

    .cs-msg:not(.is-admin):not(.is-sys) .cs-msg-bubble {
      border-bottom-left-radius: 4px;
    }

    .cs-msg.is-admin .cs-msg-bubble {
      background: var(--cs-accent);
      border-color: var(--cs-accent);
      color: #ffffff;
      border-bottom-right-radius: 4px;
    }

    .cs-msg.is-note .cs-msg-bubble {
      background: var(--cs-note-bg);
      border: 1px dashed var(--cs-note-border);
      color: var(--cs-text);
      border-radius: 11px;
    }

    .cs-msg.is-sys .cs-msg-bubble {
      width: 100%;
      background: var(--cs-surface);
      border: 1px solid var(--cs-border);
      border-left: 3px solid var(--cs-accent);
      border-radius: 9px;
      color: var(--cs-secondary);
      font-size: 0.77rem;
      padding: 10px 14px;
    }

    .cs-msg-meta {
      font-size: 0.67rem;
      color: var(--cs-muted);
      margin-top: 4px;
    }

    .cs-msg.is-admin .cs-msg-meta {
      text-align: right;
    }

    .cs-msg-img {
      display: block;
      max-width: 240px;
      max-height: 170px;
      border-radius: 9px;
      margin-top: 8px;
      border: 1px solid var(--cs-border-strong);
      object-fit: cover;
    }

    .cs-jump-btn {
      position: absolute;
      right: 16px;
      bottom: 12px;
      z-index: 10;
      height: 30px;
      padding: 0 11px;
      border-radius: 999px;
      border: 1px solid var(--cs-accent-border);
      background: var(--cs-surface);
      color: var(--cs-accent);
      font-size: 0.72rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22);
    }

    .cs-jump-btn:hover {
      background: var(--cs-accent);
      color: #ffffff;
    }

    /* AI Copilot Bar */
    .cs-copilot-strip {
      padding: 10px 16px;
      border-top: 1px solid var(--cs-border);
      background: var(--cs-surface);
      flex-shrink: 0;
    }

    .cs-draft-item {
      padding: 8px 10px;
      border-radius: 8px;
      border: 1px solid var(--cs-border);
      background: var(--cs-canvas);
      cursor: pointer;
      transition: border-color 0.14s ease;
    }

    .cs-draft-item:hover {
      border-color: var(--cs-accent);
    }

    /* ===== UNIFIED INTERCOM-STYLE COMPOSER ===== */
    .cs-composer-wrap {
      padding: 12px 16px 14px;
      border-top: 1px solid var(--cs-border);
      background: var(--cs-surface);
      flex-shrink: 0;
    }

    .cs-composer-box {
      border-radius: 12px;
      border: 1px solid var(--cs-border-strong);
      background: var(--cs-canvas);
      overflow: hidden;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .cs-composer-box:focus-within {
      border-color: var(--cs-accent);
      box-shadow: 0 0 0 3px var(--cs-accent-soft);
      background: var(--cs-surface);
    }

    .cs-composer-box.is-note-mode {
      border-color: var(--cs-note-border);
      background: var(--cs-note-bg);
    }

    .cs-composer-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 10px;
      border-bottom: 1px solid var(--cs-border);
    }

    .cs-mode-link {
      border: none;
      background: transparent;
      color: var(--cs-muted);
      font-size: 0.72rem;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 6px;
      cursor: pointer;
    }

    .cs-mode-link.active {
      background: var(--cs-accent-soft);
      color: var(--cs-accent);
    }

    .cs-composer-textarea {
      width: 100%;
      border: none;
      background: transparent;
      color: var(--cs-text);
      font-size: 0.83rem;
      line-height: 1.48;
      padding: 9px 12px 4px;
      resize: none;
      outline: none;
    }

    .cs-composer-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 5px 10px 7px;
    }

    .cs-tool-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      height: 28px;
      padding: 0 8px;
      border-radius: 6px;
      border: none;
      background: transparent;
      color: var(--cs-muted);
      font-size: 0.73rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.14s ease;
    }

    .cs-tool-btn:hover {
      background: var(--cs-subtle);
      color: var(--cs-accent);
    }

    /* ===== RIGHT INSPECTOR ===== */
    .cs-inspector-body {
      padding: 14px 16px;
    }

    .cs-sec-title {
      font-size: 0.68rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--cs-muted);
      margin-bottom: 8px;
    }

    .cs-kv {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
      padding: 6px 0;
      border-bottom: 1px solid var(--cs-border);
      font-size: 0.76rem;
    }

    .cs-kv:last-child {
      border-bottom: none;
    }

    .cs-kv-lbl {
      color: var(--cs-muted);
      flex-shrink: 0;
    }

    .cs-kv-val {
      color: var(--cs-text);
      text-align: right;
      word-break: break-word;
    }

    .cs-refund-card {
      padding: 12px 13px;
      border-radius: 10px;
      border: 1px solid var(--cs-border);
      border-left: 3px solid var(--cs-accent);
      background: var(--cs-canvas);
      margin-bottom: 14px;
    }

    /* Modal */
    .cs-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1060;
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }

    .cs-modal-card {
      width: 100%;
      max-width: 620px;
      max-height: 90vh;
      overflow-y: auto;
      background: var(--cs-surface);
      border: 1px solid var(--cs-border-strong);
      border-radius: 16px;
      padding: 20px 22px;
      color: var(--cs-text);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
    }

    .cs-macro-drawer {
      background: var(--cs-surface);
      border: 1px solid var(--cs-border);
      border-radius: 12px;
      padding: 14px 16px;
      margin-bottom: 14px;
    }

    @media (max-width: 1199.98px) {
      .cs-metrics-strip {
        grid-template-columns: repeat(2, 1fr);
      }
      .cs-desk {
        grid-template-columns: 1fr;
        grid-template-rows: 300px 560px 440px;
        height: auto;
      }
      .cs-col-left {
        border-right: none;
        border-bottom: 1px solid var(--cs-border);
      }
      .cs-col-right {
        border-left: none;
        border-top: 1px solid var(--cs-border);
      }
    }
  `],
  template: `
    <!-- SLEEK EXECUTIVE HEADER -->
    <div class="cs-top-bar">
      <div class="d-flex align-items-center gap-3 flex-wrap">
        <h4 class="cs-title">
          <span>Trung tâm CSKH &amp; Xử lý Khiếu nại</span>
        </h4>
        <span class="cs-live-pill" [class.online]="isRealtimeOnline()">
          <i class="fas fa-circle" style="font-size: 0.44rem;"></i>
          {{ isRealtimeOnline() ? 'Realtime trực tuyến' : 'Đang nối lại...' }}
        </span>
      </div>
      <div class="d-flex align-items-center gap-2">
        <button type="button" class="cs-btn" (click)="openMacroManager.set(!openMacroManager())">
          <i class="fas fa-bolt"></i>
          <span>Mẫu nhanh ({{ macros().length }})</span>
        </button>
        <button type="button" class="cs-btn cs-btn-primary" (click)="refreshAll()">
          <i class="fas fa-rotate" [class.fa-spin]="isLoading()"></i>
          <span>Làm mới</span>
        </button>
      </div>
    </div>

    <!-- COMPACT HORIZONTAL METRICS BAR -->
    <div class="cs-metrics-strip">
      <div class="cs-metric-cell">
        <span class="cs-metric-lbl">Tổng phiếu ({{ analytics()?.unreadAdminTotal || 0 }} mới)</span>
        <span class="cs-metric-val">{{ analytics()?.total || tickets().length }}</span>
      </div>
      <div class="cs-metric-cell">
        <span class="cs-metric-lbl">Chờ duyệt hoàn tiền</span>
        <span class="cs-metric-val" style="color: var(--cs-accent);">{{ analytics()?.pendingRefunds || 0 }}</span>
      </div>
      <div class="cs-metric-cell">
        <span class="cs-metric-lbl">Ưu tiên Khẩn / Quá SLA</span>
        <span class="cs-metric-val">{{ analytics()?.urgentActive || 0 }} <span style="font-size: 0.72rem; font-weight: 600; color: var(--cs-muted);">/ {{ analytics()?.slaBreached || 0 }}</span></span>
      </div>
      <div class="cs-metric-cell">
        <span class="cs-metric-lbl">Đã duyệt hoàn Online · CSAT {{ analytics()?.avgCsat || 4.9 }}★</span>
        <span class="cs-metric-val font-monospace">{{ (analytics()?.totalRefundedAmount || 0) | number:'1.0-0' }}đ</span>
      </div>
    </div>

    <!-- COLLAPSIBLE MACRO MANAGER -->
    <div *ngIf="openMacroManager()" class="cs-macro-drawer">
      <div class="d-flex align-items-center justify-content-between mb-2">
        <span class="fw-bold" style="font-size: 0.84rem; color: var(--cs-text);">Kho mẫu phản hồi nhanh</span>
        <button type="button" class="cs-tool-btn" (click)="openMacroManager.set(false)"><i class="fas fa-xmark"></i></button>
      </div>
      <div class="row g-2 mb-2">
        <div class="col-md-3"><input type="text" class="cs-input" [(ngModel)]="newMacro.title" placeholder="Tiêu đề mẫu..."></div>
        <div class="col-md-2">
          <select class="cs-select" [(ngModel)]="newMacro.category">
            <option value="BOOKING">Đặt phòng</option>
            <option value="PAYMENT_REFUND">Thanh toán Online</option>
            <option value="HOST_DISPUTE">Khiếu nại Host</option>
            <option value="ACCOUNT_VIP">Tài khoản &amp; VIP</option>
            <option value="OTHER">Chung</option>
          </select>
        </div>
        <div class="col-md-5"><input type="text" class="cs-input" [(ngModel)]="newMacro.content" placeholder="Nội dung phản hồi nhanh..."></div>
        <div class="col-md-2"><button type="button" class="cs-btn cs-btn-primary w-100" (click)="saveNewMacro()"><i class="fas fa-plus"></i> Thêm</button></div>
      </div>
      <div class="d-flex flex-wrap gap-1">
        <span *ngFor="let m of macros()" class="cs-badge">
          {{ m.title }}
          <button type="button" class="btn btn-link btn-sm p-0 ms-1 text-danger" (click)="removeMacro(m.id)"><i class="fas fa-xmark"></i></button>
        </span>
      </div>
    </div>

    <!-- UNIFIED 3-COLUMN ENTERPRISE HELPDESK FRAME -->
    <div class="cs-desk">

      <!-- COLUMN 1: CLEAN FLAT INBOX -->
      <aside class="cs-col cs-col-left">
        <div class="cs-col-head">
          <div class="cs-search-wrap">
            <i class="fas fa-magnifying-glass"></i>
            <input type="text" class="cs-input cs-search-input" [(ngModel)]="searchKeyword" (ngModelChange)="loadTickets()"
                   placeholder="Tìm mã phiếu, tên khách, #BK...">
          </div>
          <div class="cs-seg">
            <button type="button" class="cs-seg-btn" [class.active]="queueMode() === 'ALL'" (click)="setQueueMode('ALL')">Tất cả</button>
            <button type="button" class="cs-seg-btn" [class.active]="queueMode() === 'DISPUTES'" (click)="setQueueMode('DISPUTES')">Khiếu nại</button>
            <button type="button" class="cs-seg-btn" [class.active]="queueMode() === 'PENDING_REFUND'" (click)="setQueueMode('PENDING_REFUND')">Hoàn tiền</button>
            <button type="button" class="cs-seg-btn" [class.active]="queueMode() === 'OPEN'" (click)="setQueueMode('OPEN')">Mới mở</button>
          </div>
        </div>

        <div class="cs-scroll">
          <div *ngIf="tickets().length === 0" class="text-center px-3 py-5" style="color: var(--cs-muted); font-size: 0.79rem;">
            <i class="far fa-inbox fa-2x mb-2 d-block opacity-50"></i>
            Không có phiếu hỗ trợ nào phù hợp bộ lọc.
          </div>

          <div *ngFor="let t of tickets()" class="cs-thread"
               [class.active]="selectedTicket()?.id === t.id"
               (click)="selectTicket(t)">
            <div class="cs-avatar">{{ getInitials(t.userFullName || t.username) }}</div>
            <div class="min-w-0 flex-grow-1">
              <div class="d-flex align-items-center justify-content-between gap-2">
                <span class="fw-bold text-truncate" style="font-size: 0.81rem; color: var(--cs-text);">{{ t.userFullName || t.username }}</span>
                <span *ngIf="(t.unreadByAdmin || 0) > 0" class="cs-unread-dot" title="Tin nhắn mới"></span>
                <span *ngIf="(t.unreadByAdmin || 0) === 0" style="font-size: 0.66rem; color: var(--cs-muted); flex-shrink: 0;">{{ t.lastMessageAt | date:'dd/MM' }}</span>
              </div>
              <div class="text-truncate" style="font-size: 0.76rem; color: var(--cs-secondary); margin: 2px 0;">{{ t.subject }}</div>
              <div class="d-flex align-items-center justify-content-between gap-1 mt-1">
                <span class="font-monospace" style="font-size: 0.67rem; color: var(--cs-muted);">{{ t.ticketCode }}</span>
                <span class="cs-badge"
                      [class.cs-badge-success]="t.refundStatus === 'APPROVED' || t.refundStatus === 'REFUNDED' || t.status === 'RESOLVED'"
                      [class.cs-badge-danger]="t.priority === 'URGENT' || t.refundStatus === 'REJECTED'"
                      [class.cs-badge-accent]="t.refundStatus === 'PENDING_REVIEW' || t.refundStatus === 'INVESTIGATING'">
                  {{ (t.refundRequested && t.refundStatus && t.refundStatus !== 'NONE') ? getShortRefundLabel(t.refundStatus) : getStatusLabel(t.status) }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <!-- COLUMN 2: SPACIOUS LIVE CHAT -->
      <section class="cs-col cs-col-center">
        <ng-container *ngIf="selectedTicket() as tk; else emptyConversation">
          <!-- Slim 1-Row Chat Header -->
          <div class="cs-col-head d-flex align-items-center justify-content-between gap-2">
            <div class="d-flex align-items-center gap-2 min-w-0 flex-grow-1">
              <div class="cs-avatar" style="width: 32px; height: 32px; font-size: 0.7rem;">{{ getInitials(tk.userFullName || tk.username) }}</div>
              <div class="min-w-0">
                <div class="d-flex align-items-center gap-2 min-w-0">
                  <span class="fw-bold text-truncate" style="font-size: 0.87rem; color: var(--cs-text);" [title]="tk.subject">{{ tk.subject }}</span>
                </div>
                <div class="text-truncate" style="font-size: 0.7rem; color: var(--cs-muted);">
                  <span class="font-monospace fw-semibold" style="color: var(--cs-accent);">{{ tk.ticketCode }}</span>
                  · {{ tk.userFullName || tk.username }}
                  <span *ngIf="tk.bookingRef"> · {{ tk.bookingRef }}</span>
                </div>
              </div>
            </div>
            <div *ngIf="canEdit" class="d-flex align-items-center gap-2 flex-shrink-0">
              <button *ngIf="!tk.assignedAdmin" type="button" class="cs-btn" style="height: 30px; font-size: 0.73rem;" (click)="claimTicket(tk)">
                <i class="fas fa-hand"></i> Nhận xử lý
              </button>
              <button *ngIf="tk.status !== 'RESOLVED' && tk.status !== 'CLOSED'" type="button" class="cs-btn cs-btn-primary" style="height: 30px; font-size: 0.73rem;" (click)="markResolved(tk)">
                <i class="fas fa-check"></i> Hoàn tất
              </button>
            </div>
          </div>

          <!-- Messages Stream (Fixed Frame + Smooth Vertical Scrollbar) -->
          <div class="cs-chat-wrap">
            <div class="cs-scroll cs-chat-stream" #adminChatScroll (scroll)="onAdminChatScroll()">
              <div *ngFor="let msg of messages()" class="cs-msg"
                   [class.is-admin]="msg.senderRole === 'ADMIN'"
                   [class.is-sys]="msg.senderRole === 'SYSTEM'"
                   [class.is-note]="msg.isInternalNote">
                <div *ngIf="msg.senderRole === 'CUSTOMER'" class="cs-avatar" style="width: 28px; height: 28px; font-size: 0.66rem; margin-top: 2px;">
                  {{ getInitials(msg.senderName || tk.userFullName || tk.username) }}
                </div>
                <div class="min-w-0" [class.w-100]="msg.senderRole === 'SYSTEM'">
                  <div class="cs-msg-bubble">
                    <div *ngIf="msg.isInternalNote" class="fw-bold mb-1" style="font-size: 0.69rem; color: #d97706;">
                      <i class="fas fa-lock me-1"></i>GHI CHÚ NỘI BỘ (Khách không nhìn thấy)
                    </div>
                    <div *ngIf="msg.senderRole === 'SYSTEM'" class="fw-bold mb-1" style="font-size: 0.69rem; color: var(--cs-accent);">
                      <i class="fas fa-shield-halved me-1"></i>HỆ THỐNG CSKH SMARTSTAY
                    </div>
                    <div>{{ msg.content }}</div>
                    <a *ngIf="msg.attachmentUrl" [href]="supportService.resolveAttachmentUrl(msg.attachmentUrl)" target="_blank" rel="noopener">
                      <img [src]="supportService.resolveAttachmentUrl(msg.attachmentUrl)" alt="Ảnh đính kèm" class="cs-msg-img">
                    </a>
                  </div>
                  <div class="cs-msg-meta">
                    {{ msg.senderName || msg.senderUsername }} · {{ msg.createdAt | date:'dd/MM HH:mm' }}
                  </div>
                </div>
              </div>

              <!-- Live Customer Typing Indicator -->
              <div *ngIf="customerTypingLabel()" class="cs-msg">
                <div class="cs-avatar" style="width: 28px; height: 28px; font-size: 0.66rem;">{{ getInitials(tk.userFullName || tk.username) }}</div>
                <div class="cs-msg-bubble" style="font-size: 0.76rem; color: var(--cs-muted); font-style: italic;">
                  <i class="fas fa-ellipsis fa-fade me-1" style="color: var(--cs-accent);"></i>{{ customerTypingLabel() }}
                </div>
              </div>
            </div>

            <button *ngIf="showAdminJumpBtn()" type="button" class="cs-jump-btn" (click)="scrollChatToBottom(true)">
              <i class="fas fa-arrow-down"></i>
              <span>Tin mới nhất</span>
            </button>
          </div>

          <!-- Smart Copilot Suggestions -->
          <div *ngIf="canEdit && aiDrafts().length > 0" class="cs-copilot-strip">
            <div class="d-flex align-items-center justify-content-between mb-2">
              <span class="fw-bold" style="font-size: 0.72rem; color: var(--cs-accent);">
                <i class="fas fa-wand-magic-sparkles me-1"></i>Gợi ý phản hồi AI (nhấn để chèn)
              </span>
              <button type="button" class="cs-tool-btn" style="height: 22px;" (click)="aiDrafts.set([])">Ẩn</button>
            </div>
            <div class="row g-2">
              <div class="col-4" *ngFor="let d of aiDrafts()">
                <div class="cs-draft-item h-100" (click)="applyDraft(d.content)">
                  <div class="fw-bold mb-1 text-truncate" style="font-size: 0.71rem; color: var(--cs-accent);">{{ d.label }}</div>
                  <div style="font-size: 0.69rem; color: var(--cs-secondary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
                    {{ d.content }}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Unified Intercom-Style Composer Box (Hidden in Read-Only VIEW mode) -->
          <div *ngIf="canEdit" class="cs-composer-wrap">
            <div *ngIf="adminAttachmentUrl()" class="d-flex align-items-center gap-2 mb-2">
              <span class="cs-badge cs-badge-accent">
                <i class="fas fa-image"></i> Ảnh chứng từ sẵn sàng gửi
                <button type="button" class="btn btn-link btn-sm p-0 ms-1 text-danger" (click)="adminAttachmentUrl.set('')"><i class="fas fa-xmark"></i></button>
              </span>
            </div>

            <div class="cs-composer-box" [class.is-note-mode]="replyIsInternalNote()">
              <div class="cs-composer-top">
                <div class="d-flex align-items-center gap-1">
                  <button type="button" class="cs-mode-link" [class.active]="!replyIsInternalNote()" (click)="replyIsInternalNote.set(false)">
                    <i class="fas fa-reply me-1"></i>Phản hồi khách
                  </button>
                  <button type="button" class="cs-mode-link" [class.active]="replyIsInternalNote()" (click)="replyIsInternalNote.set(true)">
                    <i class="fas fa-lock me-1"></i>Ghi chú nội bộ
                  </button>
                </div>
                <div class="d-flex align-items-center gap-1">
                  <select class="cs-select" style="width: auto; max-width: 160px; height: 26px; font-size: 0.71rem; border-color: transparent; background: transparent;"
                          (change)="insertMacroFromSelect($event)">
                    <option value="">Mẫu nhanh...</option>
                    <option *ngFor="let m of macros()" [value]="m.id">{{ m.title }}</option>
                  </select>
                  <button type="button" class="cs-tool-btn" style="height: 26px;" [disabled]="loadingAiDrafts()" (click)="fetchSmartDrafts(tk.id)">
                    <i class="fas" [ngClass]="loadingAiDrafts() ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'"></i>
                    <span>Gợi ý AI</span>
                  </button>
                </div>
              </div>

              <textarea class="cs-composer-textarea" rows="2" [(ngModel)]="replyText"
                        [placeholder]="replyIsInternalNote() ? 'Viết ghi chú nội bộ cho đội ngũ CSKH (khách không nhìn thấy)...' : 'Nhắn tin phản hồi khách hàng... (Ctrl+Enter để gửi)'"
                        (ngModelChange)="onAdminComposerInput()"
                        (keydown.control.enter)="sendReply()"></textarea>

              <div class="cs-composer-foot">
                <label class="cs-tool-btn mb-0" title="Đính kèm ảnh biên lai / chứng từ">
                  <i class="fas" [ngClass]="uploadingAdminImg() ? 'fa-spinner fa-spin' : 'fa-image'"></i>
                  <span>Đính kèm ảnh</span>
                  <input type="file" accept="image/*" hidden (change)="onUploadAdminEvidence($event)">
                </label>
                <button type="button" class="cs-btn cs-btn-primary" style="height: 30px; padding: 0 14px; font-size: 0.75rem;"
                        [disabled]="sendingReply() || (!replyText.trim() && !adminAttachmentUrl())"
                        (click)="sendReply()">
                  <i class="fas fa-paper-plane"></i>
                  <span>{{ replyIsInternalNote() ? 'Lưu ghi chú' : 'Gửi' }}</span>
                </button>
              </div>
            </div>
          </div>
        </ng-container>

        <ng-template #emptyConversation>
          <div class="d-flex flex-column align-items-center justify-content-center h-100 p-4 text-center" style="color: var(--cs-muted);">
            <div class="cs-avatar mb-3" style="width: 48px; height: 48px; font-size: 1.15rem;"><i class="fas fa-headset"></i></div>
            <div class="fw-bold mb-1" style="font-size: 0.9rem; color: var(--cs-text);">Chọn một hội thoại để bắt đầu xử lý</div>
            <div style="font-size: 0.77rem; max-width: 300px;">
              Mọi tin nhắn, trạng thái khiếu nại và phê duyệt hoàn tiền Online được đồng bộ trực tiếp thời gian thực.
            </div>
          </div>
        </ng-template>
      </section>

      <!-- COLUMN 3: TABBED CLEAN INSPECTOR -->
      <aside class="cs-col cs-col-right">
        <div class="cs-col-head">
          <div class="cs-seg cs-seg-2">
            <button type="button" class="cs-seg-btn" [class.active]="inspectorTab() === 'CASE'" (click)="inspectorTab.set('CASE')">
              Hồ sơ &amp; Hoàn tiền
            </button>
            <button type="button" class="cs-seg-btn" [class.active]="inspectorTab() === 'CONTROLS'" (click)="inspectorTab.set('CONTROLS')">
              Điều phối &amp; SLA
            </button>
          </div>
        </div>

        <div class="cs-scroll cs-inspector-body" *ngIf="selectedTicket() as tk">
          <!-- TAB 1: CUSTOMER + DISPUTE + ONLINE REFUND -->
          <ng-container *ngIf="inspectorTab() === 'CASE'">
            <div class="d-flex align-items-center gap-2 pb-3 mb-3 border-bottom" style="border-color: var(--cs-border) !important;">
              <div class="cs-avatar" style="width: 38px; height: 38px;">{{ getInitials(tk.userFullName || tk.username) }}</div>
              <div class="min-w-0">
                <div class="fw-bold text-truncate" style="font-size: 0.84rem; color: var(--cs-text);">{{ tk.userFullName || tk.username }}</div>
                <div class="text-truncate font-monospace" style="font-size: 0.71rem; color: var(--cs-muted);">&#64;{{ tk.username }} · {{ tk.userRole || 'USER' }}</div>
              </div>
            </div>

            <div class="mb-3" *ngIf="tk.userEmail || tk.userPhone || tk.bookingRef || tk.propertyName">
              <div class="cs-sec-title">Liên hệ &amp; Đơn đặt phòng</div>
              <div class="cs-kv" *ngIf="tk.userEmail"><span class="cs-kv-lbl">Email</span><span class="cs-kv-val">{{ tk.userEmail }}</span></div>
              <div class="cs-kv" *ngIf="tk.userPhone"><span class="cs-kv-lbl">SĐT</span><span class="cs-kv-val font-monospace">{{ tk.userPhone }}</span></div>
              <div class="cs-kv" *ngIf="tk.bookingRef"><span class="cs-kv-lbl">Mã đơn</span><strong class="cs-kv-val font-monospace" style="color: var(--cs-accent);">{{ tk.bookingRef }}</strong></div>
              <div class="cs-kv" *ngIf="tk.propertyName"><span class="cs-kv-lbl">Cơ sở</span><strong class="cs-kv-val">{{ tk.propertyName }}</strong></div>
              <div class="cs-kv" *ngIf="tk.roomInfo"><span class="cs-kv-lbl">Phòng</span><span class="cs-kv-val">{{ tk.roomInfo }}</span></div>
            </div>

            <!-- Dispute & Online Refund Card -->
            <div class="cs-refund-card">
              <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                <span class="cs-sec-title mb-0">Khiếu nại &amp; Hoàn tiền</span>
                <span *ngIf="tk.refundStatus && tk.refundStatus !== 'NONE'" class="cs-badge"
                      [class.cs-badge-success]="tk.refundStatus === 'APPROVED' || tk.refundStatus === 'REFUNDED'"
                      [class.cs-badge-danger]="tk.refundStatus === 'REJECTED'"
                      [class.cs-badge-accent]="tk.refundStatus === 'PENDING_REVIEW' || tk.refundStatus === 'INVESTIGATING'">
                  {{ getShortRefundLabel(tk.refundStatus) }}
                </span>
              </div>
              <div class="cs-kv" *ngIf="tk.disputeReasonLabel"><span class="cs-kv-lbl">Lý do</span><strong class="cs-kv-val">{{ tk.disputeReasonLabel }}</strong></div>
              <div class="cs-kv" *ngIf="tk.paidAmount"><span class="cs-kv-lbl">Đã thanh toán</span><strong class="cs-kv-val font-monospace">{{ tk.paidAmount | number:'1.0-0' }}đ</strong></div>
              <div class="cs-kv" *ngIf="tk.refundAmountRequested"><span class="cs-kv-lbl">Đề nghị hoàn</span><strong class="cs-kv-val font-monospace" style="color: var(--cs-accent);">{{ tk.refundAmountRequested | number:'1.0-0' }}đ</strong></div>
              <div class="cs-kv" *ngIf="tk.refundAmountApproved"><span class="cs-kv-lbl">Đã duyệt hoàn</span><strong class="cs-kv-val font-monospace" style="color: var(--cs-success);">{{ tk.refundAmountApproved | number:'1.0-0' }}đ</strong></div>
              <div class="cs-kv" *ngIf="tk.refundDestination"><span class="cs-kv-lbl">Kênh hoàn</span><span class="cs-kv-val">{{ tk.refundDestination }}</span></div>
              <div class="cs-kv" *ngIf="tk.refundTransactionRef"><span class="cs-kv-lbl">Mã GD hoàn</span><strong class="cs-kv-val font-monospace" style="color: var(--cs-success);">{{ tk.refundTransactionRef }}</strong></div>

              <div *ngIf="tk.resolutionSummary" class="mt-2 pt-2 border-top" style="border-color: var(--cs-border) !important; font-size: 0.73rem; color: var(--cs-secondary); line-height: 1.45;">
                <strong style="color: var(--cs-text);">Kết luận:</strong> {{ tk.resolutionSummary }}
              </div>

              <button *ngIf="canEdit" type="button" class="cs-btn cs-btn-primary w-100 mt-3" (click)="openRefundModal(tk)">
                <i class="fas fa-gavel"></i> Xác minh &amp; Duyệt Hoàn tiền
              </button>
            </div>

            <!-- CSAT Rating Display -->
            <div *ngIf="tk.csatRating" class="p-3 rounded-3" style="background: var(--cs-accent-soft); border: 1px solid var(--cs-accent-border);">
              <div class="cs-sec-title mb-1" style="color: var(--cs-accent);">Đánh giá CSAT</div>
              <div class="fw-bold" style="color: #f59e0b; font-size: 0.9rem;">
                <i class="fas fa-star" *ngFor="let s of [1,2,3,4,5]" [style.opacity]="s <= tk.csatRating ? 1 : 0.25"></i>
                <span class="ms-2" style="color: var(--cs-text); font-size: 0.8rem;">{{ tk.csatRating }}/5</span>
              </div>
              <div *ngIf="tk.csatComment" class="mt-1" style="font-size: 0.74rem; color: var(--cs-secondary);">{{ tk.csatComment }}</div>
            </div>
          </ng-container>

          <!-- TAB 2: TRIAGE, SLA & TICKET CONTROLS -->
          <ng-container *ngIf="inspectorTab() === 'CONTROLS'">
            <div class="mb-3">
              <div class="cs-sec-title">Phân tích tự động &amp; SLA</div>
              <div class="p-2 rounded-2 mb-2" style="background: var(--cs-canvas); border: 1px solid var(--cs-border); font-size: 0.74rem; color: var(--cs-secondary); line-height: 1.45;">
                {{ tk.smartSummary || 'Đang xử lý theo quy trình CSKH SmartStay.' }}
              </div>
              <div class="cs-kv">
                <span class="cs-kv-lbl">Cảm xúc</span>
                <span class="cs-badge" [class.cs-badge-danger]="tk.sentiment === 'URGENT_RISK' || tk.sentiment === 'FRUSTRATED'">{{ getSentimentLabel(tk.sentiment) }}</span>
              </div>
              <div class="cs-kv">
                <span class="cs-kv-lbl">Hạn SLA</span>
                <span class="cs-kv-val font-monospace fw-semibold" [style.color]="tk.slaBreached ? 'var(--cs-danger)' : 'var(--cs-text)'">
                  {{ tk.slaBreached ? 'Quá hạn SLA' : (tk.slaDueAt | date:'dd/MM HH:mm') }}
                </span>
              </div>
              <div class="cs-kv">
                <span class="cs-kv-lbl">Phụ trách</span>
                <span class="cs-kv-val font-monospace">{{ tk.assignedAdmin || 'Chưa phân công' }}</span>
              </div>
            </div>

            <div class="d-flex flex-column gap-2 mb-4">
              <div>
                <label class="cs-sec-title d-block mb-1">Trạng thái</label>
                <select class="cs-select" [disabled]="!canEdit" [ngModel]="tk.status" (ngModelChange)="canEdit && updateMeta(tk, { status: $event })">
                  <option value="OPEN">Mới mở</option>
                  <option value="IN_PROGRESS">Đang xử lý</option>
                  <option value="WAITING_CUSTOMER">Chờ khách phản hồi</option>
                  <option value="RESOLVED">Đã giải quyết</option>
                  <option value="CLOSED">Đã đóng phiếu</option>
                </select>
              </div>
              <div>
                <label class="cs-sec-title d-block mb-1">Mức độ ưu tiên</label>
                <select class="cs-select" [disabled]="!canEdit" [ngModel]="tk.priority" (ngModelChange)="canEdit && updateMeta(tk, { priority: $event })">
                  <option value="URGENT">Khẩn cấp (SLA 1h)</option>
                  <option value="HIGH">Cao (SLA 4h)</option>
                  <option value="NORMAL">Bình thường (SLA 12h)</option>
                  <option value="LOW">Thấp (SLA 24h)</option>
                </select>
              </div>
              <div>
                <label class="cs-sec-title d-block mb-1">Danh mục</label>
                <select class="cs-select" [disabled]="!canEdit" [ngModel]="tk.category" (ngModelChange)="canEdit && updateMeta(tk, { category: $event })">
                  <option value="BOOKING">Đặt phòng &amp; Lịch lưu trú</option>
                  <option value="PAYMENT_REFUND">Thanh toán Online &amp; Hoàn tiền</option>
                  <option value="HOST_DISPUTE">Khiếu nại Cơ sở lưu trú</option>
                  <option value="ACCOUNT_VIP">Tài khoản &amp; Hội viên VIP</option>
                  <option value="TECHNICAL">Kỹ thuật &amp; Hệ thống</option>
                  <option value="OTHER">Hỗ trợ chung</option>
                </select>
              </div>
            </div>

            <button *ngIf="canEdit" type="button" class="cs-btn w-100" style="color: var(--cs-danger);" (click)="archiveTicket(tk)">
              <i class="fas fa-box-archive"></i> Lưu trữ / Ẩn phiếu
            </button>
          </ng-container>
        </div>
      </aside>
    </div>

    <!-- MODAL: ADMIN COMPLAINT VERIFICATION & ONLINE REFUND DECISION -->
    <div *ngIf="refundModalTicket() as rtk" class="cs-modal-backdrop" (click)="refundModalTicket.set(null)">
      <div class="cs-modal-card" (click)="$event.stopPropagation()">
        <div class="d-flex align-items-start justify-content-between gap-2 pb-3 mb-3 border-bottom" style="border-color: var(--cs-border) !important;">
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="cs-badge cs-badge-accent font-monospace">{{ rtk.ticketCode }}</span>
              <span *ngIf="rtk.bookingRef" class="cs-badge font-monospace">{{ rtk.bookingRef }}</span>
            </div>
            <h5 class="fw-bold mb-0" style="font-size: 0.98rem;">Xử Lý Khiếu Nại &amp; Phê Duyệt Hoàn Tiền Online</h5>
            <div style="font-size: 0.74rem; color: var(--cs-muted);">
              Khách hàng: <strong>{{ rtk.userFullName || rtk.username }}</strong>
              <span *ngIf="rtk.propertyName"> · {{ rtk.propertyName }}</span>
            </div>
          </div>
          <button type="button" class="cs-btn" style="width: 32px; padding: 0;" (click)="refundModalTicket.set(null)">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <div class="d-flex flex-column gap-3">
          <div>
            <label class="cs-sec-title d-block mb-2">1. Quyết định xử lý *</label>
            <div class="row g-2">
              <div class="col-6">
                <button type="button" class="cs-btn w-100" [class.cs-btn-primary]="refundForm.decision === 'INVESTIGATING'" (click)="refundForm.decision = 'INVESTIGATING'">
                  <i class="fas fa-magnifying-glass"></i> Đang điều tra lý do
                </button>
              </div>
              <div class="col-6">
                <button type="button" class="cs-btn w-100" [class.cs-btn-primary]="refundForm.decision === 'APPROVED'" (click)="refundForm.decision = 'APPROVED'">
                  <i class="fas fa-file-circle-check"></i> Duyệt hoàn tiền Online
                </button>
              </div>
              <div class="col-6">
                <button type="button" class="cs-btn w-100" [class.cs-btn-primary]="refundForm.decision === 'REFUNDED'" (click)="refundForm.decision = 'REFUNDED'">
                  <i class="fas fa-building-columns"></i> Đã chuyển hoàn Online
                </button>
              </div>
              <div class="col-6">
                <button type="button" class="cs-btn w-100"
                        [style.borderColor]="refundForm.decision === 'REJECTED' ? 'var(--cs-danger)' : ''"
                        [style.color]="refundForm.decision === 'REJECTED' ? 'var(--cs-danger)' : ''"
                        (click)="refundForm.decision = 'REJECTED'">
                  <i class="fas fa-ban"></i> Từ chối hoàn tiền
                </button>
              </div>
            </div>
          </div>

          <div *ngIf="refundForm.decision === 'APPROVED' || refundForm.decision === 'REFUNDED'" class="row g-2 p-3 rounded-3"
               style="background: var(--cs-canvas); border: 1px solid var(--cs-border);">
            <div class="col-md-4">
              <label class="cs-sec-title d-block mb-1">Số tiền hoàn (VNĐ) *</label>
              <input type="number" class="cs-input font-monospace" [(ngModel)]="refundForm.approvedAmount" min="0">
            </div>
            <div class="col-md-4">
              <label class="cs-sec-title d-block mb-1">Cổng hoàn 100% Online</label>
              <select class="cs-select" [(ngModel)]="refundForm.refundMethod">
                <option value="VNPAY">VNPAY-QR / ATM</option>
                <option value="MOMO">Ví MoMo</option>
                <option value="BANK_TRANSFER">Chuyển khoản VietQR</option>
                <option value="CREDIT_CARD">Thẻ Visa / Mastercard</option>
              </select>
            </div>
            <div class="col-md-4">
              <label class="cs-sec-title d-block mb-1">Mã GD hoàn</label>
              <input type="text" class="cs-input font-monospace" [(ngModel)]="refundForm.refundTransactionRef" placeholder="Tự sinh RF-...">
            </div>
            <div class="col-12">
              <label class="cs-sec-title d-block mb-1">Tài khoản / Ví nhận hoàn tiền Online</label>
              <input type="text" class="cs-input" [(ngModel)]="refundForm.refundDestination" placeholder="Mặc định: tài khoản / ví gốc">
            </div>
          </div>

          <div>
            <label class="cs-sec-title d-block mb-1">2. Lý do xác minh &amp; Kết luận gửi khách *</label>
            <div class="d-flex flex-wrap gap-1 mb-2">
              <button type="button" class="cs-btn" style="height: 26px; font-size: 0.7rem;" (click)="applyRefundReasonTemplate('CANCEL_FAULT')">Sàn/Host hủy — Hoàn 100%</button>
              <button type="button" class="cs-btn" style="height: 26px; font-size: 0.7rem;" (click)="applyRefundReasonTemplate('DOUBLE_PAY')">Trừ trùng Online — Hoàn dư</button>
              <button type="button" class="cs-btn" style="height: 26px; font-size: 0.7rem;" (click)="applyRefundReasonTemplate('ROOM_BAD')">Phòng sai mô tả — Hoàn KH</button>
              <button type="button" class="cs-btn" style="height: 26px; font-size: 0.7rem;" (click)="applyRefundReasonTemplate('INVESTIGATE')">Đang đối soát</button>
            </div>
            <textarea class="cs-textarea" rows="3" [(ngModel)]="refundForm.resolutionSummary"
                      placeholder="Giải thích rõ nguyên nhân và quyết định hoàn tiền trực tuyến cho khách hàng..."></textarea>
          </div>

          <div class="d-flex align-items-center justify-content-between pt-2 border-top" style="border-color: var(--cs-border) !important;">
            <span style="font-size: 0.72rem; color: var(--cs-muted);">
              Tự động gửi biên nhận vào chat realtime &amp; thông báo ngay cho khách.
            </span>
            <div class="d-flex gap-2">
              <button type="button" class="cs-btn" (click)="refundModalTicket.set(null)">Đóng</button>
              <button type="button" class="cs-btn cs-btn-primary" [disabled]="submittingRefund()" (click)="submitRefundDecision()">
                <i class="fas" [ngClass]="submittingRefund() ? 'fa-spinner fa-spin' : 'fa-check-double'"></i>
                <span>{{ submittingRefund() ? 'Đang xử lý...' : 'Xác nhận quyết định' }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class AdminSupportComponent implements OnInit, OnDestroy {
  @Input() theme: 'dark' | 'light' = 'dark';
  @Input() canEdit = true;
  @ViewChild('adminChatScroll') adminChatScroll?: ElementRef<HTMLDivElement>;
  readonly supportService = inject(SupportService);
  private readonly toastService = inject(ToastService);
  private readonly authService = inject(AuthService);

  tickets = signal<SupportTicketItem[]>([]);
  selectedTicket = signal<SupportTicketItem | null>(null);
  messages = signal<SupportMessageItem[]>([]);
  analytics = signal<SupportAnalyticsDTO | null>(null);
  macros = signal<SupportMacroItem[]>([]);
  aiDrafts = signal<{ style: string; label: string; content: string }[]>([]);

  queueMode = signal<'ALL' | 'DISPUTES' | 'PENDING_REFUND' | 'OPEN' | 'RESOLVED'>('ALL');
  inspectorTab = signal<'CASE' | 'CONTROLS'>('CASE');
  searchKeyword = '';
  replyText = '';
  replyIsInternalNote = signal<boolean>(false);
  isLoading = signal<boolean>(false);
  sendingReply = signal<boolean>(false);
  loadingAiDrafts = signal<boolean>(false);
  openMacroManager = signal<boolean>(false);
  uploadingAdminImg = signal<boolean>(false);
  adminAttachmentUrl = signal<string>('');
  isRealtimeOnline = signal<boolean>(false);
  customerTypingLabel = signal<string>('');
  showAdminJumpBtn = signal<boolean>(false);

  private lastTypingSentAt = 0;
  private customerTypingTimer: any = null;
  private fallbackPollTimer: any = null;

  // Refund & Dispute Resolution Modal State
  refundModalTicket = signal<SupportTicketItem | null>(null);
  submittingRefund = signal<boolean>(false);
  refundForm = {
    decision: 'APPROVED' as 'INVESTIGATING' | 'APPROVED' | 'REFUNDED' | 'REJECTED',
    approvedAmount: 0,
    refundMethod: 'VNPAY',
    refundDestination: '',
    refundTransactionRef: '',
    resolutionSummary: ''
  };

  newMacro = { title: '', category: 'BOOKING', content: '' };
  private closeSse: (() => void) | null = null;
  private selectedMacroId: number | undefined;

  ngOnInit(): void {
    this.refreshAll();
    this.closeSse = this.supportService.connectRealtimeStream(
      (evt, data) => this.handleRealtimeEvent(evt, data),
      connected => {
        this.isRealtimeOnline.set(connected);
        if (connected) {
          this.loadAnalytics();
          this.loadTickets(false);
          const cur = this.selectedTicket();
          if (cur) this.loadTicketDetail(cur.id);
        }
      }
    );

    this.fallbackPollTimer = setInterval(() => {
      if (!this.isRealtimeOnline()) {
        this.loadAnalytics();
        this.loadTickets(false);
        const cur = this.selectedTicket();
        if (cur) this.loadTicketDetail(cur.id);
      }
    }, 6000);
  }

  ngOnDestroy(): void {
    this.closeSse?.();
    if (this.customerTypingTimer) clearTimeout(this.customerTypingTimer);
    if (this.fallbackPollTimer) clearInterval(this.fallbackPollTimer);
  }

  private handleRealtimeEvent(evt: string, data: any): void {
    const cur = this.selectedTicket();

    if (evt === 'typing') {
      if (!cur || data?.ticketId !== cur.id) return;
      if ((data?.senderRole || '').toUpperCase() === 'CUSTOMER') {
        if (data?.typing) {
          this.customerTypingLabel.set(`${data?.senderName || 'Khách hàng'} đang nhập tin nhắn...`);
          this.scrollChatToBottom();
          if (this.customerTypingTimer) clearTimeout(this.customerTypingTimer);
          this.customerTypingTimer = setTimeout(() => this.customerTypingLabel.set(''), 4200);
        } else {
          this.customerTypingLabel.set('');
        }
      }
      return;
    }

    if (evt === 'ticket_created' && data?.id) {
      this.loadAnalytics();
      this.supportService.refreshAdminUnreadCount();
      if (this.matchesCurrentQueue(data)) {
        this.tickets.update(list => list.some(i => i.id === data.id) ? list : [data, ...list]);
      }
      this.supportService.playSoftChime();
      this.toastService.info(`Phiếu mới [${data.ticketCode}]: ${data.subject}`);
      return;
    }

    if (evt === 'message_created' && data?.message) {
      const msg: SupportMessageItem = data.message;
      const tk: SupportTicketItem | undefined = data.ticket;
      const tid = Number(data.ticketId || tk?.id);

      this.loadAnalytics();

      if (tk) {
        this.tickets.update(list => {
          const exists = list.some(i => i.id === tk.id);
          const patched = (cur && cur.id === tk.id) ? { ...tk, unreadByAdmin: 0 } : tk;
          if (!exists && !this.matchesCurrentQueue(patched)) return list;
          return [patched, ...list.filter(i => i.id !== tk.id)];
        });
      }

      if (cur && cur.id === tid) {
        this.customerTypingLabel.set('');
        if (tk) this.selectedTicket.set({ ...tk, unreadByAdmin: 0 });
        this.messages.update(arr => arr.some(m => m.id === msg.id) ? arr : [...arr, msg]);
        this.scrollChatToBottom();
        if ((msg.senderRole || '').toUpperCase() === 'CUSTOMER') {
          this.supportService.getTicketDetail(tid).subscribe({
            next: () => this.supportService.refreshAdminUnreadCount(),
            error: () => {}
          });
        }
      } else if ((msg.senderRole || '').toUpperCase() === 'CUSTOMER') {
        this.supportService.refreshAdminUnreadCount();
      }

      if ((msg.senderRole || '').toUpperCase() === 'CUSTOMER') {
        this.supportService.playSoftChime();
      }
      return;
    }

    if (evt === 'ticket_updated' && data?.id) {
      this.loadAnalytics();
      this.tickets.update(list => list.map(i => i.id === data.id ? data : i));
      if (cur && cur.id === data.id) {
        this.selectedTicket.set(data);
      }
    }
  }

  private matchesCurrentQueue(t: SupportTicketItem): boolean {
    const mode = this.queueMode();
    if (mode === 'OPEN') return (t.status || '').toUpperCase() === 'OPEN';
    if (mode === 'RESOLVED') return (t.status || '').toUpperCase() === 'RESOLVED';
    if (mode === 'DISPUTES') return t.ticketType === 'COMPLAINT' || t.ticketType === 'REFUND_CLAIM' || Boolean(t.refundRequested);
    if (mode === 'PENDING_REFUND') return t.refundStatus === 'PENDING_REVIEW' || t.refundStatus === 'INVESTIGATING';
    return true;
  }

  onAdminComposerInput(): void {
    const tk = this.selectedTicket();
    if (!tk || this.replyIsInternalNote()) return;
    const now = Date.now();
    if (now - this.lastTypingSentAt < 2500) return;
    this.lastTypingSentAt = now;
    const curUser = this.authService.currentUserSignal();
    const senderName = curUser ? `${curUser.firstName || ''} ${curUser.lastName || ''}`.trim() || curUser.username : 'Chuyên viên CSKH SmartStay';
    this.supportService.sendTyping(tk.id, true, senderName).subscribe({ error: () => {} });
  }

  onAdminChatScroll(): void {
    const el = this.adminChatScroll?.nativeElement;
    if (!el) return;
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
    this.showAdminJumpBtn.set(dist > 120);
  }

  scrollChatToBottom(force = false): void {
    setTimeout(() => {
      const el = this.adminChatScroll?.nativeElement;
      if (!el) return;
      const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
      if (force || dist < 180 || !this.showAdminJumpBtn()) {
        el.scrollTop = el.scrollHeight;
        this.showAdminJumpBtn.set(false);
      }
    }, 60);
  }

  refreshAll(): void {
    this.loadAnalytics();
    this.loadMacros();
    this.loadTickets(true);
  }

  setQueueMode(mode: 'ALL' | 'DISPUTES' | 'PENDING_REFUND' | 'OPEN' | 'RESOLVED'): void {
    this.queueMode.set(mode);
    this.loadTickets(false);
  }

  loadAnalytics(): void {
    this.supportService.getAnalytics().subscribe({
      next: res => this.analytics.set(res),
      error: () => {}
    });
  }

  loadMacros(): void {
    this.supportService.getMacros().subscribe({
      next: list => this.macros.set(list || []),
      error: () => {}
    });
  }

  loadTickets(autoSelectFirst = false): void {
    this.isLoading.set(true);
    const mode = this.queueMode();
    const filters: any = { keyword: this.searchKeyword };
    if (mode === 'OPEN') filters.status = 'OPEN';
    else if (mode === 'RESOLVED') filters.status = 'RESOLVED';
    else if (mode === 'DISPUTES') filters.ticketType = 'DISPUTES';
    else if (mode === 'PENDING_REFUND') filters.refundStatus = 'ACTION_REQUIRED';

    this.supportService.getAdminTickets(filters).subscribe({
      next: list => {
        this.isLoading.set(false);
        this.tickets.set(list || []);
        if (autoSelectFirst && !this.selectedTicket() && list && list.length > 0) {
          this.selectTicket(list[0]);
        }
      },
      error: () => this.isLoading.set(false)
    });
  }

  selectTicket(t: SupportTicketItem): void {
    const hadUnread = Number(t.unreadByAdmin || 0) > 0;
    const cleared = hadUnread ? { ...t, unreadByAdmin: 0 } : t;
    this.selectedTicket.set(cleared);
    if (hadUnread) {
      this.tickets.update(list => list.map(i => i.id === t.id ? { ...i, unreadByAdmin: 0 } : i));
      this.supportService.decrementAdminUnreadCount();
    }
    this.aiDrafts.set([]);
    this.showAdminJumpBtn.set(false);
    this.loadTicketDetail(t.id, true);
  }

  loadTicketDetail(id: number, forceScroll = false): void {
    this.supportService.getTicketDetail(id).subscribe({
      next: res => {
        this.selectedTicket.set(res.ticket);
        this.messages.set(res.messages || []);
        this.tickets.update(list => list.map(i => i.id === res.ticket.id ? res.ticket : i));
        this.loadAnalytics();
        this.supportService.refreshAdminUnreadCount();
        this.scrollChatToBottom(forceScroll);
      },
      error: () => {}
    });
  }

  claimTicket(t: SupportTicketItem): void {
    const adminName = this.authService.currentUserSignal()?.username || 'admin';
    this.supportService.assignTicket(t.id, adminName).subscribe({
      next: updated => {
        this.selectedTicket.set(updated);
        this.tickets.update(list => list.map(i => i.id === updated.id ? updated : i));
        this.toastService.success(`Đã nhận xử lý phiếu ${updated.ticketCode}.`);
      },
      error: err => this.toastService.error(err?.error?.message || 'Không thể phân công phiếu.')
    });
  }

  markResolved(t: SupportTicketItem): void {
    this.updateMeta(t, { status: 'RESOLVED' });
  }

  updateMeta(t: SupportTicketItem, payload: any): void {
    this.supportService.updateTicketStatus(t.id, payload).subscribe({
      next: updated => {
        this.selectedTicket.set(updated);
        this.tickets.update(list => list.map(i => i.id === updated.id ? updated : i));
        this.loadTicketDetail(updated.id);
        this.loadAnalytics();
        this.toastService.success(`Đã cập nhật phiếu ${updated.ticketCode}.`);
      },
      error: err => this.toastService.error(err?.error?.message || 'Không thể cập nhật phiếu.')
    });
  }

  fetchSmartDrafts(ticketId: number): void {
    this.loadingAiDrafts.set(true);
    this.supportService.getSmartReplySuggestions(ticketId).subscribe({
      next: res => {
        this.loadingAiDrafts.set(false);
        this.aiDrafts.set(res?.drafts || []);
      },
      error: () => {
        this.loadingAiDrafts.set(false);
        this.toastService.error('Không thể tạo gợi ý phản hồi lúc này.');
      }
    });
  }

  applyDraft(content: string): void {
    this.replyText = content;
    this.replyIsInternalNote.set(false);
  }

  insertMacroFromSelect(ev: Event): void {
    const select = ev.target as HTMLSelectElement;
    const id = Number(select.value);
    if (!id) return;
    const found = this.macros().find(m => m.id === id);
    if (found) {
      this.replyText = found.content;
      this.selectedMacroId = found.id;
      this.replyIsInternalNote.set(false);
    }
    select.value = '';
  }

  onUploadAdminEvidence(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploadingAdminImg.set(true);
    this.supportService.uploadAttachment(file).subscribe({
      next: res => {
        this.uploadingAdminImg.set(false);
        this.adminAttachmentUrl.set(res.url);
        this.toastService.success('Đã tải ảnh chứng từ lên.');
        input.value = '';
      },
      error: err => {
        this.uploadingAdminImg.set(false);
        this.toastService.error(err?.error?.message || 'Không thể tải ảnh.');
        input.value = '';
      }
    });
  }

  openRefundModal(tk: SupportTicketItem): void {
    this.refundModalTicket.set(tk);
    const defaultAmt = Number(tk.refundAmountApproved || tk.refundAmountRequested || tk.paidAmount || 0);
    this.refundForm = {
      decision: tk.refundStatus === 'APPROVED' ? 'REFUNDED' : 'APPROVED',
      approvedAmount: defaultAmt,
      refundMethod: (tk.paymentMethod || 'VNPAY').toUpperCase(),
      refundDestination: tk.refundDestination || `Hoàn trực tuyến về tài khoản / ví gốc (${tk.paymentMethod || 'VNPAY'})`,
      refundTransactionRef: tk.refundTransactionRef || '',
      resolutionSummary: tk.resolutionSummary || ''
    };
  }

  applyRefundReasonTemplate(code: string): void {
    const tk = this.refundModalTicket();
    const ref = tk?.bookingRef ? ` ${tk.bookingRef}` : '';
    if (code === 'CANCEL_FAULT') {
      this.refundForm.decision = 'REFUNDED';
      this.refundForm.resolutionSummary = `Qua kiểm tra nhật ký hệ thống, đơn đặt phòng${ref} bị hủy do lỗi đồng bộ phòng trống đột xuất từ phía cơ sở lưu trú (không phải lỗi từ khách hàng). Ban Quản trị Sàn SmartStay phê duyệt và thực hiện hoàn tiền trực tuyến 100% về tài khoản / ví thanh toán gốc của quý khách.`;
    } else if (code === 'DOUBLE_PAY') {
      this.refundForm.decision = 'REFUNDED';
      this.refundForm.resolutionSummary = `Bộ phận Tài chính Sàn đã đối soát với cổng thanh toán trực tuyến và xác nhận đơn${ref} bị trừ tiền trùng lặp. Chúng tôi đã khởi tạo lệnh hoàn tiền Online 100% khoản bị trừ dư về đúng tài khoản gốc.`;
    } else if (code === 'ROOM_BAD') {
      this.refundForm.decision = 'APPROVED';
      this.refundForm.resolutionSummary = `Sàn SmartStay đã xác minh hình ảnh minh chứng cho thấy phòng thực tế không đúng cam kết niêm yết. Theo chính sách Bảo vệ Khách hàng SmartStay, Ban Quản trị phê duyệt hoàn tiền trực tuyến cho quý khách và xử lý chế tài đối với cơ sở lưu trú.`;
    } else {
      this.refundForm.decision = 'INVESTIGATING';
      this.refundForm.resolutionSummary = `Chuyên viên CSKH sàn đang đối soát lịch sử giao dịch cổng thanh toán và yêu cầu chủ cơ sở lưu trú giải trình nguyên nhân hủy phòng cho đơn${ref}. Chúng tôi sẽ cập nhật kết quả hoàn tiền trong thời gian sớm nhất.`;
    }
  }

  submitRefundDecision(): void {
    const tk = this.refundModalTicket();
    if (!tk) return;
    if (!this.refundForm.resolutionSummary.trim()) {
      this.toastService.warning('Vui lòng nhập lý do xác minh / kết luận xử lý để gửi minh bạch cho khách hàng.');
      return;
    }
    this.submittingRefund.set(true);
    this.supportService.processRefundDecision(tk.id, {
      decision: this.refundForm.decision,
      approvedAmount: this.refundForm.approvedAmount,
      refundMethod: this.refundForm.refundMethod,
      refundDestination: this.refundForm.refundDestination,
      refundTransactionRef: this.refundForm.refundTransactionRef.trim() || undefined,
      resolutionSummary: this.refundForm.resolutionSummary.trim()
    }).subscribe({
      next: res => {
        this.submittingRefund.set(false);
        this.refundModalTicket.set(null);
        this.selectedTicket.set(res.ticket);
        this.messages.update(list => list.some(m => m.id === res.message.id) ? list : [...list, res.message]);
        this.tickets.update(list => list.map(i => i.id === res.ticket.id ? res.ticket : i));
        this.loadAnalytics();
        this.scrollChatToBottom(true);
        this.toastService.success(`Đã cập nhật quyết định xử lý khiếu nại & hoàn tiền cho phiếu ${res.ticket.ticketCode}!`);
      },
      error: err => {
        this.submittingRefund.set(false);
        this.toastService.error(err?.error?.message || 'Không thể xử lý quyết định hoàn tiền.');
      }
    });
  }

  sendReply(): void {
    const tk = this.selectedTicket();
    const text = this.replyText.trim();
    const att = this.adminAttachmentUrl();
    if (!tk || (!text && !att)) return;
    this.sendingReply.set(true);
    const curUser = this.authService.currentUserSignal();
    const senderName = curUser ? `${curUser.firstName || ''} ${curUser.lastName || ''}`.trim() || curUser.username : 'CSKH SmartStay';

    this.supportService.postMessage(tk.id, {
      content: text || 'Đã gửi ảnh chứng từ đính kèm.',
      isInternalNote: this.replyIsInternalNote(),
      senderName,
      macroId: this.selectedMacroId,
      attachmentUrl: att || undefined
    }).subscribe({
      next: res => {
        this.sendingReply.set(false);
        this.replyText = '';
        this.adminAttachmentUrl.set('');
        this.selectedMacroId = undefined;
        this.aiDrafts.set([]);
        this.selectedTicket.set(res.ticket);
        this.messages.update(list => list.some(m => m.id === res.message.id) ? list : [...list, res.message]);
        this.tickets.update(list => list.map(i => i.id === res.ticket.id ? res.ticket : i));
        this.loadAnalytics();
        this.scrollChatToBottom(true);
      },
      error: err => {
        this.sendingReply.set(false);
        this.toastService.error(err?.error?.message || 'Không thể gửi tin nhắn.');
      }
    });
  }

  archiveTicket(tk: SupportTicketItem): void {
    if (!confirm(`Lưu trữ / ẩn phiếu ${tk.ticketCode} (valid_flag = 2)?`)) return;
    this.supportService.deleteTicket(tk.id).subscribe({
      next: () => {
        this.tickets.update(list => list.filter(i => i.id !== tk.id));
        this.selectedTicket.set(null);
        this.messages.set([]);
        this.loadAnalytics();
        this.toastService.success(`Đã lưu trữ phiếu ${tk.ticketCode}.`);
      },
      error: err => this.toastService.error(err?.error?.message || 'Không thể lưu trữ phiếu.')
    });
  }

  saveNewMacro(): void {
    if (!this.newMacro.title.trim() || !this.newMacro.content.trim()) {
      this.toastService.error('Vui lòng nhập tiêu đề và nội dung mẫu.');
      return;
    }
    this.supportService.createMacro(this.newMacro).subscribe({
      next: created => {
        this.macros.update(list => [created, ...list]);
        this.newMacro = { title: '', category: 'BOOKING', content: '' };
        this.toastService.success('Đã thêm mẫu phản hồi nhanh.');
      },
      error: err => this.toastService.error(err?.error?.message || 'Không thể tạo mẫu.')
    });
  }

  removeMacro(id: number): void {
    this.supportService.deleteMacro(id).subscribe({
      next: () => {
        this.macros.update(list => list.filter(m => m.id !== id));
        this.toastService.success('Đã ẩn mẫu phản hồi.');
      },
      error: () => {}
    });
  }

  getInitials(name?: string): string {
    if (!name) return 'KH';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  getShortRefundLabel(status?: string): string {
    switch ((status || '').toUpperCase()) {
      case 'PENDING_REVIEW': return 'Chờ hoàn';
      case 'INVESTIGATING': return 'Xác minh';
      case 'APPROVED': return 'Duyệt hoàn';
      case 'REFUNDED': return 'Đã hoàn';
      case 'REJECTED': return 'Từ chối';
      default: return '';
    }
  }

  getStatusLabel(st?: string): string {
    switch ((st || '').toUpperCase()) {
      case 'OPEN': return 'Mới mở';
      case 'IN_PROGRESS': return 'Đang xử lý';
      case 'WAITING_CUSTOMER': return 'Chờ khách';
      case 'RESOLVED': return 'Hoàn tất';
      case 'CLOSED': return 'Đã đóng';
      default: return st || 'Mới mở';
    }
  }

  getSentimentLabel(s?: string): string {
    switch ((s || '').toUpperCase()) {
      case 'URGENT_RISK': return 'Rủi ro khẩn';
      case 'FRUSTRATED': return 'Khách chưa hài lòng';
      case 'POSITIVE': return 'Tích cực';
      default: return 'Trung tính';
    }
  }
}
