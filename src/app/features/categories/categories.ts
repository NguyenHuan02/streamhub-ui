import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { NgIf, NgFor, NgClass } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { VideoService } from '../../core/services/video.service';
import { ToastService } from '../../core/services/toast.service';
import { Category } from '../../core/models/video.model';

interface IconOption {
  class: string;
  name: string;
  category: string;
}

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, ReactiveFormsModule, FormsModule],
  templateUrl: './categories.html',
  styleUrl: './categories.css'
})
export class Categories implements OnInit {
  private readonly videoService = inject(VideoService);
  private readonly toastService = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  // State
  readonly categories = signal<Category[]>([]);
  readonly isLoading = signal(false);

  // Pagination
  readonly currentPage = signal(1);
  readonly pageSize = signal(5);

  readonly paginatedCategories = computed(() => {
    const list = this.categories();
    const startIndex = (this.currentPage() - 1) * this.pageSize();
    return list.slice(startIndex, startIndex + this.pageSize());
  });

  readonly totalPages = computed(() => {
    const pages = Math.ceil(this.categories().length / this.pageSize()) || 1;
    if (this.currentPage() > pages) {
      setTimeout(() => this.currentPage.set(1), 0);
    }
    return pages;
  });

  setPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  // Modal State
  readonly isModalOpen = signal(false);
  readonly modalMode = signal<'create' | 'edit'>('create');
  readonly selectedCategoryId = signal<number | null>(null);

  // Icon Picker State
  readonly isIconPickerOpen = signal(false);
  readonly iconSearchQuery = signal('');

  readonly iconList: IconOption[] = [
    // Công nghệ / Tech
    { class: 'fas fa-laptop-code text-primary', name: 'Laptop Code', category: 'Công nghệ' },
    { class: 'fas fa-terminal text-success', name: 'Terminal', category: 'Công nghệ' },
    { class: 'fas fa-server text-info', name: 'Server', category: 'Công nghệ' },
    { class: 'fas fa-database text-warning', name: 'Database', category: 'Công nghệ' },
    { class: 'fas fa-microchip text-danger', name: 'Microchip', category: 'Công nghệ' },
    { class: 'fas fa-mobile-alt text-white', name: 'Mobile Phone', category: 'Công nghệ' },
    { class: 'fas fa-wifi text-primary', name: 'Wifi', category: 'Công nghệ' },
    { class: 'fas fa-code text-info', name: 'Code Block', category: 'Công nghệ' },
    { class: 'fas fa-robot text-warning', name: 'Robot/AI', category: 'Công nghệ' },
    { class: 'fas fa-satellite text-danger', name: 'Satellite', category: 'Công nghệ' },
    { class: 'fas fa-globe text-primary', name: 'Globe', category: 'Công nghệ' },

    // Giải trí / Entertainment
    { class: 'fas fa-film text-danger', name: 'Film/Cinema', category: 'Giải trí' },
    { class: 'fas fa-video text-warning', name: 'Video Camera', category: 'Giải trí' },
    { class: 'fas fa-tv text-primary', name: 'Television', category: 'Giải trí' },
    { class: 'fas fa-gamepad text-info', name: 'Gamepad', category: 'Giải trí' },
    { class: 'fas fa-music text-success', name: 'Music Note', category: 'Giải trí' },
    { class: 'fas fa-headphones text-white', name: 'Headphones', category: 'Giải trí' },
    { class: 'fas fa-photo-video text-danger', name: 'Photo & Video', category: 'Giải trí' },
    { class: 'fas fa-ticket-alt text-warning', name: 'Ticket', category: 'Giải trí' },
    { class: 'fas fa-guitar text-success', name: 'Guitar', category: 'Giải trí' },
    { class: 'fas fa-microphone text-white', name: 'Microphone', category: 'Giải trí' },

    // Giáo dục / Education
    { class: 'fas fa-graduation-cap text-success', name: 'Graduation Cap', category: 'Giáo dục' },
    { class: 'fas fa-book text-primary', name: 'Book', category: 'Giáo dục' },
    { class: 'fas fa-book-open text-info', name: 'Open Book', category: 'Giáo dục' },
    { class: 'fas fa-school text-warning', name: 'School', category: 'Giáo dục' },
    { class: 'fas fa-chalkboard-teacher text-danger', name: 'Teacher', category: 'Giáo dục' },
    { class: 'fas fa-brain text-white', name: 'Brain', category: 'Giáo dục' },
    { class: 'fas fa-compass text-warning', name: 'Compass', category: 'Giáo dục' },
    { class: 'fas fa-globe-asia text-info', name: 'Globe Asia', category: 'Giáo dục' },
    { class: 'fas fa-atom text-danger', name: 'Atom', category: 'Giáo dục' },

    // Phổ biến & Khác
    { class: 'fas fa-fire text-danger', name: 'Hot/Trending', category: 'Khác' },
    { class: 'fas fa-star text-warning', name: 'Star', category: 'Khác' },
    { class: 'fas fa-heart text-danger', name: 'Heart', category: 'Khác' },
    { class: 'fas fa-shopping-cart text-success', name: 'Cart', category: 'Khác' },
    { class: 'fas fa-envelope text-info', name: 'Envelope', category: 'Khác' },
    { class: 'fas fa-user text-white', name: 'User', category: 'Khác' },
    { class: 'fas fa-cog text-secondary', name: 'Settings', category: 'Khác' },
    { class: 'fas fa-bell text-warning', name: 'Bell', category: 'Khác' },
    { class: 'fas fa-search text-info', name: 'Search', category: 'Khác' },
    { class: 'fas fa-chart-line text-success', name: 'Analytics', category: 'Khác' },
    { class: 'fas fa-bullhorn text-danger', name: 'Announcement', category: 'Khác' },
    { class: 'fas fa-flag text-danger', name: 'Flag', category: 'Khác' },
    { class: 'fas fa-comment text-primary', name: 'Comment', category: 'Khác' },
    { class: 'fas fa-share-alt text-info', name: 'Share', category: 'Khác' },
    { class: 'fas fa-camera text-warning', name: 'Camera', category: 'Khác' }
  ];

  readonly filteredIcons = computed(() => {
    const query = this.iconSearchQuery().toLowerCase().trim();
    if (!query) return this.iconList;
    return this.iconList.filter(icon => 
      icon.name.toLowerCase().includes(query) || 
      icon.class.toLowerCase().includes(query) ||
      icon.category.toLowerCase().includes(query)
    );
  });

  categoryForm!: FormGroup;

  ngOnInit(): void {
    this.initForm();
    this.loadCategories();
  }

  private initForm(): void {
    this.categoryForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(100)]],
      description: ['', [Validators.maxLength(500)]],
      icon: ['', [Validators.maxLength(100)]]
    });
  }

  loadCategories(): void {
    this.isLoading.set(true);
    this.videoService.getCategories().subscribe({
      next: (data) => {
        this.categories.set(data || []);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.toastService.error('Không thể tải danh sách danh mục!');
        this.isLoading.set(false);
      }
    });
  }

  openCreateModal(): void {
    this.modalMode.set('create');
    this.selectedCategoryId.set(null);
    this.categoryForm.reset({
      name: '',
      description: '',
      icon: 'fas fa-play text-danger'
    });
    this.isModalOpen.set(true);
  }

  openEditModal(cat: Category): void {
    this.modalMode.set('edit');
    this.selectedCategoryId.set(cat.id);
    this.categoryForm.patchValue({
      name: cat.name,
      description: cat.description || '',
      icon: cat.icon || ''
    });
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
  }

  // Icon Picker Actions
  openIconPicker(): void {
    this.iconSearchQuery.set('');
    this.isIconPickerOpen.set(true);
  }

  closeIconPicker(): void {
    this.isIconPickerOpen.set(false);
  }

  selectIcon(iconClass: string): void {
    this.categoryForm.patchValue({ icon: iconClass });
    this.closeIconPicker();
  }

  onSubmit(): void {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      return;
    }

    const formValue = this.categoryForm.value;
    if (this.modalMode() === 'create') {
      this.videoService.createCategory(formValue).subscribe({
        next: () => {
          this.toastService.success('Thêm danh mục thành công!');
          this.closeModal();
          this.loadCategories();
        },
        error: (err) => {
          const msg = err.error?.message || 'Có lỗi xảy ra khi tạo danh mục';
          this.toastService.error(msg);
        }
      });
    } else {
      const id = this.selectedCategoryId();
      if (id !== null) {
        this.videoService.updateCategory(id, formValue).subscribe({
          next: () => {
            this.toastService.success('Cập nhật danh mục thành công!');
            this.closeModal();
            this.loadCategories();
          },
          error: (err) => {
            const msg = err.error?.message || 'Có lỗi xảy ra khi cập nhật danh mục';
            this.toastService.error(msg);
          }
        });
      }
    }
  }

  onDeleteCategory(id: number, name: string): void {
    if (confirm(`Bạn có chắc chắn muốn xóa danh mục "${name}"?`)) {
      this.videoService.deleteCategory(id).subscribe({
        next: () => {
          this.toastService.success('Xóa danh mục thành công!');
          this.loadCategories();
        },
        error: (err) => {
          this.toastService.error('Không thể xóa danh mục. Có thể có video đang thuộc danh mục này!');
        }
      });
    }
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.categoryForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }
}
