-- GreenLog 0.14.0 · 10/12/2026 · Cảnh báo bất thường gửi Trưởng bộ phận (chuông trong app + thông báo điện thoại)
-- Bảng CanhBao: app tự ghi 1 dòng khi phát hiện bất thường (nhật ký máy, đồng hồ nước). Mã = 'CB-' + mã bản ghi, ghi 1 lần.
-- Ghi vào CanhBao xếp hàng sự kiện → máy chủ (trigger mỗi phút) gửi thông báo loại "Cảnh báo" cho Trưởng bộ phận.
insert into gl.cau_hinh_bang (bang, phan_he, cap_ghi) values ('CanhBao', 'homnay', 1) on conflict (bang) do nothing;
select gl.tao_bang('CanhBao');

create or replace function gl.bang_thong_bao(p text) returns text[] language sql immutable as $$
  select case p when 'ghi' then array['CongNhanDangKy','DeXuatThuoc','DichHai','NhatKyPhunBon','BatThuong','VuonRau','CanhBao'] else array['BatThuong','DichHai'] end $$;

revoke all on all tables in schema gl from public, anon, authenticated;
