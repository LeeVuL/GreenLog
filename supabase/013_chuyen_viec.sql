-- GreenLog 0.19.7 · 14/12/2026 · Chuyển việc trong ngày (việc mặc định giao theo người)
-- Mỗi lần chuyển / trả lại là 1 dòng; dòng cuối của (Ngày, Mã việc) là hiện trạng. Nhân viên nội bộ và Trưởng bộ phận ghi được (homnay cấp 2).
insert into gl.cau_hinh_bang (bang, phan_he, cap_ghi) values ('ChuyenViec', 'homnay', 2) on conflict (bang) do nothing;
select gl.tao_bang('ChuyenViec');
revoke all on all tables in schema gl from public, anon, authenticated;
