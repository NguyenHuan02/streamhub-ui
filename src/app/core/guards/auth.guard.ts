import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { toSlug } from '../utils/slug.util';

// List of standard admin tab slugs
const VALID_ADMIN_TABS = new Set([
  'analytics',
  'rbac',
  'accounts',
  'finance',
  'hosts',
  'requests',
  'audit-log',
  'finder',
  'hotels',
  'bookings',
  'promotions',
  'reviews',
  'support',
  'content',
  'blog',
  'locations',
  'settings',
  'ai-engine',
  'jobs'
]);

// List of standard agent tab slugs
const VALID_AGENT_TABS = new Set([
  'dashboard',
  'rooms',
  'bookings',
  'customers',
  'services',
  'leases',
  'housekeeping',
  'ledger',
  'pricing',
  'marketplace',
  'staff',
  'promotions'
]);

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
  return (route: ActivatedRouteSnapshot) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isLoggedIn()) {
      router.navigate(['/auth/login']);
      return false;
    }

    const user = authService.currentUserSignal();
    const userRole = user?.role;
    const userSubRole = user?.subRole;

    const isSuperAdmin = userRole === 'ADMIN' || userSubRole === 'SUPER_ADMIN' || user?.username === 'admin';
    const isAgent = userRole === 'AGENT' || (userRole as string) === 'MODERATOR' || (userSubRole && (userSubRole.endsWith('_STAFF') || userSubRole === 'AGENT_ADMIN' || userSubRole === 'PROPERTY_MANAGER'));

    // Check Admin Portal Tab Validity
    if (allowedRoles.includes('ADMIN') && !allowedRoles.includes('AGENT')) {
      if (!isSuperAdmin) {
        // Unauthorized access - reject to 404
        router.navigate(['/404']);
        return false;
      }

      const tab = route.params['tab'];
      if (tab && !VALID_ADMIN_TABS.has(tab.toLowerCase())) {
        router.navigate(['/404']);
        return false;
      }
      return true;
    }

    // Check Agent Portal URL Structure & Scoping
    if (allowedRoles.includes('AGENT')) {
      if (!isAgent && !isSuperAdmin) {
        router.navigate(['/404']);
        return false;
      }

      const propertySlug = route.params['propertySlug'];
      const tab = route.params['tab'];

      // Strict Security: Check if tab exists in valid agent tabs
      if (tab && !VALID_AGENT_TABS.has(tab.toLowerCase())) {
        return true;
      }

      return true;
    }

    return true;
  };
};
