
import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet, RouterLink, NavigationEnd } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { RegisterStateService } from './services/register-state.service';
import { filter } from 'rxjs/operators';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-register-wrapper',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, ReactiveFormsModule],
  templateUrl: './register-wrapper.component.html',
  styleUrls: ['./register.css']
})
export class RegisterWrapperComponent {
  readonly state = inject(RegisterStateService);
  private readonly router = inject(Router);

  currentUrl = toSignal(
    this.router.events.pipe(filter(e => e instanceof NavigationEnd))
  );

  constructor() {
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd)
    ).subscribe(() => {
      if (typeof window !== 'undefined') {
        setTimeout(() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          const formPanel = document.querySelector('.form-content-panel');
          if (formPanel) {
            formPanel.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }, 220);
      }
    });
  }

  isSuccessPage = computed(() => {
    const url = this.currentUrl()?.url || this.router.url; return url.includes('/success');
  });

  isIndexPage = computed(() => {
    const url = this.currentUrl()?.url || this.router.url; return url.endsWith('/register');
  });

  currentStep = computed(() => {
    const url = this.currentUrl()?.url || this.router.url;
    if (url.includes('step-1')) return 1;
    if (url.includes('step-2')) return 2;
    if (url.includes('step-3')) return 3;
    if (url.includes('step-4')) return 4;
    return 1;
  });

  backToSegmentSelection(): void {
    this.state.resetState();
    this.router.navigate(['/auth/register']);
  }

  getStepHeroImage(): string {
    if (this.state.accountType() === 'USER') {
      return 'url(https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80)';
    }
    switch (this.currentStep()) {
      case 1:
        return 'url(https://images.unsplash.com/photo-1551882547-ff40c0d5f9af?auto=format&fit=crop&w=1200&q=80)';
      case 2:
        return 'url(https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80)';
      case 3:
        return 'url(https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1200&q=80)';
      case 4:
        return 'url(https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80)';
      default:
        return 'url(https://images.unsplash.com/photo-1551882547-ff40c0d5f9af?auto=format&fit=crop&w=1200&q=80)';
    }
  }

  getStepHeroTitle(): string {
    if (this.state.accountType() === 'USER') {
      return 'Trải nghiệm kỳ nghỉ hoàn hảo cùng SmartStay.';
    }
    switch (this.currentStep()) {
      case 1:
        return 'Xác thực & Khởi tạo tài khoản quản trị cơ sở.';
      case 2:
        return 'Xây dựng hồ sơ nhận diện khách sạn chuyên nghiệp.';
      case 3:
        return 'Nâng tầm trải nghiệm khách với tiện ích vượt trội.';
      case 4:
        return 'Kích hoạt tài khoản đối tác & 60 ngày dùng thử 0đ.';
      default:
        return 'Tối đa hóa doanh thu cơ sở lưu trú của bạn.';
    }
  }

  getStepHeroSubtitle(): string {
    if (this.state.accountType() === 'USER') {
      return 'Nhập thông tin cá nhân để nhận hàng ngàn ưu đãi phòng nghỉ & voucher độc quyền mỗi tháng.';
    }
    switch (this.currentStep()) {
      case 1:
        return 'Thiết lập tài khoản cấp cao nhất để toàn quyền điều hành hệ thống phòng, nhân sự và báo cáo tài chính.';
      case 2:
        return 'Định vị thương hiệu cơ sở trên hệ sinh thái SmartStay, kết nối trực tiếp đến hàng triệu du khách.';
      case 3:
        return 'Cơ sở sở hữu danh mục tiện nghi đầy đủ nhận được lượng đặt phòng trực tuyến cao gấp 3 lần.';
      case 4:
        return 'Trải nghiệm toàn diện cổng quản trị Agent Portal, đối soát doanh thu tự động và minh bạch 100%.';
      default:
        return 'Hệ sinh thái công nghệ lưu trú thông minh số 1 Việt Nam.';
    }
  }

  getStepHighlights(): Array<{ icon: string; text: string }> {
    if (this.state.accountType() === 'USER') {
      return [
        { icon: 'fa-check', text: 'Hơn 10.000 điểm lưu trú chất lượng cao trên toàn quốc' },
        { icon: 'fa-bolt', text: 'Đặt phòng hỏa tốc, giữ phòng tức thì trong 30 giây' },
        { icon: 'fa-headset', text: 'Hỗ trợ khách hàng chu đáo, giải quyết sự cố 24/7' }
      ];
    }
    switch (this.currentStep()) {
      case 1:
        return [
          { icon: 'fa-shield-halved', text: 'Bảo mật tài khoản đa lớp, phân quyền quản trị thông minh' },
          { icon: 'fa-bolt', text: 'Kích hoạt ngay lập tức không mất thời gian chờ đợi lâu' },
          { icon: 'fa-user-tie', text: 'Đại diện cơ sở sở hữu toàn quyền quản lý nhân sự & thu chi' }
        ];
      case 2:
        return [
          { icon: 'fa-map-location-dot', text: 'Hiển thị chính xác vị trí cơ sở trên bản đồ du lịch SmartStay' },
          { icon: 'fa-hotel', text: 'Phù hợp mọi mô hình: Khách sạn, Villa, Homestay, Căn hộ' },
          { icon: 'fa-chart-line', text: 'Tối ưu hóa giá bán linh hoạt theo mùa và cuối tuần' }
        ];
      case 3:
        return [
          { icon: 'fa-star', text: 'Tự động đồng bộ 23+ tiện ích tiêu chuẩn vào danh mục bán phòng' },
          { icon: 'fa-tags', text: 'Tạo thẻ đặc quyền hấp dẫn khách du lịch và khách công tác' },
          { icon: 'fa-mobile-screen-button', text: 'Hiển thị trực quan trên ứng dụng đặt phòng của khách' }
        ];
      case 4:
        return [
          { icon: 'fa-gift', text: 'Miễn phí 100% chi phí phần mềm trong 60 ngày đầu tiên' },
          { icon: 'fa-money-bill-transfer', text: 'Đối soát tự động chuyển khoản về tài khoản ngân hàng định kỳ' },
          { icon: 'fa-headset', text: 'Chuyên viên kỹ thuật hướng dẫn tận tình 1-kèm-1' }
        ];
      default:
        return [
          { icon: 'fa-check', text: 'Tiếp cận hàng triệu du khách tiềm năng mỗi tháng' },
          { icon: 'fa-bolt', text: 'Vận hành thông minh, tự động hóa toàn diện' },
          { icon: 'fa-headset', text: 'Đội ngũ kỹ thuật hỗ trợ chuyên nghiệp 24/7' }
        ];
    }
  }
}
