import {
  Component,
  OnInit,
  OnDestroy,
  Input,
  ViewChild,
  ElementRef,
  inject,
  signal,
  computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  SupportService,
  SupportTicketItem,
  SupportMessageItem
} from '../../../core/services/support.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { ThemeService } from '../../../core/services/theme.service';

interface QuickReasonOption {
  code: string;
  label: string;
  defaultSubject: string;
  defaultType: 'REFUND_CLAIM' | 'COMPLAINT' | 'GENERAL';
  suggestRefund: boolean;
}

@Component({
  selector: 'app-user-support-center',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  host: {
    '[class.is-dark]': 'themeService.isDarkMode()'
  },
  styles: [`
    :host {
      --rc-surface: #ffffff;
      --rc-canvas: #f8fafc;
      --rc-subtle: #f1f5f9;
      --rc-hover: #f8fafc;
      --rc-border: #e2e8f0;
      --rc-border-strong: #cbd5e1;
      --rc-text: #0f172a;
      --rc-secondary: #334155;
      --rc-muted: #64748b;
      --rc-accent: #4f46e5;
      --rc-accent-hover: #4338ca;
      --rc-accent-soft: #eef2ff;
      --rc-accent-border: #c7d2fe;
      --rc-success: #059669;
      --rc-success-soft: #ecfdf5;
      --rc-danger: #dc2626;
      --rc-danger-soft: #fef2f2;
      --rc-shadow: 0 1px 3px rgba(15, 23, 42, 0.04), 0 8px 24px rgba(15, 23, 42, 0.04);
      display: block;
    }

    :host.is-dark {
      --rc-surface: #0f172a;
      --rc-canvas: #0b1120;
      --rc-subtle: #1e293b;
      --rc-hover: #162033;
      --rc-border: #1e293b;
      --rc-border-strong: #334155;
      --rc-text: #f8fafc;
      --rc-secondary: #cbd5e1;
      --rc-muted: #94a3b8;
      --rc-accent: #6366f1;
      --rc-accent-hover: #4f46e5;
      --rc-accent-soft: rgba(99, 102, 241, 0.14);
      --rc-accent-border: rgba(129, 140, 248, 0.32);
      --rc-success: #34d399;
      --rc-success-soft: rgba(16, 185, 129, 0.14);
      --rc-danger: #f87171;
      --rc-danger-soft: rgba(239, 68, 68, 0.14);
      --rc-shadow: 0 8px 28px rgba(0, 0, 0, 0.28);
    }

    /* Unified 2-Pane Modern Resolution Desk — Fixed Height, Internal Scroll Only */
    .rc-frame {
      display: grid;
      grid-template-columns: 344px minmax(0, 1fr);
      grid-template-rows: minmax(0, 1fr);
      background: var(--rc-surface);
      border: 1px solid var(--rc-border);
      border-radius: 20px;
      box-shadow: var(--rc-shadow);
      overflow: hidden;
      height: 670px;
    }

    .rc-frame.is-full {
      height: clamp(580px, calc(100vh - 96px), 860px);
    }

    /* ===== LEFT SIDEBAR: CONVERSATIONS ===== */
    .rc-sidebar {
      display: flex;
      flex-direction: column;
      border-right: 1px solid var(--rc-border);
      background: var(--rc-surface);
      height: 100%;
      max-height: 100%;
      min-height: 0;
      overflow: hidden;
    }

    .rc-sidebar-top {
      padding: 18px 16px 14px;
      border-bottom: 1px solid var(--rc-border);
      flex-shrink: 0;
    }

    .rc-sidebar-title-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 14px;
    }

    .rc-sidebar-title {
      font-size: 1rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: var(--rc-text);
      margin: 0;
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }

    .rc-sidebar-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 22px;
      height: 20px;
      padding: 0 7px;
      border-radius: 999px;
      background: var(--rc-accent-soft);
      color: var(--rc-accent);
      font-size: 0.7rem;
      font-weight: 800;
    }

    .rc-search-wrap {
      position: relative;
      margin-bottom: 10px;
    }

    .rc-search-wrap i {
      position: absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--rc-muted);
      font-size: 0.78rem;
      pointer-events: none;
    }

    .rc-search-input {
      width: 100%;
      height: 38px;
      padding: 0 12px 0 34px;
      border-radius: 11px;
      border: 1px solid var(--rc-border);
      background: var(--rc-canvas);
      color: var(--rc-text);
      font-size: 0.81rem;
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
    }

    .rc-search-input:focus {
      border-color: var(--rc-accent);
      background: var(--rc-surface);
      box-shadow: 0 0 0 3px var(--rc-accent-soft);
    }

    .rc-seg {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      padding: 4px;
      border-radius: 11px;
      background: var(--rc-subtle);
    }

    .rc-seg-btn {
      border: none;
      background: transparent;
      color: var(--rc-muted);
      font-size: 0.73rem;
      font-weight: 700;
      padding: 6px 6px;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .rc-seg-btn.active {
      background: var(--rc-surface);
      color: var(--rc-text);
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
    }

    .rc-thread-list {
      flex: 1;
      overflow-y: auto;
      min-height: 0;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .rc-thread-item {
      position: relative;
      display: flex;
      align-items: flex-start;
      gap: 11px;
      padding: 12px 13px;
      border-radius: 13px;
      border: 1px solid transparent;
      background: transparent;
      cursor: pointer;
      transition: background 0.14s ease, border-color 0.14s ease;
    }

    .rc-thread-item:hover {
      background: var(--rc-hover);
      border-color: var(--rc-border);
    }

    .rc-thread-item.active {
      background: var(--rc-accent-soft);
      border-color: var(--rc-accent-border);
    }

    .rc-thread-ico {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: var(--rc-subtle);
      color: var(--rc-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
      flex-shrink: 0;
      margin-top: 1px;
      transition: background 0.14s ease, color 0.14s ease;
    }

    .rc-thread-item.active .rc-thread-ico {
      background: var(--rc-accent);
      color: #ffffff;
    }

    .rc-thread-subject {
      font-size: 0.84rem;
      font-weight: 700;
      color: var(--rc-text);
      line-height: 1.35;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .rc-thread-preview {
      font-size: 0.76rem;
      color: var(--rc-muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      margin: 3px 0 7px;
    }

    .rc-unread-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--rc-accent);
      flex-shrink: 0;
      box-shadow: 0 0 0 3px var(--rc-accent-soft);
    }

    /* ===== RIGHT MAIN WORKSPACE ===== */
    .rc-main {
      display: flex;
      flex-direction: column;
      background: var(--rc-surface);
      height: 100%;
      max-height: 100%;
      min-height: 0;
      min-width: 0;
      overflow: hidden;
      position: relative;
    }

    .rc-header {
      padding: 14px 22px;
      border-bottom: 1px solid var(--rc-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-shrink: 0;
      background: var(--rc-surface);
    }

    .rc-scroll {
      flex: 1 1 0%;
      overflow-y: auto;
      min-height: 0;
      overscroll-behavior: contain;
      scroll-behavior: smooth;
      scrollbar-width: thin;
      scrollbar-color: var(--rc-border-strong) transparent;
    }

    .rc-scroll::-webkit-scrollbar,
    .rc-thread-list::-webkit-scrollbar,
    .rc-form-body::-webkit-scrollbar {
      width: 7px;
      height: 7px;
    }

    .rc-scroll::-webkit-scrollbar-track,
    .rc-thread-list::-webkit-scrollbar-track,
    .rc-form-body::-webkit-scrollbar-track {
      background: transparent;
    }

    .rc-scroll::-webkit-scrollbar-thumb,
    .rc-thread-list::-webkit-scrollbar-thumb,
    .rc-form-body::-webkit-scrollbar-thumb {
      background: var(--rc-border-strong);
      border-radius: 999px;
    }

    .rc-scroll::-webkit-scrollbar-thumb:hover,
    .rc-thread-list::-webkit-scrollbar-thumb:hover,
    .rc-form-body::-webkit-scrollbar-thumb:hover {
      background: var(--rc-muted);
    }

    .rc-chat-wrap {
      flex: 1 1 0%;
      min-height: 0;
      position: relative;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .rc-jump-btn {
      position: absolute;
      right: 18px;
      bottom: 14px;
      z-index: 10;
      height: 32px;
      padding: 0 12px;
      border-radius: 999px;
      border: 1px solid var(--rc-accent-border);
      background: var(--rc-surface);
      color: var(--rc-accent);
      font-size: 0.73rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.14);
    }

    .rc-jump-btn:hover {
      background: var(--rc-accent);
      color: #ffffff;
    }

    /* Buttons & Badges */
    .rc-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 36px;
      padding: 0 14px;
      border-radius: 9px;
      border: 1px solid var(--rc-accent);
      background: var(--rc-accent);
      color: #ffffff;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      text-decoration: none;
      white-space: nowrap;
      transition: all 0.15s ease;
    }

    .rc-btn:hover:not(:disabled) {
      background: var(--rc-accent-hover);
      color: #ffffff;
    }

    .rc-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .rc-btn-sm {
      height: 32px;
      padding: 0 11px;
      font-size: 0.75rem;
    }

    .rc-btn-ghost {
      background: transparent;
      border-color: var(--rc-border-strong);
      color: var(--rc-secondary);
    }

    .rc-btn-ghost:hover:not(:disabled) {
      border-color: var(--rc-accent-border);
      background: var(--rc-accent-soft);
      color: var(--rc-accent);
    }

    .rc-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: 6px;
      font-size: 0.68rem;
      font-weight: 600;
      border: 1px solid var(--rc-border);
      background: var(--rc-canvas);
      color: var(--rc-secondary);
      white-space: nowrap;
    }

    .rc-badge-accent {
      border-color: var(--rc-accent-border);
      background: var(--rc-accent-soft);
      color: var(--rc-accent);
    }

    .rc-badge-success {
      border-color: rgba(16, 185, 129, 0.3);
      background: var(--rc-success-soft);
      color: var(--rc-success);
    }

    .rc-badge-danger {
      border-color: rgba(239, 68, 68, 0.3);
      background: var(--rc-danger-soft);
      color: var(--rc-danger);
    }

    /* ===== PURE FLEXIBLE CHAT-FIRST START (MODE A) ===== */
    .rc-start-body {
      flex: 1 1 0%;
      overflow-y: auto;
      min-height: 0;
      padding: 20px 24px;
      background: var(--rc-canvas);
      display: flex;
      flex-direction: column;
      gap: 14px;
      scrollbar-width: thin;
      scrollbar-color: var(--rc-border-strong) transparent;
    }

    .rc-start-body::-webkit-scrollbar {
      width: 7px;
    }

    .rc-start-body::-webkit-scrollbar-track {
      background: transparent;
    }

    .rc-start-body::-webkit-scrollbar-thumb {
      background: var(--rc-border-strong);
      border-radius: 999px;
    }

    .rc-pinned-order {
      padding: 11px 14px;
      border-radius: 12px;
      border: 1px solid var(--rc-accent-border);
      background: var(--rc-surface);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      box-shadow: 0 2px 8px rgba(79, 70, 229, 0.05);
    }

    .rc-pinned-order-icon {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: var(--rc-accent-soft);
      color: var(--rc-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.88rem;
      flex-shrink: 0;
    }

    .rc-field-label {
      display: block;
      font-size: 0.72rem;
      font-weight: 700;
      color: var(--rc-secondary);
      margin-bottom: 5px;
    }

    .rc-input,
    .rc-select {
      width: 100%;
      height: 34px;
      padding: 0 10px;
      border-radius: 8px;
      border: 1px solid var(--rc-border-strong);
      background: var(--rc-surface);
      color: var(--rc-text);
      font-size: 0.79rem;
      outline: none;
      transition: border-color 0.14s ease, box-shadow 0.14s ease;
    }

    .rc-input:focus,
    .rc-select:focus {
      border-color: var(--rc-accent);
      box-shadow: 0 0 0 3px var(--rc-accent-soft);
    }

    .rc-context-drawer {
      margin-bottom: 10px;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--rc-border);
      background: var(--rc-canvas);
    }

    .rc-tool-strip {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 8px;
    }

    .rc-tool-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid var(--rc-border-strong);
      background: var(--rc-surface);
      color: var(--rc-secondary);
      font-size: 0.72rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.14s ease;
      line-height: 1.3;
    }

    .rc-tool-pill:hover {
      border-color: var(--rc-accent-border);
      color: var(--rc-accent);
    }

    .rc-tool-pill.active {
      border-color: var(--rc-accent-border);
      background: var(--rc-accent-soft);
      color: var(--rc-accent);
    }

    .rc-starter-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      width: 100%;
    }

    .rc-starter-card {
      display: flex;
      align-items: flex-start;
      gap: 11px;
      padding: 13px 14px;
      border-radius: 13px;
      border: 1px solid var(--rc-border);
      background: var(--rc-surface);
      color: var(--rc-text);
      font-size: 0.8rem;
      font-weight: 600;
      line-height: 1.45;
      cursor: pointer;
      text-align: left;
      transition: all 0.16s ease;
    }

    .rc-starter-card:hover {
      border-color: var(--rc-accent);
      background: var(--rc-accent-soft);
      transform: translateY(-1px);
      box-shadow: 0 6px 16px rgba(79, 70, 229, 0.08);
    }

    .rc-starter-ico {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      background: var(--rc-accent-soft);
      color: var(--rc-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.8rem;
      flex-shrink: 0;
    }

    .rc-welcome-hero {
      margin: auto 0;
      padding: 10px 6px;
      max-width: 640px;
      width: 100%;
      align-self: center;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .rc-welcome-head {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 18px 20px;
      border-radius: 16px;
      background: var(--rc-surface);
      border: 1px solid var(--rc-border);
    }

    .rc-welcome-emblem {
      width: 48px;
      height: 48px;
      border-radius: 14px;
      background: var(--rc-accent-soft);
      border: 1px solid var(--rc-accent-border);
      color: var(--rc-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.25rem;
      flex-shrink: 0;
    }

    .rc-welcome-title {
      font-size: 1rem;
      font-weight: 800;
      color: var(--rc-text);
      letter-spacing: -0.015em;
      margin-bottom: 3px;
    }

    .rc-welcome-sub {
      font-size: 0.8rem;
      line-height: 1.5;
      color: var(--rc-muted);
    }

    .rc-empty-inbox {
      margin: auto;
      text-align: center;
      padding: 36px 20px;
      color: var(--rc-muted);
    }

    .rc-empty-ico {
      width: 52px;
      height: 52px;
      border-radius: 14px;
      background: var(--rc-subtle);
      color: var(--rc-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.3rem;
      margin-bottom: 12px;
    }

    .rc-link-btn {
      border: none;
      background: transparent;
      padding: 0;
      color: var(--rc-accent);
      font-size: 0.73rem;
      font-weight: 600;
      cursor: pointer;
      text-decoration: none;
    }

    .rc-link-btn:hover {
      text-decoration: underline;
    }

    .rc-thumb-preview {
      width: 32px;
      height: 32px;
      border-radius: 6px;
      object-fit: cover;
      border: 1px solid var(--rc-border);
    }

    /* ===== LIVE CHAT HEADER & REFUND PROGRESS STEPPER ===== */
    .rc-agent-avatar {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      background: var(--rc-accent-soft);
      border: 1px solid var(--rc-accent-border);
      color: var(--rc-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
      position: relative;
      flex-shrink: 0;
    }

    .rc-online-dot {
      position: absolute;
      right: -2px;
      bottom: -2px;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #10b981;
      border: 2px solid var(--rc-surface);
    }

    .rc-dossier-bar {
      padding: 12px 22px;
      border-bottom: 1px solid var(--rc-border);
      background: var(--rc-canvas);
      flex-shrink: 0;
    }

    /* Clean Horizontal Stepper */
    .rc-stepper {
      display: flex;
      align-items: center;
      margin-top: 10px;
    }

    .rc-step-node {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--rc-muted);
      white-space: nowrap;
    }

    .rc-step-circle {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      border: 1.5px solid var(--rc-border-strong);
      background: var(--rc-surface);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.62rem;
      font-weight: 700;
      color: var(--rc-muted);
      flex-shrink: 0;
    }

    .rc-step-node.done {
      color: var(--rc-text);
    }

    .rc-step-node.done .rc-step-circle {
      background: var(--rc-accent);
      border-color: var(--rc-accent);
      color: #ffffff;
    }

    .rc-step-node.rejected {
      color: var(--rc-danger);
    }

    .rc-step-node.rejected .rc-step-circle {
      background: var(--rc-danger);
      border-color: var(--rc-danger);
      color: #ffffff;
    }

    .rc-step-line {
      flex: 1;
      height: 2px;
      background: var(--rc-border);
      margin: 0 8px;
      min-width: 14px;
    }

    .rc-step-line.done {
      background: var(--rc-accent);
    }

    .rc-resolution-callout {
      margin-top: 10px;
      padding: 9px 12px;
      border-radius: 8px;
      border: 1px solid var(--rc-border);
      border-left: 3px solid var(--rc-accent);
      background: var(--rc-surface);
      font-size: 0.76rem;
      color: var(--rc-secondary);
      line-height: 1.45;
    }

    /* ===== CHAT STREAM ===== */
    .rc-chat-body {
      padding: 20px 24px;
      background: var(--rc-canvas);
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .rc-msg {
      display: flex;
      gap: 10px;
      max-width: 78%;
    }

    .rc-msg.is-me {
      margin-left: auto;
      flex-direction: row-reverse;
    }

    .rc-msg.is-sys {
      max-width: 100%;
      width: 100%;
    }

    .rc-msg-avatar {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: var(--rc-subtle);
      color: var(--rc-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.72rem;
      flex-shrink: 0;
      margin-top: 2px;
    }

    .rc-bubble {
      padding: 11px 15px;
      border-radius: 16px;
      font-size: 0.85rem;
      line-height: 1.58;
      white-space: pre-line;
      border: 1px solid var(--rc-border);
      background: var(--rc-surface);
      color: var(--rc-text);
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    }

    .rc-msg.is-me .rc-bubble {
      background: var(--rc-accent);
      border-color: var(--rc-accent);
      color: #ffffff !important;
      border-bottom-right-radius: 5px;
      box-shadow: 0 4px 12px rgba(79, 70, 229, 0.22);
    }

    .rc-msg.is-me .rc-bubble * {
      color: #ffffff !important;
    }

    .rc-msg:not(.is-me):not(.is-sys) .rc-bubble {
      border-bottom-left-radius: 5px;
    }

    .rc-msg.is-sys .rc-bubble {
      width: 100%;
      background: var(--rc-surface);
      border: 1px solid var(--rc-border);
      border-left: 3px solid var(--rc-accent);
      border-radius: 10px;
      color: var(--rc-secondary);
      font-size: 0.79rem;
      padding: 11px 15px;
    }

    .rc-msg-time {
      font-size: 0.68rem;
      color: var(--rc-muted);
      margin-top: 4px;
    }

    .rc-msg.is-me .rc-msg-time {
      text-align: right;
    }

    .rc-msg-img {
      display: block;
      max-width: 260px;
      max-height: 190px;
      border-radius: 9px;
      margin-top: 8px;
      border: 1px solid var(--rc-border);
      object-fit: cover;
    }

    /* ===== FLOATING MODERN COMPOSER ===== */
    .rc-composer-bar {
      padding: 12px 20px 14px;
      border-top: 1px solid var(--rc-border);
      background: var(--rc-surface);
      flex-shrink: 0;
    }

    .rc-composer-box {
      display: flex;
      align-items: flex-end;
      gap: 8px;
      padding: 6px 8px;
      border-radius: 12px;
      border: 1px solid var(--rc-border-strong);
      background: var(--rc-canvas);
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .rc-composer-box:focus-within {
      border-color: var(--rc-accent);
      box-shadow: 0 0 0 3px var(--rc-accent-soft);
      background: var(--rc-surface);
    }

    .rc-composer-input {
      flex: 1;
      border: none;
      background: transparent;
      color: var(--rc-text);
      font-size: 0.84rem;
      line-height: 1.45;
      padding: 6px 4px;
      resize: none;
      outline: none;
      max-height: 110px;
    }

    .rc-composer-tool {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      border: none;
      background: transparent;
      color: var(--rc-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
      transition: all 0.14s ease;
    }

    .rc-composer-tool:hover {
      background: var(--rc-subtle);
      color: var(--rc-accent);
    }

    .rc-send-btn {
      height: 34px;
      padding: 0 14px;
      border-radius: 8px;
      border: none;
      background: var(--rc-accent);
      color: #ffffff;
      font-size: 0.79rem;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      flex-shrink: 0;
      transition: background 0.14s ease;
    }

    .rc-send-btn:hover:not(:disabled) {
      background: var(--rc-accent-hover);
    }

    .rc-send-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .rc-star-btn {
      background: transparent;
      border: none;
      font-size: 1.15rem;
      color: var(--rc-border-strong);
      cursor: pointer;
      padding: 2px 3px;
    }

    .rc-star-btn.active {
      color: #f59e0b;
    }

    @media (max-width: 991.98px) {
      .rc-frame,
      .rc-frame.is-full {
        grid-template-columns: 1fr;
        grid-template-rows: 260px 560px;
        height: 820px;
      }
      .rc-sidebar {
        border-right: none;
        border-bottom: 1px solid var(--rc-border);
      }
      .rc-start-body {
        padding: 14px;
      }
      .rc-pinned-order {
        flex-direction: column;
        align-items: flex-start;
      }
      .rc-stepper {
        flex-wrap: wrap;
        gap: 8px;
      }
      .rc-step-line {
        display: none;
      }
      .rc-starter-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
  template: `
    <div class="rc-frame" [class.is-full]="fullPageMode">
      <!-- ==================== LEFT: CONVERSATION INBOX ==================== -->
      <aside class="rc-sidebar">
        <div class="rc-sidebar-top">
          <div class="rc-sidebar-title-row">
            <h5 class="rc-sidebar-title">
              <span>Hộp thư CSKH</span>
              <span class="rc-sidebar-count">{{ tickets().length }}</span>
            </h5>
            <div class="d-flex align-items-center gap-1">
              <a *ngIf="!fullPageMode" routerLink="/support" class="rc-btn rc-btn-ghost rc-btn-sm"
                 style="width: 32px; padding: 0;" title="Mở trang toàn màn hình">
                <i class="fas fa-up-right-from-square"></i>
              </a>
              <button type="button" class="rc-btn rc-btn-sm" (click)="openCreateMode('GENERAL')">
                <i class="fas fa-pen-to-square"></i>
                <span>Chat mới</span>
              </button>
            </div>
          </div>

          <div class="rc-search-wrap">
            <i class="fas fa-magnifying-glass"></i>
            <input type="text" class="rc-search-input"
                   [ngModel]="sidebarSearch()" (ngModelChange)="sidebarSearch.set($event)"
                   placeholder="Tìm mã phiếu, #BK, khách sạn...">
          </div>

          <div class="rc-seg">
            <button type="button" class="rc-seg-btn" [class.active]="listFilter() === 'ALL'" (click)="listFilter.set('ALL')">
              Tất cả ({{ tickets().length }})
            </button>
            <button type="button" class="rc-seg-btn" [class.active]="listFilter() === 'DISPUTES'" (click)="listFilter.set('DISPUTES')">
              Khiếu nại
            </button>
            <button type="button" class="rc-seg-btn" [class.active]="listFilter() === 'ACTIVE'" (click)="listFilter.set('ACTIVE')">
              Đang mở
            </button>
          </div>
        </div>

        <div class="rc-thread-list">
          <div *ngIf="filteredTickets().length === 0" class="rc-empty-inbox">
            <div class="rc-empty-ico"><i class="far fa-comment-dots"></i></div>
            <div class="fw-bold mb-1" style="font-size: 0.85rem; color: var(--rc-text);">Chưa có hội thoại nào</div>
            <div style="font-size: 0.76rem; line-height: 1.5;">Nhấn <strong>Chat mới</strong> để trao đổi trực tiếp với chuyên viên SmartStay.</div>
          </div>

          <div *ngFor="let t of filteredTickets()" class="rc-thread-item"
               [class.active]="!isCreateMode() && selectedTicket()?.id === t.id"
               (click)="selectTicket(t)">
            <div class="rc-thread-ico">
              <i class="fas" [ngClass]="t.refundRequested ? 'fa-rotate-left' : (t.ticketType === 'COMPLAINT' ? 'fa-shield-halved' : 'fa-headset')"></i>
            </div>
            <div class="min-w-0 flex-grow-1">
              <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
                <div class="rc-thread-subject flex-grow-1">{{ t.subject }}</div>
                <span *ngIf="(t.unreadByUser || 0) > 0" class="rc-unread-dot" title="Có tin nhắn mới"></span>
                <span *ngIf="(t.unreadByUser || 0) === 0" style="font-size: 0.68rem; color: var(--rc-muted); flex-shrink: 0;">
                  {{ t.lastMessageAt | date:'dd/MM' }}
                </span>
              </div>

              <div class="rc-thread-preview">{{ t.lastMessagePreview }}</div>

              <div class="d-flex align-items-center justify-content-between gap-2">
                <div class="d-flex align-items-center gap-1 min-w-0" style="font-size: 0.7rem; color: var(--rc-muted);">
                  <span class="font-monospace fw-semibold" style="color: var(--rc-accent);">{{ t.ticketCode }}</span>
                  <span *ngIf="t.bookingRef" class="font-monospace">· {{ t.bookingRef }}</span>
                </div>
                <span class="rc-badge"
                      [class.rc-badge-success]="t.refundStatus === 'APPROVED' || t.refundStatus === 'REFUNDED' || t.status === 'RESOLVED'"
                      [class.rc-badge-danger]="t.refundStatus === 'REJECTED'"
                      [class.rc-badge-accent]="t.refundStatus === 'PENDING_REVIEW' || t.refundStatus === 'INVESTIGATING'">
                  {{ t.refundRequested && t.refundStatus && t.refundStatus !== 'NONE' ? getShortRefundLabel(t.refundStatus) : getStatusLabel(t.status) }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <!-- ==================== RIGHT: CREATE FORM OR LIVE CHAT ==================== -->
      <section class="rc-main">

        <!-- MODE A: PURE FLEXIBLE CHAT (USER STATES ANY ISSUE ABOUT BOOKING OR HOST FREELY) -->
        <ng-container *ngIf="isCreateMode()">
          <!-- Minimalist Chat Header -->
          <div class="rc-header">
            <div class="d-flex align-items-center gap-3 min-w-0">
              <div class="rc-agent-avatar">
                <i class="fas fa-headset"></i>
                <span class="rc-online-dot"></span>
              </div>
              <div class="min-w-0">
                <div class="fw-bold text-truncate" style="font-size: 0.92rem; color: var(--rc-text);">
                  {{ createForm.bookingRef ? ('Hỗ trợ đơn ' + createForm.bookingRef) : (createForm.propertyName ? ('Hỗ trợ · ' + createForm.propertyName) : 'CSKH Sàn SmartStay') }}
                </div>
                <div class="d-flex align-items-center gap-2 mt-1 flex-wrap" style="font-size: 0.72rem; color: var(--rc-muted);">
                  <span>Trao đổi trực tiếp với chuyên viên sàn</span>
                  <span>·</span>
                  <span class="rc-badge" [class.rc-badge-success]="isRealtimeOnline()">
                    <i class="fas fa-circle" style="font-size: 0.45rem;"></i>
                    {{ isRealtimeOnline() ? 'Trực tuyến' : 'Đang kết nối...' }}
                  </span>
                </div>
              </div>
            </div>

            <button *ngIf="tickets().length > 0" type="button" class="rc-btn rc-btn-ghost rc-btn-sm" (click)="selectTicket(tickets()[0])">
              <i class="fas fa-arrow-left"></i>
              <span class="d-none d-sm-inline">Hội thoại cũ</span>
            </button>
          </div>

          <!-- Pure Chat Stream Canvas -->
          <div class="rc-start-body">
            <!-- Pinned Booking Card (ONLY shown when a booking is attached) -->
            <div *ngIf="createForm.bookingRef" class="rc-pinned-order">
              <div class="d-flex align-items-center gap-3 min-w-0">
                <div class="rc-pinned-order-icon">
                  <i class="fas fa-receipt"></i>
                </div>
                <div class="min-w-0">
                  <div class="d-flex align-items-center gap-2 flex-wrap">
                    <span class="rc-badge rc-badge-accent font-monospace">{{ createForm.bookingRef }}</span>
                    <strong class="text-truncate" style="font-size: 0.84rem; color: var(--rc-text);">
                      {{ createForm.propertyName || 'Đơn đặt phòng SmartStay' }}
                    </strong>
                    <span *ngIf="selectedBookingObj() as bk" class="rc-badge">
                      {{ getBookingStatusLabel(bk.status) }}
                    </span>
                  </div>
                  <div class="d-flex align-items-center gap-2 flex-wrap mt-1" style="font-size: 0.74rem; color: var(--rc-muted);">
                    <span *ngIf="createForm.roomInfo">{{ createForm.roomInfo }}</span>
                    <span *ngIf="createForm.paidAmount">·</span>
                    <strong *ngIf="createForm.paidAmount" class="font-monospace" style="color: var(--rc-accent);">
                      {{ createForm.paidAmount | number:'1.0-0' }}đ
                    </strong>
                  </div>
                </div>
              </div>
              <div class="d-flex align-items-center gap-2 flex-shrink-0">
                <button type="button" class="rc-link-btn" (click)="toggleContextDrawer('BOOKING')">Đổi</button>
                <button type="button" class="rc-link-btn" style="color: var(--rc-muted);" (click)="clearSelectedBooking()">Gỡ</button>
              </div>
            </div>

            <!-- Pinned Host / Property Card (ONLY shown when reporting/asking about a host without a booking) -->
            <div *ngIf="!createForm.bookingRef && createForm.propertyName" class="rc-pinned-order">
              <div class="d-flex align-items-center gap-3 min-w-0">
                <div class="rc-pinned-order-icon">
                  <i class="fas fa-hotel"></i>
                </div>
                <div class="min-w-0">
                  <div class="d-flex align-items-center gap-2 flex-wrap">
                    <span class="rc-badge rc-badge-accent">Chỗ nghỉ liên quan</span>
                    <strong class="text-truncate" style="font-size: 0.84rem; color: var(--rc-text);">
                      {{ createForm.propertyName }}
                    </strong>
                  </div>
                  <div *ngIf="createForm.roomInfo" class="mt-1" style="font-size: 0.74rem; color: var(--rc-muted);">
                    {{ createForm.roomInfo }}
                  </div>
                </div>
              </div>
              <div class="d-flex align-items-center gap-2 flex-shrink-0">
                <button type="button" class="rc-link-btn" (click)="toggleContextDrawer('HOST')">Đổi</button>
                <button type="button" class="rc-link-btn" style="color: var(--rc-muted);" (click)="clearSelectedHost()">Gỡ</button>
              </div>
            </div>

            <!-- Modern Centered Welcome Hero & Clickable Starter Cards -->
            <div class="rc-welcome-hero">
              <div class="rc-welcome-head">
                <div class="rc-welcome-emblem"><i class="fas fa-headset"></i></div>
                <div class="min-w-0">
                  <div class="rc-welcome-title">
                    <ng-container *ngIf="createForm.bookingRef">Hỗ trợ đơn {{ createForm.bookingRef }}</ng-container>
                    <ng-container *ngIf="!createForm.bookingRef && createForm.propertyName">Hỗ trợ về {{ createForm.propertyName }}</ng-container>
                    <ng-container *ngIf="!createForm.bookingRef && !createForm.propertyName">Chào bạn! CSKH SmartStay sẵn sàng hỗ trợ 24/7</ng-container>
                  </div>
                  <div class="rc-welcome-sub">
                    <ng-container *ngIf="createForm.bookingRef">
                      Mình đã gắn sẵn thông tin đơn <strong>{{ createForm.bookingRef }}</strong>. Bạn cứ nêu trực tiếp vấn đề hoặc chọn nhanh gợi ý bên dưới.
                    </ng-container>
                    <ng-container *ngIf="!createForm.bookingRef && createForm.propertyName">
                      Mình đã ghi nhận chỗ nghỉ <strong>{{ createForm.propertyName }}</strong>. Bạn hãy nhập nội dung cần hỗ trợ để chuyên viên kiểm tra ngay.
                    </ng-container>
                    <ng-container *ngIf="!createForm.bookingRef && !createForm.propertyName">
                      Nhắn trực tiếp bất kỳ vấn đề nào về <strong>đơn đặt phòng</strong>, <strong>chỗ nghỉ</strong> hoặc <strong>hoàn tiền Online</strong> — bạn cũng có thể gắn đơn bằng thanh công cụ bên dưới.
                    </ng-container>
                  </div>
                </div>
              </div>

              <!-- Clickable Visual Starter Cards -->
              <div *ngIf="!createForm.content.trim()" class="rc-starter-grid">
                <button *ngFor="let prompt of quickStarterPrompts(); let idx = index"
                        type="button"
                        class="rc-starter-card"
                        (click)="applyStarterPrompt(prompt)">
                  <span class="rc-starter-ico">
                    <i class="fas" [ngClass]="idx === 0 ? 'fa-rotate-left' : (idx === 1 ? 'fa-hotel' : (idx === 2 ? 'fa-ticket' : 'fa-headset'))"></i>
                  </span>
                  <span>{{ prompt }}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Flexible Chat Composer Dock -->
          <div class="rc-composer-bar">
            <!-- Collapsible Inline Popover (Opens ONLY when user clicks a flexible context tool pill) -->
            <div *ngIf="activeContextDrawer() === 'BOOKING'" class="rc-context-drawer">
              <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="rc-field-label mb-0"><i class="fas fa-receipt me-1" style="color: var(--rc-accent);"></i>Gắn đơn đặt phòng của bạn</span>
                <button type="button" class="rc-link-btn" style="color: var(--rc-muted);" (click)="activeContextDrawer.set(null)">Đóng</button>
              </div>
              <select class="rc-select" [ngModel]="selectedBookingId()" (ngModelChange)="onSelectBooking($event); activeContextDrawer.set(null)" name="bookingSelect">
                <option value="">-- Không gắn đơn cụ thể --</option>
                <option *ngFor="let b of myBookings()" [value]="b.id">
                  #BK-{{ b.id }} · {{ getPropertyName(b.propertyId) }} · {{ b.totalAmount | number:'1.0-0' }}đ ({{ getBookingStatusLabel(b.status) }})
                </option>
              </select>
            </div>

            <div *ngIf="activeContextDrawer() === 'REFUND'" class="rc-context-drawer">
              <div class="d-flex align-items-center justify-content-between mb-2">
                <label class="d-inline-flex align-items-center gap-2 mb-0 fw-semibold" style="font-size: 0.75rem; color: var(--rc-text); cursor: pointer;">
                  <input type="checkbox" [(ngModel)]="createForm.refundRequested" name="refundToggle">
                  <span>Kèm yêu cầu hoàn tiền trực tuyến (100% Online)</span>
                </label>
                <button type="button" class="rc-link-btn" style="color: var(--rc-muted);" (click)="activeContextDrawer.set(null)">Xong</button>
              </div>
              <div *ngIf="createForm.refundRequested" class="row g-2">
                <div class="col-md-4">
                  <label class="rc-field-label" style="font-size: 0.69rem;">Số tiền hoàn (VNĐ)</label>
                  <input type="number" class="rc-input font-monospace" [(ngModel)]="createForm.refundAmountRequested" name="refundAmountRequested" min="0" placeholder="Tự động theo đơn">
                </div>
                <div class="col-md-4">
                  <label class="rc-field-label" style="font-size: 0.69rem;">Cổng đã thanh toán</label>
                  <select class="rc-select" [(ngModel)]="createForm.paymentMethod" name="paymentMethod">
                    <option value="VNPAY">VNPAY-QR / ATM</option>
                    <option value="MOMO">Ví MoMo</option>
                    <option value="BANK_TRANSFER">VietQR / Ngân hàng</option>
                    <option value="CREDIT_CARD">Thẻ Visa / Master</option>
                  </select>
                </div>
                <div class="col-md-4">
                  <label class="rc-field-label" style="font-size: 0.69rem;">Tài khoản / Ví nhận hoàn</label>
                  <input type="text" class="rc-input" [(ngModel)]="createForm.refundDestination" name="refundDestination"
                         placeholder="Mặc định về ví / TK gốc">
                </div>
              </div>
            </div>

            <!-- Attachment preview -->
            <div *ngIf="createForm.attachmentUrl" class="d-flex align-items-center gap-2 mb-2">
              <img [src]="supportService.resolveAttachmentUrl(createForm.attachmentUrl)" alt="Minh chứng" class="rc-thumb-preview" style="width: 38px; height: 38px;">
              <span class="rc-badge rc-badge-accent">Ảnh minh chứng đã đính kèm</span>
              <button type="button" class="btn btn-link btn-sm p-0 text-danger text-decoration-none" style="font-size: 0.74rem;" (click)="createForm.attachmentUrl = ''">
                Gỡ bỏ
              </button>
            </div>

            <!-- Flexible 1-Line Context Tool Strip (Optional!) -->
            <div class="rc-tool-strip">
              <button *ngIf="myBookings().length > 0" type="button" class="rc-tool-pill"
                      [class.active]="!!createForm.bookingRef || activeContextDrawer() === 'BOOKING'"
                      (click)="toggleContextDrawer('BOOKING')">
                <i class="fas fa-receipt"></i>
                <span>{{ createForm.bookingRef ? createForm.bookingRef : 'Gắn đơn đặt phòng' }}</span>
              </button>

              <button type="button" class="rc-tool-pill"
                      [class.active]="createForm.refundRequested || activeContextDrawer() === 'REFUND'"
                      (click)="onRefundPillClick()">
                <i class="fas fa-rotate-left"></i>
                <span>
                  {{ createForm.refundRequested
                    ? ('Hoàn tiền Online' + (createForm.refundAmountRequested ? ' · ' + (createForm.refundAmountRequested | number:'1.0-0') + 'đ' : ''))
                    : 'Kèm hoàn tiền Online' }}
                </span>
              </button>
            </div>

            <!-- Direct Chat Input -->
            <div class="rc-composer-box">
              <label class="rc-composer-tool mb-0" title="Đính kèm ảnh minh chứng / biên lai (≤ 5MB)">
                <i class="fas" [ngClass]="uploadingCreateImg() ? 'fa-spinner fa-spin' : 'fa-image'"></i>
                <input type="file" accept="image/*" hidden (change)="onUploadCreateEvidence($event)">
              </label>
              <textarea class="rc-composer-input" rows="2" [(ngModel)]="createForm.content" name="createChatContent"
                        placeholder="Nhập nội dung bạn cần hỗ trợ về đơn đặt phòng, chỗ nghỉ hoặc hoàn tiền Online... (Enter để gửi)"
                        (keydown)="onCreateComposerKeydown($event)"></textarea>
              <button type="button" class="rc-send-btn"
                      [disabled]="submitting() || (!createForm.content.trim() && !createForm.attachmentUrl)"
                      (click)="submitNewTicket()">
                <i class="fas" [ngClass]="submitting() ? 'fa-spinner fa-spin' : 'fa-paper-plane'"></i>
                <span>{{ submitting() ? 'Đang gửi...' : 'Gửi' }}</span>
              </button>
            </div>
          </div>
        </ng-container>

        <!-- MODE B: MODERN REAL-TIME LIVE CHAT EXCHANGE -->
        <ng-container *ngIf="!isCreateMode() && selectedTicket() as tk">
          <!-- Chat Header -->
          <div class="rc-header">
            <div class="d-flex align-items-center gap-3 min-w-0">
              <div class="rc-agent-avatar">
                <i class="fas fa-headset"></i>
                <span class="rc-online-dot"></span>
              </div>
              <div class="min-w-0">
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <span class="fw-bold text-truncate" style="font-size: 0.92rem; color: var(--rc-text); max-width: 440px;">{{ tk.subject }}</span>
                </div>
                <div class="d-flex align-items-center gap-2 flex-wrap mt-1" style="font-size: 0.72rem; color: var(--rc-muted);">
                  <span class="font-monospace fw-bold" style="color: var(--rc-accent);">{{ tk.ticketCode }}</span>
                  <span>·</span>
                  <span>{{ tk.assignedAdmin ? ('Chuyên viên: ' + tk.assignedAdmin) : 'Đội ngũ CSKH Sàn SmartStay' }}</span>
                  <span>·</span>
                  <span class="rc-badge rc-badge-accent">{{ getStatusLabel(tk.status) }}</span>
                  <span class="rc-badge" [class.rc-badge-success]="isRealtimeOnline()" [title]="isRealtimeOnline() ? 'Kết nối đồng bộ thời gian thực' : 'Đang kết nối lại...'">
                    <i class="fas fa-circle" style="font-size: 0.45rem;"></i>
                    {{ isRealtimeOnline() ? 'Trực tuyến' : 'Đang nối lại...' }}
                  </span>
                </div>
              </div>
            </div>

            <button *ngIf="tk.refundRequested || tk.bookingRef || tk.ticketType !== 'GENERAL'"
                    type="button" class="rc-btn rc-btn-ghost rc-btn-sm"
                    (click)="showDossierBar.set(!showDossierBar())">
              <i class="fas" [ngClass]="showDossierBar() ? 'fa-chevron-up' : 'fa-file-invoice'"></i>
              <span class="d-none d-md-inline">{{ showDossierBar() ? 'Thu gọn tiến độ' : 'Xem tiến độ hoàn tiền' }}</span>
            </button>
          </div>

          <!-- Sleek Connected-Line Refund & Booking Dossier Bar -->
          <div *ngIf="showDossierBar() && (tk.refundRequested || tk.bookingRef || tk.ticketType === 'REFUND_CLAIM' || tk.ticketType === 'COMPLAINT')"
               class="rc-dossier-bar">
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2" style="font-size: 0.77rem;">
              <div class="d-flex flex-wrap align-items-center gap-2">
                <span *ngIf="tk.bookingRef" class="rc-badge rc-badge-accent font-monospace">{{ tk.bookingRef }}</span>
                <strong *ngIf="tk.propertyName" style="color: var(--rc-text);">{{ tk.propertyName }}</strong>
                <span *ngIf="tk.roomInfo" style="color: var(--rc-muted);">{{ tk.roomInfo }}</span>
                <span *ngIf="tk.disputeReasonLabel" class="rc-badge">{{ tk.disputeReasonLabel }}</span>
              </div>
              <div *ngIf="tk.refundRequested" class="d-flex align-items-center gap-2">
                <span *ngIf="tk.refundAmountApproved" class="font-monospace fw-bold" style="color: var(--rc-success);">
                  Duyệt hoàn: {{ tk.refundAmountApproved | number:'1.0-0' }}đ
                </span>
                <span *ngIf="!tk.refundAmountApproved && tk.refundAmountRequested" class="font-monospace fw-semibold" style="color: var(--rc-secondary);">
                  Đề nghị hoàn: {{ tk.refundAmountRequested | number:'1.0-0' }}đ
                </span>
                <span *ngIf="tk.refundTransactionRef" class="rc-badge rc-badge-success font-monospace">
                  {{ tk.refundTransactionRef }}
                </span>
              </div>
            </div>

            <!-- Horizontal Connected Stepper -->
            <div *ngIf="tk.refundRequested" class="rc-stepper">
              <div class="rc-step-node done">
                <span class="rc-step-circle"><i class="fas fa-check"></i></span>
                <span>Tiếp nhận</span>
              </div>
              <div class="rc-step-line" [class.done]="isRefundStepReached(tk.refundStatus, 2)"></div>
              <div class="rc-step-node" [class.done]="isRefundStepReached(tk.refundStatus, 2)">
                <span class="rc-step-circle">2</span>
                <span>Xác minh lý do</span>
              </div>
              <div class="rc-step-line" [class.done]="isRefundStepReached(tk.refundStatus, 3) && tk.refundStatus !== 'REJECTED'"></div>
              <div class="rc-step-node"
                   [class.done]="isRefundStepReached(tk.refundStatus, 3) && tk.refundStatus !== 'REJECTED'"
                   [class.rejected]="tk.refundStatus === 'REJECTED'">
                <span class="rc-step-circle">
                  <i *ngIf="tk.refundStatus === 'REJECTED'" class="fas fa-xmark"></i>
                  <span *ngIf="tk.refundStatus !== 'REJECTED'">3</span>
                </span>
                <span>{{ tk.refundStatus === 'REJECTED' ? 'Từ chối hoàn' : 'Duyệt hoàn Online' }}</span>
              </div>
              <div class="rc-step-line" [class.done]="tk.refundStatus === 'REFUNDED'"></div>
              <div class="rc-step-node" [class.done]="tk.refundStatus === 'REFUNDED'">
                <span class="rc-step-circle">
                  <i *ngIf="tk.refundStatus === 'REFUNDED'" class="fas fa-check"></i>
                  <span *ngIf="tk.refundStatus !== 'REFUNDED'">4</span>
                </span>
                <span>Đã hoàn Online</span>
              </div>
            </div>

            <div *ngIf="tk.resolutionSummary" class="rc-resolution-callout">
              <strong style="color: var(--rc-accent);">Kết luận từ Ban Quản trị Sàn:</strong>
              {{ tk.resolutionSummary }}
            </div>
          </div>

          <!-- CSAT Rating Prompt -->
          <div *ngIf="(tk.status === 'RESOLVED' || tk.status === 'CLOSED') && !tk.csatRating"
               class="px-4 py-2 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2"
               style="background: var(--rc-accent-soft); border-color: var(--rc-accent-border) !important; flex-shrink: 0;">
            <span class="fw-semibold" style="font-size: 0.79rem; color: var(--rc-accent);">
              Hồ sơ đã hoàn tất — Bạn đánh giá chất lượng xử lý của CSKH thế nào?
            </span>
            <div class="d-flex align-items-center gap-1">
              <button *ngFor="let s of [1,2,3,4,5]" type="button" class="rc-star-btn" [class.active]="s <= ratingScore" (click)="ratingScore = s">
                <i class="fas fa-star"></i>
              </button>
              <button type="button" class="rc-btn rc-btn-sm ms-2" (click)="submitRating(tk)">Gửi</button>
            </div>
          </div>

          <!-- Live Chat Messages (Fixed Frame + Internal Vertical Scrollbar) -->
          <div class="rc-chat-wrap">
            <div class="rc-scroll rc-chat-body" #chatScrollBox (scroll)="onChatScroll()">
              <div *ngFor="let m of messages()" class="rc-msg"
                   [class.is-me]="m.senderRole === 'CUSTOMER'"
                   [class.is-sys]="m.senderRole === 'SYSTEM'">
                <div *ngIf="m.senderRole !== 'CUSTOMER' && m.senderRole !== 'SYSTEM'" class="rc-msg-avatar" title="Chuyên viên CSKH">
                  <i class="fas fa-headset"></i>
                </div>
                <div class="min-w-0" [class.w-100]="m.senderRole === 'SYSTEM'">
                  <div class="rc-bubble">
                    <div *ngIf="m.senderRole === 'SYSTEM'" class="fw-bold mb-1" style="font-size: 0.72rem; color: var(--rc-accent); letter-spacing: 0.02em;">
                      <i class="fas fa-shield-halved me-1"></i>THÔNG BÁO HỆ THỐNG SMARTSTAY
                    </div>
                    <div>{{ m.content }}</div>
                    <a *ngIf="m.attachmentUrl" [href]="supportService.resolveAttachmentUrl(m.attachmentUrl)" target="_blank" rel="noopener">
                      <img [src]="supportService.resolveAttachmentUrl(m.attachmentUrl)" alt="Ảnh minh chứng" class="rc-msg-img">
                    </a>
                  </div>
                  <div class="rc-msg-time">
                    {{ m.senderRole === 'CUSTOMER' ? 'Bạn' : (m.senderName || 'CSKH SmartStay') }} · {{ m.createdAt | date:'dd/MM HH:mm' }}
                  </div>
                </div>
              </div>

              <!-- Live Remote Typing Indicator -->
              <div *ngIf="remoteTypingLabel()" class="rc-msg">
                <div class="rc-msg-avatar"><i class="fas fa-headset"></i></div>
                <div class="rc-bubble" style="font-size: 0.78rem; color: var(--rc-muted); font-style: italic;">
                  <i class="fas fa-ellipsis fa-fade me-1" style="color: var(--rc-accent);"></i>{{ remoteTypingLabel() }}
                </div>
              </div>
            </div>

            <button *ngIf="showScrollBottomBtn()" type="button" class="rc-jump-btn" (click)="scrollToBottom(true)">
              <i class="fas fa-arrow-down"></i>
              <span>Tin mới nhất</span>
            </button>
          </div>

          <!-- Modern Pill Chat Composer -->
          <div class="rc-composer-bar">
            <div *ngIf="chatAttachmentUrl()" class="d-flex align-items-center gap-2 mb-2">
              <img [src]="supportService.resolveAttachmentUrl(chatAttachmentUrl())" alt="Preview" class="rc-thumb-preview" style="width: 38px; height: 38px;">
              <span class="rc-badge rc-badge-accent">Ảnh minh chứng đã sẵn sàng</span>
              <button type="button" class="btn btn-link btn-sm p-0 text-danger text-decoration-none" style="font-size: 0.74rem;" (click)="chatAttachmentUrl.set('')">
                Gỡ bỏ
              </button>
            </div>

            <div class="rc-composer-box">
              <label class="rc-composer-tool mb-0" title="Đính kèm ảnh minh chứng">
                <i class="fas" [ngClass]="uploadingChatImg() ? 'fa-spinner fa-spin' : 'fa-image'"></i>
                <input type="file" accept="image/*" hidden (change)="onUploadChatEvidence($event)">
              </label>
              <textarea class="rc-composer-input" rows="1" [(ngModel)]="replyText"
                        placeholder="Nhắn tin cho chuyên viên CSKH SmartStay... (Enter để gửi)"
                        (ngModelChange)="onComposerInput()"
                        (keydown)="onComposerKeydown($event)"></textarea>
              <button type="button" class="rc-send-btn"
                      [disabled]="sending() || (!replyText.trim() && !chatAttachmentUrl())"
                      (click)="sendReply()">
                <i class="fas" [ngClass]="sending() ? 'fa-spinner fa-spin' : 'fa-paper-plane'"></i>
                <span>Gửi</span>
              </button>
            </div>
          </div>
        </ng-container>
      </section>
    </div>
  `
})
export class UserSupportCenterComponent implements OnInit, OnDestroy {
  @Input() fullPageMode = false;
  @ViewChild('chatScrollBox') chatScrollBox?: ElementRef<HTMLDivElement>;

  readonly supportService = inject(SupportService);
  readonly themeService = inject(ThemeService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);

  tickets = signal<SupportTicketItem[]>([]);
  selectedTicket = signal<SupportTicketItem | null>(null);
  messages = signal<SupportMessageItem[]>([]);
  myBookings = signal<any[]>([]);
  publicProperties = signal<any[]>([]);
  propertiesMap = signal<Record<number, string>>({});

  listFilter = signal<'ALL' | 'DISPUTES' | 'ACTIVE'>('ALL');
  sidebarSearch = signal<string>('');
  showDossierBar = signal<boolean>(true);
  isCreateMode = signal<boolean>(false);
  selectedBookingId = signal<string>('');
  selectedPropertyId = signal<string>('');
  activeContextDrawer = signal<'BOOKING' | 'HOST' | 'REFUND' | null>(null);
  lockedBookingFromRoute = signal<boolean>(false);
  submitting = signal<boolean>(false);
  sending = signal<boolean>(false);
  uploadingCreateImg = signal<boolean>(false);
  uploadingChatImg = signal<boolean>(false);
  chatAttachmentUrl = signal<string>('');
  isRealtimeOnline = signal<boolean>(false);
  remoteTypingLabel = signal<string>('');
  showScrollBottomBtn = signal<boolean>(false);

  replyText = '';
  ratingScore = 5;
  private lastTypingSentAt = 0;
  private remoteTypingTimer: any = null;
  private fallbackPollTimer: any = null;

  readonly quickReasons: QuickReasonOption[] = [
    {
      code: 'CANCELLED_AFTER_PAYMENT',
      label: 'Đã thanh toán nhưng bị hủy phòng',
      defaultSubject: 'Khiếu nại đơn đã thanh toán online nhưng bị hủy phòng — yêu cầu giải trình & hoàn tiền',
      defaultType: 'REFUND_CLAIM',
      suggestRefund: true
    },
    {
      code: 'ROOM_NOT_AS_DESCRIBED',
      label: 'Phòng không đúng ảnh / mô tả',
      defaultSubject: 'Khiếu nại chất lượng phòng thực tế không đúng niêm yết trên sàn',
      defaultType: 'COMPLAINT',
      suggestRefund: true
    },
    {
      code: 'DOUBLE_CHARGED',
      label: 'Bị trừ tiền Online 2 lần',
      defaultSubject: 'Yêu cầu đối soát & hoàn tiền giao dịch Online bị trừ trùng',
      defaultType: 'REFUND_CLAIM',
      suggestRefund: true
    },
    {
      code: 'CHECKIN_DENIED',
      label: 'Bị từ chối nhận phòng tại cơ sở',
      defaultSubject: 'Khẩn cấp: Cơ sở lưu trú từ chối nhận phòng dù đơn đã thanh toán',
      defaultType: 'REFUND_CLAIM',
      suggestRefund: true
    },
    {
      code: 'HOST_MISCONDUCT',
      label: 'Chủ nhà thu thêm phí / thái độ kém',
      defaultSubject: 'Phản ánh đối tác lưu trú thu phụ phí không đúng quy định',
      defaultType: 'COMPLAINT',
      suggestRefund: false
    },
    {
      code: 'OTHER',
      label: 'Lý do khác',
      defaultSubject: '',
      defaultType: 'COMPLAINT',
      suggestRefund: false
    }
  ];

  readonly filteredTickets = computed(() => {
    const f = this.listFilter();
    const q = this.sidebarSearch().trim().toLowerCase();
    return this.tickets().filter(t => {
      if (f === 'DISPUTES' && !(t.ticketType === 'REFUND_CLAIM' || t.ticketType === 'COMPLAINT' || t.refundRequested)) {
        return false;
      }
      if (f === 'ACTIVE' && (t.status === 'CLOSED' || t.status === 'RESOLVED')) {
        return false;
      }
      if (q) {
        const hay = [t.ticketCode, t.subject, t.bookingRef, t.propertyName, t.lastMessagePreview]
          .filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  readonly selectedBookingObj = computed(() => {
    const id = Number(this.selectedBookingId());
    if (!id) return null;
    return this.myBookings().find(b => b.id === id) || null;
  });

  quickStarterPrompts(): string[] {
    if (this.createForm.bookingRef) {
      const bk = this.selectedBookingObj();
      if (bk && (bk.status || '').toUpperCase() === 'CANCELLED') {
        return [
          'Đơn này mình đã thanh toán Online nhưng bị hủy phòng, nhờ sàn kiểm tra lý do và hoàn tiền giúp mình.',
          'Mình muốn hỏi tiến độ hoàn tiền Online cho đơn này.'
        ];
      }
      return [
        'Phòng thực tế không đúng ảnh hoặc mô tả khi đặt.',
        'Mình cần hỗ trợ về phụ thu hoặc dịch vụ tại chỗ nghỉ của đơn này.',
        'Nhờ CSKH kiểm tra và hỗ trợ hoàn tiền Online cho đơn này.'
      ];
    }
    if (this.createForm.propertyName) {
      return [
        'Mình cần hỗ trợ hoặc phản ánh về dịch vụ tại chỗ nghỉ này.',
        'Thông tin phòng niêm yết của chỗ nghỉ này có điểm chưa chính xác.'
      ];
    }
    return [
      'Mình cần hỗ trợ đơn đặt phòng hoặc yêu cầu hoàn tiền Online.',
      'Mình muốn phản ánh về chất lượng phòng hoặc dịch vụ tại chỗ nghỉ.',
      'Mình cần tư vấn kiểm tra thanh toán, voucher hoặc hạng VIP.',
      'Mình cần chuyên viên CSKH hỗ trợ nhanh.'
    ];
  }

  applyStarterPrompt(text: string): void {
    this.createForm.content = text;
  }

  toggleContextDrawer(drawer: 'BOOKING' | 'HOST' | 'REFUND'): void {
    this.activeContextDrawer.set(this.activeContextDrawer() === drawer ? null : drawer);
  }

  onRefundPillClick(): void {
    if (!this.createForm.refundRequested) {
      this.createForm.refundRequested = true;
      if (this.createForm.paidAmount && !this.createForm.refundAmountRequested) {
        this.createForm.refundAmountRequested = this.createForm.paidAmount;
      }
      this.activeContextDrawer.set('REFUND');
    } else {
      this.toggleContextDrawer('REFUND');
    }
  }

  onSelectHostProperty(propIdStr: string): void {
    this.selectedPropertyId.set(propIdStr);
    if (!propIdStr) {
      this.createForm.propertyName = '';
      this.createForm.roomInfo = '';
      return;
    }
    const prop = this.publicProperties().find(p => String(p.id) === String(propIdStr));
    if (prop) {
      this.createForm.propertyName = prop.name || `Cơ sở #${prop.id}`;
      this.createForm.roomInfo = [prop.address, prop.city].filter(Boolean).join(', ');
    }
    this.activeContextDrawer.set(null);
  }

  clearSelectedBooking(): void {
    this.selectedBookingId.set('');
    this.lockedBookingFromRoute.set(false);
    this.createForm.bookingId = undefined;
    this.createForm.bookingRef = '';
    this.createForm.propertyName = '';
    this.createForm.roomInfo = '';
    this.createForm.paidAmount = undefined;
    this.createForm.refundAmountRequested = undefined;
    this.createForm.refundRequested = false;
  }

  clearSelectedHost(): void {
    this.selectedPropertyId.set('');
    this.createForm.propertyName = '';
    this.createForm.roomInfo = '';
  }

  private inferSmartTicketMetadata(rawText: string): {
    ticketType: 'REFUND_CLAIM' | 'COMPLAINT' | 'GENERAL';
    category: string;
    disputeReason?: string;
    refundRequested: boolean;
    subject: string;
  } {
    const lower = rawText.toLowerCase();
    const ref = this.createForm.bookingRef.trim();
    const prop = this.createForm.propertyName.trim();
    const hasRefundCue = /hoàn tiền|hoàn lại|trả lại tiền|trừ tiền|trừ trùng|bị hủy|hủy phòng|vnpay|momo|vietqr/.test(lower);
    const hasCancelCue = /bị hủy|hủy phòng|tự ý hủy/.test(lower);
    const hasDoubleChargeCue = /trừ 2 lần|trừ hai lần|trừ trùng|double/.test(lower);
    const hasCheckinDeniedCue = /từ chối nhận phòng|không cho nhận phòng|không cho vào|overbook/.test(lower);
    const hasRoomMismatchCue = /không đúng ảnh|không đúng mô tả|khác ảnh|bẩn|hỏng|xuống cấp|mùi/.test(lower);
    const hasHostIssueCue = /chủ nhà|chủ sở hữu|host|nhân viên|thái độ|phụ phí|thu thêm|lừa đảo|phản ánh/.test(lower);

    let refundRequested = !!this.createForm.refundRequested || hasRefundCue;
    let disputeReason = this.createForm.disputeReason || '';
    if (!disputeReason) {
      if (hasDoubleChargeCue) disputeReason = 'DOUBLE_CHARGED';
      else if (hasCheckinDeniedCue) disputeReason = 'CHECKIN_DENIED';
      else if (hasCancelCue && hasRefundCue) disputeReason = 'CANCELLED_AFTER_PAYMENT';
      else if (hasRoomMismatchCue) disputeReason = 'ROOM_NOT_AS_DESCRIBED';
      else if (hasHostIssueCue) disputeReason = 'HOST_MISCONDUCT';
    }

    let ticketType: 'REFUND_CLAIM' | 'COMPLAINT' | 'GENERAL' = 'GENERAL';
    let category = 'AUTO';
    if (refundRequested) {
      ticketType = 'REFUND_CLAIM';
      category = 'PAYMENT_REFUND';
    } else if (ref || prop || hasHostIssueCue || hasRoomMismatchCue || hasCheckinDeniedCue) {
      ticketType = 'COMPLAINT';
      category = 'HOST_DISPUTE';
    }

    const cleanSnippet = rawText.replace(/\s+/g, ' ').trim();
    const shortMsg = cleanSnippet.length > 56 ? cleanSnippet.slice(0, 56) + '…' : cleanSnippet;
    let subject = shortMsg || 'Hỗ trợ trực tuyến SmartStay';
    if (ref) {
      subject = shortMsg ? `${ref} · ${shortMsg}` : `Hỗ trợ đơn ${ref}${prop ? ' · ' + prop : ''}`;
    } else if (prop) {
      subject = shortMsg ? `${prop} · ${shortMsg}` : `Phản ánh ${prop}`;
    }

    return {
      ticketType,
      category,
      disputeReason: disputeReason || undefined,
      refundRequested,
      subject
    };
  }

  createForm = {
    ticketType: 'GENERAL' as 'REFUND_CLAIM' | 'COMPLAINT' | 'GENERAL',
    disputeReason: '',
    subject: '',
    category: 'AUTO',
    bookingId: undefined as number | undefined,
    bookingRef: '',
    propertyName: '',
    roomInfo: '',
    paidAmount: undefined as number | undefined,
    paymentMethod: 'VNPAY',
    refundRequested: false,
    refundAmountRequested: undefined as number | undefined,
    refundDestination: '',
    attachmentUrl: '',
    content: ''
  };

  private pendingQueryBookingId: number | null = null;
  private pendingQueryPropertyId: number | null = null;
  private pendingQueryTicketId: number | null = null;
  private closeSse: (() => void) | null = null;

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['ticketId']) {
        this.pendingQueryTicketId = Number(params['ticketId']) || null;
      }
      if (params['bookingId']) {
        this.pendingQueryBookingId = Number(params['bookingId']) || null;
        this.lockedBookingFromRoute.set(!!this.pendingQueryBookingId);
        if (this.pendingQueryBookingId) {
          this.createForm.bookingId = this.pendingQueryBookingId;
          this.createForm.bookingRef = `#BK-${this.pendingQueryBookingId}`;
        }
      }
      if (params['propertyId']) {
        this.pendingQueryPropertyId = Number(params['propertyId']) || null;
      }
      if (params['propertyName']) {
        this.createForm.propertyName = String(params['propertyName']);
      }
      if (params['new'] === '1' || params['bookingId'] || params['propertyId'] || params['propertyName']) {
        const typeParam = (params['type'] || (params['bookingId'] ? 'COMPLAINT' : 'GENERAL')).toUpperCase();
        const safeType = (['REFUND_CLAIM', 'COMPLAINT', 'GENERAL'].includes(typeParam) ? typeParam : 'GENERAL') as any;
        this.openCreateMode(safeType, !!(params['bookingId'] || params['propertyId'] || params['propertyName']));
        if (params['reason']) {
          const found = this.quickReasons.find(r => r.code === params['reason']);
          if (found) this.selectReason(found);
        }
      }
    });

    this.loadUserBookingsAndProperties();
    this.loadMyTickets();

    this.closeSse = this.supportService.connectRealtimeStream(
      (evt, data) => this.handleRealtimeEvent(evt, data),
      connected => {
        this.isRealtimeOnline.set(connected);
        if (connected) {
          // Resync immediately on reconnect so zero messages are ever missed
          this.loadMyTickets(false);
          const cur = this.selectedTicket();
          if (cur && !this.isCreateMode()) {
            this.loadTicketDetail(cur.id);
          }
        }
      }
    );

    // Lightweight safety fallback ONLY when SSE is temporarily disconnected
    this.fallbackPollTimer = setInterval(() => {
      if (!this.isRealtimeOnline()) {
        this.loadMyTickets(false);
        const cur = this.selectedTicket();
        if (cur && !this.isCreateMode()) {
          this.loadTicketDetail(cur.id);
        }
      }
    }, 6000);
  }

  ngOnDestroy(): void {
    this.closeSse?.();
    if (this.remoteTypingTimer) clearTimeout(this.remoteTypingTimer);
    if (this.fallbackPollTimer) clearInterval(this.fallbackPollTimer);
  }

  private handleRealtimeEvent(evt: string, data: any): void {
    const me = (this.authService.currentUserSignal()?.username || '').toLowerCase();
    const cur = this.selectedTicket();

    if (evt === 'typing') {
      if (!cur || data?.ticketId !== cur.id) return;
      if ((data?.senderRole || '').toUpperCase() === 'ADMIN') {
        if (data?.typing) {
          this.remoteTypingLabel.set(`${data?.senderName || 'Chuyên viên CSKH'} đang soạn phản hồi...`);
          this.scrollToBottom();
          if (this.remoteTypingTimer) clearTimeout(this.remoteTypingTimer);
          this.remoteTypingTimer = setTimeout(() => this.remoteTypingLabel.set(''), 4200);
        } else {
          this.remoteTypingLabel.set('');
        }
      }
      return;
    }

    const ticketObj: SupportTicketItem | undefined = data?.ticket || (data?.ticketCode ? data : undefined);
    if (ticketObj?.username && me && ticketObj.username.toLowerCase() !== me) {
      return;
    }

    if (evt === 'message_created' && data?.message) {
      const msg: SupportMessageItem = data.message;
      const tid = Number(data.ticketId || ticketObj?.id);

      // Update sidebar thread immediately (0ms)
      if (ticketObj) {
        this.tickets.update(list => {
          const rest = list.filter(i => i.id !== ticketObj.id);
          const patched = (cur && cur.id === ticketObj.id && !this.isCreateMode())
            ? { ...ticketObj, unreadByUser: 0 }
            : ticketObj;
          return [patched, ...rest];
        });
      }

      // Append message instantly to open conversation (deduplicated by id)
      if (cur && cur.id === tid && !this.isCreateMode()) {
        this.remoteTypingLabel.set('');
        if (ticketObj) {
          this.selectedTicket.set({ ...ticketObj, unreadByUser: 0 });
        }
        this.messages.update(arr => arr.some(m => m.id === msg.id) ? arr : [...arr, msg]);
        this.scrollToBottom();
      }

      if ((msg.senderRole || '').toUpperCase() !== 'CUSTOMER') {
        this.supportService.playSoftChime();
      }
      return;
    }

    if (evt === 'ticket_updated' && ticketObj) {
      this.tickets.update(list => list.map(i => i.id === ticketObj.id ? ticketObj : i));
      if (cur && cur.id === ticketObj.id) {
        this.selectedTicket.set(ticketObj);
      }
      return;
    }

    if (evt === 'ticket_created' && ticketObj) {
      this.tickets.update(list => list.some(i => i.id === ticketObj.id) ? list : [ticketObj, ...list]);
    }
  }

  onComposerInput(): void {
    const tk = this.selectedTicket();
    if (!tk) return;
    const now = Date.now();
    if (now - this.lastTypingSentAt < 2500) return;
    this.lastTypingSentAt = now;
    const u = this.authService.currentUserSignal();
    const senderName = u ? `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.username : '';
    this.supportService.sendTyping(tk.id, true, senderName).subscribe({ error: () => {} });
  }

  loadUserBookingsAndProperties(): void {
    this.supportService.getPublicPropertiesForSupport().subscribe({
      next: props => {
        const list = props || [];
        this.publicProperties.set(list);
        const map: Record<number, string> = {};
        list.forEach((p: any) => {
          if (p?.id) map[p.id] = p.name || `Cơ sở #${p.id}`;
        });
        this.propertiesMap.set(map);
        if (this.pendingQueryBookingId && this.myBookings().length > 0) {
          this.onSelectBooking(String(this.pendingQueryBookingId));
        } else if (this.pendingQueryPropertyId && !this.createForm.bookingRef) {
          this.onSelectHostProperty(String(this.pendingQueryPropertyId));
          this.pendingQueryPropertyId = null;
        }
      },
      error: () => {}
    });

    this.supportService.getMyBookingsForSupport().subscribe({
      next: bookings => {
        const sorted = [...(bookings || [])].sort((a, b) => (b.id || 0) - (a.id || 0));
        this.myBookings.set(sorted);
        if (this.pendingQueryBookingId) {
          this.onSelectBooking(String(this.pendingQueryBookingId));
        }
      },
      error: () => {}
    });
  }

  getPropertyName(propertyId?: number): string {
    if (!propertyId) return 'Cơ sở lưu trú SmartStay';
    return this.propertiesMap()[propertyId] || `Cơ sở #${propertyId}`;
  }

  onSelectBooking(bookingIdStr: string): void {
    this.selectedBookingId.set(bookingIdStr);
    if (!bookingIdStr) {
      this.clearSelectedBooking();
      return;
    }
    const idNum = Number(bookingIdStr);
    const b = this.myBookings().find(x => x.id === idNum);
    if (!b) return;

    this.createForm.bookingId = b.id;
    this.createForm.bookingRef = `#BK-${b.id}`;
    this.createForm.propertyName = this.getPropertyName(b.propertyId);
    const ci = b.checkInDate ? String(b.checkInDate).slice(0, 10) : '';
    const co = b.checkOutDate ? String(b.checkOutDate).slice(0, 10) : '';
    this.createForm.roomInfo = `${b.roomNumber ? 'Phòng ' + b.roomNumber : 'Phòng #' + b.roomId}${ci ? ' (' + ci + (co ? ' → ' + co : '') + ')' : ''}`;
    this.createForm.paidAmount = Number(b.totalAmount || 0);
    if (this.createForm.refundRequested) {
      this.createForm.refundAmountRequested = Number(b.totalAmount || 0);
    }

    if ((b.status || '').toUpperCase() === 'CANCELLED') {
      this.createForm.ticketType = 'REFUND_CLAIM';
      this.createForm.disputeReason = 'CANCELLED_AFTER_PAYMENT';
      this.createForm.refundRequested = true;
      this.createForm.refundAmountRequested = Number(b.totalAmount || 0);
      if (!this.createForm.subject) {
        this.createForm.subject = `Khiếu nại đơn #BK-${b.id} đã thanh toán nhưng bị hủy phòng — yêu cầu giải trình & hoàn tiền Online`;
      }
    } else if (!this.createForm.subject) {
      this.createForm.subject = `Hỗ trợ / Khiếu nại cho đơn đặt phòng #BK-${b.id} tại ${this.createForm.propertyName}`;
    }
  }

  setRequestType(type: 'REFUND_CLAIM' | 'COMPLAINT' | 'GENERAL'): void {
    this.createForm.ticketType = type;
    if (type === 'REFUND_CLAIM') {
      this.createForm.refundRequested = true;
      this.createForm.category = 'PAYMENT_REFUND';
      if (!this.createForm.disputeReason) this.createForm.disputeReason = 'CANCELLED_AFTER_PAYMENT';
      if (this.createForm.paidAmount && !this.createForm.refundAmountRequested) {
        this.createForm.refundAmountRequested = this.createForm.paidAmount;
      }
    } else if (type === 'COMPLAINT') {
      this.createForm.category = 'HOST_DISPUTE';
      this.createForm.refundRequested = false;
      if (!this.createForm.disputeReason) this.createForm.disputeReason = 'ROOM_NOT_AS_DESCRIBED';
    } else {
      this.createForm.category = 'AUTO';
      this.createForm.refundRequested = false;
      this.createForm.disputeReason = '';
    }
  }

  selectReason(opt: QuickReasonOption): void {
    this.createForm.disputeReason = opt.code;
    if (opt.suggestRefund) {
      this.createForm.refundRequested = true;
      if (this.createForm.paidAmount && !this.createForm.refundAmountRequested) {
        this.createForm.refundAmountRequested = this.createForm.paidAmount;
      }
    }
    if (opt.defaultSubject) {
      const refSuffix = this.createForm.bookingRef ? ` (${this.createForm.bookingRef})` : '';
      this.createForm.subject = opt.defaultSubject + refSuffix;
    }
  }

  loadMyTickets(autoSelect = true): void {
    this.supportService.getMyTickets().subscribe({
      next: list => {
        const arr = list || [];
        this.tickets.set(arr);
        if (this.pendingQueryTicketId) {
          const found = arr.find(t => t.id === this.pendingQueryTicketId);
          this.pendingQueryTicketId = null;
          if (found) {
            this.selectTicket(found);
            return;
          }
        }
        // If user clicked "Khiếu nại" on a booking that ALREADY has an active chat thread, open that chat immediately!
        if (this.pendingQueryBookingId) {
          const targetId = this.pendingQueryBookingId;
          const targetRef = `#BK-${targetId}`;
          const existingActive = arr.find(t =>
            t.status !== 'CLOSED' && (t.bookingId === targetId || (t.bookingRef || '').toUpperCase() === targetRef)
          );
          if (existingActive) {
            this.pendingQueryBookingId = null;
            this.selectTicket(existingActive);
            return;
          }
        }
        if (autoSelect && !this.isCreateMode()) {
          if (arr.length > 0 && !this.selectedTicket()) {
            this.selectTicket(arr[0]);
          } else if (arr.length === 0) {
            this.isCreateMode.set(true);
          }
        }
      },
      error: () => {}
    });
  }

  openCreateMode(type: 'REFUND_CLAIM' | 'COMPLAINT' | 'GENERAL' = 'GENERAL', preserveContext = false): void {
    if (!preserveContext) {
      this.clearSelectedBooking();
      this.clearSelectedHost();
    }
    this.activeContextDrawer.set(null);
    this.isCreateMode.set(true);
    this.setRequestType(type);
  }

  selectTicket(t: SupportTicketItem): void {
    this.isCreateMode.set(false);
    this.selectedTicket.set(t);
    this.showScrollBottomBtn.set(false);
    this.loadTicketDetail(t.id, true);
  }

  loadTicketDetail(id: number, forceScroll = false): void {
    this.supportService.getTicketDetail(id).subscribe({
      next: res => {
        this.selectedTicket.set(res.ticket);
        this.messages.set(res.messages || []);
        this.tickets.update(list => list.map(i => i.id === res.ticket.id ? res.ticket : i));
        this.scrollToBottom(forceScroll);
      },
      error: () => {}
    });
  }

  onUploadCreateEvidence(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploadingCreateImg.set(true);
    this.supportService.uploadAttachment(file).subscribe({
      next: res => {
        this.uploadingCreateImg.set(false);
        this.createForm.attachmentUrl = res.url;
        this.toastService.success('Đã tải lên ảnh minh chứng.');
        input.value = '';
      },
      error: err => {
        this.uploadingCreateImg.set(false);
        this.toastService.error(err?.error?.message || 'Không thể tải ảnh minh chứng.');
        input.value = '';
      }
    });
  }

  onUploadChatEvidence(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploadingChatImg.set(true);
    this.supportService.uploadAttachment(file).subscribe({
      next: res => {
        this.uploadingChatImg.set(false);
        this.chatAttachmentUrl.set(res.url);
        this.toastService.success('Ảnh minh chứng đã sẵn sàng gửi.');
        input.value = '';
      },
      error: err => {
        this.uploadingChatImg.set(false);
        this.toastService.error(err?.error?.message || 'Không thể tải ảnh minh chứng.');
        input.value = '';
      }
    });
  }

  onCreateComposerKeydown(ev: KeyboardEvent): void {
    if (ev.key === 'Enter' && !ev.shiftKey) {
      ev.preventDefault();
      this.submitNewTicket();
    }
  }

  submitNewTicket(): void {
    const text = this.createForm.content.trim();
    const att = this.createForm.attachmentUrl;
    if (!text && !att) {
      this.toastService.warning('Vui lòng nhập nội dung chat hoặc đính kèm ảnh minh chứng.');
      return;
    }
    const inferred = this.inferSmartTicketMetadata(text);
    const refundAmount = inferred.refundRequested
      ? (this.createForm.refundAmountRequested || this.createForm.paidAmount)
      : undefined;
    const u = this.authService.currentUserSignal();
    const fullName = u ? `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.username : '';
    this.submitting.set(true);
    this.supportService.createTicket({
      subject: inferred.subject,
      content: text || 'Mình gửi ảnh minh chứng đính kèm, nhờ CSKH kiểm tra giúp mình.',
      category: inferred.category,
      ticketType: inferred.ticketType,
      disputeReason: inferred.disputeReason,
      bookingId: this.createForm.bookingId,
      bookingRef: this.createForm.bookingRef.trim() || undefined,
      propertyName: this.createForm.propertyName.trim() || undefined,
      roomInfo: this.createForm.roomInfo || undefined,
      paidAmount: this.createForm.paidAmount,
      paymentMethod: this.createForm.paymentMethod,
      refundRequested: inferred.refundRequested,
      refundAmountRequested: refundAmount,
      refundDestination: this.createForm.refundDestination.trim() || undefined,
      attachmentUrl: att || undefined,
      userFullName: fullName,
      userEmail: u?.email || '',
      userPhone: u?.phoneNumber || ''
    }).subscribe({
      next: res => {
        this.submitting.set(false);
        this.resetCreateForm();
        this.tickets.update(list => [res.ticket, ...list.filter(i => i.id !== res.ticket.id)]);
        this.isCreateMode.set(false);
        this.selectedTicket.set(res.ticket);
        this.messages.set(res.messages || []);
        this.scrollToBottom(true);
      },
      error: err => {
        this.submitting.set(false);
        this.toastService.error(err?.error?.message || 'Không thể gửi tin nhắn lúc này.');
      }
    });
  }

  onComposerKeydown(ev: KeyboardEvent): void {
    if (ev.key === 'Enter' && !ev.shiftKey) {
      ev.preventDefault();
      this.sendReply();
    }
  }

  sendReply(): void {
    const tk = this.selectedTicket();
    const text = this.replyText.trim();
    const att = this.chatAttachmentUrl();
    if (!tk || (!text && !att)) return;
    const u = this.authService.currentUserSignal();
    const senderName = u ? `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.username : '';
    this.sending.set(true);
    this.supportService.postMessage(tk.id, {
      content: text || 'Đã gửi ảnh minh chứng đính kèm.',
      senderName,
      attachmentUrl: att || undefined
    }).subscribe({
      next: res => {
        this.sending.set(false);
        this.replyText = '';
        this.chatAttachmentUrl.set('');
        this.selectedTicket.set(res.ticket);
        this.messages.update(arr => arr.some(m => m.id === res.message.id) ? arr : [...arr, res.message]);
        this.tickets.update(list => list.map(i => i.id === res.ticket.id ? res.ticket : i));
        this.scrollToBottom(true);
      },
      error: err => {
        this.sending.set(false);
        this.toastService.error(err?.error?.message || 'Không thể gửi tin nhắn.');
      }
    });
  }

  submitRating(tk: SupportTicketItem): void {
    this.supportService.rateTicket(tk.id, this.ratingScore).subscribe({
      next: updated => {
        this.selectedTicket.set(updated);
        this.tickets.update(list => list.map(i => i.id === updated.id ? updated : i));
        this.toastService.success('Cảm ơn bạn đã đánh giá chất lượng CSKH SmartStay!');
      },
      error: () => this.toastService.error('Không thể gửi đánh giá lúc này.')
    });
  }

  isRefundStepReached(status?: string, step?: number): boolean {
    const map: Record<string, number> = {
      PENDING_REVIEW: 1,
      INVESTIGATING: 2,
      APPROVED: 3,
      REJECTED: 3,
      REFUNDED: 4
    };
    return (map[(status || '').toUpperCase()] || 0) >= (step || 1);
  }

  getShortRefundLabel(status?: string): string {
    switch ((status || '').toUpperCase()) {
      case 'PENDING_REVIEW': return 'Chờ xác minh';
      case 'INVESTIGATING': return 'Đang xác minh';
      case 'APPROVED': return 'Đã duyệt hoàn';
      case 'REFUNDED': return 'Đã hoàn Online';
      case 'REJECTED': return 'Từ chối hoàn';
      default: return '';
    }
  }

  getBookingStatusLabel(st?: string): string {
    switch ((st || '').toUpperCase()) {
      case 'CANCELLED': return 'Đã hủy';
      case 'CONFIRMED': return 'Đã xác nhận';
      case 'CHECKED_IN': return 'Đang lưu trú';
      case 'CHECKED_OUT': return 'Hoàn thành';
      default: return 'Chờ duyệt';
    }
  }

  getStatusLabel(st?: string): string {
    switch ((st || '').toUpperCase()) {
      case 'OPEN': return 'Mới gửi';
      case 'IN_PROGRESS': return 'Đang xử lý';
      case 'WAITING_CUSTOMER': return 'Chờ phản hồi';
      case 'RESOLVED': return 'Đã giải quyết';
      case 'CLOSED': return 'Đã đóng';
      default: return st || 'Mở';
    }
  }

  private resetCreateForm(): void {
    this.selectedBookingId.set('');
    this.selectedPropertyId.set('');
    this.activeContextDrawer.set(null);
    this.lockedBookingFromRoute.set(false);
    this.createForm = {
      ticketType: 'GENERAL',
      disputeReason: '',
      subject: '',
      category: 'AUTO',
      bookingId: undefined,
      bookingRef: '',
      propertyName: '',
      roomInfo: '',
      paidAmount: undefined,
      paymentMethod: 'VNPAY',
      refundRequested: false,
      refundAmountRequested: undefined,
      refundDestination: '',
      attachmentUrl: '',
      content: ''
    };
  }

  onChatScroll(): void {
    const el = this.chatScrollBox?.nativeElement;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    this.showScrollBottomBtn.set(distanceFromBottom > 120);
  }

  scrollToBottom(force = false): void {
    setTimeout(() => {
      const el = this.chatScrollBox?.nativeElement;
      if (!el) return;
      const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
      if (force || distanceFromBottom < 180 || !this.showScrollBottomBtn()) {
        el.scrollTop = el.scrollHeight;
        this.showScrollBottomBtn.set(false);
      }
    }, 60);
  }
}
