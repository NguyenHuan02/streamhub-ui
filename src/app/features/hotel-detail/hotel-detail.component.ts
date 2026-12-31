import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { ToastService } from '../../core/services/toast.service';
import { AiConciergeWidgetComponent } from '../../shared/components/ai-concierge-widget/ai-concierge-widget.component';
import { PhotoGalleryModalComponent, GalleryPhotoItem } from '../../shared/components/photo-gallery-modal/photo-gallery-modal.component';
import { environment } from '../../../environments/environment';

export interface ShowcaseRoomType {
  listingId: number;
  propertyId: number;
  propertyName: string;
  propertyType: string;
  city: string;
  roomTypeId: number;
  roomTypeName: string;
  title: string;
  imageUrl?: string;
  galleryImages?: string;
  videoUrl?: string;
  amenities?: string;
  description?: string;
  areaSquareMeter?: number;
  maxOccupants?: number;
  otaPrice: number;
  discountPercent: number;
  finalOnlinePrice: number;
  instantBooking?: boolean;
  cancellationPolicy?: string;
  rating: number;
  reviewsCount: number;
  totalBookingsCount?: number;
  rankBadge?: string;
  isFeaturedBoosted?: boolean;
  boostMode?: string;
  totalRoomsCount: number;
  availableRoomsCount: number;
  isAvailableForDates: boolean;
  meetsGuestCapacity: boolean;
  organicScore?: number;
}

export interface ShowcaseReview {
  id: number;
  userName: string;
  roomTypeName?: string;
  rating: number;
  comment: string;
  hostReply?: string;
  repliedBy?: string;
  repliedAt?: string;
  createdAt: string;
}

export interface PropertyShowcaseResponse {
  property: {
    id: number;
    name: string;
    propertyType: string;
    city: string;
    address: string;
    phone?: string;
    description?: string;
    totalRooms?: number;
  };
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  guests: number;
  summary: {
    totalOnlineRoomTypes: number;
    availableRoomTypesCount: number;
    totalAvailableRooms: number;
    minPrice: number;
    maxPrice: number;
    averageRating: number;
    totalReviews: number;
    verifiedReviewsCount: number;
    totalBookings: number;
    topAmenities: string[];
    heroImages: string[];
  };
  roomTypes: ShowcaseRoomType[];
  reviewsData: {
    reviews: ShowcaseReview[];
    totalCount: number;
    averageRating: number;
    ratingBreakdown: Record<string, number>;
  };
}

@Component({
  selector: 'app-hotel-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AiConciergeWidgetComponent, PhotoGalleryModalComponent],
  providers: [DatePipe, DecimalPipe],
  styles: [`
    :host { display: block; }

    .hd-page {
      min-height: 100vh;
      background: #f4f6fb;
      color: #0f172a;
      font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
    }

    /* ===== FLOATING GLASS NAVBAR ===== */
    .hd-nav {
      position: sticky;
      top: 0;
      z-index: 200;
      background: rgba(11, 16, 32, 0.82);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .hd-brand-mark {
      width: 36px;
      height: 36px;
      border-radius: 11px;
      background: linear-gradient(135deg, #6366f1 0%, #0ea5e9 100%);
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 6px 18px rgba(99, 102, 241, 0.35);
    }
    .hd-nav-crumb {
      color: rgba(226, 232, 240, 0.72);
      font-size: 0.82rem;
    }
    .hd-nav-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 14px;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 700;
      color: #e2e8f0;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.14);
      text-decoration: none;
      transition: all 0.2s ease;
    }
    .hd-nav-pill:hover {
      background: rgba(255, 255, 255, 0.16);
      color: #ffffff;
    }
    .hd-nav-cta {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 16px;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 700;
      color: #ffffff;
      background: linear-gradient(135deg, #6366f1, #3b82f6);
      text-decoration: none;
      box-shadow: 0 4px 14px rgba(99, 102, 241, 0.35);
    }

    /* ===== IMMERSIVE LUXURY HERO BAND ===== */
    .hd-hero-band {
      position: relative;
      background: #0b1020;
      color: #ffffff;
      padding: 36px 0 88px;
      overflow: hidden;
    }
    .hd-hero-bg {
      position: absolute;
      inset: -20px;
      background-size: cover;
      background-position: center;
      filter: blur(26px) saturate(1.25);
      opacity: 0.32;
      transform: scale(1.08);
    }
    .hd-hero-veil {
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at 20% 20%, rgba(99, 102, 241, 0.32), transparent 55%),
                  linear-gradient(180deg, rgba(11, 16, 32, 0.72) 0%, rgba(11, 16, 32, 0.96) 100%);
    }
    .hd-hero-inner {
      position: relative;
      z-index: 2;
    }
    .hd-badge-glass {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 13px;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 700;
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.18);
      backdrop-filter: blur(8px);
      color: #f8fafc;
    }
    .hd-badge-rating {
      background: linear-gradient(135deg, rgba(245, 158, 11, 0.25), rgba(234, 88, 12, 0.22));
      border-color: rgba(251, 191, 36, 0.45);
      color: #fde68a;
    }
    .hd-badge-verified {
      background: rgba(16, 185, 129, 0.18);
      border-color: rgba(52, 211, 153, 0.4);
      color: #6ee7b7;
    }
    .hd-title {
      font-size: clamp(1.7rem, 3.2vw, 2.55rem);
      font-weight: 900;
      letter-spacing: -0.025em;
      line-height: 1.15;
      color: #ffffff;
    }

    /* Bento Photo Mosaic */
    .hd-bento {
      display: grid;
      grid-template-columns: 2.15fr 1fr 1fr;
      grid-template-rows: 190px 190px;
      gap: 10px;
      border-radius: 24px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.14);
      box-shadow: 0 28px 64px -18px rgba(0, 0, 0, 0.6);
    }
    .hd-bento-main {
      grid-row: span 2;
      position: relative;
      cursor: pointer;
      overflow: hidden;
      background: #1e293b;
    }
    .hd-bento-tile {
      position: relative;
      cursor: pointer;
      overflow: hidden;
      background: #1e293b;
    }
    .hd-bento-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .hd-bento-main:hover .hd-bento-img,
    .hd-bento-tile:hover .hd-bento-img {
      transform: scale(1.06);
    }
    .hd-bento-overlay-btn {
      position: absolute;
      bottom: 14px;
      right: 14px;
      background: rgba(15, 23, 42, 0.78);
      backdrop-filter: blur(10px);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.24);
      border-radius: 999px;
      padding: 7px 15px;
      font-size: 0.78rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .hd-bento-overlay-btn:hover {
      background: #4f46e5;
      border-color: #6366f1;
    }
    @media (max-width: 767px) {
      .hd-bento {
        grid-template-columns: 1fr 1fr;
        grid-template-rows: 220px 115px;
      }
      .hd-bento-main {
        grid-column: span 2;
        grid-row: span 1;
      }
    }

    /* ===== FLOATING OVERLAPPING DATE DOCK ===== */
    .hd-dock-wrap {
      margin-top: -54px;
      position: relative;
      z-index: 20;
    }
    .hd-dock-card {
      background: #ffffff;
      border-radius: 24px;
      padding: 14px 18px;
      box-shadow: 0 22px 50px -15px rgba(15, 23, 42, 0.18), 0 0 0 1px rgba(15, 23, 42, 0.05);
    }
    .hd-dock-field {
      background: #f8fafc;
      border: 1.5px solid #e2e8f0;
      border-radius: 14px;
      padding: 8px 14px;
      transition: all 0.18s ease;
    }
    .hd-dock-field:focus-within {
      background: #ffffff;
      border-color: #6366f1;
      box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.14);
    }
    .hd-dock-label {
      font-size: 0.68rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #64748b;
      margin-bottom: 2px;
    }
    .hd-dock-input {
      border: none;
      background: transparent;
      outline: none;
      width: 100%;
      font-size: 0.9rem;
      font-weight: 700;
      color: #0f172a;
      padding: 0;
    }
    .hd-dock-btn {
      width: 100%;
      height: 100%;
      min-height: 56px;
      border: none;
      border-radius: 15px;
      background: linear-gradient(135deg, #4f46e5 0%, #2563eb 100%);
      color: #ffffff;
      font-weight: 800;
      font-size: 0.9rem;
      box-shadow: 0 10px 24px rgba(79, 70, 229, 0.32);
      transition: all 0.2s ease;
    }
    .hd-dock-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 14px 28px rgba(79, 70, 229, 0.42);
    }

    /* ===== OVERVIEW & AMENITIES PANEL ===== */
    .hd-surface {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 22px;
      padding: 24px;
      box-shadow: 0 8px 26px -14px rgba(15, 23, 42, 0.08);
    }
    .hd-amenity-tile {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      border-radius: 12px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      color: #1e293b;
      font-size: 0.8rem;
      font-weight: 600;
    }
    .hd-amenity-tile i {
      color: #4f46e5;
    }
    .hd-summary-box {
      background: linear-gradient(155deg, #f8fafc 0%, #eef2ff 100%);
      border: 1.5px solid #c7d2fe;
      border-radius: 20px;
      padding: 20px;
    }

    /* ===== MODERN ROOM SELECTION CARDS ===== */
    .hd-seg-wrap {
      display: inline-flex;
      background: #e2e8f0;
      padding: 4px;
      border-radius: 999px;
      gap: 4px;
    }
    .hd-seg-btn {
      border: none;
      background: transparent;
      color: #475569;
      padding: 6px 15px;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.18s ease;
    }
    .hd-seg-btn.active {
      background: #ffffff;
      color: #4f46e5;
      box-shadow: 0 3px 10px rgba(15, 23, 42, 0.1);
    }
    .hd-sort-pill {
      border: 1.5px solid #cbd5e1;
      background: #ffffff;
      border-radius: 999px;
      padding: 7px 14px;
      font-size: 0.8rem;
      font-weight: 700;
      color: #1e293b;
      outline: none;
    }

    .hd-room-card {
      background: #ffffff;
      border: 1.5px solid #e2e8f0;
      border-radius: 22px;
      overflow: hidden;
      transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      box-shadow: 0 6px 20px -12px rgba(15, 23, 42, 0.08);
    }
    .hd-room-card:hover {
      border-color: #818cf8;
      transform: translateY(-3px);
      box-shadow: 0 20px 42px -16px rgba(79, 70, 229, 0.22);
    }
    .hd-room-card.sold-out {
      opacity: 0.72;
      filter: grayscale(0.2);
    }
    .hd-room-media {
      position: relative;
      min-height: 235px;
      height: 100%;
      background: #0f172a;
      overflow: hidden;
    }
    .hd-room-media img,
    .hd-room-media video {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.45s ease;
    }
    .hd-room-card:hover .hd-room-media img {
      transform: scale(1.05);
    }
    .hd-disc-ribbon {
      position: absolute;
      top: 12px;
      left: 12px;
      background: linear-gradient(135deg, #ef4444, #f97316);
      color: #ffffff;
      font-size: 0.74rem;
      font-weight: 800;
      padding: 5px 11px;
      border-radius: 999px;
      box-shadow: 0 6px 14px rgba(239, 68, 68, 0.35);
    }
    .hd-fav-glass {
      position: absolute;
      top: 12px;
      right: 12px;
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.35);
      background: rgba(15, 23, 42, 0.45);
      backdrop-filter: blur(8px);
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .hd-fav-glass.active,
    .hd-fav-glass:hover {
      background: #ef4444;
      border-color: #ef4444;
      transform: scale(1.08);
    }
    .hd-spec-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 11px;
      border-radius: 10px;
      background: #f1f5f9;
      color: #1e293b;
      font-size: 0.78rem;
      font-weight: 700;
    }
    .hd-mini-amenity {
      font-size: 0.73rem;
      font-weight: 600;
      color: #475569;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 999px;
      padding: 3px 10px;
    }
    .hd-price-pane {
      background: linear-gradient(180deg, #fafbff 0%, #f1f5ff 100%);
      border-left: 1px solid #e2e8f0;
    }
    @media (max-width: 991px) {
      .hd-price-pane {
        border-left: none;
        border-top: 1px solid #e2e8f0;
      }
    }
    .hd-price-main {
      font-size: 1.75rem;
      font-weight: 900;
      letter-spacing: -0.02em;
      background: linear-gradient(135deg, #312e81 0%, #4f46e5 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .hd-cta-book {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      padding: 11px 18px;
      border-radius: 14px;
      font-weight: 800;
      font-size: 0.86rem;
      text-decoration: none;
      color: #ffffff;
      background: linear-gradient(135deg, #4f46e5 0%, #2563eb 100%);
      box-shadow: 0 8px 20px rgba(79, 70, 229, 0.28);
      transition: all 0.2s ease;
    }
    .hd-cta-book:hover {
      color: #ffffff;
      transform: translateY(-1px);
      box-shadow: 0 12px 26px rgba(79, 70, 229, 0.4);
    }
    .hd-cta-book.muted {
      background: #e2e8f0;
      color: #475569;
      box-shadow: none;
    }

    /* ===== REVIEWS SECTION ===== */
    .hd-score-hero {
      background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%);
      color: #ffffff;
      border-radius: 18px;
      padding: 20px;
    }
    .hd-bar-track {
      height: 7px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.16);
      overflow: hidden;
      flex: 1;
    }
    .hd-bar-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #fbbf24, #f59e0b);
    }
    .hd-rev-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 18px;
      padding: 18px;
      height: 100%;
    }
    .hd-rev-avatar {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      background: linear-gradient(135deg, #4f46e5, #0ea5e9);
      color: #ffffff;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    /* ===== LIGHTBOX ===== */
    .hd-lightbox {
      position: fixed;
      inset: 0;
      z-index: 9999;
      background: rgba(8, 12, 24, 0.92);
      backdrop-filter: blur(14px);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .hd-lb-nav {
      position: fixed;
      top: 50%;
      transform: translateY(-50%);
      width: 46px;
      height: 46px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.25);
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff;
      font-size: 1.1rem;
      cursor: pointer;
    }
    .hd-lb-nav:hover { background: #4f46e5; border-color: #6366f1; }
  `],
  template: `
    <div class="hd-page pb-5">

      <!-- STICKY GLASS NAVBAR -->
      <header class="hd-nav py-2.5">
        <div class="container d-flex align-items-center justify-content-between gap-3">
          <div class="d-flex align-items-center gap-3">
            <a routerLink="/" class="d-flex align-items-center gap-2 text-decoration-none text-white">
              <div class="hd-brand-mark"><i class="fas fa-hotel"></i></div>
              <span class="fw-extrabold fs-5">SmartStay</span>
            </a>
            <div class="d-none d-md-flex align-items-center gap-2 hd-nav-crumb">
              <i class="fas fa-chevron-right" style="font-size: 0.62rem;"></i>
              <a routerLink="/search" class="text-decoration-none text-white-50">Khám phá</a>
              <i class="fas fa-chevron-right" style="font-size: 0.62rem;"></i>
              <span class="text-white fw-semibold text-truncate" style="max-width: 280px;">
                {{ showcase()?.property?.name || 'Đang tải...' }}
              </span>
            </div>
          </div>

          <div class="d-flex align-items-center gap-2">
            <a routerLink="/search" class="hd-nav-pill">
              <i class="fas fa-search"></i><span class="d-none d-sm-inline">Tìm chỗ nghỉ khác</span>
            </a>
            <a *ngIf="!authService.isLoggedIn()" routerLink="/auth/login" [queryParams]="{ returnUrl: router.url }" class="hd-nav-cta">
              Đăng nhập
            </a>
            <a *ngIf="authService.isLoggedIn()" routerLink="/profile" class="hd-nav-pill">
              <i class="fas fa-user-circle text-info"></i>{{ authService.currentUserSignal()?.username }}
            </a>
          </div>
        </div>
      </header>

      <!-- LOADING -->
      <div *ngIf="isLoading()" class="container py-5 text-center">
        <div class="spinner-border text-primary mb-3"></div>
        <div class="text-secondary fw-semibold">Đang tải không gian khách sạn &amp; bảng giá các hạng phòng...</div>
      </div>

      <!-- ERROR -->
      <div *ngIf="!isLoading() && errorMessage()" class="container py-5 text-center">
        <div class="hd-surface mx-auto py-5" style="max-width: 520px;">
          <i class="fas fa-hotel fa-3x text-muted mb-3"></i>
          <h4 class="fw-bold mb-2">Không tìm thấy cơ sở lưu trú</h4>
          <p class="text-secondary small mb-4">{{ errorMessage() }}</p>
          <a routerLink="/" class="btn btn-primary rounded-pill px-4 fw-bold">Quay về trang chủ</a>
        </div>
      </div>

      <ng-container *ngIf="!isLoading() && showcase() as sc">

        <!-- 1. IMMERSIVE LUXURY HERO BAND -->
        <section class="hd-hero-band">
          <div class="hd-hero-bg" [style.backgroundImage]="'url(' + galleryImages()[0] + ')'"></div>
          <div class="hd-hero-veil"></div>

          <div class="container hd-hero-inner">
            <div class="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
              <div>
                <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
                  <span class="hd-badge-glass">
                    <i class="fas" [ngClass]="getPropertyTypeIcon(sc.property.propertyType)"></i>
                    {{ getPropertyTypeLabel(sc.property.propertyType) }}
                  </span>
                  <span class="hd-badge-glass hd-badge-rating">
                    <i class="fas fa-star"></i>
                    {{ sc.summary.averageRating || 4.8 }} / 5.0 · {{ sc.summary.totalReviews }} đánh giá
                  </span>
                  <span class="hd-badge-glass hd-badge-verified">
                    <i class="fas fa-circle-check"></i>Đối tác xác thực SmartStay
                  </span>
                </div>
                <h1 class="hd-title mb-2">{{ sc.property.name }}</h1>
                <div class="d-flex flex-wrap align-items-center gap-3 small text-white-50">
                  <span class="text-white">
                    <i class="fas fa-location-dot text-danger me-1"></i>
                    {{ sc.property.address }}<span *ngIf="sc.property.city">, {{ sc.property.city }}</span>
                  </span>
                  <span *ngIf="sc.property.phone">
                    <i class="fas fa-phone text-info me-1"></i>{{ sc.property.phone }}
                  </span>
                </div>
              </div>

              <div class="d-flex align-items-center gap-3">
                <div class="text-md-end">
                  <div class="small text-white-50">Giá khởi điểm mỗi đêm</div>
                  <div class="fs-2 fw-black text-white lh-1">
                    {{ sc.summary.minPrice | number }}đ
                  </div>
                </div>
                <button type="button" class="btn btn-light rounded-pill px-4 py-2 fw-extrabold text-primary shadow" (click)="scrollToRooms()">
                  Chọn hạng phòng <i class="fas fa-arrow-down ms-1"></i>
                </button>
              </div>
            </div>

            <!-- BENTO PHOTO MOSAIC -->
            <div class="hd-bento" *ngIf="galleryImages().length > 0">
              <div class="hd-bento-main" (click)="openLightbox(0)">
                <img [src]="galleryImages()[0]" class="hd-bento-img" [alt]="sc.property.name">
              </div>
              <div *ngFor="let img of galleryImages().slice(1, 5); let idx = index"
                   class="hd-bento-tile"
                   (click)="openLightbox(idx + 1)">
                <img [src]="img" class="hd-bento-img" [alt]="sc.property.name" loading="lazy">
                <button *ngIf="idx === galleryImages().slice(1, 5).length - 1"
                        type="button"
                        class="hd-bento-overlay-btn"
                        (click)="$event.stopPropagation(); openLightbox(0, 'GRID')">
                  <i class="fas fa-grip me-1"></i>Xem tất cả {{ galleryImages().length }} ảnh
                </button>
              </div>
            </div>
          </div>
        </section>

        <!-- 2. FLOATING GLASS AVAILABILITY DOCK -->
        <div class="container hd-dock-wrap mb-4" id="hotel-rooms-section">
          <div class="hd-dock-card">
            <div class="row g-2 align-items-stretch">
              <div class="col-12 col-md-3">
                <div class="hd-dock-field h-100">
                  <div class="hd-dock-label"><i class="fas fa-calendar-check text-primary me-1"></i>Nhận phòng</div>
                  <input type="date" class="hd-dock-input" [min]="todayStr" [ngModel]="checkInDate()" (ngModelChange)="onCheckInChange($event)">
                </div>
              </div>
              <div class="col-12 col-md-3">
                <div class="hd-dock-field h-100">
                  <div class="hd-dock-label"><i class="fas fa-calendar-xmark text-warning me-1"></i>Trả phòng</div>
                  <input type="date" class="hd-dock-input" [min]="checkInDate() || tomorrowStr" [ngModel]="checkOutDate()" (ngModelChange)="onCheckOutChange($event)">
                </div>
              </div>
              <div class="col-6 col-md-3">
                <div class="hd-dock-field h-100">
                  <div class="hd-dock-label"><i class="fas fa-users text-success me-1"></i>Số lượng khách</div>
                  <select class="hd-dock-input" [ngModel]="guestsCount()" (ngModelChange)="onGuestsChange($event)">
                    <option [value]="1">1 khách</option>
                    <option [value]="2">2 khách</option>
                    <option [value]="3">3 khách</option>
                    <option [value]="4">4 khách</option>
                    <option [value]="6">6+ khách</option>
                  </select>
                </div>
              </div>
              <div class="col-6 col-md-3">
                <button type="button" class="hd-dock-btn" (click)="loadShowcase()">
                  <i class="fas fa-arrows-rotate me-2" [class.fa-spin]="isRefreshing()"></i>
                  Kiểm tra phòng ({{ sc.nights }} đêm)
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="container">

          <!-- 3. OVERVIEW & AMENITIES SPLIT -->
          <div class="row g-4 mb-5">
            <div class="col-12 col-lg-8">
              <div class="hd-surface h-100">
                <div class="small fw-extrabold text-uppercase text-primary mb-1">Tổng quan cơ sở lưu trú</div>
                <h4 class="fw-extrabold mb-2">Trải nghiệm lưu trú tại {{ sc.property.name }}</h4>
                <p class="text-secondary small mb-4" style="line-height: 1.7;">
                  {{ sc.property.description || (sc.property.name + ' mang đến không gian nghỉ dưỡng tiện nghi, sạch đẹp cùng đa dạng hạng phòng phù hợp cho cặp đôi, gia đình và khách công tác tại ' + (sc.property.city || 'Việt Nam') + '.') }}
                </p>

                <div *ngIf="sc.summary.topAmenities.length > 0">
                  <div class="small fw-bold text-dark mb-2">Tiện ích nổi bật có sẵn tại cơ sở:</div>
                  <div class="d-flex flex-wrap gap-2">
                    <span *ngFor="let am of sc.summary.topAmenities" class="hd-amenity-tile">
                      <i class="fas" [ngClass]="getAmenityIcon(am)"></i>{{ am }}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div class="col-12 col-lg-4">
              <div class="hd-summary-box h-100 d-flex flex-column justify-content-between">
                <div>
                  <div class="small fw-extrabold text-uppercase text-primary mb-2">Thông số mở bán hiện tại</div>
                  <div class="d-flex align-items-baseline justify-content-between py-2 border-bottom border-primary border-opacity-10">
                    <span class="small text-secondary">Hạng phòng đang mở bán</span>
                    <span class="fw-extrabold text-dark">{{ sc.summary.totalOnlineRoomTypes }} hạng phòng</span>
                  </div>
                  <div class="d-flex align-items-baseline justify-content-between py-2 border-bottom border-primary border-opacity-10">
                    <span class="small text-secondary">Còn trống lịch bạn chọn</span>
                    <span class="fw-extrabold text-success">{{ sc.summary.availableRoomTypesCount }} hạng · {{ sc.summary.totalAvailableRooms }} phòng</span>
                  </div>
                  <div class="d-flex align-items-baseline justify-content-between py-2 border-bottom border-primary border-opacity-10">
                    <span class="small text-secondary">Khoảng giá mỗi đêm</span>
                    <span class="fw-extrabold text-primary">{{ sc.summary.minPrice | number }}đ – {{ sc.summary.maxPrice | number }}đ</span>
                  </div>
                  <div class="d-flex align-items-baseline justify-content-between py-2">
                    <span class="small text-secondary">Lượt khách đã đặt</span>
                    <span class="fw-extrabold text-dark">{{ sc.summary.totalBookings | number }} lượt đặt</span>
                  </div>
                </div>

                <div class="mt-3 p-2.5 rounded-3 bg-white border small text-secondary">
                  <i class="fas fa-shield-halved text-success me-1"></i>
                  Cam kết giá gốc trực tiếp từ chủ cơ sở — xác nhận phòng tức thì, không phí ẩn.
                </div>
              </div>
            </div>
          </div>

          <!-- 4. ALL OWNER'S ROOM TYPES COMPARISON & BOOKING -->
          <div class="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-3">
            <div>
              <div class="small fw-extrabold text-uppercase text-primary mb-1">
                <i class="fas fa-layer-group me-1"></i>Bảng chọn hạng phòng &amp; giá
              </div>
              <h2 class="fw-black mb-1" style="letter-spacing: -0.02em;">
                Tất Cả Hạng Phòng Đang Đăng Bán ({{ filteredRoomTypes().length }})
              </h2>
              <div class="text-secondary small">
                Hiển thị giá &amp; phòng trống thực tế cho lịch
                <strong class="text-dark">{{ sc.checkInDate | date:'dd/MM/yyyy' }} → {{ sc.checkOutDate | date:'dd/MM/yyyy' }}</strong>
                ({{ sc.nights }} đêm · {{ sc.guests }} khách)
              </div>
            </div>

            <div class="d-flex flex-wrap align-items-center gap-2">
              <div class="hd-seg-wrap">
                <button type="button" class="hd-seg-btn" [class.active]="roomFilter() === 'ALL'" (click)="roomFilter.set('ALL')">
                  Tất cả ({{ sc.roomTypes.length }})
                </button>
                <button type="button" class="hd-seg-btn" [class.active]="roomFilter() === 'AVAILABLE'" (click)="roomFilter.set('AVAILABLE')">
                  Còn trống ({{ sc.summary.availableRoomTypesCount }})
                </button>
                <button type="button" class="hd-seg-btn" [class.active]="roomFilter() === 'DEAL'" (click)="roomFilter.set('DEAL')">
                  Ưu đãi
                </button>
              </div>
              <select class="hd-sort-pill" [ngModel]="roomSort()" (ngModelChange)="roomSort.set($event)">
                <option value="PRICE_ASC">Giá: Thấp → Cao</option>
                <option value="PRICE_DESC">Giá: Cao → Thấp</option>
                <option value="RATING_DESC">Đánh giá cao nhất</option>
                <option value="AREA_DESC">Diện tích lớn nhất</option>
              </select>
            </div>
          </div>

          <div *ngIf="filteredRoomTypes().length === 0" class="hd-surface text-center py-5 mb-5">
            <i class="fas fa-bed fa-2x text-muted mb-2"></i>
            <div class="fw-bold">Không có hạng phòng nào khớp bộ lọc hiện tại</div>
            <button type="button" class="btn btn-primary btn-sm rounded-pill mt-3 px-4 fw-bold" (click)="roomFilter.set('ALL')">
              Xem tất cả hạng phòng
            </button>
          </div>

          <div class="d-flex flex-column gap-4 mb-5">
            <div *ngFor="let rt of filteredRoomTypes()" class="hd-room-card" [class.sold-out]="!rt.isAvailableForDates">
              <div class="row g-0">
                <!-- Media -->
                <div class="col-12 col-md-4 col-lg-3">
                  <div class="hd-room-media">
                    <ng-container *ngIf="rt.videoUrl">
                      <video [src]="rt.videoUrl" [poster]="getRoomCover(rt)" muted playsinline loop
                             onmouseover="this.play()" onmouseout="this.pause()"></video>
                      <span class="position-absolute bottom-0 start-0 m-2.5 badge bg-dark bg-opacity-75 rounded-pill px-2.5 py-1">
                        <i class="fas fa-play-circle text-warning me-1"></i>Video 360°
                      </span>
                    </ng-container>
                    <ng-container *ngIf="!rt.videoUrl">
                      <img [src]="getRoomCover(rt)" [alt]="rt.roomTypeName" loading="lazy">
                    </ng-container>

                    <span *ngIf="rt.discountPercent > 0" class="hd-disc-ribbon">
                      <i class="fas fa-bolt me-1"></i>GIẢM {{ rt.discountPercent }}%
                    </span>
                    <button type="button"
                            class="hd-fav-glass"
                            [class.active]="wishlistService.isWishlisted(rt.listingId)"
                            (click)="toggleWishlist(rt.listingId)"
                            title="Lưu hạng phòng yêu thích">
                      <i class="fas fa-heart"></i>
                    </button>
                  </div>
                </div>

                <!-- Details -->
                <div class="col-12 col-md-8 col-lg-6 p-4 d-flex flex-column">
                  <div class="d-flex align-items-center gap-2 flex-wrap mb-2">
                    <span *ngIf="rt.isAvailableForDates" class="badge rounded-pill px-2.5 py-1 fw-bold"
                          [ngClass]="rt.availableRoomsCount <= 2 ? 'bg-danger bg-opacity-10 text-danger border border-danger border-opacity-25' : 'bg-success bg-opacity-10 text-success border border-success border-opacity-25'">
                      <i class="fas me-1" [ngClass]="rt.availableRoomsCount <= 2 ? 'fa-fire' : 'fa-circle-check'"></i>
                      {{ rt.availableRoomsCount <= 2 ? ('Chỉ còn ' + rt.availableRoomsCount + ' phòng trống!') : ('Còn ' + rt.availableRoomsCount + ' phòng trống') }}
                    </span>
                    <span *ngIf="!rt.isAvailableForDates" class="badge bg-secondary rounded-pill px-2.5 py-1">
                      <i class="fas fa-calendar-xmark me-1"></i>Hết phòng ngày chọn
                    </span>
                    <span *ngIf="rt.instantBooking" class="badge bg-primary bg-opacity-10 text-primary rounded-pill px-2.5 py-1 fw-semibold">
                      <i class="fas fa-bolt me-1"></i>Xác nhận tức thì
                    </span>
                    <span *ngIf="rt.cancellationPolicy === 'FREE_24H' || rt.cancellationPolicy === 'FLEXIBLE'"
                          class="badge bg-info bg-opacity-10 text-info rounded-pill px-2.5 py-1 fw-semibold">
                      <i class="fas fa-rotate-left me-1"></i>Hủy linh hoạt
                    </span>
                    <span class="ms-auto fw-bold small text-warning">
                      <i class="fas fa-star me-1"></i>{{ rt.rating || 4.8 }}
                      <span class="text-secondary fw-normal" *ngIf="rt.reviewsCount">({{ rt.reviewsCount }})</span>
                    </span>
                  </div>

                  <h4 class="fw-extrabold text-dark mb-1">{{ rt.roomTypeName }}</h4>
                  <p *ngIf="rt.description" class="text-secondary small mb-3" style="line-height: 1.55;">
                    {{ rt.description }}
                  </p>

                  <div class="d-flex flex-wrap gap-2 mb-3">
                    <span class="hd-spec-chip"><i class="fas fa-vector-square text-primary"></i>{{ rt.areaSquareMeter || 30 }} m²</span>
                    <span class="hd-spec-chip">
                      <i class="fas fa-users text-success"></i>Tối đa {{ rt.maxOccupants || 2 }} khách
                      <span *ngIf="!rt.meetsGuestCapacity" class="text-danger">(nhỏ hơn {{ sc.guests }} khách)</span>
                    </span>
                    <span *ngIf="rt.totalBookingsCount" class="hd-spec-chip">
                      <i class="fas fa-bag-shopping text-warning"></i>{{ rt.totalBookingsCount }} lượt đặt
                    </span>
                  </div>

                  <div class="d-flex flex-wrap gap-1.5 mt-auto">
                    <span *ngFor="let am of getAmenities(rt.amenities).slice(0, 6)" class="hd-mini-amenity">{{ am }}</span>
                  </div>
                </div>

                <!-- Pricing & CTA -->
                <div class="col-12 col-lg-3 p-4 hd-price-pane d-flex flex-column justify-content-between">
                  <div class="text-lg-end">
                    <div class="small text-secondary fw-semibold">Giá mỗi đêm</div>
                    <div *ngIf="rt.discountPercent > 0 && rt.otaPrice > rt.finalOnlinePrice"
                         class="text-muted text-decoration-line-through small">
                      {{ rt.otaPrice | number }}đ
                    </div>
                    <div class="hd-price-main lh-1 my-1">
                      {{ rt.finalOnlinePrice | number }}đ
                    </div>
                    <div class="small text-secondary">
                      Tổng {{ sc.nights }} đêm:
                      <strong class="text-dark">{{ (rt.finalOnlinePrice * sc.nights) | number }}đ</strong>
                    </div>
                  </div>

                  <div class="mt-3">
                    <a [routerLink]="['/listings', rt.listingId]"
                       [queryParams]="{ checkIn: sc.checkInDate, checkOut: sc.checkOutDate, guests: sc.guests, roomTypeId: rt.roomTypeId, propertyId: rt.propertyId }"
                       class="hd-cta-book"
                       [class.muted]="!rt.isAvailableForDates">
                      <span>{{ rt.isAvailableForDates ? 'Chọn Phòng & Đặt' : 'Xem & Đổi Ngày' }}</span>
                      <i class="fas fa-arrow-right"></i>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 5. VERIFIED GUEST REVIEWS WITH BREAKDOWN BARS -->
          <div class="hd-surface">
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4 pb-3 border-bottom">
              <div>
                <div class="small fw-extrabold text-uppercase text-primary mb-1">Đánh giá thực tế</div>
                <h3 class="fw-black mb-0">Trải Nghiệm Khách Đã Lưu Trú</h3>
              </div>
              <select *ngIf="reviewRoomTypes().length > 0"
                      class="hd-sort-pill"
                      [ngModel]="selectedReviewRoomType()" (ngModelChange)="selectedReviewRoomType.set($event)">
                <option value="ALL">Tất cả hạng phòng ({{ sc.reviewsData.totalCount }})</option>
                <option *ngFor="let rtName of reviewRoomTypes()" [value]="rtName">{{ rtName }}</option>
              </select>
            </div>

            <div class="row g-4">
              <!-- Score Summary Column -->
              <div class="col-12 col-lg-4">
                <div class="hd-score-hero h-100">
                  <div class="d-flex align-items-baseline gap-2 mb-1">
                    <span class="display-4 fw-black text-warning">{{ sc.summary.averageRating || 4.8 }}</span>
                    <span class="text-white-50 fw-semibold">/ 5.0</span>
                  </div>
                  <div class="small text-white-50 mb-4">
                    Dựa trên {{ sc.summary.totalReviews }} đánh giá xác thực của khách lưu trú
                  </div>
                  <div class="d-flex flex-column gap-2">
                    <div *ngFor="let star of [5, 4, 3, 2, 1]" class="d-flex align-items-center gap-2 small">
                      <span style="width: 34px;" class="fw-bold">{{ star }} ★</span>
                      <div class="hd-bar-track">
                        <div class="hd-bar-fill" [style.width.%]="getStarPercent(star)"></div>
                      </div>
                      <span style="width: 24px;" class="text-end text-white-50">{{ getStarCount(star) }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Reviews List Column -->
              <div class="col-12 col-lg-8">
                <div *ngIf="filteredReviews().length === 0" class="text-center py-5 text-secondary small">
                  <i class="fas fa-comments fs-2 opacity-50 d-block mb-2"></i>
                  Chưa có đánh giá công khai nào cho hạng phòng này.
                </div>

                <div class="row g-3" *ngIf="filteredReviews().length > 0">
                  <div class="col-12 col-md-6" *ngFor="let rev of filteredReviews()">
                    <div class="hd-rev-card d-flex flex-column">
                      <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                        <div class="d-flex align-items-center gap-2.5">
                          <div class="hd-rev-avatar">{{ getInitials(rev.userName) }}</div>
                          <div>
                            <div class="fw-bold text-dark small">{{ rev.userName }}</div>
                            <div class="text-secondary" style="font-size: 0.72rem;">{{ rev.createdAt | date:'dd/MM/yyyy' }}</div>
                          </div>
                        </div>
                        <span class="badge bg-warning text-dark rounded-pill fw-bold px-2.5">
                          <i class="fas fa-star me-1"></i>{{ rev.rating }}.0
                        </span>
                      </div>

                      <div *ngIf="rev.roomTypeName" class="mb-2">
                        <span class="badge bg-primary bg-opacity-10 text-primary rounded-pill px-2.5 py-1 fw-semibold" style="font-size: 0.72rem;">
                          <i class="fas fa-bed me-1"></i>Hạng phòng: {{ rev.roomTypeName }}
                        </span>
                      </div>

                      <p class="small text-dark mb-2 flex-grow-1" style="line-height: 1.6;">"{{ rev.comment }}"</p>

                      <div *ngIf="rev.hostReply" class="p-2.5 rounded-3 small mt-auto" style="background: #eef2ff; border-left: 3px solid #4f46e5;">
                        <strong class="text-primary">Phản hồi từ cơ sở:</strong> {{ rev.hostReply }}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </ng-container>

      <!-- LUXURY DUAL-MODE PHOTO GALLERY (GRID + CINEMA VIEWER) -->
      <app-photo-gallery-modal
        [open]="lightboxIndex() !== null"
        [photos]="galleryPhotoItems()"
        [title]="showcase()?.property?.name || 'Thư viện ảnh cơ sở'"
        [initialIndex]="lightboxIndex() ?? 0"
        [initialMode]="lightboxMode()"
        (closed)="closeLightbox()">
      </app-photo-gallery-modal>

      <app-ai-concierge-widget></app-ai-concierge-widget>
    </div>
  `
})
export class HotelDetailComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  readonly router = inject(Router);
  readonly authService = inject(AuthService);
  readonly wishlistService = inject(WishlistService);
  private readonly toastService = inject(ToastService);

  private readonly apiBaseUrl = environment.apiUrl + '/stay-manager';

  readonly todayStr = new Date().toISOString().split('T')[0];
  readonly tomorrowStr = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  })();

  propertyId = signal<number | null>(null);
  checkInDate = signal<string>(this.todayStr);
  checkOutDate = signal<string>(this.tomorrowStr);
  guestsCount = signal<number>(2);

  isLoading = signal<boolean>(true);
  isRefreshing = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  showcase = signal<PropertyShowcaseResponse | null>(null);

  roomFilter = signal<'ALL' | 'AVAILABLE' | 'DEAL'>('ALL');
  roomSort = signal<'PRICE_ASC' | 'PRICE_DESC' | 'RATING_DESC' | 'AREA_DESC'>('PRICE_ASC');
  selectedReviewRoomType = signal<string>('ALL');
  lightboxIndex = signal<number | null>(null);

  galleryImages = computed<string[]>(() => {
    const sc = this.showcase();
    if (!sc) return [];
    const imgs = sc.summary?.heroImages || [];
    if (imgs.length > 0) return imgs;
    return ['https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=85'];
  });

  filteredRoomTypes = computed<ShowcaseRoomType[]>(() => {
    const sc = this.showcase();
    if (!sc?.roomTypes) return [];
    let list = [...sc.roomTypes];
    const f = this.roomFilter();
    if (f === 'AVAILABLE') list = list.filter(r => r.isAvailableForDates);
    if (f === 'DEAL') list = list.filter(r => (r.discountPercent || 0) > 0);

    const s = this.roomSort();
    list.sort((a, b) => {
      if (a.isAvailableForDates !== b.isAvailableForDates) return a.isAvailableForDates ? -1 : 1;
      if (s === 'PRICE_DESC') return (b.finalOnlinePrice || 0) - (a.finalOnlinePrice || 0);
      if (s === 'RATING_DESC') return (b.rating || 0) - (a.rating || 0);
      if (s === 'AREA_DESC') return (b.areaSquareMeter || 0) - (a.areaSquareMeter || 0);
      return (a.finalOnlinePrice || 0) - (b.finalOnlinePrice || 0);
    });
    return list;
  });

  reviewRoomTypes = computed<string[]>(() => {
    const reviews = this.showcase()?.reviewsData?.reviews || [];
    const set = new Set<string>();
    reviews.forEach(r => { if (r.roomTypeName) set.add(r.roomTypeName); });
    return Array.from(set).sort();
  });

  filteredReviews = computed<ShowcaseReview[]>(() => {
    const reviews = this.showcase()?.reviewsData?.reviews || [];
    const rt = this.selectedReviewRoomType();
    if (rt === 'ALL') return reviews;
    return reviews.filter(r => r.roomTypeName === rt);
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe(pm => {
      const id = Number(pm.get('id'));
      if (!id || isNaN(id)) {
        this.errorMessage.set('Mã khách sạn không hợp lệ.');
        this.isLoading.set(false);
        return;
      }
      this.propertyId.set(id);
      const qp = this.route.snapshot.queryParamMap;
      const ci = qp.get('checkIn') || this.todayStr;
      let co = qp.get('checkOut') || this.tomorrowStr;
      if (co <= ci) {
        const next = new Date(ci);
        next.setDate(next.getDate() + 1);
        co = next.toISOString().split('T')[0];
      }
      this.checkInDate.set(ci);
      this.checkOutDate.set(co);
      this.guestsCount.set(Number(qp.get('guests')) || 2);
      this.loadShowcase(true);
    });
  }

  loadShowcase(initial = false): void {
    const id = this.propertyId();
    if (!id) return;
    if (initial) this.isLoading.set(true);
    else this.isRefreshing.set(true);
    this.errorMessage.set(null);

    const params = `checkIn=${encodeURIComponent(this.checkInDate())}&checkOut=${encodeURIComponent(this.checkOutDate())}&guests=${this.guestsCount()}`;
    this.http.get<PropertyShowcaseResponse>(`${this.apiBaseUrl}/properties/${id}/showcase?${params}`).subscribe({
      next: data => {
        this.showcase.set(data);
        this.isLoading.set(false);
        this.isRefreshing.set(false);
      },
      error: err => {
        this.errorMessage.set(err?.error?.message || 'Không thể tải thông tin cơ sở lưu trú lúc này.');
        this.isLoading.set(false);
        this.isRefreshing.set(false);
      }
    });
  }

  onCheckInChange(val: string): void {
    this.checkInDate.set(val);
    if (val && this.checkOutDate() <= val) {
      const next = new Date(val);
      next.setDate(next.getDate() + 1);
      this.checkOutDate.set(next.toISOString().split('T')[0]);
    }
    this.syncQueryParams();
    this.loadShowcase();
  }

  onCheckOutChange(val: string): void {
    if (this.checkInDate() && val <= this.checkInDate()) {
      this.toastService.warning('Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm.');
      const next = new Date(this.checkInDate());
      next.setDate(next.getDate() + 1);
      this.checkOutDate.set(next.toISOString().split('T')[0]);
    } else {
      this.checkOutDate.set(val);
    }
    this.syncQueryParams();
    this.loadShowcase();
  }

  onGuestsChange(val: number): void {
    this.guestsCount.set(Number(val) || 1);
    this.syncQueryParams();
    this.loadShowcase();
  }

  private syncQueryParams(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        checkIn: this.checkInDate(),
        checkOut: this.checkOutDate(),
        guests: this.guestsCount()
      },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  lightboxMode = signal<'GRID' | 'VIEWER'>('GRID');

  galleryPhotoItems = computed<GalleryPhotoItem[]>(() => {
    const propName = this.showcase()?.property?.name || 'Không gian lưu trú';
    return this.galleryImages().map((url, idx) => ({
      url,
      name: `${propName} · Ảnh #${idx + 1}`
    }));
  });

  openLightbox(idx: number, mode: 'GRID' | 'VIEWER' = 'VIEWER'): void {
    this.lightboxMode.set(mode);
    this.lightboxIndex.set(idx);
  }

  closeLightbox(): void {
    this.lightboxIndex.set(null);
  }

  stepLightbox(delta: number): void {
    const cur = this.lightboxIndex();
    const total = this.galleryImages().length;
    if (cur === null || total <= 1) return;
    this.lightboxIndex.set((cur + delta + total) % total);
  }

  scrollToRooms(): void {
    document.getElementById('hotel-rooms-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  toggleWishlist(listingId: number): void {
    const added = this.wishlistService.toggle(listingId);
    if (added) this.toastService.success('❤️ Đã lưu hạng phòng vào danh sách yêu thích!');
    else this.toastService.info('Đã bỏ khỏi danh sách yêu thích.');
  }

  getStarCount(star: number): number {
    const bd = this.showcase()?.reviewsData?.ratingBreakdown;
    if (!bd) return 0;
    return Number(bd[String(star)] || 0);
  }

  getStarPercent(star: number): number {
    const total = this.showcase()?.reviewsData?.totalCount || 0;
    if (total === 0) return star === 5 ? 85 : star === 4 ? 15 : 0;
    return Math.round((this.getStarCount(star) / total) * 100);
  }

  getInitials(name?: string): string {
    if (!name || !name.trim()) return 'KH';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  getRoomCover(rt: ShowcaseRoomType): string {
    if (rt.imageUrl && rt.imageUrl.trim()) return rt.imageUrl;
    return 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80';
  }

  getAmenities(raw?: string): string[] {
    if (!raw || !raw.trim()) return ['Wifi 5G', 'Điều hòa', 'Smart TV'];
    return raw.split(',').map(s => s.trim()).filter(Boolean);
  }

  getAmenityIcon(name: string): string {
    const s = name.toLowerCase();
    if (s.includes('wifi') || s.includes('mạng')) return 'fa-wifi';
    if (s.includes('bơi') || s.includes('pool')) return 'fa-water-ladder';
    if (s.includes('tắm') || s.includes('jacuzzi')) return 'fa-bath';
    if (s.includes('điều hòa') || s.includes('lạnh')) return 'fa-snowflake';
    if (s.includes('tv')) return 'fa-tv';
    if (s.includes('ban công') || s.includes('view')) return 'fa-mountain-sun';
    if (s.includes('bếp') || s.includes('ăn') || s.includes('minibar')) return 'fa-utensils';
    if (s.includes('xe') || s.includes('parking')) return 'fa-square-parking';
    return 'fa-circle-check';
  }

  getPropertyTypeLabel(t?: string): string {
    switch ((t || '').toUpperCase()) {
      case 'HOMESTAY': return 'Homestay & Villa';
      case 'RENTAL_HOUSE': return 'Căn hộ & Lưu trú';
      case 'RESORT': return 'Resort nghỉ dưỡng';
      default: return 'Khách sạn';
    }
  }

  getPropertyTypeIcon(t?: string): string {
    switch ((t || '').toUpperCase()) {
      case 'HOMESTAY': return 'fa-house-user';
      case 'RENTAL_HOUSE': return 'fa-building';
      default: return 'fa-hotel';
    }
  }
}
