# GreenLog — Tiến độ chuyển đổi (Giai đoạn 1: Offline-first)

Cập nhật: 02/12/2026 ~02:30 · Nhánh phát triển: `phase1-offline` · Bản thử: https://leevul.github.io/GreenLog/beta/ (phiên bản `0.5.0-thu`)
Bản chính thức (https://leevul.github.io/GreenLog/) **chưa thay đổi** — vẫn là 0.4.40.

## 1. Xác minh nhận định kiểm toán
Đúng. Ở bản chính thức (js/api.js, `goiThat`): mọi lệnh ghi gửi thẳng máy chủ và chờ phản hồi (1,5–2,5 giây/lần trên Apps Script),
chỉ khi `fetch` lỗi mạng mới đưa vào hàng đợi `localStorage['gl_hang']`. Hàng đợi localStorage có thể mất khi iPhone tắt app đột ngột,
không gắn với tài khoản, giới hạn ~5 MB (ảnh base64 làm đầy nhanh).
Bản 0.4.35–0.4.39 (đã gỡ) từng thử "lưu tức thì" nhưng hàng đợi vẫn ở localStorage → làm mất phiếu kết thúc ca của Hiệp 01/12.

## 2. Đã làm (chỉ trong bản thử `beta/`)
Tệp đã sửa: `beta/js/api.js`, `beta/js/app.js` (1 dòng), `beta/js/v0410.js` (chuông 5 phút), `beta/js/config.js`.
- **Hàng đợi IndexedDB** (`greenlog` → store `hang`): mỗi lệnh `{cid, uid, action, body, phu, t, lan, sau, tt, loi}`.
  Ghi với `durability:'strict'`, chỉ báo "đã lưu" khi giao dịch ghi xuống máy hoàn tất. Ảnh (base64) nằm trong body.
- **Lưu tức thì có kiểm tra trước** cho: `ghi`, `ghiNhieu`, `sua`, `phieu.tao`, `phieu.chuyen`, `diemDanh.gui`
  (kiểm quyền, ảnh bắt buộc, điều kiện điểm danh như máy chủ; không chắc → đi đường cũ hỏi thẳng máy chủ).
  Mã hồ sơ do máy cấp (vd `DH261202-K7Q2`), máy chủ giữ nguyên mã.
- Các lệnh ghi khác: gửi thẳng; nếu rớt mạng → vào hàng đợi IndexedDB (không còn localStorage).
- **Đồng bộ nền** (`dongBo`): gửi đúng thứ tự, 1 lệnh/lúc mỗi máy; lỗi mạng → thử lại 2s, 4s, 8s… tối đa 5 phút;
  máy chủ từ chối → giữ lại, trạng thái `loi`, dải cảnh báo đỏ, người dùng bấm xem → **Gửi lại / Bỏ** (bỏ phải xác nhận).
  Hết phiên → giữ nguyên, gửi tiếp sau khi đăng nhập. Chạy lại khi: mở app, có mạng, quay lại app, mỗi 15 giây.
- **Chống trùng**: mỗi lệnh 1 `cid` cố định qua mọi lần thử; máy chủ nhớ `cid` 6 giờ (CacheService) và trả lại kết quả cũ.
- **Tách tài khoản**: lệnh gắn `uid`; tài khoản khác trên cùng máy không gửi hộ/không thấy; dữ liệu đọc tạm bị xóa khi đăng xuất.
- **Đọc nhanh**: gộp các lần đọc (≤8 bảng/yêu cầu), nhớ 20 giây trong bộ nhớ + lưu IndexedDB (`nho`) → mở lại màn đã xem hiện ngay,
  làm mới ngầm sau 30 giây; dữ liệu khởi động (`khoiDong`) cũng hiện ngay từ bản lần trước.
  Đọc rớt mạng tự thử lại 3 lần. Dòng chưa gửi được **phủ lên** mọi màn đọc (không sai trạng thái).
- **Chống quá tải**: mỗi máy tối đa 4 yêu cầu cùng lúc; chuông 5 phút/lần và chỉ khi app đang mở.
- **Chống văng/nhảy màn**: vẽ lại tối đa 20 giây/lần, không vẽ khi đang nhập hoặc mở hộp thoại; không dùng localStorage cho dữ liệu lớn.
- Hàng đợi cũ `localStorage['gl_hang']` (nếu còn trên máy ai) tự chuyển sang IndexedDB rồi gửi.
- Cập nhật phiên bản không đụng IndexedDB (Service Worker không xóa).

## 3. Kết quả kiểm thử (máy chủ giả lập: trễ 1,2–2 giây, 15% yêu cầu rớt mạng, 6 người đồng thời) — `/tmp/t6.py`
| Tiêu chí | Kết quả |
|---|---|
| Lưu trên máy < 1 giây | 1–59 ms (36 lần lưu, có ảnh 200 KB) |
| Thấy ngay dòng vừa lưu | 6/6 người |
| Tải lại trang giữa chừng (mô phỏng văng) | không mất mục nào |
| Mất mạng → lưu → có mạng | gửi đủ |
| Không mất / không trùng | máy chủ nhận đúng 18 dịch hại, 6 phiếu, 6 kết thúc ca, 6 việc phát sinh; trùng = 0 |
| Chuyển màn có dữ liệu lưu đệm < 0,5 giây | 14/18 lần 5–54 ms; 4 lần 1,8–7,4 s (màn chưa có dữ liệu đệm, phải chờ máy chủ) |
| Mở đủ 140 màn × 4 vai trò | LỖI 0 |
Chưa kiểm trên máy chủ thật với 6 điện thoại thật (cần anh và đội dùng link thử).

## 4. Chưa làm / rủi ro còn tồn tại
- Máy chủ chỉ nhớ `cid` 6 giờ: lệnh kẹt trên máy > 6 giờ rồi mới gửi có thể bị ghi trùng nếu lần gửi trước đó đã tới máy chủ nhưng mất phản hồi.
  Cách khắc phục (giai đoạn 2/Supabase): khóa duy nhất theo `cid` trong cơ sở dữ liệu.
- Lệnh bị máy chủ từ chối sau khi đã báo "lưu" (hiếm: quyền đặc biệt, khóa ngày) → hiện cảnh báo đỏ, người dùng xử lý; không tự mất.
- Màn chưa từng mở trên máy vẫn phải chờ máy chủ Apps Script (1,5–2,5 giây/lần) — chỉ hết khi sang Supabase.
- iOS: IndexedDB có thể bị hệ điều hành dọn nếu máy thiếu dung lượng và app không dùng nhiều tuần (hiếm).
- Chưa có thông báo đẩy (đã gỡ ở 0.4.40), làm lại sau khi ổn định.

## 5. Khôi phục
- Bản chính thức chưa đổi → không cần khôi phục. Bản thử nằm riêng ở `/beta/`, xóa thư mục là mất.
- Khi đưa lên chính thức: chép `beta/js/*` vào `js/`, đổi `PHIEN_BAN`, `sw.js` → nếu lỗi: `git revert` commit đó (≤ 2 phút).
  Hàng đợi IndexedDB vẫn ở trên máy; bản cũ (0.4.40) không đọc IndexedDB → **trước khi quay về bản cũ phải chờ hàng đợi gửi hết**
  hoặc giữ bản cũ có đoạn đọc IndexedDB (việc cần làm trước khi phát hành chính thức).

## 6. Hướng dẫn tiếp tục nếu bị gián đoạn
1. `git checkout phase1-offline`; bản thử ở `beta/`. Chạy `setsid bash /tmp/srv.sh` (cổng 8765), kiểm thử `python3 /tmp/t6.py` và `/tmp/links_beta.py`.
2. Việc tiếp: (a) anh Vũ thử link `/beta/` trên iPhone + Android; (b) thêm đọc IndexedDB vào bản dự phòng; (c) phát hành chính thức khi anh xác nhận.
3. Giai đoạn 2 (Supabase, dự án `greenlog`, Singapore, `https://dnbnxawaoivzqmzscmuu.supabase.co`): dựng bảng theo từng trang Sheet,
   RPC `doc_nhieu/ghi/sua/xoa` + khóa duy nhất `cid`, đăng nhập Google, phân quyền như máy chủ hiện tại; tái dùng nguyên lớp hàng đợi này (chỉ đổi `guiMot`).

## 02/12/2026 01:40 — Phát hành chính thức 0.5.0 (TBP duyệt "ok" lúc 01:28)
- Kiểm thử trên máy chủ thật (tài khoản TBP, bảng GhiChu, ghi chú thử đã đánh dấu Đã xóa): lưu 4–10 ms; lên máy chủ sau ~5 s; đúng 1 dòng, không trùng; giả lập mất mạng → giữ trong IndexedDB, có mạng lại gửi đủ sau 4 s; mở lại màn hình 0,02–0,25 s.
- main 80924a2: js/api.js, app.js, v0410.js từ beta; PHIEN_BAN 0.5.0; sw greenlog-v0.5.0. Đã xác nhận app chính thức chạy 0.5.0, vẫn đăng nhập.
- Quay lui: nhánh `quay-lui-an-toan` (0.4.40b) = 0.4.40 + chuyển phiếu chờ trong IndexedDB (đúng người) sang hàng đợi cũ; đã thử hàm chuyển trên trình duyệt thật, máy chủ chống trùng theo cid. Cách quay lui: chép js/api.js, js/v03-nen.js, js/config.js, sw.js của nhánh đó vào main rồi đẩy lên.
