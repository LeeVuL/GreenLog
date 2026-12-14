-- GreenLog · 0.18.0 (14/12/2026): Trưởng bộ phận toàn quyền cập nhật dữ liệu (yêu cầu 3)
-- Chạy sau 011. Chạy lại nhiều lần được. Không đổi dữ liệu, chỉ đổi hàm kiểm tra.
--  1. Nhập bổ sung thay nhân viên (dòng có "Nhập bổ sung" = 'Trưởng bộ phận nhập thay'): không bắt buộc ảnh; CHỈ Trưởng bộ phận được ghi dòng này.
--  2. Sửa ảnh: Trưởng bộ phận được xóa riêng ảnh sai / thay ảnh trên mọi bảng (kể cả đồng hồ nước, Kubota). Nhân viên vẫn không thay, không xóa ảnh gốc.

create or replace function gl.can_anh(p_bang text, ds jsonb) returns void language plpgsql stable as $$
declare c text := gl.cfg('cot_anh')->>p_bang;
begin
  if c is null or jsonb_array_length(ds) = 0 then return; end if;
  if not exists (select 1 from jsonb_array_elements(ds) x where coalesce(x->>'Nhập bổ sung', '') <> 'Trưởng bộ phận nhập thay') then return; end if; -- 0.18
  if p_bang = 'TuiThuocDua' and not exists (select 1 from jsonb_array_elements(ds) x where x->>'Loại dòng' is distinct from 'Cây') then return; end if;
  if p_bang = 'DongHoNuoc' and not exists (select 1 from jsonb_array_elements(ds) x where coalesce(x->>'Trạng thái', '') not in ('Không bơm', 'Đầu kỳ') and coalesce(x->>'Nhập bổ sung', '') = '') then return; end if;
  if p_bang = 'MaySangCat' and not exists (select 1 from jsonb_array_elements(ds) x where not (x->>'Loại' = 'Không sàng' or x->>'Bảo trì' in ('Đọc đồng hồ giờ', 'Đổ xăng'))) then return; end if;
  if not exists (select 1 from jsonb_array_elements(ds) x where trim(gl.chuoi(coalesce(x->c, x->'Ảnh', 'null'))) <> '') then
    raise exception 'Cần ít nhất 1 ảnh hiện trường cho việc này'; end if;
end $$;

create or replace function gl.ghi_kiem(u gl.phien, p_bang text, ds jsonb) returns void language plpgsql as $$
declare d jsonb; tbp boolean := coalesce((u.quyen->>'homnay')::int, 0) >= 3; hom text := left(gl.bay_gio(), 10); cu jsonb;
begin
  if tbp then return; end if;
  if exists (select 1 from jsonb_array_elements(ds) x where coalesce(x->>'Nhập bổ sung', '') = 'Trưởng bộ phận nhập thay') then
    raise exception 'Chỉ Trưởng bộ phận nhập bổ sung thay nhân viên.'; end if;
  if p_bang <> 'DongHoNuoc' then return; end if;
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

-- sửa: giữ nguyên mọi kiểm tra của 009 cho nhân viên; Trưởng bộ phận được thay/xóa ảnh (lý do bắt buộc khi đổi ảnh gốc)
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
      if p_bang = 'KubotaLuot' then
        foreach k in array array['Ảnh nhận', 'Ảnh trả'] loop
          if doi ? k and coalesce(cu->>k, '') <> '' and position(cu->>k in coalesce(doi->>k, '')) = 0 then
            raise exception 'Không thay, không xóa ảnh đồng hồ gốc. Ảnh thêm thì ghi vào "Ảnh bổ sung".'; end if;
        end loop;
      end if;
      if p_bang = 'DongHoNuoc' and doi ? 'Ảnh' and coalesce(cu->>'Ảnh', '') <> '' and position(cu->>'Ảnh' in coalesce(doi->>'Ảnh', '')) = 0 then
        raise exception 'Không thay, không xóa ảnh đồng hồ gốc. Ảnh thêm thì ghi vào "Ảnh bổ sung".'; end if;
    else
      if exists (select 1 from unnest(so) t where doi ? t and coalesce(cu->>t, '') <> '' and doi->>t is distinct from cu->>t) and coalesce(trim(p_ly_do), '') = '' then
        raise exception 'Sửa % cần ghi lý do.', case p_bang when 'KubotaLuot' then 'số đồng hồ' when 'MaySangCat' then 'giờ chạy máy' else 'chỉ số đồng hồ nước' end; end if;
      if (doi ? 'Ảnh' or doi ? 'Ảnh nhận' or doi ? 'Ảnh trả') and coalesce(trim(p_ly_do), '') = '' then
        raise exception 'Thay, xóa ảnh gốc cần ghi lý do.'; end if;
    end if;
  end loop;
end $$;
