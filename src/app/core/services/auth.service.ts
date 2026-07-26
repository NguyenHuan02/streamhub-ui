import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, forkJoin, timer, catchError, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, User, UserRole } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  // Signal to store current user info
  readonly currentUserSignal = signal<User | null>(this.getStoredUser());
  readonly isLoggedIn = computed(() => this.currentUserSignal() !== null);
  readonly userRole = computed(() => this.currentUserSignal()?.role || null);
  readonly isAdmin = computed(() => this.userRole() === 'ADMIN');
  readonly isAgent = computed(() => this.userRole() === 'AGENT');
  readonly isUser = computed(() => this.currentUserSignal() !== null && this.userRole() === 'USER');
  readonly isLoggingOut = signal<boolean>(false);

  login(credentials: any): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/login`, credentials).pipe(
      tap(response => this.handleAuthSuccess(response))
    );
  }

  register(userData: any): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/register`, userData).pipe(
      tap(response => this.handleAuthSuccess(response))
    );
  }

  refreshToken(): Observable<AuthResponse> {
    const refreshToken = this.getRefreshToken();
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/refresh`, {}, {
      headers: {
        Authorization: `Bearer ${refreshToken}`
      }
    }).pipe(
      tap(response => this.handleAuthSuccess(response))
    );
  }

  logout(): Observable<any> {
    this.isLoggingOut.set(true);

    const apiCall$ = this.http.post(`${this.baseUrl}/auth/logout`, {}).pipe(
      tap({
        next: () => this.clearSession(),
        error: () => this.clearSession()
      }),
      catchError(() => of(null))
    );

    const minDelay$ = timer(3000);

    return forkJoin([apiCall$, minDelay$]).pipe(
      tap({
        next: () => {
          this.isLoggingOut.set(false);
          window.location.href = '/';
        },
        error: () => {
          this.isLoggingOut.set(false);
          window.location.href = '/';
        }
      })
    );
  }

  getAccessToken(): string | null {
    return localStorage.getItem('accessToken');
  }

  getRefreshToken(): string | null {
    return localStorage.getItem('refreshToken');
  }

  mapUser(user: any): User {
    if (!user) return user;
    return {
      ...user,
      role: user.role === 'MODERATOR' ? 'AGENT' : user.role
    };
  }

  mapRoleToBackend(role: UserRole): string {
    return role === 'AGENT' ? 'MODERATOR' : role;
  }

  private handleAuthSuccess(response: AuthResponse): void {
    const mappedUser = this.mapUser(response.user);
    
    localStorage.setItem('accessToken', response.accessToken);
    localStorage.setItem('refreshToken', response.refreshToken);
    localStorage.setItem('currentUser', JSON.stringify(mappedUser));
    
    this.currentUserSignal.set(mappedUser);
  }

  updateCurrentUserSignal(user: User): void {
    localStorage.setItem('currentUser', JSON.stringify(user));
    this.currentUserSignal.set(user);
  }

  clearSession(): void {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('currentUser');
    this.currentUserSignal.set(null);
  }

  isTokenExpired(token: string | null): boolean {
    if (!token) return true;
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return true;
      const payloadJson = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
      const payload = JSON.parse(payloadJson);
      if (!payload.exp) return false;
      // payload.exp is in seconds
      return Date.now() >= payload.exp * 1000;
    } catch {
      return true;
    }
  }

  private getStoredUser(): User | null {
    const userJson = localStorage.getItem('currentUser');
    const accessToken = this.getAccessToken();
    const refreshToken = this.getRefreshToken();
    if (!userJson || !accessToken) return null;

    // If both access token and refresh token are expired, clear session
    if (this.isTokenExpired(accessToken) && this.isTokenExpired(refreshToken)) {
      this.clearSession();
      return null;
    }

    try {
      return JSON.parse(userJson);
    } catch {
      return null;
    }
  }
}
