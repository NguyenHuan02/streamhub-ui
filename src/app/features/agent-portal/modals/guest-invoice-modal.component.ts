import { Component, Input, Output, EventEmitter, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActiveBillingReceipt, Property } from '../../../shared/models/dashboard.models';
import { numberToVietnameseWords } from '../../../shared/utils/vietnamese-currency-words.util';
import { environment } from '../../../../environments/environment';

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
          <i class="fas fa-receipt me-1"></i> Biên lai thanh toán
        </span>
        <span class="toolbar-status-pill">
          <span class="status-dot"></span> Đã thanh toán
        </span>
        <span class="toolbar-archive-pill" *ngIf="archivedFileName" [title]="archivedFinderPath || archivedFileName">
          <i class="fas fa-folder-open me-1"></i> {{ archivedFileName }}
        </span>
      </div>

      <div class="d-flex align-items-center gap-2">
        <button type="button" class="btn-invoice-archive" [disabled]="isArchiving" (click)="archiveToFinder(true)">
          <i class="fas" [ngClass]="isArchiving ? 'fa-spinner fa-spin' : 'fa-save'" style="margin-right: 6px;"></i>
          {{ isArchiving ? 'Đang lưu...' : 'Lưu kho Finder' }}
        </button>
        <button type="button" class="btn-invoice-print" (click)="printInvoice()">
          <i class="fas fa-print me-1.5"></i> In Biên Lai (A4)
        </button>
        <button type="button" class="btn-invoice-close" (click)="closeModal()">
          <i class="fas fa-times me-1"></i> Đóng
        </button>
      </div>
    </div>

    <!-- MAIN SCROLL CONTAINER -->
    <div class="invoice-scroll-container">
      
      <!-- 1. OFFICIAL PRINTABLE A4 VIETNAMESE INVOICE (STANDARD E-INVOICE LAYOUT) -->
      <div class="official-invoice-paper" id="printableGuestInvoicePaper">
        <div class="invoice-legal-frame">

          <!-- TOP SELLER & LEGAL SERIAL HEADER -->
          <div class="inv-header">
            <div class="inv-seller">
              <div class="inv-seller-name">{{ (property?.name || 'CÔNG TY TNHH LƯU TRÚ SMARTSTAY HOSPITALITY') | uppercase }}</div>
              <div class="inv-seller-line"><strong>Mã số thuế:</strong> <span class="inv-mono">0108992345-001</span></div>
              <div class="inv-seller-line"><strong>Địa chỉ:</strong> {{ property?.address || '120 Bạch Đằng, Quận Hải Châu, TP. Đà Nẵng' }}</div>
              <div class="inv-seller-line"><strong>Điện thoại:</strong> {{ property?.phone || '0912 345 678' }}</div>
            </div>

            <div class="inv-serial-box">
              <div class="inv-serial-row"><span>Số biên lai:</span> <strong class="inv-serial-no">BL-{{ invoiceNumber }}</strong></div>
              <div class="inv-serial-row"><span>Mã đặt phòng:</span> <strong class="inv-mono">BK-{{ billing?.bookingId || '0000' }}</strong></div>
              <div class="inv-serial-row"><span>Ngày lập:</span> <strong class="inv-mono">{{ currentDateStr }}</strong></div>
            </div>
          </div>

          <!-- OFFICIAL TITLE -->
          <div class="inv-title-section">
            <div class="inv-title-main">BIÊN LAI THANH TOÁN DỊCH VỤ LƯU TRÚ</div>
            <div class="inv-title-sub">(Guest Folio &amp; Official Payment Receipt)</div>
            <div class="inv-title-date">{{ officialVietnameseDateStr }}</div>
            <div class="inv-cqt-code">Mã đối soát: <span class="inv-mono">{{ verificationCode }}</span></div>
          </div>

          <!-- BUYER & STAY INFORMATION (CLEAN FULL-WIDTH ROWS) -->
          <div class="inv-buyer-section">
            <div class="inv-field-row">
              <span class="inv-field-label">Họ tên khách hàng:</span>
              <span class="inv-field-val inv-bold inv-upper">{{ billing?.customer?.fullName || 'Khách vãng lai' }}</span>
            </div>
            <div class="inv-field-row inv-field-split">
              <div class="inv-field-half">
                <span class="inv-field-label">CCCD / Hộ chiếu:</span>
                <span class="inv-field-val inv-mono">{{ billing?.customer?.identityCard || '........................' }}</span>
              </div>
              <div class="inv-field-half">
                <span class="inv-field-label">Số điện thoại:</span>
                <span class="inv-field-val inv-mono">{{ billing?.customer?.phone || '........................' }}</span>
              </div>
            </div>
            <div class="inv-field-row">
              <span class="inv-field-label">Địa chỉ / Email:</span>
              <span class="inv-field-val">{{ billing?.customer?.address || billing?.customer?.email || 'Việt Nam' }}</span>
            </div>
            <div class="inv-field-row inv-field-split">
              <div class="inv-field-half">
                <span class="inv-field-label">Phòng lưu trú:</span>
                <span class="inv-field-val"><strong>Phòng {{ billing?.room?.roomNumber }}</strong> ({{ billing?.room?.roomType || 'Standard' }})</span>
              </div>
              <div class="inv-field-half">
                <span class="inv-field-label">Thời gian ở:</span>
                <span class="inv-field-val inv-mono">{{ billing?.stayDetails?.checkInDate }} – {{ billing?.stayDetails?.checkOutDate }} ({{ billing?.stayDetails?.nightsCount || 1 }} đêm)</span>
              </div>
            </div>
            <div class="inv-field-row inv-field-split">
              <div class="inv-field-half">
                <span class="inv-field-label">Hình thức thanh toán:</span>
                <span class="inv-field-val">{{ getPaymentMethodText(billing?.paymentMethod) }}</span>
              </div>
              <div class="inv-field-half">
                <span class="inv-field-label">Trạng thái:</span>
                <span class="inv-field-val inv-bold">Đã thanh toán ({{ currentDateStr }})</span>
              </div>
            </div>
          </div>

          <!-- OFFICIAL ACCOUNTING TABLE (STANDARD 6 COLUMNS + UNIFIED TOTALS) -->
          <table class="inv-table">
            <thead>
              <tr class="inv-thead-main">
                <th style="width: 6%;">STT</th>
                <th style="width: 44%;">Tên hàng hóa, dịch vụ</th>
                <th style="width: 10%;">Đơn vị tính</th>
                <th style="width: 10%;">Số lượng</th>
                <th style="width: 15%;">Đơn giá (VND)</th>
                <th style="width: 15%;">Thành tiền (VND)</th>
              </tr>
              <tr class="inv-thead-nums">
                <th>(1)</th>
                <th>(2)</th>
                <th>(3)</th>
                <th>(4)</th>
                <th>(5)</th>
                <th>(6) = (4) × (5)</th>
              </tr>
            </thead>
            <tbody>
              <!-- Tiền phòng -->
              <tr>
                <td class="inv-tc inv-mono">1</td>
                <td>
                  <div>Tiền thuê phòng lưu trú #{{ billing?.room?.roomNumber }} ({{ billing?.room?.roomType || 'Standard' }})</div>
                  <div class="inv-item-note">Từ ngày {{ billing?.stayDetails?.checkInDate }} đến ngày {{ billing?.stayDetails?.checkOutDate }}</div>
                </td>
                <td class="inv-tc">Đêm</td>
                <td class="inv-tc inv-mono">{{ billing?.stayDetails?.nightsCount || 1 }}</td>
                <td class="inv-tr inv-mono">{{ effectiveRoomUnitPrice | number }}</td>
                <td class="inv-tr inv-mono">{{ billing?.stayDetails?.totalRoomCharge | number }}</td>
              </tr>

              <!-- Dịch vụ phụ nếu có -->
              <tr *ngFor="let s of billing?.servicesUsed; let idx = index">
                <td class="inv-tc inv-mono">{{ idx + 2 }}</td>
                <td>{{ s.itemName }}</td>
                <td class="inv-tc">Phần</td>
                <td class="inv-tc inv-mono">{{ s.quantity }}</td>
                <td class="inv-tr inv-mono">{{ s.unitPrice | number }}</td>
                <td class="inv-tr inv-mono">{{ s.totalPrice | number }}</td>
              </tr>

              <!-- Voucher giảm giá nếu có -->
              <tr *ngIf="billing?.stayDetails?.discountAmount && (billing?.stayDetails?.discountAmount || 0) > 0">
                <td class="inv-tc"></td>
                <td class="inv-italic">Chiết khấu khuyến mãi (Mã: {{ billing?.stayDetails?.appliedVoucherCode || 'PROMO' }})</td>
                <td class="inv-tc"></td>
                <td class="inv-tc"></td>
                <td class="inv-tr"></td>
                <td class="inv-tr inv-mono">-{{ billing?.stayDetails?.discountAmount | number }}</td>
              </tr>

              <!-- Dòng trống giữ chuẩn form hóa đơn khi ít mặt hàng -->
              <tr *ngIf="!billing?.servicesUsed || billing?.servicesUsed?.length === 0" class="inv-filler-row">
                <td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td>
              </tr>

              <!-- SUMMARY ROWS INSIDE TABLE FRAME -->
              <tr class="inv-summary-row">
                <td colspan="5" class="inv-tr">Cộng tiền hàng hóa, dịch vụ:</td>
                <td class="inv-tr inv-mono inv-bold">{{ subTotalAmount | number }}</td>
              </tr>
              <tr class="inv-summary-row">
                <td colspan="2" class="inv-tl">
                  Thuế suất GTGT: <strong>{{ billing?.stayDetails?.vatRate || 8 }}%</strong>
                  <span class="inv-vat-note">({{ billing?.stayDetails?.vatInclusive ? 'Đã bao gồm trong đơn giá' : 'Chưa bao gồm trong đơn giá' }})</span>
                </td>
                <td colspan="3" class="inv-tr">Tiền thuế GTGT:</td>
                <td class="inv-tr inv-mono inv-bold">{{ billing?.stayDetails?.vatAmount | number }}</td>
              </tr>
              <tr *ngIf="(billing?.depositPaid || 0) > 0" class="inv-summary-row">
                <td colspan="5" class="inv-tr">Đã thanh toán trước / Đặt cọc:</td>
                <td class="inv-tr inv-mono">-{{ billing?.depositPaid | number }}</td>
              </tr>
              <tr class="inv-grand-row">
                <td colspan="5" class="inv-tr inv-bold">Tổng cộng tiền thanh toán:</td>
                <td class="inv-tr inv-mono inv-grand-num">{{ billing?.finalTotalDue | number }}</td>
              </tr>
              <tr class="inv-words-row">
                <td colspan="6">
                  Số tiền viết bằng chữ: <strong class="inv-italic">{{ amountInWords }}</strong>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- OFFICIAL SIGNATURES SECTION -->
          <div class="inv-signatures">
            <!-- KHÁCH HÀNG -->
            <div class="inv-sig-col">
              <div class="inv-sig-role">Khách hàng</div>
              <div class="inv-sig-hint">(Ký, ghi rõ họ, tên)</div>

              <div class="signature-interactive-slot" (click)="openSignatureModal('GUEST')">
                <div *ngIf="!guestSignatureImage" class="sig-placeholder no-print">Nhấp để ký điện tử</div>
                <div *ngIf="guestSignatureImage" class="sig-image-wrapper">
                  <img [src]="guestSignatureImage" alt="Chữ ký khách hàng" class="sig-img">
                  <button type="button" class="btn-sig-remove no-print" (click)="removeSignature('GUEST', $event)" title="Xóa chữ ký">×</button>
                </div>
              </div>

              <div class="inv-sig-person">{{ billing?.customer?.fullName || '' }}</div>
            </div>

            <!-- THU NGÂN / ĐẠI DIỆN CƠ SỞ -->
            <div class="inv-sig-col">
              <div class="inv-sig-role">Thu ngân / Đại diện cơ sở</div>
              <div class="inv-sig-hint">(Ký, ghi rõ họ, tên)</div>

              <div class="signature-interactive-slot" (click)="openSignatureModal('CASHIER')">
                <div *ngIf="!cashierSignatureImage" class="inv-esign-box">
                  <div class="inv-esign-title">Xác nhận đã thu đủ</div>
                  <div class="inv-esign-line">Cơ sở: <strong>{{ (property?.name || 'SMARTSTAY HOSPITALITY') | uppercase }}</strong></div>
                  <div class="inv-esign-line">Thời điểm: {{ currentTimeStr }}</div>
                </div>
                <div *ngIf="cashierSignatureImage" class="sig-image-wrapper">
                  <img [src]="cashierSignatureImage" alt="Chữ ký thu ngân" class="sig-img">
                  <button type="button" class="btn-sig-remove no-print" (click)="removeSignature('CASHIER', $event)" title="Xóa chữ ký">×</button>
                </div>
              </div>

              <div class="inv-sig-person">Bộ phận Lễ tân / Thu ngân</div>
            </div>
          </div>

          <!-- OFFICIAL LEGAL FOOTNOTE -->
          <div class="inv-legal-footer">
            <div>(Biên lai có giá trị xác nhận thanh toán lưu trú — Quý khách cần xuất Hóa đơn GTGT doanh nghiệp vui lòng liên hệ quầy lễ tân)</div>
            <div class="inv-legal-provider">Phát hành bởi Hệ thống SmartStay PMS · Thời điểm xuất: {{ currentTimeStr }}</div>
          </div>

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
      background: rgba(16, 185, 129, 0.12);
      color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.25);
      padding: 4px 10px;
      border-radius: 20px;
      font-size: 0.72rem;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #10b981;
      display: inline-block;
    }

    .toolbar-archive-pill {
      background: rgba(59, 130, 246, 0.14);
      color: #93c5fd;
      border: 1px solid rgba(59, 130, 246, 0.3);
      padding: 4px 10px;
      border-radius: 20px;
      font-size: 0.7rem;
      font-family: monospace;
      max-width: 260px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .btn-invoice-archive {
      background: #0f766e;
      color: #ffffff;
      border: 1px solid #0f766e;
      font-size: 0.76rem;
      font-weight: 700;
      padding: 6px 14px;
      border-radius: 20px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      transition: all 0.15s ease;
    }
    .btn-invoice-archive:hover:not(:disabled) {
      background: #0d9488;
      border-color: #0d9488;
    }
    .btn-invoice-archive:disabled {
      opacity: 0.65;
      cursor: wait;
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
    /* 2. OFFICIAL VIETNAMESE A4 VAT INVOICE (REAL PRINT FORM)  */
    /* ======================================================== */
    .official-invoice-paper {
      width: 100%;
      max-width: 794px;
      background: #ffffff !important;
      color: #111827 !important;
      border-radius: 0;
      border: 1px solid #cbd5e1;
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.16);
      padding: 28px 32px;
      font-family: "Times New Roman", Times, Georgia, serif;
      font-size: 13.5px;
      line-height: 1.45;
      margin: 0 auto;
      box-sizing: border-box;
      height: fit-content;
    }

    .invoice-legal-frame {
      border: 1.5px solid #1e293b !important;
      padding: 22px 26px 18px;
      background: #ffffff !important;
    }

    .inv-mono {
      font-family: "Courier New", Courier, monospace;
      font-variant-numeric: tabular-nums;
    }
    .inv-bold { font-weight: 700; }
    .inv-upper { text-transform: uppercase; }
    .inv-italic { font-style: italic; }
    .inv-tc { text-align: center; }
    .inv-tr { text-align: right; }
    .inv-tl { text-align: left; }

    /* Header */
    .inv-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      padding-bottom: 12px;
      border-bottom: 1px solid #1e293b !important;
    }
    .inv-seller-name {
      font-size: 15px;
      font-weight: 700;
      color: #0f172a !important;
      letter-spacing: 0.02em;
      margin-bottom: 3px;
    }
    .inv-seller-line {
      font-size: 12.5px;
      color: #1f2937 !important;
      line-height: 1.45;
    }
    .inv-serial-box {
      min-width: 175px;
      font-size: 12.5px;
      color: #111827 !important;
      flex-shrink: 0;
    }
    .inv-serial-row {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      line-height: 1.5;
    }
    .inv-serial-no {
      color: #991b1b !important;
      font-family: "Courier New", Courier, monospace;
      font-size: 13.5px;
    }

    /* Title */
    .inv-title-section {
      text-align: center;
      padding: 14px 0 12px;
      border-bottom: 1px solid #cbd5e1 !important;
    }
    .inv-title-main {
      font-size: 20px;
      font-weight: 700;
      color: #0f172a !important;
      letter-spacing: 0.04em;
    }
    .inv-title-sub {
      font-size: 12.5px;
      font-style: italic;
      color: #374151 !important;
      margin-top: 2px;
    }
    .inv-title-date {
      font-size: 13px;
      font-style: italic;
      color: #111827 !important;
      margin-top: 4px;
    }
    .inv-cqt-code {
      font-size: 11.5px;
      color: #4b5563 !important;
      margin-top: 2px;
    }

    /* Buyer info */
    .inv-buyer-section {
      padding: 10px 0 12px;
      font-size: 13px;
      color: #111827 !important;
    }
    .inv-field-row {
      display: flex;
      align-items: baseline;
      gap: 8px;
      padding: 2.5px 0;
    }
    .inv-field-split {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }
    .inv-field-half {
      display: flex;
      align-items: baseline;
      gap: 6px;
    }
    .inv-field-label {
      color: #374151 !important;
      white-space: nowrap;
    }
    .inv-field-val {
      color: #111827 !important;
      flex: 1;
      border-bottom: 1px dotted #cbd5e1;
      padding-bottom: 1px;
    }

    /* Official 6-column table */
    .inv-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12.8px;
      color: #111827 !important;
      margin-top: 4px;
    }
    .inv-table th,
    .inv-table td {
      border: 1px solid #1e293b !important;
      padding: 6px 8px;
      color: #111827 !important;
      background: #ffffff !important;
      vertical-align: middle;
    }
    .inv-thead-main th {
      background: #f8fafc !important;
      font-weight: 700;
      text-align: center;
      font-size: 12.5px;
      padding: 7px 6px;
    }
    .inv-thead-nums th {
      background: #f8fafc !important;
      font-weight: 400;
      font-style: italic;
      text-align: center;
      font-size: 11.5px;
      padding: 3px 6px;
      color: #374151 !important;
    }
    .inv-item-note {
      font-size: 11.5px;
      color: #4b5563 !important;
      font-style: italic;
      margin-top: 2px;
    }
    .inv-filler-row td {
      height: 26px;
    }
    .inv-summary-row td {
      padding: 5px 8px;
    }
    .inv-vat-note {
      font-size: 11.5px;
      color: #4b5563 !important;
      font-style: italic;
      margin-left: 4px;
    }
    .inv-grand-row td {
      background: #f8fafc !important;
      padding: 7px 8px;
      font-size: 13.5px;
    }
    .inv-grand-num {
      font-weight: 700;
      font-size: 14.5px;
      color: #0f172a !important;
    }
    .inv-words-row td {
      padding: 7px 8px;
      font-size: 13px;
    }

    /* Official Signatures */
    .inv-signatures {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      margin-top: 20px;
      text-align: center;
    }
    .inv-sig-col {
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .inv-sig-role {
      font-size: 13.5px;
      font-weight: 700;
      color: #0f172a !important;
    }
    .inv-sig-hint {
      font-size: 11.5px;
      font-style: italic;
      color: #4b5563 !important;
      margin-bottom: 6px;
    }
    .inv-sig-person {
      font-size: 13px;
      font-weight: 700;
      color: #0f172a !important;
      margin-top: 4px;
      min-height: 18px;
    }

    .signature-interactive-slot {
      width: 100%;
      max-width: 245px;
      min-height: 70px;
      margin: 4px 0;
      border: 1px dashed transparent !important;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent !important;
      cursor: pointer;
      position: relative;
      transition: border-color 0.15s ease;
    }
    .signature-interactive-slot:hover {
      border-color: #94a3b8 !important;
      background: #f8fafc !important;
    }

    .sig-placeholder {
      font-size: 11.5px;
      color: #94a3b8 !important;
      font-style: italic;
      border: 1px dashed #cbd5e1;
      padding: 6px 14px;
    }

    /* Authentic Vietnamese E-Invoice Digital Signature Box (like MISA / VNPT / Viettel S-Invoice) */
    .inv-esign-box {
      width: 100%;
      border: 1px solid #16a34a !important;
      background: #f0fdf4 !important;
      padding: 7px 10px;
      text-align: left;
      font-family: Arial, Helvetica, sans-serif;
      line-height: 1.35;
    }
    .inv-esign-title {
      font-size: 11px;
      font-weight: 700;
      color: #15803d !important;
      margin-bottom: 2px;
    }
    .inv-esign-line {
      font-size: 10.5px;
      color: #14532d !important;
    }

    .sig-image-wrapper {
      width: 100%;
      height: 68px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      position: relative;
    }
    .sig-img {
      max-height: 58px;
      max-width: 92%;
      object-fit: contain;
    }
    .btn-sig-remove {
      position: absolute;
      top: 0;
      right: 0;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #475569;
      color: #ffffff;
      border: none;
      font-size: 12px;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }

    .inv-legal-footer {
      margin-top: 22px;
      padding-top: 8px;
      border-top: 1px solid #cbd5e1 !important;
      text-align: center;
      font-size: 11.5px;
      font-style: italic;
      color: #4b5563 !important;
    }
    .inv-legal-provider {
      font-size: 10.5px;
      font-style: normal;
      color: #6b7280 !important;
      margin-top: 2px;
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

  private http = inject(HttpClient);
  isArchiving = false;
  archivedFileName: string | null = null;
  archivedFinderPath: string | null = null;
  private hasArchivedCurrentState = false;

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
    const bookingId = this.billing?.bookingId || 1001;
    return String(bookingId).padStart(8, '0');
  }

  get officialVietnameseDateStr(): string {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `Ngày ${day} tháng ${month} năm ${year}`;
  }

  get verificationCode(): string {
    const id = this.billing?.bookingId || 1001;
    const room = (this.billing?.room?.roomNumber || '101').replace(/\W/g, '');
    return `00SS${new Date().getFullYear()}${String(id).padStart(6, '0')}${room}`.toUpperCase();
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
    this.hasArchivedCurrentState = false;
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

  private buildPrintableHtmlDocument(invoiceOuterHtml: string): string {
    return `
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <title>Biên Lai Thanh Toán - ${this.property?.name || 'SmartStay'}</title>
        <meta charset="utf-8">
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
            font-family: "Times New Roman", Times, Georgia, serif;
            color: #111827 !important;
            background: #ffffff !important;
            font-size: 13px;
            line-height: 1.45;
            width: 100%;
            padding: 16px;
          }
          .official-invoice-paper { width: 100% !important; max-width: 780px !important; margin: 0 auto !important; border: none !important; box-shadow: none !important; padding: 0 !important; }
          .invoice-legal-frame { border: 1.5px solid #1e293b !important; padding: 18px 22px 16px; }
          .inv-mono { font-family: "Courier New", Courier, monospace; }
          .inv-bold { font-weight: 700; }
          .inv-upper { text-transform: uppercase; }
          .inv-italic { font-style: italic; }
          .inv-tc { text-align: center; }
          .inv-tr { text-align: right; }
          .inv-tl { text-align: left; }
          .inv-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; padding-bottom: 10px; border-bottom: 1px solid #1e293b; }
          .inv-seller-name { font-size: 14.5px; font-weight: 700; margin-bottom: 3px; }
          .inv-seller-line { font-size: 12px; }
          .inv-serial-box { min-width: 175px; font-size: 12px; }
          .inv-serial-row { display: flex; justify-content: space-between; gap: 8px; }
          .inv-serial-no { color: #991b1b !important; font-family: "Courier New", Courier, monospace; font-size: 13px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .inv-title-section { text-align: center; padding: 12px 0 10px; border-bottom: 1px solid #cbd5e1; }
          .inv-title-main { font-size: 19px; font-weight: 700; letter-spacing: 0.04em; }
          .inv-title-sub { font-size: 12px; font-style: italic; color: #374151; }
          .inv-title-date { font-size: 12.5px; font-style: italic; margin-top: 3px; }
          .inv-cqt-code { font-size: 11px; color: #4b5563; }
          .inv-buyer-section { padding: 8px 0 10px; font-size: 12.5px; }
          .inv-field-row { display: flex; align-items: baseline; gap: 6px; padding: 2px 0; }
          .inv-field-split { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
          .inv-field-half { display: flex; align-items: baseline; gap: 6px; }
          .inv-field-label { color: #374151; white-space: nowrap; }
          .inv-field-val { flex: 1; border-bottom: 1px dotted #cbd5e1; }
          .inv-table { width: 100%; border-collapse: collapse; font-size: 12.2px; }
          .inv-table th, .inv-table td { border: 1px solid #1e293b !important; padding: 5px 7px; vertical-align: middle; }
          .inv-thead-main th { background: #f8fafc !important; font-weight: 700; text-align: center; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .inv-thead-nums th { background: #f8fafc !important; font-style: italic; font-weight: 400; text-align: center; font-size: 11px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .inv-item-note, .inv-vat-note { font-size: 11px; font-style: italic; color: #4b5563; }
          .inv-filler-row td { height: 22px; }
          .inv-grand-row td { background: #f8fafc !important; font-size: 13px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .inv-grand-num { font-weight: 700; font-size: 14px; }
          .inv-signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 18px; text-align: center; }
          .inv-sig-col { display: flex; flex-direction: column; align-items: center; }
          .inv-sig-role { font-size: 13px; font-weight: 700; }
          .inv-sig-hint { font-size: 11px; font-style: italic; color: #4b5563; margin-bottom: 6px; }
          .inv-sig-person { font-size: 12.5px; font-weight: 700; margin-top: 4px; }
          .signature-interactive-slot { width: 100%; max-width: 240px; min-height: 64px; display: flex; align-items: center; justify-content: center; border: none !important; }
          .inv-esign-box { width: 100%; border: 1px solid #16a34a !important; background: #f0fdf4 !important; padding: 6px 9px; text-align: left; font-family: Arial, Helvetica, sans-serif; line-height: 1.35; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .inv-esign-title { font-size: 10.5px; font-weight: 700; color: #15803d !important; }
          .inv-esign-line { font-size: 10px; color: #14532d !important; }
          .sig-img { max-height: 52px; }
          .no-print, .sig-placeholder, .btn-sig-remove { display: none !important; }
          .inv-legal-footer { margin-top: 18px; padding-top: 6px; border-top: 1px solid #cbd5e1; text-align: center; font-size: 11px; font-style: italic; color: #4b5563; }
          .inv-legal-provider { font-size: 10px; font-style: normal; color: #6b7280; margin-top: 2px; }
          .archive-print-bar { max-width: 780px; margin: 0 auto 12px; text-align: right; }
          .archive-print-btn { padding: 6px 14px; background: #0f172a; color: #fff; border: none; cursor: pointer; font-family: Arial, sans-serif; font-size: 12px; }
          @media print { body { padding: 0; } .archive-print-bar { display: none !important; } }
        </style>
      </head>
      <body>
        <div class="archive-print-bar"><button class="archive-print-btn" onclick="window.print()">In Biên Lai (A4)</button></div>
        ${invoiceOuterHtml}
      </body>
      </html>
    `;
  }

  archiveToFinder(forceNew = false): void {
    if (this.isArchiving) return;
    if (!forceNew && this.hasArchivedCurrentState) return;

    this.isArchiving = true;
    this.http.post<any>(`${environment.apiUrl}/stay-manager/invoices/archive-receipt`, {
      bookingId: this.billing?.bookingId || null,
      bookingCode: this.billing?.bookingId ? `BK-${this.billing.bookingId}` : null,
      receiptNumber: `BL-${this.invoiceNumber}`,
      verificationCode: this.verificationCode,
      propertyName: this.property?.name || 'CÔNG TY TNHH LƯU TRÚ SMARTSTAY HOSPITALITY',
      propertyAddress: this.property?.address || 'Việt Nam',
      propertyPhone: this.property?.phone || '0912 345 678',
      customerName: this.billing?.customer?.fullName || 'KhachHang',
      customerIdentityCard: this.billing?.customer?.identityCard || null,
      customerPhone: this.billing?.customer?.phone || null,
      customerAddress: this.billing?.customer?.address || this.billing?.customer?.email || 'Việt Nam',
      roomNumber: this.billing?.room?.roomNumber || null,
      roomType: this.billing?.room?.roomType || 'Standard',
      checkInDate: this.billing?.stayDetails?.checkInDate || null,
      checkOutDate: this.billing?.stayDetails?.checkOutDate || null,
      nightsCount: this.billing?.stayDetails?.nightsCount || 1,
      unitPrice: this.effectiveRoomUnitPrice,
      totalRoomCharge: this.billing?.stayDetails?.totalRoomCharge || 0,
      servicesUsed: (this.billing?.servicesUsed || []).map(s => ({
        itemName: s.itemName,
        quantity: s.quantity,
        unitPrice: s.unitPrice,
        totalPrice: s.totalPrice
      })),
      discountAmount: this.billing?.stayDetails?.discountAmount || 0,
      voucherCode: this.billing?.stayDetails?.appliedVoucherCode || null,
      subTotalAmount: this.subTotalAmount,
      vatRate: this.billing?.stayDetails?.vatRate || 8,
      vatInclusive: this.billing?.stayDetails?.vatInclusive ?? true,
      vatAmount: this.billing?.stayDetails?.vatAmount || 0,
      depositPaid: this.billing?.depositPaid || 0,
      finalTotalDue: this.billing?.finalTotalDue || 0,
      amountInWords: this.amountInWords,
      paymentMethod: this.billing?.paymentMethod || 'BANK_TRANSFER',
      guestSignatureImage: this.guestSignatureImage || null,
      cashierSignatureImage: this.cashierSignatureImage || null
    }).subscribe({
      next: (res) => {
        this.isArchiving = false;
        this.hasArchivedCurrentState = true;
        this.archivedFileName = res?.fileName || null;
        this.archivedFinderPath = res?.finderPath || null;
      },
      error: () => {
        this.isArchiving = false;
      }
    });
  }

  // --- DIRECT A4 PRINT ENGINE ---
  printInvoice(): void {
    const invoiceEl = document.getElementById('printableGuestInvoicePaper');
    if (!invoiceEl) {
      window.print();
      return;
    }

    // Automatically archive complete receipt (including any digital signatures) into Finder by date
    this.archiveToFinder(false);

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
    doc.write(this.buildPrintableHtmlDocument(invoiceEl.outerHTML));
    doc.close();

    setTimeout(() => {
      printFrame.contentWindow?.focus();
      printFrame.contentWindow?.print();
    }, 350);
  }
}
