import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { SiteFooterComponent } from '../../shared/components/site-footer/site-footer.component';
import { AiConciergeWidgetComponent } from '../../shared/components/ai-concierge-widget/ai-concierge-widget.component';

type MoodKey = 'ALL' | 'BEACH' | 'MOUNTAIN' | 'HERITAGE' | 'CITY' | 'RIVER';
type SeasonKey = 'SPRING' | 'SUMMER' | 'AUTUMN' | 'WINTER';

interface SeasonalSpotlightItem {
  rankPosition: number;
  city: string;
  region?: 'NORTH' | 'CENTRAL' | 'SOUTH' | string;
  imageUrl: string;
  propertyCount: number;
  availableRoomTypesCount: number;
  totalAvailableRooms: number;
  realBookingsCount?: number;
  minPrice: number;
  seasonalScore: number;
  matchPercent: number;
  climateScore: number;
  demandScore: number;
  seasonKey: SeasonKey | string;
  seasonalTag: string;
  vibeLabel: string;
  weatherSummary: string;
  seasonalHeadline: string;
  seasonalHighlights: string[];
  whyNow: string;
}

interface SeasonalSpotlightPayload {
  algorithmName: string;
  algorithmSummary: string;
  currentMonth: number;
  currentSeason: SeasonKey;
  currentSeasonLabel: string;
  activeMonth: number;
  activeSeason: SeasonKey;
  activeSeasonLabel: string;
  activeSeasonMonths: string;
  activeSeasonIcon: string;
  editorialHeadline: string;
  editorialSummary: string;
  isCurrentSeason: boolean;
  totalEvaluatedCities: number;
  items: SeasonalSpotlightItem[];
}

interface NationwideDestinationItem {
  rankPosition?: number;
  city: string;
  region?: 'NORTH' | 'CENTRAL' | 'SOUTH' | string;
  subtitle: string;
  imageUrl: string;
  seasonLabel?: string;
  highlights?: string;
  propertyCount: number;
  availableRoomTypesCount: number;
  totalAvailableRooms: number;
  minPrice: number;
  realBookingsCount?: number;
  trendScore?: number;
}

interface CityEnrichment {
  season: string;
  highlights: string[];
  moods: MoodKey[];
  photo?: string;
}

interface RegionSection {
  key: 'NORTH' | 'CENTRAL' | 'SOUTH';
  title: string;
  subtitle: string;
  icon: string;
  items: NationwideDestinationItem[];
}

interface CuratedRoute {
  badge: string;
  title: string;
  duration: string;
  description: string;
  stops: string[];
  icon: string;
}

@Component({
  selector: 'app-destinations-hub',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SiteFooterComponent, AiConciergeWidgetComponent],
  template: `
    <div class="dh-root">

      <!-- ===== STICKY TOP HEADER ===== -->
      <header class="dh-header">
        <div class="dh-container dh-header-inner">
          <a routerLink="/" class="dh-brand">
            <span class="dh-brand-ico"><i class="fas fa-hotel"></i></span>
            <div>
              <div class="dh-brand-name">Smart<span>Stay</span></div>
              <div class="dh-brand-sub">Bản đồ điểm đến Việt Nam</div>
            </div>
          </a>

          <nav class="dh-nav">
            <a routerLink="/" class="dh-nav-link">Trang chủ</a>
            <a routerLink="/destinations" class="dh-nav-link is-active">Khám phá toàn quốc</a>
            <a routerLink="/search" class="dh-nav-link">Tìm kiếm</a>
            <a routerLink="/blog" class="dh-nav-link">Cẩm nang du lịch</a>
          </nav>

          <div class="dh-header-right">
            <a routerLink="/blog" class="dh-btn-ghost">
              <i class="far fa-newspaper"></i>
              <span>Bài viết</span>
            </a>
            <a routerLink="/search" class="dh-btn-primary">
              <i class="fas fa-magnifying-glass"></i>
              <span>Tìm kiếm nâng cao</span>
            </a>
          </div>
        </div>
      </header>

      <!-- ===== CINEMATIC EDITORIAL HERO ===== -->
      <section class="dh-hero">
        <div class="dh-hero-bg"></div>
        <div class="dh-hero-scrim"></div>

        <div class="dh-container dh-hero-content">
          <div class="dh-hero-eyebrow">
            <i class="fas fa-compass"></i>
            <span>SMARTSTAY VIETNAM ATLAS · {{ destinations().length || 27 }} TỈNH THÀNH</span>
          </div>

          <h1 class="dh-hero-title">Khám Phá Dải Đất Hình Chữ S</h1>
          <p class="dh-hero-sub">
            Từ biển mây Tây Bắc, cố đô di sản miền Trung đến vịnh biển ngọc bích và miệt vườn sông nước phương Nam — chọn điểm đến truyền cảm hứng cho hành trình tiếp theo của bạn.
          </p>

          <!-- Floating Frosted Search Bar -->
          <div class="dh-hero-search">
            <i class="fas fa-magnifying-glass"></i>
            <input
              type="text"
              placeholder="Bạn muốn đi đâu? Nhập tỉnh/thành phố, đặc sản trải nghiệm (VD: Lào Cai, săn mây, vịnh, phố cổ...)"
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)" />
            <button *ngIf="searchQuery()" type="button" class="dh-hero-clear" (click)="searchQuery.set('')" aria-label="Xóa">
              <i class="fas fa-xmark"></i>
            </button>
            <button type="button" class="dh-hero-go" (click)="scrollToDirectory()">
              <span>Khám phá</span>
              <i class="fas fa-arrow-down"></i>
            </button>
          </div>

          <!-- Compact Live Atlas Metrics -->
          <div class="dh-hero-stats" *ngIf="!isLoading()">
            <div class="dh-hero-stat">
              <strong>{{ destinations().length }}</strong>
              <span>Tỉnh / Thành phố</span>
            </div>
            <span class="dh-hero-sep"></span>
            <div class="dh-hero-stat">
              <strong>{{ totalProperties() }}</strong>
              <span>Cơ sở đang hoạt động</span>
            </div>
            <span class="dh-hero-sep"></span>
            <div class="dh-hero-stat">
              <strong>3 Miền</strong>
              <span>Bắc · Trung · Nam</span>
            </div>
            <span class="dh-hero-sep"></span>
            <div class="dh-hero-stat">
              <strong>24/7</strong>
              <span>Cập nhật trực tiếp</span>
            </div>
          </div>
        </div>
      </section>

      <!-- ===== MAIN EDITORIAL BODY ===== -->
      <main class="dh-main">
        <div class="dh-container">

          <!-- 1. TRAVEL MOOD INSPIRATION STRIP -->
          <section class="dh-mood-section">
            <div class="dh-block-head">
              <div>
                <span class="dh-block-eyebrow">CHỌN CẢM HỨNG HÀNH TRÌNH</span>
                <h2 class="dh-block-title">Bạn đang tìm kiếm bầu không khí nào?</h2>
              </div>
              <button *ngIf="activeMood() !== 'ALL'" type="button" class="dh-link-clear" (click)="activeMood.set('ALL')">
                Xem tất cả cảm hứng
              </button>
            </div>

            <div class="dh-mood-grid">
              <button
                *ngFor="let m of moodOptions"
                type="button"
                class="dh-mood-card"
                [class.is-active]="activeMood() === m.key"
                (click)="activeMood.set(m.key)">
                <span class="dh-mood-ico"><i class="fas" [ngClass]="m.icon"></i></span>
                <div class="dh-mood-text">
                  <strong>{{ m.label }}</strong>
                  <span>{{ moodCount(m.key) }} điểm đến</span>
                </div>
              </button>
            </div>
          </section>

          <!-- 2. DYNAMIC 4-SEASON EDITORIAL SPOTLIGHT BENTO (SmartSeason v1.0) -->
          <section class="dh-bento-section" *ngIf="!isLoading() && activeSeasonalItems().length >= 4 && activeMood() === 'ALL' && !searchQuery().trim() && activeRegion() === 'ALL'">
            <div class="dh-bento-head">
              <div class="dh-bento-head-left">
                <div class="dh-season-eyebrow-row">
                  <span class="dh-block-eyebrow">GỢI Ý BIÊN TẬP THEO MÙA</span>
                  <span class="dh-season-live-chip" *ngIf="isViewingCurrentSeason()">
                    <span class="dh-live-dot"></span>
                    Tháng {{ currentMonth() }} · Đang là {{ activeSeasonMeta().label }}
                  </span>
                  <span class="dh-season-preview-chip" *ngIf="!isViewingCurrentSeason()">
                    <i class="far fa-calendar-check"></i>
                    Xem trước {{ activeSeasonMeta().label }} ({{ activeSeasonMeta().months }})
                  </span>
                </div>
                <h2 class="dh-block-title">
                  {{ isViewingCurrentSeason()
                      ? ('Điểm đến rực rỡ nhất ' + activeSeasonMeta().label + ' này')
                      : ('Gợi ý điểm đến lý tưởng cho ' + activeSeasonMeta().label) }}
                </h2>
                <p class="dh-season-summary" *ngIf="activeSeasonalPayload()?.editorialSummary as sum">
                  {{ sum }}
                </p>
              </div>

              <!-- 4-Season Interactive Switcher -->
              <div class="dh-season-switcher" role="tablist" aria-label="Chọn mùa du lịch">
                <button
                  *ngFor="let s of seasonOptions"
                  type="button"
                  role="tab"
                  class="dh-season-pill"
                  [class.is-active]="selectedSeason() === s.key"
                  [class.is-now]="currentSeasonKey() === s.key"
                  [attr.aria-selected]="selectedSeason() === s.key"
                  (click)="selectSeason(s.key)">
                  <i class="fas" [ngClass]="s.icon"></i>
                  <span class="dh-season-pill-label">{{ s.shortLabel }}</span>
                  <span class="dh-season-pill-months">{{ s.monthsShort }}</span>
                  <span *ngIf="currentSeasonKey() === s.key" class="dh-season-now-dot" title="Mùa hiện tại"></span>
                </button>
              </div>
            </div>

            <div class="dh-bento-grid">
              <!-- Big Lead Spotlight Card (#1 Seasonal Winner) -->
              <article
                *ngIf="activeSeasonalItems()[0] as lead"
                class="dh-bento-card dh-bento-lead"
                (click)="goToCitySearch(lead.city)">
                <img [src]="getSeasonalPhoto(lead)" [alt]="lead.city" loading="lazy" />
                <div class="dh-bento-scrim"></div>
                <div class="dh-bento-top">
                  <span class="dh-glass-pill">
                    <i class="fas fa-temperature-half"></i> {{ lead.weatherSummary }}
                  </span>
                  <div class="dh-bento-top-right">
                    <span class="dh-glass-pill dh-glass-match">
                      <i class="fas fa-sparkles"></i> Phù hợp {{ lead.matchPercent }}%
                    </span>
                    <span class="dh-glass-pill">{{ regionLabel(lead.region) }}</span>
                  </div>
                </div>
                <div class="dh-bento-bottom">
                  <span class="dh-bento-kicker">
                    <i class="fas" [ngClass]="activeSeasonMeta().icon"></i>
                    {{ lead.vibeLabel | uppercase }} · {{ lead.seasonalTag }}
                  </span>
                  <h3>{{ lead.city }}</h3>
                  <p>{{ lead.seasonalHeadline }}</p>
                  <div class="dh-bento-tags">
                    <span *ngFor="let h of lead.seasonalHighlights">{{ h }}</span>
                  </div>
                  <div class="dh-bento-foot">
                    <span>{{ lead.propertyCount }} cơ sở · Từ {{ lead.minPrice | number }}đ/đêm</span>
                    <span class="dh-bento-cta">Khám phá ngay <i class="fas fa-arrow-right"></i></span>
                  </div>
                </div>
              </article>

              <!-- 3 Secondary Bento Cards (Region & Vibe Balanced by SmartSeason v1.0) -->
              <div class="dh-bento-side">
                <article
                  *ngFor="let item of activeSeasonalItems().slice(1, 4)"
                  class="dh-bento-card dh-bento-mini"
                  (click)="goToCitySearch(item.city)">
                  <img [src]="getSeasonalPhoto(item)" [alt]="item.city" loading="lazy" />
                  <div class="dh-bento-scrim"></div>
                  <div class="dh-bento-top">
                    <span class="dh-glass-pill">
                      <i class="fas" [ngClass]="activeSeasonMeta().icon"></i> {{ item.seasonalTag }}
                    </span>
                    <span class="dh-glass-pill dh-glass-match">
                      {{ item.matchPercent }}% · {{ regionLabel(item.region) }}
                    </span>
                  </div>
                  <div class="dh-bento-bottom">
                    <div class="dh-mini-title-row">
                      <h4>{{ item.city }}</h4>
                      <span class="dh-mini-vibe">{{ item.vibeLabel }}</span>
                    </div>
                    <p>{{ item.seasonalHeadline }}</p>
                    <div class="dh-bento-foot">
                      <span>{{ item.weatherSummary }} · Từ {{ item.minPrice | number }}đ</span>
                      <i class="fas fa-arrow-right"></i>
                    </div>
                  </div>
                </article>
              </div>
            </div>

            <!-- Subtle SmartSeason Algorithm Strip -->
            <div class="dh-algo-strip" *ngIf="activeSeasonalPayload() as payload">
              <div class="dh-algo-left">
                <span class="dh-algo-badge"><i class="fas fa-compass-drafting"></i> {{ payload.algorithmName }}</span>
                <span>{{ payload.algorithmSummary }}</span>
              </div>
              <a routerLink="/blog" class="dh-link-more">
                <span>Đọc cẩm nang theo mùa</span>
                <i class="fas fa-arrow-right"></i>
              </a>
            </div>
          </section>

          <!-- 3. FULL NATIONWIDE PROVINCE DIRECTORY -->
          <section class="dh-directory-section" id="dh-directory">
            <div class="dh-dir-toolbar">
              <div class="dh-region-tabs" role="tablist">
                <button type="button" class="dh-region-tab" [class.active]="activeRegion() === 'ALL'" (click)="activeRegion.set('ALL')">
                  Toàn quốc <span>{{ regionCount('ALL') }}</span>
                </button>
                <button type="button" class="dh-region-tab" [class.active]="activeRegion() === 'NORTH'" (click)="activeRegion.set('NORTH')">
                  Miền Bắc <span>{{ regionCount('NORTH') }}</span>
                </button>
                <button type="button" class="dh-region-tab" [class.active]="activeRegion() === 'CENTRAL'" (click)="activeRegion.set('CENTRAL')">
                  Miền Trung <span>{{ regionCount('CENTRAL') }}</span>
                </button>
                <button type="button" class="dh-region-tab" [class.active]="activeRegion() === 'SOUTH'" (click)="activeRegion.set('SOUTH')">
                  Miền Nam <span>{{ regionCount('SOUTH') }}</span>
                </button>
              </div>

              <div class="dh-dir-right">
                <span class="dh-result-count">
                  <strong>{{ filteredDestinations().length }}</strong> tỉnh/thành phố
                </span>
                <select class="dh-sort-select" [ngModel]="sortBy()" (ngModelChange)="sortBy.set($event)" aria-label="Sắp xếp tỉnh thành">
                  <option value="TREND">Sắp xếp: Phổ biến nhất</option>
                  <option value="PROPERTIES">Nhiều cơ sở nhất</option>
                  <option value="PRICE_ASC">Giá khởi điểm tốt nhất</option>
                  <option value="NAME_ASC">Tên A → Z</option>
                </select>
              </div>
            </div>

            <!-- Loading Skeleton -->
            <div *ngIf="isLoading()" class="dh-grid">
              <div *ngFor="let sk of [1,2,3,4,5,6,7,8]" class="dh-skeleton-card"></div>
            </div>

            <!-- Empty State -->
            <div *ngIf="!isLoading() && filteredDestinations().length === 0" class="dh-empty">
              <div class="dh-empty-ico"><i class="fas fa-map-pin"></i></div>
              <h4>Không tìm thấy tỉnh/thành phố phù hợp</h4>
              <p>Thử đổi từ khóa, vùng miền hoặc cảm hứng trải nghiệm để xem toàn bộ {{ destinations().length }} điểm đến.</p>
              <button type="button" class="dh-btn-reset" (click)="resetFilters()">Đặt lại bộ lọc</button>
            </div>

            <!-- Grouped by 3 Regions -->
            <ng-container *ngIf="!isLoading() && isGroupedRegionView()">
              <div *ngFor="let sec of groupedRegionSections()" class="dh-region-group">
                <div class="dh-sec-head">
                  <div class="dh-sec-title-wrap">
                    <span class="dh-sec-ico"><i class="fas" [ngClass]="sec.icon"></i></span>
                    <div>
                      <h3 class="dh-sec-title">{{ sec.title }}</h3>
                      <p class="dh-sec-sub">{{ sec.subtitle }}</p>
                    </div>
                  </div>
                  <span class="dh-sec-count">{{ sec.items.length }} điểm đến</span>
                </div>

                <div class="dh-grid">
                  <article
                    *ngFor="let item of sec.items"
                    class="dh-card"
                    (click)="goToCitySearch(item.city)">
                    <div class="dh-card-media">
                      <img [src]="getDestinationPhoto(item)" [alt]="item.city" loading="lazy" />
                      <div class="dh-card-media-top">
                        <span class="dh-card-season"><i class="far fa-calendar"></i> {{ getSeasonDisplay(item) }}</span>
                      </div>
                      <span *ngIf="item.minPrice > 0" class="dh-card-price-pill">
                        Từ {{ item.minPrice | number }}đ
                      </span>
                    </div>

                    <div class="dh-card-body">
                      <div class="dh-card-head">
                        <h4 class="dh-card-city">{{ item.city }}</h4>
                        <i class="fas fa-arrow-right dh-card-arrow"></i>
                      </div>
                      <p class="dh-card-caption">{{ item.subtitle }}</p>

                      <div class="dh-card-tags">
                        <span *ngFor="let tag of getHighlightsList(item).slice(0, 2)" class="dh-exp-tag">{{ tag }}</span>
                      </div>

                      <div class="dh-card-metrics">
                        <div class="dh-card-metrics-left">
                          <span><i class="fas fa-building"></i> {{ item.propertyCount }} cơ sở</span>
                          <span class="dh-dot">·</span>
                          <span>{{ item.availableRoomTypesCount }} hạng phòng</span>
                        </div>
                        <button type="button" class="dh-guide-link" (click)="openCityGuide(item.city, $event)" [title]="'Đọc cẩm nang ' + item.city">
                          <i class="far fa-newspaper"></i>
                          <span>Cẩm nang</span>
                        </button>
                      </div>
                    </div>
                  </article>
                </div>
              </div>
            </ng-container>

            <!-- Flat Filtered / Sorted Grid -->
            <ng-container *ngIf="!isLoading() && !isGroupedRegionView() && filteredDestinations().length > 0">
              <div class="dh-grid">
                <article
                  *ngFor="let item of filteredDestinations()"
                  class="dh-card"
                  (click)="goToCitySearch(item.city)">
                  <div class="dh-card-media">
                    <img [src]="getDestinationPhoto(item)" [alt]="item.city" loading="lazy" />
                    <div class="dh-card-media-top">
                      <span class="dh-card-season"><i class="far fa-calendar"></i> {{ getSeasonDisplay(item) }}</span>
                      <span class="dh-card-region">{{ regionLabel(item.region) }}</span>
                    </div>
                    <span *ngIf="item.minPrice > 0" class="dh-card-price-pill">
                      Từ {{ item.minPrice | number }}đ
                    </span>
                  </div>

                  <div class="dh-card-body">
                    <div class="dh-card-head">
                      <h4 class="dh-card-city">{{ item.city }}</h4>
                      <i class="fas fa-arrow-right dh-card-arrow"></i>
                    </div>
                    <p class="dh-card-caption">{{ item.subtitle }}</p>

                    <div class="dh-card-tags">
                      <span *ngFor="let tag of getHighlightsList(item).slice(0, 2)" class="dh-exp-tag">{{ tag }}</span>
                    </div>

                    <div class="dh-card-metrics">
                      <div class="dh-card-metrics-left">
                        <span><i class="fas fa-building"></i> {{ item.propertyCount }} cơ sở</span>
                        <span class="dh-dot">·</span>
                        <span>{{ item.availableRoomTypesCount }} hạng phòng</span>
                      </div>
                      <button type="button" class="dh-guide-link" (click)="openCityGuide(item.city, $event)" [title]="'Đọc cẩm nang ' + item.city">
                        <i class="far fa-newspaper"></i>
                        <span>Cẩm nang</span>
                      </button>
                    </div>
                  </div>
                </article>
              </div>
            </ng-container>
          </section>

          <!-- 4. CURATED MULTI-STOP VIETNAM JOURNEYS (Pure Travel Inspiration, No Rooms) -->
          <section class="dh-routes-section">
            <div class="dh-block-head">
              <div>
                <span class="dh-block-eyebrow">GỢI Ý CUNG ĐƯỜNG XUYÊN VIỆT</span>
                <h2 class="dh-block-title">Hành trình liên tỉnh được yêu thích</h2>
              </div>
              <a routerLink="/blog" class="dh-link-more">
                <span>Xem thêm kinh nghiệm du lịch</span>
                <i class="fas fa-arrow-right"></i>
              </a>
            </div>

            <div class="dh-routes-grid">
              <div *ngFor="let r of curatedRoutes" class="dh-route-card">
                <div class="dh-route-top">
                  <span class="dh-route-ico"><i class="fas" [ngClass]="r.icon"></i></span>
                  <div class="dh-route-badges">
                    <span class="dh-route-badge">{{ r.badge }}</span>
                    <span class="dh-route-dur"><i class="far fa-clock"></i> {{ r.duration }}</span>
                  </div>
                </div>
                <h3 class="dh-route-title">{{ r.title }}</h3>
                <p class="dh-route-desc">{{ r.description }}</p>

                <div class="dh-route-stops">
                  <ng-container *ngFor="let stop of r.stops; let last = last">
                    <button type="button" class="dh-stop-chip" (click)="goToCitySearch(stop)">
                      <i class="fas fa-location-dot"></i>
                      <span>{{ stop }}</span>
                    </button>
                    <i *ngIf="!last" class="fas fa-chevron-right dh-stop-sep"></i>
                  </ng-container>
                </div>
              </div>
            </div>
          </section>

        </div>
      </main>

      <!-- Unified Storefront Footer -->
      <app-site-footer></app-site-footer>

      <!-- Floating Ask AI Concierge -->
      <app-ai-concierge-widget></app-ai-concierge-widget>
    </div>
  `,
  styles: [`
    :host {
      --dh-bg: #f8fafc;
      --dh-surface: #ffffff;
      --dh-subtle: #f1f5f9;
      --dh-border: #e2e8f0;
      --dh-border-strong: #cbd5e1;
      --dh-text: #0f172a;
      --dh-text-2: #334155;
      --dh-muted: #64748b;
      --dh-accent: #4f46e5;
      --dh-accent-hover: #4338ca;
      --dh-accent-soft: #eef2ff;
      --dh-accent-border: #c7d2fe;
      --dh-shadow: 0 2px 10px rgba(15, 23, 42, 0.05);
      --dh-shadow-hover: 0 16px 32px rgba(15, 23, 42, 0.11);
      display: block;
      min-height: 100vh;
      font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    :host-context(body.theme-dark),
    :host-context(.dark-mode),
    :host-context([data-theme="dark"]),
    :host-context([data-bs-theme="dark"]) {
      --dh-bg: #0b1120;
      --dh-surface: #111827;
      --dh-subtle: #1e293b;
      --dh-border: #1f2937;
      --dh-border-strong: #334155;
      --dh-text: #f8fafc;
      --dh-text-2: #cbd5e1;
      --dh-muted: #94a3b8;
      --dh-accent: #818cf8;
      --dh-accent-hover: #4f46e5;
      --dh-accent-soft: rgba(99, 102, 241, 0.16);
      --dh-accent-border: rgba(129, 140, 248, 0.36);
      --dh-shadow: 0 4px 14px rgba(0, 0, 0, 0.28);
      --dh-shadow-hover: 0 18px 36px rgba(0, 0, 0, 0.5);
    }

    .dh-root {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      background: var(--dh-bg);
      color: var(--dh-text);
    }

    .dh-container {
      width: 100%;
      max-width: 1240px;
      margin: 0 auto;
      padding: 0 24px;
    }

    /* ===== HEADER ===== */
    .dh-header {
      position: sticky;
      top: 0;
      z-index: 1020;
      background: var(--dh-surface);
      border-bottom: 1px solid var(--dh-border);
    }

    .dh-header-inner {
      height: 66px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .dh-brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
    }

    .dh-brand-ico {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: #4f46e5;
      color: #ffffff !important;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
    }
    .dh-brand-ico i { color: #ffffff !important; }

    .dh-brand-name {
      font-size: 1.05rem;
      font-weight: 850;
      letter-spacing: -0.02em;
      color: var(--dh-text);
      line-height: 1.1;
    }
    .dh-brand-name span { color: var(--dh-accent); }
    .dh-brand-sub { font-size: 0.7rem; color: var(--dh-muted); }

    .dh-nav { display: flex; align-items: center; gap: 6px; }
    .dh-nav-link {
      padding: 7px 13px;
      border-radius: 9px;
      text-decoration: none;
      font-size: 0.82rem;
      font-weight: 700;
      color: var(--dh-muted);
      transition: all 0.15s ease;
    }
    .dh-nav-link:hover { background: var(--dh-subtle); color: var(--dh-text); }
    .dh-nav-link.is-active { background: var(--dh-accent-soft); color: var(--dh-accent); }

    .dh-header-right { display: flex; align-items: center; gap: 8px; }

    .dh-btn-ghost {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 13px;
      border-radius: 10px;
      border: 1px solid var(--dh-border);
      background: transparent;
      color: var(--dh-text-2);
      text-decoration: none;
      font-size: 0.8rem;
      font-weight: 700;
      transition: all 0.15s ease;
    }
    .dh-btn-ghost:hover { background: var(--dh-subtle); color: var(--dh-text); }

    .dh-btn-primary {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 8px 15px;
      border-radius: 10px;
      background: #4f46e5;
      color: #ffffff !important;
      text-decoration: none;
      font-size: 0.8rem;
      font-weight: 700;
      transition: background 0.15s ease;
    }
    .dh-btn-primary span, .dh-btn-primary i { color: #ffffff !important; }
    .dh-btn-primary:hover { background: #4338ca; }

    /* ===== CINEMATIC HERO ===== */
    .dh-hero {
      position: relative;
      padding: 68px 0 56px;
      overflow: hidden;
      background: #0f172a;
    }

    .dh-hero-bg {
      position: absolute;
      inset: 0;
      background-image: url('https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1920&q=80');
      background-size: cover;
      background-position: center 42%;
      transform: scale(1.02);
    }

    .dh-hero-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(125deg, rgba(15, 23, 42, 0.88) 0%, rgba(15, 23, 42, 0.72) 55%, rgba(30, 27, 75, 0.76) 100%);
    }

    .dh-hero-content {
      position: relative;
      z-index: 2;
      max-width: 820px;
      margin: 0 auto;
      text-align: center;
    }

    .dh-hero-eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 5px 14px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.12);
      border: 1px solid rgba(255, 255, 255, 0.22);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      color: #e0e7ff !important;
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.07em;
      margin-bottom: 16px;
    }
    .dh-hero-eyebrow span, .dh-hero-eyebrow i { color: #e0e7ff !important; }

    .dh-hero-title {
      margin: 0;
      font-size: clamp(2rem, 4.2vw, 3rem);
      font-weight: 850;
      letter-spacing: -0.035em;
      color: #ffffff !important;
      line-height: 1.15;
    }

    .dh-hero-sub {
      margin: 14px auto 0;
      max-width: 660px;
      font-size: 0.98rem;
      line-height: 1.6;
      color: rgba(241, 245, 249, 0.88) !important;
    }

    .dh-hero-search {
      margin: 28px auto 0;
      max-width: 680px;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 6px 6px 6px 18px;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.96);
      box-shadow: 0 18px 44px rgba(2, 6, 23, 0.36);
    }

    .dh-hero-search > i {
      color: #64748b !important;
      font-size: 0.9rem;
      flex-shrink: 0;
    }

    .dh-hero-search input {
      flex: 1;
      min-width: 0;
      border: none;
      background: transparent;
      color: #0f172a !important;
      font-size: 0.88rem;
      font-weight: 500;
      outline: none;
      padding: 8px 0;
    }

    .dh-hero-search input::placeholder { color: #64748b; }

    .dh-hero-clear {
      border: none;
      background: transparent;
      color: #64748b !important;
      cursor: pointer;
      padding: 4px 6px;
    }

    .dh-hero-go {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 10px 18px;
      border-radius: 10px;
      border: none;
      background: #4f46e5;
      color: #ffffff !important;
      font-size: 0.82rem;
      font-weight: 750;
      cursor: pointer;
      transition: background 0.15s ease;
      white-space: nowrap;
    }
    .dh-hero-go span, .dh-hero-go i { color: #ffffff !important; }
    .dh-hero-go:hover { background: #4338ca; }

    .dh-hero-stats {
      margin-top: 26px;
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      justify-content: center;
      gap: 18px;
      padding: 10px 22px;
      border-radius: 14px;
      background: rgba(15, 23, 42, 0.45);
      border: 1px solid rgba(255, 255, 255, 0.15);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
    }

    .dh-hero-stat {
      display: inline-flex;
      align-items: baseline;
      gap: 6px;
    }
    .dh-hero-stat strong {
      font-size: 1.02rem;
      font-weight: 850;
      color: #ffffff !important;
      font-variant-numeric: tabular-nums;
    }
    .dh-hero-stat span {
      font-size: 0.76rem;
      color: rgba(226, 232, 240, 0.82) !important;
    }
    .dh-hero-sep {
      width: 1px;
      height: 16px;
      background: rgba(255, 255, 255, 0.22);
    }

    /* ===== MAIN CONTENT ===== */
    .dh-main {
      flex: 1;
      padding: 42px 0 64px;
    }

    .dh-block-head {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 18px;
    }

    .dh-block-eyebrow {
      display: block;
      font-size: 0.71rem;
      font-weight: 800;
      letter-spacing: 0.07em;
      text-transform: uppercase;
      color: var(--dh-accent);
      margin-bottom: 4px;
    }

    .dh-block-title {
      margin: 0;
      font-size: 1.38rem;
      font-weight: 850;
      letter-spacing: -0.025em;
      color: var(--dh-text);
    }

    .dh-link-clear,
    .dh-link-more {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: none;
      background: transparent;
      color: var(--dh-accent);
      text-decoration: none;
      font-size: 0.82rem;
      font-weight: 750;
      cursor: pointer;
    }
    .dh-link-clear:hover, .dh-link-more:hover { text-decoration: underline; }

    /* ===== 1. MOOD STRIP ===== */
    .dh-mood-section { margin-bottom: 44px; }

    .dh-mood-grid {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 10px;
    }

    .dh-mood-card {
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 13px 14px;
      border-radius: 14px;
      border: 1px solid var(--dh-border);
      background: var(--dh-surface);
      text-align: left;
      cursor: pointer;
      transition: all 0.16s ease;
    }

    .dh-mood-card:hover {
      border-color: var(--dh-accent-border);
      transform: translateY(-2px);
      box-shadow: var(--dh-shadow);
    }

    .dh-mood-card.is-active {
      background: #4f46e5;
      border-color: #4f46e5;
      box-shadow: 0 8px 20px rgba(79, 70, 229, 0.28);
    }

    .dh-mood-ico {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: var(--dh-accent-soft);
      color: var(--dh-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.9rem;
      flex-shrink: 0;
    }

    .dh-mood-card.is-active .dh-mood-ico {
      background: rgba(255, 255, 255, 0.2);
      color: #ffffff !important;
    }
    .dh-mood-card.is-active .dh-mood-ico i { color: #ffffff !important; }

    .dh-mood-text {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .dh-mood-text strong {
      font-size: 0.8rem;
      font-weight: 750;
      color: var(--dh-text);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .dh-mood-text span {
      font-size: 0.71rem;
      color: var(--dh-muted);
      margin-top: 1px;
    }

    .dh-mood-card.is-active .dh-mood-text strong { color: #ffffff !important; }
    .dh-mood-card.is-active .dh-mood-text span { color: rgba(255, 255, 255, 0.82) !important; }

    /* ===== 2. SEASONAL SPOTLIGHT BENTO ===== */
    .dh-bento-section { margin-bottom: 48px; }

    .dh-bento-head {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 20px;
    }

    .dh-bento-head-left { max-width: 640px; }

    .dh-season-eyebrow-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 6px;
    }
    .dh-season-eyebrow-row .dh-block-eyebrow { margin-bottom: 0; }

    .dh-season-live-chip,
    .dh-season-preview-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 0.71rem;
      font-weight: 700;
      letter-spacing: 0.01em;
    }
    .dh-season-live-chip {
      background: var(--dh-accent-soft);
      border: 1px solid var(--dh-accent-border);
      color: var(--dh-accent);
    }
    .dh-season-preview-chip {
      background: var(--dh-subtle);
      border: 1px solid var(--dh-border);
      color: var(--dh-text-2);
    }
    .dh-live-dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: #10b981;
      box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.22);
    }

    .dh-season-summary {
      margin: 6px 0 0;
      font-size: 0.84rem;
      line-height: 1.5;
      color: var(--dh-muted);
    }

    .dh-season-switcher {
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px;
      padding: 4px;
      border-radius: 13px;
      background: var(--dh-surface);
      border: 1px solid var(--dh-border);
      box-shadow: var(--dh-shadow);
    }

    .dh-season-pill {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 13px;
      border-radius: 9px;
      border: none;
      background: transparent;
      color: var(--dh-muted);
      font-size: 0.78rem;
      font-weight: 750;
      cursor: pointer;
      transition: all 0.16s ease;
    }
    .dh-season-pill i { font-size: 0.76rem; opacity: 0.85; }
    .dh-season-pill-months {
      font-size: 0.69rem;
      font-weight: 600;
      opacity: 0.72;
    }
    .dh-season-pill:hover {
      background: var(--dh-subtle);
      color: var(--dh-text);
    }
    .dh-season-pill.is-active {
      background: #4f46e5;
      color: #ffffff !important;
      box-shadow: 0 4px 12px rgba(79, 70, 229, 0.28);
    }
    .dh-season-pill.is-active i,
    .dh-season-pill.is-active .dh-season-pill-label,
    .dh-season-pill.is-active .dh-season-pill-months {
      color: #ffffff !important;
      opacity: 1;
    }
    .dh-season-now-dot {
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: #10b981;
      flex-shrink: 0;
    }
    .dh-season-pill.is-active .dh-season-now-dot {
      background: #a7f3d0;
    }

    .dh-bento-top-right {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .dh-glass-match {
      background: rgba(79, 70, 229, 0.76);
      border-color: rgba(199, 210, 254, 0.4);
    }

    .dh-mini-title-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 2px;
    }
    .dh-mini-vibe {
      font-size: 0.68rem;
      font-weight: 700;
      color: #c7d2fe !important;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .dh-algo-strip {
      margin-top: 14px;
      padding: 10px 14px;
      border-radius: 12px;
      background: var(--dh-surface);
      border: 1px solid var(--dh-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      font-size: 0.76rem;
      color: var(--dh-muted);
    }
    .dh-algo-left {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    .dh-algo-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--dh-accent-soft);
      color: var(--dh-accent);
      font-size: 0.7rem;
      font-weight: 800;
    }

    .dh-bento-grid {
      display: grid;
      grid-template-columns: 1.2fr 1fr;
      gap: 16px;
    }

    .dh-bento-side {
      display: grid;
      grid-template-columns: 1fr;
      gap: 16px;
    }

    .dh-bento-card {
      position: relative;
      border-radius: 18px;
      overflow: hidden;
      cursor: pointer;
      background: #0f172a;
      box-shadow: var(--dh-shadow);
      transition: transform 0.22s ease, box-shadow 0.22s ease;
    }

    .dh-bento-card:hover {
      transform: translateY(-3px);
      box-shadow: var(--dh-shadow-hover);
    }

    .dh-bento-lead { min-height: 460px; }
    .dh-bento-mini { min-height: 142px; }

    .dh-bento-card img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.55s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .dh-bento-card:hover img { transform: scale(1.05); }

    .dh-bento-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(15, 23, 42, 0.92) 0%, rgba(15, 23, 42, 0.42) 55%, rgba(15, 23, 42, 0.2) 100%);
    }

    .dh-bento-top {
      position: relative;
      z-index: 2;
      padding: 14px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .dh-glass-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(15, 23, 42, 0.62);
      border: 1px solid rgba(255, 255, 255, 0.18);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      color: #ffffff !important;
      font-size: 0.7rem;
      font-weight: 700;
    }
    .dh-glass-pill i { color: #c7d2fe !important; font-size: 0.66rem; }

    .dh-bento-bottom {
      position: absolute;
      z-index: 2;
      inset: auto 0 0 0;
      padding: 18px 20px;
    }

    .dh-bento-mini .dh-bento-bottom { padding: 14px 18px; }

    .dh-bento-kicker {
      display: inline-block;
      font-size: 0.68rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      color: #a5b4fc !important;
      margin-bottom: 4px;
    }

    .dh-bento-lead h3 {
      margin: 0 0 6px;
      font-size: 1.65rem;
      font-weight: 850;
      color: #ffffff !important;
      letter-spacing: -0.025em;
    }

    .dh-bento-mini h4 {
      margin: 0 0 2px;
      font-size: 1.08rem;
      font-weight: 800;
      color: #ffffff !important;
    }

    .dh-bento-bottom p {
      margin: 0;
      font-size: 0.82rem;
      line-height: 1.45;
      color: rgba(241, 245, 249, 0.86) !important;
    }

    .dh-bento-mini p {
      font-size: 0.75rem;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .dh-bento-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 12px;
    }

    .dh-bento-tags span {
      padding: 3px 10px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.14);
      border: 1px solid rgba(255, 255, 255, 0.2);
      color: #ffffff !important;
      font-size: 0.72rem;
      font-weight: 650;
    }

    .dh-bento-foot {
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid rgba(255, 255, 255, 0.16);
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.76rem;
      font-weight: 700;
      color: rgba(241, 245, 249, 0.92) !important;
    }
    .dh-bento-mini .dh-bento-foot { margin-top: 8px; padding-top: 7px; }
    .dh-bento-foot span, .dh-bento-foot i { color: rgba(241, 245, 249, 0.94) !important; }
    .dh-bento-cta { color: #c7d2fe !important; display: inline-flex; align-items: center; gap: 6px; }

    /* ===== 3. DIRECTORY TOOLBAR & CARDS ===== */
    .dh-directory-section { margin-bottom: 52px; }

    .dh-dir-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding: 12px 16px;
      border-radius: 14px;
      background: var(--dh-surface);
      border: 1px solid var(--dh-border);
      box-shadow: var(--dh-shadow);
      margin-bottom: 26px;
    }

    .dh-region-tabs {
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px;
      padding: 3px;
      border-radius: 10px;
      background: var(--dh-bg);
      border: 1px solid var(--dh-border);
    }

    .dh-region-tab {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 13px;
      border-radius: 8px;
      border: none;
      background: transparent;
      color: var(--dh-muted);
      font-size: 0.78rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .dh-region-tab span { font-size: 0.69rem; opacity: 0.8; font-variant-numeric: tabular-nums; }
    .dh-region-tab:hover { color: var(--dh-text); }
    .dh-region-tab.active {
      background: #4f46e5;
      color: #ffffff !important;
      box-shadow: 0 2px 6px rgba(79, 70, 229, 0.28);
    }
    .dh-region-tab.active span { color: #ffffff !important; }

    .dh-dir-right { display: flex; align-items: center; gap: 12px; }
    .dh-result-count { font-size: 0.8rem; color: var(--dh-muted); }

    .dh-sort-select {
      height: 36px;
      padding: 0 12px;
      border-radius: 9px;
      border: 1px solid var(--dh-border-strong);
      background: var(--dh-bg);
      color: var(--dh-text);
      font-size: 0.79rem;
      font-weight: 600;
      outline: none;
      cursor: pointer;
    }

    .dh-region-group { margin-bottom: 40px; }
    .dh-region-group:last-child { margin-bottom: 0; }

    .dh-sec-head {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 16px;
    }

    .dh-sec-title-wrap { display: flex; align-items: center; gap: 12px; }
    .dh-sec-ico {
      width: 38px;
      height: 38px;
      border-radius: 11px;
      background: var(--dh-accent-soft);
      color: var(--dh-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
      flex-shrink: 0;
    }
    .dh-sec-title { margin: 0; font-size: 1.18rem; font-weight: 800; color: var(--dh-text); }
    .dh-sec-sub { margin: 2px 0 0; font-size: 0.79rem; color: var(--dh-muted); }
    .dh-sec-count {
      padding: 4px 12px;
      border-radius: 999px;
      background: var(--dh-surface);
      border: 1px solid var(--dh-border);
      color: var(--dh-muted);
      font-size: 0.75rem;
      font-weight: 700;
    }

    .dh-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 18px;
    }

    .dh-card {
      border-radius: 16px;
      background: var(--dh-surface);
      border: 1px solid var(--dh-border);
      box-shadow: var(--dh-shadow);
      overflow: hidden;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    }

    .dh-card:hover {
      transform: translateY(-4px);
      border-color: var(--dh-accent-border);
      box-shadow: var(--dh-shadow-hover);
    }

    .dh-card-media {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 10;
      background: var(--dh-subtle);
      overflow: hidden;
    }

    .dh-card-media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .dh-card:hover .dh-card-media img { transform: scale(1.06); }

    .dh-card-media-top {
      position: absolute;
      top: 10px;
      left: 10px;
      right: 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }

    .dh-card-season,
    .dh-card-region {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 9px;
      border-radius: 999px;
      background: rgba(15, 23, 42, 0.7);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      color: #ffffff !important;
      font-size: 0.66rem;
      font-weight: 700;
    }
    .dh-card-season i { color: #c7d2fe !important; }

    .dh-card-price-pill {
      position: absolute;
      bottom: 10px;
      left: 10px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(79, 70, 229, 0.92);
      color: #ffffff !important;
      font-size: 0.7rem;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
    }

    .dh-card-body {
      padding: 14px 15px 14px;
      display: flex;
      flex-direction: column;
      flex: 1;
    }

    .dh-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 4px;
    }

    .dh-card-city {
      margin: 0;
      font-size: 0.97rem;
      font-weight: 800;
      color: var(--dh-text);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .dh-card-arrow {
      font-size: 0.72rem;
      color: var(--dh-muted);
      transition: transform 0.16s ease, color 0.16s ease;
    }
    .dh-card:hover .dh-card-arrow { color: var(--dh-accent); transform: translateX(3px); }

    .dh-card-caption {
      margin: 0 0 10px;
      font-size: 0.75rem;
      line-height: 1.45;
      color: var(--dh-muted);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      flex: 1;
    }

    .dh-card-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      margin-bottom: 10px;
    }

    .dh-exp-tag {
      padding: 2px 8px;
      border-radius: 6px;
      background: var(--dh-subtle);
      border: 1px solid var(--dh-border);
      color: var(--dh-text-2);
      font-size: 0.68rem;
      font-weight: 650;
    }

    .dh-card-metrics {
      padding-top: 9px;
      border-top: 1px solid var(--dh-border);
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.72rem;
      font-weight: 650;
      color: var(--dh-muted);
    }
    .dh-card-metrics i { color: var(--dh-accent); font-size: 0.66rem; }
    .dh-dot { opacity: 0.5; }

    .dh-card-metrics-left {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }
    .dh-guide-link {
      margin-left: auto;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 9px;
      border-radius: 999px;
      border: 1px solid var(--dh-accent-border);
      background: var(--dh-accent-soft);
      color: var(--dh-accent);
      font-size: 0.7rem;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.15s ease, color 0.15s ease;
    }
    .dh-guide-link:hover {
      background: #4f46e5;
      border-color: #4f46e5;
      color: #ffffff !important;
    }
    .dh-guide-link:hover span, .dh-guide-link:hover i { color: #ffffff !important; }

    /* ===== 4. CURATED MULTI-STOP ROUTES ===== */
    .dh-routes-section { margin-top: 10px; }

    .dh-routes-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 18px;
    }

    .dh-route-card {
      padding: 20px 22px;
      border-radius: 18px;
      background: var(--dh-surface);
      border: 1px solid var(--dh-border);
      box-shadow: var(--dh-shadow);
      display: flex;
      flex-direction: column;
      gap: 10px;
      transition: border-color 0.16s ease, transform 0.16s ease;
    }

    .dh-route-card:hover {
      border-color: var(--dh-accent-border);
      transform: translateY(-2px);
    }

    .dh-route-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .dh-route-ico {
      width: 40px;
      height: 40px;
      border-radius: 11px;
      background: var(--dh-accent-soft);
      color: var(--dh-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1rem;
    }

    .dh-route-badges {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .dh-route-badge {
      padding: 3px 9px;
      border-radius: 999px;
      background: var(--dh-accent-soft);
      color: var(--dh-accent);
      font-size: 0.69rem;
      font-weight: 750;
    }

    .dh-route-dur {
      font-size: 0.72rem;
      font-weight: 650;
      color: var(--dh-muted);
    }

    .dh-route-title {
      margin: 0;
      font-size: 1.02rem;
      font-weight: 800;
      color: var(--dh-text);
      letter-spacing: -0.015em;
    }

    .dh-route-desc {
      margin: 0;
      font-size: 0.79rem;
      line-height: 1.5;
      color: var(--dh-muted);
      flex: 1;
    }

    .dh-route-stops {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      padding-top: 12px;
      border-top: 1px solid var(--dh-border);
    }

    .dh-stop-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 5px 10px;
      border-radius: 999px;
      border: 1px solid var(--dh-border-strong);
      background: var(--dh-bg);
      color: var(--dh-text);
      font-size: 0.73rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.14s ease;
    }
    .dh-stop-chip i { font-size: 0.66rem; color: var(--dh-accent); }
    .dh-stop-chip:hover {
      background: #4f46e5;
      border-color: #4f46e5;
      color: #ffffff !important;
    }
    .dh-stop-chip:hover span, .dh-stop-chip:hover i { color: #ffffff !important; }
    .dh-stop-sep { font-size: 0.6rem; color: var(--dh-muted); opacity: 0.6; }

    /* Skeleton & Empty */
    .dh-skeleton-card {
      height: 290px;
      border-radius: 16px;
      background: var(--dh-surface);
      border: 1px solid var(--dh-border);
      opacity: 0.65;
    }

    .dh-empty {
      text-align: center;
      padding: 64px 24px;
      border-radius: 18px;
      background: var(--dh-surface);
      border: 1px solid var(--dh-border);
    }
    .dh-empty-ico {
      width: 56px;
      height: 56px;
      border-radius: 16px;
      background: var(--dh-accent-soft);
      color: var(--dh-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.4rem;
      margin-bottom: 12px;
    }
    .dh-empty h4 { margin: 0 0 6px; font-weight: 800; color: var(--dh-text); }
    .dh-empty p { margin: 0 auto 18px; max-width: 420px; font-size: 0.84rem; color: var(--dh-muted); }
    .dh-btn-reset {
      padding: 9px 18px;
      border-radius: 10px;
      border: none;
      background: #4f46e5;
      color: #ffffff !important;
      font-size: 0.82rem;
      font-weight: 700;
      cursor: pointer;
    }

    @media (max-width: 1120px) {
      .dh-mood-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .dh-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .dh-bento-grid { grid-template-columns: 1fr; }
      .dh-bento-lead { min-height: 360px; }
      .dh-routes-grid { grid-template-columns: 1fr; }
    }

    @media (max-width: 820px) {
      .dh-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .dh-mood-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .dh-nav, .dh-btn-ghost { display: none; }
    }

    @media (max-width: 540px) {
      .dh-container { padding: 0 16px; }
      .dh-grid { grid-template-columns: 1fr; }
      .dh-hero { padding: 48px 0 40px; }
      .dh-hero-search { flex-wrap: wrap; padding: 10px; }
      .dh-hero-go { width: 100%; justify-content: center; }
    }
  `]
})
export class DestinationsHubComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiBaseUrl = environment.apiUrl + '/stay-manager';

  readonly isLoading = signal<boolean>(true);
  readonly destinations = signal<NationwideDestinationItem[]>([]);
  readonly searchQuery = signal<string>('');
  readonly activeRegion = signal<'ALL' | 'NORTH' | 'CENTRAL' | 'SOUTH'>('ALL');
  readonly activeMood = signal<MoodKey>('ALL');
  readonly sortBy = signal<'TREND' | 'PROPERTIES' | 'PRICE_ASC' | 'NAME_ASC'>('TREND');

  // SmartSeason v1.0 live seasonal state
  readonly currentMonth = signal<number>(new Date().getMonth() + 1);
  readonly currentSeasonKey = signal<SeasonKey>(this.detectSeasonFromMonth(new Date().getMonth() + 1));
  readonly selectedSeason = signal<SeasonKey>(this.detectSeasonFromMonth(new Date().getMonth() + 1));
  readonly seasonalMap = signal<Partial<Record<SeasonKey, SeasonalSpotlightPayload>>>({});

  readonly seasonOptions: Array<{
    key: SeasonKey;
    label: string;
    shortLabel: string;
    months: string;
    monthsShort: string;
    icon: string;
  }> = [
    { key: 'SPRING', label: 'Mùa Xuân', shortLabel: 'Xuân', months: 'Tháng 2 – Tháng 4', monthsShort: 'T2–T4', icon: 'fa-seedling' },
    { key: 'SUMMER', label: 'Mùa Hè', shortLabel: 'Hè', months: 'Tháng 5 – Tháng 8', monthsShort: 'T5–T8', icon: 'fa-sun' },
    { key: 'AUTUMN', label: 'Mùa Thu', shortLabel: 'Thu', months: 'Tháng 9 – Tháng 11', monthsShort: 'T9–T11', icon: 'fa-leaf' },
    { key: 'WINTER', label: 'Mùa Đông', shortLabel: 'Đông', months: 'Tháng 12 – Tháng 1', monthsShort: 'T12–T1', icon: 'fa-snowflake' }
  ];

  readonly moodOptions: Array<{ key: MoodKey; label: string; icon: string }> = [
    { key: 'ALL', label: 'Tất cả cảm hứng', icon: 'fa-compass' },
    { key: 'BEACH', label: 'Biển & Đảo ngọc', icon: 'fa-umbrella-beach' },
    { key: 'MOUNTAIN', label: 'Săn mây & Núi cao', icon: 'fa-mountain-sun' },
    { key: 'HERITAGE', label: 'Di sản & Văn hoá', icon: 'fa-landmark' },
    { key: 'CITY', label: 'Đô thị & Sôi động', icon: 'fa-city' },
    { key: 'RIVER', label: 'Sông nước & An yên', icon: 'fa-water' }
  ];

  readonly curatedRoutes: CuratedRoute[] = [
    {
      badge: 'Di sản & Biển',
      title: 'Cung đường Di sản Miền Trung',
      duration: '4 – 5 ngày',
      description: 'Hành trình kết nối kinh thành cố đô trầm mặc, cung đèo Hải Vân ngoạn mục, phố biển Đà Nẵng và hang động Phong Nha kỳ vĩ.',
      stops: ['Quảng Trị', 'Huế', 'Đà Nẵng'],
      icon: 'fa-landmark'
    },
    {
      badge: 'Săn mây & Thiên nhiên',
      title: 'Vòng cung Tây Bắc & Non nước Bắc Bộ',
      duration: '4 – 6 ngày',
      description: 'Khởi hành từ thủ đô Hà Nội, đón bình minh trên đỉnh Fansipan, dạo đồi chè Mộc Châu và chèo thuyền giữa non nước Tràng An.',
      stops: ['Hà Nội', 'Lào Cai', 'Sơn La', 'Ninh Bình'],
      icon: 'fa-mountain-sun'
    },
    {
      badge: 'Đô thị & Đảo ngọc',
      title: 'Phương Nam Sông Nước & Biển Đảo',
      duration: '4 – 5 ngày',
      description: 'Trải nghiệm nhịp sống năng động Sài Gòn, ghé chợ nổi Cái Răng bình minh rồi tận hưởng hoàng hôn tại đảo ngọc Phú Quốc.',
      stops: ['Hồ Chí Minh', 'Cần Thơ', 'An Giang'],
      icon: 'fa-umbrella-beach'
    }
  ];

  private readonly cityMetadata: Record<string, CityEnrichment> = {
    'ha noi': {
      season: 'Thu – Đông (T9–T12)',
      highlights: ['Phố cổ 36 phố phường', 'Hồ Hoàn Kiếm', 'Ẩm thực đường phố'],
      moods: ['HERITAGE', 'CITY'],
      photo: 'https://images.unsplash.com/photo-1509030450996-dd1a26dda07a?auto=format&fit=crop&w=1000&q=80'
    },
    'hue': {
      season: 'T2 – T8',
      highlights: ['Đại Nội Cố Đô', 'Sông Hương', 'Ẩm thực Cung đình'],
      moods: ['HERITAGE', 'RIVER'],
      photo: 'https://images.unsplash.com/photo-1583417267826-aebc4d1542e1?auto=format&fit=crop&w=1000&q=80'
    },
    'da nang': {
      season: 'T3 – T8',
      highlights: ['Biển Mỹ Khê', 'Cầu Rồng & Bà Nà', 'Phố cổ Hội An'],
      moods: ['BEACH', 'CITY', 'HERITAGE'],
      photo: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1000&q=80'
    },
    'ho chi minh': {
      season: 'Quanh năm',
      highlights: ['Phố đi bộ Nguyễn Huệ', 'Ẩm thực đêm', 'Biển Vũng Tàu'],
      moods: ['CITY', 'BEACH'],
      photo: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1000&q=80'
    },
    'lam dong': {
      season: 'T11 – T4',
      highlights: ['Đồi thông Đà Lạt', 'Săn mây Cầu Đất', 'Cà phê thung lũng'],
      moods: ['MOUNTAIN'],
      photo: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1000&q=80'
    },
    'lao cai': {
      season: 'T9 – T4',
      highlights: ['Đỉnh Fansipan', 'Bản Cát Cát', 'Ruộng bậc thang Mường Hoa'],
      moods: ['MOUNTAIN', 'HERITAGE'],
      photo: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1000&q=80'
    },
    'ninh binh': {
      season: 'T2 – T6',
      highlights: ['Di sản Tràng An', 'Tam Cốc mùa lúa', 'Hang Múa'],
      moods: ['HERITAGE', 'RIVER', 'MOUNTAIN'],
      photo: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1000&q=80'
    },
    'quang ninh': {
      season: 'T4 – T10',
      highlights: ['Vịnh Hạ Long', 'Du thuyền qua đêm', 'Yên Tử'],
      moods: ['BEACH', 'HERITAGE'],
      photo: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1000&q=80'
    },
    'hai phong': {
      season: 'T4 – T9',
      highlights: ['Vịnh Lan Hạ', 'Đảo Cát Bà', 'Food tour Hải Phòng'],
      moods: ['BEACH', 'CITY'],
      photo: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80'
    },
    'khanh hoa': {
      season: 'T2 – T9',
      highlights: ['Vịnh Nha Trang', 'Lặn ngắm san hô', 'Tắm bùn khoáng'],
      moods: ['BEACH'],
      photo: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80'
    },
    'an giang': {
      season: 'T11 – T4',
      highlights: ['Đảo ngọc Phú Quốc', 'Rừng tràm Trà Sư', 'Hoàng hôn biển Tây'],
      moods: ['BEACH', 'RIVER'],
      photo: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1000&q=80'
    },
    'son la': {
      season: 'T10 – T3',
      highlights: ['Đồi chè Mộc Châu', 'Mùa hoa mận trắng', 'Thác Dải Yếm'],
      moods: ['MOUNTAIN'],
      photo: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=80'
    },
    'cao bang': {
      season: 'T9 – T12',
      highlights: ['Thác Bản Giốc', 'Hồ Thang Hen', 'Khu di tích Pác Bó'],
      moods: ['MOUNTAIN', 'HERITAGE'],
      photo: 'https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=1000&q=80'
    },
    'tuyen quang': {
      season: 'T10 – T3',
      highlights: ['Cao nguyên đá', 'Hoa tam giác mạch', 'Sông Nho Quế'],
      moods: ['MOUNTAIN'],
      photo: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1000&q=80'
    },
    'bac ninh': {
      season: 'T1 – T4',
      highlights: ['Dân ca Quan họ', 'Chùa Dâu – Phật Tích', 'Làng tranh Đông Hồ'],
      moods: ['HERITAGE', 'CITY']
    },
    'phu tho': {
      season: 'Quanh năm',
      highlights: ['Đền Hùng đất Tổ', 'Khoáng nóng Thanh Thủy', 'Đồi chè Long Cốc'],
      moods: ['HERITAGE', 'MOUNTAIN']
    },
    'thanh hoa': {
      season: 'T5 – T10',
      highlights: ['Ruộng bậc thang Pù Luông', 'Biển Sầm Sơn', 'Suối cá thần'],
      moods: ['MOUNTAIN', 'BEACH']
    },
    'nghe an': {
      season: 'T4 – T8',
      highlights: ['Biển Cửa Lò', 'Làng Sen quê Bác', 'Đồi chè Thanh Chương'],
      moods: ['BEACH', 'HERITAGE']
    },
    'quang tri': {
      season: 'T3 – T8',
      highlights: ['Động Phong Nha – Kẻ Bàng', 'Biển Nhật Lệ', 'Sông Son'],
      moods: ['HERITAGE', 'BEACH', 'MOUNTAIN']
    },
    'quang ngai': {
      season: 'T11 – T5',
      highlights: ['Rừng thông Măng Đen', 'Đảo Lý Sơn', 'Săn mây đại ngàn'],
      moods: ['MOUNTAIN', 'BEACH']
    },
    'gia lai': {
      season: 'T3 – T9',
      highlights: ['Kỳ Co – Eo Gió', 'Biển Quy Nhơn', 'Biển Hồ Pleiku'],
      moods: ['BEACH', 'MOUNTAIN']
    },
    'dak lak': {
      season: 'T1 – T8',
      highlights: ['Gành Đá Đĩa', 'Cà phê Buôn Ma Thuột', 'Thác Dray Nur'],
      moods: ['BEACH', 'MOUNTAIN']
    },
    'dong nai': {
      season: 'T11 – T4',
      highlights: ['Hồ Trị An', 'Chèo SUP & Glamping', 'Vườn quốc gia Cát Tiên'],
      moods: ['RIVER']
    },
    'tay ninh': {
      season: 'T12 – T4',
      highlights: ['Đỉnh núi Bà Đen', 'Hồ Dầu Tiếng', 'Ẩm thực Trảng Bàng'],
      moods: ['MOUNTAIN', 'HERITAGE', 'RIVER']
    },
    'can tho': {
      season: 'Quanh năm',
      highlights: ['Chợ nổi Cái Răng', 'Bến Ninh Kiều', 'Vườn trái cây miệt vườn'],
      moods: ['RIVER', 'CITY']
    },
    'dong thap': {
      season: 'T12 – T3',
      highlights: ['Làng hoa Sa Đéc', 'Tràm Chim', 'Ẩm thực đồng sen'],
      moods: ['RIVER']
    },
    'ca mau': {
      season: 'T12 – T4',
      highlights: ['Mũi Cà Mau cực Nam', 'Rừng U Minh Hạ', 'Hải sản cua Năm Căn'],
      moods: ['RIVER', 'BEACH']
    }
  };

  readonly totalProperties = computed(() =>
    this.destinations().reduce((sum, d) => sum + (d.propertyCount || 0), 0)
  );

  readonly isViewingCurrentSeason = computed(() =>
    this.selectedSeason() === this.currentSeasonKey()
  );

  readonly activeSeasonMeta = computed(() =>
    this.seasonOptions.find(s => s.key === this.selectedSeason()) || this.seasonOptions[3]
  );

  readonly activeSeasonalPayload = computed<SeasonalSpotlightPayload | null>(() => {
    const map = this.seasonalMap();
    const sel = this.selectedSeason();
    return map[sel] || map[this.currentSeasonKey()] || null;
  });

  readonly activeSeasonalItems = computed<SeasonalSpotlightItem[]>(() => {
    const payload = this.activeSeasonalPayload();
    if (payload?.items && payload.items.length > 0) {
      return payload.items;
    }
    return [];
  });

  readonly isGroupedRegionView = computed(() =>
    this.activeRegion() === 'ALL'
    && this.activeMood() === 'ALL'
    && !this.searchQuery().trim()
    && this.sortBy() === 'TREND'
  );

  readonly filteredDestinations = computed<NationwideDestinationItem[]>(() => {
    const q = this.norm(this.searchQuery());
    const region = this.activeRegion();
    const mood = this.activeMood();
    const sort = this.sortBy();

    let list = [...this.destinations()];
    if (region !== 'ALL') {
      list = list.filter(d => (d.region || 'SOUTH') === region);
    }
    if (mood !== 'ALL') {
      list = list.filter(d => this.getEnrichment(d.city).moods.includes(mood));
    }
    if (q) {
      list = list.filter(d => {
        const enrich = this.getEnrichment(d.city);
        const hay = this.norm(`${d.city} ${d.subtitle} ${enrich.highlights.join(' ')} ${enrich.season}`);
        return hay.includes(q);
      });
    }

    if (sort === 'PROPERTIES') {
      list.sort((a, b) => (b.propertyCount || 0) - (a.propertyCount || 0));
    } else if (sort === 'PRICE_ASC') {
      list.sort((a, b) => (a.minPrice || Number.MAX_SAFE_INTEGER) - (b.minPrice || Number.MAX_SAFE_INTEGER));
    } else if (sort === 'NAME_ASC') {
      list.sort((a, b) => (a.city || '').localeCompare(b.city || '', 'vi'));
    }

    return list;
  });

  readonly groupedRegionSections = computed<RegionSection[]>(() => {
    const all = this.destinations();
    const sections: RegionSection[] = [
      {
        key: 'NORTH',
        title: 'Miền Bắc',
        subtitle: 'Thủ đô nghìn năm văn hiến, kỳ quan vịnh di sản và vùng cao săn mây Tây Bắc',
        icon: 'fa-mountain-sun',
        items: all.filter(d => d.region === 'NORTH')
      },
      {
        key: 'CENTRAL',
        title: 'Miền Trung & Tây Nguyên',
        subtitle: 'Cố đô trầm mặc, cung đường biển xanh nắng vàng và cao nguyên thông ngàn',
        icon: 'fa-umbrella-beach',
        items: all.filter(d => d.region === 'CENTRAL')
      },
      {
        key: 'SOUTH',
        title: 'Miền Nam & Đồng Bằng Sông Cửu Long',
        subtitle: 'Đô thị năng động, đảo ngọc phương Nam và miệt vườn sông nước yên bình',
        icon: 'fa-water',
        items: all.filter(d => !d.region || d.region === 'SOUTH')
      }
    ];
    return sections.filter(s => s.items.length > 0);
  });

  ngOnInit(): void {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    this.http.get<any>(`${this.apiBaseUrl}/home-feed`).subscribe({
      next: (res) => {
        const list = res?.nationwideDestinations?.length
          ? res.nationwideDestinations
          : (res?.trendingDestinations || []);
        this.destinations.set(list);

        // Hydrate SmartSeason v1.0 real-time seasonal ranking from Backend
        const map: Partial<Record<SeasonKey, SeasonalSpotlightPayload>> = {};
        if (res?.allSeasonsSpotlight) {
          for (const k of ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'] as SeasonKey[]) {
            if (res.allSeasonsSpotlight[k]) {
              map[k] = res.allSeasonsSpotlight[k];
            }
          }
        }
        if (res?.seasonalSpotlight) {
          const cur: SeasonalSpotlightPayload = res.seasonalSpotlight;
          if (cur.currentMonth) this.currentMonth.set(cur.currentMonth);
          if (cur.currentSeason) {
            this.currentSeasonKey.set(cur.currentSeason);
            this.selectedSeason.set(cur.currentSeason);
          }
          map[cur.activeSeason] = cur;
        }
        this.seasonalMap.set(map);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  selectSeason(season: SeasonKey): void {
    this.selectedSeason.set(season);
    if (!this.seasonalMap()[season]) {
      this.http.get<SeasonalSpotlightPayload>(`${this.apiBaseUrl}/public/seasonal-spotlight`, {
        params: { season, limit: '4' }
      }).subscribe({
        next: (payload) => {
          if (payload) {
            this.seasonalMap.update(curr => ({ ...curr, [season]: payload }));
          }
        }
      });
    }
  }

  private detectSeasonFromMonth(month: number): SeasonKey {
    if (month >= 2 && month <= 4) return 'SPRING';
    if (month >= 5 && month <= 8) return 'SUMMER';
    if (month >= 9 && month <= 11) return 'AUTUMN';
    return 'WINTER';
  }

  getSeasonalPhoto(item: SeasonalSpotlightItem): string {
    if (item.imageUrl && item.imageUrl.trim()) return item.imageUrl;
    return this.buildLocalProvincePhotoUrl(item.city);
  }

  private norm(val: string): string {
    return (val || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .trim();
  }

  getEnrichment(city: string): CityEnrichment {
    const key = this.norm(city);
    for (const [k, meta] of Object.entries(this.cityMetadata)) {
      if (key.includes(k)) return meta;
    }
    return {
      season: 'Quanh năm',
      highlights: ['Nghỉ dưỡng địa phương', 'Ẩm thực bản địa'],
      moods: ['HERITAGE']
    };
  }

  getDestinationPhoto(item: NationwideDestinationItem): string {
    if (item.imageUrl && item.imageUrl.trim()) return item.imageUrl;
    return this.buildLocalProvincePhotoUrl(item.city);
  }

  getSeasonDisplay(item: NationwideDestinationItem): string {
    if (item.seasonLabel && item.seasonLabel.trim()) return item.seasonLabel.trim();
    return this.getEnrichment(item.city).season;
  }

  getHighlightsList(item: NationwideDestinationItem): string[] {
    if (item.highlights && item.highlights.trim()) {
      const parsed = item.highlights.split(',').map(s => s.trim()).filter(Boolean);
      if (parsed.length > 0) return parsed;
    }
    return this.getEnrichment(item.city).highlights;
  }

  private buildLocalProvincePhotoUrl(city: string): string {
    const slug = this.norm(city)
      .replace(/^(thanh pho|tp\.?|tinh)\s+/i, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return `${environment.apiUrl}/media/images/destinations/${slug || 'ha-noi'}.jpg`;
  }

  moodCount(mood: MoodKey): number {
    const list = this.destinations();
    if (mood === 'ALL') return list.length;
    return list.filter(d => this.getEnrichment(d.city).moods.includes(mood)).length;
  }

  regionCount(region: 'ALL' | 'NORTH' | 'CENTRAL' | 'SOUTH'): number {
    const list = this.destinations();
    if (region === 'ALL') return list.length;
    return list.filter(d => (d.region || 'SOUTH') === region).length;
  }

  regionLabel(region?: string): string {
    if (region === 'NORTH') return 'Miền Bắc';
    if (region === 'CENTRAL') return 'Miền Trung';
    return 'Miền Nam';
  }

  scrollToDirectory(): void {
    const el = document.getElementById('dh-directory');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.activeRegion.set('ALL');
    this.activeMood.set('ALL');
    this.sortBy.set('TREND');
  }

  goToCitySearch(city: string): void {
    this.router.navigate(['/search'], { queryParams: { city } });
  }

  openCityGuide(city: string, event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    this.router.navigate(['/blog'], { queryParams: { city } });
  }
}
