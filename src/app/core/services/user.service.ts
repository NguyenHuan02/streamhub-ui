import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  private mapUser(user: any): User {
    if (!user) return user;
    return {
      ...user,
      role: user.role === 'MODERATOR' ? 'AGENT' : user.role
    };
  }

  private mapUsers(users: any[]): User[] {
    return users.map(user => this.mapUser(user));
  }

  getUserById(id: number): Observable<User> {
    return this.http.get<any>(`${this.baseUrl}/users/${id}`).pipe(
      map(res => this.mapUser(res))
    );
  }

  getUserByUsername(username: string): Observable<User> {
    return this.http.get<any>(`${this.baseUrl}/users/username/${username}`).pipe(
      map(res => this.mapUser(res))
    );
  }

  getAllUsers(): Observable<User[]> {
    return this.http.get<any[]>(`${this.baseUrl}/users`).pipe(
      map(res => this.mapUsers(res))
    );
  }

  updateUser(id: number, user: Partial<User>): Observable<User> {
    const payload = { ...user };
    if (payload.role) {
      payload.role = (payload.role === 'AGENT' ? 'MODERATOR' : payload.role) as any;
    }
    return this.http.put<any>(`${this.baseUrl}/users/${id}`, payload).pipe(
      map(res => this.mapUser(res))
    );
  }

  deleteUser(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/users/${id}`);
  }

  activateUser(id: number): Observable<User> {
    return this.http.put<any>(`${this.baseUrl}/users/${id}/activate`, {}).pipe(
      map(res => this.mapUser(res))
    );
  }

  deactivateUser(id: number): Observable<User> {
    return this.http.put<any>(`${this.baseUrl}/users/${id}/deactivate`, {}).pipe(
      map(res => this.mapUser(res))
    );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.baseUrl}/users/change-password`, {
      currentPassword,
      newPassword
    });
  }
}
