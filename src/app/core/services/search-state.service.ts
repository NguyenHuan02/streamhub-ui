import { Injectable } from '@angular/core';
import {
  AvailablePropertySummary,
  AvailableRoomType
} from '../../features/stay-manager/stay-manager';

export interface SearchStateSnapshot {
  lastSearchUrl: string;
  serverQueryKey: string;
  savedAt: number;
  scrollY: number;
  visibleCount: number;

  // Top criteria
  searchCity: string;
  checkInDate: string;
  checkOutDate: string;
  guestsCount: number;

  // Sidebar filters
  selectedPropertyId: number | null;
  selectedPropertyType: string;
  selectedPriceRange: string;
  customMinPrice: number | null;
  customMaxPrice: number | null;
  minRating: number;
  minArea: number;
  keywordFilter: string;
  selectedAmenities: string[];
  onlyWithVideo: boolean;
  onlyWithDiscount: boolean;
  onlyInstantBooking: boolean;
  onlyFreeCancellation: boolean;
  onlyMultiAvailable: boolean;
  sortBy: 'DEFAULT' | 'PRICE_ASC' | 'PRICE_DESC' | 'RATING_DESC' | 'MOST_AVAILABLE';

  // Cached backend response so Back navigation is 0ms instant without losing scroll/list
  availableProperties: AvailablePropertySummary[];
  availableRoomTypes: AvailableRoomType[];
  searchedNights: number;
}

@Injectable({
  providedIn: 'root'
})
export class SearchStateService {
  private static readonly CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
  private snapshot: SearchStateSnapshot | null = null;
  private restoreRequested = false;

  save(snap: SearchStateSnapshot): void {
    this.snapshot = {
      ...snap,
      selectedAmenities: [...snap.selectedAmenities]
    };
  }

  getSnapshot(): SearchStateSnapshot | null {
    if (!this.snapshot) return null;
    if (Date.now() - this.snapshot.savedAt > SearchStateService.CACHE_TTL_MS) {
      this.snapshot = null;
      return null;
    }
    return this.snapshot;
  }

  hasFreshSnapshot(): boolean {
    return this.getSnapshot() !== null;
  }

  getLastSearchUrl(): string | null {
    return this.getSnapshot()?.lastSearchUrl || null;
  }

  markRestoreNextVisit(): void {
    this.restoreRequested = true;
  }

  consumeRestoreRequested(): boolean {
    const val = this.restoreRequested;
    this.restoreRequested = false;
    return val;
  }

  clear(): void {
    this.snapshot = null;
    this.restoreRequested = false;
  }
}
