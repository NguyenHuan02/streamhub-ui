import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Video, VideoRequest, Category, CategoryRequest, PageResponse } from '../models/video.model';

@Injectable({
  providedIn: 'root'
})
export class VideoService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/videos`;
  private categoryUrl = `${environment.apiUrl}/categories`;

  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(this.categoryUrl);
  }

  getVideos(page = 0, size = 12, search?: string, categoryId?: number): Observable<PageResponse<Video>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (search && search.trim()) {
      params = params.set('search', search.trim());
    }

    if (categoryId) {
      return this.http.get<PageResponse<Video>>(`${this.apiUrl}/category/${categoryId}`, { params });
    }

    return this.http.get<PageResponse<Video>>(this.apiUrl, { params });
  }

  getVideosByUploader(username: string, page = 0, size = 20): Observable<PageResponse<Video>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<PageResponse<Video>>(`${this.apiUrl}/uploader/${username}`, { params });
  }

  getVideoById(id: number): Observable<Video> {
    return this.http.get<Video>(`${this.apiUrl}/${id}`);
  }

  getVideoBySlug(slug: string): Observable<Video> {
    return this.http.get<Video>(`${this.apiUrl}/slug/${slug}`);
  }

  createVideo(video: VideoRequest): Observable<Video> {
    return this.http.post<Video>(this.apiUrl, video);
  }

  updateVideo(id: number, video: VideoRequest): Observable<Video> {
    return this.http.put<Video>(`${this.apiUrl}/${id}`, video);
  }

  deleteVideo(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  incrementViews(id: number): Observable<Video> {
    return this.http.patch<Video>(`${this.apiUrl}/${id}/views`, {});
  }

  likeVideo(id: number, username?: string): Observable<Video> {
    let params = new HttpParams();
    if (username) {
      params = params.set('likerUsername', username);
    }
    return this.http.post<Video>(`${this.apiUrl}/${id}/like`, {}, { params });
  }

  uploadThumbnails(files: File[]): Observable<string[]> {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    return this.http.post<string[]>(`${this.apiUrl}/thumbnails/upload`, formData);
  }

  uploadVideoFile(file: File): Observable<string> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post(`${this.apiUrl}/upload`, formData, { responseType: 'text' });
  }

  createCategory(category: CategoryRequest): Observable<Category> {
    return this.http.post<Category>(this.categoryUrl, category);
  }

  updateCategory(id: number, category: CategoryRequest): Observable<Category> {
    return this.http.put<Category>(`${this.categoryUrl}/${id}`, category);
  }

  deleteCategory(id: number): Observable<void> {
    return this.http.delete<void>(`${this.categoryUrl}/${id}`);
  }
}
