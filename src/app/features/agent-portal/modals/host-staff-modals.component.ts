import { Component, Input, Output, EventEmitter, signal, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AgentRoleConfig, ModulePermissionConfig, ModuleApiAction } from '../../../shared/models/dashboard.models';

@Component({
  selector: 'app-host-staff-modals',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    :host {
      --hsm-surface: #0f172a;
      --hsm-subtle: #111c32;
      --hsm-card: #152038;
      --hsm-hover: #1e293b;
      --hsm-border: #1e293b;
      --hsm-border-strong: #334155;
      --hsm-text: #f8fafc;
      --hsm-secondary: #cbd5e1;
      --hsm-muted: #94a3b8;
      --hsm-accent: #6366f1;
      --hsm-accent-hover: #4f46e5;
      --hsm-accent-soft: rgba(99, 102, 241, 0.14);
      --hsm-accent-border: rgba(129, 140, 248, 0.34);
      --hsm-danger: #f87171;
      --hsm-shadow: 0 28px 64px rgba(0, 0, 0, 0.56);
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
    }

    :host-context(.light-mode),
    :host-context(body.theme-light) {
      --hsm-surface: #ffffff;
      --hsm-subtle: #f8fafc;
      --hsm-card: #ffffff;
      --hsm-hover: #f1f5f9;
      --hsm-border: #e2e8f0;
      --hsm-border-strong: #cbd5e1;
      --hsm-text: #0f172a;
      --hsm-secondary: #334155;
      --hsm-muted: #64748b;
      --hsm-accent: #4f46e5;
      --hsm-accent-hover: #4338ca;
      --hsm-accent-soft: #eef2ff;
      --hsm-accent-border: #c7d2fe;
      --hsm-danger: #dc2626;
      --hsm-shadow: 0 24px 60px rgba(15, 23, 42, 0.18);
    }

    .hsm-backdrop {
      position: fixed;
      inset: 0;
      z-index: 10050;
      background: rgba(2, 6, 23, 0.65);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      animation: hsmFade 0.16s ease both;
    }

    :host-context(.light-mode) .hsm-backdrop,
    :host-context(body.theme-light) .hsm-backdrop {
      background: rgba(15, 23, 42, 0.42);
    }

    @keyframes hsmFade {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .hsm-dialog {
      width: min(940px, 95vw);
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      border-radius: 18px;
      background: var(--hsm-surface);
      border: 1px solid var(--hsm-border-strong);
      box-shadow: var(--hsm-shadow);
      color: var(--hsm-text);
      overflow: hidden;
      animation: hsmPop 0.2s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    .hsm-status-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      height: 40px;
      padding: 0 12px;
      border-radius: 9px;
      border: 1px solid var(--hsm-border-strong);
      background: var(--hsm-surface);
    }

    @keyframes hsmPop {
      from { opacity: 0; transform: scale(0.97) translateY(8px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }

    /* Header */
    .hsm-header {
      padding: 18px 24px;
      border-bottom: 1px solid var(--hsm-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-shrink: 0;
    }

    .hsm-head-ico {
      width: 40px;
      height: 40px;
      border-radius: 11px;
      background: var(--hsm-accent-soft);
      border: 1px solid var(--hsm-accent-border);
      color: var(--hsm-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
      flex-shrink: 0;
    }

    .hsm-title {
      font-size: 1.05rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--hsm-text);
      margin: 0;
    }

    .hsm-sub {
      font-size: 0.76rem;
      color: var(--hsm-muted);
      margin-top: 2px;
    }

    .hsm-close {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      border: 1px solid var(--hsm-border);
      background: transparent;
      color: var(--hsm-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
      transition: background 0.15s ease, color 0.15s ease;
    }

    .hsm-close:hover {
      background: var(--hsm-subtle);
      color: var(--hsm-text);
    }

    /* Body */
    .hsm-body {
      padding: 20px 24px;
      background: var(--hsm-subtle);
      overflow-y: auto;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .hsm-section {
      background: var(--hsm-card);
      border: 1px solid var(--hsm-border);
      border-radius: 14px;
      padding: 18px 20px;
    }

    .hsm-section-head {
      display: flex;
      align-items: center;
      gap: 9px;
      margin-bottom: 14px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--hsm-border);
    }

    .hsm-sec-num {
      width: 24px;
      height: 24px;
      border-radius: 7px;
      background: var(--hsm-accent-soft);
      color: var(--hsm-accent);
      font-size: 0.72rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .hsm-sec-title {
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: 0.02em;
      text-transform: uppercase;
      color: var(--hsm-secondary);
    }

    /* Inputs */
    .hsm-label {
      display: block;
      font-size: 0.76rem;
      font-weight: 600;
      color: var(--hsm-secondary);
      margin-bottom: 5px;
    }

    .hsm-req {
      color: var(--hsm-danger);
    }

    .hsm-input-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .hsm-input-prefix {
      position: absolute;
      left: 12px;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--hsm-muted);
      pointer-events: none;
    }

    .hsm-input,
    .hsm-select {
      width: 100%;
      height: 40px;
      padding: 0 12px;
      border-radius: 9px;
      border: 1px solid var(--hsm-border-strong);
      background: var(--hsm-surface);
      color: var(--hsm-text);
      font-size: 0.83rem;
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .hsm-input-has-prefix {
      padding-left: 28px;
    }

    .hsm-input::placeholder {
      color: var(--hsm-muted);
      opacity: 0.75;
    }

    .hsm-input:focus,
    .hsm-select:focus {
      border-color: var(--hsm-accent);
      box-shadow: 0 0 0 3px var(--hsm-accent-soft);
    }

    .hsm-pwd-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .hsm-pwd-box {
      position: relative;
      flex: 1;
      display: flex;
      align-items: center;
    }

    .hsm-pwd-eye {
      position: absolute;
      right: 8px;
      width: 28px;
      height: 28px;
      border: none;
      border-radius: 6px;
      background: transparent;
      color: var(--hsm-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }

    .hsm-pwd-eye:hover {
      background: var(--hsm-hover);
      color: var(--hsm-text);
    }

    .hsm-hint {
      font-size: 0.73rem;
      color: var(--hsm-muted);
      margin-top: 6px;
      line-height: 1.45;
    }

    .hsm-role-preview {
      margin-top: 10px;
      padding: 10px 12px;
      border-radius: 9px;
      background: var(--hsm-accent-soft);
      border: 1px solid var(--hsm-accent-border);
      font-size: 0.76rem;
      color: var(--hsm-secondary);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .hsm-role-preview strong {
      color: var(--hsm-accent);
    }

    /* Action Permissions Popup Rows */
    .hsm-action-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 14px;
      border-radius: 12px;
      background: var(--hsm-card);
      border: 1px solid var(--hsm-border);
      transition: border-color 0.15s ease;
    }

    .hsm-action-item.allowed {
      border-color: var(--hsm-accent-border);
      background: var(--hsm-accent-soft);
    }

    .hsm-act-ico {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      background: var(--hsm-subtle);
      border: 1px solid var(--hsm-border);
      color: var(--hsm-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .hsm-action-item.allowed .hsm-act-ico {
      background: var(--hsm-accent);
      border-color: var(--hsm-accent);
      color: #ffffff;
    }

    .hsm-code-tag {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.67rem;
      font-weight: 600;
      padding: 1px 7px;
      border-radius: 6px;
      background: var(--hsm-subtle);
      border: 1px solid var(--hsm-border-strong);
      color: var(--hsm-muted);
    }

    .hsm-alert-box {
      padding: 11px 14px;
      border-radius: 11px;
      background: var(--hsm-accent-soft);
      border: 1px solid var(--hsm-accent-border);
      color: var(--hsm-secondary);
      font-size: 0.78rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    /* Footer & Buttons */
    .hsm-footer {
      padding: 14px 24px;
      background: var(--hsm-surface);
      border-top: 1px solid var(--hsm-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-shrink: 0;
    }

    .hsm-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 38px;
      padding: 0 16px;
      border-radius: 9px;
      font-size: 0.81rem;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.15s ease;
      white-space: nowrap;
    }

    .hsm-btn-sm {
      height: 32px;
      padding: 0 11px;
      font-size: 0.75rem;
    }

    .hsm-btn-primary {
      background: var(--hsm-accent);
      border-color: var(--hsm-accent);
      color: #ffffff;
    }
    .hsm-btn-primary:hover:not(:disabled) {
      background: var(--hsm-accent-hover);
      border-color: var(--hsm-accent-hover);
    }

    .hsm-btn-outline {
      background: var(--hsm-surface);
      border-color: var(--hsm-border-strong);
      color: var(--hsm-secondary);
    }
    .hsm-btn-outline:hover:not(:disabled) {
      border-color: var(--hsm-accent);
      color: var(--hsm-accent);
      background: var(--hsm-accent-soft);
    }
    .hsm-btn-outline:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .hsm-btn-ghost {
      background: transparent;
      border-color: var(--hsm-border);
      color: var(--hsm-muted);
    }
    .hsm-btn-ghost:hover {
      background: var(--hsm-subtle);
      color: var(--hsm-text);
    }

    @media (max-width: 575.98px) {
      .hsm-header,
      .hsm-body,
      .hsm-footer {
        padding-left: 16px;
        padding-right: 16px;
      }
      .hsm-pwd-row {
        flex-direction: column;
        align-items: stretch;
      }
    }
  `],
  template: `
  <!-- 1. MODAL THÊM / CHỈNH SỬA TÀI KHOẢN NHÂN VIÊN (CALM LUXURY) -->
  <div class="hsm-backdrop" *ngIf="isAddStaffOpen" (click)="onCloseStaff.emit()">
    <div class="hsm-dialog" (click)="$event.stopPropagation()">

      <!-- Header -->
      <div class="hsm-header">
        <div class="d-flex align-items-center gap-3 min-w-0">
          <span class="hsm-head-ico"><i class="fas" [ngClass]="isEditStaff ? 'fa-user-pen' : 'fa-user-plus'"></i></span>
          <div class="min-w-0">
            <h5 class="hsm-title">{{ isEditStaff ? 'Chỉnh sửa thông tin nhân viên' : 'Thêm tài khoản nhân viên' }}</h5>
            <div class="hsm-sub">
              {{ isEditStaff ? 'Cập nhật hồ sơ liên hệ, vai trò phân công và mật khẩu cho nhân sự cơ sở.' : 'Tạo tài khoản nội bộ và gán vai trò vận hành cho nhân sự mới của cơ sở.' }}
            </div>
          </div>
        </div>
        <button type="button" class="hsm-close" (click)="onCloseStaff.emit()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>

      <!-- Compact 2-Column Form Body (Zero-Scroll) -->
      <div class="hsm-body" style="padding: 18px 24px;">
        <form id="addStaffForm" (ngSubmit)="onSubmitStaff.emit(staffForm)">
          <div class="row g-3 align-items-stretch">
            <!-- LEFT COLUMN: 01 · THÔNG TIN CÁ NHÂN -->
            <div class="col-12 col-lg-6">
              <div class="hsm-section h-100">
                <div class="hsm-section-head">
                  <span class="hsm-sec-num">01</span>
                  <span class="hsm-sec-title">Thông tin cá nhân &amp; liên hệ</span>
                </div>

                <div class="row g-3">
                  <div class="col-12">
                    <label class="hsm-label">Họ và tên <span class="hsm-req">*</span></label>
                    <input type="text" class="hsm-input" [(ngModel)]="staffForm.fullName" name="sName" placeholder="VD: Nguyễn Văn An" required>
                  </div>

                  <div class="col-12 col-sm-6">
                    <label class="hsm-label">Số điện thoại <span class="hsm-req">*</span></label>
                    <input type="tel" class="hsm-input font-monospace" [(ngModel)]="staffForm.phone" name="sPhone" placeholder="VD: 0901234567" required>
                  </div>

                  <div class="col-12 col-sm-6">
                    <label class="hsm-label">Căn cước công dân <span class="hsm-req" *ngIf="!isEditStaff">*</span></label>
                    <input type="text" class="hsm-input font-monospace" [(ngModel)]="staffForm.identityCard" name="sID" placeholder="Số CCCD 12 số" [required]="!isEditStaff">
                  </div>

                  <div class="col-12">
                    <label class="hsm-label">Email liên hệ</label>
                    <input type="email" class="hsm-input" [(ngModel)]="staffForm.email" name="sEmail" placeholder="nhanvien@hotel.vn (không bắt buộc)">
                  </div>

                  <div class="col-12">
                    <label class="hsm-label">Địa chỉ thường trú</label>
                    <input type="text" class="hsm-input" [(ngModel)]="staffForm.address" name="sAddress" placeholder="Số nhà, đường, phường/xã, tỉnh/thành phố...">
                  </div>
                </div>
              </div>
            </div>

            <!-- RIGHT COLUMN: 02 · TÀI KHOẢN, VAI TRÒ & BẢO MẬT -->
            <div class="col-12 col-lg-6">
              <div class="hsm-section h-100 d-flex flex-column justify-content-between">
                <div>
                  <div class="hsm-section-head">
                    <span class="hsm-sec-num">02</span>
                    <span class="hsm-sec-title">Tài khoản, vai trò &amp; bảo mật</span>
                  </div>

                  <div class="row g-3">
                    <div class="col-12 col-sm-6">
                      <label class="hsm-label">
                        Tên đăng nhập <span class="hsm-req" *ngIf="!isEditStaff">*</span>
                        <span *ngIf="isEditStaff" style="font-weight: 500; color: var(--hsm-muted);">(Cố định)</span>
                      </label>
                      <div class="hsm-input-wrap">
                        <span class="hsm-input-prefix">&#64;</span>
                        <input type="text" class="hsm-input hsm-input-has-prefix font-monospace" [(ngModel)]="staffForm.username" name="sUser" placeholder="letan_an" [readonly]="isEditStaff" [style.opacity]="isEditStaff ? '0.68' : '1'" required>
                      </div>
                    </div>

                    <div class="col-12 col-sm-6">
                      <label class="hsm-label">Vai trò phân công <span class="hsm-req">*</span></label>
                      <select class="hsm-select" [(ngModel)]="staffForm.roleCode" name="sRole" required>
                        <option value="" disabled>-- Chọn vai trò --</option>
                        <option *ngFor="let r of roles" [value]="r.code">{{ r.name }}</option>
                        <option *ngIf="staffForm.roleCode && !isRoleInList(staffForm.roleCode)" [value]="staffForm.roleCode">
                          {{ staffForm.roleCode }}
                        </option>
                      </select>
                    </div>

                    <div class="col-12" *ngIf="getSelectedStaffRole() as sr">
                      <div class="hsm-role-preview">
                        <span>Quyền truy cập: <strong>{{ sr.allowedModules.length }} phân hệ</strong> · {{ sr.description || sr.name }}</span>
                      </div>
                    </div>

                    <div class="col-12" *ngIf="isEditStaff && staffForm?.userUid">
                      <label class="hsm-label">
                        Mã User ID định danh <span style="font-weight: 500; color: var(--hsm-muted);">(10 chữ số mặc định — Không thể thay đổi)</span>
                      </label>
                      <div class="hsm-status-row" style="opacity: 0.85;">
                        <span class="font-monospace" style="font-size: 0.84rem; font-weight: 700; letter-spacing: 0.06em; color: var(--hsm-accent);">
                          <i class="fas fa-fingerprint me-2"></i>{{ staffForm.userUid }}
                        </span>
                        <span style="font-size: 0.7rem; color: var(--hsm-muted); font-weight: 600;">
                          <i class="fas fa-lock me-1"></i>Bất biến
                        </span>
                      </div>
                    </div>

                    <div class="col-12" *ngIf="isEditStaff">
                      <label class="hsm-label">Trạng thái tài khoản</label>
                      <div class="hsm-status-row">
                        <span style="font-size: 0.8rem; font-weight: 600; color: var(--hsm-text);">
                          {{ staffForm.status === 'ACTIVE' ? 'Đang hoạt động (Cho phép đăng nhập)' : 'Đang tạm khóa' }}
                        </span>
                        <div class="form-check form-switch m-0">
                          <input class="form-check-input cursor-pointer" type="checkbox"
                                 [checked]="staffForm.status === 'ACTIVE'"
                                 (change)="staffForm.status = $any($event.target).checked ? 'ACTIVE' : 'INACTIVE'">
                        </div>
                      </div>
                    </div>

                    <!-- Password: always visible on Create; optional toggle on Edit -->
                    <div class="col-12" *ngIf="!isEditStaff || showResetPwd()">
                      <div class="d-flex align-items-center justify-content-between mb-1">
                        <label class="hsm-label m-0">
                          {{ isEditStaff ? 'Mật khẩu mới' : 'Mật khẩu khởi tạo' }}
                          <span class="hsm-req" *ngIf="!isEditStaff">*</span>
                        </label>
                        <button *ngIf="isEditStaff" type="button" class="btn btn-link btn-sm p-0 text-decoration-none"
                                style="font-size: 0.72rem; color: var(--hsm-muted);"
                                (click)="cancelResetPwd()">
                          Hủy đổi mật khẩu
                        </button>
                      </div>
                      <div class="hsm-pwd-row">
                        <div class="hsm-pwd-box">
                          <input [type]="showPassword() ? 'text' : 'password'"
                                 class="hsm-input font-monospace"
                                 style="padding-right: 40px;"
                                 [(ngModel)]="staffForm.password"
                                 name="sPass"
                                 [placeholder]="isEditStaff ? 'Nhập mật khẩu mới...' : 'Nhập hoặc tạo mật khẩu tạm...'"
                                 [required]="!isEditStaff">
                          <button type="button" class="hsm-pwd-eye" (click)="showPassword.set(!showPassword())" title="Hiện / Ẩn mật khẩu">
                            <i class="far" [ngClass]="showPassword() ? 'fa-eye-slash' : 'fa-eye'"></i>
                          </button>
                        </div>
                        <button type="button" class="hsm-btn hsm-btn-outline" style="height: 40px;" (click)="generatePassword()">
                          <i class="fas fa-wand-magic-sparkles"></i>
                          <span>Tạo ngẫu nhiên</span>
                        </button>
                      </div>
                    </div>

                    <div class="col-12" *ngIf="isEditStaff && !showResetPwd()">
                      <button type="button" class="hsm-btn hsm-btn-outline w-100" style="height: 38px;" (click)="showResetPwd.set(true)">
                        <i class="fas fa-key"></i>
                        <span>Đặt lại mật khẩu mới cho nhân viên này</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div class="hsm-hint mt-3 pt-2" style="border-top: 1px solid var(--hsm-border);">
                  <i class="fas fa-shield-halved me-1" style="color: var(--hsm-accent);"></i>
                  {{ isEditStaff ? 'Thay đổi hồ sơ và vai trò sẽ áp dụng ngay lập tức cho tài khoản nhân viên.' : 'Nhân viên sử dụng tên đăng nhập và mật khẩu này để truy cập Agent Portal theo quyền vai trò đã gán.' }}
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>

      <!-- Sticky Footer -->
      <div class="hsm-footer">
        <span style="font-size: 0.74rem; color: var(--hsm-muted);">
          Các mục có dấu <span class="hsm-req">*</span> là bắt buộc
        </span>
        <div class="d-flex align-items-center gap-2">
          <button type="button" class="hsm-btn hsm-btn-ghost" (click)="onCloseStaff.emit()">Hủy</button>
          <button type="submit" form="addStaffForm" class="hsm-btn hsm-btn-primary">
            <i class="fas fa-check"></i>
            <span>{{ isEditStaff ? 'Lưu thay đổi' : 'Lưu nhân viên' }}</span>
          </button>
        </div>
      </div>

    </div>
  </div>

  <!-- 2. POPUP MODAL: QUẢN LÝ QUYỀN HÀNH ĐỘNG NHỎ (CALM LUXURY) -->
  <div class="hsm-backdrop" *ngIf="isActionPopupOpen" (click)="onCloseActionPopup.emit()">
    <div class="hsm-dialog" style="width: min(620px, 94vw);" (click)="$event.stopPropagation()">

      <!-- Header -->
      <div class="hsm-header">
        <div class="d-flex align-items-center gap-3 min-w-0">
          <span class="hsm-head-ico"><i class="fas {{ selectedPopupModule?.icon || 'fa-layer-group' }}"></i></span>
          <div class="min-w-0">
            <div class="d-flex align-items-center flex-wrap gap-2">
              <h5 class="hsm-title">{{ selectedPopupModule?.name }}</h5>
              <span class="hsm-code-tag">{{ selectedPopupModule?.category }}</span>
            </div>
            <div class="hsm-sub">Quản lý chi tiết các quyền thao tác trong phân hệ</div>
          </div>
        </div>
        <button type="button" class="hsm-close" (click)="onCloseActionPopup.emit()" title="Đóng">
          <i class="fas fa-xmark"></i>
        </button>
      </div>

      <!-- Scrollable Body -->
      <div class="hsm-body">

        <div *ngIf="getActivePopupRole() as curRole">
          <div *ngIf="!isModuleAllowedForRole(curRole.code, selectedPopupModule?.code || '') && curRole.code !== 'AGENT_ADMIN'"
               class="hsm-alert-box mb-3">
            <span>Phân hệ đang <strong>bị khóa</strong> cho vai trò này. Mở phân hệ để bật quyền thao tác.</span>
            <button type="button" class="hsm-btn hsm-btn-sm hsm-btn-primary"
                    (click)="onToggleModuleForRole.emit({ roleCode: curRole.code, moduleCode: selectedPopupModule?.code || '' })">
              <i class="fas fa-unlock"></i>
              <span>Mở phân hệ</span>
            </button>
          </div>
        </div>

        <div *ngIf="getActivePopupRole() as curRole" class="d-flex align-items-center justify-content-between flex-wrap gap-2">
          <span style="font-size: 0.78rem; color: var(--hsm-muted);">
            Tổng cộng <strong style="color: var(--hsm-text);">{{ getModuleActions(selectedPopupModule?.code || '').length }}</strong> quyền thao tác
          </span>

          <div *ngIf="curRole.code !== 'AGENT_ADMIN'" class="d-flex align-items-center gap-2">
            <button type="button"
                    class="hsm-btn hsm-btn-sm hsm-btn-outline"
                    (click)="grantAllActionsInPopup(curRole)"
                    [disabled]="!isModuleAllowedForRole(curRole.code, selectedPopupModule?.code || '')">
              <i class="fas fa-check-double"></i>
              <span>Cấp tất cả</span>
            </button>
            <button type="button"
                    class="hsm-btn hsm-btn-sm hsm-btn-ghost"
                    (click)="clearAllActionsInPopup(curRole)"
                    [disabled]="!isModuleAllowedForRole(curRole.code, selectedPopupModule?.code || '')">
              <i class="fas fa-ban"></i>
              <span>Tắt tất cả</span>
            </button>
          </div>
        </div>

        <div *ngIf="getActivePopupRole() as curRole" class="d-flex flex-column gap-2">
          <div *ngFor="let act of getModuleActions(selectedPopupModule?.code || '')"
               class="hsm-action-item"
               [class.allowed]="isActionAllowedForRole(curRole.code, act.code)">

            <div class="d-flex align-items-start gap-3 min-w-0">
              <span class="hsm-act-ico"><i class="fas {{ act.icon || 'fa-bolt' }}"></i></span>
              <div class="min-w-0">
                <div class="d-flex align-items-center flex-wrap gap-2">
                  <span style="font-size: 0.84rem; font-weight: 600; color: var(--hsm-text);">{{ act.name }}</span>
                  <span class="hsm-code-tag">{{ act.code }}</span>
                </div>
                <div style="font-size: 0.75rem; color: var(--hsm-muted); margin-top: 2px; line-height: 1.4;">
                  {{ act.description }}
                </div>
              </div>
            </div>

            <div class="form-check form-switch m-0 ms-2 flex-shrink-0">
              <input class="form-check-input cursor-pointer" type="checkbox" style="transform: scale(1.15);"
                     [checked]="isActionAllowedForRole(curRole.code, act.code)"
                     [disabled]="curRole.code === 'AGENT_ADMIN' || !isModuleAllowedForRole(curRole.code, selectedPopupModule?.code || '')"
                     (change)="onToggleActionForRole.emit({ roleCode: curRole.code, actionCode: act.code })">
            </div>
          </div>

          <div *ngIf="getModuleActions(selectedPopupModule?.code || '').length === 0"
               style="text-align: center; padding: 28px 12px; font-size: 0.8rem; color: var(--hsm-muted);">
            Không có quyền thao tác riêng biệt cho phân hệ này.
          </div>
        </div>

      </div>

      <!-- Footer -->
      <div class="hsm-footer">
        <span style="font-size: 0.74rem; color: var(--hsm-muted);">
          Thay đổi tự động lưu vào cấu hình phân quyền
        </span>
        <button type="button" class="hsm-btn hsm-btn-primary" (click)="onCloseActionPopup.emit()">
          <i class="fas fa-check"></i>
          <span>Hoàn tất</span>
        </button>
      </div>

    </div>
  </div>
  `
})
export class HostStaffModalsComponent implements OnChanges {
  @Input() isAddStaffOpen = false;
  @Input() isEditStaff = false;
  @Input() staffForm: any = {};
  @Input() roles: AgentRoleConfig[] = [];

  // Actions Popup Modal Inputs
  @Input() isActionPopupOpen = false;
  @Input() selectedPopupModule: ModulePermissionConfig | null = null;
  @Input() selectedPopupRole: AgentRoleConfig | null = null;
  @Input() isModuleAllowedForRole: (roleCode: string, moduleCode: string) => boolean = () => false;
  @Input() isActionAllowedForRole: (roleCode: string, actionCode: string) => boolean = () => false;
  @Input() getModuleActions: (moduleCode: string) => ModuleApiAction[] = () => [];

  @Output() onCloseStaff = new EventEmitter<void>();
  @Output() onSubmitStaff = new EventEmitter<any>();
  @Output() onCloseActionPopup = new EventEmitter<void>();
  @Output() onSelectPopupRole = new EventEmitter<AgentRoleConfig>();
  @Output() onToggleModuleForRole = new EventEmitter<{ roleCode: string, moduleCode: string }>();
  @Output() onToggleActionForRole = new EventEmitter<{ roleCode: string, actionCode: string }>();

  showPassword = signal<boolean>(true);
  showResetPwd = signal<boolean>(false);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isAddStaffOpen'] || changes['isEditStaff']) {
      this.showResetPwd.set(false);
    }
  }

  isRoleInList(code: string): boolean {
    return (this.roles || []).some(r => r.code === code);
  }

  cancelResetPwd(): void {
    this.showResetPwd.set(false);
    if (this.staffForm) {
      this.staffForm.password = '';
    }
  }

  getSelectedStaffRole(): AgentRoleConfig | undefined {
    const code = this.staffForm?.roleCode;
    if (!code) return undefined;
    return this.roles.find(r => r.code === code);
  }

  getActivePopupRole(): AgentRoleConfig | undefined {
    return this.selectedPopupRole || (this.roles.length > 0 ? this.roles[0] : undefined);
  }

  onRoleSelectChange(roleCode: string): void {
    const r = this.roles.find(item => item.code === roleCode);
    if (r) {
      this.onSelectPopupRole.emit(r);
    }
  }

  grantAllActionsInPopup(curRole: AgentRoleConfig): void {
    if (!this.selectedPopupModule) return;
    const acts = this.getModuleActions(this.selectedPopupModule.code);
    acts.forEach(act => {
      if (!this.isActionAllowedForRole(curRole.code, act.code)) {
        this.onToggleActionForRole.emit({ roleCode: curRole.code, actionCode: act.code });
      }
    });
  }

  clearAllActionsInPopup(curRole: AgentRoleConfig): void {
    if (!this.selectedPopupModule) return;
    const acts = this.getModuleActions(this.selectedPopupModule.code);
    acts.forEach(act => {
      if (this.isActionAllowedForRole(curRole.code, act.code)) {
        this.onToggleActionForRole.emit({ roleCode: curRole.code, actionCode: act.code });
      }
    });
  }

  generatePassword(): void {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*';
    let pwd = '';
    for (let i = 0; i < 10; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    this.staffForm.password = pwd;
    this.showPassword.set(true);
  }
}
