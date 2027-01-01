/* GreenLog – MÁY CHỦ (bản gộp một tệp, phiên bản 0.4.37)
   Dán TOÀN BỘ tệp này vào Apps Script (một tệp duy nhất). Không cần các tệp lẻ khác.
   Lần đầu: điền CLIENT_ID (và EMAIL_HOP_THU nếu đã tạo Gmail riêng cho GreenLog) trong hàm caiDat, rồi chạy hàm khoiTaoTatCa.
   Thông báo điện thoại (05/12): dán khóa dịch vụ Firebase vào Script Properties tên FCM_SA (xem HUONG_DAN_THONG_BAO.md).
   Máy chủ này KHÔNG đọc Gmail của ai. */
/* ================= KhoiTao.gs ================= */
/**
 * GreenLog – Khởi tạo dữ liệu (Google Apps Script)
 * Chạy hàm khoiTao() MỘT lần sau khi dán mã. Chạy lại cũng an toàn:
 * trang/cột đã có thì giữ nguyên, chỉ thêm phần còn thiếu, không xóa dữ liệu anh đã điền.
 */

const CFG = {
  FOLDER_GOC: '19Gfcs1jvz3yD7Zhryt0iBb6dZzUKI2Dk',   // GreenLog
  FOLDER_DULIEU: '1mDc6a0xzb8oAXCqD5ssovNibD4mqhsOw', // 01_DuLieu
  FOLDER_ANH: '1N-etaoXxqMP2d_ITvfhNtaKpTQ_A-QSJ',    // 02_AnhHienTruong
  FOLDER_BAOCAO: '1mPhVw44vY_d76je3NjEdbUM-FzcPh0jH', // 03_BaoCaoXuat
  FOLDER_SAOLUU: '19KG6XOAqhHU8Xgr5CG6eskN1JYPjXv0W', // 04_SaoLuu
  DULIEU_NEN: '1UmbxbkbHpGbZ1Sb-nsJCMe9OpXsQeEGzsxD3R562ti4',
  DANHMUC_CAY: '1cZjRNSxJWe6kDApKkoetfTeSw3OrIphtpvoAeKKfkNM',
  CONG_NHAN: '1lEaylygSyeayS_czHacBPxWXRWxV96KgOqCcYVTrklg',
  TEN_FILE_VANHANH: 'GreenLog_DuLieuVanHanh',
};

/* ---------- Danh mục bổ sung (đã chốt 22–23/11/2026) ---------- */
const DM_BOSUNG = {
  HinhThucTrong: [['Hình thức'], ['Trồng dặm'], ['Trồng mới'], ['Trồng cải tạo'], ['Khác']],
  NguonCay: [['Nguồn cây'], ['Tự ươm'], ['Mua mới'], ['Bứng chuyển'], ['Cắt cắm'], ['Tách bụi'], ['Gieo hạt'], ['Khác']],
  DVT: [['ĐVT'], ['Bụi'], ['Cây'], ['Chậu'], ['Bầu'], ['m²'], ['m'], ['Bao'], ['kg'], ['Khác']],
  QuyDoi: [['Vật tư', 'Đơn vị nhập', 'Quy đổi', 'Đơn vị quy đổi'], ['Chất cải tạo đất hữu cơ (Organic Soil Conditioner)', 'bao', 25, 'kg']],
  LoaiSuKien: [['Loại sự kiện'], ['Tiệc cưới'], ['Team building'], ['BBQ'], ['Romantic'], ['Khác']],
  NguonPhieu: [['Nguồn phiếu'], ['Tuần tra'], ['Khách phàn nàn'], ['Bộ phận khác'], ['Nhân viên tự phát hiện']],
  TieuChiChatLuong: [['Tiêu chí', 'Áp dụng'], ['Độ cao cỏ đều, đúng chuẩn', 'Cỏ'], ['Viền cỏ, mép bồn gọn', 'Cỏ'],
    ['Sạch rác, lá khô', 'Chung'], ['Cây bụi cắt tỉa đúng dáng', 'Cây bụi'], ['Không cỏ dại trong bồn', 'Chung'], ['Cây khỏe, không sâu bệnh rõ', 'Chung']],
  BangDiemNhaThau: [['Tiêu chí', 'Trọng số (%)'], ['Tỷ lệ hoàn thành việc định kỳ', 30], ['Đúng hạn (định kỳ + phiếu)', 25],
    ['Điểm chất lượng kiểm tra ngẫu nhiên', 25], ['Số lần bị trả lại (càng ít càng tốt)', 10], ['Ảnh sự kiện đúng giờ', 10]],
  KiemTraTruocBao: [['Việc trước bão'], ['Chằng chống cây mới trồng'], ['Cắt tỉa giảm tán cây lớn sát lối đi, villa'],
    ['Hạ trái, tàu dừa khô'], ['Khơi thông rãnh thoát nước'], ['Thu dọn chậu, vật dễ bay'], ['Kiểm tra cọc chống cũ']],
  MucDoDichHai: [['Mức độ', 'Tỷ lệ bị hại'], ['Nhẹ', 'dưới 10%'], ['Trung bình', '10–25%'], ['Nặng', '25–50%'], ['Rất nặng', 'trên 50%']],
  PhamViDichHai: [['Phạm vi'], ['Vài cây'], ['Một mảng'], ['Cả khu vực']],
  NhomCayDinhKy: [['Nhóm cây', 'Việc định kỳ được tính luôn'], ['Cây bụi / hoa', 'DV08, DV05'],
    ['Cây bóng mát (gồm dừa, cọ, chà là, Sứ Đại)', 'DV07, DV06'], ['Cỏ', 'DV04']],
  LoaiPhunBon: [['Loại'], ['Phun thuốc'], ['Phun phân bón lá'], ['Bón gốc']],
  DanhMucDichHai: [['Loại dịch hại'], ['Rệp sáp'], ['Rệp muội'], ['Nhện đỏ'], ['Bọ trĩ'], ['Sâu ăn lá'], ['Sâu đục thân'], ['Bọ cánh cứng hại dừa'], ['Đuông dừa'], ['Kiến'], ['Ốc sên'], ['Mối'], ['Bệnh thối rễ'], ['Bệnh đốm lá'], ['Thán thư'], ['Nấm phấn trắng'], ['Cháy lá'], ['Vàng lá'], ['Chưa rõ']],
  BaoHo: [['Bảo hộ'], ['Khẩu trang'], ['Găng tay'], ['Kính'], ['Áo dài tay'], ['Ủng']],
  LyDoLamThem: [['Lý do làm thêm'], ['Làm lại vì chưa đạt'], ['Theo yêu cầu'], ['Khác']],
  CaLamViec: [['Ca', 'Áp dụng', 'Giờ', 'Ghi chú'], ['Ca thẳng', 'Cắt cỏ', '09:00–17:30', 'Nghỉ 12:00–12:30'],
    ['Ca gãy', 'Các chức danh còn lại', '06:00–10:00 và 13:30–17:30', ''], ['Ca sớm', 'Phun thuốc', 'Bắt đầu 04:00 hoặc 05:00', 'Chỉ để tham khảo']],
  NhomQuyen: [['Nhóm', 'Thành viên'], ['Tổ trưởng', 'Phan Văn Thìn; Phạm Nhật Trường'], ['Quản lý nhà thầu', 'Mai Hòa Pháp'],
    ['Nhân viên nội bộ', 'Nguyễn Tấn Hiệp; Lê Hửu Nghị'], ['Trưởng bộ phận', 'Lê Vũ']],
  PhanQuyenMacDinh: [['Phân hệ', 'Tổ trưởng', 'Quản lý nhà thầu', 'Nhân viên nội bộ', 'Trưởng bộ phận'],
    ['Hôm nay / Lịch', 'Ghi', 'Xem', 'Ghi', 'Duyệt'],
    ['Điểm danh', 'Ghi (đội mình)', 'Ghi (tự điểm danh)', 'Không thấy', 'Duyệt'],
    ['Công nhân', 'Xem', 'Ghi (đăng ký, chờ duyệt)', 'Không thấy', 'Duyệt'],
    ['Định kỳ / Tưới', 'Ghi', 'Xem', 'Không thấy', 'Duyệt'],
    ['Việc nội bộ (vườn rau, biển, máy sàng cát, cây nội thất, rác hữu cơ, compost)', 'Không thấy', 'Không thấy', 'Ghi', 'Duyệt'],
    ['Vườn ươm cây bụi', 'Ghi (Trường), Xem (Thìn)', 'Xem', 'Không thấy', 'Duyệt'],
    ['Đồng hồ nước', 'Ghi (Trường)', 'Xem', 'Không thấy', 'Duyệt'],
    ['Phiếu / Dịch hại / Sổ trồng cây', 'Ghi', 'Xem', 'Ghi', 'Duyệt'],
    ['Phun, bón', 'Ghi', 'Ghi (đề xuất thuốc)', 'Ghi', 'Duyệt'],
    ['Dự án', 'Ghi tiến độ', 'Xem', 'Ghi tiến độ', 'Duyệt'],
    ['Sự kiện', 'Ghi ảnh', 'Xem', 'Ghi ảnh', 'Duyệt'],
    ['KH tuần / KH tháng', 'Ghi (đăng ký)', 'Ghi (lập KH tháng)', 'Ghi (đăng ký)', 'Duyệt'],
    ['Tuần tra', 'Xem (nhận lỗi)', 'Không thấy', 'Không thấy', 'Duyệt'],
    ['AI nhận diện', 'Ghi', 'Không thấy', 'Ghi', 'Duyệt'],
    ['Báo cáo', 'Không thấy', 'Xem (bảng công, bảng điểm, biên bản)', 'Không thấy', 'Duyệt'],
    ['Danh mục / Phân quyền', 'Không thấy', 'Không thấy', 'Không thấy', 'Duyệt']],
};

const MUC_DO_4 = [
  ['Mức độ', 'Hạn xử lý (giờ)', 'Tổng hợp gửi Trưởng bộ phận', 'Nhắc lại khi chưa nhận việc'],
  ['Khẩn cấp', 2, '16h mỗi ngày', 'Báo ngay; sau 15 phút cứ 2 phút gửi lại; sau 30 phút báo Trưởng bộ phận'],
  ['Cao', 24, '16h mỗi ngày', ''],
  ['Trung bình', 72, '16h thứ Sáu', ''],
  ['Thấp', 168, '16h thứ Sáu', ''],
];

const LOI_TUOI = [
  ['Hệ thống tưới', 'Vỡ ống nước', 'Khẩn cấp'], ['Hệ thống tưới', 'Rò rỉ ống, khớp nối', 'Cao'],
  ['Hệ thống tưới', 'Rò rỉ tại đồng hồ nước', 'Cao'], ['Hệ thống tưới', 'Ngập úng do tưới', 'Cao'],
  ['Hệ thống tưới', 'Béc tưới gãy hoặc hỏng', 'Trung bình'], ['Hệ thống tưới', 'Béc phun lệch hướng, phun ra lối đi', 'Trung bình'],
  ['Hệ thống tưới', 'Béc bị nghẹt', 'Trung bình'], ['Hệ thống tưới', 'Van hỏng hoặc kẹt', 'Cao'],
  ['Hệ thống tưới', 'Áp lực nước yếu', 'Trung bình'], ['Hệ thống tưới', 'Tủ điều khiển tưới lỗi', 'Cao'],
  ['Hệ thống tưới', 'Máy bơm lỗi', 'Khẩn cấp'],
];

/* ---------- Dữ liệu vận hành: trang và cột ---------- */
const VH = {
  DiemDanh: ['Ngày', 'Buổi', 'Mã CN', 'Họ tên', 'Đội', 'Trạng thái (Có mặt/Vắng/Về sớm)', 'Giờ về', 'Lý do', 'Công', 'Ca', 'Giờ ca',
    'Ảnh tập thể', 'Người ghi', 'Giờ ghi', 'Trạng thái duyệt'],
  DuyetCong: ['Ngày', 'Buổi', 'Đội', 'Người gửi', 'Giờ gửi', 'Người duyệt', 'Giờ duyệt', 'Khóa', 'Ảnh tập thể', 'Ghi chú'],
  PhieuSuaCong: ['Mã phiếu', 'Ngày', 'Buổi', 'Mã CN', 'Giá trị cũ', 'Giá trị mới', 'Lý do', 'Người đề nghị', 'Giờ', 'Người duyệt', 'Kết quả'],
  CongNhanDangKy: ['Mã ĐK', 'Loại (Mới/Thay đổi/Nghỉ việc)', 'Mã CN', 'Họ và tên', 'Đội', 'Chức danh', 'Khu vực phụ trách',
    'Số điện thoại', 'Từ ngày', 'Ghi chú', 'Người đăng ký', 'Giờ đăng ký', 'Trạng thái duyệt', 'Người duyệt', 'Giờ duyệt'],
  KeHoachDinhKy: ['Mã KH', 'Kỳ', 'Mã việc', 'Cụm', 'Khu vực', 'Từ ngày', 'Đến ngày', 'Đội', 'Trạng thái duyệt', 'Người lập'],
  TickDinhKy: ['Ngày', 'Kỳ', 'Mã việc', 'Mã vị trí', 'Mã KH', 'Lần', 'Lý do làm thêm', 'Mã dịch hại', 'Người tick', 'Giờ tick', 'Ghi chú', 'Trạng thái', 'Bắt đầu', 'Ngày xong', 'Số ngày', 'Mã NK'],
  AnhNgay: ['Ngày', 'Mã việc', 'Khu vực', 'Link ảnh', 'Nguồn ảnh', 'Mã băm', 'Người chụp', 'Giờ', 'GPS'],
  Tuoi: ['Ngày', 'Mã vị trí', 'Trạng thái', 'Lý do', 'Người ghi', 'Giờ', 'Hôm nay mưa'],
  ViecHangNgay: ['Ngày', 'Mã việc', 'Cụm', 'Trạng thái', 'Ảnh', 'Ghi chú', 'Người ghi', 'Giờ', 'Mã vị trí'],
  KiemTraBien: ['Ngày', 'Buổi', 'Đoạn bãi', 'Tình trạng', 'Ảnh', 'Ghi chú', 'Người ghi', 'Ghi trễ'],
  Phieu: ['Mã phiếu', 'Loại', 'Nguồn', 'Nhóm lỗi', 'Loại lỗi', 'Mức độ', 'Mã vị trí', 'Vị trí khác', 'Mô tả', 'Giao cho',
    'Người tạo', 'Giờ tạo', 'Hạn', 'Người nhận', 'Giờ nhận', 'Ảnh trước', 'Ảnh sau', 'Trạng thái', 'Số lần trả lại',
    'Giờ xong', 'Giờ duyệt', 'Đã khóa van', 'Mã tuần tra', 'Mã sự kiện', 'Mã dự án', 'Mã lặp lại', 'Chi tiết trồng', 'Ảnh trong'],
  PhieuLichSu: ['Mã phiếu', 'Thời điểm', 'Hành động', 'Người', 'Ghi chú'],
  TuanTra: ['Mã tuần tra', 'Bắt đầu', 'Kết thúc', 'Người tuần tra', 'Tổ trưởng đi cùng', 'Số lỗi', 'Đã nhận hết'],
  SuKien: ['Mã SK', 'Tên', 'Loại', 'Bắt đầu', 'Kết thúc', 'Mã vị trí', 'Vị trí khác', 'Số khách', 'Yêu cầu', 'Nguồn tin',
    'File đính kèm', 'Đội phụ trách', 'Ảnh trước tiệc', 'Ảnh sau tiệc', 'Trạng thái'],
  ViecLapLai: ['Mã LL', 'Nội dung', 'Mã vị trí', 'Chu kỳ', 'Tham số', 'Từ ngày', 'Đến ngày', 'Người phụ trách', 'Mức độ', 'Đang chạy', 'Lần tạo gần nhất'],
  DuAn: ['Mã DA', 'Tên', 'Loại', 'Mã vị trí', 'Bắt đầu', 'Kết thúc', 'Trạng thái', 'Ghi chú'],
  DuAnGiaiDoan: ['Mã DA', 'STT', 'Nội dung', 'Khối lượng', 'ĐVT', 'Bắt đầu', 'Hoàn thành', 'Ghi chú', 'Mã vị trí'],
  DuAnVatTu: ['Mã DA', 'STT giai đoạn', 'Vật tư', 'ĐVT', 'Kế hoạch', 'Thực tế'],
  DuAnTienDo: ['Mã DA', 'STT giai đoạn', 'Ngày', 'Khối lượng hôm nay', 'Vật tư dùng', 'Ảnh', 'Người ghi'],
  SoTrongCay: ['STT', 'Thời gian', 'Khu vực', 'Mã vị trí', 'Vị trí khác', 'Hình thức', 'Nguồn cây', 'Mã cây', 'Tên cây', 'ĐVT',
    'Số lượng', 'Chất cải tạo đất hữu cơ (bao)', 'Cây trước khi cải tạo', 'Ghi chú', 'Ảnh', 'Mã DA', 'Mã phiếu', 'Người ghi', 'Ảnh trước', 'Ảnh trong', 'Ảnh sau'],
  NhatKyPhunBon: ['Mã NK', 'Ngày giờ', 'Loại (Phun thuốc/Phun phân bón lá/Bón gốc)', 'Công thức pha', 'Cụm', 'Mã vị trí', 'Vị trí chi tiết',
    'Số bình', 'Bảo hộ', 'Cách ly dài nhất (ngày)', 'Hết cách ly', 'Ảnh', 'Mã dịch hại', 'Người ghi', 'Mục đích', 'Nhóm cây', 'Tên cây', 'Đối tượng', 'Cảnh báo pha', 'Ghi chú'],
  NhatKyPhunBonChiTiet: ['Mã NK', 'STT', 'Sản phẩm', 'Liều / bình', 'ĐVT', 'Tổng lượng', 'Cách ly (ngày)'],
  CongThucPha: ['Mã CT', 'Tên công thức', 'Loại', 'Sản phẩm', 'Liều / bình', 'ĐVT', 'Ghi chú', 'Đang dùng'],
  DeXuatThuoc: ['Mã ĐX', 'Tên thuốc/phân', 'Loại', 'Hoạt chất', 'Ảnh nhãn', 'Cách ly đề xuất (ngày)', 'Người đề xuất', 'Giờ',
    'Trạng thái (Chờ duyệt/Đã duyệt/Từ chối)', 'Đã kiểm tra danh mục được phép', 'Không pha chung với', 'Người duyệt', 'Giờ duyệt'],
  DichHai: ['Mã DH', 'Ngày phát hiện', 'Cụm', 'Mã vị trí', 'Vị trí chi tiết', 'Phạm vi (Vài cây/Một mảng/Cả khu vực)', 'Nhóm cây',
    'Tên cây', 'Loại dịch hại', 'Mức độ', 'Mô tả', 'Ảnh', 'Người phát hiện', 'Trạng thái (Phát hiện/Đang xử lý/Báo xong/Đã duyệt)',
    'Ngày báo xong', 'Ảnh xong', 'Người duyệt', 'Số lần trả lại', 'Cập nhật gần nhất'],
  DichHaiCapNhat: ['Mã DH', 'Thời điểm', 'Việc đã làm', 'Mã NK phun bón', 'Tính luôn định kỳ', 'Mức độ hiện tại', 'Ảnh', 'Ghi chú', 'Người ghi'],
  ThoiTiet: ['Thời điểm lấy', 'Nguồn', 'Mốc dự báo', '% mưa', 'Lượng mưa (mm)', 'Nhiệt độ (°C)', 'Gió giật (m/s)', 'Gợi ý'],
  ChamDiem: ['Ngày', 'Mã vị trí', 'Tiêu chí', 'Điểm (1–5)', 'Ảnh', 'Ghi chú', 'Người chấm'],
  BatThuong: ['Ngày', 'Mã vị trí', 'Tên cây', 'Tình trạng', 'Ảnh', 'Ghi chú', 'Người báo', 'Xử lý', 'Mã điểm', 'Trả lời của Trưởng bộ phận', 'Giờ trả lời'],
  VuonRau: ['Ngày', 'Mã vườn', 'Trường', 'Giá trị', 'Ngoài ngưỡng', 'Người ghi'],
  ThuHoach: ['Ngày', 'Mã vườn', 'Vườn', 'Mã cây', 'Tên cây', 'kg', 'Ảnh cân', 'Bếp nhận', 'Người ghi'],
  DongHoNuoc: ['Ngày', 'Mã đồng hồ', 'Chỉ số', 'Ảnh', 'Người đọc'],
  RacHuuCo: ['Ngày', 'kg rác thu gom', 'Ảnh', 'Người ghi'],
  PhanCompost: ['Ngày', 'Phân compost tuần hoàn (kg)', 'Ảnh', 'Ghi chú', 'Người ghi'],
  VuonUom: ['Ngày', 'Vườn ươm', 'Việc', 'Tên cây', 'Số lượng', 'ĐVT', 'Chất cải tạo đất hữu cơ (bao)', 'Mô tả', 'Ảnh', 'Người ghi', 'Loại ghi', 'Xuất đi'],
  VeSinhBien: ['Ngày', 'Buổi', 'kg rác', 'Ảnh', 'Người ghi'],
  MaySangCat: ['Ngày', 'Máy', 'Giờ bắt đầu', 'Giờ kết thúc', 'Đoạn bãi', 'Nhiên liệu (lít)', 'Bảo trì', 'Ảnh', 'Ghi chú', 'Người ghi', 'Số giờ'],
  CayNoiThat: ['Ngày', 'Mã điểm', 'Số chậu tưới', 'Người ghi', 'Việc', 'Tên phân', 'Bất thường'],
  KeHoachTuan: ['Mã KHT', 'Tuần', 'Nội dung', 'Mã vị trí', 'Đội/Người', 'Từ ngày', 'Hạn', 'Mức độ', 'Nguồn', 'Trạng thái', 'Lý do trễ', 'Động từ', 'Đối tượng'],
  CanhBaoBao: ['Mã đợt', 'Kích hoạt lúc', 'Người kích hoạt', 'Ghi chú', 'Kết thúc'],
  KyCham: ['Kỳ', 'Từ ngày', 'Đến ngày', 'Trạng thái', 'Người yêu cầu nghiệm thu', 'Giờ yêu cầu', 'Kết luận', 'Nhận xét', 'Giờ đóng'],
  SoDuCong: ['Kỳ', 'Chênh lệch tháng', 'Lũy kế đến kỳ trước', 'Lũy kế đến nay'],
  VanChuyen: ['Ngày', 'Đội', 'Loại hàng', 'Nhóm', 'Số chuyến', 'Ghi chú', 'Ảnh', 'Người ghi', 'Giờ ghi'],
  ViecPhatSinh: ['Mã PS', 'Ngày', 'Loại việc', 'Mô tả', 'Mã vị trí', 'Vị trí khác', 'Số người', 'Hỗ trợ', 'Bắt đầu', 'Kết thúc', 'Số giờ', 'Ảnh trước', 'Ảnh sau', 'Trạng thái', 'Người ghi'],
  Hop: ['Mã họp', 'Loại', 'Tiêu đề', 'Bắt đầu', 'Địa điểm', 'Người dự', 'Chương trình', 'Trao đổi', 'Quyết định', 'Việc giao', 'Báo cáo kèm', 'Số liệu', 'Trạng thái', 'Người lập'],
  DaoTao: ['Mã ĐT', 'STT', 'Thứ', 'Ngày', 'Bắt đầu', 'Kết thúc', 'Tổng thời lượng', 'Nội dung', 'Địa điểm', 'Giảng viên', 'Học viên', 'Số học viên', 'Ghi chú', 'Tài liệu', 'Người lập'],
  ThuVienSOP: ['Mã SOP', 'Chủ đề', 'Tên tài liệu', 'Link', 'Ghi chú', 'Người thêm', 'Giờ thêm'],
  ThongBaoLog: ['Thời điểm', 'Kênh', 'Người nhận', 'Loại tin', 'Nội dung', 'Kết quả', 'Mã tin', 'Loại', 'Link'],
  NhatKyThayDoi: ['Thời điểm', 'Người', 'Trang', 'Mã bản ghi', 'Trường', 'Giá trị cũ', 'Giá trị mới', 'Lý do'],
  PhanQuyen: ['Áp cho (nhóm hoặc Gmail)', 'Phân hệ', 'Cấp (Không thấy/Xem/Ghi/Duyệt)', 'Phạm vi', 'Người đặt', 'Giờ đặt'],
  UyQuyen: ['Người ủy quyền', 'Người nhận', 'Phân hệ', 'Cấp', 'Từ ngày', 'Đến ngày', 'Lý do', 'Đang hiệu lực'],
  ThietBi: ['Gmail', 'Mã thiết bị', 'Tên máy', 'Lần đầu', 'Lần cuối', 'Bị khóa'],
};

/* ---------- Hàm chính ---------- */
function khoiTao() {
  const log = [];
  const nen = SpreadsheetApp.openById(CFG.DULIEU_NEN);

  // 1. Danh mục bổ sung
  Object.keys(DM_BOSUNG).forEach(function (ten) { if (taoTrangNeuThieu_(nen, ten, DM_BOSUNG[ten])) log.push('Thêm trang ' + ten); });

  // 2. Mức độ phiếu 4 cấp (ghi đè trang MucDoPhieu vì đã đổi quy tắc)
  const md = nen.getSheetByName('MucDoPhieu') || nen.insertSheet('MucDoPhieu');
  md.clearContents(); md.getRange(1, 1, MUC_DO_4.length, MUC_DO_4[0].length).setValues(MUC_DO_4); log.push('MucDoPhieu → 4 cấp');

  // 3. Lỗi hệ thống tưới
  const loi = nen.getSheetByName('LoiCanhQuan');
  if (loi) {
    const doiMuc = { 'Khẩn': 'Khẩn cấp', 'Thường': 'Trung bình' };
    const vl = loi.getDataRange().getValues();
    for (let i = 1; i < vl.length; i++) if (doiMuc[vl[i][2]]) loi.getRange(i + 1, 3).setValue(doiMuc[vl[i][2]]);
    log.push('LoiCanhQuan: Khẩn → Khẩn cấp, Thường → Trung bình');
    const daCo = vl.map(function (r) { return String(r[1]); });
    const them = LOI_TUOI.filter(function (r) { return daCo.indexOf(r[1]) < 0; });
    if (them.length) { loi.getRange(loi.getLastRow() + 1, 1, them.length, 3).setValues(them); log.push('Thêm ' + them.length + ' lỗi hệ thống tưới'); }
  }

  // 4. Islander – VT264 (không áp dụng 8 việc chính, không tưới hằng ngày)
  const vt = nen.getSheetByName('ViTri');
  if (vt) {
    const ma = vt.getRange(1, 1, vt.getLastRow(), 1).getValues().map(function (r) { return r[0]; });
    if (ma.indexOf('VT264') < 0) {
      vt.appendRow(['VT264', 'Islander', 'Islander', 'Xung quanh khu vực khách ăn bên ngoài', 'Không', 'Không tưới hằng ngày; chỉ dùng trồng cây, phiếu, dự án, sự kiện']);
      log.push('Thêm VT264 Islander');
    }
  }

  // 5. Chuẩn hóa tên người dùng
  const nd = nen.getSheetByName('NguoiDung');
  if (nd) {
    const v = nd.getDataRange().getValues(); const h = v[0].map(String);
    const cGmail = h.indexOf('Gmail');
    for (let i = 1; i < v.length; i++) {
      if (v[i][0] === 'Phạm Nhựt Trường') nd.getRange(i + 1, 1).setValue('Phạm Nhật Trường');
      if (v[i][0] === 'Anh Pháp') nd.getRange(i + 1, 1).setValue('Mai Hòa Pháp');
      if (cGmail >= 0 && v[i][cGmail]) nd.getRange(i + 1, cGmail + 1).setValue(String(v[i][cGmail]).trim().toLowerCase());
    }
    if (h.indexOf('Nhóm quyền') < 0) {
      const cot = nd.getLastColumn() + 1; nd.getRange(1, cot).setValue('Nhóm quyền');
      for (let i = 1; i < v.length; i++) {
        const vt = String(v[i][2]);
        const nhom = /Chủ sở hữu/.test(vt) ? 'Trưởng bộ phận' : /Quản lý nhà thầu/.test(vt) ? 'Quản lý nhà thầu' : /Tổ trưởng/i.test(vt) ? 'Tổ trưởng' : v[i][1] === 'Nhân viên nội bộ' ? 'Nhân viên nội bộ' : '';
        nd.getRange(i + 1, cot).setValue(nhom);
      }
      log.push('NguoiDung + cột Nhóm quyền');
    }
    ['Zalo chat_id', 'Telegram chat_id'].forEach(function (c) { const hh = nd.getRange(1, 1, 1, nd.getLastColumn()).getValues()[0]; if (hh.indexOf(c) < 0) nd.getRange(1, nd.getLastColumn() + 1).setValue(c); });
    log.push('Chuẩn hóa tên và Gmail');
  }

  // 5b. Danh mục thuốc, phân: thêm cột trạng thái và tương kỵ (không xóa thuốc, chỉ Ngưng dùng)
  const tp = nen.getSheetByName('ThuocPhan');
  if (tp) {
    const DONG_TD = 3; // dòng 1 là tiêu đề trang, dòng 3 là tên cột
    const tieuDe = tp.getRange(DONG_TD, 1, 1, Math.max(tp.getLastColumn(), 1)).getValues()[0].map(String);
    ['Trạng thái (Đang dùng/Chờ duyệt/Ngưng dùng)', 'Không pha chung với', 'Đã kiểm tra danh mục được phép'].forEach(function (c) {
      if (tieuDe.indexOf(c) < 0) {
        const cot = tp.getLastColumn() + 1;
        tp.getRange(DONG_TD, cot).setValue(c);
        if (c.indexOf('Trạng thái') === 0 && tp.getLastRow() > DONG_TD) {
          const n = tp.getLastRow() - DONG_TD;
          tp.getRange(DONG_TD + 1, cot, n, 1).setValues(Array(n).fill(['Đang dùng']));
        }
        log.push('ThuocPhan + cột ' + c);
      }
    });
  }

  // 6. Chép danh mục cây, công nhân, định mức công vào dữ liệu nền
  chepTrang_(CFG.DANHMUC_CAY, 'DanhMucCay', nen, 'DanhMucCay', 4); log.push('Chép DanhMucCay');
  // CongNhan chỉ chép lần đầu: sau đó anh sửa đội, chức danh ngay trong app (Thêm → Công nhân), chép lại sẽ mất
  if (!nen.getSheetByName('CongNhan') || nen.getSheetByName('CongNhan').getLastRow() < 2) { chepTrang_(CFG.CONG_NHAN, 'CongNhan', nen, 'CongNhan', 4); log.push('Chép CongNhan'); }
  chepTrang_(CFG.CONG_NHAN, 'DinhMucCong', nen, 'DinhMucCong', 1); log.push('Chép DinhMucCong');

  // 6b. GreenLog 0.3: thuốc 16L, dịch hại, hàng rào, hồ thủy sinh, DV37/DV38…
  khoiTao03_(nen, log);
  // khoiTao04 chạy sau khi đã có file vận hành (bước 8)

  // 7. File dữ liệu vận hành
  const vhFile = timHoacTaoFile_(CFG.TEN_FILE_VANHANH, CFG.FOLDER_DULIEU);
  const vhs = SpreadsheetApp.openById(vhFile.getId());
  Object.keys(VH).forEach(function (ten) {
    if (taoTrangNeuThieu_(vhs, ten, [VH[ten]])) return;
    const sh = vhs.getSheetByName(ten); const h = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0];
    VH[ten].forEach(function (c) { if (h.indexOf(c) < 0) { sh.getRange(1, sh.getLastColumn() + 1).setValue(c).setFontWeight('bold'); log.push(ten + ' + cột ' + c); } });
  });
  const macDinh = vhs.getSheetByName('Sheet1') || vhs.getSheetByName('Trang tính1');
  if (macDinh && vhs.getSheets().length > 1) vhs.deleteSheet(macDinh);
  const sd = vhs.getSheetByName('SoDuCong');
  if (sd.getLastRow() < 2) sd.appendRow(['T11.2026', -93, -182.5, -275.5]);
  log.push('Dữ liệu vận hành: ' + Object.keys(VH).length + ' trang');

  // 8. Lưu cấu hình
  PropertiesService.getScriptProperties().setProperties({ VANHANH_ID: vhFile.getId(), KHOI_TAO_LUC: new Date().toISOString() });
  khoiTao04().forEach(function (x) { log.push(x); });
  Logger.log(log.join('\n'));
  return log;
}

/* ---------- Tiện ích ---------- */
function taoTrangNeuThieu_(ss, ten, rows) {
  let sh = ss.getSheetByName(ten);
  if (sh && sh.getLastRow() > 0) return false;
  if (!sh) sh = ss.insertSheet(ten);
  const w = Math.max.apply(null, rows.map(function (r) { return r.length; }));
  const data = rows.map(function (r) { const c = r.slice(); while (c.length < w) c.push(''); return c; });
  sh.getRange(1, 1, data.length, w).setValues(data);
  sh.getRange(1, 1, 1, w).setFontWeight('bold').setBackground('#1E6B3B').setFontColor('#FFFFFF');
  sh.setFrozenRows(1);
  return true;
}

function chepTrang_(srcId, srcTen, dstSs, dstTen, dongTieuDe) {
  const src = SpreadsheetApp.openById(srcId).getSheetByName(srcTen);
  if (!src) return;
  const v = src.getDataRange().getValues().slice(dongTieuDe - 1).filter(function (r) { return r.join('') !== ''; });
  let dst = dstSs.getSheetByName(dstTen);
  if (dst) dst.clearContents(); else dst = dstSs.insertSheet(dstTen);
  dst.getRange(1, 1, v.length, v[0].length).setValues(v);
  dst.getRange(1, 1, 1, v[0].length).setFontWeight('bold');
  dst.setFrozenRows(1);
}

function timHoacTaoFile_(ten, folderId) {
  const folder = DriveApp.getFolderById(folderId);
  const it = folder.getFilesByName(ten);
  if (it.hasNext()) return it.next();
  const ss = SpreadsheetApp.create(ten);
  const f = DriveApp.getFileById(ss.getId());
  f.moveTo(folder);
  return f;
}

/* ================= KhoiTao03.gs ================= */
/* GreenLog 0.3 – bổ sung dữ liệu nền. Được gọi cuối khoiTao(); chạy lại nhiều lần không sao (chỉ thêm cái còn thiếu). */
const NEN_03 = {
  LieuPha16L: [["Mã", "Thuốc / phân", "Công dụng", "Liều / bình 16L", "Cách dùng", "Cách ly (ngày)", "Không pha chung", "Nguồn liều"], ["TP07", "Movento 150OD", "Trừ rệp sáp, rệp muội, bọ trĩ (lưu dẫn 2 chiều)", "16 ml", "Phun ướt đều tán, cả mặt dưới lá; khi cây đang ra đọt, đất đủ ẩm", 7, "Phân bón lá; chlorothalonil", "Nhãn Bayer VN: cà phê/cam/tiêu rệp sáp 16 ml/bình 16L"], ["TP13", "Closer 500WG", "Trừ rệp sáp, rệp muội, rầy", "4 g (rệp sáp) · 3 g (rệp muội)", "Phun ướt đều tán; luân phiên với Movento", 5, "", "Nhãn Corteva VN: rệp sáp 1 g/4 L; rệp muội 4 g/bình 25L"], ["TP11", "Radiant 60SC", "Trừ bọ trĩ, sâu tơ, sâu xanh, sâu vẽ bùa", "15 ml (1 gói)", "Phun khi bọ trĩ/sâu mới xuất hiện; cả mặt dưới lá", 3, "", "Nhãn Corteva VN: 15 ml/bình 16L (chè, hoa hồng – bọ trĩ)"], ["TP12", "Minecto Star 60WG", "Trừ bọ trĩ, rầy, sâu cuốn lá", "16 g (gói 25 g pha bình 25L)", "Luân phiên với Radiant để tránh kháng thuốc", 14, "", "Nhãn Syngenta VN: 25 g/bình 25L"], ["TP10", "Prevathon 5SC", "Trừ sâu ăn lá, sâu cuốn lá, sâu đục", "15 ml (1 gói)", "Phun khi sâu tuổi nhỏ; tối đa 2 lần/đợt", 7, "", "Nhãn FMC VN: 15 ml/bình 16L"], ["TP06", "Decis Repel 2.5EC", "Trừ sâu ăn lá, kiến, rệp (tiếp xúc, nhanh)", "12 ml", "Phun tán hoặc phun đường kiến/tổ kiến", 14, "KHÔNG dùng gần hồ thủy sinh, hồ cá (rất độc với cá)", "Nhãn Bayer VN: sâu ăn lá 0,075% = 75 ml/100 L"], ["TP08", "Aliette 800WG", "Trừ thối rễ, thối gốc, xì mủ, cháy lá vi khuẩn", "40 g", "Phun ướt lá và/hoặc tưới quanh gốc theo tán; mùa mưa 1 lần/tháng để phòng", 14, "Phân bón lá có đạm; thuốc gốc đồng; dầu khoáng", "Nhãn Bayer VN: thối rễ cây có múi 40 g/16L"], ["TP09", "Paramax 400SC", "Trừ thán thư, đốm lá, phấn trắng, rỉ sắt, khô vằn", "16 ml", "Phun khi bệnh chớm xuất hiện (~5%)", 14, "", "Nhãn Lộc Trời: 25 ml/bình 25L"], ["TP14", "Vaniva 450SC", "Trừ tuyến trùng rễ, nấm rễ", "Theo nhãn trên gói", "Tưới gốc. Chưa tìm được nhãn Việt Nam để quy đổi", 7, "", "Chưa có nhãn VN"], ["TP15", "Tox Bait (bả ốc)", "Trừ ốc sên, ốc nhớt", "Không pha · rải 1–2 g/m²", "Rải chiều mát quanh gốc, nơi ốc hay ở; rải lại sau 14–21 ngày nếu ốc quay lại", 7, "", "Hướng dẫn bán hàng Toxbait: 1–2 kg/1.000 m² cây trồng cạn"], ["TP16", "Thần Hổ", "Chất loang trải, bám dính", "5 ml (1 gói)", "Pha sau cùng, chung thuốc hoặc phân bón lá", 0, "", "Hướng dẫn trên gói: 5 ml/bình 16L"], ["TP03", "Atonik 1.8SL", "Kích thích sinh trưởng, phục hồi cây", "10 ml (1 gói)", "Phun 7–10 ngày/lần khi cây yếu, mới trồng", 3, "", "Nhãn ADC: 10 ml/bình 16L (hoa, cây cảnh)"], ["TP04", "Vitamin B1 Growmore", "Kích rễ, chống sốc khi trồng", "20–40 ml", "Phun lá hoặc tưới gốc 7–10 ngày/lần sau khi trồng", 0, "", "Hướng dẫn: 10–20 ml/8 L"], ["TP05", "Kích rễ N3M", "Kích rễ, phục hồi bộ rễ", "Phun lá 16 g · tưới gốc 32 g", "Tưới gốc 7 ngày/lần khi cây yếu, sau ngập úng; phun lá khi ra đọt", 0, "", "Hướng dẫn: phun lá 10 g/10 L; tưới gốc 20 g/10 L"], ["TP01", "NPK 16-16-8+TE", "Phân bón gốc", "Không pha bình", "Bón gốc. Lượng theo nhóm cây, làm ở bước bón phân", 0, "", ""], ["TP02", "DAP 18-46-0", "Phân bón gốc", "Không pha bình", "Bón gốc. Lượng theo nhóm cây, làm ở bước bón phân", 0, "", ""]],
  DichHaiThuoc: [["Dịch hại", "Nhận biết nhanh", "Thuốc chính (liều/16L)", "Thuốc luân phiên", "Ghi chú"], ["Rệp sáp", "Cụm trắng như bông ở nách lá, đọt, rễ; lá dính, muội đen", "Movento 16 ml", "Closer 4 g", "+ Thần Hổ 5 ml. Phun lại sau 10–14 ngày"], ["Rệp muội", "Rệp nhỏ xanh/đen bám đọt non, lá xoăn", "Closer 3 g", "Movento 16 ml", ""], ["Bọ trĩ", "Lá non xoăn, cuốn, có vệt bạc; hoa bị thâm", "Radiant 15 ml", "Minecto Star 16 g", "Luân phiên 2 thuốc"], ["Nhện đỏ", "Lá lấm tấm vàng, có tơ mịn mặt dưới", "— chưa có thuốc đặc trị", "", "Đề xuất mua thêm 1 thuốc trừ nhện có nhãn cho cây cảnh/hoa hồng"], ["Sâu ăn lá", "Lá thủng, khuyết; có phân sâu", "Prevathon 15 ml", "Decis 12 ml", "Decis không dùng gần hồ nước"], ["Sâu đục thân", "Lỗ đục trên thân/cành, mùn gỗ, cành héo", "Prevathon 15 ml", "", "Cắt bỏ cành bị đục; sâu đã vào sâu trong thân thì phun ít hiệu quả"], ["Bọ cánh cứng hại dừa", "Lá đọt dừa cháy nâu, cuốn lại", "— chưa có thuốc phù hợp", "", "Đề xuất hỏi nhà cung cấp thuốc có nhãn cho dừa, hoặc thả ong ký sinh"], ["Đuông dừa", "Lỗ đục ở ngọn, chảy nhựa nâu, đọt héo", "— chưa có thuốc phù hợp", "", "Đề xuất bẫy pheromone; báo khẩn vì cây có thể chết, nguy cơ đổ"], ["Kiến", "Đường kiến, tổ ở gốc; thường đi kèm rệp", "Decis 12 ml", "", "Trị rệp cùng lúc"], ["Ốc sên", "Lá non bị gặm, vệt nhớt", "Tox Bait 1–2 g/m²", "", "Rải chiều mát"], ["Mối", "Đường đất trên thân, gỗ mục", "— chưa có thuốc", "", "Đề xuất mua thêm thuốc trừ mối"], ["Bệnh thối rễ", "Cây héo dù đất ẩm, rễ đen, mềm", "Aliette 40 g", "Vaniva (nếu có tuyến trùng)", "Giảm tưới, thoát nước; sau đó N3M tưới gốc"], ["Bệnh đốm lá", "Đốm nâu/đen có viền trên lá", "Paramax 16 ml", "", "Cắt lá bệnh"], ["Thán thư", "Mảng cháy nâu lõm ở mép/chóp lá", "Paramax 16 ml", "", ""], ["Nấm phấn trắng", "Lớp bột trắng trên lá", "Paramax 16 ml", "", ""], ["Cháy lá", "Lá cháy từ mép, khô", "Paramax 16 ml (do nấm)", "Aliette 40 g (do vi khuẩn)", "Kiểm tra cả nắng gắt, mặn, phân bón quá liều"], ["Vàng lá", "Lá vàng hàng loạt", "— tìm nguyên nhân trước", "", "Xem rễ (thối rễ?), tưới, dinh dưỡng; phục hồi: N3M + Atonik"]],
  HangRao: [['Mã', 'Khu vực', 'Vị trí', 'Loại cây']],
  HoThuySinh: [["Mã", "Villa", "Tên"], ["HT01", "Villa 1", "Hồ thủy sinh Villa 1"], ["HT02", "Villa 2", "Hồ thủy sinh Villa 2"], ["HT03", "Villa 3", "Hồ thủy sinh Villa 3"], ["HT04", "Villa 4", "Hồ thủy sinh Villa 4"], ["HT05", "Villa 5", "Hồ thủy sinh Villa 5"], ["HT06", "Villa 6", "Hồ thủy sinh Villa 6"], ["HT07", "Villa 7", "Hồ thủy sinh Villa 7"], ["HT08", "Villa 8", "Hồ thủy sinh Villa 8"], ["HT09", "Villa 9", "Hồ thủy sinh Villa 9"], ["HT10", "Villa 10", "Hồ thủy sinh Villa 10"], ["HT11", "Villa 11", "Hồ thủy sinh Villa 11"], ["HT12", "Villa 12", "Hồ thủy sinh Villa 12"], ["HT13", "Villa 13", "Hồ thủy sinh Villa 13"], ["HT14", "Villa 14", "Hồ thủy sinh Villa 14"], ["HT15", "Villa 15", "Hồ thủy sinh Villa 15"], ["HT16", "Villa 16", "Hồ thủy sinh Villa 16"], ["HT17", "Villa 17", "Hồ thủy sinh Villa 17"], ["HT18", "Villa 18", "Hồ thủy sinh Villa 18"], ["HT19", "Villa 19", "Hồ thủy sinh Villa 19"], ["HT20", "Villa 20", "Hồ thủy sinh Villa 20"], ["HT21", "Villa 21", "Hồ thủy sinh Villa 21"], ["HT22", "Villa 22", "Hồ thủy sinh Villa 22"], ["HT23", "Villa 23", "Hồ thủy sinh Villa 23"], ["HT24", "Villa 24", "Hồ thủy sinh Villa 24"]]
};
const CAY_DH_03 = {"CY001": "Bọ trĩ, Rệp sáp, Sâu ăn lá", "CY002": "Bọ trĩ, Rệp sáp", "CY003": "Bọ trĩ, Sâu ăn lá", "CY004": "Sâu ăn lá, Bệnh đốm lá", "CY005": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY006": "Thán thư, Rệp sáp, Bọ trĩ", "CY007": "Nấm phấn trắng, Rệp muội, Sâu ăn lá", "CY008": "Sâu ăn lá, Mối", "CY009": "Sâu ăn lá", "CY010": "Bọ cánh cứng hại dừa, Đuông dừa, Rệp sáp", "CY011": "Đuông dừa, Rệp sáp, Bệnh đốm lá", "CY012": "Bọ cánh cứng hại dừa, Rệp sáp, Bệnh đốm lá", "CY013": "Rệp sáp, Bệnh đốm lá", "CY014": "Đuông dừa, Bệnh đốm lá", "CY015": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY016": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY017": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY018": "Sâu ăn lá, Mối", "CY019": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY020": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY021": "Sâu ăn lá", "CY022": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY023": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY024": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY025": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY026": "Bọ trĩ, Rệp sáp, Sâu ăn lá", "CY027": "Rệp sáp, Bệnh đốm lá, Sâu ăn lá", "CY028": "Rệp sáp, Rệp muội, Bọ trĩ, Bệnh đốm lá", "CY029": "Rệp sáp, Nhện đỏ, Bệnh đốm lá", "CY030": "Bệnh đốm lá, Cháy lá", "CY031": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY032": "Bệnh đốm lá, Bệnh thối rễ, Rệp sáp", "CY033": "Rệp sáp, Rệp muội, Bọ trĩ, Bệnh đốm lá", "CY034": "Rệp sáp, Rệp muội, Bọ trĩ, Bệnh đốm lá", "CY035": "Bọ trĩ, Rệp sáp, Thán thư, Sâu ăn lá", "CY036": "Rệp sáp, Rệp muội, Bọ trĩ, Bệnh đốm lá", "CY037": "Sâu ăn lá, Rệp sáp", "CY038": "Rệp muội, Bọ trĩ, Sâu ăn lá, Bệnh thối rễ", "CY039": "Rệp muội, Bọ trĩ, Sâu ăn lá, Bệnh thối rễ", "CY040": "Rệp sáp, Rệp muội, Bọ trĩ, Bệnh đốm lá", "CY041": "Rệp sáp, Rệp muội, Bọ trĩ, Bệnh đốm lá", "CY042": "Rệp muội, Bọ trĩ, Sâu ăn lá, Bệnh thối rễ", "CY043": "Rệp sáp, Rệp muội, Sâu ăn lá", "CY044": "Bệnh đốm lá, Thán thư, Bệnh thối rễ", "CY045": "Rệp sáp, Rệp muội, Bọ trĩ, Bệnh đốm lá", "CY046": "Rệp sáp, Bệnh thối rễ, Cháy lá", "CY047": "Rệp sáp, Rệp muội, Bọ trĩ, Bệnh đốm lá", "CY048": "Rệp sáp, Sâu ăn lá", "CY049": "Rệp sáp, Rệp muội, Nhện đỏ", "CY050": "Nhện đỏ, Rệp sáp, Bọ trĩ", "CY051": "Rệp sáp, Rệp muội, Bọ trĩ, Bệnh đốm lá", "CY052": "Rệp sáp, Rệp muội, Bọ trĩ, Bệnh đốm lá", "CY053": "Rệp sáp, Nhện đỏ, Bệnh thối rễ, Ốc sên", "CY054": "Rệp sáp, Nhện đỏ, Bệnh thối rễ, Ốc sên", "CY055": "Rệp sáp, Rệp muội, Bọ trĩ, Bệnh đốm lá", "CY056": "Rệp muội, Bọ trĩ, Sâu ăn lá, Bệnh thối rễ", "CY057": "Rệp sáp, Nhện đỏ, Bệnh thối rễ, Ốc sên", "CY058": "Bệnh thối rễ, Ốc sên", "CY059": "Bệnh thối rễ, Rệp muội", "CY060": "Rệp muội, Bọ trĩ, Sâu ăn lá, Bệnh thối rễ", "CY061": "Rệp muội, Bọ trĩ, Sâu ăn lá, Bệnh thối rễ", "CY062": "Rệp muội, Bọ trĩ, Sâu ăn lá, Bệnh thối rễ", "CY063": "Ốc sên, Rệp muội", "CY064": "Ốc sên, Rệp muội", "CY065": "Rệp muội, Sâu ăn lá, Nấm phấn trắng", "CY066": "Rệp muội, Bọ trĩ, Sâu ăn lá, Bệnh thối rễ", "CY067": "Rệp muội, Bọ trĩ, Sâu ăn lá, Bệnh thối rễ", "CY068": "Rệp muội, Nhện đỏ, Sâu ăn lá", "CY069": "Rệp muội, Bọ trĩ, Sâu ăn lá, Bệnh thối rễ", "CY070": "Bệnh thối rễ, Rệp sáp", "CY071": "Rệp sáp, Nhện đỏ, Bệnh thối rễ, Ốc sên", "CY072": "Rệp sáp, Nhện đỏ, Bệnh thối rễ, Ốc sên", "CY073": "Bệnh thối rễ", "CY074": "Rệp sáp, Sâu ăn lá, Bệnh đốm lá", "CY075": "Rệp sáp, Bệnh đốm lá, Ốc sên", "CY076": "Sâu ăn lá, Rệp sáp, Rệp muội", "CY077": "Rệp sáp, Sâu ăn lá, Bệnh đốm lá", "CY078": "Rệp muội, Ốc sên", "CY079": "Rệp muội, Sâu ăn lá", "CY080": "Rệp muội, Sâu ăn lá", "CY081": "Sâu đục thân, Rệp sáp, Thán thư", "CY082": "Sâu ăn lá, Rệp sáp", "CY083": "Rệp sáp, Sâu đục thân", "CY084": "Rệp sáp, Rệp muội, Bọ trĩ, Bệnh đốm lá", "CY085": "Sâu ăn lá, Mối", "CY086": "Sâu ăn lá, Bệnh đốm lá, Kiến", "CY087": "Rệp sáp, Rệp muội, Bọ trĩ, Bệnh đốm lá", "CY088": "Rệp sáp, Rệp muội, Bọ trĩ, Bệnh đốm lá", "CY089": "Sâu ăn lá, Bệnh đốm lá, Kiến", "CY090": "Sâu ăn lá, Bệnh đốm lá, Kiến", "CY091": "Sâu ăn lá, Bệnh đốm lá", "CY092": "Sâu ăn lá, Ốc sên", "CY093": "— (cỏ dại, nhổ bỏ)", "CY094": "— (cỏ dại, nhổ bỏ)", "CY095": "— (cỏ dại, nhổ bỏ)", "CY096": "— (cỏ dại, nhổ bỏ)", "CY097": "— (cỏ dại, nhổ bỏ)", "CY098": "— (cỏ dại, nhổ bỏ)", "CY099": "— (cỏ dại, nhổ bỏ)", "CY100": "— (cỏ dại, nhổ bỏ)", "CY101": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY102": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY103": "Bọ trĩ, Nhện đỏ, Bệnh đốm lá, Nấm phấn trắng", "CY104": "Rệp sáp, Rệp muội, Bọ trĩ, Bệnh đốm lá", "CY105": "Rệp sáp, Rệp muội, Nhện đỏ", "CY106": "Rệp sáp, Bệnh đốm lá", "CY107": "Sâu ăn lá, Rệp muội, Ốc sên", "CY108": "Sâu ăn lá, Rệp muội, Ốc sên", "CY109": "Sâu ăn lá, Rệp muội, Ốc sên", "CY110": "Rệp muội, Bọ trĩ, Sâu ăn lá, Bệnh thối rễ", "CY111": "Rệp sáp, Sâu ăn lá, Bệnh đốm lá", "CY112": "Sâu ăn lá, Rệp sáp", "CY113": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY114": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY115": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY116": "Sâu ăn lá", "CY117": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY118": "Sâu ăn lá, Rệp sáp, Bệnh đốm lá, Sâu đục thân", "CY119": "Bọ cánh cứng hại dừa, Bệnh đốm lá", "CY120": "Bọ cánh cứng hại dừa, Bệnh đốm lá", "CY121": "Bọ cánh cứng hại dừa, Rệp sáp", "CY122": "Rệp sáp, Bệnh đốm lá", "CY123": "Rệp sáp, Cháy lá", "CY124": "Rệp sáp, Cháy lá", "CY125": "Rệp sáp, Sâu ăn lá", "CY126": "Sâu ăn lá, Bọ trĩ, Nhện đỏ", "CY127": "Rệp sáp, Rệp muội, Bọ trĩ", "CY128": "Rệp sáp, Bệnh đốm lá", "CY129": "Rệp sáp, Rệp muội, Bọ trĩ, Bệnh đốm lá", "CY130": "Bệnh đốm lá, Rệp sáp", "CY131": "Rệp sáp, Bệnh thối rễ", "CY132": "Rệp sáp, Bệnh thối rễ, Bệnh đốm lá", "CY133": "Rệp sáp, Bọ trĩ", "CY134": "Rệp muội, Bọ trĩ, Sâu ăn lá, Bệnh thối rễ", "CY135": "Rệp muội, Bọ trĩ, Sâu ăn lá, Bệnh thối rễ", "CY136": "Ốc sên, Bệnh đốm lá", "CY137": "Sâu ăn lá, Bệnh đốm lá, Kiến", "CY138": "Sâu ăn lá, Bệnh đốm lá, Kiến", "CY139": "Sâu ăn lá, Bệnh đốm lá, Kiến", "CY140": "Sâu ăn lá, Bệnh đốm lá", "CY141": "— (cỏ dại, nhổ bỏ)"};
const DV_03 = [{"Mã": "DV37", "Tên việc": "Cắt tỉa cây hàng viền, hàng rào", "Nhóm thực hiện": "Nhà thầu", "Lịch": "Có lịch", "Tần suất": "1 lần/kỳ tháng (20 → 19)", "Áp dụng": "Danh sách hàng rào", "Ảnh": "Bắt buộc"}, {"Mã": "DV38", "Tên việc": "Bón phân cây thủy sinh", "Nhóm thực hiện": "Nhà thầu", "Lịch": "Có lịch", "Tần suất": "1 lần/kỳ tháng (20 → 19)", "Áp dụng": "Hồ thủy sinh Villa 1–24", "Ảnh": "Bắt buộc"}];
const LOI_03 = [["Thủy sinh", "Chăm sóc cây thủy sinh", "Trung bình"], ["Thủy sinh", "Hồ thủy sinh có rong, rêu", "Trung bình"]];
const BB_03 = [{"loai": "Bãi biển", "ma": "BB01", "ten": "Bãi cát Aura"}, {"loai": "Bãi biển", "ma": "BB02", "ten": "Bãi ghế tắm nắng và sân bóng chuyền"}, {"loai": "Bãi biển", "ma": "BB03", "ten": "Villa 01–06"}, {"loai": "Bãi biển", "ma": "BB04", "ten": "Villa 07–14"}];
const DOI_THEO_CD_03 = {"Cắt cỏ": "Đội cơ động", "Vận chuyển": "Đội cơ động", "Bón phân + phun thuốc": "Đội cơ động", "Cắt tỉa cây bóng mát": "Đội cơ động", "Nhân viên khu vực": "Đội khu vực", "Nhân viên vườn ươm": "Đội khu vực"};
const CN_DOI_03 = {"CN02": "Đội khu vực", "CN03": "Đội cơ động"};

function khoiTao03_(nen, log) {
  Object.keys(NEN_03).forEach(function (t) { if (taoTrangNeuThieu_(nen, t, NEN_03[t])) log.push('Thêm trang ' + t); });
  // cột mới ở danh mục
  themCot_(nen, 'DanhMucCay', 'Dịch hại thường gặp', function (r) { return CAY_DH_03[r['Mã']] || ''; }, log);
  themCot_(nen, 'ViTri', 'Có mái che', function () { return ''; }, log);
  // đầu việc DV37, DV38
  upsert_(nen, 'DauViec', DV_03, log);
  // lỗi thủy sinh
  const loi = nen.getSheetByName('LoiCanhQuan');
  if (loi) { const co = loi.getDataRange().getValues().map(function (r) { return String(r[1]); }); const them = LOI_03.filter(function (r) { return co.indexOf(r[1]) < 0; }); if (them.length) { loi.getRange(loi.getLastRow() + 1, 1, them.length, 3).setValues(them); log.push('Thêm ' + them.length + ' lỗi thủy sinh'); } }
  // điểm bãi biển
  upsert_(nen, 'DiemKhac', BB_03.map(function (x) { return { 'Loại': x.loai, 'Mã': x.ma, 'Tên': x.ten }; }), log);
  // đội theo chức danh, đúng bảng ChucDanh trong GreenLog_CongNhan (chỉ điền ô Đội đang trống)
  const cn = nen.getSheetByName('CongNhan');
  if (cn) { const v = cn.getDataRange().getValues(); const h = v[0].map(String); const cMa = h.indexOf('Mã'), cDoi = h.indexOf('Đội');
    if (cMa >= 0 && cDoi >= 0) for (let i = 1; i < v.length; i++) { const cd = h.indexOf('Chức danh') >= 0 ? String(v[i][h.indexOf('Chức danh')]) : ''; const doi = CN_DOI_03[v[i][cMa]] || DOI_THEO_CD_03[cd]; if (doi && !v[i][cDoi]) cn.getRange(i + 1, cDoi + 1).setValue(doi); } }
}
function themCot_(ss, ten, cot, giaTri, log) {
  const sh = ss.getSheetByName(ten); if (!sh || sh.getLastRow() < 1) return;
  const v = sh.getDataRange().getValues(); const h = v[0].map(String); if (h.indexOf(cot) >= 0) return;
  const c = sh.getLastColumn() + 1; sh.getRange(1, c).setValue(cot).setFontWeight('bold');
  if (v.length > 1) sh.getRange(2, c, v.length - 1, 1).setValues(v.slice(1).map(function (r) { const o = {}; h.forEach(function (k, i) { o[k] = r[i]; }); return [giaTri(o)]; }));
  log.push(ten + ' + cột ' + cot);
}
function upsert_(ss, ten, rows, log) {
  const sh = ss.getSheetByName(ten); if (!sh) return;
  const v = sh.getDataRange().getValues(); const h = v[0].map(String); const cMa = h.indexOf('Mã'); if (cMa < 0) return;
  rows.forEach(function (o) {
    Object.keys(o).forEach(function (k) { if (h.indexOf(k) < 0) { h.push(k); sh.getRange(1, h.length).setValue(k).setFontWeight('bold'); } });
    const i = v.findIndex(function (r) { return r[cMa] === o['Mã']; });
    if (i > 0) Object.keys(o).forEach(function (k) { sh.getRange(i + 1, h.indexOf(k) + 1).setValue(o[k]); });
    else { sh.appendRow(h.map(function (k) { return o[k] !== undefined ? o[k] : ''; })); log.push(ten + ' + ' + o['Mã']); }
  });
}

/* ================= KhoiTao04.gs ================= */
/* GreenLog 0.4 – tạo các trang dữ liệu mới (chỉ thêm cái còn thiếu, chạy lại không sao). Cột còn thiếu được ghiLo_ tự thêm khi ghi. */
const TRANG_04 = {
  KhoVatTu: ['Mã VT', 'Tên', 'Nhóm', 'ĐVT', 'Tồn tối thiểu', 'Người dùng', 'Dùng cho', 'Vị trí kho', 'Trạng thái', 'Ảnh'],
  KhoGiaoDich: ['Mã GD', 'Ngày', 'Giờ', 'Mã VT', 'Tên VT', 'Loại', 'Số lượng', 'Đơn giá', 'Nguồn', 'Thành tiền', 'Việc', 'Mã ghi gốc', 'Người', 'Ảnh', 'Ghi chú'],
  DungCu: ['Mã DC', 'Tên', 'Loại', 'Người giữ', 'Ngày giao', 'Trạng thái', 'Ghi chú', 'Ảnh', 'Nguồn', 'Đơn giá', 'Ngày nhập', 'Hạn dùng (tháng)', 'Ảnh nhập', 'Hóa đơn', 'Ảnh giao', 'Đã nhận', 'Giờ nhận'],
  DungCuMuon: ['Mã', 'Ngày', 'Mã DC', 'Tên', 'Người', 'Giờ mượn', 'Giờ trả', 'Mượn cho', 'Hẹn trả', 'Người ghi', 'Người nhận lại', 'Tình trạng trả', 'Ghi chú', 'Ảnh trả'],
  KiemTraDC: ['Mã KT', 'Tháng', 'Lần', 'Chặng', 'Ngày giao', 'Người', 'Trạng thái', 'Kết quả', 'Ảnh', 'Ghi chú', 'Giờ nộp'],
  BaoTriPH: ['Mã BT', 'Ngày tạo', 'Máy', 'Mã mốc', 'Mốc', 'Giờ máy', 'Trạng thái', 'Giao cho', 'Ngày phát hành', 'Việc cần làm', 'Ngày xong', 'Đã làm', 'Ảnh', 'Ghi chú', 'Người ghi'],
  MayHong: ['Mã', 'Ngày báo', 'Máy', 'Lỗi', 'Ảnh', 'Người báo', 'Trạng thái', 'Thợ ngoài', 'Chi phí', 'Ngày xong', 'Số ngày nằm'],
  NghiNoiBo: ['Ngày', 'Người', 'Người ghi', 'Giờ ghi'],
  BanGiao: ['Mã', 'Ngày', 'Việc', 'Tên việc', 'Người giao', 'Giờ giao', 'Giao cho', 'Nội dung', 'Ảnh', 'Trạng thái', 'Người nhận', 'Giờ nhận', 'Giờ làm', 'Kết quả', 'Ảnh kết quả'], // 0.28.4
  GopY: ['Mã', 'Giờ', 'Người', 'Vai', 'Màn', 'Tên màn', 'Nội dung', 'Ảnh', 'Thiết bị', 'Trạng thái', 'Ghi chú xử lý'],
  KhachDen: ['Mã', 'Ngày đến', 'Danh sách', 'Số phòng', 'Nguồn', 'Hạn kiểm tra', 'Người nhập', 'Giờ nhập'], // 0.25.0
  KhachDenKT: ['Mã', 'Ngày', 'Phòng', 'Kết quả', 'Lỗi', 'Ghi chú', 'Ảnh', 'Phiếu', 'Chi tiết', 'Người ghi', 'Giờ ghi'],
  VillaRiengTu: ['Mã', 'Phòng', 'Từ ngày', 'Đến ngày', 'Đến giờ', 'Ghi chú', 'Trạng thái', 'Người ghi', 'Giờ ghi', 'Người mở', 'Giờ mở'],
  DungCuLichSu: ['Mã', 'Ngày', 'Giờ', 'Mã DC', 'Tên', 'Loại', 'Người', 'Ảnh', 'Giá trị', 'Ghi chú'],
  TienDoViec: ['Mã', 'Ngày', 'Đội', 'Mã GV', 'Chuỗi', 'Nội dung', 'Vị trí', 'Bắt đầu', 'Tiến độ', 'Kết quả', 'Ảnh', 'Ghi chú', 'Người ghi'],
  CongKyLichSu: ['Năm', 'Kỳ', 'Phần', 'Từ', 'Đến', 'Công thực tế', 'Công hợp đồng', 'Công giám sát', 'Chênh lệch', 'Nguồn', 'Ghi chú', 'Người ghi', 'Giờ ghi'],
  CayDacBiet: ['Mã cây', 'STT', 'Cụm', 'Khu vực', 'Vị trí', 'Tên cây', 'Số lượng', 'ĐVT', 'Lý do', 'Tình trạng', 'Biện pháp', 'Thuốc / phân', 'Liều lượng', 'Tần suất (ngày)', 'Đội phụ trách', 'Ảnh ban đầu', 'Ngày đưa vào', 'Trạng thái', 'Ghi chú', 'Người ghi', 'Giờ ghi'], // 0.4.9
  CayDacBietCS: ['Mã', 'Mã cây', 'Ngày', 'Cụm', 'Khu vực', 'Vị trí', 'Tên cây', 'Số cây làm', 'Phương pháp', 'Thuốc / phân', 'Liều lượng', 'Đánh giá', 'Ảnh', 'Ghi chú', 'Người ghi', 'Giờ ghi'],
  ChotNam: ['Năm', 'Từ', 'Đến', 'Công thực tế', 'Công hợp đồng', 'Chênh lệch', 'Trạng thái', 'Người chốt', 'Giờ chốt', 'Chi tiết'],
  KubotaLuot: ['Mã', 'Ngày', 'Người', 'Giờ nhận', 'Đồng hồ nhận', 'Ảnh nhận', 'Giờ trả', 'Đồng hồ trả', 'Ảnh trả', 'Số giờ', 'Dầu (lít)', 'Trạng thái', 'Nhận bàn giao từ', 'Bàn giao cho', 'Giờ chạy không ghi'],
  KubotaChuyen: ['Mã', 'Ngày', 'Giờ', 'Mã lượt', 'Loại hàng', 'Bộ phận', 'Người ghi'],
  DotMua: ['Mã đợt', 'Loại', 'Năm', 'Giai đoạn', 'Giai đoạn tên', 'Bắt đầu', 'Hạn', 'Kết thúc', 'Trạng thái', 'Người khởi chạy', 'Tóm tắt'],
  DotMuaGhi: ['Mã', 'Mã đợt', 'Loại', 'Việc', 'Ngày', 'Khu', 'Tên khu', 'Đã làm', 'Không cần làm', 'Lý do không làm', 'Mét lưới', 'Số cọc', 'Lưới dùng lại (m)', 'Lưới bỏ (m)', 'Cọc dùng lại', 'Cọc hỏng', 'Ảnh', 'Ghi chú', 'Xong khu', 'Ưu tiên', 'Người ghi', 'Giờ ghi'],
  AnhDaiDien: ['Tên', 'Ảnh', 'Người sửa', 'Giờ sửa'],
  LinkViec: ['Mã link', 'Ngày', 'Loại', 'Tiêu đề', 'Dặn', 'Mã vị trí', 'Danh sách', 'Khối lượng', 'Mã phiếu', 'Người nhận', 'Đội', 'Người tạo', 'Giờ tạo', 'Giờ mở', 'Trạng thái', 'Link trước'],
  LinkViecKetQua: ['Mã link', 'Mục', 'Loại', 'Ảnh', 'Tình trạng', 'Khối lượng', 'Ghi chú', 'Người', 'Giờ'],
  VuonUomNoiThat: ['Ngày', 'Vườn ươm', 'Việc', 'Tên cây', 'Số lượng', 'ĐVT', 'Chất cải tạo đất hữu cơ (bao)', 'Mô tả', 'Ảnh', 'Người ghi', 'Loại ghi', 'Xuất đi'],
  NhacNho: ['Mã', 'Ngày', 'Nguồn', 'Nội dung', 'Giao đội', 'Trạng thái'], DuaVaoHop: ['Mã', 'Ngày', 'Nội dung', 'Nguồn', 'Trạng thái'],
  KhoKhan: ['Mã', 'Ngày', 'Nội dung', 'Trạng thái'], HoanViec: ['Mã', 'Ngày', 'Việc', 'Lý do', 'Ngày làm bù'], TraoDoi: ['Mã', 'Mã BT', 'Nội dung', 'Người ghi', 'Giờ ghi'],
  DeXuatCay: ['Mã', 'Tên cây', 'Trạng thái'], CayDanhMuc: ['Mã', 'Tên Việt', 'Tên Anh', 'Tên khoa học'], CaiDat: ['Khóa', 'Giá trị'],
  KyDinhKy: ['Kỳ', 'Từ ngày', 'Đến ngày', 'Trạng thái'], NgayLe: ['Ngày', 'Tên'], NgayLamViec: ['Ngày', 'Đội', 'Loại', 'Giờ'],
  GiaoViecNgay: ['Mã', 'Ngày', 'Đội', 'Nội dung', 'Người', 'Trạng thái'], NghiemThu: ['Kỳ', 'Số hiệu', 'Trạng thái'], BaoCaoTuan: ['Mã', 'Tuần', 'Đội', 'Nội dung'],
  DaoTaoDiemDanh: ['Mã ĐT', 'Buổi', 'Người', 'Có mặt'], DaoTaoDeXuat: ['Mã', 'Mã ĐT', 'Nội dung', 'Trạng thái'], KetQuaThi: ['Mã ĐT', 'Mã SOP', 'Người', 'Điểm'],
  SOPDoc: ['Mã SOP', 'Phiên bản', 'Người đọc', 'Giờ đọc'], AnhDanhMuc: ['Loại', 'Tên', 'Ảnh', 'Người sửa', 'Giờ sửa'], TuiThuocDua: ['Đợt', 'Loại dòng', 'Mã cây', 'Số túi', 'Ảnh'], BaoTriMay: ['Ngày', 'Máy', 'Mốc', 'Đã làm', 'Ảnh'],
  DanhDauSlide: ['Mã', 'Bảng', 'Khóa', 'Tuần'], BaoCaoGM: ['Tháng', 'Chỉ số', 'Giá trị'], PhanQuyenViec: ['Áp cho', 'Mã việc', 'Mức'],
  KhuPhuTrach: ['Khu', 'Mã công nhân', 'Tối đa'], PhunLai: ['Mã', 'Mã NK', 'Ngày', 'Lý do'],
  /* 0.4.10 */
  TangCa: ['Ngày', 'Mã CN', 'Đội', 'Số giờ', 'Lý do', 'Ảnh', 'Người ghi', 'Trạng thái duyệt', 'Người duyệt', 'Giờ duyệt', 'Khóa'],
  DieuNguoiTam: ['Ngày', 'Mã CN', 'Từ cụm', 'Đến cụm', 'Người ghi'], LichSuKhu: ['Ngày', 'Cụm', 'Mã CN', 'Người ghi'],
  ChuKy: ['Loại tài liệu', 'Mã tài liệu', 'Vai', 'Người ký', 'Chữ ký', 'Giờ ký'],
  DuAnNT: ['Mã DANT', 'Tên', 'Nhà thầu', 'Đại diện nhà thầu', 'SĐT nhà thầu', 'Số hợp đồng', 'Giá trị HĐ', 'Chủ đầu tư', 'Mã vị trí', 'Khởi công', 'Hoàn thành dự kiến', 'Bảo hành (tháng)', 'Phạm vi', 'Trạng thái', 'Người tạo'],
  DuAnNTHoSo: ['Mã DANT', 'Bước', 'Mẫu', 'Số', 'Ngày', 'Nội dung', 'Ảnh', 'Ký KS', 'Ký NT', 'Người ký NT', 'Người tạo'],
  DuAnNTThanhToan: ['Mã DANT', 'Đợt', 'Số tiền', 'Ngày', 'Điều kiện', 'Người ghi'],
  KhachXem: ['Mã', 'Tên', 'Hết hạn', 'Thu hồi', 'Ghi chú', 'Người tạo', 'Giờ tạo'], KhachXemLog: ['Mã khách', 'Tên', 'Giờ', 'Việc'],
  SuKienCho: ['Mã', 'Người gửi', 'Tiêu đề', 'Ngày nhận', 'Sự kiện (JSON)', 'File', 'Trạng thái', 'Người duyệt', 'Giờ duyệt'],
  GhiChu: ['Mã GC', 'Tiêu đề', 'Nội dung', 'Danh sách', 'Nhãn', 'Màu', 'Ghim', 'Hạn', 'Giờ nhắc', 'Trạng thái', 'Người ghi', 'Giờ sửa'],
  MamHoc: ['Câu hỏi', 'Người', 'Giờ', 'Mầm trả lời', 'Đã dạy'],
  /* 0.4.11 */ KhoThuoc: ['Tên', 'Trạng thái', 'Số lượng', 'Ảnh', 'Ghi chú', 'Người', 'Giờ'],
};
function khoiTao04() {
  const vh = vh_(); const log = [];
  Object.keys(TRANG_04).forEach(function (t) { if (!vh.getSheetByName(t)) { const sh = vh.insertSheet(t); sh.getRange(1, 1, 1, TRANG_04[t].length).setValues([TRANG_04[t]]).setFontWeight('bold'); sh.setFrozenRows(1); log.push('Thêm trang ' + t); } });
  [['CayNoiThat', 'Ảnh'], ['CayNoiThat', 'Ghi chú'], ['MaySangCat', 'Loại'], ['MaySangCat', 'Lý do'], ['MaySangCat', 'Mã lượt'], ['BatThuong', 'Mã BT'], ['BatThuong', 'Trạng thái'], ['BatThuong', 'Mã phiếu'], ['Phieu', 'Yêu cầu làm lại'], ['Phieu', 'Mã BT'], ['Phieu', 'Lý do làm thêm'], ['GiaoViecNgay', 'Mã vị trí'], ['DongHoNuoc', 'Trạng thái'], ['DongHoNuoc', 'Ghi chú'], ['DungCuMuon', 'Mượn cho'], ['DungCuMuon', 'Hẹn trả'], ['DungCuMuon', 'Người ghi'], ['DungCuMuon', 'Người nhận lại'], ['DungCuMuon', 'Tình trạng trả'], ['DungCuMuon', 'Ghi chú'], ['DungCuMuon', 'Ảnh trả']].forEach(function (x) { themCot_(vh, x[0], x[1], function () { return ''; }, log); });
  chuyen042_(vh, log);
  viTriPhieu048_(log);
  cayDacBiet049_(vh, log);
  phamVi0410_(vh, log);
  console.log(log.join('\n') || 'Đủ trang 0.4'); return log;
}
/* 0.4.2: tách vườn ươm cây nội thất sang trang riêng; đổi tên Vườn ươm sân vườn → Vườn ươm cây bụi */
function chuyen042_(vh, log) {
  const sh = vh.getSheetByName('VuonUom'); const nt = vh.getSheetByName('VuonUomNoiThat'); if (!sh || !nt) return;
  const v = sh.getDataRange().getValues(); if (v.length < 2) return; const h = v[0]; const c = h.indexOf('Vườn ươm'); if (c < 0) return;
  const hn = nt.getRange(1, 1, 1, nt.getLastColumn()).getValues()[0];
  const giu = [h]; const sang = [];
  v.slice(1).forEach(function (r) { if (r[c] === 'Vườn ươm cây nội thất') sang.push(hn.map(function (k) { const i = h.indexOf(k); return i < 0 ? '' : r[i]; })); else { if (r[c] === 'Vườn ươm sân vườn') r[c] = 'Vườn ươm cây bụi'; giu.push(r); } });
  if (sang.length) nt.getRange(nt.getLastRow() + 1, 1, sang.length, hn.length).setValues(sang);
  sh.clearContents(); sh.getRange(1, 1, giu.length, h.length).setValues(giu);
  vh.getSheets().forEach(function (t) { const r = t.getRange(1, 1, 1, Math.max(1, t.getLastColumn())); const h = r.getValues()[0]; let doi = false;
    h.forEach(function (x, i) { if (String(x).indexOf('anh Vũ') >= 0) { h[i] = String(x).replace('anh Vũ', 'Trưởng bộ phận'); doi = true; } }); if (doi) { r.setValues([h]); log.push('Đổi tên cột trang ' + t.getName()); } });
  vh.createTextFinder('Chờ anh duyệt kết thúc').replaceAllWith('Chờ Trưởng bộ phận duyệt kết thúc'); vh.createTextFinder('anh Vũ').replaceAllWith('Trưởng bộ phận');
  log.push('Vườn ươm: chuyển ' + sang.length + ' dòng sang VuonUomNoiThat, đổi tên vườn ươm cây bụi');
}

/* 0.4.8 · mục 143: 11 vị trí chỉ dùng cho phiếu giao việc (Áp dụng 8 việc chính = Không, không vào việc định kỳ).
   App cũng tự thêm khi khởi động; hàm này ghi vào trang ViTri để báo cáo, Excel có đủ tên. Nhóm lỗi mới (mục 144) do app sắp lại khi đọc. */
function viTriPhieu048_(log) {
  const sh = nen_().getSheetByName('ViTri'); if (!sh) return;
  const v = sh.getDataRange().getValues(); const ma = v.map(function (r) { return r[0]; }); const ten = v.map(function (r) { return r[3]; });
  const DS = [['VT265', 'Vườn ươm', 'Vườn ươm', 'Vườn ươm cây nội thất'], ['VT266', 'Vườn ươm', 'Vườn ươm', 'Vườn ươm cây bụi'], ['VT267', 'Islander', 'Islander', 'Islander'],
    ['VT268', 'Ký túc xá', 'Ký túc xá', 'KTX khu vực bãi bóng chuyền'], ['VT269', 'Ký túc xá', 'Ký túc xá', 'KTX trước cổng'], ['VT270', 'Ký túc xá', 'Ký túc xá', 'KTX dãy Crowne'],
    ['VT271', 'Ký túc xá', 'Ký túc xá', 'KTX dãy Movenpick'], ['VT272', 'Ký túc xá', 'Ký túc xá', 'KTX sân chính'], ['VT273', 'Khu kỹ thuật cây xanh', 'Khu kỹ thuật cây xanh', 'Hầm bơm cây xanh'],
    ['VT274', 'Vị Garden', 'Vị Garden', 'Vị Garden'], ['VT275', 'Khu kỹ thuật cây xanh', 'Khu kỹ thuật cây xanh', 'Bãi rác cây xanh giai đoạn 2'],
    ['VT276', 'Spa', 'Spa', 'Spa Tầng 1'],
    ['VT277', 'Spa', 'Spa', 'Spa Sảnh'],
    ['VT278', 'Spa', 'Spa', 'Spa locker nam'],
    ['VT279', 'Spa', 'Spa', 'Spa locker nữ'],
    ['VT280', 'Spa', 'Spa', 'Spa hành lang'],
    ['VT281', 'Hotel', 'Hotel', 'M Lounge'],
    ['VT282', 'Hotel', 'Hotel', 'Hành lang Islander'],
    ['VT283', 'Tầng 8', 'Tầng 8', 'Tầng 8 (nhà hàng)'],
    ['VT284', 'Tầng 8', 'Tầng 8', 'Tầng 8 (khu bên ngoài)'],
    ['VT285', 'Hotel', 'Hotel', 'Nhà vệ sinh khách Wing B Hotel'],
    ['VT286', 'Hotel', 'Hotel', 'Nhà vệ sinh khách Wing A Hotel'],
    ['VT287', 'Hotel', 'Hotel', 'Máy nước lọc Wing A Hotel'],
    ['VT288', 'Hotel', 'Hotel', 'Kidclub'],
    ['VT289', 'Hotel', 'Hotel', 'Hotel Lobby'],
    ['VT290', 'Hotel', 'Hotel', 'Hotel Waverly'],
    ['VT291', 'Residences', 'Residences', 'Residences - Làng Chài'],
    ['VT292', 'Residences', 'Residences', 'Residences - Bên ngoài Làng Chài'],
    ['VT293', 'Residences', 'Residences', 'Máy nước lọc Residences']];
  const them = DS.filter(function (r) { return ma.indexOf(r[0]) < 0 && ten.indexOf(r[3]) < 0; }).map(function (r) { const x = r.concat(['Không', 'Chỉ dùng cho phiếu giao việc']); while (x.length < v[0].length) x.push(''); return x.slice(0, Math.max(6, v[0].length)); });
  if (them.length) { sh.getRange(sh.getLastRow() + 1, 1, them.length, them[0].length).setValues(them); log.push('Thêm ' + them.length + ' vị trí chỉ dùng cho phiếu'); }
}

/* 0.4.9 · mục 165: nạp 24 dòng cây chăm sóc đặc biệt (file 16/11/2026) nếu trang còn trống; ảnh ban đầu nằm trong app (img/cdb) */
function cayDacBiet049_(vh, log) {
  const sh = vh.getSheetByName('CayDacBiet'); if (!sh || sh.getLastRow() > 1) return;
  const ds = [["CDB-01", "1", "KTX", "Khuôn viên KTX", "", "Dừa", "10", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-01.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-02", "2", "KTX", "Trước KTX", "", "Cau", "7", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-02.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-03", "3", "KTX", "STP", "", "Bàng", "1", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-03.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-04", "4", "KTX", "Khuôn viên KTX", "", "Xoài", "1", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-04.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-05", "5", "Đường N2", "Lối đi chính vào khách sạn", "", "Dừa", "9", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-05.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-06", "6", "Đường N2", "Lối đi chính vào khách sạn", "", "Kè Bạc", "1", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-06.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-07", "7", "Đường N2", "Lối đi chính vào khách sạn", "", "Chà Là", "44", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-07.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-08", "8", "Căn tin", "Xung quanh khu vực căn tin", "", "Dừa", "2", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-08.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-09", "9", "Căn tin", "Trước căn tin", "", "Phát Tài Núi", "2", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-09.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-10", "10", "Nhà xe", "Nhà xe", "", "Dừa", "2", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-10.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-11", "11", "Cánh A", "Cánh A, B", "", "Dừa", "5", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-11.jpg|img/cdb/CDB-11-2.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-12", "12", "Cánh B", "Cánh A, B", "", "Dừa", "4", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-12.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-13", "13", "Nhà hàng Aura", "Aura", "", "Dừa", "4", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-13.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-14", "14", "Lõi Hotel", "Khu vực lõi Hotel", "", "Cọ", "7", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-14.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-15", "15", "Ballroom", "Khu vực Ballroom", "", "Phát Tài Núi", "6", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-15.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-16", "16", "Ballroom", "Khu vực Ballroom", "", "Hoa Giấy", "5", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-16.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-17", "17", "Ballroom", "Khu vực Ballroom", "", "Cọ", "7", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-17.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-18", "18", "5 Lá Cờ", "Khu vực 5 lá cờ", "", "Cọ", "5", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-18.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-19", "19", "Lõi 49-74", "Khu vực lõi 49-74", "", "Dừa", "2", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-19.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-20", "20", "Condotel", "Khu vực Condotel", "", "Cọ", "2", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-20.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-21", "21", "Villa 25-48", "Trước Villa", "", "Dừa", "5", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-21.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-22", "22", "Villa 01-24", "Trước Villa", "", "Dừa", "1", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-22.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-23", "23", "Islander", "Trước Islander", "", "Dừa", "11", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-23.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"], ["CDB-24", "24", "Bãi biển", "Khu vực bãi biển", "", "Dừa", "10", "Cây", "", "Cây phát triển yếu", "Tưới Vitamin B1 + humic vào gốc cây hỗ trợ kích thích sinh trưởng của cây", "", "", "30", "", "img/cdb/CDB-24.jpg", "2026-11-16", "Đang theo dõi", "", "Trưởng bộ phận", "2026-11-16 08:00:00"]];
  sh.getRange(2, 1, ds.length, ds[0].length).setValues(ds); log.push('Nạp ' + ds.length + ' dòng cây chăm sóc đặc biệt');
}

/* 0.4.10 mục 179: thêm phạm vi '1 cây' cho báo phát hiện dịch hại */
function phamVi0410_(vh, log) {
  const sh = vh.getSheetByName('PhamViDichHai'); if (!sh) return;
  const v = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), 1).getValues().map(function (r) { return String(r[0]); });
  if (v.indexOf('1 cây') < 0) { sh.insertRowAfter(1); sh.getRange(2, 1).setValue('1 cây'); log.push('Thêm phạm vi dịch hại: 1 cây'); }
}

/* ================= Code.gs ================= */
/**
 * GreenLog – phần chạy ngầm (Google Apps Script), bản 0.3
 * Triển khai: Deploy → New deployment → Web app · Execute as: Me · Who has access: Anyone
 * Quyền dùng app do danh sách NguoiDung quyết định (đăng nhập Gmail), không phải do link.
 * Quy tắc ghi giống hệt chế độ chạy thử trong js/api.js.
 */
const TZ = 'Asia/Ho_Chi_Minh';
const PHIEN_NGAY = 60;
const CAP = { 'Không thấy': 0, 'Xem': 1, 'Ghi': 2, 'Duyệt': 3 };
const PHAN_HE = [
  ['homnay', 'Hôm nay / Lịch'], ['diemdanh', 'Điểm danh'], ['congnhan', 'Công nhân'], ['dinhky', 'Định kỳ / Tưới'],
  ['noibo', 'Việc nội bộ'], ['vuonuom', 'Vườn ươm cây bụi'], ['donghonuoc', 'Đồng hồ nước'],
  ['phieu', 'Phiếu / Dịch hại / Sổ trồng cây'], ['phunbon', 'Phun, bón'], ['duan', 'Dự án'], ['sukien', 'Sự kiện'],
  ['kehoach', 'KH tuần / KH tháng'], ['tuantra', 'Tuần tra'], ['ai', 'AI nhận diện'], ['baocao', 'Báo cáo'], ['danhmuc', 'Danh mục / Phân quyền'],
];
const COT_NHOM = { 'Tổ trưởng': 1, 'Quản lý nhà thầu': 2, 'Nhân viên nội bộ': 3, 'Trưởng bộ phận': 4 };

/* Bảng → [phân hệ, cấp tối thiểu để ghi]. GIỐNG js/api.js */
const BANG = {
  DiemDanh: ['diemdanh', 3], DuyetCong: ['diemdanh', 3], PhieuSuaCong: ['diemdanh', 3],
  TickDinhKy: ['dinhky', 3], AnhNgay: ['dinhky', 3], Tuoi: ['dinhky', 2], ViecHangNgay: ['dinhky', 2], KeHoachDinhKy: ['kehoach', 2],
  DongHoNuoc: ['donghonuoc', 2], VuonUom: ['vuonuom', 2], VuonUomNoiThat: ['noibo', 2],
  VeSinhBien: ['noibo', 2], KiemTraBien: ['noibo', 2], VuonRau: ['noibo', 2], ThuHoach: ['noibo', 2], CayNoiThat: ['noibo', 2],
  RacHuuCo: ['noibo', 2], PhanCompost: ['noibo', 2], MaySangCat: ['noibo', 2],
  Phieu: ['phieu', 3], PhieuLichSu: ['phieu', 3], DichHai: ['phieu', 2], DichHaiCapNhat: ['phieu', 2], SoTrongCay: ['phieu', 2], BatThuong: ['phieu', 2],
  NhatKyPhunBon: ['phunbon', 2], NhatKyPhunBonChiTiet: ['phunbon', 2], DeXuatThuoc: ['phunbon', 2], CongThucPha: ['phunbon', 3],
  DuAn: ['duan', 3], DuAnGiaiDoan: ['duan', 3], DuAnVatTu: ['duan', 3], DuAnTienDo: ['duan', 2],
  SuKien: ['sukien', 3], KeHoachTuan: ['kehoach', 2], TuanTra: ['tuantra', 3],
  ChamDiem: ['homnay', 3], KyCham: ['homnay', 3], CanhBaoBao: ['homnay', 3], ViecLapLai: ['homnay', 3],
  VanChuyen: ['dinhky', 3], ViecPhatSinh: ['homnay', 2], Hop: ['homnay', 3], DaoTao: ['homnay', 3], ThuVienSOP: ['homnay', 3],
  CongNhanDangKy: ['congnhan', 2], PhanQuyen: ['danhmuc', 3], UyQuyen: ['danhmuc', 3], ThoiTiet: ['homnay', 1], NhatKyThayDoi: ['homnay', 3],
};
const COT_NGUOI = ['Người thêm', 'Người ghi', 'Người tạo', 'Người tick', 'Người phun', 'Người báo', 'Người chấm', 'Người đọc', 'Người đăng ký', 'Người đề xuất', 'Người lập', 'Người phát hiện', 'Người tuần tra', 'Người kích hoạt', 'Người'];
const COT_GIO = ['Giờ thêm', 'Giờ ghi', 'Giờ tạo', 'Giờ tick', 'Giờ đăng ký', 'Thời điểm', 'Ngày giờ', 'Kích hoạt lúc', 'Cập nhật gần nhất'];
const MA_SO = { ViecPhatSinh: ['Mã PS', 'PS'], Hop: ['Mã họp', 'H'], DaoTao: ['Mã ĐT', 'ĐT'], ThuVienSOP: ['Mã SOP', 'SOP'], Phieu: ['Mã phiếu', 'P'], DichHai: ['Mã DH', 'DH'], NhatKyPhunBon: ['Mã NK', 'NK'], SuKien: ['Mã SK', 'SK'], DuAn: ['Mã DA', 'DA'],
  TuanTra: ['Mã tuần tra', 'TT'], ViecLapLai: ['Mã LL', 'LL'], CongNhanDangKy: ['Mã ĐK', 'ĐK'], DeXuatThuoc: ['Mã ĐX', 'ĐX'], KeHoachTuan: ['Mã KHT', 'KT'],
  KeHoachDinhKy: ['Mã KH', 'KH'], CongThucPha: ['Mã CT', 'CT'], PhieuSuaCong: ['Mã phiếu', 'SC'], CanhBaoBao: ['Mã đợt', 'BAO'] };
const HAN_GIO = { 'Khẩn cấp': 2, 'Cao': 24, 'Trung bình': 72, 'Thấp': 168 };
const TT_DD = 'Trạng thái (Có mặt/Vắng/Về sớm)';

/* ================= Cổng vào ================= */
function doGet() { return json_({ ok: true, ten: 'GreenLog API', luc: bayGio_() }); }

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, loi: 'Yêu cầu không hợp lệ' }); }
  KHO_ = sbChinhThuc_() || (req.kho === 'sb' && sbCo_()) ? 'sb' : ''; // GĐ2: chính thức → luôn Supabase; bản thử /sb/ → Supabase, không đụng Sheet
  try {
    if (req.action === 'dangNhap') return json_({ ok: true, data: dangNhap_(req.idToken) });
    // mục 82: link việc cho nhân viên — không đăng nhập, chỉ thao tác trong đúng 1 việc, hết hạn 18:00
    if (String(req.action).indexOf('link.') === 0 && typeof LINK_API !== 'undefined' && LINK_API[req.action]) return json_({ ok: true, data: LINK_API[req.action](req) });
    // mục 196: khách xem bằng link có hạn
    if (req.action === 'khach.vao') return json_({ ok: true, data: khachVao_(req) });
    // hộp thư riêng của GreenLog gửi email sự kiện về (không đọc Gmail của ai)
    if (req.action === 'email.nhan') return json_({ ok: true, data: nhanEmailSuKien_(req) });
    const u = nguoiTuPhien_(req.token);
    if (!u) return json_({ ok: false, loi: 'HET_PHIEN' });
    const fn = API[req.action];
    if (!fn) return json_({ ok: false, loi: 'Không có chức năng ' + req.action });
    // mất sóng gửi lại: cùng mã lệnh (cid) chỉ làm một lần
    const c = CacheService.getScriptCache();
    if (req.cid && KHO_ && !sbChinhThuc_()) req.cid = 'SB' + req.cid;
    if (req.cid) { const cu = c.get('CID_' + req.cid); if (cu) return json_(JSON.parse(cu)); }
    HOAN_ = null;
    if (u.khach && ['khoiDong', 'docNhieu', 'thoiTiet'].indexOf(req.action) < 0) throw new Error('Tài khoản khách chỉ được xem');
    riengKiem_(u, req);
    const out = { ok: true, data: riengLoc_(u, req.action, khachLoc_(u, req.action, fn(u, req))) };
    if (HOAN_ && req.action !== 'hoanTac') out.hoan = nhoHoan_(u, HOAN_);
    if (req.action === 'khoiDong' || req.action === 'docNhieu') { // 01/12: dữ liệu không đổi so với bản trên máy thì chỉ báo "không đổi"
      const bam = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(out.data), Utilities.Charset.UTF_8));
      if (req.bam && req.bam === bam) return json_({ ok: true, khongDoi: true, bam: bam });
      out.bam = bam;
    }
    if (req.cid) { try { c.put('CID_' + req.cid, JSON.stringify(out), 21600); } catch (er) { c.put('CID_' + req.cid, JSON.stringify({ ok: true, data: { daNhan: true } }), 21600); } }
    return json_(out);
  } catch (err) {
    console.error(err && err.stack || err);
    return json_({ ok: false, loi: String(err && err.message || err) });
  }
}

const API = {
  'khoiDong': khoiDong_, 'docNhieu': docNhieu_, 'ghi': function (u, r) { return ghiAPI_(u, r); }, 'ghiNhieu': ghiNhieu_, 'sua': sua_, 'xoa': xoa_,
  'diemDanh.gui': function (u, r) { if (u.nhom === 'Quản lý nhà thầu') throw new Error('Anh Pháp chỉ tự điểm danh cho mình'); return ghiDD_(u, r); },
  'diemDanh.tuDiem': ddTuDiem_, 'diemDanh.huyTuDiem': ddHuyTuDiem_, 'diemDanh.duyet': ddDuyet_,
  'dinhKy.luu': dkLuu_, 'phieu.tao': phieuTao_, 'phieu.chuyen': phieuChuyen_,
  'congNhan.duyet': cnDuyet_, 'congNhan.sua': cnSua_, 'danhMuc.lamMoi': dmLamMoi_, 'anh.boTrung': anhBoTrung_, 'ai.khachDen': aiKhachDen_, 'ai.phieuAnh': aiPhieuAnh_, 'baoCao.ngay': baoCaoNgayAPI_, 'baoCao.giong': baoCaoGiongAPI_, 'baoCao.giongTai': bcGiongTaiAPI_, 'vanChuyen.gui': vcGui_, 'hoanTac': hoanTac_, 'thoiTiet': function () { return thoiTiet_(); },
  'lienKet.tt': lkTrangThai_, 'lienKet.ma': lkMa_, 'lienKet.cho': lkCho_, 'ai.cay': aiCay_, 'ai.trieuChung': aiTrieuChung_, 'ai.troLy': aiTroLy_, 'ai.suKien': aiSuKien_, 'thuNghiem.tt': function (u) { return thuNghiemTT_(); }, 'sb.phien': sbPhien_, 'anh.luu': anhLuu_, 'push.dangKy': dangKyDay_, 'push.huy': huyDay_, 'push.caiDat': caiDatDay_, 'push.lichSu': lichSuDay_, 'push.thu': thuDay_, 'thuNghiem.chot': chotThuNghiem_, 'thuNghiem.dauKy': dauKyKho_,
};

/* ================= Đăng nhập, quyền ================= */
function dangNhap_(idToken) {
  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('Không xác minh được tài khoản Google');
  const t = JSON.parse(res.getContentText());
  if (t.aud !== prop_('CLIENT_ID')) throw new Error('Mã đăng nhập không đúng ứng dụng');
  if (String(t.email_verified) !== 'true') throw new Error('Gmail chưa xác minh');
  const u = timNguoiDung_(String(t.email).toLowerCase());
  if (!u) throw new Error('Gmail ' + t.email + ' chưa có trong danh sách người dùng GreenLog. Nhờ Trưởng bộ phận thêm vào.');
  const token = Utilities.getUuid() + Utilities.getUuid().slice(0, 8);
  PropertiesService.getScriptProperties().setProperty('S_' + token, JSON.stringify({ email: u.gmail, het: Date.now() + PHIEN_NGAY * 864e5 }));
  return { token: token, user: u };
}
function nguoiTuPhien_(token) {
  if (!token) return null;
  const raw = PropertiesService.getScriptProperties().getProperty('S_' + token);
  if (!raw) return null;
  const s = JSON.parse(raw);
  if (s.het < Date.now()) { PropertiesService.getScriptProperties().deleteProperty('S_' + token); return null; }
  if (s.khach) return nguoiKhach_(s.khach);
  return timNguoiDung_(s.email);
}
function timNguoiDung_(email) {
  const cache = CacheService.getScriptCache(); const k = 'U_' + email; const c = cache.get(k);
  if (c) return JSON.parse(c);
  const ds = bang_(nen_(), 'NguoiDung');
  const r = ds.filter(function (x) { return String(x['Gmail']).trim().toLowerCase() === email; })[0];
  if (!r) return null;
  const vaiTro = String(r['Vai trò']);
  const u = { ten: r['Họ tên'], gmail: email, nhom: r['Nhóm quyền'] || r['Nhóm'], vaiTro: vaiTro,
    doi: /cơ động/i.test(vaiTro) ? 'Đội cơ động' : (/khu vực/i.test(vaiTro) ? 'Đội khu vực' : '') };
  u.quyen = tinhQuyen_(u, ds);
  try { const hnT = ngay_(); const tcR = bang_(vh_(), 'UyQuyen').filter(function (x) { return String(x['Phân hệ']) === 'Thay ca' && String(x['Người nhận']) === String(u.ten) && String(x['Đang hiệu lực'] || 'Có') !== 'Không' && String(x['Từ ngày']) <= hnT && String(x['Đến ngày']) >= hnT; }).pop();
    if (tcR) u.thayCa = { nguoi: String(tcR['Người được thay'] || ''), doi: String(tcR['Đội'] || ''), den: String(tcR['Đến ngày']) }; } catch (e) { /* 28/12: thay ca */ }
  cache.put(k, JSON.stringify(u), 300);
  return u;
}
function tinhQuyen_(u, dsNguoi) {
  const tenRieng = dsNguoi.map(function (x) { return String(x['Họ tên']).split(' ').pop(); });
  const mk = bang_(nen_(), 'PhanQuyenMacDinh'); const cot = COT_NHOM[u.nhom] || 0; const q = {};
  PHAN_HE.forEach(function (p) {
    const dong = mk.filter(function (r) { return String(r['Phân hệ']).indexOf(p[1].split(' (')[0]) === 0; })[0];
    q[p[0]] = cot && dong ? docCap_(String(dong[Object.keys(dong)[cot]]), u.ten, tenRieng) : 0;
  });
  const vh = vh_();
  bang_(vh, 'PhanQuyen').forEach(function (r) {
    const ap = String(r['Áp cho (nhóm hoặc Gmail)']).trim();
    if (ap.toLowerCase() !== u.gmail && ap !== u.nhom && ap !== u.ten) return;
    const ph = khoaPH_(r['Phân hệ']); if (ph) q[ph] = CAP[String(r['Cấp (Không thấy/Xem/Ghi/Duyệt)'])] || 0;
  });
  const hn = ngay_();
  bang_(vh, 'UyQuyen').forEach(function (r) {
    const nhan = String(r['Người nhận']); if (nhan !== u.ten && nhan.toLowerCase() !== u.gmail) return;
    if (String(r['Từ ngày']) > hn || String(r['Đến ngày']) < hn) return;
    const ph = khoaPH_(r['Phân hệ']); if (ph) q[ph] = Math.max(q[ph], CAP[String(r['Cấp'])] || 0);
  });
  /* 28/12: tổ trưởng thay ca — trong những ngày thay, có thêm đủ quyền của người được thay */
  if (!u._thay) bang_(vh, 'UyQuyen').forEach(function (r) {
    if (String(r['Phân hệ']) !== 'Thay ca' || String(r['Đang hiệu lực'] || 'Có') === 'Không') return;
    const nhan = String(r['Người nhận']); if (nhan !== u.ten && nhan.toLowerCase() !== u.gmail) return;
    if (String(r['Từ ngày']) > hn || String(r['Đến ngày']) < hn) return;
    const g = (dsNguoi || []).filter(function (x) { return String(x['Họ tên']) === String(r['Người được thay']); })[0]; if (!g) return;
    const vt = String(g['Vai trò']); const tq = tinhQuyen_({ _thay: true, ten: g['Họ tên'], gmail: String(g['Gmail'] || '').trim().toLowerCase(), nhom: g['Nhóm quyền'] || g['Nhóm'], vaiTro: vt }, dsNguoi);
    Object.keys(tq).forEach(function (k) { q[k] = Math.max(q[k] || 0, tq[k] || 0); });
  });
  return q;
}
function khoaPH_(v) { const p = PHAN_HE.filter(function (x) { return x[0] === v || x[1] === v; })[0]; return p ? p[0] : null; }
function docCap_(o, ten, tenRieng) {
  const phan = o.split(',').map(function (s) { return s.trim(); }); let chung = null;
  for (let i = 0; i < phan.length; i++) {
    const mc = phan[i].match(/^(Không thấy|Xem|Ghi|Duyệt)/); const cap = mc ? CAP[mc[1]] : 0; const m = phan[i].match(/\(([^)]+)\)/);
    if (m && tenRieng.indexOf(m[1].trim()) >= 0) { if (String(ten).split(' ').pop() === m[1].trim()) return cap; }
    else if (chung === null) chung = cap;
  }
  return chung === null ? 0 : chung;
}
function can_(u, ph, cap) { if ((u.quyen[ph] || 0) < cap) throw new Error('Anh/chị chưa có quyền này'); }
function quyenBang_(u, bang, cap, hd) {
  const b = BANG[bang]; if (!b) throw new Error('Không có bảng ' + bang);
  if (bang === 'DuAnTienDo' && cap === 2 && (u.quyen.duan || 0) >= 2) return;
  if (bang === 'GopY' && cap === 2 && !hd && !u.khach) return; // 21/12: ai đăng nhập (trừ khách) cũng gửi được góp ý app; đổi trạng thái góp ý vẫn theo quyền Phiếu
  if (bang === 'SuKien' && hd === 'sua' && cap === 2 && (u.quyen.sukien || 0) >= 2) return;
  if (typeof laNhaThauGhi_ === 'function' && laNhaThauGhi_(u, bang, cap)) return;
  if (cap >= 2) cap = Math.max(cap, b[1]);
  can_(u, b[0], cap);
}
function laDuyet_(doi) { return Object.keys(doi).some(function (k) { return ['Khóa', 'Người duyệt', 'Giờ duyệt'].indexOf(k) >= 0 || String(doi[k]) === 'Đã duyệt'; }); }

/* ================= Khởi động: danh mục ================= */
function khoiDong_(u) {
  const nen = nen_(); const vh = vh_();
  const ds1 = function (ten) { return bang_(nen, ten).map(function (r) { return r[Object.keys(r)[0]]; }).filter(String); };
  const thuoc = bang_(nen, 'ThuocPhan', 3).filter(function (r) { return r['Tên vật tư']; }).map(function (r, i) {
    const m = String(r['Thời gian cách ly'] || '0').match(/\d+/g);
    return { ma: 'TP' + ('0' + (i + 1)).slice(-2), ten: r['Tên vật tư'], nhom: r['Nhóm'], dvt: r['ĐVT'], cachLy: m ? Math.max.apply(null, m.map(Number)) : 0,
      tt: r['Trạng thái (Đang dùng/Chờ duyệt/Ngưng dùng)'] || 'Đang dùng', khongPha: r['Không pha chung với'] || '' };
  }).concat(bang_(vh, 'DeXuatThuoc').filter(function (x) { return x['Trạng thái (Chờ duyệt/Đã duyệt/Từ chối)'] !== 'Từ chối'; }).map(function (x) {
    return { ma: x['Mã ĐX'], ten: x['Tên thuốc/phân'], nhom: x['Loại'], dvt: '', cachLy: +x['Cách ly đề xuất (ngày)'] || 14,
      tt: x['Trạng thái (Chờ duyệt/Đã duyệt/Từ chối)'] === 'Đã duyệt' ? 'Đang dùng' : 'Chờ duyệt', khongPha: x['Không pha chung với'] || '' };
  }));
  const lieu = bang_(nen, 'LieuPha16L').filter(function (r) { return r['Mã']; }).map(function (r) { return { ma: r['Mã'], ten: r['Thuốc / phân'], cong: r['Công dụng'], lieu: r['Liều / bình 16L'], cach: r['Cách dùng'], cachLy: r['Cách ly (ngày)'], khongPha: r['Không pha chung'] }; });
  thuoc.forEach(function (t) { const l = lieu.filter(function (x) { return x.ma === t.ma; })[0]; if (l) { t.lieu16 = l.lieu; t.tenNgan = l.ten; if (!t.khongPha) t.khongPha = l.khongPha; } });
  const thayCN = u.quyen.diemdanh || u.quyen.congnhan || u.quyen.baocao || u.quyen.homnay >= 3;
  return {
    user: u, ky: ky_(ngay_()), coThoiTiet: true, thuNghiem: thuNghiemTT_(), coAI: !!(prop_('PLANTNET_KEY', true) || prop_('GEMINI_KEY', true)),
    vitri: bang_(nen, 'ViTri').map(function (r) { return { ma: r['Mã'], cum: r['Cụm'], kv: r['Khu vực'], ten: r['Vị trí'], ap: r['Áp dụng 8 việc chính'], maiChe: r['Có mái che'] || '' }; }),
    dauviec: bang_(nen, 'DauViec').map(function (r) { return { ma: r['Mã'], ten: r['Tên việc'], nhom: r['Nhóm thực hiện'], tanSuat: r['Tần suất'], anh: r['Ảnh'] }; }),
    loi: bang_(nen, 'LoiCanhQuan').map(function (r) { return { nhom: r['Nhóm'], ten: r['Loại lỗi'], muc: r['Mức độ gợi ý'] }; }),
    diemkhac: bang_(nen, 'DiemKhac').map(function (r) { return { loai: r['Loại'], ma: r['Mã'], ten: r['Tên'] }; }),
    cay: bang_(nen, 'DanhMucCay').filter(function (r) { return r['Mã']; }).map(function (r) { return { ma: r['Mã'], ten: r['Tên tiếng Việt'], en: r['Tên tiếng Anh'], kh: r['Tên khoa học'], nhom: r['Nhóm cây'], trong: r['Dùng để trồng'], dh: r['Dịch hại thường gặp'] || '' }; }),
    thuoc: thuoc, congThuc: bang_(vh, 'CongThucPha').filter(function (r) { return r['Đang dùng'] !== 'Không'; }),
    caytrong: ds1('CayTrong'), batthuong: ds1('BatThuong'),
    ngayle: bang_(nen, 'NgayLe', 3).filter(function (r) { return r['Ngày']; }).map(function (r) { return { ngay: r['Ngày'], ten: r['Tên ngày lễ'] }; }),
    congnhan: thayCN ? bang_(nen, 'CongNhan').filter(function (r) { return r['Mã']; }).map(function (r) {
      return { ma: r['Mã'], ten: r['Họ và tên'], doi: r['Đội'], cd: r['Chức danh'], kv: r['Khu vực phụ trách'], sdt: r['Số điện thoại'], tt: r['Trạng thái'] }; }) : [],
    nguoi: bang_(nen, 'NguoiDung').map(function (r) { const v = String(r['Vai trò']); return { ten: r['Họ tên'], nhom: r['Nhóm quyền'] || r['Nhóm'], gmail: String(r['Gmail']).toLowerCase(), doi: /cơ động/i.test(v) ? 'Đội cơ động' : /khu vực/i.test(v) ? 'Đội khu vực' : '' }; }),
    hinhThuc: ds1('HinhThucTrong'), nguonCay: ds1('NguonCay'), dvt: ds1('DVT'), loaiSuKien: ds1('LoaiSuKien'), nguonPhieu: ds1('NguonPhieu'),
    tieuChi: bang_(nen, 'TieuChiChatLuong').map(function (r) { return { ten: r['Tiêu chí'], ap: r['Áp dụng'] }; }), kiemTraBao: ds1('KiemTraTruocBao'),
    mucDoDH: bang_(nen, 'MucDoDichHai').map(function (r) { return { ten: r['Mức độ'], tyLe: r['Tỷ lệ bị hại'] }; }), phamVi: ds1('PhamViDichHai'),
    nhomCayDK: bang_(nen, 'NhomCayDinhKy').map(function (r) { return { ten: r['Nhóm cây'], viec: String(r['Việc định kỳ được tính luôn']).split(',').map(function (s) { return s.trim(); }) }; }),
    loaiPB: ds1('LoaiPhunBon'), dichHai: ds1('DanhMucDichHai'), baoHo: ds1('BaoHo'),
    hangrao: bang_(nen, 'HangRao').filter(function (r) { return r['Mã']; }).map(function (r) { return { ma: r['Mã'], kv: r['Khu vực'], ten: r['Vị trí'], cay: r['Loại cây'] }; }),
    hothuysinh: bang_(nen, 'HoThuySinh').filter(function (r) { return r['Mã']; }).map(function (r) { return { ma: r['Mã'], kv: r['Villa'], ten: r['Tên'] }; }),
    lieu: lieu, dhThuoc: bang_(nen, 'DichHaiThuoc').filter(function (r) { return r['Dịch hại']; }).map(function (r) { return { dh: r['Dịch hại'], nhan: r['Nhận biết nhanh'], chinh: r['Thuốc chính (liều/16L)'], luan: r['Thuốc luân phiên'], ghi: r['Ghi chú'] }; }),
    loaiHang: ['Rác cắt tỉa (cành, lá, cỏ)', 'Đất, cát, phân', 'Cây, chậu', 'Vật tư, dụng cụ', 'Khác'], loaiPhatSinh: ['Hỗ trợ bộ phận khác', 'Sự cố cần xử lý gấp', 'Theo yêu cầu khách', 'Theo yêu cầu Trưởng bộ phận', 'Khác'],
    boPhan: ['F&B', 'Housekeeping', 'Engineering', 'Sales & Marketing', 'Front Office', 'Security', 'Spa', 'Khác'], viecNT: ['Tưới nước', 'Tưới phân', 'Bón phân hạt', 'Phun phân bón lá'],
    chuDeSOP: ['Cây nội thất', 'Cỏ thảm', 'Cây bụi', 'Cây bóng mát', 'Phun thuốc, an toàn', 'Vườn rau', 'Compost', 'Bãi biển, máy sàng cát', 'Khác'],
  };
}

/* ================= Đọc / ghi chung ================= */
function khop_(r, loc) {
  if (!loc) return true;
  return Object.keys(loc).every(function (k) {
    const v = loc[k];
    if (Array.isArray(v)) return v.indexOf(r[k]) >= 0;
    if (v && typeof v === 'object') return (v.tu == null || r[k] >= v.tu) && (v.den == null || r[k] <= v.den);
    return r[k] === v;
  });
}
function docNhieu_(u, r) {
  const vh = vh_(); const out = {};
  r.ds.forEach(function (x) {
    quyenBang_(u, x.bang, 1);
    let rows = bang_(vh, x.bang).filter(function (y) { return khop_(y, x.loc); });
    if (x.gioiHan) rows = rows.slice(-x.gioiHan);
    out[x.ten || x.bang] = rows;
  });
  return out;
}
function dien_(u, bang, dong, vh) {
  const r = {}; Object.keys(dong).forEach(function (k) { r[k] = dong[k]; });
  COT_NGUOI.forEach(function (c) { if (c in r && !r[c]) r[c] = u.ten; });
  COT_GIO.forEach(function (c) { if (c in r && !r[c]) r[c] = bayGio_(); });
  /* 0.4.9 mục 150: mọi lần lưu đều có giờ lưu do máy chủ ghi */
  if (!COT_GIO.some(function (c) { return c in r; }) && !('Giờ' in r)) r['Giờ ghi'] = bayGio_();
  if ('Ngày' in r && !r['Ngày']) r['Ngày'] = ngay_();
  Object.keys(r).forEach(function (k) {
    const v = r[k];
    if (Array.isArray(v)) r[k] = v.map(function (x) { return /^data:image/.test(x) ? luuAnh_(x, bang) : x; }).join(' | ');
    else if (typeof v === 'string' && /^data:image/.test(v)) r[k] = luuAnh_(v, bang);
    else r[k] = v == null ? '' : String(v);
  });
  const m = MA_SO[bang];
  if (m && !r[m[0]]) {
    const tien = m[1] + Utilities.formatDate(new Date(), TZ, 'yyMMdd') + '-';
    const n = bang_(vh, bang).filter(function (x) { return String(x[m[0]] || '').indexOf(tien) === 0; }).length + 1;
    r[m[0]] = tien + ('00' + n).slice(-3);
  }
  return r;
}
/* ================= Hoàn tác 10 giây ================= */
let HOAN_ = null;
function nhoHoan_(u, info) {
  const t = 'H' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); info.ai = u.ten; info.luc = Date.now();
  try { CacheService.getScriptCache().put('HOAN_' + t, JSON.stringify(info), 600); } catch (e) { return null; }
  return t;
}
function hoanTac_(u, r) {
  const c = CacheService.getScriptCache(); const s = c.get('HOAN_' + r.ma); if (!s) throw new Error('Không hoàn tác được nữa (quá thời gian).');
  const h = JSON.parse(s); if (h.ai !== u.ten) throw new Error('Chỉ người vừa lưu mới hoàn tác được.'); if (Date.now() - h.luc > 120000) throw new Error('Đã quá thời gian hoàn tác.');
  return voiKhoa_(function () {
    const vh = vh_();
    (h.xoa || []).forEach(function (x) { xoaDong_(vh.getSheetByName(x.bang), function (y) { return khop_(y, x.khoa); }); });
    if (h.them) ghiLo_(vh, h.them.bang, h.them.dong);
    (h.khoi || []).forEach(function (x) { capNhat_(vh.getSheetByName(x.bang), function (y) { return khop_(y, x.khoa); }, x.cu); });
    c.remove('HOAN_' + r.ma); return { ok: true };
  });
}
/* 07/12 (nâng cấp 10A): khi họp thứ Hai đã bắt đầu, báo cáo tuần + kế hoạch tuần của các đội bị khóa (chỉ Trưởng bộ phận sửa được) */
function khoaHop_(u, bang, dongs) {
  if (u.nhom === 'Trưởng bộ phận' || (bang !== 'BaoCaoTuan' && bang !== 'KeHoachTuan')) return;
  const hop = bang_(vh_(), 'Hop');
  (dongs || []).forEach(function (d) { const tuan = String((d && d['Tuần']) || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(tuan)) return;
    const thu2 = bang === 'BaoCaoTuan' ? Utilities.formatDate(new Date(new Date(tuan + 'T12:00:00').getTime() + 7 * 864e5), TZ, 'yyyy-MM-dd') : tuan;
    const h = hop.filter(function (x) { return x['Mã họp'] === 'HT' + thu2.replace(/-/g, '').slice(2); })[0];
    if (h && /Đang họp|Đã duyệt kết thúc/.test(h['Trạng thái'] || '')) throw new Error('Báo cáo, kế hoạch tuần đã khóa vì cuộc họp đã bắt đầu. Cần sửa thì báo Trưởng bộ phận mở lại.'); });
}
function ghiAPI_(u, r, noiBo) {
  if (!noiBo) { quyenBang_(u, r.bang, 2); canAnh_(r.bang, [r.dong]); khoaHop_(u, r.bang, [r.dong]); }
  return voiKhoa_(function () { const vh = vh_(); const d = dien_(u, r.bang, r.dong, vh); ghi_(vh, r.bang, d); sauGhi_(u, r.bang, d); if (!noiBo) HOAN_ = { xoa: [{ bang: r.bang, khoa: d }] }; return d; });
}
function ghiNhieu_(u, r) {
  quyenBang_(u, r.bang, 2); canAnh_(r.bang, r.dong); khoaHop_(u, r.bang, r.dong);
  return voiKhoa_(function () {
    const vh = vh_(); const moi = r.dong.map(function (x) { return dien_(u, r.bang, x, vh); });
    const trung = function (o) { return moi.some(function (n) { return r.thay.every(function (k) { return o[k] === n[k]; }); }); };
    const bo = r.thay ? bang_(vh, r.bang).filter(trung) : [];
    if (r.thay) xoaDong_(vh.getSheetByName(r.bang), trung);
    ghiLo_(vh, r.bang, moi); moi.forEach(function (d) { sauGhi_(u, r.bang, d); });
    HOAN_ = { xoa: moi.map(function (x) { return { bang: r.bang, khoa: x }; }), them: bo.length ? { bang: r.bang, dong: bo } : null };
    return moi;
  });
}
function sua_(u, r) {
  quyenBang_(u, r.bang, laDuyet_(r.doi) ? 3 : 2, 'sua');
  return voiKhoa_(function () {
    const vh = vh_(); const doi = {};
    Object.keys(r.doi).forEach(function (k) { const v = r.doi[k]; doi[k] = typeof v === 'string' && /data:image/.test(v) ? v.split(' | ').map(function (x) { return /^data:/.test(x) ? luuAnh_(x, r.bang) : x; }).join(' | ') : (v == null ? '' : v); });
    const n = capNhat_(vh.getSheetByName(r.bang), function (x) { return khop_(x, r.khoa); }, doi);
    if (r.lyDo) ghi_(vh, 'NhatKyThayDoi', { 'Thời điểm': bayGio_(), 'Người': u.ten, 'Trang': r.bang, 'Mã bản ghi': JSON.stringify(r.khoa), 'Trường': Object.keys(doi).join(', '), 'Giá trị mới': Object.keys(doi).map(function (k) { return doi[k]; }).join(', '), 'Lý do': r.lyDo });
    sauSua_(u, r.bang, r.khoa, doi);
    return { n: n };
  });
}
function xoa_(u, r) {
  quyenBang_(u, r.bang, 2, 'xoa');
  return voiKhoa_(function () {
    const hn = ngay_(); const anh = (u.quyen.homnay || 0) >= 3;
    const n = xoaDong_(vh_().getSheetByName(r.bang), function (x) {
      if (!khop_(x, r.khoa)) return false;
      return anh || (COT_NGUOI.some(function (c) { return x[c] === u.ten; }) && Object.keys(x).some(function (k) { return String(x[k]).indexOf(hn) === 0; }));
    });
    if (!n) throw new Error('Chỉ xóa được dòng do mình ghi trong hôm nay.');
    return { n: n };
  });
}

/* ================= Điểm danh ================= */
/* 0.28.6: công theo ca tổ trưởng chọn (mỗi ca 8 tiếng = 1 công, chia theo phút sáng/chiều); không có ca thì 0,5 như cũ */
function congCa_(x) { const c = Number(x.cong); return x.ca && isFinite(c) && c >= 0 && c <= 1.5 ? Math.round(c * 1000) / 1000 : 0.5; }
function ghiDD_(u, r) {
  const sc = vh_().getSheetByName('ChotNam'); // 0.4.7: năm đã chốt kỳ công thì khóa điểm danh
  if (sc && bang_(vh_(), 'ChotNam').some(function (x) { return x['Năm'] === String(r.ngay || ngay_()).slice(0, 4) && x['Trạng thái'] === 'Đã chốt'; })) throw new Error('Năm đã chốt kỳ công, Trưởng bộ phận mở lại ở Chốt năm nếu cần sửa.');
  can_(u, 'diemdanh', 2);
  const anhTT = (r.anh || []).map(function (x) { return /^data:/.test(x) ? luuAnh_(x, 'diemdanh') : x; });
  return voiKhoa_(function () {
    const vh = vh_(); const nen = nen_(); const anh = (u.quyen.diemdanh || 0) >= 3;
    const doi = r.doi || u.doi || 'Chưa phân đội';
    const cnMap = {}; bang_(nen, 'CongNhan').forEach(function (x) { cnMap[x['Mã']] = x; });
    const ten = function (ma) { return (cnMap[ma] || {})['Họ và tên'] || ma; };
    const cu = bang_(vh, 'DiemDanh').filter(function (x) { return x['Ngày'] === r.ngay && x['Buổi'] === r.buoi; });
    const du = bang_(vh, 'DuyetCong').filter(function (x) { return x['Ngày'] === r.ngay && x['Buổi'] === r.buoi && x['Đội'] === doi; });
    const thay = !anh && u.doi && String(doi).toLowerCase() !== String(u.doi).toLowerCase() && doi !== 'Quản lý nhà thầu';
    if (thay && du.some(function (x) { return x['Người gửi'] !== u.ten; })) throw new Error(doi + ' đã được ' + du[0]['Người gửi'] + ' điểm danh buổi này.');
    if (!anh && r.ngay !== ngay_()) throw new Error('Chỉ điểm danh cho hôm nay.');
    if (!anh && doi !== 'Quản lý nhà thầu' && !anhTT.length) throw new Error('Cần 1 ảnh tập thể đầu ca buổi ' + String(r.buoi).toLowerCase() + '.');
    if (!anh) {
      if (du.some(function (x) { return x['Khóa'] === 'Có'; })) throw new Error('Buổi này Trưởng bộ phận đã duyệt và khóa. Cần sửa thì báo Trưởng bộ phận.');
      const khoa = r.ds.filter(function (x) { return cu.some(function (c) { return c['Mã CN'] === x.ma && c['Trạng thái duyệt'] === 'Đã duyệt'; }); });
      if (khoa.length) throw new Error('Đã khóa, không sửa được: ' + khoa.map(function (x) { return ten(x.ma); }).join(', ') + '. Cần sửa thì báo Trưởng bộ phận.');
      const khac = r.ds.filter(function (x) { return cu.some(function (c) { return c['Mã CN'] === x.ma && c['Người ghi'] !== u.ten; }); });
      if (khac.length) throw new Error('Đã được tổ trưởng khác điểm danh: ' + khac.map(function (x) { return ten(x.ma); }).join(', '));
    }
    const ma = r.ds.map(function (x) { return x.ma; }); const gio = bayGio_();
    xoaDong_(vh.getSheetByName('DiemDanh'), function (x) { return x['Ngày'] === r.ngay && x['Buổi'] === r.buoi && ma.indexOf(x['Mã CN']) >= 0; });
    const rows = r.ds.map(function (x) {
      const c = cu.filter(function (y) { return y['Mã CN'] === x.ma; })[0];
      if (anh && c && c[TT_DD] !== x.tt) ghi_(vh, 'NhatKyThayDoi', { 'Thời điểm': gio, 'Người': u.ten, 'Trang': 'DiemDanh', 'Mã bản ghi': r.ngay + '/' + r.buoi + '/' + x.ma, 'Trường': 'Trạng thái', 'Giá trị cũ': c[TT_DD], 'Giá trị mới': x.tt, 'Lý do': r.lyDo || 'Trưởng bộ phận sửa trực tiếp' });
      const o = { 'Ngày': r.ngay, 'Buổi': r.buoi, 'Mã CN': x.ma, 'Họ tên': ten(x.ma), 'Đội': anh ? (c ? c['Đội'] : (cnMap[x.ma] || {})['Đội'] || 'Chưa phân đội') : doi,
        'Giờ về': x.gioVe || '', 'Lý do': x.lyDo || '', 'Công': x.tt === 'Có mặt' ? congCa_(x) : 0, 'Ca': x.ca || '', 'Giờ ca': x.gioCa || '', 'Ảnh tập thể': '',
        'Người ghi': anh && c ? c['Người ghi'] : u.ten, 'Giờ ghi': gio, 'Trạng thái duyệt': anh ? 'Đã duyệt' : 'Chờ duyệt' };
      o[TT_DD] = x.tt; return o;
    });
    ghiLo_(vh, 'DiemDanh', rows);
    if (!anh) {
      xoaDong_(vh.getSheetByName('DuyetCong'), function (x) { return x['Ngày'] === r.ngay && x['Buổi'] === r.buoi && x['Đội'] === doi; });
      ghi_(vh, 'DuyetCong', { 'Ngày': r.ngay, 'Buổi': r.buoi, 'Đội': doi, 'Người gửi': u.ten, 'Giờ gửi': gio, 'Khóa': 'Không', 'Ảnh tập thể': anhTT.join(' | '), 'Ghi chú': thay ? 'Điểm danh giúp (tổ trưởng ' + doi + ' nghỉ) · ' + u.ten : '' });
      if (doi !== 'Quản lý nhà thầu') {
        const co = r.ds.filter(function (x) { return x.tt === 'Có mặt'; }).length; const som = r.ds.filter(function (x) { return x.tt === 'Về sớm'; });
        guiNhom_('Trưởng bộ phận', '🧑‍🤝‍🧑 ' + u.ten + ' gửi điểm danh ' + r.buoi.toLowerCase() + ' ' + doi + ': ' + co + '/' + r.ds.length + ' có mặt' + (thay ? ' (điểm danh thay)' : '')
          + (som.length ? '\nVề sớm: ' + som.map(function (x) { return ten(x.ma) + ' ' + x.gioVe; }).join(', ') : '') + '\nDuyệt: ' + link_('diemdanh'));
      }
    }
    return { ok: true };
  });
}
function ddTuDiem_(u, r) {
  can_(u, 'diemdanh', 2);
  const cn = bang_(nen_(), 'CongNhan').filter(function (x) { return x['Họ và tên'] === u.ten; })[0];
  if (!cn) throw new Error('Không tìm thấy tên ' + u.ten + ' trong danh sách công nhân');
  if (r.buoi === 'Chiều' && Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'HH:mm') < '13:00') throw new Error('Điểm danh buổi chiều mở từ 13:00.');
  return ghiDD_(u, { ngay: ngay_(), buoi: r.buoi, doi: 'Quản lý nhà thầu', ds: [{ ma: cn['Mã'], tt: 'Có mặt' }] });
}
/* 0.4.7 mục 135: anh Pháp hủy tự điểm danh khi bấm nhầm, chỉ khi Trưởng bộ phận chưa duyệt */
function ddHuyTuDiem_(u, r) {
  can_(u, 'diemdanh', 2);
  const hn = ngay_(); const vh = vh_();
  const cn = bang_(nen_(), 'CongNhan').filter(function (x) { return x['Họ và tên'] === u.ten; })[0];
  if (!cn) throw new Error('Không tìm thấy tên ' + u.ten + ' trong danh sách công nhân');
  return voiKhoa_(function () {
    const khoa = bang_(vh, 'DuyetCong').some(function (x) { return x['Ngày'] === hn && x['Buổi'] === r.buoi && x['Đội'] === 'Quản lý nhà thầu' && x['Khóa'] === 'Có'; });
    if (khoa) throw new Error('Trưởng bộ phận đã duyệt buổi này, không hủy được.');
    const n = xoaDong_(vh.getSheetByName('DiemDanh'), function (x) { return x['Ngày'] === hn && x['Buổi'] === r.buoi && x['Mã CN'] === cn['Mã']; });
    xoaDong_(vh.getSheetByName('DuyetCong'), function (x) { return x['Ngày'] === hn && x['Buổi'] === r.buoi && x['Đội'] === 'Quản lý nhà thầu'; });
    return { n: n };
  });
}
function ddDuyet_(u, r) {
  can_(u, 'diemdanh', 3);
  return voiKhoa_(function () {
    const vh = vh_(); const now = bayGio_();
    const dk = function (x) { return x['Ngày'] === r.ngay && x['Buổi'] === r.buoi && (!r.doi || x['Đội'] === r.doi); };
    const coAnh = function (x) { return x['Đội'] === 'Quản lý nhà thầu' || !!String(x['Ảnh tập thể'] || '').trim(); };
    const chon = bang_(vh, 'DuyetCong').filter(function (x) { return dk(x) && x['Khóa'] !== 'Có'; });
    if (!chon.length) throw new Error(r.doi ? 'Chưa có điểm danh của ' + r.doi + ' buổi này' : 'Không có buổi nào chờ duyệt');
    const duoc = chon.filter(coAnh).map(function (x) { return x['Đội']; }); const bo = chon.filter(function (x) { return !coAnh(x); }).map(function (x) { return x['Đội']; });
    if (!duoc.length) throw new Error('Chưa có ảnh tập thể, chưa duyệt được: ' + bo.join(', '));
    const dk2 = function (x) { return dk(x) && duoc.indexOf(x['Đội']) >= 0; };
    capNhat_(vh.getSheetByName('DuyetCong'), dk2, { 'Người duyệt': u.ten, 'Giờ duyệt': now, 'Khóa': 'Có' });
    capNhat_(vh.getSheetByName('DiemDanh'), dk2, { 'Trạng thái duyệt': 'Đã duyệt' });
    return { ok: true, doi: duoc, boQua: bo };
  });
}

/* ================= Định kỳ ================= */
function dkLuu_(u, r) {
  can_(u, 'dinhky', 2);
  if ((!r.anh || !r.anh.length) && !(r.trangThai === 'Đang làm' && r.tuKeHoach)) throw new Error('Cần ít nhất 1 ảnh hiện trường'); // mục 86
  r.anh = r.anh || [];
  const anh = r.anh.map(function (x) { return /^data:/.test(x) ? luuAnh_(x, 'dinhky') : x; });
  const tt = r.trangThai === 'Đang làm' ? 'Đang làm' : 'Xong';
  return voiKhoa_(function () {
    const vh = vh_(); const hn = ngay_(); const k = ky_(hn).ten; const gio = bayGio_(); const sh = vh.getSheetByName('TickDinhKy');
    const tat = bang_(vh, 'TickDinhKy').filter(function (y) { return y['Mã việc'] === r.viec; });
    const t = tat.filter(function (y) { return y['Kỳ'] === k; }); const rows = []; const hoan = { xoa: [], khoi: [] };
    r.ds.forEach(function (x) {
      const mo = tat.filter(function (y) { return y['Mã vị trí'] === x.vt && y['Trạng thái'] === 'Đang làm'; })[0];
      if (mo) {
        if (tt === 'Đang làm') return;
        const soNgay = Math.round((new Date(hn) - new Date(mo['Bắt đầu'])) / 864e5) + 1;
        capNhat_(sh, function (y) { return y['Mã việc'] === r.viec && y['Mã vị trí'] === x.vt && y['Trạng thái'] === 'Đang làm'; }, Object.assign({ 'Trạng thái': 'Xong', 'Ngày xong': hn, 'Kỳ': k, 'Số ngày': soNgay, 'Người tick': u.ten, 'Giờ tick': gio, 'Ghi chú': [mo['Ghi chú'], r.ghiChu].filter(String).join(' · ') }, x.md || r.mucDich ? { 'Mục đích phun': x.md || r.mucDich } : {}));
        hoan.khoi.push({ bang: 'TickDinhKy', khoa: { 'Mã việc': r.viec, 'Mã vị trí': x.vt, 'Bắt đầu': mo['Bắt đầu'], 'Ngày xong': hn }, cu: { 'Trạng thái': 'Đang làm', 'Ngày xong': '', 'Số ngày': '', 'Kỳ': mo['Kỳ'], 'Người tick': mo['Người tick'], 'Giờ tick': mo['Giờ tick'] } });
        return;
      }
      const xong = function (y, ky) { return y['Kỳ'] === ky && y['Mã vị trí'] === x.vt && (y['Trạng thái'] || 'Xong') === 'Xong'; };
      const kx = r.kyBu && (r.kyBu.ds || []).indexOf(x.vt) >= 0 && !tat.some(function (y) { return xong(y, r.kyBu.ten); }) ? r.kyBu.ten : k; // làm dồn: tính cho kỳ cũ trước
      const truoc = tat.filter(function (y) { return xong(y, kx); }).length;
      if (truoc && !x.lyDo) throw new Error('Vị trí ' + x.vt + ' đã làm trong kỳ. Chọn lý do làm thêm.');
      rows.push({ 'Ngày': hn, 'Kỳ': kx, 'Làm dồn': kx !== k ? 'Có' : '', 'Mã việc': r.viec, 'Mã vị trí': x.vt, 'Lần': truoc + 1, 'Lý do làm thêm': x.lyDo || '', 'Mục đích phun': x.md || r.mucDich || '', 'Mã dịch hại': r.maDH || '', 'Người tick': u.ten, 'Giờ tick': gio, 'Ghi chú': r.ghiChu || '',
        'Trạng thái': tt, 'Bắt đầu': hn, 'Ngày xong': tt === 'Xong' ? hn : '', 'Số ngày': tt === 'Xong' ? 1 : '', 'Mã NK': r.maNK || '' });
    });
    if (rows.length) { ghiLo_(vh, 'TickDinhKy', rows); hoan.xoa.push({ bang: 'TickDinhKy', khoa: { 'Mã việc': r.viec, 'Giờ tick': gio, 'Người tick': u.ten, 'Bắt đầu': hn, 'Trạng thái': tt } }); }
    const kv = r.ds.map(function (d) { return d.kv; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; }).join(', ');
    const bam = String(r.bam || '').split('|').map(function (s) { return s.trim(); });
    const cuBam = bam.some(String) ? bang_(vh, 'AnhNgay').filter(function (y) { return y['Mã băm'] && y['Ngày'] !== hn; }).map(function (y) { return y['Mã băm']; }) : [];
    const dung = bam.filter(function (b_) { return b_ && cuBam.indexOf(b_) >= 0; });
    ghiLo_(vh, 'AnhNgay', anh.map(function (a, i) { return { 'Ngày': hn, 'Mã việc': r.viec, 'Khu vực': kv, 'Link ảnh': a, 'Nguồn ảnh': 'Chụp', 'Mã băm': bam[i] || '', 'Người chụp': u.ten, 'Giờ': gio }; }));
    hoan.xoa.push({ bang: 'AnhNgay', khoa: { 'Mã việc': r.viec, 'Giờ': gio, 'Người chụp': u.ten } });
    if (dung.length) guiNhom_('Trưởng bộ phận', '🖼️ Ảnh có thể dùng lại từ ngày khác: ' + u.ten + ' · ' + tenViec_(r.viec) + ' · ' + kv + '\n' + link_('dinhky/' + r.viec));
    HOAN_ = hoan;
    return { n: r.ds.length };
  });
}
function tenViec_(ma) { const v = bang_(nen_(), 'DauViec').filter(function (x) { return x['Mã'] === ma; })[0]; return v ? v['Tên việc'] : ma; }

/* ================= Vận chuyển: 1 lần mỗi ngày mỗi đội ================= */
function vcGui_(u, r) {
  can_(u, 'dinhky', 2); const anhVu = (u.quyen.homnay || 0) >= 3;
  const anh = (r.anh || []).map(function (x) { return /^data:/.test(x) ? luuAnh_(x, 'vanchuyen') : x; });
  return voiKhoa_(function () {
    const vh = vh_(); const hn = ngay_(); const doi = r.doi || u.doi || 'Chung'; const gio = bayGio_();
    const cu = bang_(vh, 'VanChuyen').filter(function (x) { return x['Ngày'] === hn && x['Đội'] === doi; });
    if (cu.length && !anhVu) throw new Error('Hôm nay ' + doi + ' đã gửi lúc ' + String(cu[0]['Giờ ghi']).slice(11, 16) + '. Cần sửa thì báo Trưởng bộ phận.');
    if (anh.length < 2 && !anhVu) throw new Error('Cần ít nhất 2 ảnh của vài chuyến trong ngày');
    xoaDong_(vh.getSheetByName('VanChuyen'), function (x) { return x['Ngày'] === hn && x['Đội'] === doi; });
    const rows = r.ds.filter(function (x) { return +x.n > 0; }).map(function (x, i) { return { 'Ngày': hn, 'Đội': doi, 'Loại hàng': x.loai, 'Nhóm': /rác cắt tỉa/i.test(x.loai) ? 'Rác cắt tỉa' : 'Khác', 'Số chuyến': x.n, 'Mã DA': r.maDA || '', 'Ghi chú': r.ghiChu || '', 'Ảnh': i === 0 ? anh.join(' | ') : '', 'Người ghi': u.ten, 'Giờ ghi': gio }; });
    ghiLo_(vh, 'VanChuyen', rows); return { n: rows.length };
  });
}

/* ================= Công nhân: Trưởng bộ phận thêm, sửa, chuyển đội, đổi trạng thái (không xóa) ================= */
function cnSua_(u, r) {
  can_(u, 'congnhan', 3);
  return voiKhoa_(function () {
    const nen = nen_(); const vh = vh_(); const sh = nen.getSheetByName('CongNhan'); const ds = bang_(nen, 'CongNhan');
    const MAP = { ten: 'Họ và tên', doi: 'Đội', cd: 'Chức danh', kv: 'Khu vực phụ trách', sdt: 'Số điện thoại', tt: 'Trạng thái' };
    let ma = r.ma; const cu = ds.filter(function (x) { return x['Mã'] === ma; })[0] || {};
    const doi = {}; Object.keys(r.doi).forEach(function (k) { if (MAP[k]) doi[MAP[k]] = r.doi[k]; });
    if (!ma) { ma = 'CN' + ('0' + (Math.max.apply(null, ds.map(function (y) { return +String(y['Mã']).slice(2) || 0; })) + 1)).slice(-2); const o = { 'Mã': ma }; Object.keys(doi).forEach(function (k) { o[k] = doi[k]; }); ghi_(nen, 'CongNhan', o); }
    else capNhat_(sh, function (y) { return y['Mã'] === ma; }, doi);
    Object.keys(doi).forEach(function (k) { if (String(cu[k] || '') !== String(doi[k])) ghi_(vh, 'NhatKyThayDoi', { 'Thời điểm': bayGio_(), 'Người': u.ten, 'Trang': 'CongNhan', 'Mã bản ghi': ma, 'Trường': k, 'Giá trị cũ': cu[k] || '', 'Giá trị mới': doi[k], 'Lý do': r.lyDo || (r.ma ? 'Trưởng bộ phận sửa' : 'Thêm mới') }); });
    return { ma: ma };
  });
}

/* phiếu trồng dặm được duyệt → Sổ trồng cây (tự cộng vào dự án) */
function ghiTrong_(u, p, vh) {
  const c = JSON.parse(p['Chi tiết trồng']); let n = bang_(vh, 'SoTrongCay').length;
  ghiLo_(vh, 'SoTrongCay', c.cay.map(function (x, i) { return { 'STT': ++n, 'Thời gian': ngay_(), 'Khu vực': c.kv || '', 'Mã vị trí': p['Mã vị trí'], 'Vị trí khác': p['Vị trí khác'], 'Hình thức': c.ht, 'Nguồn cây': c.nc, 'Mã cây': x.ma || '', 'Tên cây': x.ten, 'ĐVT': x.dvt, 'Số lượng': x.sl,
    'Chất cải tạo đất hữu cơ (bao)': i === 0 ? (c.bao || '') : '', 'Cây trước khi cải tạo': c.truoc || '', 'Ghi chú': 'Từ phiếu ' + p['Mã phiếu'], 'Ảnh trước': p['Ảnh trước'], 'Ảnh trong': p['Ảnh trong'], 'Ảnh sau': p['Ảnh sau'],
    'Ảnh': [p['Ảnh trước'], p['Ảnh trong'], p['Ảnh sau']].filter(String).join(' | '), 'Mã DA': c.da || '', 'Mã phiếu': p['Mã phiếu'], 'Người ghi': p['Người nhận'] || u.ten }; }));
}

/* ================= Phiếu ================= */
function phieuTao_(u, r) { // 01/12: nhận mã do máy cấp sẵn khi lưu tức thì (dạng P261201-K7Q2)
  can_(u, 'phieu', 2);
  /* 0.23: mã cấp sẵn đã có (việc lặp lại tạo từ nhiều máy) → không tạo trùng */
  if (/^P\d{6}-[A-Z0-9]{3,5}$/.test(String(r.ma || '')) && bang_(vh_(), 'Phieu').some(function (x) { return x['Mã phiếu'] === r.ma; })) return { ma: r.ma, daCo: true };
  const han = /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(String(r.han || '')) ? new Date(String(r.han).replace(' ', 'T') + ':00+07:00') : new Date(Date.now() + (HAN_GIO[r.muc] || 72) * 36e5); // 0.25.2: hạn truyền vào (villa khách đến)
  const p = ghiAPI_(u, { bang: 'Phieu', dong: { 'Mã phiếu': /^P\d{6}-[A-Z0-9]{3,5}$/.test(String(r.ma || '')) ? r.ma : '', 'Loại': r.loaiPhieu || 'Lỗi', 'Nguồn': r.nguon || 'Nhân viên tự phát hiện', 'Nhóm lỗi': r.nhom || '', 'Loại lỗi': r.loai,
    'Mức độ': r.muc, 'Mã vị trí': r.vt || '', 'Vị trí khác': r.vtKhac || '', 'Mô tả': r.moTa || '', 'Giao cho': r.giao || '', 'Người tạo': '', 'Giờ tạo': '',
    'Hạn': Utilities.formatDate(han, TZ, 'yyyy-MM-dd HH:mm'), 'Ảnh trước': r.anh || [], 'Trạng thái': 'Mới', 'Số lần trả lại': 0,
    'Mã tuần tra': r.maTT || '', 'Mã sự kiện': r.maSK || '', 'Mã dự án': r.maDA || '', 'Mã lặp lại': r.maLL || '', 'Chi tiết trồng': r.trong ? JSON.stringify(r.trong) : '' } }, true);
  ghiAPI_(u, { bang: 'PhieuLichSu', dong: { 'Mã phiếu': p['Mã phiếu'], 'Thời điểm': '', 'Hành động': 'Tạo', 'Người': '' } }, true);
  { const lk = link_('phieu/' + encodeURIComponent(p['Mã phiếu'])); const vt = tenVT_(r.vt, r.vtKhac);
    if (r.muc === 'Khẩn cấp' || r.muc === 'Cao') guiGiao_(r.giao, (r.muc === 'Khẩn cấp' ? '🚨 KHẨN CẤP' : '🔶 Cao') + ' · phiếu ' + p['Mã phiếu'] + ': ' + r.loai + '\n📍 ' + vt + '\nHạn ' + p['Hạn'].slice(11) + ' · ' + lk, r.muc === 'Khẩn cấp', 'phieu');
    else guiGiao_(r.giao, '🎫 Phiếu mới ' + p['Mã phiếu'] + ': ' + r.loai + '\n📍 ' + vt + '\nHạn ' + G_ngayGio_(p['Hạn']) + '\n' + lk, false, 'phieu', true); } // 05/12: phiếu thường chỉ reo trên app
  return { ma: p['Mã phiếu'] };
}
function phieuChuyen_(u, r) {
  can_(u, 'phieu', r.hd === 'duyet' || r.hd === 'traLai' ? 3 : 2);
  const anh = (r.anh || []).map(function (x) { return /^data:/.test(x) ? luuAnh_(x, 'phieu') : x; });
  const anhT = (r.anhTrong || []).map(function (x) { return /^data:/.test(x) ? luuAnh_(x, 'phieu') : x; });
  return voiKhoa_(function () {
    const vh = vh_(); const now = bayGio_();
    const p = bang_(vh, 'Phieu').filter(function (x) { return x['Mã phiếu'] === r.ma; })[0];
    if (!p) throw new Error('Không tìm thấy phiếu ' + r.ma);
    let doi;
    if (r.hd === 'nhan') doi = { 'Người nhận': u.ten, 'Giờ nhận': now, 'Trạng thái': 'Đang xử lý' };
    if (r.hd === 'xong') { if (!anh.length) throw new Error('Cần ảnh sau khi xử lý'); if (p['Chi tiết trồng'] && !anhT.length) throw new Error('Phiếu trồng cây cần ảnh trong khi trồng'); doi = { 'Ảnh sau': anh.join(' | '), 'Ảnh trong': anhT.join(' | '), 'Giờ xong': now, 'Trạng thái': (p['Loại'] === 'Chăm sóc cây trong villa' || p['Loại lỗi'] === 'Chăm sóc cây bên trong villa') ? 'Đã duyệt' : 'Báo xong' }; }
    if (r.hd === 'duyet') { doi = { 'Giờ duyệt': now, 'Trạng thái': 'Đã duyệt' }; if (p['Chi tiết trồng']) ghiTrong_(u, p, vh); }
    if (r.hd === 'traLai') doi = { 'Trạng thái': 'Bị trả lại', 'Số lần trả lại': Number(p['Số lần trả lại'] || 0) + 1 };
    capNhat_(vh.getSheetByName('Phieu'), function (x) { return x['Mã phiếu'] === r.ma; }, doi);
    ghi_(vh, 'PhieuLichSu', { 'Mã phiếu': r.ma, 'Thời điểm': now, 'Hành động': r.hd, 'Người': u.ten, 'Ghi chú': r.ghiChu || '' });
    if (r.hd === 'traLai') guiTen_(p['Người nhận'], '↩️ Phiếu bị trả lại: ' + p['Loại lỗi'] + (r.ghiChu ? '\nLý do: ' + r.ghiChu : '') + '\n' + link_('phieu/' + encodeURIComponent(r.ma)), false, 'phieu');
    if (r.hd === 'xong') guiNhom_('Trưởng bộ phận', '✅ ' + u.ten + ' báo xong phiếu ' + r.ma + ': ' + p['Loại lỗi'] + ' · chờ duyệt\n' + link_('phieu/' + encodeURIComponent(r.ma)), false, 'duyet', true);
    return { ok: true };
  });
}

/* ================= Công nhân: duyệt đăng ký → cập nhật danh sách ================= */
function cnDuyet_(u, r) {
  can_(u, 'congnhan', 3);
  return voiKhoa_(function () {
    const vh = vh_(); const nen = nen_();
    const x = bang_(vh, 'CongNhanDangKy').filter(function (y) { return y['Mã ĐK'] === r.ma; })[0];
    if (!x) throw new Error('Không thấy đăng ký');
    capNhat_(vh.getSheetByName('CongNhanDangKy'), function (y) { return y['Mã ĐK'] === r.ma; }, { 'Trạng thái duyệt': r.dongY ? 'Đã duyệt' : 'Từ chối', 'Người duyệt': u.ten, 'Giờ duyệt': bayGio_() });
    if (!r.dongY) return { ok: true };
    const sh = nen.getSheetByName('CongNhan'); const loai = x['Loại (Mới/Thay đổi/Nghỉ việc)'];
    const doi = {}; ['Đội', 'Chức danh', 'Khu vực phụ trách', 'Số điện thoại'].forEach(function (k) { if (x[k]) doi[k] = x[k]; });
    let ma = x['Mã CN'];
    if (loai === 'Mới') {
      const ds = bang_(nen, 'CongNhan'); ma = 'CN' + ('0' + (Math.max.apply(null, ds.map(function (y) { return +String(y['Mã']).slice(2) || 0; })) + 1)).slice(-2);
      const o = { 'Mã': ma, 'Họ và tên': x['Họ và tên'], 'Trạng thái': 'Đang làm', 'Ghi chú': 'Vào từ ' + x['Từ ngày'] }; Object.keys(doi).forEach(function (k) { o[k] = doi[k]; });
      ghi_(nen, 'CongNhan', o);
    } else {
      if (loai === 'Nghỉ việc') { doi['Trạng thái'] = 'Đã nghỉ'; doi['Ghi chú'] = 'Nghỉ từ ' + x['Từ ngày']; }
      capNhat_(sh, function (y) { return y['Mã'] === ma; }, doi);
    }
    return { ok: true, ma: ma };
  });
}

/* ================= Báo tin sau khi ghi ================= */
function sauGhi_(u, bang, d) {
  try {
    if (bang === 'CongNhanDangKy') guiNhom_('Trưởng bộ phận', '👷 ' + u.ten + ' đăng ký ' + String(d['Loại (Mới/Thay đổi/Nghỉ việc)']).toLowerCase() + ': ' + d['Họ và tên'] + '\nDuyệt: ' + link_('congnhan'));
    if (bang === 'DeXuatThuoc') guiNhom_('Trưởng bộ phận', '🧴 Đề xuất thuốc mới: ' + d['Tên thuốc/phân'] + ' (' + u.ten + ')\n' + link_('thuoc'));
    if (bang === 'DichHai' && /dừa|cọ|chà là/i.test(d['Tên cây'])) guiNhom_('Trưởng bộ phận', '🐛 Dịch hại trên ' + d['Tên cây'] + ': ' + d['Loại dịch hại'] + ' · ' + d['Mức độ'] + '\n📍 ' + tenVT_(d['Mã vị trí'], d['Vị trí chi tiết']) + '\n' + link_('dichhai'));
    if (bang === 'NhatKyPhunBon' && d['Cảnh báo pha']) guiNhom_('Trưởng bộ phận', '⚠️ Pha thuốc có cảnh báo tương kỵ (' + u.ten + '): ' + d['Cảnh báo pha'] + '\n📍 ' + d['Vị trí chi tiết'] + '\n' + link_('phunbon'));
    if (bang === 'BatThuong' && d['Mã điểm']) guiNhom_('Trưởng bộ phận', '🥀 Cây nội thất bất thường: ' + d['Tên cây'] + ' · ' + d['Tình trạng'] + ' (' + d['Mã điểm'] + ', ' + u.ten + ')\nTrả lời cách xử lý: ' + link_('nb/noithat'));
    if (bang === 'CanhBao') { const gc = d['Gửi cho'] || 'Trưởng bộ phận'; const tx = d['Nội dung'] + (d['Link'] ? '\n' + link_(d['Link']) : ''); if (gc === 'Trưởng bộ phận') guiNhom_(gc, '⚠️ ' + tx, false, 'canhbao'); else guiGiao_(gc, tx, false, 'canhbao'); } // 0.14.0: bất thường cần kiểm tra · 0.14.7: gửi đội/người (trả lại điểm danh)
    kdSauGhi_(u, bang, d); // 0.25.0 villa khách đến, villa riêng tư
    if (bang === 'VuonRau' && d['Ngoài ngưỡng'] === 'Có') guiNhom_('Trưởng bộ phận', '⚠️ Vườn rau ' + d['Mã vườn'] + ': ' + d['Trường'] + ' = ' + d['Giá trị'] + ' (ngoài ngưỡng)');
  } catch (e) { console.error(e); }
}
function sauSua_(u, bang, khoa, doi) {
  try {
    if (bang === 'BatThuong' && doi['Trả lời của Trưởng bộ phận']) { const r = bang_(vh_(), 'BatThuong').filter(function (x) { return khop_(x, khoa); })[0]; if (r) guiTen_(r['Người báo'], '🥀 Trưởng bộ phận trả lời về ' + r['Tên cây'] + ' (' + r['Mã điểm'] + '): ' + doi['Trả lời của Trưởng bộ phận']); }
    if (bang === 'VillaRiengTu' && doi['Trạng thái'] === 'Đã mở') { const r = bang_(vh_(), 'VillaRiengTu').filter(function (x) { return khop_(x, khoa); })[0]; if (r) kdGuiTatCa_('🔓 ' + kdTen_(r['Phòng']) + ' đã MỞ LẠI (khách không còn yêu cầu riêng tư). Làm việc bình thường.\n' + link_('riengtu')); }
    if (bang === 'DichHai' && /Báo xong/.test(doi['Trạng thái (Phát hiện/Đang xử lý/Báo xong/Đã duyệt)'] || '')) guiNhom_('Trưởng bộ phận', '🐛 Hồ sơ dịch hại ' + khoa['Mã DH'] + ' báo xong, chờ duyệt\n' + link_('dichhai'));
  } catch (e) { console.error(e); }
}

/* ================= Ảnh ================= */
function luuAnh_(dataUrl, loai) {
  const m = String(dataUrl).match(/^data:(image\/\w+);base64,(.+)$/);
  if (!m) throw new Error('Ảnh không hợp lệ');
  const goc = DriveApp.getFolderById(prop_('FOLDER_ANH'));
  const thang = Utilities.formatDate(new Date(), TZ, 'yyyy-MM');
  const it = goc.getFoldersByName(thang); const f = it.hasNext() ? it.next() : goc.createFolder(thang);
  const file = f.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], loai + '_' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd_HHmmss') + '_' + Math.floor(Math.random() * 1000) + '.jpg'));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getId();
}

/* ================= Thời tiết (OpenWeather, dự phòng MET Norway) ================= */
function thoiTiet_() {
  const c = CacheService.getScriptCache(); const cu = c.get('THOI_TIET'); if (cu) return JSON.parse(cu);
  const lat = prop_('LAT', true) || '10.2642', lon = prop_('LON', true) || '103.9257';
  let t = null; const key = prop_('OPENWEATHER_KEY', true);
  try {
    if (key) {
      const j = JSON.parse(UrlFetchApp.fetch('https://api.openweathermap.org/data/2.5/forecast?lat=' + lat + '&lon=' + lon + '&units=metric&lang=vi&appid=' + key).getContentText());
      const l = j.list.slice(0, 8), l6 = j.list.slice(0, 2);
      const mm = function (a) { return a.reduce(function (s, x) { return s + ((x.rain && x.rain['3h']) || 0); }, 0); };
      t = { nguon: 'OpenWeather', luc: bayGio_(), nhietDo: Math.max.apply(null, l.map(function (x) { return x.main.temp_max; })), moTa: l[0].weather[0].description,
        mua24: Math.max.apply(null, l.map(function (x) { return x.pop || 0; })), mua6: Math.max.apply(null, l6.map(function (x) { return x.pop || 0; })), mm24: mm(l),
        gioGiat: Math.max.apply(null, l.map(function (x) { return (x.wind && (x.wind.gust || x.wind.speed)) || 0; })), bieuTuong: /mưa/i.test(l[0].weather[0].description) ? '🌧️' : '⛅' };
    }
  } catch (e) { console.error(e); }
  if (!t) {
    const j = JSON.parse(UrlFetchApp.fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=' + lat + '&lon=' + lon, { headers: { 'User-Agent': 'GreenLog/1.0 (+https://leevul.github.io/GreenLog/)' } }).getContentText());
    const l = j.properties.timeseries.slice(0, 24);
    const mm = l.reduce(function (s, x) { return s + (((x.data.next_1_hours || {}).details || {}).precipitation_amount || 0); }, 0);
    t = { nguon: 'MET Norway (không có % mưa)', luc: bayGio_(), nhietDo: Math.max.apply(null, l.map(function (x) { return x.data.instant.details.air_temperature; })), moTa: '', mua24: mm >= 1 ? 0.7 : 0, mua6: 0, mm24: mm,
      gioGiat: Math.max.apply(null, l.map(function (x) { return x.data.instant.details.wind_speed || 0; })), bieuTuong: mm >= 1 ? '🌧️' : '⛅' };
  }
  t.goiY = [];
  if (t.mua24 >= 0.7 && t.mm24 >= 10) t.goiY.push('Mưa nhiều (' + Math.round(t.mua24 * 100) + '%, ' + Math.round(t.mm24) + ' mm): có thể không cần tưới. Người phụ trách quyết định.');
  if (t.mua6 >= 0.4) t.goiY.push('Khả năng mưa trong 6 giờ tới ' + Math.round(t.mua6 * 100) + '%: cân nhắc hoãn phun thuốc.');
  if (t.mua24 >= 0.7 && t.mm24 >= 20) t.goiY.push('Mưa ≥ 20 mm trong 24 giờ: cân nhắc hoãn bón phân.');
  if (t.mua24 >= 0.5) t.goiY.push('Có sự kiện ngoài trời thì chuẩn bị phương án mưa.');
  if (t.gioGiat >= 15) t.goiY.push('Gió giật ' + Math.round(t.gioGiat) + ' m/s: cân nhắc kích hoạt chế độ mùa bão.');
  if (t.nhietDo >= 34) t.goiY.push('Nắng nóng ' + Math.round(t.nhietDo) + '°C: nhắc anh em uống nước, nghỉ trưa trong bóng mát.');
  c.put('THOI_TIET', JSON.stringify(t), 1800);
  return t;
}

/* ================= AI ================= */
function aiCay_(u, r) {
  can_(u, 'ai', 2);
  const key = prop_('PLANTNET_KEY', true); if (!key) throw new Error('Chưa có mã Pl@ntNet. Trưởng bộ phận điền PLANTNET_KEY trong caiDat().');
  const anh = (r.anh || []).slice(0, 1)[0]; const m = String(anh || '').match(/^data:(image\/\w+);base64,(.+)$/); if (!m) throw new Error('Chưa có ảnh');
  const res = UrlFetchApp.fetch('https://my-api.plantnet.org/v2/identify/all?lang=vi&api-key=' + key, { method: 'post', payload: { images: Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], 'cay.jpg') }, muteHttpExceptions: true });
  if (res.getResponseCode() >= 400) throw new Error('Pl@ntNet không nhận ra (' + res.getResponseCode() + ')');
  const j = JSON.parse(res.getContentText()); const dm = bang_(nen_(), 'DanhMucCay');
  return { ketQua: (j.results || []).slice(0, 5).map(function (x) {
    const kh = x.species.scientificNameWithoutAuthor; const t = dm.filter(function (c) { return String(c['Tên khoa học']).toLowerCase() === kh.toLowerCase(); })[0];
    return { tenKH: kh, tenViet: t ? t['Tên tiếng Việt'] : (x.species.commonNames || [])[0] || '', diem: x.score, trongDanhMuc: !!t };
  }) };
}
function aiTrieuChung_(u, r) {
  can_(u, 'ai', 2);
  const key = prop_('GEMINI_KEY', true); if (!key) throw new Error('Chưa có mã Gemini. Trưởng bộ phận điền GEMINI_KEY trong caiDat().');
  const p = PropertiesService.getScriptProperties(); const k = 'AI_' + ngay_() + '_' + u.ten; const dung = +(p.getProperty(k) || 0); const toiDa = +(prop_('AI_TOI_DA', true) || 10);
  if (dung >= toiDa) throw new Error('Đã dùng hết ' + toiDa + ' lượt hôm nay.');
  const thuoc = bang_(nen_(), 'ThuocPhan', 3).map(function (x) { return x['Tên vật tư']; }).filter(String).join('; ');
  const parts = [{ text: 'Bạn là kỹ sư cây xanh ở resort Phú Quốc. Phân tích ảnh cây và mô tả triệu chứng: "' + (r.moTa || '') + '". Trả lời tiếng Việt, ngắn gọn: 1) Khả năng là gì (2–3 khả năng), 2) Cách kiểm tra thêm tại chỗ, 3) Hướng xử lý, ưu tiên các thuốc/phân có sẵn: ' + thuoc + '. Ghi rõ đây chỉ là gợi ý, việc phun thuốc do trưởng bộ phận duyệt.' }];
  (r.anh || []).slice(0, 3).forEach(function (a) { const m = a.match(/^data:(image\/\w+);base64,(.+)$/); if (m) parts.push({ inline_data: { mime_type: m[1], data: m[2] } }); });
  /* 17/12: không để máy chủ chờ lâu — tắt "suy nghĩ", giới hạn độ dài; mẫu lỗi/quá tải thì thử mẫu dự phòng */
  const body = JSON.stringify({ contents: [{ parts: parts }], generationConfig: { thinkingConfig: { thinkingBudget: 0 }, maxOutputTokens: 2000 } });
  const mau = [prop_('GEMINI_MODEL', true) || 'gemini-3.5-flash', 'gemini-3.5-flash', 'gemini-flash-latest'].filter(function (x, i, a) { return a.indexOf(x) === i; });
  let res = null;
  for (let i = 0; i < mau.length; i++) {
    res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + mau[i] + ':generateContent?key=' + key, { method: 'post', contentType: 'application/json', payload: body, muteHttpExceptions: true });
    if (res.getResponseCode() < 400) { if (i > 0) p.setProperty('GEMINI_MODEL', mau[i]); break; }
  }
  if (res.getResponseCode() >= 400) throw new Error(res.getResponseCode() === 503 || res.getResponseCode() === 429 ? 'Gemini đang quá tải, thử lại sau ít phút.' : 'Gemini lỗi ' + res.getResponseCode());
  const j = JSON.parse(res.getContentText());
  p.setProperty(k, String(dung + 1));
  return { traLoi: ((((j.candidates || [])[0] || {}).content || {}).parts || []).map(function (x) { return x.text || ''; }).join('\n'), conLai: toiDa - dung - 1 };
}

/* Trợ lý GreenLog (0.4.6): Gemini chỉ đọc câu hỏi, trả về tên ý định; số liệu do app tự tính, không gửi dữ liệu bộ phận đi. 30 câu/người/ngày */
function aiTroLy_(u, r) {
  const key = prop_('GEMINI_KEY', true); if (!key) throw new Error('Chưa có mã Gemini');
  const p = PropertiesService.getScriptProperties(); const k = 'TROLY_' + ngay_() + '_' + u.ten; const dung = +(p.getProperty(k) || 0); const toiDa = +(prop_('TROLY_TOI_DA', true) || 30);
  if (dung >= toiDa) throw new Error('Đã hết ' + toiDa + ' lượt hôm nay');
  const yd = (r.yDinh || []).join(', ');
  /* 0.4.7: Mầm hỏi Gemini câu NGOÀI app (kiến thức cây trồng, sâu bệnh, cách xử lý, dịch). Chỉ gửi câu hỏi, không gửi dữ liệu app. */
  if (r.cheDo === 'traLoi') {
    const pr = 'Bạn là Mầm, trợ lý của bộ phận Cảnh quan một resort 5 sao ở Phú Quốc (khí hậu nhiệt đới, gió biển, đất cát). Trả lời bằng tiếng ' + (r.en ? 'Anh' : 'Việt') + ', ngắn gọn (tối đa 8 câu hoặc 6 gạch đầu dòng), dễ hiểu cho nhân viên lớn tuổi, thực tế, an toàn. '
      + 'Nếu là thuốc bảo vệ thực vật thì nhắc đọc nhãn, đồ bảo hộ, thời gian cách ly. Không bịa số liệu của resort. Câu hỏi: "' + String(r.cau || '').slice(0, 500) + '"';
    const mdl = prop_('GEMINI_MODEL', true) || 'gemini-2.5-flash';
    const rs = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + mdl + ':generateContent?key=' + key, { method: 'post', contentType: 'application/json', payload: JSON.stringify({ contents: [{ parts: [{ text: pr }] }] }), muteHttpExceptions: true });
    if (rs.getResponseCode() === 429) throw new Error('Gemini hết lượt (429)');
    if (rs.getResponseCode() >= 400) throw new Error('Gemini lỗi ' + rs.getResponseCode());
    p.setProperty(k, String(dung + 1));
    const tx = ((((JSON.parse(rs.getContentText()).candidates || [])[0] || {}).content || {}).parts || []).map(function (x) { return x.text || ''; }).join('').trim();
    return { tra: tx, conLai: toiDa - dung - 1 };
  }
  const prompt = 'Bạn là bộ phân loại câu hỏi cho app GreenLog (quản lý cảnh quan resort). Chỉ trả về JSON một dòng {"y":"<ý định>","cauLai":"<câu hỏi viết lại rõ, không dấu cũng được>"}. '
    + 'Ý định hợp lệ: ' + yd + ', ngoai. Dùng "ngoai" nếu câu hỏi không liên quan đến công việc, số liệu, kho, máy, phiếu, cây, cách dùng app GreenLog. Câu hỏi: "' + String(r.cau || '').slice(0, 300) + '"';
  const model = prop_('GEMINI_MODEL', true) || 'gemini-2.5-flash';
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + key, { method: 'post', contentType: 'application/json', payload: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } }), muteHttpExceptions: true });
  if (res.getResponseCode() === 429) throw new Error('Gemini hết lượt (429)');
  if (res.getResponseCode() >= 400) throw new Error('Gemini lỗi ' + res.getResponseCode());
  p.setProperty(k, String(dung + 1));
  const t = ((((JSON.parse(res.getContentText()).candidates || [])[0] || {}).content || {}).parts || []).map(function (x) { return x.text || ''; }).join('');
  try { const j = JSON.parse(t.replace(/^```json|```$/g, '').trim()); return { y: String(j.y || ''), cauLai: String(j.cauLai || ''), conLai: toiDa - dung - 1 }; } catch (e) { return { y: '', conLai: toiDa - dung - 1 }; }
}

/* ================= Tiện ích ================= */
function nen_() { return SpreadsheetApp.openById(prop_('DULIEU_NEN')); }
let VH_CACHE = null;
function vh_() { if (!VH_CACHE) VH_CACHE = SpreadsheetApp.openById(prop_('VANHANH_ID')); return VH_CACHE; }
function prop_(k, khongBatBuoc) {
  const v = PropertiesService.getScriptProperties().getProperty(k) || (typeof CFG !== 'undefined' && CFG[k]);
  if (!v && !khongBatBuoc) throw new Error('Thiếu cấu hình ' + k + ' (chạy khoiTao và caiDat trước)');
  return v || '';
}
function ngay_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function bayGio_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }
function ky_(d) {
  const p = d.split('-').map(Number); let y = p[0], m = p[1];
  if (p[2] >= 20) { m++; if (m > 12) { m = 1; y++; } }
  const py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1; const z = function (n) { return ('0' + n).slice(-2); };
  return { ten: 'T' + z(m) + '.' + y, tu: py + '-' + z(pm) + '-20', den: y + '-' + z(m) + '-19' };
}
function tenVT_(ma, khac) { if (!ma) return khac || ''; const v = bang_(nen_(), 'ViTri').filter(function (x) { return x['Mã'] === ma; })[0]; return v ? v['Vị trí'] + ' · ' + v['Khu vực'] : ma; }
function link_(duong) { return (prop_('APP_URL', true) || 'https://leevul.github.io/GreenLog/') + '#/' + duong; }

/* bảng → mảng đối tượng; dongTD = dòng tiêu đề (mặc định 1). Nhớ tạm trong một lần chạy. */
const BANG_NHO = {};
function bang_(ss, ten, dongTD) {
  if (KHO_ === 'sb' && laVH_(ss)) return sbBang_(ten);
  const k = ss.getId() + '|' + ten; if (BANG_NHO[k]) return BANG_NHO[k].slice();
  const laNen = ss.getId() === CFG.DULIEU_NEN; // danh mục ít đổi: nhớ 15 phút trong bộ nhớ đệm của máy chủ, khỏi mở Sheet mỗi lần
  if (laNen) { const c = nhoLay_('B|' + ten + '|' + (dongTD || 1)); if (c) { BANG_NHO[k] = c; return c.slice(); } }
  const sh = ss.getSheetByName(ten); dongTD = dongTD || 1;
  if (!sh || sh.getLastRow() <= dongTD) return [];
  const v = sh.getDataRange().getDisplayValues(); const h = v[dongTD - 1];
  const out = v.slice(dongTD).filter(function (r) { return r.join('') !== ''; }).map(function (r) { const o = {}; h.forEach(function (kk, i) { if (kk) o[kk] = r[i]; }); return o; });
  BANG_NHO[k] = out; if (laNen) nhoLuu_('B|' + ten + '|' + dongTD, out); return out.slice();
}
/* 21/12: Trưởng bộ phận sửa trực tiếp file danh mục (GreenLog_DuLieuNen) → bấm "Làm mới danh mục" để máy chủ bỏ bản nhớ 15 phút, đọc lại ngay */
function dmLamMoi_(u) { can_(u, 'homnay', 3); const nen = nen_(); const ds = nen.getSheets().map(function (sh) { return sh.getName(); }); ds.forEach(function (t) { quenBang_(nen, t); }); return { n: ds.length, luc: Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss') }; }
function quenBang_(ss, ten) { delete BANG_NHO[ss.getId() + '|' + ten]; if (ss.getId() === CFG.DULIEU_NEN) [1, 2, 3, 4].forEach(function (d) { try { CacheService.getScriptCache().remove('B|' + ten + '|' + d + '#n'); } catch (e) { /* bỏ qua */ } }); }
/* 30/11: bộ nhớ đệm máy chủ (CacheService, mỗi ô tối đa ~100KB nên chia khúc) */
function nhoLay_(k) { try { const c = CacheService.getScriptCache(); const n = +(c.get(k + '#n') || 0); if (!n) return null; const ks = []; for (let i = 0; i < n; i++) ks.push(k + '#' + i);
  const m = c.getAll(ks); let s = ''; for (let i = 0; i < n; i++) { if (m[k + '#' + i] == null) return null; s += m[k + '#' + i]; } return JSON.parse(s); } catch (e) { return null; } }
function nhoLuu_(k, o) { try { const s = JSON.stringify(o); if (s.length > 800000) return; const c = CacheService.getScriptCache(); const kh = {}; const n = Math.ceil(s.length / 25000) || 1;
  for (let i = 0; i < n; i++) kh[k + '#' + i] = s.slice(i * 25000, (i + 1) * 25000); kh[k + '#n'] = String(n); c.putAll(kh, 900); } catch (e) { /* bỏ qua */ } }
function xoaNhoDanhMuc() { const nen = nen_(); nen.getSheets().forEach(function (sh) { quenBang_(nen, sh.getName()); }); Logger.log('Đã xóa bộ nhớ đệm danh mục'); }
/* 07/12: trang tự tạo khi ghi lần đầu */
const TU_TAO = {
  SuaChuaMay: ['Mã SC', 'Máy', 'Loại nghiệp vụ', 'Ngày hỏng', 'Ngày sửa', 'Mã hỏng gốc', 'Tình trạng hư hỏng', 'Nguyên nhân', 'Nội dung sửa', 'Đơn vị thực hiện', 'Giờ máy', 'Hạng mục bảo trì đã làm',
    'Chi phí linh kiện', 'Chi phí nhân công', 'Chi phí vận chuyển', 'Chi phí khác', 'Tổng chi phí', 'Ảnh trước', 'Ảnh sau', 'Chứng từ', 'Kết quả chạy thử', 'Tình trạng sau sửa', 'Số ngày ngừng', 'Ghi chú', 'Người ghi', 'Giờ ghi'],
  LinhKienMay: ['Mã LK', 'Mã SC', 'Máy', 'Tên linh kiện', 'Mã phụ tùng', 'Số lượng', 'ĐVT', 'Đơn giá', 'Thành tiền', 'Nhà cung cấp', 'Ngày thay', 'Giờ máy khi thay', 'Bảo hành (tháng)', 'Hết bảo hành', 'Lấy từ kho', 'Mã GD kho', 'Ảnh', 'Người ghi', 'Giờ ghi'] };
function ghi_(ss, ten, obj) { ghiLo_(ss, ten, [obj]); }
function ghiLo_(ss, ten, ds) {
  if (!ds.length) return;
  if (KHO_ === 'sb' && laVH_(ss)) return sbThem_(ten, ds);
  let sh = ss.getSheetByName(ten);
  if (!sh && TU_TAO[ten]) { sh = ss.insertSheet(ten); sh.getRange(1, 1, 1, TU_TAO[ten].length).setValues([TU_TAO[ten]]).setFontWeight('bold'); sh.setFrozenRows(1); } // trang mới tự tạo, không cần chạy lại khoiTao
  if (!sh) throw new Error('Thiếu trang ' + ten + ' (chạy lại khoiTao)');
  const h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  // cột mới chưa có trên trang thì tự thêm vào cuối, không mất dữ liệu
  ds.forEach(function (o) { Object.keys(o).forEach(function (k) { if (k && k.charAt(0) !== '_' && h.indexOf(k) < 0) { h.push(k); sh.getRange(1, h.length).setValue(k).setFontWeight('bold'); } }); });
  const rows = ds.map(function (o) { return h.map(function (k) { const v = o[k]; return v === undefined || v === null ? '' : String(Array.isArray(v) ? v.join(' | ') : v); }); });
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, h.length).setNumberFormat('@').setValues(rows);
  quenBang_(ss, ten);
}
function capNhat_(sh, dk, doi) {
  if (KHO_ === 'sb' && laVH_(sh.getParent())) return sbCapNhat_(sh.getName(), dk, doi);
  const v = sh.getDataRange().getDisplayValues(); const h = v[0]; let n = 0;
  Object.keys(doi).forEach(function (k) { if (k && h.indexOf(k) < 0) { h.push(k); sh.getRange(1, h.length).setValue(k).setFontWeight('bold'); } });
  for (let i = 1; i < v.length; i++) {
    const o = {}; h.forEach(function (k, j) { o[k] = v[i][j]; });
    if (!dk(o)) continue;
    Object.keys(doi).forEach(function (k) { const j = h.indexOf(k); if (j >= 0) sh.getRange(i + 1, j + 1).setNumberFormat('@').setValue(String(doi[k])); });
    n++;
  }
  quenBang_(sh.getParent(), sh.getName());
  return n;
}
function xoaDong_(sh, dk, toiDa) {
  if (KHO_ === 'sb' && laVH_(sh.getParent())) return sbXoa_(sh.getName(), dk, toiDa);
  const v = sh.getDataRange().getDisplayValues(); const h = v[0]; let n = 0;
  for (let i = v.length - 1; i >= 1; i--) {
    const o = {}; h.forEach(function (k, j) { o[k] = v[i][j]; });
    if (dk(o)) { sh.deleteRow(i + 1); n++; if (toiDa && n >= toiDa) break; }
  }
  quenBang_(sh.getParent(), sh.getName());
  return n;
}
function voiKhoa_(fn) { const lock = LockService.getScriptLock(); lock.waitLock(25000); try { return fn(); } finally { lock.releaseLock(); } }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ================= Cài đặt một lần ================= */
/** Điền các mã bên dưới rồi chạy caiDat() một lần (chạy lại khi đổi mã). Mã để trống thì bỏ qua. */
function caiDat() {
  const MA = {
    CLIENT_ID: '',            // ....apps.googleusercontent.com (bắt buộc để đăng nhập Gmail)
    APP_URL: 'https://leevul.github.io/GreenLog/',
    ZALO_BOT_TOKEN: '',       // token Bot GreenLogMVP
    TELEGRAM_BOT_TOKEN: '',   // để trống nếu chưa dùng Telegram
    OPENWEATHER_KEY: '',      // thời tiết, có % mưa (để trống thì dùng MET Norway)
    PLANTNET_KEY: '',         // AI nhận diện cây
    GEMINI_KEY: '',           // AI phân tích triệu chứng
    EMAIL_HOP_THU: '',        // Gmail riêng của GreenLog để mọi người chuyển tiếp email sự kiện (không phải Gmail của anh)
  };
  const p = PropertiesService.getScriptProperties();
  Object.keys(MA).forEach(function (k) { if (MA[k]) p.setProperty(k, MA[k]); });
  p.setProperty('DULIEU_NEN', CFG.DULIEU_NEN); p.setProperty('FOLDER_ANH', CFG.FOLDER_ANH);
  Logger.log('Đã lưu. VANHANH_ID = ' + p.getProperty('VANHANH_ID') + ' · CLIENT_ID ' + (p.getProperty('CLIENT_ID') ? 'có' : 'CHƯA CÓ'));
}

/* ================= Code04.gs ================= */
/* GreenLog 0.4 – bảng mới, quyền nhà thầu, kiểm ảnh, thayNhom, mẫu HOD, nhắc giờ mới. GIỐNG js/v04-nen.js + js/api.js */
Object.assign(BANG, {
  NhacNho: ['homnay', 2], DuaVaoHop: ['homnay', 2], KhoKhan: ['homnay', 2], HoanViec: ['homnay', 2], TraoDoi: ['homnay', 2],
  DeXuatCay: ['homnay', 2], CayDanhMuc: ['danhmuc', 3], CaiDat: ['homnay', 3], KyDinhKy: ['homnay', 3], NgayLe: ['homnay', 3],
  NgayLamViec: ['homnay', 2], GiaoViecNgay: ['homnay', 2], NghiemThu: ['homnay', 3], BaoCaoTuan: ['homnay', 2],
  DaoTaoDiemDanh: ['homnay', 2], DaoTaoDeXuat: ['homnay', 2], KetQuaThi: ['homnay', 2], SOPDoc: ['homnay', 2],
  TuiThuocDua: ['phunbon', 2], BaoTriMay: ['noibo', 2], DanhDauSlide: ['homnay', 2], BaoCaoGM: ['homnay', 3], PhanQuyenViec: ['danhmuc', 3],
  KhuPhuTrach: ['congnhan', 3], PhunLai: ['phunbon', 2], AnhDanhMuc: ['homnay', 2], AnhDaiDien: ['homnay', 1], LinkViec: ['homnay', 2], LinkViecKetQua: ['homnay', 1],
  NghiNoiBo: ['homnay', 2], BanGiao: ['noibo', 2], KubotaLuot: ['homnay', 2], KubotaChuyen: ['homnay', 2], DotMua: ['homnay', 2], DotMuaGhi: ['homnay', 2], // 0.4.3
  KhoVatTu: ['noibo', 2], KhoGiaoDich: ['noibo', 2], DungCu: ['noibo', 2], DungCuMuon: ['noibo', 2], KiemTraDC: ['noibo', 2], BaoTriPH: ['noibo', 2], MayHong: ['noibo', 2], // 0.4.6 Kho & tài sản
  SuaChuaMay: ['noibo', 2], LinhKienMay: ['noibo', 2], // 07/12 nâng cấp 05: hồ sơ sửa chữa, linh kiện máy
  KhachDen: ['homnay', 3], KhachDenKT: ['homnay', 2], VillaRiengTu: ['homnay', 3], // 0.25.0
  GopY: ['phieu', 2], DungCuLichSu: ['noibo', 2], TienDoViec: ['homnay', 2], CongKyLichSu: ['homnay', 3], ChotNam: ['homnay', 3], // 0.4.7
  CayDacBiet: ['dinhky', 3], CayDacBietCS: ['dinhky', 2], // 0.4.9
  TangCa: ['diemdanh', 2], DieuNguoiTam: ['congnhan', 3], LichSuKhu: ['congnhan', 3], ChuKy: ['homnay', 1], // 0.4.10
  KhoThuoc: ['phunbon', 1], // 0.4.11
  DuAnNT: ['duan', 3], DuAnNTHoSo: ['duan', 2], DuAnNTThanhToan: ['duan', 3], // 0.4.12
  MamHoc: ['homnay', 1], // 0.4.13
  GhiChu: ['homnay', 1], // 0.4.16
  KhachXem: ['danhmuc', 3], KhachXemLog: ['danhmuc', 3], SuKienCho: ['sukien', 2], // 0.4.17
});
BANG.DaoTao = ['homnay', 2];
/* anh Pháp được ghi các bảng này dù Hôm nay chỉ Xem */
const NHA_THAU_GHI = ['BaoCaoTuan', 'KeHoachTuan', 'KhoKhan', 'DaoTaoDeXuat', 'DaoTao', 'DaoTaoDiemDanh', 'KetQuaThi', 'SOPDoc'];
function laNhaThauGhi_(u, bang, cap) { return cap >= 2 && u.nhom === 'Quản lý nhà thầu' && NHA_THAU_GHI.indexOf(bang) >= 0; }

/* bắt buộc ảnh: máy chủ chặn giống app */
const COT_ANH = { Tuoi: 'Ảnh', ViecHangNgay: 'Ảnh', VeSinhBien: 'Ảnh', KiemTraBien: 'Ảnh', CayNoiThat: 'Ảnh', PhanCompost: 'Ảnh', VuonUom: 'Ảnh', VuonUomNoiThat: 'Ảnh', DongHoNuoc: 'Ảnh', ThuHoach: 'Ảnh cân', NhatKyPhunBon: 'Ảnh', SoTrongCay: 'Ảnh', TuiThuocDua: 'Ảnh', BaoTriMay: 'Ảnh', DichHai: 'Ảnh', BatThuong: 'Ảnh' };
function canAnh_(bang, dong) {
  const c = COT_ANH[bang]; if (!c || !dong.length) return;
  if (bang === 'TuiThuocDua' && dong.every(function (x) { return x['Loại dòng'] === 'Cây'; })) return;
  if (bang === 'DongHoNuoc' && dong.every(function (x) { return x['Trạng thái'] === 'Không bơm'; })) return; // mục 94
  if (bang === 'MaySangCat' && dong.every(function (x) { return x['Loại'] === 'Không sàng' || x['Bảo trì'] === 'Đọc đồng hồ giờ' || x['Bảo trì'] === 'Đổ xăng'; })) return;
  const co = function (x) { const v = x[c] != null ? x[c] : x['Ảnh']; return Array.isArray(v) ? v.length > 0 : !!String(v || '').trim(); };
  if (!dong.some(co)) throw new Error('Cần ít nhất 1 ảnh hiện trường cho việc này');
}

/* thay toàn bộ nhóm dòng khớp khóa (vd: người của một khu phụ trách) */
API.thayNhom = function (u, r) {
  quyenBang_(u, r.bang, 3);
  return voiKhoa_(function () {
    const vh = vh_(); const moi = r.dong.map(function (x) { return dien_(u, r.bang, x, vh); });
    xoaDong_(vh.getSheetByName(r.bang), function (x) { return khop_(x, r.khoa); });
    ghiLo_(vh, r.bang, moi); return { n: moi.length };
  });
};
/* file mẫu slide HOD trên Drive của Trưởng bộ phận (tên cố định, không đổi màu/font/bố cục) */
API.mauHOD = function (u) {
  can_(u, 'homnay', 3);
  const ten = prop_('MAU_HOD', true) || 'Movenpick_Phu_Quoc_Weekly_HOD_Briefing_Template';
  const it = DriveApp.getFilesByName(ten); if (!it.hasNext()) throw new Error('Không thấy file mẫu ' + ten + ' trên Drive');
  return { b64: Utilities.base64Encode(it.next().getBlob().getBytes()) };
};

/* nhắc giờ mới của 0.4, gọi từ moiPhut() */
function moiPhut04_(luc, thu) {
  const hn = ngay_(); const nlv = function () { return bang_(vh_(), 'NgayLamViec').filter(function (x) { return x['Ngày'] === hn; }); };
  const doiChua = function (loai) { const co = nlv().filter(function (x) { return x['Loại'] === loai; }).map(function (x) { return x['Đội']; }); return danhBa_().filter(function (x) { return x.nhom === 'Tổ trưởng' && co.indexOf(x.doi) < 0; }); };
  if (luc(7, 20) && motLan_('nhacBatDau')) doiChua('Bắt đầu ngày').forEach(function (x) { guiTin_(x, '🌅 Hạn 07:30: gửi kế hoạch ngày, giao việc từng người.\n' + link_('batdaungay')); });
  if (luc(17, 30) && motLan_('nhacChot')) doiChua('Chốt ngày').forEach(function (x) { guiTin_(x, '🌇 Đã 17:30: chốt ngày, nhập kết quả từng việc.\n' + link_('chotngay')); });
  if (luc(19, 0) && motLan_('anhChot')) guiNhom_('Trưởng bộ phận', '🌇 Duyệt chốt ngày, ghi ý kiến giám sát vào nhật ký thi công.\n' + link_('homnay'));
  if (thu === 1 && luc(8, 0) && motLan_('nhacBCTuan')) { guiNhom_('Quản lý nhà thầu', '🗒️ Hôm nay nộp báo cáo tuần và đăng ký kế hoạch tuần tới trước 17:30.\n' + link_('hop/baocao')); guiNhom_('Tổ trưởng', '🗒️ Hôm nay nộp báo cáo tuần và đăng ký kế hoạch tuần tới trước 17:30.\n' + link_('hop/baocao')); }
  if (thu === 1 && luc(15, 0) && motLan_('nhacBCTuan15')) { const t = bang_(vh_(), 'BaoCaoTuan').some(function (x) { return String(x['Giờ ghi'] || '').indexOf(hn) === 0; }); if (!t) guiNhom_('Quản lý nhà thầu', '⏰ Còn 2 giờ rưỡi: báo cáo tuần chưa gửi.\n' + link_('hop/baocao')); }
}


/* ================= mục 82: LINK VIỆC CHO NHÂN VIÊN =================
   Tổ trưởng / Trưởng bộ phận tạo link (bảng LinkViec). Người nhận mở link, không đăng nhập,
   chỉ đọc và ghi đúng việc đó. Link hết hạn 18:00 ngày tạo, hoặc khi bị thu hồi. */
const GIO_HET_LINK = '18:00';
function linkLay_(ma) {
  const r = bang_(vh_(), 'LinkViec').filter(function (x) { return x['Mã link'] === ma; })[0];
  if (!r) throw new Error('Link không đúng hoặc đã bị xóa.');
  if (r['Trạng thái'] === 'Thu hồi') throw new Error('Link đã được thu hồi. Liên hệ tổ trưởng.');
  const gio = Utilities.formatDate(new Date(), TZ, 'HH:mm');
  if (r['Ngày'] !== ngay_() || gio >= GIO_HET_LINK) throw new Error('Link đã hết hạn (dùng đến 18:00 trong ngày). Liên hệ tổ trưởng để gửi lại.');
  return r;
}
const LINK_API = {
  'link.mo': function (req) {
    const r = linkLay_(req.ma);
    if (r['Trạng thái'] === 'Đã gửi') capNhat_(vh_().getSheetByName('LinkViec'), function (x) { return x['Mã link'] === req.ma; }, { 'Trạng thái': 'Đã mở', 'Giờ mở': bayGio_() });
    const kq = bang_(vh_(), 'LinkViecKetQua').filter(function (x) { return x['Mã link'] === req.ma; });
    return { link: r, kq: kq, het: GIO_HET_LINK };
  },
  'link.ghi': function (req) {
    return voiKhoa_(function () {
      const r = linkLay_(req.ma);
      if (r['Trạng thái'] === 'Báo xong') throw new Error('Việc đã báo xong. Muốn làm lại thì tổ trưởng gửi link mới.');
      const anh = (req.anh || []).slice(0, 4).map(function (x) { return /^data:/.test(x) ? luuAnh_(x, 'Link') : x; }).join(' | ');
      if (!anh && ['xong', 'muc', 'truoc'].indexOf(req.loai) >= 0) throw new Error('Cần ít nhất 1 ảnh');
      ghi_(vh_(), 'LinkViecKetQua', { 'Mã link': req.ma, 'Mục': req.muc || '', 'Loại': req.loai || 'Xong', 'Ảnh': anh, 'Tình trạng': req.tt || '', 'Khối lượng': req.kl || '', 'Ghi chú': String(req.gc || '').slice(0, 1000), 'Người': r['Người nhận'], 'Giờ': bayGio_() });
      const doi = { 'Trạng thái': req.loai === 'xong' ? 'Báo xong' : req.loai === 'khokhan' ? 'Không làm được' : 'Đang làm' };
      capNhat_(vh_().getSheetByName('LinkViec'), function (x) { return x['Mã link'] === req.ma; }, doi);
      if (req.loai === 'xong' && r['Mã phiếu']) capNhat_(vh_().getSheetByName('Phieu'), function (x) { return x['Mã phiếu'] === r['Mã phiếu']; }, { 'Trạng thái': 'Báo xong', 'Ảnh sau': anh, 'Giờ xong': bayGio_(), 'Ghi chú': 'Báo xong qua link · ' + r['Người nhận'] + (req.gc ? ': ' + req.gc : '') });
      try { guiNhom_('Trưởng bộ phận', (req.loai === 'xong' ? '✅ ' : '📷 ') + r['Người nhận'] + ' · ' + r['Tiêu đề'] + (req.muc ? ' · ' + req.muc : '')); } catch (e) { /* bỏ qua */ }
      return { ok: true };
    });
  },
};

/* ================= Nhac.gs ================= */
/**
 * GreenLog – nhắc việc và báo tin qua Zalo Bot (và Telegram nếu bật).
 * Cài một lần: chạy caiTrigger(). Mỗi người nhắn Gmail của mình cho Bot GreenLog, rồi Trưởng bộ phận chạy layChatId().
 * Giờ yên lặng 21h–6h: chỉ gửi phiếu Khẩn cấp.
 */

/* ---------- gửi tin ---------- */
function guiTin_(chat, text, khan, loai, chiApp) { if (KHO_ && !sbChinhThuc_()) return; // bản thử Supabase: không gửi thông báo thật // chiApp: chỉ reo trên app, không gửi Zalo/Telegram
  const gio = +Utilities.formatDate(new Date(), TZ, 'H');
  if (!khan && (gio >= 21 || gio < 6)) return;
  // 05/12: chống gửi trùng — cùng người, cùng nội dung trong 10 phút (tin khẩn: 100 giây, để nhắc lại mỗi 2 phút vẫn đi)
  const c = CacheService.getScriptCache(); const khoa = 'TBT_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, chat.ten + '|' + text, Utilities.Charset.UTF_8));
  if (c.get(khoa)) return; c.put(khoa, '1', khan ? 100 : 600);
  loai = loai || loaiTin_(text); const ma = maTin_(); const link = linkTrongApp_(text);
  const z = prop_('ZALO_BOT_TOKEN', true); const t = prop_('TELEGRAM_BOT_TOKEN', true);
  if (!chiApp && z && chat.zalo) fetchIm_('https://bot-api.zaloplatforms.com/bot' + z + '/sendMessage', { chat_id: chat.zalo, text: text });
  if (!chiApp && t && chat.tele) fetchIm_('https://api.telegram.org/bot' + t + '/sendMessage', { chat_id: chat.tele, text: text, disable_web_page_preview: true });
  let app = '';
  try { const may = tbMay_(chat.ten);
    if (may.length) { if (!khan && tbTat_(chat.ten).indexOf(loai) >= 0) app = 'App: tắt loại này'; else { const kq = guiDay_({ ten: chat.ten, may: may }, text, khan, { ma: ma, loai: loai, link: link }); app = 'App ' + kq.thanhCong + '/' + may.length + (kq.loi ? ' · ' + kq.loi : ''); } }
  } catch (e) { app = 'App lỗi: ' + (e.message || e); }
  try { ghi_(vh_(), 'ThongBaoLog', { 'Thời điểm': bayGio_(), 'Kênh': [!chiApp && chat.zalo && z ? 'Zalo' : '', !chiApp && chat.tele && t ? 'Telegram' : '', app ? 'App' : ''].filter(String).join('+') || 'chưa có kênh', 'Người nhận': chat.ten, 'Loại tin': khan ? 'Khẩn' : '', 'Nội dung': String(text).slice(0, 300), 'Kết quả': app || 'Đã gửi', 'Mã tin': ma, 'Loại': loai, 'Link': link }); } catch (e) {}
}
function fetchIm_(url, body) {
  try { UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true }); } catch (e) { console.error(e); }
}
function danhBa_() {
  return bang_(nen_(), 'NguoiDung').map(function (r) {
    const v = String(r['Vai trò']);
    return { ten: r['Họ tên'], nhom: r['Nhóm quyền'] || r['Nhóm'], doi: /cơ động/i.test(v) ? 'Đội cơ động' : /khu vực/i.test(v) ? 'Đội khu vực' : '', zalo: r['Zalo chat_id'], tele: r['Telegram chat_id'], push: r['Thiết bị thông báo'] || '' };
  });
}
function guiNhom_(nhom, text, khan, loai, chiApp) { danhBa_().filter(function (x) { return x.nhom === nhom; }).forEach(function (x) { guiTin_(x, text, khan, loai, chiApp); }); }
function guiTen_(ten, text, khan, loai, chiApp) { danhBa_().filter(function (x) { return x.ten === ten; }).forEach(function (x) { guiTin_(x, text, khan, loai, chiApp); }); }
/* giao cho: đội → tổ trưởng đội đó; "Nhân viên nội bộ" → cả nhóm; tên người → người đó; trống → hai tổ trưởng */
function guiGiao_(giao, text, khan, loai, chiApp) {
  const db = danhBa_();
  const nhan = !giao ? db.filter(function (x) { return x.nhom === 'Tổ trưởng'; })
    : db.filter(function (x) { return x.doi === giao || x.ten === giao || (giao === 'Nhân viên nội bộ' && x.nhom === 'Nhân viên nội bộ'); });
  nhan.forEach(function (x) { guiTin_(x, text, khan, loai, chiApp); });
}

/* ---------- lấy chat_id: mỗi người nhắn Gmail của mình cho bot ---------- */
/* 18/12: liên kết Zalo/Telegram.
   Cách 1 (trong app): Thông báo → Liên kết Zalo/Telegram → app hiện mã 6 số, người dùng nhắn mã cho bot, máy chủ chờ tối đa ~100 giây.
   Cách 2: nhắn Gmail đăng nhập cho bot (máy chủ dò mỗi phút; Zalo chỉ giao tin khi đang dò nên cách 1 chắc hơn).
   Không đọc gì khác ngoài tin nhắn gửi cho bot. */
function lienKetTuDong_(tgZ, tgT) {
  const z = prop_('ZALO_BOT_TOKEN', true); const t = prop_('TELEGRAM_BOT_TOKEN', true); if (!z && !t) return [];
  const P = PropertiesService.getScriptProperties(); const C = CacheService.getScriptCache(); let ds = null, sh = null; const xong = [];
  const xuLy = function (kenh, cot, ds_, guiLai) {
    ds_.forEach(function (u) {
      const m = u.message || {}; const txt = String(m.text || '').trim().toLowerCase().replace(/^mailto:/, '').replace(/\s+/g, ''); const id = (m.chat || {}).id || (m.from || {}).id;
      console.log(kenh + ' nhận tin: ' + (txt ? txt.replace(/^(.).*(@.*)$/, '$1…$2') : '(không chữ) ' + JSON.stringify(u).slice(0, 200)) + ' · chat ' + (id ? 'có' : 'không'));
      if (!id || !txt) return;
      if (!ds) { const nen = nen_(); sh = nen.getSheetByName('NguoiDung'); ds = bang_(nen, 'NguoiDung'); }
      const tenMa = /^\d{6}$/.test(txt) ? C.get('LK_' + txt) : null;
      const ng = tenMa ? ds.filter(function (x) { return x['Họ tên'] === tenMa; })[0] : ds.filter(function (x) { return String(x['Gmail']).trim().toLowerCase() === txt; })[0];
      if (ng) { const o = {}; o[cot] = String(id); capNhat_(sh, function (x) { return x['Họ tên'] === ng['Họ tên']; }, o); C.put('LK_OK_' + ng['Họ tên'], kenh, 600); xong.push(kenh + ': ' + ng['Họ tên']);
        guiLai(id, '✅ Đã liên kết GreenLog cho ' + ng['Họ tên'] + '. Từ nay thông báo công việc sẽ gửi vào đây.'); console.log(kenh + ' liên kết: ' + ng['Họ tên']); }
      else if (/^\d{6}$/.test(txt)) guiLai(id, 'Mã này đã hết hạn hoặc không đúng. Mở GreenLog → Thông báo → Liên kết để lấy mã mới.');
      else if (/@/.test(txt)) guiLai(id, 'Gmail này chưa có trong GreenLog. Gửi đúng Gmail anh/chị dùng để đăng nhập app, hoặc lấy mã trong app: Thông báo → Liên kết.');
      else guiLai(id, 'Để nhận thông báo GreenLog: mở app → Thông báo → Liên kết Zalo/Telegram, rồi nhắn mã 6 số vào đây.');
    });
  };
  if (t) try { const off = +(P.getProperty('TELE_OFFSET') || 0);
    const r = UrlFetchApp.fetch('https://api.telegram.org/bot' + t + '/getUpdates?timeout=' + (tgT || 0) + (off ? '&offset=' + off : ''), { muteHttpExceptions: true });
    if (r.getResponseCode() < 400) { const a = (JSON.parse(r.getContentText() || '{}').result) || [];
      if (a.length) P.setProperty('TELE_OFFSET', String(a[a.length - 1].update_id + 1));
      xuLy('Telegram', 'Telegram chat_id', a, function (id, tx) { fetchIm_('https://api.telegram.org/bot' + t + '/sendMessage', { chat_id: id, text: tx }); }); } } catch (e) { console.error(e); }
  if (z) try { const r = UrlFetchApp.fetch('https://bot-api.zaloplatforms.com/bot' + z + '/getUpdates', { method: 'post', contentType: 'application/json', payload: JSON.stringify({ timeout: tgZ || 1 }), muteHttpExceptions: true });
    if (r.getResponseCode() < 400) { const j = JSON.parse(r.getContentText() || '{}'); const a = Array.isArray(j.result) ? j.result : (j.result ? [j.result] : []);
      xuLy('Zalo', 'Zalo chat_id', a, function (id, tx) { fetchIm_('https://bot-api.zaloplatforms.com/bot' + z + '/sendMessage', { chat_id: id, text: tx }); }); } } catch (e) { console.error(e); }
  return xong;
}
function lkTrangThai_(u) { const x = danhBa_().filter(function (y) { return y.ten === u.ten; })[0] || {};
  let tg = CacheService.getScriptCache().get('TELE_TEN'); const t = prop_('TELEGRAM_BOT_TOKEN', true);
  if (!tg && t) try { tg = ((JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + t + '/getMe', { muteHttpExceptions: true }).getContentText()).result) || {}).username || ''; CacheService.getScriptCache().put('TELE_TEN', tg, 21600); } catch (e) { tg = ''; }
  return { zalo: !!x.zalo, tele: !!x.tele, coZalo: !!prop_('ZALO_BOT_TOKEN', true), teleBot: tg || '' }; }
function lkMa_(u) { const C = CacheService.getScriptCache(); C.remove('LK_OK_' + u.ten); let ma; do { ma = String(Math.floor(100000 + Math.random() * 900000)); } while (C.get('LK_' + ma));
  C.put('LK_' + ma, u.ten, 600); return Object.assign({ ma: ma }, lkTrangThai_(u)); }
function lkCho_(u) { const C = CacheService.getScriptCache(); const het = Date.now() + 100000;
  while (Date.now() < het) { if (C.get('LK_OK_' + u.ten)) break; lienKetTuDong_(20, 0); if (C.get('LK_OK_' + u.ten)) break; Utilities.sleep(1500); }
  const ok = C.get('LK_OK_' + u.ten); return Object.assign({ ok: !!ok, kenh: ok || '' }, lkTrangThai_(u)); }
function layChatId() {
  const nen = nen_(); const sh = nen.getSheetByName('NguoiDung'); const h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  ['Zalo chat_id', 'Telegram chat_id'].forEach(function (c) { if (h.indexOf(c) < 0) { sh.getRange(1, sh.getLastColumn() + 1).setValue(c); h.push(c); } });
  const ds = bang_(nen, 'NguoiDung'); const ghiNhan = [];
  const xuLy = function (kenh, cot, url) {
    const res = UrlFetchApp.fetch(url, kenh === 'Zalo' ? { method: 'post', contentType: 'application/json', payload: JSON.stringify({ timeout: 20 }), muteHttpExceptions: true } : { muteHttpExceptions: true }); if (res.getResponseCode() >= 400) { Logger.log(kenh + ' lỗi ' + res.getResponseCode()); return; }
    const j = JSON.parse(res.getContentText()); const ds_ = Array.isArray(j.result) ? j.result : (j.result ? [j.result] : []);
    ds_.forEach(function (u) {
      const m = u.message || {}; const txt = String(m.text || '').trim().toLowerCase(); const id = (m.chat || {}).id || (m.from || {}).id;
      const ng = ds.filter(function (x) { return String(x['Gmail']).trim().toLowerCase() === txt; })[0];
      if (ng && id) { capNhat_(sh, function (x) { return x['Họ tên'] === ng['Họ tên']; }, (function () { const o = {}; o[cot] = id; return o; })()); ghiNhan.push(kenh + ': ' + ng['Họ tên']); }
      else Logger.log(kenh + ' chưa khớp: "' + txt + '" từ chat ' + id);
    });
  };
  const z = prop_('ZALO_BOT_TOKEN', true); const t = prop_('TELEGRAM_BOT_TOKEN', true);
  const het = Date.now() + 270000; // 01/12: chờ tối đa ~4,5 phút để kịp nhắn Gmail cho bot
  do {
    if (z) xuLy('Zalo', 'Zalo chat_id', 'https://bot-api.zaloplatforms.com/bot' + z + '/getUpdates');
    if (t) xuLy('Telegram', 'Telegram chat_id', 'https://api.telegram.org/bot' + t + '/getUpdates');
  } while (!ghiNhan.length && Date.now() < het);
  Logger.log('Đã ghi chat_id: ' + (ghiNhan.join(', ') || 'chưa ai'));
}
function thuGuiTin() { guiNhom_('Trưởng bộ phận', '✅ GreenLog gửi thử lúc ' + bayGio_(), true); }

/* ---------- lịch chạy mỗi phút ---------- */
function caiTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('moiPhut').timeBased().everyMinutes(1).create();
  Logger.log('Đã cài lịch chạy mỗi phút.');
}
function motLan_(khoa) { // trả true nếu hôm nay chưa chạy việc này
  const p = PropertiesService.getScriptProperties(); const k = 'CHAY_' + khoa + '_' + ngay_();
  if (p.getProperty(k)) return false; p.setProperty(k, '1'); return true;
}
function moiPhut() {
  const now = new Date(); const H = +Utilities.formatDate(now, TZ, 'H'); const M = +Utilities.formatDate(now, TZ, 'm');
  const phut = H * 60 + M; const thu = +Utilities.formatDate(now, TZ, 'u'); const ngay = +Utilities.formatDate(now, TZ, 'd');
  if (sbChinhThuc_()) { // GĐ2: 1 lần gọi Supabase/phút: phiếu khẩn chưa nhận + sự kiện thông báo của dữ liệu ghi thẳng
    try { const mp = sbM_('gl_may_moi_phut', {}) || {}; try { nhacKhan_(mp.khan || []); } catch (e) { console.error(e); } xuLySuKienSB_(mp.su_kien || []); } catch (e) { console.error(e); }
  } else try { nhacKhan_(); } catch (e) { console.error(e); }
  if (M % 10 === 0) try { hamNong_(); } catch (e) { console.error(e); }
  try { lienKetTuDong_(); } catch (e) { console.error(e); } // 18/12: ai nhắn Gmail cho bot là tự liên kết, không cần chạy layChatId
  const luc = function (h, m) { return phut >= h * 60 + m && phut < h * 60 + m + 10; };
  try {
    if (luc(6, 0) && motLan_('lapLai')) taoViecLapLai_();
    if (luc(7, 0) && motLan_('ddSang')) nhacDiemDanh_('Sáng');
    if (luc(14, 0) && motLan_('ddChieu')) nhacDiemDanh_('Chiều');
    if (luc(7, 30) && motLan_('ddGiupSang')) nhacDiemDanhGiup_('Sáng');
    if (luc(14, 30) && motLan_('ddGiupChieu')) nhacDiemDanhGiup_('Chiều');
    if (luc(7, 15) && motLan_('dangLam')) nhacDangTrienKhai_();
    if (luc(23, 30) && motLan_('saoLuu')) saoLuuDem_();
    if (luc(1, 0) && Utilities.formatDate(now, TZ, 'MM-dd') === '01-02' && motLan_('tachNam')) tachNam_();
    if (luc(7, 45) && thu === 1 && motLan_('tomTatTuan')) tomTatTuan_();
    if (luc(8, 0) && motLan_('phapSang')) nhacPhap_('Sáng');
    if (luc(14, 30) && motLan_('phapChieu')) nhacPhap_('Chiều');
    if (luc(8, 0) && motLan_('baoCao8h')) baoCaoSang_();
    if (luc(6, 15) && motLan_('bcGiong')) try { bcGiongTao_(); } catch (e) { console.error('bcGiong', e); } // 0.26.8: giọng bé Mầm (AI) đọc báo cáo hôm qua
    if (luc(6, 0) && motLan_('bcNgayNho')) try { bcNgayNho_(null, false, true); bcNgayNho_(null, true, true); } catch (e) { console.error(e); } // 0.26: tính sẵn để nghe báo cáo
    if (luc(16, 0) && motLan_('tongHop16h')) tongHopPhieu_(thu === 5);
    if (luc(17, 0) && motLan_('cuoiNgay')) guiNhom_('Tổ trưởng', '🕔 Cập nhật kết quả cuối ngày trước 17h30: tưới, vệ sinh, nhổ cỏ, việc định kỳ.\n' + link_('viec'));
    if (luc(8, 30) && ngay === 18 && motLan_('dongKy')) guiNhom_('Trưởng bộ phận', '📅 Mai (19) chốt kỳ. Xem báo cáo, bảng công, bảng điểm nhà thầu.\n' + link_('baocao'));
    if (luc(7, 30) && motLan_('suKien')) nhacSuKien_();
    if (luc(9, 0) && motLan_('dichHai')) nhacDichHai_();
    if (H >= 6 && H < 21 && M % 5 === 0) try { khachDenPhut_(phut, luc); } catch (e) { console.error(e); } // 0.25.0
    if (H >= 6 && H < 21 && M % 5 === 0) try { sangCatChoMuon_(); } catch (e) { console.error(e); } // 0.26: Sand Man cho mượn → tự ghi không sàng
    moiPhut04_(luc, thu);
  } catch (e) { console.error(e); }
}

/* phiếu Khẩn cấp chưa ai nhận: sau 15 phút cứ 2 phút gửi lại; tới 30 phút báo Trưởng bộ phận */
function nhacKhan_(ds0) {
  const ds = (ds0 || bang_(vh_(), 'Phieu')).filter(function (p) { return p['Mức độ'] === 'Khẩn cấp' && p['Trạng thái'] === 'Mới'; });
  if (!ds.length) return;
  const c = CacheService.getScriptCache();
  ds.forEach(function (p) {
    const tao = new Date(String(p['Giờ tạo']).replace(' ', 'T') + '+07:00'); const phut = (Date.now() - tao) / 6e4;
    const text = '🚨 CHƯA AI NHẬN (' + Math.round(phut) + ' phút): ' + p['Loại lỗi'] + '\n📍 ' + tenVT_(p['Mã vị trí'], p['Vị trí khác']) + '\n' + link_('phieu/' + encodeURIComponent(p['Mã phiếu']));
    if (phut >= 15 && !c.get('K2_' + p['Mã phiếu'])) { guiGiao_(p['Giao cho'], text, true, 'phieu'); c.put('K2_' + p['Mã phiếu'], '1', 110); }
    if (phut >= 30 && !c.get('K30_' + p['Mã phiếu'])) { guiNhom_('Trưởng bộ phận', text, true, 'phieu'); c.put('K30_' + p['Mã phiếu'], '1', 21600); }
  });
}
function nhacDiemDanh_(buoi) {
  const du = bang_(vh_(), 'DuyetCong').filter(function (x) { return x['Ngày'] === ngay_() && x['Buổi'] === buoi; });
  danhBa_().filter(function (x) { return x.nhom === 'Tổ trưởng'; }).forEach(function (x) {
    if (!du.some(function (d) { return d['Đội'] === x.doi; })) guiTin_(x, '🧑‍🤝‍🧑 Nhắc điểm danh buổi ' + buoi.toLowerCase() + ' ' + x.doi + ' (kèm 1 ảnh tập thể)\n' + link_('diemdanh'));
  });
}
function nhacPhap_(buoi) {
  const co = bang_(vh_(), 'DuyetCong').some(function (x) { return x['Ngày'] === ngay_() && x['Buổi'] === buoi && x['Đội'] === 'Quản lý nhà thầu'; });
  if (!co) guiNhom_('Quản lý nhà thầu', '👋 Nhắc tự điểm danh buổi ' + buoi.toLowerCase() + '\n' + link_(''));
}
/* 18/12: báo cáo ngày hôm qua theo mẫu Trưởng bộ phận đã thống nhất, 8h sáng gửi Zalo + Telegram.
   Chỉ đọc dữ liệu, không sửa gì. Chạy thử: baoCaoNgayThu() (in ra nhật ký, không gửi). */
function baoCaoSang_() { bcNgayNho_(null, false, true).forEach(function (t) { guiNhom_('Trưởng bộ phận', t, false, 'Báo cáo'); });
  /* 18/12: Quản lý nhà thầu nhận cùng mẫu, bỏ toàn bộ thông tin nội bộ */
  try { bcNgayNho_(null, true, true).forEach(function (t) { guiNhom_('Quản lý nhà thầu', t, false, 'Báo cáo'); }); } catch (e) { console.error(e); } }
function baoCaoNgayThu() { baoCaoNgay_().forEach(function (t) { Logger.log(t); }); Logger.log('===== BẢN QUẢN LÝ NHÀ THẦU ====='); baoCaoNgay_(null, { ngoai: true }).forEach(function (t) { Logger.log(t); }); }
function baoCaoNgay_(hq, opt) {
  opt = opt || {}; const NGOAI = !!opt.ngoai; // bản cho Quản lý nhà thầu: không có thông tin nội bộ
  const vh = vh_(); const nen = nen_(); const hom = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  hq = hq || Utilities.formatDate(new Date(Date.now() - 864e5), TZ, 'yyyy-MM-dd');
  const cong_ = function (d, n) { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return Utilities.formatDate(x, TZ, 'yyyy-MM-dd'); };
  const vn = function (d) { return String(d).slice(8, 10) + '/' + String(d).slice(5, 7); };
  const so = function (x) { return String(Math.round(x * 100) / 100).replace('.', ','); };
  const ngay = function (b) { return bang_(vh, b).filter(function (x) { return x['Ngày'] === hq; }); };
  const lay = function (f) { try { return f(); } catch (e) { console.error(e); return null; } };
  const THU = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  const vitri = bang_(nen, 'ViTri'); const vt = function (ma) { const v = vitri.filter(function (x) { return x['Mã'] === ma; })[0]; return v ? v['Vị trí'] + ' · ' + v['Khu vực'] : (ma || ''); };
  const dv = bang_(nen, 'DauViec'); const tenDV = function (m) { const x = dv.filter(function (y) { return y['Mã'] === m; })[0]; return x ? x['Tên việc'] : m; };
  const dk = bang_(nen, 'DiemKhac'); const tenDK = function (m) { const x = dk.filter(function (y) { return y['Mã'] === m; })[0]; return x ? x['Tên'] : m; };
  const L = ['📊 BÁO CÁO NGÀY ' + THU[new Date(hq + 'T12:00:00').getDay()].toUpperCase() + ' ' + vn(hq) + '/' + hq.slice(0, 4)];
  /* 0.23: mục 1–2 lấy từ tongHopNgay_ (TongHopNgay.gs) — cùng cách tính với nhật ký thi công trên app */
  const F = lay(function () {
    const tb = function (b) { return lay(function () { return bang_(vh, b); }) || []; };
    const D = {}; ['DiemDanh', 'GiaoViecNgay', 'ViecHangNgay', 'Tuoi', 'VanChuyen', 'VuonUom', 'ViecPhatSinh', 'KhoKhan', 'NhacNho', 'TangCa'].forEach(function (b) { D[b] = ngay(b); });
    const dhTT = tb('DongHoNuoc'); D.DongHoNuoc = dhTT.filter(function (x) { return x['Ngày'] >= cong_(hq, -5) && x['Ngày'] <= hq; }); D.DongHoNuocTT = dhTT; // 0.26.9: biết đồng hồ đang hỏng từ lâu
    D.TickDinhKy = tb('TickDinhKy').filter(function (x) { return x['Kỳ'] === ky_(hq).ten; });
    D.NhatKyPhunBon = tb('NhatKyPhunBon').filter(function (x) { return String(x['Ngày giờ']).slice(0, 10) === hq; });
    const maNK = {}; D.NhatKyPhunBon.forEach(function (x) { maNK[x['Mã NK']] = 1; }); D.NhatKyPhunBonChiTiet = tb('NhatKyPhunBonChiTiet').filter(function (x) { return maNK[x['Mã NK']]; });
    D.Phieu = tb('Phieu');
    const vtAll = vitri.map(function (r) { return { ma: r['Mã'], cum: r['Cụm'], kv: r['Khu vực'], ten: r['Vị trí'], ap: r['Áp dụng 8 việc chính'] }; });
    const nAp = vtAll.filter(function (v) { return v.ap === 'Có'; }).length; const tongDK = {}; const tenViec = {};
    dv.forEach(function (x) { tenViec[x['Mã']] = x['Tên việc']; tongDK[x['Mã']] = nAp; });
    tongDK.DV37 = (lay(function () { return bang_(nen, 'HangRao').filter(function (r) { return r['Mã'] && !/\(mẫu\)/.test(r['Vị trí'] || ''); }).length; }) || 0) || nAp;
    tongDK.DV38 = lay(function () { return bang_(nen, 'HoThuySinh').filter(function (r) { return r['Mã']; }).length; }) || 0;
    tongDK.DV40 = vtAll.filter(function (v) { return /Đường N2|Đường N4/i.test(v.ten || ''); }).length || 2; tongDK.DV42 = 27;
    const nbRow = function (r) { return /nội bộ/i.test(String(r['Đội'] || '')) || ['Người ghi', 'Người tick', 'Giao cho', 'Người'].some(function (k) { return r[k] && laNoiBo_(r[k]); }); };
    return tongHopNgay_(D, hq, { vitri: vtAll, tongDK: tongDK, tenViec: tenViec, congHD: congHDNgay_(hq), boNoiBo: true, laNoiBo: nbRow, tenVT: function (ma, khac) { return khac || (ma ? vt(ma) : ''); } });
  });
  /* 1. Nhân sự */
  lay(function () {
    const NL = F.nhanLuc; const tc = ngay('TangCa');
    L.push('', '1. NHÂN SỰ');
    NL.doi.forEach(function (x) { if (!x.sang && !x.chieu && !x.congCa) return; const v = NL.vang.filter(function (y) { return y.doi === x.doi; }).map(function (y) { return y.chu; });
      L.push('• ' + x.doi + ': sáng ' + x.sang + ', chiều ' + x.chieu + (v.length ? ' · vắng: ' + v.join('; ') : '')); });
    const nghi = lay(function () { return ngay('NghiNoiBo').map(function (x) { return x['Người']; }).filter(String); }) || [];
    if (nghi.length && !NGOAI) L.push('• Nội bộ nghỉ: ' + nghi.join(', '));
    const bgMo = NGOAI ? [] : (lay(function () { return bang_(vh, 'BanGiao').filter(function (x) { return x['Trạng thái'] === 'Chờ nhận'; }); }) || []); // 0.28.4
    if (bgMo.length) L.push('• Bàn giao nội bộ chưa nhận: ' + bgMo.map(function (x) { return (x['Tên việc'] || x['Việc']) + ' (' + String(x['Người giao'] || '').split(' ').pop() + ' → ' + String(x['Giao cho'] || '').split(' ').pop() + ')'; }).join('; '));
    const gioCho = tc.filter(function (x) { return x['Trạng thái duyệt'] !== 'Đã duyệt' && x['Trạng thái duyệt'] !== 'Từ chối'; }).reduce(function (a, x) { return a + (+x['Số giờ'] || 0); }, 0);
    L.push('• Công: trong ca ' + so(NL.congCa) + ' + tăng ca ' + so(NL.tangCa) + ' = ' + so(NL.cong) + ' / hợp đồng ' + F.congHD + ' (' + (NL.chenh >= 0 ? '+' : '') + so(NL.chenh) + ')'
      + (NL.thieuDB ? '\n  Thiếu định biên ' + NL.thieuDB + ' người' : '') + (gioCho ? '\n  Tăng ca chờ duyệt ' + so(gioCho) + ' giờ = ' + so(gioCho / 8) + ' công, chưa tính' : ''));
  });
  /* 2. Công việc: có làm việc gì thì có việc đó, kèm khối lượng */
  L.push('', '2. CÔNG VIỆC');
  lay(function () {
    const KV = F.khuVuc; const tt = function (t) { return t === 'Xong' ? 'xong' : t === 'Làm một phần' ? 'một phần' : String(t || '').toLowerCase(); };
    const dongV = function (v) { return '• ' + v.ten + (v.viTri ? ' (' + v.viTri + ')' : '') + ': ' + v.kl.chu + ' · ' + tt(v.trangThai) + (v.lyDo ? ' · ' + v.lyDo : ''); };
    const khac = function (doi) { return F.viec.filter(function (v) { return v.doi === doi && !/^HN:(DV09|DV10|DV11|DV12|DV17)/.test(v.maNguon); }); };
    L.push('Đội khu vực');
    if (KV.vs.pt === 100 && KV.tuoi.pt === 100) L.push('• Vệ sinh, thu gom rác và tưới đều xong 100%' + (KV.tuoi.mua ? ' (' + KV.tuoi.mua + ' vị trí mưa không cần tưới)' : ''));
    else L.push('• Vệ sinh, thu gom rác: ' + KV.vs.pt + '% (' + KV.vs.xong + '/' + KV.vs.tong + ' cụm' + (KV.vs.mot ? ', ' + KV.vs.mot + ' một phần' : '') + ')', '• Tưới: ' + KV.tuoi.pt + '% (' + (KV.tuoi.da + KV.tuoi.mua) + '/' + KV.tuoi.tong + ' vị trí' + (KV.tuoi.mua ? ', ' + KV.tuoi.mua + ' mưa không cần tưới' : '') + ')');
    if (KV.nc.coLam) { const nc = F.viec.filter(function (v) { return /^HN:DV11/.test(v.maNguon); })[0]; L.push('• Nhổ cỏ: ' + (nc ? nc.kl.chu : KV.nc.soVT + ' vị trí')); }
    const vu = F.viec.filter(function (v) { return /^HN:DV17/.test(v.maNguon); })[0]; if (vu || F.vuonUom.ghi) L.push('• Vườn ươm cây bụi: ' + (vu ? vu.kl.chu : 'đã ghi'));
    [['DH01', 'nước sau xử lý'], ['DH02', 'tổng tưới']].forEach(function (m) { const x = F.nuoc[m[0]]; if (x.hong && x.dung == null) { L.push('• ' + m[0] + ' (' + m[1] + '): đang hỏng từ ' + vn(x.hong) + ', chờ sửa · lượng nước chưa xác định'); return; } L.push('• ' + m[0] + ' (' + m[1] + '): ' + (x.dung == null ? 'chưa có số' : so(x.dung) + ' m³') + ' (hôm trước ' + (x.truoc == null ? '—' : so(x.truoc) + ' m³') + ')'); });
    khac('Đội khu vực').forEach(function (v) { L.push(dongV(v)); });
    lay(function () { kdBaoCao_(hq).forEach(function (x) { L.push(x); }); }); // 0.25.0
    L.push('Đội cơ động'); const cd = khac('Đội cơ động'); if (!cd.length) L.push('• Không có kế hoạch ngày'); cd.forEach(function (v) { L.push(dongV(v)); });
    if (F.dinhKy.length) { L.push('Khối lượng định kỳ trong ngày'); F.dinhKy.forEach(function (x) { L.push('• ' + x.ten + (x.mdChu ? ' (' + x.mdChu + ')' : '') + ': ' + x.xN + ' vị trí' + (x.dN ? ' (+' + x.dN + ' đang làm)' : '') + (x.tong ? ' · lũy kế kỳ ' + x.lk + '/' + x.tong + ' (' + x.pt + '%)' : '')); }); }
    if (F.vanChuyen.tong) L.push('Vận chuyển: ' + F.vanChuyen.tong + ' chuyến (' + Object.keys(F.vanChuyen.theoLoai).map(function (k) { return F.vanChuyen.theoLoai[k] + ' ' + k.toLowerCase(); }).join(', ') + ')');
    const V = F.vatTu; if (V.phun.length || V.bon.length) { L.push('Vật tư');
      if (V.phun.length) L.push('• Phun ' + (V.binhChu || so(V.soBinh) + ' bình') + ': ' + V.phun.map(function (x) { return x.sp + ' ' + so(x.tong) + ' ' + x.dvt; }).join(', '));
      V.bon.forEach(function (x) { L.push('• Bón ' + (x.nhom || '').toLowerCase() + ': ' + x.sp + ' ' + so(x.tong) + ' ' + x.dvt + (x.vt ? ' (' + x.vt + ' vị trí)' : '')); }); }
    const ps = F.phatSinh.map(function (r) { return 'Phát sinh: ' + r.moTa + (r.nguoi ? ' · ' + r.nguoi + ' người' : '') + (r.gio ? ' · ' + so(r.gio) + ' giờ' : ''); })
      .concat(F.khoKhan.map(function (r) { return 'Khó khăn: ' + r.loai + ' · ' + r.moTa + (r.xong ? ' → đã xử lý' : ''); }))
      .concat(F.nhacNho.map(function (r) { return (r.khach ? 'Phản ánh khách' : 'Nhắc nhở') + ' (' + r.nguon + '): ' + r.noiDung + (r.xong ? ' → xong' : ''); }));
    if (ps.length) { L.push('Phát sinh, nhắc nhở, phản ánh khách'); ps.forEach(function (x) { L.push('• ' + x); }); }
  });
  if (!NGOAI) lay(function () {
    L.push('Nội bộ');
    const s = function (b, k) { return ngay(b).reduce(function (a, x) { return a + (+String(x[k] || 0).replace(',', '.') || 0); }, 0); };
    const rac = s('RacHuuCo', 'kg rác thu gom'); if (rac) L.push('• Rau củ làm compost: ' + so(rac) + ' kg');
    const bien = s('VeSinhBien', 'kg rác'); if (bien) L.push('• Rác biển: ' + so(bien) + ' kg');
    (function () { /* 0.28.5: kiểm tra biển trưa/chiều theo đoạn bãi, chỉ chi tiết khi bất thường / thiếu */
      const kt = ngay('KiemTraBien'); if (!kt.length) return; let doan = dk.filter(function (y) { return y['Loại'] === 'Bãi biển'; }).map(function (y) { return y['Tên']; });
      const tach = function (x) { return String(x['Đoạn bãi'] || '').split(/\s*[,|;]\s*/).filter(String); }; if (!doan.length) { const m0 = {}; kt.forEach(function (x) { tach(x).forEach(function (d) { m0[d] = 1; }); }); doan = Object.keys(m0); }
      const ct = []; const ngan = ['Trưa', 'Chiều'].map(function (b) { const r = kt.filter(function (x) { return x['Buổi'] === b; }); const co = {}; r.forEach(function (x) { tach(x).forEach(function (d) { co[d] = 1; }); });
        r.filter(function (x) { return x['Tình trạng'] && x['Tình trạng'] !== 'Sạch'; }).forEach(function (x) { ct.push('  ⚠ ' + b + ' · ' + (tach(x).join(', ') || 'không rõ đoạn') + ': ' + x['Tình trạng'] + (x['Ghi chú'] ? ' – ' + x['Ghi chú'] : '')); });
        const thieu = doan.filter(function (d) { return !co[d]; }); if (thieu.length) ct.push('  ⬜ ' + b + ' thiếu: ' + thieu.join(', '));
        return b + ' ' + doan.filter(function (d) { return co[d]; }).length + '/' + doan.length; });
      const tre = kt.filter(function (x) { return x['Ghi trễ'] === 'Có'; }).length; if (tre) ct.push('  ⏱ ' + tre + ' lượt ghi trễ');
      L.push('• Kiểm tra biển: ' + ngan.join(' · ')); ct.forEach(function (x) { L.push(x); }); })();
    ngay('MaySangCat').filter(function (x) { return x['Số giờ']; }).forEach(function (x) { L.push('• ' + x['Máy'] + ' chạy ' + so(+x['Số giờ']) + ' giờ' + (x['Đoạn bãi'] ? ' · ' + x['Đoạn bãi'] : '')); });
    const xang = s('MaySangCat', 'Nhiên liệu (lít)'); if (xang) L.push('• Đổ xăng máy sàng: ' + so(xang) + ' lít');
    const nt = s('CayNoiThat', 'Số chậu tưới'); if (nt) L.push('• Tưới cây nội thất: ' + nt + ' chậu');
    const th = lay(function () { return ngay('ThuHoach'); }) || []; if (th.length) L.push('• Thu hoạch Vị Garden: ' + so(th.reduce(function (a, x) { return a + (+String(x['Số kg'] || x['Khối lượng (kg)'] || 0).replace(',', '.') || 0); }, 0)) + ' kg');
    const hv = {}; ngay('HoanViec').forEach(function (x) { hv[String(x['Việc']).replace(/^🎫\s*/, '')] = x; }); Object.keys(hv).forEach(function (k) { L.push('• Hoãn sang ' + vn(hv[k]['Ngày làm bù'] || '') + ': ' + k + (hv[k]['Lý do'] ? ' (' + hv[k]['Lý do'].toLowerCase() + ')' : '')); });
  });
  /* 3. Phiếu */
  lay(function () {
    const ph = bang_(vh, 'Phieu').filter(function (p) { return ['Giờ tạo', 'Giờ nhận', 'Giờ xong', 'Giờ duyệt'].some(function (k) { return String(p[k] || '').slice(0, 10) === hq; }) && !(NGOAI && laNoiBo_(p['Giao cho'])); });
    if (!ph.length) return; L.push('', '3. PHIẾU');
    ph.forEach(function (p) { L.push('• ' + p['Mã phiếu'] + ' · ' + (p['Loại lỗi'] || p['Loại']) + ' · ' + (vt(p['Mã vị trí']) || p['Vị trí khác'] || '') + ' → ' + p['Trạng thái']); });
  });
  /* 4. Việc anh chưa thao tác (7 ngày gần nhất) — chỉ bản của Trưởng bộ phận */
  if (!NGOAI) lay(function () {
    const tu7 = cong_(hom, -7); const ds = [];
    bang_(vh, 'DuyetCong').filter(function (x) { return x['Ngày'] >= tu7 && x['Khóa'] !== 'Có'; }).forEach(function (x) { ds.push('Duyệt điểm danh ' + String(x['Buổi']).toLowerCase() + ' ' + vn(x['Ngày']) + ' · ' + x['Đội']); });
    const tcc = {}; bang_(vh, 'TangCa').filter(function (x) { return x['Ngày'] >= tu7 && x['Trạng thái duyệt'] !== 'Đã duyệt' && x['Trạng thái duyệt'] !== 'Từ chối'; }).forEach(function (x) { const k = 'Duyệt tăng ca ' + (x['Buổi'] ? x['Buổi'].toLowerCase() + ' ' : '') + vn(x['Ngày']) + ' · ' + x['Đội']; tcc[k] = (tcc[k] || 0) + 1; });
    Object.keys(tcc).forEach(function (k) { ds.push(k + ' (' + tcc[k] + ' người)'); });
    bang_(vh, 'Phieu').filter(function (p) { return p['Trạng thái'] === 'Báo xong'; }).forEach(function (p) { ds.push('Duyệt phiếu ' + p['Mã phiếu'] + ' · ' + (p['Loại lỗi'] || '')); });
    const ds2 = ds.filter(function (x, i) { return ds.indexOf(x) === i; });
    L.push('', '4. VIỆC ANH CHƯA THAO TÁC'); if (!ds2.length) L.push('• Không có'); ds2.forEach(function (x) { L.push('• ' + x); });
  });
  /* 5. Cần lưu ý */
  lay(function () {
    const ds = [];
    ngay('CanhBao').filter(function (x) { return !(NGOAI && laNoiBo_(x['Người ghi'])); }).forEach(function (x) { ds.push(x['Nội dung']); });
    bang_(vh, 'Phieu').filter(function (p) { return p['Trạng thái'] === 'Mới' && String(p['Giờ tạo']).slice(0, 10) <= hq && !(NGOAI && laNoiBo_(p['Giao cho'])); }).forEach(function (p) { ds.push('Phiếu ' + p['Mã phiếu'] + ' (' + (p['Loại lỗi'] || '') + ') chưa ai nhận'); });
    const dh = bang_(vh, 'DongHoNuoc').filter(function (x) { return x['Mã đồng hồ'] === 'DH02' && x['Ngày'] >= cong_(hq, -1) && x['Ngày'] <= hq; });
    const dhTat = bang_(vh, 'DongHoNuoc'); if (dh.length >= 2 && dh[0]['Chỉ số'] !== '' && dh[0]['Chỉ số'] != null && dh[0]['Chỉ số'] === dh[dh.length - 1]['Chỉ số'] && !dhHongTu_(dhTat, 'DH02', hq) && !dhHongTu_(dhTat, 'DH02', cong_(hq, -1))) ds.push('Đồng hồ DH02 không nhảy số (' + dh[dh.length - 1]['Chỉ số'] + ')');
    if (!NGOAI) lay(function () { bang_(vh, 'MayChoMuon').filter(function (p) { return ['Đã bàn giao', 'Đang cho mượn'].indexOf(p['Trạng thái']) >= 0; }).forEach(function (p) { ds.push(p['Mã thiết bị'] === 'SM' ? 'Sand Man' : p['Mã thiết bị']); ds[ds.length - 1] += ' đang ở ' + p['Đơn vị nhận'] + ', hạn trả ' + String(p['Hạn trả']).slice(11, 16) + ' ' + vn(p['Hạn trả']); }); });
    if (!ds.length) return; L.push('', (NGOAI ? '4' : '5') + '. CẦN LƯU Ý'); ds.forEach(function (x, i) { L.push((i + 1) + '. ' + x); });
  });
  L.push('', link_(''));
  /* Zalo giới hạn độ dài tin: chia nhiều tin, mỗi tin ≤ 1800 ký tự, cắt ở đầu mục */
  const out = []; let cur = '';
  L.join('\n').split(/\n(?=\n)/).forEach(function (p) { if ((cur + p).length > 1800 && cur) { out.push(cur.trim()); cur = ''; } cur += (cur ? '\n' : '') + p.replace(/^\n/, '\n'); });
  if (cur.trim()) out.push(cur.trim()); return out;
}
function laNoiBo_(ai) { ai = String(ai || ''); if (!ai) return false; if (/nội bộ/i.test(ai)) return true;
  return danhBa_().some(function (x) { return x.nhom === 'Nhân viên nội bộ' && ai.indexOf(x.ten) >= 0; }); }
function congHDNgay_(d) { try { const x = new Date(d + 'T12:00:00'); const le = bang_(nen_(), 'NgayLe', 3).some(function (r) { return String(r['Ngày']).slice(0, 10) === d; }); return x.getDay() === 0 || le ? 20 : 31; } catch (e) { return 31; } }
function tongHopPhieu_(thuSau) {
  const muc = thuSau ? ['Khẩn cấp', 'Cao', 'Trung bình', 'Thấp'] : ['Khẩn cấp', 'Cao'];
  const ph = bang_(vh_(), 'Phieu').filter(function (p) { return p['Trạng thái'] !== 'Đã duyệt' && muc.indexOf(p['Mức độ']) >= 0; });
  if (!ph.length) return;
  guiNhom_('Trưởng bộ phận', '📋 Phiếu chưa xong (' + muc.join(', ') + '): ' + ph.length + '\n' + ph.slice(0, 15).map(function (p) { return '• ' + p['Mức độ'] + ' · ' + p['Loại lỗi'] + ' · ' + p['Trạng thái'] + (p['Hạn'] < bayGio_() ? ' · QUÁ HẠN' : ''); }).join('\n') + '\n' + link_('phieu'));
}
function nhacSuKien_() {
  const hn = ngay_(); const ds = bang_(vh_(), 'SuKien');
  ds.forEach(function (s) {
    const d = String(s['Bắt đầu']).slice(0, 10); const kc = Math.round((new Date(d) - new Date(hn)) / 864e5);
    if (kc === 3) guiGiao_(s['Đội phụ trách'], '🎉 Còn 3 ngày: ' + s['Tên'] + ' (' + s['Loại'] + ') · chỉnh trang khu vực ' + tenVT_(s['Mã vị trí'], s['Vị trí khác']));
    if (kc === 1) guiGiao_(s['Đội phụ trách'], '🎉 Ngày mai: ' + s['Tên'] + ' lúc ' + String(s['Bắt đầu']).slice(11, 16) + '. Trước tiệc 2 giờ gửi ảnh đã vệ sinh.\n' + link_('sukien'));
    if (kc === 0) guiGiao_(s['Đội phụ trách'], '🎉 Hôm nay: ' + s['Tên'] + ' lúc ' + String(s['Bắt đầu']).slice(11, 16) + '. Nhớ ảnh trước tiệc, sáng mai trước 9h ảnh sau tiệc.\n' + link_('sukien'));
  });
}
function nhacDichHai_() {
  const vh = vh_(); const cn = bang_(vh, 'DichHaiCapNhat'); const hn = new Date(ngay_());
  bang_(vh, 'DichHai').filter(function (r) { return /Phát hiện|Đang xử lý/.test(r['Trạng thái (Phát hiện/Đang xử lý/Báo xong/Đã duyệt)']); }).forEach(function (r) {
    const x = cn.filter(function (y) { return y['Mã DH'] === r['Mã DH']; }); const cuoi = x.length ? x[x.length - 1]['Thời điểm'] : r['Ngày phát hiện'];
    const im = Math.round((hn - new Date(String(cuoi).slice(0, 10))) / 864e5); const tuoi = Math.round((hn - new Date(r['Ngày phát hiện'])) / 864e5);
    if (im === 7) guiNhom_('Tổ trưởng', '🐛 7 ngày chưa cập nhật: ' + r['Loại dịch hại'] + ' · ' + r['Tên cây'] + ' · ' + tenVT_(r['Mã vị trí'], r['Vị trí chi tiết']) + '\n' + link_('dichhai'));
    if (tuoi === 21) guiNhom_('Trưởng bộ phận', '🐛 Hồ sơ mở 21 ngày: ' + r['Mã DH'] + ' · ' + r['Loại dịch hại'] + '\n' + link_('dichhai'));
  });
  // bùng phát: ≥ 3 vị trí cùng loại trong 7 ngày
  const tu = Utilities.formatDate(new Date(Date.now() - 7 * 864e5), TZ, 'yyyy-MM-dd'); const dem = {};
  bang_(vh, 'DichHai').filter(function (r) { return r['Ngày phát hiện'] >= tu && r['Loại dịch hại'] !== 'Chưa rõ'; }).forEach(function (r) { (dem[r['Loại dịch hại']] = dem[r['Loại dịch hại']] || {})[r['Mã vị trí'] || r['Vị trí chi tiết']] = 1; });
  Object.keys(dem).forEach(function (k) { if (Object.keys(dem[k]).length >= 3) guiNhom_('Trưởng bộ phận', '⚠️ Có thể bùng phát ' + k + ': ' + Object.keys(dem[k]).length + ' vị trí trong 7 ngày\n' + link_('dichhai')); });
}
/* việc lặp lại: 6h sáng tạo phiếu cho việc đến hạn */
function taoViecLapLai_() {
  const hn = new Date(); const ngayS = ngay_(); const dsL = bang_(vh_(), 'ViecLapLai'); const da = bang_(vh_(), 'Phieu').filter(function (p) { return String(p['Giờ tạo']).indexOf(ngayS) === 0; });
  const he = { ten: 'GreenLog (tự động)', gmail: '', nhom: 'Trưởng bộ phận', quyen: { phieu: 3 } };
  dsL.forEach(function (r) {
    if (!denHanLL_(r, hn)) return;
    if (da.some(function (p) { return p['Mã lặp lại'] === r['Mã LL']; })) return;
    phieuTao_(he, { loai: r['Nội dung'], nhom: 'Việc lặp lại', muc: r['Mức độ'] || 'Trung bình', vt: /^VT\d+$/.test(r['Mã vị trí']) ? r['Mã vị trí'] : '', vtKhac: /^VT\d+$/.test(r['Mã vị trí']) ? '' : r['Mã vị trí'], giao: r['Người phụ trách'], nguon: 'Bộ phận khác', maLL: r['Mã LL'] });
    guiGiao_(r['Người phụ trách'], '🔁 Việc hôm nay: ' + r['Nội dung'] + '\n' + link_('phieu'));
  });
}
function denHanLL_(r, d) {
  const n = Utilities.formatDate(d, TZ, 'yyyy-MM-dd');
  if (r['Đang chạy'] !== 'Có' || (r['Từ ngày'] && n < r['Từ ngày']) || (r['Đến ngày'] && n > r['Đến ngày'])) return false;
  const ts = String(r['Tham số'] || ''); const ck = r['Chu kỳ'];
  if (ck === 'Hằng ngày') return true;
  if (ck === 'Mỗi N ngày') return Math.round((new Date(n) - new Date(r['Từ ngày'] || n)) / 864e5) % (+ts || 1) === 0;
  if (ck === 'Thứ trong tuần') return ts.split(',').map(function (x) { return x.trim(); }).indexOf(['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][+Utilities.formatDate(d, TZ, 'u') % 7]) >= 0;
  if (ck === 'Ngày trong tháng') return ts.split(',').map(Number).indexOf(+Utilities.formatDate(d, TZ, 'd')) >= 0;
  if (ck === 'Theo kỳ 20→19') return +Utilities.formatDate(d, TZ, 'd') === 20;
  return false;
}


/* ================= 0.3: nhắc điểm danh giúp, việc đang triển khai, sao lưu đêm, tách file theo năm, tóm tắt tuần ================= */
/* 7h30 / 14h30: đội nào chưa điểm danh thì nhắc tổ trưởng đội còn lại (điểm danh giúp) */
function nhacDiemDanhGiup_(buoi) {
  const du = bang_(vh_(), 'DuyetCong').filter(function (x) { return x['Ngày'] === ngay_() && x['Buổi'] === buoi; });
  const tt = danhBa_().filter(function (x) { return x.nhom === 'Tổ trưởng'; });
  tt.forEach(function (x) {
    if (du.some(function (d) { return String(d['Đội']).toLowerCase() === String(x.doi).toLowerCase(); })) return;
    tt.filter(function (y) { return y.doi !== x.doi; }).forEach(function (y) { guiTin_(y, '🧑‍🤝‍🧑 ' + x.doi + ' chưa điểm danh buổi ' + buoi.toLowerCase() + '. Nếu tổ trưởng ' + x.ten + ' nghỉ, anh điểm danh giúp: ' + link_('diemdanh')); });
  });
}
/* việc định kỳ đang triển khai quá 7 ngày */
function nhacDangTrienKhai_() {
  const ds = bang_(vh_(), 'TickDinhKy').filter(function (x) { return x['Trạng thái'] === 'Đang làm' && (new Date(ngay_()) - new Date(x['Bắt đầu'])) / 864e5 >= 7; });
  if (!ds.length) return;
  const nhom = {}; ds.forEach(function (x) { (nhom[x['Mã việc']] = nhom[x['Mã việc']] || []).push(x['Mã vị trí']); });
  const text = '⏰ Việc đang triển khai quá 7 ngày:\n' + Object.keys(nhom).map(function (k) { return '• ' + tenViec_(k) + ': ' + nhom[k].length + ' vị trí'; }).join('\n') + '\n' + link_('viec');
  guiNhom_('Tổ trưởng', text); guiNhom_('Trưởng bộ phận', text);
}
/* 23h30: sao chép file vận hành vào thư mục 04_SaoLuu, giữ 30 bản gần nhất */
function saoLuuDem_() {
  const id = prop_('VANHANH_ID'); const f = DriveApp.getFileById(id);
  const cha = f.getParents().hasNext() ? f.getParents().next() : DriveApp.getRootFolder();
  const goc = cha.getParents().hasNext() ? cha.getParents().next() : cha;
  const it = goc.getFoldersByName('04_SaoLuu'); const thuMuc = it.hasNext() ? it.next() : goc.createFolder('04_SaoLuu');
  f.makeCopy('SaoLuu_' + f.getName() + '_' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'), thuMuc);
  const ban = []; const fs = thuMuc.getFiles(); while (fs.hasNext()) ban.push(fs.next());
  ban.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); }).slice(30).forEach(function (x) { x.setTrashed(true); });
}
/* 02/01: chuyển dữ liệu năm trước của các trang lớn sang file riêng GreenLog_VanHanh_<năm>, file chính nhẹ lại */
const TRANG_TACH = ['TickDinhKy', 'AnhNgay', 'Tuoi', 'ViecHangNgay', 'DiemDanh', 'DuyetCong', 'VanChuyen', 'VeSinhBien', 'KiemTraBien', 'VuonRau', 'CayNoiThat', 'RacHuuCo', 'DongHoNuoc', 'PhieuLichSu', 'NhatKyThayDoi'];
function tachNam_() {
  if (KHO_) { Logger.log('Supabase: dữ liệu nhiều năm nằm chung, không cần tách file'); return; }
  const nam = String(new Date().getFullYear() - 1); const vh = vh_();
  const f = DriveApp.getFileById(prop_('VANHANH_ID')); const cha = f.getParents().hasNext() ? f.getParents().next() : DriveApp.getRootFolder();
  const ten = 'GreenLog_VanHanh_' + nam; const it = cha.getFilesByName(ten); const daCo = it.hasNext();
  const dich = daCo ? SpreadsheetApp.open(it.next()) : SpreadsheetApp.create(ten);
  if (!daCo) DriveApp.getFileById(dich.getId()).moveTo(cha);
  TRANG_TACH.forEach(function (t) {
    const sh = vh.getSheetByName(t); if (!sh || sh.getLastRow() < 2) return;
    const v = sh.getDataRange().getValues(); const h = v[0]; const cotNgay = h.indexOf('Ngày') >= 0 ? h.indexOf('Ngày') : h.indexOf('Thời điểm');
    if (cotNgay < 0) return;
    const cu = v.slice(1).filter(function (r) { return String(r[cotNgay]).slice(0, 4) <= nam; }); if (!cu.length) return;
    let d = dich.getSheetByName(t); if (!d) { d = dich.insertSheet(t); d.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold'); }
    d.getRange(d.getLastRow() + 1, 1, cu.length, h.length).setNumberFormat('@').setValues(cu);
    // giữ lại dòng năm nay: ghi đè một lần (nhanh hơn xóa từng dòng)
    const con = v.slice(1).filter(function (r) { return String(r[cotNgay]).slice(0, 4) > nam; });
    sh.getRange(2, 1, sh.getLastRow() - 1, h.length).clearContent();
    if (con.length) sh.getRange(2, 1, con.length, h.length).setNumberFormat('@').setValues(con);
    quenBang_(vh, t);
  });
  const s1 = dich.getSheetByName('Sheet1') || dich.getSheetByName('Trang tính1'); if (s1 && dich.getSheets().length > 1) dich.deleteSheet(s1);
  guiNhom_('Trưởng bộ phận', '🗄️ Đã chuyển dữ liệu năm ' + nam + ' sang file ' + ten + '. File chính nhẹ hơn, báo cáo năm cũ mở file này.');
}
/* thứ Hai 7h45: tóm tắt tuần trước (AI viết lại nếu có GEMINI_KEY) */
function tomTatTuan_() {
  const vh = vh_(); const tu = Utilities.formatDate(new Date(Date.now() - 7 * 864e5), TZ, 'yyyy-MM-dd'); const den = Utilities.formatDate(new Date(Date.now() - 864e5), TZ, 'yyyy-MM-dd');
  const trong = function (x, k) { return x[k] >= tu && x[k] <= den + ' 99'; };
  const tick = bang_(vh, 'TickDinhKy').filter(function (x) { return (x['Trạng thái'] || 'Xong') === 'Xong' && trong(x, 'Ngày xong') || (!x['Trạng thái'] && trong(x, 'Ngày')); });
  const ph = bang_(vh, 'Phieu'); const moi = ph.filter(function (p) { return trong(p, 'Giờ tạo'); }); const xong = ph.filter(function (p) { return trong(p, 'Giờ duyệt'); });
  const mo = ph.filter(function (p) { return p['Trạng thái'] !== 'Đã duyệt'; }); const qh = mo.filter(function (p) { return p['Hạn'] && p['Hạn'] < bayGio_(); });
  const cong = bang_(vh, 'DiemDanh').filter(function (x) { return trong(x, 'Ngày'); }).reduce(function (s, x) { return s + (+x['Công'] || 0); }, 0);
  const rac = bang_(vh, 'RacHuuCo').filter(function (x) { return trong(x, 'Ngày'); }).reduce(function (s, x) { return s + (+x['kg rác thu gom'] || 0); }, 0);
  const vc = bang_(vh, 'VanChuyen').filter(function (x) { return trong(x, 'Ngày'); }).reduce(function (s, x) { return s + (+x['Số chuyến'] || 0); }, 0);
  const dh = bang_(vh, 'DichHai').filter(function (x) { return trong(x, 'Ngày phát hiện'); });
  const dang = bang_(vh, 'TickDinhKy').filter(function (x) { return x['Trạng thái'] === 'Đang làm'; }).length;
  const so = 'Tuần ' + tu + ' → ' + den + ': định kỳ xong ' + tick.length + ' lượt vị trí; đang triển khai ' + dang + '; phiếu mới ' + moi.length + ', duyệt ' + xong.length + ', còn mở ' + mo.length + ' (quá hạn ' + qh.length + '); công ' + cong + '; rác hữu cơ ' + Math.round(rac) + ' kg; vận chuyển ' + vc + ' chuyến; dịch hại mới ' + dh.length + (dh.length ? ' (' + dh.map(function (x) { return x['Loại dịch hại'] + ' trên ' + x['Tên cây']; }).slice(0, 5).join(', ') + ')' : '') + '.';
  let text = '📊 Tóm tắt tuần\n' + so;
  const key = prop_('GEMINI_KEY', true);
  if (key) {
    try {
      const model = prop_('GEMINI_MODEL', true) || 'gemini-2.5-flash';
      const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + key, { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        payload: JSON.stringify({ contents: [{ parts: [{ text: 'Bạn là trợ lý của trưởng bộ phận cảnh quan resort. Viết tóm tắt tuần bằng tiếng Việt, tối đa 6 dòng gạch đầu dòng, nêu 2 điểm tốt, 2 điểm cần chú ý và 1 việc nên làm tuần này. Chỉ dùng số liệu sau, không bịa thêm:\n' + so }] }] }) });
      const j = JSON.parse(res.getContentText()); const t = j.candidates && j.candidates[0].content.parts.map(function (x) { return x.text; }).join('');
      if (t) text = '📊 Tóm tắt tuần (AI viết từ số liệu, kiểm tra lại khi cần)\n' + t + '\n\nSố liệu: ' + so;
    } catch (e) { console.error(e); }
  }
  guiNhom_('Trưởng bộ phận', text + '\n' + link_('baocao'));
}

/* 30/11: giữ sẵn danh mục trong bộ nhớ đệm máy chủ để lúc mở app khỏi phải đọc Sheet */
function hamNong_() { const nen = nen_(); nen.getSheets().forEach(function (sh) { const t = sh.getName(); bang_(nen, t); if (t === 'ThuocPhan') bang_(nen, t, 3); }); }

/* ---------- 05/12: THÔNG BÁO ĐẨY TRÊN ĐIỆN THOẠI (Firebase Cloud Messaging, dự án greenlog-516310) ----------
   Dữ liệu tách riêng, không phụ thuộc cách lưu (sang Supabase chỉ đổi 3 hàm tb*_ bên dưới):
   - ThietBiThongBao: mỗi máy một dòng (Mã máy do app tạo), gắn đúng 1 người; đăng xuất thì gỡ.
   - CaiDatThongBao: mỗi người một dòng, cột Tắt = các loại người đó tắt (tin Khẩn luôn gửi).
   - ThongBaoLog: lịch sử, có Mã tin, Loại, Link để app hiện lại.
   Gửi: ưu tiên khóa dịch vụ trong Script Properties FCM_SA (không bao giờ gửi xuống máy), không có thì dùng quyền của Apps Script.
   Chi phí: FCM miễn phí. */
const FCM_DU_AN = 'greenlog-516310';
const TB_LOAI = [['phieu', 'Phiếu giao việc'], ['diemdanh', 'Điểm danh'], ['nhacviec', 'Nhắc việc trong ngày'], ['duyet', 'Việc chờ duyệt, báo xong'],
  ['canhbao', 'Cảnh báo (dịch hại, pha thuốc, cây bất thường…)'], ['sukien', 'Sự kiện'], ['baocao', 'Báo cáo tổng hợp'], ['khac', 'Tin khác']];
const TB_COT = { ThietBiThongBao: ['Mã máy', 'Người', 'Token', 'Nền tảng', 'Trình duyệt', 'Đăng ký lúc', 'Lần cuối', 'Trạng thái'],
  CaiDatThongBao: ['Người', 'Tắt', 'Giờ cập nhật'] };
function tbTrang_(ten) { // tự tạo trang khi chưa có (không cần chạy lại khoiTao)
  const ss = vh_(); let sh = ss.getSheetByName(ten);
  if (!sh) { sh = ss.insertSheet(ten); sh.getRange(1, 1, 1, TB_COT[ten].length).setValues([TB_COT[ten]]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
function tbDoc_(ten) { tbTrang_(ten); return bang_(vh_(), ten); }
function tbMay_(ten) { return tbDoc_('ThietBiThongBao').filter(function (x) { return x['Người'] === ten && x['Trạng thái'] !== 'Đã gỡ' && x['Token']; }); }
function tbTat_(ten) { const r = tbDoc_('CaiDatThongBao').filter(function (x) { return x['Người'] === ten; })[0]; return r ? String(r['Tắt'] || '').split(',').map(function (s) { return s.trim(); }).filter(String) : []; }

/* phân loại tin theo nội dung khi nơi gửi không ghi rõ loại */
function loaiTin_(text) {
  const t = String(text);
  if (/Báo cáo sáng|Phiếu chưa xong|Đã chuyển dữ liệu năm|Báo cáo tuần đã|tổng hợp/i.test(t)) return 'baocao';
  if (/phiếu/i.test(t)) return 'phieu';
  if (/điểm danh/i.test(t)) return 'diemdanh';
  if (/^🎉|sự kiện/i.test(t)) return 'sukien';
  if (/^(🐛|⚠️|🥀|🖼️)|dịch hại|tương kỵ|bất thường|ngoài ngưỡng|bùng phát/i.test(t)) return 'canhbao';
  if (/^(🌅|🌇|🕔|🗒️|📅|🔁|👋)|chốt ngày|chốt kỳ|kế hoạch|nhắc/i.test(t)) return 'nhacviec';
  if (/^(✅|📷|👷|🧴|🧑‍🤝‍🧑)|duyệt|đăng ký|đề xuất|báo xong/i.test(t)) return 'duyet';
  return 'khac';
}
function G_ngayGio_(s) { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2}) ?(\d{2}:\d{2})?/); return m ? (m[4] ? m[4] + ' ' : '') + m[3] + '/' + m[2] : String(s || ''); }
function maTin_() { return 'TB' + Utilities.formatDate(new Date(), TZ, 'yyMMddHHmmss') + Math.random().toString(36).slice(2, 6).toUpperCase(); }
function linkTrongApp_(text) { const m = String(text).match(/https?:\/\/\S+/); if (!m) return ''; const i = m[0].indexOf('#/'); return i >= 0 ? m[0].slice(i + 2) : ''; }

/* đăng ký máy: một máy (Mã máy) chỉ thuộc một người — người khác đăng nhập trên máy đó thì máy chuyển sang người mới */
function dangKyDay_(u, r) {
  const tk = String((r && r.fcm) || '').trim(); if (!/^[\w:-]{60,}$/.test(tk)) throw new Error('Mã thiết bị không hợp lệ'); // không dùng tên 'token' (trùng mã phiên đăng nhập)
  const may = String((r && r.may) || '').replace(/[^\w-]/g, '').slice(0, 40) || ('M' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, tk)).slice(0, 12));
  const sh = tbTrang_('ThietBiThongBao'); const ds = tbDoc_('ThietBiThongBao'); const now = bayGio_();
  const info = { 'Người': u.ten, 'Token': tk, 'Nền tảng': String(r.nenTang || '').slice(0, 40), 'Trình duyệt': String(r.trinhDuyet || '').slice(0, 80), 'Lần cuối': now, 'Trạng thái': 'Đang nhận' };
  // máy khác (hoặc người khác) đang giữ cùng token → gỡ để không gửi trùng / gửi nhầm người
  capNhat_(sh, function (x) { return x['Token'] === tk && x['Mã máy'] !== may && x['Trạng thái'] !== 'Đã gỡ'; }, { 'Trạng thái': 'Đã gỡ', 'Lần cuối': now });
  if (ds.some(function (x) { return x['Mã máy'] === may; })) capNhat_(sh, function (x) { return x['Mã máy'] === may; }, info);
  else { info['Mã máy'] = may; info['Đăng ký lúc'] = now; ghi_(vh_(), 'ThietBiThongBao', info); }
  // tối đa 5 máy đang nhận mỗi người: gỡ máy cũ nhất
  const cua = tbMay_(u.ten).sort(function (a, b) { return String(a['Lần cuối']) > String(b['Lần cuối']) ? 1 : -1; });
  if (cua.length > 5) cua.slice(0, cua.length - 5).forEach(function (x) { capNhat_(sh, function (y) { return y['Mã máy'] === x['Mã máy']; }, { 'Trạng thái': 'Đã gỡ' }); });
  return { ok: true, may: may, soMay: Math.min(cua.length, 5) };
}
function huyDay_(u, r) { // đăng xuất / tắt trên máy này / gỡ máy trong danh sách
  const may = String((r && r.may) || ''); const tk = String((r && r.fcm) || ''); if (!may && !tk) return { ok: true, n: 0 };
  const n = capNhat_(tbTrang_('ThietBiThongBao'), function (x) { return x['Người'] === u.ten && x['Trạng thái'] !== 'Đã gỡ' && ((may && x['Mã máy'] === may) || (tk && x['Token'] === tk)); }, { 'Trạng thái': 'Đã gỡ', 'Lần cuối': bayGio_() });
  return { ok: true, n: n };
}
function caiDatDay_(u, r) {
  if (r && Array.isArray(r.tat)) {
    const tat = r.tat.map(String).filter(function (k) { return TB_LOAI.some(function (l) { return l[0] === k; }); });
    const sh = tbTrang_('CaiDatThongBao'); const doi = { 'Tắt': tat.join(','), 'Giờ cập nhật': bayGio_() };
    if (!capNhat_(sh, function (x) { return x['Người'] === u.ten; }, doi)) { doi['Người'] = u.ten; ghi_(vh_(), 'CaiDatThongBao', doi); }
  }
  return { loai: TB_LOAI.map(function (l) { return { ma: l[0], ten: l[1] }; }), tat: tbTat_(u.ten),
    may: tbMay_(u.ten).map(function (x) { return { may: x['Mã máy'], nenTang: x['Nền tảng'], trinhDuyet: x['Trình duyệt'], tu: x['Đăng ký lúc'], cuoi: x['Lần cuối'] }; }) };
}
function lichSuDay_(u, r) { // chỉ tin của chính người hỏi, 30 ngày, tối đa 60 tin; đọc phần cuối trang cho nhanh
  if (KHO_) { const tu0 = Utilities.formatDate(new Date(Date.now() - 30 * 864e5), TZ, 'yyyy-MM-dd');
    return bang_(vh_(), 'ThongBaoLog').filter(function (x) { return x['Người nhận'] === u.ten && String(x['Thời điểm']) >= tu0 && !/^Bỏ/.test(x['Kết quả'] || ''); }).reverse().slice(0, 60)
      .map(function (x) { return { ma: x['Mã tin'] || '', luc: x['Thời điểm'], loai: x['Loại'] || '', khan: x['Loại tin'] === 'Khẩn', noiDung: x['Nội dung'], link: x['Link'] || '' }; }); }
  const sh = vh_().getSheetByName('ThongBaoLog'); if (!sh || sh.getLastRow() < 2) return [];
  const h = sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0]; const n = Math.min(3000, sh.getLastRow() - 1);
  const v = sh.getRange(sh.getLastRow() - n + 1, 1, n, h.length).getDisplayValues(); const tu = Utilities.formatDate(new Date(Date.now() - 30 * 864e5), TZ, 'yyyy-MM-dd');
  const c = function (k) { return h.indexOf(k); }; const out = [];
  for (let i = v.length - 1; i >= 0 && out.length < 60; i--) {
    const x = v[i]; if (x[c('Người nhận')] !== u.ten) continue; if (String(x[c('Thời điểm')]) < tu) break;
    if (/^Bỏ/.test(x[c('Kết quả')] || '')) continue;
    out.push({ ma: c('Mã tin') >= 0 ? x[c('Mã tin')] : '', luc: x[c('Thời điểm')], loai: c('Loại') >= 0 ? x[c('Loại')] : '', khan: x[c('Loại tin')] === 'Khẩn', noiDung: x[c('Nội dung')], link: c('Link') >= 0 ? x[c('Link')] : '' });
  }
  return out;
}
function thuDay_(u) { // nút "Gửi thông báo thử": chỉ tới các máy của chính người bấm, bỏ qua giờ yên lặng và cài đặt tắt
  const may = tbMay_(u.ten); if (!may.length) return { ok: false, soMay: 0, loi: 'Máy chủ chưa có máy nào của anh/chị. Bấm "Bật trên máy này" trước.' };
  const ma = maTin_(); const kq = guiDay_({ ten: u.ten, may: may }, '🔔 Thử thông báo GreenLog lúc ' + bayGio_().slice(11, 16) + '. Máy đã reo là thông báo hoạt động.', false, { ma: ma, loai: 'thu', link: 'thongbao' });
  try { ghi_(vh_(), 'ThongBaoLog', { 'Thời điểm': bayGio_(), 'Kênh': 'App', 'Người nhận': u.ten, 'Loại tin': '', 'Nội dung': 'Thông báo thử', 'Kết quả': kq.thanhCong + '/' + may.length + ' máy', 'Mã tin': ma, 'Loại': 'thu', 'Link': 'thongbao' }); } catch (e) { /* */ }
  return { ok: kq.thanhCong > 0, soMay: may.length, thanhCong: kq.thanhCong, loi: kq.loi };
}

/* mã truy cập FCM: khóa dịch vụ (Script Properties FCM_SA) nếu có, không thì quyền của Apps Script */
function fcmToken_() {
  const sa = prop_('FCM_SA', true); if (!sa) return ScriptApp.getOAuthToken();
  const c = CacheService.getScriptCache(); const cu = c.get('FCM_TK'); if (cu) return cu;
  const k = JSON.parse(sa); const now = Math.floor(Date.now() / 1000);
  const b64 = function (o) { return Utilities.base64EncodeWebSafe(JSON.stringify(o)).replace(/=+$/, ''); };
  const dau = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({ iss: k.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const ky = Utilities.base64EncodeWebSafe(Utilities.computeRsaSha256Signature(dau, k.private_key)).replace(/=+$/, '');
  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', { method: 'post', payload: { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: dau + '.' + ky }, muteHttpExceptions: true });
  const j = JSON.parse(res.getContentText()); if (!j.access_token) throw new Error('FCM_SA không hợp lệ: ' + (j.error_description || j.error || res.getResponseCode()));
  c.put('FCM_TK', j.access_token, 3000); return j.access_token;
}
/* gửi tới mọi máy đang nhận của một người. Tin dạng "dữ liệu", máy tự hiện thông báo (service worker) */
function guiDay_(chat, text, khan, them) {
  them = them || {}; const may = chat.may || tbMay_(chat.ten); if (!may.length) return { thanhCong: 0, loi: '' };
  const dong = String(text).split('\n'); const link = them.link != null ? them.link : linkTrongApp_(text);
  const than = dong.filter(function (x) { return !/^https?:\/\//.test(x.trim()); }).join('\n').slice(0, 900);
  let tk; try { tk = fcmToken_(); } catch (e) { console.error(e); return { thanhCong: 0, loi: String(e.message || e) }; }
  const daGui = {}; const ds = may.filter(function (x) { if (daGui[x['Token']]) return false; daGui[x['Token']] = 1; return true; }); // không gửi trùng 1 token
  const reqs = ds.map(function (x) { return { url: 'https://fcm.googleapis.com/v1/projects/' + FCM_DU_AN + '/messages:send', method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: prop_('FCM_SA', true) ? { Authorization: 'Bearer ' + tk } : { Authorization: 'Bearer ' + tk, 'x-goog-user-project': FCM_DU_AN },
    payload: JSON.stringify({ message: { token: x['Token'],
      data: { tieuDe: khan ? '🚨 GreenLog · KHẨN' : 'GreenLog', noiDung: than, link: link || '', khan: khan ? '1' : '', ma: them.ma || '', loai: them.loai || '' },
      webpush: { headers: { Urgency: 'high', TTL: khan ? '3600' : '43200' } } } }) }; });
  let res = []; try { res = UrlFetchApp.fetchAll(reqs); } catch (e) { console.error(e); return { thanhCong: 0, loi: String(e.message || e) }; }
  let ok = 0; let loi = ''; const hong = [];
  res.forEach(function (x, i) { const c = x.getResponseCode(); const t = x.getContentText();
    if (c < 300) ok++;
    else if (c === 404 || (c === 400 && /UNREGISTERED|registration-token-not-registered|INVALID_ARGUMENT/.test(t))) hong.push(ds[i]['Token']);
    else { loi = 'FCM ' + c + (c === 401 || c === 403 ? ' (máy chủ chưa có quyền gửi: thêm FCM_SA hoặc quyền firebase.messaging)' : '') ; console.error('FCM ' + c + ' ' + t.slice(0, 300)); } });
  if (hong.length) try { capNhat_(tbTrang_('ThietBiThongBao'), function (x) { return hong.indexOf(x['Token']) >= 0; }, { 'Trạng thái': 'Đã gỡ', 'Lần cuối': bayGio_() }); } catch (e) { console.error(e); }
  return { thanhCong: ok, loi: loi };
}
/* chạy trong trình soạn thảo: kiểm quyền gửi, gửi thử cho Trưởng bộ phận */
function thuThongBaoApp() { danhBa_().filter(function (x) { return x.nhom === 'Trưởng bộ phận'; }).forEach(function (x) { Logger.log(x.ten + ': ' + JSON.stringify(thuDay_({ ten: x.ten }))); }); }

/* ================= Khach0417.gs ================= */
/* GreenLog 0.4.17
   Mục 196: tài khoản khách (1) Khách xem số liệu thật: link có hạn, thu hồi được, chỉ xem, ẩn bảng công, tiền, số điện thoại, ghi chú riêng; ghi nhật ký xem
                            (2) Khách tham quan: link cố định ?thamquan=1, chạy dữ liệu mẫu trên máy khách (không qua máy chủ)
   Mục 189: sự kiện từ ảnh, file (PDF, Excel, Word) và từ email chuyển tiếp (Gmail của tài khoản chạy Apps Script, địa chỉ có đuôi +sukien) */

/* ---------------- 196 khách xem ---------------- */
const KHACH_AN_PH = ['diemdanh', 'congnhan', 'ai'];
const KHACH_AN_BANG = ['DiemDanh', 'DuyetCong', 'PhieuSuaCong', 'TangCa', 'GhiChu', 'MamHoc', 'NguoiDung', 'KhachXem', 'KhachXemLog', 'ChuKy', 'DuAnNTThanhToan', 'CaiDat'];
const KHACH_AN_COT = /SĐT|Điện thoại|Gmail|Email|Đơn giá|Thành tiền|Giá trị|Số tiền|Lương|Chữ ký|Ký KS|Ký NT/i;
function khachVao_(req) {
  const ma = String(req.ma || '').trim(); if (!ma) throw new Error('Thiếu mã khách');
  const r = khachHopLe_(ma); if (!r) throw new Error('Link khách đã hết hạn hoặc đã bị thu hồi');
  const token = 'K' + Utilities.getUuid().replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('S_' + token, JSON.stringify({ khach: ma, het: Math.min(Date.now() + 864e5, new Date(r['Hết hạn'] + 'T23:59:59+07:00').getTime()) }));
  ghiLo_(vh_(), 'KhachXemLog', [{ 'Mã khách': ma, 'Tên': r['Tên'], 'Giờ': bayGio_(), 'Việc': 'Mở link' }]);
  return { token: token };
}
function khachHopLe_(ma) {
  const r = bang_(vh_(), 'KhachXem').filter(function (x) { return String(x['Mã']) === ma; })[0];
  if (!r || String(r['Thu hồi']) === 'Có' || String(r['Hết hạn']) < ngay_()) return null; return r;
}
function nguoiKhach_(ma) {
  const r = khachHopLe_(ma); if (!r) return null; const q = {};
  PHAN_HE.forEach(function (p) { q[p[0]] = KHACH_AN_PH.indexOf(p[0]) >= 0 ? 0 : 1; });
  return { ten: 'Khách: ' + r['Tên'], gmail: '', nhom: 'Khách', vaiTro: 'Khách xem', doi: '', quyen: q, khach: true, maKhach: ma };
}
/* gọi từ doPost: khách chỉ được đọc, dữ liệu nhạy cảm bị bỏ */
function khachLoc_(u, action, data) {
  if (!u || !u.khach) return data;
  if (['khoiDong', 'docNhieu', 'thoiTiet'].indexOf(action) < 0) throw new Error('Tài khoản khách chỉ được xem');
  if (action === 'docNhieu') {
    Object.keys(data).forEach(function (b) { if (KHACH_AN_BANG.indexOf(b) >= 0) { data[b] = []; return; }
      data[b] = (data[b] || []).map(function (row) { const o = {}; Object.keys(row).forEach(function (k) { if (!KHACH_AN_COT.test(k)) o[k] = row[k]; }); return o; }); });
  }
  if (action === 'khoiDong') { try { ghiLo_(vh_(), 'KhachXemLog', [{ 'Mã khách': u.maKhach, 'Tên': u.ten, 'Giờ': bayGio_(), 'Việc': 'Xem app' }]); } catch (e) { /* bỏ qua */ }
    if (data && data.congnhan) data.congnhan = data.congnhan.map(function (x) { const o = {}; Object.keys(x).forEach(function (k) { if (!/sdt|dienThoai|gmail/i.test(k)) o[k] = x[k]; }); return o; }); }
  return data;
}

/* ---------------- 189 sự kiện từ ảnh, file, email ---------------- */
const SK_PROMPT = 'Bạn đọc tài liệu đặt tiệc, sự kiện của resort Mövenpick Resort Waverly Phu Quoc (BEO, email của Sales, F&B, Marketing). '
  + 'Tìm TẤT CẢ sự kiện trong tài liệu. Trả về JSON mảng, mỗi phần tử: {"ten":"","loai":"Tiệc cưới|Team building|BBQ|Romantic|Hội nghị|Khác","batDau":"YYYY-MM-DD HH:mm","ketThuc":"YYYY-MM-DD HH:mm",'
  + '"diaDiem":"","soKhach":0,"yeuCau":"yêu cầu về cây, hoa, trang trí, dọn dẹp, cắt cỏ, che chắn… ghi ngắn","nguonTin":"người, bộ phận gửi","tinCay":{"ten":0-1,"batDau":0-1,"diaDiem":0-1,"soKhach":0-1}}. '
  + 'Năm hiện tại ' + new Date().getFullYear() + '. Không có thông tin thì để chuỗi rỗng và tinCay thấp. Không bịa. Chỉ trả JSON.';
function skGemini_(parts) {
  const key = prop_('GEMINI_KEY', true); if (!key) throw new Error('Chưa có mã Gemini. Trưởng bộ phận điền GEMINI_KEY trong caiDat().');
  const model = prop_('GEMINI_MODEL', true) || 'gemini-2.5-flash';
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + key, { method: 'post', contentType: 'application/json',
    payload: JSON.stringify({ contents: [{ parts: [{ text: SK_PROMPT }].concat(parts) }], generationConfig: { responseMimeType: 'application/json', temperature: 0.1 } }), muteHttpExceptions: true });
  if (res.getResponseCode() === 429) throw new Error('Gemini hết lượt hôm nay (429)');
  if (res.getResponseCode() >= 400) throw new Error('Gemini lỗi ' + res.getResponseCode());
  const tx = ((((JSON.parse(res.getContentText()).candidates || [])[0] || {}).content || {}).parts || []).map(function (x) { return x.text || ''; }).join('');
  let ds = []; try { ds = JSON.parse(tx.replace(/^```json|```$/g, '').trim()); } catch (e) { ds = []; } return Array.isArray(ds) ? ds : [ds];
}
/* r.tep: [{ten, mime, data(base64)}] (ảnh, PDF) · r.chu: chữ đã rút từ Excel, Word, email */
function aiSuKien_(u, r) {
  can_(u, 'sukien', 2);
  const parts = []; if (r.chu) parts.push({ text: String(r.chu).slice(0, 30000) });
  (r.tep || []).slice(0, 4).forEach(function (t) { if (/^(image\/|application\/pdf)/.test(t.mime)) parts.push({ inline_data: { mime_type: t.mime, data: t.data } }); });
  if (!parts.length) throw new Error('Không có nội dung để đọc');
  return { suKien: skGemini_(parts) };
}
function chuTuZip_(blob, re) { try { return Utilities.unzip(blob.setContentType('application/zip')).filter(function (f) { return re.test(f.getName()); }).map(function (f) { return f.getDataAsString().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); }).join('\n'); } catch (e) { return ''; } }
/* 30/11: GreenLog KHÔNG đọc Gmail của Trưởng bộ phận. GreenLog có hộp thư riêng (một Gmail riêng do anh tạo); một đoạn mã nhỏ chạy
   trong chính hộp thư đó (tệp HopThu_GreenLog.gs) gửi từng email về đây kèm mã khóa. Máy chủ chỉ nhận những gì hộp thư gửi tới. */
function nhanEmailSuKien_(req) {
  const p = PropertiesService.getScriptProperties();
  if (!req.khoa || req.khoa !== p.getProperty('EMAIL_KHOA')) throw new Error('Sai mã khóa hộp thư');
  const vh = vh_(); const fol = DriveApp.getFolderById(prop_('FOLDER_ANH')); let n = 0;
  [].concat(req.thu || []).slice(0, 20).forEach(function (m) {
    const parts = [{ text: 'Email từ: ' + m.tu + '\nTiêu đề: ' + m.tieuDe + '\nNgày: ' + m.ngay + '\n\n' + String(m.noiDung || '').slice(0, 20000) }]; const tep = [];
    [].concat(m.tep || []).slice(0, 8).forEach(function (a) { const mime = a.mime || 'application/octet-stream'; const ten = a.ten || 'tep';
      const blob = Utilities.newBlob(Utilities.base64Decode(a.b64), mime, ten);
      const f = fol.createFile(blob).setName('SK_' + ten); f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); tep.push(f.getUrl());
      if (/^(image\/|application\/pdf)/.test(mime)) parts.push({ inline_data: { mime_type: mime, data: a.b64 } });
      else if (/wordprocessingml|\.docx$/i.test(mime + ten)) parts.push({ text: 'File ' + ten + ':\n' + chuTuZip_(blob, /word\/document\.xml$/).slice(0, 20000) });
      else if (/spreadsheetml|\.xlsx$/i.test(mime + ten)) parts.push({ text: 'File ' + ten + ':\n' + chuTuZip_(blob, /sharedStrings\.xml$|sheet\d+\.xml$/).slice(0, 20000) }); });
    let ds = []; try { ds = prop_('GEMINI_KEY', true) ? skGemini_(parts) : []; } catch (e) { console.error(e); }
    ghiLo_(vh, 'SuKienCho', [{ 'Mã': 'SKC' + Date.now().toString(36).toUpperCase() + n, 'Người gửi': m.tu, 'Tiêu đề': m.tieuDe, 'Ngày nhận': m.ngay,
      'Sự kiện (JSON)': JSON.stringify(ds), 'File': tep.join(' | '), 'Trạng thái': 'Chờ duyệt', 'Người duyệt': '', 'Giờ duyệt': '' }]); n++;
  });
  return { n: n };
}
/* Chạy 1 lần (khoiTaoTatCa đã gọi): tạo mã khóa cho hộp thư GreenLog, ghi địa chỉ hộp thư vào Cài đặt */
function caiHopThuSuKien() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('EMAIL_KHOA')) p.setProperty('EMAIL_KHOA', Utilities.getUuid().replace(/-/g, ''));
  const hop = p.getProperty('EMAIL_HOP_THU') || '';
  if (hop) ghiLo_(vh_(), 'CaiDat', [{ 'Khóa': 'Email nhận sự kiện', 'Giá trị': hop }]);
  Logger.log('MÃ KHÓA HỘP THƯ (dán vào tệp HopThu_GreenLog.gs): ' + p.getProperty('EMAIL_KHOA') + (hop ? ' · hộp thư: ' + hop : ' · chưa điền EMAIL_HOP_THU trong caiDat'));
}


/* ===== 30/11 · Ghi chú là của riêng từng người: máy chủ chỉ trả ghi chú của chính người gọi, không ai sửa, xóa được ghi chú của người khác (kể cả Trưởng bộ phận) ===== */
const BANG_RIENG = { GhiChu: { cot: 'Người ghi', khoa: 'Mã GC' } };
function riengLoc_(u, action, data) {
  if (action !== 'docNhieu' || !data || !u) return data;
  Object.keys(BANG_RIENG).forEach(function (b) { if (data[b]) data[b] = data[b].filter(function (r) { return String(r[BANG_RIENG[b].cot] || '') === u.ten; }); });
  return data;
}
function riengKiem_(u, req) {
  const cf = req && BANG_RIENG[req.bang]; if (!cf || !u) return;
  if (u.khach) throw new Error('Tài khoản khách không xem được ghi chú');
  if (req.action === 'ghi' && req.dong) { req.dong[cf.cot] = u.ten; return; }
  const cu = function () { return bang_(vh_(), req.bang); };
  const cuaNguoiKhac = function (r) { return String(r[cf.cot] || '') && String(r[cf.cot]) !== u.ten; };
  if (req.action === 'ghiNhieu') {
    const ds = [].concat(req.dong || []); ds.forEach(function (d) { d[cf.cot] = u.ten; });
    const ma = ds.map(function (d) { return String(d[cf.khoa] || ''); }).filter(String);
    if (ma.length && cu().some(function (r) { return ma.indexOf(String(r[cf.khoa])) >= 0 && cuaNguoiKhac(r); })) throw new Error('Đây là ghi chú của người khác');
    return;
  }
  if (req.action === 'sua' || req.action === 'xoa') {
    if (req.doi && cf.cot in req.doi) req.doi[cf.cot] = u.ten;
    if (cu().some(function (r) { return khop_(r, req.khoa) && cuaNguoiKhac(r); })) throw new Error('Đây là ghi chú của người khác');
  }
}


/* ===== 30/11 · Thử nghiệm từ 30/11, dữ liệu thật từ 20/12/2026: Trưởng bộ phận bấm "Chốt thử nghiệm" một lần =====
   Sao lưu cả file vận hành sang 04_SaoLuu, xóa số liệu phát sinh của các bảng được chọn, giữ danh mục. */
const NGAY_THAT_MAC_DINH = '2026-12-20';
const GIU_KHI_CHOT = ['CayDacBiet', 'KhoVatTu', 'DungCu', 'KhuPhuTrach', 'ThuVienSOP', 'SOPDoc', 'CongThucPha', 'PhanQuyen', 'UyQuyen', 'ViecLapLai',
  'GhiChu', 'MamHoc', 'KhachXem', 'AnhDaiDien', 'DeXuatThuoc', 'DeXuatCay', 'GopY', 'KyDinhKy', 'KhoThuoc', 'CaiDat', 'NguoiDung'];
const KHONG_BAO_GIO_XOA = ['CaiDat', 'NguoiDung', 'PhanQuyen', 'UyQuyen', 'KhachXem', 'GhiChu'];
function thuNghiemTT_() { const p = PropertiesService.getScriptProperties();
  return { ngayThat: p.getProperty('NGAY_THAT') || NGAY_THAT_MAC_DINH, chot: p.getProperty('THU_NGHIEM_CHOT') || '', saoLuu: p.getProperty('THU_NGHIEM_SAO_LUU') || '' }; }
function laTBP_(u) { return u && !u.khach && u.nhom === 'Trưởng bộ phận'; }
function chotThuNghiem_(u, r) {
  if (!laTBP_(u)) throw new Error('Chỉ Trưởng bộ phận được chốt thử nghiệm');
  if (KHO_) return chotThuNghiemSB_(u, r);
  if (r.chiXem) { return { bang: vh_().getSheets().map(function (sh) { return { ten: sh.getName(), dong: Math.max(0, sh.getLastRow() - 1), giu: GIU_KHI_CHOT.indexOf(sh.getName()) >= 0, khoa: KHONG_BAO_GIO_XOA.indexOf(sh.getName()) >= 0 }; }), tt: thuNghiemTT_() }; }
  if (String(r.xacNhan || '').trim().toUpperCase() !== 'CHỐT') throw new Error('Gõ đúng chữ CHỐT để xác nhận');
  return voiKhoa_(function () {
    const vh = vh_(); const tz = Session.getScriptTimeZone();
    const ten = vh.getName() + ' – Thử nghiệm đến ' + Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm');
    const ban = DriveApp.getFileById(vh.getId()).makeCopy(ten, DriveApp.getFolderById(CFG.FOLDER_SAOLUU));
    let soDong = 0; const da = [];
    [].concat(r.xoa || []).forEach(function (tenBang) {
      if (KHONG_BAO_GIO_XOA.indexOf(tenBang) >= 0) return; const sh = vh.getSheetByName(tenBang); if (!sh) return;
      const n = sh.getLastRow() - 1; if (n <= 0) return;
      sh.deleteRows(2, n); quenBang_(vh, tenBang); soDong += n; da.push(tenBang);
    });
    const p = PropertiesService.getScriptProperties();
    p.setProperty('THU_NGHIEM_CHOT', bayGio_()); p.setProperty('THU_NGHIEM_SAO_LUU', ban.getUrl());
    ghi_(vh, 'NhatKyThayDoi', { 'Thời điểm': bayGio_(), 'Người': u.ten, 'Trang': '(nhiều trang)', 'Mã bản ghi': 'CHOT_THU_NGHIEM', 'Trường': da.join(', '), 'Giá trị cũ': soDong + ' dòng', 'Giá trị mới': '0', 'Lý do': 'Chốt thử nghiệm · sao lưu: ' + ban.getUrl() });
    return { saoLuu: ban.getUrl(), soDong: soDong, bang: da, tt: thuNghiemTT_() };
  });
}
/* tồn kho đầu kỳ sau khi chốt: mỗi vật tư một dòng Kiểm kê với số đếm thực tế */
function dauKyKho_(u, r) {
  if (!laTBP_(u)) throw new Error('Chỉ Trưởng bộ phận nhập tồn đầu kỳ');
  const ds = [].concat(r.ds || []).filter(function (x) { return x && x.ma && +x.sl >= 0; }); if (!ds.length) return { n: 0 };
  const gio = bayGio_();
  ghiLo_(vh_(), 'KhoGiaoDich', ds.map(function (x, i) { return { 'Mã GD': 'GD-DK-' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyMMddHHmm') + '-' + i, 'Ngày': ngay_(), 'Giờ': gio,
    'Mã VT': x.ma, 'Tên VT': x.ten || '', 'Loại': 'Kiểm kê', 'Số lượng': +x.sl, 'Việc': 'Tồn đầu kỳ', 'Người': u.ten, 'Ghi chú': 'Tồn đầu kỳ dữ liệu thật' }; }));
  return { n: ds.length };
}

/* ===== Chạy MỘT LẦN khi cài lần đầu: tạo file dữ liệu vận hành, đủ các trang, lưu mã, cài lịch nhắc và hộp thư sự kiện ===== */
function khoiTaoTatCa() {
  khoiTao(); dongBoDanhMuc(); caiDat(); caiTrigger(); caiHopThuSuKien();
  dienGmailThieu_({ 'Phan Văn Thìn': 'phanvanthin2021@gmail.com' });
  const thieu = bang_(nen_(), 'NguoiDung').filter(function (r) { return r['Họ tên'] && !String(r['Gmail'] || '').trim(); }).map(function (r) { return r['Họ tên']; });
  if (thieu.length) Logger.log('⚠ CHƯA CÓ GMAIL (chưa đăng nhập được): ' + thieu.join(', ') + ' → điền vào trang NguoiDung của GreenLog_DuLieuNen.');
  if (!PropertiesService.getScriptProperties().getProperty('CLIENT_ID')) Logger.log('⚠ CHƯA CÓ CLIENT_ID → điền trong hàm caiDat rồi chạy caiDat.');
  Logger.log('XONG. Bước tiếp: Triển khai → Tùy chọn triển khai mới → Ứng dụng web.');
}

/* ===== 30/11 · Đồng bộ danh mục: đưa danh mục đã duyệt trong app (vị trí, đầu việc, lỗi, công nhân, cây, cây chăm sóc đặc biệt, phân khu, SOP)
   lên Google Sheet cho khớp. Sao lưu các file trước khi ghi. Chế độ "gop": sửa dòng trùng mã, thêm dòng mới, KHÔNG xóa dòng anh tự thêm;
   chế độ "thay": thay cả bảng (chỉ dùng cho bảng đơn giản). Chạy lại bao nhiêu lần cũng được. ===== */
const DONG_BO_URL = 'https://leevul.github.io/GreenLog/data/danhmuc-chuan.json';
function dongBoDanhMuc() {
  const r = UrlFetchApp.fetch(DONG_BO_URL + '?t=' + Date.now(), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('Không tải được danh mục chuẩn: ' + r.getResponseCode());
  const goi = JSON.parse(r.getContentText()); const log = [];
  const file = { nen: CFG.DULIEU_NEN, cay: CFG.DANHMUC_CAY, congnhan: CFG.CONG_NHAN, vh: PropertiesService.getScriptProperties().getProperty('VANHANH_ID') };
  const saoLuu = DriveApp.getFolderById(CFG.FOLDER_SAOLUU); const tg = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  const daSao = {};
  goi.bang.forEach(function (b) {
    const id = file[b.file]; if (!id) { log.push('Bỏ qua ' + b.sheet + ' (chưa có file ' + b.file + ')'); return; }
    if (b.file === 'vh' && KHO_) { log.push('Bỏ qua ' + b.sheet + ' (dữ liệu vận hành đã ở Supabase)'); return; }
    if (!daSao[id]) { const f = DriveApp.getFileById(id); f.makeCopy(f.getName() + ' – trước đồng bộ ' + tg, saoLuu); daSao[id] = 1; }
    const ss = SpreadsheetApp.openById(id); let sh = ss.getSheetByName(b.sheet); const hdr = b.hdr || 1;
    if (!sh) { sh = ss.insertSheet(b.sheet); sh.getRange(hdr, 1, 1, b.cot.length).setValues([b.cot]).setFontWeight('bold'); }
    let h = sh.getRange(hdr, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(String);
    if (!h.filter(String).length) { sh.getRange(hdr, 1, 1, b.cot.length).setValues([b.cot]).setFontWeight('bold'); h = b.cot.slice(); }
    if (b.cot.length === 1 && b.cheDo === 'thay') b.dong = b.dong.map(function (x) { const o = {}; o[h[0]] = x[b.cot[0]]; return o; }); // danh sách 1 cột: ghi vào cột đầu
    else b.cot.forEach(function (c) { if (h.indexOf(c) < 0) { h.push(c); sh.getRange(hdr, h.length).setValue(c).setFontWeight('bold'); } });
    const dau = hdr + 1; const cu = sh.getLastRow() >= dau ? sh.getRange(dau, 1, sh.getLastRow() - hdr, h.length).getValues() : [];
    const thanh = function (o, goc) { return h.map(function (c, i) { return (c in o) ? (o[c] == null ? '' : o[c]) : (goc ? goc[i] : ''); }); };
    if (b.cheDo === 'thay') {
      if (cu.length) sh.getRange(dau, 1, cu.length, h.length).clearContent();
      if (b.dong.length) sh.getRange(dau, 1, b.dong.length, h.length).setValues(b.dong.map(function (o) { return thanh(o); }));
      log.push(b.sheet + ' (' + b.file + '): thay ' + b.dong.length + ' dòng');
    } else {
      const k = h.indexOf(b.khoa); const viTri = {}; cu.forEach(function (row, i) { if (String(row[k]).trim()) viTri[String(row[k]).trim()] = i; });
      let sua = 0, them = 0; const moi = [];
      b.dong.forEach(function (o) { const ma = String(o[b.khoa] || '').trim(); if (!ma) return;
        if (ma in viTri) { const i = viTri[ma]; const m = thanh(o, cu[i]); if (m.join('\u0001') !== cu[i].map(String).join('\u0001')) { cu[i] = m; sua++; } }
        else { moi.push(thanh(o)); them++; } });
      if (cu.length && sua) sh.getRange(dau, 1, cu.length, h.length).setValues(cu);
      if (moi.length) sh.getRange(dau + cu.length, 1, moi.length, h.length).setValues(moi);
      log.push(b.sheet + ' (' + b.file + '): sửa ' + sua + ', thêm ' + them);
    }
    if (typeof quenBang_ === 'function') quenBang_(ss, b.sheet);
  });
  Logger.log('ĐỒNG BỘ DANH MỤC XONG (bản ' + goi.phienBan + ', ' + goi.tao + ')\n' + log.join('\n') + '\nBản sao lưu trước đồng bộ nằm trong thư mục 04_SaoLuu.');
  return log;
}

/* 30/11: điền Gmail còn trống trong NguoiDung (chỉ điền ô đang trống, không đổi Gmail đã có) */
function dienGmailThieu_(map) { const sh = nen_().getSheetByName('NguoiDung'); const v = sh.getDataRange().getValues(); const h = v[0].map(String); const cT = h.indexOf('Họ tên'), cG = h.indexOf('Gmail'); if (cT < 0 || cG < 0) return;
  for (let i = 1; i < v.length; i++) { const t = String(v[i][cT]).trim(); if (map[t] && !String(v[i][cG]).trim()) sh.getRange(i + 1, cG + 1).setValue(map[t]); } }

/* 30/11: chọn mẫu Gemini còn dùng được cho mã hiện tại (Google đổi tên mẫu theo thời gian). Chạy sau khi dán GEMINI_KEY; caiDat cũng tự gọi. */
function chonModelGemini() {
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_KEY'); if (!key) { Logger.log('Chưa có GEMINI_KEY'); return ''; }
  const r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=' + key, { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) { Logger.log('Không đọc được danh sách mẫu Gemini: ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 300)); return ''; }
  const ds = (JSON.parse(r.getContentText()).models || []).filter(function (m) { return (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0; }).map(function (m) { return m.name.replace(/^models\//, ''); });
  const diem = function (n) { let d = 0; if (/flash/.test(n)) d += 100; if (/lite/.test(n)) d -= 30; if (/preview|exp/.test(n)) d -= 20; if (/image|tts|audio|live|embedding|thinking|vision/.test(n)) d -= 200; const v = n.match(/gemini-(\d+(?:\.\d+)?)/); if (v) d += parseFloat(v[1]) * 10; if (/latest/.test(n)) d += 1; return d; };
  ds.sort(function (a, b) { return diem(b) - diem(a); });
  /* thử nhanh từng mẫu (câu ngắn), lấy mẫu đầu tiên trả lời đúng trong 12 giây */
  let chon = ''; const thu = [];
  ds.filter(function (n) { return diem(n) > 0; }).slice(0, 6).some(function (n) { const t0 = Date.now();
    const rs = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + n + ':generateContent?key=' + key, { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      payload: JSON.stringify({ contents: [{ parts: [{ text: 'Trả lời đúng một chữ: OK' }] }] }) });
    const ms = Date.now() - t0; thu.push(n + ' ' + rs.getResponseCode() + ' ' + ms + 'ms');
    if (rs.getResponseCode() === 200 && ms < 12000) { chon = n; return true; } return false; }); if (chon) PropertiesService.getScriptProperties().setProperty('GEMINI_MODEL', chon);
  Logger.log('Mẫu Gemini dùng: ' + (chon || '(chưa chọn được)') + ' · đã thử: ' + thu.join(' | '));
  return chon;
}

/* 30/11: kiểm tra bot Zalo (không in token) */
function chanDoanZalo() {
  const z = PropertiesService.getScriptProperties().getProperty('ZALO_BOT_TOKEN'); if (!z) { Logger.log('Chưa có ZALO_BOT_TOKEN'); return; }
  const g = function (p, post) { const r = UrlFetchApp.fetch('https://bot-api.zaloplatforms.com/bot' + z + '/' + p, post ? { method: 'post', contentType: 'application/json', payload: JSON.stringify({ timeout: 5 }), muteHttpExceptions: true } : { muteHttpExceptions: true }); return r.getResponseCode() + ' ' + r.getContentText().slice(0, 400); };
  Logger.log('getMe: ' + g('getMe', false));
  Logger.log('getUpdates POST: ' + g('getUpdates', true));
}

/* 01/12: kiểm tra bot Telegram (không in mã bot) */
function chanDoanTelegram() {
  const t = prop_('TELEGRAM_BOT_TOKEN', true); if (!t) { Logger.log('Chưa có TELEGRAM_BOT_TOKEN trong Thuộc tính tập lệnh'); return; }
  const g = function (m) { const r = UrlFetchApp.fetch('https://api.telegram.org/bot' + t + '/' + m, { muteHttpExceptions: true }); return r.getResponseCode() + ' ' + r.getContentText().slice(0, 600); };
  Logger.log('getMe: ' + g('getMe'));
  Logger.log('getWebhookInfo: ' + g('getWebhookInfo'));
  Logger.log('getUpdates: ' + g('getUpdates'));
}



/* ================= GIAI ĐOẠN 2 · SUPABASE (07/12) =================
   - Dữ liệu nghiệp vụ được chép sang Supabase (dự án greenlog, Singapore). Bản chính thức VẪN chạy trên Google Sheets.
   - Bản thử /sb/ gửi kèm kho:'sb' → mọi đọc/ghi của máy chủ đi vào Supabase thay cho Sheet vận hành (danh mục DuLieuNen vẫn đọc từ Sheet),
     không gửi thông báo, không đụng dữ liệu thật. Ảnh vẫn lưu Google Drive như cũ.
   - Khóa máy chủ (SB_KHOA) chỉ nằm trong Script Properties; Supabase chỉ giữ mã băm SHA-256. Khóa công khai (publishable) không phải bí mật. */
const SB_URL = 'https://dnbnxawaoivzqmzscmuu.supabase.co';
const SB_PUB = 'sb_publishable_zTia01m48Z_PjQQu55TXKg_SUGJkC4R'; // khóa công khai (publishable), không phải bí mật
/* SB_CHINH_THUC = '1': GreenLog đã chuyển chính thức sang Supabase → mọi yêu cầu và mọi trigger đọc ghi Supabase, có gửi thông báo. */
function sbChinhThuc_() { try { return PropertiesService.getScriptProperties().getProperty('SB_CHINH_THUC') === '1'; } catch (e) { return false; } }
let KHO_ = sbChinhThuc_() ? 'sb' : '';
function sbCo_() { return !!PropertiesService.getScriptProperties().getProperty('SB_KHOA'); }
function sbGoi_(ham, body, lan) {
  const res = UrlFetchApp.fetch(SB_URL + '/rest/v1/rpc/' + ham, { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { apikey: SB_PUB }, payload: JSON.stringify(body) });
  const c = res.getResponseCode(); const t = res.getContentText();
  if ((c === 503 || c === 502 || c === 504 || c === 429) && (lan || 0) < 3) { Utilities.sleep(1500 * ((lan || 0) + 1)); return sbGoi_(ham, body, (lan || 0) + 1); }
  if (c >= 300) { let m = t; try { m = JSON.parse(t).message || t; } catch (e) { /* giữ nguyên */ } throw new Error(m === 'HET_PHIEN' ? 'HET_PHIEN' : 'Supabase: ' + String(m).slice(0, 300)); }
  return t ? JSON.parse(t) : null;
}
function sbM_(ham, body) { return sbGoi_(ham, Object.assign({ p_khoa: PropertiesService.getScriptProperties().getProperty('SB_KHOA') }, body)); }
function sha256Hex_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function md5Hex_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, s, Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
/* Chạy 1 lần trong trình soạn: tạo khóa máy chủ. Nhật ký CHỈ in mã băm (không bí mật) để dán vào Supabase. */
function taoKhoaSupabase() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SB_KHOA')) p.setProperty('SB_KHOA', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  Logger.log('SB_BAM=' + sha256Hex_(p.getProperty('SB_KHOA')));
}
/* mã băm chuẩn để đối chiếu Sheet ↔ Supabase (giống gl_may_doi_chieu) */
function bamChuan_(rows) { return md5Hex_(rows.map(function (o) { return Object.keys(o).sort().map(function (k) { return k + '\u0001' + o[k]; }).join('\u0002'); }).join('\u0003')); }
function laVH_(ss) { try { return ss.getId() === prop_('VANHANH_ID'); } catch (e) { return false; } }
/* ---- lớp lưu trữ của bản thử: thay cho Sheet vận hành ---- */
const SB_NHO = {}; const SB_KHOA_DONG = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
function sbBang_(ten) {
  if (SB_NHO[ten]) return SB_NHO[ten].slice();
  let ds = []; let tu = 0;
  for (let i = 0; i < 50; i++) { const lo = sbM_('gl_may_doc', { p_bang: ten, p_tu: tu, p_so: 5000 }) || []; ds = ds.concat(lo); if (lo.length < 5000) break; tu = lo[lo.length - 1][2]; }
  const out = ds.map(function (x) { const o = x[1]; if (SB_KHOA_DONG) SB_KHOA_DONG.set(o, x[0]); return o; });
  SB_NHO[ten] = out; return out.slice();
}
function sbThem_(ten, ds) {
  const rows = ds.map(function (o) { const r = {}; Object.keys(o).forEach(function (k) { if (k && k.charAt(0) !== '_') { const v = o[k]; r[k] = v === undefined || v === null ? '' : String(Array.isArray(v) ? v.join(' | ') : v); } }); return r; });
  sbM_('gl_may_them', { p_bang: ten, p_dong: rows, p_nguoi: 'may-chu' }); delete SB_NHO[ten];
}
function sbCapNhat_(ten, dk, doi) {
  const d = {}; Object.keys(doi).forEach(function (k) { if (k) d[k] = String(doi[k]); });
  const sua = sbBang_(ten).filter(function (o) { return dk(o); }).map(function (o) { return { k: SB_KHOA_DONG.get(o), doi: d }; });
  if (sua.length) sbM_('gl_may_sua', { p_bang: ten, p_sua: sua, p_nguoi: 'may-chu' }); delete SB_NHO[ten]; return sua.length;
}
function sbXoa_(ten, dk, toiDa) {
  const ds = sbBang_(ten).reverse().filter(function (o) { return dk(o); }); const chon = toiDa ? ds.slice(0, toiDa) : ds;
  if (chon.length) sbM_('gl_may_xoa', { p_bang: ten, p_ds: chon.map(function (o) { return SB_KHOA_DONG.get(o); }), p_nguoi: 'may-chu' }); delete SB_NHO[ten]; return chon.length;
}
/* bản thử: đăng ký phiên đăng nhập hiện tại sang Supabase để app đọc thẳng (mã phiên chỉ gửi dạng băm) */
function sbPhien_(u, req) {
  if (!sbCo_()) throw new Error('Supabase chưa được cài khóa máy chủ');
  const het = new Date(Date.now() + 4 * 3600e3).toISOString();
  sbM_('gl_may_tao_phien', { p_bam: sha256Hex_(req.token), p_user: { gmail: u.gmail, ten: u.ten, nhom: u.nhom, vaiTro: u.vaiTro, doi: u.doi, quyen: u.quyen, khach: !!u.khach }, p_het: het });
  return { het: het, chinhThuc: sbChinhThuc_() };
}
/* ---- chuyển dữ liệu Sheet → Supabase: chạy lại an toàn, tự nối tiếp nếu quá 5 phút ---- */
function chuyenSupabase(moc, khongHen) {
  const p = PropertiesService.getScriptProperties(); const bd = Date.now();
  if (sbChinhThuc_() && !moc) { Logger.log('Đã chuyển chính thức: không đồng bộ từ Sheet nữa'); return; }
  let cur = JSON.parse(p.getProperty('SB_CHUYEN') || 'null');
  const nguon = [['vh', prop_('VANHANH_ID')], ['nen', CFG.DULIEU_NEN]];
  if (!cur) cur = { lan: 'L' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd-HHmmss'), i: 0, j: 0, bao: [] };
  for (; cur.i < nguon.length; cur.i++, cur.j = 0) {
    const ss = SpreadsheetApp.openById(nguon[cur.i][1]); const sheets = ss.getSheets();
    for (; cur.j < sheets.length; cur.j++) {
      if (Date.now() - bd > 270000) { if (khongHen) throw new Error('Đồng bộ quá lâu, dừng để an toàn'); p.setProperty('SB_CHUYEN', JSON.stringify(cur)); hen_('chuyenSupabase', 60000); Logger.log('Tạm dừng, tự chạy tiếp sau 1 phút. ' + cur.bao.length + ' trang xong'); return; }
      const sh = sheets[cur.j]; const ten = (nguon[cur.i][0] === 'nen' ? 'nen_' : '') + sh.getName().replace(/[^A-Za-z0-9_]/g, '_');
      if (!/^[A-Za-z]/.test(ten) || sh.getLastRow() < 1) { cur.bao.push([ten, 0, 'bỏ qua']); continue; }
      const v = sh.getDataRange().getDisplayValues(); const laNen = nguon[cur.i][0] === 'nen'; const h = v[0]; const dong = [];
      for (let r = laNen ? 0 : 1; r < v.length; r++) {
        if (v[r].join('') === '') continue;
        const o = {};
        if (laNen) v[r].forEach(function (x, c) { if (x !== '') o['c' + ('00' + (c + 1)).slice(-3)] = x; });
        else h.forEach(function (k, c) { if (k) o[k] = v[r][c]; });
        dong.push([r + 1, o]);
      }
      const bam = bamChuan_(dong.map(function (x) { return x[1]; }));
      for (let k = 0; k < dong.length || k === 0; k += 400) {
        const lo = dong.slice(k, k + 400); const cuoi = k + 400 >= dong.length;
        sbM_('gl_may_dong_bo', { p_bang: ten, p_lan: cur.lan, p_dong: lo, p_cuoi: cuoi, p_bam: cuoi ? bam : null, p_moc: moc || null });
        if (!dong.length) break;
      }
      cur.bao.push([ten, dong.length, bam]);
    }
  }
  p.deleteProperty('SB_CHUYEN');
  p.setProperty('SB_CHUYEN_XONG', JSON.stringify({ lan: cur.lan, luc: bayGio_(), bao: cur.bao }));
  Logger.log('XONG ' + cur.lan + ': ' + cur.bao.length + ' trang, ' + cur.bao.reduce(function (t, x) { return t + x[1]; }, 0) + ' dòng');
}
function hen_(ham, ms) { ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === ham) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger(ham).timeBased().after(ms).create(); }
/* đối chiếu: số dòng + mã băm từng trang ở Sheet và Supabase; ghi kết quả ra nhật ký */
function doiChieuSupabase() {
  const x = JSON.parse(PropertiesService.getScriptProperties().getProperty('SB_CHUYEN_XONG') || 'null'); if (!x) throw new Error('Chưa chuyển xong');
  const sb = sbM_('gl_may_doi_chieu', {}); const lech = [];
  x.bao.forEach(function (b) { if (b[2] === 'bỏ qua') return; const s = sb[b[0]] || { sheet: 0, bam: '' };
    if (s.sheet !== b[1] || (b[1] && s.bam !== b[2])) lech.push(b[0] + ': Sheet ' + b[1] + ' dòng, Supabase ' + s.sheet + (s.bam !== b[2] ? ' · nội dung khác' : '')); });
  const tong = x.bao.reduce(function (t, b) { return t + (b[1] || 0); }, 0);
  const kq = { lan: x.lan, trang: x.bao.length, dong: tong, lech: lech };
  PropertiesService.getScriptProperties().setProperty('SB_DOI_CHIEU', JSON.stringify(kq)); Logger.log(JSON.stringify(kq)); return kq;
}
/* sao lưu Supabase → Google Drive (thư mục 04_SaoLuu), giữ 28 bản (7 ngày × 4 lần) */
function saoLuuSupabase() {
  const sb = sbM_('gl_may_doi_chieu', {}); const out = { luc: bayGio_(), bang: {} }; let n = 0;
  Object.keys(sb).forEach(function (t) { let ds = []; let tu = 0;
    for (let i = 0; i < 50; i++) { const lo = sbM_('gl_may_doc', { p_bang: t, p_tu: tu, p_so: 5000 }) || []; ds = ds.concat(lo); if (lo.length < 5000) break; tu = lo[lo.length - 1][2]; }
    out.bang[t] = ds; n += ds.length; });
  const fol = DriveApp.getFolderById(CFG.FOLDER_SAOLUU);
  const blob = Utilities.gzip(Utilities.newBlob(JSON.stringify(out), 'application/json', 'x.json'), 'GreenLog_Supabase_' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd-HHmm') + '.json.gz');
  const f = fol.createFile(blob);
  const cu = []; const it = fol.getFiles(); while (it.hasNext()) { const x = it.next(); if (/^GreenLog_Supabase_/.test(x.getName())) cu.push(x); }
  cu.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); }).slice(28).forEach(function (x) { x.setTrashed(true); });
  Logger.log('Sao lưu ' + Object.keys(out.bang).length + ' bảng, ' + n + ' dòng → ' + f.getName()); return { tep: f.getId(), bang: Object.keys(out.bang).length, dong: n };
}
/* thử khôi phục: đọc bản sao lưu mới nhất, so số dòng + nội dung với Supabase hiện tại (không ghi đè gì) */
function thuKhoiPhucSupabase() {
  const fol = DriveApp.getFolderById(CFG.FOLDER_SAOLUU); const it = fol.getFiles(); let f = null;
  while (it.hasNext()) { const x = it.next(); if (/^GreenLog_Supabase_/.test(x.getName()) && (!f || x.getDateCreated() > f.getDateCreated())) f = x; }
  if (!f) throw new Error('Chưa có bản sao lưu');
  const d = JSON.parse(Utilities.ungzip(f.getBlob().setContentType('application/x-gzip')).getDataAsString());
  const sb = sbM_('gl_may_doi_chieu', {}); const lech = [];
  Object.keys(d.bang).forEach(function (t) { const rows = d.bang[t]; const sheet = rows.filter(function (x) { return String(x[0]).charAt(0) === 'S'; }).map(function (x) { return x[1]; });
    const s = sb[t] || {}; if (s.sheet !== sheet.length || s.bam !== bamChuan_(sheet)) lech.push(t); });
  const kq = { tep: f.getName(), bang: Object.keys(d.bang).length, khop: Object.keys(d.bang).length - lech.length, lech: lech };
  Logger.log(JSON.stringify(kq)); return kq;
}
/* 6 giờ/lần: đồng bộ bổ sung dữ liệu mới từ Sheet → Supabase rồi sao lưu */
function dinhKySupabase() { if (!sbCo_()) return; if (!sbChinhThuc_()) try { chuyenSupabase(); } catch (e) { console.error(e); } try { saoLuuSupabase(); } catch (e) { console.error(e); } }
function caiLichSupabase() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'dinhKySupabase') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('dinhKySupabase').timeBased().everyHours(6).create(); Logger.log('Đã đặt lịch 6 giờ/lần');
}

/* ---- ảnh: điện thoại gửi riêng từng ảnh (song song), máy chủ lưu Google Drive, trả mã ảnh ---- */
/* 22/12: dọn ảnh bị tải trùng (một lần ghi phun/bón nhiều vị trí, mỗi vị trí tải lại cùng bộ ảnh).
   Chỉ Trưởng bộ phận; chỉ file nằm trong thư mục ảnh GreenLog (thư mục tháng); chỉ chuyển vào Thùng rác (khôi phục được 30 ngày). */
function anhBoTrung_(u, r) {
  can_(u, 'homnay', 3); const goc = prop_('FOLDER_ANH'); const ds = [].concat(r.ids || []).slice(0, 200); const kq = { bo: 0, khongThay: 0, ngoai: 0, loi: [] };
  ds.forEach(function (id) {
    try { const f = DriveApp.getFileById(String(id)); if (f.isTrashed()) { kq.bo++; return; }
      const ps = f.getParents(); let trong = false; while (ps.hasNext()) { const p = ps.next(); if (p.getId() === goc) trong = true; const pp = p.getParents(); while (pp.hasNext()) if (pp.next().getId() === goc) trong = true; }
      if (!trong) { kq.ngoai++; return; } f.setTrashed(true); kq.bo++; }
    catch (e) { kq.khongThay++; if (kq.loi.length < 5) kq.loi.push(String(id) + ': ' + e.message); } });
  return kq;
}
function anhLuu_(u, r) {
  if (u.khach) throw new Error('Tài khoản khách chỉ được xem');
  return [].concat(r.anh || []).slice(0, 12).map(function (x) { return /^data:image/.test(x) ? luuAnh_(x, String(r.loai || 'anh').replace(/[^\w-]/g, '').slice(0, 30) || 'anh') : x; });
}
/* ---- thông báo cho dòng ghi thẳng vào Supabase: Supabase xếp hàng sự kiện, trigger mỗi phút lấy về và gửi bằng đúng quy tắc cũ ---- */
function xuLySuKienSB_(ds0) {
  const ds = ds0 || sbM_('gl_may_lay_su_kien', { p_so: 50 }) || [];
  ds.forEach(function (e) {
    try { if (e.loai === 'ghi') sauGhi_({ ten: e.nguoi }, e.bang, e.du_lieu); else if (e.loai === 'sua') sauSua_({ ten: e.nguoi }, e.bang, e.khoa, e.du_lieu); }
    catch (er) { console.error(er); }
  });
  return ds.length;
}
/* ---- chốt thử nghiệm khi dữ liệu ở Supabase: sao lưu trước, xóa mềm (vẫn khôi phục được) ---- */
function chotThuNghiemSB_(u, r) {
  const dc = sbM_('gl_may_doi_chieu', {});
  const bang = Object.keys(dc).filter(function (t) { return t.indexOf('nen_') !== 0; });
  if (r.chiXem) return { bang: bang.map(function (t) { return { ten: t, dong: (dc[t].sheet || 0) + (dc[t].app || 0), giu: GIU_KHI_CHOT.indexOf(t) >= 0, khoa: KHONG_BAO_GIO_XOA.indexOf(t) >= 0 }; }), tt: thuNghiemTT_() };
  if (String(r.xacNhan || '').trim().toUpperCase() !== 'CHỐT') throw new Error('Gõ đúng chữ CHỐT để xác nhận');
  const sl = saoLuuSupabase(); let soDong = 0; const da = [];
  [].concat(r.xoa || []).forEach(function (t) { if (KHONG_BAO_GIO_XOA.indexOf(t) >= 0 || bang.indexOf(t) < 0) return; const n = sbM_('gl_may_xoa_bang', { p_bang: t, p_nguoi: u.ten }); if (n) { soDong += n; da.push(t); } });
  const p = PropertiesService.getScriptProperties(); const url = 'https://drive.google.com/file/d/' + sl.tep;
  p.setProperty('THU_NGHIEM_CHOT', bayGio_()); p.setProperty('THU_NGHIEM_SAO_LUU', url);
  ghi_(vh_(), 'NhatKyThayDoi', { 'Thời điểm': bayGio_(), 'Người': u.ten, 'Trang': '(nhiều trang)', 'Mã bản ghi': 'CHOT_THU_NGHIEM', 'Trường': da.join(', '), 'Giá trị cũ': soDong + ' dòng', 'Giá trị mới': 'Đã xóa (Supabase, xóa mềm)', 'Lý do': 'Chốt thử nghiệm' });
  return { saoLuu: url, soDong: soDong, bang: da, tt: thuNghiemTT_() };
}
/* ================= CHUYỂN CHÍNH THỨC (chạy 1 lần trong trình soạn) =================
   1) dọn dữ liệu chạy thử của bản /sb/  2) đồng bộ đủ Sheet → Supabase  3) bật chính thức (từ giây này mọi ghi vào Supabase)
   4) đồng bộ lần cuối những gì ghi vào Sheet trong lúc chuyển, KHÔNG đè dòng đã sửa trên Supabase sau mốc  5) đối chiếu + sao lưu.
   Lỗi ở bước 1–2 thì dừng, bản chính thức vẫn chạy Sheet như cũ. */
function chuyenChinhThuc() {
  const p = PropertiesService.getScriptProperties();
  if (sbChinhThuc_()) throw new Error('Đã chuyển chính thức rồi');
  if (!sbCo_()) throw new Error('Chưa có khóa máy chủ Supabase');
  const log = function (x) { Logger.log(x); p.setProperty('SB_CHINH_THUC_NHAT_KY', (p.getProperty('SB_CHINH_THUC_NHAT_KY') || '') + bayGio_() + ' ' + x + '\n'); };
  p.deleteProperty('SB_CHUYEN'); p.deleteProperty('SB_CHINH_THUC_NHAT_KY');
  const don = sbM_('gl_may_don_thu', {}); log('Dọn dữ liệu chạy thử: ' + JSON.stringify(don));
  chuyenSupabase(null, true); log('Đồng bộ lần 1 xong');
  const moc = new Date().toISOString();
  p.setProperty('SB_CHINH_THUC', '1'); p.setProperty('SB_CHINH_THUC_LUC', moc); KHO_ = 'sb';
  sbM_('gl_may_dat_chinh_thuc', { p_bat: true }); log('ĐÃ BẬT CHÍNH THỨC lúc ' + moc + ' → chạy tiếp dongBoSauMoc');
}
/* chạy ngay sau chuyenChinhThuc: lấy nốt dòng ghi vào Sheet trong lúc chuyển (không đè dòng đã sửa trên Supabase sau mốc), rồi đối chiếu */
function dongBoSauMoc() {
  const p = PropertiesService.getScriptProperties(); const moc = p.getProperty('SB_CHINH_THUC_LUC');
  if (!sbChinhThuc_() || !moc) throw new Error('Chưa bật chính thức');
  const log = function (x) { Logger.log(x); p.setProperty('SB_CHINH_THUC_NHAT_KY', (p.getProperty('SB_CHINH_THUC_NHAT_KY') || '') + bayGio_() + ' ' + x + '\n'); };
  p.deleteProperty('SB_CHUYEN'); chuyenSupabase(moc, true); log('Đồng bộ sau mốc xong');
  const dc = doiChieuSupabase(); log('Đối chiếu: ' + dc.trang + ' trang, ' + dc.dong + ' dòng, lệch ' + dc.lech.length + (dc.lech.length ? ': ' + dc.lech.join('; ') : ''));
  return dc;
}
/* ================= QUAY LẠI GOOGLE SHEET (phương án dự phòng) =================
   Tạo file Sheet MỚI từ toàn bộ dữ liệu Supabase (giữ thứ tự cột cũ), trỏ máy chủ sang file mới, tắt chính thức.
   File Sheet cũ không bị đụng tới. */
function quayVeSheet() {
  const p = PropertiesService.getScriptProperties(); const cu = vh_();
  const moi = SpreadsheetApp.create('GreenLog_DuLieuVanHanh_tuSupabase_' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd-HHmm'));
  try { const f = DriveApp.getFileById(moi.getId()); const cha = DriveApp.getFileById(cu.getId()).getParents(); if (cha.hasNext()) f.moveTo(cha.next()); } catch (e) { /* để ở thư mục gốc */ }
  const dc = sbM_('gl_may_doi_chieu', {}); let n = 0; const ds = [];
  Object.keys(dc).filter(function (t) { return t.indexOf('nen_') !== 0; }).forEach(function (t) {
    let rows = []; let tu = 0;
    for (let i = 0; i < 50; i++) { const lo = sbM_('gl_may_doc', { p_bang: t, p_tu: tu, p_so: 5000 }) || []; rows = rows.concat(lo); if (lo.length < 5000) break; tu = lo[lo.length - 1][2]; }
    const shCu = cu.getSheetByName(t);
    let h = shCu && shCu.getLastColumn() ? shCu.getRange(1, 1, 1, shCu.getLastColumn()).getDisplayValues()[0].filter(String) : [];
    rows.forEach(function (x) { Object.keys(x[1]).forEach(function (k) { if (h.indexOf(k) < 0) h.push(k); }); });
    if (!h.length) return;
    const sh = moi.insertSheet(t); sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold'); sh.setFrozenRows(1);
    if (rows.length) sh.getRange(2, 1, rows.length, h.length).setNumberFormat('@').setValues(rows.map(function (x) { return h.map(function (k) { return x[1][k] == null ? '' : String(x[1][k]); }); }));
    n += rows.length; ds.push(t);
  });
  const s1 = moi.getSheetByName('Sheet1') || moi.getSheetByName('Trang tính1'); if (s1 && moi.getSheets().length > 1) moi.deleteSheet(s1);
  p.setProperty('VANHANH_ID_TRUOC_QUAY_VE', cu.getId()); p.setProperty('VANHANH_ID', moi.getId()); p.setProperty('SB_CHINH_THUC', '0');
  try { sbM_('gl_may_dat_chinh_thuc', { p_bat: false }); } catch (e) { /* bỏ qua */ }
  Logger.log('Đã quay về Google Sheet: ' + ds.length + ' trang, ' + n + ' dòng → ' + moi.getUrl()); return { url: moi.getUrl(), trang: ds.length, dong: n };
}

/* ====== 0.25.0 · 25/12/2026 · VILLA KHÁCH ĐẾN + VILLA RIÊNG TƯ (giống js/v25-khachden.js) ======
   KhachDen: mỗi lần Trưởng bộ phận xác nhận danh sách = 1 dòng (Danh sách = JSON [{p, di, gio, vip}]); dòng mới nhất của ngày là hiện hành.
   KhachDenKT: mỗi lần kiểm 1 phòng = 1 dòng; dòng mới nhất của (Ngày, Phòng) là hiện trạng.
   VillaRiengTu: Đang riêng tư → Đã mở (Trưởng bộ phận mở) / Hết hạn (máy chủ, tới Đến ngày + Đến giờ). Không lưu tên khách. */
function kdTen_(p) { p = String(p || ''); return p.charAt(0) === 'V' ? 'Villa ' + (+p.slice(1)) : 'Phòng ' + p; }
function kdNgan_(p) { p = String(p || ''); return p.charAt(0) === 'V' ? 'V' + (+p.slice(1)) : p; }
function kdVN_(d) { return d ? String(d).slice(8, 10) + '/' + String(d).slice(5, 7) : ''; }
function kdGuiTatCa_(text, khan) { danhBa_().filter(function (x) { return x.nhom && x.nhom !== 'Khách'; }).forEach(function (x) { guiTin_(x, text, khan, 'riengtu'); }); }
function kdDanhSach_(ngay) { const rows = bang_(vh_(), 'KhachDen').filter(function (x) { return x['Ngày đến'] === ngay; })
    .sort(function (a, b) { return String(a['Giờ nhập'] || '').localeCompare(String(b['Giờ nhập'] || '')); });
  const r = rows[rows.length - 1]; if (!r) return null; let ds = []; try { ds = JSON.parse(r['Danh sách'] || '[]'); } catch (e) { ds = []; }
  return { r: r, ds: ds, han: r['Hạn kiểm tra'] || '12:00' }; }
function kdKiem_(ngay) { const m = {}; bang_(vh_(), 'KhachDenKT').filter(function (x) { return x['Ngày'] === ngay; })
  .sort(function (a, b) { return String(a['Giờ ghi'] || '').localeCompare(String(b['Giờ ghi'] || '')); }).forEach(function (x) { m[x['Phòng']] = x; }); return m; }
function kdRiengTuDang_(luc) { luc = luc || Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
  return bang_(vh_(), 'VillaRiengTu').filter(function (r) { return r['Trạng thái'] === 'Đang riêng tư' && String(r['Từ ngày'] || '') <= luc.slice(0, 10) && ((r['Đến ngày'] || '') + ' ' + (r['Đến giờ'] || '12:00')) > luc; }); }
function kdThuTu_(a, b) { const s = function (p) { return String(p).charAt(0) === 'V' ? +String(p).slice(1) : +p; };
  return ((b.vip ? 1 : 0) - (a.vip ? 1 : 0)) || ((a.gio || '99') < (b.gio || '99') ? -1 : (a.gio || '99') > (b.gio || '99') ? 1 : 0) || (s(a.p) - s(b.p)); }
function kdDong_(x) { return (x.vip ? '⭐' : '') + kdNgan_(x.p) + (x.gio ? ' (' + x.gio + ')' : ''); }
function kdSauGhi_(u, bang, d) {
  if (bang === 'KhachDen') { let ds = []; try { ds = JSON.parse(d['Danh sách'] || '[]'); } catch (e) { ds = []; }
    const rt = {}; kdRiengTuDang_().forEach(function (r) { rt[r['Phòng']] = 1; });
    const lam = ds.filter(function (x) { return !rt[x.p]; }).sort(kdThuTu_); const kin = ds.filter(function (x) { return rt[x.p]; });
    const homNay = d['Ngày đến'] === ngay_();
    guiGiao_('Đội khu vực', '🛎️ KHÁCH ĐẾN ' + (homNay ? 'HÔM NAY ' : 'NGÀY ') + kdVN_(d['Ngày đến']) + ': ' + lam.length + ' phòng · kiểm tra vệ sinh, mỹ quan xong trước ' + (d['Hạn kiểm tra'] || '12:00')
      + '\n' + lam.map(kdDong_).join(', ') + (kin.length ? '\n🔒 Riêng tư, không vào: ' + kin.map(function (x) { return kdNgan_(x.p); }).join(', ') : '') + '\n' + link_('khachden/' + d['Ngày đến']), false, 'khachden'); }
  if (bang === 'VillaRiengTu' && d['Trạng thái'] === 'Đang riêng tư')
    kdGuiTatCa_('🔒 ' + kdTen_(d['Phòng']) + ': KHÁCH YÊU CẦU RIÊNG TƯ TUYỆT ĐỐI.\nKhông làm việc, không đi ngang khu vực này đến ' + kdVN_(d['Đến ngày']) + ' ' + (d['Đến giờ'] || '12:00') + '.' + (d['Ghi chú'] ? '\n' + d['Ghi chú'] : '') + '\n' + link_('riengtu'));
  if (bang === 'KhachDenKT' && d['Kết quả'] === 'Có lỗi')
    guiNhom_('Trưởng bộ phận', '🛎️ ' + kdNgan_(d['Phòng']) + ' (khách đến ' + kdVN_(d['Ngày']) + ') chưa đạt: ' + String(d['Lỗi'] || '').split(' | ').join(', ') + (d['Ghi chú'] ? '\n' + d['Ghi chú'] : '') + ' · ' + u.ten + '\n' + link_('khachden/' + d['Ngày']), false, 'khachden');
}
/* 5 phút/lần từ 6h–21h: hết hạn riêng tư · 6h30 nhắc danh sách hôm nay · trước hạn 1 giờ nhắc villa chưa kiểm · tới hạn báo Trưởng bộ phận */
/* 0.26 (26/12): trong thời gian cho mượn Sand Man, việc sàng cát bãi biển tự ghi "Không sàng · Đang cho mượn máy", kèm mã phiếu cho mượn */
function sangCatChoMuon_() {
  const vh = vh_(); const hn = ngay_();
  const p = bang_(vh, 'MayChoMuon').filter(function (x) { return x['Mã thiết bị'] === 'SM' && ['Đã bàn giao', 'Đang cho mượn', 'Chờ kiểm tra khi trả'].indexOf(x['Trạng thái']) >= 0; })[0];
  if (!p) return;
  const nay = bang_(vh, 'MaySangCat').filter(function (x) { return x['Ngày'] === hn; });
  if (nay.some(function (x) { return x['Giờ bắt đầu'] || x['Loại'] === 'Không sàng' || +x['Số giờ']; })) return;
  ghi_(vh, 'MaySangCat', { 'Ngày': hn, 'Máy': 'Sand Man', 'Loại': 'Không sàng', 'Lý do': 'Đang cho mượn máy',
    'Ghi chú': 'Phiếu ' + p['Mã phiếu'] + (p['Đơn vị nhận'] ? ' · ' + p['Đơn vị nhận'] : '') + (p['Hạn trả'] ? ' · hạn trả ' + String(p['Hạn trả']).slice(0, 10).split('-').reverse().join('/') : ''),
    'Mã phiếu cho mượn': p['Mã phiếu'], 'Ảnh': '', 'Người ghi': 'Tự động (đang cho mượn máy)', 'Giờ ghi': bayGio_() });
}
function khachDenPhut_(phut, luc) {
  const now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'); const hn = now.slice(0, 10);
  const tat = bang_(vh_(), 'VillaRiengTu');
  tat.filter(function (r) { return r['Trạng thái'] === 'Đang riêng tư' && ((r['Đến ngày'] || '') + ' ' + (r['Đến giờ'] || '12:00')) <= now; }).forEach(function (r) {
    const n = KHO_ === 'sb' ? sbCapNhat_('VillaRiengTu', function (x) { return x['Mã'] === r['Mã'] && x['Trạng thái'] === 'Đang riêng tư'; }, { 'Trạng thái': 'Hết hạn', 'Người mở': 'Máy chủ (hết hạn)', 'Giờ mở': bayGio_() })
      : capNhat_(vh_().getSheetByName('VillaRiengTu'), function (x) { return x['Mã'] === r['Mã'] && x['Trạng thái'] === 'Đang riêng tư'; }, { 'Trạng thái': 'Hết hạn', 'Người mở': 'Máy chủ (hết hạn)', 'Giờ mở': bayGio_() });
    if (n) kdGuiTatCa_('🔓 ' + kdTen_(r['Phòng']) + ' đã HẾT thời gian riêng tư (' + kdVN_(r['Đến ngày']) + ' ' + (r['Đến giờ'] || '12:00') + '). Làm việc bình thường, chú ý giữ yên tĩnh nếu khách còn ở.\n' + link_('riengtu'));
  });
  const dang = kdRiengTuDang_(now); const rt = {}; dang.forEach(function (r) { rt[r['Phòng']] = 1; });
  if (luc(6, 30) && motLan_('kdSang')) {
    if (dang.length) kdGuiTatCa_('🔒 Hôm nay KHÔNG làm việc, không đi ngang: ' + dang.map(function (r) { return kdNgan_(r['Phòng']) + ' (đến ' + kdVN_(r['Đến ngày']) + ' ' + (r['Đến giờ'] || '12:00') + ')'; }).join(', ') + '\n' + link_('riengtu'));
    const kd0 = kdDanhSach_(hn); if (kd0) { const lam0 = kd0.ds.filter(function (x) { return !rt[x.p]; }).sort(kdThuTu_);
      if (lam0.length) guiGiao_('Đội khu vực', '🛎️ Khách đến hôm nay: ' + lam0.length + ' phòng · kiểm tra xong trước ' + kd0.han + '\n' + lam0.map(kdDong_).join(', ') + '\n' + link_('khachden'), false, 'khachden'); } }
  const kd = kdDanhSach_(hn); if (!kd) return;
  const hp = (+kd.han.slice(0, 2)) * 60 + (+kd.han.slice(3, 5)); const kt = kdKiem_(hn);
  const lam = kd.ds.filter(function (x) { return !rt[x.p]; }); const chua = lam.filter(function (x) { return !kt[x.p]; }).sort(kdThuTu_);
  const nhap = String(kd.r['Giờ nhập'] || ''); const nhapPhut = nhap.slice(0, 10) === hn ? (+nhap.slice(11, 13)) * 60 + (+nhap.slice(14, 16)) : 0;
  if (phut >= hp - 60 && phut < hp && nhapPhut < hp - 60 && chua.length && motLan_('kdNhac_' + kd.han))
    guiGiao_('Đội khu vực', '⏰ Còn ' + (hp - phut) + ' phút tới hạn ' + kd.han + ': ' + chua.length + ' phòng khách đến chưa kiểm tra\n' + chua.map(kdDong_).join(', ') + '\n' + link_('khachden'), false, 'khachden');
  if (phut >= hp && motLan_('kdHan_' + kd.han)) {
    const loi = lam.filter(function (x) { return kt[x.p] && kt[x.p]['Kết quả'] === 'Có lỗi'; }); const dat = lam.filter(function (x) { return kt[x.p] && kt[x.p]['Kết quả'] === 'Đạt'; });
    guiNhom_('Trưởng bộ phận', '🛎️ Tới hạn ' + kd.han + ' · villa khách đến hôm nay: đạt ' + dat.length + '/' + lam.length
      + (loi.length ? '\n⚠️ Có lỗi: ' + loi.map(function (x) { return kdNgan_(x.p) + ' (' + String(kt[x.p]['Lỗi'] || '').split(' | ').join(', ') + ')'; }).join('; ') : '')
      + (chua.length ? '\n❌ Chưa kiểm: ' + chua.map(kdDong_).join(', ') : '') + '\n' + link_('khachden'), false, 'khachden');
    if (chua.length) guiGiao_('Đội khu vực', '❌ Đã quá hạn ' + kd.han + ': còn ' + chua.length + ' phòng khách đến chưa kiểm tra\n' + chua.map(kdDong_).join(', ') + '\n' + link_('khachden'), false, 'khachden');
  }
}
/* báo cáo 8h: kết quả kiểm villa khách đến của ngày hq + villa đang riêng tư */
function kdBaoCao_(hq) {
  const out = []; const kd = kdDanhSach_(hq); const luc = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
  const rtNgay = {}; bang_(vh_(), 'VillaRiengTu').filter(function (r) { return String(r['Từ ngày'] || '') <= hq && String(r['Đến ngày'] || '') >= hq && r['Trạng thái'] !== 'Đã mở'; }).forEach(function (r) { rtNgay[r['Phòng']] = 1; });
  if (kd) { const kt = kdKiem_(hq); const lam = kd.ds.filter(function (x) { return !rtNgay[x.p]; });
    const dat = lam.filter(function (x) { return kt[x.p] && kt[x.p]['Kết quả'] === 'Đạt'; }).length; const loi = lam.filter(function (x) { return kt[x.p] && kt[x.p]['Kết quả'] === 'Có lỗi'; });
    const tre = lam.filter(function (x) { return kt[x.p] && String(kt[x.p]['Giờ ghi'] || '').slice(0, 16) > hq + ' ' + kd.han; }).length; const chua = lam.filter(function (x) { return !kt[x.p]; });
    out.push('• Villa khách đến: ' + lam.length + ' phòng · đạt ' + dat + (loi.length ? ' · có lỗi ' + loi.length + ' (' + loi.map(function (x) { return kdNgan_(x.p) + ': ' + String(kt[x.p]['Lỗi'] || '').split(' | ').join(', '); }).join('; ') + ')' : '')
      + (chua.length ? ' · chưa kiểm ' + chua.length + ' (' + chua.map(function (x) { return kdNgan_(x.p); }).join(', ') + ')' : '') + (tre ? ' · kiểm sau hạn ' + kd.han + ': ' + tre : '')); }
  const dang = kdRiengTuDang_(luc); if (dang.length) out.push('• Villa riêng tư: ' + dang.map(function (r) { return kdNgan_(r['Phòng']) + ' (đến ' + kdVN_(r['Đến ngày']) + ')'; }).join(', '));
  return out;
}
/* ảnh chụp danh sách Arrivals: Gemini chỉ trả số phòng, ngày đến, ngày đi, giờ đến, VIP — không lấy tên khách */
/* 0.26 (26/12): Mầm đọc báo cáo ngày hôm trước bằng giọng nói — cùng nội dung báo cáo 8h. Trưởng bộ phận: bản đủ; Quản lý nhà thầu: bản không có thông tin nội bộ */
/* bộ nhớ đệm 6 giờ: báo cáo tính mất 1–2 phút, nên lúc 6:00 và 8:00 máy chủ tính sẵn, mở nghe là có ngay */
function bcNgayNho_(ngay, ngoai, tinh) {
  const hq = ngay || Utilities.formatDate(new Date(Date.now() - 864e5), TZ, 'yyyy-MM-dd'); const k = 'BCN_' + hq + (ngoai ? '_N' : '');
  const c = CacheService.getScriptCache(); if (!tinh) { const v = c.get(k); if (v) try { return JSON.parse(v); } catch (e) { /* tính lại */ } }
  const ds = baoCaoNgay_(ngay, ngoai ? { ngoai: true } : null); try { c.put(k, JSON.stringify(ds), 21600); } catch (e) { /* quá lớn thì thôi */ } return ds;
}
/* 0.26.7 (26/12): THỬ giọng AI (Gemini TTS) đọc báo cáo — tạo file WAV lưu vào thư mục báo cáo, trả mã file. Chỉ Trưởng bộ phận. */
/* 0.26.8 (26/12): giọng bé Mầm do Trưởng bộ phận chọn — Gemini giọng "Zephyr", phong cách bé gái khoảng 8 tuổi.
   6:15 tạo sẵn file đọc cả báo cáo hôm qua (chia đoạn, ghép lại), lưu thư mục báo cáo; app tải từng phần qua API (file không chia sẻ công khai). */
const BC_GIONG = { giong: 'Zephyr', mau: 'gemini-2.5-flash-preview-tts', pc: 'giọng một bé gái nhỏ khoảng 8 tuổi, trong trẻo, hồn nhiên, vui tươi và đáng yêu, đọc rõ ràng, tốc độ vừa phải' };
function bcGiongChu_(t) { return String(t || '').replace(/https?:\/\/\S+/g, '').replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{25A0}-\u{25FF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/[•·|]/g, ', ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim(); }
function bcGiongDoan_(chu, max) { const dong = chu.split('\n'); const out = []; let cur = ''; dong.forEach(function (d) { if ((cur + '\n' + d).length > max && cur) { out.push(cur); cur = d; } else cur = cur ? cur + '\n' + d : d; }); if (cur) out.push(cur); return out; }
function bcGiongTao_(ngay) {
  const key = prop_('GEMINI_KEY', true); if (!key) throw new Error('Chưa có mã Gemini');
  const hq = ngay || Utilities.formatDate(new Date(Date.now() - 864e5), TZ, 'yyyy-MM-dd'); const ds = bcNgayNho_(ngay || null, false, false);
  const mo = 'Chào anh, bé Mầm báo cáo kết quả công việc ngày ' + (+hq.slice(8, 10)) + ' tháng ' + (+hq.slice(5, 7)) + ' ạ.';
  const doan = bcGiongDoan_(mo + '\n' + bcGiongChu_(ds.join('\n\n')) + '\nHết báo cáo ạ. Chúc anh một ngày làm việc thật vui!', 700);
  const yeuCau = function (t) { return { url: 'https://generativelanguage.googleapis.com/v1beta/models/' + BC_GIONG.mau + ':generateContent?key=' + key, method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ contents: [{ parts: [{ text: 'Hãy đọc đoạn báo cáo công việc sau bằng tiếng Việt, ' + BC_GIONG.pc + ', ngắt nghỉ tự nhiên ở dấu câu. Đọc số và ngày tháng theo cách nói tiếng Việt. Chỉ đọc đúng nội dung, không thêm lời:\n\n' + t }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: BC_GIONG.giong } } } } }) }; };
  const thu = DriveApp.getFolderById(CFG.FOLDER_BAOCAO); const P = PropertiesService.getScriptProperties();
  const wav = function (b64, hz, ten) { const pcm = Utilities.base64Decode(b64); const n = pcm.length; const h = []; const w32 = function (v) { h.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >> 24) & 255); }; const w16 = function (v) { h.push(v & 255, (v >> 8) & 255); }; const str = function (t) { for (let q = 0; q < 4; q++) h.push(t.charCodeAt(q)); };
    str('RIFF'); w32(36 + n); str('WAVE'); str('fmt '); w32(16); w16(1); w16(1); w32(hz); w32(hz * 2); w16(2); w16(16); str('data'); w32(n);
    return { f: thu.createFile(Utilities.newBlob(h.map(function (b) { return b > 127 ? b - 256 : b; }).concat(pcm), 'audio/wav', ten)), giay: n / 2 / hz }; };
  const ids = []; let giay = 0; const batDau = Date.now();
  for (let i = 0; i < doan.length; i += 2) {
    const lo = doan.slice(i, i + 2); const res = UrlFetchApp.fetchAll(lo.map(yeuCau));
    for (let k = 0; k < res.length; k++) { let rs = res[k]; let lan = 0;
      while (rs.getResponseCode() !== 200 && lan < 2) { Utilities.sleep(20000); const y = yeuCau(lo[k]); rs = UrlFetchApp.fetch(y.url, y); lan++; }
      if (rs.getResponseCode() !== 200) throw new Error('Gemini TTS ' + rs.getResponseCode() + ' đoạn ' + (i + k + 1) + ': ' + rs.getContentText().slice(0, 200));
      const j = JSON.parse(rs.getContentText()); const d = ((((j.candidates || [])[0] || {}).content || {}).parts || []).filter(function (x) { return x.inlineData && x.inlineData.data; })[0];
      if (!d) throw new Error('Gemini không trả âm thanh đoạn ' + (i + k + 1)); const hz = +((String(d.inlineData.mimeType || '').match(/rate=(\d+)/) || [])[1]) || 24000;
      const w = wav(d.inlineData.data, hz, 'Mam_bao_cao_' + hq + '_' + String(i + k + 1).padStart(2, '0') + '.wav'); ids.push(w.f.getId()); giay += w.giay; }
    if (Date.now() - batDau > 300000) throw new Error('Tạo giọng quá 5 phút, dừng'); }
  const cuM = P.getProperty('BCG_' + hq); if (cuM) try { JSON.parse(cuM).ids.forEach(function (x) { try { DriveApp.getFileById(x).setTrashed(true); } catch (e) { /* đã xóa */ } }); } catch (e) { /* bỏ qua */ }
  P.setProperty('BCG_' + hq, JSON.stringify({ ids: ids, giay: Math.round(giay) }));
  /* file giọng đọc cũ hơn 7 ngày: bỏ vào thùng rác (chỉ file máy chủ tự tạo) */
  try { const han = Utilities.formatDate(new Date(Date.now() - 8 * 864e5), TZ, 'yyyy-MM-dd'); const all = P.getProperties();
    Object.keys(all).filter(function (k) { return /^BCG_\d{4}-\d{2}-\d{2}$/.test(k) && k.slice(4) < han; }).forEach(function (k) { try { JSON.parse(all[k]).ids.forEach(function (x) { try { DriveApp.getFileById(x).setTrashed(true); } catch (e) { /* đã xóa */ } }); } catch (e) { /* bỏ qua */ } P.deleteProperty(k); }); } catch (e) { /* bỏ qua */ }
  return { so: ids.length, giay: Math.round(giay), doan: doan.length };
}
function bcGiongTaiAPI_(u, r) {
  if (u.nhom !== 'Trưởng bộ phận') throw new Error('Giọng bé Mầm hiện dành cho Trưởng bộ phận');
  const hq = r && /^\d{4}-\d{2}-\d{2}$/.test(r.ngay || '') ? r.ngay : Utilities.formatDate(new Date(Date.now() - 864e5), TZ, 'yyyy-MM-dd');
  let m = PropertiesService.getScriptProperties().getProperty('BCG_' + hq);
  if (!m) { if (!(r && r.tao)) return { co: false, ngay: hq }; bcGiongTao_(hq === Utilities.formatDate(new Date(Date.now() - 864e5), TZ, 'yyyy-MM-dd') ? null : hq); m = PropertiesService.getScriptProperties().getProperty('BCG_' + hq); }
  const x = JSON.parse(m); const phan = Math.max(0, +(r && r.phan) || 0);
  if ((r && r.chiHoi) || phan >= x.ids.length) return { co: true, ngay: hq, so: x.ids.length, giay: x.giay };
  return { co: true, ngay: hq, so: x.ids.length, phan: phan, giay: x.giay, data: Utilities.base64Encode(DriveApp.getFileById(x.ids[phan]).getBlob().getBytes()) };
}
function baoCaoGiongAPI_(u, r) {
  if (u.nhom !== 'Trưởng bộ phận') throw new Error('Chỉ Trưởng bộ phận');
  const key = prop_('GEMINI_KEY', true); if (!key) throw new Error('Chưa có mã Gemini');
  const ds = bcNgayNho_(null, false, false);
  let chu = String((r && r.chu) || ds.join('\n')).replace(/https?:\/\/\S+/g, '').replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{25A0}-\u{25FF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/[•·|]/g, ', ');
  const gioiHan = (r && +r.kyTu) || 700; if (chu.length > gioiHan) { const k = chu.lastIndexOf('\n', gioiHan); chu = chu.slice(0, k > 200 ? k : gioiHan); }
  const giong = (r && r.giong) || 'Kore'; const mau = (r && r.mau) || 'gemini-2.5-flash-preview-tts';
  const pc = String((r && r.phongCach) || 'giọng ấm áp, rõ ràng, tốc độ vừa phải như phát thanh viên tin tức').slice(0, 300);
  const loi = 'Hãy đọc bản báo cáo công việc sau bằng tiếng Việt, ' + pc + ', ngắt nghỉ tự nhiên ở dấu câu. Đọc số và ngày tháng theo cách nói tiếng Việt:\n\n' + chu;
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + mau + ':generateContent?key=' + key, { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ contents: [{ parts: [{ text: loi }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: giong } } } } }) });
  if (res.getResponseCode() !== 200) throw new Error('Gemini TTS ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 300));
  const j = JSON.parse(res.getContentText()); const part = (((j.candidates || [])[0] || {}).content || {}).parts || [];
  const d = part.filter(function (x) { return x.inlineData && x.inlineData.data; })[0]; if (!d) throw new Error('Gemini không trả âm thanh');
  const pcm = Utilities.base64Decode(d.inlineData.data); const m = String(d.inlineData.mimeType || ''); const hz = +((m.match(/rate=(\d+)/) || [])[1]) || 24000;
  const n = pcm.length; const h = []; const w32 = function (v) { h.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >> 24) & 255); }; const w16 = function (v) { h.push(v & 255, (v >> 8) & 255); }; const str = function (t) { for (let i = 0; i < 4; i++) h.push(t.charCodeAt(i)); };
  str('RIFF'); w32(36 + n); str('WAVE'); str('fmt '); w32(16); w16(1); w16(1); w32(hz); w32(hz * 2); w16(2); w16(16); str('data'); w32(n);
  const byte = h.map(function (b) { return b > 127 ? b - 256 : b; }).concat(pcm);
  const f = DriveApp.getFolderById(CFG.FOLDER_BAOCAO).createFile(Utilities.newBlob(byte, 'audio/wav', 'Mam_doc_bao_cao_thu_' + giong + '_' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd_HHmmss') + '.wav'));
  return { id: f.getId(), giay: Math.round(n / 2 / hz), giong: giong, mau: mau, kyTu: chu.length };
}
function baoCaoNgayAPI_(u, r) {
  const ngay = r && /^\d{4}-\d{2}-\d{2}$/.test(r.ngay || '') ? r.ngay : null;
  if (u.nhom === 'Trưởng bộ phận') return { ngay: ngay, ds: bcNgayNho_(ngay, false, r && r.moi) };
  if (u.nhom === 'Quản lý nhà thầu') return { ngay: ngay, ds: bcNgayNho_(ngay, true, r && r.moi) };
  throw new Error('Báo cáo ngày chỉ dành cho Trưởng bộ phận và Quản lý nhà thầu');
}
function aiKhachDen_(u, r) {
  can_(u, 'homnay', 3);
  const key = prop_('GEMINI_KEY', true); if (!key) throw new Error('Chưa có mã Gemini để đọc ảnh. Dùng file PDF.');
  const parts = [{ text: 'Ảnh là báo cáo "Arrivals: Detailed" của khách sạn (Opera). Mỗi dòng khách có cột Room No. (4 chữ số, ở đầu dòng), Arr. Date, Dep.Date (dd/mm/yy), dòng thứ hai có Arr. Time (HH:MM, có thể trống) và cột VIP (thường trống). '
    + 'Một phòng có thể có nhiều dòng. Trả về JSON mảng, mỗi phần tử một dòng khách: {"phong":"0006","den":"25/12/26","di":"29/12/26","gio":"","vip":"","chac":true}. '
    + 'Chỉ lấy số ở cột Room No., KHÔNG lấy số ở cột Last Room #, KHÔNG lấy tên khách, số đặt phòng hay số khách. chac=false nếu chữ mờ hoặc không chắc. Không bịa dòng không có trong ảnh.' }];
  (r.anh || []).slice(0, 10).forEach(function (a) { const m = String(a).match(/^data:(image\/\w+);base64,(.+)$/); if (m) parts.push({ inline_data: { mime_type: m[1], data: m[2] } }); });
  if (parts.length < 2) throw new Error('Chưa có ảnh');
  const body = JSON.stringify({ contents: [{ parts: parts }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 8000 } });
  const mau = [prop_('GEMINI_MODEL', true) || 'gemini-3.5-flash', 'gemini-3.5-flash', 'gemini-flash-latest'].filter(function (x, i, a) { return a.indexOf(x) === i; });
  let res = null;
  for (let i = 0; i < mau.length; i++) { res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + mau[i] + ':generateContent?key=' + key, { method: 'post', contentType: 'application/json', payload: body, muteHttpExceptions: true }); if (res.getResponseCode() < 400) break; }
  if (res.getResponseCode() >= 400) throw new Error(res.getResponseCode() === 503 || res.getResponseCode() === 429 ? 'Gemini đang quá tải, thử lại sau ít phút hoặc dùng file PDF.' : 'Gemini lỗi ' + res.getResponseCode());
  const t = ((((JSON.parse(res.getContentText()).candidates || [])[0] || {}).content || {}).parts || []).map(function (x) { return x.text || ''; }).join('');
  let ds = []; try { ds = JSON.parse(t.replace(/^```json|```$/g, '').trim()); } catch (e) { throw new Error('AI trả kết quả không đọc được. Chụp lại rõ hơn hoặc dùng file PDF.'); }
  return { dong: (Array.isArray(ds) ? ds : []).map(function (x) { return { phong: String(x.phong || ''), den: String(x.den || ''), di: String(x.di || ''), gio: String(x.gio || ''), vip: String(x.vip || ''), chac: x.chac !== false }; }) };
}

/* 0.27.0: đọc ảnh chụp màn hình phiếu yêu cầu từ hệ thống của khách sạn → gợi ý phiếu giao việc (chỉ Trưởng bộ phận; app chỉ điền sẵn, anh bấm Tạo phiếu mới tạo) */
function aiPhieuAnh_(u, r) {
  can_(u, 'homnay', 3);
  const key = prop_('GEMINI_KEY', true); if (!key) throw new Error('Chưa có mã Gemini để đọc ảnh.');
  const dsVT = String(r.dsVT || '').slice(0, 20000); const dsLoi = String(r.dsLoi || '').slice(0, 8000);
  const parts = [{ text: 'Ảnh là ảnh chụp màn hình một yêu cầu công việc (ticket) trong hệ thống quản lý của khách sạn, gửi cho bộ phận Cảnh quan (cây xanh). '
    + 'Đọc đúng chữ trong ảnh, không bịa. Trả về MỘT đối tượng JSON: {"tieuDe":"tiêu đề yêu cầu như trong ảnh","tieuDeVi":"tiêu đề bằng tiếng Việt, ngắn","viTri":"vị trí như trong ảnh","maVT":"mã vị trí chọn từ danh sách","loi":"loại lỗi chọn đúng nguyên văn từ danh sách, hoặc rỗng","nhom":"nhóm của loại lỗi đó","moTa":"nội dung, ghi chú thêm của yêu cầu (không lặp tiêu đề, không lặp vị trí)","nguoiYC":"tên người tạo yêu cầu","boPhan":"bộ phận của người tạo, ví dụ HSK RA","thoiGian":"ngày giờ tạo yêu cầu dạng dd/mm HH:MM nếu có","maYC":"số / mã yêu cầu nếu ảnh có","vip":true/false,"khan":true/false,"chac":true/false}. '
    + 'vip=true nếu có chữ VIP/Vip (ví dụ Vip4). khan=true nếu ảnh ghi Urgent, Khẩn, Gấp, High priority. chac=false nếu ảnh mờ, không phải phiếu yêu cầu, hoặc thiếu vị trí. '
    + 'Chọn maVT: tìm dòng có Khu vực trùng vị trí trong ảnh (ví dụ "Villa 3" là Khu vực Villa 3; "Villa 03" cũng là Villa 3). Nếu là villa: nội dung nói phía trước / hồ trước / cổng thì chọn "Phía trước villa", nói hông / bên hông thì "Hông villa", nói phía sau / sân sau thì "Phía sau villa", không rõ thì chọn "Phía trước villa". Không tìm thấy thì để maVT rỗng. '
    + (dsVT ? 'Danh sách vị trí (Mã|Khu vực|Vị trí):\n' + dsVT + '\n' : 'Không có danh sách vị trí: để maVT rỗng. ') + (dsLoi ? 'Danh sách loại lỗi (Nhóm|Loại lỗi):\n' + dsLoi : 'Không có danh sách loại lỗi: để loi, nhom rỗng.') }];
  (r.anh || []).slice(0, 2).forEach(function (a) { const m = String(a).match(/^data:(image\/\w+);base64,(.+)$/); if (m) parts.push({ inline_data: { mime_type: m[1], data: m[2] } }); });
  if (parts.length < 2) throw new Error('Chưa có ảnh');
  const body = JSON.stringify({ contents: [{ parts: parts }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 2000, thinkingConfig: { thinkingBudget: 0 } } });
  const body2 = JSON.stringify({ contents: [{ parts: parts }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 2000 } });
  /* 0.27.1: mẫu nhanh (Flash-Lite) trước; mẫu nào dùng được thì nhớ lại cho lần sau */
  const p = PropertiesService.getScriptProperties();
  const mau = [/lite/.test(prop_('PHIEU_ANH_MODEL', true)) ? prop_('PHIEU_ANH_MODEL', true) : '', 'gemini-flash-lite-latest', prop_('PHIEU_ANH_MODEL', true), 'gemini-2.5-flash-lite', prop_('GEMINI_MODEL', true) || 'gemini-3.5-flash', 'gemini-3.5-flash', 'gemini-flash-latest'].filter(function (x, i, a) { return x && a.indexOf(x) === i; });
  let res = null; let dung = '';
  const vet = []; // 0.27.2: ghi lại từng lần thử (mẫu, mã trả về, thời gian, lỗi ngắn) để biết vì sao chậm
  for (let i = 0; i < mau.length; i++) { const t0 = Date.now();
    res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + mau[i] + ':generateContent?key=' + key, { method: 'post', contentType: 'application/json', payload: body, muteHttpExceptions: true });
    if (res.getResponseCode() === 400) res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + mau[i] + ':generateContent?key=' + key, { method: 'post', contentType: 'application/json', payload: body2, muteHttpExceptions: true }); // mẫu không nhận cấu hình "suy nghĩ" → gửi lại không có
    const ma = res.getResponseCode(); let ly = ''; if (ma >= 400) { try { ly = String(((JSON.parse(res.getContentText()) || {}).error || {}).message || '').slice(0, 120); } catch (e) { ly = ''; } }
    vet.push({ mau: mau[i], ma: ma, ms: Date.now() - t0, ly: ly });
    if (ma < 400) { dung = mau[i]; break; } }
  if (res.getResponseCode() >= 400) { console.log('ai.phieuAnh ' + JSON.stringify(vet)); throw new Error((res.getResponseCode() === 503 || res.getResponseCode() === 429 ? 'Gemini đang quá tải, thử lại sau ít phút.' : 'Gemini lỗi ' + res.getResponseCode()) + ' [' + vet.map(function (v) { return v.mau + ':' + v.ma + ':' + Math.round(v.ms / 1000) + 's'; }).join(', ') + ']'); }
  if (dung && dung !== prop_('PHIEU_ANH_MODEL', true)) p.setProperty('PHIEU_ANH_MODEL', dung);
  const t = ((((JSON.parse(res.getContentText()).candidates || [])[0] || {}).content || {}).parts || []).map(function (x) { return x.text || ''; }).join('');
  let j = {}; try { j = JSON.parse(t.replace(/^```json|```$/g, '').trim()); } catch (e) { throw new Error('AI trả kết quả không đọc được. Chụp lại rõ hơn.'); }
  if (Array.isArray(j)) j = j[0] || {};
  const s = function (k) { return String(j[k] == null ? '' : j[k]).slice(0, 600); };
  return { tieuDe: s('tieuDe'), tieuDeVi: s('tieuDeVi'), viTri: s('viTri'), maVT: s('maVT'), loi: s('loi'), nhom: s('nhom'), moTa: s('moTa'), nguoiYC: s('nguoiYC'), boPhan: s('boPhan'), thoiGian: s('thoiGian'), maYC: s('maYC'), vip: j.vip === true, khan: j.khan === true, chac: j.chac !== false, mau: dung, vet: vet };
}

/* ====== TỔNG HỢP NGÀY DÙNG CHUNG — chép nguyên văn từ js/tonghop-ngay.js (giữ hai bản giống hệt) ====== */
/* GreenLog 0.23 · TỔNG HỢP NGÀY DÙNG CHUNG
   Một cách tính duy nhất cho: nhật ký thi công (app), báo cáo 8h (máy chủ Apps Script), báo cáo tuần/kỳ.
   File này chép nguyên văn sang Apps Script (TongHopNgay.gs). Không dùng DOM, không dùng biến của app.
   Nguyên tắc: có làm việc gì thì có trong tổng hợp và có khối lượng.
     - Việc định kỳ: số vị trí xong trong ngày (+ đang làm), lũy kế kỳ / tổng vị trí
     - Vệ sinh, nhổ cỏ: số cụm xong / tổng cụm (%), cụm làm một phần
     - Tưới: số vị trí đã tưới hoặc không cần do mưa / tổng vị trí (%)
     - Vận chuyển: số chuyến theo loại · Đồng hồ nước: m³ · Vườn ươm: số cây ươm, xuất
     - Phiếu: trạng thái · Việc khác, phát sinh: số người, số giờ
   D: các bảng (có thể chưa lọc ngày) · C: { vitri, tongDK, tenViec, congHD, boNoiBo, laNoiBo(row), tenVT(ma, khac) } */
/* 0.26.9: đồng hồ đang hỏng — từ ngày báo hỏng đến khi lắp lại / thay mới (hoặc có lần đọc số bình thường sau đó) thì không cần đọc hằng ngày.
   Trả về ngày bắt đầu hỏng (yyyy-mm-dd) nếu ngày `ngay` đồng hồ `ma` đang hỏng, ngược lại ''. */
function dhHongTu_(rows, ma, ngay) {
  var r = (rows || []).filter(function (x) { return x['Mã đồng hồ'] === ma && String(x['Ngày']).slice(0, 10) <= ngay; })
    .sort(function (a, b) { return (String(a['Ngày']).slice(0, 10) + (a['Giờ ghi'] || '')).localeCompare(String(b['Ngày']).slice(0, 10) + (b['Giờ ghi'] || '')); });
  var hong = '';
  r.forEach(function (x) { var tt = x['Trạng thái'] || ''; var n = String(x['Ngày']).slice(0, 10); var s = x['Chỉ số'];
    if (tt === 'Hỏng') { if (!hong) hong = n; return; }
    if (tt === 'Thay mới') { hong = ''; return; }
    if (hong && n > hong && s !== '' && s != null && (tt === '' || tt === 'Không bơm')) hong = ''; });
  return hong;
}
function tongHopNgay_(D, ngay, C) {
  C = C || {};
  var num = function (x) { var v = +String(x == null ? '' : x).replace(',', '.'); return isFinite(v) ? v : 0; };
  var r2 = function (x) { return Math.round(x * 100) / 100; };
  var ngayCua = function (r) { return String(r['Ngày'] || r['Ngày giờ'] || '').slice(0, 10); };
  var nb = function (r) { return C.boNoiBo && C.laNoiBo ? C.laNoiBo(r) : false; };
  var cua = function (bang) { return (D[bang] || []).filter(function (r) { return ngayCua(r) === ngay && !nb(r); }); };
  var tenVT = C.tenVT || function (ma, khac) { return khac || ma || ''; };
  var F = { ngay: ngay, congHD: C.congHD || 31 };

  /* ---------- 1. NHÂN LỰC: công trong ca = các buổi Sáng, Chiều; tăng ca = buổi Tăng ca ---------- */
  var TT = 'Trạng thái (Có mặt/Vắng/Về sớm)';
  var dd = cua('DiemDanh');
  var coMat = function (r) { return /Có mặt/.test(r[TT] || ''); };
  var DOI = ['Quản lý nhà thầu', 'Đội cơ động', 'Đội khu vực'];
  /* tăng ca: trên app, điểm danh đã có dòng "Tăng ca" (8 giờ = 1 công); máy chủ đọc thẳng bảng TangCa đã duyệt — hai cách cho cùng số */
  var tcBang = D.TangCa && !dd.some(function (x) { return x['Buổi'] === 'Tăng ca'; }) ? cua('TangCa').filter(function (x) { return x['Trạng thái duyệt'] === 'Đã duyệt'; }) : null;
  F.nhanLuc = { doi: DOI.map(function (doi) {
    var r = dd.filter(function (x) { return x['Đội'] === doi; });
    return { doi: doi, sang: r.filter(function (x) { return x['Buổi'] === 'Sáng' && coMat(x); }).length, chieu: r.filter(function (x) { return x['Buổi'] === 'Chiều' && coMat(x); }).length,
      congCa: r2(r.filter(function (x) { return x['Buổi'] !== 'Tăng ca'; }).reduce(function (a, x) { return a + num(x['Công']); }, 0)),
      tangCa: tcBang ? r2(tcBang.filter(function (x) { return x['Đội'] === doi; }).reduce(function (a, x) { return a + num(x['Số giờ']); }, 0) / 8)
        : r2(r.filter(function (x) { return x['Buổi'] === 'Tăng ca'; }).reduce(function (a, x) { return a + num(x['Công']); }, 0)) }; }) };
  var NL = F.nhanLuc;
  NL.sang = NL.doi.reduce(function (a, x) { return a + x.sang; }, 0); NL.chieu = NL.doi.reduce(function (a, x) { return a + x.chieu; }, 0);
  NL.congCa = r2(NL.doi.reduce(function (a, x) { return a + x.congCa; }, 0)); NL.tangCa = r2(NL.doi.reduce(function (a, x) { return a + x.tangCa; }, 0));
  NL.cong = r2(NL.congCa + NL.tangCa); NL.chenh = r2(NL.cong - F.congHD);
  var vg = {}; dd.filter(function (x) { return (x['Buổi'] === 'Sáng' || x['Buổi'] === 'Chiều') && !coMat(x); }).forEach(function (x) {
    var k = x['Họ tên'] || x['Mã CN']; var o = vg[k] = vg[k] || { ten: k, doi: x['Đội'], buoi: [], tt: [], ly: [] };
    o.buoi.push(String(x['Buổi']).toLowerCase()); if (x[TT] && x[TT] !== 'Vắng' && o.tt.indexOf(x[TT]) < 0) o.tt.push(x[TT]); if (x['Lý do'] && o.ly.indexOf(x['Lý do']) < 0) o.ly.push(x['Lý do']); });
  NL.vang = Object.keys(vg).map(function (k) { var o = vg[k]; o.khi = o.buoi.length >= 2 ? 'cả ngày' : o.buoi[0]; o.chu = o.ten + ' (' + [o.khi].concat(o.tt, o.ly).join(', ') + ')'; return o; });
  var coTen = function (b) { var s = {}; dd.filter(function (x) { return x['Buổi'] === b; }).forEach(function (x) { s[x['Mã CN'] || x['Họ tên']] = 1; }); return Object.keys(s).length; };
  NL.thieuDB = F.congHD === 20 ? 0 : Math.max(0, 31 - Math.max(coTen('Sáng'), coTen('Chiều')));

  /* ---------- 2. ĐỘI KHU VỰC: theo cụm ---------- */
  var vtAp = (C.vitri || []).filter(function (v) { return v.ap === 'Có' && v.cum; });
  var cums = []; vtAp.forEach(function (v) { if (cums.indexOf(v.cum) < 0) cums.push(v.cum); });
  cums.sort(function (a, b) { return String(a).localeCompare(String(b), 'vi', { numeric: true }); });
  var hn = cua('ViecHangNgay'); var tuoi = cua('Tuoi');
  var ttCum = function (ma, c) { var r = hn.filter(function (x) { return x['Mã việc'] === ma && x['Cụm'] === c; }); if (!r.length) return ''; return r.some(function (x) { return x['Trạng thái'] === 'Xong'; }) ? 'xong' : 'mot'; };
  var tuoiCum = function (c) { var vs = vtAp.filter(function (v) { return v.cum === c; }).map(function (v) { return v.ma; });
    var t = tuoi.filter(function (x) { return vs.indexOf(x['Mã vị trí']) >= 0; });
    return { tong: vs.length, da: t.filter(function (x) { return /Đã tưới|Xong/.test(x['Trạng thái'] || ''); }).length, mua: t.filter(function (x) { return /mưa|Không cần/i.test(x['Trạng thái'] || ''); }).length, chua: t.filter(function (x) { return /Chưa tưới/.test(x['Trạng thái'] || ''); }).length }; };
  F.khuVuc = { cum: cums.map(function (c) { var t = tuoiCum(c); return { cum: c, vs: ttCum('DV10', c), nc: ttCum('DV11', c), tuoi: t, tuoiXong: t.tong && t.da + t.mua >= t.tong }; }) };
  var KV = F.khuVuc; var pt = function (a, b) { return b ? Math.round(a / b * 100) : 0; };
  /* nhổ cỏ: ghi theo vị trí thực làm — khối lượng là số vị trí, không tính % (dòng cũ chỉ có cụm Xong thì tính cả cụm) */
  var ncVT = {}, ncCa = [];
  hn.filter(function (x) { return x['Mã việc'] === 'DV11'; }).forEach(function (x) { var ds = String(x['Mã vị trí'] || '').split('|').map(function (t) { return t.trim(); }).filter(String);
    if (ds.length) ds.forEach(function (m) { ncVT[m] = 1; });
    else if (x['Trạng thái'] === 'Xong') { if (ncCa.indexOf(x['Cụm']) < 0) ncCa.push(x['Cụm']); vtAp.filter(function (v) { return v.cum === x['Cụm']; }).forEach(function (v) { ncVT[v.ma] = 1; }); } });
  var tenV = function (m) { var v = (C.vitri || []).filter(function (y) { return y.ma === m; })[0]; return v ? v.ten : m; };
  var ncDs = ncCa.map(function (c) { return 'cả cụm ' + tenCum_(c); }).concat(chiTietVT_(Object.keys(ncVT).filter(function (m) { var v = vtAp.filter(function (y) { return y.ma === m; })[0]; return !v || ncCa.indexOf(v.cum) < 0; }), C.vitri, tenV));
  ['vs'].forEach(function (k) { var x = KV.cum.filter(function (c) { return c[k] === 'xong'; }).length, m = KV.cum.filter(function (c) { return c[k] === 'mot'; }).length;
    KV[k] = { xong: x, mot: m, tong: cums.length, pt: pt(x, cums.length), coLam: x + m > 0 }; });
  KV.nc = { soVT: Object.keys(ncVT).length, ds: ncDs, coLam: Object.keys(ncVT).length > 0 };
  var tT = KV.cum.reduce(function (a, c) { return a + c.tuoi.tong; }, 0), tD = KV.cum.reduce(function (a, c) { return a + c.tuoi.da; }, 0), tM = KV.cum.reduce(function (a, c) { return a + c.tuoi.mua; }, 0);
  KV.tuoi = { da: tD, mua: tM, tong: tT, pt: pt(tD + tM, tT), coLam: tD + tM > 0 };

  /* ---------- 3. ĐỊNH KỲ: số vị trí trong ngày, lũy kế kỳ ---------- */
  var ttTick = function (r) { return r['Trạng thái'] || 'Xong'; }; var ngTick = function (r) { return String(r['Ngày xong'] || r['Ngày'] || '').slice(0, 10); };
  var tk = (D.TickDinhKy || []).filter(function (r) { return !nb(r); });
  var tkN = tk.filter(function (r) { return ngTick(r) === ngay || (ttTick(r) === 'Đang làm' && String(r['Ngày']).slice(0, 10) === ngay); });
  var maDK = []; tkN.forEach(function (r) { if (maDK.indexOf(r['Mã việc']) < 0) maDK.push(r['Mã việc']); });
  var demVT = function (rows) { var s = {}; rows.forEach(function (r) { s[r['Mã vị trí']] = 1; }); return Object.keys(s).length; };
  F.dinhKy = maDK.map(function (ma) { var r1 = tkN.filter(function (r) { return r['Mã việc'] === ma; });
    var tong = (C.tongDK || {})[ma] || 0; var lk = demVT(tk.filter(function (r) { return r['Mã việc'] === ma && ttTick(r) === 'Xong' && ngTick(r) <= ngay; }));
    var ng = []; r1.forEach(function (r) { if (r['Người tick'] && ng.indexOf(r['Người tick']) < 0) ng.push(r['Người tick']); });
    return { ma: ma, ten: (C.tenViec || {})[ma] || ma, xN: demVT(r1.filter(function (r) { return ttTick(r) === 'Xong'; })), dN: demVT(r1.filter(function (r) { return ttTick(r) === 'Đang làm'; })),
      lk: tong ? Math.min(lk, tong) : lk, tong: tong, pt: tong ? pt(Math.min(lk, tong), tong) : null, nguoi: ng,
      vt: chiTietVT_(r1.filter(function (r) { return ttTick(r) === 'Xong'; }).map(function (r) { return r['Mã vị trí']; }), C.vitri, function (m) { return tenVT(m); }).join(' · '),
      md: (function () { var o = {}; r1.filter(function (r) { return ttTick(r) === 'Xong'; }).forEach(function (r) { mdTick_(r).forEach(function (m) { (o[m] = o[m] || {})[r['Mã vị trí']] = 1; }); }); Object.keys(o).forEach(function (m) { o[m] = Object.keys(o[m]).length; }); return o; })(),
      vtDang: chiTietVT_(r1.filter(function (r) { return ttTick(r) === 'Đang làm'; }).map(function (r) { return r['Mã vị trí']; }), C.vitri, function (m) { return tenVT(m); }).join(' · ') }; }).filter(function (x) { return x.xN || x.dN; })
    .sort(function (a, b) { return b.xN - a.xN; });
  F.dinhKy.forEach(function (x) { x.mdChu = Object.keys(x.md || {}).map(function (m) { return m.toLowerCase() + ' ' + x.md[m]; }).join(', '); });
  F.dinhKyTong = F.dinhKy.reduce(function (a, x) { return a + x.xN; }, 0);

  /* ---------- 4. VẬN CHUYỂN, NƯỚC, VƯỜN ƯƠM ---------- */
  var vc = cua('VanChuyen'); var vcT = {}; vc.forEach(function (r) { var k = r['Loại hàng'] || r['Nhóm'] || 'Khác'; vcT[k] = (vcT[k] || 0) + num(r['Số chuyến']); });
  F.vanChuyen = { tong: vc.reduce(function (a, r) { return a + num(r['Số chuyến']); }, 0), theoLoai: vcT,
    racCatTia: vc.filter(function (r) { return r['Nhóm'] === 'Rác cắt tỉa'; }).reduce(function (a, r) { return a + num(r['Số chuyến']); }, 0) };
  var dungNuoc = function (ma) { /* cùng quy tắc với màn Đồng hồ nước: bỏ ngày Hỏng, Đầu kỳ là mốc, Thay mới cộng phần đồng hồ cũ, Không bơm = 0 */
    var rows = (D.DongHoNuoc || []).filter(function (x) { return x['Mã đồng hồ'] === ma; }).sort(function (a, b) { return (String(a['Ngày']) + (a['Giờ ghi'] || '')).localeCompare(String(b['Ngày']) + (b['Giờ ghi'] || '')); });
    var o = {}, truoc = null; rows.forEach(function (x) { var tt = x['Trạng thái'] || ''; var s = x['Chỉ số']; var v = +String(s).replace(/[^\d.]/g, ''); var n = String(x['Ngày']).slice(0, 10);
      if (tt === 'Hỏng' || s === '' || s == null || !isFinite(v) || String(s).replace(/[^\d]/g, '') === '') return;
      if (tt === 'Đầu kỳ') { truoc = v; return; }
      if (tt === 'Thay mới') { var cu = +x['Chỉ số cuối đồng hồ cũ']; if (truoc != null && isFinite(cu) && x['Chỉ số cuối đồng hồ cũ'] !== '' && cu >= truoc) o[n] = r2((o[n] || 0) + cu - truoc); truoc = v; return; }
      if (truoc != null) o[n] = tt === 'Không bơm' ? (o[n] || 0) : r2((o[n] || 0) + Math.max(0, v - truoc)); truoc = v; });
    return o; };
  var homTruoc = (function () { var x = new Date(ngay + 'T12:00:00'); x.setDate(x.getDate() - 1); return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); })();
  F.nuoc = {}; ['DH01', 'DH02'].forEach(function (ma) { var t = dungNuoc(ma); F.nuoc[ma] = { dung: t[ngay] != null ? t[ngay] : null, truoc: t[homTruoc] != null ? t[homTruoc] : null, hong: dhHongTu_(D.DongHoNuocTT || D.DongHoNuoc, ma, ngay) }; });
  var vu = cua('VuonUom').filter(function (r) { return r['Vườn ươm'] !== 'Vườn ươm cây nội thất'; });
  F.vuonUom = { uom: vu.filter(function (r) { return r['Loại ghi'] === 'Ươm vào'; }).reduce(function (a, r) { return a + num(r['Số lượng']); }, 0),
    xuat: vu.filter(function (r) { return r['Loại ghi'] === 'Xuất vườn'; }).reduce(function (a, r) { return a + num(r['Số lượng']); }, 0), ghi: vu.length, cham: [] };
  vu.filter(function (r) { return r['Loại ghi'] === 'Chăm sóc'; }).forEach(function (r) { String(r['Việc'] || '').split('|').map(function (x) { return x.trim().toLowerCase(); }).filter(String).forEach(function (x) { if (F.vuonUom.cham.indexOf(x) < 0) F.vuonUom.cham.push(x); }); });

  /* ---------- 5. PHUN, BÓN (theo sản phẩm; bón tách nhóm cây; kg) ---------- */
  var LPB = 'Loại (Phun thuốc/Phun phân bón lá/Bón gốc)';
  var nk = (D.NhatKyPhunBon || []).filter(function (r) { return String(r['Ngày giờ']).slice(0, 10) === ngay && !nb(r); });
  var maNK = {}; nk.forEach(function (n) { maNK[n['Mã NK']] = n; });
  var ct = (D.NhatKyPhunBonChiTiet || []).filter(function (c) { return maNK[c['Mã NK']]; });
  var dvC = function (u) { u = String(u || '').trim(); return /^ml$/i.test(u) ? 'ml' : u; };
  var gop = function (bon) { var g = {}; ct.forEach(function (c) { var n = maNK[c['Mã NK']]; if ((n[LPB] === 'Bón gốc') !== bon) return;
      var k = c['Sản phẩm'] + '|' + dvC(c['ĐVT']) + (bon ? '|' + (n['Nhóm cây'] || '') : '');
      var x = g[k] = g[k] || { sp: c['Sản phẩm'], dvt: dvC(c['ĐVT']), nhom: bon ? (n['Nhóm cây'] || '') : '', tong: 0, binh: 0, lieu: [], viec: [], vt: 0 };
      x.tong += num(c['Tổng lượng']); x.binh += num(n['Số bình']);
      var l = c['Liều / bình'] ? num(c['Liều / bình']) + ' ' + dvC(c['ĐVT']) : ''; if (l && x.lieu.indexOf(l) < 0) x.lieu.push(l);
      var vv = [n[LPB] === 'Phun phân bón lá' ? 'Bón lá' : n[LPB] === 'Bón gốc' ? 'Bón' : 'Phun', n['Nhóm cây']].filter(String).join(' '); if (x.viec.indexOf(vv) < 0) x.viec.push(vv);
      x.vt += String(n['Mã vị trí'] || '').split('|').filter(function (v) { return v.trim(); }).length; });
    return Object.keys(g).map(function (k) { var x = g[k]; x.tong = /^(ml|g)$/i.test(x.dvt) ? Math.round(x.tong) : Math.round(x.tong * 10) / 10; x.binh = Math.round(x.binh * 2) / 2; return x; }); };
  F.vatTu = { phun: gop(false), bon: gop(true),
    soBinh: Math.round(nk.filter(function (n) { return n[LPB] !== 'Bón gốc'; }).reduce(function (a, n) { return a + num(n['Số bình']); }, 0) * 2) / 2 };
  /* 21/12: dung tích bình theo dữ liệu đã ghi (bình 16 L trước đây, 20 L từ 21/12) — không in cố định 16 L */
  var theoV = {}; var nuoc = 0; nk.filter(function (n) { return n[LPB] !== 'Bón gốc'; }).forEach(function (n) { var V = num(n['Dung tích bình (L)']) || 16; theoV[V] = (theoV[V] || 0) + num(n['Số bình']);
    nuoc += n['Tổng nước (L)'] !== '' && n['Tổng nước (L)'] != null ? num(n['Tổng nước (L)']) : num(n['Số bình']) * V; });
  var lamTron = function (x) { return String(Math.round(x * 2) / 2).replace('.', ','); };
  F.vatTu.theoV = theoV; F.vatTu.nuoc = Math.round(nuoc);
  F.vatTu.binhChu = Object.keys(theoV).sort(function (x, y) { return x - y; }).filter(function (V) { return theoV[V] > 0; }).map(function (V) { return lamTron(theoV[V]) + ' bình ' + String(V).replace('.', ',') + ' L'; }).join(' + ') + (nuoc ? ' · ' + Math.round(nuoc) + ' lít nước' : '');

  /* ---------- 6. PHIẾU, PHÁT SINH, NHẮC NHỞ, PHẢN ÁNH KHÁCH ---------- */
  var ph = (D.Phieu || []).filter(function (p) { return !nb(p) && ['Giờ tạo', 'Giờ nhận', 'Giờ xong', 'Giờ báo xong', 'Giờ duyệt'].some(function (k) { return String(p[k] || '').slice(0, 10) === ngay; }); });
  F.phieu = ph.map(function (p) { return { ma: p['Mã phiếu'], loai: p['Loại lỗi'] || p['Loại'] || '', moTa: p['Mô tả'] || '', viTri: tenVT(p['Mã vị trí'], p['Vị trí khác']), trangThai: p['Trạng thái'] || '', giao: p['Giao cho'] || '',
    xong: /Báo xong|Đã duyệt/.test(p['Trạng thái'] || '') }; });
  F.phatSinh = cua('ViecPhatSinh').map(function (r) { var lo = String(r['Loại việc'] || '').trim(), mt = String(r['Mô tả'] || '').trim(); /* 30/12: ghi đủ loại việc, vị trí, khối lượng (màn mới để trống Mô tả) */
    var moTa = [lo, mt && mt !== lo ? mt : '', tenVT(r['Mã vị trí'], r['Vị trí khác']) || '', String(r['Khối lượng'] || '').trim()].filter(String).join(' · ');
    return { moTa: moTa, nguoi: num(r['Số người']), gio: num(r['Số giờ']), doi: r['Đội'] || '', ai: r['Người ghi'] || '' }; });
  F.khoKhan = cua('KhoKhan').map(function (r) { return { loai: r['Loại'] || '', moTa: r['Mô tả'] || '', xong: r['Trạng thái'] === 'Đã xử lý' }; });
  F.nhacNho = cua('NhacNho').map(function (r) { return { nguon: r['Nguồn'] || '', noiDung: r['Nội dung'] || '', xong: r['Trạng thái'] === 'Đã xong', khach: /khách|phàn nàn|complain|guest/i.test(r['Nội dung'] || '') }; });

  /* ---------- 7. TỪNG VIỆC TRONG KẾ HOẠCH NGÀY: luôn có khối lượng ---------- */
  var gv = cua('GiaoViecNgay').filter(function (r) { return r['Đội'] !== 'Nội bộ'; });
  var soNg = function (r) { return num(r['Số người thực']) || String(r['Người'] || '').split(/\s*,\s*/).filter(String).length; };
  var KL = function (r) {
    var m = String(r['Mã nguồn'] || ''); var p = m.split(':'); var loai = p[0], ma = p[1] || '';
    if (loai === 'DK') { var x = F.dinhKy.filter(function (y) { return y.ma === ma; })[0];
      if (x) return { chu: x.xN + ' vị trí xong' + (x.dN ? ' · ' + x.dN + ' đang làm' : '') + (x.tong ? ' · lũy kế ' + x.lk + '/' + x.tong : ''), so: x.xN, dv: 'vị trí' };
      return { chu: r['Tiến độ'] ? 'đang làm ~' + num(r['Tiến độ']) + '%' : 'chưa ghi vị trí', so: 0, dv: 'vị trí' }; }
    if (loai === 'HN') {
      if (ma === 'DV11') return { chu: KV.nc.soVT ? KV.nc.soVT + ' vị trí: ' + KV.nc.ds.join(' · ') : 'chưa ghi vị trí', so: KV.nc.soVT, dv: 'vị trí', tuDong: KV.nc.soVT ? 'Xong' : 'Chưa làm' };
      if (ma === 'DV10') { var k = KV.vs; return { chu: k.xong + '/' + k.tong + ' cụm xong (' + k.pt + '%)' + (k.mot ? ' · ' + k.mot + ' cụm một phần' : ''), so: k.pt, dv: '%', tuDong: k.tong ? (k.xong >= k.tong ? 'Xong' : k.coLam ? 'Làm một phần' : 'Chưa làm') : '' }; }
      if (ma === 'DV09') return { chu: (KV.tuoi.da + KV.tuoi.mua) + '/' + KV.tuoi.tong + ' vị trí (' + KV.tuoi.pt + '%)' + (KV.tuoi.mua ? ' · ' + KV.tuoi.mua + ' mưa không cần tưới' : ''), so: KV.tuoi.pt, dv: '%', tuDong: KV.tuoi.tong ? (KV.tuoi.pt >= 100 ? 'Xong' : KV.tuoi.coLam ? 'Làm một phần' : 'Chưa làm') : '' };
      if (ma === 'DV12') { var mo = function (k, t) { var x = F.nuoc[k]; if (x.hong && x.dung == null) return t + ' đang hỏng từ ' + x.hong.slice(8, 10) + '/' + x.hong.slice(5, 7) + ', chờ sửa'; return t + ' ' + (x.dung == null ? 'chưa có số' : x.dung + ' m³') + (x.truoc != null ? ' (hôm trước ' + x.truoc + ')' : ''); };
        return { chu: mo('DH01', 'ĐH1') + ' · ' + mo('DH02', 'ĐH2'), so: (F.nuoc.DH01.dung || 0) + (F.nuoc.DH02.dung || 0), dv: 'm³' }; }
      if (ma === 'DV17') { var VU = F.vuonUom; var t = [VU.cham.length ? VU.cham.join(', ') : '', VU.uom ? 'ươm ' + VU.uom + ' cây' : '', VU.xuat ? 'xuất ' + VU.xuat + ' cây' : ''].filter(String);
        return { chu: t.length ? t.join(' · ') : 'chưa ghi', so: VU.uom + VU.xuat, dv: 'cây', tuDong: VU.ghi ? 'Xong' : '' }; }
      if (ma === 'CN04') return { chu: F.vanChuyen.tong + ' chuyến' + (F.vanChuyen.racCatTia ? ' (rác cắt tỉa ' + F.vanChuyen.racCatTia + ')' : ''), so: F.vanChuyen.tong, dv: 'chuyến', tuDong: F.vanChuyen.tong ? 'Xong' : '' };
    }
    if (loai === 'P') { var q = (D.Phieu || []).filter(function (y) { return y['Mã phiếu'] === ma; })[0]; return { chu: 'phiếu ' + (q ? q['Trạng thái'] : ''), so: 1, dv: 'phiếu' }; }
    var n = soNg(r); return { chu: n ? n + ' người' + (r['Tiến độ'] && r['Trạng thái'] !== 'Xong' ? ' · ~' + num(r['Tiến độ']) + '%' : '') : '—', so: n, dv: 'người' };
  };
  F.viec = gv.map(function (r) { var kl = KL(r); var tt = kl.tuDong || r['Trạng thái'] || 'Chưa làm';
    var nguoi = String(r['Người'] || '').split(/\s*,\s*/).filter(String);
    return { ma: r['Mã'], doi: r['Đội'], ten: r['Nội dung'] || '', nguon: String(r['Mã nguồn'] || '').split(':')[0], maNguon: r['Mã nguồn'] || '', viTri: (function () { var m = String(r['Mã vị trí'] || '').split(/[|,]\s*/).filter(Boolean); return m.length ? tomTatVT_(m, C.vitri, tenVT) : tenHien_(r['Vị trí']); })(), nguoi: nguoi,
      trangThai: tt, lyDo: tt === 'Xong' ? '' : (r['Lý do'] === 'Khác' ? 'lý do: khác (chưa ghi rõ)' : (r['Lý do'] || '')), kl: kl }; });
  F.keHoach = { tong: F.viec.length, xong: F.viec.filter(function (v) { return v.trangThai === 'Xong'; }).length };
  return F;
}
if (typeof window !== 'undefined') window.tongHopNgay_ = tongHopNgay_;

/* 28/12: mục đích phun của một lần tick (DV04/05/06). Lượt phun cây bóng mát kỳ T01.2027 ghi trước 28/12 chưa có mục đích → Phòng bệnh (anh đã xác nhận) */
function mdTick_(r) { var s = String(r['Mục đích phun'] || '').trim(); if (s) return s.split(/\s*[,|]\s*/).filter(String);
  if (r['Mã việc'] === 'DV06' && r['Kỳ'] === 'T01.2027' && String(r['Ngày xong'] || r['Ngày'] || '').slice(0, 10) <= '2026-12-27') return ['Phòng bệnh']; return []; }
if (typeof window !== 'undefined') window.mdTick_ = mdTick_;
/* 27/12: ghi CỤ THỂ nơi đã làm (nhổ cỏ, việc định kỳ đã tick): gom theo khu; villa ghi đúng số villa theo từng mặt; Khu công cộng ghi tên từng vị trí */
function chiTietVT_(ma, goc, tenKhac) {
  goc = goc || []; var seen = {}; ma = (ma || []).filter(function (m) { if (!m || seen[m]) return false; seen[m] = 1; return true; });
  var vil = {}, vilT = [], kv = {}, kvT = [], khac = [];
  ma.forEach(function (m) { var v = goc.filter(function (y) { return y.ma === m; })[0]; if (!v) { khac.push(tenKhac ? tenKhac(m) : m); return; }
    var mv = String(v.kv || '').match(/^villa\s*0*(\d+)$/i);
    if (mv) { var mat = String(v.ten || '').replace(/\s*villa\s*$/i, '').trim().toLowerCase() || 'villa'; if (!vil[mat]) { vil[mat] = []; vilT.push(mat); } if (vil[mat].indexOf(+mv[1]) < 0) vil[mat].push(+mv[1]); return; }
    var k = laPublic_(v.cum) || laPublic_(v.kv) ? 'Khu công cộng' : tenHien_(v.kv || v.cum || ''); if (!kv[k]) { kv[k] = []; kvT.push(k); }
    var t = String(v.ten || ''); if (k === 'Hotel' && t.length > k.length + 1 && t.slice(-k.length - 1).toLowerCase() === ' ' + k.toLowerCase()) t = t.slice(0, -k.length - 1);
    if (kv[k].indexOf(t) < 0) kv[k].push(t); });
  var out = kvT.map(function (k) { var ds = kv[k]; return ds.length === 1 && ds[0] === k ? k : k + ': ' + ds.join(', '); });
  if (vilT.length) out.push('Villa: ' + vilT.map(function (mat) { return mat + ' villa ' + vil[mat].sort(function (a, b) { return a - b; }).join(', '); }).join('; '));
  return out.concat(khac);
}
/* 25/12: tóm tắt nơi làm từ mã vị trí (dùng chung app + máy chủ): Khu công cộng liệt kê tên từng vị trí đã chọn; cụm khác giữ cách cũ (≤3 khu ghi tên, nhiều hơn ghi số khu) */
function laPublic_(c) { return /^public$/i.test(String(c || '').trim()); }
function tenCum_(c) { return laPublic_(c) ? 'Khu công cộng' : c; }
function tenHien_(s) { return String(s == null ? '' : s).replace(/\bPublic\b/g, 'Khu công cộng'); }
function tomTatVT_(ma, goc, tenKhac) {
  var chon = {}; (ma || []).forEach(function (m) { chon[m] = 1; }); goc = goc || [];
  var cums = []; goc.forEach(function (v) { if (chon[v.ma] && cums.indexOf(v.cum) < 0) cums.push(v.cum); });
  var khac = (ma || []).filter(function (m) { return !goc.some(function (v) { return v.ma === m; }); });
  var t = cums.map(function (c) { var tat = goc.filter(function (v) { return v.cum === c; }); var co = tat.filter(function (v) { return chon[v.ma]; }); var ten = tenCum_(c);
    if (co.length === tat.length) return ten + ' (cả cụm)';
    if (laPublic_(c)) return ten + ': ' + co.map(function (v) { return v.ten; }).join(', ');
    var kv = []; co.forEach(function (v) { if (kv.indexOf(v.kv) < 0) kv.push(v.kv); });
    return kv.length <= 3 ? kv.map(tenHien_).join(', ') : ten + ': ' + kv.length + ' khu'; });
  return t.concat(khac.map(function (m) { return tenKhac ? tenKhac(m) : m; })).join(' · ');
}
