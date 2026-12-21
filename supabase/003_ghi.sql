-- GreenLog · GĐ2 · Ghi dữ liệu thẳng vào Supabase (ghi / ghiNhieu / sua / xoa / hoàn tác)
-- Cùng quy tắc với máy chủ Apps Script: quyền theo phân hệ, bắt buộc ảnh, khóa họp, tự điền người/giờ/ngày, mã số tự tăng,
-- chỉ xóa dòng của mình trong ngày (trừ người duyệt), chống gửi trùng (cid), hoàn tác trong 2 phút. Chạy lại an toàn.
create table if not exists gl.cau_hinh (k text primary key, v jsonb not null);
alter table gl.cau_hinh enable row level security;
insert into gl.cau_hinh (k, v) select key, value from jsonb_each('{"cot_nguoi":["Người thêm","Người ghi","Người tạo","Người tick","Người phun","Người báo","Người chấm","Người đọc","Người đăng ký","Người đề xuất","Người lập","Người phát hiện","Người tuần tra","Người kích hoạt","Người"],"cot_gio":["Giờ thêm","Giờ ghi","Giờ tạo","Giờ tick","Giờ đăng ký","Thời điểm","Ngày giờ","Kích hoạt lúc","Cập nhật gần nhất"],"ma_so":{"ViecPhatSinh":["Mã PS","PS"],"Hop":["Mã họp","H"],"DaoTao":["Mã ĐT","ĐT"],"ThuVienSOP":["Mã SOP","SOP"],"Phieu":["Mã phiếu","P"],"DichHai":["Mã DH","DH"],"NhatKyPhunBon":["Mã NK","NK"],"SuKien":["Mã SK","SK"],"DuAn":["Mã DA","DA"],"TuanTra":["Mã tuần tra","TT"],"ViecLapLai":["Mã LL","LL"],"CongNhanDangKy":["Mã ĐK","ĐK"],"DeXuatThuoc":["Mã ĐX","ĐX"],"KeHoachTuan":["Mã KHT","KT"],"KeHoachDinhKy":["Mã KH","KH"],"CongThucPha":["Mã CT","CT"],"PhieuSuaCong":["Mã phiếu","SC"],"CanhBaoBao":["Mã đợt","BAO"]},"cot_anh":{"Tuoi":"Ảnh","ViecHangNgay":"Ảnh","VeSinhBien":"Ảnh","KiemTraBien":"Ảnh","CayNoiThat":"Ảnh","PhanCompost":"Ảnh","VuonUom":"Ảnh","VuonUomNoiThat":"Ảnh","DongHoNuoc":"Ảnh","ThuHoach":"Ảnh cân","NhatKyPhunBon":"Ảnh","SoTrongCay":"Ảnh","TuiThuocDua":"Ảnh","BaoTriMay":"Ảnh","DichHai":"Ảnh","BatThuong":"Ảnh"},"nha_thau_ghi":["BaoCaoTuan","KeHoachTuan","KhoKhan","DaoTaoDeXuat","DaoTao","DaoTaoDiemDanh","KetQuaThi","SOPDoc"]}'::jsonb)
on conflict (k) do update set v = excluded.v;

create table if not exists gl.su_kien (id bigserial primary key, luc timestamptz not null default now(), loai text not null, bang text not null,
  khoa jsonb, du_lieu jsonb, nguoi text);
alter table gl.su_kien enable row level security;
-- bảng có thông báo sau khi ghi/sửa (giống sauGhi_ / sauSua_ của máy chủ)
create or replace function gl.bang_thong_bao(p text) returns text[] language sql immutable as $$
  select case p when 'ghi' then array['CongNhanDangKy','DeXuatThuoc','DichHai','NhatKyPhunBon','BatThuong','VuonRau'] else array['BatThuong','DichHai'] end $$;

create or replace function gl.cfg(p text) returns jsonb language sql stable as $$ select v from gl.cau_hinh where k = p $$;
create or replace function gl.bay_gio() returns text language sql stable as $$ select to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS') $$;
create or replace function gl.hom_nay() returns text language sql stable as $$ select to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') $$;

-- giá trị jsonb → chuỗi giống String(v) / mảng nối ' | '
create or replace function gl.chuoi(v jsonb) returns text language sql immutable as $$
  select case jsonb_typeof(v) when 'string' then v #>> '{}' when 'null' then '' when 'array' then
    (select coalesce(string_agg(case jsonb_typeof(e) when 'string' then e #>> '{}' when 'null' then '' else e::text end, ' | ' order by i), '') from jsonb_array_elements(v) with ordinality x(e, i))
    else v::text end $$;

-- điều kiện lọc (giống khop_ / docNhieu)
create or replace function gl.dieu_kien(loc jsonb) returns text language plpgsql immutable as $$
declare w text := 'not da_xoa'; k text; v jsonb;
begin
  for k, v in select * from jsonb_each(case when jsonb_typeof(loc) = 'object' then loc else '{}'::jsonb end) loop
    if jsonb_typeof(v) = 'array' then
      w := w || format(' and coalesce(du_lieu->>%L, %L) = any (array(select jsonb_array_elements_text(%L::jsonb)))', k, chr(1), v);
    elsif jsonb_typeof(v) = 'object' then
      if jsonb_typeof(v->'tu') not in ('null') then w := w || format(' and (du_lieu->>%L) collate "C" >= %L', k, v->>'tu'); end if;
      if jsonb_typeof(v->'den') not in ('null') then w := w || format(' and (du_lieu->>%L) collate "C" <= %L', k, v->>'den'); end if;
    else w := w || format(' and du_lieu @> %L::jsonb', jsonb_build_object(k, v #>> '{}'));
    end if;
  end loop;
  return w;
end $$;

create or replace function gl.can(u gl.phien, ph text, cap int) returns void language plpgsql stable as $$
begin if coalesce((u.quyen->>ph)::int, 0) < cap then raise exception 'Anh/chị chưa có quyền này'; end if; end $$;

create or replace function gl.quyen_bang(u gl.phien, p_bang text, cap int, hd text default null) returns void language plpgsql stable as $$
declare b gl.cau_hinh_bang;
begin
  select * into b from gl.cau_hinh_bang where bang = p_bang; if not found then raise exception 'Không có bảng %', p_bang; end if;
  if u.khach then raise exception 'Anh/chị chưa có quyền này'; end if;
  if p_bang = 'GopY' and cap = 2 and hd is null then return; end if; -- 21/12: ai đăng nhập (trừ khách) cũng gửi được góp ý app
  if p_bang = 'DuAnTienDo' and cap = 2 and coalesce((u.quyen->>'duan')::int, 0) >= 2 then return; end if;
  if p_bang = 'SuKien' and hd = 'sua' and cap = 2 and coalesce((u.quyen->>'sukien')::int, 0) >= 2 then return; end if;
  if cap >= 2 and u.nhom = 'Quản lý nhà thầu' and gl.cfg('nha_thau_ghi') ? p_bang then return; end if;
  if cap >= 2 then cap := greatest(cap, b.cap_ghi); end if;
  perform gl.can(u, b.phan_he, cap);
end $$;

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

create or replace function gl.khoa_hop(u gl.phien, p_bang text, ds jsonb) returns void language plpgsql stable as $$
declare d jsonb; tuan text; thu2 text;
begin
  if u.nhom = 'Trưởng bộ phận' or p_bang not in ('BaoCaoTuan', 'KeHoachTuan') or to_regclass('gl."Hop"') is null then return; end if;
  for d in select * from jsonb_array_elements(ds) loop
    tuan := coalesce(d->>'Tuần', ''); if tuan !~ '^\d{4}-\d{2}-\d{2}$' then continue; end if;
    thu2 := case when p_bang = 'BaoCaoTuan' then to_char(tuan::date + 7, 'YYYY-MM-DD') else tuan end;
    if exists (select 1 from gl."Hop" where not da_xoa and du_lieu->>'Mã họp' = 'HT' || substr(replace(thu2, '-', ''), 3)
               and coalesce(du_lieu->>'Trạng thái', '') ~ 'Đang họp|Đã duyệt kết thúc') then
      raise exception 'Báo cáo, kế hoạch tuần đã khóa vì cuộc họp đã bắt đầu. Cần sửa thì báo Trưởng bộ phận mở lại.'; end if;
  end loop;
end $$;

-- điền giống dien_ (ảnh đã được tải lên Drive trước, ở đây chỉ còn mã ảnh)
create or replace function gl.dien(u gl.phien, p_bang text, dong jsonb) returns jsonb language plpgsql as $$
declare r jsonb := '{}'; k text; v jsonb; c text; m jsonb; tien text; n int;
begin
  for k, v in select * from jsonb_each(dong) loop r := r || jsonb_build_object(k, gl.chuoi(v)); end loop;
  for c in select jsonb_array_elements_text(gl.cfg('cot_nguoi')) loop if r ? c and r->>c = '' then r := r || jsonb_build_object(c, u.ten); end if; end loop;
  for c in select jsonb_array_elements_text(gl.cfg('cot_gio')) loop if r ? c and r->>c = '' then r := r || jsonb_build_object(c, gl.bay_gio()); end if; end loop;
  if not exists (select 1 from jsonb_array_elements_text(gl.cfg('cot_gio')) cg(ten) where r ? cg.ten) and not r ? 'Giờ' then r := r || jsonb_build_object('Giờ ghi', gl.bay_gio()); end if;
  if r ? 'Ngày' and r->>'Ngày' = '' then r := r || jsonb_build_object('Ngày', gl.hom_nay()); end if;
  m := gl.cfg('ma_so')->p_bang;
  if m is not null and coalesce(r->>(m->>0), '') = '' then
    tien := (m->>1) || to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYMMDD') || '-';
    perform gl.tao_bang(p_bang);
    execute format('select count(*) from gl.%I where not da_xoa and starts_with(coalesce(du_lieu->>%L, %L), %L)', p_bang, m->>0, '', tien) into n;
    r := r || jsonb_build_object(m->>0, tien || lpad((n + 1)::text, 3, '0'));
  end if;
  return r;
end $$;

create or replace function gl.lenh_cu(p_cid text) returns jsonb language sql stable as $$ select ket_qua from gl.lenh where cid = p_cid $$;

-- ghi một dòng (p_thay = null) hoặc nhiều dòng; p_thay = các cột xác định dòng cũ cần thay
-- kiểm tra riêng từng bảng trước khi ghi (009_nuoc.sql thay bằng bản đầy đủ)
create or replace function gl.ghi_kiem(u gl.phien, p_bang text, ds jsonb) returns void language plpgsql as $$ begin return; end $$;

create or replace function public.gl_ghi(p_phien text, p_bang text, p_dong jsonb, p_nhieu boolean default false, p_thay jsonb default null, p_cid text default null)
returns jsonb language plpgsql security definer set search_path = gl, public, extensions as $$
declare u gl.phien; ds jsonb; moi jsonb := '[]'; d jsonb; bo text[] := '{}'; khoa_moi text[] := '{}'; kq jsonb; w text; k text; c jsonb;
begin
  u := gl.nguoi(p_phien);
  if p_cid is not null then c := gl.lenh_cu(p_cid); if c is not null then return c; end if; end if;
  ds := case when p_nhieu then p_dong else jsonb_build_array(p_dong) end;
  perform gl.quyen_bang(u, p_bang, 2); perform gl.can_anh(p_bang, ds); perform gl.khoa_hop(u, p_bang, ds);
  perform pg_advisory_xact_lock(hashtext('gl.' || p_bang)); perform gl.tao_bang(p_bang);
  for d in select * from jsonb_array_elements(ds) loop moi := moi || jsonb_build_array(gl.dien(u, p_bang, d)); end loop;
  perform gl.ghi_kiem(u, p_bang, moi);
  if jsonb_typeof(p_thay) = 'array' and jsonb_array_length(p_thay) > 0 then
    w := '(' || (select string_agg('(' || (select string_agg(format('du_lieu->>%L = %L', c2, n->>c2), ' and ') from jsonb_array_elements_text(p_thay) c2) || ')', ' or ') from jsonb_array_elements(moi) n) || ')';
    execute format('with x as (update gl.%I set da_xoa = true, sua_luc = now(), sua_boi = %L where not da_xoa and %s returning khoa) select coalesce(array_agg(khoa), %L) from x', p_bang, u.ten, w, '{}') into bo;
  end if;
  execute format($f$ with ins as (insert into gl.%I (khoa, stt, du_lieu, nguon, sua_boi)
      select gen_random_uuid()::text, nextval('gl.stt_moi'), x, 'app', $2 from jsonb_array_elements($1) with ordinality e(x, i) order by i returning khoa, stt)
    select array_agg(khoa order by stt) from ins $f$, p_bang) into khoa_moi using moi, u.ten;
  if p_bang = any (gl.bang_thong_bao('ghi')) then
    insert into gl.su_kien (loai, bang, du_lieu, nguoi) select 'ghi', p_bang, x, u.ten from jsonb_array_elements(moi) x;
  end if;
  kq := jsonb_build_object('data', case when p_nhieu then moi else moi->0 end);
  if p_cid is not null then
    insert into gl.lenh (cid, ket_qua) values (p_cid, kq || jsonb_build_object('hoan', 'SB:' || p_cid)) on conflict do nothing;
    update gl.lenh set ket_qua = ket_qua || jsonb_build_object('_hoan', jsonb_build_object('ai', u.ten, 'bang', p_bang, 'xoa', to_jsonb(khoa_moi), 'khoi', to_jsonb(bo))) where cid = p_cid;
    kq := kq || jsonb_build_object('hoan', 'SB:' || p_cid);
  end if;
  return kq;
end $$;

-- kiểm tra riêng từng bảng trước khi sửa (006_kubota.sql thay bằng bản đầy đủ)
create or replace function gl.sua_kiem(u gl.phien, p_bang text, p_khoa jsonb, doi jsonb, p_ly_do text) returns void language plpgsql as $$ begin return; end $$;

create or replace function public.gl_sua(p_phien text, p_bang text, p_khoa jsonb, p_doi jsonb, p_ly_do text default null, p_cid text default null)
returns jsonb language plpgsql security definer set search_path = gl, public, extensions as $$
declare u gl.phien; doi jsonb := '{}'; k text; v jsonb; n int; kq jsonb; c jsonb;
begin
  u := gl.nguoi(p_phien);
  if p_cid is not null then c := gl.lenh_cu(p_cid); if c is not null then return c; end if; end if;
  perform gl.quyen_bang(u, p_bang, case when exists (select 1 from jsonb_each(p_doi) e where e.key in ('Khóa', 'Người duyệt', 'Giờ duyệt') or gl.chuoi(e.value) = 'Đã duyệt') then 3 else 2 end, 'sua');
  for k, v in select * from jsonb_each(p_doi) loop doi := doi || jsonb_build_object(k, gl.chuoi(v)); end loop;
  perform gl.sua_kiem(u, p_bang, p_khoa, doi, p_ly_do);
  if to_regclass(format('gl.%I', p_bang)) is null then n := 0; else
    execute format('update gl.%I set du_lieu = du_lieu || $1, sua_luc = now(), sua_boi = $2, phien_ban = phien_ban + 1 where %s', p_bang, gl.dieu_kien(p_khoa)) using doi, u.ten;
    get diagnostics n = row_count; end if;
  if n > 0 and p_bang = any (gl.bang_thong_bao('sua')) then insert into gl.su_kien (loai, bang, khoa, du_lieu, nguoi) values ('sua', p_bang, p_khoa, doi, u.ten); end if;
  if p_ly_do is not null and p_ly_do <> '' then
    perform gl.tao_bang('NhatKyThayDoi');
    insert into gl."NhatKyThayDoi" (khoa, stt, du_lieu, nguon, sua_boi) values (gen_random_uuid()::text, nextval('gl.stt_moi'),
      jsonb_build_object('Thời điểm', gl.bay_gio(), 'Người', u.ten, 'Trang', p_bang, 'Mã bản ghi', p_khoa::text, 'Trường', (select string_agg(key, ', ') from jsonb_each(doi)),
        'Giá trị mới', (select string_agg(key || ': ' || (value #>> '{}'), '; ') from jsonb_each(doi)), 'Lý do', p_ly_do), 'app', u.ten);
  end if;
  kq := jsonb_build_object('data', jsonb_build_object('n', n));
  if p_cid is not null then insert into gl.lenh (cid, ket_qua) values (p_cid, kq) on conflict do nothing; end if;
  return kq;
end $$;

create or replace function public.gl_xoa(p_phien text, p_bang text, p_khoa jsonb, p_cid text default null)
returns jsonb language plpgsql security definer set search_path = gl, public, extensions as $$
declare u gl.phien; n int := 0; w text; kq jsonb; c jsonb; hn text := gl.hom_nay();
begin
  u := gl.nguoi(p_phien);
  if p_cid is not null then c := gl.lenh_cu(p_cid); if c is not null then return c; end if; end if;
  perform gl.quyen_bang(u, p_bang, 2, 'xoa');
  if to_regclass(format('gl.%I', p_bang)) is not null then
    w := gl.dieu_kien(p_khoa);
    if coalesce((u.quyen->>'homnay')::int, 0) < 3 then
      w := w || format(' and exists (select 1 from jsonb_array_elements_text(%L::jsonb) c where du_lieu->>c = %L) and exists (select 1 from jsonb_each_text(du_lieu) e where starts_with(e.value, %L))', gl.cfg('cot_nguoi'), u.ten, hn);
    end if;
    execute format('update gl.%I set da_xoa = true, sua_luc = now(), sua_boi = $1 where %s', p_bang, w) using u.ten;
    get diagnostics n = row_count;
  end if;
  if n = 0 then raise exception 'Chỉ xóa được dòng do mình ghi trong hôm nay.'; end if;
  kq := jsonb_build_object('data', jsonb_build_object('n', n));
  if p_cid is not null then insert into gl.lenh (cid, ket_qua) values (p_cid, kq) on conflict do nothing; end if;
  return kq;
end $$;

-- hoàn tác lần ghi vừa rồi (chỉ người ghi, trong 2 phút)
create or replace function public.gl_hoan_tac(p_phien text, p_ma text)
returns jsonb language plpgsql security definer set search_path = gl, public, extensions as $$
declare u gl.phien; l gl.lenh; h jsonb;
begin
  u := gl.nguoi(p_phien);
  select * into l from gl.lenh where cid = substr(p_ma, 4); h := l.ket_qua->'_hoan';
  if h is null then raise exception 'Không hoàn tác được nữa (quá thời gian).'; end if;
  if h->>'ai' <> u.ten then raise exception 'Chỉ người vừa lưu mới hoàn tác được.'; end if;
  if now() - l.luc > interval '2 minutes' then raise exception 'Đã quá thời gian hoàn tác.'; end if;
  execute format('update gl.%I set da_xoa = true, sua_luc = now(), sua_boi = $1 where khoa = any (array(select jsonb_array_elements_text($2)))', h->>'bang') using u.ten, h->'xoa';
  execute format('update gl.%I set da_xoa = false, sua_luc = now(), sua_boi = $1 where khoa = any (array(select jsonb_array_elements_text($2)))', h->>'bang') using u.ten, h->'khoi';
  update gl.lenh set ket_qua = ket_qua - '_hoan' where cid = l.cid;
  return jsonb_build_object('data', jsonb_build_object('ok', true));
end $$;

delete from gl.lenh where luc < now() - interval '7 days';
revoke all on all functions in schema gl from public, anon, authenticated;
revoke all on all tables in schema gl from public, anon, authenticated;
do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'gl\_%' loop
    execute format('revoke all on function %s from public, authenticated', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;
