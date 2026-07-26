import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AgentUpgradeService } from '../../core/services/agent-upgrade.service';
import { ToastService } from '../../core/services/toast.service';
import { AgentUpgradeRequest } from '../../core/models/agent-upgrade.model';
import { catchError, of } from 'rxjs';

@Component({
  selector: 'app-upgrade-requests',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule],
  templateUrl: './upgrade-requests.html',
  styleUrl: './upgrade-requests.css',
  providers: [DatePipe]
})
export class UpgradeRequests implements OnInit {
  private upgradeService = inject(AgentUpgradeService);
  private toastService = inject(ToastService);

  readonly requests = signal<AgentUpgradeRequest[]>([]);
  readonly isLoading = signal<boolean>(true);
  readonly filterStatus = signal<string>('ALL');
  readonly searchQuery = signal<string>('');

  // Pagination
  readonly currentPage = signal(1);
  readonly pageSize = signal(5);

  readonly paginatedRequests = computed(() => {
    const list = this.filteredRequests();
    const startIndex = (this.currentPage() - 1) * this.pageSize();
    return list.slice(startIndex, startIndex + this.pageSize());
  });

  readonly totalPages = computed(() => {
    const pages = Math.ceil(this.filteredRequests().length / this.pageSize()) || 1;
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

  // Selected request for notes modal
  selectedRequest = signal<AgentUpgradeRequest | null>(null);
  adminNoteInput = signal<string>('');
  isActionModalOpen = false;
  actionType: 'APPROVE' | 'REJECT' = 'APPROVE';
  isProcessing = signal<boolean>(false);

  // Selected request for details modal
  selectedRequestForDetail = signal<AgentUpgradeRequest | null>(null);
  isDetailModalOpen = false;

  // Computations
  readonly totalRequests = computed(() => this.requests().length);
  readonly pendingRequestsCount = computed(() => this.requests().filter(r => r.status === 'PENDING').length);
  readonly approvedRequestsCount = computed(() => this.requests().filter(r => r.status === 'APPROVED').length);
  readonly rejectedRequestsCount = computed(() => this.requests().filter(r => r.status === 'REJECTED').length);

  readonly filteredRequests = computed(() => {
    let list = this.requests();
    const status = this.filterStatus();
    const query = this.searchQuery().toLowerCase().trim();

    if (status !== 'ALL') {
      list = list.filter(r => r.status === status);
    }

    if (query) {
      list = list.filter(r =>
        (r.username && r.username.toLowerCase().includes(query)) ||
        (r.email && r.email.toLowerCase().includes(query)) ||
        (r.channelName && r.channelName.toLowerCase().includes(query)) ||
        (r.fullName && r.fullName.toLowerCase().includes(query))
      );
    }

    return list;
  });

  ngOnInit(): void {
    this.loadRequests();
  }

  loadRequests(): void {
    this.isLoading.set(true);
    this.upgradeService.getAllRequests().pipe(
      catchError(err => {
        console.warn('Failed to load upgrade requests', err);
        return of([]);
      })
    ).subscribe(data => {
      this.requests.set(data || []);
      this.isLoading.set(false);
    });
  }

  openActionModal(request: AgentUpgradeRequest, type: 'APPROVE' | 'REJECT'): void {
    this.selectedRequest.set(request);
    this.actionType = type;
    this.adminNoteInput.set(type === 'APPROVE' ? 'Đã xác minh và chấp nhận nâng cấp tài khoản lên Agent Creator.' : 'Chưa đủ điều kiện nâng cấp tài khoản.');
    this.isActionModalOpen = true;
  }

  closeActionModal(): void {
    this.isActionModalOpen = false;
    this.selectedRequest.set(null);
  }

  submitAction(): void {
    const req = this.selectedRequest();
    if (!req) return;

    this.isProcessing.set(true);
    const note = this.adminNoteInput();

    if (this.actionType === 'APPROVE') {
      this.upgradeService.approveRequest(req.id, note).subscribe({
        next: () => {
          this.toastService.show(`Đã nâng cấp tài khoản @${req.username} thành công lên AGENT Creator!`, 'success');
          this.isProcessing.set(false);
          this.closeActionModal();
          this.loadRequests();
        },
        error: () => {
          this.toastService.show('Không thể duyệt yêu cầu.', 'danger');
          this.isProcessing.set(false);
        }
      });
    } else {
      this.upgradeService.rejectRequest(req.id, note).subscribe({
        next: () => {
          this.toastService.show(`Đã từ chối yêu cầu của @${req.username}.`, 'warning');
          this.isProcessing.set(false);
          this.closeActionModal();
          this.loadRequests();
        },
        error: () => {
          this.toastService.show('Không thể từ chối yêu cầu.', 'danger');
          this.isProcessing.set(false);
        }
      });
    }
  }

  openDetailModal(req: AgentUpgradeRequest, event: Event): void {
    const target = event.target as HTMLElement;
    // Don't trigger if clicked inside buttons or action TD
    if (target.closest('.btn-group') || target.closest('.btn') || target.closest('button') || target.closest('a')) {
      return;
    }
    this.selectedRequestForDetail.set(req);
    this.isDetailModalOpen = true;
  }

  closeDetailModal(): void {
    this.isDetailModalOpen = false;
    this.selectedRequestForDetail.set(null);
  }
}
