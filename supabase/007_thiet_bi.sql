-- GreenLog · Nâng cấp 11 mở rộng (07/12/2026): nhật ký vận hành dùng chung cho mọi máy móc, thiết bị
-- Chạy sau 006_kubota.sql. Chạy lại nhiều lần được.
--  1. Hồ sơ kỹ thuật 3 máy thật trong danh mục (Sand Man, H.Barber, Kubota) — dòng 'Hồ sơ thiết bị' trong ThietBiDongHo.
--  2. Máy sàng cát (MaySangCat): một máy chỉ có một phiên đang chạy trong ngày (kiểm tra trên máy chủ).
--  3. Sửa phiên chạy máy: nhân viên không sửa giờ bắt đầu, kết thúc đã ghi, không tự xác minh; Trưởng bộ phận sửa phải có lý do.

select gl.tao_bang('MaySangCat');

create or replace function gl.sang_mot_phien() returns trigger language plpgsql as $$
declare x jsonb;
begin
  if new.da_xoa or coalesce(new.du_lieu->>'Bảo trì', '') <> 'Vận hành' or coalesce(new.du_lieu->>'Giờ bắt đầu', '') = ''
     or coalesce(new.du_lieu->>'Giờ kết thúc', '') <> '' then return new; end if;
  if tg_op = 'UPDATE' and not old.da_xoa and coalesce(old.du_lieu->>'Giờ kết thúc', '') = '' and old.du_lieu->>'Bảo trì' = 'Vận hành' then return new; end if;
  perform pg_advisory_xact_lock(hashtext('gl.MaySangCat.dang_chay'));
  select du_lieu into x from gl."MaySangCat" where khoa <> new.khoa and not da_xoa and du_lieu->>'Bảo trì' = 'Vận hành'
    and du_lieu->>'Máy' = new.du_lieu->>'Máy' and du_lieu->>'Ngày' = new.du_lieu->>'Ngày'
    and coalesce(du_lieu->>'Giờ bắt đầu', '') <> '' and coalesce(du_lieu->>'Giờ kết thúc', '') = '' limit 1;
  if x is not null then
    raise exception '% đang được % chạy từ %. Một máy chỉ chạy một phiên một lúc: tải lại màn hình.', new.du_lieu->>'Máy', coalesce(nullif(x->>'Người ghi', ''), 'người khác'), x->>'Giờ bắt đầu';
  end if;
  return new;
end $$;
drop trigger if exists sang_mot_phien on gl."MaySangCat";
create trigger sang_mot_phien before insert or update on gl."MaySangCat" for each row execute function gl.sang_mot_phien();

-- kiểm tra khi sửa: KubotaLuot (giữ nguyên quy tắc 006) + phiên chạy máy sàng cát
create or replace function gl.sua_kiem(u gl.phien, p_bang text, p_khoa jsonb, doi jsonb, p_ly_do text) returns void language plpgsql as $$
declare
  cu jsonb; xm text; k text;
  tbp boolean := coalesce((u.quyen->>'homnay')::int, 0) >= 3;
  chi_tbp text[] := array['Người xác minh', 'Lúc xác minh', 'Kết quả kiểm tra', 'Ngoại lệ', 'Đồng hồ nhận gốc', 'Đồng hồ trả gốc',
    'Bằng chứng điều chỉnh', 'Lý do điều chỉnh', 'Người điều chỉnh', 'Lúc điều chỉnh', 'Yêu cầu giải trình', 'Giờ bắt đầu gốc', 'Giờ kết thúc gốc'];
  so text[];
begin
  if p_bang not in ('KubotaLuot', 'MaySangCat') or to_regclass(format('gl.%I', p_bang)) is null then return; end if;
  so := case when p_bang = 'KubotaLuot' then array['Đồng hồ nhận', 'Giờ máy nhận', 'Đồng hồ trả', 'Giờ máy trả'] else array['Giờ bắt đầu', 'Giờ kết thúc'] end;
  for cu in execute format('select du_lieu from gl.%I where not da_xoa and %s', p_bang, gl.dieu_kien(p_khoa)) loop
    if p_bang = 'MaySangCat' and coalesce(cu->>'Bảo trì', '') <> 'Vận hành' then continue; end if;
    xm := coalesce(cu->>'Xác minh', '');
    if not tbp then
      if exists (select 1 from unnest(chi_tbp) t where doi ? t) then raise exception 'Chỉ Trưởng bộ phận xác minh, điều chỉnh nhật ký vận hành.'; end if;
      if doi ? 'Xác minh' and not (doi->>'Xác minh' = 'Đã giải trình' and xm in ('Chờ giải trình', 'Đã giải trình')) then
        raise exception 'Chỉ Trưởng bộ phận đổi trạng thái xác minh.'; end if;
      if (doi ? 'Giải trình' or doi ? 'Nguyên nhân') and xm not in ('Chờ giải trình', 'Đã giải trình') then
        raise exception 'Lượt này chưa được yêu cầu giải trình.'; end if;
      foreach k in array so loop
        if doi ? k and coalesce(cu->>k, '') <> '' and doi->>k is distinct from cu->>k then
          raise exception 'Không sửa được % đã ghi%. Ghi nhầm thì báo Trưởng bộ phận.',
            case when p_bang = 'KubotaLuot' then 'số đồng hồ' else 'giờ bắt đầu, kết thúc' end,
            case when xm in ('Đã xác minh', 'Đã điều chỉnh') then ' (nhật ký đã xác minh)' else '' end; end if;
      end loop;
    elsif exists (select 1 from unnest(so) t where doi ? t and coalesce(cu->>t, '') <> '' and doi->>t is distinct from cu->>t)
          and coalesce(trim(p_ly_do), '') = '' then
      raise exception 'Sửa % cần ghi lý do.', case when p_bang = 'KubotaLuot' then 'số đồng hồ' else 'giờ chạy máy' end;
    end if;
    if p_bang = 'KubotaLuot' then
      foreach k in array array['Ảnh nhận', 'Ảnh trả'] loop
        if doi ? k and coalesce(cu->>k, '') <> '' and position(cu->>k in coalesce(doi->>k, '')) = 0 then
          raise exception 'Không thay, không xóa ảnh đồng hồ gốc. Ảnh thêm thì ghi vào "Ảnh bổ sung".'; end if;
      end loop;
    end if;
  end loop;
end $$;

-- hồ sơ kỹ thuật: chỉ 3 máy có thật trong danh mục; serial chưa có thì để trống
insert into gl."ThietBiDongHo" (khoa, stt, du_lieu, nguon, sua_boi)
select gen_random_uuid()::text, nextval('gl.stt_moi'), d || jsonb_build_object('Ngày', '2026-12-07', 'Loại', 'Hồ sơ thiết bị', 'Từ lúc', '', 'Trạng thái', 'Đã xác minh',
  'Người ghi', 'GreenLog (Nâng cấp 11)', 'Giờ ghi', gl.bay_gio(), 'Số serial', ''), 'app', 'GreenLog (Nâng cấp 11)'
from (values
  (jsonb_build_object('Mã', 'HS-SM', 'Mã thiết bị', 'SM', 'Thiết bị', 'Sand Man', 'Model', 'Sand Man 850', 'Nhóm thiết bị', 'Máy sàng cát bãi biển (tự hành)',
    'Phương pháp', 'B', 'Có đồng hồ giờ', 'Không', 'Nhiên liệu', 'Xăng (động cơ Honda 5,5 HP)', 'Yêu cầu ảnh', 'Ảnh bãi sau khi sàng (không bắt buộc)',
    'Máy kéo', '', 'Đơn vị quản lý', 'Bộ phận Cảnh quan', 'Người được dùng', 'Nhân viên nội bộ, Tổ trưởng, Trưởng bộ phận', 'Một người dùng một lúc', 'Có',
    'Căn cứ', 'Danh mục máy GreenLog (MAY_MOC) và ảnh máy 30/11')),
  (jsonb_build_object('Mã', 'HS-HB', 'Mã thiết bị', 'HB', 'Thiết bị', 'H.Barber', 'Model', 'H.Barber Surf Rake 400', 'Nhóm thiết bị', 'Máy sàng cát kéo theo',
    'Phương pháp', 'C', 'Có đồng hồ giờ', 'Không', 'Nhiên liệu', 'Không có động cơ riêng (chạy bằng thủy lực, PTO của Kubota)', 'Yêu cầu ảnh', 'Ảnh bãi sau khi sàng (không bắt buộc)',
    'Máy kéo', 'KB', 'Đơn vị quản lý', 'Bộ phận Cảnh quan', 'Người được dùng', 'Nhân viên nội bộ, Tổ trưởng, Trưởng bộ phận', 'Một người dùng một lúc', 'Có',
    'Căn cứ', 'Anh xác nhận 30/11: Kubota L5018VN làm đầu kéo H.Barber')),
  (jsonb_build_object('Mã', 'HS-KB', 'Mã thiết bị', 'KB', 'Thiết bị', 'Kubota', 'Model', 'Kubota L5018VN (động cơ V2403-M-DI, 50 HP)', 'Nhóm thiết bị', 'Máy kéo, vận chuyển',
    'Phương pháp', 'A', 'Có đồng hồ giờ', 'Có', 'Nhiên liệu', 'Dầu diesel', 'Yêu cầu ảnh', 'Ảnh đồng hồ lúc nhận và trả (bắt buộc)',
    'Máy kéo', '', 'Thiết bị phụ thuộc', 'HB', 'Đơn vị quản lý', 'Bộ phận Cảnh quan', 'Người được dùng', 'Nhân viên nội bộ, Tổ trưởng, Trưởng bộ phận', 'Một người dùng một lúc', 'Có',
    'Căn cứ', 'Anh xác nhận 30/11 và Nâng cấp 11'))
) v(d)
where not exists (select 1 from gl."ThietBiDongHo" t where t.du_lieu->>'Mã' = v.d->>'Mã');

revoke all on all functions in schema gl from public, anon, authenticated;
revoke all on all tables in schema gl from public, anon, authenticated;
do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'gl\_%' loop
    execute format('revoke all on function %s from public, authenticated', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;
