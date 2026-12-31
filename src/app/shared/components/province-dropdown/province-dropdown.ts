import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnInit,
  Output,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LocationProvince, LocationService } from '../../../core/services/location.service';

@Component({
  selector: 'app-province-dropdown',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    :host {
      display: block;
      position: relative;
      width: 100%;
    }
    .prov-input-wrap {
      display: flex;
      align-items: center;
      gap: 6px;
      width: 100%;
    }
    .prov-input {
      border: none;
      outline: none;
      background: transparent;
      width: 100%;
      font-size: 0.9rem;
      font-weight: 700;
      color: #0f172a;
      padding: 2px 0;
    }
    .prov-input::placeholder {
      color: #94a3b8;
      font-weight: 500;
    }
    .prov-clear-btn,
    .prov-caret-btn {
      border: none;
      background: transparent;
      color: #94a3b8;
      padding: 2px 4px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: color 0.16s ease, transform 0.2s ease;
    }
    .prov-clear-btn:hover { color: #ef4444; }
    .prov-caret-btn:hover { color: #4f46e5; }
    .prov-caret-btn.open { transform: rotate(180deg); color: #4f46e5; }

    .prov-dropdown-menu {
      position: absolute;
      top: calc(100% + 12px);
      left: -12px;
      min-width: 320px;
      width: max(100% + 24px, 320px);
      max-height: 340px;
      overflow-y: auto;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 18px;
      box-shadow: 0 22px 48px -12px rgba(15, 23, 42, 0.22);
      z-index: 2050;
      padding: 8px;
      animation: provDropIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) both;
      text-align: left;
    }
    .prov-dropdown-menu::-webkit-scrollbar { width: 5px; }
    .prov-dropdown-menu::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 999px;
    }
    .prov-drop-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 10px 8px;
      border-bottom: 1px solid #f1f5f9;
      margin-bottom: 6px;
      font-size: 0.72rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      color: #64748b;
    }
    .prov-option {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      width: 100%;
      padding: 9px 12px;
      border: none;
      border-radius: 12px;
      background: transparent;
      color: #0f172a;
      text-align: left;
      cursor: pointer;
      transition: background-color 0.14s ease, transform 0.14s ease;
    }
    .prov-option:hover {
      background: #eef2ff;
      transform: translateX(2px);
    }
    .prov-option.active {
      background: #4f46e5;
      color: #ffffff;
    }
    .prov-option-left {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .prov-icon-badge {
      width: 30px;
      height: 30px;
      border-radius: 9px;
      background: #f1f5f9;
      color: #4f46e5;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.8rem;
      flex-shrink: 0;
    }
    .prov-option.active .prov-icon-badge {
      background: rgba(255, 255, 255, 0.2);
      color: #ffffff;
    }
    .prov-name {
      font-size: 0.86rem;
      font-weight: 700;
      line-height: 1.2;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .prov-sub {
      font-size: 0.71rem;
      color: #64748b;
    }
    .prov-option.active .prov-sub {
      color: rgba(255, 255, 255, 0.82);
    }
    .prov-postcode-pill {
      font-size: 0.68rem;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 999px;
      background: #f1f5f9;
      color: #475569;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .prov-option.active .prov-postcode-pill {
      background: rgba(255, 255, 255, 0.22);
      color: #ffffff;
    }
    .prov-empty {
      padding: 14px 10px;
      text-align: center;
      font-size: 0.8rem;
      color: #64748b;
    }
    @keyframes provDropIn {
      from {
        opacity: 0;
        transform: translateY(-6px) scale(0.98);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }
  `],
  template: `
    <div class="prov-input-wrap">
      <input
        type="text"
        class="prov-input"
        [ngModel]="value"
        (ngModelChange)="onInputChange($event)"
        (focus)="openDropdown()"
        (keydown.enter)="onEnter()"
        (keydown.escape)="closeDropdown()"
        [placeholder]="placeholder"
        autocomplete="off"
      />
      <button
        *ngIf="value"
        type="button"
        class="prov-clear-btn"
        (mousedown)="$event.preventDefault()"
        (click)="clearValue($event)"
        title="Xóa địa điểm">
        <i class="fas fa-xmark"></i>
      </button>
      <button
        type="button"
        class="prov-caret-btn"
        [class.open]="isOpen()"
        (mousedown)="$event.preventDefault()"
        (click)="toggleDropdown($event)"
        title="Chọn Tỉnh / Thành phố">
        <i class="fas fa-chevron-down" style="font-size: 0.72rem;"></i>
      </button>
    </div>

    <div *ngIf="isOpen()" class="prov-dropdown-menu" (mousedown)="$event.preventDefault()">
      <div class="prov-drop-header">
        <span><i class="fas fa-map-location-dot text-primary me-1"></i>Tỉnh / Thành phố ({{ filteredProvinces().length }})</span>
        <span class="text-primary">34 đơn vị mới</span>
      </div>

      <button
        type="button"
        class="prov-option"
        [class.active]="!value"
        (click)="selectProvince(null)">
        <div class="prov-option-left">
          <span class="prov-icon-badge"><i class="fas fa-globe-asia"></i></span>
          <div>
            <div class="prov-name">Tất cả Tỉnh / Thành phố</div>
            <div class="prov-sub">Hiển thị toàn bộ khách sạn đang còn phòng</div>
          </div>
        </div>
      </button>

      <button
        *ngFor="let p of filteredProvinces()"
        type="button"
        class="prov-option"
        [class.active]="isSelected(p)"
        (click)="selectProvince(p)">
        <div class="prov-option-left">
          <span class="prov-icon-badge">
            <i class="fas" [ngClass]="p.administrativeUnit === 'Thành phố' ? 'fa-city' : 'fa-location-dot'"></i>
          </span>
          <div class="text-truncate">
            <div class="prov-name">{{ p.fullName }}</div>
            <div class="prov-sub">{{ p.nameEn || p.administrativeUnit }}</div>
          </div>
        </div>
        <span *ngIf="p.defaultPostcode" class="prov-postcode-pill">{{ p.defaultPostcode }}</span>
      </button>

      <div *ngIf="filteredProvinces().length === 0" class="prov-empty">
        Không khớp tỉnh thành — nhấn <strong>Enter</strong> để tìm theo "{{ value }}"
      </div>
    </div>
  `
})
export class ProvinceDropdownComponent implements OnInit {
  private readonly locationService = inject(LocationService);
  private readonly elRef = inject(ElementRef);

  @Input() value = '';
  @Input() placeholder = 'Chọn hoặc nhập Tỉnh / Thành phố...';
  @Output() valueChange = new EventEmitter<string>();
  @Output() provinceSelect = new EventEmitter<LocationProvince | null>();
  @Output() searchSubmit = new EventEmitter<void>();

  provinces = signal<LocationProvince[]>([]);
  isOpen = signal<boolean>(false);
  private filterText = signal<string>('');

  readonly filteredProvinces = computed(() => {
    const raw = this.filterText().trim();
    const all = this.provinces();
    if (!raw) return all;
    const norm = this.normalize(raw);
    return all.filter(p => {
      const hay = this.normalize(`${p.fullName} ${p.name} ${p.nameEn || ''} ${p.postcodePrefix || ''} ${p.defaultPostcode || ''}`);
      return hay.includes(norm);
    });
  });

  ngOnInit(): void {
    this.locationService.getProvinces().subscribe({
      next: list => this.provinces.set(list || []),
      error: () => {}
    });
  }

  openDropdown(): void {
    this.filterText.set('');
    this.isOpen.set(true);
  }

  closeDropdown(): void {
    this.isOpen.set(false);
  }

  toggleDropdown(event: Event): void {
    event.stopPropagation();
    if (this.isOpen()) {
      this.closeDropdown();
    } else {
      this.openDropdown();
    }
  }

  onInputChange(val: string): void {
    this.value = val;
    this.filterText.set(val || '');
    this.isOpen.set(true);
    this.valueChange.emit(val);
  }

  selectProvince(p: LocationProvince | null): void {
    const nextVal = p ? p.name : '';
    this.value = nextVal;
    this.filterText.set('');
    this.valueChange.emit(nextVal);
    this.provinceSelect.emit(p);
    this.closeDropdown();
  }

  clearValue(event: Event): void {
    event.stopPropagation();
    this.selectProvince(null);
  }

  onEnter(): void {
    this.closeDropdown();
    this.searchSubmit.emit();
  }

  isSelected(p: LocationProvince): boolean {
    if (!this.value) return false;
    const v = this.normalize(this.value);
    return v === this.normalize(p.name) || v === this.normalize(p.fullName);
  }

  @HostListener('document:click', ['$event'])
  onDocClick(event: Event): void {
    if (!this.elRef.nativeElement.contains(event.target)) {
      this.closeDropdown();
    }
  }

  private normalize(s: string): string {
    return (s || '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }
}
