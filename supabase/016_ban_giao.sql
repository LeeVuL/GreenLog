-- GreenLog 0.28.4 · 31/12/2026 · Bàn giao ca nội bộ (không bắt buộc)
-- BanGiao: mỗi lần bàn giao = 1 dòng; người nhận sửa Trạng thái Chờ nhận → Đã nhận → Đã làm. Nhân viên nội bộ ghi (noibo cấp 2).
insert into gl.cau_hinh_bang (bang, phan_he, cap_ghi) values ('BanGiao', 'noibo', 2) on conflict (bang) do nothing;
select gl.tao_bang('BanGiao');
revoke all on all tables in schema gl from public, anon, authenticated;
