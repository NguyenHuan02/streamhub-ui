import { Component, Input, signal, computed, ElementRef, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface ModuleBusinessGuide {
  title: string;
  category: string;
  purpose: string;
  businessPoints: string[];
  flowNote: string;
}

export const MODULE_BUSINESS_CATALOG: Record<string, ModuleBusinessGuide> = {
  // =========================================================================
  // AGENT PORTAL — 14 MODULES
  // =========================================================================
  HOST_DASHBOARD_ANALYTICS: {
    title: 'Tổng Quan & Thống Kê Vận Hành',
    category: 'Báo cáo & Hiệu suất',
    purpose: 'Theo dõi toàn cảnh doanh thu, công suất lấp đầy phòng và hiệu quả từng kênh bán của cơ sở theo thời gian thực.',
    businessPoints: [
      'Lọc nhanh số liệu theo mốc Hôm nay, 7 ngày, 30 ngày, Quý này hoặc Toàn thời gian.',
      'So sánh cơ cấu doanh thu tiền phòng vs dịch vụ/minibar và kênh bán OTA vs khách Walk-in.',
      'Xác định phòng sinh lời cao nhất và dịch vụ bán chạy nhất để tối ưu giá & gói Đẩy Top.'
    ],
    flowNote: 'Tự động tổng hợp dữ liệu thực từ Đơn đặt phòng, Hóa đơn, Minibar & Sổ quỹ của cơ sở đang chọn.'
  },
  HOST_ROOMS: {
    title: 'Sơ Đồ & Quản Lý Phòng Vật Lý',
    category: 'Vận hành buồng phòng',
    purpose: 'Quản lý trạng thái từng số phòng cụ thể (P101, P102...) theo thời gian thực và thao tác lễ tân nhanh ngay trên sơ đồ.',
    businessPoints: [
      'Theo dõi trực quan 5 trạng thái: Trống (AVAILABLE), Đã giữ (RESERVED), Đang ở (OCCUPIED), Chờ dọn (CLEANING), Bảo trì (MAINTENANCE).',
      'Hỗ trợ thêm phòng lẻ, cập nhật giá điện/nước hoặc Import hàng loạt từ file Excel qua Job Service.',
      'Mở nhanh Check-in Walk-in, gọi Minibar vào phòng hoặc Phiếu tính tiền trả phòng ngay trên thẻ phòng.'
    ],
    flowNote: 'Mọi lần đổi trạng thái đều tự ghi Nhật ký kiểm toán phòng và đồng bộ số phòng trống lên sàn OTA.'
  },
  HOST_ROOM_TYPES: {
    title: 'Quản Lý Hạng Phòng',
    category: 'Cấu hình sản phẩm',
    purpose: 'Định nghĩa các dòng sản phẩm phòng chuẩn của cơ sở (Deluxe, Suite, Gia đình...) làm gốc để sinh phòng và đăng bán OTA.',
    businessPoints: [
      'Khai báo giá cơ sở/đêm, diện tích m², sức chứa tối đa, tiện ích trong phòng, bộ ảnh & Video Tour 360°.',
      'Hỗ trợ tạo nhanh hàng loạt phòng vật lý thuộc cùng hạng phòng chỉ trong một thao tác.',
      'Dữ liệu hạng phòng tự động kế thừa sang tin đăng bán trên sàn SmartStay OTA.'
    ],
    flowNote: 'Khuyến nghị thiết lập Hạng Phòng trước khi tạo phòng vật lý và mở bán trên sàn.'
  },
  HOST_STAFF_MANAGEMENT: {
    title: 'Danh Bạ Nhân Sự & Phân Quyền RBAC',
    category: 'Quản trị nội bộ',
    purpose: 'Quản lý tài khoản nhân viên cơ sở và phân quyền chi tiết đến từng module & nút thao tác theo vai trò công việc.',
    businessPoints: [
      'Thêm mới, chỉnh sửa thông tin, khóa (valid_flag = 3) hoặc xóa mềm (valid_flag = 2) mà không mất lịch sử đối soát.',
      'Mỗi tài khoản có mã định danh 10 chữ số bất biến; nhân viên bị khóa sẽ nhận thông báo kèm email Chủ sở hữu.',
      'Thiết lập Ma trận RBAC cho Lễ tân, Buồng phòng, Kế toán... trên 14 module & 55+ hành động, áp dụng tức thì.'
    ],
    flowNote: 'Chỉ Chủ sở hữu (AGENT_ADMIN) toàn quyền quản trị; phạm vi dữ liệu hỗ trợ Toàn chuỗi / Cơ sở / Cá nhân.'
  },
  HOST_MARKETPLACE: {
    title: 'Quản Lý Phòng Trên Sàn SmartStay OTA',
    category: 'Kinh doanh OTA & Đẩy Top',
    purpose: 'Niêm yết hạng phòng lên sàn thương mại điện tử SmartStay, điều chỉnh giá/ưu đãi nhanh và kích hoạt Đẩy Top tăng hiển thị.',
    businessPoints: [
      'Chọn hạng phòng đăng bán, cài đặt giá OTA, % giảm giá, chính sách hủy và bật/tắt trạng thái Live.',
      'Đẩy Top theo 2 cơ chế: Gói Trả trước (7/15/30 ngày — tự ghi chi phí Marketing vào Sổ Quỹ) hoặc Hoa hồng (+3%/+5%/+8%).',
      'Gói Đẩy Top càng mạnh sẽ tự động đứng đầu tuần tự trên Trang Tìm kiếm (/search) và tham gia đấu giá Top Picks Trang chủ.'
    ],
    flowNote: 'Nếu tài khoản Chủ sở hữu bị khóa, toàn bộ tin đăng tự động tạm ẩn khỏi sàn và mở lại khi kích hoạt.'
  },
  HOST_SERVICES: {
    title: 'Dịch Vụ, Minibar & Tiện Ích Cơ Sở',
    category: 'Dịch vụ phụ trợ',
    purpose: 'Quản lý bảng giá đồ uống, đồ ăn, giặt ủi, thuê xe, ghi nhận gọi món vào phòng đang ở và thiết lập tiện ích chung cơ sở.',
    businessPoints: [
      'Phân loại menu theo 4 nhóm (Đồ uống, Đồ ăn, Giặt ủi, Xe cộ) với đơn vị tính và đơn giá minh bạch.',
      'Gọi 1 hoặc nhiều món (batch order) trực tiếp vào phòng đang ở để tự cộng dồn vào hóa đơn trả phòng.',
      'Bật/tắt danh mục Trang bị & Tiện ích chung cơ sở (Wifi, Hồ bơi, Bãi đỗ xe...) hiển thị trực tiếp trên Storefront.'
    ],
    flowNote: 'Toàn bộ lịch sử gọi món tự động tổng hợp vào Phiếu Tính Tiền khi lễ tân thực hiện Check-out.'
  },
  HOST_LEASES: {
    title: 'Hợp Đồng Thuê Dài Hạn',
    category: 'Cho thuê theo tháng',
    purpose: 'Khởi tạo, quản lý hiệu lực và ký điện tử các hợp đồng thuê phòng/căn hộ dài hạn với đầy đủ điều khoản pháp lý.',
    businessPoints: [
      'Quy trình 3 bước chuẩn: Nhập thông tin thuê & chỉ số điện/nước → Đọc & xác nhận 6 Điều khoản đầy đủ → Ký điện tử.',
      'Tự động cảnh báo các hợp đồng sắp hết hạn ngay bằng huy hiệu số lượng trên thanh menu trái.',
      'Lưu trữ đầy đủ biên bản hợp đồng, tiền đặt cọc và tra cứu/in lại bất kỳ lúc nào.'
    ],
    flowNote: 'Cô lập dữ liệu theo từng cơ sở lưu trú và ghi nhận thu/chi tiền cọc, tiền thuê hằng tháng.'
  },
  HOST_HOUSEKEEPING: {
    title: 'Buồng Phòng & Bảo Trì Thiết Bị',
    category: 'Vận hành & Bảo dưỡng',
    purpose: 'Điều phối dọn dẹp phòng sau Check-out và xử lý báo hỏng thiết bị theo từng khách sạn, tách biệt gọn hàng đợi và lịch sử.',
    businessPoints: [
      'Màn hình chính chỉ hiển thị phiếu đang chờ xử lý; số đếm menu phản ánh chính xác phiếu mở của cơ sở hiện tại.',
      'Bấm "Báo sạch sẽ" / "Hoàn tất sửa chữa" tự chuyển phiếu vào Popup Lịch sử và đưa phòng về trạng thái Trống sẵn sàng.',
      'Popup Lịch sử hỗ trợ lọc theo khoảng ngày, lọc theo nhân viên đã xử lý và bấm "Yêu cầu dọn lại" nếu chưa đạt.'
    ],
    flowNote: 'Tự động tạo lệnh dọn phòng khi lễ tân Check-out và đồng bộ trực tiếp trạng thái phòng vật lý.'
  },
  HOST_LEDGER: {
    title: 'Sổ Quỹ Thu Chi & Công Nợ Sàn',
    category: 'Tài chính cơ sở',
    purpose: 'Ghi chép dòng tiền thu/chi nội bộ tại cơ sở đồng thời đối soát số dư doanh thu Online, hoa hồng và gửi lệnh rút tiền từ sàn.',
    businessPoints: [
      'Theo dõi số dư khả dụng, số dư tạm giữ chờ Check-out, hoa hồng sàn và chi tiết quyết toán thuế.',
      'Gửi yêu cầu Rút tiền / Quyết toán (Payout) về tài khoản ngân hàng để Finance Admin duyệt chi.',
      'Ghi phiếu Thu/Chi hằng ngày; chi phí mua gói Đẩy Top OTA trả trước tự động hạch toán vào Sổ Quỹ.'
    ],
    flowNote: 'Liên thông trực tiếp với Payment Service; bắn thông báo SSE ngay khi lệnh Payout được duyệt.'
  },
  HOST_CUSTOMERS: {
    title: 'Hồ Sơ Khách Hàng & Khai Báo Tạm Trú',
    category: 'CRM & Pháp lý lưu trú',
    purpose: 'Quản lý danh bạ khách lưu trú (CCCD, SĐT, biển số xe, lịch sử ở) và theo dõi trạng thái khai báo tạm trú Công an.',
    businessPoints: [
      'Tự động lưu hồ sơ khách từ cả đơn đặt phòng Online trên sàn lẫn khách đặt trực tiếp Walk-in.',
      'Lọc nhanh khách lưu trú theo Hôm nay, Hôm qua, 7 ngày qua hoặc Tháng này để rà soát khai báo kịp thời.',
      'Đánh dấu hoàn tất Khai báo Tạm trú Công an ngay trên từng dòng hồ sơ khách.'
    ],
    flowNote: 'Dữ liệu khách hàng cô lập theo từng cơ sở và bảo vệ bằng cơ chế xóa mềm (Soft-Delete).'
  },
  HOST_PRICING: {
    title: 'Giá Động & Mã Voucher Khuyến Mãi',
    category: 'Tối ưu doanh thu',
    purpose: 'Thiết lập quy tắc tự động tăng/giảm giá phòng theo mùa vụ và phát hành mã giảm giá riêng cho cơ sở.',
    businessPoints: [
      'Cài đặt Quy tắc Giá Động theo cuối tuần, ngày lễ tết hoặc mùa cao điểm cho từng hạng phòng.',
      'Tạo nhanh Mã Voucher riêng (% giảm, trần giảm tối đa, đơn tối thiểu, hạn dùng 7/15/30/90 ngày).',
      'Mã khuyến mãi tự động kiểm tra hợp lệ khi khách đặt phòng và tự vô hiệu hóa khi hết hạn.'
    ],
    flowNote: 'Tuân thủ luật chống cộng dồn ưu đãi VIP và trần giảm giá tối đa toàn sàn.'
  },
  HOST_BOOKINGS: {
    title: 'Đơn Đặt Phòng & Sổ Hóa Đơn',
    category: 'Lễ tân & Quyết toán',
    purpose: 'Xử lý trọn vẹn vòng đời đơn đặt phòng (OTA & Walk-in) từ xác nhận, nhận phòng, đổi phòng đến tính tiền xuất hóa đơn.',
    businessPoints: [
      'Tạo đơn trực tiếp cho khách Walk-in, xem bóc tách giá (giảm VIP, Voucher, đã thanh toán Online) và thực hiện Check-in.',
      'Phiếu Tính Tiền & Trả Phòng tự động gom tiền phòng + toàn bộ Minibar/Dịch vụ phát sinh - cọc/thanh toán trước.',
      'Lưu trữ Sổ Hóa Đơn Điện Tử đã xuất để tra cứu, đối soát và in lại hóa đơn cho khách.'
    ],
    flowNote: 'Hoàn tất Check-out tự động mở khóa phòng dọn dẹp, cộng điểm VIP cho khách và ghi doanh thu thực nhận.'
  },
  HOST_REVIEWS: {
    title: 'Đánh Giá & Phản Hồi Khách Hàng',
    category: 'Uy tín & Chất lượng',
    purpose: 'Theo dõi điểm đánh giá xác thực từ khách đã hoàn tất lưu trú và gửi phản hồi chính thức đại diện cho cơ sở.',
    businessPoints: [
      'Chỉ khách hàng đã thực sự lưu trú (CHECKED_OUT) mới có quyền gửi đánh giá, chống đánh giá ảo.',
      'Lọc nhanh đánh giá theo số sao hoặc trạng thái chưa phản hồi để chăm sóc kịp thời.',
      'Điểm đánh giá cao giúp cải thiện trực tiếp thứ hạng hiển thị trên SmartRank Trang chủ và Trang Tìm kiếm.'
    ],
    flowNote: 'Phản hồi của Chủ cơ sở hiển thị công khai ngay dưới nhận xét của khách trên trang chi tiết.'
  },
  HOST_AUTOMATION: {
    title: 'Auto-Job & Lịch Sử Tự Động Hóa',
    category: 'Tự động hóa vận hành',
    purpose: 'Cấu hình các tác vụ quét tự động cho cơ sở (quá giờ trả phòng, No-show, hết hạn thanh toán) và theo dõi lịch sử thực thi.',
    businessPoints: [
      'Bật/tắt từng quy tắc tự động phù hợp với giờ Check-out chuẩn và chính sách giữ phòng của từng khách sạn.',
      'Tự động phát hiện đơn quá hạn trả phòng, hủy đơn No-show hoặc đơn chưa thanh toán để giải phóng phòng trống.',
      'Hỗ trợ bấm "Chạy quét ngay" thủ công và xem nhật ký chi tiết các phòng đã được hệ thống xử lý.'
    ],
    flowNote: 'Phối hợp trực tiếp với Job Service toàn sàn và gửi cảnh báo thời gian thực qua Chuông thông báo.'
  },
  HOST_BLOG: {
    title: 'Bài Báo PR & Tin Tức Quảng Bá',
    category: 'Marketing & Truyền thông',
    purpose: 'Tự thiết kế bài báo động quảng bá khách sạn/homestay (upload ảnh, chọn vị trí ảnh, font/cỡ chữ, nút đặt phòng) và gửi Admin duyệt xuất bản.',
    businessPoints: [
      'Trình soạn thảo khối động (Dynamic Block Editor): thêm không giới hạn Tiêu đề, Đoạn văn, Ảnh (Tràn/Giữa/Trái/Phải/2 ảnh song song), Trích dẫn, Nút CTA.',
      'Mỗi bài đăng Đối tác áp dụng phí theo gói động (Tiêu chuẩn / Ghim Nổi Bật / PR Độc Quyền) thanh toán 100% Online qua VietQR.',
      'Sau khi gửi xác nhận chuyển khoản, bài chuyển sang hàng chờ Admin kiểm duyệt và tự động bắn thông báo khi được duyệt hoặc từ chối.'
    ],
    flowNote: 'Kết nối Blog Service (:8090); bài được duyệt sẽ hiển thị công khai trên /blog kèm thẻ dẫn khách đặt phòng về cơ sở.'
  },

  // =========================================================================
  // ADMIN PORTAL — 18 MODULES
  // =========================================================================
  ADMIN_ANALYTICS: {
    title: 'Tổng Quan & Thống Kê Toàn Sàn',
    category: 'Điều hành & Báo cáo',
    purpose: 'Cung cấp toàn bộ chỉ số sức khỏe kinh doanh, dòng tiền, tăng trưởng người dùng, đối tác và hiệu suất vận hành của toàn sàn SmartStay.',
    businessPoints: [
      'Tổng hợp GMV, doanh thu hoa hồng sàn, tổng đơn đặt phòng, tỉ lệ hoàn tất/hủy và doanh thu gói VIP.',
      'Theo dõi quy mô người dùng, chủ sở hữu, hồ sơ đối tác chờ duyệt, cơ sở & hạng phòng đang mở bán.',
      'Hiển thị số liệu thực tế từ toàn bộ 10 Microservices giúp Ban quản trị ra quyết định điều hành nhanh.'
    ],
    flowNote: 'Phân quyền REPORT_VIEW (chỉ xem) hoặc REPORT_FULL / ANALYTICS_EXPORT (xuất báo cáo).'
  },
  ADMIN_HOSTS: {
    title: 'Quản Lý Đối Tác Chủ Sở Hữu',
    category: 'Thị trường & Đối tác',
    purpose: 'Quản trị toàn bộ tài khoản Chủ cơ sở lưu trú (Host) đang kinh doanh trên sàn và kiểm soát trạng thái hoạt động của đối tác.',
    businessPoints: [
      'Tra cứu danh sách Host, số cơ sở lưu trú trực thuộc, doanh thu, trạng thái hoạt động và mã định danh 10 số.',
      'Khóa Chủ sở hữu (valid_flag = 3) lập tức chặn đăng nhập toàn bộ nhân viên con và ẩn toàn bộ phòng của Host khỏi sàn.',
      'Kích hoạt lại Chủ sở hữu sẽ tự động khôi phục quyền truy cập nhân viên và hiển thị lại tin đăng trên Storefront.'
    ],
    flowNote: 'Quyền AGENT_VIEW chỉ xem danh sách; quyền AGENT_FULL cho phép chỉnh sửa, khóa/mở khóa đối tác.'
  },
  ADMIN_HOTELS: {
    title: 'Kiểm Duyệt Khách Sạn & Chỗ Nghỉ',
    category: 'Thị trường & Đối tác',
    purpose: 'Giám sát chất lượng toàn bộ cơ sở lưu trú, hạng phòng đang niêm yết trên sàn và các gói Đẩy Top OTA của đối tác.',
    businessPoints: [
      'Xem chi tiết danh mục cơ sở, địa chỉ, số hạng phòng đang mở bán và trạng thái gói Đẩy Top (Prepaid / Commission).',
      'Kiểm duyệt nội dung hình ảnh/mô tả và tạm ẩn hoặc gỡ bỏ các tin đăng vi phạm chính sách sàn.',
      'Bảo đảm chỉ các cơ sở đạt chuẩn và có Chủ sở hữu đang hoạt động mới xuất hiện trước du khách.'
    ],
    flowNote: 'Quyền PROPERTY_VIEW chỉ xem; quyền PROPERTY_FULL cho phép duyệt, cập nhật hoặc ẩn tin vi phạm.'
  },
  ADMIN_BOOKINGS: {
    title: 'Quản Lý Đơn Đặt Phòng & Hoàn Hủy',
    category: 'Thị trường & Đối tác',
    purpose: 'Theo dõi và điều phối toàn bộ đơn đặt phòng trên toàn sàn, hỗ trợ xử lý sự cố nhận phòng, hoàn hủy và đối chiếu hóa đơn.',
    businessPoints: [
      'Tra cứu mọi đơn đặt phòng theo mã đơn, khách hàng, cơ sở, trạng thái và phương thức thanh toán 100% Online.',
      'Xem bóc tách giá chi tiết (giá gốc, chiết khấu VIP, mã Voucher, hoa hồng sàn) để minh bạch khi có tranh chấp.',
      'Phối hợp với đội CSKH can thiệp điều phối hoặc hỗ trợ hủy đơn trong các tình huống khẩn cấp.'
    ],
    flowNote: 'Quyền BOOKING_VIEW chỉ xem & tra cứu; quyền BOOKING_FULL cho phép điều phối & cập nhật trạng thái.'
  },
  ADMIN_REQUESTS: {
    title: 'Duyệt Hồ Sơ Đăng Ký Đối Tác',
    category: 'Thị trường & Đối tác',
    purpose: 'Tiếp nhận và thẩm định hồ sơ từ người dùng đăng ký trở thành Chủ sở hữu qua quy trình 4 bước trên sàn.',
    businessPoints: [
      'Nhận thông báo thời gian thực (SSE) ngay khi có người dùng gửi đơn đăng ký đối tác mới.',
      'Xem đầy đủ thông tin đại diện, pháp lý, hình ảnh cơ sở trong popup gọn gàng không cần cuộn dài.',
      'Phê duyệt tự động nâng quyền AGENT, khởi tạo cơ sở và gửi thông báo; Từ chối gửi thông báo kèm lý do cụ thể.'
    ],
    flowNote: 'Đảm bảo vòng thông báo khép kín 2 chiều User → Admin → User không bỏ sót hồ sơ.'
  },
  ADMIN_FINANCE: {
    title: 'Tài Chính, Quyết Toán, Hoa Hồng & Thuế',
    category: 'Tài chính & Vận hành',
    purpose: 'Quản trị toàn bộ dòng tiền sàn, cấu hình tỉ lệ hoa hồng & quy tắc thuế, duyệt lệnh rút tiền (Payout) đối tác và đối soát sổ cái.',
    businessPoints: [
      'Phê duyệt yêu cầu rút tiền Settlement từ Chủ cơ sở, cập nhật HostAccountBalance và ghi Sổ cái FinancialLedger.',
      'Thiết lập quy tắc Hoa hồng theo loại hình chỗ nghỉ và quy tắc Thuế VAT/nhà thầu.',
      'Xem chi tiết Quyết toán Thuế trên popup Toàn màn hình (Full-screen) rõ ràng phục vụ báo cáo tài chính.'
    ],
    flowNote: 'Kết nối trực tiếp Payment Service (:8084); tự động gửi thông báo SSE tới Host khi duyệt chi.'
  },
  ADMIN_PROMOTIONS: {
    title: 'Khuyến Mãi, Campaign & Quản Lý VIP Động',
    category: 'Marketing & Hội viên',
    purpose: 'Phát hành chiến dịch/Voucher toàn sàn và cấu hình động toàn bộ hệ thống Hội viên VIP cùng các gói Fast-Track Pass.',
    businessPoints: [
      'Tạo và quản lý mã ưu đãi sàn, mã chiến dịch sự kiện và mã độc quyền VIP_LOYALTY.',
      'Cấu hình thủ công trần giảm giá toàn sàn (globalMaxDiscountPercent) và điều kiện 5 hạng VIP tự nhiên.',
      'Quản lý động các gói VIP Kỳ hạn (Fast-Track Pass) dạng thẻ vuông: click để chỉnh sửa, thêm gói mới và duyệt đơn thanh toán VietQR.'
    ],
    flowNote: 'Mọi thay đổi cấu hình VIP/Pass cập nhật ngay sang User Hub (/profile?tab=vip) và công thức tính tiền đặt phòng.'
  },
  ADMIN_REVIEWS: {
    title: 'Kiểm Duyệt Đánh Giá Khách Hàng',
    category: 'CSKH & Nội dung',
    purpose: 'Giám sát chất lượng nhận xét trên toàn sàn, đảm bảo tính khách quan và xử lý các đánh giá spam hoặc vi phạm chuẩn mực.',
    businessPoints: [
      'Xem toàn bộ đánh giá kèm điểm sao, nội dung nhận xét của khách và phản hồi từ chủ khách sạn.',
      'Lọc nhanh các đánh giá sao thấp hoặc bị báo cáo để kịp thời kiểm tra chất lượng đối tác.',
      'Ẩn/gỡ các nội dung vi phạm tiêu chuẩn cộng đồng với quyền REVIEW_FULL.'
    ],
    flowNote: 'Ảnh hưởng trực tiếp đến chỉ số uy tín Bayesian Rating của cơ sở lưu trú trên toàn sàn.'
  },
  ADMIN_SUPPORT: {
    title: 'Trung Tâm CSKH, Khiếu Nại & Hoàn Tiền Online',
    category: 'Chăm sóc Khách hàng',
    purpose: 'Tiếp nhận, trao đổi trực tuyến realtime với khách hàng về khiếu nại phòng/đơn đặt và phê duyệt hoàn tiền 100% Online.',
    businessPoints: [
      'Chat 2 chiều thời gian thực qua SSE có trạng thái Đang nhập (Typing), xem ảnh minh chứng và khung cuộn cố định thoải mái.',
      'Tích hợp Trợ lý AI gợi ý câu trả lời (ai-suggest) cùng thư viện Mẫu phản hồi nhanh (Macros) giúp tối ưu SLA.',
      'Xác minh khiếu nại (phòng sai mô tả, hủy sau thanh toán...) và phê duyệt Hoàn tiền Online ngay trong phiếu, đo lường CSAT 1–5 sao.'
    ],
    flowNote: 'Chạy trên microservice độc lập Support Service (:8089), đồng bộ thông báo tức thì tới User.'
  },
  ADMIN_CONTENT: {
    title: 'CMS & Quản Trị Banner Sàn (5 Vị Trí)',
    category: 'Marketing & Nội dung',
    purpose: 'Điều phối trực tiếp nội dung truyền thông & banner hiển thị trên Trang chủ Storefront kèm lập lịch tự động và đo lường CTR.',
    businessPoints: [
      'Quản trị trọn gói 5 vị trí: Thanh thông báo đầu trang, Hero chính, Khu vực Ưu đãi, Điểm đến tuyển chọn và Popup Modal (1 lần/phiên).',
      'Upload ảnh banner trực tiếp, xem trước Live Preview, đặt lịch chạy tự động (startDate/endDate), sắp xếp thứ tự ▲/▼ và nhân bản nhanh.',
      'Theo dõi hiệu quả truyền thông bằng số liệu thực tế: Lượt hiển thị (Impressions), Lượt click và Tỉ lệ nhấp (CTR %).'
    ],
    flowNote: 'Storefront chỉ hiển thị banner đang bật và còn trong khung lịch chạy; quyền CMS_VIEW chỉ xem preview.'
  },
  ADMIN_BLOG: {
    title: 'Quản Trị Tin Tức & Kiểm Duyệt Bài Báo (Blog)',
    category: 'Marketing & Nội dung',
    purpose: 'Đăng bài báo/tin tức chính thức từ Sàn, kiểm duyệt bài viết trả phí của Đối tác (Agent) và cấu hình động bảng phí đăng bài.',
    businessPoints: [
      'Soạn thảo bài báo động đầy đủ (upload ảnh, chọn bố cục ảnh trái/phải/giữa/tràn, font chữ, cỡ chữ, màu sắc, nút CTA) và xuất bản ngay không mất phí.',
      'Kiểm duyệt bài viết trả phí từ Đối tác: xem trước bài báo thực tế, đối chiếu mã giao dịch VietQR, Phê duyệt xuất bản hoặc Từ chối kèm lý do.',
      'Cấu hình động mức phí, thêm/sửa/xóa các gói đăng bài và theo dõi thống kê lượt đọc, doanh thu phí bài viết.'
    ],
    flowNote: 'Chạy trên microservice độc lập Blog Service (:8090); phân quyền BLOG_VIEW (chỉ xem) / BLOG_FULL (toàn quyền).'
  },
  ADMIN_LOCATIONS: {
    title: 'Quản Lý Địa Danh Hành Chính',
    category: 'Dữ liệu danh mục',
    purpose: 'Quản trị và đồng bộ danh mục địa giới hành chính Việt Nam 3 cấp (Tỉnh/Thành phố, Phường/Xã, Thôn/Ấp) dùng chung toàn hệ thống.',
    businessPoints: [
      'Cung cấp dữ liệu chuẩn cho thanh tìm kiếm điểm đến, hồ sơ lưu trú User và wizard đăng ký cơ sở lưu trú.',
      'Kích hoạt đồng bộ dữ liệu địa danh và theo dõi nhật ký đồng bộ (LocationSyncLog).',
      'Đảm bảo chuẩn hóa tên tỉnh/thành thống nhất cho thuật toán Địa Điểm Đang Thịnh Hành (SmartTrend v2.0).'
    ],
    flowNote: 'Kết nối trực tiếp Location Service (:8087); quyền LOCATION_VIEW chỉ xem danh mục.'
  },
  ADMIN_ACCOUNTS: {
    title: 'Quản Lý Tài Khoản Người Dùng & Admin',
    category: 'Hệ thống & Bảo mật',
    purpose: 'Quản trị tập trung toàn bộ tài khoản trên nền tảng (User, Agent, 7 vai trò Admin), phân vai trò và kiểm soát khóa/xóa mềm.',
    businessPoints: [
      'Lọc chính xác theo vai trò (USER / AGENT / từng role ADMIN), trạng thái hoạt động và tìm theo mã 10 số bất biến (userCode).',
      'Tạo mới tài khoản quản trị viên cho từng bộ phận (System, Content, Finance, Booking, Report, Support Admin).',
      'Khóa (valid_flag = 3) hoặc xóa mềm vĩnh viễn (valid_flag = 2) tuân thủ nghiêm quy định bảo vệ dữ liệu đối soát.'
    ],
    flowNote: 'Quyền USER_VIEW chỉ xem danh sách; quyền USER_FULL cho phép tạo, phân quyền, khóa/mở khóa tài khoản.'
  },
  ADMIN_RBAC_MATRIX: {
    title: 'Ma Trận Phân Quyền RBAC & Data Scope',
    category: 'Hệ thống & Bảo mật',
    purpose: 'Cấu hình tập trung quyền truy cập 2 cấp (VIEW chỉ xem / FULL toàn quyền) cho 7 vai trò Admin và kiểm soát bảo mật từng API.',
    businessPoints: [
      'Quyền VIEW mở module ở chế độ Chỉ xem (ẩn toàn bộ nút ghi/sửa/xóa/duyệt); quyền FULL mở toàn quyền thao tác.',
      'Lưu cấu hình bền vững xuống PostgreSQL và tự động đẩy tín hiệu đồng bộ cache tức thì về API Gateway.',
      'Quản trị bảng quy tắc bảo vệ endpoint động (api_endpoint_permissions) cho toàn bộ 10 Microservices.'
    ],
    flowNote: 'Mọi tính năng mới phát triển trên Admin/Agent Portal đều được đăng ký đồng bộ vào Ma trận RBAC này.'
  },
  ADMIN_SETTINGS: {
    title: 'Cấu Hình Hệ Thống Sàn & Phí',
    category: 'Hệ thống & Bảo mật',
    purpose: 'Thiết lập các thông số vận hành cốt lõi dùng chung cho toàn bộ sàn SmartStay như thông tin pháp nhân, ngân hàng VietQR và phí mặc định.',
    businessPoints: [
      'Cấu hình tài khoản ngân hàng nhận chuyển khoản VietQR của sàn cho luồng thanh toán Online và VIP Pass.',
      'Điều chỉnh các tham số vận hành, mức phí sàn mặc định và chính sách bảo trì toàn hệ thống.',
      'Mọi thay đổi cấu hình đều được ghi vết vào Nhật ký kiểm toán hệ thống.'
    ],
    flowNote: 'Ở chế độ VIEW các ô cấu hình bị khóa chỉ đọc; cần quyền SYSTEM_CONFIG_FULL để lưu thay đổi.'
  },
  ADMIN_AUDIT_LOG: {
    title: 'Nhật Ký Kiểm Toán Hệ Thống (Audit Log)',
    category: 'Hệ thống & Bảo mật',
    purpose: 'Lưu vết bất biến toàn bộ các thao tác trọng yếu của quản trị viên và hệ thống để phục vụ truy vết bảo mật & kiểm toán.',
    businessPoints: [
      'Ghi nhận đầy đủ: ai thao tác, vai trò, loại hành động, đối tượng tác động, thời gian và nội dung thay đổi.',
      'Hỗ trợ phân trang đầy đủ, tìm kiếm và lọc nhanh khi cần điều tra sự cố vận hành hoặc thay đổi phân quyền.',
      'Dữ liệu nhật ký mang tính đối chứng pháp lý, không cho phép sửa xóa tùy tiện.'
    ],
    flowNote: 'Tự động thu thập sự kiện từ User Management, RBAC, Duyệt đối tác, Tài chính và Cấu hình hệ thống.'
  },
  ADMIN_AI_ENGINE: {
    title: 'Quản Trị AI Bot & LLM Engine',
    category: 'Hệ thống & Logs',
    purpose: 'Điều khiển bộ não AI cho SmartStay Ask AI (tư vấn tìm phòng, điều hướng thông minh, gợi ý CSKH) giữa Ollama Local và Google Gemini.',
    businessPoints: [
      'Chuyển đổi nóng nhà cung cấp AI giữa Ollama Local (tiết kiệm chi phí) và Google Gemini Cloud (API Key bảo mật).',
      'Đồng bộ danh sách model trực tiếp từ Google Gemini API và kiểm tra kết nối (Test Ping) ngay trên giao diện.',
      'Bật/tắt trực tiếp tiến trình Ollama Server để chủ động giải phóng RAM máy chủ khi không sử dụng.'
    ],
    flowNote: 'Kết nối AI Service (:8088); khi LLM tạm tắt vẫn có bộ giải mã NLU dự phòng hỗ trợ tìm phòng & điều hướng.'
  },
  ADMIN_JOBS: {
    title: 'Job Service & Điều Tiết Tài Nguyên Cụm',
    category: 'Hệ thống & Logs',
    purpose: 'Bật/tắt động cơ Batch Job toàn sàn, quản lý 6 chiến lược quét tự động, xem lịch sử chạy phân trang và giám sát RAM/CPU Microservices.',
    businessPoints: [
      'Điều hành 6 Job tự động quét toàn bộ Host: Import Excel, Quá hạn Check-out, Hủy No-show, Hủy chưa thanh toán, Hết hạn Boost & Voucher.',
      'Cơ chế khóa phân tán (JobLock) chống chạy trùng lặp và bảng Lịch sử chạy Job hỗ trợ phân trang đầy đủ.',
      'Tích hợp Fleet Resource Governor giám sát & đặt giới hạn tài nguyên RAM/CPU an toàn cho từng Microservice.'
    ],
    flowNote: 'Kết nối Job Service (:8085); Admin chủ động bật/tắt dịch vụ trên UI để tối ưu hiệu năng máy chủ.'
  },
  ADMIN_FINDER: {
    title: 'System Finder & Quản Lý Logs',
    category: 'Hệ thống & Logs',
    purpose: 'Trình quản lý tệp tin hệ thống và trình xem log trực tuyến thời gian thực của toàn bộ Microservices cho đội ngũ kỹ thuật.',
    businessPoints: [
      'Duyệt nhanh thư mục hệ thống: documents (tài liệu đặc tả), logs, configs, backups, uploads và scripts.',
      'Đọc trực tiếp file log của từng service ngay trên trình duyệt để chẩn đoán lỗi nhanh không cần SSH.',
      'Chỉ cấp phép cho Super Admin / System Admin có quyền SYSTEM_FINDER_FULL.'
    ],
    flowNote: 'Mở trong tab riêng (/admin/finder) kết nối trực tiếp Finder Service (:8086).'
  },

  // =========================================================================
  // USER PROFILE HUB (/profile) — 9 MODULES
  // =========================================================================
  USER_BOOKINGS: {
    title: 'Chuyến Đi & Đơn Đặt Phòng',
    category: 'Tài khoản Khách hàng',
    purpose: 'Theo dõi toàn bộ lịch sử và hành trình lưu trú của bạn từ lúc đặt phòng, thanh toán Online đến khi trả phòng hoàn tất.',
    businessPoints: [
      'Lọc nhanh đơn theo trạng thái (Chờ xác nhận, Đã xác nhận, Đang ở, Đã trả phòng, Đã hủy) và xem chi tiết bóc tách hóa đơn.',
      'Hỗ trợ tự hủy đơn kèm lý do nếu còn trong chính sách hủy hoặc bấm "Gửi khiếu nại" gắn sẵn mã đơn khi cần CSKH hỗ trợ.',
      'Sau khi hoàn tất trả phòng (CHECKED_OUT), bạn có thể viết đánh giá xác thực 1–5 sao và nhận điểm tích lũy VIP.'
    ],
    flowNote: 'Toàn bộ giao dịch thanh toán trên sàn thực hiện 100% Online nhằm bảo vệ quyền lợi hoàn tiền minh bạch.'
  },
  USER_VIP: {
    title: 'Hội Viên VIP & Gói Fast-Track Pass',
    category: 'Đặc quyền Thành viên',
    purpose: 'Quản lý thứ hạng hội viên VIP, điểm tích lũy và đăng ký gói VIP Kỳ hạn để nhận ưu đãi giảm giá tự động trên mỗi chuyến đi.',
    businessPoints: [
      'Tích 1 điểm VIP cho mỗi 10.000đ chi tiêu phòng thực tế (chỉ tính đơn đã hoàn tất CHECKED_OUT).',
      'Thăng hạng tự nhiên qua 5 cấp (Thành Viên → Bạc → Vàng → Bạch Kim → Kim Cương) khi đạt đồng thời số chuyến và chi tiêu.',
      'Có thể đăng ký Gói VIP Kỳ hạn (Fast-Track Pass) thanh toán VietQR để hưởng ngay đặc quyền giảm giá 3%–12% theo hạn mức tháng hoặc đổi điểm lấy mã ưu đãi.'
    ],
    flowNote: 'Chiết khấu VIP tự động áp dụng khi đặt phòng và tuân thủ quy tắc chống cộng dồn khi dùng kèm mã khuyến mãi khác.'
  },
  USER_VOUCHERS: {
    title: 'Ví Mã Ưu Đãi (Voucher)',
    category: 'Ưu đãi & Tiết kiệm',
    purpose: 'Quản lý tập trung mọi mã giảm giá của bạn gồm mã đã lưu, mã đổi từ điểm VIP, mã sàn và thống kê số tiền đã tiết kiệm.',
    businessPoints: [
      'Nhập trực tiếp mã khuyến mãi để kiểm tra tính hợp lệ và lưu sẵn vào ví trước khi đặt phòng.',
      'Phân nhóm rõ ràng: Mã đã lưu / Mã đổi điểm cá nhân, Ưu đãi toàn sàn, Mã độc quyền VIP và Lịch sử mã đã sử dụng.',
      'Theo dõi tổng số tiền thực tế đã tiết kiệm được qua tất cả các chuyến đi.'
    ],
    flowNote: 'Khi thanh toán đặt phòng, chỉ cần chọn hoặc nhập mã từ ví; hệ thống tự động kiểm tra điều kiện và trần giảm tối đa.'
  },
  USER_WISHLIST: {
    title: 'Danh Sách Phòng Yêu Thích',
    category: 'Lưu trữ cá nhân',
    purpose: 'Lưu giữ các hạng phòng, khách sạn và homestay bạn ấn tượng để dễ dàng so sánh giá và đặt phòng sau.',
    businessPoints: [
      'Đồng bộ tức thì với biểu tượng trái tim trên Trang chủ, Trang Tìm kiếm và Trang Chi tiết phòng.',
      'Xem nhanh mức giá hiện tại, ưu đãi giảm giá và truy cập thẳng trang đặt phòng chỉ bằng một cú nhấp.',
      'Loại bỏ nhanh khỏi danh sách bất cứ lúc nào khi không còn nhu cầu.'
    ],
    flowNote: 'Lượt yêu thích cũng góp phần giúp SmartStay đề xuất điểm đến và hạng phòng sát gu của bạn hơn.'
  },
  USER_NOTIFICATIONS: {
    title: 'Trung Tâm Thông Báo',
    category: 'Cập nhật thời gian thực',
    purpose: 'Nhận và tra cứu mọi thông báo quan trọng từ hệ thống theo thời gian thực qua kết nối SSE mà không bỏ lỡ cập nhật nào.',
    businessPoints: [
      'Cập nhật tức thì trạng thái đặt phòng, thanh toán Online, Check-in/Check-out và cộng điểm VIP.',
      'Thông báo ngay kết quả duyệt/từ chối hồ sơ đăng ký Chủ sở hữu (kèm lý do) và kết quả duyệt gói VIP Pass.',
      'Cảnh báo ngay khi nhân viên CSKH phản hồi tin nhắn hoặc phê duyệt hoàn tiền trực tuyến.'
    ],
    flowNote: 'Hỗ trợ lọc riêng thông báo Chưa đọc và đánh dấu đã đọc toàn bộ nhanh chóng.'
  },
  USER_SUPPORT: {
    title: 'CSKH & Khiếu Nại Hoàn Tiền Online',
    category: 'Hỗ trợ trực tuyến 24/7',
    purpose: 'Trao đổi trực tiếp realtime với nhân viên CSKH SmartStay về mọi vấn đề đơn đặt phòng, chủ cơ sở hoặc yêu cầu hoàn tiền Online.',
    businessPoints: [
      'Giao diện Chat-First linh hoạt: nêu thẳng vấn đề cần hỗ trợ, tùy chọn gắn nhanh đơn đặt phòng, chủ cơ sở hoặc yêu cầu hoàn tiền.',
      'Nhắn tin realtime 2 chiều (có trạng thái Đang nhập), tải ảnh minh chứng thực tế hoặc biên lai thanh toán Online.',
      'Theo dõi kết quả xác minh & hoàn tiền trực tuyến ngay trong hội thoại và đánh giá mức độ hài lòng CSAT 1–5 sao.'
    ],
    flowNote: 'Vận hành trên Support Service độc lập (:8089), đồng bộ với trang toàn màn hình /support.'
  },
  USER_PROFILE: {
    title: 'Hồ Sơ Lưu Trú Cá Nhân',
    category: 'Thông tin định danh',
    purpose: 'Quản lý thông tin cá nhân chuẩn để tự động điền nhanh khi đặt phòng và theo dõi mã định danh tài khoản của bạn.',
    businessPoints: [
      'Hiển thị Mã định danh tài khoản 10 chữ số bất biến (userCode) dùng để đối soát nhanh với bộ phận CSKH.',
      'Cập nhật họ tên, số điện thoại, ngày sinh, giới tính, ảnh đại diện và địa chỉ hành chính 3 cấp.',
      'Thông tin hồ sơ chính xác giúp quá trình Check-in tại khách sạn và xuất hóa đơn diễn ra nhanh chóng.'
    ],
    flowNote: 'Mã định danh 10 chữ số được hệ thống cấp cố định vĩnh viễn và không thể chỉnh sửa.'
  },
  USER_SECURITY: {
    title: 'Bảo Mật & Đổi Mật Khẩu',
    category: 'An toàn tài khoản',
    purpose: 'Bảo vệ tài khoản cá nhân, quản lý mật khẩu đăng nhập và đảm bảo an toàn cho các giao dịch đặt phòng trực tuyến.',
    businessPoints: [
      'Đổi mật khẩu định kỳ với bước xác thực mật khẩu hiện tại trước khi áp dụng mật khẩu mới.',
      'Hỗ trợ đăng nhập an toàn qua JWT, Google OAuth và khôi phục mật khẩu qua Email.',
      'Tài khoản bị khóa bởi quản trị viên sẽ hiển thị hướng dẫn liên hệ hỗ trợ rõ ràng.'
    ],
    flowNote: 'Khuyến nghị đặt mật khẩu mạnh tối thiểu 8 ký tự gồm chữ hoa, chữ thường và số.'
  },
  USER_PARTNER: {
    title: 'Trở Thành Đối Tác Chủ Sở Hữu',
    category: 'Hợp tác kinh doanh',
    purpose: 'Đăng ký đưa khách sạn, homestay hoặc căn hộ của bạn lên sàn SmartStay OTA và theo dõi tiến độ xét duyệt hồ sơ.',
    businessPoints: [
      'Quy trình đăng ký 4 bước tinh gọn: Thông tin đại diện → Thông tin cơ sở & địa chỉ 3 cấp → Hình ảnh/Pháp lý → Gửi duyệt.',
      'Tự động gửi thông báo thời gian thực lên Ban quản trị sàn ngay khi hoàn tất nộp hồ sơ.',
      'Theo dõi trạng thái Chờ duyệt / Đã duyệt / Từ chối (kèm lý do) và nhận quyền truy cập Agent Portal ngay khi được duyệt.'
    ],
    flowNote: 'Khi hồ sơ được phê duyệt, bạn có thể quản lý phòng, đăng bán OTA và nhận đặt phòng trực tuyến ngay lập tức.'
  }
};

@Component({
  selector: 'app-module-info-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span
      *ngIf="info() as guide"
      class="mib-anchor"
      [class.mib-light]="theme === 'light'"
      [class.mib-open]="isVisible()"
      (mouseenter)="onMouseEnter()"
      (mouseleave)="onMouseLeave()"
    >
      <button
        type="button"
        class="mib-trigger"
        [class.mib-compact]="compact"
        (click)="onToggleClick($event)"
        (focus)="onMouseEnter()"
        (blur)="onBlur()"
        [attr.aria-label]="'Thông tin tính năng ' + guide.title"
      >
        <i class="fas fa-info"></i>
      </button>

      <div
        *ngIf="isVisible()"
        class="mib-popover"
        [class.mib-popover-light]="theme === 'light'"
        [style.top.px]="popoverTop()"
        [style.left.px]="popoverLeft()"
        (mouseenter)="onMouseEnter()"
        (mouseleave)="onMouseLeave()"
        (click)="$event.stopPropagation()"
      >
        <div class="mib-head">
          <div class="mib-cat">{{ guide.category }}</div>
          <div class="mib-title">{{ guide.title }}</div>
        </div>

        <p class="mib-purpose">{{ guide.purpose }}</p>

        <div class="mib-section-label">Nghiệp vụ &amp; Cách dùng chính</div>
        <ul class="mib-list">
          <li *ngFor="let pt of guide.businessPoints">{{ pt }}</li>
        </ul>

        <div class="mib-foot">
          <i class="fas fa-diagram-project"></i>
          <span>{{ guide.flowNote }}</span>
        </div>
      </div>
    </span>
  `,
  styles: [`
    :host {
      display: inline-flex;
      align-items: center;
      vertical-align: middle;
    }

    .mib-anchor {
      position: relative;
      display: inline-flex;
      align-items: center;
    }

    .mib-trigger {
      width: 22px;
      height: 22px;
      padding: 0;
      border-radius: 50%;
      border: 1px solid rgba(129, 140, 248, 0.45);
      background: rgba(99, 102, 241, 0.14);
      color: #a5b4fc;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.66rem;
      font-weight: 700;
      cursor: help;
      transition: all 0.16s ease;
      line-height: 1;
      flex-shrink: 0;
    }

    .mib-trigger.mib-compact {
      width: 19px;
      height: 19px;
      font-size: 0.6rem;
    }

    .mib-trigger:hover,
    .mib-open .mib-trigger {
      background: #4f46e5;
      border-color: #6366f1;
      color: #ffffff;
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.22);
    }

    .mib-light .mib-trigger {
      background: #eef2ff;
      border-color: #c7d2fe;
      color: #4f46e5;
    }

    .mib-light .mib-trigger:hover,
    .mib-light.mib-open .mib-trigger {
      background: #4f46e5;
      border-color: #4f46e5;
      color: #ffffff;
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.16);
    }

    .mib-popover {
      position: fixed;
      z-index: 9999;
      width: 370px;
      max-width: calc(100vw - 24px);
      padding: 15px 16px;
      border-radius: 14px;
      background: #0f172a;
      border: 1px solid rgba(148, 163, 184, 0.24);
      box-shadow: 0 20px 44px rgba(2, 6, 23, 0.55);
      color: #e2e8f0;
      text-align: left;
      white-space: normal;
      animation: mibFadeIn 0.14s ease-out;
    }

    .mib-popover.mib-popover-light {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      box-shadow: 0 18px 40px rgba(15, 23, 42, 0.14);
      color: #334155;
    }

    @keyframes mibFadeIn {
      from { opacity: 0; transform: translateY(-4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .mib-head {
      padding-bottom: 9px;
      margin-bottom: 9px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.18);
    }

    .mib-popover-light .mib-head {
      border-bottom-color: #e2e8f0;
    }

    .mib-cat {
      font-size: 0.66rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #818cf8;
      margin-bottom: 2px;
    }

    .mib-popover-light .mib-cat {
      color: #4f46e5;
    }

    .mib-title {
      font-size: 0.92rem;
      font-weight: 750;
      color: #f8fafc;
      line-height: 1.3;
    }

    .mib-popover-light .mib-title {
      color: #0f172a;
    }

    .mib-purpose {
      font-size: 0.8rem;
      line-height: 1.5;
      color: #cbd5e1;
      margin: 0 0 10px;
    }

    .mib-popover-light .mib-purpose {
      color: #475569;
    }

    .mib-section-label {
      font-size: 0.7rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #94a3b8;
      margin-bottom: 6px;
    }

    .mib-popover-light .mib-section-label {
      color: #64748b;
    }

    .mib-list {
      margin: 0 0 11px;
      padding-left: 16px;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .mib-list li {
      font-size: 0.77rem;
      line-height: 1.45;
      color: #cbd5e1;
    }

    .mib-list li::marker {
      color: #818cf8;
    }

    .mib-popover-light .mib-list li {
      color: #334155;
    }

    .mib-popover-light .mib-list li::marker {
      color: #4f46e5;
    }

    .mib-foot {
      display: flex;
      align-items: flex-start;
      gap: 7px;
      padding: 8px 10px;
      border-radius: 9px;
      background: rgba(99, 102, 241, 0.12);
      border: 1px solid rgba(129, 140, 248, 0.24);
      font-size: 0.73rem;
      line-height: 1.42;
      color: #c7d2fe;
    }

    .mib-foot i {
      color: #818cf8;
      margin-top: 2px;
      font-size: 0.72rem;
      flex-shrink: 0;
    }

    .mib-popover-light .mib-foot {
      background: #f8fafc;
      border-color: #e2e8f0;
      color: #475569;
    }

    .mib-popover-light .mib-foot i {
      color: #4f46e5;
    }
  `]
})
export class ModuleInfoBadgeComponent {
  private readonly hostEl = inject(ElementRef<HTMLElement>);

  private readonly _moduleKey = signal<string>('');
  @Input() set moduleKey(val: string) {
    this._moduleKey.set((val || '').trim().toUpperCase());
  }

  @Input() theme: 'light' | 'dark' = 'dark';
  @Input() compact = false;

  readonly info = computed<ModuleBusinessGuide | null>(() => {
    const key = this._moduleKey();
    return MODULE_BUSINESS_CATALOG[key] || null;
  });

  readonly isVisible = signal(false);
  readonly pinned = signal(false);
  readonly popoverTop = signal(0);
  readonly popoverLeft = signal(0);

  private hideTimer: any = null;

  onMouseEnter(): void {
    clearTimeout(this.hideTimer);
    this.computePosition();
    this.isVisible.set(true);
  }

  onMouseLeave(): void {
    if (this.pinned()) return;
    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => {
      this.isVisible.set(false);
    }, 150);
  }

  onToggleClick(event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    if (this.pinned()) {
      this.pinned.set(false);
      this.isVisible.set(false);
    } else {
      this.computePosition();
      this.pinned.set(true);
      this.isVisible.set(true);
    }
  }

  onBlur(): void {
    if (!this.pinned()) {
      this.onMouseLeave();
    }
  }

  @HostListener('document:click', ['$event'])
  onDocClick(event: Event): void {
    if (!this.pinned()) return;
    if (!this.hostEl.nativeElement.contains(event.target as Node)) {
      this.pinned.set(false);
      this.isVisible.set(false);
    }
  }

  @HostListener('window:scroll')
  @HostListener('window:resize')
  onViewportChange(): void {
    if (this.isVisible()) {
      this.computePosition();
    }
  }

  private computePosition(): void {
    const btn = this.hostEl.nativeElement.querySelector('.mib-trigger') as HTMLElement | null;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const popW = Math.min(370, window.innerWidth - 24);
    const estH = 290;

    let left = rect.left;
    if (left + popW > window.innerWidth - 12) {
      left = Math.max(12, rect.right - popW);
    }
    if (left < 12) left = 12;

    let top = rect.bottom + 8;
    if (top + estH > window.innerHeight - 12 && rect.top > estH + 16) {
      top = Math.max(12, rect.top - estH - 8);
    }

    this.popoverLeft.set(Math.round(left));
    this.popoverTop.set(Math.round(top));
  }
}
