import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { FollowUser, FollowStats } from '../models/follow.model';

@Injectable({
  providedIn: 'root'
})
export class FollowService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8080/api/v1/users';

  followUser(targetUsername: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/follow/${targetUsername}`, {});
  }

  unfollowUser(targetUsername: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/unfollow/${targetUsername}`);
  }

  getFollowers(username: string): Observable<FollowUser[]> {
    return this.http.get<FollowUser[]>(`${this.baseUrl}/${username}/followers`);
  }

  getFollowing(username: string): Observable<FollowUser[]> {
    return this.http.get<FollowUser[]>(`${this.baseUrl}/${username}/following`);
  }

  getFollowStats(username: string): Observable<FollowStats> {
    return this.http.get<FollowStats>(`${this.baseUrl}/${username}/follow-stats`);
  }

  getPublicProfile(username: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/public/${username}`);
  }
}
