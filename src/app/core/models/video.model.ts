export interface Category {
  id: number;
  name: string;
  slug?: string;
  description?: string;
  icon?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Video {
  id: number;
  title: string;
  slug?: string;
  description: string;
  thumbnailUrl: string;
  videoUrl: string;
  category: Category;
  uploaderUsername?: string;
  uploaderFullName?: string;
  duration: number; // in seconds
  views: number;
  status: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
  isActive: boolean;
  videoType?: 'LONG' | 'SHORT';
  createdAt?: string;
  updatedAt?: string;
}

export interface VideoRequest {
  title: string;
  description?: string;
  thumbnailUrl?: string;
  videoUrl?: string;
  categoryId: number;
  duration?: number;
  status?: string;
  isActive?: boolean;
  videoType?: 'LONG' | 'SHORT';
}

export interface CategoryRequest {
  name: string;
  description?: string;
  icon?: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}
