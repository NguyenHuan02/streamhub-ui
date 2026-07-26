import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { NgIf, NgFor, NgClass, DatePipe } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { UserService } from '../../core/services/user.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { User, UserRole } from '../../core/models/user.model';

@Component({
  selector: 'app-users',
  imports: [NgIf, NgFor, NgClass, DatePipe, ReactiveFormsModule, FormsModule],
  templateUrl: './users.html',
  styleUrl: './users.css',
  providers: [DatePipe]
})
export class Users implements OnInit {
  private readonly userService = inject(UserService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly currentAdmin = this.authService.currentUserSignal;

  // State
  readonly users = signal<User[]>([]);
  readonly isLoading = signal(false);

  // Search & Filters
  readonly searchQuery = signal('');
  readonly roleFilter = signal<string>('ALL');
  readonly statusFilter = signal<string>('ALL');

  // Sorting
  readonly sortField = signal<keyof User>('createdAt');
  readonly sortAscending = signal(false);

  // Pagination
  readonly currentPage = signal(1);
  readonly pageSize = signal(5);

  // Modal State
  readonly selectedUser = signal<User | null>(null);
  readonly isModalOpen = signal(false);
  readonly modalMode = signal<'view' | 'edit'>('view');

  // Forms
  editForm!: FormGroup;

  ngOnInit(): void {
    this.initForms();
    this.loadUsers();
  }

  initForms(): void {
    this.editForm = this.fb.group({
      firstName: ['', [Validators.required]],
      lastName: ['', [Validators.required]],
      phoneNumber: ['', [Validators.required, Validators.pattern(/^[0-9]{10,11}$/)]],
      role: ['USER', [Validators.required]]
    });
  }

  loadUsers(): void {
    this.isLoading.set(true);
    this.userService.getAllUsers().subscribe({
      next: (data) => {
        this.users.set(data);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.toastService.error('Không thể lấy danh sách thành viên hệ thống.');
      }
    });
  }

  // Reactive filtering
  readonly filteredUsers = computed(() => {
    let list = this.users();
    const query = this.searchQuery().toLowerCase().trim();
    const role = this.roleFilter();
    const status = this.statusFilter();

    // 1. Search Query
    if (query) {
      list = list.filter(
        u =>
          u.username.toLowerCase().includes(query) ||
          u.email.toLowerCase().includes(query) ||
          `${u.firstName} ${u.lastName}`.toLowerCase().includes(query)
      );
    }

    // 2. Role Filter
    if (role !== 'ALL') {
      list = list.filter(u => u.role === role);
    }

    // 3. Status Filter
    if (status !== 'ALL') {
      const activeState = status === 'ACTIVE';
      list = list.filter(u => u.isActive === activeState);
    }

    // 4. Sorting
    const field = this.sortField();
    const isAsc = this.sortAscending();
    list = [...list].sort((a, b) => {
      let valA = a[field];
      let valB = b[field];

      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();

      if (valA === undefined) return 1;
      if (valB === undefined) return -1;

      if (valA < valB) return isAsc ? -1 : 1;
      if (valA > valB) return isAsc ? 1 : -1;
      return 0;
    });

    return list;
  });

  // Pagination metrics
  readonly paginatedUsers = computed(() => {
    const list = this.filteredUsers();
    const startIndex = (this.currentPage() - 1) * this.pageSize();
    return list.slice(startIndex, startIndex + this.pageSize());
  });

  readonly totalPages = computed(() => {
    return Math.ceil(this.filteredUsers().length / this.pageSize()) || 1;
  });

  // Action methods
  onSort(field: keyof User): void {
    if (this.sortField() === field) {
      this.sortAscending.update(val => !val);
    } else {
      this.sortField.set(field);
      this.sortAscending.set(true);
    }
  }

  setPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  // Modal Handlers
  openModal(user: User, mode: 'view' | 'edit'): void {
    this.selectedUser.set(user);
    this.modalMode.set(mode);

    if (mode === 'edit') {
      this.editForm.patchValue({
        firstName: user.firstName,
        lastName: user.lastName,
        phoneNumber: user.phoneNumber,
        role: user.role
      });
      this.editForm.get('firstName')?.disable();
      this.editForm.get('lastName')?.disable();
      this.editForm.get('phoneNumber')?.disable();
    }

    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
    this.selectedUser.set(null);
  }

  // Toggle activation status
  toggleLock(user: User): void {
    if (user.id === this.currentAdmin()?.id) {
      this.toastService.warning('Bạn không thể khóa tài khoản admin của chính mình.');
      return;
    }

    const action = user.isActive
      ? this.userService.deactivateUser(user.id)
      : this.userService.activateUser(user.id);

    action.subscribe({
      next: (updatedUser) => {
        this.updateLocalUserList(updatedUser);
        this.toastService.success(
          `Đã ${updatedUser.isActive ? 'mở khóa' : 'khóa'} tài khoản ${user.username} thành công.`
        );
      },
      error: () => this.toastService.error('Có lỗi xảy ra khi đổi trạng thái tài khoản.')
    });
  }

  // Delete User
  deleteUser(user: User): void {
    if (user.id === this.currentAdmin()?.id) {
      this.toastService.warning('Bạn không thể xóa tài khoản admin của chính mình.');
      return;
    }

    if (confirm(`Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản ${user.username}?`)) {
      this.userService.deleteUser(user.id).subscribe({
        next: () => {
          this.users.update(list => list.filter(u => u.id !== user.id));
          this.toastService.success(`Đã xóa tài khoản ${user.username} thành công.`);
        },
        error: () => this.toastService.error('Xóa tài khoản thất bại.')
      });
    }
  }

  // Submit edit form
  saveUserDetails(): void {
    if (this.editForm.invalid || !this.selectedUser()) return;

    const user = this.selectedUser()!;
    this.userService.updateUser(user.id, this.editForm.value).subscribe({
      next: (updatedUser) => {
        this.updateLocalUserList(updatedUser);
        this.closeModal();
        this.toastService.success(`Đã cập nhật thông tin tài khoản ${user.username} thành công.`);
      },
      error: () => this.toastService.error('Cập nhật thông tin thất bại.')
    });
  }

  isUserOnline(user: User): boolean {
    if (user.isOnline !== undefined) {
      return user.isOnline;
    }
    if (!user.lastLogin) return false;
    const loginTime = new Date(user.lastLogin).getTime();
    const now = new Date().getTime();
    const diffMinutes = (now - loginTime) / (1000 * 60);
    return diffMinutes >= 0 && diffMinutes < 15;
  }

  private updateLocalUserList(updatedUser: User): void {
    this.users.update(list =>
      list.map(u => (u.id === updatedUser.id ? updatedUser : u))
    );
  }
}
