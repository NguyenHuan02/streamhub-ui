import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ToastService } from '../../../core/services/toast.service';
import { AuthService } from '../../../core/services/auth.service';
import { AgentRoleConfig, ModulePermissionConfig, ModuleApiAction } from '../../../shared/models/dashboard.models';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AgentRbacService {
  private readonly http = inject(HttpClient);
  private readonly toastService = inject(ToastService);
  private readonly authService = inject(AuthService);

  readonly allAgentModules: ModulePermissionConfig[] = [
    { code: 'HOST_DASHBOARD_ANALYTICS', name: 'Dashboard & Thống Kê Doanh Thu', icon: 'fa-chart-pie', category: 'BÁO CÁO & KHÁCH HÀNG', description: 'Xem tổng quan doanh thu, tỷ lệ lấp đầy phòng, biểu đồ tài chính cơ sở' },
        { code: 'HOST_ROOM_TYPES', name: 'Quản Lý Hạng Phòng', icon: 'fa-layer-group', category: 'VẬN HÀNH', description: 'Quản lý, tạo mới, sửa giá gốc và cập nhật hình ảnh hạng phòng' },
    { code: 'HOST_ROOMS', name: 'Sơ Đồ Phòng & Quản Lý Kho Phòng', icon: 'fa-th-large', category: 'VẬN HÀNH', description: 'Xem sơ đồ phòng, trạng thái trống/ở/dọn dẹp, thêm/sửa/xóa phòng nội bộ' },
    { code: 'HOST_STAFF_MANAGEMENT', name: 'Quản Lý Nhân Viên & Phân Quyền', icon: 'fa-user-gear', category: 'HỆ THỐNG', description: 'Tạo tài khoản nhân viên, cấu hình phân quyền vai trò & module cho cơ sở' },
    { code: 'HOST_MARKETPLACE', name: 'Quản Lý Phòng Trên Sàn SmartStay', icon: 'fa-globe', category: 'KINH DOANH', description: 'Đăng loại phòng lên sàn, quản lý bộ sưu tập ảnh, video, tiện ích công khai' },
    { code: 'HOST_SERVICES', name: 'Dịch Vụ Minibar & Gọi Món (F&B)', icon: 'fa-concierge-bell', category: 'VẬN HÀNH', description: 'Menu dịch vụ ăn uống, giặt ủi, gọi món vào phòng, xuất bill dịch vụ' },
    { code: 'HOST_LEASES', name: 'Hợp Đồng Thuê & Tiền Cọc Dài Hạn', icon: 'fa-file-contract', category: 'VẬN HÀNH', description: 'Quản lý hợp đồng thuê dài hạn, biên bản bàn giao, theo dõi tiền cọc' },
    { code: 'HOST_HOUSEKEEPING', name: 'Buồng Phòng & Sửa Chữa Bảo Trì', icon: 'fa-broom', category: 'VẬN HÀNH', description: 'Phân công dọn phòng, báo hỏng thiết bị, tiến độ bảo trì phòng' },
    { code: 'HOST_LEDGER', name: 'Sổ Quỹ Thu - Chi & Lãi Lỗ', icon: 'fa-wallet', category: 'TÀI CHÍNH', description: 'Ghi chép phiếu thu tiền phòng, phiếu chi điện nước, báo cáo lãi ròng' },
    { code: 'HOST_CUSTOMERS', name: 'Khách CRM & Tạm Trú Tạm Vắng', icon: 'fa-user-shield', category: 'BÁO CÁO & KHÁCH HÀNG', description: 'Hồ sơ khách hàng, khai báo tạm trú tạm vắng, lịch sử lưu trú' },
    { code: 'HOST_PRICING', name: 'Cài Đặt Giá Phòng & Voucher', icon: 'fa-tags', category: 'KINH DOANH', description: 'Bảng giá theo giờ/ngày/tháng, phụ thu cuối tuần, mã khuyến mãi' },
    { code: 'HOST_BOOKINGS', name: 'Đơn Đặt Phòng & Hóa Đơn Online', icon: 'fa-receipt', category: 'VẬN HÀNH', description: 'Tiếp nhận đơn đặt phòng, thực hiện Check-in / Check-out, xuất hóa đơn thanh toán Online' },
    { code: 'HOST_REVIEWS', name: 'Đánh Giá & Phản Hồi Khách Hàng', icon: 'fa-star-half-stroke', category: 'BÁO CÁO & KHÁCH HÀNG', description: 'Xem đánh giá sao từ khách lưu trú và phản hồi công khai đại diện cơ sở' },
    { code: 'HOST_AUTOMATION', name: 'Auto-Job & Lịch Sử Quét Tự Động', icon: 'fa-robot', category: 'HỆ THỐNG', description: 'Theo dõi tác vụ tự động check-out quá giờ, đồng bộ trạng thái phòng và lịch sử chạy job' },
    { code: 'HOST_BLOG', name: 'Bài Báo PR & Tin Tức Quảng Bá', icon: 'fa-newspaper', category: 'KINH DOANH', description: 'Soạn thảo bài báo động có ảnh, thanh toán phí Online và gửi Admin duyệt xuất bản trên sàn' }
  ];

  // Action-level API Registry
  readonly moduleApiActionRegistry: Record<string, ModuleApiAction[]> = {
    'HOST_ROOM_TYPES': [
      { code: 'ROOM_TYPE_VIEW', name: 'Xem Danh Sách Hạng Phòng', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/room-types', description: 'Xem danh sách và bộ sưu tập ảnh hạng phòng', icon: 'fa-layer-group' },
      { code: 'ROOM_TYPE_CREATE', name: 'Nút: Tạo Hạng Phòng Mới', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/room-types', description: 'Tạo hạng phòng mới kèm thiết lập diện tích, tiện ích', icon: 'fa-plus' },
      { code: 'ROOM_TYPE_EDIT', name: 'Nút: Sửa Giá Gốc & Hình Ảnh Hạng Phòng', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/room-types/{id}', description: 'Cập nhật giá bán gốc, ảnh cover và gallery', icon: 'fa-pen-to-square' },
      { code: 'ROOM_TYPE_DELETE', name: 'Nút: Xóa Hạng Phòng', httpMethod: 'DELETE', endpoint: '/api/v1/stay-manager/room-types/{id}', description: 'Xóa hoàn toàn hạng phòng (Lưu ý: chỉ xóa được khi chưa có phòng con)', icon: 'fa-trash-can' }
    ],
    'HOST_SERVICES': [
      { code: 'SERVICE_VIEW', name: 'Xem Menu & Lịch Sử Gọi Món', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/services', description: 'Xem danh sách các món minibar và lịch sử gọi món', icon: 'fa-eye' },
      { code: 'SERVICE_ORDER_CREATE', name: 'Nút: Gọi Món & Phục Vụ Tại Phòng', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/service-orders', description: 'Tạo đơn gọi đồ uống, thức ăn và tính vào bill phòng', icon: 'fa-cart-plus' },
      { code: 'SERVICE_ITEM_CREATE', name: 'Nút: Thêm Món Mới Vào Menu', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/services', description: 'Tạo sản phẩm, đồ uống mới cho cơ sở', icon: 'fa-plus-circle' },
      { code: 'SERVICE_ITEM_EDIT', name: 'Nút: Chỉnh Sửa Món / Đổi Giá', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/services/{id}', description: 'Cập nhật giá bán, icon và đơn vị tính của món', icon: 'fa-edit' },
      { code: 'SERVICE_ITEM_DELETE', name: 'Nút: Xóa Món Khỏi Menu Minibar', httpMethod: 'DELETE', endpoint: '/api/v1/stay-manager/services/{id}', description: 'Xóa vĩnh viễn món ăn/đồ uống khỏi cơ sở dữ liệu', icon: 'fa-trash-alt' }
    ],
    'HOST_ROOMS': [
      { code: 'ROOM_VIEW', name: 'Xem Sơ Đồ & Danh Sách Phòng', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/rooms', description: 'Xem lưới sơ đồ phòng và tình trạng buồng phòng', icon: 'fa-th-large' },
      { code: 'ROOM_CREATE', name: 'Nút: Thêm Phòng Mới Vào Cơ Sở', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/rooms', description: 'Tạo mã phòng, cấu hình số tầng, loại phòng và tiện nghi', icon: 'fa-plus' },
      { code: 'ROOM_EDIT', name: 'Nút: Sửa Thông Tin & Đổi Giá Phòng', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/rooms/{id}', description: 'Thay đổi giá theo ngày/giờ và mô tả buồng phòng', icon: 'fa-pen-to-square' },
      { code: 'ROOM_STATUS_CHANGE', name: 'Nút: Cập Nhật Trạng Thái Buồng Phòng', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/rooms/{id}/status', description: 'Chuyển đổi trạng thái: Trống, Đang ở, Đang dọn dẹp, Bảo trì', icon: 'fa-arrows-rotate' },
      { code: 'ROOM_DELETE', name: 'Nút: Xóa Phòng Khỏi Hệ Thống', httpMethod: 'DELETE', endpoint: '/api/v1/stay-manager/rooms/{id}', description: 'Xóa hoàn toàn mã phòng và lịch sử ra khỏi cơ sở', icon: 'fa-trash-can' },
      { code: 'ROOM_IMPORT_EXCEL', name: 'Nút: Nhập Phòng Bằng Excel (Batch Job)', httpMethod: 'POST', endpoint: '/api/v1/jobs/import/rooms', description: 'Nhập hàng loạt hàng trăm phòng bằng tệp Excel đa luồng', icon: 'fa-file-excel' },
      { code: 'AMENITY_MANAGE', name: 'Nút: Quản Lý Tiện Ích Riêng Cơ Sở', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/amenities', description: 'Tạo và quản lý danh mục tiện ích riêng', icon: 'fa-sparkles' },
      { code: 'ROOM_MARKETPLACE_POST', name: 'Nút: Đăng Loại Phòng Lên Sàn', httpMethod: 'POST', endpoint: '/api/v1/marketplace-listings', description: 'Đăng bài lên sàn SmartStay với ảnh và video', icon: 'fa-bullhorn' }
    ],
    'HOST_MARKETPLACE': [
      { code: 'MARKETPLACE_VIEW', name: 'Xem Danh Sách Phòng Trên Sàn', httpMethod: 'GET', endpoint: '/api/v1/marketplace-listings', description: 'Xem các bài đăng phòng công khai trên sàn OTA', icon: 'fa-globe' },
      { code: 'ROOM_MARKETPLACE_POST', name: 'Nút: Đăng Loại Phòng Mới Lên Sàn', httpMethod: 'POST', endpoint: '/api/v1/marketplace-listings', description: 'Tạo bài đăng bán phòng mới kèm ảnh & video', icon: 'fa-bullhorn' },
      { code: 'MARKETPLACE_EDIT', name: 'Nút: Cập Nhật Tin Đăng / Giá Sàn', httpMethod: 'PUT', endpoint: '/api/v1/marketplace-listings/{id}', description: 'Chỉnh sửa ảnh, video, tiện ích và giá niêm yết trên sàn', icon: 'fa-pen-to-square' },
      { code: 'MARKETPLACE_DELETE', name: 'Nút: Gỡ Phòng Khỏi Sàn', httpMethod: 'DELETE', endpoint: '/api/v1/marketplace-listings/{id}', description: 'Gỡ tin phòng khỏi sàn SmartStay OTA', icon: 'fa-trash' }
    ],
    'HOST_BOOKINGS': [
      { code: 'BOOKING_VIEW', name: 'Xem Danh Sách Đơn Đặt Phòng', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/bookings', description: 'Theo dõi lịch khách đến/đi, tiền cọc và trạng thái đơn', icon: 'fa-calendar-check' },
      { code: 'BOOKING_CREATE', name: 'Nút: Tạo Đơn Đặt Phòng Mới', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/bookings', description: 'Tạo đơn đặt phòng & bàn giao nhận phòng', icon: 'fa-calendar-plus' },
      { code: 'BOOKING_EDIT', name: 'Nút: Cập Nhật Thông Tin Đơn & Chi Tiết', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/bookings/{id}', description: 'Chỉnh sửa thông tin đơn đặt phòng và ghi chú lưu trú', icon: 'fa-pen-to-square' },
      { code: 'BOOKING_CHECKIN', name: 'Nút: Thực Hiện Check-in Nhận Phòng', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/bookings/{id}/checkin', description: 'Giao khóa phòng, xác nhận nhận phòng', icon: 'fa-key' },
      { code: 'BOOKING_CHECKOUT', name: 'Nút: Check-out & Xuất Hóa Đơn Online', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/invoices', description: 'Tổng hợp tiền phòng + minibar, thanh toán Online và in hóa đơn', icon: 'fa-receipt' },
      { code: 'BOOKING_CANCEL', name: 'Nút: Hủy Đơn Đặt & Hoàn Tiền', httpMethod: 'DELETE', endpoint: '/api/v1/stay-manager/bookings/{id}', description: 'Hủy đơn đặt phòng', icon: 'fa-ban' }
    ],
    'HOST_CUSTOMERS': [
      { code: 'CUSTOMER_VIEW', name: 'Xem Danh Bạ & Hồ Sơ Khách Hàng', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/customers', description: 'Tra cứu thông tin cá nhân, lịch sử lưu trú', icon: 'fa-users' },
      { code: 'CUSTOMER_CREATE', name: 'Nút: Thêm Hồ Sơ Khách Mới', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/customers', description: 'Lưu thông tin CCCD/Hộ chiếu khách hàng mới', icon: 'fa-user-plus' },
      { code: 'CUSTOMER_EDIT', name: 'Nút: Sửa Thông Tin Khách Hàng', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/customers/{id}', description: 'Cập nhật số điện thoại, ngày sinh', icon: 'fa-user-pen' },
      { code: 'CUSTOMER_POLICE', name: 'Nút: Khai Báo Tạm Trú Công An', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/customers/{id}/toggle-police', description: 'Gửi dữ liệu tạm trú lên cơ quan công an', icon: 'fa-shield-halved' },
      { code: 'CUSTOMER_DELETE', name: 'Nút: Xóa Hồ Sơ Khách Hàng', httpMethod: 'DELETE', endpoint: '/api/v1/stay-manager/customers/{id}', description: 'Xóa hồ sơ khách hàng khỏi danh bạ CRM', icon: 'fa-user-xmark' }
    ],
    'HOST_LEDGER': [
      { code: 'FINANCE_VIEW', name: 'Xem Sổ Quỹ Thu - Chi & Công Nợ Sàn', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/transactions', description: 'Theo dõi dòng tiền thanh toán Online hàng ngày & số dư ví Host', icon: 'fa-wallet' },
      { code: 'FINANCE_RECEIPT_CREATE', name: 'Nút: Lập Phiếu Thu Trực Tuyến (VNPAY/MoMo/VietQR)', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/transactions', description: 'Ghi nhận khoản thu trực tuyến vào sổ quỹ cơ sở (100% Online)', icon: 'fa-money-bill-transfer' },
      { code: 'FINANCE_PAYMENT_CREATE', name: 'Nút: Lập Phiếu Chi Vận Hành (Chuyển Khoản)', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/transactions', description: 'Ghi nhận chi phí điện, nước, bảo trì, lương nhân viên', icon: 'fa-money-bill-wave' },
      { code: 'FINANCE_PAYOUT_REQUEST', name: 'Nút: Yêu Cầu Rút Payout & Quyết Toán Hoa Hồng', httpMethod: 'POST', endpoint: '/api/v1/finance/settlements', description: 'Cấu hình tài khoản ngân hàng, tạo lệnh rút Payout & thanh toán hoa hồng sàn', icon: 'fa-building-columns' },
      { code: 'FINANCE_DELETE', name: 'Nút: Ẩn / Hủy Giao Dịch Sổ Quỹ (Soft Delete)', httpMethod: 'DELETE', endpoint: '/api/v1/stay-manager/transactions/{id}', description: 'Vô hiệu phiếu thu chi nhập sai (valid_flag = 2)', icon: 'fa-trash' }
    ],
    'HOST_HOUSEKEEPING': [
      { code: 'HOUSEKEEPING_VIEW', name: 'Xem Danh Sách Dọn Phòng & Bảo Trì', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/maintenance', description: 'Xem danh sách phòng bẩn cần dọn và phiếu báo hỏng thiết bị', icon: 'fa-broom' },
      { code: 'HOUSEKEEPING_DONE', name: 'Nút: Xác Nhận Dọn Phòng Sạch Sẽ', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/housekeeping/complete', description: 'Chuyển phòng từ Bẩn sang Sẵn Sàng và lưu vào lịch sử dọn dẹp', icon: 'fa-circle-check' },
      { code: 'HOUSEKEEPING_HISTORY_VIEW', name: 'Xem Lịch Sử Dọn Dẹp & Sửa Chữa (Lọc Ngày/NV)', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/housekeeping/history', description: 'Tra cứu popup lịch sử các phiếu đã hoàn tất theo ngày và nhân viên xử lý', icon: 'fa-clock-rotate-left' },
      { code: 'HOUSEKEEPING_RECLEAN', name: 'Nút: Yêu Cầu Dọn Lại Từ Lịch Sử', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/housekeeping/reclean', description: 'Mở lại lệnh dọn phòng cho phòng đã hoàn tất trước đó', icon: 'fa-rotate-right' },
      { code: 'MAINTENANCE_CREATE', name: 'Nút: Báo Hỏng Thiết Bị (Ticket)', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/maintenance', description: 'Tạo yêu cầu sửa chữa điều hòa, tivi, khóa cửa...', icon: 'fa-triangle-exclamation' },
      { code: 'MAINTENANCE_RESOLVE', name: 'Nút: Hoàn Tất Sửa Chữa Thiết Bị', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/maintenance/{id}', description: 'Đóng ticket bảo trì và lưu lịch sử bảo trì', icon: 'fa-wrench' }
    ],
    'HOST_LEASES': [
      { code: 'LEASE_VIEW', name: 'Xem Hợp Đồng Thuê Dài Hạn & In PDF', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/leases', description: 'Xem danh sách hợp đồng thuê, điều khoản và bản in có chữ ký điện tử', icon: 'fa-file-lines' },
      { code: 'LEASE_CREATE', name: 'Nút: Tạo Hợp Đồng Thuê Dài Hạn (Wizard 3 Bước)', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/leases', description: 'Lập hợp đồng thuê mới qua bước nhập thông tin & xác nhận điều khoản', icon: 'fa-file-circle-plus' },
      { code: 'LEASE_SIGN_ELECTRONIC', name: 'Nút: Ký Chữ Ký Điện Tử (Canvas Signature)', httpMethod: 'POST', endpoint: '/api/v1/stay-manager/leases/sign', description: 'Thực hiện ký số Chủ cơ sở & Khách thuê ngay trên hợp đồng điện tử', icon: 'fa-signature' },
      { code: 'LEASE_DELETE', name: 'Nút: Hủy / Lưu Trữ Hợp Đồng Thuê (Soft Delete)', httpMethod: 'DELETE', endpoint: '/api/v1/stay-manager/leases/{id}', description: 'Ẩn/hủy hợp đồng thuê (valid_flag = 2)', icon: 'fa-file-circle-xmark' }
    ],
    'HOST_PRICING': [
      { code: 'PRICING_VIEW', name: 'Xem Bảng Giá & Mã Khuyến Mãi', httpMethod: 'GET', endpoint: '/api/v1/promotions', description: 'Xem danh sách voucher', icon: 'fa-tags' },
      { code: 'PRICING_VOUCHER_CREATE', name: 'Nút: Tạo Mã Giảm Giá / Voucher Mới', httpMethod: 'POST', endpoint: '/api/v1/promotions', description: 'Tạo mã voucher kèm xem trước vé ưu đãi', icon: 'fa-ticket' },
      { code: 'PRICING_RULE_UPDATE', name: 'Nút: Cài Đặt Bảng Giá & Phụ Thu', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/pricing-rules', description: 'Cập nhật giá theo giờ/ngày', icon: 'fa-sliders' },
      { code: 'PRICING_VOUCHER_DELETE', name: 'Nút: Vô Hiệu Hóa Voucher (Soft Delete)', httpMethod: 'DELETE', endpoint: '/api/v1/promotions/{id}', description: 'Ẩn voucher giảm giá (valid_flag = 2)', icon: 'fa-trash' }
    ],
    'HOST_STAFF_MANAGEMENT': [
      { code: 'STAFF_VIEW', name: 'Xem Danh Bạ Nhân Sự & Vai Trò', httpMethod: 'GET', endpoint: '/api/v1/agent-staff', description: 'Xem danh sách nhân sự, mã User ID 10 số và ma trận phân quyền', icon: 'fa-users-gear' },
      { code: 'STAFF_CREATE', name: 'Nút: Tạo Tài Khoản Nhân Viên Mới', httpMethod: 'POST', endpoint: '/api/v1/agent-staff', description: 'Cấp tài khoản đăng nhập cho nhân viên chi nhánh', icon: 'fa-user-plus' },
      { code: 'STAFF_EDIT', name: 'Nút: Chỉnh Sửa Hồ Sơ & Đổi Vai Trò Nhân Viên', httpMethod: 'PUT', endpoint: '/api/v1/agent-staff/{id}', description: 'Sửa thông tin nhân viên, gán chi nhánh và vai trò vận hành', icon: 'fa-user-pen' },
      { code: 'STAFF_LOCK', name: 'Nút: Khóa / Mở Khóa Tài Khoản Nhân Viên', httpMethod: 'PUT', endpoint: '/api/v1/users/{id}/deactivate', description: 'Khóa tạm thời (valid_flag = 3) hoặc mở khóa tài khoản nhân viên', icon: 'fa-user-lock' },
      { code: 'STAFF_DELETE', name: 'Nút: Xóa Mềm Tài Khoản Nhân Viên', httpMethod: 'DELETE', endpoint: '/api/v1/users/{id}', description: 'Xóa vĩnh viễn quyền truy cập nhân viên (valid_flag = 2)', icon: 'fa-user-slash' }
    ],
    'HOST_DASHBOARD_ANALYTICS': [
      { code: 'ANALYTICS_VIEW', name: 'Xem Báo Cáo Doanh Thu & KPI Cơ Sở', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/analytics', description: 'Xem biểu đồ doanh thu, công suất phòng và hiệu suất lưu trú', icon: 'fa-chart-line' },
      { code: 'ANALYTICS_EXPORT', name: 'Nút: Xuất File Báo Cáo Doanh Thu', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/analytics/export', description: 'Tải file Excel/CSV thống kê', icon: 'fa-file-excel' }
    ],
    'HOST_REVIEWS': [
      { code: 'REVIEW_VIEW', name: 'Xem Đánh Giá & Xếp Hạng Sao Khách Hàng', httpMethod: 'GET', endpoint: '/api/v1/stay-manager/reviews', description: 'Theo dõi toàn bộ đánh giá, nhận xét của khách về cơ sở lưu trú', icon: 'fa-star' },
      { code: 'REVIEW_REPLY', name: 'Nút: Phản Hồi Đánh Giá Khách Hàng', httpMethod: 'PUT', endpoint: '/api/v1/stay-manager/reviews/{id}/reply', description: 'Trả lời công khai các bình luận đánh giá trên trang sàn', icon: 'fa-reply' }
    ],
    'HOST_AUTOMATION': [
      { code: 'AUTO_JOB_VIEW', name: 'Xem Luồng Auto-Job & Lịch Sử Chạy Ngầm', httpMethod: 'GET', endpoint: '/api/v1/jobs/scheduled', description: 'Xem lịch quét tự động check-out quá giờ và trạng thái phòng', icon: 'fa-robot' },
      { code: 'AUTO_JOB_RUN', name: 'Nút: Kích Hoạt Quét Ngay Auto-Job', httpMethod: 'POST', endpoint: '/api/v1/jobs/scheduled/{id}/run-now', description: 'Chạy quét đồng bộ ngay lập tức cho cơ sở hiện tại', icon: 'fa-play' }
    ],
    'HOST_BLOG': [
      { code: 'HOST_BLOG_VIEW', name: 'Xem danh sách bài báo PR của cơ sở', httpMethod: 'GET', endpoint: '/api/v1/blog/agent/posts/my', description: 'Xem trạng thái kiểm duyệt & lượt đọc bài báo của cơ sở', icon: 'fa-newspaper' },
      { code: 'HOST_BLOG_CREATE', name: 'Soạn thảo & Chỉnh sửa bài báo động', httpMethod: 'POST', endpoint: '/api/v1/blog/agent/posts', description: 'Tạo bài báo mới, upload ảnh, tùy biến font/cỡ chữ & vị trí ảnh', icon: 'fa-pen-nib' },
      { code: 'HOST_BLOG_PAY', name: 'Thanh toán phí Online & Gửi Admin duyệt', httpMethod: 'POST', endpoint: '/api/v1/blog/agent/posts/{id}/submit-review', description: 'Quét VietQR trả phí đăng bài và gửi kiểm duyệt lên sàn', icon: 'fa-qrcode' },
      { code: 'HOST_BLOG_DELETE', name: 'Xóa mềm bài báo chưa xuất bản', httpMethod: 'DELETE', endpoint: '/api/v1/blog/agent/posts/{id}', description: 'Gỡ bỏ bản nháp hoặc bài bị từ chối', icon: 'fa-trash' }
    ]
  };

  // Inspector State
  isModuleApiInspectorOpen = signal(false);
  activeInspectorModuleCode = signal<string>('HOST_ROOMS');
  expandedModuleInMatrix = signal<string | null>(null);

  agentRoleConfigs = signal<AgentRoleConfig[]>(this.getInitialRoleConfigs());
  selectedEditingRoleCode = signal<string>('BOOKING_STAFF');

  getCurrentMainAgentUsername(): string {
    const user = this.authService.currentUserSignal();
    return user?.username || 'admin';
  }

  private getStorageKey(): string {
    const agentUname = this.getCurrentMainAgentUsername();
    return `smartstay_agent_role_configs_${agentUname}`;
  }

  getInitialRoleConfigs(): AgentRoleConfig[] {
    try {
      const saved = localStorage.getItem(this.getStorageKey()) || localStorage.getItem('smartstay_agent_role_configs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load RBAC configs from storage', e);
    }
    return this.getDefaultRoleConfigs();
  }

  private autoSaveRoleConfigs(): void {
    const list = this.agentRoleConfigs();
    const agentUname = this.getCurrentMainAgentUsername();
    try {
      localStorage.setItem(this.getStorageKey(), JSON.stringify(list));
      localStorage.setItem('smartstay_agent_role_configs', JSON.stringify(list));
    } catch (e) {
      console.warn('Failed to save to localStorage', e);
    }

    if (list.length === 0 || !agentUname) return;
    list.forEach(role => {
      const payload = {
        agentUsername: agentUname,
        roleCode: role.code,
        roleName: role.name,
        description: role.description,
        color: role.color,
        icon: role.icon,
        dataScope: role.dataScope || 'ASSIGNED_PROPERTY',
        allowedModules: role.allowedModules,
        allowedActions: (role.allowedActions !== undefined && role.allowedActions !== null) ? role.allowedActions : [],
        isCustom: role.isCustom || false
      };
      this.http.post(`${environment.apiUrl}/agent-rbac?agentUsername=${agentUname}`, payload).subscribe({
        next: () => {},
        error: () => {}
      });
    });
  }

  loadRbacFromDb(): void {
    const uname = this.getCurrentMainAgentUsername();
    if (!uname) return;

    // Load from storage first to prevent flicker
    const local = this.getInitialRoleConfigs();
    if (local && local.length > 0) {
      this.agentRoleConfigs.set(local);
    }

    this.http.get<any[]>(`${environment.apiUrl}/agent-rbac?agentUsername=${uname}`).subscribe({
      next: (res) => {
        if (res && res.length > 0) {
          const mapped = res.map(r => ({
            code: r.roleCode,
            name: r.roleName,
            description: r.description,
            color: r.color || '#38bdf8',
            icon: r.icon || 'fa-user-tag',
            dataScope: (r.dataScope as any) || 'ASSIGNED_PROPERTY',
            isCustom: r.isCustom,
            allowedModules: Array.isArray(r.allowedModules) ? r.allowedModules : (r.allowedModules ? r.allowedModules.split(',').filter((m: string) => m) : ['HOST_ROOMS']),
            allowedActions: Array.isArray(r.allowedActions) ? r.allowedActions : (r.allowedActions ? r.allowedActions.split(',').filter((a: string) => a) : [])
          }));
          this.agentRoleConfigs.set(mapped);
          try {
            localStorage.setItem(this.getStorageKey(), JSON.stringify(mapped));
            localStorage.setItem('smartstay_agent_role_configs', JSON.stringify(mapped));
          } catch (e) {}
        }
      },
      error: () => {}
    });
  }

  getDefaultRoleConfigs(): AgentRoleConfig[] {
    const allActions = this.getAllActionCodes();
    return [
      {
        code: 'AGENT_ADMIN',
        name: 'Agent Admin',
        description: 'Toàn quyền tối cao quản lý tất cả các module trong cơ sở và toàn chuỗi chi nhánh',
        color: '#fbbf24',
        icon: 'fa-crown',
        dataScope: 'ALL_PROPERTIES',
        allowedModules: [
          'HOST_DASHBOARD_ANALYTICS', 'HOST_ROOM_TYPES', 'HOST_ROOMS', 'HOST_STAFF_MANAGEMENT', 'HOST_MARKETPLACE',
          'HOST_SERVICES', 'HOST_LEASES', 'HOST_HOUSEKEEPING', 'HOST_LEDGER',
          'HOST_CUSTOMERS', 'HOST_PRICING', 'HOST_BOOKINGS', 'HOST_REVIEWS', 'HOST_AUTOMATION', 'HOST_BLOG'
        ],
        allowedActions: [...allActions]
      },
      {
        code: 'BOOKING_STAFF',
        name: 'Nhân Viên Lễ Tân',
        description: 'Trực tiếp tiếp đón khách, check-in/out, quản lý buồng phòng, lịch sử dọn dẹp, dịch vụ F&B và khai báo tạm trú',
        color: '#60a5fa',
        icon: 'fa-bell-concierge',
        dataScope: 'ASSIGNED_PROPERTY',
        allowedModules: ['HOST_ROOMS', 'HOST_BOOKINGS', 'HOST_SERVICES', 'HOST_HOUSEKEEPING', 'HOST_CUSTOMERS', 'HOST_REVIEWS'],
        allowedActions: [
          'ROOM_VIEW', 'ROOM_STATUS_CHANGE',
          'BOOKING_VIEW', 'BOOKING_CREATE', 'BOOKING_EDIT', 'BOOKING_CHECKIN', 'BOOKING_CHECKOUT',
          'SERVICE_VIEW', 'SERVICE_ORDER_CREATE',
          'HOUSEKEEPING_VIEW', 'HOUSEKEEPING_DONE', 'HOUSEKEEPING_HISTORY_VIEW', 'HOUSEKEEPING_RECLEAN',
          'CUSTOMER_VIEW', 'CUSTOMER_CREATE', 'CUSTOMER_POLICE',
          'REVIEW_VIEW'
        ]
      },
      {
        code: 'ROOM_STAFF',
        name: 'Nhân Viên Buồng Phòng',
        description: 'Theo dõi tình trạng buồng phòng, cập nhật phòng sạch/bẩn, tra cứu lịch sử dọn dẹp và báo cáo bảo trì thiết bị',
        color: '#38bdf8',
        icon: 'fa-broom',
        dataScope: 'ASSIGNED_PROPERTY',
        allowedModules: ['HOST_ROOMS', 'HOST_HOUSEKEEPING'],
        allowedActions: ['ROOM_VIEW', 'ROOM_STATUS_CHANGE', 'HOUSEKEEPING_VIEW', 'HOUSEKEEPING_DONE', 'HOUSEKEEPING_HISTORY_VIEW', 'MAINTENANCE_CREATE']
      },
      {
        code: 'PROPERTY_MANAGER',
        name: 'Quản Lý Chi Nhánh',
        description: 'Vận hành toàn bộ cơ sở phòng ốc, ký hợp đồng điện tử, buồng phòng, đánh giá khách, auto-job và bảng giá',
        color: '#4ade80',
        icon: 'fa-building-user',
        dataScope: 'ASSIGNED_PROPERTY',
        allowedModules: ['HOST_ROOM_TYPES', 'HOST_ROOMS', 'HOST_HOUSEKEEPING', 'HOST_LEASES', 'HOST_SERVICES', 'HOST_CUSTOMERS', 'HOST_PRICING', 'HOST_BOOKINGS', 'HOST_LEDGER', 'HOST_REVIEWS', 'HOST_AUTOMATION', 'HOST_BLOG'],
        allowedActions: [
          'ROOM_TYPE_VIEW', 'ROOM_TYPE_CREATE', 'ROOM_TYPE_EDIT', 'ROOM_TYPE_DELETE',
          'ROOM_VIEW', 'ROOM_CREATE', 'ROOM_EDIT', 'ROOM_STATUS_CHANGE',
          'HOUSEKEEPING_VIEW', 'HOUSEKEEPING_DONE', 'HOUSEKEEPING_HISTORY_VIEW', 'HOUSEKEEPING_RECLEAN', 'MAINTENANCE_CREATE', 'MAINTENANCE_RESOLVE',
          'LEASE_VIEW', 'LEASE_CREATE', 'LEASE_SIGN_ELECTRONIC', 'SERVICE_VIEW', 'SERVICE_ITEM_CREATE', 'SERVICE_ITEM_EDIT',
          'CUSTOMER_VIEW', 'CUSTOMER_CREATE', 'CUSTOMER_EDIT', 'CUSTOMER_POLICE',
          'PRICING_VIEW', 'PRICING_RULE_UPDATE', 'BOOKING_VIEW', 'BOOKING_CREATE', 'BOOKING_EDIT', 'BOOKING_CHECKIN', 'BOOKING_CHECKOUT',
          'FINANCE_VIEW', 'FINANCE_RECEIPT_CREATE', 'FINANCE_PAYOUT_REQUEST',
          'REVIEW_VIEW', 'REVIEW_REPLY', 'AUTO_JOB_VIEW', 'AUTO_JOB_RUN', 'HOST_BLOG_VIEW', 'HOST_BLOG_CREATE', 'HOST_BLOG_PAY', 'HOST_BLOG_DELETE'
        ]
      },
      {
        code: 'CONTENT_STAFF',
        name: 'Nhân Viên Media & Đăng Sàn',
        description: 'Chuyên phụ trách đăng phòng lên sàn SmartStay OTA, chụp ảnh, phản hồi đánh giá khách và mô tả tiện ích',
        color: '#f87171',
        icon: 'fa-camera',
        dataScope: 'ALL_PROPERTIES',
        allowedModules: ['HOST_ROOM_TYPES', 'HOST_MARKETPLACE', 'HOST_ROOMS', 'HOST_CUSTOMERS', 'HOST_REVIEWS'],
        allowedActions: ['ROOM_TYPE_VIEW', 'ROOM_TYPE_EDIT', 'MARKETPLACE_VIEW', 'ROOM_MARKETPLACE_POST', 'MARKETPLACE_EDIT', 'ROOM_VIEW', 'CUSTOMER_VIEW', 'REVIEW_VIEW', 'REVIEW_REPLY']
      },
      {
        code: 'FINANCE_STAFF',
        name: 'Nhân Viên Kế Toán',
        description: 'Kế toán quản lý sổ quỹ thu chi Online, rút Payout, hóa đơn thanh toán và hợp đồng ký điện tử tiền cọc',
        color: '#34d399',
        icon: 'fa-file-invoice-dollar',
        dataScope: 'ALL_PROPERTIES',
        allowedModules: ['HOST_DASHBOARD_ANALYTICS', 'HOST_LEDGER', 'HOST_LEASES', 'HOST_PRICING', 'HOST_BOOKINGS'],
        allowedActions: ['ANALYTICS_VIEW', 'ANALYTICS_EXPORT', 'FINANCE_VIEW', 'FINANCE_RECEIPT_CREATE', 'FINANCE_PAYMENT_CREATE', 'FINANCE_PAYOUT_REQUEST', 'LEASE_VIEW', 'LEASE_SIGN_ELECTRONIC', 'PRICING_VIEW', 'BOOKING_VIEW', 'BOOKING_CHECKOUT']
      },
      {
        code: 'REPORT_STAFF',
        name: 'Nhân Viên Báo Cáo',
        description: 'Xem báo cáo thống kê doanh thu, tỷ lệ lấp đầy buồng phòng và dữ liệu khách hàng',
        color: '#a78bfa',
        icon: 'fa-chart-pie',
        dataScope: 'ALL_PROPERTIES',
        allowedModules: ['HOST_DASHBOARD_ANALYTICS', 'HOST_BOOKINGS', 'HOST_CUSTOMERS', 'HOST_SERVICES'],
        allowedActions: ['ANALYTICS_VIEW', 'ANALYTICS_EXPORT', 'BOOKING_VIEW', 'CUSTOMER_VIEW', 'SERVICE_VIEW']
      }
    ];
  }

  getAllActionCodes(): string[] {
    const actions: string[] = [];
    Object.values(this.moduleApiActionRegistry).forEach(list => {
      list.forEach(a => actions.push(a.code));
    });
    return actions;
  }

  getSelectedRoleConfig(): AgentRoleConfig | undefined {
    return this.agentRoleConfigs().find(r => r.code === this.selectedEditingRoleCode());
  }

  getModuleActions(moduleCode: string): ModuleApiAction[] {
    return this.moduleApiActionRegistry[moduleCode] || [];
  }

  isModuleAllowedForRole(roleCode: string, moduleCode: string): boolean {
    const role = this.agentRoleConfigs().find(r => r.code === roleCode);
    if (!role) return false;
    if (role.code === 'AGENT_ADMIN') return true;
    return role.allowedModules.includes(moduleCode);
  }

  isActionAllowedForRole(roleCode: string, actionCode: string): boolean {
    const role = this.agentRoleConfigs().find(r => r.code === roleCode);
    if (!role) return false;
    if (role.code === 'AGENT_ADMIN') return true;
    
    // BR-05: A user must have module permission before accessing features belonging to that module.
    let targetModuleCode: string | null = null;
    for (const modCode of Object.keys(this.moduleApiActionRegistry)) {
      if (this.moduleApiActionRegistry[modCode].find(a => a.code === actionCode)) {
        targetModuleCode = modCode;
        break;
      }
    }
    
    if (targetModuleCode && !role.allowedModules.includes(targetModuleCode)) {
       return false;
    }
    
    return role.allowedActions ? role.allowedActions.includes(actionCode) : false;
  }

  toggleModuleForRole(roleCode: string, moduleCode: string): void {
    if (roleCode === 'AGENT_ADMIN') {
      this.toastService.warning('Chủ cơ sở luôn có toàn quyền tất cả các module!');
      return;
    }
    this.agentRoleConfigs.update(list => list.map(r => {
      if (r.code !== roleCode) return r;
      const has = r.allowedModules.includes(moduleCode);
      const nextModules = has
        ? r.allowedModules.filter(m => m !== moduleCode)
        : [...r.allowedModules, moduleCode];
      return { ...r, allowedModules: nextModules };
    }));
    this.autoSaveRoleConfigs();
  }

  toggleActionForRole(roleCode: string, actionCode: string): void {
    if (roleCode === 'AGENT_ADMIN') {
      this.toastService.warning('Chủ cơ sở luôn có toàn quyền tất cả các thao tác hành động!');
      return;
    }
    this.agentRoleConfigs.update(list => list.map(r => {
      if (r.code !== roleCode) return r;
      const curActions = r.allowedActions || [];
      const has = curActions.includes(actionCode);
      const nextActions = has
        ? curActions.filter(a => a !== actionCode)
        : [...curActions, actionCode];
      return { ...r, allowedActions: nextActions };
    }));
    this.autoSaveRoleConfigs();
  }

  grantAllModules(roleCode: string): void {
    const allCodes = this.allAgentModules.map(m => m.code);
    const allActions = this.getAllActionCodes();
    this.agentRoleConfigs.update(list => list.map(r => r.code === roleCode ? { ...r, allowedModules: allCodes, allowedActions: allActions } : r));
    this.autoSaveRoleConfigs();
    this.toastService.success(`Đã cấp toàn bộ 11 module & quyền thao tác cho vai trò [${roleCode}]`);
  }

  clearAllModules(roleCode: string): void {
    this.agentRoleConfigs.update(list => list.map(r => r.code === roleCode ? { ...r, allowedModules: ['HOST_ROOMS'], allowedActions: ['ROOM_VIEW'] } : r));
    this.autoSaveRoleConfigs();
    this.toastService.info(`Đã thu hồi quyền module về tối thiểu cho vai trò [${roleCode}]`);
  }

  setRoleDataScope(roleCode: string, scope: 'ALL_PROPERTIES' | 'ASSIGNED_PROPERTY' | 'PERSONAL_RECORDS'): void {
    if (roleCode === 'AGENT_ADMIN') {
      this.toastService.warning('Chủ cơ sở (Agent Admin) bắt buộc có Data Scope toàn chuỗi cơ sở!');
      return;
    }
    this.agentRoleConfigs.update(list => list.map(r => r.code === roleCode ? { ...r, dataScope: scope } : r));
    this.autoSaveRoleConfigs();
    this.toastService.success(`Đã cập nhật Data Scope của vai trò [${roleCode}] thành [${scope}]`);
  }

  deleteCustomRole(roleCode: string): void {
    this.agentRoleConfigs.update(list => list.filter(r => r.code !== roleCode));
    this.selectedEditingRoleCode.set('BOOKING_STAFF');
    this.autoSaveRoleConfigs();
    this.toastService.success(`Đã xóa vai trò [${roleCode}]`);
  }

  resetRolePermissions(): void {
    const defaults = this.getDefaultRoleConfigs();
    this.agentRoleConfigs.set(defaults);
    this.autoSaveRoleConfigs();
    this.toastService.success('Đã khôi phục ma trận phân quyền RBAC & Actions về mặc định!');
  }

  saveAgentRoleConfigs(): void {
    this.autoSaveRoleConfigs();
    this.toastService.success('💾 Đã lưu cấu hình ma trận RBAC & Action Permissions cho toàn cơ sở thành công!');
  }
}
