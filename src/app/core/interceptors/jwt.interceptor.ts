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
  const token = authService.getAccessToken();

  let authReq = req;
  
  // Attach token if available and not a public URL (or if it doesn't already have Authorization header)
  if (token && !isPublicUrl && !req.headers.has('Authorization')) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      // Handle 401 Unauthorized or 403 Forbidden errors (excluding login and refresh endpoints themselves)
      if (
        (error.status === 401 || error.status === 403) &&
        !req.url.includes('/auth/login') &&
        !req.url.includes('/auth/refresh')
      ) {
        const refreshToken = authService.getRefreshToken();
        // If refresh token is missing or expired, log out immediately
        if (!refreshToken || authService.isTokenExpired(refreshToken)) {
          authService.clearSession();
          toastService.warning('Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.');
          router.navigate(['/auth/login']);
          return throwError(() => error);
        }

        return authService.refreshToken().pipe(
          switchMap(response => {
            const newAuthReq = req.clone({
              setHeaders: {
                Authorization: `Bearer ${response.accessToken}`
              }
            });
            return next(newAuthReq);
          }),
          catchError(refreshError => {
            // If refresh fails, log out and redirect to login
            authService.clearSession();
            toastService.warning('Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.');
            router.navigate(['/auth/login']);
            return throwError(() => refreshError);
          })
        );
      }

      // If refresh token request itself returns an error
      if (req.url.includes('/auth/refresh') && (error.status === 401 || error.status === 403 || error.status === 400)) {
        authService.clearSession();
        toastService.warning('Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.');
        router.navigate(['/auth/login']);
      }

      return throwError(() => error);
    })
  );
};
