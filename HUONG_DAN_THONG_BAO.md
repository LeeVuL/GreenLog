# GreenLog · Thông báo đẩy trên điện thoại (05/12/2026)

## Cách hoạt động
- Kênh: **Firebase Cloud Messaging (FCM)**, dự án `greenlog-516310`. Miễn phí, không giới hạn số tin.
- Máy chủ (Apps Script) gửi tin dạng "dữ liệu" → service worker trên điện thoại tự hiện thông báo → điện thoại reo theo cài đặt âm thanh của máy, hiện banner, màn hình khóa, kể cả khi đã tắt GreenLog.
- Bấm thông báo → mở đúng màn (phiếu, điểm danh…). Số tin chưa đọc hiện trên biểu tượng app (iPhone iOS 16.4+, máy tính; Android hiện chấm).
- Không hỏi máy chủ định kỳ: điện thoại chỉ nhận khi có tin. App chỉ gọi máy chủ khi mở màn Thông báo, khi bật/tắt, và 1 lần/ngày làm mới mã máy.

## Dữ liệu (tách riêng, dễ chuyển sang Supabase)
| Trang (Sheet vận hành) | Nội dung |
|---|---|
| `ThietBiThongBao` | Mã máy, Người, Token, Nền tảng, Trình duyệt, Đăng ký lúc, Lần cuối, Trạng thái (Đang nhận / Đã gỡ) |
| `CaiDatThongBao` | Người, Tắt (các loại người đó tắt), Giờ cập nhật |
| `ThongBaoLog` | + Mã tin, Loại, Link (lịch sử) |
Hai trang đầu tự tạo khi có người bật lần đầu. Không bảng nào đọc được qua `docNhieu` (chỉ qua lệnh `push.*`, mỗi người chỉ thấy của mình).
Khi sang Supabase: 3 bảng cùng cột, lệnh `push.dangKy / huy / caiDat / lichSu / thu` thành RPC, phần gửi FCM chạy trong Edge Function với cùng khóa dịch vụ.

## Quy tắc gửi
- Đúng người: người nhận lấy từ NguoiDung theo nhóm/đội như Zalo; chỉ gửi tới máy đang đăng nhập đúng người đó. Một máy chỉ thuộc 1 người — người khác đăng nhập máy đó thì máy chuyển sang người mới; đăng xuất thì gỡ.
- Không trùng: cùng người + cùng nội dung trong 10 phút chỉ gửi 1 lần (tin khẩn 100 giây để nhắc lại 2 phút/lần vẫn đi); 1 token chỉ nhận 1 lần; điện thoại bỏ qua tin trùng mã.
- Giờ yên lặng 21h–6h: chỉ tin Khẩn cấp (như cũ).
- Tắt theo loại: Phiếu giao việc, Điểm danh, Nhắc việc, Chờ duyệt/báo xong, Cảnh báo, Sự kiện, Báo cáo tổng hợp, Tin khác. Tin Khẩn cấp luôn gửi. Tắt chỉ ảnh hưởng thông báo app, Zalo/Telegram giữ như cũ.
- Mới: phiếu mức Trung bình/Thấp nay cũng reo trên app (không gửi Zalo, giữ như cũ); báo xong phiếu → Trưởng bộ phận nhận "chờ duyệt" trên app; link trong tin mở đúng phiếu.

## Việc Trưởng bộ phận cần làm một lần
1. **Khóa gửi tin (khuyên dùng)**: Firebase console → dự án greenlog-516310 → ⚙ Cài đặt dự án → **Tài khoản dịch vụ** → **Tạo khóa riêng tư mới** → tải tệp JSON.
   Mở Apps Script → ⚙ **Cài đặt dự án** → **Thuộc tính tập lệnh** → Thêm: tên `FCM_SA`, giá trị = dán toàn bộ nội dung tệp JSON → Lưu. Xóa tệp JSON trên máy sau khi dán.
   (Khóa chỉ nằm trên máy chủ, không bao giờ xuống điện thoại. Không đưa khóa này cho ai, kể cả Claude.)
2. Firebase console → ⚙ → **Cloud Messaging**: "Firebase Cloud Messaging API (V1)" phải là **Đã bật**.
3. Dán tệp `apps-script/GreenLog_MayChu.gs` mới vào Apps Script → Lưu → **Triển khai → Quản lý triển khai → ✏️ → Phiên bản mới → Triển khai** (link giữ nguyên).

## Kiểm thử trên điện thoại (bản thử)
- Trang chẩn đoán không cần đăng nhập: `https://leevul.github.io/GreenLog/beta/kiemtra-thongbao.html`
- Android (Chrome): mở `…/GreenLog/beta/` → đăng nhập → Thêm → 🔔 Thông báo → **Bật trên máy này** → **Gửi thông báo thử**. Thử thêm: khóa màn hình, tắt hẳn Chrome.
- iPhone (iOS 16.4+): Safari mở `…/GreenLog/beta/` → Chia sẻ → **Thêm vào MH chính** → mở từ biểu tượng → làm như trên.
- Đạt khi: máy reo, có banner, có trên màn hình khóa, khi app tắt vẫn nhận, bấm vào mở đúng màn, số trên biểu tượng tăng/giảm.
