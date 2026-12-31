import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../../core/services/toast.service';
import { AuthService } from '../../../core/services/auth.service';

interface FooterLinkItem {
  label: string;
  agentLabel?: string;
  route: string;
  queryParams?: Record<string, string>;
  hideForAgent?: boolean;
}

interface FooterColumn {
  title: string;
  links: FooterLinkItem[];
}

@Component({
  selector: 'app-site-footer',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <footer class="ssf-footer">
      <div class="ssf-inner">

        <!-- Top Compact Brand + Newsletter Strip -->
        <div class="ssf-top-strip">
          <div class="ssf-brand-block">
            <a routerLink="/" class="ssf-brand">
              <span class="ssf-brand-ico"><i class="fas fa-hotel"></i></span>
              <div>
                <div class="ssf-brand-name">Smart<strong>Stay</strong></div>
                <div class="ssf-brand-tagline">Nền tảng Lưu trú &amp; Đặt phòng Thông minh tại Việt Nam</div>
              </div>
            </a>
          </div>

          <form class="ssf-newsletter" (ngSubmit)="subscribeNewsletter()">
            <div class="ssf-news-label">
              <i class="far fa-envelope"></i>
              <span>Nhận ưu đãi chọn lọc &amp; cẩm nang du lịch hàng tuần</span>
            </div>
            <div class="ssf-news-form">
              <input
                type="email"
                name="newsletterEmail"
                class="ssf-news-input"
                [ngModel]="email()"
                (ngModelChange)="email.set($event)"
                placeholder="Nhập địa chỉ email của bạn..."
                aria-label="Email nhận ưu đãi" />
              <button type="submit" class="ssf-news-btn">
                <span>Đăng ký</span>
                <i class="fas fa-arrow-right"></i>
              </button>
            </div>
          </form>
        </div>

        <!-- Main 5-Column Booking-Style Structured Directory -->
        <nav class="ssf-columns" aria-label="Liên kết chân trang SmartStay">
          <div class="ssf-col" *ngFor="let col of visibleColumns()">
            <h6 class="ssf-col-title">{{ col.title }}</h6>
            <ul class="ssf-col-list">
              <li *ngFor="let item of col.links">
                <a
                  class="ssf-link"
                  [routerLink]="item.route"
                  [queryParams]="item.queryParams || null">
                  {{ item.label }}
                </a>
              </li>
            </ul>
          </div>
        </nav>

        <!-- Trust, Payment & Locale Strip -->
        <div class="ssf-meta-strip">
          <div class="ssf-trust-pills">
            <span class="ssf-pill"><i class="fas fa-shield-halved"></i> Thanh toán 100% Online an toàn</span>
            <span class="ssf-pill"><i class="fas fa-qrcode"></i> VietQR · VNPay · MoMo</span>
            <span class="ssf-pill"><i class="fas fa-headset"></i> CSKH Trực tuyến 24/7 · 1900 6868</span>
          </div>

          <div class="ssf-locale-social">
            <span class="ssf-locale-chip"><i class="fas fa-globe"></i> Tiếng Việt · VND (₫)</span>
            <div class="ssf-socials">
              <a routerLink="/info/contact" class="ssf-social-btn" title="Liên hệ Facebook SmartStay" aria-label="Facebook">
                <i class="fab fa-facebook-f"></i>
              </a>
              <a routerLink="/info/contact" class="ssf-social-btn" title="Instagram SmartStay" aria-label="Instagram">
                <i class="fab fa-instagram"></i>
              </a>
              <a routerLink="/blog" class="ssf-social-btn" title="Tạp chí SmartStay" aria-label="SmartStay Journal">
                <i class="fas fa-newspaper"></i>
              </a>
              <a routerLink="/support" class="ssf-social-btn" title="Trung tâm CSKH Trực tuyến" aria-label="CSKH">
                <i class="fas fa-headset"></i>
              </a>
            </div>
          </div>
        </div>

        <!-- Legal Copyright Bottom Bar -->
        <div class="ssf-bottom">
          <div class="ssf-copy">
            Bản quyền © 2026 <strong>SmartStay Enterprise Platform</strong>. Bảo lưu mọi quyền.
            SmartStay là nền tảng kết nối lưu trú trực tuyến và vận hành khách sạn thông minh tại Việt Nam.
          </div>
          <div class="ssf-bottom-links">
            <a routerLink="/info/terms">Điều khoản</a>
            <a routerLink="/info/privacy">Bảo mật</a>
            <a routerLink="/info/content-guidelines">Báo cáo nội dung</a>
            <a routerLink="/info/contact">Liên hệ</a>
          </div>
        </div>

      </div>
    </footer>
  `,
  styles: [`
    :host {
      display: block;
    }

    .ssf-footer {
      background: #0f172a !important;
      color: #cbd5e1 !important;
      border-top: 1px solid rgba(148, 163, 184, 0.16);
      font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Plus Jakarta Sans', 'Segoe UI', sans-serif;
    }

    .ssf-inner {
      max-width: 1280px;
      margin: 0 auto;
      padding: 44px 24px 28px;
    }

    /* Top Strip */
    .ssf-top-strip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 24px;
      padding-bottom: 30px;
      margin-bottom: 32px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.16);
    }

    .ssf-brand {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      text-decoration: none;
    }

    .ssf-brand-ico {
      width: 40px;
      height: 40px;
      border-radius: 11px;
      background: #4f46e5;
      color: #ffffff !important;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.05rem;
      flex-shrink: 0;
    }

    .ssf-brand-ico i {
      color: #ffffff !important;
    }

    .ssf-brand-name {
      font-size: 1.2rem;
      font-weight: 500;
      color: #ffffff !important;
      letter-spacing: -0.02em;
      line-height: 1.2;
    }

    .ssf-brand-name strong {
      font-weight: 800;
      color: #ffffff !important;
    }

    .ssf-brand-tagline {
      font-size: 0.78rem;
      color: #94a3b8 !important;
      margin-top: 2px;
    }

    .ssf-newsletter {
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: min(420px, 100%);
    }

    .ssf-news-label {
      display: flex;
      align-items: center;
      gap: 7px;
      font-size: 0.78rem;
      font-weight: 600;
      color: #e2e8f0 !important;
    }

    .ssf-news-label i,
    .ssf-news-label span {
      color: #e2e8f0 !important;
    }

    .ssf-news-form {
      display: flex;
      gap: 8px;
    }

    .ssf-news-input {
      flex: 1;
      min-width: 0;
      padding: 9px 14px;
      border-radius: 10px;
      border: 1px solid rgba(148, 163, 184, 0.28);
      background: rgba(30, 41, 59, 0.9) !important;
      color: #ffffff !important;
      font-size: 0.84rem;
      outline: none;
      transition: border-color 0.16s ease, box-shadow 0.16s ease;
    }

    .ssf-news-input::placeholder {
      color: #94a3b8 !important;
    }

    .ssf-news-input:focus {
      border-color: #818cf8;
      box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.25);
    }

    .ssf-news-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 9px 16px;
      border-radius: 10px;
      border: 1px solid #4f46e5;
      background: #4f46e5 !important;
      color: #ffffff !important;
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.16s ease;
    }

    .ssf-news-btn span,
    .ssf-news-btn i {
      color: #ffffff !important;
    }

    .ssf-news-btn:hover {
      background: #4338ca !important;
    }

    /* 5-Column Directory Grid */
    .ssf-columns {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 28px 22px;
      padding-bottom: 34px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.16);
    }

    .ssf-col-title {
      font-size: 0.84rem;
      font-weight: 700;
      color: #ffffff !important;
      letter-spacing: -0.01em;
      margin: 0 0 13px 0;
    }

    .ssf-col-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }

    .ssf-link {
      display: inline-block;
      font-size: 0.81rem;
      line-height: 1.45;
      color: #cbd5e1 !important;
      text-decoration: none;
      transition: color 0.15s ease, transform 0.15s ease;
    }

    .ssf-link:hover {
      color: #ffffff !important;
      text-decoration: underline;
      text-underline-offset: 3px;
      text-decoration-color: rgba(165, 180, 252, 0.65);
    }

    /* Trust & Locale Meta Strip */
    .ssf-meta-strip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 14px;
      padding: 20px 0;
      border-bottom: 1px solid rgba(148, 163, 184, 0.14);
    }

    .ssf-trust-pills {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }

    .ssf-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 11px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(148, 163, 184, 0.2);
      font-size: 0.75rem;
      font-weight: 600;
      color: #e2e8f0 !important;
    }

    .ssf-pill i {
      color: #a5b4fc !important;
      font-size: 0.74rem;
    }

    .ssf-locale-social {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .ssf-locale-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.76rem;
      font-weight: 600;
      color: #cbd5e1 !important;
    }

    .ssf-locale-chip i {
      color: #94a3b8 !important;
    }

    .ssf-socials {
      display: flex;
      align-items: center;
      gap: 7px;
    }

    .ssf-social-btn {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(148, 163, 184, 0.2);
      color: #e2e8f0 !important;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.8rem;
      text-decoration: none;
      transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease;
    }

    .ssf-social-btn i {
      color: inherit !important;
    }

    .ssf-social-btn:hover {
      background: #4f46e5;
      border-color: #4f46e5;
      color: #ffffff !important;
    }

    /* Legal Bottom Bar */
    .ssf-bottom {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding-top: 18px;
      font-size: 0.76rem;
      color: #94a3b8 !important;
    }

    .ssf-copy,
    .ssf-copy strong {
      color: #94a3b8 !important;
    }

    .ssf-copy strong {
      color: #e2e8f0 !important;
    }

    .ssf-bottom-links {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
    }

    .ssf-bottom-links a {
      color: #cbd5e1 !important;
      text-decoration: none;
      font-weight: 500;
    }

    .ssf-bottom-links a:hover {
      color: #ffffff !important;
      text-decoration: underline;
    }

    @media (max-width: 1080px) {
      .ssf-columns {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }

    @media (max-width: 680px) {
      .ssf-inner {
        padding: 34px 16px 24px;
      }
      .ssf-columns {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 24px 16px;
      }
      .ssf-newsletter {
        width: 100%;
        min-width: 0;
      }
    }

    @media (max-width: 440px) {
      .ssf-columns {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class SiteFooterComponent {
  private readonly toast = inject(ToastService);
  private readonly authService = inject(AuthService);
  readonly email = signal<string>('');

  private readonly rawColumns: FooterColumn[] = [
    {
      title: 'Hỗ trợ',
      links: [
        { label: 'Quản lý các chuyến đi của bạn', route: '/profile', queryParams: { tab: 'bookings' } },
        { label: 'Liên hệ Dịch vụ Khách hàng', route: '/support' },
        { label: 'Khiếu nại & Hoàn tiền Online', route: '/support', queryParams: { new: '1', type: 'REFUND_CLAIM' } },
        { label: 'Trung tâm thông tin bảo mật', route: '/info/security-center' }
      ]
    },
    {
      title: 'Khám phá thêm',
      links: [
        { label: 'Chương trình khách hàng thân thiết VIP', route: '/profile', queryParams: { tab: 'vip' } },
        { label: 'Ưu đãi theo mùa và dịp lễ', route: '/info/seasonal-deals' },
        { label: 'Bài viết về du lịch', route: '/blog' },
        { label: 'SmartStay dành cho Doanh nghiệp', route: '/info/business' },
        { label: 'Traveller Review Awards', route: '/info/awards' },
        { label: 'Tìm kiếm Khách sạn & Resort', route: '/search', queryParams: { propertyType: 'HOTEL' } },
        { label: 'Khám phá Homestay & Căn hộ', route: '/search', queryParams: { propertyType: 'HOMESTAY' } },
        { label: 'SmartStay dành cho Đại lý Du lịch', route: '/info/travel-agents' }
      ]
    },
    {
      title: 'Điều khoản và cài đặt',
      links: [
        { label: 'Chính sách Bảo mật', route: '/info/privacy' },
        { label: 'Điều khoản dịch vụ', route: '/info/terms' },
        { label: 'Chính sách về Khả năng tiếp cận', route: '/info/accessibility' },
        { label: 'Tranh chấp đối tác', route: '/info/partner-dispute' },
        { label: 'Chính sách chống lao động cưỡng bức', route: '/info/modern-slavery' },
        { label: 'Chính sách về Quyền con người', route: '/info/human-rights' }
      ]
    },
    {
      title: 'Dành cho đối tác',
      links: [
        { label: 'Đăng nhập vào trang Agent Portal', agentLabel: 'Mở trang Agent Portal', route: '/agent' },
        { label: 'Trợ giúp đối tác', route: '/info/partner-help' },
        { label: 'Đăng chỗ nghỉ của Quý vị', route: '/auth/register/host/step-1', hideForAgent: true },
        { label: 'Nâng cấp tài khoản Chủ sở hữu', route: '/profile', queryParams: { tab: 'partner' }, hideForAgent: true },
        { label: 'Trở thành đối tác phân phối', route: '/info/affiliate-partner', hideForAgent: true }
      ]
    },
    {
      title: 'Về chúng tôi',
      links: [
        { label: 'Về SmartStay', route: '/info/about' },
        { label: 'Chúng tôi hoạt động như thế nào', route: '/info/how-we-work' },
        { label: 'Du lịch bền vững', route: '/info/sustainability' },
        { label: 'Truyền thông', route: '/info/press' },
        { label: 'Cơ hội việc làm', route: '/info/careers' },
        { label: 'Quan hệ cổ đông', route: '/info/investors' },
        { label: 'Liên hệ công ty', route: '/info/contact' },
        { label: 'Hướng dẫn và báo cáo nội dung', route: '/info/content-guidelines' }
      ]
    }
  ];

  readonly visibleColumns = computed<FooterColumn[]>(() => {
    const isAgent = this.authService.isAgent();
    return this.rawColumns.map(col => ({
      title: col.title,
      links: col.links
        .filter(item => !(isAgent && item.hideForAgent))
        .map(item => ({
          ...item,
          label: isAgent && item.agentLabel ? item.agentLabel : item.label
        }))
    }));
  });

  subscribeNewsletter(): void {
    const val = this.email().trim();
    if (!val || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      this.toast.error('Vui lòng nhập địa chỉ email hợp lệ để nhận ưu đãi SmartStay.');
      return;
    }
    this.email.set('');
    this.toast.success(`Đã đăng ký nhận ưu đãi SmartStay cho ${val}!`);
  }
}
