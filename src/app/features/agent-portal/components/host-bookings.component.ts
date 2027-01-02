import { Component, Input, Output, EventEmitter, signal, computed, OnDestroy, DOCUMENT, inject, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ToastService } from '../../../core/services/toast.service';
import { AgentStateService } from '../services/agent-state.service';
import { environment } from '../../../../environments/environment';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';

@Component({
  selector: 'app-host-bookings',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  styleUrl: '../agent-portal.css',
  styles: [`
    :host {
      --bk-card: #131d33;
      --bk-subtle: #11192c;
      --bk-hover: #1a2642;
      --bk-border: rgba(148, 163, 184, 0.16);
      --bk-border-strong: rgba(148, 163, 184, 0.28);
      --bk-text: #f8fafc;
      --bk-secondary: #cbd5e1;
      --bk-muted: #94a3b8;
      --bk-accent: #6366f1;
      --bk-accent-hover: #4f46e5;
      --bk-accent-soft: rgba(99, 102, 241, 0.14);
      --bk-accent-border: rgba(129, 140, 248, 0.34);
      --bk-danger: #f87171;
      --bk-danger-soft: rgba(239, 68, 68, 0.12);
      --bk-danger-border: rgba(248, 113, 113, 0.3);
      display: block;
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
    }

    :host-context(.light-mode),
    :host-context(body.theme-light) {
      --bk-card: #ffffff;
      --bk-subtle: #f8fafc;
      --bk-hover: #f1f5f9;
      --bk-border: #e2e8f0;
      --bk-border-strong: #cbd5e1;
      --bk-text: #0f172a;
      --bk-secondary: #334155;
      --bk-muted: #64748b;
      --bk-accent: #4f46e5;
      --bk-accent-hover: #4338ca;
      --bk-accent-soft: #eef2ff;
      --bk-accent-border: #c7d2fe;
      --bk-danger: #dc2626;
      --bk-danger-soft: #fef2f2;
      --bk-danger-border: #fecaca;
    }

    /* Executive KPI Cards (Monochrome + Single Indigo Accent) */
    .bk-kpi-card {
      background: var(--bk-card);
      border: 1px solid var(--bk-border);
      border-radius: 15px;
      padding: 18px 20px;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .bk-kpi-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 10px;
    }

    .bk-kpi-lbl {
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: var(--bk-muted);
    }

    .bk-kpi-ico {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      background: var(--bk-accent-soft);
      color: var(--bk-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.84rem;
      flex-shrink: 0;
    }

    .bk-kpi-val {
      font-size: 1.48rem;
      font-weight: 700;
      letter-spacing: -0.025em;
      color: var(--bk-text);
      font-variant-numeric: tabular-nums;
      line-height: 1.2;
    }

    .bk-kpi-foot {
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--bk-border);
      font-size: 0.74rem;
      color: var(--bk-muted);
    }

    .bk-kpi-foot strong {
      color: var(--bk-secondary);
      font-weight: 600;
    }

    /* Section Card */
    .bk-section-card {
      background: var(--bk-card);
      border: 1px solid var(--bk-border);
      border-radius: 16px;
      padding: 20px;
    }

    .bk-section-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      padding-bottom: 16px;
      margin-bottom: 16px;
      border-bottom: 1px solid var(--bk-border);
    }

    .bk-section-title {
      font-size: 1rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--bk-text);
      margin: 0;
    }

    .bk-section-sub {
      font-size: 0.77rem;
      color: var(--bk-muted);
      margin-top: 3px;
    }

    /* Filter Chips (Restrained Neutral + Indigo Active) */
    .bk-filter-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-bottom: 16px;
    }

    .bk-filter-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 32px;
      padding: 0 13px;
      border-radius: 999px;
      border: 1px solid var(--bk-border-strong);
      background: var(--bk-subtle);
      color: var(--bk-secondary);
      font-size: 0.76rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .bk-filter-chip:hover:not(.active) {
      border-color: var(--bk-accent);
      color: var(--bk-accent);
      background: var(--bk-accent-soft);
    }

    .bk-filter-chip.active {
      background: var(--bk-accent);
      border-color: var(--bk-accent);
      color: #ffffff;
    }

    .bk-chip-count {
      font-size: 0.69rem;
      font-weight: 700;
      opacity: 0.8;
    }

    /* Date & Month Range Bar */
    .bk-time-bar {
      padding: 10px 12px;
      margin-bottom: 14px;
      border-radius: 11px;
      border: 1px solid var(--bk-border);
      background: var(--bk-subtle);
    }
    .bk-time-lbl {
      font-size: 0.74rem;
      font-weight: 700;
      color: var(--bk-muted);
    }
    .bk-time-seg {
      display: inline-flex;
      padding: 2px;
      border-radius: 8px;
      background: var(--bk-card);
      border: 1px solid var(--bk-border-strong);
      gap: 2px;
    }
    .bk-time-seg-btn {
      border: none;
      background: transparent;
      color: var(--bk-muted);
      font-size: 0.73rem;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 6px;
      cursor: pointer;
    }
    .bk-time-seg-btn.active {
      background: var(--bk-accent);
      color: #ffffff;
    }
    .bk-time-input {
      height: 30px;
      padding: 0 9px;
      border-radius: 8px;
      border: 1px solid var(--bk-border-strong);
      background: var(--bk-card);
      color: var(--bk-text);
      font-size: 0.74rem;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      outline: none;
    }
    .bk-time-input:focus { border-color: var(--bk-accent); }
    .bk-time-arrow { color: var(--bk-muted); font-weight: 700; font-size: 0.78rem; }
    .bk-time-chip {
      height: 28px;
      padding: 0 10px;
      border-radius: 999px;
      border: 1px solid var(--bk-border-strong);
      background: var(--bk-card);
      color: var(--bk-secondary);
      font-size: 0.71rem;
      font-weight: 600;
      cursor: pointer;
    }
    .bk-time-chip:hover {
      border-color: var(--bk-accent);
      color: var(--bk-accent);
      background: var(--bk-accent-soft);
    }

    /* Search & Primary Action */
    .bk-search-wrap {
      position: relative;
      display: inline-flex;
      align-items: center;
    }

    .bk-search-ico {
      position: absolute;
      left: 12px;
      color: var(--bk-muted);
      font-size: 0.76rem;
      pointer-events: none;
    }

    .bk-search-input {
      height: 36px;
      width: 270px;
      max-width: 100%;
      padding: 0 13px 0 34px;
      border-radius: 9px;
      border: 1px solid var(--bk-border-strong);
      background: var(--bk-subtle);
      color: var(--bk-text);
      font-size: 0.78rem;
      font-weight: 500;
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .bk-search-input::placeholder {
      color: var(--bk-muted);
    }

    .bk-search-input:focus {
      border-color: var(--bk-accent);
      box-shadow: 0 0 0 3px var(--bk-accent-soft);
    }

    .bk-btn-new {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 36px;
      padding: 0 14px;
      border-radius: 9px;
      border: 1px solid var(--bk-accent);
      background: var(--bk-accent);
      color: #ffffff;
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s ease;
      white-space: nowrap;
    }

    .bk-btn-new:hover {
      background: var(--bk-accent-hover);
      border-color: var(--bk-accent-hover);
    }

    /* Clean Table Shell */
    .bk-table-shell {
      border-radius: 13px;
      border: 1px solid var(--bk-border);
      background: var(--bk-card);
      overflow: hidden;
      width: 100%;
    }

    .bk-table {
      width: 100%;
      border-collapse: collapse;
    }

    .bk-table thead th {
      background: var(--bk-subtle);
      color: var(--bk-muted);
      font-size: 0.69rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding: 11px 12px;
      border-bottom: 1px solid var(--bk-border);
      white-space: nowrap;
    }

    .bk-row-clickable {
      cursor: pointer;
      transition: background-color 0.14s ease;
    }

    .bk-row-clickable td {
      padding: 12px;
      border-bottom: 1px solid var(--bk-border);
      vertical-align: middle;
      color: var(--bk-secondary);
      font-size: 0.81rem;
    }

    .bk-table tbody tr:last-child td {
      border-bottom: none;
    }

    .bk-row-clickable:hover td {
      background: var(--bk-hover);
    }

    .bk-row-selected td {
      background: var(--bk-accent-soft);
    }

    .bk-row-selected td:first-child {
      box-shadow: inset 3px 0 0 var(--bk-accent);
    }

    .bk-cell-primary {
      font-weight: 600;
      color: var(--bk-text);
      font-size: 0.82rem;
    }

    .bk-cell-sub {
      font-size: 0.71rem;
      color: var(--bk-muted);
      margin-top: 2px;
    }

    .bk-money-main {
      font-weight: 700;
      color: var(--bk-text);
      font-size: 0.84rem;
      font-variant-numeric: tabular-nums;
    }

    .bk-money-sub {
      font-size: 0.7rem;
      color: var(--bk-muted);
      font-variant-numeric: tabular-nums;
      margin-top: 2px;
    }

    .bk-id-badge {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-weight: 700;
      font-size: 0.78rem;
      color: var(--bk-accent);
    }

    .bk-source-tag {
      display: inline-flex;
      align-items: center;
      padding: 1px 7px;
      border-radius: 6px;
      font-size: 0.65rem;
      font-weight: 600;
      background: var(--bk-subtle);
      border: 1px solid var(--bk-border-strong);
      color: var(--bk-muted);
    }

    .bk-source-ota {
      background: var(--bk-accent-soft);
      border-color: var(--bk-accent-border);
      color: var(--bk-accent);
    }

    /* Restrained Status Capsules (Dot + Neutral / Indigo / Subtle Rose) */
    .bk-status-capsule {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 0.7rem;
      font-weight: 600;
      white-space: nowrap;
      background: var(--bk-subtle);
      border: 1px solid var(--bk-border-strong);
      color: var(--bk-secondary);
    }

    .bk-status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--bk-muted);
      flex-shrink: 0;
    }

    .bk-st-checkedin {
      background: var(--bk-accent-soft);
      border-color: var(--bk-accent-border);
      color: var(--bk-accent);
    }
    .bk-st-checkedin .bk-status-dot {
      background: var(--bk-accent);
    }

    .bk-st-confirmed {
      background: var(--bk-subtle);
      border-color: var(--bk-border-strong);
      color: var(--bk-text);
    }
    .bk-st-confirmed .bk-status-dot {
      background: var(--bk-accent);
      opacity: 0.7;
    }

    .bk-st-checkedout {
      background: var(--bk-subtle);
      border-color: var(--bk-border);
      color: var(--bk-muted);
    }
    .bk-st-checkedout .bk-status-dot {
      background: var(--bk-muted);
    }

    .bk-st-cancelled {
      background: var(--bk-danger-soft);
      border-color: var(--bk-danger-border);
      color: var(--bk-danger);
    }
    .bk-st-cancelled .bk-status-dot {
      background: var(--bk-danger);
    }

    /* Unified Inline Row Action Buttons (Indigo Primary / Neutral Outline / Ghost Danger) */
    .bk-act-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      height: 30px;
      padding: 0 11px;
      border-radius: 8px;
      font-size: 0.73rem;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.15s ease;
      border: 1px solid transparent;
    }

    .bk-act-btn i {
      font-size: 0.7rem;
    }

    .bk-act-primary {
      background: var(--bk-accent);
      border-color: var(--bk-accent);
      color: #ffffff;
    }
    .bk-act-primary:hover {
      background: var(--bk-accent-hover);
      border-color: var(--bk-accent-hover);
    }

    .bk-act-outline {
      background: transparent;
      border-color: var(--bk-border-strong);
      color: var(--bk-secondary);
    }
    .bk-act-outline:hover {
      border-color: var(--bk-accent);
      color: var(--bk-accent);
      background: var(--bk-accent-soft);
    }

    .bk-act-cancel {
      width: 30px;
      padding: 0;
      background: transparent;
      border-color: var(--bk-border);
      color: var(--bk-muted);
    }
    .bk-act-cancel:hover {
      background: var(--bk-danger-soft);
      border-color: var(--bk-danger-border);
      color: var(--bk-danger);
    }

    .bk-empty-cell {
      text-align: center;
      padding: 36px 16px;
      color: var(--bk-muted);
      font-size: 0.8rem;
    }

    /* ============================================================
       CALM LUXURY BOOKING DETAIL POPUP (Teleported to document.body)
       Restrained Neutral Slate + Single Indigo Brand Accent (#4f46e5)
       ============================================================ */
    .bk-modal-overlay {
      --bkm-surface: #0f172a;
      --bkm-surface-subtle: #111c32;
      --bkm-surface-card: #152038;
      --bkm-border: #1e293b;
      --bkm-border-strong: #334155;
      --bkm-text: #f8fafc;
      --bkm-text-secondary: #cbd5e1;
      --bkm-text-muted: #94a3b8;
      --bkm-accent: #6366f1;
      --bkm-accent-hover: #4f46e5;
      --bkm-accent-soft: rgba(99, 102, 241, 0.14);
      --bkm-accent-border: rgba(129, 140, 248, 0.32);
      --bkm-danger: #f87171;
      --bkm-danger-soft: rgba(239, 68, 68, 0.12);
      --bkm-danger-border: rgba(248, 113, 113, 0.3);
      --bkm-shadow: 0 28px 64px rgba(0, 0, 0, 0.55);

      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      z-index: 99999;
      background: rgba(2, 6, 23, 0.68);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      margin: 0;
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
      animation: bkOverlayFade 0.18s ease both;
    }

    .bk-modal-overlay.light-mode {
      --bkm-surface: #ffffff;
      --bkm-surface-subtle: #f8fafc;
      --bkm-surface-card: #ffffff;
      --bkm-border: #e2e8f0;
      --bkm-border-strong: #cbd5e1;
      --bkm-text: #0f172a;
      --bkm-text-secondary: #334155;
      --bkm-text-muted: #64748b;
      --bkm-accent: #4f46e5;
      --bkm-accent-hover: #4338ca;
      --bkm-accent-soft: #eef2ff;
      --bkm-accent-border: #c7d2fe;
      --bkm-danger: #dc2626;
      --bkm-danger-soft: #fef2f2;
      --bkm-danger-border: #fecaca;
      --bkm-shadow: 0 24px 60px rgba(15, 23, 42, 0.18);

      background: rgba(15, 23, 42, 0.44);
    }

    @keyframes bkOverlayFade {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .bk-modal-dialog {
      width: min(920px, 94vw);
      max-width: 920px;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      border-radius: 18px;
      background: var(--bkm-surface);
      border: 1px solid var(--bkm-border-strong);
      box-shadow: var(--bkm-shadow);
      color: var(--bkm-text);
      overflow: hidden;
      animation: bkDialogPop 0.2s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    @keyframes bkDialogPop {
      from {
        opacity: 0;
        transform: scale(0.97) translateY(8px);
      }
      to {
        opacity: 1;
        transform: scale(1) translateY(0);
      }
    }

    /* Header */
    .bk-m-header {
      padding: 18px 24px;
      background: var(--bkm-surface);
      border-bottom: 1px solid var(--bkm-border);
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      flex-shrink: 0;
    }

    .bk-m-title-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }

    .bk-m-title {
      font-size: 1.08rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--bkm-text);
      margin: 0;
    }

    .bk-m-id-tag {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.78rem;
      font-weight: 700;
      padding: 2px 9px;
      border-radius: 7px;
      background: var(--bkm-accent-soft);
      border: 1px solid var(--bkm-accent-border);
      color: var(--bkm-accent);
    }

    .bk-m-status-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.72rem;
      font-weight: 600;
      padding: 3px 10px;
      border-radius: 999px;
      background: var(--bkm-surface-subtle);
      border: 1px solid var(--bkm-border-strong);
      color: var(--bkm-text-secondary);
    }

    .bk-m-status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--bkm-text-muted);
    }

    .bk-m-status-pill.st-active {
      background: var(--bkm-accent-soft);
      border-color: var(--bkm-accent-border);
      color: var(--bkm-accent);
    }
    .bk-m-status-pill.st-active .bk-m-status-dot {
      background: var(--bkm-accent);
    }

    .bk-m-status-pill.st-cancelled {
      background: var(--bkm-danger-soft);
      border-color: var(--bkm-danger-border);
      color: var(--bkm-danger);
    }
    .bk-m-status-pill.st-cancelled .bk-m-status-dot {
      background: var(--bkm-danger);
    }

    .bk-m-channel-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 0.72rem;
      font-weight: 500;
      padding: 3px 9px;
      border-radius: 999px;
      background: var(--bkm-surface-subtle);
      border: 1px solid var(--bkm-border);
      color: var(--bkm-text-muted);
    }

    .bk-m-meta {
      margin-top: 6px;
      font-size: 0.76rem;
      color: var(--bkm-text-muted);
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }

    .bk-m-meta strong {
      color: var(--bkm-text-secondary);
      font-weight: 600;
    }

    .bk-m-close {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      border: 1px solid var(--bkm-border);
      background: transparent;
      color: var(--bkm-text-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.88rem;
      cursor: pointer;
      flex-shrink: 0;
      transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
    }

    .bk-m-close:hover {
      background: var(--bkm-surface-subtle);
      border-color: var(--bkm-border-strong);
      color: var(--bkm-text);
    }

    /* Body */
    .bk-m-body {
      padding: 20px 24px;
      background: var(--bkm-surface-subtle);
      overflow-y: auto;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    /* Summary Strip */
    .bk-m-summary {
      padding: 16px 20px;
      border-radius: 14px;
      background: var(--bkm-surface-card);
      border: 1px solid var(--bkm-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
    }

    .bk-m-room-pill {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 8px 13px;
      border-radius: 10px;
      background: var(--bkm-accent-soft);
      border: 1px solid var(--bkm-accent-border);
      color: var(--bkm-accent);
      font-size: 0.86rem;
      font-weight: 700;
      flex-shrink: 0;
    }

    .bk-m-guest-head {
      font-size: 0.94rem;
      font-weight: 700;
      color: var(--bkm-text);
      line-height: 1.3;
    }

    .bk-m-room-sub {
      font-size: 0.76rem;
      color: var(--bkm-text-muted);
      margin-top: 2px;
    }

    .bk-m-money-strip {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 20px;
    }

    .bk-m-money-item {
      text-align: right;
    }

    .bk-m-money-item + .bk-m-money-item {
      padding-left: 20px;
      border-left: 1px solid var(--bkm-border);
    }

    .bk-m-money-lbl {
      font-size: 0.68rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--bkm-text-muted);
    }

    .bk-m-money-val {
      font-size: 1.02rem;
      font-weight: 700;
      color: var(--bkm-text);
      font-variant-numeric: tabular-nums;
      margin-top: 2px;
    }

    .bk-m-money-val.val-muted {
      color: var(--bkm-text-secondary);
      font-weight: 600;
    }

    .bk-m-money-val.val-accent {
      color: var(--bkm-accent);
    }

    /* Section Cards */
    .bk-m-card {
      padding: 18px 20px;
      border-radius: 14px;
      background: var(--bkm-surface-card);
      border: 1px solid var(--bkm-border);
      height: 100%;
    }

    .bk-m-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 14px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--bkm-border);
    }

    .bk-m-card-title {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: var(--bkm-text-secondary);
    }

    .bk-m-card-title i {
      color: var(--bkm-accent);
      font-size: 0.8rem;
    }

    .bk-m-kv {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 0;
      border-bottom: 1px solid var(--bkm-border);
      font-size: 0.82rem;
    }

    .bk-m-kv:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }

    .bk-m-k {
      color: var(--bkm-text-muted);
      font-weight: 500;
      flex-shrink: 0;
    }

    .bk-m-v {
      color: var(--bkm-text);
      font-weight: 600;
      text-align: right;
      word-break: break-word;
    }

    .bk-m-v.v-mono {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.79rem;
    }

    .bk-m-v.v-accent {
      color: var(--bkm-accent);
    }

    .bk-m-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 0.7rem;
      font-weight: 600;
      background: var(--bkm-surface-subtle);
      border: 1px solid var(--bkm-border-strong);
      color: var(--bkm-text-secondary);
    }

    .bk-m-chip.chip-accent {
      background: var(--bkm-accent-soft);
      border-color: var(--bkm-accent-border);
      color: var(--bkm-accent);
    }

    /* Check-in / Check-out Timeline */
    .bk-m-stay-grid {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 12px;
      background: var(--bkm-surface-subtle);
      border: 1px solid var(--bkm-border);
      margin-bottom: 12px;
    }

    .bk-m-stay-lbl {
      font-size: 0.68rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--bkm-text-muted);
    }

    .bk-m-stay-date {
      font-size: 0.92rem;
      font-weight: 700;
      color: var(--bkm-text);
      margin-top: 2px;
    }

    .bk-m-stay-time {
      font-size: 0.74rem;
      color: var(--bkm-text-muted);
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      margin-top: 2px;
    }

    .bk-m-stay-mid {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--bkm-accent-soft);
      color: var(--bkm-accent);
      font-size: 0.72rem;
      font-weight: 700;
      white-space: nowrap;
    }

    /* Inline Check-out Adjust Box */
    .bk-m-adjust-box {
      margin-top: 12px;
      padding: 12px;
      border-radius: 10px;
      background: var(--bkm-surface-subtle);
      border: 1px solid var(--bkm-border);
    }

    .bk-m-adjust-lbl {
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--bkm-text-secondary);
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .bk-m-adjust-lbl i {
      color: var(--bkm-accent);
    }

    .bk-m-input {
      height: 34px;
      padding: 0 10px;
      border-radius: 8px;
      border: 1px solid var(--bkm-border-strong);
      background: var(--bkm-surface-card);
      color: var(--bkm-text);
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.76rem;
      outline: none;
      transition: border-color 0.15s ease;
    }

    .bk-m-input:focus {
      border-color: var(--bkm-accent);
      box-shadow: 0 0 0 3px var(--bkm-accent-soft);
    }

    .bk-m-note-box {
      margin-top: 12px;
      padding: 10px 12px;
      border-radius: 10px;
      background: var(--bkm-surface-subtle);
      border: 1px solid var(--bkm-border);
      font-size: 0.78rem;
      color: var(--bkm-text-secondary);
      line-height: 1.5;
    }

    .bk-m-note-lbl {
      font-size: 0.7rem;
      font-weight: 600;
      color: var(--bkm-text-muted);
      margin-bottom: 3px;
    }

    /* Financial Ledger Total Row */
    .bk-m-ledger-total {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 10px;
      margin-top: 4px;
      border-top: 1px solid var(--bkm-border-strong);
      font-size: 0.88rem;
      font-weight: 700;
      color: var(--bkm-text);
    }

    /* Footer & Buttons */
    .bk-m-footer {
      padding: 14px 24px;
      background: var(--bkm-surface);
      border-top: 1px solid var(--bkm-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      flex-shrink: 0;
    }

    .bk-m-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 36px;
      padding: 0 15px;
      border-radius: 9px;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.15s ease;
      white-space: nowrap;
    }

    .bk-m-btn-sm {
      height: 34px;
      padding: 0 12px;
      font-size: 0.76rem;
    }

    .bk-m-btn-primary {
      background: var(--bkm-accent);
      border-color: var(--bkm-accent);
      color: #ffffff;
    }
    .bk-m-btn-primary:hover:not(:disabled) {
      background: var(--bkm-accent-hover);
      border-color: var(--bkm-accent-hover);
    }
    .bk-m-btn-primary:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    .bk-m-btn-outline {
      background: transparent;
      border-color: var(--bkm-border-strong);
      color: var(--bkm-text-secondary);
    }
    .bk-m-btn-outline:hover {
      border-color: var(--bkm-accent);
      color: var(--bkm-accent);
      background: var(--bkm-accent-soft);
    }

    .bk-m-btn-ghost {
      background: transparent;
      border-color: var(--bkm-border);
      color: var(--bkm-text-muted);
    }
    .bk-m-btn-ghost:hover {
      background: var(--bkm-surface-subtle);
      color: var(--bkm-text);
    }

    .bk-m-btn-danger {
      background: transparent;
      border-color: var(--bkm-danger-border);
      color: var(--bkm-danger);
    }
    .bk-m-btn-danger:hover {
      background: var(--bkm-danger-soft);
    }

    @media (max-width: 767.98px) {
      .bk-m-header,
      .bk-m-body,
      .bk-m-footer {
        padding-left: 16px;
        padding-right: 16px;
      }
      .bk-m-money-item {
        text-align: left;
      }
      .bk-m-money-item + .bk-m-money-item {
        padding-left: 14px;
      }
    }

    .bk-code-pill {
      display: inline-flex;
      align-items: center;
      padding: 3px 9px;
      border-radius: 999px;
      background: #1e293b;
      border: 1px solid #475569;
      color: #e2e8f0;
      font-size: 0.7rem;
      font-weight: 700;
    }
    :host-context(.light-mode) .bk-code-pill,
    :host-context(body.theme-light) .bk-code-pill {
      background: #f1f5f9;
      border-color: #cbd5e1;
      color: #1e293b;
    }

    /* Compact 3-Column Hub Navigation Grid (sleek, balanced proportion) */
    .bk-hub-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
      margin-top: 4px;
    }
    @media (max-width: 1024px) {
      .bk-hub-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 640px) {
      .bk-hub-grid {
        grid-template-columns: 1fr;
      }
    }
    .bk-hub-card {
      background: var(--bk-card);
      border: 1px solid var(--bk-border);
      border-radius: 13px;
      padding: 16px 18px;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 12px;
      transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
      text-align: left;
    }
    .bk-hub-card:hover {
      transform: translateY(-2px);
      border-color: var(--bk-accent);
      box-shadow: 0 8px 20px rgba(15, 23, 42, 0.14);
    }
    .bk-hub-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 10px;
    }
    .bk-hub-ico {
      width: 36px;
      height: 36px;
      border-radius: 9px;
      background: var(--bk-accent-soft);
      border: 1px solid var(--bk-accent-border);
      color: var(--bk-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.92rem;
      flex-shrink: 0;
    }
    .bk-hub-count-badge {
      padding: 3px 9px;
      border-radius: 999px;
      background: var(--bk-subtle);
      border: 1px solid var(--bk-border-strong);
      color: var(--bk-text);
      font-size: 0.72rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .bk-hub-title {
      font-size: 0.94rem;
      font-weight: 700;
      color: var(--bk-text);
      letter-spacing: -0.015em;
      margin: 0 0 4px;
    }
    .bk-hub-desc {
      font-size: 0.76rem;
      color: var(--bk-muted);
      line-height: 1.45;
      margin: 0;
    }
    .bk-hub-stats {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 10px;
    }
    .bk-hub-stat-chip {
      padding: 2px 8px;
      border-radius: 6px;
      background: var(--bk-subtle);
      border: 1px solid var(--bk-border);
      font-size: 0.7rem;
      color: var(--bk-secondary);
    }
    .bk-hub-stat-chip strong {
      color: var(--bk-text);
    }
    .bk-hub-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 10px;
      border-top: 1px solid var(--bk-border);
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--bk-accent);
    }
    .bk-hub-card:hover .bk-hub-arrow {
      transform: translateX(4px);
    }
    .bk-hub-arrow {
      transition: transform 0.16s ease;
    }

    /* Sub-page Back Header Bar */
    .bk-subpage-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 16px;
      padding: 12px 16px;
      border-radius: 13px;
      background: var(--bk-card);
      border: 1px solid var(--bk-border);
    }
    .bk-back-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 7px 14px;
      border-radius: 9px;
      border: 1px solid var(--bk-border-strong);
      background: var(--bk-subtle);
      color: var(--bk-text);
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .bk-back-btn:hover {
      border-color: var(--bk-accent);
      color: var(--bk-accent);
      background: var(--bk-accent-soft);
    }
    .bk-subpage-crumb {
      font-size: 0.78rem;
      color: var(--bk-muted);
    }
    .bk-subpage-crumb strong {
      color: var(--bk-text);
    }
    .bk-file-tag {
      display: inline-block;
      margin-top: 3px;
      font-size: 0.7rem;
      color: var(--bk-muted);
      font-family: monospace;
      max-width: 240px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `],
  template: `
    <!-- ============================================================
         HUB CHÍNH: 4 KPI TỔNG QUAN + 2 Ô CHỨC NĂNG RIÊNG BIỆT
         ============================================================ -->
    <ng-container *ngIf="activeSection() === 'HUB'">
      <div class="row g-3 mb-4">
        <div class="col-12 col-sm-6 col-xl-3">
          <div class="bk-kpi-card">
            <div>
              <div class="bk-kpi-head">
                <span class="bk-kpi-lbl">Tổng số đơn đặt phòng</span>
                <span class="bk-kpi-ico"><i class="fas fa-calendar-check"></i></span>
              </div>
              <div class="bk-kpi-val">{{ bookings.length }} đơn</div>
            </div>
            <div class="bk-kpi-foot">
              Đang ở: <strong>{{ countByStatus('CHECKED_IN') }}</strong> · Chờ nhận: <strong>{{ countByStatus('CONFIRMED') }}</strong>
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div class="bk-kpi-card">
            <div>
              <div class="bk-kpi-head">
                <span class="bk-kpi-lbl">Đơn từ Sàn OTA</span>
                <span class="bk-kpi-ico"><i class="fas fa-globe"></i></span>
              </div>
              <div class="bk-kpi-val">{{ countOnlineBookings() }} đơn</div>
            </div>
            <div class="bk-kpi-foot">
              Tự động gán phòng trống trên sàn
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div class="bk-kpi-card">
            <div>
              <div class="bk-kpi-head">
                <span class="bk-kpi-lbl">Biên lai đã lưu kho</span>
                <span class="bk-kpi-ico"><i class="fas fa-file-invoice-dollar"></i></span>
              </div>
              <div class="bk-kpi-val">{{ invoices.length }} biên lai</div>
            </div>
            <div class="bk-kpi-foot">
              Đã trả phòng: <strong>{{ countByStatus('CHECKED_OUT') }}</strong> · Lưu tại <strong>Finder/invoices</strong>
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div class="bk-kpi-card">
            <div>
              <div class="bk-kpi-head">
                <span class="bk-kpi-lbl">Doanh thu đơn phòng</span>
                <span class="bk-kpi-ico"><i class="fas fa-receipt"></i></span>
              </div>
              <div class="bk-kpi-val">{{ totalIncomeMonthly() | number }}đ</div>
            </div>
            <div class="bk-kpi-foot">
              Đã hủy: <strong>{{ countByStatus('CANCELLED') }}</strong> đơn
            </div>
          </div>
        </div>
      </div>

      <!-- 2 MỤC RIÊNG BIỆT TRÊN LƯỚI 3 CỘT GỌN GÀNG -->
      <div class="bk-hub-grid">
        <!-- Mục 1: Danh Sách Đơn Đặt Phòng -->
        <div class="bk-hub-card" (click)="openSection('BOOKINGS')">
          <div>
            <div class="bk-hub-card-top">
              <span class="bk-hub-ico"><i class="fas fa-calendar-check"></i></span>
              <span class="bk-hub-count-badge">{{ bookings.length }} đơn</span>
            </div>
            <h5 class="bk-hub-title">Danh Sách Đơn Đặt Phòng</h5>
            <p class="bk-hub-desc">
              Quản lý đơn OTA &amp; đặt tại quầy, nhận phòng, tính tiền trả phòng và lọc theo ngày/tháng.
            </p>
          </div>
          <div>
            <div class="bk-hub-stats">
              <span class="bk-hub-stat-chip">Chờ nhận: <strong>{{ countByStatus('CONFIRMED') }}</strong></span>
              <span class="bk-hub-stat-chip">Đang ở: <strong>{{ countByStatus('CHECKED_IN') }}</strong></span>
              <span class="bk-hub-stat-chip">Đã trả: <strong>{{ countByStatus('CHECKED_OUT') }}</strong></span>
            </div>
            <div class="bk-hub-foot">
              <span>Mở danh sách đơn</span>
              <i class="fas fa-arrow-right bk-hub-arrow"></i>
            </div>
          </div>
        </div>

        <!-- Mục 2: Kho Biên Lai & Hóa Đơn Đã Xuất -->
        <div class="bk-hub-card" (click)="openSection('INVOICES')">
          <div>
            <div class="bk-hub-card-top">
              <span class="bk-hub-ico"><i class="fas fa-file-invoice"></i></span>
              <span class="bk-hub-count-badge">{{ invoices.length }} biên lai</span>
            </div>
            <h5 class="bk-hub-title">Kho Biên Lai &amp; Hóa Đơn</h5>
            <p class="bk-hub-desc">
              Tra cứu biên lai lưu kho theo ngày và tải tệp biên lai về máy để in ngay không cần mở chi tiết.
            </p>
          </div>
          <div>
            <div class="bk-hub-stats">
              <span class="bk-hub-stat-chip">Tổng thu: <strong>{{ totalIncomeMonthly() | number }}đ</strong></span>
              <span class="bk-hub-stat-chip">Finder/invoices</span>
            </div>
            <div class="bk-hub-foot">
              <span>Mở kho biên lai</span>
              <i class="fas fa-arrow-right bk-hub-arrow"></i>
            </div>
          </div>
        </div>
      </div>
    </ng-container>

    <!-- ============================================================
         TRANG CON 1: DANH SÁCH ĐƠN ĐẶT PHÒNG
         ============================================================ -->
    <ng-container *ngIf="activeSection() === 'BOOKINGS'">
      <div class="bk-subpage-bar">
        <button type="button" class="bk-back-btn" (click)="openSection('HUB')">
          <i class="fas fa-arrow-left"></i>
          <span>Quay lại</span>
        </button>
        <div class="bk-subpage-crumb">
          Đơn Đặt Phòng &amp; Biên Lai <i class="fas fa-chevron-right mx-1" style="font-size: 0.65rem;"></i> <strong>Danh Sách Đơn Đặt Phòng</strong>
        </div>
      </div>

      <div class="modern-card border border-secondary border-opacity-25 shadow-lg rounded-4 p-4 mb-4">
      <div class="bk-section-head">
        <div>
          <h5 class="card-title-text mb-0">Danh Sách Đơn Đặt Phòng</h5>
          <div class="text-secondary micro-text mt-1">
            Click vào từng dòng đơn đặt phòng để xem chi tiết khách lưu trú, lịch nhận/trả phòng và công nợ.
          </div>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-2">
          <div class="bk-search-wrap">
            <i class="fas fa-search bk-search-ico"></i>
            <input
              type="text"
              class="bk-search-input"
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event); bookingPageIndex.set(0)"
              placeholder="Tìm mã đơn, tên khách, SĐT, phòng..." />
          </div>

          <button *ngIf="hasPermission('BOOKING_CREATE')" type="button" class="bk-btn-new" (click)="onNavigateToRooms.emit()">
            <i class="fas fa-plus"></i>
            <span>Đặt phòng mới</span>
          </button>
        </div>
      </div>

      <!-- Status Filter Chips -->
      <div class="bk-filter-bar">
        <button type="button" class="bk-filter-chip" [class.active]="statusFilter() === 'ALL'" (click)="statusFilter.set('ALL'); bookingPageIndex.set(0)">
          <span>Tất cả</span>
          <span class="bk-chip-count">{{ bookings.length }}</span>
        </button>
        <button type="button" class="bk-filter-chip" [class.active]="statusFilter() === 'CONFIRMED'" (click)="statusFilter.set('CONFIRMED'); bookingPageIndex.set(0)">
          <span>Chờ nhận phòng</span>
          <span class="bk-chip-count">{{ countByStatus('CONFIRMED') }}</span>
        </button>
        <button type="button" class="bk-filter-chip" [class.active]="statusFilter() === 'CHECKED_IN'" (click)="statusFilter.set('CHECKED_IN'); bookingPageIndex.set(0)">
          <span>Đang lưu trú</span>
          <span class="bk-chip-count">{{ countByStatus('CHECKED_IN') }}</span>
        </button>
        <button type="button" class="bk-filter-chip" [class.active]="statusFilter() === 'CHECKED_OUT'" (click)="statusFilter.set('CHECKED_OUT'); bookingPageIndex.set(0)">
          <span>Đã trả phòng</span>
          <span class="bk-chip-count">{{ countByStatus('CHECKED_OUT') }}</span>
        </button>
        <button type="button" class="bk-filter-chip" [class.active]="statusFilter() === 'CANCELLED'" (click)="statusFilter.set('CANCELLED'); bookingPageIndex.set(0)">
          <span>Đã hủy</span>
          <span class="bk-chip-count">{{ countByStatus('CANCELLED') }}</span>
        </button>
      </div>

      <!-- Date & Month Range Filter Bar -->
      <div class="bk-time-bar">
        <div class="d-flex flex-wrap align-items-center gap-2">
          <span class="bk-time-lbl"><i class="fas fa-calendar-days me-1"></i>Lọc thời gian:</span>
          <div class="bk-time-seg">
            <button type="button" class="bk-time-seg-btn" [class.active]="timeFilterMode() === 'ALL'" (click)="setTimeFilterMode('ALL')">Tất cả</button>
            <button type="button" class="bk-time-seg-btn" [class.active]="timeFilterMode() === 'DATE_RANGE'" (click)="setTimeFilterMode('DATE_RANGE')">Theo ngày</button>
            <button type="button" class="bk-time-seg-btn" [class.active]="timeFilterMode() === 'MONTH_RANGE'" (click)="setTimeFilterMode('MONTH_RANGE')">Theo tháng</button>
          </div>

          <ng-container *ngIf="timeFilterMode() === 'DATE_RANGE'">
            <input type="date" class="bk-time-input" [ngModel]="dateFrom()" (ngModelChange)="onDateFromChange($event)" title="Từ ngày">
            <span class="bk-time-arrow">→</span>
            <input type="date" class="bk-time-input" [ngModel]="dateTo()" (ngModelChange)="onDateToChange($event)" title="Đến ngày">
            <button type="button" class="bk-time-chip" (click)="applyDatePreset('TODAY')">Hôm nay</button>
            <button type="button" class="bk-time-chip" (click)="applyDatePreset('LAST_7_DAYS')">7 ngày</button>
            <button type="button" class="bk-time-chip" (click)="applyDatePreset('LAST_30_DAYS')">30 ngày</button>
          </ng-container>

          <ng-container *ngIf="timeFilterMode() === 'MONTH_RANGE'">
            <input type="month" class="bk-time-input" [ngModel]="monthFrom()" (ngModelChange)="onMonthFromChange($event)" title="Từ tháng">
            <span class="bk-time-arrow">→</span>
            <input type="month" class="bk-time-input" [ngModel]="monthTo()" (ngModelChange)="onMonthToChange($event)" title="Đến tháng">
            <button type="button" class="bk-time-chip" (click)="applyMonthPreset('THIS_MONTH')">Tháng này</button>
            <button type="button" class="bk-time-chip" (click)="applyMonthPreset('LAST_3_MONTHS')">3 tháng</button>
            <button type="button" class="bk-time-chip" (click)="applyMonthPreset('THIS_YEAR')">Cả năm nay</button>
          </ng-container>

          <button *ngIf="timeFilterMode() !== 'ALL'" type="button" class="bk-time-chip" (click)="setTimeFilterMode('ALL')">
            <i class="fas fa-xmark me-1"></i>Bỏ lọc ngày
          </button>
        </div>
      </div>

      <div class="table-responsive">
        <table class="table table-modern align-middle">
          <thead>
            <tr>
              <th>Mã Đơn</th>
              <th>Phòng</th>
              <th>Khách Đặt</th>
              <th>Nhận — Trả Phòng</th>
              <th>Tổng Tiền</th>
              <th>Trạng Thái</th>
              <th class="text-end">Thao Tác</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngIf="filteredBookings().length === 0">
              <td colspan="7" class="text-center py-5 text-secondary micro-text">
                Không tìm thấy đơn đặt phòng nào khớp với bộ lọc hiện tại.
              </td>
            </tr>

            <tr *ngFor="let b of paginatedBookings()"
                class="bk-row-clickable"
                [class.bk-row-selected]="selectedBookingForPopup()?.id === b.id"
                (click)="openBookingDetailPopup(b)">

              <!-- 1. Mã Đơn & Nguồn -->
              <td>
                <div class="d-flex align-items-center gap-1.5">
                  <span class="bk-id-badge">#BK-{{ b.id }}</span>
                  <span class="bk-source-tag" [class.bk-source-ota]="isOnlineBooking(b)">
                    {{ isOnlineBooking(b) ? 'OTA' : 'Quầy' }}
                  </span>
                </div>
                <div class="bk-cell-sub font-monospace">{{ formatCreatedAt(b) }}</div>
              </td>

              <!-- 2. Phòng -->
              <td>
                <div class="bk-cell-primary">
                  {{ b.roomNumber ? ('P.' + b.roomNumber) : getRoomNumber(b.roomId) }}
                </div>
                <div class="bk-cell-sub">{{ getRoomMeta(b.roomId) || 'Tiêu chuẩn' }}</div>
              </td>

              <!-- 3. Khách Đặt -->
              <td>
                <div class="bk-cell-primary">{{ b.customerName || getCustomerName(b.customerId) }}</div>
                <div class="bk-cell-sub font-monospace">{{ getCustomerPhone(b) }}</div>
              </td>

              <!-- 4. Nhận — Trả Phòng -->
              <td>
                <div class="bk-cell-primary" style="font-size: 0.79rem;">
                  {{ b.checkInDate | date:'dd/MM' }} <span style="font-weight: 400; opacity: 0.72;">({{ b.checkInTime || '14:00' }})</span>
                  <span class="mx-1" style="opacity: 0.5;">→</span>
                  {{ (b.checkOutDate | date:'dd/MM') || 'Dài hạn' }} <span style="font-weight: 400; opacity: 0.72;">({{ b.checkOutTime || '12:00' }})</span>
                </div>
                <div class="bk-cell-sub">{{ b.nightsCount || 1 }} đêm lưu trú</div>
              </td>

              <!-- 5. Tổng Tiền & Cọc -->
              <td>
                <div class="bk-money-main">{{ (b.totalAmount || 0) | number }}đ</div>
                <div class="bk-money-sub">Cọc: {{ (b.depositPaid ?? b.deposit ?? 0) | number }}đ</div>
              </td>

              <!-- 6. Trạng Thái -->
              <td>
                <span class="bk-status-capsule" [ngClass]="getStatusCapsuleClass(b.status)">
                  <span class="bk-status-dot"></span>
                  <span>{{ getStatusCleanLabel(b.status) }}</span>
                </span>
              </td>

              <!-- 7. Thao Tác Nhanh -->
              <td class="text-end text-nowrap" (click)="$event.stopPropagation()">
                <div class="d-inline-flex align-items-center justify-content-end gap-1.5" *ngIf="b.status !== 'CANCELLED'">
                  <button *ngIf="b.status === 'CONFIRMED' || b.status === 'BOOKED' || b.status === 'PENDING'"
                          type="button"
                          class="bk-act-btn bk-act-primary"
                          (click)="onCheckInBooking.emit(b)">
                    <i class="fas fa-key"></i>
                    <span>Nhận phòng</span>
                  </button>

                  <button *ngIf="hasPermission('BOOKING_CHECKOUT') && b.status === 'CHECKED_IN'"
                          type="button"
                          class="bk-act-btn bk-act-primary"
                          (click)="onOpenBilling.emit(b)">
                    <i class="fas fa-receipt"></i>
                    <span>Tính tiền</span>
                  </button>

                  <button *ngIf="b.status === 'CHECKED_OUT' || b.status === 'PAID'"
                          type="button"
                          class="bk-act-btn bk-act-outline"
                          [disabled]="printingInvoiceId() === ('BK-' + b.id)"
                          (click)="printInvoiceForBookingDirectly(b)"
                          title="Tải tệp biên lai đã lưu trong kho Finder về máy">
                    <i class="fas" [ngClass]="printingInvoiceId() === ('BK-' + b.id) ? 'fa-spinner fa-spin' : 'fa-download'"></i>
                    <span>In biên lai</span>
                  </button>

                  <button *ngIf="b.status === 'CONFIRMED' || b.status === 'BOOKED' || b.status === 'PENDING'"
                          type="button"
                          class="bk-act-btn bk-act-cancel"
                          (click)="onCancelBooking.emit(b)"
                          title="Hủy đơn đặt phòng">
                    <i class="fas fa-xmark"></i>
                  </button>
                </div>
                <span *ngIf="b.status === 'CANCELLED'" style="color: var(--bk-muted); font-size: 0.78rem;">—</span>
              </td>
            </tr>
          </tbody>
        </table>

        <app-table-pagination
          [totalItems]="filteredBookings().length"
          [pageIndex]="bookingPageIndex()"
          [pageSize]="bookingPageSize()"
          itemLabel="đơn đặt phòng"
          (pageIndexChange)="bookingPageIndex.set($event)"
          (pageSizeChange)="bookingPageSize.set($event)">
        </app-table-pagination>
      </div>
      </div>
    </ng-container>

    <!-- ============================================================
         CALM LUXURY POPUP MODAL CHI TIẾT ĐƠN ĐẶT PHÒNG (KHI CLICK VÀO ROW)
         Teleported to document.body so it covers 100% of Sidebar, Top Header & Screen
         ============================================================ -->
    <div #bookingDetailModalOverlay class="bk-modal-overlay" *ngIf="selectedBookingForPopup() as sb" (click)="closeBookingDetailPopup()">
      <div class="bk-modal-dialog" (click)="$event.stopPropagation()">

        <!-- Minimalist Header -->
        <div class="bk-m-header">
          <div class="min-w-0">
            <div class="bk-m-title-row">
              <h5 class="bk-m-title">Chi tiết đơn đặt phòng</h5>
              <span class="bk-m-id-tag">#BK-{{ sb.id }}</span>
              <span class="bk-m-status-pill"
                    [class.st-active]="sb.status === 'CHECKED_IN' || sb.status === 'CONFIRMED' || sb.status === 'BOOKED'"
                    [class.st-cancelled]="sb.status === 'CANCELLED'">
                <span class="bk-m-status-dot"></span>
                <span>{{ getStatusCleanLabel(sb.status) }}</span>
              </span>
              <span class="bk-m-channel-pill">
                <i class="fas" [ngClass]="isOnlineBooking(sb) ? 'fa-globe' : 'fa-concierge-bell'"></i>
                <span>{{ isOnlineBooking(sb) ? 'Sàn OTA' : 'Tại quầy' }}</span>
              </span>
            </div>
            <div class="bk-m-meta">
              <span>Đặt lúc <strong class="font-monospace">{{ formatCreatedAtFull(sb) }}</strong></span>
              <span *ngIf="sb.createdByUser">· Tạo bởi <strong>&#64;{{ sb.createdByUser }}</strong></span>
            </div>
          </div>

          <button type="button" class="bk-m-close" (click)="closeBookingDetailPopup()" title="Đóng">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <!-- Scrollable Body -->
        <div class="bk-m-body">

          <!-- Calm Summary Strip -->
          <div class="bk-m-summary">
            <div class="d-flex align-items-center gap-3 min-w-0">
              <div class="bk-m-room-pill">
                <i class="fas fa-door-open"></i>
                <span>{{ sb.roomNumber ? ('Phòng ' + sb.roomNumber) : getRoomNumber(sb.roomId) }}</span>
              </div>
              <div class="min-w-0">
                <div class="bk-m-guest-head text-truncate">
                  {{ sb.customerName || getCustomerName(sb.customerId) }}
                </div>
                <div class="bk-m-room-sub">
                  {{ getRoomMeta(sb.roomId) || 'Phòng lưu trú tiêu chuẩn' }} · {{ sb.bookingType === 'MONTHLY' ? 'Hợp đồng thuê tháng' : ((sb.nightsCount || 1) + ' đêm lưu trú') }}
                </div>
              </div>
            </div>

            <div class="bk-m-money-strip">
              <div class="bk-m-money-item">
                <div class="bk-m-money-lbl">Tổng tiền</div>
                <div class="bk-m-money-val">{{ (sb.totalAmount || 0) | number }}đ</div>
              </div>
              <div class="bk-m-money-item">
                <div class="bk-m-money-lbl">Đã cọc</div>
                <div class="bk-m-money-val val-muted">{{ (sb.depositPaid ?? sb.deposit ?? 0) | number }}đ</div>
              </div>
              <div class="bk-m-money-item">
                <div class="bk-m-money-lbl">Còn phải thu</div>
                <div class="bk-m-money-val" [class.val-accent]="getRemainingBalance(sb) > 0" [class.val-muted]="getRemainingBalance(sb) === 0">
                  {{ getRemainingBalance(sb) | number }}đ
                </div>
              </div>
            </div>
          </div>

          <!-- 2-Column Main Info -->
          <div class="row g-3">
            <!-- Left: Guest Information -->
            <div class="col-12 col-lg-6">
              <div class="bk-m-card">
                <div class="bk-m-card-head">
                  <span class="bk-m-card-title">
                    <i class="fas fa-user"></i>
                    <span>Thông tin khách lưu trú</span>
                  </span>
                  <span class="bk-m-chip" [class.chip-accent]="isPoliceReported(sb)">
                    {{ isPoliceReported(sb) ? 'Đã khai báo tạm trú' : 'Chưa khai báo tạm trú' }}
                  </span>
                </div>

                <div class="bk-m-kv">
                  <span class="bk-m-k">Họ và tên</span>
                  <span class="bk-m-v">{{ sb.customerName || getCustomerName(sb.customerId) }}</span>
                </div>
                <div class="bk-m-kv">
                  <span class="bk-m-k">Số điện thoại</span>
                  <span class="bk-m-v v-mono">{{ getCustomerPhone(sb) }}</span>
                </div>
                <div class="bk-m-kv">
                  <span class="bk-m-k">CCCD / Hộ chiếu</span>
                  <span class="bk-m-v v-mono">{{ getCustomerIdentity(sb) || 'Chưa cung cấp' }}</span>
                </div>
                <div class="bk-m-kv">
                  <span class="bk-m-k">Email</span>
                  <span class="bk-m-v">{{ getCustomerEmail(sb) }}</span>
                </div>
                <div class="bk-m-kv">
                  <span class="bk-m-k">Địa chỉ</span>
                  <span class="bk-m-v">{{ getCustomerAddress(sb) }}</span>
                </div>
                <div class="bk-m-kv">
                  <span class="bk-m-k">Hạng khách</span>
                  <span class="bk-m-v">
                    <span class="bk-m-chip chip-accent">{{ getCustomerTier(sb) }}</span>
                  </span>
                </div>
              </div>
            </div>

            <!-- Right: Schedule & Stay Timeline -->
            <div class="col-12 col-lg-6">
              <div class="bk-m-card">
                <div class="bk-m-card-head">
                  <span class="bk-m-card-title">
                    <i class="fas fa-calendar-days"></i>
                    <span>Lịch trình lưu trú</span>
                  </span>
                  <span class="bk-m-chip">{{ sb.bookingType === 'MONTHLY' ? 'Thuê tháng' : 'Theo ngày' }}</span>
                </div>

                <div class="bk-m-stay-grid">
                  <div>
                    <div class="bk-m-stay-lbl">Nhận phòng</div>
                    <div class="bk-m-stay-date">{{ sb.checkInDate | date:'dd/MM/yyyy' }}</div>
                    <div class="bk-m-stay-time">{{ sb.checkInTime || '14:00' }}</div>
                  </div>
                  <div class="bk-m-stay-mid">{{ sb.nightsCount || 1 }} đêm</div>
                  <div class="text-end">
                    <div class="bk-m-stay-lbl">Trả phòng</div>
                    <div class="bk-m-stay-date">{{ (sb.checkOutDate | date:'dd/MM/yyyy') || 'Dài hạn' }}</div>
                    <div class="bk-m-stay-time">{{ sb.checkOutTime || '12:00' }}</div>
                  </div>
                </div>

                <div class="bk-m-kv">
                  <span class="bk-m-k">Kênh đặt phòng</span>
                  <span class="bk-m-v">{{ isOnlineBooking(sb) ? 'Đặt trên Sàn OTA (Tự động)' : 'Lễ tân đặt trực tiếp' }}</span>
                </div>
                <div class="bk-m-kv">
                  <span class="bk-m-k">Phòng vật lý được gán</span>
                  <span class="bk-m-v">{{ sb.roomNumber ? ('Phòng ' + sb.roomNumber) : getRoomNumber(sb.roomId) }} <span *ngIf="getRoomMeta(sb.roomId)" style="font-weight: 500; opacity: 0.72;">· {{ getRoomMeta(sb.roomId) }}</span></span>
                </div>

                <!-- Quick Adjust Check-out Schedule -->
                <div *ngIf="sb.status === 'CHECKED_IN' || sb.status === 'CONFIRMED' || sb.status === 'BOOKED' || sb.status === 'PENDING'"
                     class="bk-m-adjust-box">
                  <div class="bk-m-adjust-lbl">
                    <i class="fas fa-clock"></i>
                    <span>Điều chỉnh hạn Check-out (Gia hạn)</span>
                  </div>
                  <div class="d-flex align-items-center gap-2 flex-wrap">
                    <input
                      type="date"
                      class="bk-m-input"
                      style="max-width: 150px;"
                      [ngModel]="editCheckOutDate()"
                      (ngModelChange)="editCheckOutDate.set($event)" />
                    <input
                      type="time"
                      class="bk-m-input"
                      style="max-width: 112px;"
                      [ngModel]="editCheckOutTime()"
                      (ngModelChange)="editCheckOutTime.set($event)" />
                    <button
                      type="button"
                      class="bk-m-btn bk-m-btn-sm bk-m-btn-outline ms-auto"
                      [disabled]="isSavingSchedule()"
                      (click)="saveBookingCheckOutSchedule(sb)">
                      <i class="fas" [ngClass]="isSavingSchedule() ? 'fa-spinner fa-spin' : 'fa-check'"></i>
                      <span>Lưu hạn</span>
                    </button>
                  </div>
                </div>

                <div *ngIf="sb.notes || sb.cancellationReason" class="bk-m-note-box">
                  <div class="bk-m-note-lbl">Ghi chú / Lịch sử xử lý</div>
                  <div>{{ sb.cancellationReason || sb.notes }}</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Clean Payment Ledger Card -->
          <div class="bk-m-card">
            <div class="bk-m-card-head">
              <span class="bk-m-card-title">
                <i class="fas fa-receipt"></i>
                <span>Chi tiết thanh toán</span>
              </span>
              <span *ngIf="sb.pricingBreakdown" style="font-size: 0.74rem; color: var(--bkm-text-muted);">
                {{ formatPricingBreakdown(sb.pricingBreakdown) }}
              </span>
            </div>

            <div class="row g-3">
              <div class="col-12 col-md-6">
                <div class="bk-m-kv">
                  <span class="bk-m-k">Tiền phòng gốc</span>
                  <span class="bk-m-v v-mono">{{ (sb.originalStayAmount || sb.totalAmount || 0) | number }}đ</span>
                </div>
                <div class="bk-m-kv" *ngIf="sb.voucherCode || sb.discountAmount > 0">
                  <span class="bk-m-k">Mã giảm giá {{ sb.voucherCode ? ('(' + sb.voucherCode + ')') : '' }}</span>
                  <span class="bk-m-v v-mono v-accent">-{{ (sb.discountAmount || 0) | number }}đ</span>
                </div>
                <div class="bk-m-kv" *ngIf="sb.vipDiscountAmount > 0">
                  <span class="bk-m-k">Ưu đãi hội viên VIP</span>
                  <span class="bk-m-v v-mono v-accent">-{{ (sb.vipDiscountAmount || 0) | number }}đ</span>
                </div>
              </div>

              <div class="col-12 col-md-6">
                <div class="bk-m-kv">
                  <span class="bk-m-k">Tổng cộng đơn phòng</span>
                  <span class="bk-m-v v-mono">{{ (sb.totalAmount || 0) | number }}đ</span>
                </div>
                <div class="bk-m-kv">
                  <span class="bk-m-k">Tiền cọc đã thanh toán</span>
                  <span class="bk-m-v v-mono">{{ (sb.depositPaid ?? sb.deposit ?? 0) | number }}đ</span>
                </div>
                <div class="bk-m-ledger-total">
                  <span>Còn phải thu khi Check-out</span>
                  <span class="font-monospace" [style.color]="getRemainingBalance(sb) > 0 ? 'var(--bkm-accent)' : 'var(--bkm-text)'">
                    {{ getRemainingBalance(sb) | number }}đ
                  </span>
                </div>
              </div>
            </div>
          </div>

        </div>

        <!-- Clean Action Footer -->
        <div class="bk-m-footer">
          <div style="font-size: 0.75rem; color: var(--bkm-text-muted);">
            Mã tra cứu hệ thống: <strong class="font-monospace" style="color: var(--bkm-text-secondary);">#BK-{{ sb.id }}</strong>
          </div>

          <div class="d-flex align-items-center gap-2 flex-wrap">
            <button type="button" class="bk-m-btn bk-m-btn-ghost" (click)="closeBookingDetailPopup()">
              Đóng
            </button>
            <button *ngIf="sb.status === 'CONFIRMED' || sb.status === 'BOOKED' || sb.status === 'PENDING'"
                    type="button"
                    class="bk-m-btn bk-m-btn-danger"
                    (click)="onCancelBooking.emit(sb); closeBookingDetailPopup()">
              <i class="fas fa-ban"></i>
              <span>Hủy đơn</span>
            </button>
            <button *ngIf="sb.status === 'CONFIRMED' || sb.status === 'BOOKED' || sb.status === 'PENDING'"
                    type="button"
                    class="bk-m-btn bk-m-btn-primary"
                    (click)="onCheckInBooking.emit(sb); closeBookingDetailPopup()">
              <i class="fas fa-key"></i>
              <span>Xác nhận nhận phòng</span>
            </button>
            <button *ngIf="hasPermission('BOOKING_CHECKOUT') && sb.status === 'CHECKED_IN'"
                    type="button"
                    class="bk-m-btn bk-m-btn-primary"
                    (click)="onOpenBilling.emit(sb); closeBookingDetailPopup()">
              <i class="fas fa-receipt"></i>
              <span>Tính tiền &amp; Trả phòng</span>
            </button>
            <button *ngIf="sb.status === 'CHECKED_OUT' || sb.status === 'PAID'"
                    type="button"
                    class="bk-m-btn bk-m-btn-outline"
                    (click)="printInvoiceForBookingDirectly(sb); closeBookingDetailPopup()">
              <i class="fas fa-print"></i>
              <span>In biên lai</span>
            </button>
          </div>
        </div>

      </div>
    </div>

    <!-- ============================================================
         TRANG CON 2: KHO BIÊN LAI & HÓA ĐƠN ĐÃ XUẤT (IN TRỰC TIẾP TỪ KHO FINDER)
         ============================================================ -->
    <ng-container *ngIf="activeSection() === 'INVOICES'">
      <div class="bk-subpage-bar">
        <button type="button" class="bk-back-btn" (click)="openSection('HUB')">
          <i class="fas fa-arrow-left"></i>
          <span>Quay lại</span>
        </button>
        <div class="bk-subpage-crumb">
          Đơn Đặt Phòng &amp; Biên Lai <i class="fas fa-chevron-right mx-1" style="font-size: 0.65rem;"></i> <strong>Kho Biên Lai &amp; Hóa Đơn Đã Xuất</strong>
        </div>
      </div>

      <div class="modern-card border border-secondary border-opacity-25 shadow-lg rounded-4 p-4">
        <div class="bk-section-head">
          <div>
            <h5 class="card-title-text mb-0">Kho Biên Lai &amp; Hóa Đơn Đã Xuất</h5>
            <div class="text-secondary micro-text mt-1">
              Mọi biên lai sau thanh toán được xuất thành tệp <strong>PDF</strong> và lưu tự động theo ngày tại <code>finder/invoices/YYYY/MM/DD/</code> — bấm <strong>In biên lai</strong> để tải trực tiếp tệp PDF đã lưu trữ về máy.
            </div>
          </div>
          <div class="bk-search-wrap">
            <i class="fas fa-search bk-search-ico"></i>
            <input
              type="text"
              class="bk-search-input"
              [ngModel]="invoiceSearchQuery()"
              (ngModelChange)="invoiceSearchQuery.set($event); invoicePageIndex.set(0)"
              placeholder="Tìm số biên lai BL-..., tên file, phòng, khách..." />
          </div>
        </div>

        <div class="table-responsive">
          <table class="table table-modern align-middle">
            <thead>
              <tr>
                <th>Số Biên Lai &amp; Tệp Lưu Kho</th>
                <th>Phòng &amp; Khách</th>
                <th>Kỳ / Ngày Lập</th>
                <th>Tiền Phòng</th>
                <th>Dịch Vụ</th>
                <th>Tổng Thu</th>
                <th>Trạng Thái</th>
                <th class="text-end">Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngIf="filteredInvoices().length === 0">
                <td colspan="8" class="text-center py-5 text-secondary micro-text">
                  Chưa có biên lai thanh toán nào khớp với tìm kiếm. Biên lai sẽ tự động lưu kho khi khách trả phòng và tính tiền.
                </td>
              </tr>
              <tr *ngFor="let inv of paginatedInvoices()">
                <td>
                  <span class="bk-id-badge">{{ formatReceiptNo(inv) }}</span>
                  <div class="bk-file-tag" [title]="inv.receiptFilePath || 'Tự động sinh tệp khi in'">
                    {{ inv.receiptFileName || 'Chưa lưu tệp (bấm In để tạo)' }}
                  </div>
                </td>
                <td>
                  <div class="bk-cell-primary">{{ inv.roomNumber ? ('P.' + inv.roomNumber) : getRoomNumber(inv.roomId) }}</div>
                  <div class="bk-cell-sub">{{ inv.customerName || getCustomerName(inv.customerId) }}</div>
                </td>
                <td class="font-monospace" style="font-size: 0.76rem; color: var(--bk-muted);">{{ inv.dueDate || inv.billingMonth }}</td>
                <td class="bk-money-main" style="font-weight: 600;">{{ inv.roomCharge | number }}đ</td>
                <td class="bk-money-sub" style="font-size: 0.8rem;">+{{ (inv.serviceFee || 0) | number }}đ</td>
                <td class="bk-money-main">{{ inv.totalAmount | number }}đ</td>
                <td>
                  <span class="bk-status-capsule bk-st-checkedin">
                    <span class="bk-status-dot"></span>
                    <span>Đã thanh toán</span>
                  </span>
                </td>
                <td class="text-end text-nowrap">
                  <button type="button"
                          class="bk-act-btn bk-act-primary"
                          [disabled]="printingInvoiceId() === ('INV-' + inv.id)"
                          (click)="printArchivedInvoiceDirectly(inv)">
                    <i class="fas" [ngClass]="printingInvoiceId() === ('INV-' + inv.id) ? 'fa-spinner fa-spin' : 'fa-download'"></i>
                    <span>{{ printingInvoiceId() === ('INV-' + inv.id) ? 'Đang tải...' : 'In biên lai' }}</span>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>

          <app-table-pagination
            [totalItems]="filteredInvoices().length"
            [pageIndex]="invoicePageIndex()"
            [pageSize]="invoicePageSize()"
            itemLabel="biên lai"
            (pageIndexChange)="invoicePageIndex.set($event)"
            (pageSizeChange)="invoicePageSize.set($event)">
          </app-table-pagination>
        </div>
      </div>
    </ng-container>
  `
})
export class HostBookingsComponent implements OnDestroy {
  private readonly doc = inject(DOCUMENT);
  private readonly http = inject(HttpClient);
  private readonly toastService = inject(ToastService);
  private readonly agentState = inject(AgentStateService);

  @Input() hasPermission!: (actionCode: string) => boolean;
  @Input() bookings: any[] = [];
  @Input() invoices: any[] = [];
  @Input() rooms: any[] = [];
  @Input() customers: any[] = [];
  @Input() totalIncomeMonthly: () => number = () => 0;
  @Input() getRoomNumber: (roomId: number) => string = () => '';
  @Input() getCustomerName: (customerId: number) => string = () => '';

  @Output() onNavigateToRooms = new EventEmitter<void>();
  @Output() onOpenBilling = new EventEmitter<any>();
  @Output() onOpenInvoice = new EventEmitter<any>();
  @Output() onCheckInBooking = new EventEmitter<any>();
  @Output() onCancelBooking = new EventEmitter<any>();

  @ViewChild('bookingDetailModalOverlay') set modalOverlayRef(el: ElementRef<HTMLElement> | undefined) {
    if (el?.nativeElement && el.nativeElement.parentElement !== this.doc.body) {
      this.teleportedOverlayEl = el.nativeElement;
      const isLight = this.doc.body.classList.contains('theme-light') || !!this.doc.querySelector('.modern-admin-layout.light-mode');
      this.teleportedOverlayEl.classList.toggle('light-mode', isLight);
      this.doc.body.appendChild(this.teleportedOverlayEl);
    }
  }
  private teleportedOverlayEl: HTMLElement | null = null;

  activeSection = signal<'HUB' | 'BOOKINGS' | 'INVOICES'>('HUB');
  printingInvoiceId = signal<string | null>(null);
  selectedBookingForPopup = signal<any | null>(null);

  openSection(section: 'HUB' | 'BOOKINGS' | 'INVOICES'): void {
    this.activeSection.set(section);
  }

  formatReceiptNo(inv: any): string {
    if (inv?.receiptNumber) return inv.receiptNumber;
    const id = Number(inv?.id || 0);
    return 'BL-' + String(id).padStart(8, '0');
  }

  /**
   * Direct Download from Finder Archive: downloads the stored PDF receipt file
   * (GET /api/v1/stay-manager/invoices/{invoiceId}/receipt-file) straight to the user's device
   * with its exact unique filename (e.g. PhamThuTrang_BL-00000035_Invoice.pdf) without opening any modal.
   */
  printArchivedInvoiceDirectly(inv: any): void {
    if (!inv?.id) {
      this.toastService.warning('Không tìm thấy mã biên lai để tải.');
      return;
    }
    const key = 'INV-' + inv.id;
    this.printingInvoiceId.set(key);
    this.http.get(`${environment.apiUrl}/stay-manager/invoices/${inv.id}/receipt-file`, {
      responseType: 'blob',
      observe: 'response'
    }).subscribe({
      next: (res) => {
        this.printingInvoiceId.set(null);
        const headerFile = res.headers.get('X-Receipt-Filename')
          || this.extractFilenameFromDisposition(res.headers.get('Content-Disposition'));
        const fileName = headerFile || (inv.receiptFileName?.endsWith('.pdf') ? inv.receiptFileName : `${this.formatReceiptNo(inv)}_Invoice.pdf`);
        if (headerFile) {
          inv.receiptFileName = headerFile;
        }
        this.triggerFileDownload(res.body, fileName);
        this.toastService.success(`Đã tải biên lai PDF từ kho lưu trữ: ${fileName}`);
      },
      error: () => {
        this.printingInvoiceId.set(null);
        this.toastService.error('Không thể tải tệp PDF biên lai từ kho lưu trữ Finder.');
      }
    });
  }

  printInvoiceForBookingDirectly(booking: any): void {
    const matched = (this.invoices || []).find(
      inv => Number(inv.bookingId) === Number(booking?.id)
    );
    if (!matched?.id) {
      this.onOpenInvoice.emit(booking);
      return;
    }
    const key = 'BK-' + booking.id;
    this.printingInvoiceId.set(key);
    this.http.get(`${environment.apiUrl}/stay-manager/invoices/${matched.id}/receipt-file`, {
      responseType: 'blob',
      observe: 'response'
    }).subscribe({
      next: (res) => {
        this.printingInvoiceId.set(null);
        const headerFile = res.headers.get('X-Receipt-Filename')
          || this.extractFilenameFromDisposition(res.headers.get('Content-Disposition'));
        const fileName = headerFile || (matched.receiptFileName?.endsWith('.pdf') ? matched.receiptFileName : `${this.formatReceiptNo(matched)}_Invoice.pdf`);
        if (headerFile) {
          matched.receiptFileName = headerFile;
        }
        this.triggerFileDownload(res.body, fileName);
        this.toastService.success(`Đã tải biên lai PDF từ kho lưu trữ: ${fileName}`);
      },
      error: () => {
        this.printingInvoiceId.set(null);
        this.toastService.error('Không thể tải tệp PDF biên lai từ kho lưu trữ Finder.');
      }
    });
  }

  private extractFilenameFromDisposition(disposition: string | null): string | null {
    if (!disposition) return null;
    const match = /filename="?([^";]+)"?/i.exec(disposition);
    return match && match[1] ? match[1].trim() : null;
  }

  private triggerFileDownload(blob: Blob | null, fileName: string): void {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = this.doc.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    this.doc.body.appendChild(link);
    link.click();
    setTimeout(() => {
      link.remove();
      URL.revokeObjectURL(url);
    }, 300);
  }
  statusFilter = signal<'ALL' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED'>('ALL');
  searchQuery = signal<string>('');
  invoiceSearchQuery = signal<string>('');

  // Date & Month Range Filter
  timeFilterMode = signal<'ALL' | 'DATE_RANGE' | 'MONTH_RANGE'>('ALL');
  dateFrom = signal<string>('');
  dateTo = signal<string>('');
  monthFrom = signal<string>('');
  monthTo = signal<string>('');

  bookingPageIndex = signal<number>(0);
  bookingPageSize = signal<number>(10);
  invoicePageIndex = signal<number>(0);
  invoicePageSize = signal<number>(10);

  editCheckOutDate = signal<string>('');
  editCheckOutTime = signal<string>('12:00');
  isSavingSchedule = signal<boolean>(false);

  paginatedBookings(): any[] {
    return slicePage(this.filteredBookings(), this.bookingPageIndex(), this.bookingPageSize());
  }

  filteredInvoices(): any[] {
    const kw = this.invoiceSearchQuery().trim().toLowerCase();
    const list = [...(this.invoices || [])].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
    if (!kw) return list;
    return list.filter(inv => {
      const hay = `#inv-${inv.id} ${inv.id} ${this.formatReceiptNo(inv)} ${inv.receiptFileName || ''} ${inv.roomNumber || this.getRoomNumber(inv.roomId)} ${inv.customerName || this.getCustomerName(inv.customerId)} ${inv.dueDate || inv.billingMonth || ''}`.toLowerCase();
      return hay.includes(kw);
    });
  }

  paginatedInvoices(): any[] {
    return slicePage(this.filteredInvoices(), this.invoicePageIndex(), this.invoicePageSize());
  }

  openBookingDetailPopup(b: any): void {
    this.selectedBookingForPopup.set(b);
    const defaultDate = b?.checkOutDate ? String(b.checkOutDate).substring(0, 10) : new Date().toISOString().substring(0, 10);
    this.editCheckOutDate.set(defaultDate);
    this.editCheckOutTime.set(b?.checkOutTime || '12:00');
    this.doc.body.classList.add('bk-fullscreen-modal-open');
  }

  saveBookingCheckOutSchedule(b: any): void {
    if (!b?.id || !this.editCheckOutDate() || !this.editCheckOutTime()) return;
    this.isSavingSchedule.set(true);
    this.http.put<any>(`${environment.apiUrl}/stay-manager/bookings/${b.id}`, {
      checkOutDate: this.editCheckOutDate(),
      checkOutTime: this.editCheckOutTime()
    }).subscribe({
      next: (updated) => {
        this.isSavingSchedule.set(false);
        this.selectedBookingForPopup.set({
          ...b,
          checkOutDate: updated?.checkOutDate || this.editCheckOutDate(),
          checkOutTime: updated?.checkOutTime || this.editCheckOutTime()
        });
        this.toastService.success(`Đã cập nhật hạn Check-out: ${this.editCheckOutDate()} lúc ${this.editCheckOutTime()}`);
        this.agentState.loadData();
      },
      error: (err) => {
        this.isSavingSchedule.set(false);
        this.toastService.error(err?.error?.message || 'Không thể cập nhật hạn Check-out.');
      }
    });
  }

  closeBookingDetailPopup(): void {
    if (this.teleportedOverlayEl && this.teleportedOverlayEl.parentElement === this.doc.body) {
      this.doc.body.removeChild(this.teleportedOverlayEl);
      this.teleportedOverlayEl = null;
    }
    this.selectedBookingForPopup.set(null);
    this.doc.body.classList.remove('bk-fullscreen-modal-open');
  }

  ngOnDestroy(): void {
    if (this.teleportedOverlayEl && this.teleportedOverlayEl.parentElement === this.doc.body) {
      this.doc.body.removeChild(this.teleportedOverlayEl);
      this.teleportedOverlayEl = null;
    }
    this.doc.body.classList.remove('bk-fullscreen-modal-open');
  }

  private fmtDate(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  private fmtMonth(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  }

  private extractIsoDate(raw?: any): string {
    if (!raw) return '';
    const m = String(raw).match(/\d{4}-\d{2}-\d{2}/);
    if (m) return m[0];
    const d = new Date(raw);
    return isNaN(d.getTime()) ? '' : this.fmtDate(d);
  }

  private reloadBookingsFromBackend(): void {
    const mode = this.timeFilterMode();
    if (mode === 'ALL') {
      this.agentState.loadFilteredBookings(undefined, undefined, 'CHECK_IN');
      return;
    }
    if (mode === 'DATE_RANGE') {
      let from = this.dateFrom().trim();
      let to = this.dateTo().trim();
      if (from && to && from > to) [from, to] = [to, from];
      this.agentState.loadFilteredBookings(from || undefined, to || undefined, 'CHECK_IN');
      return;
    }
    if (mode === 'MONTH_RANGE') {
      let from = this.monthFrom().trim();
      let to = this.monthTo().trim();
      if (from && to && from > to) [from, to] = [to, from];
      let dateFrom: string | undefined;
      let dateTo: string | undefined;
      if (from && /^\d{4}-\d{2}$/.test(from)) dateFrom = `${from}-01`;
      if (to && /^\d{4}-\d{2}$/.test(to)) {
        const [y, m] = to.split('-').map(Number);
        const lastDay = new Date(y, m, 0).getDate();
        dateTo = `${to}-${String(lastDay).padStart(2, '0')}`;
      }
      this.agentState.loadFilteredBookings(dateFrom, dateTo, 'CHECK_IN');
    }
  }

  onDateFromChange(val: string): void {
    this.dateFrom.set(val || '');
    this.bookingPageIndex.set(0);
    this.reloadBookingsFromBackend();
  }

  onDateToChange(val: string): void {
    this.dateTo.set(val || '');
    this.bookingPageIndex.set(0);
    this.reloadBookingsFromBackend();
  }

  onMonthFromChange(val: string): void {
    this.monthFrom.set(val || '');
    this.bookingPageIndex.set(0);
    this.reloadBookingsFromBackend();
  }

  onMonthToChange(val: string): void {
    this.monthTo.set(val || '');
    this.bookingPageIndex.set(0);
    this.reloadBookingsFromBackend();
  }

  setTimeFilterMode(mode: 'ALL' | 'DATE_RANGE' | 'MONTH_RANGE'): void {
    this.timeFilterMode.set(mode);
    const now = new Date();
    if (mode === 'DATE_RANGE' && !this.dateFrom() && !this.dateTo()) {
      this.dateFrom.set(this.fmtDate(new Date(now.getFullYear(), now.getMonth(), 1)));
      this.dateTo.set(this.fmtDate(now));
    } else if (mode === 'MONTH_RANGE' && !this.monthFrom() && !this.monthTo()) {
      this.monthFrom.set(this.fmtMonth(new Date(now.getFullYear(), now.getMonth() - 2, 1)));
      this.monthTo.set(this.fmtMonth(now));
    }
    this.bookingPageIndex.set(0);
    this.reloadBookingsFromBackend();
  }

  applyDatePreset(preset: 'TODAY' | 'LAST_7_DAYS' | 'LAST_30_DAYS'): void {
    const now = new Date();
    this.timeFilterMode.set('DATE_RANGE');
    if (preset === 'TODAY') {
      const s = this.fmtDate(now);
      this.dateFrom.set(s);
      this.dateTo.set(s);
    } else if (preset === 'LAST_7_DAYS') {
      const d = new Date(now);
      d.setDate(d.getDate() - 6);
      this.dateFrom.set(this.fmtDate(d));
      this.dateTo.set(this.fmtDate(now));
    } else {
      const d = new Date(now);
      d.setDate(d.getDate() - 29);
      this.dateFrom.set(this.fmtDate(d));
      this.dateTo.set(this.fmtDate(now));
    }
    this.bookingPageIndex.set(0);
    this.reloadBookingsFromBackend();
  }

  applyMonthPreset(preset: 'THIS_MONTH' | 'LAST_3_MONTHS' | 'THIS_YEAR'): void {
    const now = new Date();
    this.timeFilterMode.set('MONTH_RANGE');
    if (preset === 'THIS_MONTH') {
      const m = this.fmtMonth(now);
      this.monthFrom.set(m);
      this.monthTo.set(m);
    } else if (preset === 'LAST_3_MONTHS') {
      this.monthFrom.set(this.fmtMonth(new Date(now.getFullYear(), now.getMonth() - 2, 1)));
      this.monthTo.set(this.fmtMonth(now));
    } else {
      this.monthFrom.set(`${now.getFullYear()}-01`);
      this.monthTo.set(`${now.getFullYear()}-12`);
    }
    this.bookingPageIndex.set(0);
    this.reloadBookingsFromBackend();
  }

  filteredBookings(): any[] {
    const filter = this.statusFilter();
    const kw = this.searchQuery().trim().toLowerCase();
    const mode = this.timeFilterMode();
    let dFrom = this.dateFrom().trim();
    let dTo = this.dateTo().trim();
    if (dFrom && dTo && dFrom > dTo) [dFrom, dTo] = [dTo, dFrom];
    let mFrom = this.monthFrom().trim();
    let mTo = this.monthTo().trim();
    if (mFrom && mTo && mFrom > mTo) [mFrom, mTo] = [mTo, mFrom];

    const list = [...(this.bookings || [])].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));

    return list.filter(b => {
      const st = (b.status || '').toUpperCase();
      if (filter === 'CONFIRMED' && st !== 'CONFIRMED' && st !== 'BOOKED' && st !== 'PENDING') return false;
      if (filter === 'CHECKED_IN' && st !== 'CHECKED_IN') return false;
      if (filter === 'CHECKED_OUT' && st !== 'CHECKED_OUT' && st !== 'PAID') return false;
      if (filter === 'CANCELLED' && st !== 'CANCELLED') return false;

      if (mode === 'DATE_RANGE' && (dFrom || dTo)) {
        const iso = this.extractIsoDate(b.checkInDate || b.createdAt);
        if (!iso) return false;
        if (dFrom && iso < dFrom) return false;
        if (dTo && iso > dTo) return false;
      } else if (mode === 'MONTH_RANGE' && (mFrom || mTo)) {
        const iso = this.extractIsoDate(b.checkInDate || b.createdAt);
        const ym = iso ? iso.slice(0, 7) : '';
        if (!ym) return false;
        if (mFrom && ym < mFrom) return false;
        if (mTo && ym > mTo) return false;
      }

      if (kw) {
        const hay = `#bk-${b.id} ${b.id} ${b.roomNumber || ''} ${b.customerName || ''} ${b.customerPhone || ''} ${b.customerIdentity || ''} ${b.customerEmail || ''} ${b.notes || ''}`.toLowerCase();
        return hay.includes(kw);
      }
      return true;
    });
  }

  countByStatus(target: string): number {
    if (!this.bookings) return 0;
    return this.bookings.filter(b => {
      const st = (b.status || '').toUpperCase();
      if (target === 'CONFIRMED') return st === 'CONFIRMED' || st === 'BOOKED' || st === 'PENDING';
      if (target === 'CHECKED_OUT') return st === 'CHECKED_OUT' || st === 'PAID';
      return st === target;
    }).length;
  }

  countOnlineBookings(): number {
    if (!this.bookings) return 0;
    return this.bookings.filter(b => this.isOnlineBooking(b)).length;
  }

  isOnlineBooking(b: any): boolean {
    if (!b) return false;
    if (b.bookingSource === 'ONLINE_MARKETPLACE') return true;
    const notes = String(b.notes || '').toLowerCase();
    return notes.includes('storefront') || notes.includes('sàn ota') || notes.includes('đặt hạng phòng');
  }

  findCustomerRecord(b: any): any {
    if (!this.customers || this.customers.length === 0) return null;
    if (b.customerId) {
      const byId = this.customers.find(c => Number(c.id) === Number(b.customerId));
      if (byId) return byId;
    }
    if (b.customerPhone) {
      const byPhone = this.customers.find(c => c.phone === b.customerPhone);
      if (byPhone) return byPhone;
    }
    return null;
  }

  getCustomerPhone(b: any): string {
    return b.customerPhone || this.findCustomerRecord(b)?.phone || 'Chưa cập nhật';
  }

  getCustomerIdentity(b: any): string {
    return b.customerIdentity || this.findCustomerRecord(b)?.identityCard || '';
  }

  getCustomerEmail(b: any): string {
    return b.customerEmail || this.findCustomerRecord(b)?.email || 'Chưa cung cấp';
  }

  getCustomerAddress(b: any): string {
    return this.findCustomerRecord(b)?.address || 'Việt Nam';
  }

  getCustomerTier(b: any): string {
    return this.findCustomerRecord(b)?.tier || 'REGULAR';
  }

  isPoliceReported(b: any): boolean {
    return Boolean(this.findCustomerRecord(b)?.policeReported);
  }

  getRoomMeta(roomId: number): string {
    if (!this.rooms || this.rooms.length === 0) return '';
    const rm = this.rooms.find(r => Number(r.id) === Number(roomId));
    if (!rm) return '';
    const parts: string[] = [];
    if (rm.roomType) parts.push(rm.roomType);
    if (rm.floor) parts.push(`Tầng ${rm.floor}`);
    return parts.join(' · ');
  }

  formatCreatedAt(b: any): string {
    if (b.createdAt) {
      const d = new Date(b.createdAt);
      if (!isNaN(d.getTime())) {
        return d.toLocaleString('vi-VN', {
          day: '2-digit', month: '2-digit', year: 'numeric',
          hour: '2-digit', minute: '2-digit'
        });
      }
    }
    if (b.checkInDate) {
      return `${b.checkInDate} ${b.checkInTime || '14:00'}`;
    }
    return '—';
  }

  formatCreatedAtFull(b: any): string {
    if (b.createdAt) {
      const d = new Date(b.createdAt);
      if (!isNaN(d.getTime())) {
        return d.toLocaleString('vi-VN', {
          day: '2-digit', month: '2-digit', year: 'numeric',
          hour: '2-digit', minute: '2-digit', second: '2-digit'
        });
      }
    }
    if (b.checkInDate) {
      return `${b.checkInDate} · ${b.checkInTime || '14:00'}:00`;
    }
    return 'Chưa ghi nhận';
  }

  formatPricingBreakdown(raw: string): string {
    if (!raw) return 'Giá tiêu chuẩn';
    if (raw.startsWith('{') || raw.startsWith('[')) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed.nightsCount) {
          return `${parsed.nightsCount} đêm · Tổng gốc ${(parsed.totalStayPrice || 0).toLocaleString('vi-VN')}đ`;
        }
      } catch {
        return 'Bảng phân rã giá theo đêm';
      }
    }
    return raw;
  }

  getRemainingBalance(b: any): number {
    const total = Number(b.totalAmount) || 0;
    const dep = Number(b.depositPaid ?? b.deposit) || 0;
    return Math.max(0, total - dep);
  }

  getShortRoomCode(b: any): string {
    const raw = b.roomNumber ? String(b.roomNumber) : String(this.getRoomNumber(b.roomId) || '');
    const cleaned = raw.replace(/^Phòng\s*/i, '').trim();
    return cleaned || 'P';
  }

  getCustomerInitials(name: string): string {
    if (!name) return 'KH';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  getStatusCapsuleClass(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'CHECKED_IN':
        return 'bk-st-checkedin';
      case 'CONFIRMED':
      case 'BOOKED':
      case 'PENDING':
        return 'bk-st-confirmed';
      case 'CHECKED_OUT':
      case 'PAID':
        return 'bk-st-checkedout';
      case 'CANCELLED':
        return 'bk-st-cancelled';
      default:
        return 'bk-st-confirmed';
    }
  }

  getStatusIcon(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'CHECKED_IN':
        return 'fa-bed';
      case 'CONFIRMED':
      case 'BOOKED':
      case 'PENDING':
        return 'fa-key';
      case 'CHECKED_OUT':
      case 'PAID':
        return 'fa-check-double';
      case 'CANCELLED':
        return 'fa-ban';
      default:
        return 'fa-circle-info';
    }
  }

  getStatusCleanLabel(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'CHECKED_IN':
        return 'ĐANG LƯU TRÚ';
      case 'CONFIRMED':
      case 'BOOKED':
      case 'PENDING':
        return 'CHỜ NHẬN PHÒNG';
      case 'CHECKED_OUT':
        return 'ĐÃ TRẢ PHÒNG';
      case 'PAID':
        return 'ĐÃ THANH TOÁN';
      case 'CANCELLED':
        return 'ĐÃ HỦY ĐƠN';
      default:
        return status || '—';
    }
  }

  getStatusBadgeClass(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'CHECKED_IN':
        return 'bg-success text-white';
      case 'CONFIRMED':
      case 'BOOKED':
      case 'PENDING':
        return 'bg-warning text-dark';
      case 'CHECKED_OUT':
      case 'PAID':
        return 'bg-secondary text-white';
      case 'CANCELLED':
        return 'bg-danger text-white';
      default:
        return 'bg-dark text-white';
    }
  }

  getStatusLabel(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'CHECKED_IN':
        return '🟢 ĐANG LƯU TRÚ';
      case 'CONFIRMED':
      case 'BOOKED':
      case 'PENDING':
        return '🟡 CHỜ NHẬN PHÒNG';
      case 'CHECKED_OUT':
        return '🏁 ĐÃ TRẢ PHÒNG';
      case 'PAID':
        return '💳 ĐÃ THANH TOÁN';
      case 'CANCELLED':
        return '🔴 ĐÃ HỦY';
      default:
        return status || '—';
    }
  }
}
