import { Routes } from '@angular/router';
import { AuthLayout } from './layouts/auth-layout/auth-layout';
import { MainLayout } from './layouts/main-layout/main-layout';
import { authGuard, roleGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // Public Video Streaming Homepage
  {
    path: '',
    loadComponent: () => import('./features/home/home').then(m => m.Home),
    pathMatch: 'full'
  },
  // Dedicated Standalone Video Detail View
  {
    path: 'watch/:id',
    loadComponent: () => import('./features/video-detail/video-detail').then(m => m.VideoDetail)
  },
  // Dedicated YouTube & TikTok Trending Page
  {
    path: 'trending',
    loadComponent: () => import('./features/trending/trending').then(m => m.Trending)
  },
  // My Videos Library (Liked, Watch Later, History)
  {
    path: 'my-videos',
    loadComponent: () => import('./features/my-videos/my-videos').then(m => m.MyVideos)
  },
  // User Profile
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () => import('./features/profile/profile').then(m => m.Profile)
  },
  // Subscribed Creator Channel Detail View
  {
    path: 'channel/:username',
    loadComponent: () => import('./features/channel/channel').then(m => m.Channel)
  },
  // Authentication Routes
  {
    path: 'auth',
    component: AuthLayout,
    children: [
      {
        path: 'login',
        loadComponent: () => import('./features/auth/login/login').then(m => m.Login)
      },
      {
        path: 'register',
        loadComponent: () => import('./features/auth/register/register').then(m => m.Register)
      },
      {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full'
      }
    ]
  },
  // Protected Admin Portal Routes
  {
    path: 'admin',
    component: MainLayout,
    canActivate: [authGuard, roleGuard(['ADMIN', 'AGENT'])],
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard').then(m => m.Dashboard)
      },
      {
        path: 'users',
        canActivate: [roleGuard(['ADMIN'])],
        loadComponent: () => import('./features/users/users').then(m => m.Users)
      },
      {
        path: 'categories',
        canActivate: [roleGuard(['ADMIN'])],
        loadComponent: () => import('./features/categories/categories').then(m => m.Categories)
      },
      {
        path: 'videos',
        canActivate: [roleGuard(['AGENT'])],
        loadComponent: () => import('./features/videos/videos').then(m => m.Videos)
      },
      {
        path: 'customers',
        canActivate: [roleGuard(['AGENT'])],
        loadComponent: () => import('./features/customers/customers').then(m => m.Customers)
      },
      {
        path: 'upgrade-requests',
        canActivate: [roleGuard(['ADMIN', 'AGENT'])],
        loadComponent: () => import('./features/upgrade-requests/upgrade-requests').then(m => m.UpgradeRequests)
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/profile').then(m => m.Profile)
      },
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      }
    ]
  },
  // Fallback redirection to storefront
  {
    path: '**',
    redirectTo: ''
  }
];
