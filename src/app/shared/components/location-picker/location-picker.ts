import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LocationService,
  LocationProvince,
  LocationWard,
  LocationHamlet,
  LocationSelection
} from '../../../core/services/location.service';

@Component({
  selector: 'app-location-picker',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './location-picker.html',
  styleUrls: ['./location-picker.css']
})
export class LocationPickerComponent implements OnInit {
  private readonly locationService = inject(LocationService);

  @Input() includePostcode = true;
  @Output() locationChange = new EventEmitter<LocationSelection>();

  readonly hamletTypeOptions = [
    { value: 'THÔN', label: 'Thôn' },
    { value: 'TỔ DÂN PHỐ', label: 'Tổ dân phố' },
    { value: 'XÓM', label: 'Xóm' },
    { value: 'ẤP', label: 'Ấp' },
    { value: 'BẢN', label: 'Bản' },
    { value: 'KHU PHỐ', label: 'Khu phố' },
    { value: 'KHỐI', label: 'Khối' }
  ];

  provinces = signal<LocationProvince[]>([]);
  wards = signal<LocationWard[]>([]);
  hamlets = signal<LocationHamlet[]>([]);

  selectedProvinceCode = signal<string>('');
  selectedWardCode = signal<string>('');
  selectedHamletId = signal<number | null>(null);
  streetDetail = signal<string>('');
  postcodeInput = signal<string>('');
  postcodePop = signal<boolean>(false);

  isLoadingWards = signal<boolean>(false);
  isLoadingHamlets = signal<boolean>(false);
  isLookingUp = signal<boolean>(false);

  statusMsg = signal<string>('');
  statusTone = signal<'info' | 'success' | 'error'>('info');

  showAddHamlet = signal<boolean>(false);
  newHamletType = signal<string>('THÔN');
  newHamletName = signal<string>('');
  isSavingHamlet = signal<boolean>(false);

  private popTimer: any = null;

  ngOnInit(): void {
    this.locationService.getProvinces().subscribe({
      next: list => this.provinces.set(list || []),
      error: () => this.setStatus('Không kết nối được Location Service (cổng 8087).', 'error')
    });
  }

  onProvinceChange(code: string): void {
    this.selectedProvinceCode.set(code);
    this.selectedWardCode.set('');
    this.selectedHamletId.set(null);
    this.wards.set([]);
    this.hamlets.set([]);
    this.showAddHamlet.set(false);
    this.statusMsg.set('');

    const prov = this.provinces().find(p => p.code === code);
    this.updatePostcode(prov?.defaultPostcode || '');

    if (code) {
      this.isLoadingWards.set(true);
      this.locationService.getWards(code).subscribe({
        next: list => {
          this.wards.set(list || []);
          this.isLoadingWards.set(false);
        },
        error: () => this.isLoadingWards.set(false)
      });
    }
    this.emitSelection();
  }

  onWardChange(code: string): void {
    this.selectedWardCode.set(code);
    this.selectedHamletId.set(null);
    this.hamlets.set([]);
    this.showAddHamlet.set(false);

    const ward = this.wards().find(w => w.code === code);
    if (ward?.postcode) this.updatePostcode(ward.postcode);

    if (code) {
      this.isLoadingHamlets.set(true);
      this.locationService.getHamlets(code).subscribe({
        next: list => {
          this.hamlets.set(list || []);
          this.isLoadingHamlets.set(false);
        },
        error: () => this.isLoadingHamlets.set(false)
      });
    }
    this.emitSelection();
  }

  onHamletSelect(id: number | null): void {
    this.selectedHamletId.set(id);
    const h = this.hamlets().find(x => x.id === id);
    if (h?.postcode) this.updatePostcode(h.postcode);
    this.emitSelection();
  }

  onPostcodeManualChange(val: string): void {
    this.postcodeInput.set(val);
    this.emitSelection();
  }

  saveNewHamlet(): void {
    const wardCode = this.selectedWardCode();
    const name = this.newHamletName().trim();
    if (!wardCode || !name) return;

    this.isSavingHamlet.set(true);
    this.locationService.createHamlet({
      wardCode,
      name,
      hamletType: this.newHamletType(),
      postcode: this.postcodeInput().trim() || undefined
    }).subscribe({
      next: created => {
        this.isSavingHamlet.set(false);
        this.hamlets.update(list => list.some(x => x.id === created.id) ? list : [...list, created]);
        this.selectedHamletId.set(created.id);
        this.newHamletName.set('');
        this.showAddHamlet.set(false);
        this.setStatus(`Đã thêm "${created.fullName}" vào cơ sở dữ liệu địa chỉ.`, 'success');
        this.emitSelection();
      },
      error: () => {
        this.isSavingHamlet.set(false);
        this.setStatus('Không thể lưu thôn mới, vui lòng thử lại.', 'error');
      }
    });
  }

  lookupByPostcode(): void {
    const code = this.postcodeInput().trim();
    if (code.length < 2) {
      this.setStatus('Nhập tối thiểu 2 chữ số mã bưu chính để tra ngược (VD: 11120, 49527).', 'error');
      return;
    }

    this.isLookingUp.set(true);
    this.statusMsg.set('');
    this.locationService.lookupPostcode(code).subscribe({
      next: res => {
        this.isLookingUp.set(false);
        if (res.wards && res.wards.length > 0) {
          const first = res.wards[0];
          this.selectedProvinceCode.set(first.provinceCode);
          this.updatePostcode(first.postcode || code);
          this.locationService.getWards(first.provinceCode).subscribe(wList => {
            this.wards.set(wList || []);
            this.selectedWardCode.set(first.code);
            this.onWardChange(first.code);
            this.setStatus(`Khớp mã bưu chính ${code}: ${first.fullName}, ${first.provinceFullName || ''}`, 'success');
          });
        } else if (res.provinces && res.provinces.length > 0) {
          const prov = res.provinces[0];
          this.onProvinceChange(prov.code);
          this.setStatus(`Khớp mã vùng bưu chính ${code}: ${prov.fullName}`, 'info');
        } else {
          this.setStatus(`Không tìm thấy địa chỉ khớp mã bưu chính "${code}".`, 'error');
        }
      },
      error: () => {
        this.isLookingUp.set(false);
        this.setStatus('Mã bưu chính không hợp lệ (nhập 2–5 chữ số).', 'error');
      }
    });
  }

  emitSelection(): void {
    const prov = this.provinces().find(p => p.code === this.selectedProvinceCode());
    const ward = this.wards().find(w => w.code === this.selectedWardCode());
    const hamlet = this.hamlets().find(h => h.id === this.selectedHamletId());

    const postcode = this.postcodeInput().trim();

    const parts = [
      this.streetDetail().trim(),
      hamlet?.fullName || '',
      ward?.fullName || '',
      prov?.fullName || ''
    ].filter(Boolean);

    let fullAddress = parts.join(', ');
    if (this.includePostcode && postcode && fullAddress) {
      fullAddress = `${fullAddress} (${postcode})`;
    }

    this.locationChange.emit({
      provinceCode: prov?.code || '',
      provinceName: prov?.fullName || '',
      provinceShortName: prov?.name || '',
      wardCode: ward?.code || '',
      wardName: ward?.fullName || '',
      hamletId: hamlet?.id || null,
      hamletName: hamlet?.fullName || '',
      streetDetail: this.streetDetail().trim(),
      postcode,
      fullAddress
    });
  }

  private updatePostcode(val: string): void {
    this.postcodeInput.set(val);
    if (val) {
      this.postcodePop.set(false);
      clearTimeout(this.popTimer);
      requestAnimationFrame(() => {
        this.postcodePop.set(true);
        this.popTimer = setTimeout(() => this.postcodePop.set(false), 380);
      });
    }
  }

  private setStatus(msg: string, tone: 'info' | 'success' | 'error'): void {
    this.statusMsg.set(msg);
    this.statusTone.set(tone);
  }
}
