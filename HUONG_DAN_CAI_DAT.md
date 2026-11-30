# GreenLog – Cài máy chủ thật (Trưởng bộ phận làm một lần, khoảng 20 phút)

Làm trên máy tính, đăng nhập Gmail levule15101994@gmail.com. Đăng nhập, cấp quyền và tạo mã đều do anh tự bấm. Xong 5 bước thì gửi Claude 2 dòng: **URL /exec** và **Client ID**.

## Bước 0. Kiểm tra danh sách người dùng
Mở file **GreenLog_DuLieuNen** → trang **NguoiDung**. Mỗi người phải có Gmail ở cột Gmail.
Hiện **Phan Văn Thìn chưa có Gmail** → điền Gmail của Thìn vào. Ai không có Gmail thì chưa đăng nhập được.

## Bước 1. Dán mã máy chủ
1. Mở https://script.google.com → **Dự án mới** → đặt tên **GreenLog**.
2. Mở tệp **GreenLog_MayChu.gs** (Claude gửi kèm, hoặc trong kho GitHub: thư mục `apps-script/`). Chọn tất cả, sao chép.
3. Trong Apps Script: xóa hết nội dung tệp `Code.gs` có sẵn, dán vào, bấm **Lưu** (biểu tượng đĩa).

## Bước 2. Tạo mã đăng nhập Gmail (Client ID)
1. Mở https://console.cloud.google.com → chọn hoặc tạo dự án **GreenLog**.
2. **API và dịch vụ → Màn hình xin phép OAuth** → **Bên ngoài** → tên ứng dụng GreenLog, email hỗ trợ là Gmail của anh → Lưu. Bấm **Xuất bản ứng dụng** để mọi người đăng nhập được.
3. **Thông tin xác thực → Tạo thông tin xác thực → Mã ứng dụng khách OAuth** → loại **Ứng dụng web**.
   - **Nguồn gốc JavaScript được phép**: `https://leevul.github.io`
4. Bấm **Tạo** → sao chép **Client ID** (dạng `....apps.googleusercontent.com`).

## Bước 3. Điền mã và khởi tạo
1. Trong Apps Script, bấm Ctrl+F tìm `function caiDat` → dán Client ID vào giữa hai dấu nháy ở dòng `CLIENT_ID: ''`. Có mã Gemini thì dán vào `GEMINI_KEY`. Đã tạo Gmail riêng cho GreenLog (Bước 6) thì điền vào `EMAIL_HOP_THU`. Chưa có thì để trống. Bấm **Lưu**.
2. Ở thanh trên, chọn hàm **khoiTaoTatCa** → **Chạy**.
3. Google hỏi quyền → **Xem xét quyền** → chọn Gmail của anh → **Nâng cao** → **Đi tới GreenLog (không an toàn)** → **Cho phép**. (Ứng dụng của chính anh nên Google báo vậy.)
4. Đợi 1–3 phút. Nhật ký hiện **XONG** là được. Trong thư mục 01_DuLieu có thêm file **GreenLog_DuLieuVanHanh**.
   Bước này cũng **đồng bộ danh mục** từ app lên Google Sheet (vị trí, đầu việc, lỗi cảnh quan, công nhân, danh mục cây, 24 cây chăm sóc đặc biệt, phân khu phụ trách, SOP). Các file được sao lưu vào 04_SaoLuu trước khi ghi. Dòng anh tự thêm trong Sheet không bị xóa.
   Nhật ký có dòng **MÃ KHÓA HỘP THƯ**: chép lại để dùng ở Bước 6.
   Nếu nhật ký có dòng ⚠ thì làm theo dòng đó rồi chạy lại **khoiTaoTatCa**.

## Bước 4. Triển khai
1. **Triển khai → Tùy chọn triển khai mới** → bánh răng → **Ứng dụng web**.
   - Thực thi bằng: **Tôi**
   - Người có quyền truy cập: **Bất kỳ ai**
2. Bấm **Triển khai** → sao chép **URL ứng dụng web** (kết thúc bằng `/exec`).

## Bước 5. Gửi Claude
Gửi **URL /exec** và **Client ID**. Claude điền vào app và đưa lên. Sau đó mọi người mở https://leevul.github.io/GreenLog/ → **Đăng nhập bằng Gmail**.

## Bước 6. Hộp thư sự kiện riêng của GreenLog (làm khi tiện, không bắt buộc ngay)
GreenLog **không đọc Gmail của anh**. GreenLog có hộp thư riêng: anh và Sales, F&B, Marketing tự chuyển tiếp email đặt tiệc tới đó.
1. Tạo một Gmail mới cho GreenLog (ví dụ greenlog.movenpickpq@gmail.com). Anh tự tạo và giữ mật khẩu.
2. Đăng nhập Gmail mới đó → https://script.google.com → **Dự án mới** → tên **GreenLog Hộp thư**.
3. Dán tệp **HopThu_GreenLog.gs**. Điền `URL` (link /exec ở Bước 4) và `KHOA` (mã khóa hộp thư ở Bước 3). Lưu.
4. Chọn hàm **caiHopThu** → **Chạy** → cho phép. Quyền này chỉ đọc hộp thư của chính Gmail GreenLog.
5. Quay lại dự án GreenLog chính: điền Gmail mới vào `EMAIL_HOP_THU` trong hàm caiDat → chạy **caiDat** rồi **caiHopThuSuKien**.
Mỗi giờ hộp thư gửi email mới về app, vào mục **Sự kiện → email chờ duyệt**.

---

## Thử nghiệm và dữ liệu thật
- Từ lúc nối máy chủ đến hết 19/12/2026: **thử nghiệm**. Đầu app có dòng "🧪 Đang thử nghiệm".
- Sáng **20/12/2026**: Thêm → **Chốt thử nghiệm**. App sao lưu toàn bộ dữ liệu thử nghiệm vào thư mục 04_SaoLuu, xóa số liệu ở các bảng anh chọn, giữ danh mục. Gõ chữ **CHỐT** để xác nhận. Xong thì nhập **tồn kho đầu kỳ** ngay trên màn đó.

## Khi danh mục trong app thay đổi
Claude cập nhật file danh mục chuẩn trên GitHub → anh chọn hàm **dongBoDanhMuc** → **Chạy**. Google Sheet khớp lại với app, có sao lưu trước.

## Khi Claude sửa máy chủ sau này
Claude gửi tệp **GreenLog_MayChu.gs** mới → anh dán đè vào Apps Script → **Lưu** → **Triển khai → Quản lý triển khai → ✏️ → Phiên bản: Mới → Triển khai**. Đường link /exec giữ nguyên, không cần gửi lại.
Nếu Claude dặn chạy **khoiTao04** (thêm trang, thêm cột) thì chọn hàm đó → **Chạy**.

## Mã thêm (khi cần)
| Mã | Dùng cho | Lấy ở đâu |
|---|---|---|
| GEMINI_KEY | Mầm hiểu câu hỏi, đọc ảnh sự kiện, phân tích triệu chứng | aistudio.google.com → Get API key |
| PLANTNET_KEY | AI nhận diện cây | my.plantnet.org → API key |
| ZALO_BOT_TOKEN | Nhắc việc qua Zalo | Bot GreenLogMVP |

Điền vào hàm **caiDat** → chọn **caiDat** → **Chạy**. Không cần triển khai lại.
