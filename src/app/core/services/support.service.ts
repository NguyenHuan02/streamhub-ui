import { Injectable, NgZone, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface SupportTicketItem {
  id: number;
  ticketCode: string;
  userId?: number;
  username: string;
  userFullName?: string;
  userEmail?: string;
  userPhone?: string;
  userRole?: string;
  subject: string;
  category: string;
  categoryLabel?: string;
  priority: 'URGENT' | 'HIGH' | 'NORMAL' | 'LOW' | string;
  priorityLabel?: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'WAITING_CUSTOMER' | 'RESOLVED' | 'CLOSED' | string;
  bookingRef?: string;
  // Structured Complaint & Online Refund Workflow
  ticketType?: 'GENERAL' | 'COMPLAINT' | 'REFUND_CLAIM' | string;
  ticketTypeLabel?: string;
  disputeReason?: string;
  disputeReasonLabel?: string;
  bookingId?: number;
  propertyName?: string;
  roomInfo?: string;
  paidAmount?: number;
  paymentMethod?: string;
  refundRequested?: boolean;
  refundAmountRequested?: number;
  refundAmountApproved?: number;
  refundStatus?: 'NONE' | 'PENDING_REVIEW' | 'INVESTIGATING' | 'APPROVED' | 'REFUNDED' | 'REJECTED' | string;
  refundStatusLabel?: string;
  refundDestination?: string;
  refundTransactionRef?: string;
  resolutionSummary?: string;
  resolvedByAdmin?: string;
  refundProcessedAt?: string;

  assignedAdmin?: string;
  sentiment?: 'POSITIVE' | 'NEUTRAL' | 'FRUSTRATED' | 'URGENT_RISK' | string;
  smartSummary?: string;
  slaDueAt?: string;
  slaBreached?: boolean;
  slaRemainingMinutes?: number;
  firstResponseAt?: string;
  resolvedAt?: string;
  csatRating?: number;
  csatComment?: string;
  unreadByAdmin?: number;
  unreadByUser?: number;
  lastMessagePreview?: string;
  lastMessageAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SupportMessageItem {
  id: number;
  ticketId: number;
  senderUsername: string;
  senderName?: string;
  senderRole: 'CUSTOMER' | 'ADMIN' | 'SYSTEM' | 'AI_COPILOT' | string;
  content: string;
  isInternalNote?: boolean;
  attachmentUrl?: string;
  createdAt: string;
}

export interface SupportMacroItem {
  id: number;
  code: string;
  title: string;
  category: string;
  shortcut?: string;
  content: string;
  usageCount: number;
}

export interface SupportAnalyticsDTO {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  urgentActive: number;
  slaBreached: number;
  unreadAdminTotal: number;
  avgCsat: number;
  ratedCount: number;
  avgFirstResponseMinutes: number;
  byCategory: Record<string, number>;
  complaintCount?: number;
  pendingRefunds?: number;
  approvedRefunds?: number;
  totalRefundedAmount?: number;
}

@Injectable({ providedIn: 'root' })
export class SupportService {
  private readonly http = inject(HttpClient);
  private readonly ngZone = inject(NgZone);
  private readonly baseUrl = `${environment.apiUrl}/support`;

  readonly realtimeConnected = signal<boolean>(false);
  readonly adminUnreadCount = signal<number>(0);

  refreshAdminUnreadCount(): void {
    this.http.get<SupportTicketItem[]>(`${this.baseUrl}/tickets`).subscribe({
      next: rows => {
        if (!Array.isArray(rows)) return;
        const unreadTickets = rows.filter(t => Number(t.unreadByAdmin || 0) > 0).length;
        this.adminUnreadCount.set(unreadTickets);
      },
      error: () => {}
    });
  }

  decrementAdminUnreadCount(): void {
    this.adminUnreadCount.update(v => Math.max(0, v - 1));
  }

  getHealth(): Observable<any> {
    return this.http.get(`${this.baseUrl}/health`);
  }

  getMyBookingsForSupport(): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/stay-manager/bookings/my`);
  }

  getPublicPropertiesForSupport(): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/stay-manager/properties`);
  }

  uploadAttachment(file: File): Observable<{ filename: string; url: string }> {
    const fd = new FormData();
    fd.append('file', file);
    return this.http.post<{ filename: string; url: string }>(`${this.baseUrl}/attachments`, fd);
  }

  resolveAttachmentUrl(url?: string): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
    const origin = environment.apiUrl.replace(/\/api\/v1\/?$/, '');
    return `${origin}${url.startsWith('/') ? url : '/' + url}`;
  }

  createTicket(payload: {
    subject: string;
    content: string;
    category?: string;
    priority?: string;
    bookingRef?: string;
    ticketType?: string;
    disputeReason?: string;
    bookingId?: number;
    propertyName?: string;
    roomInfo?: string;
    paidAmount?: number;
    paymentMethod?: string;
    refundRequested?: boolean;
    refundAmountRequested?: number;
    refundDestination?: string;
    attachmentUrl?: string;
    userFullName?: string;
    userEmail?: string;
    userPhone?: string;
  }): Observable<{ ticket: SupportTicketItem; messages: SupportMessageItem[] }> {
    return this.http.post<{ ticket: SupportTicketItem; messages: SupportMessageItem[] }>(
      `${this.baseUrl}/tickets`,
      payload
    );
  }

  getMyTickets(): Observable<SupportTicketItem[]> {
    return this.http.get<SupportTicketItem[]>(`${this.baseUrl}/tickets/my`);
  }

  getAdminTickets(filters?: {
    status?: string;
    priority?: string;
    category?: string;
    ticketType?: string;
    refundStatus?: string;
    keyword?: string;
  }): Observable<SupportTicketItem[]> {
    let params = new HttpParams();
    if (filters?.status) params = params.set('status', filters.status);
    if (filters?.priority) params = params.set('priority', filters.priority);
    if (filters?.category) params = params.set('category', filters.category);
    if (filters?.ticketType) params = params.set('ticketType', filters.ticketType);
    if (filters?.refundStatus) params = params.set('refundStatus', filters.refundStatus);
    if (filters?.keyword) params = params.set('keyword', filters.keyword);
    return this.http.get<SupportTicketItem[]>(`${this.baseUrl}/tickets`, { params });
  }

  getTicketDetail(id: number): Observable<{ ticket: SupportTicketItem; messages: SupportMessageItem[] }> {
    return this.http.get<{ ticket: SupportTicketItem; messages: SupportMessageItem[] }>(`${this.baseUrl}/tickets/${id}`);
  }

  postMessage(
    ticketId: number,
    payload: { content: string; isInternalNote?: boolean; senderName?: string; macroId?: number; attachmentUrl?: string }
  ): Observable<{ ticket: SupportTicketItem; message: SupportMessageItem }> {
    return this.http.post<{ ticket: SupportTicketItem; message: SupportMessageItem }>(
      `${this.baseUrl}/tickets/${ticketId}/messages`,
      payload
    );
  }

  processRefundDecision(
    ticketId: number,
    payload: {
      decision: 'INVESTIGATING' | 'APPROVED' | 'REFUNDED' | 'REJECTED';
      approvedAmount?: number;
      refundMethod?: string;
      refundDestination?: string;
      refundTransactionRef?: string;
      resolutionSummary: string;
    }
  ): Observable<{ ticket: SupportTicketItem; message: SupportMessageItem }> {
    return this.http.post<{ ticket: SupportTicketItem; message: SupportMessageItem }>(
      `${this.baseUrl}/tickets/${ticketId}/refund-decision`,
      payload
    );
  }

  assignTicket(ticketId: number, assignedAdmin?: string): Observable<SupportTicketItem> {
    return this.http.put<SupportTicketItem>(`${this.baseUrl}/tickets/${ticketId}/assign`, { assignedAdmin });
  }

  updateTicketStatus(
    ticketId: number,
    payload: { status?: string; priority?: string; category?: string; assignedAdmin?: string }
  ): Observable<SupportTicketItem> {
    return this.http.put<SupportTicketItem>(`${this.baseUrl}/tickets/${ticketId}/status`, payload);
  }

  rateTicket(ticketId: number, rating: number, comment?: string): Observable<SupportTicketItem> {
    return this.http.post<SupportTicketItem>(`${this.baseUrl}/tickets/${ticketId}/rate`, { rating, comment });
  }

  getSmartReplySuggestions(ticketId: number): Observable<{
    ticketId: number;
    ticketCode: string;
    sentiment: string;
    drafts: { style: string; label: string; content: string }[];
  }> {
    return this.http.post<any>(`${this.baseUrl}/tickets/${ticketId}/ai-suggest`, {});
  }

  deleteTicket(ticketId: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/tickets/${ticketId}`);
  }

  getAnalytics(): Observable<SupportAnalyticsDTO> {
    return this.http.get<SupportAnalyticsDTO>(`${this.baseUrl}/analytics`);
  }

  getMacros(): Observable<SupportMacroItem[]> {
    return this.http.get<SupportMacroItem[]>(`${this.baseUrl}/macros`);
  }

  createMacro(payload: { title: string; category: string; shortcut?: string; content: string }): Observable<SupportMacroItem> {
    return this.http.post<SupportMacroItem>(`${this.baseUrl}/macros`, payload);
  }

  deleteMacro(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/macros/${id}`);
  }

  sendTyping(ticketId: number, typing: boolean, senderName?: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/tickets/${ticketId}/typing`, { typing, senderName });
  }

  playSoftChime(): void {
    try {
      const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const tone = (freq: number, offset: number, dur: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.055, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.02);
      };
      tone(784, 0, 0.14);
      tone(1046.5, 0.1, 0.2);
      setTimeout(() => ctx.close().catch(() => {}), 500);
    } catch {
      // Ignore if autoplay audio blocked before interaction
    }
  }

  connectRealtimeStream(
    onEvent: (eventType: string, data: any) => void,
    onStatusChange?: (connected: boolean) => void
  ): () => void {
    let es: EventSource | null = null;
    let reconnectTimer: any = null;
    let closedByCaller = false;

    const setStatus = (connected: boolean) => {
      this.ngZone.run(() => {
        this.realtimeConnected.set(connected);
        onStatusChange?.(connected);
      });
    };

    const openStream = () => {
      if (closedByCaller) return;
      try {
        es?.close();
        es = new EventSource(`${this.baseUrl}/stream`);

        es.onopen = () => {
          setStatus(true);
        };

        const bind = (evt: string) => {
          es?.addEventListener(evt, (e: MessageEvent) => {
            this.ngZone.run(() => {
              if (evt === 'connected' || evt === 'ping') {
                if (!this.realtimeConnected()) {
                  this.realtimeConnected.set(true);
                  onStatusChange?.(true);
                }
                return;
              }
              try {
                onEvent(evt, JSON.parse(e.data));
              } catch {
                onEvent(evt, e.data);
              }
            });
          });
        };

        bind('connected');
        bind('ping');
        bind('ticket_created');
        bind('message_created');
        bind('ticket_updated');
        bind('typing');

        es.onerror = () => {
          setStatus(false);
          try { es?.close(); } catch {}
          es = null;
          if (!closedByCaller && !reconnectTimer) {
            reconnectTimer = setTimeout(() => {
              reconnectTimer = null;
              openStream();
            }, 2200);
          }
        };
      } catch {
        setStatus(false);
      }
    };

    openStream();

    return () => {
      closedByCaller = true;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      try { es?.close(); } catch {}
      es = null;
    };
  }
}
