import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Property, Amenity, RoomType } from '../../../shared/models/dashboard.models';
import { ToastService } from '../../../core/services/toast.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-room-type-batch-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './room-type-batch-modal.component.html',
  styleUrls: ['./room-type-batch-modal.component.css']
})
export class RoomTypeBatchModalComponent {
  private http = inject(HttpClient);
  private toastService = inject(ToastService);

  @Input() isOpen = false;
  @Input() properties: Property[] = [];
  @Input() customAmenities: Amenity[] = [];
  @Input() commissionRate: number = 10;
  @Input() vatRate: number = 10;
  @Input() set currentPropertyId(val: any) {
    this._currentPropertyId = val;
    if (this.form && !this.isEditMode) this.form.propertyId = val || '';
  }
  _currentPropertyId: any = null;

  @Input() set editingRoomType(val: RoomType | null) {
    this._editingRoomType = val;
    if (val) {
      this.form = {
        id: val.id,
        propertyId: val.propertyId,
        name: val.name,
        basePrice: val.basePrice,
        areaSquareMeter: val.areaSquareMeter || null,
        maxOccupants: val.maxOccupants || null,
        imageUrl: val.imageUrl || '',
        videoUrl: val.videoUrl || '',
        galleryImages: val.galleryImages || '',
        amenities: val.amenities || '',
        description: val.description || '',
        vatInclusive: val.vatInclusive !== false
      };
      this.currentStep = 1;
      this.amenitySearch = '';
    } else {
      this.resetForm();
    }
  }
  _editingRoomType: RoomType | null = null;
  get isEditMode(): boolean {
    return !!this._editingRoomType;
  }

  @Output() onClose = new EventEmitter<void>();
  @Output() onBatchCreated = new EventEmitter<void>();

  currentStep = 1;
  animClass = 'rtm-anim-in';
  amenitySearch = '';

  form: any = {
    propertyId: this._currentPropertyId || '',
    name: '',
    basePrice: null,
    areaSquareMeter: null,
    maxOccupants: null,
    imageUrl: '',
    videoUrl: '',
    galleryImages: '',
    amenities: '',
    description: '',
    vatInclusive: true
  };

  isSubmitting = false;
  isUploadingCover = false;
  isUploadingGallery = false;
  isUploadingVideo = false;

  getCommissionAmount(): number {
    const base = Number(this.form.basePrice) || 0;
    const rate = Number(this.commissionRate) || 10;
    return Math.round(base * (rate / 100));
  }

  getVatAmount(): number {
    const base = Number(this.form.basePrice) || 0;
    const rate = Number(this.vatRate) || 8;
    if (rate <= 0 || base <= 0) return 0;
    // Inclusive: back-out VAT from room price (base * r / (100 + r)); Exclusive: add VAT on top (base * r / 100)
    return this.form.vatInclusive
      ? Math.round((base * rate) / (100 + rate))
      : Math.round((base * rate) / 100);
  }

  getCustomerPayAmount(): number {
    const base = Number(this.form.basePrice) || 0;
    return this.form.vatInclusive ? base : base + this.getVatAmount();
  }

  getHostReceivableAmount(): number {
    const base = Number(this.form.basePrice) || 0;
    const comm = this.getCommissionAmount();
    if (this.form.vatInclusive) {
      return Math.max(0, base - comm - this.getVatAmount());
    }
    return Math.max(0, base - comm);
  }

  getFormattedPrice(): string {
    if (!this.form.basePrice) return '';
    return this.form.basePrice.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  onPriceInput(event: any): void {
    const rawValue = event.target.value.replace(/[^0-9]/g, '');
    if (!rawValue) {
      this.form.basePrice = null;
      event.target.value = '';
      return;
    }
    this.form.basePrice = parseInt(rawValue, 10);
    event.target.value = this.form.basePrice.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  canGoToStep(step: number): boolean {
    if (step === 1) return true;
    if (step === 2 || step === 3) {
      return !!(this.form.propertyId && this.form.name && this.form.basePrice);
    }
    return false;
  }

  goToStep(step: number): void {
    if (this.canGoToStep(step) && step !== this.currentStep) {
      this.currentStep = step;
    }
  }

  nextStep(): void {
    this.goToStep(this.currentStep + 1);
  }

  prevStep(): void {
    if (this.currentStep > 1) {
      this.goToStep(this.currentStep - 1);
    }
  }

  getAmenitiesList(): Amenity[] {
    return this.customAmenities || [];
  }

  getFilteredAmenitiesList(): Amenity[] {
    const list = this.getAmenitiesList();
    const q = this.amenitySearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(a => (a.name || '').toLowerCase().includes(q));
  }

  selectAllAmenities(): void {
    const names = this.getAmenitiesList().map(a => a.name).filter(Boolean);
    this.form.amenities = names.join(', ');
  }

  clearAllAmenities(): void {
    this.form.amenities = '';
  }

  getAmenityIcon(name: string, customIcon?: string): string {
    if (customIcon && customIcon.startsWith('fa-')) return customIcon;
    const lower = (name || '').toLowerCase();
    if (lower.includes('wifi')) return 'fa-wifi';
    if (lower.includes('điều hòa') || lower.includes('lạnh')) return 'fa-snowflake';
    if (lower.includes('tv')) return 'fa-tv';
    if (lower.includes('tủ lạnh') || lower.includes('minibar')) return 'fa-wine-glass';
    if (lower.includes('bồn tắm') || lower.includes('jacuzzi')) return 'fa-bath';
    if (lower.includes('bảo vệ') || lower.includes('lễ tân') || lower.includes('khóa')) return 'fa-shield-halved';
    if (lower.includes('thang máy')) return 'fa-elevator';
    if (lower.includes('bãi đỗ') || lower.includes('xe')) return 'fa-square-parking';
    if (lower.includes('dọn phòng')) return 'fa-broom';
    if (lower.includes('giặt')) return 'fa-shirt';
    if (lower.includes('sân bay') || lower.includes('đưa đón')) return 'fa-van-shuttle';
    if (lower.includes('bữa sáng') || lower.includes('nhà hàng') || lower.includes('bar') || lower.includes('ăn')) return 'fa-utensils';
    if (lower.includes('hồ bơi') || lower.includes('bể bơi')) return 'fa-person-swimming';
    if (lower.includes('gym') || lower.includes('fitness')) return 'fa-dumbbell';
    if (lower.includes('trẻ em')) return 'fa-child-reaching';
    if (lower.includes('bbq') || lower.includes('sân vườn')) return 'fa-fire-burner';
    if (lower.includes('thú cưng')) return 'fa-paw';
    if (lower.includes('ban công') || lower.includes('view') || lower.includes('cửa')) return 'fa-door-open';
    if (lower.includes('két')) return 'fa-vault';
    if (lower.includes('giường') || lower.includes('nệm')) return 'fa-bed';
    return 'fa-circle-check';
  }

  isAmenitySelected(name: string): boolean {
    if (!this.form.amenities) return false;
    return this.form.amenities
      .split(',')
      .map((s: string) => s.trim().toLowerCase())
      .includes(name.toLowerCase());
  }

  toggleAmenity(name: string): void {
    const current = (this.form.amenities || '')
      .split(',')
      .map((s: string) => s.trim())
      .filter(Boolean);
    const idx = current.findIndex((s: string) => s.toLowerCase() === name.toLowerCase());
    if (idx >= 0) current.splice(idx, 1);
    else current.push(name);
    this.form.amenities = current.join(', ');
  }

  getSelectedCount(): number {
    if (!this.form.amenities) return 0;
    return this.form.amenities
      .split(',')
      .map((s: string) => s.trim())
      .filter(Boolean).length;
  }

  private appendMediaScope(formData: FormData): void {
    if (this.form?.propertyId) {
      formData.append('propertyId', String(this.form.propertyId));
    }
    if (this.form?.id) {
      formData.append('roomTypeId', String(this.form.id));
    } else {
      formData.append('category', 'draft');
    }
  }

  onCoverFileSelected(event: any): void {
    const file = event.target.files?.[0];
    if (!file) return;
    this.isUploadingCover = true;
    const formData = new FormData();
    formData.append('files', file);
    this.appendMediaScope(formData);
    this.http.post<string[]>(environment.apiUrl + '/media/images/upload', formData).subscribe({
      next: (urls) => {
        if (urls && urls.length > 0) this.form.imageUrl = urls[0];
        this.isUploadingCover = false;
        this.toastService.success('Đã tải ảnh đại diện hạng phòng!');
      },
      error: () => {
        this.isUploadingCover = false;
        const reader = new FileReader();
        reader.onload = (e: any) => {
          this.form.imageUrl = e.target.result;
        };
        reader.readAsDataURL(file);
        this.toastService.success('Đã chọn ảnh đại diện cục bộ!');
      }
    });
  }

  onGalleryFilesSelected(event: any): void {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    this.isUploadingGallery = true;
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) formData.append('files', files[i]);
    this.appendMediaScope(formData);
    this.http.post<string[]>(environment.apiUrl + '/media/images/upload', formData).subscribe({
      next: (urls) => {
        if (urls && urls.length > 0) {
          const current = this.getGalleryArray();
          this.form.galleryImages = [...current, ...urls].join(',');
          this.toastService.success(`Đã tải thêm ${urls.length} ảnh!`);
        }
        this.isUploadingGallery = false;
      },
      error: () => {
        this.isUploadingGallery = false;
        const current = this.getGalleryArray();
        let loaded = 0;
        for (let i = 0; i < files.length; i++) {
          const reader = new FileReader();
          reader.onload = (e: any) => {
            current.push(e.target.result);
            loaded++;
            if (loaded === files.length) {
              this.form.galleryImages = current.join(',');
              this.toastService.success(`Đã chọn ${files.length} ảnh cục bộ!`);
            }
          };
          reader.readAsDataURL(files[i]);
        }
      }
    });
  }

  onVideoFileSelected(event: any): void {
    const file = event.target.files?.[0];
    if (!file) return;
    this.isUploadingVideo = true;
    const formData = new FormData();
    formData.append('file', file);
    this.appendMediaScope(formData);
    this.http.post<any>(environment.apiUrl + '/media/videos/upload', formData).subscribe({
      next: (res) => {
        this.form.videoUrl = res?.url || res;
        this.isUploadingVideo = false;
        this.toastService.success('Đã tải video tour thành công!');
      },
      error: () => {
        this.isUploadingVideo = false;
        this.form.videoUrl = URL.createObjectURL(file);
        this.toastService.success('Đã chọn video tour cục bộ!');
      }
    });
  }

  getGalleryArray(): string[] {
    if (!this.form.galleryImages) return [];
    return this.form.galleryImages.split(',').filter(Boolean);
  }

  removeGalleryImage(index: number): void {
    const arr = this.getGalleryArray();
    arr.splice(index, 1);
    this.form.galleryImages = arr.join(',');
  }

  submitForm(): void {
    if (!this.form.propertyId || !this.form.name || !this.form.basePrice) {
      this.toastService.error('Vui lòng điền đầy đủ Tên, Cơ sở và Giá!');
      return;
    }
    if (!this.form.imageUrl) {
      this.toastService.error('Vui lòng chọn ảnh đại diện cho Hạng phòng!');
      return;
    }

    this.isSubmitting = true;
    const payload = {
      propertyId: Number(this.form.propertyId),
      name: this.form.name,
      basePrice: Number(this.form.basePrice),
      areaSquareMeter: this.form.areaSquareMeter ? Number(this.form.areaSquareMeter) : null,
      maxOccupants: this.form.maxOccupants ? Number(this.form.maxOccupants) : null,
      imageUrl: this.form.imageUrl,
      galleryImages: this.form.galleryImages,
      videoUrl: this.form.videoUrl,
      amenities: this.form.amenities,
      description: this.form.description,
      vatInclusive: this.form.vatInclusive ?? true
    };

    if (this.isEditMode && this.form.id) {
      this.http.put(`${environment.apiUrl}/stay-manager/room-types/${this.form.id}`, payload).subscribe({
        next: () => {
          this.isSubmitting = false;
          this.toastService.success(`Đã cập nhật Hạng phòng: ${this.form.name}!`);
          this.onBatchCreated.emit();
          this.resetForm();
          this.onClose.emit();
        },
        error: (err) => {
          this.isSubmitting = false;
          this.toastService.error('Lỗi khi cập nhật Hạng phòng: ' + (err.error?.message || err.message));
        }
      });
    } else {
      this.http.post(environment.apiUrl + '/stay-manager/room-types', payload).subscribe({
        next: () => {
          this.isSubmitting = false;
          this.toastService.success(`Đã lưu Hạng phòng: ${this.form.name}!`);
          this.onBatchCreated.emit();
          this.resetForm();
          this.onClose.emit();
        },
        error: (err) => {
          this.isSubmitting = false;
          this.toastService.error('Lỗi khi lưu Hạng phòng: ' + (err.error?.message || err.message));
        }
      });
    }
  }

  resetForm(): void {
    this.currentStep = 1;
    this.amenitySearch = '';
    this._editingRoomType = null;
    this.form = {
      propertyId: this._currentPropertyId || '',
      name: '',
      basePrice: null,
      areaSquareMeter: null,
      maxOccupants: null,
      imageUrl: '',
      videoUrl: '',
      galleryImages: '',
      amenities: '',
      description: '',
      vatInclusive: true
    };
  }
}
