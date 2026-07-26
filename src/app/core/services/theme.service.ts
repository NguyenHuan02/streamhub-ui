import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  readonly isDarkMode = signal<boolean>(true);

  constructor() {
    this.initTheme();
  }

  private initTheme(): void {
    const saved = localStorage.getItem('sh_theme');
    const isDark = saved ? saved === 'dark' : true;
    this.setTheme(isDark);
  }

  toggleTheme(): void {
    this.setTheme(!this.isDarkMode());
  }

  setTheme(isDark: boolean): void {
    this.isDarkMode.set(isDark);
    localStorage.setItem('sh_theme', isDark ? 'dark' : 'light');

    const root = document.documentElement;
    const body = document.body;

    if (isDark) {
      root.setAttribute('data-bs-theme', 'dark');
      body.classList.add('theme-dark');
      body.classList.remove('theme-light');
    } else {
      root.setAttribute('data-bs-theme', 'light');
      body.classList.add('theme-light');
      body.classList.remove('theme-dark');
    }
  }
}
