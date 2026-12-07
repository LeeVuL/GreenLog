# GreenLog · Nâng cấp 12 · Nhật ký đồng hồ nước và chỉ số đầu kỳ (0.11.0, 07/12/2026)

## Nguyên nhân 01/12 hiện "chưa tính" và tổng 01–07/12 = 638
- Báo cáo chỉ tải DongHoNuoc trong khoảng ngày được chọn, nên ngày đầu khoảng không có số trước.
- Không có chỉ số 30/11 trong dữ liệu.

## Đã làm
- Dòng 'Đầu kỳ' DH01 30/11/2026 = 9775 m³ (Trưởng bộ phận cung cấp, chưa có ảnh: ghi rõ "Chưa có ảnh minh chứng"). Không sửa dòng 01/12.
- G.dungNuoc dùng chung: lấy số hợp lệ gần nhất trước khoảng (kể cả đầu kỳ) từ bộ nhớ đệm toàn bảng → mọi báo cáo (ngày/tuần/tháng/YTD/GM/Sustainability/Excel) tự đúng.
- Kết quả: 01/12 = 78 m³; 01–07/12 = 716 m³; tháng 11 = 0 (đầu kỳ không tính là tiêu thụ).
- Nhật ký đồng hồ (#/nkdh): lọc kỳ, chi tiết từng lần đọc, ảnh phóng to, xác minh, điều chỉnh có lý do, ước tính lúc hỏng tách riêng, Excel.
- Cảnh báo: giảm, tăng đột biến, thiếu ảnh, gộp nhiều ngày (vượt tuần/tháng/kỳ/năm), số lẻ trên đồng hồ số nguyên, chỉ số không đổi nhiều lần, ngày chưa đọc.
- Thay đồng hồ: số cuối cũ + số đầu mới, không trừ chéo hai đồng hồ.
- Máy chủ (009_nuoc.sql): chỉ TBP đặt đầu kỳ, bổ sung ngày cũ, sửa dòng đã xác minh; TBP sửa chỉ số phải có lý do; không thay ảnh gốc.

## Bất thường cần xem
- DH02 (Nước tưới sân vườn) đứng 653327 từ 02/12 đến 07/12 → tổng nước tưới = 0, tỷ lệ tái sử dụng không tính được. Cần xem ảnh đồng hồ.
