import { Routes } from '@angular/router';
import { AuthLayout } from './layouts/auth-layout/auth-layout';
import { authGuard, roleGuard } from './core/guards/auth.guard';
import { registerStepGuard } from './features/auth/register/guards/register-step.guard';

export const routes: Routes = [
  // ================================================================
  // STOREFRONT (Trang sàn SmartStay dành cho khách hàng)
  // ================================================================
  {
    path: '',
    loadComponent: () => import('./features/stay-manager/stay-manager').then(m => m.StayManagerComponent),
    pathMatch: 'full'
  },
  {
    path: 'listings',
    loadComponent: () => import('./features/stay-manager/stay-manager').then(m => m.StayManagerComponent)
  },
  {
    path: 'search',
    loadComponent: () => import('./features/search-results/search-results').then(m => m.SearchResultsComponent)
  },
  {
    path: 'destinations',
    loadComponent: () => import('./features/destinations/destinations-hub.component').then(m => m.DestinationsHubComponent)
  },
  {
    path: 'listings/:id',
    loadComponent: () => import('./features/room-detail/room-detail').then(m => m.RoomDetailComponent)
  },
  {
    path: 'rooms/:id',
    loadComponent: () => import('./features/room-detail/room-detail').then(m => m.RoomDetailComponent)
  },
  {
    path: 'hotels/:id',
    loadComponent: () => import('./features/hotel-detail/hotel-detail.component').then(m => m.HotelDetailComponent)
  },
  {
    path: 'blog',
    loadComponent: () => import('./features/blog/blog-hub.component').then(m => m.BlogHubComponent)
  },
  {
    path: 'blog/:slug',
    loadComponent: () => import('./features/blog/blog-hub.component').then(m => m.BlogHubComponent)
  },
  {
    path: 'info',
    loadComponent: () => import('./features/info-hub/info-page.component').then(m => m.InfoPageComponent)
  },
  {
    path: 'info/:slug',
    loadComponent: () => import('./features/info-hub/info-page.component').then(m => m.InfoPageComponent)
  },

  // ================================================================
  // USER PROFILE & DEDICATED LIVE CSKH / COMPLAINT CHAT CENTER
  // ================================================================
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () => import('./features/profile/profile').then(m => m.ProfileComponent)
  },
  {
    path: 'support',
    canActivate: [authGuard],
    loadComponent: () => import('./features/support-center/user-support-page.component').then(m => m.UserSupportPageComponent)
  },

  // ================================================================
  // SUPER ADMIN PORTAL (/admin/...)
  // Tab-based URL: /admin/analytics | /admin/accounts | /admin/requests | ...
  // ================================================================
  // ================================================================
  // SUPER ADMIN FINDER & LOG MANAGER (/admin/finder | /finder)
  // ================================================================
  {
    path: 'admin/finder',
    canActivate: [authGuard, roleGuard(['ADMIN'])],
    loadComponent: () => import('./features/admin-finder/admin-finder').then(m => m.AdminFinderComponent)
  },
  {
    path: 'finder',
    canActivate: [authGuard, roleGuard(['ADMIN'])],
    loadComponent: () => import('./features/admin-finder/admin-finder').then(m => m.AdminFinderComponent)
  },
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard(['ADMIN'])],
    loadComponent: () => import('./features/admin-portal/admin-portal').then(m => m.AdminPortalComponent),
    children: []
  },
  {
    path: 'admin/:tab',
    canActivate: [authGuard, roleGuard(['ADMIN'])],
    loadComponent: () => import('./features/admin-portal/admin-portal').then(m => m.AdminPortalComponent)
  },

  // ================================================================
  // SMART-STAY ENTERPRISE AGENT PORTAL
  // Secure, modern enterprise URL structure:
  // /smart-stay-enterprise/agent/:propertySlug/:tab
  // e.g. /smart-stay-enterprise/agent/khach-san-muong-thanh/rooms
  // ================================================================
  {
    path: 'smart-stay-enterprise/agent',
    canActivate: [authGuard, roleGuard(['ADMIN', 'AGENT'])],
    loadComponent: () => import('./features/agent-portal/agent-portal').then(m => m.AgentPortalComponent)
  },
  {
    path: 'smart-stay-enterprise/agent/:propertySlug',
    canActivate: [authGuard, roleGuard(['ADMIN', 'AGENT'])],
    loadComponent: () => import('./features/agent-portal/agent-portal').then(m => m.AgentPortalComponent)
  },
  {
    path: 'smart-stay-enterprise/agent/:propertySlug/:tab',
    canActivate: [authGuard, roleGuard(['ADMIN', 'AGENT'])],
    loadComponent: () => import('./features/agent-portal/agent-portal').then(m => m.AgentPortalComponent)
  },

  // Standard Agent routes (alias)
  {
    path: 'smartstay/agent',
    canActivate: [authGuard, roleGuard(['ADMIN', 'AGENT'])],
    loadComponent: () => import('./features/agent-portal/agent-portal').then(m => m.AgentPortalComponent)
  },
  {
    path: 'smarstay/agent',
    canActivate: [authGuard, roleGuard(['ADMIN', 'AGENT'])],
    loadComponent: () => import('./features/agent-portal/agent-portal').then(m => m.AgentPortalComponent)
  },
  {
    path: 'agent',
    canActivate: [authGuard, roleGuard(['ADMIN', 'AGENT'])],
    loadComponent: () => import('./features/agent-portal/agent-portal').then(m => m.AgentPortalComponent)
  },
  {
    path: 'agent/:propertySlug',
    canActivate: [authGuard, roleGuard(['ADMIN', 'AGENT'])],
    loadComponent: () => import('./features/agent-portal/agent-portal').then(m => m.AgentPortalComponent)
  },
  {
    path: 'agent/:propertySlug/:tab',
    canActivate: [authGuard, roleGuard(['ADMIN', 'AGENT'])],
    loadComponent: () => import('./features/agent-portal/agent-portal').then(m => m.AgentPortalComponent)
  },

  // ================================================================
  // LEGACY REDIRECTS (backward compat)
  // ================================================================
  { path: 'smart-stay/admin',           redirectTo: 'admin',   pathMatch: 'full' },
  { path: 'smart-stay/admin/:username', redirectTo: 'admin',   pathMatch: 'full' },
  { path: 'smart-stay/agent',           redirectTo: 'agent',   pathMatch: 'full' },
  { path: 'smart-stay/agent/:p',        redirectTo: 'agent',   pathMatch: 'full' },
  { path: 'smart-stay/agent/:p/:u',     redirectTo: 'agent',   pathMatch: 'full' },
  { path: 'admin-portal',               redirectTo: 'admin',   pathMatch: 'full' },
  { path: 'admin/dashboard',            redirectTo: 'admin',   pathMatch: 'full' },
  { path: 'room/:id',                   redirectTo: 'listings/:id', pathMatch: 'full' },
  { path: 'stay-manager',               redirectTo: 'listings', pathMatch: 'full' },

  // ================================================================
  // AUTHENTICATION ROUTES (/auth/login | /auth/register)
  // ================================================================
  {
    path: 'auth',
    component: AuthLayout,
    children: [
      {
        path: 'login',
        loadComponent: () => import('./features/auth/login/login').then(m => m.LoginComponent)
      },
      {
        path: 'register',
        loadComponent: () => import('./features/auth/register/register-wrapper.component').then(m => m.RegisterWrapperComponent),
        children: [
          { path: '', loadComponent: () => import('./features/auth/register/register-index.component').then(m => m.RegisterIndexComponent) },
          { path: 'host/step-1', loadComponent: () => import('./features/auth/register/register-step1.component').then(m => m.RegisterStep1Component) },
          { path: 'host/step-2', canActivate: [registerStepGuard], loadComponent: () => import('./features/auth/register/register-step2.component').then(m => m.RegisterStep2Component) },
          { path: 'host/step-3', canActivate: [registerStepGuard], loadComponent: () => import('./features/auth/register/register-step3.component').then(m => m.RegisterStep3Component) },
          { path: 'host/step-4', canActivate: [registerStepGuard], loadComponent: () => import('./features/auth/register/register-step4.component').then(m => m.RegisterStep4Component) },
          { path: 'success', loadComponent: () => import('./features/auth/register/register-success.component').then(m => m.RegisterSuccessComponent) }
        ]
      },
      {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full'
      }
    ]
  },

  // ================================================================
  // 503 SERVICE UNAVAILABLE ERROR PAGE (Báo lỗi mất kết nối Server)
  // ================================================================
  {
    path: '503',
    loadComponent: () => import('./features/service-unavailable/service-unavailable.component').then(m => m.ServiceUnavailableComponent)
  },
  {
    path: 'service-unavailable',
    loadComponent: () => import('./features/service-unavailable/service-unavailable.component').then(m => m.ServiceUnavailableComponent)
  },
  {
    path: '403',
    loadComponent: () => import('./features/forbidden/forbidden.component').then(m => m.ForbiddenComponent)
  },
  {
    path: '404',
    loadComponent: () => import('./features/not-found/not-found.component').then(m => m.NotFoundComponent)
  },
  {
    path: '**',
    loadComponent: () => import('./features/not-found/not-found.component').then(m => m.NotFoundComponent)
  }
];
