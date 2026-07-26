import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn()) {
    return true;
  }
  router.navigate(['/auth/login']);
  return false;
};

export const roleGuard = (allowedRoles: string[]): CanActivateFn => {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    const userRole = authService.currentUserSignal()?.role;
    if (authService.isLoggedIn() && userRole && allowedRoles.includes(userRole)) {
      return true;
    }

    // Redirect based on role if logged in but unauthorized
    if (authService.isLoggedIn()) {
      const user = authService.currentUserSignal();
      if (user?.role === 'ADMIN' || user?.role === 'AGENT') {
        router.navigate(['/admin/dashboard']);
      } else {
        router.navigate(['/']);
      }
    } else {
      router.navigate(['/auth/login']);
    }
    return false;
  };
};
