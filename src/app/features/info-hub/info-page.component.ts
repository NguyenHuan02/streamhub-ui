import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { INFO_HUB_PAGES, InfoCta, InfoPageEntry } from './info-hub.data';
import { SiteFooterComponent } from '../../shared/components/site-footer/site-footer.component';
import { AiConciergeWidgetComponent } from '../../shared/components/ai-concierge-widget/ai-concierge-widget.component';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-info-page',
  standalone: true,
  imports: [CommonModule, RouterLink, SiteFooterComponent, AiConciergeWidgetComponent],
  template: `
    <div class="ih-root" [class.dark-mode]="isDark()">

      <!-- Sticky Top Editorial Header -->
      <header class="ih-header">
        <div class="ih-header-inner">
          <a routerLink="/" class="ih-brand">
            <span class="ih-brand-ico"><i class="fas fa-hotel"></i></span>
            <span class="ih-brand-text">Smart<strong>Stay</strong></span>
          </a>

          <nav class="ih-nav">
            <a routerLink="/" class="ih-nav-link">Trang chủ</a>
            <a routerLink="/search" class="ih-nav-link">Tìm phòng</a>
            <a routerLink="/blog" class="ih-nav-link">Tin tức &amp; Cẩm nang</a>
            <a routerLink="/support" class="ih-nav-link">CSKH 24/7</a>
          </nav>

          <div class="ih-header-actions">
            <button type="button" class="ih-theme-btn" (click)="toggleTheme()" [title]="isDark() ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'">
              <i class="fas" [ngClass]="isDark() ? 'fa-sun' : 'fa-moon'"></i>
            </button>
            <a routerLink="/search" class="ih-cta-pill">Đặt phòng ngay</a>
          </div>
        </div>
      </header>

      <!-- ===============================================================
           HERO VARIANT A: PHOTO SHOWCASE HERO (Brand, Deals, Awards, Eco...)
           =============================================================== -->
      <section *ngIf="currentPage().layout === 'HERO_SHOWCASE' && currentPage().heroImage"
               class="ih-photo-hero"
               [style.backgroundImage]="'linear-gradient(135deg, rgba(15,23,42,0.88) 0%, rgba(15,23,42,0.68) 55%, rgba(49,46,129,0.62) 100%), url(' + currentPage().heroImage + ')'">
        <div class="ih-wide">
          <div class="ih-breadcrumb on-dark">
            <a routerLink="/">Trang chủ</a>
            <i class="fas fa-chevron-right"></i>
            <span>{{ currentPage().groupLabel }}</span>
            <i class="fas fa-chevron-right"></i>
            <span class="ih-bc-current">{{ currentPage().title }}</span>
          </div>

          <div class="ih-hero-meta">
            <span class="ih-cat-badge on-dark">
              <i class="fas" [ngClass]="currentPage().icon"></i>
              {{ currentPage().groupLabel }}
            </span>
            <span class="ih-updated on-dark">
              <i class="far fa-calendar-check"></i>
              {{ currentPage().updatedAt }}
            </span>
          </div>

          <h1 class="ih-title on-dark">{{ currentPage().title }}</h1>
          <p class="ih-subtitle on-dark">{{ currentPage().subtitle }}</p>

          <!-- Floating Glass Highlights on Photo Hero -->
          <div class="ih-highlights on-dark" *ngIf="currentPage().highlights && currentPage().highlights!.length > 0">
            <div class="ih-hl-card on-dark" *ngFor="let h of currentPage().highlights">
              <div class="ih-hl-ico on-dark"><i class="fas" [ngClass]="h.icon"></i></div>
              <div>
                <div class="ih-hl-label">{{ h.label }}</div>
                <div class="ih-hl-val">{{ h.value }}</div>
                <div class="ih-hl-sub">{{ h.sub }}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ===============================================================
           HERO VARIANT B: TRUST & SECURITY NAVY SHIELD HERO
           =============================================================== -->
      <section *ngIf="currentPage().layout === 'TRUST_SECURITY'" class="ih-shield-hero">
        <div class="ih-wide ih-shield-grid">
          <div>
            <div class="ih-breadcrumb on-dark">
              <a routerLink="/">Trang chủ</a>
              <i class="fas fa-chevron-right"></i>
              <span>{{ currentPage().groupLabel }}</span>
              <i class="fas fa-chevron-right"></i>
              <span class="ih-bc-current">{{ currentPage().title }}</span>
            </div>

            <div class="ih-hero-meta">
              <span class="ih-cat-badge on-dark">
                <i class="fas" [ngClass]="currentPage().icon"></i>
                {{ currentPage().groupLabel }}
              </span>
              <span class="ih-updated on-dark">
                <i class="far fa-calendar-check"></i>
                {{ currentPage().updatedAt }}
              </span>
            </div>

            <h1 class="ih-title on-dark">{{ currentPage().title }}</h1>
            <p class="ih-subtitle on-dark">{{ currentPage().subtitle }}</p>
          </div>

          <div class="ih-shield-emblem" aria-hidden="true">
            <div class="ih-shield-ring">
              <i class="fas" [ngClass]="currentPage().icon"></i>
            </div>
          </div>
        </div>

        <div class="ih-wide" *ngIf="currentPage().highlights && currentPage().highlights!.length > 0">
          <div class="ih-highlights on-dark mt-4">
            <div class="ih-hl-card on-dark" *ngFor="let h of currentPage().highlights">
              <div class="ih-hl-ico on-dark"><i class="fas" [ngClass]="h.icon"></i></div>
              <div>
                <div class="ih-hl-label">{{ h.label }}</div>
                <div class="ih-hl-val">{{ h.value }}</div>
                <div class="ih-hl-sub">{{ h.sub }}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ===============================================================
           HERO VARIANT C: CLEAN EDITORIAL / PROCESS / CONTACT / POLICY HERO
           =============================================================== -->
      <section *ngIf="currentPage().layout !== 'HERO_SHOWCASE' && currentPage().layout !== 'TRUST_SECURITY'"
               class="ih-clean-hero">
        <div class="ih-wide">
          <div class="ih-breadcrumb">
            <a routerLink="/">Trang chủ</a>
            <i class="fas fa-chevron-right"></i>
            <span>{{ currentPage().groupLabel }}</span>
            <i class="fas fa-chevron-right"></i>
            <span class="ih-bc-current">{{ currentPage().title }}</span>
          </div>

          <div class="ih-clean-hero-row">
            <div class="ih-clean-ico-box">
              <i class="fas" [ngClass]="currentPage().icon"></i>
            </div>
            <div class="ih-clean-hero-copy">
              <div class="ih-hero-meta">
                <span class="ih-cat-badge">{{ currentPage().groupLabel }}</span>
                <span class="ih-updated">
                  <i class="far fa-calendar-check"></i>
                  Cập nhật: {{ currentPage().updatedAt }}
                </span>
              </div>
              <h1 class="ih-title">{{ currentPage().title }}</h1>
              <p class="ih-subtitle">{{ currentPage().subtitle }}</p>
            </div>
          </div>

          <div class="ih-highlights" *ngIf="currentPage().highlights && currentPage().highlights!.length > 0">
            <div class="ih-hl-card" *ngFor="let h of currentPage().highlights">
              <div class="ih-hl-ico"><i class="fas" [ngClass]="h.icon"></i></div>
              <div>
                <div class="ih-hl-label">{{ h.label }}</div>
                <div class="ih-hl-val">{{ h.value }}</div>
                <div class="ih-hl-sub">{{ h.sub }}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ===============================================================
           MAIN MODULAR CONTENT BODY (ADAPTS TO EACH PAGE'S RICH DATA)
           =============================================================== -->
      <main class="ih-main">
        <div class="ih-wide ih-stack">

          <!-- BLOCK 1: INTERACTIVE VISUAL STEP TIMELINE (Process / Partner / Dispute pages) -->
          <section class="ih-block" *ngIf="currentPage().steps && currentPage().steps!.length > 0">
            <div class="ih-block-head" *ngIf="currentPage().stepsTitle">
              <span class="ih-block-eyebrow"><i class="fas fa-diagram-project"></i> Quy trình thực hiện</span>
              <h2 class="ih-block-title">{{ currentPage().stepsTitle }}</h2>
            </div>

            <div class="ih-steps-grid" [class.cols-3]="currentPage().steps!.length === 3">
              <div class="ih-step-card" *ngFor="let st of currentPage().steps">
                <div class="ih-step-top">
                  <span class="ih-step-num">{{ st.step }}</span>
                  <span class="ih-step-ico"><i class="fas" [ngClass]="st.icon"></i></span>
                </div>
                <h3 class="ih-step-title">{{ st.title }}</h3>
                <p class="ih-step-desc">{{ st.desc }}</p>
              </div>
            </div>
          </section>

          <!-- BLOCK 2: DO vs DON'T / SAFE vs WARNING COMPARISON CARDS -->
          <section class="ih-block" *ngIf="currentPage().compareColumns && currentPage().compareColumns!.length > 0">
            <div class="ih-block-head" *ngIf="currentPage().compareTitle">
              <span class="ih-block-eyebrow"><i class="fas fa-scale-balanced"></i> Tiêu chuẩn đối chiếu</span>
              <h2 class="ih-block-title">{{ currentPage().compareTitle }}</h2>
            </div>

            <div class="ih-compare-grid">
              <div class="ih-compare-card"
                   *ngFor="let col of currentPage().compareColumns"
                   [class.is-good]="col.tone === 'good'"
                   [class.is-warn]="col.tone === 'warn'">
                <div class="ih-compare-head">
                  <span class="ih-compare-ico"><i class="fas" [ngClass]="col.icon"></i></span>
                  <h3 class="ih-compare-title">{{ col.title }}</h3>
                </div>
                <ul class="ih-compare-list">
                  <li *ngFor="let line of col.items">
                    <i class="fas" [ngClass]="col.tone === 'good' ? 'fa-check' : 'fa-xmark'"></i>
                    <span>{{ line }}</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          <!-- BLOCK 3: RICH FEATURE / OFFICE / JOB / PILLAR ICON CARDS -->
          <section class="ih-block" *ngIf="currentPage().featureCards && currentPage().featureCards!.length > 0">
            <div class="ih-block-head" *ngIf="currentPage().featureGridTitle">
              <span class="ih-block-eyebrow"><i class="fas fa-sparkles"></i> Điểm nổi bật</span>
              <h2 class="ih-block-title">{{ currentPage().featureGridTitle }}</h2>
            </div>

            <div class="ih-feat-grid" [class.cols-3]="currentPage().featureCards!.length === 3">
              <div class="ih-feat-card" *ngFor="let card of currentPage().featureCards">
                <div class="ih-feat-top">
                  <div class="ih-feat-ico"><i class="fas" [ngClass]="card.icon"></i></div>
                  <span *ngIf="card.tag" class="ih-feat-tag">{{ card.tag }}</span>
                </div>
                <h3 class="ih-feat-title">{{ card.title }}</h3>
                <p class="ih-feat-desc">{{ card.desc }}</p>
              </div>
            </div>
          </section>

          <!-- BLOCK 4: STRUCTURED EDITORIAL CLAUSES & DETAILS -->
          <article class="ih-editorial-card" *ngIf="currentPage().sections.length > 0 || (currentPage().faqs && currentPage().faqs!.length > 0)">
            <div class="ih-sections" *ngIf="currentPage().sections.length > 0">
              <section class="ih-sec" *ngFor="let sec of currentPage().sections">
                <div class="ih-sec-head">
                  <span class="ih-sec-ico" *ngIf="sec.icon"><i class="fas" [ngClass]="sec.icon"></i></span>
                  <h2 class="ih-sec-heading">{{ sec.heading }}</h2>
                </div>

                <p class="ih-para" *ngFor="let p of sec.paragraphs">{{ p }}</p>

                <ul class="ih-bullets" *ngIf="sec.bullets && sec.bullets.length > 0">
                  <li *ngFor="let b of sec.bullets">
                    <i class="fas fa-check"></i>
                    <span>{{ b }}</span>
                  </li>
                </ul>

                <div class="ih-callout" *ngIf="sec.callout">
                  <i class="fas fa-circle-info"></i>
                  <div>{{ sec.callout }}</div>
                </div>
              </section>
            </div>

            <!-- Interactive FAQ Accordion -->
            <div class="ih-faq-block" *ngIf="currentPage().faqs && currentPage().faqs!.length > 0">
              <div class="ih-sec-head mb-3">
                <span class="ih-sec-ico"><i class="fas fa-circle-question"></i></span>
                <h2 class="ih-sec-heading">Câu hỏi thường gặp</h2>
              </div>
              <div class="ih-faq-list">
                <div class="ih-faq-item" *ngFor="let fq of currentPage().faqs; let i = index" [class.open]="openFaqIndex() === i">
                  <button type="button" class="ih-faq-q" (click)="toggleFaq(i)">
                    <span>{{ fq.question }}</span>
                    <i class="fas" [ngClass]="openFaqIndex() === i ? 'fa-chevron-up' : 'fa-chevron-down'"></i>
                  </button>
                  <div class="ih-faq-a" *ngIf="openFaqIndex() === i">{{ fq.answer }}</div>
                </div>
              </div>
            </div>
          </article>

          <!-- BLOCK 5: CONTEXTUAL ACTION BANNER -->
          <section class="ih-cta-banner" *ngIf="visibleCtas().length > 0">
            <div class="ih-cta-left">
              <div class="ih-cta-ico"><i class="fas" [ngClass]="currentPage().icon"></i></div>
              <div>
                <div class="ih-cta-title">Sẵn sàng trải nghiệm cùng SmartStay?</div>
                <div class="ih-cta-desc">Chuyển nhanh tới tính năng phù hợp ngay bên dưới chỉ với một chạm.</div>
              </div>
            </div>
            <div class="ih-cta-actions">
              <a
                *ngFor="let c of visibleCtas()"
                [routerLink]="c.route"
                [queryParams]="c.queryParams || null"
                [class]="c.primary ? 'ih-btn-primary' : 'ih-btn-secondary'">
                <i *ngIf="c.icon" class="fas" [ngClass]="c.icon"></i>
                <span>{{ c.label }}</span>
                <i class="fas fa-arrow-right ih-btn-arrow"></i>
              </a>
            </div>
          </section>

          <div class="ih-back-row">
            <a routerLink="/" class="ih-back-link">
              <i class="fas fa-arrow-left"></i>
              <span>Quay lại Trang chủ SmartStay</span>
            </a>
          </div>
        </div>
      </main>

      <!-- Unified 5-Column SmartStay Footer -->
      <app-site-footer></app-site-footer>

      <!-- Floating Ask AI Concierge -->
      <app-ai-concierge-widget></app-ai-concierge-widget>
    </div>
  `,
  styles: [`
    :host { display: block; }

    .ih-root {
      --ih-bg: #f8fafc;
      --ih-surface: #ffffff;
      --ih-subtle: #f1f5f9;
      --ih-border: #e2e8f0;
      --ih-text: #0f172a;
      --ih-text-2: #334155;
      --ih-muted: #64748b;
      --ih-accent: #4f46e5;
      --ih-accent-soft: #eef2ff;
      --ih-accent-border: #c7d2fe;
      --ih-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);

      min-height: 100vh;
      display: flex;
      flex-direction: column;
      background: var(--ih-bg);
      color: var(--ih-text);
      font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Plus Jakarta Sans', 'Segoe UI', sans-serif;
    }

    .ih-root.dark-mode {
      --ih-bg: #0b1120;
      --ih-surface: #111827;
      --ih-subtle: #1e293b;
      --ih-border: rgba(148, 163, 184, 0.16);
      --ih-text: #f8fafc;
      --ih-text-2: #cbd5e1;
      --ih-muted: #94a3b8;
      --ih-accent: #818cf8;
      --ih-accent-soft: rgba(99, 102, 241, 0.16);
      --ih-accent-border: rgba(99, 102, 241, 0.35);
      --ih-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
    }

    .ih-wide {
      max-width: 1080px;
      margin: 0 auto;
      width: 100%;
    }

    /* Sticky Top Header */
    .ih-header {
      position: sticky;
      top: 0;
      z-index: 90;
      background: var(--ih-surface);
      border-bottom: 1px solid var(--ih-border);
      backdrop-filter: blur(12px);
    }

    .ih-header-inner {
      max-width: 1200px;
      margin: 0 auto;
      padding: 12px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .ih-brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
    }

    .ih-brand-ico {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      background: #4f46e5;
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.9rem;
    }
    .ih-brand-ico i { color: #ffffff !important; }

    .ih-brand-text {
      font-size: 1.08rem;
      font-weight: 500;
      color: var(--ih-text);
      letter-spacing: -0.02em;
    }
    .ih-brand-text strong { font-weight: 800; }

    .ih-nav { display: flex; align-items: center; gap: 6px; }
    .ih-nav-link {
      padding: 7px 12px;
      border-radius: 8px;
      font-size: 0.84rem;
      font-weight: 600;
      color: var(--ih-text-2);
      text-decoration: none;
      transition: background 0.15s ease, color 0.15s ease;
    }
    .ih-nav-link:hover { background: var(--ih-subtle); color: var(--ih-accent); }

    .ih-header-actions { display: flex; align-items: center; gap: 10px; }
    .ih-theme-btn {
      width: 36px; height: 36px; border-radius: 9px;
      border: 1px solid var(--ih-border);
      background: var(--ih-subtle);
      color: var(--ih-text-2);
      display: inline-flex; align-items: center; justify-content: center;
      cursor: pointer;
    }
    .ih-cta-pill {
      padding: 8px 16px; border-radius: 999px;
      background: #4f46e5; color: #ffffff !important;
      font-size: 0.82rem; font-weight: 600; text-decoration: none;
    }
    .ih-cta-pill:hover { background: #4338ca; }

    /* ===============================================================
       3 DISTINCT HERO STYLES
       =============================================================== */
    .ih-photo-hero {
      background-size: cover;
      background-position: center;
      padding: 46px 24px 48px;
      color: #ffffff;
    }

    .ih-shield-hero {
      background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 60%, #1e293b 100%);
      padding: 44px 24px 46px;
      color: #ffffff;
      border-bottom: 1px solid rgba(148, 163, 184, 0.16);
    }

    .ih-shield-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 150px;
      gap: 28px;
      align-items: center;
    }

    .ih-shield-emblem {
      display: flex;
      justify-content: center;
    }

    .ih-shield-ring {
      width: 118px;
      height: 118px;
      border-radius: 28px;
      background: rgba(99, 102, 241, 0.18);
      border: 1px solid rgba(165, 180, 252, 0.35);
      box-shadow: 0 20px 44px rgba(15, 23, 42, 0.45);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 2.8rem;
      color: #c7d2fe;
    }

    .ih-clean-hero {
      background: var(--ih-surface);
      border-bottom: 1px solid var(--ih-border);
      padding: 36px 24px 38px;
    }

    .ih-clean-hero-row {
      display: flex;
      align-items: flex-start;
      gap: 20px;
    }

    .ih-clean-ico-box {
      width: 58px;
      height: 58px;
      border-radius: 16px;
      background: var(--ih-accent-soft);
      border: 1px solid var(--ih-accent-border);
      color: var(--ih-accent);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.45rem;
      flex-shrink: 0;
      margin-top: 2px;
    }

    .ih-clean-hero-copy { flex: 1; min-width: 0; }

    /* Shared Hero Typography */
    .ih-breadcrumb {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 0.77rem;
      color: var(--ih-muted);
      margin-bottom: 16px;
    }
    .ih-breadcrumb a { color: inherit; text-decoration: none; }
    .ih-breadcrumb a:hover { text-decoration: underline; }
    .ih-breadcrumb i { font-size: 0.6rem; opacity: 0.65; }
    .ih-bc-current { font-weight: 650; color: var(--ih-text-2); }

    .ih-breadcrumb.on-dark,
    .ih-breadcrumb.on-dark a,
    .ih-breadcrumb.on-dark span { color: #cbd5e1 !important; }
    .ih-breadcrumb.on-dark .ih-bc-current { color: #ffffff !important; }

    .ih-hero-meta {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 12px;
    }

    .ih-cat-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 999px;
      background: var(--ih-accent-soft);
      border: 1px solid var(--ih-accent-border);
      color: var(--ih-accent);
      font-size: 0.74rem;
      font-weight: 700;
    }

    .ih-cat-badge.on-dark {
      background: rgba(255, 255, 255, 0.14);
      border-color: rgba(255, 255, 255, 0.25);
      color: #ffffff !important;
      backdrop-filter: blur(8px);
    }

    .ih-updated {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 0.77rem;
      color: var(--ih-muted);
    }
    .ih-updated.on-dark { color: #cbd5e1 !important; }

    .ih-title {
      font-size: clamp(1.65rem, 3vw, 2.3rem);
      font-weight: 800;
      letter-spacing: -0.03em;
      line-height: 1.2;
      color: var(--ih-text);
      margin: 0 0 10px 0;
    }
    .ih-title.on-dark { color: #ffffff !important; }

    .ih-subtitle {
      font-size: 1rem;
      line-height: 1.65;
      color: var(--ih-text-2);
      margin: 0;
      max-width: 760px;
    }
    .ih-subtitle.on-dark { color: #e2e8f0 !important; }

    /* Highlights Strip (3 cards with icons) */
    .ih-highlights {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
      margin-top: 28px;
    }

    .ih-hl-card {
      display: flex;
      align-items: flex-start;
      gap: 13px;
      padding: 16px 18px;
      border-radius: 14px;
      background: var(--ih-subtle);
      border: 1px solid var(--ih-border);
    }

    .ih-hl-card.on-dark {
      background: rgba(15, 23, 42, 0.62);
      border-color: rgba(255, 255, 255, 0.18);
      backdrop-filter: blur(12px);
    }

    .ih-hl-ico {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background: var(--ih-accent-soft);
      border: 1px solid var(--ih-accent-border);
      color: var(--ih-accent);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.96rem;
      flex-shrink: 0;
    }

    .ih-hl-ico.on-dark {
      background: rgba(99, 102, 241, 0.28);
      border-color: rgba(165, 180, 252, 0.35);
      color: #ffffff !important;
    }

    .ih-hl-label {
      font-size: 0.69rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--ih-muted);
    }
    .ih-hl-card.on-dark .ih-hl-label { color: #cbd5e1 !important; }

    .ih-hl-val {
      font-size: 1.08rem;
      font-weight: 800;
      color: var(--ih-text);
      margin-top: 2px;
    }
    .ih-hl-card.on-dark .ih-hl-val { color: #ffffff !important; }

    .ih-hl-sub {
      font-size: 0.76rem;
      color: var(--ih-muted);
      margin-top: 3px;
      line-height: 1.4;
    }
    .ih-hl-card.on-dark .ih-hl-sub { color: #cbd5e1 !important; }

    /* ===============================================================
       MAIN CONTENT BLOCKS
       =============================================================== */
    .ih-main {
      flex: 1;
      padding: 36px 24px 60px;
    }

    .ih-stack {
      display: flex;
      flex-direction: column;
      gap: 28px;
    }

    .ih-block-head {
      margin-bottom: 16px;
    }

    .ih-block-eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.72rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--ih-accent);
      margin-bottom: 5px;
    }

    .ih-block-title {
      font-size: 1.32rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: var(--ih-text);
      margin: 0;
    }

    /* Visual Step Cards */
    .ih-steps-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 14px;
    }
    .ih-steps-grid.cols-3 {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .ih-step-card {
      background: var(--ih-surface);
      border: 1px solid var(--ih-border);
      border-radius: 16px;
      padding: 20px;
      box-shadow: var(--ih-shadow);
      transition: transform 0.18s ease, border-color 0.18s ease;
    }

    .ih-step-card:hover {
      transform: translateY(-3px);
      border-color: var(--ih-accent-border);
    }

    .ih-step-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
    }

    .ih-step-num {
      font-size: 1.4rem;
      font-weight: 900;
      letter-spacing: -0.04em;
      color: var(--ih-accent);
      opacity: 0.85;
    }

    .ih-step-ico {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      background: var(--ih-accent-soft);
      color: var(--ih-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.92rem;
    }

    .ih-step-title {
      font-size: 0.94rem;
      font-weight: 750;
      color: var(--ih-text);
      margin: 0 0 7px 0;
      line-height: 1.35;
    }

    .ih-step-desc {
      font-size: 0.82rem;
      line-height: 1.6;
      color: var(--ih-muted);
      margin: 0;
    }

    /* Comparison Cards (Safe vs Warning) */
    .ih-compare-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
    }

    .ih-compare-card {
      background: var(--ih-surface);
      border: 1px solid var(--ih-border);
      border-radius: 16px;
      padding: 22px 24px;
      box-shadow: var(--ih-shadow);
    }

    .ih-compare-card.is-good { border-top: 3px solid #10b981; }
    .ih-compare-card.is-warn { border-top: 3px solid #f59e0b; }

    .ih-compare-head {
      display: flex;
      align-items: center;
      gap: 11px;
      margin-bottom: 14px;
    }

    .ih-compare-ico {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.96rem;
      flex-shrink: 0;
    }

    .ih-compare-card.is-good .ih-compare-ico {
      background: rgba(16, 185, 129, 0.14);
      color: #059669;
    }
    .ih-compare-card.is-warn .ih-compare-ico {
      background: rgba(245, 158, 11, 0.15);
      color: #d97706;
    }

    .ih-compare-title {
      font-size: 0.98rem;
      font-weight: 750;
      color: var(--ih-text);
      margin: 0;
    }

    .ih-compare-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .ih-compare-list li {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      font-size: 0.86rem;
      line-height: 1.55;
      color: var(--ih-text-2);
    }

    .ih-compare-card.is-good .ih-compare-list li i {
      color: #10b981;
      margin-top: 4px;
      flex-shrink: 0;
    }
    .ih-compare-card.is-warn .ih-compare-list li i {
      color: #f59e0b;
      margin-top: 4px;
      flex-shrink: 0;
    }

    /* Feature / Office / Job / Pillar Icon Cards */
    .ih-feat-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
    }
    .ih-feat-grid.cols-3 {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .ih-feat-card {
      background: var(--ih-surface);
      border: 1px solid var(--ih-border);
      border-radius: 16px;
      padding: 22px;
      box-shadow: var(--ih-shadow);
      transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
    }

    .ih-feat-card:hover {
      transform: translateY(-2px);
      border-color: var(--ih-accent-border);
      box-shadow: 0 10px 26px rgba(79, 70, 229, 0.08);
    }

    .ih-feat-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 13px;
    }

    .ih-feat-ico {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      background: var(--ih-accent-soft);
      border: 1px solid var(--ih-accent-border);
      color: var(--ih-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.02rem;
    }

    .ih-feat-tag {
      padding: 3px 10px;
      border-radius: 999px;
      background: var(--ih-subtle);
      border: 1px solid var(--ih-border);
      font-size: 0.7rem;
      font-weight: 700;
      color: var(--ih-muted);
    }

    .ih-feat-title {
      font-size: 0.98rem;
      font-weight: 750;
      color: var(--ih-text);
      margin: 0 0 7px 0;
      line-height: 1.35;
    }

    .ih-feat-desc {
      font-size: 0.85rem;
      line-height: 1.62;
      color: var(--ih-text-2);
      margin: 0;
    }

    /* Editorial Sections Card */
    .ih-editorial-card {
      background: var(--ih-surface);
      border: 1px solid var(--ih-border);
      border-radius: 18px;
      padding: 30px 34px;
      box-shadow: var(--ih-shadow);
    }

    .ih-sections {
      display: flex;
      flex-direction: column;
      gap: 26px;
    }

    .ih-sec-head {
      display: flex;
      align-items: center;
      gap: 11px;
      margin-bottom: 10px;
    }

    .ih-sec-ico {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      background: var(--ih-accent-soft);
      color: var(--ih-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
      flex-shrink: 0;
    }

    .ih-sec-heading {
      font-size: 1.08rem;
      font-weight: 750;
      color: var(--ih-text);
      margin: 0;
    }

    .ih-para {
      font-size: 0.93rem;
      line-height: 1.74;
      color: var(--ih-text-2);
      margin: 0 0 10px 0;
    }

    .ih-bullets {
      list-style: none;
      margin: 12px 0 0 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }

    .ih-bullets li {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      font-size: 0.9rem;
      line-height: 1.6;
      color: var(--ih-text-2);
    }

    .ih-bullets li i {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: var(--ih-accent-soft);
      color: var(--ih-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.63rem;
      flex-shrink: 0;
      margin-top: 3px;
    }

    .ih-callout {
      margin-top: 14px;
      padding: 14px 18px;
      border-radius: 12px;
      background: var(--ih-accent-soft);
      border-left: 3px solid #4f46e5;
      display: flex;
      align-items: flex-start;
      gap: 11px;
      font-size: 0.88rem;
      line-height: 1.62;
      color: var(--ih-text);
    }
    .ih-callout i { color: var(--ih-accent); margin-top: 3px; flex-shrink: 0; }

    /* FAQ Accordion */
    .ih-faq-block {
      margin-top: 28px;
      padding-top: 24px;
      border-top: 1px solid var(--ih-border);
    }
    .ih-faq-list { display: flex; flex-direction: column; gap: 10px; }
    .ih-faq-item {
      border: 1px solid var(--ih-border);
      border-radius: 12px;
      overflow: hidden;
      background: var(--ih-subtle);
    }
    .ih-faq-q {
      width: 100%;
      padding: 14px 18px;
      border: none;
      background: transparent;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      text-align: left;
      font-size: 0.9rem;
      font-weight: 700;
      color: var(--ih-text);
      cursor: pointer;
    }
    .ih-faq-a {
      padding: 0 18px 16px;
      font-size: 0.88rem;
      line-height: 1.68;
      color: var(--ih-text-2);
    }

    /* Bottom Action Banner */
    .ih-cta-banner {
      background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
      border-radius: 18px;
      padding: 26px 30px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 18px;
      color: #ffffff;
    }

    .ih-cta-left {
      display: flex;
      align-items: center;
      gap: 15px;
    }

    .ih-cta-ico {
      width: 46px;
      height: 46px;
      border-radius: 12px;
      background: rgba(99, 102, 241, 0.28);
      border: 1px solid rgba(165, 180, 252, 0.35);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.15rem;
      flex-shrink: 0;
    }

    .ih-cta-title {
      font-size: 1.04rem;
      font-weight: 750;
      color: #ffffff !important;
    }

    .ih-cta-desc {
      font-size: 0.83rem;
      color: #cbd5e1 !important;
      margin-top: 2px;
    }

    .ih-cta-actions {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }

    .ih-btn-primary,
    .ih-btn-secondary {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 18px;
      border-radius: 10px;
      font-size: 0.84rem;
      font-weight: 650;
      text-decoration: none;
      transition: all 0.16s ease;
    }

    .ih-btn-primary {
      background: #4f46e5;
      color: #ffffff !important;
      border: 1px solid #6366f1;
    }
    .ih-btn-primary span, .ih-btn-primary i { color: #ffffff !important; }
    .ih-btn-primary:hover { background: #4338ca; transform: translateY(-1px); }

    .ih-btn-secondary {
      background: rgba(255, 255, 255, 0.1);
      color: #ffffff !important;
      border: 1px solid rgba(255, 255, 255, 0.24);
    }
    .ih-btn-secondary span, .ih-btn-secondary i { color: #ffffff !important; }
    .ih-btn-secondary:hover { background: rgba(255, 255, 255, 0.18); }

    .ih-btn-arrow { font-size: 0.72rem; }

    .ih-back-row { padding-top: 4px; }
    .ih-back-link {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 0.84rem;
      font-weight: 600;
      color: var(--ih-muted);
      text-decoration: none;
    }
    .ih-back-link:hover { color: var(--ih-accent); }

    @media (max-width: 960px) {
      .ih-steps-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .ih-steps-grid.cols-3,
      .ih-feat-grid.cols-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .ih-shield-grid { grid-template-columns: 1fr; }
      .ih-shield-emblem { display: none; }
    }

    @media (max-width: 720px) {
      .ih-nav { display: none; }
      .ih-highlights,
      .ih-compare-grid,
      .ih-feat-grid,
      .ih-feat-grid.cols-3,
      .ih-steps-grid,
      .ih-steps-grid.cols-3 { grid-template-columns: 1fr; }
      .ih-clean-hero-row { flex-direction: column; gap: 14px; }
      .ih-editorial-card { padding: 22px 18px; }
      .ih-cta-banner { padding: 20px 18px; }
      .ih-main { padding: 24px 16px 44px; }
    }
  `]
})
export class InfoPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  readonly allPages = INFO_HUB_PAGES;
  readonly activeSlug = signal<string>('about');
  readonly openFaqIndex = signal<number | null>(0);
  readonly isDark = signal<boolean>(false);

  readonly currentPage = computed<InfoPageEntry>(() => {
    const slug = this.activeSlug();
    return this.allPages.find(p => p.slug === slug) || this.allPages.find(p => p.slug === 'about') || this.allPages[0];
  });

  readonly visibleCtas = computed<InfoCta[]>(() => {
    const isAgent = this.authService.isAgent();
    return this.currentPage().ctas.filter(c => {
      if (!isAgent) return true;
      if (c.route.startsWith('/auth/register/host')) return false;
      if (c.route === '/profile' && c.queryParams?.['tab'] === 'partner') return false;
      if (c.route === '/info/affiliate-partner') return false;
      return true;
    });
  });

  ngOnInit(): void {
    this.syncThemeFromBody();
    this.route.paramMap.subscribe(params => {
      const slug = params.get('slug') || 'about';
      if (this.authService.isAgent() && slug === 'affiliate-partner') {
        this.router.navigate(['/info', 'partner-help'], { replaceUrl: true });
        return;
      }
      const exists = this.allPages.some(p => p.slug === slug);
      if (!exists) {
        this.router.navigate(['/info', 'about'], { replaceUrl: true });
        return;
      }
      this.activeSlug.set(slug);
      this.openFaqIndex.set(0);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  toggleFaq(idx: number): void {
    this.openFaqIndex.set(this.openFaqIndex() === idx ? null : idx);
  }

  toggleTheme(): void {
    const nextDark = !this.isDark();
    this.isDark.set(nextDark);
    try {
      localStorage.setItem('smartstay_theme', nextDark ? 'dark' : 'light');
      document.body.classList.toggle('theme-light', !nextDark);
      document.body.classList.toggle('theme-dark', nextDark);
    } catch {}
  }

  private syncThemeFromBody(): void {
    try {
      const saved = localStorage.getItem('smartstay_theme');
      const dark = saved === 'dark' || document.body.classList.contains('theme-dark');
      this.isDark.set(dark);
    } catch {}
  }
}
