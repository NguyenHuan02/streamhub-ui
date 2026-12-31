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
  readonly currentUserSubRole = computed(() => this.currentUserSignal()?.subRole || null);
  readonly isAdmin = computed(() => this.userRole() === 'ADMIN' || this.currentUserSubRole() === 'SUPER_ADMIN');
  readonly isAgent = computed(() => this.userRole() === 'AGENT');
  readonly isAgentAdmin = computed(() => this.currentUserSubRole() === 'AGENT_ADMIN' || (this.userRole() === 'AGENT' && !this.currentUserSubRole()));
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

  getGoogleAuthConfig(): Observable<{ clientId: string; configured: boolean; devModeEnabled: boolean }> {
    return this.http.get<{ clientId: string; configured: boolean; devModeEnabled: boolean }>(`${this.baseUrl}/auth/google/config`).pipe(
      catchError(() => of({ clientId: environment.googleClientId || '', configured: Boolean(environment.googleClientId), devModeEnabled: true }))
    );
  }

  loginWithGoogle(payload: {
    idToken?: string;
    accessToken?: string;
    email?: string;
    fullName?: string;
    firstName?: string;
    lastName?: string;
    avatarUrl?: string;
  }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/google`, payload).pipe(
      tap(response => this.handleAuthSuccess(response))
    );
  }

  saveGoogleClientId(clientId: string): Observable<{ clientId: string; configured: boolean; devModeEnabled: boolean }> {
    return this.http.put<{ clientId: string; configured: boolean; devModeEnabled: boolean }>(`${this.baseUrl}/auth/google/config`, { clientId });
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
    let primaryRole: UserRole = 'USER';
    let subRole = user.subRole;

    if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
      primaryRole = 'ADMIN';
      subRole = user.subRole || 'SUPER_ADMIN';
    } else if (
      user.role === 'MODERATOR' || 
      user.role === 'AGENT' || 
      (typeof user.role === 'string' && (user.role.endsWith('_STAFF') || user.role.endsWith('_ADMIN') || user.role === 'PROPERTY_MANAGER'))
    ) {
      primaryRole = 'AGENT';
      subRole = user.subRole || (user.role === 'MODERATOR' || user.role === 'AGENT' ? 'AGENT_ADMIN' : user.role);
    } else {
      primaryRole = 'USER';
    }

    return {
      ...user,
      role: primaryRole,
      subRole: subRole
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
    if (!token) return false;
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        // Non-JWT token or mock token - keep session active while stored
        return false;
      }
      const payloadJson = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
      const payload = JSON.parse(payloadJson);
      if (!payload.exp) return false;
      // payload.exp is in seconds
      return Date.now() >= payload.exp * 1000;
    } catch {
      return false;
    }
  }

  private getStoredUser(): User | null {
    const userJson = localStorage.getItem('currentUser');
    if (!userJson) return null;

    const accessToken = this.getAccessToken();
    const refreshToken = this.getRefreshToken();

    // If token is present and strictly expired JWT, clear session
    if (accessToken && this.isTokenExpired(accessToken) && (!refreshToken || this.isTokenExpired(refreshToken))) {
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
