import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Comment } from '../models/comment.model';

@Injectable({
  providedIn: 'root'
})
export class CommentService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8080/api/v1/videos';

  getCommentsByVideoId(videoId: number): Observable<Comment[]> {
    return this.http.get<Comment[]>(`${this.baseUrl}/${videoId}/comments`);
  }

  addComment(videoId: number, content: string, parentId?: number | null, userId?: number, userFullName?: string): Observable<Comment> {
    return this.http.post<Comment>(`${this.baseUrl}/${videoId}/comments`, { content, parentId, userId, userFullName });
  }

  deleteComment(commentId: number): Observable<void> {
    return this.http.delete<void>(`http://localhost:8080/api/v1/videos/comments/${commentId}`);
  }
}
