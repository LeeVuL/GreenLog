-- GreenLog 0.15.0 · 10/12/2026 · danh mục vật tư (20 dòng nguồn) + công thức pha có duyệt
-- Dữ liệu (20 vật tư, 27 công thức) do Trưởng bộ phận bấm "⟳ Cập nhật danh mục" trong app (#/congthuc): chạy lại không tạo trùng.
insert into gl.cau_hinh_bang (bang, phan_he, cap_ghi) values ('VatTuDanhMuc', 'phunbon', 3) on conflict (bang) do nothing;
select gl.tao_bang('VatTuDanhMuc'); select gl.tao_bang('CongThucPha');
revoke all on all tables in schema gl from public, anon, authenticated;
