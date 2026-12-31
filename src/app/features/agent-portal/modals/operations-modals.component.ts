import { Component, Input, Output, EventEmitter, signal, OnChanges, SimpleChanges, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Room, RoomType } from '../../../shared/models/dashboard.models';

@Component({
  selector: 'app-operations-modals',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    :host {
      --om-surface: #0f172a;
      --om-subtle: #111c32;
      --om-card: #152038;
      --om-hover: #1e293b;
      --om-border: #1e293b;
      --om-border-strong: #334155;
      --om-text: #f8fafc;
      --om-secondary: #cbd5e1;
      --om-muted: #94a3b8;
      --om-accent: #6366f1;
      --om-accent-hover: #4f46e5;
      --om-accent-soft: rgba(99, 102, 241, 0.14);
      --om-accent-border: rgba(129, 140, 248, 0.36);
      --om-danger: #f87171;
      --om-shadow: 0 28px 64px rgba(0, 0, 0, 0.56);
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
    }

    :host-context(body.theme-light),
    :host-context([data-theme="light"]),
    :host-context(.light-mode) {
      --om-surface: #ffffff;
      --om-subtle: #f8fafc;
      --om-card: #ffffff;
      --om-hover: #f1f5f9;
      --om-border: #e2e8f0;
      --om-border-strong: #cbd5e1;
      --om-text: #0f172a;
      --om-secondary: #334155;
      --om-muted: #64748b;
      --om-accent: #4f46e5;
      --om-accent-hover: #4338ca;
      --om-accent-soft: #eef2ff;
      --om-accent-border: #c7d2fe;
      --om-danger: #dc2626;
      --om-shadow: 0 24px 60px rgba(15, 23, 42, 0.18);
    }

    .om-backdrop {
      position: fixed;
      inset: 0;
      z-index: 10050;
      background: rgba(2, 6, 23, 0.64);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      animation: omFade 0.16s ease both;
    }

    :host-context(body.theme-light) .om-backdrop,
    :host-context([data-theme="light"]) .om-backdrop,
    :host-context(.light-mode) .om-backdrop {
      background: rgba(15, 23, 42, 0.4);
    }

    @keyframes omFade {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .om-dialog {
      width: min(600px, 94vw);
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      border-radius: 18px;
      background: var(--om-surface);
      border: 1px solid var(--om-border-strong);
      box-shadow: var(--om-shadow);
      color: var(--om-text);
      overflow: hidden;
      animation: omPop 0.2s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    .om-dialog-sm { width: min(540px, 94vw); }
    .om-dialog-lg { width: min(680px, 94vw); }
    .om-dialog-pr { width: min(880px, 95vw); }
    .om-dialog-xl { width: min(1060px, 96vw); }

    /* Dynamic Pricing Studio (Modal #5) */
    .om-pr-split {
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.95fr);
      gap: 16px;
      align-items: start;
    }

    .om-pr-col {
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-width: 0;
    }

    .om-pr-sec-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 12px;
    }

    .om-pr-sec-title {
      font-size: 0.74rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--om-secondary);
    }

    .om-pr-rate-pills {
      display: inline-flex;
      gap: 6px;
    }

    .om-pr-rate-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 9px;
      border-radius: 999px;
      background: var(--om-subtle);
      border: 1px solid var(--om-border-strong);
      color: var(--om-muted);
      font-size: 0.69rem;
      font-weight: 700;
    }

    .om-pr-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .om-pr-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }

    .om-pr-chip {
      padding: 3px 9px;
      border-radius: 7px;
      border: 1px solid var(--om-border-strong);
      background: var(--om-subtle);
      color: var(--om-muted);
      font-size: 0.7rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.14s ease;
    }

    .om-pr-chip:hover {
      border-color: var(--om-accent-border);
      background: var(--om-accent-soft);
      color: var(--om-accent);
    }

    .om-pr-chip.is-active {
      background: var(--om-accent);
      border-color: var(--om-accent);
      color: #ffffff !important;
    }

    .om-pr-vat-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 9px;
    }

    .om-pr-vat-card {
      text-align: left;
      padding: 11px 12px;
      border-radius: 11px;
      border: 1px solid var(--om-border-strong);
      background: var(--om-subtle);
      cursor: pointer;
      transition: all 0.14s ease;
    }

    .om-pr-vat-card:hover {
      border-color: var(--om-accent-border);
    }

    .om-pr-vat-card.is-selected {
      background: var(--om-accent-soft);
      border-color: var(--om-accent);
    }

    .om-pr-vat-top {
      display: flex;
      align-items: center;
      gap: 7px;
      margin-bottom: 4px;
    }

    .om-pr-vat-top strong {
      font-size: 0.78rem;
      font-weight: 750;
      color: var(--om-text);
    }

    .om-pr-radio {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      border: 2px solid var(--om-border-strong);
      position: relative;
      flex-shrink: 0;
    }

    .om-pr-vat-card.is-selected .om-pr-radio {
      border-color: var(--om-accent);
    }

    .om-pr-vat-card.is-selected .om-pr-radio::after {
      content: '';
      position: absolute;
      inset: 2px;
      border-radius: 50%;
      background: var(--om-accent);
    }

    .om-pr-vat-card p {
      margin: 0;
      font-size: 0.71rem;
      line-height: 1.4;
      color: var(--om-muted);
    }

    /* Live 3-Scenario Simulation Cards */
    .om-pr-sim-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .om-pr-sim-card {
      padding: 13px 14px;
      border-radius: 12px;
      background: var(--om-subtle);
      border: 1px solid var(--om-border);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .om-pr-sim-card.is-highlight {
      border-color: var(--om-accent-border);
      background: var(--om-accent-soft);
    }

    .om-pr-sim-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .om-pr-sim-day {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-size: 0.8rem;
      font-weight: 750;
      color: var(--om-text);
    }

    .om-pr-sim-day i {
      color: var(--om-accent);
      font-size: 0.78rem;
    }

    .om-pr-sim-delta {
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--om-card);
      border: 1px solid var(--om-border-strong);
      color: var(--om-accent);
      font-size: 0.68rem;
      font-weight: 750;
      font-variant-numeric: tabular-nums;
    }

    .om-pr-sim-metrics {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
    }

    .om-pr-sim-cell {
      padding: 7px 9px;
      border-radius: 8px;
      background: var(--om-card);
      border: 1px solid var(--om-border);
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .om-pr-sim-cell span {
      font-size: 0.66rem;
      color: var(--om-muted);
    }

    .om-pr-sim-cell strong {
      font-size: 0.8rem;
      font-weight: 800;
      color: var(--om-text);
      font-variant-numeric: tabular-nums;
    }

    .om-pr-sim-cell strong.is-deduct {
      color: var(--om-danger);
    }

    .om-pr-sim-cell strong.is-net {
      color: #10b981;
    }

    .om-pr-note {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      padding: 10px 12px;
      border-radius: 10px;
      background: var(--om-subtle);
      border: 1px solid var(--om-border);
      font-size: 0.73rem;
      line-height: 1.45;
      color: var(--om-muted);
    }

    .om-pr-note i {
      color: var(--om-accent);
      margin-top: 2px;
    }

    @media (max-width: 780px) {
      .om-pr-split,
      .om-pr-vat-grid {
        grid-template-columns: 1fr;
      }
    }

    .om-rule-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 600;
      border: 1px solid var(--om-border-strong);
      background: var(--om-surface);
      color: var(--om-muted);
      cursor: pointer;
      transition: all 0.14s ease;
    }

    .om-rule-chip:hover {
      border-color: var(--om-accent-border);
      color: var(--om-text);
    }

    .om-rule-chip.active {
      background: var(--om-accent-soft);
      border-color: var(--om-accent-border);
      color: var(--om-accent);
    }

    /* Voucher Live Preview Ticket (Calm Luxury, Light & Dark) */
    .om-voucher-ticket {
      border: 1px dashed var(--om-accent-border);
      background: var(--om-accent-soft);
      border-radius: 12px;
      padding: 12px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .om-voucher-code-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 8px;
      background: var(--om-surface);
      border: 1px solid var(--om-accent-border);
      color: var(--om-accent);
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.84rem;
      font-weight: 800;
      letter-spacing: 0.05em;
    }

    .om-voucher-pct {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 1.35rem;
      font-weight: 800;
      color: var(--om-accent);
      line-height: 1;
      letter-spacing: -0.02em;
    }

    .om-sec-head {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 12px;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--om-border);
    }

    .om-sec-num {
      width: 22px;
      height: 22px;
      border-radius: 6px;
      background: var(--om-accent-soft);
      color: var(--om-accent);
      font-size: 0.7rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .om-sec-title {
      font-size: 0.76rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      color: var(--om-secondary);
    }

    /* 3-Step Lease Contract Wizard Stepper & Signature Pads */
    .om-stepper {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      padding: 12px 24px;
      background: var(--om-surface);
      border-bottom: 1px solid var(--om-border);
      flex-shrink: 0;
    }

    .om-step-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 12px;
      border-radius: 10px;
      border: 1px solid var(--om-border);
      background: var(--om-subtle);
      color: var(--om-muted);
      cursor: pointer;
      transition: all 0.15s ease;
      text-align: left;
    }

    .om-step-item.active {
      border-color: var(--om-accent);
      background: var(--om-accent-soft);
      color: var(--om-text);
    }

    .om-step-item.done {
      border-color: var(--om-accent-border);
      color: var(--om-secondary);
    }

    .om-step-item.locked {
      opacity: 0.52;
      cursor: not-allowed;
    }

    .om-step-circle {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      border: 1px solid var(--om-border-strong);
      background: var(--om-surface);
      color: var(--om-muted);
      font-size: 0.72rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .om-step-item.active .om-step-circle {
      background: var(--om-accent);
      border-color: var(--om-accent);
      color: #ffffff;
    }

    .om-step-item.done .om-step-circle {
      background: var(--om-accent-soft);
      border-color: var(--om-accent-border);
      color: var(--om-accent);
    }

    .om-step-lbl {
      font-size: 0.78rem;
      font-weight: 700;
      line-height: 1.2;
    }

    .om-step-desc {
      font-size: 0.68rem;
      color: var(--om-muted);
      margin-top: 2px;
    }

    .om-consent-box {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 12px 14px;
      border-radius: 11px;
      border: 1.5px solid var(--om-border-strong);
      background: var(--om-subtle);
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .om-consent-box.checked {
      border-color: var(--om-accent);
      background: var(--om-accent-soft);
    }

    .om-consent-check {
      width: 20px;
      height: 20px;
      border-radius: 6px;
      border: 1.5px solid var(--om-border-strong);
      background: var(--om-surface);
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.68rem;
      flex-shrink: 0;
      margin-top: 2px;
      transition: all 0.14s ease;
    }

    .om-consent-box.checked .om-consent-check {
      background: var(--om-accent);
      border-color: var(--om-accent);
    }

    .om-sign-summary {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 16px;
      border-radius: 12px;
      background: var(--om-card);
      border: 1px solid var(--om-border);
    }

    .om-sign-pad-wrap {
      position: relative;
      border-radius: 11px;
      border: 1.5px dashed #94a3b8;
      background: #ffffff;
      overflow: hidden;
      height: 158px;
      cursor: crosshair;
      touch-action: none;
    }

    .om-sign-pad-wrap.signed {
      border-style: solid;
      border-color: var(--om-accent);
    }

    .om-sign-canvas {
      width: 100%;
      height: 100%;
      display: block;
      touch-action: none;
    }

    .om-sign-placeholder {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      color: #94a3b8;
      font-size: 0.76rem;
      gap: 4px;
    }

    .om-sign-baseline {
      position: absolute;
      left: 20px;
      right: 20px;
      bottom: 26px;
      border-bottom: 1px dashed #cbd5e1;
      pointer-events: none;
    }

    .om-alert-err {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 9px 12px;
      border-radius: 9px;
      background: rgba(239, 68, 68, 0.12);
      border: 1px solid rgba(239, 68, 68, 0.34);
      color: var(--om-danger);
      font-size: 0.76rem;
      font-weight: 600;
    }

    .om-btn:disabled {
      opacity: 0.48;
      cursor: not-allowed;
    }

    @media (max-width: 767.98px) {
      .om-stepper {
        grid-template-columns: 1fr;
        padding: 10px 16px;
      }
    }

    @keyframes omPop {
      from { opacity: 0; transform: scale(0.97) translateY(8px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }

    /* Header */
    .om-header {
      padding: 18px 24px;
      border-bottom: 1px solid var(--om-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-shrink: 0;
    }

    .om-head-ico {
      width: 40px;
      height: 40px;
      border-radius: 11px;
      background: var(--om-accent-soft);
      border: 1px solid var(--om-accent-border);
      color: var(--om-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
      flex-shrink: 0;
    }

    .om-title {
      font-size: 1.04rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--om-text);
      margin: 0;
    }

    .om-sub {
      font-size: 0.76rem;
      color: var(--om-muted);
      margin-top: 2px;
    }

    .om-close {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      border: 1px solid var(--om-border);
      background: transparent;
      color: var(--om-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
      transition: background 0.15s ease, color 0.15s ease;
    }

    .om-close:hover {
      background: var(--om-subtle);
      color: var(--om-text);
    }

    /* Body & Sections */
    .om-body {
      padding: 20px 24px;
      background: var(--om-subtle);
      overflow-y: auto;
      flex: 1;
    }

    .om-card {
      background: var(--om-card);
      border: 1px solid var(--om-border);
      border-radius: 14px;
      padding: 18px;
    }

    .om-sec-head {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 14px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--om-border);
    }

    .om-sec-num {
      width: 22px;
      height: 22px;
      border-radius: 6px;
      background: var(--om-accent-soft);
      color: var(--om-accent);
      font-size: 0.7rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .om-sec-title {
      font-size: 0.77rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: var(--om-secondary);
    }

    /* Inputs */
    .om-label {
      display: block;
      font-size: 0.76rem;
      font-weight: 600;
      color: var(--om-secondary);
      margin-bottom: 5px;
    }

    .om-req { color: var(--om-danger); }

    .om-input-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .om-input,
    .om-select,
    .om-textarea {
      width: 100%;
      padding: 0 12px;
      border-radius: 9px;
      border: 1px solid var(--om-border-strong);
      background: var(--om-surface);
      color: var(--om-text);
      font-size: 0.83rem;
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .om-input,
    .om-select { height: 40px; }

    .om-textarea {
      padding: 10px 12px;
      resize: vertical;
    }

    .om-input::placeholder,
    .om-textarea::placeholder {
      color: var(--om-muted);
      opacity: 0.75;
    }

    .om-input:focus,
    .om-select:focus,
    .om-textarea:focus {
      border-color: var(--om-accent);
      box-shadow: 0 0 0 3px var(--om-accent-soft);
    }

    .om-input:disabled {
      opacity: 0.7;
      cursor: not-allowed;
    }

    .om-unit {
      position: absolute;
      right: 12px;
      font-size: 0.76rem;
      font-weight: 600;
      color: var(--om-muted);
      pointer-events: none;
    }

    /* Selectable Tiles & Pills */
    .om-tile-grid-2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }

    .om-tile-grid-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
    }

    .om-tile {
      padding: 11px 12px;
      border-radius: 10px;
      border: 1px solid var(--om-border-strong);
      background: var(--om-subtle);
      color: var(--om-secondary);
      cursor: pointer;
      transition: all 0.15s ease;
      user-select: none;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-size: 0.8rem;
      font-weight: 600;
    }

    .om-tile:hover {
      border-color: var(--om-accent);
      color: var(--om-text);
    }

    .om-tile.active {
      background: var(--om-accent-soft);
      border-color: var(--om-accent);
      color: var(--om-accent);
    }

    .om-tile-stack {
      flex-direction: column;
      text-align: center;
      gap: 3px;
      padding: 12px 10px;
    }

    .om-tile-sub {
      font-size: 0.69rem;
      font-weight: 400;
      color: var(--om-muted);
    }

    .om-check-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--om-border);
      background: var(--om-subtle);
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .om-check-row:hover { border-color: var(--om-accent); }

    .om-check-row.active {
      background: var(--om-accent-soft);
      border-color: var(--om-accent);
    }

    .om-check-box {
      width: 18px;
      height: 18px;
      border-radius: 5px;
      border: 1.5px solid var(--om-border-strong);
      background: var(--om-surface);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.68rem;
      color: transparent;
      flex-shrink: 0;
    }

    .om-check-row.active .om-check-box {
      background: var(--om-accent);
      border-color: var(--om-accent);
      color: #ffffff;
    }

    .om-pill-btn {
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 0.76rem;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid var(--om-border-strong);
      background: var(--om-surface);
      color: var(--om-secondary);
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.15s ease;
    }

    .om-pill-btn:hover {
      border-color: var(--om-accent);
      color: var(--om-accent);
    }

    .om-pill-btn.active {
      background: var(--om-accent);
      border-color: var(--om-accent);
      color: #ffffff;
    }

    .om-info-box {
      padding: 12px 14px;
      border-radius: 11px;
      background: var(--om-accent-soft);
      border: 1px solid var(--om-accent-border);
      font-size: 0.77rem;
      color: var(--om-secondary);
    }

    /* Footer & Buttons */
    .om-footer {
      padding: 14px 24px;
      background: var(--om-surface);
      border-top: 1px solid var(--om-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-shrink: 0;
    }

    .om-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 38px;
      padding: 0 16px;
      border-radius: 9px;
      font-size: 0.81rem;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.15s ease;
      white-space: nowrap;
    }

    .om-btn-primary {
      background: var(--om-accent);
      border-color: var(--om-accent);
      color: #ffffff;
    }
    .om-btn-primary:hover {
      background: var(--om-accent-hover);
      border-color: var(--om-accent-hover);
    }

    .om-btn-ghost {
      background: transparent;
      border-color: var(--om-border);
      color: var(--om-muted);
    }
    .om-btn-ghost:hover {
      background: var(--om-subtle);
      color: var(--om-text);
    }

    @media (max-width: 575.98px) {
      .om-header, .om-body, .om-footer {
        padding-left: 16px;
        padding-right: 16px;
      }
      .om-tile-grid-3 {
        grid-template-columns: 1fr;
      }
    }
  `],
  template: `
  <!-- 1. MODAL TẠO HỢP ĐỒNG THUÊ DÀI HẠN (3-STEP WIZARD: THÔNG TIN -> ĐIỀU KHOẢN -> KÝ KẾT) -->
  <div class="om-backdrop" *ngIf="isAddLeaseOpen" (click)="onCloseLease.emit()">
    <div class="om-dialog om-dialog-xl" (click)="$event.stopPropagation()">
      <div class="om-header">
        <div class="d-flex align-items-center gap-3 min-w-0">
          <span class="om-head-ico"><i class="fas fa-file-contract"></i></span>
          <div class="min-w-0">
            <h5 class="om-title">Tạo hợp đồng thuê dài hạn</h5>
            <div class="om-sub">
              <ng-container *ngIf="leaseStep() === 1">Bước 1/3 · Nhập thông tin các bên, phòng cho thuê, giá thuê và biểu phí điện nước.</ng-container>
              <ng-container *ngIf="leaseStep() === 2">Bước 2/3 · Rà soát điều khoản pháp lý, nội quy, bàn giao tài sản và xác nhận chấp nhận.</ng-container>
              <ng-container *ngIf="leaseStep() === 3">Bước 3/3 · Xác nhận thông tin tổng hợp và ký chữ ký điện tử Bên A &amp; Bên B.</ng-container>
            </div>
          </div>
        </div>
        <button type="button" class="om-close" (click)="onCloseLease.emit()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>

      <!-- 3-STEP GUIDED STEPPER BAR -->
      <div class="om-stepper">
        <button type="button" class="om-step-item"
          [class.active]="leaseStep() === 1"
          [class.done]="leaseStep() > 1"
          (click)="goToLeaseStep(1)">
          <span class="om-step-circle">
            <i *ngIf="leaseStep() > 1" class="fas fa-check"></i>
            <span *ngIf="leaseStep() <= 1">1</span>
          </span>
          <div class="min-w-0">
            <div class="om-step-lbl text-truncate">1. Nhập thông tin</div>
            <div class="om-step-desc text-truncate">Các bên, phòng &amp; biểu phí</div>
          </div>
        </button>

        <button type="button" class="om-step-item"
          [class.active]="leaseStep() === 2"
          [class.done]="leaseStep() > 2"
          (click)="goToLeaseStep(2)">
          <span class="om-step-circle">
            <i *ngIf="leaseStep() > 2" class="fas fa-check"></i>
            <span *ngIf="leaseStep() <= 2">2</span>
          </span>
          <div class="min-w-0">
            <div class="om-step-lbl text-truncate">2. Điều khoản &amp; Nội quy</div>
            <div class="om-step-desc text-truncate">Đọc và xác nhận đồng ý</div>
          </div>
        </button>

        <button type="button" class="om-step-item"
          [class.active]="leaseStep() === 3"
          [class.locked]="!leaseTermsAccepted()"
          (click)="goToLeaseStep(3)">
          <span class="om-step-circle">
            <i *ngIf="leaseStep() === 3" class="fas fa-pen-nib"></i>
            <span *ngIf="leaseStep() !== 3">3</span>
          </span>
          <div class="min-w-0">
            <div class="om-step-lbl text-truncate">3. Trang ký hợp đồng</div>
            <div class="om-step-desc text-truncate">Chữ ký điện tử Bên A &amp; B</div>
          </div>
        </button>
      </div>

      <div class="om-body" style="padding: 18px 24px;">
        <div *ngIf="leaseStepError()" class="om-alert-err mb-3">
          <i class="fas fa-circle-exclamation"></i>
          <span>{{ leaseStepError() }}</span>
        </div>

        <!-- ==================== STEP 1: NHẬP THÔNG TIN ==================== -->
        <div *ngIf="leaseStep() === 1" class="row g-3 align-items-stretch">
          <div class="col-12 col-lg-6">
            <div class="om-card h-100">
              <div class="om-sec-head">
                <span class="om-sec-num">01</span>
                <span class="om-sec-title">Thông tin các bên &amp; phòng thuê</span>
              </div>
              <div class="row g-2">
                <div class="col-12 col-sm-6">
                  <label class="om-label">Mã hợp đồng <span class="om-req">*</span></label>
                  <input type="text" class="om-input font-monospace" [(ngModel)]="leaseForm.contractCode" name="contractCode" placeholder="VD: HD-2026-001" required>
                </div>
                <div class="col-12 col-sm-6">
                  <label class="om-label">Phòng cho thuê <span class="om-req">*</span></label>
                  <select class="om-select" [(ngModel)]="leaseForm.roomNumber" name="roomNumber" (ngModelChange)="onLeaseRoomSelected()" required>
                    <option value="">-- Chọn phòng --</option>
                    <option *ngFor="let r of rooms" [value]="r.roomNumber">Phòng {{ r.roomNumber }} ({{ r.roomType }})</option>
                  </select>
                </div>
                <div class="col-12 col-sm-6">
                  <label class="om-label">Tên khách thuê (Bên B) <span class="om-req">*</span></label>
                  <input type="text" class="om-input" [(ngModel)]="leaseForm.tenantName" name="tenantName" placeholder="VD: Nguyễn Văn An" required>
                </div>
                <div class="col-12 col-sm-6">
                  <label class="om-label">Số điện thoại Bên B <span class="om-req">*</span></label>
                  <input type="tel" class="om-input font-monospace" [(ngModel)]="leaseForm.phone" name="phone" placeholder="VD: 0901234567" required>
                </div>
                <div class="col-12 col-sm-6">
                  <label class="om-label">Số CCCD / CMND / Hộ chiếu</label>
                  <input type="text" class="om-input font-monospace" [(ngModel)]="leaseForm.identityCard" name="identityCard" placeholder="VD: 079098001234">
                </div>
                <div class="col-12 col-sm-6">
                  <label class="om-label">Số người lưu trú</label>
                  <input type="number" min="1" max="10" class="om-input font-monospace" [(ngModel)]="leaseForm.occupantsCount" name="occupantsCount">
                </div>
                <div class="col-12">
                  <label class="om-label">Địa chỉ thường trú Bên B</label>
                  <input type="text" class="om-input" [(ngModel)]="leaseForm.tenantAddress" name="tenantAddress" placeholder="VD: 123 Lê Lợi, Quận 1, TP. Hồ Chí Minh">
                </div>
                <div class="col-12 col-sm-6">
                  <label class="om-label">Đại diện cho thuê (Bên A)</label>
                  <input type="text" class="om-input" [(ngModel)]="leaseForm.landlordName" name="landlordName" placeholder="Tên chủ cơ sở / quản lý">
                </div>
                <div class="col-12 col-sm-6">
                  <label class="om-label">SĐT đại diện Bên A</label>
                  <input type="tel" class="om-input font-monospace" [(ngModel)]="leaseForm.landlordPhone" name="landlordPhone" placeholder="0909...">
                </div>
              </div>
            </div>
          </div>

          <div class="col-12 col-lg-6">
            <div class="om-card h-100 d-flex flex-column justify-content-between">
              <div>
                <div class="om-sec-head">
                  <span class="om-sec-num">02</span>
                  <span class="om-sec-title">Giá thuê, kỳ hạn &amp; đơn giá điện nước</span>
                </div>
                <div class="row g-2">
                  <div class="col-6">
                    <label class="om-label">Tiền thuê / tháng <span class="om-req">*</span></label>
                    <div class="om-input-wrap">
                      <input type="number" class="om-input font-monospace" style="padding-right: 32px; font-weight: 600;" [(ngModel)]="leaseForm.monthlyRent" name="monthlyRent" required>
                      <span class="om-unit">đ</span>
                    </div>
                  </div>
                  <div class="col-6">
                    <label class="om-label">Tiền đặt cọc</label>
                    <div class="om-input-wrap">
                      <input type="number" class="om-input font-monospace" style="padding-right: 32px;" [(ngModel)]="leaseForm.depositAmount" name="depositAmount">
                      <span class="om-unit">đ</span>
                    </div>
                  </div>
                  <div class="col-6">
                    <label class="om-label">Chu kỳ đóng tiền</label>
                    <select class="om-select" [(ngModel)]="leaseForm.paymentCycleMonths" name="paymentCycleMonths">
                      <option [ngValue]="1">Hàng tháng (1 tháng/lần)</option>
                      <option [ngValue]="3">Theo quý (3 tháng/lần)</option>
                      <option [ngValue]="6">6 tháng/lần</option>
                      <option [ngValue]="12">1 năm/lần</option>
                    </select>
                  </div>
                  <div class="col-6">
                    <label class="om-label">Hạn thanh toán (ngày hàng tháng)</label>
                    <input type="number" min="1" max="28" class="om-input font-monospace" [(ngModel)]="leaseForm.paymentDueDay" name="paymentDueDay">
                  </div>
                  <div class="col-6">
                    <label class="om-label">Ngày bắt đầu <span class="om-req">*</span></label>
                    <input type="date" class="om-input font-monospace" [(ngModel)]="leaseForm.startDate" name="startDate" required>
                  </div>
                  <div class="col-6">
                    <label class="om-label">Ngày kết thúc <span class="om-req">*</span></label>
                    <input type="date" class="om-input font-monospace" [(ngModel)]="leaseForm.endDate" name="endDate" required>
                  </div>
                  <div class="col-12">
                    <div class="d-flex flex-wrap align-items-center gap-1 py-1">
                      <span style="font-size: 0.71rem; color: var(--om-muted); margin-right: 4px;">Thời hạn nhanh:</span>
                      <button type="button" class="om-rule-chip" (click)="applyLeaseDurationMonths(3)">3 tháng</button>
                      <button type="button" class="om-rule-chip" (click)="applyLeaseDurationMonths(6)">6 tháng</button>
                      <button type="button" class="om-rule-chip" (click)="applyLeaseDurationMonths(12)">12 tháng</button>
                    </div>
                  </div>
                  <div class="col-4">
                    <label class="om-label">Giá điện (đ/kWh)</label>
                    <input type="number" class="om-input font-monospace" [(ngModel)]="leaseForm.electricityRate" name="electricityRate">
                  </div>
                  <div class="col-4">
                    <label class="om-label">Giá nước (đ/m³)</label>
                    <input type="number" class="om-input font-monospace" [(ngModel)]="leaseForm.waterRate" name="waterRate">
                  </div>
                  <div class="col-4">
                    <label class="om-label">Phí DV/Wifi (đ/th)</label>
                    <input type="number" class="om-input font-monospace" [(ngModel)]="leaseForm.serviceFee" name="serviceFee">
                  </div>
                </div>
              </div>

              <div class="mt-3 pt-2" style="border-top: 1px solid var(--om-border); font-size: 0.73rem; color: var(--om-muted);">
                <i class="fas fa-arrow-right-long me-1" style="color: var(--om-accent);"></i>
                Sau khi nhập xong thông tin, chuyển sang <strong>Bước 2</strong> để xem &amp; chấp nhận điều khoản trước khi ký kết.
              </div>
            </div>
          </div>
        </div>

        <!-- ==================== STEP 2: ĐIỀU KHOẢN & CHẤP NHẬN ==================== -->
        <div *ngIf="leaseStep() === 2" class="row g-3 align-items-stretch">
          <div class="col-12 col-lg-6">
            <div class="om-card h-100 d-flex flex-column gap-2">
              <div class="om-sec-head">
                <span class="om-sec-num">01</span>
                <span class="om-sec-title">Quy định cọc, nội quy &amp; bàn giao tài sản</span>
              </div>

              <div class="row g-2">
                <div class="col-12 col-sm-5">
                  <label class="om-label">Báo trước khi trả phòng</label>
                  <div class="om-input-wrap">
                    <input type="number" min="0" max="90" class="om-input font-monospace" style="padding-right: 44px;" [(ngModel)]="leaseForm.noticePeriodDays" name="noticePeriodDays">
                    <span class="om-unit">ngày</span>
                  </div>
                </div>
                <div class="col-12 col-sm-7">
                  <label class="om-label">Quy định hoàn / giữ cọc</label>
                  <input type="text" class="om-input" [(ngModel)]="leaseForm.depositPolicy" name="depositPolicy" placeholder="Hoàn 100% cọc khi thanh lý đúng hạn...">
                </div>
              </div>

              <div>
                <label class="om-label">Nội quy lưu trú áp dụng (chọn nhanh hoặc chỉnh sửa)</label>
                <div class="d-flex flex-wrap gap-1 mb-2">
                  <button *ngFor="let rule of quickHouseRules" type="button"
                    class="om-rule-chip"
                    [class.active]="hasLeaseRule(rule)"
                    (click)="toggleLeaseRule(rule)">
                    <i class="fas" [ngClass]="hasLeaseRule(rule) ? 'fa-check' : 'fa-plus'" style="font-size: 0.64rem;"></i>
                    <span>{{ rule }}</span>
                  </button>
                </div>
                <textarea class="om-textarea" rows="3" [(ngModel)]="leaseForm.houseRules" name="houseRules" placeholder="Quy định giờ giấc, PCCC, thú cưng, tiếp khách..."></textarea>
              </div>

              <div class="flex-grow-1 d-flex flex-column">
                <label class="om-label">Danh mục nội thất &amp; tài sản bàn giao kèm phòng</label>
                <textarea class="om-textarea flex-grow-1" rows="3" [(ngModel)]="leaseForm.handoverAssets" name="handoverAssets" placeholder="VD: 01 Giường, 01 Điều hòa, 01 Tủ quần áo, 01 Bình nóng lạnh, 01 Bộ chìa khóa..."></textarea>
              </div>
            </div>
          </div>

          <div class="col-12 col-lg-6">
            <div class="om-card h-100 d-flex flex-column justify-content-between gap-3">
              <div class="d-flex flex-column flex-grow-1">
                <div class="om-sec-head" style="justify-content: space-between;">
                  <div class="d-flex align-items-center gap-2">
                    <span class="om-sec-num">02</span>
                    <span class="om-sec-title">Điều khoản pháp lý &amp; cam kết hai bên</span>
                  </div>
                  <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none"
                    style="font-size: 0.72rem; font-weight: 600; color: var(--om-accent);"
                    (click)="fillDefaultLeaseTerms()">
                    <i class="fas fa-wand-magic-sparkles me-1"></i>Nạp mẫu chuẩn
                  </button>
                </div>

                <textarea class="om-textarea flex-grow-1" rows="7" [(ngModel)]="leaseForm.termsAndConditions" name="termsAndConditions" placeholder="Nhập các điều khoản thanh toán, bồi thường hư hỏng, chấm dứt hợp đồng trước hạn..."></textarea>
              </div>

              <!-- Mandatory Terms Acceptance Box -->
              <div class="om-consent-box" [class.checked]="leaseTermsAccepted()" (click)="toggleLeaseTermsAccepted()">
                <span class="om-consent-check">
                  <i *ngIf="leaseTermsAccepted()" class="fas fa-check"></i>
                </span>
                <div style="font-size: 0.78rem; line-height: 1.45; color: var(--om-text);">
                  <strong>Xác nhận chấp nhận điều khoản hợp đồng <span class="om-req">*</span></strong>
                  <div style="font-size: 0.72rem; color: var(--om-muted); margin-top: 2px;">
                    Bên A (<strong>{{ leaseForm.landlordName || 'Chủ cơ sở' }}</strong>) và Bên B (<strong>{{ leaseForm.tenantName || 'Khách thuê' }}</strong>) xác nhận đã đọc kỹ, thống nhất và đồng ý toàn bộ điều khoản, biểu phí, nội quy lưu trú và danh mục bàn giao trên trước khi tiến hành ký kết.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ==================== STEP 3: TRANG KÝ KẾT HỢP ĐỒNG ==================== -->
        <div *ngIf="leaseStep() === 3" class="d-flex flex-column gap-3">
          <!-- Compact Summary Strip -->
          <div class="om-sign-summary">
            <div class="d-flex flex-wrap align-items-center gap-3">
              <div>
                <div style="font-size: 0.68rem; color: var(--om-muted); text-transform: uppercase; font-weight: 700;">Mã hợp đồng</div>
                <div class="font-monospace fw-bold" style="font-size: 0.86rem; color: var(--om-accent);">{{ leaseForm.contractCode }}</div>
              </div>
              <div style="height: 28px; width: 1px; background: var(--om-border);"></div>
              <div>
                <div style="font-size: 0.68rem; color: var(--om-muted); text-transform: uppercase; font-weight: 700;">Phòng &amp; Thời hạn</div>
                <div style="font-size: 0.82rem; font-weight: 600; color: var(--om-text);">
                  Phòng #{{ leaseForm.roomNumber }} · {{ leaseForm.startDate }} → {{ leaseForm.endDate }}
                </div>
              </div>
              <div style="height: 28px; width: 1px; background: var(--om-border);"></div>
              <div>
                <div style="font-size: 0.68rem; color: var(--om-muted); text-transform: uppercase; font-weight: 700;">Giá thuê / Cọc</div>
                <div class="font-monospace" style="font-size: 0.82rem; font-weight: 700; color: var(--om-text);">
                  {{ (leaseForm.monthlyRent || 0) | number:'1.0-0' }}đ/tháng · Cọc {{ (leaseForm.depositAmount || 0) | number:'1.0-0' }}đ
                </div>
              </div>
            </div>
            <span class="om-rule-chip active" style="cursor: default;">
              <i class="fas fa-circle-check"></i>
              <span>Đã chấp nhận điều khoản</span>
            </span>
          </div>

          <!-- Dual Electronic Signature Pads -->
          <div class="row g-3">
            <!-- Bên A Signature -->
            <div class="col-12 col-lg-6">
              <div class="om-card h-100 d-flex flex-column gap-2">
                <div class="d-flex align-items-center justify-content-between gap-2">
                  <div>
                    <div style="font-size: 0.78rem; font-weight: 700; text-transform: uppercase; color: var(--om-secondary);">
                      Đại diện Bên A (Bên cho thuê) <span class="om-req">*</span>
                    </div>
                    <div style="font-size: 0.74rem; color: var(--om-muted);">{{ leaseForm.landlordName || 'Chủ cơ sở lưu trú' }}</div>
                  </div>
                  <span class="om-rule-chip" [class.active]="landlordSigned()" style="cursor: default;">
                    <i class="fas" [ngClass]="landlordSigned() ? 'fa-check' : 'fa-pen'"></i>
                    <span>{{ landlordSigned() ? 'Đã ký' : 'Chưa ký' }}</span>
                  </span>
                </div>

                <div class="om-sign-pad-wrap" [class.signed]="landlordSigned()">
                  <canvas #landlordCanvas width="440" height="158" class="om-sign-canvas"
                    (pointerdown)="onSignPointerDown($event, 'landlord')"
                    (pointermove)="onSignPointerMove($event, 'landlord')"
                    (pointerup)="onSignPointerUp('landlord')"
                    (pointerleave)="onSignPointerUp('landlord')"></canvas>
                  <div class="om-sign-baseline"></div>
                  <div class="om-sign-placeholder" *ngIf="!landlordSigned()">
                    <i class="fas fa-signature" style="font-size: 1.25rem; opacity: 0.55;"></i>
                    <span>Ký trực tiếp bằng chuột hoặc cảm ứng</span>
                  </div>
                </div>

                <div class="d-flex align-items-center justify-content-between gap-2">
                  <button type="button" class="om-rule-chip" (click)="autoSignParty('landlord')">
                    <i class="fas fa-wand-magic-sparkles"></i>
                    <span>Ký nhanh theo tên</span>
                  </button>
                  <button type="button" class="om-rule-chip" (click)="clearSignature('landlord')">
                    <i class="fas fa-eraser"></i>
                    <span>Xóa ký lại</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Bên B Signature -->
            <div class="col-12 col-lg-6">
              <div class="om-card h-100 d-flex flex-column gap-2">
                <div class="d-flex align-items-center justify-content-between gap-2">
                  <div>
                    <div style="font-size: 0.78rem; font-weight: 700; text-transform: uppercase; color: var(--om-secondary);">
                      Đại diện Bên B (Khách thuê phòng) <span class="om-req">*</span>
                    </div>
                    <div style="font-size: 0.74rem; color: var(--om-muted);">{{ leaseForm.tenantName }} · {{ leaseForm.phone }}</div>
                  </div>
                  <span class="om-rule-chip" [class.active]="tenantSigned()" style="cursor: default;">
                    <i class="fas" [ngClass]="tenantSigned() ? 'fa-check' : 'fa-pen'"></i>
                    <span>{{ tenantSigned() ? 'Đã ký' : 'Chưa ký' }}</span>
                  </span>
                </div>

                <div class="om-sign-pad-wrap" [class.signed]="tenantSigned()">
                  <canvas #tenantCanvas width="440" height="158" class="om-sign-canvas"
                    (pointerdown)="onSignPointerDown($event, 'tenant')"
                    (pointermove)="onSignPointerMove($event, 'tenant')"
                    (pointerup)="onSignPointerUp('tenant')"
                    (pointerleave)="onSignPointerUp('tenant')"></canvas>
                  <div class="om-sign-baseline"></div>
                  <div class="om-sign-placeholder" *ngIf="!tenantSigned()">
                    <i class="fas fa-signature" style="font-size: 1.25rem; opacity: 0.55;"></i>
                    <span>Ký trực tiếp bằng chuột hoặc cảm ứng</span>
                  </div>
                </div>

                <div class="d-flex align-items-center justify-content-between gap-2">
                  <button type="button" class="om-rule-chip" (click)="autoSignParty('tenant')">
                    <i class="fas fa-wand-magic-sparkles"></i>
                    <span>Ký nhanh theo tên</span>
                  </button>
                  <button type="button" class="om-rule-chip" (click)="clearSignature('tenant')">
                    <i class="fas fa-eraser"></i>
                    <span>Xóa ký lại</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- STEP-AWARE STICKY FOOTER -->
      <div class="om-footer">
        <span style="font-size: 0.74rem; color: var(--om-muted);">
          <ng-container *ngIf="leaseStep() === 1">Bước 1/3 · Hoàn tất thông tin cơ bản để chuyển sang điều khoản</ng-container>
          <ng-container *ngIf="leaseStep() === 2">Bước 2/3 · Vui lòng tích chấp nhận điều khoản để mở trang ký kết</ng-container>
          <ng-container *ngIf="leaseStep() === 3">Bước 3/3 · Chữ ký điện tử sẽ được lưu và hiển thị trên bản in PDF hợp đồng</ng-container>
        </span>

        <div class="d-flex align-items-center gap-2">
          <button *ngIf="leaseStep() === 1" type="button" class="om-btn om-btn-ghost" (click)="onCloseLease.emit()">Hủy</button>
          <button *ngIf="leaseStep() > 1" type="button" class="om-btn om-btn-ghost" (click)="goToLeaseStep(leaseStep() === 3 ? 2 : 1)">
            <i class="fas fa-arrow-left"></i>
            <span>{{ leaseStep() === 3 ? 'Quay lại điều khoản' : 'Quay lại thông tin' }}</span>
          </button>

          <button *ngIf="leaseStep() === 1" type="button" class="om-btn om-btn-primary" (click)="goToLeaseStep(2)">
            <span>Tiếp tục: Điều khoản</span>
            <i class="fas fa-arrow-right"></i>
          </button>

          <button *ngIf="leaseStep() === 2" type="button" class="om-btn om-btn-primary"
                  [disabled]="!leaseTermsAccepted()"
                  (click)="goToLeaseStep(3)">
            <i class="fas fa-file-signature"></i>
            <span>Chấp nhận &amp; Sang trang ký</span>
          </button>

          <button *ngIf="leaseStep() === 3" type="button" class="om-btn om-btn-primary"
                  (click)="finalizeAndSubmitLease()">
            <i class="fas fa-check-double"></i>
            <span>Hoàn tất ký &amp; lưu hợp đồng</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- 2. MODAL BÁO CÁO SỬA CHỮA THIẾT BỊ -->
  <div class="om-backdrop" *ngIf="isAddMaintenanceOpen" (click)="onCloseMaintenance.emit()">
    <div class="om-dialog om-dialog-sm" (click)="$event.stopPropagation()">
      <div class="om-header">
        <div class="d-flex align-items-center gap-3 min-w-0">
          <span class="om-head-ico"><i class="fas fa-screwdriver-wrench"></i></span>
          <div class="min-w-0">
            <h5 class="om-title">Báo cáo sửa chữa thiết bị</h5>
            <div class="om-sub">Ghi nhận sự cố kỹ thuật tại phòng để bộ phận bảo trì kiểm tra và xử lý.</div>
          </div>
        </div>
        <button type="button" class="om-close" (click)="onCloseMaintenance.emit()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>

      <div class="om-body">
        <form id="maintenanceCreateForm" (ngSubmit)="onSubmitMaintenance.emit(maintenanceForm)">
          <div class="om-card">
            <div class="row g-3">
              <div class="col-12 col-sm-6">
                <label class="om-label">Phòng gặp sự cố <span class="om-req">*</span></label>
                <select class="om-select" [(ngModel)]="maintenanceForm.roomNumber" name="mRoom" required>
                  <option value="">-- Chọn phòng --</option>
                  <option *ngFor="let r of rooms" [value]="r.roomNumber">Phòng {{ r.roomNumber }}</option>
                </select>
              </div>

              <div class="col-12 col-sm-6">
                <label class="om-label">Danh mục sửa chữa</label>
                <select class="om-select" [(ngModel)]="maintenanceForm.category" name="mCat">
                  <option value="ĐIỆN - NƯỚC">Điện - Nước</option>
                  <option value="ĐIỀU HÒA - MÁY LẠNH">Điều hòa / Máy lạnh</option>
                  <option value="KHÓA CỬA - AN NINH">Khóa cửa / Smart Lock</option>
                  <option value="NỘI THẤT - GIƯỜNG">Nội thất / Giường đệm</option>
                  <option value="INTERNET - TV">Internet / TV</option>
                </select>
              </div>

              <div class="col-12 col-sm-6">
                <label class="om-label">Mức độ ưu tiên</label>
                <select class="om-select" [(ngModel)]="maintenanceForm.priority" name="mPriority">
                  <option value="EMERGENCY">Khẩn cấp (Cần xử lý ngay)</option>
                  <option value="HIGH">Cao (Trong ngày)</option>
                  <option value="MEDIUM">Trung bình</option>
                  <option value="LOW">Thấp (Bảo dưỡng định kỳ)</option>
                </select>
              </div>

              <div class="col-12 col-sm-6">
                <label class="om-label">Kỹ thuật viên phụ trách</label>
                <input type="text" class="om-input" [(ngModel)]="maintenanceForm.technicianName" name="mTech" placeholder="VD: Anh Hùng - Kỹ thuật điện">
              </div>

              <div class="col-12">
                <label class="om-label">Mô tả chi tiết sự cố <span class="om-req">*</span></label>
                <textarea class="om-textarea" rows="3" [(ngModel)]="maintenanceForm.issueDescription" name="mDesc" placeholder="VD: Vòi nước bồn rửa mặt bị rò rỉ, cần thay gioăng cao su..." required></textarea>
              </div>

              <div class="col-12">
                <label class="om-label">Dự toán chi phí sửa chữa</label>
                <div class="om-input-wrap">
                  <input type="number" class="om-input font-monospace" style="padding-right: 36px; font-weight: 600;" [(ngModel)]="maintenanceForm.costEstimate" name="mCost" placeholder="0" min="0">
                  <span class="om-unit">đ</span>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>

      <div class="om-footer">
        <span style="font-size: 0.74rem; color: var(--om-muted);">Phiếu được ghi nhận ngay vào danh sách bảo trì</span>
        <div class="d-flex align-items-center gap-2">
          <button type="button" class="om-btn om-btn-ghost" (click)="onCloseMaintenance.emit()">Hủy</button>
          <button type="submit" form="maintenanceCreateForm" class="om-btn om-btn-primary">
            <i class="fas fa-paper-plane"></i>
            <span>Gửi phiếu sửa chữa</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- 3. MODAL GHI SỔ QUỸ THU CHI -->
  <div class="om-backdrop" *ngIf="isAddTransactionOpen" (click)="onCloseTransaction.emit()">
    <div class="om-dialog om-dialog-sm" (click)="$event.stopPropagation()">
      <div class="om-header">
        <div class="d-flex align-items-center gap-3 min-w-0">
          <span class="om-head-ico"><i class="fas fa-coins"></i></span>
          <div class="min-w-0">
            <h5 class="om-title">Ghi sổ quỹ thu chi</h5>
            <div class="om-sub">Tạo phiếu thu hoặc phiếu chi nội bộ để đồng bộ dòng tiền vận hành cơ sở.</div>
          </div>
        </div>
        <button type="button" class="om-close" (click)="onCloseTransaction.emit()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>

      <div class="om-body">
        <form id="ledgerTxForm" (ngSubmit)="onSubmitTransaction.emit(transactionForm)">
          <div class="om-card">
            <div class="row g-3">
              <!-- Transaction Type Toggle Tiles -->
              <div class="col-12">
                <label class="om-label">Loại giao dịch <span class="om-req">*</span></label>
                <div class="om-tile-grid-2">
                  <button type="button" class="om-tile" [class.active]="transactionForm.type === 'INCOME'" (click)="transactionForm.type = 'INCOME'">
                    <i class="fas fa-arrow-trend-up"></i>
                    <span>Khoản thu (Income)</span>
                  </button>
                  <button type="button" class="om-tile" [class.active]="transactionForm.type === 'EXPENSE'" (click)="transactionForm.type = 'EXPENSE'">
                    <i class="fas fa-arrow-trend-down"></i>
                    <span>Khoản chi (Expense)</span>
                  </button>
                </div>
              </div>

              <div class="col-12 col-sm-6">
                <label class="om-label">Hạng mục thu / chi <span class="om-req">*</span></label>
                <input type="text" class="om-input" [(ngModel)]="transactionForm.category" name="tCat" placeholder="Tiền phòng, Vật tư, Tiền điện..." required>
              </div>

              <div class="col-12 col-sm-6">
                <label class="om-label">Số tiền giao dịch <span class="om-req">*</span></label>
                <div class="om-input-wrap">
                  <input type="number" class="om-input font-monospace" style="padding-right: 36px; font-weight: 700;" [(ngModel)]="transactionForm.amount" name="tAmount" placeholder="0" required>
                  <span class="om-unit">đ</span>
                </div>
              </div>

              <div class="col-12">
                <label class="om-label">Hình thức thanh toán trực tuyến (100% Online)</label>
                <div class="om-tile-grid-3">
                  <button type="button" class="om-tile" [class.active]="transactionForm.paymentMethod === 'CHUYỂN KHOẢN' || transactionForm.paymentMethod === 'BANK_TRANSFER'" (click)="transactionForm.paymentMethod = 'BANK_TRANSFER'">
                    <i class="fas fa-qrcode"></i>
                    <span>VietQR / CK</span>
                  </button>
                  <button type="button" class="om-tile" [class.active]="transactionForm.paymentMethod === 'VNPAY' || transactionForm.paymentMethod === 'MOMO'" (click)="transactionForm.paymentMethod = 'VNPAY'">
                    <i class="fas fa-wallet"></i>
                    <span>VNPAY / MoMo</span>
                  </button>
                  <button type="button" class="om-tile" [class.active]="transactionForm.paymentMethod === 'CREDIT_CARD' || transactionForm.paymentMethod === 'THẺ ONLINE'" (click)="transactionForm.paymentMethod = 'CREDIT_CARD'">
                    <i class="fas fa-credit-card"></i>
                    <span>Thẻ Online</span>
                  </button>
                </div>
              </div>

              <div class="col-12">
                <label class="om-label">Nội dung / Ghi chú giao dịch</label>
                <input type="text" class="om-input" [(ngModel)]="transactionForm.description" name="tDesc" placeholder="VD: Khách đặt cọc phòng, Thanh toán hóa đơn điện nước...">
              </div>
            </div>
          </div>
        </form>
      </div>

      <div class="om-footer">
        <span style="font-size: 0.74rem; color: var(--om-muted);">Tự động cập nhật vào Sổ quỹ &amp; Thống kê</span>
        <div class="d-flex align-items-center gap-2">
          <button type="button" class="om-btn om-btn-ghost" (click)="onCloseTransaction.emit()">Hủy</button>
          <button type="submit" form="ledgerTxForm" class="om-btn om-btn-primary">
            <i class="fas fa-check"></i>
            <span>Ghi vào sổ quỹ</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- 4. MODAL TẠO MÃ VOUCHER / PROMOTION (WIDE 2-COLUMN CALM LUXURY) -->
  <div class="om-backdrop" *ngIf="isAddVoucherOpen" (click)="onCloseVoucher.emit()">
    <div class="om-dialog" style="width: min(980px, 95vw); max-height: 92vh;" (click)="$event.stopPropagation()">
      <div class="om-header">
        <div class="d-flex align-items-center gap-3 min-w-0">
          <span class="om-head-ico"><i class="fas fa-ticket"></i></span>
          <div class="min-w-0">
            <h5 class="om-title">Tạo mã voucher khuyến mãi</h5>
            <div class="om-sub">Thiết lập mã ưu đãi, phạm vi phòng áp dụng, thời hạn và hạn mức sử dụng cho cơ sở.</div>
          </div>
        </div>
        <button type="button" class="om-close" (click)="onCloseVoucher.emit()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>

      <div class="om-body" style="padding: 18px 24px;">
        <form id="voucherCreateForm" (ngSubmit)="onSubmitVoucher.emit(voucherForm)">
          <div class="row g-3 align-items-stretch">
            <!-- LEFT COLUMN: 01 · THÔNG TIN MÃ & PHẠM VI ÁP DỤNG -->
            <div class="col-12 col-lg-6">
              <div class="om-card h-100 d-flex flex-column justify-content-between gap-3">
                <div>
                  <div class="om-sec-head">
                    <span class="om-sec-num">01</span>
                    <span class="om-sec-title">Thông tin mã &amp; phạm vi áp dụng</span>
                  </div>

                  <div class="row g-3">
                    <div class="col-12 col-sm-7">
                      <div class="d-flex align-items-center justify-content-between mb-1">
                        <label class="om-label m-0">Mã code voucher <span class="om-req">*</span></label>
                        <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none"
                                style="font-size: 0.71rem; font-weight: 600; color: var(--om-accent);"
                                (click)="generateVoucherCode()">
                          <i class="fas fa-wand-magic-sparkles me-1"></i>Tạo nhanh
                        </button>
                      </div>
                      <input type="text" class="om-input text-uppercase font-monospace" style="font-weight: 700; letter-spacing: 0.04em;" [(ngModel)]="voucherForm.code" name="vCode" placeholder="VD: SUMMERVIP2026" required>
                    </div>

                    <div class="col-12 col-sm-5">
                      <label class="om-label">% Giảm giá <span class="om-req">*</span></label>
                      <div class="om-input-wrap">
                        <input type="number" min="1" max="90" class="om-input font-monospace" style="padding-right: 34px; font-weight: 700;" [(ngModel)]="voucherForm.discountPercent" name="vDiscount" placeholder="15" required>
                        <span class="om-unit">%</span>
                      </div>
                    </div>

                    <!-- Quick Discount Presets -->
                    <div class="col-12">
                      <div class="d-flex flex-wrap align-items-center gap-1">
                        <span style="font-size: 0.71rem; color: var(--om-muted); margin-right: 4px;">Mức phổ biến:</span>
                        <button *ngFor="let pct of [5, 10, 15, 20, 30]" type="button" class="om-rule-chip"
                                [class.active]="Number(voucherForm.discountPercent) === pct"
                                (click)="voucherForm.discountPercent = pct">
                          -{{ pct }}%
                        </button>
                      </div>
                    </div>

                    <!-- Scope Selector -->
                    <div class="col-12">
                      <label class="om-label mb-2">Phạm vi áp dụng mã voucher</label>
                      <div class="om-tile-grid-3">
                        <div class="om-tile om-tile-stack" [class.active]="voucherForm.scopeType === 'ALL_ROOMS'" (click)="setScopeType('ALL_ROOMS')">
                          <span>Toàn bộ phòng</span>
                          <span class="om-tile-sub">Tất cả cơ sở</span>
                        </div>
                        <div class="om-tile om-tile-stack" [class.active]="voucherForm.scopeType === 'SPECIFIC_ROOMS'" (click)="setScopeType('SPECIFIC_ROOMS')">
                          <span>Từng phòng lẻ</span>
                          <span class="om-tile-sub">Chọn số phòng</span>
                        </div>
                        <div class="om-tile om-tile-stack" [class.active]="voucherForm.scopeType === 'SPECIFIC_ROOM_TYPES'" (click)="setScopeType('SPECIFIC_ROOM_TYPES')">
                          <span>Theo hạng phòng</span>
                          <span class="om-tile-sub">Chọn loại phòng</span>
                        </div>
                      </div>
                    </div>

                    <!-- Specific Rooms List -->
                    <div class="col-12" *ngIf="voucherForm.scopeType === 'SPECIFIC_ROOMS'">
                      <div class="pt-2" style="border-top: 1px solid var(--om-border);">
                        <div class="d-flex align-items-center justify-content-between mb-2" style="font-size: 0.73rem;">
                          <span style="color: var(--om-muted); font-weight: 600;">Chọn các phòng được áp dụng</span>
                          <span style="color: var(--om-accent); font-weight: 700;">Đã chọn: {{ (voucherForm.selectedRoomNumbers || []).length }} phòng</span>
                        </div>
                        <div *ngIf="rooms.length === 0" style="font-size: 0.76rem; color: var(--om-muted); text-align: center; padding: 10px 0;">
                          Cơ sở hiện chưa có phòng nào được tạo.
                        </div>
                        <div class="row g-2" style="max-height: 140px; overflow-y: auto;" *ngIf="rooms.length > 0">
                          <div class="col-12 col-sm-6" *ngFor="let r of rooms">
                            <div class="om-check-row" [class.active]="isRoomSelected(r.roomNumber)" (click)="toggleRoomSelection(r.roomNumber)">
                              <span class="om-check-box"><i class="fas fa-check"></i></span>
                              <div class="min-w-0">
                                <div class="text-truncate" style="font-size: 0.78rem; font-weight: 600; color: var(--om-text);">Phòng {{ r.roomNumber }}</div>
                                <div class="text-truncate" style="font-size: 0.68rem; color: var(--om-muted);">{{ r.roomType }} · {{ r.basePrice | number }}đ</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <!-- Specific Room Types Pills -->
                    <div class="col-12" *ngIf="voucherForm.scopeType === 'SPECIFIC_ROOM_TYPES'">
                      <div class="pt-2" style="border-top: 1px solid var(--om-border);">
                        <div class="d-flex align-items-center justify-content-between mb-2" style="font-size: 0.73rem;">
                          <span style="color: var(--om-muted); font-weight: 600;">Chọn các hạng phòng áp dụng</span>
                          <span style="color: var(--om-accent); font-weight: 700;">Đã chọn: {{ (voucherForm.selectedRoomTypes || []).length }} loại</span>
                        </div>
                        <div class="d-flex flex-wrap gap-2" style="max-height: 130px; overflow-y: auto;" *ngIf="getEffectiveRoomTypes().length > 0">
                          <button *ngFor="let rt of getEffectiveRoomTypes()" type="button" class="om-pill-btn"
                                  [class.active]="isRoomTypeSelected(rt.name)" (click)="toggleRoomTypeSelection(rt.name)">
                            <i class="fas" [ngClass]="isRoomTypeSelected(rt.name) ? 'fa-check' : 'fa-plus'"></i>
                            <span>{{ rt.name }}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Live Voucher Ticket Preview -->
                <div class="om-voucher-ticket">
                  <div class="min-w-0">
                    <div class="d-flex align-items-center gap-2 mb-1">
                      <span class="om-voucher-code-pill">
                        <i class="fas fa-ticket"></i>
                        <span>{{ (voucherForm.code || 'SUMMERVIP2026') | uppercase }}</span>
                      </span>
                      <span style="font-size: 0.7rem; color: var(--om-muted); font-weight: 600;">
                        {{ getVoucherScopeSummary() }}
                      </span>
                    </div>
                    <div style="font-size: 0.72rem; color: var(--om-secondary); line-height: 1.4;">
                      Đơn từ <strong>{{ (voucherForm.minBookingValue || 0) | number:'1.0-0' }}đ</strong>
                      <ng-container *ngIf="(voucherForm.maxDiscount || 0) > 0">
                        · Giảm tối đa <strong>{{ voucherForm.maxDiscount | number:'1.0-0' }}đ</strong>
                      </ng-container>
                    </div>
                  </div>
                  <div class="text-end flex-shrink-0">
                    <div class="om-voucher-pct">-{{ voucherForm.discountPercent || 0 }}%</div>
                    <div style="font-size: 0.68rem; color: var(--om-muted); margin-top: 2px;">
                      {{ voucherForm.usageLimitType === 'LIMITED' ? ((voucherForm.maxUsageCount || 0) + ' lượt') : 'Không giới hạn' }}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- RIGHT COLUMN: 02 · THỜI HẠN, HẠN MỨC & ĐIỀU KIỆN -->
            <div class="col-12 col-lg-6">
              <div class="om-card h-100 d-flex flex-column justify-content-between gap-3">
                <div>
                  <div class="om-sec-head">
                    <span class="om-sec-num">02</span>
                    <span class="om-sec-title">Thời hạn, hạn mức &amp; điều kiện</span>
                  </div>

                  <div class="row g-3">
                    <div class="col-6">
                      <label class="om-label">Hiệu lực từ ngày <span class="om-req">*</span></label>
                      <input type="date" class="om-input font-monospace" [(ngModel)]="voucherForm.validFrom" name="vFrom" required>
                    </div>
                    <div class="col-6">
                      <label class="om-label">Hết hạn đến ngày <span class="om-req">*</span></label>
                      <input type="date" class="om-input font-monospace" [(ngModel)]="voucherForm.validUntil" name="vUntil" required>
                    </div>

                    <!-- Quick Duration Presets -->
                    <div class="col-12">
                      <div class="d-flex flex-wrap align-items-center gap-1">
                        <span style="font-size: 0.71rem; color: var(--om-muted); margin-right: 4px;">Hạn nhanh:</span>
                        <button type="button" class="om-rule-chip" (click)="applyVoucherDuration(7)">7 ngày</button>
                        <button type="button" class="om-rule-chip" (click)="applyVoucherDuration(15)">15 ngày</button>
                        <button type="button" class="om-rule-chip" (click)="applyVoucherDuration(30)">30 ngày</button>
                        <button type="button" class="om-rule-chip" (click)="applyVoucherDuration(90)">90 ngày</button>
                      </div>
                    </div>

                    <div class="col-12">
                      <label class="om-label mb-2">Giới hạn lượt sử dụng</label>
                      <div class="om-tile-grid-2">
                        <div class="om-tile om-tile-stack" [class.active]="voucherForm.usageLimitType === 'UNLIMITED'" (click)="setUsageLimitType('UNLIMITED')">
                          <span>Không giới hạn</span>
                          <span class="om-tile-sub">Dùng tự do trong thời hạn</span>
                        </div>
                        <div class="om-tile om-tile-stack" [class.active]="voucherForm.usageLimitType === 'LIMITED'" (click)="setUsageLimitType('LIMITED')">
                          <span>Giới hạn số lượng</span>
                          <span class="om-tile-sub">Hết lượt tự động đóng</span>
                        </div>
                      </div>
                    </div>

                    <div class="col-12" *ngIf="voucherForm.usageLimitType === 'LIMITED'">
                      <label class="om-label">Tổng số lượt phát hành <span class="om-req">*</span></label>
                      <div class="om-input-wrap">
                        <input type="number" min="1" class="om-input font-monospace" style="padding-right: 48px;" [(ngModel)]="voucherForm.maxUsageCount" name="vMaxUsage" placeholder="VD: 50" required>
                        <span class="om-unit">lượt</span>
                      </div>
                    </div>

                    <div class="col-6">
                      <label class="om-label">Đơn tối thiểu áp dụng</label>
                      <div class="om-input-wrap">
                        <input type="number" min="0" step="50000" class="om-input font-monospace" style="padding-right: 34px;" [(ngModel)]="voucherForm.minBookingValue" name="vMinBooking" placeholder="500000">
                        <span class="om-unit">đ</span>
                      </div>
                    </div>

                    <div class="col-6">
                      <label class="om-label">Số tiền giảm tối đa</label>
                      <div class="om-input-wrap">
                        <input type="number" min="0" step="50000" class="om-input font-monospace" style="padding-right: 34px;" [(ngModel)]="voucherForm.maxDiscount" name="vMaxDiscount" placeholder="200000">
                        <span class="om-unit">đ</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="pt-2" style="border-top: 1px solid var(--om-border); font-size: 0.73rem; color: var(--om-muted); line-height: 1.5;">
                  <i class="fas fa-circle-info me-1" style="color: var(--om-accent);"></i>
                  Voucher có hiệu lực ngay trên sàn SmartStay &amp; đặt phòng trực tiếp. Hệ thống tự động chọn ưu đãi có lợi nhất cho khách, không cộng dồn với giảm giá VIP.
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>

      <div class="om-footer">
        <span style="font-size: 0.74rem; color: var(--om-muted);">
          Các trường có dấu <span class="om-req">*</span> là bắt buộc
        </span>
        <div class="d-flex align-items-center gap-2">
          <button type="button" class="om-btn om-btn-ghost" (click)="onCloseVoucher.emit()">Hủy</button>
          <button type="submit" form="voucherCreateForm" class="om-btn om-btn-primary">
            <i class="fas fa-paper-plane"></i>
            <span>Phát hành voucher</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- 5. MODAL THIẾT LẬP GIÁ LINH HOẠT -->
  <div class="om-backdrop" *ngIf="isEditPricingRuleOpen" (click)="onClosePricingRule.emit()">
    <div class="om-dialog om-dialog-pr" (click)="$event.stopPropagation()">
      <div class="om-header">
        <div class="d-flex align-items-center gap-3 min-w-0">
          <span class="om-head-ico"><i class="fas fa-sliders"></i></span>
          <div class="min-w-0">
            <h5 class="om-title">Thiết lập giá · {{ pricingRuleForm?.roomType }}</h5>
            <div class="om-sub">Cấu hình biểu giá ngày thường, cuối tuần, phụ thu lễ và chính sách VAT — mô phỏng dòng tiền thực nhận theo thời gian thực.</div>
          </div>
        </div>
        <button type="button" class="om-close" (click)="onClosePricingRule.emit()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>

      <div class="om-body">
        <form id="pricingRuleFormId" (ngSubmit)="onSubmitPricingRule.emit(pricingRuleForm)" class="om-pr-split">

          <!-- LEFT: PRICING INPUTS & VAT MODE -->
          <div class="om-pr-col">
            <div class="om-card">
              <div class="om-pr-sec-head">
                <span class="om-pr-sec-title">Biểu giá theo khung ngày</span>
                <span style="font-size: 0.71rem; color: var(--om-muted);">Đơn vị: VNĐ / đêm</span>
              </div>

              <div class="d-flex flex-column gap-3">
                <div class="om-pr-field">
                  <label class="om-label mb-0">Giá ngày thường (Thứ 2 – Thứ 6) <span class="om-req">*</span></label>
                  <div class="om-input-wrap">
                    <input
                      type="number"
                      class="om-input font-monospace"
                      style="padding-right: 46px; font-weight: 700;"
                      [(ngModel)]="pricingRuleForm.weekdayPrice"
                      name="rWeekdayPrice"
                      placeholder="1500000"
                      required />
                    <span class="om-unit">VNĐ</span>
                  </div>
                </div>

                <div class="om-pr-field">
                  <div class="d-flex align-items-center justify-content-between gap-2">
                    <label class="om-label mb-0">Giá cuối tuần (Thứ 7 – Chủ nhật) <span class="om-req">*</span></label>
                    <div class="om-pr-chips" *ngIf="pricingRuleForm.weekdayPrice">
                      <button type="button" class="om-pr-chip" (click)="applyWeekendMarkup(0)">= T2–T6</button>
                      <button type="button" class="om-pr-chip" (click)="applyWeekendMarkup(15)">+15%</button>
                      <button type="button" class="om-pr-chip" (click)="applyWeekendMarkup(25)">+25%</button>
                      <button type="button" class="om-pr-chip" (click)="applyWeekendMarkup(35)">+35%</button>
                    </div>
                  </div>
                  <div class="om-input-wrap">
                    <input
                      type="number"
                      class="om-input font-monospace"
                      style="padding-right: 46px; font-weight: 700;"
                      [(ngModel)]="pricingRuleForm.weekendPrice"
                      name="rWeekendPrice"
                      placeholder="1800000"
                      required />
                    <span class="om-unit">VNĐ</span>
                  </div>
                </div>

                <div class="om-pr-field">
                  <div class="d-flex align-items-center justify-content-between gap-2">
                    <label class="om-label mb-0">Phụ thu ngày lễ / Tết (%) <span class="om-req">*</span></label>
                    <div class="om-pr-chips">
                      <button
                        *ngFor="let pct of [0, 10, 15, 20, 30, 50]"
                        type="button"
                        class="om-pr-chip"
                        [class.is-active]="Number(pricingRuleForm.holidaySurchargePercent) === pct"
                        (click)="pricingRuleForm.holidaySurchargePercent = pct">
                        +{{ pct }}%
                      </button>
                    </div>
                  </div>
                  <div class="om-input-wrap">
                    <input
                      type="number"
                      class="om-input font-monospace"
                      style="padding-right: 34px; font-weight: 700;"
                      [(ngModel)]="pricingRuleForm.holidaySurchargePercent"
                      name="rHolidaySurcharge"
                      placeholder="15"
                      required />
                    <span class="om-unit">%</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="om-card">
              <div class="om-pr-sec-head">
                <span class="om-pr-sec-title">Chính sách VAT &amp; phí sàn</span>
                <div class="om-pr-rate-pills">
                  <span class="om-pr-rate-pill"><i class="fas fa-lock"></i> Phí sàn {{ commissionRate || 10 }}%</span>
                  <span class="om-pr-rate-pill"><i class="fas fa-lock"></i> VAT {{ vatRate || 10 }}%</span>
                </div>
              </div>

              <div class="om-pr-vat-grid">
                <button
                  type="button"
                  class="om-pr-vat-card"
                  [class.is-selected]="pricingRuleForm.vatInclusive !== false"
                  (click)="pricingRuleForm.vatInclusive = true">
                  <div class="om-pr-vat-top">
                    <span class="om-pr-radio"></span>
                    <strong>Đã gồm VAT ({{ vatRate || 10 }}%)</strong>
                  </div>
                  <p>Khách trả đúng giá niêm yết. Tiền VAT được khấu trừ trực tiếp từ giá phòng.</p>
                </button>

                <button
                  type="button"
                  class="om-pr-vat-card"
                  [class.is-selected]="pricingRuleForm.vatInclusive === false"
                  (click)="pricingRuleForm.vatInclusive = false">
                  <div class="om-pr-vat-top">
                    <span class="om-pr-radio"></span>
                    <strong>Chưa gồm VAT (+{{ vatRate || 10 }}%)</strong>
                  </div>
                  <p>Hệ thống tự động cộng thêm +{{ vatRate || 10 }}% VAT vào hóa đơn của khách.</p>
                </button>
              </div>
            </div>
          </div>

          <!-- RIGHT: LIVE 3-SCENARIO PAYOUT SIMULATION -->
          <div class="om-pr-col">
            <div class="om-card">
              <div class="om-pr-sec-head">
                <span class="om-pr-sec-title">Mô phỏng dòng tiền (1 đêm)</span>
                <span class="om-pr-rate-pill">{{ pricingRuleForm.vatInclusive !== false ? 'Inclusive VAT' : 'Exclusive VAT' }}</span>
              </div>

              <div class="om-pr-sim-list">
                <!-- Weekday -->
                <div class="om-pr-sim-card is-highlight">
                  <div class="om-pr-sim-top">
                    <span class="om-pr-sim-day"><i class="fas fa-calendar-day"></i> Ngày thường (T2 – T6)</span>
                    <span class="om-pr-sim-delta">Giá chuẩn</span>
                  </div>
                  <div class="om-pr-sim-metrics">
                    <div class="om-pr-sim-cell">
                      <span>Khách trả</span>
                      <strong>{{ getPricingCustomerPay(pricingRuleForm.weekdayPrice, pricingRuleForm.vatInclusive) | number }}đ</strong>
                    </div>
                    <div class="om-pr-sim-cell">
                      <span>Phí sàn (-{{ commissionRate || 10 }}%)</span>
                      <strong class="is-deduct">-{{ getPricingCommission(pricingRuleForm.weekdayPrice) | number }}đ</strong>
                    </div>
                    <div class="om-pr-sim-cell">
                      <span>Host thực nhận</span>
                      <strong class="is-net">{{ getPricingHostNet(pricingRuleForm.weekdayPrice, pricingRuleForm.vatInclusive) | number }}đ</strong>
                    </div>
                  </div>
                </div>

                <!-- Weekend -->
                <div class="om-pr-sim-card">
                  <div class="om-pr-sim-top">
                    <span class="om-pr-sim-day"><i class="fas fa-calendar-week"></i> Cuối tuần (T7 – CN)</span>
                    <span class="om-pr-sim-delta">{{ getWeekendDeltaLabel() }}</span>
                  </div>
                  <div class="om-pr-sim-metrics">
                    <div class="om-pr-sim-cell">
                      <span>Khách trả</span>
                      <strong>{{ getPricingCustomerPay(pricingRuleForm.weekendPrice, pricingRuleForm.vatInclusive) | number }}đ</strong>
                    </div>
                    <div class="om-pr-sim-cell">
                      <span>Phí sàn (-{{ commissionRate || 10 }}%)</span>
                      <strong class="is-deduct">-{{ getPricingCommission(pricingRuleForm.weekendPrice) | number }}đ</strong>
                    </div>
                    <div class="om-pr-sim-cell">
                      <span>Host thực nhận</span>
                      <strong class="is-net">{{ getPricingHostNet(pricingRuleForm.weekendPrice, pricingRuleForm.vatInclusive) | number }}đ</strong>
                    </div>
                  </div>
                </div>

                <!-- Holiday -->
                <div class="om-pr-sim-card">
                  <div class="om-pr-sim-top">
                    <span class="om-pr-sim-day"><i class="fas fa-champagne-glasses"></i> Ngày lễ / Tết</span>
                    <span class="om-pr-sim-delta">+{{ pricingRuleForm.holidaySurchargePercent || 0 }}% phụ thu</span>
                  </div>
                  <div class="om-pr-sim-metrics">
                    <div class="om-pr-sim-cell">
                      <span>Khách trả</span>
                      <strong>{{ getPricingCustomerPay(getHolidayComputedPrice(), pricingRuleForm.vatInclusive) | number }}đ</strong>
                    </div>
                    <div class="om-pr-sim-cell">
                      <span>Phí sàn (-{{ commissionRate || 10 }}%)</span>
                      <strong class="is-deduct">-{{ getPricingCommission(getHolidayComputedPrice()) | number }}đ</strong>
                    </div>
                    <div class="om-pr-sim-cell">
                      <span>Host thực nhận</span>
                      <strong class="is-net">{{ getPricingHostNet(getHolidayComputedPrice(), pricingRuleForm.vatInclusive) | number }}đ</strong>
                    </div>
                  </div>
                </div>
              </div>

              <div class="om-pr-note mt-3">
                <i class="fas fa-circle-info"></i>
                <span>Biểu giá sau khi lưu sẽ tự động đồng bộ xuống toàn bộ phòng vật lý thuộc hạng <strong>{{ pricingRuleForm?.roomType }}</strong> và bảng giá bán trực tuyến.</span>
              </div>
            </div>
          </div>

        </form>
      </div>

      <div class="om-footer">
        <span style="font-size: 0.74rem; color: var(--om-muted);">
          <i class="fas fa-rotate me-1" style="color: var(--om-accent);"></i>
          Áp dụng cho tất cả phòng thuộc hạng này
        </span>
        <div class="d-flex align-items-center gap-2">
          <button type="button" class="om-btn om-btn-ghost" (click)="onClosePricingRule.emit()">Hủy bỏ</button>
          <button type="submit" form="pricingRuleFormId" class="om-btn om-btn-primary">
            <i class="fas fa-check"></i>
            <span>Lưu cấu hình giá</span>
          </button>
        </div>
      </div>
    </div>
  </div>
  `
})
export class OperationsModalsComponent implements OnChanges {
  @ViewChild('landlordCanvas') landlordCanvasRef?: ElementRef<HTMLCanvasElement>;
  @ViewChild('tenantCanvas') tenantCanvasRef?: ElementRef<HTMLCanvasElement>;

  @Input() rooms: Room[] = [];
  @Input() roomTypes: RoomType[] = [];
  @Input() commissionRate: number = 10;
  @Input() vatRate: number = 10;

  @Input() isAddLeaseOpen = false;
  @Input() leaseForm: any = {};

  @Input() isAddMaintenanceOpen = false;
  @Input() maintenanceForm: any = {};

  @Input() isAddTransactionOpen = false;
  @Input() transactionForm: any = {};

  @Input() isAddVoucherOpen = false;
  @Input() voucherForm: any = {};

  @Input() isEditPricingRuleOpen = false;
  @Input() pricingRuleForm: any = {};

  @Output() onCloseLease = new EventEmitter<void>();
  @Output() onSubmitLease = new EventEmitter<any>();

  @Output() onCloseMaintenance = new EventEmitter<void>();
  @Output() onSubmitMaintenance = new EventEmitter<any>();

  @Output() onCloseTransaction = new EventEmitter<void>();
  @Output() onSubmitTransaction = new EventEmitter<any>();

  @Output() onCloseVoucher = new EventEmitter<void>();
  @Output() onSubmitVoucher = new EventEmitter<any>();

  @Output() onClosePricingRule = new EventEmitter<void>();
  @Output() onSubmitPricingRule = new EventEmitter<any>();

  // 3-Step Lease Contract Wizard State (1: Info -> 2: Terms & Consent -> 3: Electronic Sign)
  leaseStep = signal<1 | 2 | 3>(1);
  leaseTermsAccepted = signal<boolean>(false);
  leaseStepError = signal<string>('');
  landlordSigned = signal<boolean>(false);
  tenantSigned = signal<boolean>(false);
  private signingParty: 'landlord' | 'tenant' | null = null;
  private savedLandlordSig = '';
  private savedTenantSig = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isAddLeaseOpen'] && this.isAddLeaseOpen) {
      this.leaseStep.set(1);
      this.leaseTermsAccepted.set(false);
      this.leaseStepError.set('');
      this.landlordSigned.set(false);
      this.tenantSigned.set(false);
      this.savedLandlordSig = '';
      this.savedTenantSig = '';
    }
  }

  applyLeaseDurationMonths(months: number): void {
    const base = this.leaseForm?.startDate ? new Date(this.leaseForm.startDate) : new Date();
    if (isNaN(base.getTime())) return;
    const end = new Date(base);
    end.setMonth(end.getMonth() + months);
    this.leaseForm.startDate = base.toISOString().slice(0, 10);
    this.leaseForm.endDate = end.toISOString().slice(0, 10);
  }

  toggleLeaseTermsAccepted(): void {
    this.leaseTermsAccepted.set(!this.leaseTermsAccepted());
    this.leaseStepError.set('');
  }

  private validateLeaseStep1(): string | null {
    if (!this.leaseForm?.contractCode || !String(this.leaseForm.contractCode).trim()) {
      return 'Vui lòng nhập Mã hợp đồng trước khi tiếp tục.';
    }
    if (!this.leaseForm?.roomNumber) {
      return 'Vui lòng chọn Phòng cho thuê trước khi tiếp tục.';
    }
    if (!this.leaseForm?.tenantName || !String(this.leaseForm.tenantName).trim()) {
      return 'Vui lòng nhập Tên khách thuê (Bên B).';
    }
    if (!this.leaseForm?.phone || !String(this.leaseForm.phone).trim()) {
      return 'Vui lòng nhập Số điện thoại Bên B.';
    }
    if (!this.leaseForm?.monthlyRent || Number(this.leaseForm.monthlyRent) <= 0) {
      return 'Vui lòng nhập Tiền thuê hàng tháng hợp lệ.';
    }
    if (!this.leaseForm?.startDate || !this.leaseForm?.endDate) {
      return 'Vui lòng chọn đầy đủ Ngày bắt đầu và Ngày kết thúc hợp đồng.';
    }
    if (this.leaseForm.endDate <= this.leaseForm.startDate) {
      return 'Ngày kết thúc hợp đồng phải sau Ngày bắt đầu.';
    }
    return null;
  }

  goToLeaseStep(target: 1 | 2 | 3): void {
    this.leaseStepError.set('');
    if (target === 1) {
      this.captureCurrentCanvases();
      this.leaseStep.set(1);
      return;
    }
    if (target >= 2) {
      const err = this.validateLeaseStep1();
      if (err) {
        this.leaseStepError.set(err);
        this.leaseStep.set(1);
        return;
      }
      if (!this.leaseForm.termsAndConditions || !String(this.leaseForm.termsAndConditions).trim()) {
        this.fillDefaultLeaseTerms();
      }
    }
    if (target === 2) {
      this.captureCurrentCanvases();
      this.leaseStep.set(2);
      return;
    }
    if (target === 3) {
      if (!this.leaseTermsAccepted()) {
        this.leaseStepError.set('Vui lòng tích xác nhận chấp nhận toàn bộ điều khoản trước khi sang trang ký kết.');
        this.leaseStep.set(2);
        return;
      }
      this.leaseStep.set(3);
      setTimeout(() => this.restoreSavedCanvases(), 30);
    }
  }

  private getCanvas(party: 'landlord' | 'tenant'): HTMLCanvasElement | null {
    return (party === 'landlord' ? this.landlordCanvasRef : this.tenantCanvasRef)?.nativeElement || null;
  }

  private getCanvasPoint(e: PointerEvent, canvas: HTMLCanvasElement): { x: number; y: number } {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / (rect.width || 1);
    const scaleY = canvas.height / (rect.height || 1);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  }

  onSignPointerDown(e: PointerEvent, party: 'landlord' | 'tenant'): void {
    const canvas = this.getCanvas(party);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setPointerCapture?.(e.pointerId);
    const pt = this.getCanvasPoint(e, canvas);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + 0.2, pt.y + 0.2);
    ctx.stroke();
    this.signingParty = party;
    this.leaseStepError.set('');
    if (party === 'landlord') this.landlordSigned.set(true);
    else this.tenantSigned.set(true);
  }

  onSignPointerMove(e: PointerEvent, party: 'landlord' | 'tenant'): void {
    if (this.signingParty !== party) return;
    const canvas = this.getCanvas(party);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = this.getCanvasPoint(e, canvas);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  }

  onSignPointerUp(party: 'landlord' | 'tenant'): void {
    if (this.signingParty !== party) return;
    this.signingParty = null;
    this.captureCurrentCanvases();
  }

  clearSignature(party: 'landlord' | 'tenant'): void {
    const canvas = this.getCanvas(party);
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    if (party === 'landlord') {
      this.landlordSigned.set(false);
      this.savedLandlordSig = '';
    } else {
      this.tenantSigned.set(false);
      this.savedTenantSig = '';
    }
  }

  autoSignParty(party: 'landlord' | 'tenant'): void {
    const canvas = this.getCanvas(party);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const rawName = party === 'landlord'
      ? (this.leaseForm?.landlordName || 'Chu Co So')
      : (this.leaseForm?.tenantName || 'Khach Thue');
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.font = 'italic 600 34px "Brush Script MT", "Segoe Script", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(rawName).trim(), canvas.width / 2, canvas.height / 2 - 4);
    ctx.strokeStyle = '#4f46e5';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(canvas.width * 0.22, canvas.height * 0.72);
    ctx.quadraticCurveTo(canvas.width * 0.5, canvas.height * 0.64, canvas.width * 0.78, canvas.height * 0.72);
    ctx.stroke();
    ctx.restore();
    this.leaseStepError.set('');
    if (party === 'landlord') {
      this.landlordSigned.set(true);
      this.savedLandlordSig = canvas.toDataURL('image/png');
    } else {
      this.tenantSigned.set(true);
      this.savedTenantSig = canvas.toDataURL('image/png');
    }
  }

  private captureCurrentCanvases(): void {
    const lc = this.getCanvas('landlord');
    if (lc && this.landlordSigned()) {
      this.savedLandlordSig = lc.toDataURL('image/png');
    }
    const tc = this.getCanvas('tenant');
    if (tc && this.tenantSigned()) {
      this.savedTenantSig = tc.toDataURL('image/png');
    }
  }

  private restoreSavedCanvases(): void {
    if (this.savedLandlordSig) {
      const lc = this.getCanvas('landlord');
      if (lc) {
        const img = new Image();
        img.onload = () => lc.getContext('2d')?.drawImage(img, 0, 0, lc.width, lc.height);
        img.src = this.savedLandlordSig;
      }
    }
    if (this.savedTenantSig) {
      const tc = this.getCanvas('tenant');
      if (tc) {
        const img = new Image();
        img.onload = () => tc.getContext('2d')?.drawImage(img, 0, 0, tc.width, tc.height);
        img.src = this.savedTenantSig;
      }
    }
  }

  finalizeAndSubmitLease(): void {
    this.leaseStepError.set('');
    if (!this.leaseTermsAccepted()) {
      this.leaseStepError.set('Cần xác nhận chấp nhận điều khoản ở Bước 2 trước khi hoàn tất ký.');
      return;
    }
    if (!this.landlordSigned() || !this.tenantSigned()) {
      this.leaseStepError.set('Vui lòng hoàn tất cả chữ ký điện tử của Bên A (Chủ cơ sở) và Bên B (Khách thuê).');
      return;
    }
    this.captureCurrentCanvases();
    this.leaseForm.termsAccepted = true;
    this.leaseForm.landlordSignature = this.savedLandlordSig;
    this.leaseForm.tenantSignature = this.savedTenantSig;
    this.leaseForm.signedAt = new Date().toISOString().slice(0, 19);
    this.onSubmitLease.emit(this.leaseForm);
  }

  readonly quickHouseRules: string[] = [
    'Giữ yên tĩnh sau 22h00',
    'Không nuôi thú cưng',
    'Không tự ý khoan đục sửa chữa',
    'Tuân thủ PCCC và khai báo tạm trú',
    'Không tự ý sang nhượng phòng'
  ];

  onLeaseRoomSelected(): void {
    const matched = (this.rooms || []).find(r => String(r.roomNumber) === String(this.leaseForm?.roomNumber));
    if (matched) {
      if (matched.electricityRate) this.leaseForm.electricityRate = matched.electricityRate;
      if (matched.waterRate) this.leaseForm.waterRate = matched.waterRate;
      if (matched.amenities && !this.leaseForm.handoverAssets) {
        this.leaseForm.handoverAssets = matched.amenities;
      }
    }
  }

  hasLeaseRule(rule: string): boolean {
    return String(this.leaseForm?.houseRules || '').toLowerCase().includes(rule.toLowerCase());
  }

  toggleLeaseRule(rule: string): void {
    const parts = String(this.leaseForm?.houseRules || '')
      .split(';')
      .map(s => s.trim())
      .filter(Boolean);
    const idx = parts.findIndex(p => p.toLowerCase() === rule.toLowerCase());
    if (idx >= 0) {
      parts.splice(idx, 1);
    } else {
      parts.push(rule);
    }
    this.leaseForm.houseRules = parts.join('; ');
  }

  fillDefaultLeaseTerms(): void {
    this.leaseForm.noticePeriodDays = this.leaseForm.noticePeriodDays ?? 30;
    this.leaseForm.depositPolicy = 'Hoàn trả 100% tiền cọc trong vòng 07 ngày sau khi thanh lý đúng hạn, đã thanh toán đủ điện nước và bàn giao nguyên trạng phòng.';
    this.leaseForm.houseRules = this.quickHouseRules.join('; ') + '.';
    this.leaseForm.handoverAssets = '01 Giường nệm, 01 Tủ quần áo, 01 Điều hòa, 01 Bình nóng lạnh, 01 Bộ chìa khóa phòng & thẻ từ.';
    this.leaseForm.termsAndConditions =
      '1. Bên B có trách nhiệm thanh toán tiền thuê và phí điện nước đúng hạn hàng tháng.\n' +
      '2. Trường hợp đơn phương chấm dứt hợp đồng trước hạn mà không báo trước đúng số ngày quy định, Bên B mất tiền đặt cọc; nếu Bên A chấm dứt trước hạn không có lý do chính đáng, Bên A hoàn cọc và bồi thường tương đương 01 tháng tiền cọc.\n' +
      '3. Bên B chịu trách nhiệm bảo quản tài sản bàn giao; hư hỏng do lỗi sử dụng sẽ bồi hoàn theo giá thị trường.\n' +
      '4. Mọi tranh chấp phát sinh được giải quyết trên tinh thần thương lượng và theo pháp luật Việt Nam hiện hành.';
  }

  getPricingCommission(price: number): number {
    const p = Number(price) || 0;
    return Math.round(p * ((this.commissionRate || 10) / 100));
  }

  getPricingVat(price: number, vatInclusive: any = true): number {
    const p = Number(price) || 0;
    const r = Number(this.vatRate) || 8;
    if (r <= 0 || p <= 0) return 0;
    return vatInclusive !== false
      ? Math.round((p * r) / (100 + r))
      : Math.round((p * r) / 100);
  }

  getPricingCustomerPay(price: number, vatInclusive: any): number {
    const p = Number(price) || 0;
    return vatInclusive !== false ? p : p + this.getPricingVat(p, false);
  }

  getPricingHostNet(price: number, vatInclusive: any): number {
    const p = Number(price) || 0;
    const comm = this.getPricingCommission(p);
    if (vatInclusive !== false) {
      return Math.max(0, p - comm - this.getPricingVat(p, true));
    } else {
      return Math.max(0, p - comm);
    }
  }

  applyWeekendMarkup(percent: number): void {
    const base = Number(this.pricingRuleForm?.weekdayPrice) || 0;
    if (!base) return;
    this.pricingRuleForm.weekendPrice = Math.round((base * (1 + percent / 100)) / 1000) * 1000;
  }

  getHolidayComputedPrice(): number {
    const base = Number(this.pricingRuleForm?.weekdayPrice) || 0;
    const pct = Number(this.pricingRuleForm?.holidaySurchargePercent) || 0;
    return Math.round(base * (1 + pct / 100));
  }

  getWeekendDeltaLabel(): string {
    const wd = Number(this.pricingRuleForm?.weekdayPrice) || 0;
    const we = Number(this.pricingRuleForm?.weekendPrice) || 0;
    if (!wd || !we) return 'Chưa thiết lập';
    const diff = Math.round(((we - wd) / wd) * 100);
    if (diff === 0) return 'Bằng ngày thường';
    return diff > 0 ? `+${diff}% so với T2–T6` : `${diff}% so với T2–T6`;
  }

  getEffectiveRoomTypes(): { name: string }[] {
    if (this.roomTypes && this.roomTypes.length > 0) {
      return this.roomTypes
        .filter(rt => !!rt.name)
        .map(rt => ({ name: String(rt.name) }));
    }
    if (this.rooms && this.rooms.length > 0) {
      const typeNames = Array.from(new Set(this.rooms.map(r => r.roomType).filter((t): t is string => !!t)));
      if (typeNames.length > 0) {
        return typeNames.map(name => ({ name }));
      }
    }
    return [
      { name: 'Phòng Tiêu Chuẩn (STANDARD)' },
      { name: 'Phòng Cao Cấp (SUPERIOR)' },
      { name: 'Phòng Sang Trọng (DELUXE)' },
      { name: 'Hạng Sang (SUITE)' },
      { name: 'VIP Tổng Thống' }
    ];
  }

  readonly Number = Number;

  generateVoucherCode(): void {
    const prefixes = ['STAY', 'VIP', 'DEAL', 'SAVE', 'HOT'];
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    let suffix = '';
    for (let i = 0; i < 5; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    this.voucherForm.code = `${prefix}${suffix}`;
  }

  applyVoucherDuration(days: number): void {
    const start = this.voucherForm.validFrom ? new Date(this.voucherForm.validFrom) : new Date();
    if (isNaN(start.getTime())) return;
    const end = new Date(start);
    end.setDate(end.getDate() + days);
    this.voucherForm.validFrom = start.toISOString().slice(0, 10);
    this.voucherForm.validUntil = end.toISOString().slice(0, 10);
  }

  getVoucherScopeSummary(): string {
    if (this.voucherForm?.scopeType === 'SPECIFIC_ROOMS') {
      const count = (this.voucherForm.selectedRoomNumbers || []).length;
      return count > 0 ? `${count} phòng chọn lọc` : 'Chọn phòng lẻ';
    }
    if (this.voucherForm?.scopeType === 'SPECIFIC_ROOM_TYPES') {
      const count = (this.voucherForm.selectedRoomTypes || []).length;
      return count > 0 ? `${count} hạng phòng` : 'Chọn hạng phòng';
    }
    return 'Toàn bộ phòng';
  }

  setScopeType(type: 'ALL_ROOMS' | 'SPECIFIC_ROOMS' | 'SPECIFIC_ROOM_TYPES'): void {
    this.voucherForm.scopeType = type;
  }

  setUsageLimitType(type: 'LIMITED' | 'UNLIMITED'): void {
    this.voucherForm.usageLimitType = type;
  }

  isRoomSelected(roomNumber: string): boolean {
    if (!this.voucherForm.selectedRoomNumbers) return false;
    return this.voucherForm.selectedRoomNumbers.includes(roomNumber);
  }

  toggleRoomSelection(roomNumber: string): void {
    if (!this.voucherForm.selectedRoomNumbers) {
      this.voucherForm.selectedRoomNumbers = [];
    }
    const idx = this.voucherForm.selectedRoomNumbers.indexOf(roomNumber);
    if (idx >= 0) {
      this.voucherForm.selectedRoomNumbers.splice(idx, 1);
    } else {
      this.voucherForm.selectedRoomNumbers.push(roomNumber);
    }
  }

  isRoomTypeSelected(typeName: string): boolean {
    if (!this.voucherForm.selectedRoomTypes) return false;
    return this.voucherForm.selectedRoomTypes.some((t: string) => t.trim().toLowerCase() === typeName.trim().toLowerCase());
  }

  toggleRoomTypeSelection(typeName: string): void {
    if (!this.voucherForm.selectedRoomTypes) {
      this.voucherForm.selectedRoomTypes = [];
    }
    const idx = this.voucherForm.selectedRoomTypes.findIndex((t: string) => t.trim().toLowerCase() === typeName.trim().toLowerCase());
    if (idx >= 0) {
      this.voucherForm.selectedRoomTypes.splice(idx, 1);
    } else {
      this.voucherForm.selectedRoomTypes.push(typeName);
    }
  }
}
