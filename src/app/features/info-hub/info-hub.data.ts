export type InfoLayoutType =
  | 'HERO_SHOWCASE'
  | 'STEP_PROCESS'
  | 'CONTACT_HUB'
  | 'TRUST_SECURITY'
  | 'CLEAN_POLICY';

export interface InfoHighlight {
  icon: string;
  label: string;
  value: string;
  sub: string;
}

export interface InfoFeatureCard {
  icon: string;
  title: string;
  desc: string;
  tag?: string;
}

export interface InfoStepItem {
  step: string;
  icon: string;
  title: string;
  desc: string;
}

export interface InfoCompareColumn {
  tone: 'good' | 'warn';
  icon: string;
  title: string;
  items: string[];
}

export interface InfoSection {
  icon?: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  callout?: string;
}

export interface InfoFaq {
  question: string;
  answer: string;
}

export interface InfoCta {
  label: string;
  icon?: string;
  route: string;
  queryParams?: Record<string, string>;
  primary?: boolean;
}

export interface InfoPageEntry {
  slug: string;
  layout: InfoLayoutType;
  groupKey: 'SUPPORT' | 'DISCOVER' | 'LEGAL' | 'PARTNER' | 'ABOUT';
  groupLabel: string;
  title: string;
  subtitle: string;
  icon: string;
  heroImage?: string;
  updatedAt: string;
  highlights?: InfoHighlight[];
  featureGridTitle?: string;
  featureCards?: InfoFeatureCard[];
  stepsTitle?: string;
  steps?: InfoStepItem[];
  compareTitle?: string;
  compareColumns?: InfoCompareColumn[];
  sections: InfoSection[];
  faqs?: InfoFaq[];
  ctas: InfoCta[];
}

export const INFO_HUB_PAGES: InfoPageEntry[] = [
  // ==================== 1. HỖ TRỢ & BẢO MẬT ====================
  {
    slug: 'security-center',
    layout: 'TRUST_SECURITY',
    groupKey: 'SUPPORT',
    groupLabel: 'Hỗ trợ & Bảo mật',
    title: 'Trung tâm Thông tin Bảo mật',
    subtitle: 'Mọi giao dịch đặt phòng, dữ liệu cá nhân và quyền lợi hoàn tiền của bạn trên SmartStay đều được bảo vệ đa lớp 24/7.',
    icon: 'fa-shield-halved',
    updatedAt: 'Tháng 12/2026',
    highlights: [
      { icon: 'fa-qrcode', label: 'Thanh toán an toàn', value: '100% Online', sub: 'VietQR · VNPay · MoMo xác thực tức thì' },
      { icon: 'fa-fingerprint', label: 'Định danh bất biến', value: 'User ID 10 số', sub: 'Mã định danh duy nhất không thể giả mạo' },
      { icon: 'fa-headset', label: 'Phản ứng khẩn cấp', value: '24/7 Realtime', sub: 'Chuyên viên sàn hỗ trợ trực tiếp tức thì' }
    ],
    featureGridTitle: '4 lớp bảo vệ tài khoản & giao dịch SmartStay',
    featureCards: [
      { icon: 'fa-lock', title: 'Mã hóa & Xác thực JWT', desc: 'Toàn bộ phiên đăng nhập và truy vấn đều được ký xác thực và kiểm soát phân quyền nghiêm ngặt.' },
      { icon: 'fa-credit-card', title: 'Cổng thanh toán chính thức', desc: 'Thanh toán trực tiếp ngay trên sàn có mã đối chiếu rõ ràng, đảm bảo quyền hoàn tiền khi có sự cố.' },
      { icon: 'fa-user-shield', title: 'Hàng rào bảo vệ quyền riêng tư', desc: 'Thông tin CCCD, SĐT và đơn phòng của bạn không bao giờ bị lộ cho người dùng khác hay AI công khai.' },
      { icon: 'fa-bell', title: 'Cảnh báo biến động tức thì', desc: 'Nhận thông báo thời gian thực ngay khi có thay đổi đơn đặt phòng, hoàn tiền hoặc bảo mật.' }
    ],
    compareTitle: 'Nhận diện giao dịch an toàn vs. Dấu hiệu lừa đảo',
    compareColumns: [
      {
        tone: 'good',
        icon: 'fa-circle-check',
        title: 'Giao dịch chuẩn trên SmartStay',
        items: [
          'Thanh toán online trực tiếp trên màn hình đặt phòng có mã đơn #BK rõ ràng.',
          'Xác nhận đặt phòng xuất hiện ngay trong mục “Quản lý chuyến đi của bạn”.',
          'Mọi yêu cầu khiếu nại & hoàn tiền đều trao đổi chính thức tại Trung tâm CSKH (/support).'
        ]
      },
      {
        tone: 'warn',
        icon: 'fa-triangle-exclamation',
        title: 'Cảnh giác & Từ chối ngay nếu gặp',
        items: [
          'Người lạ nhắn tin riêng yêu cầu chuyển khoản cọc vào tài khoản cá nhân ngoài sàn.',
          'Đường dẫn lạ giả mạo yêu cầu nhập mật khẩu, mã OTP ngân hàng hoặc ảnh thẻ.',
          'Tin nhắn mạo danh “nhân viên SmartStay” đề nghị cài ứng dụng không rõ nguồn gốc.'
        ]
      }
    ],
    sections: [
      {
        icon: 'fa-key',
        heading: 'Cách xử lý ngay khi nghi ngờ mất an toàn tài khoản',
        paragraphs: [
          'Nếu bạn phát hiện đăng nhập bất thường hoặc nhận được yêu cầu chuyển tiền đáng ngờ, hãy đổi mật khẩu ngay tại Hồ sơ cá nhân và liên hệ Trung tâm CSKH để đội ngũ kỹ thuật kiểm tra và bảo vệ tài khoản kịp thời.'
        ],
        callout: 'SmartStay không bao giờ yêu cầu khách hàng cung cấp mật khẩu tài khoản hay mã OTP ngân hàng dưới bất kỳ hình thức nào.'
      }
    ],
    faqs: [
      {
        question: 'Nếu tôi đã thanh toán online nhưng cơ sở lưu trú tự ý hủy phòng thì sao?',
        answer: 'Toàn bộ giao dịch online đều có lưu vết đối soát trên hệ thống. Bạn chỉ cần mở mục Khiếu nại & Hoàn tiền Online tại Trung tâm CSKH để chuyên viên SmartStay xác minh và hoàn tiền minh bạch.'
      },
      {
        question: 'SmartStay có lưu thông tin thẻ ngân hàng của tôi không?',
        answer: 'Không. Giao dịch được xử lý qua cổng thanh toán chuẩn VietQR / VNPay / MoMo; SmartStay chỉ lưu mã tham chiếu giao dịch phục vụ đối soát và xuất hóa đơn.'
      }
    ],
    ctas: [
      { label: 'Mở Trung tâm CSKH 24/7', icon: 'fa-headset', route: '/support', primary: true },
      { label: 'Đổi mật khẩu & Bảo mật', icon: 'fa-key', route: '/profile', queryParams: { tab: 'security' } }
    ]
  },

  // ==================== 2. KHÁM PHÁ THÊM ====================
  {
    slug: 'seasonal-deals',
    layout: 'HERO_SHOWCASE',
    groupKey: 'DISCOVER',
    groupLabel: 'Khám phá thêm',
    title: 'Ưu đãi theo mùa & Dịp lễ SmartStay',
    subtitle: 'Săn deal chọn lọc bốn mùa — từ kỳ nghỉ biển mùa hè, thu lãng mạn Đà Lạt – Huế đến voucher lễ Tết cộng dồn đặc quyền Hội viên VIP.',
    icon: 'fa-tags',
    heroImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80',
    updatedAt: 'Tháng 12/2026',
    highlights: [
      { icon: 'fa-percent', label: 'Giảm trực tiếp trên sàn', value: 'Lên đến 35%', sub: 'Áp dụng tại các hạng phòng tham gia chiến dịch' },
      { icon: 'fa-ticket', label: 'Kho Mã Voucher', value: 'Lưu 1 chạm', sub: 'Tự động trừ tiền ở bước thanh toán online' },
      { icon: 'fa-crown', label: 'Ưu đãi Hội viên', value: 'VIP Club', sub: 'Chiết khấu cộng thêm từ Silver đến Diamond' }
    ],
    featureGridTitle: 'Bốn mùa ưu đãi nổi bật trên toàn quốc',
    featureCards: [
      { icon: 'fa-seedling', tag: 'Tháng 1 – 3', title: 'Du xuân & Nghỉ dưỡng đầu năm', desc: 'Ưu đãi khách sạn trung tâm Hà Nội, Huế và các khu nghỉ dưỡng suối khoáng, phố cổ.' },
      { icon: 'fa-umbrella-beach', tag: 'Tháng 4 – 8', title: 'Mùa biển Hè & Lễ 30/4 – 1/5', desc: 'Giảm sâu hạng phòng hướng biển tại Đà Nẵng, Nha Trang, Phú Quốc và Hạ Long.' },
      { icon: 'fa-cloud-sun', tag: 'Tháng 9 – 11', title: 'Thu săn mây & Staycation cuối tuần', desc: 'Giá tốt cho villa rừng thông Đà Lạt, homestay boutique và gói đặt sớm 14 ngày.' },
      { icon: 'fa-gifts', tag: 'Tháng 12 & Tết', title: 'Lễ hội cuối năm & Flash Voucher', desc: 'Tung mã ưu đãi giới hạn ngay trên trang chủ và Kho Voucher cho thành viên đăng nhập.' }
    ],
    sections: [
      {
        icon: 'fa-wand-magic-sparkles',
        heading: 'Mẹo kết hợp tối đa 3 tầng ưu đãi khi đặt phòng',
        paragraphs: [
          'Để luôn đặt được mức giá tốt nhất, bạn chỉ cần thực hiện 3 bước đơn giản trước khi thanh toán trực tuyến:'
        ],
        bullets: [
          'Đăng nhập tài khoản SmartStay để tự động kích hoạt quyền lợi chiết khấu hạng hội viên VIP.',
          'Ghé Kho Mã ưu đãi & Voucher để lưu các mã giảm giá sàn và mã riêng của từng khách sạn.',
          'Lọc các hạng phòng có nhãn giảm giá trực tiếp trên trang Tìm kiếm để cộng dồn ưu đãi.'
        ]
      }
    ],
    ctas: [
      { label: 'Mở Kho Mã ưu đãi & Voucher', icon: 'fa-ticket', route: '/profile', queryParams: { tab: 'vouchers' }, primary: true },
      { label: 'Tìm phòng đang giảm giá', icon: 'fa-magnifying-glass', route: '/search' }
    ]
  },
  {
    slug: 'business',
    layout: 'HERO_SHOWCASE',
    groupKey: 'DISCOVER',
    groupLabel: 'Khám phá thêm',
    title: 'SmartStay dành cho Doanh nghiệp',
    subtitle: 'Giải pháp đặt phòng công tác, lưu trú dài hạn cho chuyên gia và đối soát chi phí minh bạch bằng hóa đơn điện tử 100%.',
    icon: 'fa-briefcase',
    heroImage: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1600&q=80',
    updatedAt: 'Tháng 12/2026',
    highlights: [
      { icon: 'fa-file-invoice-dollar', label: 'Chứng từ minh bạch', value: 'Hóa đơn số', sub: 'Tách bạch tiền phòng, minibar & phụ thu' },
      { icon: 'fa-file-signature', label: 'Lưu trú dự án', value: 'Hợp đồng dài hạn', sub: 'Ký kết điện tử theo tháng linh hoạt' },
      { icon: 'fa-headset', label: 'Điều phối ưu tiên', value: 'Hỗ trợ 24/7', sub: 'Xử lý đổi lịch công tác nhanh gọn' }
    ],
    featureGridTitle: 'Giải pháp tối ưu cho đội ngũ đi công tác',
    featureCards: [
      { icon: 'fa-city', title: 'Mạng lưới khách sạn trung tâm', desc: 'Tập trung tại các trục kinh tế trọng điểm Hà Nội, TP.HCM, Đà Nẵng, Huế với vị trí thuận tiện di chuyển.' },
      { icon: 'fa-bolt', title: 'Xác nhận phòng tức thì', desc: 'Đặt và thanh toán online nhanh gọn, nhận ngay mã xác nhận điện tử không cần chờ duyệt thủ công.' },
      { icon: 'fa-chart-pie', title: 'Kiểm soát ngân sách dễ dàng', desc: 'Lịch sử đặt phòng và hóa đơn lưu tập trung giúp bộ phận kế toán đối chiếu cuối tháng trong vài phút.' },
      { icon: 'fa-building-user', title: 'Hợp đồng lưu trú chuyên gia', desc: 'Hỗ trợ thuê căn hộ / phòng dài hạn cho kỹ sư và chuyên gia công tác từ 1 đến 12 tháng.' }
    ],
    sections: [
      {
        icon: 'fa-handshake',
        heading: 'Chính sách hợp tác theo sản lượng đêm phòng',
        paragraphs: [
          'Doanh nghiệp có nhu cầu đặt phòng thường xuyên hoặc tổ chức hội nghị, công tác theo đoàn có thể liên hệ trực tiếp bộ phận Đối tác Doanh nghiệp để được thiết kế gói chiết khấu riêng và hạn mức linh hoạt.'
        ]
      }
    ],
    ctas: [
      { label: 'Tìm khách sạn công tác', icon: 'fa-hotel', route: '/search', queryParams: { propertyType: 'HOTEL' }, primary: true },
      { label: 'Liên hệ tư vấn doanh nghiệp', icon: 'fa-envelope', route: '/info/contact' }
    ]
  },
  {
    slug: 'awards',
    layout: 'HERO_SHOWCASE',
    groupKey: 'DISCOVER',
    groupLabel: 'Khám phá thêm',
    title: 'SmartStay Traveller Review Awards',
    subtitle: 'Giải thưởng thường niên tôn vinh những cơ sở lưu trú xuất sắc dựa trên 100% đánh giá xác thực từ du khách đã hoàn tất kỳ nghỉ.',
    icon: 'fa-award',
    heroImage: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1600&q=80',
    updatedAt: 'Tháng 12/2026',
    highlights: [
      { icon: 'fa-badge-check', label: 'Nguồn đánh giá', value: '100% Đơn thật', sub: 'Chỉ mở đánh giá sau khi khách đã check-out' },
      { icon: 'fa-scale-balanced', label: 'Xếp hạng công bằng', value: 'Bayesian Score', sub: 'Cân bằng giữa điểm số & quy mô lượt đánh giá' },
      { icon: 'fa-star', label: 'Tiêu chuẩn vinh danh', value: '≥ 4.6 / 5.0 ★', sub: 'Duy trì sự hài lòng ổn định xuyên suốt năm' }
    ],
    featureGridTitle: '4 trụ cột chấm điểm từ khách lưu trú thật',
    featureCards: [
      { icon: 'fa-sparkles', title: 'Độ sạch sẽ & Buồng phòng', desc: 'Không gian tinh tươm, chăn ga chuẩn vệ sinh và quy trình dọn phòng bảo trì nhanh chóng.' },
      { icon: 'fa-map-location-dot', title: 'Vị trí & Môi trường xung quanh', desc: 'Thuận tiện di chuyển tới điểm tham quan, không gian yên tĩnh và an ninh đảm bảo.' },
      { icon: 'fa-heart', title: 'Sự hiếu khách & Phục vụ', desc: 'Lễ tân hỗ trợ tận tình, bàn giao nhận phòng đúng giờ và phản hồi chu đáo.' },
      { icon: 'fa-gem', title: 'Giá trị tương xứng trải nghiệm', desc: 'Hình ảnh và tiện nghi thực tế khớp 100% với thông tin niêm yết trên sàn SmartStay.' }
    ],
    sections: [
      {
        icon: 'fa-trophy',
        heading: 'Quyền lợi dành cho cơ sở đạt giải',
        paragraphs: [
          'Các khách sạn, resort và homestay đạt chứng nhận Traveller Review Awards được gắn huy hiệu tin cậy, ưu tiên xuất hiện trong chuyên mục đề xuất biên tập và có cơ hội giới thiệu câu chuyện thương hiệu trên Tạp chí SmartStay.'
        ]
      }
    ],
    ctas: [
      { label: 'Khám phá chỗ nghỉ điểm cao', icon: 'fa-star', route: '/search', primary: true },
      { label: 'Đọc câu chuyện các cơ sở nổi bật', icon: 'fa-newspaper', route: '/blog' }
    ]
  },
  {
    slug: 'travel-agents',
    layout: 'HERO_SHOWCASE',
    groupKey: 'DISCOVER',
    groupLabel: 'Khám phá thêm',
    title: 'SmartStay dành cho Đại lý Du lịch',
    subtitle: 'Tiếp cận nguồn quỹ phòng kiểm duyệt thực tế trên toàn quốc với tồn kho đồng bộ trực tiếp từ lễ tân từng cơ sở.',
    icon: 'fa-route',
    heroImage: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1600&q=80',
    updatedAt: 'Tháng 12/2026',
    featureGridTitle: 'Lợi thế nổi bật cho đơn vị lữ hành & đại lý',
    featureCards: [
      { icon: 'fa-arrows-rotate', title: 'Tồn kho phòng thật realtime', desc: 'Đồng bộ trực tiếp với sơ đồ phòng vật lý của đối tác, giảm thiểu tối đa rủi ro hết phòng đột xuất.' },
      { icon: 'fa-tags', title: 'Giá bán & Ưu đãi minh bạch', desc: 'Cập nhật tức thì bảng giá theo mùa, cuối tuần và chương trình khuyến mãi trên toàn sàn.' },
      { icon: 'fa-book-open', title: 'Kho Cẩm nang & Review trực quan', desc: 'Sử dụng bài viết giới thiệu chi tiết từ chính chủ khách sạn để tư vấn khách hàng nhanh chóng.' },
      { icon: 'fa-headset', title: 'Kênh hỗ trợ xử lý sự cố 24/7', desc: 'Đội ngũ CSKH sàn đồng hành suốt hành trình check-in đến check-out của đoàn khách.' }
    ],
    sections: [
      {
        icon: 'fa-paper-plane',
        heading: 'Kết nối hợp tác cùng SmartStay',
        paragraphs: [
          'Nếu bạn là đại lý du lịch, công ty tổ chức tour hoặc tư vấn viên du lịch tự do, hãy liên hệ với đội ngũ Đối tác của SmartStay để nhận hướng dẫn tài khoản và chính sách đồng hành lâu dài.'
        ]
      }
    ],
    ctas: [
      { label: 'Liên hệ hợp tác Đại lý', icon: 'fa-handshake', route: '/info/contact', primary: true },
      { label: 'Xem danh mục chỗ nghỉ', icon: 'fa-magnifying-glass', route: '/search' }
    ]
  },

  // ==================== 3. ĐIỀU KHOẢN & CHÍNH SÁCH ====================
  {
    slug: 'privacy',
    layout: 'CLEAN_POLICY',
    groupKey: 'LEGAL',
    groupLabel: 'Điều khoản & Chính sách',
    title: 'Chính sách Bảo mật & Quyền riêng tư',
    subtitle: 'Minh bạch hoàn toàn về cách SmartStay thu thập, bảo vệ dữ liệu cá nhân và đảm bảo quyền kiểm soát thông tin của bạn.',
    icon: 'fa-user-lock',
    updatedAt: 'Tháng 12/2026',
    featureGridTitle: '3 cam kết cốt lõi về quyền riêng tư',
    featureCards: [
      { icon: 'fa-ban', title: 'Không bán dữ liệu người dùng', desc: 'SmartStay tuyệt đối không thương mại hóa hay chia sẻ thông tin cá nhân của bạn cho bên thứ ba trái phép.' },
      { icon: 'fa-shield-halved', title: 'Kiểm soát truy cập RBAC', desc: 'Mọi truy cập nội bộ đều bị giới hạn theo vai trò công việc và ghi vết bất biến trong Audit Log.' },
      { icon: 'fa-sliders', title: 'Toàn quyền chủ động', desc: 'Bạn có thể xem, chỉnh sửa hồ sơ cá nhân và đổi mật khẩu bảo mật bất cứ lúc nào.' }
    ],
    sections: [
      {
        icon: 'fa-database',
        heading: '1. Phạm vi dữ liệu được thu thập',
        paragraphs: [
          'Chúng tôi chỉ thu thập thông tin cần thiết để xác nhận đặt phòng, hỗ trợ nhận phòng và tuân thủ quy định khai báo lưu trú: Họ tên, email, số điện thoại, lịch sử chuyến đi và mã định danh User ID 10 chữ số.'
        ]
      },
      {
        icon: 'fa-share-nodes',
        heading: '2. Nguyên tắc chia sẻ tối thiểu cần thiết',
        paragraphs: [
          'Khi bạn đặt phòng thành công, chỉ các thông tin cần thiết cho việc đón tiếp mới được gửi tới đúng cơ sở lưu trú bạn đã lựa chọn. Trợ lý AI công khai trên sàn hoàn toàn không có quyền truy cập vào dữ liệu riêng tư của tài khoản khác.'
        ]
      },
      {
        icon: 'fa-user-check',
        heading: '3. Quyền kiểm tra & Cập nhật dữ liệu',
        paragraphs: [
          'Bạn có thể quản lý hồ sơ, thông báo và mật khẩu trực tiếp tại trang Hồ sơ cá nhân hoặc gửi yêu cầu hỗ trợ riêng tư qua Trung tâm CSKH 24/7.'
        ]
      }
    ],
    ctas: [
      { label: 'Quản lý Hồ sơ & Bảo mật', icon: 'fa-user-shield', route: '/profile', queryParams: { tab: 'security' }, primary: true },
      { label: 'Trung tâm thông tin bảo mật', icon: 'fa-shield-halved', route: '/info/security-center' }
    ]
  },
  {
    slug: 'terms',
    layout: 'CLEAN_POLICY',
    groupKey: 'LEGAL',
    groupLabel: 'Điều khoản & Chính sách',
    title: 'Điều khoản Dịch vụ SmartStay',
    subtitle: 'Khung quy định minh bạch điều chỉnh quyền và trách nhiệm giữa SmartStay, Khách hàng đặt phòng và Đối tác Cơ sở lưu trú.',
    icon: 'fa-file-contract',
    updatedAt: 'Tháng 12/2026',
    featureGridTitle: 'Tóm tắt nhanh các quy định chính',
    featureCards: [
      { icon: 'fa-qrcode', title: 'Thanh toán Online 100%', desc: 'Đơn phòng được giữ ngay khi giao dịch trực tuyến qua VietQR / VNPay / MoMo xác nhận thành công.' },
      { icon: 'fa-clock', title: 'Giờ Check-in / Check-out', desc: 'Khung giờ tiêu chuẩn (mặc định 14:00 – 12:00) hiển thị rõ theo cấu hình từng cơ sở trước khi đặt.' },
      { icon: 'fa-rotate-left', title: 'Bảo vệ quyền hoàn tiền', desc: 'Hỗ trợ khiếu nại và hoàn tiền minh bạch khi phòng không đúng mô tả hoặc bị hủy sau thanh toán.' }
    ],
    sections: [
      {
        icon: 'fa-building-circle-check',
        heading: '1. Vai trò của nền tảng SmartStay',
        paragraphs: [
          'SmartStay cung cấp hạ tầng công nghệ kết nối khách hàng với các cơ sở lưu trú đã được phê duyệt, đồng thời cung cấp công cụ thanh toán trực tuyến và kênh đối soát hỗ trợ khách hàng 24/7.'
        ]
      },
      {
        icon: 'fa-calendar-check',
        heading: '2. Quy định đặt phòng, hủy phòng & hoàn tiền',
        paragraphs: [
          'Mọi điều kiện về giá phòng, mã voucher áp dụng, chính sách hủy và phụ thu đều được công khai rõ trước bước xác nhận thanh toán.'
        ],
        bullets: [
          'Khách hàng có trách nhiệm cung cấp thông tin liên hệ chính xác và tuân thủ nội quy cơ sở lưu trú.',
          'Chủ cơ sở có trách nhiệm bàn giao đúng hạng phòng, đúng tình trạng sạch sẽ và không tự ý thu thêm phí ngoài thỏa thuận.'
        ]
      },
      {
        icon: 'fa-gavel',
        heading: '3. Tài khoản & Xử lý vi phạm',
        paragraphs: [
          'Các tài khoản có hành vi gian lận thanh toán, đăng thông tin sai sự thật hoặc vi phạm nghiêm trọng tiêu chuẩn cộng đồng có thể bị tạm khóa hoặc chấm dứt quyền hoạt động để bảo vệ hệ sinh thái.'
        ]
      }
    ],
    ctas: [
      { label: 'Quy trình Giải quyết tranh chấp', icon: 'fa-scale-balanced', route: '/info/partner-dispute', primary: true },
      { label: 'Liên hệ CSKH SmartStay', icon: 'fa-headset', route: '/support' }
    ]
  },
  {
    slug: 'accessibility',
    layout: 'CLEAN_POLICY',
    groupKey: 'LEGAL',
    groupLabel: 'Điều khoản & Chính sách',
    title: 'Chính sách về Khả năng Tiếp cận',
    subtitle: 'Xây dựng giao diện rõ nét, tương phản cao và thân thiện để mọi du khách đều có thể tìm kiếm và đặt phòng dễ dàng.',
    icon: 'fa-universal-access',
    updatedAt: 'Tháng 12/2026',
    featureGridTitle: 'Các cải tiến khả năng tiếp cận đang hoạt động',
    featureCards: [
      { icon: 'fa-circle-half-stroke', title: 'Chế độ Sáng & Tối chuẩn WCAG', desc: 'Tối ưu độ tương phản chữ và nền trên toàn bộ trang chủ, tìm kiếm, tạp chí và các cổng quản trị.' },
      { icon: 'fa-text-height', title: 'Tùy chỉnh cỡ chữ A- / A+', desc: 'Cho phép tăng giảm kích thước chữ trực tiếp khi đọc bài báo và cẩm nang du lịch.' },
      { icon: 'fa-mobile-screen', title: 'Tương thích đa thiết bị', desc: 'Bố cục tự động thích ứng mượt mà từ màn hình máy tính rộng đến máy tính bảng và điện thoại.' },
      { icon: 'fa-comment-dots', title: 'Điều hướng bằng Trợ lý AI', desc: 'Chỉ cần gõ câu hỏi tự nhiên để AI gợi ý và mở nhanh đúng trang bạn cần.' }
    ],
    sections: [
      {
        icon: 'fa-ear-listen',
        heading: 'Lắng nghe góp ý từ mọi người dùng',
        paragraphs: [
          'Chúng tôi liên tục rà soát trải nghiệm thao tác bàn phím, độ rõ của biểu mẫu và thông báo trạng thái. Nếu bạn gặp bất kỳ trở ngại nào khi sử dụng SmartStay, hãy gửi phản hồi ngay để đội ngũ sản phẩm khắc phục sớm nhất.'
        ]
      }
    ],
    ctas: [
      { label: 'Gửi góp ý trải nghiệm', icon: 'fa-comments', route: '/support', primary: true }
    ]
  },
  {
    slug: 'partner-dispute',
    layout: 'STEP_PROCESS',
    groupKey: 'LEGAL',
    groupLabel: 'Điều khoản & Chính sách',
    title: 'Quy trình Giải quyết Tranh chấp & Khiếu nại',
    subtitle: 'Cơ chế đối soát 3 bên minh bạch theo thời gian thực giữa Khách hàng, Chủ cơ sở lưu trú và Chuyên viên CSKH SmartStay.',
    icon: 'fa-scale-balanced',
    updatedAt: 'Tháng 12/2026',
    highlights: [
      { icon: 'fa-comments', label: 'Tiếp nhận tức thì', value: 'Chat Realtime', sub: 'Gắn trực tiếp mã đơn #BK & cơ sở liên quan' },
      { icon: 'fa-magnifying-glass-chart', label: 'Đối soát khách quan', value: '3 Bên', sub: 'Dựa trên chứng từ thanh toán & Audit Log' },
      { icon: 'fa-money-bill-transfer', label: 'Hoàn tiền online', value: 'Rõ ràng', sub: 'Cập nhật trạng thái xử lý ngay trong khung chat' }
    ],
    stepsTitle: 'Quy trình 3 bước xử lý khiếu nại & hoàn tiền',
    steps: [
      { step: '01', icon: 'fa-paper-plane', title: 'Gửi yêu cầu trực tuyến', desc: 'Mở khung Khiếu nại từ đơn đặt phòng của bạn hoặc Trung tâm CSKH, nêu ngắn gọn vấn đề gặp phải (hủy phòng sau thanh toán, chất lượng không đúng mô tả...).' },
      { step: '02', icon: 'fa-user-check', title: 'Chuyên viên sàn xác minh', desc: 'Nhân viên CSKH tiếp nhận realtime, kiểm tra biên lai thanh toán online, đối chiếu lịch sử phòng và làm việc trực tiếp với chủ cơ sở.' },
      { step: '03', icon: 'fa-circle-check', title: 'Chốt phương án & Hoàn tiền', desc: 'Thực hiện hoàn tiền online hoặc hỗ trợ sắp xếp phương án lưu trú phù hợp và gửi xác nhận hoàn tất ngay trên phiên chat.' }
    ],
    sections: [
      {
        icon: 'fa-shield-halved',
        heading: 'Cam kết công bằng cho cả Khách hàng & Đối tác',
        paragraphs: [
          'Mọi quyết định giải quyết tranh chấp đều căn cứ vào dữ liệu giao dịch xác thực, hình ảnh thực tế và điều khoản đã công bố nhằm bảo vệ quyền lợi chính đáng của cả hai phía.'
        ]
      }
    ],
    ctas: [
      { label: 'Gửi Khiếu nại / Hoàn tiền ngay', icon: 'fa-comments', route: '/support', queryParams: { new: '1', type: 'REFUND_CLAIM' }, primary: true },
      { label: 'Xem Đơn đặt phòng của tôi', icon: 'fa-suitcase-rolling', route: '/profile', queryParams: { tab: 'bookings' } }
    ]
  },
  {
    slug: 'modern-slavery',
    layout: 'CLEAN_POLICY',
    groupKey: 'LEGAL',
    groupLabel: 'Điều khoản & Chính sách',
    title: 'Chính sách Chống Lao động Cưỡng bức',
    subtitle: 'Cam kết không khoan nhượng trước mọi hình thức bóc lột lao động, lao động cưỡng bức và vi phạm chuẩn mực nhân đạo trong ngành du lịch.',
    icon: 'fa-hand-holding-heart',
    updatedAt: 'Tháng 12/2026',
    featureGridTitle: '3 trụ cột thực thi cam kết',
    featureCards: [
      { icon: 'fa-file-shield', title: 'Kiểm duyệt hồ sơ đối tác', desc: 'Xác minh tư cách pháp lý và thông tin chủ sở hữu trước khi kích hoạt mở bán trên sàn.' },
      { icon: 'fa-scale-balanced', title: 'Tuân thủ luật lao động', desc: 'Yêu cầu môi trường làm việc tự nguyện, minh bạch và tôn trọng quyền lợi người lao động.' },
      { icon: 'fa-flag', title: 'Kênh tiếp nhận phản ánh', desc: 'Xử lý nghiêm và chấm dứt hợp tác ngay lập tức nếu phát hiện hành vi vi phạm nghiêm trọng.' }
    ],
    sections: [
      {
        icon: 'fa-heart-pulse',
        heading: 'Trách nhiệm chung trong chuỗi cung ứng lưu trú',
        paragraphs: [
          'SmartStay tin rằng một ngành du lịch phát triển bền vững phải bắt đầu từ sự tôn trọng phẩm giá và quyền tự do lao động của từng nhân viên khách sạn, buồng phòng và đối tác vận hành.'
        ]
      }
    ],
    ctas: [
      { label: 'Chính sách Quyền con người', icon: 'fa-people-group', route: '/info/human-rights', primary: true },
      { label: 'Hướng dẫn & Báo cáo nội dung', icon: 'fa-flag', route: '/info/content-guidelines' }
    ]
  },
  {
    slug: 'human-rights',
    layout: 'CLEAN_POLICY',
    groupKey: 'LEGAL',
    groupLabel: 'Điều khoản & Chính sách',
    title: 'Chính sách về Quyền Con người',
    subtitle: 'Xây dựng cộng đồng lưu trú cởi mở, bình đẳng, tôn trọng sự đa dạng văn hóa và an toàn cho mọi du khách.',
    icon: 'fa-people-group',
    updatedAt: 'Tháng 12/2026',
    featureGridTitle: 'Giá trị nhân văn chúng tôi bảo vệ',
    featureCards: [
      { icon: 'fa-handshake-angle', title: 'Bình đẳng & Không phân biệt', desc: 'Mọi du khách đều được đón tiếp công bằng, tôn trọng bất kể nguồn gốc, giới tính hay văn hóa.' },
      { icon: 'fa-house-lock', title: 'An toàn & Riêng tư tuyệt đối', desc: 'Bảo vệ an toàn cá nhân và không gian riêng tư của khách hàng trong suốt thời gian lưu trú.' },
      { icon: 'fa-earth-asia', title: 'Tôn trọng cộng đồng sở tại', desc: 'Khuyến khích du lịch có trách nhiệm, bảo tồn di sản và mang lại lợi ích thiết thực cho địa phương.' }
    ],
    sections: [
      {
        icon: 'fa-shield',
        heading: 'Chuẩn mực ứng xử trên toàn nền tảng',
        paragraphs: [
          'Mọi hành vi quấy rối, phân biệt đối xử hoặc xâm phạm quyền riêng tư tại cơ sở lưu trú hay trên kênh trao đổi trực tuyến đều không được chấp nhận và sẽ bị xử lý kịp thời qua bộ phận CSKH.'
        ]
      }
    ],
    ctas: [
      { label: 'Du lịch bền vững cùng SmartStay', icon: 'fa-leaf', route: '/info/sustainability', primary: true },
      { label: 'Liên hệ Trung tâm CSKH', icon: 'fa-headset', route: '/support' }
    ]
  },

  // ==================== 4. DÀNH CHO ĐỐI TÁC ====================
  {
    slug: 'partner-help',
    layout: 'STEP_PROCESS',
    groupKey: 'PARTNER',
    groupLabel: 'Dành cho đối tác',
    title: 'Trung tâm Trợ giúp Đối tác (Chủ cơ sở)',
    subtitle: 'Khởi động và vận hành cơ sở lưu trú trơn tru với hệ sinh thái 15 module PMS tích hợp sẵn Sàn OTA trên SmartStay Agent Portal.',
    icon: 'fa-hotel',
    updatedAt: 'Tháng 12/2026',
    highlights: [
      { icon: 'fa-layer-group', label: 'Quản trị toàn diện', value: '15 Module PMS', sub: 'Sơ đồ phòng, Lễ tân, Buồng phòng, Sổ quỹ & Nhân sự' },
      { icon: 'fa-robot', label: 'Tự động hóa vận hành', value: 'Auto-Job', sub: 'Tự gán phòng online, hủy No-Show & Check-out' },
      { icon: 'fa-rocket', label: 'Tăng trưởng công suất', value: 'Boost & PR', sub: 'Đẩy tin SearchBoost & Đăng bài báo lên Blog sàn' }
    ],
    stepsTitle: '4 bước đưa chỗ nghỉ của bạn lên sàn SmartStay',
    steps: [
      { step: '01', icon: 'fa-user-plus', title: 'Đăng ký hồ sơ Chủ cơ sở', desc: 'Tạo hồ sơ đối tác mới hoặc nâng cấp từ tài khoản hiện tại để Admin sàn thẩm định và kích hoạt.' },
      { step: '02', icon: 'fa-door-open', title: 'Thiết lập Hạng phòng & Sơ đồ', desc: 'Khai báo hạng phòng, số phòng vật lý, tiện nghi, hình ảnh chất lượng và bảng giá linh hoạt.' },
      { step: '03', icon: 'fa-globe', title: 'Mở bán lên Sàn OTA & Bật Auto-Job', desc: 'Đăng bán hạng phòng lên trang tìm kiếm SmartStay và bật tự động gán phòng khi có khách đặt online.' },
      { step: '04', icon: 'fa-chart-line', title: 'Vận hành & Tăng tốc doanh thu', desc: 'Phân quyền nhân viên, theo dõi sổ quỹ thu chi, đẩy tin SearchBoost và viết bài PR quảng bá trên Tạp chí.' }
    ],
    featureGridTitle: 'Bộ công cụ vận hành nổi bật trong Agent Portal',
    featureCards: [
      { icon: 'fa-th-large', title: 'Sơ đồ phòng trực quan', desc: 'Cập nhật nhanh trạng thái Trống, Đã đặt, Đang ở, Cần dọn dẹp và nhận/trả phòng chỉ với 1 chạm.' },
      { icon: 'fa-broom', title: 'Buồng phòng & Bảo trì thông minh', desc: 'Tạo lệnh dọn phòng, báo hỏng thiết bị và tra cứu lịch sử hoàn thành theo nhân viên, theo ngày.' },
      { icon: 'fa-wallet', title: 'Sổ quỹ & Đối soát công nợ', desc: 'Ghi nhận thu chi minh bạch, tự động hạch toán đơn đặt phòng, dịch vụ minibar và quyết toán sàn.' },
      { icon: 'fa-newspaper', title: 'Bài báo PR & Tin tức thương hiệu', desc: 'Tự thiết kế bài viết dạng block sống động giới thiệu khách sạn và điểm đến xung quanh lên trang Blog.' }
    ],
    sections: [],
    ctas: [
      { label: 'Đăng nhập Agent Portal', icon: 'fa-right-to-bracket', route: '/agent', primary: true },
      { label: 'Đăng chỗ nghỉ ngay', icon: 'fa-hotel', route: '/auth/register/host/step-1' }
    ]
  },
  {
    slug: 'affiliate-partner',
    layout: 'STEP_PROCESS',
    groupKey: 'PARTNER',
    groupLabel: 'Dành cho đối tác',
    title: 'Trở thành Đối tác Phân phối SmartStay',
    subtitle: 'Biến nội dung du lịch, blog cá nhân và cộng đồng review của bạn thành nguồn thu nhập bền vững cùng SmartStay.',
    icon: 'fa-handshake',
    updatedAt: 'Tháng 12/2026',
    stepsTitle: '3 bước tham gia mạng lưới phân phối',
    steps: [
      { step: '01', icon: 'fa-file-pen', title: 'Gửi thông tin kênh truyền thông', desc: 'Chia sẻ website, blog du lịch, fanpage hoặc cộng đồng của bạn với đội ngũ Đối tác SmartStay.' },
      { step: '02', icon: 'fa-link', title: 'Kết nối danh mục & Nội dung', desc: 'Giới thiệu các khách sạn, resort, homestay chất lượng và cẩm nang điểm đến tới độc giả của bạn.' },
      { step: '03', icon: 'fa-coins', title: 'Theo dõi hiệu quả & Đối soát', desc: 'Ghi nhận lượt đặt phòng hoàn tất rõ ràng và nhận thanh toán đối soát định kỳ minh bạch.' }
    ],
    featureGridTitle: 'Vì sao các nhà sáng tạo nội dung chọn SmartStay?',
    featureCards: [
      { icon: 'fa-bolt', title: 'Tỷ lệ chuyển đổi cao', desc: 'Giao diện đặt phòng hiện đại, thanh toán online tức thì giúp khách chốt đơn nhanh chóng.' },
      { icon: 'fa-hotel', title: 'Chỗ nghỉ kiểm duyệt thật', desc: 'Danh mục khách sạn, homestay, villa uy tín tại các điểm du lịch được yêu thích nhất Việt Nam.' },
      { icon: 'fa-newspaper', title: 'Cộng hưởng Tạp chí SmartStay', desc: 'Cơ hội hợp tác biên tập và đồng xuất bản cẩm nang trải nghiệm điểm đến.' }
    ],
    sections: [],
    ctas: [
      { label: 'Liên hệ đăng ký Đối tác', icon: 'fa-envelope', route: '/info/contact', primary: true },
      { label: 'Đăng ký Chủ cơ sở lưu trú', icon: 'fa-hotel', route: '/auth/register/host/step-1' }
    ]
  },

  // ==================== 5. VỀ CHÚNG TÔI ====================
  {
    slug: 'about',
    layout: 'HERO_SHOWCASE',
    groupKey: 'ABOUT',
    groupLabel: 'Về SmartStay',
    title: 'Về SmartStay',
    subtitle: 'Kiến tạo trải nghiệm đặt phòng minh bạch cho du khách và nền tảng quản trị khách sạn thế hệ mới cho hàng nghìn cơ sở lưu trú tại Việt Nam.',
    icon: 'fa-building',
    heroImage: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1600&q=80',
    updatedAt: 'Tháng 12/2026',
    highlights: [
      { icon: 'fa-sitemap', label: 'Hệ sinh thái đồng nhất', value: '3 Cổng', sub: 'Khách hàng · Agent Portal · Admin Control' },
      { icon: 'fa-microchip', label: 'Nền tảng công nghệ', value: 'Microservices', sub: 'Realtime SSE, AI Concierge & Auto-Job' },
      { icon: 'fa-circle-check', label: 'Giá trị cốt lõi', value: '100% Minh bạch', sub: 'Phòng thật, giá thật, đánh giá xác thực' }
    ],
    featureGridTitle: 'Điều làm nên sự khác biệt của SmartStay',
    featureCards: [
      { icon: 'fa-magnifying-glass-location', title: 'Khám phá thông minh', desc: 'Xếp hạng điểm đến thịnh hành dựa trên dữ liệu đặt phòng thực tế và trợ lý AI tìm phòng + cẩm nang 24/7.' },
      { icon: 'fa-qrcode', title: 'Thanh toán 100% trực tuyến', desc: 'Mọi đơn phòng được xác nhận ngay lập tức, đi kèm quy trình bảo vệ hoàn tiền minh bạch.' },
      { icon: 'fa-hotel', title: 'Sức mạnh cho Chủ cơ sở', desc: 'Kết nối trực tiếp PMS vận hành lễ tân, buồng phòng, sổ quỹ với kênh bán hàng OTA không độ trễ.' },
      { icon: 'fa-headset', title: 'Đồng hành thời gian thực', desc: 'Trung tâm CSKH chat trực tuyến kết nối ngay với chuyên viên sàn bất cứ khi nào bạn cần.' }
    ],
    sections: [
      {
        icon: 'fa-compass',
        heading: 'Tầm nhìn dài hạn tại thị trường Việt Nam',
        paragraphs: [
          'SmartStay hướng tới trở thành nền tảng lưu trú tin cậy hàng đầu — nơi mỗi du khách tìm thấy không gian nghỉ dưỡng đúng kỳ vọng và mỗi chủ khách sạn, homestay đều sở hữu công cụ công nghệ hiện đại ngang tầm quốc tế.'
        ]
      }
    ],
    ctas: [
      { label: 'Chúng tôi hoạt động như thế nào', icon: 'fa-gears', route: '/info/how-we-work', primary: true },
      { label: 'Khám phá phòng trống ngay', icon: 'fa-magnifying-glass', route: '/search' }
    ]
  },
  {
    slug: 'how-we-work',
    layout: 'STEP_PROCESS',
    groupKey: 'ABOUT',
    groupLabel: 'Về SmartStay',
    title: 'Chúng tôi Hoạt động như thế nào',
    subtitle: 'Giải thích minh bạch cách SmartStay xếp hạng điểm đến, hiển thị kết quả tìm kiếm, xử lý thanh toán online và bảo vệ kỳ nghỉ của bạn.',
    icon: 'fa-gears',
    updatedAt: 'Tháng 12/2026',
    stepsTitle: 'Vòng đời một đơn đặt phòng minh bạch trên SmartStay',
    steps: [
      { step: '01', icon: 'fa-magnifying-glass', title: 'Tìm kiếm & Xếp hạng rõ ràng', desc: 'Ở chế độ mặc định, các phòng có gói quảng bá hợp lệ (SearchBoost) hiển thị ưu tiên, tiếp theo là thứ hạng tự nhiên theo lượt đặt & điểm Bayesian. Khi bạn chọn lọc/sắp xếp theo giá hay sao, kết quả luôn tuân thủ 100% bộ lọc của bạn.' },
      { step: '02', icon: 'fa-qrcode', title: 'Đặt phòng & Thanh toán 100% Online', desc: 'Giá phòng, chiết khấu VIP và mã voucher được cộng trừ rõ ràng trước khi bạn quét VietQR / VNPay / MoMo.' },
      { step: '03', icon: 'fa-key', title: 'Tự động giữ phòng tại Lễ tân', desc: 'Hệ thống Auto-Job tự động gán phòng trống thật trên Sơ đồ phòng của khách sạn và gửi xác nhận điện tử ngay cho bạn.' },
      { step: '04', icon: 'fa-star', title: 'Lưu trú, Hỗ trợ & Đánh giá thật', desc: 'CSKH 24/7 đồng hành suốt chuyến đi; sau khi trả phòng, bạn có thể chấm điểm xác thực góp phần xây dựng cộng đồng minh bạch.' }
    ],
    sections: [
      {
        icon: 'fa-fire-flame-curved',
        heading: 'Cách tính “Địa điểm đang thịnh hành” trên Trang chủ',
        paragraphs: [
          '4 điểm đến thịnh hành trên trang chủ được hệ thống SmartTrend tổng hợp hoàn toàn từ dữ liệu đặt phòng thực tế tại từng tỉnh thành, đi kèm mức giá khởi điểm tốt nhất hiện có.'
        ],
        callout: 'SmartStay không can thiệp thủ công làm sai lệch điểm đánh giá của khách hàng. Mọi đánh giá hiển thị đều xuất phát từ đơn đặt phòng đã hoàn tất.'
      }
    ],
    ctas: [
      { label: 'Trải nghiệm tìm kiếm phòng', icon: 'fa-magnifying-glass', route: '/search', primary: true },
      { label: 'Xem Traveller Review Awards', icon: 'fa-award', route: '/info/awards' }
    ]
  },
  {
    slug: 'sustainability',
    layout: 'HERO_SHOWCASE',
    groupKey: 'ABOUT',
    groupLabel: 'Về SmartStay',
    title: 'Du lịch Bền vững cùng SmartStay',
    subtitle: 'Chung tay số hóa vận hành không giấy tờ, lan tỏa các khu nghỉ dưỡng xanh và gìn giữ vẻ đẹp tự nhiên tại mọi điểm đến Việt Nam.',
    icon: 'fa-leaf',
    heroImage: 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1600&q=80',
    updatedAt: 'Tháng 12/2026',
    highlights: [
      { icon: 'fa-file-circle-check', label: 'Vận hành không giấy', value: 'Paperless', sub: 'Xác nhận, hóa đơn & hợp đồng 100% điện tử' },
      { icon: 'fa-tree', label: 'Nghỉ dưỡng sinh thái', value: 'Eco Spotlight', sub: 'Ưu tiên giới thiệu homestay & resort xanh' },
      { icon: 'fa-bolt', label: 'Tiết kiệm tài nguyên', value: 'Smart Ops', sub: 'Điều phối buồng phòng & năng lượng tối ưu' }
    ],
    featureGridTitle: '4 hành động thiết thực vì du lịch xanh',
    featureCards: [
      { icon: 'fa-receipt', title: '100% Chứng từ điện tử', desc: 'Loại bỏ hoàn toàn phiếu xác nhận giấy và hợp đồng in ấn cồng kềnh bằng xác thực số.' },
      { icon: 'fa-seedling', title: 'Tôn vinh điểm đến sinh thái', desc: 'Đưa câu chuyện các khu nghỉ dưỡng gần gũi thiên nhiên tại Đà Lạt, Phú Quốc, Huế đến gần hơn với du khách.' },
      { icon: 'fa-droplet', title: 'Giảm nhựa dùng một lần', desc: 'Khuyến khích đối tác chuyển sang vật dụng thân thiện môi trường và quản lý điện nước hiệu quả.' },
      { icon: 'fa-people-carry-box', title: 'Ủng hộ kinh tế địa phương', desc: 'Kết nối trực tiếp du khách với các homestay bản địa và doanh nghiệp lưu trú vừa và nhỏ.' }
    ],
    sections: [],
    ctas: [
      { label: 'Đọc câu chuyện nghỉ dưỡng xanh', icon: 'fa-newspaper', route: '/blog', primary: true },
      { label: 'Khám phá Homestay thiên nhiên', icon: 'fa-tree', route: '/search', queryParams: { propertyType: 'HOMESTAY' } }
    ]
  },
  {
    slug: 'press',
    layout: 'CONTACT_HUB',
    groupKey: 'ABOUT',
    groupLabel: 'Về SmartStay',
    title: 'Truyền thông & Báo chí',
    subtitle: 'Tài nguyên thông tin chính thức, dữ liệu xu hướng lưu trú và đầu mối liên hệ dành cho phóng viên, báo chí và đối tác truyền thông.',
    icon: 'fa-bullhorn',
    updatedAt: 'Tháng 12/2026',
    featureGridTitle: 'Đầu mối & Tài nguyên truyền thông',
    featureCards: [
      { icon: 'fa-newspaper', tag: 'Báo chí', title: 'Ban Biên tập & Tin tức', desc: 'Cung cấp thông cáo báo chí, xu hướng du lịch theo mùa và bài viết chuyên sâu. Liên hệ: editorial@smartstay.vn' },
      { icon: 'fa-palette', tag: 'Thương hiệu', title: 'Bộ nhận diện SmartStay', desc: 'Logo chuẩn định dạng vector, bảng màu Calm Luxury và hướng dẫn sử dụng thương hiệu. Liên hệ: press@smartstay.vn' },
      { icon: 'fa-microphone-lines', tag: 'Phỏng vấn', title: 'Đại diện sản phẩm & Công nghệ', desc: 'Kết nối chia sẻ góc nhìn về chuyển đổi số ngành khách sạn, AI du lịch và thanh toán online tại Việt Nam.' }
    ],
    sections: [
      {
        icon: 'fa-book-open',
        heading: 'Theo dõi ấn phẩm chính thức trên SmartStay Journal',
        paragraphs: [
          'Tất cả tin tức mới nhất về tính năng sản phẩm, báo cáo điểm đến thịnh hành và bài viết giới thiệu từ đối tác đều được xuất bản công khai tại chuyên mục Tin tức & Cẩm nang SmartStay.'
        ]
      }
    ],
    ctas: [
      { label: 'Đọc Tạp chí & Tin tức SmartStay', icon: 'fa-newspaper', route: '/blog', primary: true },
      { label: 'Liên hệ công ty', icon: 'fa-address-book', route: '/info/contact' }
    ]
  },
  {
    slug: 'careers',
    layout: 'CONTACT_HUB',
    groupKey: 'ABOUT',
    groupLabel: 'Về SmartStay',
    title: 'Cơ hội Việc làm tại SmartStay',
    subtitle: 'Gia nhập đội ngũ kỹ sư, nhà thiết kế sản phẩm và chuyên gia vận hành đang xây dựng nền tảng lưu trú hiện đại cho hàng triệu chuyến đi.',
    icon: 'fa-user-tie',
    updatedAt: 'Tháng 12/2026',
    highlights: [
      { icon: 'fa-code', label: 'Công nghệ hiện đại', value: 'Java 17 · Angular', sub: 'Kiến trúc Microservices & AI thực chiến' },
      { icon: 'fa-laptop-house', label: 'Làm việc linh hoạt', value: 'Hybrid', sub: 'Tập trung hiệu quả và chất lượng sản phẩm' },
      { icon: 'fa-plane-departure', label: 'Đặc quyền du lịch', value: 'Travel Credit', sub: 'Trợ cấp trải nghiệm lưu trú hàng năm' }
    ],
    featureGridTitle: 'Các vị trí đang mở tuyển',
    featureCards: [
      { icon: 'fa-server', tag: 'Hà Nội · Full-time', title: 'Senior Backend Engineer (Java / Spring Boot)', desc: 'Phát triển hệ thống microservices đặt phòng, thanh toán online, đối soát sổ quỹ và tối ưu PostgreSQL.' },
      { icon: 'fa-wand-magic-sparkles', tag: 'Hà Nội / Remote', title: 'Senior Frontend Engineer (Angular / TypeScript)', desc: 'Xây dựng Design System tinh gọn, trải nghiệm tìm kiếm siêu mượt và cổng quản trị doanh nghiệp.' },
      { icon: 'fa-handshake', tag: 'Đà Nẵng / TP.HCM', title: 'Partner Growth & Hospitality Specialist', desc: 'Đồng hành cùng chủ khách sạn, resort và homestay trong quá trình chuyển đổi số & tối ưu doanh thu OTA.' },
      { icon: 'fa-headset', tag: 'Toàn quốc · Theo ca', title: 'Chuyên viên CSKH & Điều phối 24/7', desc: 'Hỗ trợ khách hàng realtime, xử lý khiếu nại công bằng và nâng cao chỉ số hài lòng chuyến đi.' }
    ],
    sections: [
      {
        icon: 'fa-paper-plane',
        heading: 'Cách thức ứng tuyển nhanh',
        paragraphs: [
          'Gửi CV hoặc đường dẫn GitHub / Portfolio của bạn tới địa chỉ careers@smartstay.vn kèm tiêu đề vị trí quan tâm. Đội ngũ Tuyển dụng cam kết phản hồi trong vòng 3 ngày làm việc.'
        ]
      }
    ],
    ctas: [
      { label: 'Tìm hiểu thêm về SmartStay', icon: 'fa-building', route: '/info/about', primary: true },
      { label: 'Liên hệ công ty', icon: 'fa-envelope', route: '/info/contact' }
    ]
  },
  {
    slug: 'investors',
    layout: 'CONTACT_HUB',
    groupKey: 'ABOUT',
    groupLabel: 'Về SmartStay',
    title: 'Quan hệ Cổ đông & Quản trị Doanh nghiệp',
    subtitle: 'Tầm nhìn tăng trưởng bền vững, mô hình doanh thu kép OTA + PMS và chuẩn mực quản trị tài chính minh bạch.',
    icon: 'fa-chart-line',
    updatedAt: 'Tháng 12/2026',
    highlights: [
      { icon: 'fa-cubes', label: 'Mô hình kinh doanh', value: 'OTA + SaaS PMS', sub: 'Doanh thu giao dịch kết hợp dịch vụ đối tác' },
      { icon: 'fa-shield-halved', label: 'Quản trị nội bộ', value: 'RBAC & Audit', sub: 'Kiểm soát phân quyền & đối soát tự động' },
      { icon: 'fa-envelope-open-text', label: 'Đầu mối IR', value: 'ir@smartstay.vn', sub: 'Kênh thông tin chính thức cho nhà đầu tư' }
    ],
    featureGridTitle: '3 động lực tăng trưởng của SmartStay',
    featureCards: [
      { icon: 'fa-globe', title: 'Tăng trưởng giao dịch OTA', desc: 'Tối ưu trải nghiệm đặt phòng online 100%, thuật toán xếp hạng dữ liệu thực và hội viên VIP giữ chân khách quay lại.' },
      { icon: 'fa-hotel', title: 'Gắn kết đối tác bằng PMS', desc: 'Cung cấp trọn bộ 15 module vận hành miễn phí/linh hoạt giúp chủ cơ sở gắn bó lâu dài trên một nền tảng duy nhất.' },
      { icon: 'fa-bullhorn', title: 'Dịch vụ quảng bá giá trị cao', desc: 'Các gói SearchBoost đẩy hạng tìm kiếm và dịch vụ xuất bản bài báo PR thương hiệu trên Blog sàn.' }
    ],
    sections: [],
    ctas: [
      { label: 'Về SmartStay', icon: 'fa-building', route: '/info/about', primary: true },
      { label: 'Liên hệ công ty', icon: 'fa-address-book', route: '/info/contact' }
    ]
  },
  {
    slug: 'contact',
    layout: 'CONTACT_HUB',
    groupKey: 'ABOUT',
    groupLabel: 'Về SmartStay',
    title: 'Liên hệ Công ty SmartStay',
    subtitle: 'Kết nối nhanh nhất với đội ngũ Chăm sóc Khách hàng 24/7, bộ phận Đối tác Chủ cơ sở hoặc văn phòng điều hành tại 3 miền.',
    icon: 'fa-address-book',
    updatedAt: 'Tháng 12/2026',
    highlights: [
      { icon: 'fa-phone-volume', label: 'Hotline CSKH 24/7', value: '1900 6868', sub: 'Hỗ trợ đặt phòng, khiếu nại & hoàn tiền' },
      { icon: 'fa-envelope', label: 'Email Khách hàng', value: 'support@smartstay.vn', sub: 'Phản hồi nhanh trong ngày làm việc' },
      { icon: 'fa-handshake', label: 'Email Đối tác', value: 'partners@smartstay.vn', sub: 'Khách sạn, đại lý & doanh nghiệp' }
    ],
    featureGridTitle: 'Hệ thống văn phòng SmartStay Việt Nam',
    featureCards: [
      { icon: 'fa-location-dot', tag: 'Trụ sở chính', title: 'Văn phòng Hà Nội', desc: 'Tầng 12, Tòa nhà Công nghệ SmartStay, Quận Cầu Giấy, Hà Nội · Thứ 2 – Thứ 6 (08:30 – 18:00).' },
      { icon: 'fa-location-dot', tag: 'Miền Trung', title: 'Văn phòng Đà Nẵng', desc: 'Khu vực Hải Châu – Mỹ Khê, TP. Đà Nẵng · Trung tâm hỗ trợ đối tác du lịch miền Trung.' },
      { icon: 'fa-location-dot', tag: 'Miền Nam', title: 'Văn phòng TP. Hồ Chí Minh', desc: 'Quận 1, TP. Hồ Chí Minh · Phát triển đối tác doanh nghiệp, đại lý và trải nghiệm khách hàng.' }
    ],
    sections: [
      {
        icon: 'fa-comments',
        heading: 'Cần hỗ trợ đơn đặt phòng ngay lập tức?',
        paragraphs: [
          'Để được chuyên viên xử lý nhanh nhất không cần chờ đợi qua email, hãy mở Trung tâm CSKH Trực tuyến ngay trên SmartStay để chat realtime trực tiếp với bộ phận hỗ trợ.'
        ]
      }
    ],
    ctas: [
      { label: 'Chat CSKH trực tuyến 24/7', icon: 'fa-headset', route: '/support', primary: true },
      { label: 'Trợ giúp Đối tác Chủ cơ sở', icon: 'fa-hotel', route: '/info/partner-help' }
    ]
  },
  {
    slug: 'content-guidelines',
    layout: 'TRUST_SECURITY',
    groupKey: 'ABOUT',
    groupLabel: 'Về SmartStay',
    title: 'Hướng dẫn & Báo cáo Nội dung',
    subtitle: 'Tiêu chuẩn minh bạch cho hình ảnh phòng, đánh giá khách hàng và bài báo trên Tạp chí SmartStay cùng quy trình báo cáo vi phạm nhanh gọn.',
    icon: 'fa-flag',
    updatedAt: 'Tháng 12/2026',
    compareTitle: 'Tiêu chuẩn nội dung được khuyến khích vs. Bị từ chối',
    compareColumns: [
      {
        tone: 'good',
        icon: 'fa-circle-check',
        title: 'Nội dung đạt chuẩn SmartStay',
        items: [
          'Hình ảnh phòng chụp thật, rõ nét, phản ánh đúng diện tích và tiện nghi hiện có.',
          'Đánh giá khách quan từ trải nghiệm lưu trú thực tế, ngôn từ lịch sự và xây dựng.',
          'Bài báo đối tác cung cấp thông tin hữu ích về không gian nghỉ dưỡng và điểm tham quan xung quanh.'
        ]
      },
      {
        tone: 'warn',
        icon: 'fa-ban',
        title: 'Nội dung bị từ chối / gỡ bỏ',
        items: [
          'Hình ảnh chỉnh sửa sai lệch thực tế hoặc sao chép trái phép từ cơ sở khác.',
          'Chèn số điện thoại, link dẫn dụ khách thanh toán ngoài sàn SmartStay.',
          'Đánh giá giả mạo, ngôn từ công kích cá nhân, phân biệt đối xử hoặc vi phạm pháp luật.'
        ]
      }
    ],
    sections: [
      {
        icon: 'fa-shield-halved',
        heading: 'Quy trình kiểm duyệt & Xử lý báo cáo trong 24 giờ',
        paragraphs: [
          'Mọi bài viết từ đối tác trên mục Tin tức & Cẩm nang đều được Content Admin kiểm duyệt trước khi xuất bản. Nếu bạn bắt gặp thông tin phòng sai lệch hoặc nội dung không phù hợp, hãy gửi báo cáo ngay qua Trung tâm CSKH để đội ngũ kiểm duyệt xử lý kịp thời.'
        ]
      }
    ],
    ctas: [
      { label: 'Gửi báo cáo nội dung qua CSKH', icon: 'fa-flag', route: '/support', queryParams: { new: '1', type: 'COMPLAINT' }, primary: true },
      { label: 'Đọc Tạp chí SmartStay', icon: 'fa-newspaper', route: '/blog' }
    ]
  }
];
