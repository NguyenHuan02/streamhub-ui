import { Injectable, signal, computed, inject } from '@angular/core';
import { ToastService } from '../services/toast.service';
import { vi } from './translations/vi';
import { en } from './translations/en';

export type SupportedLanguage = 'vi' | 'en' | 'ja';

export interface LanguageOption {
  code: SupportedLanguage;
  name: string;
  flag: string;
}

@Injectable({
  providedIn: 'root'
})
export class LanguageService {
  private readonly toastService = inject(ToastService);

  readonly currentLang = signal<SupportedLanguage>('vi');

  readonly availableLanguages: LanguageOption[] = [
    { code: 'vi', name: 'Tiếng Việt', flag: '🇻🇳' },
    { code: 'en', name: 'English', flag: '🇬🇧' },
    { code: 'ja', name: '日本語 (Japanese)', flag: '🇯🇵' }
  ];

  readonly currentLangOption = computed(() => {
    return this.availableLanguages.find(l => l.code === this.currentLang()) || this.availableLanguages[0];
  });

  private readonly dictionaries: Record<string, any> = {
    vi,
    en
  };

  constructor() {
    this.initLanguage();
  }

  private initLanguage(): void {
    const saved = localStorage.getItem('smartstay_language') as SupportedLanguage;
    if (saved && (saved === 'vi' || saved === 'en' || saved === 'ja')) {
      this.currentLang.set(saved);
      if (saved !== 'vi') {
        this.applyGoogleTranslate(saved);
      }
    } else {
      // Check existing Google Translate cookie if any
      const match = document.cookie.match(/googtrans=\/vi\/([a-z]+)/i);
      if (match && (match[1] === 'en' || match[1] === 'ja')) {
        this.currentLang.set(match[1] as SupportedLanguage);
      } else {
        this.currentLang.set('vi');
      }
    }
  }

  setLanguage(lang: SupportedLanguage): void {
    this.currentLang.set(lang);
    localStorage.setItem('smartstay_language', lang);
    document.documentElement.setAttribute('lang', lang);

    // Apply Google Translate Cookie
    this.setGoogleTranslateCookie(lang);

    // Trigger Google Translate Combo Select in DOM
    this.applyGoogleTranslate(lang);

    const langName = this.availableLanguages.find(l => l.code === lang)?.name || lang;
    this.toastService.info(`Đã chuyển ngôn ngữ: ${langName}`);
  }

  toggleLanguage(): void {
    const current = this.currentLang();
    const next = current === 'vi' ? 'en' : (current === 'en' ? 'ja' : 'vi');
    this.setLanguage(next);
  }

  private setGoogleTranslateCookie(lang: SupportedLanguage): void {
    const host = window.location.hostname;
    const expire = 'expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    
    // Clear previous cookies first across domain paths
    document.cookie = `googtrans=; ${expire}`;
    if (host && host !== 'localhost') {
      document.cookie = `googtrans=; ${expire} domain=${host};`;
      document.cookie = `googtrans=; ${expire} domain=.${host};`;
    }

    if (lang === 'en' || lang === 'ja') {
      document.cookie = `googtrans=/vi/${lang}; path=/;`;
      if (host && host !== 'localhost') {
        document.cookie = `googtrans=/vi/${lang}; path=/; domain=${host};`;
      }
    } else {
      document.cookie = `googtrans=/vi/vi; path=/;`;
    }
  }

  private applyGoogleTranslate(lang: SupportedLanguage): void {
    const tryTrigger = (attemptsLeft: number) => {
      const selectEl = document.querySelector('.goog-te-combo') as HTMLSelectElement | null;
      if (selectEl) {
        if (lang === 'vi') {
          // Set to Vietnamese or empty to restore original text
          selectEl.value = 'vi';
          if (!selectEl.value || selectEl.value !== 'vi') {
            selectEl.value = '';
          }
        } else {
          selectEl.value = lang;
        }

        // Fire standard change event
        selectEl.dispatchEvent(new Event('change', { bubbles: true }));

        // Fire legacy HTMLEvent for older Google Translate script handlers
        try {
          const evt = document.createEvent('HTMLEvents');
          evt.initEvent('change', true, true);
          selectEl.dispatchEvent(evt);
        } catch (e) {}

        // If reverting to Vietnamese, also trigger restore on Google banner frame if present
        if (lang === 'vi') {
          this.triggerGoogleRestoreOriginal();
        }
      } else if (attemptsLeft > 0) {
        setTimeout(() => tryTrigger(attemptsLeft - 1), 300);
      }
    };
    tryTrigger(12);
  }

  private triggerGoogleRestoreOriginal(): void {
    try {
      // Click 'Show Original' / Restore button in Google iframe if active
      const iframe = document.querySelector('iframe.goog-te-banner-frame') as HTMLIFrameElement | null;
      if (iframe && iframe.contentDocument) {
        const restoreBtn = iframe.contentDocument.querySelector('.goog-te-button button, #goog-gt-tt button') as HTMLElement | null;
        if (restoreBtn) {
          restoreBtn.click();
        }
      }
      const showOriginal = document.getElementById(':1.restore');
      if (showOriginal) {
        showOriginal.click();
      }
    } catch (e) {}
  }

  /**
   * Translate helper method with dot-notation key and optional interpolation params.
   */
  t(key: string, params?: Record<string, any>): string {
    const lang = this.currentLang();
    const dictionary = this.dictionaries[lang] || this.dictionaries['vi'];
    let result = this.resolveNestedKey(dictionary, key);

    if (!result && lang !== 'vi') {
      // Fallback to vi
      result = this.resolveNestedKey(this.dictionaries['vi'], key);
    }
    if (!result && lang !== 'en') {
      // Fallback to en
      result = this.resolveNestedKey(this.dictionaries['en'], key);
    }

    if (!result) {
      return key;
    }

    let text: string = result;
    if (params) {
      for (const paramKey of Object.keys(params)) {
        text = text.replace(new RegExp(`{{\\s*${paramKey}\\s*}}`, 'g'), String(params[paramKey]));
      }
    }

    return text;
  }

  private resolveNestedKey(obj: any, path: string): string | null {
    if (!obj || !path) return null;
    const parts = path.split('.');
    let current = obj;
    for (const part of parts) {
      if (current && typeof current === 'object' && part in current) {
        current = current[part];
      } else {
        return null;
      }
    }
    return typeof current === 'string' ? current : null;
  }
}

