
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { RegisterStateService } from './services/register-state.service';

@Component({
  selector: 'app-register-step3',
  standalone: true,
  imports: [CommonModule],
  styleUrl: './register.css',
  templateUrl: './register-step3.component.html'
})
export class RegisterStep3Component {
  private readonly router = inject(Router);
  readonly state = inject(RegisterStateService);

  readonly amenityCategories = [
    {
      categoryName: 'Tiện nghi phòng nghỉ cốt lõi',
      categoryIcon: 'fa-bed',
      items: [
        { name: 'Wifi 5G Siêu Tốc', icon: 'fa-wifi' },
        { name: 'Điều Hòa 2 Chiều', icon: 'fa-snowflake' },
        { name: 'Smart TV (Netflix/Youtube)', icon: 'fa-tv' },
        { name: 'Tủ Lạnh Minibar', icon: 'fa-wine-bottle' },
        { name: 'Bình Tắm Nóng Lạnh', icon: 'fa-bath' },
        { name: 'Máy Sấy Tóc & Bàn Ủi', icon: 'fa-shirt' },
        { name: 'Ban Công / View Đẹp', icon: 'fa-mountain-sun' },
        { name: 'Bồn Tắm Sục (Jacuzzi)', icon: 'fa-hot-tub-person' },
        { name: 'Khóa Cửa Thông Minh', icon: 'fa-key' }
      ]
    },
    {
      categoryName: 'Dịch vụ lưu trú & Vận hành',
      categoryIcon: 'fa-bell-concierge',
      items: [
        { name: 'Lễ Tân & Bảo Vệ 24/7', icon: 'fa-shield-halved' },
        { name: 'Thang Máy Hiện Đại', icon: 'fa-elevator' },
        { name: 'Bãi Đỗ Xe (Ô tô & Xe máy)', icon: 'fa-square-parking' },
        { name: 'Dọn Phòng Hằng Ngày', icon: 'fa-broom' },
        { name: 'Dịch Vụ Giặt Ủi', icon: 'fa-hands-bubbles' },
        { name: 'Cho Phép Mang Thú Cưng', icon: 'fa-paw' }
      ]
    },
    {
      categoryName: 'Ẩm thực, Giải trí & Thể thao',
      categoryIcon: 'fa-utensils',
      items: [
        { name: 'Bữa Sáng Miễn Phí (Buffet)', icon: 'fa-utensils' },
        { name: 'Nhà Hàng & Quầy Bar', icon: 'fa-martini-glass-citrus' },
        { name: 'Hồ Bơi / Bể Bơi Vô Cực', icon: 'fa-person-swimming' },
        { name: 'Phòng Gym & Fitness', icon: 'fa-dumbbell' },
        { name: 'Khu Vui Chơi Trẻ Em', icon: 'fa-child-reaching' },
        { name: 'Sân Vườn & Khu BBQ', icon: 'fa-fire-burner' }
      ]
    },
    {
      categoryName: 'Di chuyển & Dịch vụ ngoài',
      categoryIcon: 'fa-van-shuttle',
      items: [
        { name: 'Đưa Đón Sân Bay', icon: 'fa-van-shuttle' },
        { name: 'Cho Thuê Xe Gắn Máy', icon: 'fa-motorcycle' }
      ]
    }
  ];

  selectRecommended(): void {
    const recommended = [
      'Wifi 5G Siêu Tốc', 'Điều Hòa 2 Chiều', 'Smart TV (Netflix/Youtube)', 'Tủ Lạnh Minibar',
      'Bình Tắm Nóng Lạnh', 'Lễ Tân & Bảo Vệ 24/7', 'Thang Máy Hiện Đại', 'Bãi Đỗ Xe (Ô tô & Xe máy)',
      'Dọn Phòng Hằng Ngày', 'Bữa Sáng Miễn Phí (Buffet)'
    ];
    this.state.selectedFacilities.set(new Set(recommended));
  }

  selectAll(): void {
    this.state.selectedFacilities.set(new Set(this.state.availableFacilities));
  }

  clearAll(): void {
    this.state.selectedFacilities.set(new Set());
  }

  goToPrevStep(): void {
    this.router.navigate(['/auth/register/host/step-2']);
  }

  goToNextStep(): void {
    this.router.navigate(['/auth/register/host/step-4']);
  }
}
