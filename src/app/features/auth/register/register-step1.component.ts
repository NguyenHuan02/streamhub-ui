
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { RegisterStateService } from './services/register-state.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-register-step1',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  styleUrl: './register.css',
  templateUrl: './register-step1.component.html'
})
export class RegisterStep1Component {
  private readonly router = inject(Router);
  readonly state = inject(RegisterStateService);
  private readonly toastService = inject(ToastService);

  isFieldInvalid(fieldName: string): boolean {
    const field = this.state.registerForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  togglePasswordVisibility(): void {
    this.state.showPassword.update(v => !v);
  }

  getPasswordStrength(): { score: number; label: string; color: string; width: string } {
    const pwd = this.state.registerForm.get('password')?.value || '';
    if (!pwd) return { score: 0, label: 'Chưa nhập', color: '#cbd5e1', width: '0%' };
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 8) score += 1;
    if (/[A-Z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

    if (score <= 2) return { score: 1, label: 'Yếu', color: '#ef4444', width: '30%' };
    if (score <= 4) return { score: 2, label: 'Khá tốt', color: '#f59e0b', width: '70%' };
    return { score: 3, label: 'Mạnh & An toàn', color: '#10b981', width: '100%' };
  }

  goToNextStep(): void {
    const f = this.state.registerForm;
    let hasError = false;

    const requiredStep1 = ['username', 'email', 'password', 'firstName', 'lastName', 'phoneNumber'];
    requiredStep1.forEach(field => {
      const control = f.get(field);
      if (control?.invalid) {
        control.markAsTouched();
        control.markAsDirty();
        hasError = true;
      }
    });

    if (hasError) {
      this.toastService.error('⚠️ Vui lòng kiểm tra và điền đúng các trường thông tin đang được tô đỏ ở Bước 1!');
      return;
    }

    if (this.state.accountType() === 'AGENT') {
      this.router.navigate(['/auth/register/host/step-2']);
    } else {
      this.state.submitRegistration();
    }
  }
}
