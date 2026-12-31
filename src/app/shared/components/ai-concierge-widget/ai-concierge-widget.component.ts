import { Component, OnInit, OnDestroy, ViewChild, ElementRef, inject, effect, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  AiBlogArticleCard,
  AiConciergeStateService,
  AiNavAction,
  AiRoomRecommendation,
  ChatMessage
} from '../../services/ai-concierge-state.service';

export type { AiBlogArticleCard, AiNavAction, AiRoomRecommendation, AiChatResponse, ChatMessage } from '../../services/ai-concierge-state.service';

@Component({
  selector: 'app-ai-concierge-widget',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  providers: [DecimalPipe],
  styles: [`
    :host {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 9500;
      font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Plus Jakarta Sans', 'Segoe UI', sans-serif;
      -webkit-font-smoothing: antialiased;
    }

    /* ===== MINIMALIST PRIMARY LAUNCHER ===== */
    .cc-launcher {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      height: 48px;
      padding: 0 18px 0 14px;
      border-radius: 999px;
      border: 1px solid rgba(79, 70, 229, 0.2);
      background: #4f46e5;
      color: #ffffff;
      font-size: 0.88rem;
      font-weight: 600;
      letter-spacing: -0.01em;
      cursor: pointer;
      box-shadow: 0 10px 26px rgba(79, 70, 229, 0.28), 0 2px 6px rgba(15, 23, 42, 0.08);
      transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s ease, background 0.2s ease;
    }
    .cc-launcher:hover {
      background: #4338ca;
      transform: translateY(-2px);
      box-shadow: 0 14px 32px rgba(79, 70, 229, 0.34), 0 4px 10px rgba(15, 23, 42, 0.1);
    }
    .cc-launcher-icon {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.12);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.82rem;
      color: #f8fafc;
    }
    .cc-status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #10b981;
      display: inline-block;
      flex-shrink: 0;
    }
    .cc-status-dot.warn { background: #f59e0b; }
    .cc-status-dot.off { background: #94a3b8; }

    /* ===== CLEAN MODERN WORKSPACE PANEL ===== */
    .cc-panel {
      width: min(440px, calc(100vw - 24px));
      height: min(650px, calc(100vh - 40px));
      background: #ffffff;
      border-radius: 20px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 24px 64px -12px rgba(15, 23, 42, 0.22), 0 0 0 1px rgba(15, 23, 42, 0.04);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transition: width 0.24s cubic-bezier(0.16, 1, 0.3, 1), height 0.24s cubic-bezier(0.16, 1, 0.3, 1);
      animation: ccSlideUp 0.22s cubic-bezier(0.16, 1, 0.3, 1) both;
    }
    .cc-panel.expanded {
      width: min(680px, calc(100vw - 32px));
      height: min(800px, calc(100vh - 36px));
    }
    @keyframes ccSlideUp {
      from { opacity: 0; transform: translateY(14px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    /* ===== MINIMALIST HEADER ===== */
    .cc-header {
      padding: 14px 16px;
      background: #ffffff;
      border-bottom: 1px solid #f1f5f9;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-shrink: 0;
    }
    .cc-brand {
      display: flex;
      align-items: center;
      gap: 11px;
      min-width: 0;
    }
    .cc-avatar-main {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: #4f46e5;
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.92rem;
      font-weight: 700;
      flex-shrink: 0;
    }
    .cc-title {
      font-size: 0.94rem;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.25;
      letter-spacing: -0.01em;
    }
    .cc-subtitle {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.75rem;
      color: #64748b;
      margin-top: 1px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .cc-header-actions {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
    }
    .cc-icon-btn {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      border: none;
      background: transparent;
      color: #64748b;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.84rem;
      cursor: pointer;
      transition: background 0.15s, color 0.15s;
    }
    .cc-icon-btn:hover {
      background: #f1f5f9;
      color: #0f172a;
    }

    /* ===== SCROLLABLE MESSAGE STREAM ===== */
    .cc-body {
      flex: 1;
      overflow-y: auto;
      padding: 20px 18px 16px;
      background: #ffffff;
      display: flex;
      flex-direction: column;
      gap: 18px;
      scroll-behavior: smooth;
    }
    .cc-body::-webkit-scrollbar { width: 5px; }
    .cc-body::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 99px; }
    .cc-body::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }

    /* ===== WELCOME EMPTY STATE ===== */
    .cc-welcome {
      margin: auto 0;
      padding: 12px 4px;
    }
    .cc-welcome-badge {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: #eef2ff;
      color: #4f46e5;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.1rem;
      margin-bottom: 14px;
    }
    .cc-welcome-heading {
      font-size: 1.15rem;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: -0.02em;
      line-height: 1.35;
      margin-bottom: 6px;
    }
    .cc-welcome-sub {
      font-size: 0.85rem;
      color: #64748b;
      line-height: 1.55;
      margin-bottom: 18px;
    }
    .cc-starter-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 9px;
    }
    .cc-starter-card {
      text-align: left;
      padding: 12px 13px;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
      background: #ffffff;
      cursor: pointer;
      transition: border-color 0.16s, background 0.16s, transform 0.16s;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .cc-starter-card:hover {
      border-color: #94a3b8;
      background: #f8fafc;
      transform: translateY(-1px);
    }
    .cc-starter-icon {
      font-size: 0.88rem;
      color: #475569;
      margin-bottom: 2px;
    }
    .cc-starter-title {
      font-size: 0.82rem;
      font-weight: 600;
      color: #0f172a;
      line-height: 1.3;
    }
    .cc-starter-desc {
      font-size: 0.74rem;
      color: #64748b;
      line-height: 1.35;
    }

    /* ===== MESSAGE ROWS ===== */
    .cc-row-user {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }
    .cc-bubble-user {
      max-width: 82%;
      padding: 10px 15px;
      border-radius: 18px 18px 4px 18px;
      background: #4f46e5;
      color: #ffffff;
      font-size: 0.89rem;
      line-height: 1.55;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .cc-row-bot {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      width: 100%;
    }
    .cc-bot-avatar {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: #eef2ff;
      border: 1px solid #c7d2fe;
      color: #4f46e5;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.74rem;
      font-weight: 700;
      flex-shrink: 0;
      margin-top: 2px;
    }
    .cc-bot-content {
      flex: 1;
      min-width: 0;
    }
    .cc-bot-text {
      color: #1e293b !important;
      font-size: 0.9rem;
      line-height: 1.65;
      word-break: break-word;
    }
    .cc-bot-text ::ng-deep p { margin: 0 0 8px 0; color: #1e293b; }
    .cc-bot-text ::ng-deep p:last-child { margin-bottom: 0; }
    .cc-bot-text ::ng-deep strong { color: #0f172a; font-weight: 650; }
    .cc-bot-text ::ng-deep em { color: #475569; }
    .cc-bot-text ::ng-deep ul, .cc-bot-text ::ng-deep ol {
      margin: 6px 0 8px 0;
      padding-left: 18px;
      color: #1e293b;
    }
    .cc-bot-text ::ng-deep li { margin-bottom: 4px; }
    .cc-bot-text ::ng-deep code {
      background: #f1f5f9;
      color: #0f172a;
      padding: 1px 6px;
      border-radius: 5px;
      font-size: 0.83rem;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .cc-bot-text ::ng-deep h4 {
      font-size: 0.92rem;
      font-weight: 700;
      color: #0f172a;
      margin: 10px 0 4px 0;
    }
    .cc-bot-text ::ng-deep a.cc-inline-link {
      color: #4f46e5;
      font-weight: 650;
      text-decoration: underline;
      text-underline-offset: 3px;
      text-decoration-color: rgba(79, 70, 229, 0.45);
      cursor: pointer;
    }
    .cc-bot-text ::ng-deep a.cc-inline-link:hover {
      color: #4338ca;
      text-decoration-color: #4338ca;
    }

    /* ===== CLICKABLE NAVIGATION ACTION CARDS ===== */
    .cc-nav-stack {
      display: flex;
      flex-direction: column;
      gap: 7px;
      margin-top: 10px;
    }
    .cc-nav-card {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 9px 12px;
      border-radius: 12px;
      border: 1px solid #c7d2fe;
      background: #eef2ff;
      color: #0f172a;
      text-align: left;
      cursor: pointer;
      transition: all 0.16s ease;
    }
    .cc-nav-card:hover {
      background: #4f46e5;
      border-color: #4f46e5;
      color: #ffffff;
      transform: translateY(-1px);
      box-shadow: 0 6px 16px rgba(79, 70, 229, 0.22);
    }
    .cc-nav-ico {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      background: #ffffff;
      color: #4f46e5;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.82rem;
      flex-shrink: 0;
      transition: background 0.16s ease, color 0.16s ease;
    }
    .cc-nav-card:hover .cc-nav-ico {
      background: rgba(255, 255, 255, 0.18);
      color: #ffffff;
    }
    .cc-nav-label {
      font-size: 0.81rem;
      font-weight: 700;
      line-height: 1.25;
      color: inherit;
    }
    .cc-nav-desc {
      font-size: 0.71rem;
      color: #475569;
      margin-top: 1px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .cc-nav-card:hover .cc-nav-desc {
      color: rgba(255, 255, 255, 0.86);
    }
    .cc-nav-arrow {
      font-size: 0.76rem;
      color: #4f46e5;
      flex-shrink: 0;
      transition: transform 0.16s ease, color 0.16s ease;
    }
    .cc-nav-card:hover .cc-nav-arrow {
      color: #ffffff;
      transform: translateX(2px);
    }

    .cc-msg-meta {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-top: 6px;
      font-size: 0.71rem;
      color: #94a3b8;
    }
    .cc-copy-btn {
      border: none;
      background: transparent;
      color: #94a3b8;
      padding: 2px 6px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.72rem;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      transition: background 0.15s, color 0.15s;
    }
    .cc-copy-btn:hover {
      background: #f1f5f9;
      color: #334155;
    }

    /* ===== CLEAN BLOG ARTICLE CARDS ===== */
    .cc-articles-stack {
      display: flex;
      flex-direction: column;
      gap: 9px;
      margin-top: 12px;
    }
    .cc-article-card {
      display: flex;
      gap: 11px;
      padding: 10px;
      border-radius: 13px;
      border: 1px solid #e2e8f0;
      background: #ffffff;
      text-align: left;
      cursor: pointer;
      width: 100%;
      transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
    }
    .cc-article-card:hover {
      border-color: #818cf8;
      box-shadow: 0 8px 20px rgba(79, 70, 229, 0.1);
      transform: translateY(-1px);
    }
    .cc-article-thumb-wrap {
      width: 78px;
      height: 78px;
      border-radius: 10px;
      overflow: hidden;
      flex-shrink: 0;
      background: #f1f5f9;
    }
    .cc-article-thumb {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .cc-article-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 4px;
    }
    .cc-article-chips {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 5px;
    }
    .cc-article-badge {
      display: inline-flex;
      align-items: center;
      padding: 2px 7px;
      border-radius: 999px;
      background: #eef2ff;
      color: #4f46e5;
      font-size: 0.66rem;
      font-weight: 700;
      letter-spacing: 0.01em;
    }
    .cc-article-city {
      font-size: 0.68rem;
      color: #64748b;
      font-weight: 500;
    }
    .cc-article-title {
      font-size: 0.83rem;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.32;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .cc-article-summary {
      font-size: 0.73rem;
      color: #64748b;
      line-height: 1.38;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .cc-article-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-top: 2px;
      font-size: 0.7rem;
      color: #64748b;
    }
    .cc-article-read {
      color: #4f46e5;
      font-weight: 650;
      white-space: nowrap;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    /* ===== CLEAN AIRBNB-STYLE ROOM CARDS ===== */
    .cc-rooms-stack {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 12px;
    }
    .cc-room-card {
      display: flex;
      gap: 12px;
      padding: 10px;
      border-radius: 14px;
      border: 1px solid #e2e8f0;
      background: #ffffff;
      transition: border-color 0.18s, box-shadow 0.18s;
    }
    .cc-room-card:hover {
      border-color: #cbd5e1;
      box-shadow: 0 6px 20px rgba(15, 23, 42, 0.06);
    }
    .cc-room-thumb-wrap {
      position: relative;
      width: 92px;
      height: 92px;
      border-radius: 10px;
      overflow: hidden;
      flex-shrink: 0;
      background: #f1f5f9;
    }
    .cc-room-thumb {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .cc-room-discount {
      position: absolute;
      top: 6px;
      left: 6px;
      padding: 2px 6px;
      border-radius: 6px;
      background: #4f46e5;
      color: #ffffff;
      font-size: 0.67rem;
      font-weight: 700;
    }
    .cc-room-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .cc-room-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }
    .cc-room-hotel {
      font-size: 0.86rem;
      font-weight: 700;
      color: #0f172a;
      text-decoration: none;
      line-height: 1.3;
      display: -webkit-box;
      -webkit-line-clamp: 1;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .cc-room-hotel:hover { text-decoration: underline; }
    .cc-room-rating {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      font-size: 0.76rem;
      font-weight: 600;
      color: #0f172a;
      flex-shrink: 0;
    }
    .cc-room-rating i { color: #f59e0b; font-size: 0.7rem; }
    .cc-room-sub {
      font-size: 0.77rem;
      color: #64748b;
      margin-top: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .cc-room-bottom {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 8px;
      margin-top: 8px;
    }
    .cc-price-now {
      font-size: 0.92rem;
      font-weight: 750;
      color: #0f172a;
      line-height: 1.1;
    }
    .cc-price-unit {
      font-size: 0.72rem;
      font-weight: 500;
      color: #64748b;
    }
    .cc-price-old {
      font-size: 0.71rem;
      color: #94a3b8;
      text-decoration: line-through;
      display: block;
    }
    .cc-room-cta {
      padding: 6px 12px;
      border-radius: 8px;
      border: 1px solid #4f46e5;
      background: #4f46e5;
      color: #ffffff;
      font-size: 0.76rem;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.15s, border-color 0.15s;
    }
    .cc-room-cta:hover { background: #4338ca; border-color: #4338ca; }

    .cc-view-all-link {
      align-self: flex-start;
      border: none;
      background: transparent;
      color: #0f172a;
      font-size: 0.78rem;
      font-weight: 600;
      padding: 4px 2px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      text-decoration: underline;
      text-underline-offset: 3px;
      text-decoration-color: #cbd5e1;
    }
    .cc-view-all-link:hover { text-decoration-color: #0f172a; }

    /* ===== SUBTLE FOLLOW-UP CHIPS ===== */
    .cc-followups {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 10px;
    }
    .cc-chip {
      padding: 6px 11px;
      border-radius: 999px;
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      color: #334155;
      font-size: 0.76rem;
      font-weight: 500;
      cursor: pointer;
      transition: border-color 0.15s, background 0.15s, color 0.15s;
    }
    .cc-chip:hover {
      border-color: #94a3b8;
      background: #ffffff;
      color: #0f172a;
    }

    /* ===== TYPING PULSE ===== */
    .cc-typing {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 8px 0;
      color: #64748b;
      font-size: 0.82rem;
    }
    .cc-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #94a3b8;
      animation: ccDotPulse 1.2s ease-in-out infinite;
    }
    .cc-dot:nth-child(2) { animation-delay: 0.18s; }
    .cc-dot:nth-child(3) { animation-delay: 0.36s; }
    @keyframes ccDotPulse {
      0%, 80%, 100% { opacity: 0.3; transform: scale(0.85); }
      40% { opacity: 1; transform: scale(1.1); }
    }

    /* ===== MODERN FLOATING COMPOSER ===== */
    .cc-footer {
      padding: 12px 16px 14px;
      background: #ffffff;
      border-top: 1px solid #f1f5f9;
      flex-shrink: 0;
    }
    .cc-composer {
      display: flex;
      align-items: flex-end;
      gap: 8px;
      padding: 8px 8px 8px 14px;
      border-radius: 16px;
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      transition: border-color 0.18s, background 0.18s, box-shadow 0.18s;
    }
    .cc-composer:focus-within {
      background: #ffffff;
      border-color: #4f46e5;
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
    }
    .cc-textarea {
      flex: 1;
      border: none;
      outline: none;
      background: transparent;
      resize: none;
      font-size: 0.89rem;
      line-height: 1.45;
      color: #0f172a;
      max-height: 110px;
      min-height: 24px;
      padding: 4px 0;
      font-family: inherit;
    }
    .cc-textarea::placeholder { color: #94a3b8; }
    .cc-send-btn {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      border: none;
      background: #4f46e5;
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.84rem;
      cursor: pointer;
      flex-shrink: 0;
      transition: background 0.15s, opacity 0.15s;
    }
    .cc-send-btn:hover:not(:disabled) { background: #4338ca; }
    .cc-send-btn:disabled {
      background: #e2e8f0;
      color: #94a3b8;
      cursor: not-allowed;
    }
    .cc-footer-hint {
      text-align: center;
      font-size: 0.69rem;
      color: #94a3b8;
      margin-top: 7px;
    }

    @media (max-width: 520px) {
      :host { bottom: 14px; right: 14px; }
      .cc-starter-grid { grid-template-columns: 1fr; }
    }
  `],
  template: `
    <!-- Minimalist Floating Launcher -->
    <button *ngIf="!isOpen()" type="button" class="cc-launcher" (click)="openPanel()" aria-label="Mở trợ lý SmartStay">
      <span class="cc-launcher-icon"><i class="fas fa-comment-dots"></i></span>
      <span>Trợ lý SmartStay</span>
      <span class="cc-status-dot"
            [class.warn]="effectiveStatus() === 'OLLAMA_OFFLINE' || effectiveStatus() === 'NEEDS_API_KEY'"
            [class.off]="effectiveStatus() === 'DISABLED'"></span>
    </button>

    <!-- Modern Clean Chat Workspace -->
    <div *ngIf="isOpen()" class="cc-panel" [class.expanded]="isExpanded()">

      <!-- Header -->
      <div class="cc-header">
        <div class="cc-brand">
          <div class="cc-avatar-main">S</div>
          <div style="min-width: 0;">
            <div class="cc-title">SmartStay Concierge</div>
            <div class="cc-subtitle">
              <span class="cc-status-dot"
                    [class.warn]="effectiveStatus() === 'OLLAMA_OFFLINE' || effectiveStatus() === 'NEEDS_API_KEY'"
                    [class.off]="effectiveStatus() === 'DISABLED'"></span>
              <span>{{ statusSubtitle() }}</span>
            </div>
          </div>
        </div>

        <div class="cc-header-actions">
          <button *ngIf="messages().length > 0" type="button" class="cc-icon-btn" (click)="resetChat()" title="Cuộc trò chuyện mới">
            <i class="fas fa-pen-to-square"></i>
          </button>
          <button type="button" class="cc-icon-btn" (click)="state.toggleExpanded()"
                  [title]="isExpanded() ? 'Thu gọn khung chat' : 'Mở rộng khung chat'">
            <i class="fas" [class.fa-up-right-and-down-left-from-center]="!isExpanded()" [class.fa-down-left-and-up-right-to-center]="isExpanded()"></i>
          </button>
          <button type="button" class="cc-icon-btn" (click)="isOpen.set(false)" title="Đóng">
            <i class="fas fa-xmark"></i>
          </button>
        </div>
      </div>

      <!-- Body -->
      <div class="cc-body" #chatScroll>

        <!-- Clean Welcome State -->
        <div *ngIf="messages().length === 0" class="cc-welcome">
          <div class="cc-welcome-badge">
            <i class="fas fa-concierge-bell"></i>
          </div>
          <div class="cc-welcome-heading">Xin chào! Mình giúp gì cho bạn hôm nay?</div>
          <div class="cc-welcome-sub">
            Bạn có thể tìm phòng trống, tìm bài báo &amp; cẩm nang du lịch, hỏi ưu đãi/VIP/thanh toán online hoặc mở nhanh các trang công khai trên SmartStay.
          </div>

          <div class="cc-starter-grid">
            <button *ngFor="let item of starterCards" type="button" class="cc-starter-card" (click)="sendPrompt(item.prompt)">
              <i class="cc-starter-icon fas" [ngClass]="item.icon"></i>
              <div class="cc-starter-title">{{ item.title }}</div>
              <div class="cc-starter-desc">{{ item.desc }}</div>
            </button>
          </div>
        </div>

        <!-- Conversation Thread -->
        <ng-container *ngFor="let msg of messages(); let isLast = last">

          <!-- User Message -->
          <div *ngIf="msg.role === 'user'" class="cc-row-user">
            <div class="cc-bubble-user">{{ msg.text }}</div>
          </div>

          <!-- Assistant Message -->
          <div *ngIf="msg.role === 'assistant'" class="cc-row-bot">
            <div class="cc-bot-avatar">S</div>
            <div class="cc-bot-content">
              <div class="cc-bot-text" [innerHTML]="formatMessageHtml(msg.text)" (click)="onBotTextClick($event)"></div>

              <!-- Clickable Navigation Link Cards -->
              <div *ngIf="msg.navigationActions && msg.navigationActions.length > 0" class="cc-nav-stack">
                <button *ngFor="let nav of msg.navigationActions"
                        type="button"
                        class="cc-nav-card"
                        (click)="navigateToRoute(nav.route)">
                  <div class="d-flex align-items-center gap-2 min-w-0 flex-grow-1">
                    <span class="cc-nav-ico">
                      <i class="fas" [ngClass]="nav.icon || 'fa-arrow-up-right-from-square'"></i>
                    </span>
                    <div class="min-w-0 flex-grow-1">
                      <div class="cc-nav-label text-truncate">{{ nav.label }}</div>
                      <div *ngIf="nav.description" class="cc-nav-desc">{{ nav.description }}</div>
                    </div>
                  </div>
                  <i class="fas fa-arrow-right cc-nav-arrow"></i>
                </button>
              </div>

              <!-- Clickable Published Blog Article Cards -->
              <div *ngIf="msg.articles && msg.articles.length > 0" class="cc-articles-stack">
                <button *ngFor="let art of msg.articles"
                        type="button"
                        class="cc-article-card"
                        (click)="openArticle(art)">
                  <div class="cc-article-thumb-wrap">
                    <img [src]="art.coverImageUrl || defaultArticleImg" [alt]="art.title" class="cc-article-thumb">
                  </div>
                  <div class="cc-article-info">
                    <div class="cc-article-chips">
                      <span class="cc-article-badge">{{ articleCategoryLabel(art.category) }}</span>
                      <span *ngIf="art.city" class="cc-article-city">· {{ art.city }}</span>
                    </div>
                    <div class="cc-article-title">{{ art.title }}</div>
                    <div *ngIf="art.summary" class="cc-article-summary">{{ art.summary }}</div>
                    <div class="cc-article-foot">
                      <span class="text-truncate">{{ art.authorName || 'Ban biên tập SmartStay' }} · {{ art.readTimeMinutes || 3 }} phút đọc</span>
                      <span class="cc-article-read">Đọc bài <i class="fas fa-arrow-right" style="font-size: 0.64rem;"></i></span>
                    </div>
                  </div>
                </button>
              </div>

              <!-- Recommended Bookable Room Cards -->
              <div *ngIf="msg.recommendations && msg.recommendations.length > 0" class="cc-rooms-stack">
                <div *ngFor="let r of msg.recommendations" class="cc-room-card">
                  <div class="cc-room-thumb-wrap">
                    <img [src]="r.imageUrl || defaultRoomImg" [alt]="r.roomTypeName" class="cc-room-thumb">
                    <span *ngIf="r.discountPercent > 0" class="cc-room-discount">-{{ r.discountPercent }}%</span>
                  </div>
                  <div class="cc-room-info">
                    <div>
                      <div class="cc-room-top">
                        <a class="cc-room-hotel" [routerLink]="['/hotels', r.propertyId]" (click)="isOpen.set(false)">
                          {{ r.propertyName }}
                        </a>
                        <span class="cc-room-rating">
                          <i class="fas fa-star"></i>{{ r.rating | number:'1.1-1' }}
                        </span>
                      </div>
                      <div class="cc-room-sub">
                        {{ r.roomTypeName }} · {{ r.city }} · Còn {{ r.availableRoomsCount }} phòng
                      </div>
                    </div>
                    <div class="cc-room-bottom">
                      <div>
                        <span *ngIf="r.discountPercent > 0" class="cc-price-old">{{ r.otaPrice | number:'1.0-0' }}đ</span>
                        <span class="cc-price-now">{{ r.finalOnlinePrice | number:'1.0-0' }}đ</span>
                        <span class="cc-price-unit">/đêm</span>
                      </div>
                      <button type="button" class="cc-room-cta" (click)="openRoomDetail(r, msg.searchQueryParams)">
                        Xem phòng
                      </button>
                    </div>
                  </div>
                </div>

                <button *ngIf="msg.searchQueryParams" type="button" class="cc-view-all-link" (click)="openInSearch(msg.searchQueryParams)">
                  Xem thêm trên trang tìm kiếm <i class="fas fa-arrow-right" style="font-size: 0.7rem;"></i>
                </button>
              </div>

              <!-- Message Footer Actions -->
              <div class="cc-msg-meta">
                <span>{{ msg.timestamp }}</span>
                <button type="button" class="cc-copy-btn" (click)="copyMessage(msg)">
                  <i class="fas" [class.fa-check]="msg.copied" [class.fa-regular]="!msg.copied" [class.fa-copy]="!msg.copied"></i>
                  {{ msg.copied ? 'Đã chép' : 'Sao chép' }}
                </button>
              </div>

              <!-- Subtle Follow-up Pills on Latest Turn -->
              <div *ngIf="isLast && !isSending() && msg.followUpSuggestions && msg.followUpSuggestions.length > 0" class="cc-followups">
                <button *ngFor="let fu of msg.followUpSuggestions" type="button" class="cc-chip" (click)="sendPrompt(fu)">
                  {{ fu }}
                </button>
              </div>
            </div>
          </div>
        </ng-container>

        <!-- Clean Minimalist Typing Indicator -->
        <div *ngIf="isSending()" class="cc-row-bot">
          <div class="cc-bot-avatar">S</div>
          <div class="cc-typing">
            <span class="cc-dot"></span>
            <span class="cc-dot"></span>
            <span class="cc-dot"></span>
            <span style="margin-left: 4px;">Đang trả lời...</span>
          </div>
        </div>
      </div>

      <!-- Floating Composer Footer -->
      <div class="cc-footer">
        <div class="cc-composer">
          <textarea
            #composerInput
            rows="1"
            class="cc-textarea"
            [value]="inputText()"
            (keydown)="onKeyDown($event)"
            (input)="onComposerInput($event)"
            placeholder="Tìm phòng, tìm bài báo du lịch hoặc hỏi về SmartStay..."></textarea>
          <button type="button" class="cc-send-btn"
                  [disabled]="isSending() || !inputText().trim()"
                  (click)="sendCurrentInput()"
                  aria-label="Gửi tin nhắn">
            <i class="fas fa-arrow-up"></i>
          </button>
        </div>
        <div class="cc-footer-hint">Enter để gửi · Shift + Enter để xuống dòng</div>
      </div>
    </div>
  `
})
export class AiConciergeWidgetComponent implements OnInit, OnDestroy {
  readonly state = inject(AiConciergeStateService);
  private readonly router = inject(Router);

  @ViewChild('chatScroll') chatScrollRef?: ElementRef<HTMLDivElement>;
  @ViewChild('composerInput') composerRef?: ElementRef<HTMLTextAreaElement>;

  readonly defaultRoomImg = 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=700&q=80';
  readonly defaultArticleImg = 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=700&q=80';

  readonly starterCards = [
    {
      icon: 'fa-newspaper',
      title: 'Tìm bài báo & Cẩm nang',
      desc: 'Review khách sạn & điểm đến nổi bật',
      prompt: 'Tìm các bài báo giới thiệu khách sạn và điểm du lịch đẹp ở Đà Nẵng, Đà Lạt'
    },
    {
      icon: 'fa-umbrella-beach',
      title: 'Nghỉ dưỡng cuối tuần',
      desc: 'Gợi ý phòng view biển 2 người dưới 2tr',
      prompt: 'Mình muốn đi biển nghỉ dưỡng cuối tuần này cho 2 người, ngân sách dưới 2 triệu/đêm, gợi ý giúp mình nhé'
    },
    {
      icon: 'fa-users',
      title: 'Phòng cho gia đình',
      desc: 'Rộng rãi cho 4 người, tiện nghi',
      prompt: 'Tìm phòng rộng rãi cho gia đình 4 người có trẻ nhỏ, ngân sách khoảng 2.5 triệu/đêm'
    },
    {
      icon: 'fa-tag',
      title: 'Ưu đãi & Thanh toán',
      desc: 'Phòng giảm giá, VIP & hoàn tiền online',
      prompt: 'Hôm nay trên sàn có phòng nào đang giảm giá hời đáng đặt nhất không?'
    }
  ];

  // Shared session-persisted signals (survive route navigation & same-tab refresh)
  readonly isOpen = this.state.isOpen;
  readonly isExpanded = this.state.isExpanded;
  readonly isSending = this.state.isSending;
  readonly statusSubtitle = this.state.statusSubtitle;
  readonly effectiveStatus = this.state.effectiveStatus;
  readonly messages = this.state.messages;
  readonly inputText = signal<string>('');

  constructor() {
    // Auto-scroll when messages arrive (including replies that complete after route navigation)
    effect(() => {
      const count = this.messages().length;
      const open = this.isOpen();
      if (open && count > 0) {
        this.scrollToBottom();
      }
    });
  }

  private readonly externalOpenHandler = (ev: Event) => {
    const custom = ev as CustomEvent<{ prompt?: string }>;
    this.openPanel();
    if (custom?.detail?.prompt) {
      this.sendPrompt(custom.detail.prompt);
    }
  };

  ngOnInit(): void {
    window.addEventListener('smartstay:open-ai-concierge', this.externalOpenHandler);
    this.state.syncPublicStatus();
    if (this.isOpen()) {
      this.scrollToBottom();
    }
  }

  ngOnDestroy(): void {
    window.removeEventListener('smartstay:open-ai-concierge', this.externalOpenHandler);
  }

  openPanel(): void {
    this.isOpen.set(true);
    this.state.syncPublicStatus(true);
    setTimeout(() => {
      this.scrollToBottom();
      this.composerRef?.nativeElement?.focus();
    }, 60);
  }

  resetChat(): void {
    this.state.resetChat();
    setTimeout(() => this.composerRef?.nativeElement?.focus(), 40);
  }

  onKeyDown(ev: KeyboardEvent): void {
    if (ev.key === 'Enter' && !ev.shiftKey) {
      ev.preventDefault();
      this.sendCurrentInput();
    }
  }

  onComposerInput(ev: Event): void {
    const el = ev.target as HTMLTextAreaElement;
    this.inputText.set(el?.value ?? '');
    this.autoResizeTextarea();
  }

  autoResizeTextarea(): void {
    const el = this.composerRef?.nativeElement;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 110) + 'px';
  }

  private clearComposer(): void {
    this.inputText.set('');
    const el = this.composerRef?.nativeElement;
    if (el) {
      el.value = '';
      el.style.height = 'auto';
    }
    // Safeguard for macOS Vietnamese IME composition flush right after Enter
    setTimeout(() => {
      const target = this.composerRef?.nativeElement;
      if (target && !this.inputText()) {
        target.value = '';
        target.style.height = 'auto';
        target.focus();
      }
    }, 0);
  }

  sendCurrentInput(): void {
    const el = this.composerRef?.nativeElement;
    const raw = (el?.value ?? this.inputText()).trim();
    if (!raw || this.isSending()) return;
    this.clearComposer();
    this.sendPrompt(raw);
  }

  sendPrompt(promptText: string): void {
    this.clearComposer();
    this.state.sendPrompt(promptText, () => this.scrollToBottom());
  }

  copyMessage(msg: ChatMessage): void {
    navigator.clipboard?.writeText(msg.text).then(() => {
      msg.copied = true;
      setTimeout(() => { msg.copied = false; }, 1600);
    }).catch(() => {});
  }

  openRoomDetail(r: AiRoomRecommendation, searchParams?: Record<string, any>): void {
    this.isOpen.set(false);
    const queryParams: Record<string, any> = {};
    if (searchParams?.['checkIn']) queryParams['checkIn'] = searchParams['checkIn'];
    if (searchParams?.['checkOut']) queryParams['checkOut'] = searchParams['checkOut'];
    this.router.navigate(['/listings', r.listingId], { queryParams });
  }

  openInSearch(searchParams?: Record<string, any>): void {
    this.isOpen.set(false);
    this.router.navigate(['/search'], { queryParams: searchParams || {} });
  }

  openArticle(art: AiBlogArticleCard): void {
    if (!art?.slug) return;
    this.isOpen.set(false);
    this.router.navigate(['/blog', art.slug]);
  }

  articleCategoryLabel(cat?: string): string {
    switch ((cat || '').toUpperCase()) {
      case 'PARTNER_SPOTLIGHT': return 'Đối tác giới thiệu';
      case 'TRAVEL_GUIDE': return 'Cẩm nang';
      case 'REVIEW': return 'Đánh giá';
      case 'PROMOTION': return 'Ưu đãi';
      case 'NEWS': return 'Tin tức';
      default: return 'Tạp chí SmartStay';
    }
  }

  navigateToRoute(route: string): void {
    if (!route || !route.startsWith('/')) return;
    const lower = route.toLowerCase();
    if (lower === '/admin' || lower.startsWith('/admin/') || lower.startsWith('/admin?')
      || lower === '/agent' || lower.startsWith('/agent/') || lower.startsWith('/agent?')) {
      return;
    }
    this.isOpen.set(false);
    this.router.navigateByUrl(route).catch(() => this.router.navigate(['/']));
  }

  onBotTextClick(ev: MouseEvent): void {
    const target = ev.target as HTMLElement | null;
    const anchor = target?.closest('a[data-nav-route]') as HTMLAnchorElement | null;
    if (!anchor) return;
    const route = anchor.getAttribute('data-nav-route');
    if (route && route.startsWith('/')) {
      ev.preventDefault();
      this.navigateToRoute(route);
    }
  }

  formatMessageHtml(text: string): string {
    if (!text) return '';
    const escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    const lines = escaped.split('\n');
    const out: string[] = [];
    let inList = false;

    const inline = (s: string) => s
      .replace(/\[([^\]]+)\]\((\/[^)\s"<>]+)\)/g, (_, label, route) => {
        const safeRoute = route.replace(/"/g, '&quot;');
        return `<a href="${safeRoute}" data-nav-route="${safeRoute}" class="cc-inline-link">${label} ↗</a>`;
      })
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
      .replace(/_([^_\n]+)_/g, '<em>$1</em>');

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        if (inList) { out.push('</ul>'); inList = false; }
        continue;
      }
      if (/^#{1,4}\s+/.test(line)) {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push(`<h4>${inline(line.replace(/^#{1,4}\s+/, ''))}</h4>`);
      } else if (/^([-*•]|\d+\.)\s+/.test(line)) {
        if (!inList) { out.push('<ul>'); inList = true; }
        out.push(`<li>${inline(line.replace(/^([-*•]|\d+\.)\s+/, ''))}</li>`);
      } else {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push(`<p>${inline(line)}</p>`);
      }
    }
    if (inList) out.push('</ul>');
    return out.join('');
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const el = this.chatScrollRef?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    }, 45);
  }
}
