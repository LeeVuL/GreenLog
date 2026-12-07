-- GreenLog · Nâng cấp 11 (07/12/2026): nhật ký vận hành và kiểm soát đồng hồ giờ máy Kubota
-- Chạy sau 001…005. Chạy lại nhiều lần được.
--  1. Bảng ThietBiDongHo: cấu hình đồng hồ từng thiết bị (số chữ số thập phân, thay đồng hồ). Mỗi lần đổi là 1 dòng mới, không ghi đè.
--  2. Không cho hai lượt nhận máy đang mở cùng lúc cho cùng một thiết bị (khóa + kiểm tra trên máy chủ).
--  3. Sửa nhật ký Kubota: nhân viên không sửa số đồng hồ đã ghi, không đổi trạng thái xác minh, không thay ảnh gốc;
--     Trưởng bộ phận sửa số đồng hồ phải có lý do (lý do vào NhatKyThayDoi, giá trị cũ/mới vào gl.lich_su).

insert into gl.cau_hinh_bang (bang, phan_he, cap_ghi) values ('ThietBiDongHo', 'homnay', 3) on conflict (bang) do nothing;
select gl.tao_bang('ThietBiDongHo');
select gl.tao_bang('KubotaLuot');

-- 1 thiết bị chỉ có 1 lượt đang dùng
create or replace function gl.kb_mot_luot() returns trigger language plpgsql as $$
declare x jsonb;
begin
  if new.da_xoa or coalesce(new.du_lieu->>'Trạng thái', '') <> 'Đang dùng' then return new; end if;
  if tg_op = 'UPDATE' and not old.da_xoa and old.du_lieu->>'Trạng thái' = 'Đang dùng' then return new; end if;
  perform pg_advisory_xact_lock(hashtext('gl.KubotaLuot.dang_dung'));
  select du_lieu into x from gl."KubotaLuot" where khoa <> new.khoa and not da_xoa and du_lieu->>'Trạng thái' = 'Đang dùng'
    and coalesce(nullif(du_lieu->>'Thiết bị', ''), 'KB') = coalesce(nullif(new.du_lieu->>'Thiết bị', ''), 'KB') limit 1;
  if x is not null then
    raise exception 'Máy đang được % dùng từ % ngày %. Không thể có hai lượt nhận máy cùng lúc: tải lại màn hình rồi bấm "Nhận bàn giao".',
      x->>'Người', x->>'Giờ nhận', to_char(gl.ngay_tu(x->>'Ngày'), 'DD/MM');
  end if;
  return new;
end $$;
drop trigger if exists kb_mot_luot on gl."KubotaLuot";
create trigger kb_mot_luot before insert or update on gl."KubotaLuot" for each row execute function gl.kb_mot_luot();

-- kiểm tra khi sửa (gọi từ public.gl_sua)
create or replace function gl.sua_kiem(u gl.phien, p_bang text, p_khoa jsonb, doi jsonb, p_ly_do text) returns void language plpgsql as $$
declare
  cu jsonb; xm text; k text;
  tbp boolean := coalesce((u.quyen->>'homnay')::int, 0) >= 3;
  chi_tbp text[] := array['Người xác minh', 'Lúc xác minh', 'Kết quả kiểm tra', 'Ngoại lệ', 'Đồng hồ nhận gốc', 'Đồng hồ trả gốc',
    'Bằng chứng điều chỉnh', 'Lý do điều chỉnh', 'Người điều chỉnh', 'Lúc điều chỉnh', 'Yêu cầu giải trình'];
  so text[] := array['Đồng hồ nhận', 'Giờ máy nhận', 'Đồng hồ trả', 'Giờ máy trả'];
begin
  if p_bang <> 'KubotaLuot' or to_regclass('gl."KubotaLuot"') is null then return; end if;
  for cu in execute format('select du_lieu from gl.%I where not da_xoa and %s', p_bang, gl.dieu_kien(p_khoa)) loop
    xm := coalesce(cu->>'Xác minh', '');
    if not tbp then
      if exists (select 1 from unnest(chi_tbp) t where doi ? t) then raise exception 'Chỉ Trưởng bộ phận xác minh, điều chỉnh nhật ký Kubota.'; end if;
      if doi ? 'Xác minh' and not (doi->>'Xác minh' = 'Đã giải trình' and xm in ('Chờ giải trình', 'Đã giải trình')) then
        raise exception 'Chỉ Trưởng bộ phận đổi trạng thái xác minh.'; end if;
      if (doi ? 'Giải trình' or doi ? 'Nguyên nhân') and xm not in ('Chờ giải trình', 'Đã giải trình') then
        raise exception 'Lượt này chưa được yêu cầu giải trình.'; end if;
      foreach k in array so loop
        if doi ? k and coalesce(cu->>k, '') <> '' and doi->>k is distinct from cu->>k then
          raise exception 'Không sửa được số đồng hồ đã ghi%. Ghi nhầm thì báo Trưởng bộ phận.',
            case when xm in ('Đã xác minh', 'Đã điều chỉnh') then ' (nhật ký đã xác minh)' else '' end; end if;
      end loop;
    elsif exists (select 1 from unnest(so) t where doi ? t and coalesce(cu->>t, '') <> '' and doi->>t is distinct from cu->>t)
          and coalesce(trim(p_ly_do), '') = '' then
      raise exception 'Sửa số đồng hồ cần ghi lý do.';
    end if;
    foreach k in array array['Ảnh nhận', 'Ảnh trả'] loop
      if doi ? k and coalesce(cu->>k, '') <> '' and position(cu->>k in coalesce(doi->>k, '')) = 0 then
        raise exception 'Không thay, không xóa ảnh đồng hồ gốc. Ảnh thêm thì ghi vào "Ảnh bổ sung".'; end if;
    end loop;
  end loop;
end $$;

-- cấu hình đồng hồ Kubota: chữ số cuối là 0,1 giờ (đã đối chiếu ảnh đồng hồ thật). Không sửa số cũ: app tự đọc theo cấu hình.
insert into gl."ThietBiDongHo" (khoa, stt, du_lieu, nguon, sua_boi)
select gen_random_uuid()::text, nextval('gl.stt_moi'), jsonb_build_object(
  'Mã', 'DH-KB-01', 'Ngày', '2026-12-07', 'Mã thiết bị', 'KB', 'Thiết bị', 'Kubota L5018VN', 'Loại', 'Cấu hình đồng hồ', 'Từ lúc', '',
  'Số chữ số thập phân', '1', 'Định dạng', '4 chữ số giờ + 1 chữ số 0,1 giờ, có dấu chấm (vd 2686.1)',
  'Trạng thái', 'Đã xác minh',
  'Căn cứ', 'Ảnh đồng hồ lúc nhận, trả máy 02/12, 04/12, 05/12, 07/12 hiện dấu chấm thập phân và chữ h: 2676.3, 2677.3, 2678.0, 2678.2, 2685.8 (nhân viên ghi 26763, 26773, 26780, 26782, 26858). Lượt 07/12 giữ máy 68 phút: đọc nguyên số thì 3 giờ máy là không thể, đọc 0,1 giờ thì 0,3 giờ.',
  'Số cuối đồng hồ cũ', '', 'Số đầu đồng hồ mới', '', 'Ảnh', '',
  'Người ghi', 'GreenLog (Nâng cấp 11)', 'Giờ ghi', gl.bay_gio(), 'Ghi chú', 'Không sửa số cũ trong nhật ký; app đọc số cũ (không có dấu chấm) theo độ phân giải 0,1 giờ.'),
  'app', 'GreenLog (Nâng cấp 11)'
where not exists (select 1 from gl."ThietBiDongHo" where du_lieu->>'Mã' = 'DH-KB-01');

revoke all on all functions in schema gl from public, anon, authenticated;
revoke all on all tables in schema gl from public, anon, authenticated;
do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'gl\_%' loop
    execute format('revoke all on function %s from public, authenticated', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;
