import { Injectable, NgZone, inject } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ScrollAnimationService {
  private readonly ngZone = inject(NgZone);
  private observer: IntersectionObserver | null = null;
  private mutationObserver: MutationObserver | null = null;

  init(): void {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return;
    }

    this.ngZone.runOutsideAngular(() => {
      this.observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('scrolled-in');
            }
          });
        },
        {
          root: null,
          rootMargin: '0px 0px -25px 0px',
          threshold: [0.05, 0.15]
        }
      );

      this.observeAllElements();

      this.mutationObserver = new MutationObserver(() => {
        this.observeAllElements();
      });

      this.mutationObserver.observe(document.body, {
        childList: true,
        subtree: true
      });
    });
  }

  private observeAllElements(): void {
    if (!this.observer) return;

    const selectors = [
      '.modern-card',
      '.kpi-card-glass',
      '.kpi-card-minimal',
      '.portal-top-banner',
      '.room-card-box',
      '.chart-card',
      '.chart-container-modern',
      '.table-modern',
      '.stat-card',
      '.listing-card',
      '.profile-main-card',
      '.profile-side-card',
      '.scroll-animate'
    ];

    const elements = document.querySelectorAll(selectors.join(', '));
    elements.forEach((el) => {
      if (!el.classList.contains('scroll-observed')) {
        el.classList.add('scroll-observed');
        this.observer?.observe(el);
      }
    });
  }
}
