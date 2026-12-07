# GreenLog · Giai đoạn 2 (Supabase) · Báo cáo 07/12/2026

## 1. Rà soát hệ thống hiện tại (0.6.0)
- Nguồn dữ liệu: 2 Google Sheet — GreenLog_DuLieuVanHanh (dữ liệu vận hành) và GreenLog_DuLieuNen (danh mục). Tổng 159 trang, 4.291 dòng có dữ liệu (07/12 02:10).
- Máy chủ: Apps Script `GreenLog_MayChu.gs` (≈2.000 dòng). Mọi đọc/ghi trang vận hành đi qua 4 hàm: `bang_`, `ghiLo_`, `capNhat_`, `xoaDong_`.
- Lệnh: đọc (`khoiDong`, `docNhieu`), ghi chung (`ghi`, `ghiNhieu`, `sua`, `xoa`, `thayNhom`), ghi nghiệp vụ (`diemDanh.*`, `dinhKy.luu`, `phieu.*`, `congNhan.*`, `vanChuyen.gui`, `hoanTac`), AI, thông báo, link việc, khách xem.
- Xác thực: Google ID token → máy chủ cấp mã phiên 60 ngày (Script Properties). Quyền: PhanQuyenMacDinh + PhanQuyen + UyQuyen theo phân hệ (Không thấy/Xem/Ghi/Duyệt), lọc riêng tư (GhiChu), khách chỉ xem.
- Ảnh: app gửi ảnh nén dạng data URL → máy chủ lưu Google Drive (FOLDER_ANH), Sheet giữ đường dẫn.
- Offline: IndexedDB `greenlog` (hàng đợi `hang`, bản đọc `nho`), mỗi lệnh ghi có mã `cid`, máy chủ bỏ qua mã đã nhận 6 giờ.
- Tự động: trigger `moiPhut` (nhắc việc, báo cáo, thông báo đẩy/Zalo/Telegram).

## 2. Sao lưu, điểm khôi phục
- Mã nguồn: nhánh `saoluu-truoc-gd2-supabase` (= 0.6.0).
- DuLieuNen: bản sao `SAOLUU_GD2_2026-12-07_GreenLog_DuLieuNen`.
- Toàn bộ 159 trang: `GreenLog_Supabase_20261207-0215.json.gz` trong 04_SaoLuu (đã đọc lại, khớp 159/159).
- Google Sheet vận hành KHÔNG bị sửa trong toàn bộ giai đoạn này.

## 3. Cơ sở dữ liệu Supabase (dự án greenlog, Singapore, Postgres 17)
- `supabase/001_greenlog.sql`, `002_cau_hinh_bang.sql` (chạy lại an toàn).
- Schema `gl` không mở ra API; RLS bật trên mọi bảng; chỉ gọi được các hàm `gl_*`.
- Mỗi trang = một bảng: `khoa` (mã duy nhất), `stt`, `du_lieu` jsonb (đúng tên cột), `ngay` (tự tách), `nguon`, `da_xoa`, `phien_ban`, `tao_luc/sua_luc/sua_boi`. Index theo stt, ngày, GIN nội dung.
- Lịch sử sửa/xóa: `gl.lich_su` (trigger). Idempotent: `gl.lenh` (cid). Kỳ công 20→19: `gl.ky_cong()`. Múi giờ Asia/Ho_Chi_Minh.
- Khóa: khóa công khai (publishable) trong app; khóa máy chủ chỉ trong Script Properties, Supabase giữ mã băm SHA-256. Không có secret/service key/mật khẩu nào trong GitHub hay app.

## 4. Chuyển đổi, đối chiếu
- `chuyenSupabase()`: chạy lại an toàn (cùng dòng Sheet → cùng khóa, dòng không còn → xóa mềm), tự nối tiếp nếu quá 5 phút.
- Lần 1 (07/12 02:10–02:13): 159 trang, 4.291 dòng. Đối chiếu số dòng + mã băm nội dung: lệch 0/159.
- Đối chiếu trực tiếp kết quả app đọc (10 bảng: DiemDanh 347, TangCa 171, Phieu 13, VanChuyen 9, Hop 2, NhacNho 3, BaoTriPH 9…): trùng từng dòng.
- Đồng bộ bổ sung: 6 giờ/lần (`dinhKySupabase`: đồng bộ Sheet → Supabase rồi sao lưu).

## 5. Hiệu năng đo thật (máy anh, 07/12 ~02:20, 6 bảng / 540 dòng)
| Thao tác | Apps Script + Sheet | Supabase |
|---|---|---|
| Đọc tuần tự (5 lần) | 3,2 – 4,9 giây | 0,16 – 0,31 giây |
| 6 người đọc cùng lúc | 2,6 – 6,4 giây (xong hết 6,4 s) | 0,20 – 0,39 giây (xong hết 0,4 s) |
| 30 yêu cầu cùng lúc | chưa đo (giới hạn ~30 việc) | xong hết 0,8 giây, 0 lỗi |

## 6. Bảo mật đã kiểm
- Gọi hàm máy chủ sai khóa → "Sai khóa máy chủ". Phiên sai → HET_PHIEN. Đọc bảng trực tiếp → 404. Hàm nội bộ → 404.

## 7. Bản thử `/sb/`
- Dùng chính mã 0.6.0, thêm `sb/sb-shim.js`: tách bộ nhớ (glsb_*, IndexedDB greenlog_sb), đọc thẳng Supabase, lệnh khác gửi máy chủ kèm `kho:'sb'` → máy chủ đọc ghi Supabase, không gửi thông báo, không đụng Sheet.
- Tự khóa: nếu máy chủ chưa có chế độ Supabase thì không gửi bất kỳ lệnh nào.
- Kiểm thử tự động: 21/21 (lớp lưu trữ + chuyển đổi + sao lưu/khôi phục trên Postgres cục bộ), 47/47 máy chủ cũ, bản thử tách bộ nhớ/khóa an toàn.

## 7b. Cập nhật 07/12 sáng (sau khi anh duyệt)
- Máy chủ Apps Script Phiên bản 7 (06:13), cùng đường dẫn. Bản chính thức kiểm lại vẫn đọc ghi Sheet bình thường.
- `003_ghi.sql`: ghi / ghi nhiều / sửa / xóa / hoàn tác chạy thẳng trong Supabase, cùng quy tắc máy chủ cũ
  (quyền phân hệ, bắt buộc ảnh, khóa họp, tự điền người/giờ/ngày, mã số tự tăng có khóa chống trùng, chỉ xóa dòng mình trong ngày,
  sửa có lý do → NhatKyThayDoi, chống gửi trùng theo cid, hoàn tác 2 phút). 40/40 kiểm thử, trong đó so khớp dòng điền với máy chủ cũ.
- Sửa lỗi đọc khi `loc = null` (thấy khi chạy thật, đã có kiểm thử).
- Đo thật trên `/sb/` (máy anh):
  | Thao tác | Qua Apps Script | Thẳng Supabase |
  |---|---|---|
  | Ghi 1 dòng | 3,0 – 3,6 s | 0,31 s |
  | Sửa | 3,5 s | 0,73 s |
  | Xóa | 3,0 – 7,5 s | 0,35 s |
  | Hoàn tác | 3,1 s | 0,30 s |
  | 6 người cùng tạo phiếu | — | xong hết 0,30 s, 6 mã phiếu không trùng |
  | Màn đọc của app (15 lần đọc khi mở) | 1,5 – 4,9 s | 0,13 – 0,32 s |
- Gửi trùng cùng cid → 1 dòng. Google Sheet vận hành: 9 dòng trước và sau mọi lần thử.

## 7c. Mở app (07/12 ~06:50)
- Bản thử giữ danh mục + thông tin tài khoản lần trước trên máy, máy chủ cập nhật ngầm; kết quả kiểm tra máy chủ nhớ 11 giờ.
- Đo thật trên máy anh, từ lúc mở trang tới khi hiện đủ Tổng quan: bản chính thức 11,9 s · bản thử Supabase 0,87 s.
- Lịch tự động 6 giờ đã chạy thật lúc 06:22–06:25 (161 trang) → đồng bộ bổ sung hoạt động.
- Mất mạng (giả lập): lưu khi mất mạng trả kết quả ngay, nằm trong hàng đợi riêng của bản thử, còn nguyên sau khi đóng mở app, có mạng lại thì tự gửi thẳng Supabase đúng mã chống trùng.

## 8. Chưa xong / cần duyệt
- Danh mục DuLieuNen vẫn do Apps Script tính (chạy ngầm, không chặn màn hình).
- Lệnh nghiệp vụ (điểm danh, định kỳ, phiếu, vận chuyển…) và lưu ảnh mới vẫn qua Apps Script (đã ghi vào Supabase, chưa nhanh hơn).
- Thông báo khi ghi thẳng Supabase (bản chính thức cần) — dùng pg_net gọi Apps Script; chưa làm.
- Kiểm thử theo từng vai trò trên `/sb/` (cần đăng nhập tài khoản từng người), mất mạng thật trên điện thoại, ảnh 200→500/ngày.

## 9. ĐÃ CHUYỂN CHÍNH THỨC (07/12/2026, theo lệnh anh "xử lý mọi thứ, kiểm tra cẩn thận và phát hành")
- Máy chủ Apps Script Phiên bản 8 (06:54): cờ chính thức, lưu ảnh riêng (`anh.luu`), thông báo qua hàng sự kiện Supabase (trigger mỗi phút),
  chốt thử nghiệm trên Supabase, tách năm không cần nữa, lịch sử thông báo đọc Supabase, `quayVeSheet()` dự phòng.
- App 0.7.0 (`js/sb.js`): đọc ghi thẳng Supabase khi máy chủ báo chính thức; ảnh gửi riêng 4 ảnh/lần rồi ghi dòng; mở app dùng danh mục lần trước.
- Trình tự: 06:57 dọn dữ liệu chạy thử (Phieu 6, VanChuyen 6) → 06:58–07:00 đồng bộ đủ 161 trang / 4.475 dòng →
  **07:00:25 bật chính thức** → 07:01–07:03 đồng bộ sau mốc (không đè dòng sửa trên Supabase) → đối chiếu 161 trang, 4.475 dòng, **lệch 0**
  → 07:05 sao lưu `GreenLog_Supabase_20261207-0705.json.gz`.
- Kiểm tra sau chuyển trên máy anh: app 0.7.0 đọc thẳng Supabase 0,16–0,27 s; ghi thẳng 0,18 s; app cũ (qua máy chủ) cũng đọc ghi Supabase (~2,9 s);
  hai đường thấy cùng dữ liệu. Google Sheet vận hành từ 07:00:25 chỉ còn là bản lưu, không nhận ghi mới.
- Sau chuyển: đồng bộ 6 giờ/lần KHÔNG kéo từ Sheet nữa (chỉ sao lưu Supabase → Drive, giữ 7 ngày).
- Quay lại Google Sheet khi cần: chạy `quayVeSheet()` → tạo file Sheet mới từ Supabase, trỏ máy chủ sang, tắt chính thức (file cũ giữ nguyên).
- Còn theo dõi: kiểm thử theo từng vai trò trên điện thoại thật, mất mạng thật, khối lượng ảnh 200–500/ngày, các lệnh nghiệp vụ (điểm danh, định kỳ, phiếu…) vẫn chạy qua máy chủ (đúng dữ liệu, chậm hơn ghi thẳng).
