import { Component, OnInit, OnDestroy, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { NotificationService } from '../../core/services/notification.service';
import { ToastService } from '../../core/services/toast.service';
import { NotificationDrawerComponent } from '../../shared/components/notification-drawer/notification-drawer';
import { ProvinceDropdownComponent } from '../../shared/components/province-dropdown/province-dropdown';
import { AiConciergeWidgetComponent } from '../../shared/components/ai-concierge-widget/ai-concierge-widget.component';
import { SiteFooterComponent } from '../../shared/components/site-footer/site-footer.component';
import { Router, RouterLink } from '@angular/router';
import { LanguageSelectorComponent } from '../../core/i18n';
import { environment } from '../../../environments/environment';

export interface Property {
  id: number;
  name: string;
  propertyType: 'HOTEL' | 'RESTAURANT' | 'HOMESTAY' | 'RENTAL_HOUSE';
  address: string;
  city: string;
  phone: string;
  totalRooms: number;
}

export interface Room {
  id: number;
  propertyId: number;
  roomNumber: string;
  floor: number;
  roomType: string;
  status: 'AVAILABLE' | 'OCCUPIED' | 'BOOKED' | 'CLEANING' | 'MAINTENANCE';
  basePrice: number;
  electricityRate: number;
  waterRate: number;
  amenities: string;
  imageUrl?: string;
  galleryImages?: string;
  videoUrl?: string;
  description?: string;
  areaSquareMeter?: number;
  maxOccupants?: number;
}

export interface Customer {
  id: number;
  fullName: string;
  phone: string;
  email: string;
  identityCard: string;
  address: string;
  licensePlate: string;
}

export interface Booking {
  id: number;
  roomId: number;
  customerId: number;
  bookingType: 'DAILY' | 'MONTHLY';
  checkInDate: string;
  checkOutDate?: string;
  totalAmount: number;
  deposit: number;
  status: 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';
  notes?: string;
}

export interface Invoice {
  id?: number;
  bookingId?: number;
  roomId: number;
  customerId: number;
  billingMonth: string;
  roomCharge: number;
  oldElectricReading: number;
  newElectricReading: number;
  electricCost?: number;
  oldWaterReading: number;
  newWaterReading: number;
  waterCost?: number;
  serviceFee: number;
  totalAmount?: number;
  status?: string;
  dueDate?: string;
}

export interface PropertyOwner {
  id: number;
  fullName: string;
  phone: string;
  email: string;
  businessType: 'HOTEL' | 'HOMESTAY' | 'RENTAL_HOUSE';
  propertyName: string;
  totalRoomsManaged: number;
  status: 'ACTIVE' | 'PENDING' | 'SUSPENDED';
  joinedDate: string;
}

export interface MarketplaceListing {
  id: number;
  propertyId?: number;
  roomId?: number;
  roomTypeId?: number;
  roomTypeName?: string;
  title?: string;
  roomNumber?: string;
  propertyName: string;
  propertyType: 'HOTEL' | 'HOMESTAY' | 'RENTAL_HOUSE' | 'RESTAURANT';
  roomType: string;
  imageUrl: string;
  galleryImages?: string;
  videoUrl?: string;
  amenities?: string;
  description?: string;
  areaSquareMeter?: number;
  maxOccupants?: number;
  directPrice?: number;
  otaPrice: number;
  discountPercent: number;
  finalOnlinePrice: number;
  isListedOnline: boolean;
  instantBooking: boolean;
  viewsCount: number;
  wishlistCount: number;
  totalBookingsCount: number;
  rating: number;
  reviewsCount: number;
  rankBadge: string;
  isFeaturedBoosted: boolean;
  commissionRatePercent?: number;
  cancellationPolicy: 'FREE_24H' | 'FLEXIBLE' | 'NON_REFUNDABLE';
}

export interface AvailableRoomType {
  listingId: number;
  propertyId: number;
  propertyName: string;
  propertyType: string;
  city: string;
  address: string;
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
  rankBadge?: string;
  isFeaturedBoosted?: boolean;
  boostMode?: string;
  boostPackageCode?: string;
  boostPowerScore?: number;
  searchRankScore?: number;
  realBookingsCount?: number;
  totalRoomsCount: number;
  availableRoomsCount: number;
}

export interface AvailablePropertySummary {
  propertyId: number;
  propertyName: string;
  propertyType: string;
  city: string;
  address: string;
  availableRoomTypesCount: number;
  totalAvailableRooms: number;
  minPrice: number;
  isFeaturedBoosted?: boolean;
  maxBoostPowerScore?: number;
  realBookingsCount?: number;
}

export interface AvailabilitySearchResponse {
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  availableProperties: AvailablePropertySummary[];
  availableRoomTypes: AvailableRoomType[];
}

export interface HomeScoreBreakdown {
  ratingScore: number;
  popularityScore: number;
  dealScore: number;
  trustScore: number;
  availabilityScore: number;
  boostScore: number;
  personalizationScore: number;
}

export interface RankedRoomCard extends AvailableRoomType {
  totalBookingsCount?: number;
  viewsCount?: number;
  wishlistCount?: number;
  smartScore: number;
  organicScore?: number;
  adRankScore?: number;
  bayesianRating: number;
  slotType?: 'SPONSORED' | 'ORGANIC' | string;
  recommendReason: string;
  recommendIcon: string;
  boostMode?: string;
  isSponsored?: boolean;
  scoreBreakdown?: HomeScoreBreakdown;
}

export interface TrendingDestinationItem {
  rankPosition?: number;
  city: string;
  region?: 'NORTH' | 'CENTRAL' | 'SOUTH' | string;
  subtitle: string;
  imageUrl: string;
  propertyCount: number;
  availableRoomTypesCount: number;
  totalAvailableRooms: number;
  minPrice: number;
  realBookingsCount?: number;
  recentBookings30d?: number;
  uniqueGuestsCount?: number;
  trendScore: number;
}

export interface HomeFeedResponse {
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  algorithmName: string;
  algorithmSummary: string;
  personalizedForCity?: string | null;
  catalogStats: {
    totalProperties: number;
    totalOnlineRoomTypes: number;
    totalAvailableRoomTypes: number;
    totalAvailablePhysicalRooms: number;
    homepageCuratedCount: number;
    discoverableInSearchCount: number;
  };
  auctionStats?: {
    activeBoostedCount: number;
    eligibleBoostedCount: number;
    maxSponsoredSlots: number;
    sponsoredSlotsFilled: number;
    organicSlotsFilled: number;
    rotationWindowMinutes: number;
    rotationRule: string;
  };
  trendingDestinations: TrendingDestinationItem[];
  nationwideDestinations?: TrendingDestinationItem[];
  topPicks: RankedRoomCard[];
  hotDeals: RankedRoomCard[];
  categoryHighlights: Record<string, RankedRoomCard[]>;
  categoryCounts: Record<string, number>;
}

@Component({
  selector: 'app-stay-manager',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LanguageSelectorComponent, NotificationDrawerComponent, ProvinceDropdownComponent, AiConciergeWidgetComponent, SiteFooterComponent],
  templateUrl: './stay-manager.html',
  styleUrls: ['./stay-manager.css']
})
export class StayManagerComponent implements OnInit, OnDestroy {

  private readonly apiBaseUrl = environment.apiUrl + '/stay-manager';
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  readonly wishlistService = inject(WishlistService);
  readonly notificationService = inject(NotificationService);
  private readonly toastService = inject(ToastService);

  // Dynamic Typewriter Animated Phrases for Hero Headline
  readonly rotatingPhrases: string[] = [
    'Hoàn Hảo & Đẳng Cấp',
    'Sang Trọng & Tiện Nghi',
    'Bình Yên & Gần Gũi',
    'Giá Tốt & Tiết Kiệm',
    'View Đẹp & Chill Hết Nấc'
  ];
  currentPhraseIndex = 0;
  displayedPhrase = signal<string>('Hoàn Hảo & Đẳng Cấp');
  private isDeleting = false;
  private charIndex = 0;
  private typewriterTimeout: any = null;

  // Authenticated User State
  currentUser = computed(() => this.authService.currentUserSignal());
  isLoggedIn = computed(() => this.authService.isLoggedIn());
  userDisplayName = computed(() => {
    const u = this.currentUser();
    if (!u) return '';
    const name = `${u.firstName || ''} ${u.lastName || ''}`.trim();
    return name || u.username;
  });
  isUserDropdownOpen = signal(false);

  // CMS Banners (All 5 placements wired live: ANNOUNCEMENT_BAR, HERO_HOME, DEALS_SECTION, POPULAR_DESTINATIONS, POPUP_MODAL)
  cmsBanners = signal<any[]>([]);
  dismissedAnnouncement = signal<boolean>(false);
  dismissedPopupId = signal<number | null>(null);
  announcementBanner = computed(() =>
    this.dismissedAnnouncement() ? null : (this.cmsBanners().find(b => b.placement === 'ANNOUNCEMENT_BAR' && b.isActive) || null)
  );
  promoBanners = computed(() =>
    this.cmsBanners().filter(b => (b.placement === 'HERO_HOME' || b.placement === 'DEALS_SECTION') && b.isActive).slice(0, 3)
  );
  popularDestinationBanners = computed(() =>
    this.cmsBanners().filter(b => b.placement === 'POPULAR_DESTINATIONS' && b.isActive).slice(0, 4)
  );
  popupBanner = computed(() => {
    const candidate = this.cmsBanners().find(b => b.placement === 'POPUP_MODAL' && b.isActive) || null;
    if (!candidate) return null;
    if (this.dismissedPopupId() === candidate.id) return null;
    try {
      if (sessionStorage.getItem(`smartstay_cms_popup_closed_${candidate.id}`) === '1') {
        return null;
      }
    } catch {}
    return candidate;
  });

  // Search Box State (directs to /search for full catalog exploration)
  searchCity = '';
  readonly todayStr = new Date().toISOString().split('T')[0];
  readonly tomorrowStr = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  })();
  checkInDate = signal<string>(this.todayStr);
  checkOutDate = signal<string>(this.tomorrowStr);
  guestsCount = signal<number>(2);

  // SmartRank v2.0 Curated Home Feed State (NEVER dumps full DB catalog)
  isLoadingFeed = signal<boolean>(true);
  homeFeed = signal<HomeFeedResponse | null>(null);
  activeStyleTab = signal<'HOTEL' | 'HOMESTAY' | 'RENTAL_HOUSE'>('HOTEL');
  showAlgorithmInfo = signal<boolean>(false);

  readonly styleTabs: { code: 'HOTEL' | 'HOMESTAY' | 'RENTAL_HOUSE'; label: string; icon: string; subtitle: string }[] = [
    { code: 'HOTEL', label: 'Khách Sạn & Resort', icon: 'fa-hotel', subtitle: 'Dịch vụ chuyên nghiệp, tiện ích 4–5 sao' },
    { code: 'HOMESTAY', label: 'Homestay & Villa', icon: 'fa-house-user', subtitle: 'Không gian riêng tư, gần gũi thiên nhiên' },
    { code: 'RENTAL_HOUSE', label: 'Căn Hộ & Lưu Trú', icon: 'fa-building', subtitle: 'Đầy đủ bếp riêng, tối ưu lưu trú dài ngày' }
  ];

  readonly curatedTopPicks = computed<RankedRoomCard[]>(() => this.homeFeed()?.topPicks || []);
  readonly curatedHotDeals = computed<RankedRoomCard[]>(() => this.homeFeed()?.hotDeals || []);
  readonly curatedCategoryItems = computed<RankedRoomCard[]>(() => {
    const feed = this.homeFeed();
    if (!feed?.categoryHighlights) return [];
    return feed.categoryHighlights[this.activeStyleTab()] || [];
  });
  readonly trendingDestinations = computed<TrendingDestinationItem[]>(() => this.homeFeed()?.trendingDestinations || []);
  readonly nationwideDestinations = computed<TrendingDestinationItem[]>(() => {
    const all = this.homeFeed()?.nationwideDestinations;
    return (all && all.length > 0) ? all : this.trendingDestinations();
  });
  readonly catalogStats = computed(() => this.homeFeed()?.catalogStats || null);
  readonly searchedNights = computed(() => this.homeFeed()?.nights || 1);

  ngOnInit(): void {
    this.loadCmsBanners();
    this.loadCuratedHomeFeed();

    // Start dynamic typewriter text animation
    this.charIndex = this.rotatingPhrases[0].length;
    this.displayedPhrase.set(this.rotatingPhrases[0]);
    this.isDeleting = true;
    this.typewriterTimeout = setTimeout(() => this.startTypewriterAnimation(), 2200);
  }

  ngOnDestroy(): void {
    if (this.typewriterTimeout) {
      clearTimeout(this.typewriterTimeout);
    }
  }

  startTypewriterAnimation(): void {
    const currentFullText = this.rotatingPhrases[this.currentPhraseIndex];
    if (this.isDeleting) {
      this.charIndex--;
      this.displayedPhrase.set(currentFullText.substring(0, this.charIndex));
    } else {
      this.charIndex++;
      this.displayedPhrase.set(currentFullText.substring(0, this.charIndex));
    }

    let typeSpeed = this.isDeleting ? 40 : 85;
    if (!this.isDeleting && this.charIndex === currentFullText.length) {
      typeSpeed = 2200;
      this.isDeleting = true;
    } else if (this.isDeleting && this.charIndex === 0) {
      this.isDeleting = false;
      this.currentPhraseIndex = (this.currentPhraseIndex + 1) % this.rotatingPhrases.length;
      typeSpeed = 400;
    }
    this.typewriterTimeout = setTimeout(() => this.startTypewriterAnimation(), typeSpeed);
  }

  toggleUserDropdown(event: Event): void {
    event.stopPropagation();
    this.isUserDropdownOpen.update(v => !v);
  }

  loadCmsBanners(): void {
    this.http.get<any[]>(`${this.apiBaseUrl}/cms/banners/public`).subscribe({
      next: rows => {
        const list = rows || [];
        this.cmsBanners.set(list);
        this.recordVisibleImpressions(list);
      },
      error: () => {}
    });
  }

  private recordVisibleImpressions(list: any[]): void {
    if (!list.length) return;
    try {
      const raw = sessionStorage.getItem('smartstay_seen_cms_banners');
      const seen = new Set<number>(raw ? JSON.parse(raw) : []);
      const freshIds = list
        .map(b => Number(b.id))
        .filter(id => Number.isFinite(id) && id > 0 && !seen.has(id));
      if (freshIds.length === 0) return;
      freshIds.forEach(id => seen.add(id));
      sessionStorage.setItem('smartstay_seen_cms_banners', JSON.stringify(Array.from(seen)));
      this.http.post(`${this.apiBaseUrl}/cms/banners/impressions`, { ids: freshIds }).subscribe({ error: () => {} });
    } catch {
      const ids = list.map(b => Number(b.id)).filter(id => Number.isFinite(id) && id > 0);
      if (ids.length > 0) {
        this.http.post(`${this.apiBaseUrl}/cms/banners/impressions`, { ids }).subscribe({ error: () => {} });
      }
    }
  }

  resolveBannerImage(url?: string): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
    const origin = environment.apiUrl.replace(/\/api\/v1\/?$/, '');
    return `${origin}${url.startsWith('/') ? url : '/' + url}`;
  }

  dismissPopupBanner(banner: any): void {
    if (!banner?.id) return;
    this.dismissedPopupId.set(banner.id);
    try {
      sessionStorage.setItem(`smartstay_cms_popup_closed_${banner.id}`, '1');
    } catch {}
  }

  /**
   * Fetches ONLY the SmartRank v2.0 curated storefront feed (compact, anti-spam, diverse shelves).
   * Full room catalog is explored on /search.
   */
  loadCuratedHomeFeed(): void {
    const checkIn = this.checkInDate() || this.todayStr;
    const checkOut = (this.checkOutDate() && this.checkOutDate() > checkIn) ? this.checkOutDate() : this.tomorrowStr;
    this.checkInDate.set(checkIn);
    this.checkOutDate.set(checkOut);

    const params: string[] = [
      `checkIn=${encodeURIComponent(checkIn)}`,
      `checkOut=${encodeURIComponent(checkOut)}`,
      `guests=${this.guestsCount()}`
    ];

    const recentCity = this.getRecentSearchedCity();
    if (recentCity) {
      params.push(`preferredCity=${encodeURIComponent(recentCity)}`);
    }

    const wishIds = this.wishlistService.ids();
    if (wishIds.length > 0) {
      params.push(`wishlistIds=${encodeURIComponent(wishIds.slice(0, 15).join(','))}`);
    }

    this.isLoadingFeed.set(true);
    this.http.get<HomeFeedResponse>(`${this.apiBaseUrl}/home-feed?${params.join('&')}`).subscribe({
      next: feed => {
        this.homeFeed.set(feed);
        // Ensure activeStyleTab defaults to a category that has items
        const curTab = this.activeStyleTab();
        if (feed?.categoryHighlights && (feed.categoryHighlights[curTab]?.length || 0) === 0) {
          const firstNonEmpty = (['HOTEL', 'HOMESTAY', 'RENTAL_HOUSE'] as const)
            .find(k => (feed.categoryHighlights[k]?.length || 0) > 0);
          if (firstNonEmpty) this.activeStyleTab.set(firstNonEmpty);
        }
        this.isLoadingFeed.set(false);
      },
      error: () => {
        this.isLoadingFeed.set(false);
      }
    });
  }

  private getRecentSearchedCity(): string {
    try {
      return (localStorage.getItem('smartstay_recent_city') || '').trim();
    } catch {
      return '';
    }
  }

  clearPersonalization(): void {
    try {
      localStorage.removeItem('smartstay_recent_city');
    } catch {}
    this.loadCuratedHomeFeed();
  }

  onCheckInChange(newDate: string): void {
    this.checkInDate.set(newDate);
    if (newDate && (!this.checkOutDate() || this.checkOutDate() <= newDate)) {
      const next = new Date(newDate);
      next.setDate(next.getDate() + 1);
      this.checkOutDate.set(next.toISOString().split('T')[0]);
    }
    this.loadCuratedHomeFeed();
  }

  onCheckOutChange(newDate: string): void {
    if (this.checkInDate() && newDate <= this.checkInDate()) {
      this.toastService.warning('Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm.');
      const next = new Date(this.checkInDate());
      next.setDate(next.getDate() + 1);
      this.checkOutDate.set(next.toISOString().split('T')[0]);
    } else {
      this.checkOutDate.set(newDate);
    }
    this.loadCuratedHomeFeed();
  }

  onGuestsChange(count: number): void {
    this.guestsCount.set(Number(count) || 1);
    this.loadCuratedHomeFeed();
  }

  searchNow(): void {
    const city = this.searchCity.trim();
    if (city) {
      try {
        localStorage.setItem('smartstay_recent_city', city);
      } catch {}
    }
    this.navigateToSearch({ city: city || null });
  }

  openAskAi(prompt?: string): void {
    window.dispatchEvent(new CustomEvent('smartstay:open-ai-concierge', { detail: { prompt } }));
  }

  filterByCity(cityName: string): void {
    this.searchCity = cityName;
    try {
      localStorage.setItem('smartstay_recent_city', cityName);
    } catch {}
    this.navigateToSearch({ city: cityName });
  }

  navigateToSearch(extraParams: Record<string, any> = {}): void {
    const checkIn = this.checkInDate() || this.todayStr;
    let checkOut = this.checkOutDate();
    if (!checkOut || checkOut <= checkIn) {
      const next = new Date(checkIn);
      next.setDate(next.getDate() + 1);
      checkOut = next.toISOString().split('T')[0];
    }
    this.router.navigate(['/search'], {
      queryParams: {
        city: this.searchCity.trim() || null,
        checkIn,
        checkOut,
        guests: this.guestsCount(),
        ...extraParams
      }
    });
  }

  onBannerClick(banner: any): void {
    if (banner?.placement === 'POPUP_MODAL') {
      this.dismissPopupBanner(banner);
    }
    if (banner?.id) {
      this.http.post(`${this.apiBaseUrl}/cms/banners/${banner.id}/click`, {}).subscribe({ error: () => {} });
    }
    if (banner?.targetUrl) {
      if (banner.targetUrl.startsWith('http')) {
        window.open(banner.targetUrl, '_blank');
      } else {
        this.router.navigateByUrl(banner.targetUrl).catch(() => this.navigateToSearch());
      }
    }
  }

  getCategoryCount(code: string): number {
    return this.homeFeed()?.categoryCounts?.[code] || 0;
  }

  getActiveStyleLabel(): string {
    return this.styleTabs.find(t => t.code === this.activeStyleTab())?.label || 'Chỗ nghỉ';
  }

  getRoomTypeCoverImage(rt: AvailableRoomType): string {
    if (rt.imageUrl && rt.imageUrl.trim().length > 0) {
      return rt.imageUrl;
    }
    if (rt.galleryImages && rt.galleryImages.trim().length > 0) {
      try {
        const parsed = JSON.parse(rt.galleryImages);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].url) {
          return parsed[0].url;
        }
      } catch {
        const parts = rt.galleryImages.split(',');
        if (parts.length > 0 && parts[0].trim()) return parts[0].trim();
      }
    }
    return 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=85';
  }

  getRoomTypePhotoCount(rt: AvailableRoomType): number {
    if (rt.galleryImages && rt.galleryImages.trim().length > 0) {
      try {
        const parsed = JSON.parse(rt.galleryImages);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.length;
      } catch {
        return rt.galleryImages.split(',').filter(p => p.trim()).length;
      }
    }
    return 1;
  }

  getAmenitiesArray(amenitiesString?: string): string[] {
    if (!amenitiesString || amenitiesString.trim().length === 0) {
      return ['Wifi 5G', 'Điều hòa', 'Smart TV'];
    }
    return amenitiesString.split(',').map(s => s.trim()).filter(s => s.length > 0);
  }

  toggleWishlist(listingId: number, event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    const added = this.wishlistService.toggle(listingId);
    if (added) {
      this.toastService.success('❤️ Đã lưu phòng vào danh sách yêu thích!');
    } else {
      this.toastService.info('Đã bỏ khỏi danh sách yêu thích.');
    }
  }

  isWishlisted(listingId: number): boolean {
    return this.wishlistService.isWishlisted(listingId);
  }

  logoutUser(): void {
    this.authService.logout().subscribe({
      next: () => this.router.navigate(['/auth/login']),
      error: () => this.router.navigate(['/auth/login'])
    });
  }
}
