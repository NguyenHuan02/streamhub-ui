import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type BlogBlockType = 'heading' | 'paragraph' | 'image' | 'quote' | 'callout' | 'divider' | 'cta';
export type BlogImageLayout = 'FULL' | 'CENTER' | 'LEFT' | 'RIGHT' | 'GALLERY_2';

export interface BlogBlock {
  id: string;
  type: BlogBlockType;
  level?: 1 | 2 | 3;
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string;
  fontStyle?: 'normal' | 'italic';
  textDecoration?: 'none' | 'underline';
  textColor?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  imageUrl?: string;
  imageUrl2?: string;
  imageLayout?: BlogImageLayout;
  imageHeight?: number;
  borderRadius?: number;
  caption?: string;
  sideText?: string;
  ctaLabel?: string;
  ctaUrl?: string;
}

export interface BlogThemeConfig {
  fontFamily?: string;
  baseFontSize?: number;
  maxWidth?: 'standard' | 'wide' | 'editorial';
  accentColor?: string;
}

export interface BlogPackageSpec {
  code: string;
  name: string;
  priceVnd: number;
  featured: boolean;
  badge?: string;
  description?: string;
}

export interface BlogCategorySpec {
  code: string;
  label: string;
  description?: string;
}

export interface BlogPricingConfig {
  id?: number;
  standardPostFeeVnd: number;
  featuredPostFeeVnd: number;
  packagesJson: string;
  categoriesJson: string;
  bankId: string;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  requireAgentPayment: boolean;
  requireAdminApproval: boolean;
  updatedBy?: string;
  updatedAt?: string;
}

export interface BlogPost {
  id: number;
  slug: string;
  title: string;
  summary?: string;
  coverImageUrl?: string;
  category: string;
  tags?: string;
  blocksJson?: string;
  themeConfigJson?: string;
  authorUsername: string;
  authorName?: string;
  authorRole: 'ADMIN' | 'AGENT' | string;
  propertyId?: number | null;
  propertyName?: string;
  city?: string;
  status: 'DRAFT' | 'PENDING_PAYMENT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'REJECTED' | 'HIDDEN' | string;
  isFeatured?: boolean;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  publishedAt?: string;
  isPaidPost?: boolean;
  packageCode?: string;
  packageName?: string;
  feeAmount?: number;
  paymentStatus?: 'FREE_ADMIN' | 'UNPAID' | 'WAITING_VERIFY' | 'PAID' | 'REFUNDED' | string;
  paymentOrderCode?: string;
  paymentReference?: string;
  paymentQrUrl?: string;
  paidAt?: string;
  viewCount?: number;
  readTimeMinutes?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface BlogAnalytics {
  totalPosts: number;
  publishedCount: number;
  pendingReviewCount: number;
  pendingPaymentCount: number;
  draftCount: number;
  rejectedCount: number;
  agentPostsCount: number;
  totalViews: number;
  paidRevenueVnd: number;
}

@Injectable({ providedIn: 'root' })
export class BlogService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/blog`;

  resolveMediaUrl(url?: string | null): string {
    if (!url) return '';
    const trimmed = url.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:')) {
      return trimmed;
    }
    if (trimmed.startsWith('/api/v1/')) {
      return `${environment.apiUrl.replace(/\/api\/v1$/, '')}${trimmed}`;
    }
    return trimmed;
  }

  parseBlocks(blocksJson?: string): BlogBlock[] {
    if (!blocksJson) return [];
    try {
      const parsed = JSON.parse(blocksJson);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  parseThemeConfig(themeJson?: string): BlogThemeConfig {
    if (!themeJson) return { fontFamily: 'Inter, sans-serif', baseFontSize: 16, maxWidth: 'standard', accentColor: '#4f46e5' };
    try {
      return { fontFamily: 'Inter, sans-serif', baseFontSize: 16, maxWidth: 'standard', accentColor: '#4f46e5', ...JSON.parse(themeJson) };
    } catch {
      return { fontFamily: 'Inter, sans-serif', baseFontSize: 16, maxWidth: 'standard', accentColor: '#4f46e5' };
    }
  }

  parsePackages(cfg?: BlogPricingConfig | null): BlogPackageSpec[] {
    if (!cfg?.packagesJson) return [];
    try {
      const arr = JSON.parse(cfg.packagesJson);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  parseCategories(cfg?: BlogPricingConfig | null): BlogCategorySpec[] {
    const defaults: BlogCategorySpec[] = [
      { code: 'NEWS', label: 'Tin tức Sàn' },
      { code: 'TRAVEL_GUIDE', label: 'Cẩm nang Du lịch' },
      { code: 'DESTINATION', label: 'Khám phá Điểm đến' },
      { code: 'PROMOTION', label: 'Ưu đãi & Sự kiện' },
      { code: 'PARTNER_SPOTLIGHT', label: 'Câu chuyện Đối tác' }
    ];
    if (!cfg?.categoriesJson) return defaults;
    try {
      const arr = JSON.parse(cfg.categoriesJson);
      return Array.isArray(arr) && arr.length > 0 ? arr : defaults;
    } catch {
      return defaults;
    }
  }

  // Public Storefront
  getPublicPosts(params?: { category?: string; keyword?: string; featuredOnly?: boolean; limit?: number }): Observable<BlogPost[]> {
    let hp = new HttpParams();
    if (params?.category && params.category !== 'ALL') hp = hp.set('category', params.category);
    if (params?.keyword) hp = hp.set('keyword', params.keyword);
    if (params?.featuredOnly) hp = hp.set('featuredOnly', 'true');
    if (params?.limit) hp = hp.set('limit', String(params.limit));
    return this.http.get<BlogPost[]>(`${this.baseUrl}/public/posts`, { params: hp });
  }

  getPublicPostBySlug(slug: string): Observable<BlogPost> {
    return this.http.get<BlogPost>(`${this.baseUrl}/public/posts/${encodeURIComponent(slug)}`);
  }

  getConfig(): Observable<BlogPricingConfig> {
    return this.http.get<BlogPricingConfig>(`${this.baseUrl}/config`);
  }

  uploadImage(file: File): Observable<{ url: string; filename: string; size: number }> {
    const fd = new FormData();
    fd.append('file', file);
    return this.http.post<{ url: string; filename: string; size: number }>(`${this.baseUrl}/media/upload`, fd);
  }

  // Admin Portal
  listAdminPosts(params?: { status?: string; authorRole?: string; category?: string; keyword?: string }): Observable<BlogPost[]> {
    let hp = new HttpParams();
    if (params?.status && params.status !== 'ALL') hp = hp.set('status', params.status);
    if (params?.authorRole && params.authorRole !== 'ALL') hp = hp.set('authorRole', params.authorRole);
    if (params?.category && params.category !== 'ALL') hp = hp.set('category', params.category);
    if (params?.keyword) hp = hp.set('keyword', params.keyword);
    return this.http.get<BlogPost[]>(`${this.baseUrl}/admin/posts`, { params: hp });
  }

  getAdminAnalytics(): Observable<BlogAnalytics> {
    return this.http.get<BlogAnalytics>(`${this.baseUrl}/admin/analytics`);
  }

  updateAdminConfig(payload: any): Observable<BlogPricingConfig> {
    return this.http.put<BlogPricingConfig>(`${this.baseUrl}/admin/config`, payload);
  }

  createAdminPost(payload: any): Observable<BlogPost> {
    return this.http.post<BlogPost>(`${this.baseUrl}/admin/posts`, payload);
  }

  updateAdminPost(id: number, payload: any): Observable<BlogPost> {
    return this.http.put<BlogPost>(`${this.baseUrl}/admin/posts/${id}`, payload);
  }

  approvePost(id: number, isFeatured?: boolean): Observable<BlogPost> {
    return this.http.put<BlogPost>(`${this.baseUrl}/admin/posts/${id}/approve`, isFeatured !== undefined ? { isFeatured } : {});
  }

  rejectPost(id: number, reason: string): Observable<BlogPost> {
    return this.http.put<BlogPost>(`${this.baseUrl}/admin/posts/${id}/reject`, { reason });
  }

  toggleFeatured(id: number): Observable<BlogPost> {
    return this.http.put<BlogPost>(`${this.baseUrl}/admin/posts/${id}/toggle-featured`, {});
  }

  toggleVisibility(id: number): Observable<BlogPost> {
    return this.http.put<BlogPost>(`${this.baseUrl}/admin/posts/${id}/toggle-visibility`, {});
  }

  deleteAdminPost(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/admin/posts/${id}`);
  }

  // Agent Portal
  listAgentMyPosts(username?: string): Observable<BlogPost[]> {
    let hp = new HttpParams();
    if (username) hp = hp.set('username', username);
    return this.http.get<BlogPost[]>(`${this.baseUrl}/agent/posts/my`, { params: hp });
  }

  createAgentPost(payload: any): Observable<BlogPost> {
    return this.http.post<BlogPost>(`${this.baseUrl}/agent/posts`, payload);
  }

  updateAgentPost(id: number, payload: any): Observable<BlogPost> {
    return this.http.put<BlogPost>(`${this.baseUrl}/agent/posts/${id}`, payload);
  }

  initiateAgentPayment(id: number, packageCode: string, authorUsername?: string): Observable<BlogPost> {
    return this.http.post<BlogPost>(`${this.baseUrl}/agent/posts/${id}/initiate-payment`, { packageCode, authorUsername });
  }

  submitAgentReview(id: number, paymentReference: string, authorUsername?: string): Observable<BlogPost> {
    return this.http.post<BlogPost>(`${this.baseUrl}/agent/posts/${id}/submit-review`, { paymentReference, authorUsername });
  }

  deleteAgentPost(id: number, username?: string): Observable<any> {
    let hp = new HttpParams();
    if (username) hp = hp.set('username', username);
    return this.http.delete(`${this.baseUrl}/agent/posts/${id}`, { params: hp });
  }
}
