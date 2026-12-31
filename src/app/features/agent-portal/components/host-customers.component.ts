import { Component, Input, Output, EventEmitter, WritableSignal, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GuestProfile } from '../../../shared/models/dashboard.models';
import { TablePaginationComponent, slicePage } from '../../../shared/components/table-pagination.component';

@Component({
  selector: 'app-host-customers',
  standalone: true,
  imports: [CommonModule, FormsModule, TablePaginationComponent],
  styleUrl: '../agent-portal.css',
  template: `
    <div class="row g-3 mb-3">
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="kpi-card-glass">
          <div class="kpi-icon-glow"><i class="fas fa-users text-slate-300"></i></div>
          <div>
            <div class="text-secondary micro-text fw-bold">TỔNG SỐ HỒ SƠ LƯU TRỮ</div>
            <div class="kpi-value-text text-white">{{ guestProfiles.length }} khách hàng</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="kpi-card-glass">
          <div class="kpi-icon-glow"><i class="fas fa-crown text-slate-300"></i></div>
          <div>
            <div class="text-secondary micro-text fw-bold">KHÁCH HÀNG VIP</div>
            <div class="kpi-value-text text-white">{{ vipGuestsCount() }} khách VIP</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="kpi-card-glass">
          <div class="kpi-icon-glow"><i class="fas fa-shield-alt text-slate-300"></i></div>
          <div>
            <div class="text-secondary micro-text fw-bold">ĐÃ KHAI BÁO TẠM TRÚ</div>
            <div class="kpi-value-text text-white">
              {{ (guestProfiles.length > 0 ? guestProfiles.length - 1 : 0) }} / {{ guestProfiles.length }} hồ sơ
            </div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="kpi-card-glass">
          <div class="kpi-icon-glow"><i class="fas fa-calendar-day text-slate-300"></i></div>
          <div>
            <div class="text-secondary micro-text fw-bold">KHÁCH THEO BỘ LỌC NGÀY</div>
            <div class="kpi-value-text text-white">{{ filteredGuestProfiles.length }} kết quả</div>
          </div>
        </div>
      </div>
    </div>

    <div class="modern-card">
      
      <!-- Header & Action Buttons -->
      <div class="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2 mb-3">
        <div>
          <h5 class="card-title-text mb-0">
            <i class="fas fa-id-card me-2"></i>
            Hồ Sơ Khách Hàng CRM & Khai Báo Tạm Trú Theo Ngày
          </h5>
          <div class="text-secondary micro-text">Liệt kê dòng thời gian lưu trú, tra cứu CCCD, biển số xe và quản lý tạm trú công an theo ngày</div>
        </div>
        <div class="d-flex gap-2">
          <button *ngIf="hasPermission('CUSTOMER_CREATE')" class="btn btn-primary btn-sm fw-bold rounded-pill px-3 micro-text shadow-sm" (click)="onOpenAddGuest.emit()">
            <i class="fas fa-plus me-1"></i> Thêm Khách Hàng
          </button>
          <button *ngIf="hasPermission('CUSTOMER_POLICE')" class="btn btn-outline-secondary btn-sm fw-bold rounded-pill px-3 micro-text" (click)="onExportPoliceReport.emit()">
            <i class="fas fa-file-export me-1"></i> Xuất File Tạm Trú
          </button>
        </div>
      </div>

      <!-- Comprehensive Date & Criteria Filter Toolbar -->
      <div class="p-3 bg-dark bg-opacity-60 rounded-3 border border-secondary border-opacity-25 mb-4">
        
        <!-- Row 1: Quick Date Presets & View Mode Toggle -->
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-2 border-bottom border-secondary border-opacity-25">
          <div class="d-flex flex-wrap align-items-center gap-1">
            <span class="text-secondary micro-text fw-bold me-1">LỌC NHANH:</span>
            <button class="btn btn-sm rounded-pill micro-text fw-bold py-0 px-2" [ngClass]="guestFilterQuickRange() === 'ALL' ? 'btn-primary text-white' : 'btn-outline-secondary'" (click)="onSetQuickDatePreset.emit('ALL')">
              Tất cả ({{ guestProfiles.length }})
            </button>
            <button class="btn btn-sm rounded-pill micro-text fw-bold py-0 px-2" [ngClass]="guestFilterQuickRange() === 'TODAY' ? 'btn-primary text-white' : 'btn-outline-secondary'" (click)="onSetQuickDatePreset.emit('TODAY')">
              Hôm nay
            </button>
            <button class="btn btn-sm rounded-pill micro-text fw-bold py-0 px-2" [ngClass]="guestFilterQuickRange() === 'YESTERDAY' ? 'btn-primary text-white' : 'btn-outline-secondary'" (click)="onSetQuickDatePreset.emit('YESTERDAY')">
              Hôm qua
            </button>
            <button class="btn btn-sm rounded-pill micro-text fw-bold py-0 px-2" [ngClass]="guestFilterQuickRange() === 'THIS_WEEK' ? 'btn-primary text-white' : 'btn-outline-secondary'" (click)="onSetQuickDatePreset.emit('THIS_WEEK')">
              7 ngày qua
            </button>
            <button class="btn btn-sm rounded-pill micro-text fw-bold py-0 px-2" [ngClass]="guestFilterQuickRange() === 'THIS_MONTH' ? 'btn-primary text-white' : 'btn-outline-secondary'" (click)="onSetQuickDatePreset.emit('THIS_MONTH')">
              Tháng này
            </button>
          </div>

          <!-- Toggle Group by Date Switch -->
          <div class="d-flex align-items-center gap-2">
            <button class="btn btn-sm rounded-pill micro-text fw-bold px-3 py-1" [ngClass]="guestGroupByDate() ? 'btn-primary text-white' : 'btn-outline-secondary'" (click)="guestGroupByDate.set(!guestGroupByDate())">
              <i class="fas" [ngClass]="guestGroupByDate() ? 'fa-layer-group me-1' : 'fa-list me-1'"></i>
              {{ guestGroupByDate() ? 'Gom nhóm ngày' : 'Bảng liên tục' }}
            </button>
          </div>
        </div>

        <!-- Row 2: Search Box, Date Pickers & Dropdowns -->
        <div class="row g-2 align-items-center">
          
          <!-- Live Search Input -->
          <div class="col-12 col-md-4">
            <div class="input-group input-group-sm">
              <span class="input-group-text bg-dark border-secondary text-secondary"><i class="fas fa-search"></i></span>
              <input type="text" class="form-control bg-dark text-white border-secondary micro-text" placeholder="Tìm tên khách, CCCD, SĐT, biển số xe, phòng..." [ngModel]="guestSearchQuery()" (ngModelChange)="guestSearchQuery.set($event)">
            </div>
          </div>

          <!-- Date Range Pickers -->
          <div class="col-6 col-md-2">
            <div class="input-group input-group-sm">
              <span class="input-group-text bg-dark border-secondary text-secondary micro-text" style="font-size: 0.65rem;">Từ</span>
              <input type="date" class="form-control bg-dark text-white border-secondary micro-text" [ngModel]="guestFilterDateFrom()" (ngModelChange)="guestFilterDateFrom.set($event); guestFilterQuickRange.set('ALL')">
            </div>
          </div>

          <div class="col-6 col-md-2">
            <div class="input-group input-group-sm">
              <span class="input-group-text bg-dark border-secondary text-secondary micro-text" style="font-size: 0.65rem;">Đến</span>
              <input type="date" class="form-control bg-dark text-white border-secondary micro-text" [ngModel]="guestFilterDateTo()" (ngModelChange)="guestFilterDateTo.set($event); guestFilterQuickRange.set('ALL')">
            </div>
          </div>

          <!-- Tier Dropdown -->
          <div class="col-6 col-md-2">
            <select class="form-select form-select-sm bg-dark text-white border-secondary micro-text" [ngModel]="guestFilterTier()" (ngModelChange)="guestFilterTier.set($event)">
              <option value="ALL">Tất cả phân hạng</option>
              <option value="VIP">Khách VIP</option>
              <option value="REGULAR">Thành viên thường</option>
              <option value="BLACKLIST">Sổ đen (Blacklist)</option>
            </select>
          </div>

          <!-- Reset Button -->
          <div class="col-6 col-md-2 d-flex justify-content-end">
            <button class="btn btn-outline-secondary btn-sm rounded-pill w-100 micro-text fw-bold py-1" (click)="onResetFilters.emit()">
              <i class="fas fa-rotate-left me-1"></i> Đặt lại bộ lọc
            </button>
          </div>

        </div>
      </div>

      <!-- ======================================================== -->
      <!-- VIEW 1: GROUPED BY DATE (LIỆT KÊ THEO NGÀY) -->
      <!-- ======================================================== -->
      <div *ngIf="guestGroupByDate()" class="d-flex flex-column gap-4">
        
        <div *ngIf="groupedGuestsByDate.length === 0" class="p-4 text-center text-secondary micro-text">
          <i class="fas fa-calendar-times fs-3 mb-2 d-block text-slate-500"></i>
          Không tìm thấy hồ sơ khách hàng nào trong mốc thời gian này.
        </div>

        <div *ngFor="let group of paginatedGroups()" class="bg-dark bg-opacity-40 rounded-3 border border-secondary border-opacity-30 overflow-hidden shadow-sm">
          
          <!-- Date Group Header Banner -->
          <div class="p-2 px-3 bg-secondary bg-opacity-20 border-bottom border-secondary border-opacity-30 d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div class="d-flex align-items-center gap-2">
              <span class="badge bg-dark border border-secondary border-opacity-25 text-white fw-bold px-3 py-1 rounded-pill fs-6">
                <i class="fas fa-calendar-alt me-1 text-slate-400"></i>{{ group.displayDate }}
              </span>
              <span *ngIf="group.isToday" class="badge bg-primary rounded-pill micro-text fw-bold">Hôm nay</span>
            </div>

            <div class="d-flex align-items-center gap-3 micro-text text-secondary">
              <span>Tổng: <strong class="text-white">{{ group.totalCount }} khách</strong></span>
              <span *ngIf="group.vipCount > 0" class="text-white fw-bold">{{ group.vipCount }} VIP</span>
              <span>Tạm trú CA: <strong class="text-white">{{ group.reportedCount }}/{{ group.totalCount }}</strong></span>
            </div>
          </div>

          <!-- Group Guest Table -->
          <div class="table-responsive">
            <table class="table table-modern align-middle mb-0">
              <thead>
                <tr>
                  <th>Phòng</th>
                  <th>Họ & Tên Khách</th>
                  <th>Số CCCD / Hộ Chiếu</th>
                  <th>Số Điện Thoại</th>
                  <th>Biển Số Xe</th>
                  <th>Quê Quán / Địa Chỉ</th>
                  <th>Lần Đến</th>
                  <th>Phân Hạng</th>
                  <th>Tạm Trú CA</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let g of group.guests">
                  <td class="fw-bold">
                    <span class="badge badge-scope-minimal px-2 py-1 rounded-pill micro-text">
                      {{ g.roomNumber || 'Tiêu chuẩn' }}
                    </span>
                  </td>
                  <td class="fw-bold text-white">
                    <i class="fas fa-user-circle text-slate-400 me-1"></i>{{ g.fullName }}
                  </td>
                  <td class="fw-bold text-white">{{ g.identityCard }}</td>
                  <td class="text-slate-300">{{ g.phone }}</td>
                  <td class="text-slate-300">{{ g.licensePlate || '-' }}</td>
                  <td class="micro-text text-secondary">{{ g.address }}</td>
                  <td class="fw-bold text-white">
                    <div>{{ g.totalStays }} lần</div>
                  </td>
                  <td>
                    <span class="badge px-2 py-1 rounded-pill micro-text" [ngClass]="g.tier === 'VIP' ? 'bg-primary text-white' : (g.tier === 'BLACKLIST' ? 'bg-secondary text-white' : 'badge-scope-minimal')">
                      {{ g.tier === 'VIP' ? 'VIP' : (g.tier === 'BLACKLIST' ? 'Blacklist' : 'Thành viên') }}
                    </span>
                  </td>
                  <td>
                    <button *ngIf="hasPermission('CUSTOMER_POLICE')" class="btn btn-sm rounded-pill fw-bold px-2 py-1 micro-text" [ngClass]="g.policeReported ? 'btn-outline-secondary' : 'btn-outline-primary'" (click)="onTogglePoliceReported.emit(g)">
                      <i class="fas" [ngClass]="g.policeReported ? 'fa-check text-success me-1' : 'fa-clock me-1'"></i>
                      {{ g.policeReported ? 'Đã báo' : 'Chưa báo' }}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

        </div>

        <div *ngIf="groupedGuestsByDate.length > 0" class="rounded-3 border border-secondary border-opacity-25 overflow-hidden">
          <app-table-pagination
            [totalItems]="groupedGuestsByDate.length"
            [pageIndex]="groupPageIndex()"
            [pageSize]="groupPageSize()"
            itemLabel="nhóm ngày"
            (pageIndexChange)="groupPageIndex.set($event)"
            (pageSizeChange)="groupPageSize.set($event)">
          </app-table-pagination>
        </div>

      </div>

      <!-- ======================================================== -->
      <!-- VIEW 2: FLAT TABLE VIEW -->
      <!-- ======================================================== -->
      <div *ngIf="!guestGroupByDate()" class="table-responsive">
        <table class="table table-modern align-middle">
          <thead>
            <tr>
              <th>Ngày Lưu Trú</th>
              <th>Phòng</th>
              <th>Họ & Tên Khách</th>
              <th>Số CCCD / Hộ Chiếu</th>
              <th>Số Điện Thoại</th>
              <th>Biển Số Xe</th>
              <th>Quê Quán / Địa Chỉ</th>
              <th>Lần Đến</th>
              <th>Phân Hạng</th>
              <th>Tạm Trú CA</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let g of paginatedFlatGuests()">
              <td>
                <span class="badge badge-scope-minimal fw-bold px-2 py-1 rounded-pill micro-text font-monospace">
                  {{ g.stayDate }}
                </span>
              </td>
              <td class="fw-bold text-white">{{ g.roomNumber || 'Phòng 01' }}</td>
              <td class="fw-bold text-white"><i class="fas fa-user text-slate-400 me-2"></i>{{ g.fullName }}</td>
              <td class="fw-bold text-white">{{ g.identityCard }}</td>
              <td class="text-slate-300">{{ g.phone }}</td>
              <td class="text-slate-300">{{ g.licensePlate || '-' }}</td>
              <td class="micro-text text-secondary">{{ g.address }}</td>
              <td class="fw-bold text-white">{{ g.totalStays }} lần</td>
              <td>
                <span class="badge px-2 py-1 rounded-pill micro-text" [ngClass]="g.tier === 'VIP' ? 'bg-primary text-white' : (g.tier === 'BLACKLIST' ? 'bg-secondary text-white' : 'bg-dark border border-secondary border-opacity-25 text-secondary')">
                  {{ g.tier === 'VIP' ? 'VIP' : (g.tier === 'BLACKLIST' ? 'Blacklist' : 'Thành viên') }}
                </span>
              </td>
              <td>
                <button *ngIf="hasPermission('CUSTOMER_POLICE')" class="btn btn-sm rounded-pill fw-bold px-2 py-1 micro-text" [ngClass]="g.policeReported ? 'btn-outline-secondary' : 'btn-outline-primary'" (click)="onTogglePoliceReported.emit(g)">
                  <i class="fas" [ngClass]="g.policeReported ? 'fa-check text-success me-1' : 'fa-clock me-1'"></i>
                  {{ g.policeReported ? 'Đã báo' : 'Chưa báo' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>

        <app-table-pagination
          [totalItems]="filteredGuestProfiles.length"
          [pageIndex]="flatPageIndex()"
          [pageSize]="flatPageSize()"
          itemLabel="khách hàng"
          (pageIndexChange)="flatPageIndex.set($event)"
          (pageSizeChange)="flatPageSize.set($event)">
        </app-table-pagination>
      </div>

    </div>
  `
})
export class HostCustomersComponent {
  @Input() hasPermission!: (actionCode: string) => boolean;
  @Input() guestProfiles: GuestProfile[] = [];
  @Input() filteredGuestProfiles: GuestProfile[] = [];
  @Input() groupedGuestsByDate: any[] = [];
  @Input() vipGuestsCount: () => number = () => 0;

  @Input() guestFilterQuickRange!: WritableSignal<string>;
  @Input() guestGroupByDate!: WritableSignal<boolean>;
  @Input() guestSearchQuery!: WritableSignal<string>;
  @Input() guestFilterDateFrom!: WritableSignal<string>;
  @Input() guestFilterDateTo!: WritableSignal<string>;
  @Input() guestFilterTier!: WritableSignal<string>;

  @Output() onOpenAddGuest = new EventEmitter<void>();
  @Output() onExportPoliceReport = new EventEmitter<void>();
  @Output() onSetQuickDatePreset = new EventEmitter<'ALL' | 'TODAY' | 'YESTERDAY' | 'THIS_WEEK' | 'THIS_MONTH'>();
  @Output() onResetFilters = new EventEmitter<void>();
  @Output() onTogglePoliceReported = new EventEmitter<GuestProfile>();

  groupPageIndex = signal<number>(0);
  groupPageSize = signal<number>(5);
  flatPageIndex = signal<number>(0);
  flatPageSize = signal<number>(10);

  paginatedGroups(): any[] {
    const sorted = [...(this.groupedGuestsByDate || [])]
      .sort((a, b) => String(b.date || b.stayDate || '').localeCompare(String(a.date || a.stayDate || '')))
      .map(g => ({
        ...g,
        guests: [...(g.guests || [])].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0))
      }));
    return slicePage(sorted, this.groupPageIndex(), this.groupPageSize());
  }

  paginatedFlatGuests(): GuestProfile[] {
    const sorted = [...(this.filteredGuestProfiles || [])].sort((a, b) => {
      const da = String(a.stayDate || '');
      const db = String(b.stayDate || '');
      if (db !== da) return db.localeCompare(da);
      return (Number(b.id) || 0) - (Number(a.id) || 0);
    });
    return slicePage(sorted, this.flatPageIndex(), this.flatPageSize());
  }
}
