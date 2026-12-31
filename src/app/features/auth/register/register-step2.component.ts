
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { RegisterStateService } from './services/register-state.service';
import { ToastService } from '../../../core/services/toast.service';
import { LocationPickerComponent } from '../../../shared/components/location-picker/location-picker';
import { LocationSelection } from '../../../core/services/location.service';

@Component({
  selector: 'app-register-step2',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, LocationPickerComponent],
  styleUrl: './register.css',
  templateUrl: './register-step2.component.html'
})
export class RegisterStep2Component {
  private readonly router = inject(Router);
  readonly state = inject(RegisterStateService);
  private readonly toastService = inject(ToastService);

  propertyTypes = [
    { code: 'HOTEL', icon: 'fa-hotel', title: 'Khách Sạn', badge: 'Hotel', desc: 'Khách sạn thương mại, Boutique, Resort' },
    { code: 'HOMESTAY', icon: 'fa-house-chimney-window', title: 'Homestay & Villa', badge: 'Villa', desc: 'Biệt thự nghỉ dưỡng, Homestay nguyên căn' },
    { code: 'RENTAL_HOUSE', icon: 'fa-building', title: 'Nhà Thuê & Căn Hộ', badge: 'Apartment', desc: 'Tòa nhà căn hộ, Nhà trọ dịch vụ cao cấp' },
    { code: 'RESTAURANT', icon: 'fa-utensils', title: 'Nhà Hàng & Lưu Trú', badge: 'Motel', desc: 'Khu tổ hợp dịch vụ ăn uống & phòng nghỉ' }
  ];

  selectPropertyType(code: string): void {
    this.state.registerForm.patchValue({ propertyType: code });
  }

  onLocationSelected(sel: LocationSelection): void {
    this.state.registerForm.patchValue({
      city: sel.provinceShortName || sel.provinceName || '',
      address: sel.fullAddress || ''
    });
    this.state.registerForm.get('city')?.markAsDirty();
    this.state.registerForm.get('address')?.markAsDirty();
  }

  goToPrevStep(): void {
    this.router.navigate(['/auth/register/host/step-1']);
  }

  goToNextStep(): void {
    const f = this.state.registerForm;
    let hasError = false;

    const requiredStep2 = ['propertyName', 'propertyType', 'city', 'address'];
    requiredStep2.forEach(field => {
      const control = f.get(field);
      if (control?.invalid) {
        control.markAsTouched();
        control.markAsDirty();
        hasError = true;
      }
    });

    if (hasError) {
      this.toastService.error('⚠️ Vui lòng điền đúng thông tin Cơ Sở ở Bước 2!');
      return;
    }
    
    this.router.navigate(['/auth/register/host/step-3']);
  }
}
