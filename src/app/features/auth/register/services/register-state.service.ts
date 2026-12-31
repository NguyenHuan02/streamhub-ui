import { Injectable, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { environment } from '../../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class RegisterStateService {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);

  readonly accountType = signal<'AGENT' | 'USER'>('AGENT');
  readonly isLoading = signal<boolean>(false);
  readonly registrationSuccess = signal<boolean>(false);
  readonly registeredEmail = signal<string>('');
  readonly errorMessage = signal<string | null>(null);

  readonly availableFacilities = [
    'Wifi 5G Siêu Tốc', 'Điều Hòa 2 Chiều', 'Smart TV (Netflix/Youtube)', 'Tủ Lạnh Minibar',
    'Bình Tắm Nóng Lạnh', 'Máy Sấy Tóc & Bàn Ủi', 'Ban Công / View Đẹp', 'Bồn Tắm Sục (Jacuzzi)',
    'Khóa Cửa Thông Minh', 'Lễ Tân & Bảo Vệ 24/7', 'Thang Máy Hiện Đại', 'Bãi Đỗ Xe (Ô tô & Xe máy)',
    'Dọn Phòng Hằng Ngày', 'Dịch Vụ Giặt Ủi', 'Đưa Đón Sân Bay', 'Cho Thuê Xe Gắn Máy',
    'Bữa Sáng Miễn Phí (Buffet)', 'Nhà Hàng & Quầy Bar', 'Hồ Bơi / Bể Bơi Vô Cực',
    'Phòng Gym & Fitness', 'Khu Vui Chơi Trẻ Em', 'Sân Vườn & Khu BBQ', 'Cho Phép Mang Thú Cưng'
  ];

  readonly selectedFacilities = signal<Set<string>>(
    new Set(['Wifi 5G Siêu Tốc', 'Điều Hòa 2 Chiều', 'Bãi Đỗ Xe (Ô tô & Xe máy)', 'Lễ Tân & Bảo Vệ 24/7', 'Thang Máy Hiện Đại'])
  );
  readonly termsAccepted = signal<boolean>(false);
  readonly showPassword = signal<boolean>(false);

  readonly registerForm: FormGroup = this.fb.group({
    username: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    firstName: ['', [Validators.required]],
    lastName: ['', [Validators.required]],
    phoneNumber: ['', [Validators.required, Validators.pattern(/^[0-9]{10,11}$/)]],
    birthDate: ['1995-01-01', [Validators.required]],
    propertyName: ['', [Validators.required]],
    propertyType: ['HOTEL', [Validators.required]],
    city: ['', [Validators.required]],
    address: ['', [Validators.required]],
    propertyPhone: [''],
    totalRooms: [10, [Validators.min(1)]],
    description: ['']
  });

  resetState(): void {
    this.registerForm.reset({ propertyType: 'HOTEL', totalRooms: 10, birthDate: '1995-01-01' });
    this.selectedFacilities.set(new Set(['Wifi 5G Siêu Tốc', 'Điều Hòa 2 Chiều', 'Bãi Đỗ Xe (Ô tô & Xe máy)', 'Lễ Tân & Bảo Vệ 24/7', 'Thang Máy Hiện Đại']));
    this.termsAccepted.set(false);
    this.registrationSuccess.set(false);
    this.errorMessage.set(null);
  }

  setAccountType(type: 'AGENT' | 'USER'): void {
    this.accountType.set(type);
    if (type === 'USER') {
      this.registerForm.get('propertyName')?.clearValidators();
      this.registerForm.get('address')?.clearValidators();
      this.registerForm.get('city')?.clearValidators();
    } else {
      this.registerForm.get('propertyName')?.setValidators([Validators.required]);
      this.registerForm.get('address')?.setValidators([Validators.required]);
      this.registerForm.get('city')?.setValidators([Validators.required]);
    }
    this.registerForm.get('propertyName')?.updateValueAndValidity();
    this.registerForm.get('address')?.updateValueAndValidity();
    this.registerForm.get('city')?.updateValueAndValidity();
  }

  toggleFacility(facility: string): void {
    this.selectedFacilities.update(set => {
      const next = new Set(set);
      if (next.has(facility)) next.delete(facility);
      else next.add(facility);
      return next;
    });
  }

  getFieldError(fieldName: string): string | null {
    const control = this.registerForm.get(fieldName);
    if (!control || !control.invalid || !(control.dirty || control.touched)) return null;
    const errors = control.errors;
    if (!errors) return null;
    if (errors['required']) {
      switch (fieldName) {
        case 'username': return 'Vui lòng nhập Username!';
        case 'email': return 'Vui lòng nhập Email hợp lệ!';
        case 'password': return 'Vui lòng nhập Mật khẩu!';
        case 'firstName': return 'Vui lòng nhập Tên!';
        case 'lastName': return 'Vui lòng nhập Họ!';
        case 'phoneNumber': return 'Vui lòng nhập số điện thoại!';
        case 'propertyName': return 'Vui lòng nhập tên khách sạn / cơ sở lưu trú!';
        case 'address': return 'Vui lòng nhập địa chỉ cụ thể của cơ sở!';
        case 'city': return 'Vui lòng nhập tỉnh / thành phố!';
        default: return 'Trường này là bắt buộc!';
      }
    }
    if (errors['minlength']) return `Độ dài tối thiểu phải từ ${errors['minlength'].requiredLength} ký tự trở lên!`;
    if (errors['email']) return 'Email không hợp lệ (Ví dụ: host@smartstay.vn)';
    if (errors['pattern'] && fieldName === 'phoneNumber') return 'Số điện thoại phải gồm 10-11 chữ số (Ví dụ: 0901234567)';
    if (errors['min'] && fieldName === 'totalRooms') return 'Quy mô phòng tối thiểu phải từ 1 phòng!';
    return 'Dữ liệu nhập vào chưa hợp lệ!';
  }

  submitRegistration(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      this.toastService.error('Vui lòng điền đầy đủ các trường thông tin bắt buộc!');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    const formVal = this.registerForm.value;
    const isAgent = this.accountType() === 'AGENT';

    const userPayload = {
      username: formVal.username.trim(),
      email: formVal.email.trim(),
      password: formVal.password,
      firstName: formVal.firstName.trim(),
      lastName: formVal.lastName.trim(),
      phoneNumber: formVal.phoneNumber.trim(),
      birthDate: formVal.birthDate,
      role: 'USER',
      subRole: isAgent ? 'PENDING_AGENT' : 'USER',
      propertyName: isAgent ? formVal.propertyName.trim() : undefined
    };

    this.authService.register(userPayload).subscribe({
      next: (res) => {
        const createdUser = res.user;
        const uname = createdUser.username || formVal.username;

        if (isAgent) {
          const propertyPayload = {
            name: formVal.propertyName.trim(),
            propertyType: formVal.propertyType,
            address: formVal.address.trim(),
            city: formVal.city.trim(),
            phone: formVal.propertyPhone || formVal.phoneNumber,
            totalRooms: Number(formVal.totalRooms) || 10,
            description: formVal.description,
            agentId: createdUser.id
          };

          this.http.post<any>(environment.apiUrl + '/stay-manager/properties', propertyPayload).subscribe({
            next: (createdProp) => {
              const propId = createdProp?.id;
              const facilities = Array.from(this.selectedFacilities());

              if (propId && facilities.length > 0) {
                const amenitiesList = facilities.map(name => ({
                  name: name,
                  propertyId: propId,
                  category: 'GENERAL'
                }));
                this.http.post(`${environment.apiUrl}/stay-manager/amenities/batch?propertyId=${propId}`, amenitiesList).subscribe({
                  next: () => console.log(`Saved ${facilities.length} amenities for property ${propId}`),
                  error: (err) => console.error('Failed to save amenities batch', err)
                });
              }

              if (createdUser && createdUser.id && propId) {
                this.http.put(`${environment.apiUrl}/users/${createdUser.id}`, { 
                  propertyId: propId, 
                  propertyName: formVal.propertyName.trim() 
                }).subscribe({
                  next: () => {
                    const current = this.authService.currentUserSignal();
                    if (current && current.id === createdUser.id) {
                      this.authService.updateCurrentUserSignal({
                        ...current,
                        propertyId: propId,
                        propertyName: formVal.propertyName.trim()
                      });
                    }
                  }
                });
              }

              const upgradePayload = {
                username: formVal.username.trim(),
                fullName: `${formVal.firstName.trim()} ${formVal.lastName.trim()}`,
                email: formVal.email.trim(),
                channelName: formVal.propertyName.trim(),
                propertyName: formVal.propertyName.trim(),
                propertyId: propId ? propId.toString() : '',
                city: formVal.city.trim(),
                reason: `Đăng ký cơ sở: ${formVal.propertyName.trim()} (${formVal.city.trim()}) - Địa chỉ: ${formVal.address.trim()} - Quy mô: ${formVal.totalRooms || 10} phòng.`
              };
              this.http.post<any>(environment.apiUrl + '/users/upgrade-requests', upgradePayload).subscribe();

              this.notificationService.sendNotification({
                recipientUsername: 'admin',
                title: '🏨 Đơn Đăng Ký Cơ Sở Mới',
                message: `"${formVal.propertyName.trim()}" (${formVal.city.trim()}) — Chủ: ${formVal.firstName.trim()} ${formVal.lastName.trim()} — đang chờ duyệt lên sàn.`,
                type: 'HOST_REQUEST',
                icon: 'fas fa-hotel text-amber-500',
                bgClass: 'bg-amber-500 bg-opacity-20',
                targetUrl: '/admin/requests'
              });

              this.isLoading.set(false);
              this.registeredEmail.set(formVal.email.trim());
              this.registrationSuccess.set(true);
            },
            error: () => {
              this.isLoading.set(false);
              this.registeredEmail.set(formVal.email.trim());
              this.registrationSuccess.set(true);
            }
          });
        } else {
          this.isLoading.set(false);
          this.toastService.success(`🎉 Đăng ký tài khoản ${uname} thành công!`);
          this.router.navigate(['/']);
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        const errText = err.error?.message || err.error || 'Đăng ký thất bại. Vui lòng kiểm tra lại.';
        this.errorMessage.set(errText);
        this.toastService.error(errText);
      }
    });
  }
}
