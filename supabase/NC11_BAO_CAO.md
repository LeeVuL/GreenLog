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

---

# Nâng cấp 11 mở rộng · nhật ký vận hành dùng chung cho mọi máy (bản 0.9.0)

## Danh mục thiết bị thật (đã rà Supabase 07/12)

Chỉ có 3 máy. Bảng `ThietBi`, `DungCu`, `MayHong`, `BaoTriMay` đều trống. Không tạo thêm tài sản nào.

| Mã | Model | Nhóm | Phương pháp ghi giờ | Nhiên liệu | Ảnh | Máy kéo |
|---|---|---|---|---|---|---|
| SM | Sand Man 850 | Sàng cát tự hành | B: bắt đầu – kết thúc (ước tính) | Xăng, Honda 5,5 HP | Không bắt buộc | — |
| HB | H.Barber Surf Rake 400 | Sàng cát kéo theo | C: phụ thuộc máy kéo (ước tính) | Không có động cơ riêng | Không bắt buộc | KB |
| KB | Kubota L5018VN | Máy kéo, vận chuyển | A: đồng hồ giờ máy, 0,1 giờ (thực tế) | Dầu diesel | Bắt buộc ảnh đồng hồ | — |

Số serial: chưa có. Trưởng bộ phận nhập ở Hồ sơ máy → ✏️ Sửa.

## Đã làm

- **Hồ sơ kỹ thuật:** lưu trong `ThietBiDongHo`, loại "Hồ sơ thiết bị". Mỗi lần sửa là một dòng mới. Mã SM, HB, KB dùng xuyên suốt các phần vận hành, nhiên liệu, bảo trì, báo hỏng, sửa chữa, linh kiện.
- **Màn Nhật ký vận hành dùng chung** (`#/nkmay/<mã>`):
  - Có tab Sand Man, H.Barber, Kubota và Tất cả máy.
  - Lọc theo kỳ, người, khu vực, trạng thái.
  - Chi tiết từng phiên chỉ hiện các trường hợp với máy đó.
  - Xác minh, yêu cầu giải trình, giải trình, điều chỉnh giờ có lý do (giữ giờ gốc), bổ sung ảnh, chuyển thành phiếu, xem lịch sử thay đổi.
  - Kubota vẫn dùng màn đã nghiệm thu ở phần trên, cùng một nguồn dữ liệu.
- **Phương pháp B, C:** đọc thẳng phiên sàng cát (`MaySangCat`). Một lần nhập dùng cho nhật ký máy, báo cáo bãi biển và báo cáo công việc, không tạo bản ghi trùng.
  - Thêm ⏸ Tạm dừng / ▶ Chạy tiếp, không bắt buộc. Thời gian dừng được trừ khỏi giờ vận hành.
  - H.Barber được liên kết với lượt Kubota đang mở. Nếu không có lượt Kubota, app báo "Kubota kéo nhưng không có lượt nhận máy".
  - Nhiên liệu của H.Barber không ghi riêng, nên không bị tính trùng.
- **Thẻ 3 máy trên màn Máy bãi biển:**
  - Mỗi thẻ có trạng thái: Sẵn sàng, Đang sử dụng, Đang bảo trì, Đang sửa chữa, Ngừng hoạt động.
  - Hiện người đang dùng, giờ bắt đầu, lượt gần nhất.
  - Nút 📒 Nhật ký. Bấm ảnh hoặc tên máy để mở Hồ sơ máy.
  - Quy trình bấm của nhân viên giữ nguyên.
- **Lối vào nhật ký:** Máy bãi biển; Kho & tài sản › Máy móc (nút Nhật ký, ghi rõ giờ thực tế hay ước tính); Hồ sơ máy (hồ sơ kỹ thuật, tóm tắt vận hành 30 ngày); Báo cáo › 🚜 Máy móc, thiết bị; Báo cáo theo từng việc › Máy sàng cát (bấm một phiên sẽ mở nhật ký).
- **Báo cáo tổng hợp** (`#/bcmay`):
  - Từng máy: lượt; giờ thực tế và giờ ước tính tách riêng; người; khu vực; nhiên liệu; chi phí; số lần hỏng; ngày ngừng; lịch bảo trì; thiếu minh chứng; bất thường; chưa xác minh.
  - Lọc theo thiết bị, người, thời gian, trạng thái.
  - Excel 4 trang: PhienVanHanh, TongHop, BatThuong, BaoTri.
- **Máy chủ (`007_thiet_bi.sql`):**
  - Một máy sàng chỉ có một phiên đang chạy.
  - Nhân viên không sửa được giờ bắt đầu, giờ kết thúc đã ghi, và không tự xác minh. Trưởng bộ phận sửa giờ phải ghi lý do.
  - Các quy tắc Kubota giữ nguyên.
- **Cảnh báo khi bắt đầu:** máy đang sửa chữa hoặc bảo trì thì app cảnh báo, không chặn. Chuông báo phiên quên bấm kết thúc, yêu cầu giải trình, giải trình chờ xác minh.
- **Bảo trì:** vẫn tính theo từng máy. Mốc giờ theo checklist riêng; lịch theo ngày (Kubota ngày 9, 19, 29; máy sàng ngày 10, 20, 30) giữ nguyên. Giờ tích lũy không đặt lại. Kubota dùng giờ đồng hồ đã chuẩn hóa, máy sàng dùng giờ ước tính và có ghi rõ.

## Chưa làm

- Thiết bị phương pháp D (theo lượt) và thiết bị mới ngoài 3 máy: chưa có thiết bị thật nào nên chưa có màn ghi. Khi thêm máy mới cần thêm vào danh mục máy, kèm cách ghi.
- Lọc theo đội: nhân viên nội bộ hiện không thuộc đội nào nên chưa có bộ lọc này.
- Nhật ký thi công: chưa có chỗ dùng máy nên chưa liên kết.
- Đổi phương pháp ghi giờ của một máy (vd lắp đồng hồ cho Sand Man) mới ghi vào hồ sơ. Màn ghi của nhân viên chưa tự đổi theo.

## Kiểm thử

- **Máy chủ:**
  - `t_sb.js` đạt 67/67.
  - Kịch bản phiên sàng cát: 2 người cùng bắt đầu một máy thì bị chặn; sửa giờ có, không có lý do; nhân viên tự xác minh; đổ xăng không bị ảnh hưởng. Tất cả đạt.
  - 6 phiên Kubota song song: chỉ 1 phiên được nhận.
- **Giao diện (chạy thử với số thật):**
  - Thẻ 3 máy; bắt đầu, tạm dừng, chạy tiếp, kết thúc H.Barber.
  - Nhật ký Sand Man và H.Barber: phiên 0 phút, H.Barber không có lượt Kubota.
  - Trưởng bộ phận điều chỉnh giờ (giữ giờ gốc).
  - Báo cáo tổng hợp và Excel 4 trang; Kho máy móc; Hồ sơ máy.
  - 4 vai trò, không có lỗi trang. Toàn bộ kiểm thử Kubota chạy lại đều đạt.

---

# Nâng cấp 11 bổ sung · cho mượn, bàn giao, thu hồi máy (bản 0.10.0)

## Phân loại nghiệp vụ

**Lập phiếu cho mượn:** 4 loại hình.

- Cho bộ phận nội bộ mượn.
- Cho nhà thầu mượn.
- Cho đơn vị bên ngoài mượn.
- Bàn giao bảo trì, sửa chữa.

**Không lập phiếu:** khi Landscape vận hành máy để hỗ trợ bộ phận khác. Việc này ghi ở lượt vận hành, công việc "Hỗ trợ bộ phận khác".

## Đã làm

- **Dữ liệu:** 3 bảng mới (`008_cho_muon.sql`), chỉ Trưởng bộ phận ghi.
  - `MayChoMuon`: phiếu.
  - `MayChoMuonNK`: nhật ký trong thời gian mượn, gia hạn, sự cố. Ghi rõ người cung cấp thông tin và người nhập.
  - `MayChoMuonBB`: các phiên bản biên bản đã xác nhận. Không sửa, không xóa được.
- **Máy chủ chặn:**
  - Hai phiếu đang hiệu lực cho cùng một máy.
  - Nhận Kubota hoặc bắt đầu sàng khi máy đang cho mượn hoặc chờ nghiệm thu.
  - Đổ xăng, ghi bảo trì vẫn làm bình thường.
- **Quy trình:** lập phiếu (Trưởng bộ phận phê duyệt luôn, hoặc để chờ cấp trên duyệt) → bàn giao → gia hạn, ghi nhật ký, sự cố → thu hồi → nghiệm thu → kết thúc phiếu. Hủy được khi chưa bàn giao.
  - Trước khi bàn giao, app kiểm tra: máy có ai đang dùng không, có phiếu khác không, có đang hỏng hay bảo trì không, hôm nay đã có lượt dùng nội bộ chưa.
  - **Bàn giao:** ghi số đồng hồ (quy tắc dấu chấm, 0,1 giờ), ảnh đồng hồ, mức nhiên liệu, checklist theo từng máy, phụ kiện, hư hỏng có sẵn, chạy thử, ảnh. Hai bên cùng xác nhận.
  - **Thu hồi:** checklist giống lúc giao, có hiện kết quả lúc giao bên cạnh. Đối chiếu từng mục, phụ kiện (còn đủ, thiếu, hỏng), nhiên liệu, đồng hồ. Ghi chi phí phát sinh nhưng không tự quy trách nhiệm.
  - **Nghiệm thu chưa đạt:** tạo báo hỏng có liên kết với phiếu. Máy không tự về "Sẵn sàng".
- **Giờ máy cho mượn:**
  - Kubota = số đồng hồ lúc trả trừ lúc giao, đã chuẩn hóa. Nếu có nhật ký bên mượn thì đối chiếu, báo lệch, không cộng trùng.
  - Máy sàng: lấy số giờ có căn cứ. Không có căn cứ thì ghi "chưa xác định", không lấy cả thời gian mượn làm giờ chạy.
  - Giờ cho mượn được cộng vào giờ tích lũy và bảo trì. Kubota đã nằm sẵn trong số đồng hồ; máy sàng thì cộng thêm.
  - Giờ cho mượn không tính vào khối lượng làm việc của Landscape. Kubota không còn báo "chênh lệch chưa giải trình" cho phần giờ cho mượn.
- **Báo cáo máy** tách giờ thành: vận hành nội bộ, hỗ trợ bộ phận khác, chạy thử và bảo trì, chưa xác minh, cho mượn.
- **Theo dõi:**
  - Đơn vị đang giữ máy, người chịu trách nhiệm, đã mượn bao lâu, còn bao lâu, hạn trả.
  - Lịch sử gia hạn: hạn cũ, hạn mới, lý do, người duyệt. App không tự đổi hạn.
  - Chuông báo phiếu chờ duyệt, sắp đến hạn (mỗi phiếu tự đặt số giờ nhắc trước, mặc định 24 giờ), quá hạn, chờ nghiệm thu.
- **Biên bản A4** (in, lưu PDF): phiếu đăng ký mượn, biên bản bàn giao, biên bản thu hồi (có đối chiếu), biên bản ghi nhận hư hỏng.
  - Có checklist, hình ảnh, thông tin hai bên, 3 ô chữ ký, mã phiếu.
  - Mỗi lần xác nhận lưu thành một phiên bản và in lại đúng bản đó.
- **Mở được từ:** thẻ máy (🤝 Cho mượn hoặc 🤝 Phiếu), Hồ sơ máy (lịch sử cho mượn), Báo cáo (🤝 Cho mượn, bàn giao máy), tab "🤝 Cho mượn" ở nhật ký vận hành.
- **Danh sách và báo cáo:**
  - Lọc: đang hiệu lực, sắp đến hạn, quá hạn, đã thu hồi, có sự cố, chưa nghiệm thu; theo máy, theo đơn vị.
  - Thống kê: theo máy, theo đơn vị, tổng thời gian, giờ máy, nhiên liệu, chi phí, hư hỏng, gia hạn.
  - Excel 3 trang.
- **Đơn vị mượn không cần tài khoản GreenLog**, và không xem được dữ liệu nội bộ.

## Chưa làm

- Chữ ký điện tử ngay trên app: hiện ký trên biên bản giấy đã in.
- Đính kèm tệp PDF hoặc Word: hiện chỉ đính ảnh chụp tài liệu.
- Lịch đặt trước máy (đặt chỗ tương lai) để báo trùng lịch: GreenLog chưa có lịch đặt máy. App mới cảnh báo khi trong ngày đã có lượt dùng nội bộ.
- Quy định cho mượn tài sản của khách sạn: không thay đổi gì. Điều kiện mặc định trên phiếu sửa được ở từng phiếu.

## Kiểm thử

- **Máy chủ:**
  - Phiếu thứ 2 cùng máy bị chặn.
  - Nhân viên lập phiếu bị chặn.
  - Nhận Kubota và bắt đầu sàng khi đang cho mượn bị chặn; đổ xăng vẫn được.
  - Sau khi thu hồi, nhận máy lại bình thường.
  - Biên bản không sửa, không xóa được.
  - `t_sb.js` đạt 67/67.
- **Giao diện (chạy thử):**
  - Kubota cho nội bộ mượn, kèm phụ kiện: bàn giao (đồng hồ 2686.1), gia hạn, nhật ký bên mượn 3 giờ, thu hồi (2689.3 tức 3,2 giờ, lệch 0,2 so với nhật ký, thiếu một phụ kiện), nghiệm thu chưa đạt → báo hỏng liên kết, máy "Đang sửa chữa". Lượt Kubota tiếp theo không còn bị báo chênh lệch.
  - Sand Man cho đơn vị bên ngoài mượn, máy không có đồng hồ: 1,5 giờ có căn cứ; giờ tích lũy tăng từ 1,7 lên 3,2.
  - Phiếu quá hạn hiện trên chuông.
  - Nhân viên không thấy nút Nhận máy khi máy đang cho mượn.
  - Excel và biên bản in được.
  - 4 vai trò; toàn bộ kiểm thử cũ chạy lại đạt, không có lỗi trang.
