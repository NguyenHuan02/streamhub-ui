import { Component, Input, Output, EventEmitter, OnInit, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActiveBillingReceipt, Property } from '../../../shared/models/dashboard.models';
import { numberToVietnameseWords } from '../../../shared/utils/vietnamese-currency-words.util';

@Component({
  selector: 'app-guest-invoice-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<div class="invoice-modal-overlay" *ngIf="isOpen" (click)="closeModal()">
  <div class="invoice-modal-dialog" (click)="$event.stopPropagation()">
    
    <!-- TOP TOOLBAR -->
    <div class="invoice-toolbar d-flex align-items-center justify-content-between">
      <div class="d-flex align-items-center gap-2">
        <span class="toolbar-title-pill">
          <i class="fas fa-file-invoice me-1 text-primary"></i> HÓA ĐƠN XUẤT CHO KHÁCH HÀNG
        </span>
        <span class="toolbar-status-pill">
          <i class="fas fa-check-circle me-1"></i> ĐÃ THANH TOÁN
        </span>
      </div>

      <div class="d-flex align-items-center gap-2">
        <button type="button" class="btn-invoice-print" (click)="printInvoice()">
          <i class="fas fa-print me-1.5"></i> In Hóa Đơn (A4)
        </button>
        <button type="button" class="btn-invoice-close" (click)="closeModal()">
          <i class="fas fa-times me-1"></i> Đóng
        </button>
      </div>
    </div>

    <!-- MAIN SCROLL CONTAINER -->
    <div class="invoice-scroll-container">
      
      <!-- 1. OFFICIAL PRINTABLE WHITE PAPER FOLIO -->
      <div class="official-invoice-paper" id="printableGuestInvoicePaper">
        
        <!-- BRAND HEADER -->
        <div class="brand-header-flex">
          <div class="d-flex align-items-center gap-3">
            <div class="brand-emblem">
              <i class="fas fa-hotel"></i>
            </div>
            <div>
              <h4 class="hotel-name mb-0">{{ property?.name || 'SMARTSTAY HOSPITALITY RESORT & HOTEL' }}</h4>
              <div class="hotel-contact-line">
                <i class="fas fa-map-marker-alt me-1 text-muted"></i> {{ property?.address || '120 Bạch Đằng, Quận Hải Châu, TP. Đà Nẵng' }}
              </div>
              <div class="hotel-contact-line">
                <span><i class="fas fa-phone-alt me-1 text-muted"></i> Hotline: {{ property?.phone || '0912 345 678' }}</span>
                <span class="mx-2">•</span>
                <span>MST: <strong>0108992345-001</strong></span>
              </div>
            </div>
          </div>

          <div class="invoice-meta-box">
            <div class="meta-row"><strong>Ký hiệu:</strong> STAY/26E</div>
            <div class="meta-row"><strong>Số HĐ:</strong> <span class="font-mono text-danger fw-bold">{{ invoiceNumber }}</span></div>
            <div class="meta-row"><strong>Ngày lập:</strong> {{ currentDateStr }}</div>
          </div>
        </div>

        <div class="divider-double my-3"></div>

        <!-- INVOICE TITLE -->
        <div class="text-center my-3">
          <h3 class="invoice-main-title mb-1">HÓA ĐƠN BÁN HÀNG & DỊCH VỤ LƯU TRÚ</h3>
          <div class="invoice-sub-title">HOTEL GUEST FOLIO & OFFICIAL RECEIPT</div>
          <div class="invoice-date-line fst-italic">
            Thời điểm xuất: {{ currentTimeStr }}
          </div>
        </div>

        <!-- CUSTOMER & STAY INFO TABLE -->
        <div class="guest-info-table-box mb-3">
          <table class="table-guest-details">
            <tr>
              <td class="info-label-cell" style="width: 18%;">Khách hàng (Guest):</td>
              <td class="info-value-cell" style="width: 32%;">
                <strong class="text-uppercase">{{ billing?.customer?.fullName || 'Khách vãng lai' }}</strong>
              </td>
              <td class="info-label-cell" style="width: 18%;">Số phòng (Room No):</td>
              <td class="info-value-cell" style="width: 32%;">
                <strong class="text-primary font-mono fs-6">Phòng {{ billing?.room?.roomNumber }}</strong> 
                <span class="text-muted ms-1">({{ billing?.room?.roomType || 'Standard' }})</span>
              </td>
            </tr>
            <tr>
              <td class="info-label-cell">CCCD / Passport:</td>
              <td class="info-value-cell font-mono">{{ billing?.customer?.identityCard || 'Chưa cập nhật' }}</td>
              <td class="info-label-cell">Ngày nhận (Check-in):</td>
              <td class="info-value-cell font-mono">{{ billing?.stayDetails?.checkInDate }}</td>
            </tr>
            <tr>
              <td class="info-label-cell">Số điện thoại:</td>
              <td class="info-value-cell font-mono">{{ billing?.customer?.phone || 'Chưa cung cấp' }}</td>
              <td class="info-label-cell">Ngày trả (Check-out):</td>
              <td class="info-value-cell font-mono">{{ billing?.stayDetails?.checkOutDate }}</td>
            </tr>
            <tr>
              <td class="info-label-cell">Địa chỉ / Email:</td>
              <td class="info-value-cell">{{ billing?.customer?.address || billing?.customer?.email || 'Việt Nam' }}</td>
              <td class="info-label-cell">Số đêm lưu trú:</td>
              <td class="info-value-cell"><strong>{{ billing?.stayDetails?.nightsCount || 1 }} đêm</strong> (Nights)</td>
            </tr>
          </table>
        </div>

        <!-- ITEMIZED CHARGES TABLE -->
        <div class="itemized-charges-box mb-3">
          <table class="table-charges">
            <thead>
              <tr>
                <th class="text-center" style="width: 6%;">STT</th>
                <th style="width: 44%;">Nội Dung / Diễn Giải Dịch Vụ (Description)</th>
                <th class="text-center" style="width: 10%;">ĐVT</th>
                <th class="text-center" style="width: 10%;">Số Lượng</th>
                <th class="text-end" style="width: 15%;">Đơn Giá (VND)</th>
                <th class="text-end" style="width: 15%;">Thành Tiền (VND)</th>
              </tr>
            </thead>
            <tbody>
              <!-- Tiền phòng -->
              <tr>
                <td class="text-center font-mono">1</td>
                <td>
                  <strong>Tiền thuê phòng nghỉ #{{ billing?.room?.roomNumber }}</strong>
                  <div class="text-muted micro-text">Hạng phòng: {{ billing?.room?.roomType || 'Standard' }} ({{ billing?.stayDetails?.checkInDate }} - {{ billing?.stayDetails?.checkOutDate }})</div>
                </td>
                <td class="text-center">Đêm</td>
                <td class="text-center font-mono">{{ billing?.stayDetails?.nightsCount || 1 }}</td>
                <td class="text-end font-mono">{{ effectiveRoomUnitPrice | number }}</td>
                <td class="text-end font-mono fw-bold">{{ billing?.stayDetails?.totalRoomCharge | number }}</td>
              </tr>

              <!-- Dịch vụ phụ nếu có -->
              <tr *ngFor="let s of billing?.servicesUsed; let idx = index">
                <td class="text-center font-mono">{{ idx + 2 }}</td>
                <td>
                  <strong>{{ s.itemName }}</strong>
                  <span class="badge bg-light text-secondary border ms-1" style="font-size: 0.65rem;">Minibar / F&B</span>
                </td>
                <td class="text-center">Phần</td>
                <td class="text-center font-mono">{{ s.quantity }}</td>
                <td class="text-end font-mono">{{ s.unitPrice | number }}</td>
                <td class="text-end font-mono fw-bold">{{ s.totalPrice | number }}</td>
              </tr>

              <!-- Voucher giảm giá nếu có -->
              <tr *ngIf="billing?.stayDetails?.discountAmount && (billing?.stayDetails?.discountAmount || 0) > 0">
                <td class="text-center font-mono">•</td>
                <td colspan="4" class="text-success fst-italic">
                  <i class="fas fa-tag me-1"></i> Chiết khấu khuyến mãi (Voucher {{ billing?.stayDetails?.appliedVoucherCode || 'PROMO' }})
                </td>
                <td class="text-end font-mono text-success fw-bold">- {{ billing?.stayDetails?.discountAmount | number }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- FINANCIAL SUMMARY & VAT CALCULATION -->
        <div class="finance-grid mb-3">
          <div class="payment-notes-box">
            <div class="note-title"><i class="fas fa-info-circle me-1 text-primary"></i> Thông tin thanh toán:</div>
            <div class="note-content">
              <div>• Hình thức: <strong>{{ getPaymentMethodText(billing?.paymentMethod) }}</strong></div>
              <div>• Trạng thái: <strong class="text-success">Đã hoàn tất thanh toán</strong></div>
              <div>• Kênh hóa đơn: Hóa đơn điện tử có mã xác thực hệ thống</div>
            </div>
          </div>

          <div>
            <table class="table-totals">
              <tr>
                <td class="text-muted">Cộng tiền hàng / dịch vụ:</td>
                <td class="text-end font-mono fw-bold">{{ subTotalAmount | number }} VND</td>
              </tr>
              <tr>
                <td class="text-muted">
                  Thuế GTGT (VAT {{ billing?.stayDetails?.vatRate || 10 }}%):
                  <div class="micro-text" style="font-size: 0.7rem;">
                    {{ billing?.stayDetails?.vatInclusive ? '(Đã gồm trong giá phòng)' : '(Cộng thêm vào hóa đơn)' }}
                  </div>
                </td>
                <td class="text-end font-mono fw-bold">
                  {{ billing?.stayDetails?.vatAmount | number }} VND
                </td>
              </tr>
              <tr *ngIf="(billing?.depositPaid || 0) > 0">
                <td class="text-muted">Tiền đặt cọc đã thanh toán:</td>
                <td class="text-end font-mono text-primary fw-bold">- {{ billing?.depositPaid | number }} VND</td>
              </tr>
              <tr class="total-payable-row">
                <td>
                  <strong class="fs-6">TỔNG TIỀN THANH TOÁN:</strong>
                  <div class="micro-text text-muted fst-italic">(TOTAL AMOUNT DUE / PAID)</div>
                </td>
                <td class="text-end font-mono text-danger fw-bolder fs-5">
                  {{ billing?.finalTotalDue | number }} VND
                </td>
              </tr>
            </table>
          </div>
        </div>

        <!-- AMOUNT IN WORDS -->
        <div class="amount-in-words-box mb-4">
          <span class="words-label">Số tiền viết bằng chữ:</span>
          <span class="words-value">{{ amountInWords }}</span>
        </div>

        <!-- SIGNATURES & STAMP SECTION (DIGITAL SIGNING ENABLED) -->
        <div class="signatures-grid">
          
          <!-- KHÁCH HÀNG SIGNATURE -->
          <div class="sig-col">
            <div class="sig-title">KHÁCH HÀNG (Guest)</div>
            <div class="sig-sub text-muted">(Ký xác nhận dịch vụ)</div>
            
            <div class="signature-interactive-slot" (click)="openSignatureModal('GUEST')">
              <div *ngIf="!guestSignatureImage" class="sig-placeholder">
                <i class="fas fa-signature text-primary me-1"></i>
                <span>Bấm vào đây để ký online</span>
              </div>
              <div *ngIf="guestSignatureImage" class="sig-image-wrapper">
                <img [src]="guestSignatureImage" alt="Chữ ký khách hàng" class="sig-img">
                <div class="sig-timestamp">{{ guestSignatureTimestamp }}</div>
                <button type="button" class="btn-sig-remove" (click)="removeSignature('GUEST', $event)" title="Xóa chữ ký">
                  <i class="fas fa-times"></i>
                </button>
              </div>
            </div>

            <div class="sig-name">{{ billing?.customer?.fullName || '....................................' }}</div>
          </div>

          <!-- PAID STAMP (CENTER) -->
          <div class="stamp-box-col">
            <div class="paid-stamp">
              <div class="stamp-inner">
                <div class="stamp-top">SMARTSTAY</div>
                <div class="stamp-mid">★ ĐÃ THANH TOÁN ★</div>
                <div class="stamp-bot">PAID - {{ currentDateStr }}</div>
              </div>
            </div>
          </div>

          <!-- LỄ TÂN / THU NGÂN SIGNATURE -->
          <div class="sig-col">
            <div class="sig-title">LỄ TÂN / THU NGÂN (Cashier)</div>
            <div class="sig-sub text-muted">(Ký & đóng dấu thu tiền)</div>
            
            <div class="signature-interactive-slot" (click)="openSignatureModal('CASHIER')">
              <div *ngIf="!cashierSignatureImage" class="sig-placeholder">
                <i class="fas fa-pen-nib text-primary me-1"></i>
                <span>Bấm vào đây để ký online</span>
              </div>
              <div *ngIf="cashierSignatureImage" class="sig-image-wrapper">
                <img [src]="cashierSignatureImage" alt="Chữ ký thu ngân" class="sig-img">
                <div class="sig-timestamp">{{ cashierSignatureTimestamp }}</div>
                <button type="button" class="btn-sig-remove" (click)="removeSignature('CASHIER', $event)" title="Xóa chữ ký">
                  <i class="fas fa-times"></i>
                </button>
              </div>
            </div>

            <div class="sig-name">Bộ Phận Lễ Tân Thu Ngân</div>
          </div>

        </div>

        <!-- FOOTER APPRECIATION -->
        <div class="invoice-footer-thanks text-center mt-4 pt-3 border-top">
          <p class="mb-0 fw-bold text-secondary">
            Cảm ơn Quý khách đã lựa chọn {{ property?.name || 'SmartStay' }}. Kính chúc Quý khách một chuyến đi vui vẻ & thượng lộ bình an!
          </p>
          <small class="text-muted" style="font-size: 0.72rem;">
            Quý khách có thể quét mã tra cứu hóa đơn điện tử hoặc liên hệ hotline CSKH để được hỗ trợ xuất Hóa Đơn Đỏ VAT Công Ty.
          </small>
        </div>

      </div>
    </div>

  </div>

  <!-- 2. DIGITAL SIGNATURE PAD MODAL (OVERLAY) -->
  <div class="signature-pad-modal-overlay" *ngIf="isSignatureModalOpen" (click)="closeSignatureModal()">
    <div class="signature-pad-card" (click)="$event.stopPropagation()">
      <div class="sig-modal-header d-flex align-items-center justify-content-between">
        <div class="d-flex align-items-center gap-2">
          <i class="fas fa-pen-fancy text-primary fs-5"></i>
          <h5 class="sig-modal-title mb-0 fw-bold">
            {{ signatureSignerType === 'GUEST' ? 'Ký Tên Điện Tử: Khách Hàng' : 'Ký Tên Điện Tử: Thu Ngân' }}
          </h5>
        </div>
        <button type="button" class="btn-close-sig" (click)="closeSignatureModal()">
          <i class="fas fa-times"></i>
        </button>
      </div>

      <!-- Segmented Tab Selector -->
      <div class="sig-tab-selector d-flex p-1 rounded-pill mb-3">
        <button type="button" class="btn-sig-tab flex-fill rounded-pill py-1.5 micro-text fw-bold"
          [class.active]="signatureMode === 'DRAW'"
          (click)="signatureMode = 'DRAW'">
          <i class="fas fa-pencil-alt me-1"></i> Vẽ Tay Trực Tiếp
        </button>
        <button type="button" class="btn-sig-tab flex-fill rounded-pill py-1.5 micro-text fw-bold"
          [class.active]="signatureMode === 'TYPE'"
          (click)="signatureMode = 'TYPE'">
          <i class="fas fa-font me-1"></i> Chữ Ký Nghệ Thuật
        </button>
        <button type="button" class="btn-sig-tab flex-fill rounded-pill py-1.5 micro-text fw-bold"
          [class.active]="signatureMode === 'UPLOAD'"
          (click)="signatureMode = 'UPLOAD'">
          <i class="fas fa-upload me-1"></i> Tải Ảnh Chữ Ký
        </button>
      </div>

      <!-- MODE 1: DRAW CANVAS -->
      <div *ngIf="signatureMode === 'DRAW'" class="sig-mode-container">
        <div class="d-flex align-items-center justify-content-between mb-2">
          <div class="d-flex align-items-center gap-2">
            <span class="micro-text sig-label-text">Màu mực:</span>
            <button type="button" class="color-dot bg-navy" [class.selected]="signatureInkColor === '#1e3a8a'" (click)="setInkColor('#1e3a8a')" title="Màu xanh dương"></button>
            <button type="button" class="color-dot bg-black" [class.selected]="signatureInkColor === '#0f172a'" (click)="setInkColor('#0f172a')" title="Màu đen"></button>
            <button type="button" class="color-dot bg-crimson" [class.selected]="signatureInkColor === '#991b1b'" (click)="setInkColor('#991b1b')" title="Màu đỏ"></button>
          </div>
          <button type="button" class="btn-sig-clear" (click)="clearCanvas()">
            <i class="fas fa-eraser me-1"></i> Xóa Vẽ Lại
          </button>
        </div>

        <div class="canvas-wrapper">
          <canvas id="guestSignatureCanvas"
            (mousedown)="onMouseDown($event)"
            (mousemove)="onMouseMove($event)"
            (mouseup)="onMouseUp()"
            (mouseleave)="onMouseUp()"
            (touchstart)="onTouchStart($event)"
            (touchmove)="onTouchMove($event)"
            (touchend)="onTouchEnd()">
          </canvas>
          <div class="canvas-guideline">Vui lòng ký tay vào khung bên trên (Dùng chuột hoặc ngón tay)</div>
        </div>
      </div>

      <!-- MODE 2: TYPE CURSIVE -->
      <div *ngIf="signatureMode === 'TYPE'" class="sig-mode-container">
        <label class="form-label sig-label-text micro-text fw-bold mb-1">Nhập họ và tên:</label>
        <input type="text" class="form-control form-control-sm sig-text-input mb-3"
          [(ngModel)]="typedSignatureName" placeholder="VD: Nguyễn Văn Minh">

        <label class="form-label sig-label-text micro-text fw-bold mb-1">Chọn kiểu chữ ký:</label>
        <div class="cursive-fonts-grid">
          <div *ngFor="let font of cursiveFonts" class="cursive-font-card"
            [class.selected]="selectedCursiveFont === font.name"
            (click)="selectedCursiveFont = font.name">
            <div class="font-preview-text" [style.font-family]="font.name">{{ typedSignatureName || 'Signature' }}</div>
            <div class="font-name-sub micro-text text-muted">{{ font.label }}</div>
          </div>
        </div>
      </div>

      <!-- MODE 3: UPLOAD FILE -->
      <div *ngIf="signatureMode === 'UPLOAD'" class="sig-mode-container text-center py-4">
        <label class="upload-dropzone">
          <input type="file" accept="image/png, image/jpeg" (change)="onFileUpload($event)" class="d-none">
          <i class="fas fa-cloud-arrow-up fs-2 text-primary mb-2"></i>
          <div class="fw-bold sig-upload-title fs-6">Chọn tệp hình ảnh chữ ký</div>
          <div class="text-muted micro-text">Định dạng PNG trong suốt hoặc JPG (Dưới 5MB)</div>
        </label>
      </div>

      <!-- MODAL FOOTER -->
      <div class="sig-modal-footer d-flex align-items-center justify-content-end gap-2 mt-3 pt-3">
        <button type="button" class="btn-sig-cancel" (click)="closeSignatureModal()">
          Hủy
        </button>
        <button type="button" class="btn-sig-confirm" (click)="saveSignature()">
          <i class="fas fa-check me-1"></i> Áp Dụng Chữ Ký
        </button>
      </div>
    </div>
  </div>

</div>
  `,
  styles: [`
    /* ======================================================== */
    /* 1. MODAL OVERLAY & CONTAINER                             */
    /* ======================================================== */
    .invoice-modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(4, 7, 15, 0.85);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      z-index: 1080;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      animation: fadeIn 0.2s ease-out;
    }

    .invoice-modal-dialog {
      width: 100%;
      max-width: 880px;
      height: 94vh;
      max-height: 94vh;
      background: #090d16;
      border: 1px solid #1e293b;
      border-radius: 16px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.75);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: scaleUp 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    @keyframes scaleUp {
      from { transform: scale(0.95); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .invoice-toolbar {
      background: #0d1322;
      padding: 14px 22px;
      border-bottom: 1px solid #1e293b;
      flex-shrink: 0;
    }

    .toolbar-title-pill {
      background: #1e293b;
      border: 1px solid #334155;
      color: #f8fafc;
      padding: 5px 12px;
      border-radius: 20px;
      font-size: 0.76rem;
      font-weight: 700;
    }

    .toolbar-status-pill {
      background: rgba(16, 185, 129, 0.15);
      color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.3);
      padding: 5px 10px;
      border-radius: 20px;
      font-size: 0.72rem;
      font-weight: 700;
    }

    .btn-invoice-print {
      background: #2563eb;
      color: #ffffff;
      border: 1px solid #2563eb;
      font-size: 0.78rem;
      font-weight: 700;
      padding: 6px 16px;
      border-radius: 20px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      transition: all 0.15s ease;
    }
    .btn-invoice-print:hover {
      background: #1d4ed8;
      border-color: #1d4ed8;
    }

    .btn-invoice-close {
      background: transparent;
      color: #94a3b8;
      border: 1px solid #334155;
      font-size: 0.78rem;
      font-weight: 600;
      padding: 6px 14px;
      border-radius: 20px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      transition: all 0.15s ease;
    }
    .btn-invoice-close:hover {
      background: #1e293b;
      color: #ffffff;
    }

    .invoice-scroll-container {
      flex: 1;
      overflow-y: auto;
      padding: 24px 20px;
      background: #090d16;
      display: flex;
      justify-content: center;
    }

    .invoice-scroll-container::-webkit-scrollbar {
      width: 7px;
    }
    .invoice-scroll-container::-webkit-scrollbar-thumb {
      background: #334155;
      border-radius: 4px;
    }

    /* ======================================================== */
    /* 2. OFFICIAL A4 WHITE PAPER FOLIO (100% SOLID WHITE)      */
    /* ======================================================== */
    .official-invoice-paper {
      width: 100%;
      max-width: 800px;
      background: #ffffff !important;
      background-color: #ffffff !important;
      color: #0f172a !important;
      border-radius: 6px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
      padding: 36px 40px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      line-height: 1.45;
      margin: 0 auto;
      box-sizing: border-box;
      height: fit-content;
    }

    .brand-header-flex {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      background: #ffffff !important;
    }

    .brand-emblem {
      width: 46px;
      height: 46px;
      border-radius: 10px;
      background: #0f172a !important;
      color: #ffffff !important;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.35rem;
      flex-shrink: 0;
    }

    .hotel-name {
      font-size: 1.2rem;
      font-weight: 800;
      color: #0f172a !important;
      letter-spacing: -0.01em;
    }

    .hotel-contact-line {
      font-size: 0.8rem;
      color: #475569 !important;
      margin-top: 2px;
    }

    .invoice-meta-box {
      font-size: 0.82rem;
      color: #334155 !important;
      background: #ffffff !important;
      border: 1px solid #cbd5e1 !important;
      padding: 8px 12px;
      border-radius: 6px;
      display: inline-block;
      text-align: left;
      flex-shrink: 0;
    }
    .meta-row {
      margin-bottom: 2px;
    }
    .meta-row:last-child {
      margin-bottom: 0;
    }

    .divider-double {
      border-top: 3px double #0f172a !important;
    }

    .invoice-main-title {
      font-size: 1.4rem;
      font-weight: 900;
      color: #0f172a !important;
      letter-spacing: 0.04em;
    }
    .invoice-sub-title {
      font-size: 0.85rem;
      font-weight: 700;
      color: #64748b !important;
      letter-spacing: 0.08em;
    }
    .invoice-date-line {
      font-size: 0.78rem;
      color: #64748b !important;
      margin-top: 3px;
    }

    /* Guest info table */
    .guest-info-table-box {
      background: #ffffff !important;
    }
    .table-guest-details {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.84rem;
      border: 1px solid #cbd5e1 !important;
      background: #ffffff !important;
    }
    .table-guest-details td {
      padding: 7px 12px;
      border: 1px solid #cbd5e1 !important;
      color: #0f172a !important;
      background: #ffffff !important;
    }
    .table-guest-details td.info-label-cell {
      background: #f8fafc !important;
      color: #64748b !important;
      font-weight: 600;
    }

    /* Charges table */
    .itemized-charges-box {
      background: #ffffff !important;
    }
    .table-charges {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.84rem;
      border: 1px solid #0f172a !important;
      background: #ffffff !important;
    }
    .table-charges th {
      background: #0f172a !important;
      color: #ffffff !important;
      font-weight: 700;
      padding: 9px 12px;
      border: 1px solid #0f172a !important;
      font-size: 0.8rem;
    }
    .table-charges td {
      padding: 9px 12px;
      border: 1px solid #cbd5e1 !important;
      vertical-align: middle;
      color: #0f172a !important;
      background: #ffffff !important;
    }

    /* Finance 2-Column Grid */
    .finance-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      align-items: start;
      background: #ffffff !important;
    }

    .payment-notes-box {
      background: #f8fafc !important;
      border: 1px solid #e2e8f0 !important;
      border-radius: 6px;
      padding: 12px 14px;
      font-size: 0.82rem;
      color: #334155 !important;
    }
    .note-title {
      font-weight: 700;
      color: #0f172a !important;
      margin-bottom: 4px;
    }

    /* Totals table */
    .table-totals {
      width: 100%;
      font-size: 0.88rem;
      background: #ffffff !important;
    }
    .table-totals td {
      padding: 5px 6px;
      color: #0f172a !important;
      background: #ffffff !important;
    }
    .total-payable-row {
      border-top: 2px solid #0f172a !important;
      border-bottom: 2px solid #0f172a !important;
    }
    .total-payable-row td {
      padding: 10px 6px;
    }

    /* Amount in words */
    .amount-in-words-box {
      background: #f8fafc !important;
      border: 1px solid #e2e8f0 !important;
      border-left: 4px solid #0f172a !important;
      border-radius: 6px;
      padding: 10px 14px;
      font-size: 0.88rem;
      color: #0f172a !important;
    }
    .words-label {
      color: #475569 !important;
      font-weight: 600;
      margin-right: 6px;
    }
    .words-value {
      color: #0f172a !important;
      font-weight: 800;
      font-style: italic;
    }

    /* Signatures 3-Column Grid */
    .signatures-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 16px;
      align-items: center;
      text-align: center;
      margin-top: 24px;
      background: #ffffff !important;
    }
    .sig-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      background: #ffffff !important;
    }
    .sig-title {
      font-size: 0.86rem;
      font-weight: 800;
      color: #0f172a !important;
    }
    .sig-sub {
      font-size: 0.74rem;
      color: #64748b !important;
    }
    .sig-name {
      font-size: 0.84rem;
      font-weight: 700;
      color: #0f172a !important;
      margin-top: 6px;
    }

    .signature-interactive-slot {
      width: 100%;
      height: 85px;
      margin: 8px 0;
      border: 1.5px dashed #94a3b8 !important;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f8fafc !important;
      cursor: pointer;
      position: relative;
      transition: all 0.2s ease;
    }
    .signature-interactive-slot:hover {
      border-color: #2563eb !important;
      background: #eff6ff !important;
    }

    .sig-placeholder {
      font-size: 0.75rem;
      color: #64748b !important;
      font-weight: 600;
    }

    .sig-image-wrapper {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      position: relative;
    }
    .sig-img {
      max-height: 55px;
      max-width: 90%;
      object-fit: contain;
    }
    .sig-timestamp {
      font-size: 0.62rem;
      color: #64748b !important;
      font-family: monospace;
    }
    .btn-sig-remove {
      position: absolute;
      top: 2px;
      right: 2px;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #ef4444;
      color: #ffffff;
      border: none;
      font-size: 0.6rem;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }

    /* Paid Stamp in Center */
    .stamp-box-col {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100px;
      background: #ffffff !important;
    }
    .paid-stamp {
      transform: rotate(-8deg);
      pointer-events: none;
    }
    .stamp-inner {
      border: 3px solid #dc2626;
      border-radius: 8px;
      padding: 6px 14px;
      color: #dc2626;
      text-align: center;
      font-weight: 900;
      letter-spacing: 0.05em;
      opacity: 0.95;
      background: rgba(254, 242, 242, 0.6);
    }
    .stamp-top {
      font-size: 0.65rem;
      letter-spacing: 0.15em;
    }
    .stamp-mid {
      font-size: 0.95rem;
      line-height: 1.1;
      margin: 2px 0;
    }
    .stamp-bot {
      font-size: 0.62rem;
    }

    .invoice-footer-thanks {
      background: #ffffff !important;
    }

    /* ======================================================== */
    /* 3. DIGITAL SIGNATURE PAD MODAL (INSIDE)                  */
    /* ======================================================== */
    .signature-pad-modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.78);
      z-index: 1090;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }

    .signature-pad-card {
      width: 100%;
      max-width: 560px;
      background: #0f172a;
      border: 1px solid #334155;
      border-radius: 16px;
      padding: 20px 24px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.8);
    }

    .sig-modal-header {
      margin-bottom: 14px;
    }

    .sig-modal-title {
      color: #ffffff;
      font-size: 1rem;
    }

    .btn-close-sig {
      background: transparent;
      border: none;
      color: #94a3b8;
      font-size: 1rem;
      cursor: pointer;
      padding: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: color 0.15s ease;
    }
    .btn-close-sig:hover {
      color: #ffffff;
    }

    .sig-tab-selector {
      background: #1e293b;
      border: 1px solid #334155;
      gap: 4px;
    }

    .btn-sig-tab {
      background: transparent;
      border: none;
      color: #94a3b8;
      transition: all 0.15s ease;
      cursor: pointer;
    }
    .btn-sig-tab:hover {
      color: #ffffff;
    }
    .btn-sig-tab.active {
      background: #2563eb;
      color: #ffffff;
      box-shadow: 0 2px 8px rgba(37, 99, 235, 0.35);
    }

    .sig-label-text {
      color: #cbd5e1;
    }

    .sig-text-input {
      background: #1e293b;
      border: 1px solid #334155;
      color: #ffffff;
    }
    .sig-text-input:focus {
      background: #1e293b;
      border-color: #3b82f6;
      color: #ffffff;
      box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.25);
    }

    .btn-sig-clear {
      background: transparent;
      border: 1px solid #475569;
      color: #cbd5e1;
      border-radius: 20px;
      font-size: 0.72rem;
      padding: 2px 10px;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .btn-sig-clear:hover {
      background: #334155;
      color: #ffffff;
    }

    .color-dot {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      border: 2px solid transparent;
      cursor: pointer;
    }
    .color-dot.selected {
      border-color: #ffffff;
      transform: scale(1.15);
    }
    .bg-navy { background: #1e3a8a; }
    .bg-black { background: #0f172a; border: 1px solid #475569; }
    .bg-crimson { background: #991b1b; }

    .canvas-wrapper {
      background: #ffffff;
      border: 2px dashed #94a3b8;
      border-radius: 10px;
      position: relative;
      cursor: crosshair;
    }
    #guestSignatureCanvas {
      width: 100%;
      height: 180px;
      display: block;
    }
    .canvas-guideline {
      position: absolute;
      bottom: 4px;
      left: 0;
      right: 0;
      text-align: center;
      font-size: 0.68rem;
      color: #94a3b8;
      pointer-events: none;
    }

    .cursive-fonts-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      max-height: 200px;
      overflow-y: auto;
    }
    .cursive-font-card {
      background: #1e293b;
      border: 1.5px solid #334155;
      border-radius: 8px;
      padding: 10px 12px;
      text-align: center;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .cursive-font-card:hover {
      border-color: #60a5fa;
    }
    .cursive-font-card.selected {
      border-color: #3b82f6;
      background: rgba(59, 130, 246, 0.15);
    }
    .font-preview-text {
      font-size: 1.5rem;
      color: #ffffff;
      line-height: 1.2;
    }

    .upload-dropzone {
      border: 2px dashed #475569;
      border-radius: 12px;
      padding: 24px 16px;
      display: block;
      cursor: pointer;
      transition: all 0.2s ease;
      background: #1e293b;
    }
    .upload-dropzone:hover {
      border-color: #3b82f6;
      background: rgba(59, 130, 246, 0.08);
    }
    .sig-upload-title {
      color: #ffffff;
    }

    .sig-modal-footer {
      border-top: 1px solid #1e293b;
    }

    .btn-sig-cancel {
      background: transparent;
      border: 1px solid #334155;
      color: #94a3b8;
      border-radius: 20px;
      font-size: 0.78rem;
      padding: 6px 16px;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .btn-sig-cancel:hover {
      background: #1e293b;
      color: #ffffff;
    }

    .btn-sig-confirm {
      background: #2563eb;
      color: #ffffff;
      border: none;
      border-radius: 20px;
      font-size: 0.78rem;
      font-weight: 700;
      padding: 6px 18px;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .btn-sig-confirm:hover {
      background: #1d4ed8;
    }

    /* ======================================================== */
    /* 4. LIGHT MODE OVERRIDES (:host-context)                  */
    /* ======================================================== */
    :host-context(body.theme-light) .invoice-modal-overlay,
    :host-context([data-theme="light"]) .invoice-modal-overlay,
    :host-context(.light-mode) .invoice-modal-overlay {
      background: rgba(15, 23, 42, 0.6);
    }

    :host-context(body.theme-light) .invoice-modal-dialog,
    :host-context([data-theme="light"]) .invoice-modal-dialog,
    :host-context(.light-mode) .invoice-modal-dialog {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
    }

    :host-context(body.theme-light) .invoice-toolbar,
    :host-context([data-theme="light"]) .invoice-toolbar,
    :host-context(.light-mode) .invoice-toolbar {
      background: #ffffff;
      border-bottom: 1px solid #e2e8f0;
    }

    :host-context(body.theme-light) .toolbar-title-pill,
    :host-context([data-theme="light"]) .toolbar-title-pill,
    :host-context(.light-mode) .toolbar-title-pill {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      color: #0f172a;
    }

    :host-context(body.theme-light) .toolbar-status-pill,
    :host-context([data-theme="light"]) .toolbar-status-pill,
    :host-context(.light-mode) .toolbar-status-pill {
      background: rgba(16, 185, 129, 0.1);
      color: #059669;
      border: 1px solid rgba(16, 185, 129, 0.3);
    }

    :host-context(body.theme-light) .btn-invoice-print,
    :host-context([data-theme="light"]) .btn-invoice-print,
    :host-context(.light-mode) .btn-invoice-print {
      background: #2563eb;
      color: #ffffff;
      border: 1px solid #2563eb;
    }

    :host-context(body.theme-light) .btn-invoice-close,
    :host-context([data-theme="light"]) .btn-invoice-close,
    :host-context(.light-mode) .btn-invoice-close {
      background: transparent;
      color: #64748b;
      border: 1px solid #cbd5e1;
    }
    :host-context(body.theme-light) .btn-invoice-close:hover,
    :host-context([data-theme="light"]) .btn-invoice-close:hover,
    :host-context(.light-mode) .btn-invoice-close:hover {
      background: #f1f5f9;
      color: #0f172a;
    }

    :host-context(body.theme-light) .invoice-scroll-container,
    :host-context([data-theme="light"]) .invoice-scroll-container,
    :host-context(.light-mode) .invoice-scroll-container {
      background: #f1f5f9;
    }

    :host-context(body.theme-light) .invoice-scroll-container::-webkit-scrollbar-thumb,
    :host-context([data-theme="light"]) .invoice-scroll-container::-webkit-scrollbar-thumb,
    :host-context(.light-mode) .invoice-scroll-container::-webkit-scrollbar-thumb {
      background: #cbd5e1;
    }

    :host-context(body.theme-light) .official-invoice-paper,
    :host-context([data-theme="light"]) .official-invoice-paper,
    :host-context(.light-mode) .official-invoice-paper {
      background: #ffffff !important;
      background-color: #ffffff !important;
      border: 1px solid #e2e8f0 !important;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
    }

    /* Light Mode Signature Pad */
    :host-context(body.theme-light) .signature-pad-modal-overlay,
    :host-context([data-theme="light"]) .signature-pad-modal-overlay,
    :host-context(.light-mode) .signature-pad-modal-overlay {
      background: rgba(15, 23, 42, 0.6);
    }

    :host-context(body.theme-light) .signature-pad-card,
    :host-context([data-theme="light"]) .signature-pad-card,
    :host-context(.light-mode) .signature-pad-card {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
    }

    :host-context(body.theme-light) .sig-modal-title,
    :host-context([data-theme="light"]) .sig-modal-title,
    :host-context(.light-mode) .sig-modal-title {
      color: #0f172a !important;
    }

    :host-context(body.theme-light) .btn-close-sig,
    :host-context([data-theme="light"]) .btn-close-sig,
    :host-context(.light-mode) .btn-close-sig {
      color: #64748b;
    }
    :host-context(body.theme-light) .btn-close-sig:hover,
    :host-context([data-theme="light"]) .btn-close-sig:hover,
    :host-context(.light-mode) .btn-close-sig:hover {
      color: #0f172a;
    }

    :host-context(body.theme-light) .sig-tab-selector,
    :host-context([data-theme="light"]) .sig-tab-selector,
    :host-context(.light-mode) .sig-tab-selector {
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
    }

    :host-context(body.theme-light) .btn-sig-tab,
    :host-context([data-theme="light"]) .btn-sig-tab,
    :host-context(.light-mode) .btn-sig-tab {
      color: #64748b;
    }
    :host-context(body.theme-light) .btn-sig-tab:hover,
    :host-context([data-theme="light"]) .btn-sig-tab:hover,
    :host-context(.light-mode) .btn-sig-tab:hover {
      color: #0f172a;
    }
    :host-context(body.theme-light) .btn-sig-tab.active,
    :host-context([data-theme="light"]) .btn-sig-tab.active,
    :host-context(.light-mode) .btn-sig-tab.active {
      background: #2563eb;
      color: #ffffff;
    }

    :host-context(body.theme-light) .sig-label-text,
    :host-context([data-theme="light"]) .sig-label-text,
    :host-context(.light-mode) .sig-label-text {
      color: #475569;
    }

    :host-context(body.theme-light) .sig-text-input,
    :host-context([data-theme="light"]) .sig-text-input,
    :host-context(.light-mode) .sig-text-input {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      color: #0f172a;
    }
    :host-context(body.theme-light) .sig-text-input:focus,
    :host-context([data-theme="light"]) .sig-text-input:focus,
    :host-context(.light-mode) .sig-text-input:focus {
      background: #ffffff;
      border-color: #2563eb;
      color: #0f172a;
    }

    :host-context(body.theme-light) .btn-sig-clear,
    :host-context([data-theme="light"]) .btn-sig-clear,
    :host-context(.light-mode) .btn-sig-clear {
      border: 1px solid #cbd5e1;
      color: #475569;
    }
    :host-context(body.theme-light) .btn-sig-clear:hover,
    :host-context([data-theme="light"]) .btn-sig-clear:hover,
    :host-context(.light-mode) .btn-sig-clear:hover {
      background: #f1f5f9;
      color: #0f172a;
    }

    :host-context(body.theme-light) .canvas-wrapper,
    :host-context([data-theme="light"]) .canvas-wrapper,
    :host-context(.light-mode) .canvas-wrapper {
      background: #ffffff;
      border: 2px dashed #cbd5e1;
    }

    :host-context(body.theme-light) .cursive-font-card,
    :host-context([data-theme="light"]) .cursive-font-card,
    :host-context(.light-mode) .cursive-font-card {
      background: #f8fafc;
      border: 1.5px solid #e2e8f0;
    }
    :host-context(body.theme-light) .cursive-font-card:hover,
    :host-context([data-theme="light"]) .cursive-font-card:hover,
    :host-context(.light-mode) .cursive-font-card:hover {
      border-color: #93c5fd;
    }
    :host-context(body.theme-light) .cursive-font-card.selected,
    :host-context([data-theme="light"]) .cursive-font-card.selected,
    :host-context(.light-mode) .cursive-font-card.selected {
      border-color: #2563eb;
      background: rgba(37, 99, 235, 0.08);
    }

    :host-context(body.theme-light) .font-preview-text,
    :host-context([data-theme="light"]) .font-preview-text,
    :host-context(.light-mode) .font-preview-text {
      color: #0f172a !important;
    }

    :host-context(body.theme-light) .upload-dropzone,
    :host-context([data-theme="light"]) .upload-dropzone,
    :host-context(.light-mode) .upload-dropzone {
      background: #f8fafc;
      border: 2px dashed #cbd5e1;
    }
    :host-context(body.theme-light) .upload-dropzone:hover,
    :host-context([data-theme="light"]) .upload-dropzone:hover,
    :host-context(.light-mode) .upload-dropzone:hover {
      border-color: #2563eb;
      background: rgba(37, 99, 235, 0.04);
    }
    :host-context(body.theme-light) .sig-upload-title,
    :host-context([data-theme="light"]) .sig-upload-title,
    :host-context(.light-mode) .sig-upload-title {
      color: #0f172a !important;
    }

    :host-context(body.theme-light) .sig-modal-footer,
    :host-context([data-theme="light"]) .sig-modal-footer,
    :host-context(.light-mode) .sig-modal-footer {
      border-top: 1px solid #e2e8f0;
    }

    :host-context(body.theme-light) .btn-sig-cancel,
    :host-context([data-theme="light"]) .btn-sig-cancel,
    :host-context(.light-mode) .btn-sig-cancel {
      border: 1px solid #cbd5e1;
      color: #64748b;
    }
    :host-context(body.theme-light) .btn-sig-cancel:hover,
    :host-context([data-theme="light"]) .btn-sig-cancel:hover,
    :host-context(.light-mode) .btn-sig-cancel:hover {
      background: #f1f5f9;
      color: #0f172a;
    }
  `]
})
export class GuestInvoiceModalComponent implements OnInit {
  @Input() isOpen = false;
  @Input() billing: ActiveBillingReceipt | null = null;
  @Input() property: Property | null = null;

  @Output() onClose = new EventEmitter<void>();

  // Digital Signature State
  guestSignatureImage: string | null = null;
  guestSignatureTimestamp: string | null = null;
  cashierSignatureImage: string | null = null;
  cashierSignatureTimestamp: string | null = null;

  isSignatureModalOpen = false;
  signatureSignerType: 'GUEST' | 'CASHIER' = 'GUEST';
  signatureMode: 'DRAW' | 'TYPE' | 'UPLOAD' = 'DRAW';
  signatureInkColor = '#1e3a8a';
  typedSignatureName = '';
  selectedCursiveFont = 'Caveat';

  cursiveFonts = [
    { name: 'Caveat', label: 'Caveat (Chữ ký tự nhiên)' },
    { name: 'Dancing Script', label: 'Dancing Script (Nghệ thuật bay bổng)' },
    { name: 'Great Vibes', label: 'Great Vibes (Phong cách cổ điển)' },
    { name: 'Pacifico', label: 'Pacifico (Hiện đại phóng khoáng)' }
  ];

  private isDrawing = false;
  private canvasCtx: CanvasRenderingContext2D | null = null;

  ngOnInit(): void {
    if (this.billing?.customer?.fullName) {
      this.typedSignatureName = this.billing.customer.fullName;
    }
  }

  get invoiceNumber(): string {
    const today = new Date();
    const year = today.getFullYear();
    const roomNum = this.billing?.room?.roomNumber || '101';
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `HD-${year}-${roomNum}-${rand}`;
  }

  get currentDateStr(): string {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  }

  get currentTimeStr(): string {
    const d = new Date();
    const hours = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');
    return `${hours}:${mins} - ${this.currentDateStr}`;
  }

  get effectiveRoomUnitPrice(): number {
    if (!this.billing?.stayDetails) return 0;
    const nights = this.billing.stayDetails.nightsCount || 1;
    const totalRoom = this.billing.stayDetails.totalRoomCharge || 0;
    return Math.round(totalRoom / nights);
  }

  get subTotalAmount(): number {
    if (!this.billing) return 0;
    const room = this.billing.stayDetails?.totalRoomCharge || 0;
    const service = this.billing.totalServiceCharge || 0;
    const voucher = this.billing.stayDetails?.discountAmount || 0;
    return Math.max(0, room + service - voucher);
  }

  get amountInWords(): string {
    if (!this.billing) return 'Không đồng chẵn.';
    return numberToVietnameseWords(this.billing.finalTotalDue);
  }

  getPaymentMethodText(method?: string): string {
    switch ((method || '').toUpperCase()) {
      case 'VNPAY': return 'Thanh toán trực tuyến VNPAY';
      case 'MOMO': return 'Ví điện tử MoMo Online';
      case 'CREDIT_CARD': return 'Thẻ thanh toán Quốc tế Online';
      case 'BANK_TRANSFER':
      default: return 'Chuyển khoản Ngân Hàng / VietQR Online';
    }
  }

  closeModal(): void {
    this.onClose.emit();
  }

  // --- SIGNATURE PAD LOGIC ---
  openSignatureModal(signerType: 'GUEST' | 'CASHIER'): void {
    this.signatureSignerType = signerType;
    this.signatureMode = 'DRAW';
    if (signerType === 'GUEST') {
      this.typedSignatureName = this.billing?.customer?.fullName || 'Nguyễn Văn Minh';
    } else {
      this.typedSignatureName = 'Lễ Tân SmartStay';
    }
    this.isSignatureModalOpen = true;

    setTimeout(() => {
      this.initCanvas();
    }, 150);
  }

  closeSignatureModal(): void {
    this.isSignatureModalOpen = false;
  }

  private initCanvas(): void {
    const canvas = document.getElementById('guestSignatureCanvas') as HTMLCanvasElement;
    if (!canvas) return;

    canvas.width = canvas.parentElement?.clientWidth || 500;
    canvas.height = 180;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    this.canvasCtx = ctx;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = this.signatureInkColor;
  }

  setInkColor(color: string): void {
    this.signatureInkColor = color;
    if (this.canvasCtx) {
      this.canvasCtx.strokeStyle = color;
    }
  }

  onMouseDown(e: MouseEvent): void {
    if (!this.canvasCtx) return;
    this.isDrawing = true;
    const canvas = e.target as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();
    this.canvasCtx.beginPath();
    this.canvasCtx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  }

  onMouseMove(e: MouseEvent): void {
    if (!this.isDrawing || !this.canvasCtx) return;
    const canvas = e.target as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();
    this.canvasCtx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    this.canvasCtx.stroke();
  }

  onMouseUp(): void {
    this.isDrawing = false;
  }

  onTouchStart(e: TouchEvent): void {
    e.preventDefault();
    if (!this.canvasCtx || e.touches.length === 0) return;
    this.isDrawing = true;
    const canvas = e.target as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    this.canvasCtx.beginPath();
    this.canvasCtx.moveTo(touch.clientX - rect.left, touch.clientY - rect.top);
  }

  onTouchMove(e: TouchEvent): void {
    e.preventDefault();
    if (!this.canvasCtx || e.touches.length === 0) return;
    const canvas = e.target as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    this.canvasCtx.lineTo(touch.clientX - rect.left, touch.clientY - rect.top);
    this.canvasCtx.stroke();
  }

  onTouchEnd(): void {
    this.isDrawing = false;
  }

  clearCanvas(): void {
    const canvas = document.getElementById('guestSignatureCanvas') as HTMLCanvasElement;
    if (!canvas || !this.canvasCtx) return;
    this.canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
  }

  saveSignature(): void {
    if (this.signatureMode === 'DRAW') {
      const canvas = document.getElementById('guestSignatureCanvas') as HTMLCanvasElement;
      if (canvas) {
        const dataUrl = canvas.toDataURL('image/png');
        this.applySignature(dataUrl);
      }
    } else if (this.signatureMode === 'TYPE') {
      const text = this.typedSignatureName.trim();
      if (!text) return;
      const offCanvas = document.createElement('canvas');
      offCanvas.width = 460;
      offCanvas.height = 140;
      const ctx = offCanvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = this.signatureInkColor;
      ctx.font = `italic 38px ${this.selectedCursiveFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 230, 70);
      const dataUrl = offCanvas.toDataURL('image/png');
      this.applySignature(dataUrl);
    }
  }

  onFileUpload(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      this.applySignature(dataUrl);
    };
    reader.readAsDataURL(file);
  }

  private applySignature(dataUrl: string): void {
    const now = new Date();
    const timestamp = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} · ${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

    if (this.signatureSignerType === 'GUEST') {
      this.guestSignatureImage = dataUrl;
      this.guestSignatureTimestamp = timestamp;
    } else {
      this.cashierSignatureImage = dataUrl;
      this.cashierSignatureTimestamp = timestamp;
    }
    this.closeSignatureModal();
  }

  removeSignature(type: 'GUEST' | 'CASHIER', event: Event): void {
    event.stopPropagation();
    if (type === 'GUEST') {
      this.guestSignatureImage = null;
      this.guestSignatureTimestamp = null;
    } else {
      this.cashierSignatureImage = null;
      this.cashierSignatureTimestamp = null;
    }
  }

  // --- DIRECT A4 PRINT ENGINE ---
  printInvoice(): void {
    const invoiceEl = document.getElementById('printableGuestInvoicePaper');
    if (!invoiceEl) {
      window.print();
      return;
    }

    let printFrame = document.getElementById('guestInvoicePrintFrame') as HTMLIFrameElement;
    if (!printFrame) {
      printFrame = document.createElement('iframe');
      printFrame.id = 'guestInvoicePrintFrame';
      printFrame.style.position = 'fixed';
      printFrame.style.right = '0';
      printFrame.style.bottom = '0';
      printFrame.style.width = '0';
      printFrame.style.height = '0';
      printFrame.style.border = 'none';
      printFrame.style.visibility = 'hidden';
      document.body.appendChild(printFrame);
    }

    const doc = printFrame.contentWindow?.document || printFrame.contentDocument;
    if (!doc) {
      window.print();
      return;
    }

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Hóa Đơn Thanh Toán - ${this.property?.name || 'SmartStay'}</title>
        <meta charset="utf-8">
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css">
        <style>
          @page {
            size: A4 portrait;
            margin: 10mm 12mm;
          }
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            color: #0f172a !important;
            background: #ffffff !important;
            width: 100%;
            padding: 0;
          }
          .official-invoice-paper {
            width: 100% !important;
            max-width: 100% !important;
            background: #ffffff !important;
            color: #0f172a !important;
            box-shadow: none !important;
            padding: 0 !important;
            border: none !important;
          }
          .brand-header-flex { display: flex; align-items: center; justify-content: space-between; }
          .brand-emblem {
            width: 44px;
            height: 44px;
            border-radius: 8px;
            background: #0f172a !important;
            color: #ffffff !important;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.3rem;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .hotel-name { font-size: 1.15rem; font-weight: 800; color: #0f172a !important; }
          .hotel-contact-line { font-size: 0.78rem; color: #475569 !important; margin-top: 2px; }
          .invoice-meta-box { font-size: 0.8rem; color: #334155 !important; background: #ffffff !important; border: 1px solid #cbd5e1 !important; padding: 6px 10px; border-radius: 4px; }
          .divider-double { border-top: 3px double #0f172a !important; }
          .invoice-main-title { font-size: 1.35rem; font-weight: 900; color: #0f172a !important; }
          .invoice-sub-title { font-size: 0.8rem; font-weight: 700; color: #64748b !important; }
          .invoice-date-line { font-size: 0.75rem; color: #64748b !important; }
          .table-guest-details { width: 100%; border-collapse: collapse; font-size: 0.82rem; border: 1px solid #cbd5e1 !important; }
          .table-guest-details td { padding: 6px 10px; border: 1px solid #cbd5e1 !important; color: #0f172a !important; }
          .info-label-cell { background: #f8fafc !important; color: #64748b !important; font-weight: 600; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .table-charges { width: 100%; border-collapse: collapse; font-size: 0.82rem; border: 1px solid #0f172a !important; }
          .table-charges th { background: #0f172a !important; color: #ffffff !important; font-weight: 700; padding: 8px 10px; border: 1px solid #0f172a !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .table-charges td { padding: 8px 10px; border: 1px solid #cbd5e1 !important; vertical-align: middle; color: #0f172a !important; }
          .finance-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
          .payment-notes-box { background: #ffffff !important; border: 1px solid #cbd5e1 !important; padding: 8px 12px; font-size: 0.8rem; color: #334155 !important; }
          .table-totals { width: 100%; font-size: 0.85rem; }
          .table-totals td { padding: 4px 6px; color: #0f172a !important; }
          .total-payable-row { border-top: 2px solid #0f172a !important; border-bottom: 2px solid #0f172a !important; }
          .total-payable-row td { padding: 8px 6px; }
          .amount-in-words-box { background: #ffffff !important; border-left: 4px solid #0f172a !important; border: 1px solid #cbd5e1 !important; border-left-width: 4px !important; padding: 8px 12px; font-size: 0.84rem; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .signatures-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; align-items: center; text-align: center; }
          .sig-title { font-size: 0.82rem; font-weight: 800; color: #0f172a !important; }
          .sig-sub { font-size: 0.72rem; color: #64748b !important; }
          .sig-name { font-size: 0.82rem; font-weight: 700; color: #0f172a !important; }
          .signature-interactive-slot { height: 70px; border: none !important; }
          .sig-placeholder { display: none; }
          .btn-sig-remove { display: none; }
          .sig-img { max-height: 50px; }
          .stamp-box-col { display: flex; align-items: center; justify-content: center; }
          .paid-stamp { transform: rotate(-8deg); }
          .stamp-inner { border: 3px solid #dc2626; border-radius: 6px; padding: 6px 12px; color: #dc2626; text-align: center; font-weight: 900; background: rgba(254, 242, 242, 0.5); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .stamp-top { font-size: 0.62rem; }
          .stamp-mid { font-size: 0.9rem; }
          .stamp-bot { font-size: 0.6rem; }
        </style>
      </head>
      <body>
        ${invoiceEl.outerHTML}
      </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      printFrame.contentWindow?.focus();
      printFrame.contentWindow?.print();
    }, 350);
  }
}
