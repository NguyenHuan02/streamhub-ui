import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface AiRoomRecommendation {
  listingId: number;
  propertyId: number;
  propertyName: string;
  propertyType: string;
  city: string;
  roomTypeId: number;
  roomTypeName: string;
  imageUrl?: string;
  areaSquareMeter?: number;
  maxOccupants?: number;
  otaPrice: number;
  discountPercent: number;
  finalOnlinePrice: number;
  rating: number;
  reviewsCount: number;
  availableRoomsCount: number;
  instantBooking?: boolean;
  matchPercent: number;
  matchReasons: string[];
}

export interface AiBlogArticleCard {
  id: number;
  slug: string;
  title: string;
  summary?: string;
  coverImageUrl?: string;
  category?: string;
  city?: string;
  authorName?: string;
  authorRole?: string;
  propertyId?: number;
  propertyName?: string;
  viewCount?: number;
  readTimeMinutes?: number;
}

export interface AiNavAction {
  label: string;
  route: string;
  description?: string;
  icon?: string;
}

export interface AiChatResponse {
  reply: string;
  engineMode: string;
  modelName?: string;
  extractedFilters: Record<string, any>;
  filterChips: string[];
  recommendations: AiRoomRecommendation[];
  articles?: AiBlogArticleCard[];
  totalMatchedCount: number;
  followUpSuggestions: string[];
  searchQueryParams: Record<string, any>;
  navigationActions?: AiNavAction[];
}

export interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  filterChips?: string[];
  recommendations?: AiRoomRecommendation[];
  articles?: AiBlogArticleCard[];
  totalMatchedCount?: number;
  followUpSuggestions?: string[];
  searchQueryParams?: Record<string, any>;
  navigationActions?: AiNavAction[];
  engineMode?: string;
  copied?: boolean;
}

interface PersistedSessionState {
  messages: ChatMessage[];
  previousFilters: Record<string, any>;
  msgSeq: number;
  isExpanded: boolean;
}

const SESSION_STORAGE_KEY = 'smartstay_concierge_session_v1';

@Injectable({
  providedIn: 'root'
})
export class AiConciergeStateService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiUrl + '/stay-manager';

  readonly isOpen = signal<boolean>(false);
  readonly isExpanded = signal<boolean>(false);
  readonly isSending = signal<boolean>(false);
  readonly statusSubtitle = signal<string>('Sẵn sàng hỗ trợ 24/7');
  readonly effectiveStatus = signal<string>('READY');
  readonly messages = signal<ChatMessage[]>([]);

  private msgSeq = 1;
  private previousFilters: Record<string, any> = {};
  private statusFetchedAt = 0;

  constructor() {
    this.restoreFromSession();
  }

  syncPublicStatus(force = false): void {
    const now = Date.now();
    if (!force && (now - this.statusFetchedAt) < 15000) return;
    this.statusFetchedAt = now;

    this.http.get<{ aiEnabled: boolean; activeProvider: string; activeModel: string; effectiveStatus: string }>(
      `${this.apiBaseUrl}/ai-concierge/status`
    ).subscribe({
      next: st => {
        if (!st) return;
        this.effectiveStatus.set(st.effectiveStatus || 'READY');
        this.statusSubtitle.set(st.aiEnabled ? 'Sẵn sàng hỗ trợ 24/7' : 'Hiện đang tạm nghỉ');
      },
      error: () => {}
    });
  }

  toggleExpanded(): void {
    this.isExpanded.set(!this.isExpanded());
    this.persistToSession();
  }

  resetChat(): void {
    this.previousFilters = {};
    this.msgSeq = 1;
    this.messages.set([]);
    this.isSending.set(false);
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {}
  }

  sendPrompt(promptText: string, onUpdate?: () => void): void {
    const trimmed = promptText.trim();
    if (!trimmed || this.isSending()) return;

    const history = this.messages()
      .slice(-8)
      .map(m => ({ role: m.role, text: m.text }));

    this.messages.update(list => [
      ...list,
      { id: this.msgSeq++, role: 'user', text: trimmed, timestamp: this.nowLabel() }
    ]);
    this.isSending.set(true);
    this.persistToSession();
    onUpdate?.();

    const payload = {
      message: trimmed,
      history,
      previousFilters: this.previousFilters
    };

    this.http.post<AiChatResponse>(`${this.apiBaseUrl}/ai-concierge/chat`, payload).subscribe({
      next: res => {
        this.isSending.set(false);
        if (res.extractedFilters && Object.keys(res.extractedFilters).length > 0) {
          this.previousFilters = res.extractedFilters;
        }
        this.messages.update(list => [
          ...list,
          {
            id: this.msgSeq++,
            role: 'assistant',
            text: res.reply || 'Mình đã xử lý yêu cầu của bạn.',
            timestamp: this.nowLabel(),
            filterChips: res.filterChips || [],
            recommendations: res.recommendations || [],
            articles: res.articles || [],
            totalMatchedCount: res.totalMatchedCount || 0,
            followUpSuggestions: res.followUpSuggestions || [],
            searchQueryParams: res.searchQueryParams || {},
            navigationActions: res.navigationActions || [],
            engineMode: res.engineMode
          }
        ]);
        this.persistToSession();
        onUpdate?.();
      },
      error: () => {
        this.isSending.set(false);
        this.messages.update(list => [
          ...list,
          {
            id: this.msgSeq++,
            role: 'assistant',
            text: 'Hiện không kết nối được tới dịch vụ trợ lý. Bạn vui lòng thử lại sau giây lát nhé.',
            timestamp: this.nowLabel()
          }
        ]);
        this.persistToSession();
        onUpdate?.();
      }
    });
  }

  private restoreFromSession(): void {
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<PersistedSessionState>;
      if (Array.isArray(parsed.messages)) {
        // Strip transient UI flags like copied
        this.messages.set(parsed.messages.map(m => ({ ...m, copied: false })));
      }
      if (parsed.previousFilters && typeof parsed.previousFilters === 'object') {
        this.previousFilters = parsed.previousFilters;
      }
      if (typeof parsed.msgSeq === 'number' && parsed.msgSeq > 0) {
        this.msgSeq = parsed.msgSeq;
      } else {
        this.msgSeq = this.messages().length + 1;
      }
      if (typeof parsed.isExpanded === 'boolean') {
        this.isExpanded.set(parsed.isExpanded);
      }
    } catch {}
  }

  private persistToSession(): void {
    try {
      const state: PersistedSessionState = {
        messages: this.messages().slice(-40),
        previousFilters: this.previousFilters,
        msgSeq: this.msgSeq,
        isExpanded: this.isExpanded()
      };
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  private nowLabel(): string {
    const d = new Date();
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }
}
