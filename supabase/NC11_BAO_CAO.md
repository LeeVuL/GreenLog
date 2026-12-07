# Nâng cấp 11 · Nhật ký vận hành và kiểm soát đồng hồ máy Kubota (07/12/2026, bản 0.8.0–0.8.1)

## 1. Nguyên nhân gốc

Đồng hồ giờ máy của Kubota L5018VN hiện 4 chữ số giờ, một dấu chấm, rồi 1 chữ số 0,1 giờ, kèm chữ "h". Đã đọc lại từng ảnh gốc trên Drive:

| Lượt | Ảnh đồng hồ | Nhân viên ghi |
|---|---|---|
| 02/12 nhận | 2676.1 | 26761 |
| 02/12 trả | 2676.3 | 26763 |
| 05/12 sáng nhận | 2678.0 | 26780 |
| 05/12 chiều nhận | 2678.2 | 26782 |
| 07/12 nhận | 2685.8 | 26858 |

Nhân viên ghi liền các chữ số, không có dấu chấm. App cũ coi số đó là giờ nguyên, nên:

- Lượt 07/12 (giữ máy 09:30–10:38, tức 68 phút) bị tính 3 giờ máy, trong khi thực tế là 0,3 giờ.
- Chênh lệch ngoài lượt bị tính 90 "giờ", trong khi thực tế là 9,0 giờ.
- Hôm nay app tạo nhầm một mốc bảo trì "Mỗi 50 + 100 giờ" (BT-KB-26858). Thực tế máy mới chạy 10 giờ từ mốc khởi điểm.

Ảnh và dữ liệu khớp nhau. Nguyên nhân không phải do người dùng nhập sai số, cũng không phải do máy chạy mà không ghi nhật ký. Chỉ là hiểu sai đơn vị.

## 2. Số liệu đúng sau khi chuẩn hóa

| | Giờ máy |
|---|---|
| 5 lượt ghi nhật ký (02/12–07/12) | 1,0 |
| Chênh lệch ngoài lượt | 9,0 |
| · giải thích được bằng giờ sàng H.Barber 04/12 (Kubota kéo) | 0,7 |
| · 02/12 16:01 → 04/12 09:06 | 0,8 (chưa giải trình) |
| · 05/12 15:17 → 07/12 09:30 | 7,4 (chưa giải trình) |
| · 05/12 trưa | 0,1 (trong dung sai 1 vạch) |

Như vậy có 8,2 giờ máy chạy ngoài lượt chưa giải trình. Số này chưa đủ để kết luận ai vi phạm. App đánh dấu "Có bất thường" để Trưởng bộ phận yêu cầu giải trình.

Ảnh "trả máy" của lượt 05/12 sáng chụp cả chiếc máy, không chụp đồng hồ. App không tự nhận ra nội dung ảnh, nên Trưởng bộ phận cần xem và xác minh lượt này.

## 3. Cách sửa (không ghi đè dữ liệu cũ)

**Bảng mới `ThietBiDongHo`**

- Lưu cấu hình đồng hồ của từng thiết bị: số chữ số thập phân, trạng thái xác minh, căn cứ.
- Ghi lại các lần thay đồng hồ. Giờ máy tích lũy được cộng dồn qua lần thay, không đặt lại.
- Mỗi lần thay đổi cấu hình là một dòng mới.
- Dòng `DH-KB-01` ghi Kubota có 1 số lẻ, đã xác minh qua các ảnh nêu trên.

**Đọc số**

- App giữ nguyên số gốc trong nhật ký.
- Số có dấu chấm được đọc là giờ. Số chỉ có chữ số được đọc như màn hình đồng hồ (theo cấu hình).
- Số Kubota cũ ở `BaoTriPH`, `MaySangCat` và `SuaChuaMay` được đọc ra giờ chuẩn hóa ngay lúc đọc. Số gốc vẫn hiện ở cột "… (số ghi gốc)".

**Nhận máy và trả máy**

- Chụp trực tiếp đồng hồ. Ảnh có sẵn trong máy được ghi là "ảnh bổ sung". Ảnh được nén ít hơn để đọc rõ dấu chấm.
- Màn nhập hiện số trả máy gần nhất và giải thích con số đang nhập.
- Cảnh báo khi số nhỏ hơn lần trước, khi số tăng nhiều hơn thời gian đã trôi qua, hoặc khi giờ máy lớn hơn thời gian giữ máy. Những trường hợp này bắt buộc ghi chú.
- Nếu người dùng ghi thiếu số lẻ (vd 2686), app hiểu là 2686.0 và nhắc ghi đủ.
- Khi mất camera hoặc mất mạng, vẫn lưu tạm được, có đánh dấu "Thiếu minh chứng". Ảnh chưa gửi lên hiện "Chờ đồng bộ".
- Lưu riêng người trả, ngày trả, công việc, tình trạng máy và nhiên liệu.

**Máy chủ (Supabase, `006_kubota.sql`)**

- Mỗi thiết bị chỉ có một lượt đang mở. Đã thử 6 người bấm nhận máy cùng lúc: chỉ 1 người được ghi.
- Nhân viên không sửa được số đồng hồ đã ghi và không tự đổi trạng thái xác minh.
- Không ai thay hay xóa được ảnh gốc.
- Trưởng bộ phận sửa số đồng hồ phải ghi lý do. Lý do vào NhatKyThayDoi; giá trị cũ và mới vào `gl.lich_su`.

## 4. Nhật ký vận hành (`#/kbnk`, nút 📒 trên thẻ Kubota)

**Lọc:** ngày, tuần, tháng, kỳ công 20–19, từ đầu năm, khoảng tùy chọn, người, loại công việc, trạng thái.

**Chỉ số:**

- Lượt sử dụng; giờ máy đã ghi, đã xác minh.
- Chênh lệch ngoài lượt, chênh lệch chưa giải trình.
- Lượt thiếu ảnh, có bất thường, đã chỉnh sửa, đã xác minh.
- Số chuyến theo loại.
- Nhiên liệu. Tiêu hao chỉ tính khi có ít nhất 2 lần đổ và giờ máy gần như đã xác minh hết.

**Chi tiết từng lượt:**

- Có đủ các trường nêu ở mục III của yêu cầu.
- Ảnh nhận, ảnh trả, ảnh bổ sung và ảnh bằng chứng đều phóng to được.
- Ảnh không tải được thì app báo rõ.

**Trưởng bộ phận:** xác nhận số liệu, yêu cầu giải trình, điều chỉnh có lý do và ảnh bằng chứng (giữ số gốc), xác nhận ngoại lệ thiếu ảnh, chuyển thành phiếu giao việc, xem lịch sử thay đổi.

**Nhân viên:** giải trình theo nguyên nhân, bổ sung ảnh.

**Trạng thái:** Đang dùng, Chờ xác minh, Đủ minh chứng, Có bất thường, Chờ giải trình, Đã giải trình, Đã xác minh, Đã điều chỉnh.

"Giờ chạy không ghi" đổi tên thành "Chênh lệch ngoài lượt / chưa giải trình". Thời gian giữ máy tách riêng, không cộng vào giờ máy.

**Xuất Excel:** 3 trang (ChiTiet, TongHop, BatThuong). Đường dẫn ảnh mở trong GreenLog nên phải đăng nhập mới xem được.

**Báo cáo theo từng việc · Kubota:** dùng số chuẩn hóa. Bấm vào một dòng sẽ mở nhật ký của lượt đó.

## 5. Liên kết tài sản và bảo trì

- Bảo trì, Hồ sơ máy và Nhiên liệu dùng chung giờ máy chuẩn hóa, tích lũy.
- Hồ sơ máy cảnh báo khi giờ máy chưa xác minh đủ.
- Mốc bảo trì tạo nhầm BT-KB-26858 được tự hủy, có ghi lý do. Thao tác này vẫn xem lại được trong lịch sử.

## 6. Kiểm thử

**Máy chủ (Postgres local)**

- `test/t_sb.js`: 67/67 đạt.
- Kịch bản riêng cho các quy tắc sửa, giải trình, xác minh, ảnh gốc và lý do: đạt.
- 6 phiên nhận máy song song: chỉ 1 lượt được mở.

**Giao diện (Playwright, chế độ chạy thử, dữ liệu thật của 5 lượt)**

- Nhận máy và trả máy; số có phần lẻ; số sai định dạng.
- Thiếu ảnh nhận, thiếu ảnh trả.
- Chênh lệch giữa hai lượt; giờ máy lớn hơn thời gian giữ máy.
- Bàn giao máy; hai lượt chồng thời gian; ảnh trùng.
- Thay đồng hồ (giờ tích lũy không đặt lại).
- Yêu cầu giải trình → giải trình → xác nhận; điều chỉnh có lý do; xác nhận ngoại lệ.
- Phân quyền 4 vai trò; xuất Excel; báo cáo; bảo trì; hồ sơ máy; nhiên liệu.
- Không có lỗi trang.

**Bản chính thức 0.8.x**

- Nhật ký hiện đúng 5 lượt.
- Ảnh gốc 02/12 phóng to đọc được "2676.1".
