# SmartStay Enterprise — Unified Frontend (Angular)

**Phiên bản:** 4.0 (31/12/2026)  
**Công nghệ:** Angular Standalone Signals · TypeScript · Calm Luxury UI System (Light & Dark Mode) · SSE Realtime · i18n

Giao diện hợp nhất cho cả 3 phân hệ của nền tảng **SmartStay OTA & PMS Enterprise**:

1. **User Storefront (`/`, `/search`, `/hotels/:id`, `/listings/:id`, `/blog`, `/profile`, `/support`)**
   - Tìm kiếm phòng trống theo ngày thực tế với **Sidebar Bộ lọc cố định (Sticky)**, **Infinite Scroll tự nạp thêm 20 phòng mỗi lượt**, bộ lọc ngân sách & tiện nghi checkbox mở rộng, và **bảo toàn kết quả tìm kiếm** khi xem chi tiết phòng rồi quay lại.
   - Đánh giá từ khách lưu trú tinh gọn, bài cẩm nang du lịch riêng cho từng tỉnh thành, Trung tâm Tài khoản > Thông báo (breadcrumb click trực tiếp).
   - Đặt phòng & thanh toán Online minh bạch VAT (hiển thị *Đã bao gồm VAT* hoặc cộng thêm VAT tùy cấu hình hạng phòng của Host), VIP Loyalty, Ví Voucher, Trợ lý AI SmartStay & CSKH Realtime.

2. **Agent Portal — PMS & Partner Finance (`/agent/**`, `/smart-stay-enterprise/agent/**`)**
   - Vận hành đa cơ sở (Multi-Property) với 14 module PMS/OTA và Ma trận RBAC nội bộ.
   - **Trung tâm Tài chính Đối tác (`host-ledger`) thiết kế dạng Hub-and-Spoke Box Grid**:
     - Ví điện tử Host định danh (`SSW-H...`), lịch sử nhận tiền từ sàn & rút tiền tự do về ngân hàng (không cần chờ sàn duyệt), sao kê biến động `Số dư trước → Sau` & **Biên lai giao dịch điện tử** tối giản chuẩn in ấn.
     - Lịch chi trả Auto-Job 18:00 (100% đơn check-in, 40% sau thuế VAT đơn No-Show/Hủy — miễn hoa hồng).
     - Liên kết ngân hàng chọn trực tiếp từ danh mục ngân hàng & hồ sơ thuế pháp nhân.
     - Gói thuê bao Khách sạn (`Free / Basic / Standard / Pro`) kèm modal cảnh báo giữa màn hình khi chạm hạn mức phòng/nhân sự và nút **Tự động gia hạn hàng tháng**.
     - Lọc khoảng ngày/tháng trực tiếp từ backend (`DateRangeFilterComponent`) trên tất cả bảng giao dịch.

3. **Admin Portal — Platform Governance (`/admin/**`)**
   - Phân quyền động RBAC 7 vai trò Admin (2 cấp `VIEW` / `FULL`).
   - **Dashboard Thống kê (`/admin/analytics`)**: biểu đồ tài khoản đăng ký mới hàng ngày, thống kê lượt truy cập, GMV & hiệu suất toàn sàn.
   - **Trung tâm Tài chính & Quyết toán (`/admin/finance`) — Hub-and-Spoke Box Grid**:
     - Sao kê Ngân hàng Sàn (`SSW-PLATFORM-1010`), Biên lai giao dịch điện tử đen trắng chuẩn kế toán, Quyết toán & Phê duyệt 2 cấp, Tạo phiếu quyết toán hàng loạt qua Multi-Host Checkbox Picker Modal, Ăn chia No-Show / Hủy phòng (sau VAT, 0% hoa hồng), Công nợ tiền mặt Host, Ví điện tử Host & Trang lịch sử chuyển tiền từng Host, Ma trận Nguồn thu / Chi phí / Thuế ON-OFF, Gói thuê bao Khách sạn, Kế toán kép & Đối soát 3 chiều.
     - Bộ lọc khoảng ngày/tháng server-side cho toàn bộ 10 bảng tài chính & Quản lý đơn đặt phòng (order DESC).
   - **Job Service & Điều tiết Tài nguyên Cụm (`/admin/jobs`) — Hub-and-Spoke Box Grid**: 5 phân hệ chuyên biệt (*Microservices & RAM Cụm*, *Luồng Auto-Job Định kỳ*, *Biểu đồ Realtime & Safe-Mode*, *Lịch sử Thực thi*, *Nhật ký Audit*) với cơ chế phát hiện offline backoff 30s.
   - **Trung tâm Cấu hình Hệ thống Sàn & Phí Nền tảng (`/admin/settings`) — Hub-and-Spoke Box Grid**: gom tập trung toàn bộ 9 nhóm cấu hình sàn (Chi trả Host/No-Show/Duyệt 2 cấp, Cổng thanh toán, Hoàn hủy/CSKH, Lịch sử phiên bản DB, Ma trận Phí & Thuế, Hoa hồng & Thuế Pháp nhân, Gói Thuê bao, AI Bot/LLM Engine, Job Service & RAM Cụm).

---

## Sơ đồ Kiến trúc Giao diện & Luồng Hoạt động Các Phân hệ

```mermaid
flowchart TB
    classDef user fill:#eef2ff,stroke:#4f46e5,color:#1e1b4b,stroke-width:1.5px
    classDef host fill:#ecfdf5,stroke:#059669,color:#064e3b,stroke-width:1.5px
    classDef admin fill:#fffbeb,stroke:#d97706,color:#78350f,stroke-width:1.5px
    classDef gw fill:#0f172a,stroke:#0f172a,color:#ffffff,stroke-width:1.5px

    subgraph P_USER["1. User Storefront & User Hub (Khách hàng)"]
        U1["Trang chủ (SmartTrend · SmartRank · CMS 5 vị trí)"]:::user
        U2["Tìm kiếm (/search): Sticky Filter · Infinite Scroll 20 · Giữ state"]:::user
        U3["Đặt phòng Online + VAT tự động · VIP · Ví Voucher · CSKH SSE · Ask AI"]:::user
        U1 --> U2 --> U3
    end

    subgraph P_AGENT["2. Agent Portal (Chủ cơ sở & Nhân viên)"]
        A1["14 Module PMS: Hạng phòng · Phòng · Lễ tân Online/Offline · Hợp đồng"]:::host
        A2["Partner Finance Hub: Ví SSW-H · Tự rút Ngân hàng tức thì · Biên lai"]:::host
        A3["Gói Thuê bao KS (Free/Basic/Standard/Pro) · Modal hạn mức · Auto-Renew"]:::host
    end

    subgraph P_ADMIN["3. Admin Portal (7 Vai trò RBAC: VIEW / FULL)"]
        AD1["Analytics Đăng ký/Truy cập · Tài khoản/Host · Đơn đặt phòng lọc ngày"]:::admin
        AD2["Finance Hub: Sao kê Sàn 1010 · Duyệt 2 cấp · No-Show sau VAT 0% HH · Phí/Thuế"]:::admin
        AD3["Settings Hub (9 Box tập trung) · Jobs Hub (5 Box + Safe-Mode RAM)"]:::admin
    end

    GW["API Gateway (:8080) — JWT · RBAC Cache · SSE Realtime"]:::gw

    P_USER --> GW
    P_AGENT --> GW
    P_ADMIN --> GW
```

---

## Khởi chạy & Build

```bash
# Cài đặt thư viện
npm install

# Chạy máy chủ phát triển tại http://localhost:4200
npm start

# Build production
npm run build
```
