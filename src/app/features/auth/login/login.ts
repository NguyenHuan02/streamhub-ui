import { Component, OnInit, inject, signal, NgZone } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { NgIf, NgClass } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { AuthResponse } from '../../../core/models/user.model';
import { environment } from '../../../../environments/environment';

declare global {
  interface Window {
    google?: any;
  }
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, RouterLink, NgIf, NgClass],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly ngZone = inject(NgZone);

  private static readonly RETURN_URL_STORAGE_KEY = 'smartstay_login_return_url';

  readonly loginForm: FormGroup = this.fb.group({
    username: ['', [Validators.required, Validators.minLength(3)]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  readonly errorMessage = signal<string | null>(null);
  readonly isLoading = signal(false);
  readonly showPassword = signal(false);

  // Google Sign-In State (Official accounts.google.com OAuth2 Account Chooser)
  readonly isGoogleLoading = signal(false);
  readonly googleClientId = signal<string>((environment.googleClientId || '').trim());

  ngOnInit(): void {
    // 0. Capture safe internal returnUrl (so logging in from a room/hotel page returns there — even for Agent/Admin accounts!)
    const qpReturnUrl = this.sanitizeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));
    if (qpReturnUrl) {
      try { sessionStorage.setItem(LoginComponent.RETURN_URL_STORAGE_KEY, qpReturnUrl); } catch {}
    }

    // 1. Handle redirect callback from https://accounts.google.com/o/oauth2/v2/auth (#access_token=... or #error=...)
    this.handleGoogleRedirectCallback();

    // 2. Sync Google OAuth Client ID from backend config if provided
    this.authService.getGoogleAuthConfig().subscribe({
      next: cfg => {
        const cid = (cfg?.clientId || environment.googleClientId || '').trim();
        if (cid) {
          this.googleClientId.set(cid);
        }
      },
      error: () => {
        // Keep environment.googleClientId
      }
    });
  }

  private handleGoogleRedirectCallback(): void {
    const hash = window.location.hash;
    if (!hash || (!hash.includes('access_token=') && !hash.includes('id_token=') && !hash.includes('error='))) {
      return;
    }
    const params = new URLSearchParams(hash.substring(1));
    const accessToken = params.get('access_token');
    const idToken = params.get('id_token');
    const oauthError = params.get('error');
    // Clean token/params from address bar immediately
    window.history.replaceState({}, document.title, window.location.pathname + window.location.search);

    if (oauthError) {
      if (oauthError !== 'access_denied') {
        this.errorMessage.set(`Đăng nhập Google không thành công (${oauthError}).`);
      }
      return;
    }
    if (accessToken) {
      this.submitGoogleAuth({ accessToken });
    } else if (idToken) {
      this.submitGoogleAuth({ idToken });
    }
  }

  onGoogleButtonClick(): void {
    const cid = (this.googleClientId() || environment.googleClientId || '').trim();
    if (!cid) {
      this.errorMessage.set('Tính năng đăng nhập Google chưa được cấu hình Client ID.');
      return;
    }
    this.launchGoogleAccountChooser(cid);
  }

  /**
   * Opens Google's official Account Selection page (accounts.google.com)
   * Uses Google Identity Services OAuth2 Popup first, with full-page redirect fallback.
   */
  private launchGoogleAccountChooser(clientId: string): void {
    this.isGoogleLoading.set(true);
    this.errorMessage.set(null);

    if (window.google?.accounts?.oauth2) {
      try {
        const tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: 'openid email profile',
          prompt: 'select_account',
          callback: (resp: any) => {
            this.ngZone.run(() => {
              if (resp?.access_token) {
                this.submitGoogleAuth({ accessToken: resp.access_token });
              } else {
                this.isGoogleLoading.set(false);
                if (resp?.error && resp.error !== 'popup_closed_by_user' && resp.error !== 'access_denied') {
                  this.errorMessage.set(`Không thể xác thực với Google: ${resp.error_description || resp.error}`);
                }
              }
            });
          },
          error_callback: (err: any) => {
            this.ngZone.run(() => {
              if (err?.type === 'popup_failed_to_open') {
                this.redirectToGoogleAccountChooser(clientId);
              } else {
                this.isGoogleLoading.set(false);
              }
            });
          }
        });
        tokenClient.requestAccessToken({ prompt: 'select_account' });
        return;
      } catch {
        // Fall through to full-page OAuth2 redirect
      }
    }

    this.redirectToGoogleAccountChooser(clientId);
  }

  private redirectToGoogleAccountChooser(clientId: string): void {
    const redirectUri = `${window.location.origin}/auth/login`;
    const authUrl =
      'https://accounts.google.com/o/oauth2/v2/auth' +
      `?client_id=${encodeURIComponent(clientId)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      '&response_type=token' +
      `&scope=${encodeURIComponent('openid email profile')}` +
      '&prompt=select_account';
    window.location.href = authUrl;
  }

  private submitGoogleAuth(payload: { idToken?: string; accessToken?: string }): void {
    this.isGoogleLoading.set(true);
    this.errorMessage.set(null);

    this.authService.loginWithGoogle(payload).subscribe({
      next: res => {
        this.isGoogleLoading.set(false);
        this.navigateAfterAuthSuccess(res, true);
      },
      error: err => {
        this.isGoogleLoading.set(false);
        const msg = err?.error?.message || 'Không thể đăng nhập bằng tài khoản Google lúc này.';
        this.errorMessage.set(msg);
        this.toastService.error(msg);
      }
    });
  }

  // Forgot Password / OTP Reset Modal State
  readonly isForgotModalOpen = signal(false);
  readonly forgotStep = signal<1 | 2>(1);
  readonly isForgotSubmitting = signal(false);
  readonly forgotError = signal<string | null>(null);
  readonly forgotInfo = signal<string | null>(null);
  readonly devOtpHint = signal<string | null>(null);
  forgotIdentifier = '';
  forgotOtp = '';
  forgotNewPassword = '';
  forgotConfirmPassword = '';

  openForgotModal(): void {
    this.isForgotModalOpen.set(true);
    this.forgotStep.set(1);
    this.forgotError.set(null);
    this.forgotInfo.set(null);
    this.devOtpHint.set(null);
    this.forgotIdentifier = this.loginForm.get('username')?.value || '';
    this.forgotOtp = '';
    this.forgotNewPassword = '';
    this.forgotConfirmPassword = '';
  }

  closeForgotModal(): void {
    this.isForgotModalOpen.set(false);
  }

  requestResetOtp(): void {
    const id = this.forgotIdentifier.trim();
    if (!id) {
      this.forgotError.set('Vui lòng nhập tên đăng nhập hoặc email của tài khoản.');
      return;
    }
    this.isForgotSubmitting.set(true);
    this.forgotError.set(null);
    this.http.post<any>(`${environment.apiUrl}/auth/forgot-password`, { identifier: id }).subscribe({
      next: res => {
        this.isForgotSubmitting.set(false);
        this.forgotStep.set(2);
        this.forgotInfo.set(res?.message || 'Đã tạo mã OTP 6 chữ số (hiệu lực 10 phút).');
        if (res?.devOtpCode) {
          this.devOtpHint.set(String(res.devOtpCode));
        }
        this.toastService.success('Đã cấp mã xác thực OTP khôi phục mật khẩu!');
      },
      error: err => {
        this.isForgotSubmitting.set(false);
        this.forgotError.set(err?.error?.message || 'Không tìm thấy tài khoản tương ứng.');
      }
    });
  }

  confirmResetPassword(): void {
    if (!this.forgotOtp.trim()) {
      this.forgotError.set('Vui lòng nhập mã OTP 6 chữ số.');
      return;
    }
    if (this.forgotNewPassword.length < 6) {
      this.forgotError.set('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }
    if (this.forgotNewPassword !== this.forgotConfirmPassword) {
      this.forgotError.set('Mật khẩu xác nhận không khớp!');
      return;
    }
    this.isForgotSubmitting.set(true);
    this.forgotError.set(null);
    this.http.post<any>(`${environment.apiUrl}/auth/reset-password`, {
      identifier: this.forgotIdentifier.trim(),
      otp: this.forgotOtp.trim(),
      newPassword: this.forgotNewPassword
    }).subscribe({
      next: res => {
        this.isForgotSubmitting.set(false);
        this.toastService.success(res?.message || 'Đổi mật khẩu thành công! Bạn có thể đăng nhập ngay.');
        this.loginForm.patchValue({ username: this.forgotIdentifier.trim(), password: '' });
        this.closeForgotModal();
      },
      error: err => {
        this.isForgotSubmitting.set(false);
        this.forgotError.set(err?.error?.message || 'Mã OTP không đúng hoặc đã hết hạn.');
      }
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword.set(!this.showPassword());
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    const val = this.loginForm.value;

    this.authService.login(val).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.navigateAfterAuthSuccess(res, false);
      },
      error: (err) => {
        this.isLoading.set(false);
        const msg = err?.error?.message || 'Tên đăng nhập hoặc mật khẩu không chính xác!';
        this.errorMessage.set(msg);
        this.toastService.error(msg);
      }
    });
  }

  private sanitizeReturnUrl(raw: string | null | undefined): string | null {
    if (!raw) return null;
    const trimmed = raw.trim();
    if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/auth')) {
      return null;
    }
    return trimmed;
  }

  private consumePendingReturnUrl(): string | null {
    const qp = this.sanitizeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));
    let stored: string | null = null;
    try {
      stored = this.sanitizeReturnUrl(sessionStorage.getItem(LoginComponent.RETURN_URL_STORAGE_KEY));
      sessionStorage.removeItem(LoginComponent.RETURN_URL_STORAGE_KEY);
    } catch {}
    return qp || stored;
  }

  private navigateAfterAuthSuccess(res: AuthResponse, viaGoogle: boolean): void {
    const u = res.user;
    const displayName = `${u.firstName || ''} ${u.lastName || u.username}`.trim();
    this.toastService.success(
      viaGoogle
        ? `🎉 Đăng nhập Google thành công! Chào mừng ${displayName} (${u.email})`
        : `🎉 Đăng nhập thành công! Chào mừng ${displayName}`
    );

    // Honor explicit returnUrl FIRST (regardless of USER / AGENT / ADMIN role!)
    // Example: user clicked Review/Book on /listings/24 -> logged in with an Agent email -> returns directly to /listings/24!
    const returnUrl = this.consumePendingReturnUrl();
    if (returnUrl) {
      this.router.navigateByUrl(returnUrl);
      return;
    }

    const role = this.authService.userRole();
    const subRole = this.authService.currentUserSubRole();

    if (role === 'ADMIN' || subRole === 'SUPER_ADMIN' || u.role === 'ADMIN' || (u.subRole as string) === 'SUPER_ADMIN') {
      this.router.navigate(['/admin', 'analytics']);
    } else if (role === 'AGENT' || (role as string) === 'MODERATOR' || (subRole && (subRole.endsWith('_STAFF') || subRole === 'AGENT_ADMIN' || subRole === 'PROPERTY_MANAGER'))) {
      const account = u.username;
      let initialModule = 'analytics';
      if (subRole === 'BOOKING_STAFF' || (u.subRole as string) === 'BOOKING_STAFF') {
        initialModule = 'rooms';
      }

      if (u.propertyId) {
        this.router.navigate(['/smartstay/agent'], {
          queryParams: { account, property: `p${u.propertyId}`, module: initialModule }
        });
      } else {
        this.http.get<any[]>(environment.apiUrl + '/stay-manager/properties').subscribe({
          next: (props) => {
            const userProps = props ? props.filter((p: any) =>
              (p.agentId && p.agentId === u.id) ||
              (u.propertyName && p.name && (p.name.toLowerCase().includes(u.propertyName.toLowerCase()) || u.propertyName.toLowerCase().includes(p.name.toLowerCase())))
            ) : [];
            const targetProp = userProps.length > 0 ? userProps[0] : (props && props.length > 0 ? props[0] : null);
            const propStr = targetProp ? `p${targetProp.id}` : 'p1';
            this.router.navigate(['/smartstay/agent'], {
              queryParams: { account, property: propStr, module: initialModule }
            });
          },
          error: () => {
            this.router.navigate(['/smartstay/agent'], {
              queryParams: { account, property: 'p1', module: initialModule }
            });
          }
        });
      }
    } else {
      this.router.navigate(['/']);
    }
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.loginForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  fillCredentials(uname: string, pwd: string = '123456'): void {
    this.loginForm.patchValue({
      username: uname,
      password: pwd
    });
    this.errorMessage.set(null);
  }
}
