import { Component, inject, signal, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LanguageService, SupportedLanguage } from './language.service';

@Component({
  selector: 'app-language-selector',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="position-relative d-inline-block lang-dropdown-container notranslate">
      <button 
        type="button"
        class="btn btn-sm rounded-pill px-3 py-1-5 fw-bold d-flex align-items-center gap-2 shadow-sm lang-btn"
        (click)="toggleDropdown($event)"
        title="Chọn ngôn ngữ / Select Language"
      >
        <i class="fas fa-globe text-primary" style="font-size: 0.85rem;"></i>
        <span class="fs-6">{{ langService.currentLangOption().flag }}</span>
        <span class="micro-text fw-bold lang-label">{{ langService.currentLangOption().name }}</span>
        <i class="fas fa-chevron-down micro-text transition-icon" [class.rotate-180]="isOpen()"></i>
      </button>

      <!-- Dropdown Menu -->
      <div 
        class="lang-menu shadow-lg rounded-4 py-2 position-absolute end-0 mt-2 notranslate"
        *ngIf="isOpen()"
      >
        <div class="px-3 py-1 border-bottom d-flex align-items-center gap-2 micro-text lang-menu-header">
          <i class="fas fa-globe text-primary"></i>
          <span style="font-size: 0.7rem; font-weight: 700; letter-spacing: 0.5px;">NGÔN NGỮ / LANGUAGE</span>
        </div>
        <div class="p-1">
          <button 
            *ngFor="let lang of langService.availableLanguages"
            type="button"
            class="dropdown-item d-flex align-items-center justify-content-between px-3 py-2 rounded-3 micro-text lang-item"
            [class.active-lang]="langService.currentLang() === lang.code"
            (click)="selectLanguage(lang.code, $event)"
          >
            <div class="d-flex align-items-center gap-2">
              <span class="fs-6">{{ lang.flag }}</span>
              <span class="fw-semibold">{{ lang.name }}</span>
            </div>
            <i *ngIf="langService.currentLang() === lang.code" class="fas fa-check text-indigo ms-3"></i>
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: inline-block;
      position: relative;
      z-index: 1060;
    }

    .lang-dropdown-container {
      user-select: none;
      position: relative;
    }

    /* Base Dark Theme (Default) */
    .lang-btn {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #f8fafc;
      backdrop-filter: blur(8px);
      transition: all 0.2s ease;
      cursor: pointer;
    }
    .lang-btn:hover {
      background: rgba(255, 255, 255, 0.1);
      border-color: rgba(99, 102, 241, 0.5);
      color: #ffffff;
      transform: translateY(-1px);
    }
    .lang-label {
      color: #f1f5f9;
    }
    .transition-icon {
      transition: transform 0.2s ease;
      font-size: 0.65rem;
      color: #94a3b8;
    }
    .rotate-180 {
      transform: rotate(180deg);
    }

    .lang-menu {
      min-width: 185px;
      z-index: 99999 !important;
      background-color: #1e293b;
      border: 1px solid rgba(255, 255, 255, 0.12);
      box-shadow: 0 16px 36px rgba(0, 0, 0, 0.45);
      animation: fadeInDown 0.15s ease-out;
    }
    .lang-menu-header {
      border-color: rgba(255, 255, 255, 0.1) !important;
      color: #94a3b8;
    }
    .lang-item {
      cursor: pointer;
      transition: all 0.15s ease;
      background: transparent;
      border: none;
      width: 100%;
      color: #cbd5e1;
    }
    .lang-item:hover {
      background: rgba(255, 255, 255, 0.08);
      color: #ffffff;
    }
    .active-lang {
      background: rgba(99, 102, 241, 0.2) !important;
      color: #818cf8 !important;
      font-weight: 700;
    }
    .text-indigo {
      color: #818cf8 !important;
    }

    /* ☀️ Light Mode Theme Adaptations */
    :host-context([data-theme="light"]) .lang-btn,
    :host-context(.light-mode) .lang-btn,
    :host-context(.theme-light) .lang-btn {
      background: #f8fafc;
      border: 1.5px solid #cbd5e1;
      color: #0f172a;
    }
    :host-context([data-theme="light"]) .lang-btn:hover,
    :host-context(.light-mode) .lang-btn:hover,
    :host-context(.theme-light) .lang-btn:hover {
      background: #f1f5f9;
      border-color: #94a3b8;
      color: #0f172a;
    }
    :host-context([data-theme="light"]) .lang-label,
    :host-context(.light-mode) .lang-label,
    :host-context(.theme-light) .lang-label {
      color: #0f172a;
    }
    :host-context([data-theme="light"]) .transition-icon,
    :host-context(.light-mode) .transition-icon,
    :host-context(.theme-light) .transition-icon {
      color: #64748b;
    }

    :host-context([data-theme="light"]) .lang-menu,
    :host-context(.light-mode) .lang-menu,
    :host-context(.theme-light) .lang-menu {
      background-color: #ffffff;
      border: 1px solid #e2e8f0;
      box-shadow: 0 12px 28px -4px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.04);
    }
    :host-context([data-theme="light"]) .lang-menu-header,
    :host-context(.light-mode) .lang-menu-header,
    :host-context(.theme-light) .lang-menu-header {
      border-color: #e2e8f0 !important;
      color: #64748b;
    }
    :host-context([data-theme="light"]) .lang-item,
    :host-context(.light-mode) .lang-item,
    :host-context(.theme-light) .lang-item {
      color: #334155;
    }
    :host-context([data-theme="light"]) .lang-item:hover,
    :host-context(.light-mode) .lang-item:hover,
    :host-context(.theme-light) .lang-item:hover {
      background: #f1f5f9;
      color: #0f172a;
    }
    :host-context([data-theme="light"]) .active-lang,
    :host-context(.light-mode) .active-lang,
    :host-context(.theme-light) .active-lang {
      background: #eef2ff !important;
      color: #4f46e5 !important;
    }
    :host-context([data-theme="light"]) .text-indigo,
    :host-context(.light-mode) .text-indigo,
    :host-context(.theme-light) .text-indigo {
      color: #4f46e5 !important;
    }

    @keyframes fadeInDown {
      from { opacity: 0; transform: translateY(-6px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class LanguageSelectorComponent {
  readonly langService = inject(LanguageService);
  private readonly elementRef = inject(ElementRef);

  isOpen = signal<boolean>(false);

  toggleDropdown(event: Event): void {
    event.stopPropagation();
    this.isOpen.set(!this.isOpen());
  }

  selectLanguage(code: SupportedLanguage, event: Event): void {
    event.stopPropagation();
    this.langService.setLanguage(code);
    this.isOpen.set(false);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.isOpen.set(false);
    }
  }
}
