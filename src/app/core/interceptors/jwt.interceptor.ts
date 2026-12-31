import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { catchError, switchMap, throwError, Observable } from 'rxjs';
import { Router } from '@angular/router';

export const jwtInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
): Observable<HttpEvent<unknown>> => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toastService = inject(ToastService);

  // Skip adding token if it's a login or register endpoint
  const isPublicUrl = req.url.includes('/auth/login') || req.url.includes('/auth/register');
  const token = authService.getAccessToken() || localStorage.getItem('accessToken');

  let authReq = req;
  
  // Attach token if available and not a public URL
  if (token && !isPublicUrl) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      // 1. Detect if API Gateway is unreachable / server not started / 503 / 502 / 504
      // Optional auxiliary services (job-service :8085, ai-service :8088) handle their own offline UI without hijacking the whole app to /503
      const isOptionalSubService =
        req.url.includes('/api/v1/jobs/') ||
        req.url.includes('/api/v1/stay-manager/ai-concierge/') ||
        req.url.includes('/api/v1/ai/');
      const isGatewayRequest = (req.url.includes(':8080') || req.url.includes('/api/v1/')) && !isOptionalSubService;
      const currentUrl = router.url;
      const isAlreadyOn503 = currentUrl.includes('/503') || currentUrl.includes('/service-unavailable');

      if (isGatewayRequest && !isAlreadyOn503 && (error.status === 0 || error.status === 503 || error.status === 502 || error.status === 504)) {
        if (!currentUrl.includes('/503')) {
          localStorage.setItem('last_unreachable_url', currentUrl);
        }
        router.navigate(['/503'], { skipLocationChange: true });
      }

      // 2. Only force logout if a logged-in user's token expired, or unauthenticated user hits a protected route
      if (error.status === 401 && !isPublicUrl) {
        const accessToken = authService.getAccessToken();
        const refreshToken = authService.getRefreshToken();
        const isPublicStorefrontPage =
          currentUrl === '/' ||
          currentUrl === '' ||
          currentUrl.startsWith('/listings') ||
          currentUrl.startsWith('/auth/');

        // Khách vãng lai trên trang chủ / trang xem phòng KHÔNG bị đá sang trang đăng nhập
        if (!accessToken && isPublicStorefrontPage) {
          return throwError(() => error);
        }

        // Nếu đã đăng nhập mà token hết hạn, hoặc chưa đăng nhập nhưng cố vào trang bảo vệ -> chuyển sang login
        if (!accessToken || authService.isTokenExpired(accessToken) || authService.isTokenExpired(refreshToken)) {
          authService.clearSession();
          toastService.warning('Phiên làm việc không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.');
          router.navigate(['/auth/login']);
        }
      }

      return throwError(() => error);
    })
  );
};
