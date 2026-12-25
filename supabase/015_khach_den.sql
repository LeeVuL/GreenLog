-- GreenLog 0.25.0 · 25/12/2026 · Villa khách đến + Villa riêng tư
-- KhachDen, VillaRiengTu: chỉ Trưởng bộ phận ghi (homnay cấp 3). KhachDenKT: tổ trưởng ghi (homnay cấp 2).
-- Không lưu tên khách, số đặt phòng, số khách.
insert into gl.cau_hinh_bang (bang, phan_he, cap_ghi) values ('KhachDen', 'homnay', 3), ('KhachDenKT', 'homnay', 2), ('VillaRiengTu', 'homnay', 3)
  on conflict (bang) do nothing;
select gl.tao_bang('KhachDen'); select gl.tao_bang('KhachDenKT'); select gl.tao_bang('VillaRiengTu');
-- máy chủ gửi Zalo/Telegram sau khi ghi / sửa các bảng này (giữ nguyên các bảng cũ)
create or replace function gl.bang_thong_bao(p text) returns text[] language sql immutable as $$
  select case p when 'ghi' then array['CongNhanDangKy','DeXuatThuoc','DichHai','NhatKyPhunBon','BatThuong','VuonRau','CanhBao','KhachDen','KhachDenKT','VillaRiengTu']
    else array['BatThuong','DichHai','VillaRiengTu'] end $$;
revoke all on all tables in schema gl from public, anon, authenticated;
