import { Component, OnInit, HostListener, inject, signal, computed } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BlogCategorySpec, BlogPost, BlogService } from '../../core/services/blog.service';
import { ThemeService } from '../../core/services/theme.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { BlogArticleRendererComponent } from '../../shared/components/blog-article-renderer/blog-article-renderer.component';
import { SiteFooterComponent } from '../../shared/components/site-footer/site-footer.component';

@Component({
  selector: 'app-blog-hub',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, BlogArticleRendererComponent, SiteFooterComponent],
  providers: [DatePipe, DecimalPipe],
  template: `
    <div class="bh-root min-vh-100 d-flex flex-column" [class.bh-dark]="themeService.isDarkMode()">
      <!-- Sticky Top Navbar (Unified with Storefront) -->
      <header class="bh-nav sticky-top">
        <div class="container bh-nav-inner">
          <div class="d-flex align-items-center gap-3">
            <a routerLink="/" class="bh-brand">
              <span class="bh-brand-ico"><i class="fas fa-hotel"></i></span>
              <div>
                <div class="bh-brand-name">Smart<strong>Stay</strong> <span class="bh-mag-tag">Journal</span></div>
                <div class="bh-brand-sub d-none d-sm-block">Tạp chí Du lịch &amp; Lưu trú</div>
              </div>
            </a>
          </div>

          <nav class="bh-center-nav d-none d-lg-flex">
            <a routerLink="/" class="bh-nav-pill">Trang chủ</a>
            <a routerLink="/search" class="bh-nav-pill">Tìm phòng</a>
            <a routerLink="/blog" class="bh-nav-pill active">Tin tức &amp; Cẩm nang</a>
            <a routerLink="/support" class="bh-nav-pill">Hỗ trợ CSKH</a>
          </nav>

          <div class="d-flex align-items-center gap-2">
            <a *ngIf="authService.isLoggedIn()" routerLink="/profile" [queryParams]="{ tab: 'bookings' }" class="bh-action-ghost d-none d-md-inline-flex">
              <i class="fas fa-suitcase-rolling"></i> Chuyến đi
            </a>
            <a *ngIf="!authService.isLoggedIn()" routerLink="/auth/login" class="bh-action-primary">
              Đăng nhập
            </a>
            <button type="button" class="bh-icon-btn" (click)="themeService.toggleTheme()"
                    [title]="themeService.isDarkMode() ? 'Chuyển Chế độ Sáng' : 'Chuyển Chế độ Tối'">
              <i class="fas" [ngClass]="themeService.isDarkMode() ? 'fa-sun' : 'fa-moon'"></i>
            </button>
          </div>
        </div>

        <!-- Reading Progress Bar (visible on article detail) -->
        <div *ngIf="activeSlug()" class="bh-progress-track">
          <div class="bh-progress-fill" [style.width.%]="readProgress()"></div>
        </div>
      </header>

      <!-- =============================================================== -->
      <!-- DETAIL READER MODE (/blog/:slug) — MAGAZINE 2-COLUMN EDITORIAL  -->
      <!-- =============================================================== -->
      <main *ngIf="activeSlug()" class="flex-grow-1">
        <!-- Editorial Hero Header Band -->
        <section class="bh-detail-hero" *ngIf="!isLoading() && activePost() as ap">
          <div class="container">
            <div class="bh-breadcrumb-bar mb-3">
              <div class="d-flex align-items-center gap-2 flex-wrap small">
                <a routerLink="/" class="bh-bc-link">Trang chủ</a>
                <span class="opacity-50">/</span>
                <a routerLink="/blog" class="bh-bc-link">Tin tức &amp; Cẩm nang</a>
                <span class="opacity-50">/</span>
                <span class="bh-bc-current">{{ getCategoryLabel(ap.category) }}</span>
              </div>

              <div class="d-flex align-items-center gap-2">
                <!-- Font Size Reader Controls -->
                <div class="bh-font-ctrl" title="Tăng / giảm cỡ chữ đọc bài">
                  <button type="button" (click)="adjustFontSize(-1)" [disabled]="readerFontOffset() <= -2">A-</button>
                  <button type="button" (click)="readerFontOffset.set(0)" [class.active]="readerFontOffset() === 0">A</button>
                  <button type="button" (click)="adjustFontSize(1)" [disabled]="readerFontOffset() >= 4">A+</button>
                </div>
                <button type="button" class="bh-share-btn" (click)="copyCurrentLink()">
                  <i class="fas fa-link"></i> Chia sẻ
                </button>
              </div>
            </div>

            <div class="bh-detail-hero-inner">
              <div class="d-flex align-items-center gap-2 flex-wrap mb-3">
                <span class="bh-cat-chip">{{ getCategoryLabel(ap.category) }}</span>
                <span *ngIf="ap.isFeatured" class="bh-feat-badge"><i class="fas fa-thumbtack me-1"></i>Tiêu điểm</span>
                <span *ngIf="ap.city" class="bh-loc-chip"><i class="fas fa-location-dot me-1"></i>{{ ap.city }}</span>
                <span *ngIf="ap.authorRole === 'AGENT'" class="bh-partner-chip"><i class="fas fa-hotel me-1"></i>Bài viết Đối tác</span>
              </div>

              <h1 class="bh-detail-title">{{ ap.title }}</h1>
              <p *ngIf="ap.summary" class="bh-detail-summary">{{ ap.summary }}</p>

              <div class="bh-detail-author-row">
                <div class="bh-author-strip">
                  <div class="bh-author-avatar">
                    <i class="fas" [ngClass]="ap.authorRole === 'AGENT' ? 'fa-hotel' : 'fa-feather-pointed'"></i>
                  </div>
                  <div>
                    <div class="fw-bold small">{{ ap.authorName || ap.authorUsername }}</div>
                    <div class="bh-meta-sub">
                      <span>{{ ap.authorRole === 'AGENT' ? 'Đối tác SmartStay' : 'Ban Biên Tập SmartStay' }}</span>
                      <span *ngIf="ap.publishedAt">·</span>
                      <span *ngIf="ap.publishedAt">{{ ap.publishedAt | date:'dd/MM/yyyy HH:mm' }}</span>
                    </div>
                  </div>
                </div>

                <div class="bh-detail-metrics">
                  <span><i class="far fa-clock"></i> {{ ap.readTimeMinutes || 3 }} phút đọc</span>
                  <span><i class="far fa-eye"></i> {{ (ap.viewCount || 0) | number }} lượt xem</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div class="container py-4">
          <div *ngIf="isLoading()" class="bh-reader-card text-center py-5 opacity-75">
            <i class="fas fa-spinner fa-spin me-2"></i>Đang tải nội dung bài báo...
          </div>

          <ng-container *ngIf="!isLoading() && activePost() as ap">
            <!-- 2-Column Editorial Layout (8 Col Content + 4 Col Sticky Sidebar) -->
            <div class="row g-4 align-items-start">
              <!-- LEFT COLUMN: FULL ARTICLE CONTENT -->
              <div class="col-lg-8">
                <div class="bh-reader-card">
                  <div *ngIf="ap.coverImageUrl" class="bh-detail-cover-wrap mb-4">
                    <img [src]="blogService.resolveMediaUrl(ap.coverImageUrl)" [alt]="ap.title" class="bh-detail-cover-img">
                  </div>

                  <app-blog-article-renderer
                    [title]="ap.title"
                    [summary]="ap.summary || ''"
                    [coverImageUrl]="ap.coverImageUrl || ''"
                    [blocks]="activeBlocks()"
                    [themeConfig]="blogService.parseThemeConfig(ap.themeConfigJson)"
                    [dark]="themeService.isDarkMode()"
                    [hideHeader]="true"
                    [hideCover]="true"
                    [fontScaleOffset]="readerFontOffset()">
                  </app-blog-article-renderer>

                  <!-- Tags Footer -->
                  <div *ngIf="getTagList(ap.tags).length > 0" class="bh-tags-bar mt-5">
                    <span class="small fw-semibold opacity-75"><i class="fas fa-hashtag me-1"></i>Từ khóa:</span>
                    <button *ngFor="let tag of getTagList(ap.tags)"
                            type="button"
                            class="bh-tag-pill"
                            (click)="searchByTag(tag)">
                      {{ tag }}
                    </button>
                  </div>

                  <!-- Linked Partner Property Card (if authored by Agent) -->
                  <div *ngIf="ap.propertyId" class="bh-partner-cta mt-4">
                    <div>
                      <div class="small fw-bold" style="color: #6366f1; letter-spacing: 0.04em;">CƠ SỞ LƯU TRÚ ĐƯỢC GIỚI THIỆU</div>
                      <h5 class="fw-bold mb-1 mt-1">{{ ap.propertyName || 'Cơ sở đối tác SmartStay' }}</h5>
                      <div class="small opacity-75" *ngIf="ap.city"><i class="fas fa-location-dot me-1"></i>{{ ap.city }}</div>
                    </div>
                    <a [routerLink]="['/hotels', ap.propertyId]" class="bh-cta-link">
                      Xem hạng phòng trống <i class="fas fa-arrow-right"></i>
                    </a>
                  </div>

                  <!-- Author Signature Box -->
                  <div class="bh-author-box mt-4">
                    <div class="bh-author-avatar-lg">
                      <i class="fas" [ngClass]="ap.authorRole === 'AGENT' ? 'fa-hotel' : 'fa-feather-pointed'"></i>
                    </div>
                    <div class="flex-grow-1">
                      <div class="small fw-bold" style="color: #6366f1;">TÁC GIẢ BÀI VIẾT</div>
                      <div class="fw-bold mt-1">{{ ap.authorName || ap.authorUsername }}</div>
                      <p class="small opacity-75 mb-0 mt-1">
                        {{ ap.authorRole === 'AGENT'
                           ? 'Bài viết giới thiệu chính thức từ Đối tác cơ sở lưu trú, đã qua kiểm duyệt chất lượng bởi đội ngũ biên tập SmartStay.'
                           : 'Đội ngũ biên tập SmartStay Journal — chia sẻ cẩm nang du lịch thực tế, xu hướng lưu trú và ưu đãi minh bạch.' }}
                      </p>
                    </div>
                  </div>
                </div>

                <!-- Previous / Next Article Navigation -->
                <div class="row g-3 mt-3" *ngIf="prevNextPosts().prev || prevNextPosts().next">
                  <div class="col-md-6">
                    <div *ngIf="prevNextPosts().prev as prevP" class="bh-pn-card" (click)="openPost(prevP.slug)">
                      <span class="bh-pn-dir"><i class="fas fa-arrow-left"></i> Bài trước</span>
                      <div class="bh-pn-title">{{ prevP.title }}</div>
                    </div>
                  </div>
                  <div class="col-md-6">
                    <div *ngIf="prevNextPosts().next as nextP" class="bh-pn-card text-md-end" (click)="openPost(nextP.slug)">
                      <span class="bh-pn-dir">Bài tiếp theo <i class="fas fa-arrow-right"></i></span>
                      <div class="bh-pn-title">{{ nextP.title }}</div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- RIGHT COLUMN: STICKY EDITORIAL SIDEBAR -->
              <aside class="col-lg-4">
                <div class="bh-detail-sidebar-sticky d-flex flex-column gap-4">
                  <!-- Table of Contents (auto-extracted from article headings) -->
                  <div class="bh-side-card" *ngIf="tocItems().length > 0">
                    <div class="bh-panel-head mb-2">
                      <span class="bh-panel-title"><i class="fas fa-list-ul"></i> Mục lục bài viết</span>
                    </div>
                    <nav class="bh-toc-list">
                      <button *ngFor="let item of tocItems(); let idx = index"
                              type="button"
                              class="bh-toc-item"
                              (click)="scrollToHeading(item.id)">
                        <span class="bh-toc-idx">{{ idx + 1 }}.</span>
                        <span>{{ item.text }}</span>
                      </button>
                    </nav>
                  </div>

                  <!-- Smart Stay Destination Booking Widget -->
                  <div class="bh-stay-widget">
                    <div class="bh-eyebrow mb-1" style="color: #a5b4fc;">Đặt phòng cùng SmartStay</div>
                    <h5 class="fw-bold text-white mb-2" style="font-size: 1.02rem;">
                      {{ ap.city && ap.city !== 'Toàn quốc' ? ('Tìm chỗ nghỉ đẹp tại ' + ap.city) : 'Khám phá phòng trống giá tốt hôm nay' }}
                    </h5>
                    <p class="small mb-3" style="color: rgba(226,232,240,0.82); line-height: 1.55;">
                      Kiểm tra phòng trống thực tế theo ngày, thanh toán 100% trực tuyến an toàn và tự động áp dụng ưu đãi VIP lên đến 12%.
                    </p>
                    <a [routerLink]="['/search']"
                       [queryParams]="ap.city && ap.city !== 'Toàn quốc' ? { city: ap.city } : null"
                       class="bh-host-cta-btn w-100 justify-content-center">
                      <span>{{ ap.city && ap.city !== 'Toàn quốc' ? ('Xem phòng trống tại ' + ap.city) : 'Tìm kiếm phòng trống ngay' }}</span>
                      <i class="fas fa-arrow-right"></i>
                    </a>
                  </div>

                  <!-- Most Read Sidebar Widget -->
                  <div class="bh-side-card" *ngIf="topViewedPosts().length > 0">
                    <div class="bh-panel-head">
                      <span class="bh-panel-title"><i class="fas fa-fire-flame-curved"></i> Đọc nhiều nhất</span>
                    </div>
                    <div class="bh-trending-list">
                      <div *ngFor="let tp of topViewedPosts(); let i = index" class="bh-trend-item" (click)="openPost(tp.slug)">
                        <span class="bh-trend-num">0{{ i + 1 }}</span>
                        <div class="min-w-0 flex-grow-1">
                          <div class="bh-trend-title">{{ tp.title }}</div>
                          <div class="bh-trend-meta">
                            <span>{{ (tp.viewCount || 0) | number }} lượt xem</span>
                            <span>·</span>
                            <span>{{ tp.readTimeMinutes || 3 }} phút</span>
                          </div>
                        </div>
                        <img *ngIf="tp.coverImageUrl" [src]="blogService.resolveMediaUrl(tp.coverImageUrl)" class="bh-trend-thumb" [alt]="tp.title" loading="lazy">
                      </div>
                    </div>
                  </div>
                </div>
              </aside>
            </div>

            <!-- Related Articles Section -->
            <section *ngIf="relatedPosts().length > 0" class="mt-5">
              <div class="d-flex align-items-center justify-content-between mb-3">
                <div>
                  <div class="bh-eyebrow mb-1">Đọc tiếp trên SmartStay Journal</div>
                  <h3 class="bh-section-h3 mb-0">Bài viết liên quan dành cho bạn</h3>
                </div>
                <a routerLink="/blog" class="bh-view-all-link">Xem tất cả <i class="fas fa-arrow-right"></i></a>
              </div>
              <div class="row g-4">
                <div class="col-md-4" *ngFor="let rp of relatedPosts()">
                  <article class="bh-card" (click)="openPost(rp.slug)">
                    <div class="bh-card-img-wrap">
                      <img [src]="blogService.resolveMediaUrl(rp.coverImageUrl) || fallbackCover" [alt]="rp.title" loading="lazy">
                      <span class="bh-card-cat">{{ getCategoryLabel(rp.category) }}</span>
                    </div>
                    <div class="bh-card-body">
                      <h4 class="bh-card-title">{{ rp.title }}</h4>
                      <p class="bh-card-sum">{{ rp.summary }}</p>
                      <div class="bh-card-foot mt-auto">
                        <span>{{ rp.publishedAt | date:'dd/MM/yyyy' }}</span>
                        <span>{{ rp.readTimeMinutes || 3 }} phút đọc · {{ (rp.viewCount || 0) | number }} xem</span>
                      </div>
                    </div>
                  </article>
                </div>
              </div>
            </section>
          </ng-container>
        </div>
      </main>

      <!-- =============================================================== -->
      <!-- MAGAZINE FEED MODE (/blog)                                      -->
      <!-- =============================================================== -->
      <main *ngIf="!activeSlug()" class="flex-grow-1">
        <!-- Editorial Masthead Hero -->
        <section class="bh-masthead">
          <div class="container">
            <div>
              <div class="bh-eyebrow"><i class="fas fa-compass"></i> SmartStay Editorial Journal</div>
              <h1 class="bh-hero-title">Tin Tức, Cẩm Nang &amp; Góc Nhìn Lưu Trú</h1>
              <p class="bh-hero-sub">
                Cập nhật xu hướng du lịch thực tế, review điểm đến chọn lọc, ưu đãi hội viên VIP và câu chuyện kiến trúc từ các chủ khách sạn trên toàn quốc.
              </p>
            </div>

            <!-- Unified Search + Category Filter Strip -->
            <div class="bh-filter-bar mt-4">
              <div class="bh-search-box">
                <i class="fas fa-magnifying-glass"></i>
                <input type="text" [ngModel]="keyword()" (ngModelChange)="keyword.set($event)"
                       placeholder="Tìm bài báo, thành phố (Đà Nẵng, Hà Nội, Huế...), khách sạn...">
                <button *ngIf="keyword()" type="button" class="bh-clear-x" (click)="keyword.set('')">×</button>
              </div>
              <div class="bh-cat-bar">
                <button type="button" [class.active]="selectedCategory() === 'ALL'" (click)="selectCategory('ALL')">Tất cả</button>
                <button *ngFor="let c of categories()" type="button" [class.active]="selectedCategory() === c.code" (click)="selectCategory(c.code)">
                  {{ c.label }}
                </button>
              </div>
            </div>
          </div>
        </section>

        <div class="container py-4">
          <!-- Loading Skeleton -->
          <div *ngIf="isLoading()" class="row g-4">
            <div class="col-lg-8"><div class="bh-skel" style="height: 390px;"></div></div>
            <div class="col-lg-4"><div class="bh-skel" style="height: 390px;"></div></div>
          </div>

          <ng-container *ngIf="!isLoading() && filteredPosts().length > 0">
            <!-- SECTION 1: EDITORIAL SPOTLIGHT (Lead Story Left + Most Read Right) -->
            <section class="row g-4 mb-5" *ngIf="featuredPost() as fp">
              <div class="col-lg-8">
                <article class="bh-lead-card" (click)="openPost(fp.slug)">
                  <div class="bh-lead-img-wrap">
                    <img [src]="blogService.resolveMediaUrl(fp.coverImageUrl) || fallbackCover" [alt]="fp.title">
                    <div class="bh-lead-overlay">
                      <div class="d-flex align-items-center gap-2 mb-2 flex-wrap">
                        <span class="bh-lead-cat">{{ getCategoryLabel(fp.category) }}</span>
                        <span *ngIf="fp.isFeatured" class="bh-lead-pin"><i class="fas fa-thumbtack"></i> Tiêu điểm tuần</span>
                        <span *ngIf="fp.city" class="bh-lead-loc"><i class="fas fa-location-dot"></i> {{ fp.city }}</span>
                      </div>
                      <h2 class="bh-lead-title">{{ fp.title }}</h2>
                      <p class="bh-lead-sum">{{ fp.summary }}</p>
                      <div class="bh-lead-foot">
                        <span><i class="far fa-user me-1"></i>{{ fp.authorName || fp.authorUsername }}</span>
                        <span>{{ fp.publishedAt | date:'dd/MM/yyyy' }} · {{ fp.readTimeMinutes || 3 }} phút đọc · {{ (fp.viewCount || 0) | number }} lượt xem</span>
                      </div>
                    </div>
                  </div>
                </article>
              </div>

              <!-- Right Column: Most Popular / Trending Reads -->
              <div class="col-lg-4">
                <div class="bh-trending-panel">
                  <div class="bh-panel-head">
                    <span class="bh-panel-title"><i class="fas fa-fire-flame-curved"></i> Đọc nhiều nhất</span>
                    <span class="small opacity-75">Cập nhật thực tế</span>
                  </div>
                  <div class="bh-trending-list">
                    <div *ngFor="let tp of topViewedPosts(); let i = index" class="bh-trend-item" (click)="openPost(tp.slug)">
                      <span class="bh-trend-num">0{{ i + 1 }}</span>
                      <div class="min-w-0 flex-grow-1">
                        <div class="bh-trend-cat">{{ getCategoryLabel(tp.category) }}</div>
                        <div class="bh-trend-title">{{ tp.title }}</div>
                        <div class="bh-trend-meta">
                          <span>{{ (tp.viewCount || 0) | number }} lượt xem</span>
                          <span>·</span>
                          <span>{{ tp.readTimeMinutes || 3 }} phút đọc</span>
                        </div>
                      </div>
                      <img *ngIf="tp.coverImageUrl" [src]="blogService.resolveMediaUrl(tp.coverImageUrl)" class="bh-trend-thumb" [alt]="tp.title" loading="lazy">
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <!-- SECTION 2: ALL LATEST ARTICLES GRID -->
            <section class="mb-5" *ngIf="gridPosts().length > 0">
              <div class="d-flex align-items-end justify-content-between flex-wrap gap-2 mb-3">
                <div>
                  <div class="bh-eyebrow mb-1">Mới xuất bản</div>
                  <h2 class="bh-section-h3 mb-0">Khám phá bài viết &amp; câu chuyện lưu trú</h2>
                </div>
                <span class="small opacity-75">
                  Đang hiển thị {{ visibleDisplayedTotal() }}/{{ filteredPosts().length }} bài viết
                </span>
              </div>

              <div class="row g-4">
                <div class="col-md-6 col-lg-4" *ngFor="let p of visibleGridPosts()">
                  <article class="bh-card" (click)="openPost(p.slug)">
                    <div class="bh-card-img-wrap">
                      <img [src]="blogService.resolveMediaUrl(p.coverImageUrl) || fallbackCover" [alt]="p.title" loading="lazy">
                      <span class="bh-card-cat">{{ getCategoryLabel(p.category) }}</span>
                      <span *ngIf="p.authorRole === 'AGENT'" class="bh-card-partner-badge">
                        <i class="fas fa-hotel"></i> Đối tác
                      </span>
                    </div>
                    <div class="bh-card-body">
                      <div class="bh-card-meta-top">
                        <span *ngIf="p.city"><i class="fas fa-location-dot"></i> {{ p.city }}</span>
                        <span>{{ p.readTimeMinutes || 3 }} phút đọc</span>
                      </div>
                      <h3 class="bh-card-title">{{ p.title }}</h3>
                      <p class="bh-card-sum">{{ p.summary }}</p>
                      <div class="bh-card-foot mt-auto">
                        <span class="text-truncate" style="max-width: 58%;">{{ p.authorName || p.authorUsername }}</span>
                        <span>{{ p.publishedAt | date:'dd/MM/yyyy' }} · {{ (p.viewCount || 0) | number }} xem</span>
                      </div>
                    </div>
                  </article>
                </div>
              </div>

              <!-- Clean Load More (+6) Hyperlink -->
              <div class="bh-load-more-wrap mt-4" *ngIf="remainingPostsCount() > 0 || visibleTotalLimit() > pageStep">
                <a *ngIf="remainingPostsCount() > 0"
                   href="javascript:void(0)"
                   class="bh-load-more-link"
                   (click)="loadMorePosts($event)">
                  <span>Xem thêm {{ nextLoadCount() }} bài viết nữa</span>
                  <span class="bh-load-more-rem">(còn {{ remainingPostsCount() }} bài)</span>
                  <i class="fas fa-chevron-down"></i>
                </a>
                <a *ngIf="remainingPostsCount() === 0 && visibleTotalLimit() > pageStep"
                   href="javascript:void(0)"
                   class="bh-load-more-link muted"
                   (click)="collapsePosts($event)">
                  <span>Thu gọn danh sách</span>
                  <i class="fas fa-chevron-up"></i>
                </a>
              </div>
            </section>

            <!-- SECTION 3: QUICK DESTINATION TOPICS + PARTNER EDITORIAL CTA -->
            <section class="row g-4 mb-4">
              <div class="col-lg-7">
                <div class="bh-topic-box">
                  <div class="bh-eyebrow mb-1">Chủ đề nổi bật</div>
                  <h4 class="fw-bold mb-2" style="font-size: 1.05rem;">Khám phá nhanh theo điểm đến &amp; từ khóa</h4>
                  <p class="small opacity-75 mb-3">Chọn nhanh thành phố hoặc chủ đề để lọc các bài review và cẩm nang thực tế.</p>
                  <div class="d-flex flex-wrap gap-2">
                    <button *ngFor="let q of quickTopics" type="button" class="bh-topic-chip" (click)="keyword.set(q)">
                      <i class="fas fa-hashtag"></i> {{ q }}
                    </button>
                  </div>
                </div>
              </div>
              <div class="col-lg-5">
                <div class="bh-host-promo-box">
                  <div class="bh-eyebrow mb-1" style="color: #a5b4fc;">Dành cho Chủ Khách Sạn &amp; Homestay</div>
                  <h4 class="fw-bold mb-2 text-white" style="font-size: 1.08rem;">Quảng bá cơ sở lưu trú trên SmartStay Journal</h4>
                  <p class="small mb-3" style="color: rgba(226,232,240,0.82); line-height: 1.55;">
                    Tự thiết kế bài báo PR chuyên nghiệp với trình soạn thảo khối động, gắn nút đặt phòng trực tiếp về khách sạn của bạn và tiếp cận hàng nghìn du khách.
                  </p>
                  <div class="d-flex gap-2 flex-wrap">
                    <a [routerLink]="authService.isLoggedIn() && authService.userRole() === 'AGENT' ? ['/smartstay/agent'] : ['/auth/register/host/step-1']"
                       [queryParams]="authService.isLoggedIn() && authService.userRole() === 'AGENT' ? { module: 'blog' } : null"
                       class="bh-host-cta-btn">
                      <span>{{ authService.userRole() === 'AGENT' ? 'Viết bài PR ngay' : 'Đăng ký Đối tác' }}</span>
                      <i class="fas fa-arrow-right"></i>
                    </a>
                    <a routerLink="/search" class="bh-host-cta-ghost">Khám phá phòng trống</a>
                  </div>
                </div>
              </div>
            </section>
          </ng-container>

          <!-- Empty State -->
          <div *ngIf="!isLoading() && filteredPosts().length === 0" class="bh-empty-box text-center py-5">
            <i class="far fa-newspaper mb-2" style="font-size: 2rem; opacity: 0.4;"></i>
            <h5 class="fw-bold mb-1">Không tìm thấy bài viết phù hợp</h5>
            <p class="small opacity-75 mb-3">Thử xóa từ khóa tìm kiếm hoặc chuyển sang chuyên mục khác.</p>
            <button type="button" class="bh-action-primary" (click)="keyword.set(''); selectCategory('ALL')">
              Xem toàn bộ bài viết
            </button>
          </div>
        </div>
      </main>

      <!-- =============================================================== -->
      <!-- UNIFIED 5-COLUMN SMARTSTAY FOOTER                               -->
      <!-- =============================================================== -->
      <app-site-footer class="mt-auto"></app-site-footer>
    </div>
  `,
  styles: [`
    .bh-root {
      --bh-bg: #f8fafc;
      --bh-surface: #ffffff;
      --bh-subtle: #f1f5f9;
      --bh-border: #e2e8f0;
      --bh-text: #0f172a;
      --bh-muted: #64748b;
      --bh-accent: #4f46e5;
      --bh-accent-soft: #eef2ff;
      background: var(--bh-bg);
      color: var(--bh-text);
    }
    .bh-root.bh-dark {
      --bh-bg: #0b1120;
      --bh-surface: #0f172a;
      --bh-subtle: #1e293b;
      --bh-border: #1e293b;
      --bh-text: #f8fafc;
      --bh-muted: #94a3b8;
      --bh-accent-soft: rgba(99, 102, 241, 0.14);
    }

    /* Header */
    .bh-nav {
      background: var(--bh-surface);
      border-bottom: 1px solid var(--bh-border);
      z-index: 1030;
    }
    .bh-nav-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 64px;
    }
    .bh-brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      color: var(--bh-text);
    }
    .bh-brand-ico {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: var(--bh-accent);
      color: #fff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
    }
    .bh-brand-name { font-size: 1.04rem; line-height: 1.15; }
    .bh-brand-sub { font-size: 0.7rem; color: var(--bh-muted); }
    .bh-mag-tag {
      font-size: 0.68rem;
      font-weight: 750;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--bh-accent-soft);
      color: #6366f1;
      margin-left: 4px;
      vertical-align: middle;
    }

    .bh-center-nav { display: flex; align-items: center; gap: 4px; }
    .bh-nav-pill {
      text-decoration: none;
      color: var(--bh-muted);
      font-size: 0.85rem;
      font-weight: 600;
      padding: 7px 13px;
      border-radius: 9px;
      transition: all 0.15s;
    }
    .bh-nav-pill:hover, .bh-nav-pill.active {
      color: var(--bh-accent);
      background: var(--bh-accent-soft);
    }

    .bh-action-ghost {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 13px;
      border-radius: 9px;
      border: 1px solid var(--bh-border);
      color: var(--bh-text);
      text-decoration: none;
      font-size: 0.82rem;
      font-weight: 600;
    }
    .bh-action-primary {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 16px;
      border-radius: 10px;
      background: var(--bh-accent);
      color: #fff;
      text-decoration: none;
      border: none;
      font-size: 0.83rem;
      font-weight: 700;
      cursor: pointer;
    }
    .bh-icon-btn {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      border: 1px solid var(--bh-border);
      background: var(--bh-subtle);
      color: var(--bh-text);
      cursor: pointer;
    }

    /* Reading Progress */
    .bh-progress-track { height: 3px; background: var(--bh-border); width: 100%; }
    .bh-progress-fill { height: 100%; background: var(--bh-accent); transition: width 0.08s linear; }

    /* Masthead Hero */
    .bh-masthead {
      background: var(--bh-surface);
      border-bottom: 1px solid var(--bh-border);
      padding: 36px 0 28px;
    }
    .bh-eyebrow {
      font-size: 0.72rem;
      font-weight: 750;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--bh-accent);
      margin-bottom: 6px;
    }
    .bh-hero-title {
      font-size: 2rem;
      font-weight: 850;
      letter-spacing: -0.03em;
      line-height: 1.2;
      margin: 0 0 10px;
    }
    .bh-hero-sub {
      font-size: 0.94rem;
      color: var(--bh-muted);
      line-height: 1.6;
      margin: 0;
      max-width: 620px;
    }

    .bh-masthead-stats {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    }
    .bh-stat-tile {
      background: var(--bh-bg);
      border: 1px solid var(--bh-border);
      border-radius: 14px;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .bh-stat-tile strong { font-size: 1.28rem; font-weight: 850; color: var(--bh-text); }
    .bh-stat-tile span { font-size: 0.72rem; color: var(--bh-muted); font-weight: 600; }

    .bh-filter-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding-top: 18px;
      border-top: 1px solid var(--bh-border);
    }
    .bh-search-box {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 9px 14px;
      border-radius: 11px;
      border: 1px solid var(--bh-border);
      background: var(--bh-bg);
      min-width: 300px;
      flex: 1;
      max-width: 420px;
      color: var(--bh-muted);
    }
    .bh-search-box input {
      border: none;
      outline: none;
      background: transparent;
      color: var(--bh-text);
      font-size: 0.85rem;
      width: 100%;
    }
    .bh-clear-x { border: none; background: transparent; color: var(--bh-muted); font-weight: 800; cursor: pointer; }
    .bh-cat-bar { display: flex; flex-wrap: wrap; gap: 6px; }
    .bh-cat-bar button {
      border: 1px solid var(--bh-border);
      background: transparent;
      color: var(--bh-muted);
      padding: 7px 14px;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 650;
      cursor: pointer;
      transition: all 0.15s;
    }
    .bh-cat-bar button:hover { border-color: var(--bh-accent); color: var(--bh-accent); }
    .bh-cat-bar button.active { background: var(--bh-accent); border-color: var(--bh-accent); color: #fff; }

    /* Lead Featured Card */
    .bh-lead-card {
      border-radius: 20px;
      overflow: hidden;
      height: 100%;
      min-height: 410px;
      position: relative;
      cursor: pointer;
      border: 1px solid var(--bh-border);
      background: #0f172a;
    }
    .bh-lead-img-wrap { position: relative; width: 100%; height: 100%; min-height: 410px; }
    .bh-lead-img-wrap img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.5s ease;
    }
    .bh-lead-card:hover .bh-lead-img-wrap img { transform: scale(1.04); }
    .bh-lead-overlay {
      position: absolute;
      inset: 0;
      padding: 28px;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      background: linear-gradient(to top, rgba(2, 6, 23, 0.92) 0%, rgba(15, 23, 42, 0.52) 52%, rgba(15, 23, 42, 0.12) 100%);
      color: #ffffff;
    }
    .bh-lead-cat {
      padding: 4px 11px;
      border-radius: 999px;
      background: #4f46e5;
      color: #fff;
      font-size: 0.72rem;
      font-weight: 750;
    }
    .bh-lead-pin, .bh-lead-loc {
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(15, 23, 42, 0.68);
      border: 1px solid rgba(255,255,255,0.2);
      color: #e2e8f0;
      font-size: 0.72rem;
      font-weight: 650;
    }
    .bh-lead-title {
      font-size: 1.65rem;
      font-weight: 850;
      line-height: 1.25;
      letter-spacing: -0.02em;
      margin: 6px 0 10px;
    }
    .bh-lead-sum {
      font-size: 0.9rem;
      color: rgba(241, 245, 249, 0.86);
      line-height: 1.55;
      margin: 0 0 14px;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .bh-lead-foot {
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 0.78rem;
      color: rgba(203, 213, 225, 0.9);
      padding-top: 12px;
      border-top: 1px solid rgba(255,255,255,0.16);
    }

    /* Right Trending Panel */
    .bh-trending-panel {
      background: var(--bh-surface);
      border: 1px solid var(--bh-border);
      border-radius: 20px;
      padding: 20px;
      height: 100%;
      display: flex;
      flex-direction: column;
    }
    .bh-panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 12px;
      margin-bottom: 12px;
      border-bottom: 1px solid var(--bh-border);
    }
    .bh-panel-title { font-size: 0.92rem; font-weight: 800; display: inline-flex; align-items: center; gap: 7px; }
    .bh-panel-title i { color: var(--bh-accent); }
    .bh-trending-list { display: flex; flex-direction: column; gap: 14px; flex: 1; }
    .bh-trend-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--bh-border);
      cursor: pointer;
      transition: opacity 0.15s;
    }
    .bh-trend-item:last-child { border-bottom: none; padding-bottom: 0; }
    .bh-trend-item:hover .bh-trend-title { color: var(--bh-accent); }
    .bh-trend-num {
      font-size: 1.05rem;
      font-weight: 850;
      color: var(--bh-accent);
      opacity: 0.7;
      line-height: 1.2;
      flex-shrink: 0;
    }
    .bh-trend-cat { font-size: 0.68rem; font-weight: 700; text-transform: uppercase; color: var(--bh-muted); }
    .bh-trend-title {
      font-size: 0.85rem;
      font-weight: 750;
      line-height: 1.35;
      margin: 2px 0 4px;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .bh-trend-meta { font-size: 0.72rem; color: var(--bh-muted); display: flex; gap: 5px; }
    .bh-trend-thumb { width: 58px; height: 58px; object-fit: cover; border-radius: 10px; flex-shrink: 0; }

    /* Cards Grid */
    .bh-section-h3 { font-size: 1.35rem; font-weight: 800; letter-spacing: -0.02em; }
    .bh-card {
      background: var(--bh-surface);
      border: 1px solid var(--bh-border);
      border-radius: 16px;
      overflow: hidden;
      height: 100%;
      display: flex;
      flex-direction: column;
      cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
    }
    .bh-card:hover {
      transform: translateY(-3px);
      border-color: rgba(79, 70, 229, 0.35);
      box-shadow: 0 16px 34px rgba(15, 23, 42, 0.08);
    }
    .bh-card-img-wrap { position: relative; height: 210px; overflow: hidden; }
    .bh-card-img-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.45s ease; }
    .bh-card:hover .bh-card-img-wrap img { transform: scale(1.05); }
    .bh-card-cat {
      position: absolute;
      top: 12px;
      left: 12px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(15, 23, 42, 0.78);
      backdrop-filter: blur(6px);
      color: #fff;
      font-size: 0.7rem;
      font-weight: 700;
    }
    .bh-card-partner-badge {
      position: absolute;
      top: 12px;
      right: 12px;
      padding: 4px 9px;
      border-radius: 999px;
      background: rgba(79, 70, 229, 0.9);
      color: #fff;
      font-size: 0.68rem;
      font-weight: 700;
    }
    .bh-card-body { padding: 18px; display: flex; flex-direction: column; flex: 1; }
    .bh-card-meta-top {
      display: flex;
      justify-content: space-between;
      font-size: 0.74rem;
      color: var(--bh-muted);
      margin-bottom: 7px;
      font-weight: 600;
    }
    .bh-card-meta-top i { color: var(--bh-accent); margin-right: 4px; }
    .bh-card-title { font-size: 1.04rem; font-weight: 800; line-height: 1.38; margin: 0 0 8px; }
    .bh-card:hover .bh-card-title { color: var(--bh-accent); }
    .bh-card-sum {
      font-size: 0.84rem;
      color: var(--bh-muted);
      line-height: 1.58;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
      margin: 0;
    }
    .bh-card-foot {
      padding-top: 12px;
      margin-top: 14px;
      border-top: 1px solid var(--bh-border);
      display: flex;
      justify-content: space-between;
      font-size: 0.75rem;
      color: var(--bh-muted);
    }

    .bh-load-more-wrap {
      display: flex;
      justify-content: center;
      padding-top: 8px;
    }
    .bh-load-more-link {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-size: 0.88rem;
      font-weight: 700;
      color: var(--bh-accent);
      text-decoration: none;
      padding: 8px 18px;
      border-radius: 999px;
      border: 1px solid rgba(79, 70, 229, 0.28);
      background: var(--bh-accent-soft);
      transition: all 0.16s ease;
    }
    .bh-load-more-link:hover {
      background: var(--bh-accent);
      border-color: var(--bh-accent);
      color: #ffffff !important;
    }
    .bh-load-more-link:hover .bh-load-more-rem { color: rgba(255, 255, 255, 0.88); }
    .bh-load-more-rem { font-weight: 500; opacity: 0.85; font-size: 0.8rem; }
    .bh-load-more-link.muted {
      color: var(--bh-muted);
      border-color: var(--bh-border);
      background: var(--bh-surface);
    }

    /* Topics & Partner Promo */
    .bh-topic-box {
      background: var(--bh-surface);
      border: 1px solid var(--bh-border);
      border-radius: 18px;
      padding: 24px;
      height: 100%;
    }
    .bh-topic-chip {
      border: 1px solid var(--bh-border);
      background: var(--bh-bg);
      color: var(--bh-text);
      padding: 6px 13px;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
    }
    .bh-topic-chip:hover { border-color: var(--bh-accent); color: var(--bh-accent); background: var(--bh-accent-soft); }
    .bh-topic-chip i { color: var(--bh-accent); font-size: 0.7rem; }

    .bh-host-promo-box {
      background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
      border: 1px solid rgba(129, 140, 248, 0.25);
      border-radius: 18px;
      padding: 24px;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
    .bh-host-cta-btn {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 9px 16px;
      border-radius: 10px;
      background: #4f46e5;
      color: #fff;
      text-decoration: none;
      font-size: 0.82rem;
      font-weight: 700;
    }
    .bh-host-cta-ghost {
      display: inline-flex;
      align-items: center;
      padding: 9px 14px;
      border-radius: 10px;
      border: 1px solid rgba(255,255,255,0.22);
      color: #e2e8f0;
      text-decoration: none;
      font-size: 0.82rem;
      font-weight: 600;
    }

    /* Reader Detail */
    .bh-detail-hero {
      background: var(--bh-surface);
      border-bottom: 1px solid var(--bh-border);
      padding: 24px 0 28px;
    }
    .bh-detail-hero-inner { max-width: 920px; }
    .bh-detail-title {
      font-size: 2.15rem;
      font-weight: 850;
      letter-spacing: -0.025em;
      line-height: 1.24;
      margin: 0 0 12px;
    }
    .bh-detail-summary {
      font-size: 1.04rem;
      color: var(--bh-muted);
      line-height: 1.65;
      margin: 0 0 20px;
    }
    .bh-detail-author-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 14px;
      padding-top: 16px;
      border-top: 1px solid var(--bh-border);
    }
    .bh-detail-metrics {
      display: flex;
      align-items: center;
      gap: 14px;
      font-size: 0.82rem;
      color: var(--bh-muted);
      font-weight: 600;
    }
    .bh-detail-metrics i { color: var(--bh-accent); margin-right: 4px; }
    .bh-partner-chip {
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(14, 165, 233, 0.14);
      color: #0284c7;
      font-size: 0.74rem;
      font-weight: 700;
    }
    .bh-font-ctrl {
      display: inline-flex;
      border: 1px solid var(--bh-border);
      border-radius: 9px;
      overflow: hidden;
      background: var(--bh-surface);
    }
    .bh-font-ctrl button {
      border: none;
      background: transparent;
      color: var(--bh-muted);
      padding: 5px 9px;
      font-size: 0.76rem;
      font-weight: 700;
      cursor: pointer;
    }
    .bh-font-ctrl button.active { background: var(--bh-accent-soft); color: var(--bh-accent); }
    .bh-font-ctrl button:disabled { opacity: 0.35; cursor: not-allowed; }

    .bh-detail-cover-wrap {
      border-radius: 16px;
      overflow: hidden;
      border: 1px solid var(--bh-border);
    }
    .bh-detail-cover-img {
      width: 100%;
      max-height: 440px;
      object-fit: cover;
      display: block;
    }
    .bh-author-box {
      display: flex;
      align-items: flex-start;
      gap: 14px;
      padding: 18px 20px;
      border-radius: 15px;
      background: var(--bh-bg);
      border: 1px solid var(--bh-border);
    }
    .bh-author-avatar-lg {
      width: 46px;
      height: 46px;
      border-radius: 14px;
      background: var(--bh-accent-soft);
      color: #6366f1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.1rem;
      flex-shrink: 0;
    }
    .bh-pn-card {
      background: var(--bh-surface);
      border: 1px solid var(--bh-border);
      border-radius: 14px;
      padding: 15px 18px;
      cursor: pointer;
      height: 100%;
      transition: border-color 0.15s, transform 0.15s;
    }
    .bh-pn-card:hover { border-color: var(--bh-accent); transform: translateY(-2px); }
    .bh-pn-dir { font-size: 0.72rem; font-weight: 750; color: var(--bh-accent); text-transform: uppercase; letter-spacing: 0.04em; }
    .bh-pn-title { font-size: 0.9rem; font-weight: 750; margin-top: 5px; line-height: 1.38; }

    .bh-detail-sidebar-sticky { position: sticky; top: 82px; }
    .bh-side-card {
      background: var(--bh-surface);
      border: 1px solid var(--bh-border);
      border-radius: 18px;
      padding: 18px 20px;
    }
    .bh-toc-list { display: flex; flex-direction: column; gap: 4px; }
    .bh-toc-item {
      border: none;
      background: transparent;
      color: var(--bh-muted);
      text-align: left;
      padding: 7px 10px;
      border-radius: 9px;
      font-size: 0.82rem;
      font-weight: 600;
      line-height: 1.4;
      cursor: pointer;
      display: flex;
      gap: 7px;
      transition: all 0.15s;
    }
    .bh-toc-item:hover { background: var(--bh-accent-soft); color: var(--bh-accent); }
    .bh-toc-idx { color: var(--bh-accent); font-weight: 800; flex-shrink: 0; }
    .bh-stay-widget {
      background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
      border: 1px solid rgba(129, 140, 248, 0.25);
      border-radius: 18px;
      padding: 20px;
    }

    .bh-breadcrumb-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
    }
    .bh-bc-link { text-decoration: none; color: var(--bh-muted); font-weight: 600; }
    .bh-bc-link:hover { color: var(--bh-accent); }
    .bh-bc-current { color: var(--bh-accent); font-weight: 700; }
    .bh-share-btn {
      border: 1px solid var(--bh-border);
      background: var(--bh-surface);
      color: var(--bh-text);
      padding: 6px 13px;
      border-radius: 9px;
      font-size: 0.8rem;
      font-weight: 650;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .bh-reader-card {
      background: var(--bh-surface);
      border: 1px solid var(--bh-border);
      border-radius: 20px;
      padding: 32px 28px;
    }
    .bh-article-meta-bar {
      max-width: 780px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 14px;
      padding-bottom: 18px;
      border-bottom: 1px solid var(--bh-border);
    }
    .bh-cat-chip {
      padding: 4px 11px;
      border-radius: 999px;
      background: var(--bh-accent-soft);
      color: #6366f1;
      font-size: 0.74rem;
      font-weight: 750;
    }
    .bh-feat-badge, .bh-loc-chip {
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--bh-subtle);
      color: var(--bh-muted);
      font-size: 0.74rem;
      font-weight: 650;
    }
    .bh-author-strip { display: flex; align-items: center; gap: 10px; }
    .bh-author-avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: var(--bh-accent-soft);
      color: #6366f1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .bh-meta-sub { font-size: 0.74rem; color: var(--bh-muted); display: flex; gap: 6px; }
    .bh-tags-bar {
      max-width: 780px;
      margin: 0 auto;
      padding-top: 20px;
      border-top: 1px solid var(--bh-border);
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    .bh-tag-pill {
      border: 1px solid var(--bh-border);
      background: var(--bh-subtle);
      color: var(--bh-text);
      padding: 4px 11px;
      border-radius: 999px;
      font-size: 0.76rem;
      font-weight: 600;
      cursor: pointer;
    }
    .bh-partner-cta {
      max-width: 780px;
      margin: 0 auto;
      padding: 20px 22px;
      border-radius: 16px;
      background: var(--bh-accent-soft);
      border: 1px solid rgba(99, 102, 241, 0.28);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
    }
    .bh-cta-link {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 18px;
      border-radius: 11px;
      background: #4f46e5;
      color: #fff;
      text-decoration: none;
      font-size: 0.85rem;
      font-weight: 700;
    }
    .bh-view-all-link { text-decoration: none; color: var(--bh-accent); font-size: 0.84rem; font-weight: 700; }

    .bh-skel {
      border-radius: 18px;
      background: var(--bh-subtle);
      opacity: 0.7;
    }
    .bh-empty-box {
      background: var(--bh-surface);
      border: 1px solid var(--bh-border);
      border-radius: 18px;
    }

    /* Unified Footer — Exact Match with Storefront Homepage (#0f172a) + High Contrast White/Light Text */
    .bh-footer {
      background: #0f172a;
      color: #e2e8f0;
      border-top: 1px solid #1e293b;
      padding: 52px 0 26px;
      margin-top: 48px;
    }
    .bh-footer .bh-brand,
    .bh-footer .bh-brand-name,
    .bh-footer .bh-brand-name strong,
    .bh-footer .bh-footer-heading {
      color: #ffffff !important;
    }
    .bh-footer .bh-brand-sub,
    .bh-footer .bh-footer-desc,
    .bh-footer .bh-footer-info {
      color: #cbd5e1 !important;
    }
    .bh-footer-desc {
      font-size: 0.84rem;
      line-height: 1.65;
      margin: 0;
      max-width: 340px;
    }
    .bh-footer-heading {
      font-size: 0.82rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      margin-bottom: 12px;
    }
    .bh-footer-links {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
      font-size: 0.84rem;
    }
    .bh-footer-links a {
      text-decoration: none;
      color: #cbd5e1 !important;
      transition: color 0.15s;
    }
    .bh-footer-links a:hover { color: #ffffff !important; }
    .bh-footer-info { font-size: 0.82rem; }
    .bh-footer-bottom {
      padding-top: 20px;
      border-top: 1px solid #1e293b;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      font-size: 0.8rem;
      color: #cbd5e1 !important;
    }
    .bh-footer-bottom span { color: #cbd5e1 !important; }
    .bh-footer-bottom a {
      text-decoration: none;
      color: #cbd5e1 !important;
      transition: color 0.15s;
    }
    .bh-footer-bottom a:hover { color: #ffffff !important; }

    /* High-Contrast Guarantees on Dark/Navy Cards & Dark Mode */
    .bh-lead-overlay,
    .bh-lead-overlay .bh-lead-title,
    .bh-lead-overlay .bh-lead-cat {
      color: #ffffff !important;
    }
    .bh-lead-overlay .bh-lead-sum,
    .bh-lead-overlay .bh-lead-foot,
    .bh-lead-overlay .bh-lead-foot span {
      color: #e2e8f0 !important;
    }

    .bh-host-promo-box h4,
    .bh-stay-widget h5 {
      color: #ffffff !important;
    }
    .bh-host-promo-box p,
    .bh-stay-widget p {
      color: #e2e8f0 !important;
    }
    .bh-host-cta-btn,
    .bh-host-cta-btn span,
    .bh-host-cta-btn i,
    .bh-action-primary,
    .bh-cta-link,
    .bh-cat-bar button.active {
      color: #ffffff !important;
    }
    .bh-host-cta-ghost {
      color: #f1f5f9 !important;
    }
    .bh-host-cta-ghost:hover {
      background: rgba(255, 255, 255, 0.1);
      color: #ffffff !important;
    }

    .bh-root.bh-dark h1,
    .bh-root.bh-dark h2,
    .bh-root.bh-dark h3,
    .bh-root.bh-dark h4,
    .bh-root.bh-dark h5,
    .bh-root.bh-dark .bh-brand-name,
    .bh-root.bh-dark .bh-stat-tile strong,
    .bh-root.bh-dark .bh-panel-title,
    .bh-root.bh-dark .bh-card-title,
    .bh-root.bh-dark .bh-trend-title,
    .bh-root.bh-dark .bh-pn-title,
    .bh-root.bh-dark .bh-author-strip .fw-bold,
    .bh-root.bh-dark .bh-author-box .fw-bold {
      color: #f8fafc !important;
    }
    .bh-root.bh-dark .bh-hero-sub,
    .bh-root.bh-dark .bh-detail-summary,
    .bh-root.bh-dark .bh-card-sum,
    .bh-root.bh-dark .bh-card-foot,
    .bh-root.bh-dark .bh-trend-meta,
    .bh-root.bh-dark .bh-meta-sub,
    .bh-root.bh-dark .bh-detail-metrics,
    .bh-root.bh-dark .bh-toc-item,
    .bh-root.bh-dark .bh-author-box p {
      color: #cbd5e1 !important;
    }
    .bh-root.bh-dark .bh-toc-item:hover {
      color: #a5b4fc !important;
    }

    @media (max-width: 992px) {
      .bh-masthead-grid { grid-template-columns: 1fr; }
      .bh-lead-card, .bh-lead-img-wrap { min-height: 330px; }
      .bh-lead-title { font-size: 1.35rem; }
    }
  `]
})
export class BlogHubComponent implements OnInit {
  readonly blogService = inject(BlogService);
  readonly themeService = inject(ThemeService);
  readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly fallbackCover = 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1000&q=80';
  readonly quickTopics = ['Đà Nẵng', 'Hà Nội', 'Huế', 'Đà Lạt', 'VIP Club', 'Voucher', 'Calm Luxury', 'Khách sạn'];

  readonly activeSlug = signal<string | null>(null);
  readonly activePost = signal<BlogPost | null>(null);
  readonly posts = signal<BlogPost[]>([]);
  readonly categories = signal<BlogCategorySpec[]>([]);
  readonly selectedCategory = signal('ALL');
  readonly keyword = signal('');
  readonly isLoading = signal(false);
  readonly pageStep = 6;
  readonly visibleTotalLimit = signal(6);
  readonly readProgress = signal(0);
  readonly readerFontOffset = signal(0);

  readonly activeBlocks = computed(() => this.blogService.parseBlocks(this.activePost()?.blocksJson));

  readonly tocItems = computed(() =>
    this.activeBlocks()
      .filter(b => b.type === 'heading' && (b.text || '').trim().length > 0)
      .map(b => ({ id: b.id, text: (b.text || '').trim() }))
  );

  readonly prevNextPosts = computed(() => {
    const cur = this.activePost();
    const list = this.posts();
    if (!cur || list.length <= 1) return { prev: null as BlogPost | null, next: null as BlogPost | null };
    const idx = list.findIndex(p => p.id === cur.id);
    if (idx < 0) return { prev: null, next: list[0] || null };
    return {
      prev: idx > 0 ? list[idx - 1] : null,
      next: idx < list.length - 1 ? list[idx + 1] : null
    };
  });

  readonly totalViewsCount = computed(() =>
    this.posts().reduce((acc, p) => acc + Number(p.viewCount || 0), 0)
  );

  readonly filteredPosts = computed(() => {
    const kw = this.keyword().trim().toLowerCase();
    return this.posts().filter(p => {
      if (!kw) return true;
      const hay = `${p.title} ${p.summary || ''} ${p.tags || ''} ${p.city || ''} ${p.propertyName || ''}`.toLowerCase();
      return hay.includes(kw);
    });
  });

  readonly featuredPost = computed(() => {
    const list = this.filteredPosts();
    return list.find(p => p.isFeatured) || list[0] || null;
  });

  readonly topViewedPosts = computed(() =>
    [...this.posts()]
      .sort((a, b) => Number(b.viewCount || 0) - Number(a.viewCount || 0))
      .slice(0, 4)
  );

  readonly gridPosts = computed(() => {
    const fp = this.featuredPost();
    return this.filteredPosts().filter(p => !fp || p.id !== fp.id);
  });

  readonly visibleGridPosts = computed(() => {
    const hasFeatured = this.featuredPost() ? 1 : 0;
    const gridLimit = Math.max(0, this.visibleTotalLimit() - hasFeatured);
    return this.gridPosts().slice(0, gridLimit);
  });

  readonly visibleDisplayedTotal = computed(() =>
    (this.featuredPost() ? 1 : 0) + this.visibleGridPosts().length
  );

  readonly remainingPostsCount = computed(() =>
    Math.max(0, this.filteredPosts().length - this.visibleDisplayedTotal())
  );

  readonly nextLoadCount = computed(() =>
    Math.min(this.pageStep, this.remainingPostsCount())
  );

  readonly relatedPosts = computed(() => {
    const cur = this.activePost();
    if (!cur) return [];
    return this.posts()
      .filter(p => p.id !== cur.id)
      .sort((a, b) => (a.category === cur.category ? -1 : 1) - (b.category === cur.category ? -1 : 1))
      .slice(0, 3);
  });

  @HostListener('window:scroll')
  onScroll(): void {
    if (!this.activeSlug()) return;
    const docEl = document.documentElement;
    const max = docEl.scrollHeight - docEl.clientHeight;
    if (max <= 0) {
      this.readProgress.set(0);
      return;
    }
    this.readProgress.set(Math.min(100, Math.max(0, Math.round((window.scrollY / max) * 100))));
  }

  ngOnInit(): void {
    this.blogService.getConfig().subscribe({
      next: cfg => this.categories.set(this.blogService.parseCategories(cfg)),
      error: () => this.categories.set(this.blogService.parseCategories(null))
    });

    // Always pre-load public list for "Related Articles" & "Most Read"
    this.blogService.getPublicPosts().subscribe({
      next: list => this.posts.set(list || []),
      error: () => {}
    });

    this.route.queryParamMap.subscribe(qp => {
      const q = qp.get('q') || qp.get('city');
      if (q && q.trim()) {
        this.keyword.set(q.trim());
        this.visibleTotalLimit.set(this.pageStep);
      }
    });

    this.route.paramMap.subscribe(pm => {
      const slug = pm.get('slug');
      this.activeSlug.set(slug);
      this.readProgress.set(0);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (slug) {
        this.loadDetail(slug);
      } else {
        this.activePost.set(null);
        this.loadList();
      }
    });
  }

  selectCategory(code: string): void {
    this.selectedCategory.set(code);
    this.visibleTotalLimit.set(this.pageStep);
    this.loadList();
  }

  loadMorePosts(event: Event): void {
    event.preventDefault();
    this.visibleTotalLimit.update(n => n + this.pageStep);
  }

  collapsePosts(event: Event): void {
    event.preventDefault();
    this.visibleTotalLimit.set(this.pageStep);
  }

  loadList(): void {
    this.isLoading.set(true);
    this.blogService.getPublicPosts({ category: this.selectedCategory() }).subscribe({
      next: list => {
        this.posts.set(list || []);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  loadDetail(slug: string): void {
    this.isLoading.set(true);
    this.blogService.getPublicPostBySlug(slug).subscribe({
      next: p => {
        this.activePost.set(p);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.router.navigate(['/blog']);
      }
    });
  }

  openPost(slug: string): void {
    this.router.navigate(['/blog', slug]);
  }

  getCategoryLabel(code: string): string {
    return this.categories().find(c => c.code === code)?.label || code;
  }

  getTagList(tags?: string): string[] {
    if (!tags) return [];
    return tags.split(',').map(t => t.trim()).filter(Boolean);
  }

  searchByTag(tag: string): void {
    this.keyword.set(tag);
    this.router.navigate(['/blog']);
  }

  copyCurrentLink(): void {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(window.location.href).then(() => {
        this.toast.success('Đã sao chép đường dẫn bài viết!');
      }).catch(() => {});
    }
  }

  adjustFontSize(delta: number): void {
    this.readerFontOffset.update(v => Math.max(-2, Math.min(4, v + delta)));
  }

  scrollToHeading(blockId: string): void {
    const el = document.getElementById('sec-' + blockId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
}
