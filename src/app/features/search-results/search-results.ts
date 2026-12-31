import {
  Component,
  OnInit,
  AfterViewInit,
  OnDestroy,
  ElementRef,
  ViewChild,
  HostListener,
  inject,
  signal,
  computed
} from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { NotificationService } from '../../core/services/notification.service';
import { ToastService } from '../../core/services/toast.service';
import { SearchStateService } from '../../core/services/search-state.service';
import { NotificationDrawerComponent } from '../../shared/components/notification-drawer/notification-drawer';
import { ProvinceDropdownComponent } from '../../shared/components/province-dropdown/province-dropdown';
import { AiConciergeWidgetComponent } from '../../shared/components/ai-concierge-widget/ai-concierge-widget.component';
import { LanguageSelectorComponent } from '../../core/i18n';
import { environment } from '../../../environments/environment';
import {
  AvailableRoomType,
  AvailablePropertySummary,
  AvailabilitySearchResponse
} from '../stay-manager/stay-manager';

@Component({
  selector: 'app-search-results',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    NotificationDrawerComponent,
    ProvinceDropdownComponent,
    LanguageSelectorComponent,
    AiConciergeWidgetComponent
  ],
  templateUrl: './search-results.html',
  styleUrls: ['./search-results.css'],
  providers: [DatePipe, DecimalPipe]
})
export class SearchResultsComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  readonly router = inject(Router);
  readonly authService = inject(AuthService);
  readonly wishlistService = inject(WishlistService);
  readonly notificationService = inject(NotificationService);
  private readonly toastService = inject(ToastService);
  private readonly searchState = inject(SearchStateService);

  private readonly apiBaseUrl = environment.apiUrl + '/stay-manager';

  readonly todayStr = new Date().toISOString().split('T')[0];
  readonly tomorrowStr = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  })();

  // Infinite Scroll Batch Configuration (20 rooms per scroll batch)
  readonly BATCH_SIZE = 20;
  visibleCount = signal<number>(20);
  isLoadingMore = signal<boolean>(false);

  private sentinelEl: ElementRef<HTMLElement> | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private loadMoreTimer: any = null;

  @ViewChild('infiniteSentinel')
  set infiniteSentinel(el: ElementRef<HTMLElement> | undefined) {
    this.sentinelEl = el || null;
    this.attachInfiniteObserver();
  }

  // Auth helpers
  readonly isLoggedIn = computed(() => this.authService.isLoggedIn());
  readonly currentUser = computed(() => this.authService.currentUserSignal());

  // Top Search Criteria (synced with URL queryParams)
  searchCity = signal<string>('');
  checkInDate = signal<string>(this.todayStr);
  checkOutDate = signal<string>(this.tomorrowStr);
  guestsCount = signal<number>(2);

  // Left Sidebar Comprehensive Filters
  selectedPropertyId = signal<number | null>(null);
  selectedPropertyType = signal<string>('ALL');
  selectedPriceRange = signal<string>('ALL'); // ALL | UNDER_500K | 500K_1M | 1M_2M | OVER_2M
  customMinPrice = signal<number | null>(null);
  customMaxPrice = signal<number | null>(null);
  minRating = signal<number>(0); // 0 | 4.0 | 4.5 | 4.8
  minArea = signal<number>(0);   // 0 | 25 | 40 | 60
  keywordFilter = signal<string>('');
  selectedAmenities = signal<string[]>([]);
  onlyWithVideo = signal<boolean>(false);
  onlyWithDiscount = signal<boolean>(false);
  onlyInstantBooking = signal<boolean>(false);
  onlyFreeCancellation = signal<boolean>(false);
  onlyMultiAvailable = signal<boolean>(false);

  // Collapsible Filter Sections & Amenities Expand State
  collapsedSections = signal<Record<string, boolean>>({});
  showAllAmenities = signal<boolean>(false);
  amenitySearchQuery = signal<string>('');

  // Dual-Thumb Budget Slider Bounds
  readonly BUDGET_MIN = 0;
  readonly BUDGET_MAX = 5_000_000;
  readonly BUDGET_STEP = 100_000;

  readonly sliderMinVal = computed(() => {
    const c = this.customMinPrice();
    if (c !== null && c >= 0) return Math.min(c, this.BUDGET_MAX);
    const pr = this.selectedPriceRange();
    if (pr === '500K_1M') return 500_000;
    if (pr === '1M_2M') return 1_000_000;
    if (pr === 'OVER_2M') return 2_000_000;
    return this.BUDGET_MIN;
  });

  readonly sliderMaxVal = computed(() => {
    const c = this.customMaxPrice();
    if (c !== null && c > 0) return Math.min(c, this.BUDGET_MAX);
    const pr = this.selectedPriceRange();
    if (pr === 'UNDER_500K') return 500_000;
    if (pr === '500K_1M') return 1_000_000;
    if (pr === '1M_2M') return 2_000_000;
    return this.BUDGET_MAX;
  });

  readonly sliderLeftPercent = computed(() =>
    Math.max(0, Math.min(100, (this.sliderMinVal() / this.BUDGET_MAX) * 100))
  );

  readonly sliderRightPercent = computed(() =>
    Math.max(0, Math.min(100, 100 - (this.sliderMaxVal() / this.BUDGET_MAX) * 100))
  );

  readonly budgetDisplayLabel = computed(() => {
    const lo = this.sliderMinVal();
    const hi = this.sliderMaxVal();
    if (lo <= this.BUDGET_MIN && hi >= this.BUDGET_MAX) return 'Mọi mức giá';
    const loTxt = lo === 0 ? '0đ' : `${lo.toLocaleString('vi-VN')}đ`;
    const hiTxt = hi >= this.BUDGET_MAX ? `${this.BUDGET_MAX.toLocaleString('vi-VN')}đ+` : `${hi.toLocaleString('vi-VN')}đ`;
    return `${loTxt} – ${hiTxt}`;
  });

  // Sort & UI State
  sortBy = signal<'DEFAULT' | 'PRICE_ASC' | 'PRICE_DESC' | 'RATING_DESC' | 'MOST_AVAILABLE'>('DEFAULT');
  isMobileFilterOpen = signal<boolean>(false);
  isLoading = signal<boolean>(false);
  isFilterTransitioning = signal<boolean>(false);
  countBump = signal<boolean>(false);
  readonly skeletonItems = [1, 2, 3, 4];

  private filterAnimTimer: any = null;
  private countBumpTimer: any = null;
  private keywordAnimTimer: any = null;
  private lastServerQueryKey = '';
  private isSilentSync = false;
  private currentSearchUrl = '/search';
  private lastKnownScrollY = 0;

  // Backend Availability Data
  availableProperties = signal<AvailablePropertySummary[]>([]);
  availableRoomTypes = signal<AvailableRoomType[]>([]);
  searchedNights = signal<number>(1);

  readonly amenityOptions: Array<{ key: string; label: string; icon: string; group: 'ROOM' | 'RELAX' | 'SERVICE'; keywords: string[] }> = [
    // Nhóm 1: Tiện ích trong phòng
    { key: 'wifi', label: 'Wi-Fi tốc độ cao', icon: 'fa-wifi', group: 'ROOM', keywords: ['wifi', 'wi-fi', 'internet'] },
    { key: 'điều hòa', label: 'Điều hòa', icon: 'fa-snowflake', group: 'ROOM', keywords: ['điều hòa', 'máy lạnh', 'air'] },
    { key: 'tv', label: 'Smart TV', icon: 'fa-tv', group: 'ROOM', keywords: ['tv', 'tivi', 'netflix'] },
    { key: 'bồn tắm', label: 'Bồn tắm / Jacuzzi', icon: 'fa-bath', group: 'ROOM', keywords: ['bồn tắm', 'jacuzzi', 'bathtub'] },
    { key: 'ban công', label: 'Ban công riêng', icon: 'fa-mountain-sun', group: 'ROOM', keywords: ['ban công', 'balcony', 'terrace'] },
    { key: 'bàn làm việc', label: 'Bàn làm việc', icon: 'fa-laptop', group: 'ROOM', keywords: ['bàn làm việc', 'work', 'desk'] },
    { key: 'máy sấy', label: 'Máy sấy tóc', icon: 'fa-wind', group: 'ROOM', keywords: ['máy sấy', 'hair dryer'] },
    { key: 'két sắt', label: 'Két sắt an toàn', icon: 'fa-vault', group: 'ROOM', keywords: ['két sắt', 'safe'] },
    // Nhóm 2: Thư giãn & Cảnh quan
    { key: 'hồ bơi', label: 'Hồ bơi', icon: 'fa-person-swimming', group: 'RELAX', keywords: ['hồ bơi', 'bể bơi', 'pool'] },
    { key: 'view', label: 'View biển / núi / sông', icon: 'fa-eye', group: 'RELAX', keywords: ['view', 'hướng biển', 'hướng núi', 'hướng sông', 'toàn cảnh'] },
    { key: 'spa', label: 'Spa & Massage', icon: 'fa-spa', group: 'RELAX', keywords: ['spa', 'massage', 'xông hơi', 'sauna', 'onsen'] },
    { key: 'gym', label: 'Phòng Gym / Fitness', icon: 'fa-dumbbell', group: 'RELAX', keywords: ['gym', 'fitness', 'thể hình'] },
    { key: 'sân vườn', label: 'Sân vườn / BBQ', icon: 'fa-fire-burner', group: 'RELAX', keywords: ['vườn', 'bbq', 'nướng', 'sân thượng'] },
    // Nhóm 3: Ẩm thực & Dịch vụ
    { key: 'ăn sáng', label: 'Ăn sáng miễn phí', icon: 'fa-mug-hot', group: 'SERVICE', keywords: ['ăn sáng', 'breakfast', 'buffet'] },
    { key: 'minibar', label: 'Minibar / Tủ lạnh', icon: 'fa-martini-glass', group: 'SERVICE', keywords: ['minibar', 'tủ lạnh', 'fridge'] },
    { key: 'bếp', label: 'Bếp riêng nấu ăn', icon: 'fa-kitchen-set', group: 'SERVICE', keywords: ['bếp', 'kitchen', 'lò vi sóng'] },
    { key: 'đỗ xe', label: 'Bãi đỗ xe miễn phí', icon: 'fa-square-parking', group: 'SERVICE', keywords: ['đỗ xe', 'parking', 'garage', 'gửi xe'] },
    { key: 'đưa đón', label: 'Đưa đón sân bay', icon: 'fa-plane-arrival', group: 'SERVICE', keywords: ['sân bay', 'đưa đón', 'shuttle'] },
    { key: 'thang máy', label: 'Thang máy', icon: 'fa-elevator', group: 'SERVICE', keywords: ['thang máy', 'elevator'] },
    { key: 'thú cưng', label: 'Thân thiện thú cưng', icon: 'fa-paw', group: 'SERVICE', keywords: ['thú cưng', 'pet'] }
  ];

  readonly amenityGroups: Array<{ key: 'ROOM' | 'RELAX' | 'SERVICE'; label: string }> = [
    { key: 'ROOM', label: 'Trong phòng' },
    { key: 'RELAX', label: 'Thư giãn & Cảnh quan' },
    { key: 'SERVICE', label: 'Ẩm thực & Dịch vụ' }
  ];

  readonly visibleAmenities = computed(() => {
    const q = this.normalizeVn(this.amenitySearchQuery());
    const list = q
      ? this.amenityOptions.filter(a => this.normalizeVn(a.label).includes(q) || this.normalizeVn(a.key).includes(q))
      : this.amenityOptions;
    if (q || this.showAllAmenities()) return list;
    return list.slice(0, 8);
  });

  readonly quickBudgetShortcuts = [
    { code: 'UNDER_500K', label: '< 500k' },
    { code: '500K_1M', label: '500k – 1tr' },
    { code: '1M_2M', label: '1tr – 2tr' },
    { code: 'OVER_2M', label: '> 2tr' }
  ];

  readonly propertyTypeOptions = [
    { code: 'ALL', label: 'Tất cả loại hình', icon: 'fa-border-all' },
    { code: 'HOTEL', label: 'Khách sạn', icon: 'fa-hotel' },
    { code: 'HOMESTAY', label: 'Homestay / Villa', icon: 'fa-house-user' },
    { code: 'RENTAL_HOUSE', label: 'Căn hộ / Nhà thuê', icon: 'fa-building' }
  ];

  readonly priceRangeOptions = [
    { code: 'ALL', label: 'Mọi giá' },
    { code: 'UNDER_500K', label: 'Dưới 500k' },
    { code: '500K_1M', label: '500k – 1tr' },
    { code: '1M_2M', label: '1tr – 2tr' },
    { code: 'OVER_2M', label: 'Trên 2tr' }
  ];

  readonly ratingOptions = [
    { value: 0, label: 'Tất cả' },
    { value: 4.8, label: '4.8+ Xuất sắc' },
    { value: 4.5, label: '4.5+ Rất tốt' },
    { value: 4.0, label: '4.0+ Tốt' }
  ];

  readonly areaOptions = [
    { value: 0, label: 'Mọi diện tích' },
    { value: 25, label: '≥ 25 m²' },
    { value: 40, label: '≥ 40 m²' },
    { value: 60, label: '≥ 60 m²' }
  ];

  // Filtered + Sorted RoomTypes (RoomType level ONLY — NEVER physical room numbers)
  readonly filteredRoomTypes = computed(() => {
    let list = this.availableRoomTypes();

    const propId = this.selectedPropertyId();
    const priceRange = this.selectedPriceRange();
    const minP = this.customMinPrice();
    const maxP = this.customMaxPrice();
    const ratingMin = this.minRating();
    const areaMin = this.minArea();
    const kw = this.keywordFilter().trim().toLowerCase();
    const ams = this.selectedAmenities();
    const videoOnly = this.onlyWithVideo();
    const discountOnly = this.onlyWithDiscount();
    const instantOnly = this.onlyInstantBooking();
    const freeCancelOnly = this.onlyFreeCancellation();
    const multiOnly = this.onlyMultiAvailable();
    const sort = this.sortBy();

    if (propId !== null && propId > 0) {
      list = list.filter(rt => rt.propertyId === propId);
    }

    if (priceRange === 'UNDER_500K') {
      list = list.filter(rt => (rt.finalOnlinePrice || 0) <= 500_000);
    } else if (priceRange === '500K_1M') {
      list = list.filter(rt => (rt.finalOnlinePrice || 0) > 500_000 && (rt.finalOnlinePrice || 0) <= 1_000_000);
    } else if (priceRange === '1M_2M') {
      list = list.filter(rt => (rt.finalOnlinePrice || 0) > 1_000_000 && (rt.finalOnlinePrice || 0) <= 2_000_000);
    } else if (priceRange === 'OVER_2M') {
      list = list.filter(rt => (rt.finalOnlinePrice || 0) > 2_000_000);
    }

    if (minP !== null && minP > 0) {
      list = list.filter(rt => (rt.finalOnlinePrice || 0) >= minP);
    }
    if (maxP !== null && maxP > 0) {
      list = list.filter(rt => (rt.finalOnlinePrice || 0) <= maxP);
    }

    if (ratingMin > 0) {
      list = list.filter(rt => (rt.rating || 4.8) >= ratingMin);
    }

    if (areaMin > 0) {
      list = list.filter(rt => (rt.areaSquareMeter || 30) >= areaMin);
    }

    if (kw) {
      const kwNorm = this.normalizeVn(kw);
      list = list.filter(rt => {
        const hay = this.normalizeVn(`${rt.roomTypeName || ''} ${rt.title || ''} ${rt.propertyName || ''} ${rt.city || ''} ${rt.address || ''} ${rt.amenities || ''} ${rt.description || ''}`);
        return hay.includes(kwNorm);
      });
    }

    if (ams.length > 0) {
      list = list.filter(rt => ams.every(a => this.roomMatchesAmenity(rt, a)));
    }

    if (videoOnly) {
      list = list.filter(rt => !!(rt.videoUrl && rt.videoUrl.trim().length > 0));
    }
    if (discountOnly) {
      list = list.filter(rt => (rt.discountPercent || 0) > 0);
    }
    if (instantOnly) {
      list = list.filter(rt => rt.instantBooking !== false);
    }
    if (freeCancelOnly) {
      list = list.filter(rt => (rt.cancellationPolicy || 'FREE_24H').toUpperCase() !== 'NON_REFUNDABLE');
    }
    if (multiOnly) {
      list = list.filter(rt => (rt.availableRoomsCount || 0) >= 2);
    }

    if (sort === 'PRICE_ASC') {
      list = [...list].sort((a, b) => (a.finalOnlinePrice || 0) - (b.finalOnlinePrice || 0));
    } else if (sort === 'PRICE_DESC') {
      list = [...list].sort((a, b) => (b.finalOnlinePrice || 0) - (a.finalOnlinePrice || 0));
    } else if (sort === 'RATING_DESC') {
      list = [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (sort === 'MOST_AVAILABLE') {
      list = [...list].sort((a, b) => (b.availableRoomsCount || 0) - (a.availableRoomsCount || 0));
    } else {
      // DEFAULT: Strongest active Boost first sequentially -> real booking demand & organic score
      list = [...list].sort((a, b) => {
        const boostDiff = (b.boostPowerScore || 0) - (a.boostPowerScore || 0);
        if (boostDiff !== 0) return boostDiff;
        const rankDiff = (b.searchRankScore || 0) - (a.searchRankScore || 0);
        if (rankDiff !== 0) return rankDiff;
        const bkDiff = (b.realBookingsCount || 0) - (a.realBookingsCount || 0);
        if (bkDiff !== 0) return bkDiff;
        return (b.rating || 0) - (a.rating || 0);
      });
    }

    return list;
  });

  readonly filteredPropertiesCount = computed(() => {
    const set = new Set<number>();
    for (const rt of this.filteredRoomTypes()) {
      if (rt.propertyId) set.add(rt.propertyId);
    }
    return set.size;
  });

  // Infinite-scroll windowed slice (20 -> 40 -> 60 -> ...)
  readonly displayedRoomTypes = computed(() =>
    this.filteredRoomTypes().slice(0, this.visibleCount())
  );

  readonly hasMoreRooms = computed(() =>
    this.visibleCount() < this.filteredRoomTypes().length
  );

  readonly remainingRoomsCount = computed(() =>
    Math.max(0, this.filteredRoomTypes().length - this.visibleCount())
  );

  readonly nextBatchSize = computed(() =>
    Math.min(this.BATCH_SIZE, this.remainingRoomsCount())
  );

  // Live counters for perks in filter sidebar
  readonly discountRoomsCount = computed(() =>
    this.availableRoomTypes().filter(rt => (rt.discountPercent || 0) > 0).length
  );
  readonly videoRoomsCount = computed(() =>
    this.availableRoomTypes().filter(rt => !!(rt.videoUrl && rt.videoUrl.trim().length > 0)).length
  );
  readonly freeCancelRoomsCount = computed(() =>
    this.availableRoomTypes().filter(rt => (rt.cancellationPolicy || 'FREE_24H').toUpperCase() !== 'NON_REFUNDABLE').length
  );

  readonly activeFilterCount = computed(() => {
    let c = 0;
    if (this.selectedPropertyId() !== null) c++;
    if (this.selectedPropertyType() !== 'ALL') c++;
    if (this.selectedPriceRange() !== 'ALL') c++;
    if (this.customMinPrice() !== null && this.customMinPrice()! > 0) c++;
    if (this.customMaxPrice() !== null && this.customMaxPrice()! > 0) c++;
    if (this.minRating() > 0) c++;
    if (this.minArea() > 0) c++;
    if (this.keywordFilter().trim()) c++;
    c += this.selectedAmenities().length;
    if (this.onlyWithVideo()) c++;
    if (this.onlyWithDiscount()) c++;
    if (this.onlyInstantBooking()) c++;
    if (this.onlyFreeCancellation()) c++;
    if (this.onlyMultiAvailable()) c++;
    return c;
  });

  readonly selectedHotelName = computed(() => {
    const id = this.selectedPropertyId();
    if (!id) return null;
    return this.availableProperties().find(p => p.propertyId === id)?.propertyName || null;
  });

  ngOnInit(): void {
    const isExplicitBack = this.searchState.consumeRestoreRequested();
    const saved = this.searchState.getSnapshot();

    this.route.queryParamMap.subscribe(qp => {
      if (this.router.url.startsWith('/search')) {
        this.currentSearchUrl = this.router.url;
      }
      // Skip clobbering client-side filter state & skip redundant API refetch on silent URL sync (sort/price/hotel)
      if (this.isSilentSync) {
        this.isSilentSync = false;
        return;
      }

      const city = qp.get('city') || '';
      const checkIn = qp.get('checkIn') || this.todayStr;
      let checkOut = qp.get('checkOut') || this.tomorrowStr;
      if (checkOut <= checkIn) {
        const next = new Date(checkIn);
        next.setDate(next.getDate() + 1);
        checkOut = next.toISOString().split('T')[0];
      }
      const guests = Number(qp.get('guests')) || 2;
      const propType = qp.get('propertyType') || 'ALL';
      const propIdParam = qp.get('propertyId');
      const price = qp.get('price') || 'ALL';
      const sort = (qp.get('sort') as any) || 'DEFAULT';
      const kw = qp.get('keyword') || '';
      const discountOnly = qp.get('discountOnly') === 'true';

      const serverKey = `${city.trim()}|${checkIn}|${checkOut}|${guests}|${propType}`;
      const canRestoreSnapshot =
        this.lastServerQueryKey === '' &&
        saved !== null &&
        (isExplicitBack || saved.serverQueryKey === serverKey) &&
        saved.availableRoomTypes.length > 0;

      if (canRestoreSnapshot && saved) {
        // Restore complete search state, sidebar filters, loaded list, infinite-scroll batch & exact scroll position in 0ms
        this.searchCity.set(saved.searchCity);
        this.checkInDate.set(saved.checkInDate);
        this.checkOutDate.set(saved.checkOutDate);
        this.guestsCount.set(saved.guestsCount);
        this.selectedPropertyId.set(saved.selectedPropertyId);
        this.selectedPropertyType.set(saved.selectedPropertyType);
        this.selectedPriceRange.set(saved.selectedPriceRange);
        this.customMinPrice.set(saved.customMinPrice);
        this.customMaxPrice.set(saved.customMaxPrice);
        this.minRating.set(saved.minRating);
        this.minArea.set(saved.minArea);
        this.keywordFilter.set(saved.keywordFilter);
        this.selectedAmenities.set([...saved.selectedAmenities]);
        this.onlyWithVideo.set(saved.onlyWithVideo);
        this.onlyWithDiscount.set(saved.onlyWithDiscount);
        this.onlyInstantBooking.set(saved.onlyInstantBooking);
        this.onlyFreeCancellation.set(saved.onlyFreeCancellation);
        this.onlyMultiAvailable.set(saved.onlyMultiAvailable);
        this.sortBy.set(saved.sortBy);

        this.availableProperties.set(saved.availableProperties);
        this.availableRoomTypes.set(saved.availableRoomTypes);
        this.searchedNights.set(saved.searchedNights);
        this.visibleCount.set(Math.max(this.BATCH_SIZE, saved.visibleCount));
        this.lastServerQueryKey = saved.serverQueryKey;
        this.isLoading.set(false);

        const targetScrollY = saved.scrollY || 0;
        requestAnimationFrame(() => {
          this.attachInfiniteObserver();
          if (targetScrollY > 0) {
            setTimeout(() => window.scrollTo({ top: targetScrollY, behavior: 'instant' as ScrollBehavior }), 30);
          }
        });
        return;
      }

      this.searchCity.set(city);
      if (city.trim()) {
        try {
          localStorage.setItem('smartstay_recent_city', city.trim());
        } catch {}
      }
      this.checkInDate.set(checkIn);
      this.checkOutDate.set(checkOut);
      this.guestsCount.set(guests);
      this.selectedPropertyType.set(propType);
      this.selectedPropertyId.set(propIdParam ? Number(propIdParam) : null);
      this.selectedPriceRange.set(price);
      this.sortBy.set(sort);
      this.keywordFilter.set(kw);
      this.onlyWithDiscount.set(discountOnly);
      this.resetInfiniteWindow();

      if (serverKey !== this.lastServerQueryKey || this.availableRoomTypes().length === 0) {
        this.lastServerQueryKey = serverKey;
        this.fetchAvailability();
      }
    });
  }

  private persistCurrentSearchState(): void {
    if (this.availableRoomTypes().length === 0 && !this.lastServerQueryKey) return;
    const activeUrl = this.router.url.startsWith('/search') ? this.router.url : this.currentSearchUrl;
    const scrollPos = Math.max(this.lastKnownScrollY, typeof window !== 'undefined' ? window.scrollY : 0);
    this.searchState.save({
      lastSearchUrl: activeUrl || '/search',
      serverQueryKey: this.lastServerQueryKey,
      savedAt: Date.now(),
      scrollY: scrollPos,
      visibleCount: this.visibleCount(),
      searchCity: this.searchCity(),
      checkInDate: this.checkInDate(),
      checkOutDate: this.checkOutDate(),
      guestsCount: this.guestsCount(),
      selectedPropertyId: this.selectedPropertyId(),
      selectedPropertyType: this.selectedPropertyType(),
      selectedPriceRange: this.selectedPriceRange(),
      customMinPrice: this.customMinPrice(),
      customMaxPrice: this.customMaxPrice(),
      minRating: this.minRating(),
      minArea: this.minArea(),
      keywordFilter: this.keywordFilter(),
      selectedAmenities: this.selectedAmenities(),
      onlyWithVideo: this.onlyWithVideo(),
      onlyWithDiscount: this.onlyWithDiscount(),
      onlyInstantBooking: this.onlyInstantBooking(),
      onlyFreeCancellation: this.onlyFreeCancellation(),
      onlyMultiAvailable: this.onlyMultiAvailable(),
      sortBy: this.sortBy(),
      availableProperties: this.availableProperties(),
      availableRoomTypes: this.availableRoomTypes(),
      searchedNights: this.searchedNights()
    });
  }

  ngAfterViewInit(): void {
    this.attachInfiniteObserver();
  }

  ngOnDestroy(): void {
    this.persistCurrentSearchState();
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
      this.intersectionObserver = null;
    }
    clearTimeout(this.loadMoreTimer);
    clearTimeout(this.filterAnimTimer);
    clearTimeout(this.countBumpTimer);
    clearTimeout(this.keywordAnimTimer);
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.lastKnownScrollY = window.scrollY || 0;
    if (this.isLoading() || this.isLoadingMore() || !this.hasMoreRooms()) return;
    const scrollPos = window.scrollY + window.innerHeight;
    const threshold = document.documentElement.scrollHeight - 420;
    if (scrollPos >= threshold) {
      this.loadNextBatch();
    }
  }

  private attachInfiniteObserver(): void {
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
      this.intersectionObserver = null;
    }
    if (!this.sentinelEl?.nativeElement || typeof IntersectionObserver === 'undefined') {
      return;
    }
    this.intersectionObserver = new IntersectionObserver(
      entries => {
        if (entries.some(e => e.isIntersecting)) {
          this.loadNextBatch();
        }
      },
      { root: null, rootMargin: '320px 0px', threshold: 0.01 }
    );
    this.intersectionObserver.observe(this.sentinelEl.nativeElement);
  }

  loadNextBatch(): void {
    if (this.isLoading() || this.isLoadingMore() || !this.hasMoreRooms()) return;
    this.isLoadingMore.set(true);
    clearTimeout(this.loadMoreTimer);
    this.loadMoreTimer = setTimeout(() => {
      this.visibleCount.update(c => c + this.BATCH_SIZE);
      this.isLoadingMore.set(false);
    }, 220);
  }

  private resetInfiniteWindow(): void {
    clearTimeout(this.loadMoreTimer);
    this.isLoadingMore.set(false);
    this.visibleCount.set(this.BATCH_SIZE);
  }

  toggleSection(key: string): void {
    this.collapsedSections.update(m => ({ ...m, [key]: !m[key] }));
  }

  isSectionCollapsed(key: string): boolean {
    return !!this.collapsedSections()[key];
  }

  onCheckInChange(val: string): void {
    this.checkInDate.set(val);
    if (val && this.checkOutDate() <= val) {
      const next = new Date(val);
      next.setDate(next.getDate() + 1);
      this.checkOutDate.set(next.toISOString().split('T')[0]);
    }
    this.applySearchToUrl();
  }

  onCheckOutChange(val: string): void {
    if (this.checkInDate() && val <= this.checkInDate()) {
      this.toastService.warning('Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm!');
      const next = new Date(this.checkInDate());
      next.setDate(next.getDate() + 1);
      this.checkOutDate.set(next.toISOString().split('T')[0]);
    } else {
      this.checkOutDate.set(val);
    }
    this.applySearchToUrl();
  }

  onGuestsChange(val: number): void {
    this.guestsCount.set(Number(val) || 1);
    this.applySearchToUrl();
  }

  selectPropertyType(type: string): void {
    this.selectedPropertyType.set(type);
    this.selectedPropertyId.set(null);
    this.resetInfiniteWindow();
    this.triggerFilterTransition();
    this.applySearchToUrl();
  }

  selectHotel(propertyId: number | null): void {
    this.selectedPropertyId.set(propertyId);
    this.resetInfiniteWindow();
    this.triggerFilterTransition();
    this.syncQueryParamsSilent();
  }

  selectPriceRange(code: string): void {
    // Clicking the already-selected shortcut toggles it back to ALL
    const nextCode = this.selectedPriceRange() === code && code !== 'ALL' ? 'ALL' : code;
    this.selectedPriceRange.set(nextCode);
    this.customMinPrice.set(null);
    this.customMaxPrice.set(null);
    this.resetInfiniteWindow();
    this.triggerFilterTransition();
    this.syncQueryParamsSilent();
  }

  onSliderMinChange(rawVal: string | number): void {
    const val = Math.max(this.BUDGET_MIN, Math.min(Number(rawVal) || 0, this.sliderMaxVal() - this.BUDGET_STEP));
    const currentMax = this.sliderMaxVal();
    this.selectedPriceRange.set('ALL');
    this.customMinPrice.set(val > this.BUDGET_MIN ? val : null);
    this.customMaxPrice.set(currentMax < this.BUDGET_MAX ? currentMax : null);
    this.resetInfiniteWindow();
    this.triggerFilterTransition(100);
  }

  onSliderMaxChange(rawVal: string | number): void {
    const val = Math.min(this.BUDGET_MAX, Math.max(Number(rawVal) || this.BUDGET_MAX, this.sliderMinVal() + this.BUDGET_STEP));
    const currentMin = this.sliderMinVal();
    this.selectedPriceRange.set('ALL');
    this.customMinPrice.set(currentMin > this.BUDGET_MIN ? currentMin : null);
    this.customMaxPrice.set(val < this.BUDGET_MAX ? val : null);
    this.resetInfiniteWindow();
    this.triggerFilterTransition(100);
  }

  private normalizeVn(raw: string): string {
    return (raw || '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  roomMatchesAmenity(rt: AvailableRoomType, key: string): boolean {
    const hay = this.normalizeVn(`${rt.amenities || ''} ${rt.description || ''} ${rt.roomTypeName || ''}`);
    const opt = this.amenityOptions.find(a => a.key === key);
    if (!opt) return hay.includes(this.normalizeVn(key));
    return opt.keywords.some(kw => hay.includes(this.normalizeVn(kw)));
  }

  getAmenitiesByGroup(group: 'ROOM' | 'RELAX' | 'SERVICE') {
    const q = this.normalizeVn(this.amenitySearchQuery());
    return this.amenityOptions.filter(a =>
      a.group === group && (!q || this.normalizeVn(a.label).includes(q) || this.normalizeVn(a.key).includes(q))
    );
  }

  selectMinRating(val: number): void {
    this.minRating.set(val);
    this.resetInfiniteWindow();
    this.triggerFilterTransition();
  }

  selectMinArea(val: number): void {
    this.minArea.set(val);
    this.resetInfiniteWindow();
    this.triggerFilterTransition();
  }

  toggleAmenity(key: string): void {
    this.selectedAmenities.update(list =>
      list.includes(key) ? list.filter(x => x !== key) : [...list, key]
    );
    this.resetInfiniteWindow();
    this.triggerFilterTransition();
  }

  onSortChange(val: 'DEFAULT' | 'PRICE_ASC' | 'PRICE_DESC' | 'RATING_DESC' | 'MOST_AVAILABLE'): void {
    this.sortBy.set(val);
    this.resetInfiniteWindow();
    this.triggerFilterTransition();
    this.syncQueryParamsSilent();
  }

  onKeywordChange(val: string): void {
    this.keywordFilter.set(val);
    this.resetInfiniteWindow();
    clearTimeout(this.keywordAnimTimer);
    this.keywordAnimTimer = setTimeout(() => this.triggerFilterTransition(110), 120);
  }

  onCustomPriceChange(bound: 'min' | 'max', val: any): void {
    const parsed = val !== null && val !== '' && Number(val) > 0 ? Number(val) : null;
    if (bound === 'min') {
      this.customMinPrice.set(parsed);
    } else {
      this.customMaxPrice.set(parsed);
    }
    this.selectedPriceRange.set('ALL');
    this.resetInfiniteWindow();
    clearTimeout(this.keywordAnimTimer);
    this.keywordAnimTimer = setTimeout(() => this.triggerFilterTransition(120), 150);
  }

  onToggleExtra(field: 'discount' | 'video' | 'instant' | 'freeCancel' | 'multi', val: boolean): void {
    if (field === 'discount') this.onlyWithDiscount.set(val);
    else if (field === 'video') this.onlyWithVideo.set(val);
    else if (field === 'instant') this.onlyInstantBooking.set(val);
    else if (field === 'freeCancel') this.onlyFreeCancellation.set(val);
    else this.onlyMultiAvailable.set(val);
    this.resetInfiniteWindow();
    this.triggerFilterTransition();
  }

  triggerFilterTransition(durationMs = 170): void {
    this.isFilterTransitioning.set(true);
    clearTimeout(this.filterAnimTimer);
    this.filterAnimTimer = setTimeout(() => {
      this.isFilterTransitioning.set(false);
    }, durationMs);

    this.countBump.set(false);
    clearTimeout(this.countBumpTimer);
    requestAnimationFrame(() => {
      this.countBump.set(true);
      this.countBumpTimer = setTimeout(() => this.countBump.set(false), 360);
    });
  }

  trackByListingId(_index: number, rt: AvailableRoomType): number {
    return rt.listingId;
  }

  getBoostBadgeLabel(rt: AvailableRoomType): string | null {
    if (!rt.isFeaturedBoosted || !(rt.boostPowerScore && rt.boostPowerScore > 0)) return null;
    if (rt.boostMode === 'PREPAID_PACKAGE' || rt.boostMode === 'COMMISSION_BOOST') {
      return 'Tài trợ';
    }
    return 'Nổi bật';
  }

  isAmenitySelected(key: string): boolean {
    return this.selectedAmenities().includes(key);
  }

  getPropertyTypeLabel(code: string): string {
    return this.propertyTypeOptions.find(p => p.code === code)?.label || code;
  }

  getPriceRangeLabel(code: string): string {
    return this.priceRangeOptions.find(p => p.code === code)?.label || code;
  }

  getAmenityLabel(key: string): string {
    return this.amenityOptions.find(a => a.key === key)?.label || key;
  }

  applySearchToUrl(): void {
    this.resetInfiniteWindow();
    this.router.navigate(['/search'], {
      queryParams: {
        city: this.searchCity().trim() || null,
        checkIn: this.checkInDate(),
        checkOut: this.checkOutDate(),
        guests: this.guestsCount(),
        propertyType: this.selectedPropertyType() !== 'ALL' ? this.selectedPropertyType() : null,
        propertyId: this.selectedPropertyId() || null,
        price: this.selectedPriceRange() !== 'ALL' ? this.selectedPriceRange() : null,
        sort: this.sortBy() !== 'DEFAULT' ? this.sortBy() : null,
        keyword: this.keywordFilter().trim() || null,
        discountOnly: this.onlyWithDiscount() ? 'true' : null
      }
    });
  }

  private syncQueryParamsSilent(): void {
    this.isSilentSync = true;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        propertyId: this.selectedPropertyId() || null,
        price: this.selectedPriceRange() !== 'ALL' ? this.selectedPriceRange() : null,
        sort: this.sortBy() !== 'DEFAULT' ? this.sortBy() : null,
        keyword: this.keywordFilter().trim() || null,
        discountOnly: this.onlyWithDiscount() ? 'true' : null
      },
      queryParamsHandling: 'merge',
      replaceUrl: true
    }).finally(() => {
      if (this.router.url.startsWith('/search')) {
        this.currentSearchUrl = this.router.url;
      }
      // Ensure flag resets even if URL was unchanged and queryParamMap didn't emit
      setTimeout(() => { this.isSilentSync = false; }, 0);
    });
  }

  resetSidebarFilters(): void {
    this.selectedPropertyId.set(null);
    this.selectedPropertyType.set('ALL');
    this.selectedPriceRange.set('ALL');
    this.customMinPrice.set(null);
    this.customMaxPrice.set(null);
    this.minRating.set(0);
    this.minArea.set(0);
    this.keywordFilter.set('');
    this.selectedAmenities.set([]);
    this.onlyWithVideo.set(false);
    this.onlyWithDiscount.set(false);
    this.onlyInstantBooking.set(false);
    this.onlyFreeCancellation.set(false);
    this.onlyMultiAvailable.set(false);
    this.sortBy.set('DEFAULT');
    this.resetInfiniteWindow();
    this.triggerFilterTransition();
    this.applySearchToUrl();
  }

  fetchAvailability(): void {
    const params: string[] = [
      `checkIn=${encodeURIComponent(this.checkInDate())}`,
      `checkOut=${encodeURIComponent(this.checkOutDate())}`
    ];
    if (this.searchCity().trim()) {
      params.push(`city=${encodeURIComponent(this.searchCity().trim())}`);
    }
    if (this.selectedPropertyType() && this.selectedPropertyType() !== 'ALL') {
      params.push(`propertyType=${encodeURIComponent(this.selectedPropertyType())}`);
    }
    if (this.guestsCount() > 0) {
      params.push(`guests=${this.guestsCount()}`);
    }

    this.isLoading.set(true);
    this.resetInfiniteWindow();
    this.http.get<AvailabilitySearchResponse>(`${this.apiBaseUrl}/availability/search?${params.join('&')}`).subscribe({
      next: res => {
        this.availableProperties.set(res?.availableProperties || []);
        this.availableRoomTypes.set(res?.availableRoomTypes || []);
        this.searchedNights.set(res?.nights || 1);

        const curProp = this.selectedPropertyId();
        if (curProp && !(res?.availableProperties || []).some(p => p.propertyId === curProp)) {
          this.selectedPropertyId.set(null);
        }
        this.isLoading.set(false);
        this.persistCurrentSearchState();
        setTimeout(() => this.attachInfiniteObserver(), 60);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  toggleWishlist(listingId: number, event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    const added = this.wishlistService.toggle(listingId);
    if (added) {
      this.toastService.success('❤️ Đã lưu hạng phòng vào danh sách yêu thích!');
    } else {
      this.toastService.info('Đã bỏ khỏi danh sách yêu thích.');
    }
  }

  getCoverImage(rt: AvailableRoomType): string {
    if (rt.imageUrl && rt.imageUrl.trim()) return rt.imageUrl;
    if (rt.galleryImages && rt.galleryImages.trim()) {
      try {
        const parsed = JSON.parse(rt.galleryImages);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].url) return parsed[0].url;
      } catch {
        const parts = rt.galleryImages.split(',');
        if (parts[0]?.trim()) return parts[0].trim();
      }
    }
    return 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1000&q=80';
  }

  getPhotoCount(rt: AvailableRoomType): number {
    if (rt.galleryImages && rt.galleryImages.trim()) {
      try {
        const parsed = JSON.parse(rt.galleryImages);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.length;
      } catch {
        return rt.galleryImages.split(',').filter(s => s.trim()).length;
      }
    }
    return 1;
  }

  getAmenitiesList(amenities?: string): string[] {
    if (!amenities || !amenities.trim()) return ['Wifi 5G', 'Điều hòa', 'Smart TV'];
    return amenities.split(',').map(s => s.trim()).filter(Boolean);
  }

  getCancellationLabel(policy?: string): string {
    switch ((policy || '').toUpperCase()) {
      case 'FREE_24H': return 'Miễn phí hủy trước 24h';
      case 'FLEXIBLE': return 'Hủy linh hoạt';
      case 'NON_REFUNDABLE': return 'Giá siêu ưu đãi (Không hoàn hủy)';
      default: return 'Miễn phí hủy trước 24h';
    }
  }
}
