-- GreenLog · Nâng cấp 12 (07/12/2026): chuẩn hóa nhật ký đồng hồ nước và chỉ số đầu kỳ
-- Chạy sau 008_cho_muon.sql (và bản 003 có gl.ghi_kiem). Chạy lại nhiều lần được.
--  1. DongHoNuoc vẫn là nguồn duy nhất. Thêm loại dòng 'Đầu kỳ' (căn cứ tính, không phải lượng dùng) và dòng 'Nhập bổ sung' (ngày cũ).
--  2. Chỉ Trưởng bộ phận: đặt đầu kỳ, bổ sung ngày cũ, sửa dòng đã xác minh; sửa chỉ số đã ghi phải có lý do (vào NhatKyThayDoi + gl.lich_su).
--  3. Cấu hình từng đồng hồ (đơn vị, số lẻ, ngưỡng tăng đột biến, đồng hồ cấp trên) ở ThietBiDongHo, Loại 'Cấu hình đồng hồ nước'.
--  4. Dữ liệu thật: DH01 Nước sau xử lý, đầu kỳ 30/11/2026 = 9775 m³ (Trưởng bộ phận cung cấp, chưa có ảnh). Không sửa chỉ số 01/12.

-- ảnh: dòng đầu kỳ, bổ sung ngày cũ của Trưởng bộ phận không bắt buộc ảnh (app ghi "Chưa có ảnh minh chứng")
create or replace function gl.can_anh(p_bang text, ds jsonb) returns void language plpgsql stable as $$
declare c text := gl.cfg('cot_anh')->>p_bang;
begin
  if c is null or jsonb_array_length(ds) = 0 then return; end if;
  if p_bang = 'TuiThuocDua' and not exists (select 1 from jsonb_array_elements(ds) x where x->>'Loại dòng' is distinct from 'Cây') then return; end if;
  if p_bang = 'DongHoNuoc' and not exists (select 1 from jsonb_array_elements(ds) x where coalesce(x->>'Trạng thái', '') not in ('Không bơm', 'Đầu kỳ') and coalesce(x->>'Nhập bổ sung', '') = '') then return; end if; -- nâng cấp 12: đầu kỳ, bổ sung ngày cũ không bắt buộc ảnh (ghi rõ thiếu minh chứng)
  if p_bang = 'MaySangCat' and not exists (select 1 from jsonb_array_elements(ds) x where not (x->>'Loại' = 'Không sàng' or x->>'Bảo trì' in ('Đọc đồng hồ giờ', 'Đổ xăng'))) then return; end if;
  if not exists (select 1 from jsonb_array_elements(ds) x where trim(gl.chuoi(coalesce(x->c, x->'Ảnh', 'null'))) <> '') then
    raise exception 'Cần ít nhất 1 ảnh hiện trường cho việc này'; end if;
end $$;

create or replace function gl.ghi_kiem(u gl.phien, p_bang text, ds jsonb) returns void language plpgsql as $$
declare d jsonb; tbp boolean := coalesce((u.quyen->>'homnay')::int, 0) >= 3; hom text := left(gl.bay_gio(), 10); cu jsonb;
begin
  if p_bang <> 'DongHoNuoc' or tbp then return; end if;
  for d in select * from jsonb_array_elements(ds) loop
    if coalesce(d->>'Trạng thái', '') = 'Đầu kỳ' then raise exception 'Chỉ Trưởng bộ phận đặt chỉ số đầu kỳ.'; end if;
    if coalesce(d->>'Nhập bổ sung', '') <> '' or coalesce(d->>'Ngày', hom) < (left(gl.bay_gio(), 10)::date - 1)::text then
      raise exception 'Chỉ Trưởng bộ phận bổ sung chỉ số của ngày đã qua.'; end if;
    select du_lieu into cu from gl."DongHoNuoc" where not da_xoa and du_lieu->>'Ngày' = d->>'Ngày' and du_lieu->>'Mã đồng hồ' = d->>'Mã đồng hồ' limit 1;
    if cu is not null and coalesce(cu->>'Xác minh', '') in ('Đã xác minh', 'Đã điều chỉnh') then
      raise exception 'Chỉ số ngày % đã được xác minh, không ghi đè được. Cần sửa thì báo Trưởng bộ phận.', d->>'Ngày'; end if;
    if cu is not null and cu->>'Trạng thái' = 'Đầu kỳ' then raise exception 'Ngày % là chỉ số đầu kỳ, không ghi đè được.', d->>'Ngày'; end if;
  end loop;
end $$;

-- kiểm tra khi sửa: KubotaLuot, MaySangCat (giữ nguyên 007) + DongHoNuoc
create or replace function gl.sua_kiem(u gl.phien, p_bang text, p_khoa jsonb, doi jsonb, p_ly_do text) returns void language plpgsql as $$
declare
  cu jsonb; xm text; k text;
  tbp boolean := coalesce((u.quyen->>'homnay')::int, 0) >= 3;
  chi_tbp text[] := array['Người xác minh', 'Lúc xác minh', 'Kết quả kiểm tra', 'Ngoại lệ', 'Đồng hồ nhận gốc', 'Đồng hồ trả gốc',
    'Bằng chứng điều chỉnh', 'Lý do điều chỉnh', 'Người điều chỉnh', 'Lúc điều chỉnh', 'Yêu cầu giải trình', 'Giờ bắt đầu gốc', 'Giờ kết thúc gốc',
    'Chỉ số gốc', 'Ước tính (m³)', 'Căn cứ ước tính', 'Nhập bổ sung'];
  so text[];
begin
  if p_bang not in ('KubotaLuot', 'MaySangCat', 'DongHoNuoc') or to_regclass(format('gl.%I', p_bang)) is null then return; end if;
  so := case p_bang when 'KubotaLuot' then array['Đồng hồ nhận', 'Giờ máy nhận', 'Đồng hồ trả', 'Giờ máy trả']
    when 'MaySangCat' then array['Giờ bắt đầu', 'Giờ kết thúc'] else array['Chỉ số', 'Chỉ số cuối đồng hồ cũ', 'Ngày', 'Giờ đọc'] end;
  for cu in execute format('select du_lieu from gl.%I where not da_xoa and %s', p_bang, gl.dieu_kien(p_khoa)) loop
    if p_bang = 'MaySangCat' and coalesce(cu->>'Bảo trì', '') <> 'Vận hành' then continue; end if;
    xm := coalesce(cu->>'Xác minh', '');
    if not tbp then
      if exists (select 1 from unnest(chi_tbp) t where doi ? t) then raise exception 'Chỉ Trưởng bộ phận xác minh, điều chỉnh nhật ký.'; end if;
      if doi ? 'Xác minh' and not (doi->>'Xác minh' = 'Đã giải trình' and xm in ('Chờ giải trình', 'Đã giải trình')) then
        raise exception 'Chỉ Trưởng bộ phận đổi trạng thái xác minh.'; end if;
      if (doi ? 'Giải trình' or doi ? 'Nguyên nhân') and xm not in ('Chờ giải trình', 'Đã giải trình') then
        raise exception 'Lượt này chưa được yêu cầu giải trình.'; end if;
      if p_bang = 'DongHoNuoc' and (cu->>'Trạng thái' = 'Đầu kỳ' or coalesce(cu->>'Ngày', '') < (left(gl.bay_gio(), 10)::date - 1)::text) then
        raise exception 'Chỉ Trưởng bộ phận sửa chỉ số đầu kỳ hoặc chỉ số ngày đã qua.'; end if;
      foreach k in array so loop
        if doi ? k and coalesce(cu->>k, '') <> '' and doi->>k is distinct from cu->>k and (p_bang <> 'DongHoNuoc' or xm in ('Đã xác minh', 'Đã điều chỉnh')) then
          raise exception 'Không sửa được % đã ghi%. Ghi nhầm thì báo Trưởng bộ phận.',
            case p_bang when 'KubotaLuot' then 'số đồng hồ' when 'MaySangCat' then 'giờ bắt đầu, kết thúc' else 'chỉ số' end,
            case when xm in ('Đã xác minh', 'Đã điều chỉnh') then ' (đã xác minh)' else '' end; end if;
      end loop;
    elsif exists (select 1 from unnest(so) t where doi ? t and coalesce(cu->>t, '') <> '' and doi->>t is distinct from cu->>t)
          and coalesce(trim(p_ly_do), '') = '' then
      raise exception 'Sửa % cần ghi lý do.', case p_bang when 'KubotaLuot' then 'số đồng hồ' when 'MaySangCat' then 'giờ chạy máy' else 'chỉ số đồng hồ nước' end;
    end if;
    if p_bang = 'KubotaLuot' then
      foreach k in array array['Ảnh nhận', 'Ảnh trả'] loop
        if doi ? k and coalesce(cu->>k, '') <> '' and position(cu->>k in coalesce(doi->>k, '')) = 0 then
          raise exception 'Không thay, không xóa ảnh đồng hồ gốc. Ảnh thêm thì ghi vào "Ảnh bổ sung".'; end if;
      end loop;
    end if;
    if p_bang = 'DongHoNuoc' and doi ? 'Ảnh' and coalesce(cu->>'Ảnh', '') <> '' and position(cu->>'Ảnh' in coalesce(doi->>'Ảnh', '')) = 0 then
      raise exception 'Không thay, không xóa ảnh đồng hồ gốc. Ảnh thêm thì ghi vào "Ảnh bổ sung".'; end if;
  end loop;
end $$;

-- cấu hình 2 đồng hồ nước thật (danh mục diemkhac): đơn vị, số lẻ, ngưỡng; quan hệ theo cách báo cáo đang tính (DH02 tổng tưới gồm DH01)
insert into gl."ThietBiDongHo" (khoa, stt, du_lieu, nguon, sua_boi)
select gen_random_uuid()::text, nextval('gl.stt_moi'), d || jsonb_build_object('Ngày', '2026-12-07', 'Loại', 'Cấu hình đồng hồ nước', 'Từ lúc', '', 'Người ghi', 'GreenLog (Nâng cấp 12)', 'Giờ ghi', gl.bay_gio()), 'app', 'GreenLog (Nâng cấp 12)'
from (values
  (jsonb_build_object('Mã', 'CH-DH01', 'Mã thiết bị', 'DH01', 'Thiết bị', 'Nước sau xử lý', 'Đơn vị', 'm³', 'Số chữ số thập phân', '0', 'Ngưỡng tăng đột biến (m³/ngày)', '',
    'Nằm trong tổng của', 'DH02', 'Trạng thái', 'Đã xác minh', 'Căn cứ', 'Chỉ số nhân viên ghi 9853 → 10491 (01–07/12), số nguyên m³; Trưởng bộ phận cung cấp chỉ số cuối tháng 11 là 9775 m³. Báo cáo GreenLog đang tính DH02 (tổng nước tưới) đã gồm DH01: không cộng hai đồng hồ')),
  (jsonb_build_object('Mã', 'CH-DH02', 'Mã thiết bị', 'DH02', 'Thiết bị', 'Nước tưới sân vườn', 'Đơn vị', 'm³', 'Số chữ số thập phân', '0', 'Ngưỡng tăng đột biến (m³/ngày)', '',
    'Nằm trong tổng của', '', 'Trạng thái', 'Chưa xác minh', 'Căn cứ', 'Chỉ số 653327 không đổi từ 02/12 đến 07/12: cần xem ảnh để xác nhận đơn vị, số lẻ và đồng hồ có chạy không'))
) v(d)
where not exists (select 1 from gl."ThietBiDongHo" t where t.du_lieu->>'Mã' = v.d->>'Mã');

-- chỉ số đầu kỳ DH01 (không sửa dòng 01/12)
select gl.tao_bang('DongHoNuoc');
insert into gl."DongHoNuoc" (khoa, stt, du_lieu, nguon, sua_boi)
select gen_random_uuid()::text, nextval('gl.stt_moi'), jsonb_build_object('Ngày', '2026-11-30', 'Mã đồng hồ', 'DH01', 'Chỉ số', '9775', 'Trạng thái', 'Đầu kỳ', 'Giờ đọc', '',
  'Nguồn dữ liệu', 'Chỉ số cuối tháng 11 do Trưởng bộ phận cung cấp (Nâng cấp 12, 07/12/2026)', 'Người cung cấp', 'Lê Vũ', 'Người đọc', 'Lê Vũ', 'Người cập nhật', 'GreenLog (Nâng cấp 12, theo yêu cầu Trưởng bộ phận)',
  'Ảnh', '', 'Thiếu minh chứng', 'Chưa có ảnh minh chứng', 'Ghi chú', 'Căn cứ tính lượng nước ngày 01/12, không phải lượng nước tiêu thụ', 'Giờ ghi', gl.bay_gio(), 'Xác minh', 'Đã xác minh'), 'app', 'GreenLog (Nâng cấp 12)'
where not exists (select 1 from gl."DongHoNuoc" where not da_xoa and du_lieu->>'Mã đồng hồ' = 'DH01' and du_lieu->>'Ngày' = '2026-11-30');

revoke all on all functions in schema gl from public, anon, authenticated;
revoke all on all tables in schema gl from public, anon, authenticated;
do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'gl\_%' loop
    execute format('revoke all on function %s from public, authenticated', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;
