-- GreenLog · Giai đoạn 2 · Cơ sở dữ liệu Supabase (dự án greenlog, Singapore)
-- Chạy lại an toàn: mọi lệnh đều "if not exists" / "or replace".
-- Không chứa khóa bí mật. Khóa máy chủ chỉ lưu dạng băm SHA-256; bản gốc nằm trong Script Properties của Apps Script.
--
-- Thiết kế
--  * Schema gl (không mở ra API). Mỗi trang Google Sheet = một bảng gl."<TênTrang>" (dữ liệu vận hành)
--    hoặc gl."nen_<TênTrang>" (danh mục DuLieuNen, giữ nguyên từng ô).
--  * Cột: khoa (mã định danh duy nhất), stt (thứ tự như trên Sheet), du_lieu (jsonb: đúng tên cột, đúng giá trị hiển thị),
--    ngay (date, tự tách từ cột Ngày để lọc/tổng hợp nhanh), nguon ('sheet' = chuyển từ Sheet, 'app' = ghi mới),
--    da_xoa (xóa mềm), tao_luc/sua_luc/sua_boi/phien_ban. Mọi sửa/xóa lưu vết vào gl.lich_su.
--  * Không ai đọc/ghi bảng trực tiếp (RLS bật, không có policy cho anon/authenticated). Mọi truy cập qua hàm
--    gl_* kiểm tra phiên đăng nhập + quyền theo phân hệ (giống máy chủ Apps Script) hoặc khóa máy chủ.
--  * Múi giờ Asia/Ho_Chi_Minh; kỳ công 20 → 19 (gl.ky_cong).

create schema if not exists gl;
revoke all on schema gl from public, anon, authenticated;
create extension if not exists pgcrypto with schema extensions;

create table if not exists gl.khoa_may_chu (ten text primary key, bam text not null, tao_luc timestamptz not null default now());
alter table gl.khoa_may_chu enable row level security;

create table if not exists gl.phien (
  bam text primary key, email text, ten text, nhom text, vai_tro text, doi text,
  quyen jsonb not null default '{}', khach boolean not null default false,
  het timestamptz not null, tao_luc timestamptz not null default now());
alter table gl.phien enable row level security;
create index if not exists phien_het on gl.phien (het);

create table if not exists gl.cau_hinh_bang (bang text primary key, phan_he text not null, cap_ghi int not null default 2);
alter table gl.cau_hinh_bang enable row level security;

create table if not exists gl.lenh (cid text primary key, luc timestamptz not null default now(), ket_qua jsonb);
alter table gl.lenh enable row level security;

create table if not exists gl.lich_su (
  id bigserial primary key, luc timestamptz not null default now(), bang text not null, khoa text not null,
  hanh_dong text not null, cu jsonb, moi jsonb, nguoi text);
alter table gl.lich_su enable row level security;
create index if not exists lich_su_bang_khoa on gl.lich_su (bang, khoa);

create table if not exists gl.dong_bo (
  bang text primary key, nguon text, so_dong int, bam text, lan text, xong_luc timestamptz);
alter table gl.dong_bo enable row level security;

create table if not exists gl.sao_luu (
  id bigserial primary key, luc timestamptz not null default now(), so_bang int, so_dong int, tep text, ghi_chu text);
alter table gl.sao_luu enable row level security;

create sequence if not exists gl.stt_moi start 1000000000;

-- ngày từ chuỗi 'yyyy-mm-dd…' hoặc 'dd/mm/yyyy…'; sai định dạng → null (không báo lỗi)
create or replace function gl.ngay_tu(t text) returns date language plpgsql immutable as $$
begin
  if t ~ '^\d{4}-\d{2}-\d{2}' then return to_date(substr(t, 1, 10), 'YYYY-MM-DD'); end if;
  if t ~ '^\d{2}/\d{2}/\d{4}' then return to_date(substr(t, 1, 10), 'DD/MM/YYYY'); end if;
  return null;
exception when others then return null;
end $$;

-- kỳ công 20 → 19: ngày 20/11 → 19/12 là kỳ T12
create or replace function gl.ky_cong(d date) returns table (ky text, tu date, den date) language sql immutable as $$
  select 'T' || to_char(m, 'MM') || '.' || to_char(m, 'YYYY'), (m - interval '1 month' + interval '19 days')::date, (m + interval '18 days')::date
  from (select (date_trunc('month', d) + case when extract(day from d) >= 20 then interval '1 month' else interval '0' end)::date m) s
$$;

create or replace function gl.ghi_vet() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    if new.nguon = 'app' then insert into gl.lich_su (bang, khoa, hanh_dong, moi, nguoi) values (tg_table_name, new.khoa, 'them', new.du_lieu, new.sua_boi); end if;
  elsif tg_op = 'UPDATE' and new.da_xoa and not old.da_xoa then
    insert into gl.lich_su (bang, khoa, hanh_dong, cu, nguoi) values (tg_table_name, old.khoa, 'xoa', old.du_lieu, new.sua_boi);
  elsif tg_op = 'UPDATE' and old.da_xoa and not new.da_xoa then
    insert into gl.lich_su (bang, khoa, hanh_dong, moi, nguoi) values (tg_table_name, old.khoa, 'khoi_phuc', new.du_lieu, new.sua_boi);
  elsif tg_op = 'UPDATE' and old.du_lieu is distinct from new.du_lieu then
    insert into gl.lich_su (bang, khoa, hanh_dong, cu, moi, nguoi) values (tg_table_name, old.khoa, 'sua', old.du_lieu, new.du_lieu, new.sua_boi);
  elsif tg_op = 'DELETE' then
    insert into gl.lich_su (bang, khoa, hanh_dong, cu) values (tg_table_name, old.khoa, 'xoa_han', old.du_lieu);
  end if;
  return coalesce(new, old);
end $$;

-- tạo bảng cho một trang (tự tạo khi chuyển dữ liệu hoặc ghi lần đầu)
create or replace function gl.tao_bang(p text) returns void language plpgsql as $$
begin
  if p !~ '^[A-Za-z][A-Za-z0-9_]{0,60}$' then raise exception 'Tên bảng không hợp lệ: %', p; end if;
  if to_regclass(format('gl.%I', p)) is not null then return; end if;
  execute format($f$
    create table gl.%1$I (
      khoa text primary key,
      stt bigint not null,
      du_lieu jsonb not null,
      ngay date generated always as (gl.ngay_tu(du_lieu->>'Ngày')) stored,
      nguon text not null default 'app',
      lan text,
      da_xoa boolean not null default false,
      tao_luc timestamptz not null default now(),
      sua_luc timestamptz not null default now(),
      sua_boi text,
      phien_ban int not null default 1);
    create index on gl.%1$I (stt) where not da_xoa;
    create index on gl.%1$I (ngay) where not da_xoa;
    create index on gl.%1$I using gin (du_lieu jsonb_path_ops);
    alter table gl.%1$I enable row level security;
    create trigger ghi_vet after update or delete on gl.%1$I for each row execute function gl.ghi_vet();
    create trigger ghi_vet_them after insert on gl.%1$I for each row execute function gl.ghi_vet();
  $f$, p);
end $$;

create or replace function gl.kiem_may(p_khoa text) returns void language plpgsql security definer set search_path = gl, extensions as $$
begin
  if p_khoa is null or not exists (select 1 from gl.khoa_may_chu where ten = 'appscript' and bam = encode(extensions.digest(p_khoa, 'sha256'), 'hex')) then
    raise exception 'Sai khóa máy chủ';
  end if;
end $$;

create or replace function gl.nguoi(p_phien text) returns gl.phien language plpgsql stable security definer set search_path = gl, extensions as $$
declare u gl.phien;
begin
  select * into u from gl.phien where bam = encode(extensions.digest(coalesce(p_phien, ''), 'sha256'), 'hex') and het > now();
  if not found then raise exception 'HET_PHIEN'; end if;
  return u;
end $$;

/* ---------- Hàm cho máy chủ Apps Script (khóa máy chủ) ---------- */

-- chuyển / đồng bộ lại một trang theo lô. p_dong: [[stt, {…}], …]. p_tong: chỉ gửi ở lô cuối = số dòng của trang →
-- dòng chuyển từ Sheet không còn trên Sheet thì xóa mềm. Chạy lại bao nhiêu lần cũng ra cùng kết quả, không trùng.
drop function if exists public.gl_may_dong_bo(text, text, text, jsonb, boolean, text);
create or replace function public.gl_may_dong_bo(p_khoa text, p_bang text, p_lan text, p_dong jsonb, p_cuoi boolean default false, p_bam text default null, p_moc timestamptz default null)
returns jsonb language plpgsql security definer set search_path = gl, public, extensions as $$
declare n int := 0; m int := 0;
begin
  perform gl.kiem_may(p_khoa); perform gl.tao_bang(p_bang);
  if jsonb_array_length(coalesce(p_dong, '[]')) > 0 then
    execute format($f$
      insert into gl.%1$I as t (khoa, stt, du_lieu, nguon, lan, sua_boi)
      select 'S' || (x->>0), (x->>0)::bigint, x->1, 'sheet', $1, 'chuyen-doi' from jsonb_array_elements($2) x
      on conflict (khoa) do update set stt = excluded.stt, lan = excluded.lan, da_xoa = false,
        du_lieu = excluded.du_lieu,
        sua_luc = case when t.du_lieu is distinct from excluded.du_lieu or t.da_xoa then now() else t.sua_luc end,
        phien_ban = t.phien_ban + case when t.du_lieu is distinct from excluded.du_lieu then 1 else 0 end,
        sua_boi = 'chuyen-doi'
      where t.nguon = 'sheet' and ($3::timestamptz is null or t.sua_luc < $3::timestamptz)$f$, p_bang) using p_lan, p_dong, p_moc;
    get diagnostics n = row_count;
  end if;
  if p_cuoi then
    execute format('update gl.%I set da_xoa = true, sua_boi = %L, sua_luc = now() where nguon = %L and not da_xoa and coalesce(lan, %L) <> %L and ($1::timestamptz is null or sua_luc < $1::timestamptz)', p_bang, 'chuyen-doi', 'sheet', '', p_lan) using p_moc;
    get diagnostics m = row_count;
    insert into gl.dong_bo (bang, nguon, bam, lan, xong_luc) values (p_bang, 'sheet', p_bam, p_lan, now())
    on conflict (bang) do update set bam = excluded.bam, lan = excluded.lan, xong_luc = now();
    execute format('update gl.dong_bo set so_dong = (select count(*) from gl.%I where nguon = %L and not da_xoa) where bang = %L', p_bang, 'sheet', p_bang);
  end if;
  return jsonb_build_object('ghi', n, 'xoa_mem', m);
end $$;

-- đọc cả bảng: [[khoa, {…}], …] theo thứ tự stt
create or replace function public.gl_may_doc(p_khoa text, p_bang text, p_tu bigint default 0, p_so int default 100000)
returns jsonb language plpgsql security definer set search_path = gl, public, extensions as $$
declare r jsonb;
begin
  perform gl.kiem_may(p_khoa);
  if to_regclass(format('gl.%I', p_bang)) is null then return '[]'; end if;
  execute format('select coalesce(jsonb_agg(jsonb_build_array(khoa, du_lieu, stt) order by stt), %L) from (select khoa, du_lieu, stt from gl.%I where not da_xoa and stt > $1 order by stt limit $2) s', '[]', p_bang)
    into r using p_tu, p_so;
  return r;
end $$;

-- thêm dòng mới (bản thử ghi thẳng vào Supabase): trả về khóa
create or replace function public.gl_may_them(p_khoa text, p_bang text, p_dong jsonb, p_nguoi text default null)
returns jsonb language plpgsql security definer set search_path = gl, public, extensions as $$
declare r jsonb;
begin
  perform gl.kiem_may(p_khoa); perform gl.tao_bang(p_bang);
  execute format($f$ with ins as (
      insert into gl.%I (khoa, stt, du_lieu, nguon, sua_boi)
      select gen_random_uuid()::text, nextval('gl.stt_moi'), x, 'app', $2 from jsonb_array_elements($1) with ordinality as e(x, i) order by i
      returning khoa, stt) select coalesce(jsonb_agg(khoa order by stt), '[]') from ins $f$, p_bang) into r using p_dong, p_nguoi;
  return r;
end $$;

-- sửa theo khóa: p_sua = [{"k": khoa, "doi": {cột: giá trị}}]
create or replace function public.gl_may_sua(p_khoa text, p_bang text, p_sua jsonb, p_nguoi text default null)
returns int language plpgsql security definer set search_path = gl, public, extensions as $$
declare n int;
begin
  perform gl.kiem_may(p_khoa);
  execute format($f$ update gl.%I t set du_lieu = t.du_lieu || (x->'doi'), sua_luc = now(), sua_boi = $2, phien_ban = t.phien_ban + 1
    from jsonb_array_elements($1) x where t.khoa = x->>'k' and not t.da_xoa $f$, p_bang) using p_sua, p_nguoi;
  get diagnostics n = row_count; return n;
end $$;

create or replace function public.gl_may_xoa(p_khoa text, p_bang text, p_ds text[], p_nguoi text default null)
returns int language plpgsql security definer set search_path = gl, public, extensions as $$
declare n int;
begin
  perform gl.kiem_may(p_khoa);
  execute format('update gl.%I set da_xoa = true, sua_luc = now(), sua_boi = $2 where khoa = any($1) and not da_xoa', p_bang) using p_ds, p_nguoi;
  get diagnostics n = row_count; return n;
end $$;

-- máy chủ tạo phiên cho người đã đăng nhập Google (mã phiên chỉ lưu dạng băm)
create or replace function public.gl_may_tao_phien(p_khoa text, p_bam text, p_user jsonb, p_het timestamptz)
returns void language plpgsql security definer set search_path = gl, public, extensions as $$
begin
  perform gl.kiem_may(p_khoa);
  insert into gl.phien (bam, email, ten, nhom, vai_tro, doi, quyen, khach, het)
  values (p_bam, p_user->>'gmail', p_user->>'ten', p_user->>'nhom', p_user->>'vaiTro', p_user->>'doi', coalesce(p_user->'quyen', '{}'), coalesce((p_user->>'khach')::boolean, false), p_het)
  on conflict (bam) do update set email = excluded.email, ten = excluded.ten, nhom = excluded.nhom, vai_tro = excluded.vai_tro, doi = excluded.doi,
    quyen = excluded.quyen, khach = excluded.khach, het = excluded.het;
  delete from gl.phien where het < now() - interval '1 day';
end $$;

-- chuỗi chuẩn của một dòng (giống bamChuan_ trong Apps Script): khóa sắp xếp, khóa␁giá trị nối bằng ␂
create or replace function gl.chuoi_chuan(d jsonb) returns text language sql immutable as $$
  select coalesce(string_agg(e.key || chr(1) || e.value, chr(2) order by e.key collate "C"), '') from jsonb_each_text(d) e
$$;

-- đối chiếu: số dòng + mã băm nội dung từng bảng (so với Sheet)
create or replace function public.gl_may_doi_chieu(p_khoa text, p_bang text default null)
returns jsonb language plpgsql security definer set search_path = gl, public, extensions as $$
declare t text; r jsonb := '{}'; x jsonb;
begin
  perform gl.kiem_may(p_khoa);
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'gl' and c.relkind = 'r'
      and exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'stt' and not a.attisdropped)
      and (p_bang is null or c.relname = p_bang) loop
    execute format($f$ select jsonb_build_object(
        'sheet', count(*) filter (where nguon = 'sheet'),
        'app', count(*) filter (where nguon = 'app'),
        'bam', md5(coalesce(string_agg(gl.chuoi_chuan(du_lieu), chr(3) order by stt) filter (where nguon = 'sheet'), '')))
      from gl.%I where not da_xoa $f$, t) into x;
    r := r || jsonb_build_object(t, x);
  end loop;
  return r;
end $$;

/* ---------- Hàm cho ứng dụng (mã phiên) ---------- */

create or replace function gl.khach_an_bang() returns text[] language sql immutable as $$
  select array['DiemDanh','DuyetCong','PhieuSuaCong','TangCa','GhiChu','MamHoc','NguoiDung','KhachXem','KhachXemLog','ChuKy','DuAnNTThanhToan','CaiDat']
$$;

-- đọc nhiều bảng một lần, giống docNhieu của máy chủ cũ: [{bang, loc, gioiHan, ten}]
create or replace function public.gl_doc_nhieu(p_phien text, p_ds jsonb)
returns jsonb language plpgsql stable security definer set search_path = gl, public, extensions as $$
declare u gl.phien; x jsonb; b text; ph text; w text; k text; v jsonb; r jsonb; o jsonb := '{}'; lim int;
begin
  u := gl.nguoi(p_phien);
  for x in select * from jsonb_array_elements(p_ds) loop
    b := x->>'bang';
    select phan_he into ph from gl.cau_hinh_bang where bang = b;
    if ph is null then raise exception 'Không có bảng %', b; end if;
    if coalesce((u.quyen->>ph)::int, 0) < 1 then raise exception 'Anh/chị chưa có quyền này'; end if;
    if to_regclass(format('gl.%I', b)) is null or (u.khach and b = any(gl.khach_an_bang())) then
      o := o || jsonb_build_object(coalesce(x->>'ten', b), '[]'::jsonb); continue;
    end if;
    w := 'not da_xoa';
    for k, v in select * from jsonb_each(case when jsonb_typeof(x->'loc') = 'object' then x->'loc' else '{}'::jsonb end) loop
      if jsonb_typeof(v) = 'array' then
        w := w || format(' and coalesce(du_lieu->>%L, %L) = any (array(select jsonb_array_elements_text(%L::jsonb)))', k, chr(1), v);
      elsif jsonb_typeof(v) = 'object' then
        if jsonb_typeof(v->'tu') not in ('null') then w := w || format(' and (du_lieu->>%L) collate "C" >= %L', k, v->>'tu'); end if;
        if jsonb_typeof(v->'den') not in ('null') then w := w || format(' and (du_lieu->>%L) collate "C" <= %L', k, v->>'den'); end if;
      else
        w := w || format(' and du_lieu @> %L::jsonb', jsonb_build_object(k, v #>> '{}'));
      end if;
    end loop;
    if b = 'GhiChu' then w := w || format(' and du_lieu->>%L = %L', 'Người ghi', u.ten); end if;
    lim := case when x->>'gioiHan' ~ '^\d+$' then (x->>'gioiHan')::int end;
    execute format('select coalesce(jsonb_agg(du_lieu order by stt), %L) from (select du_lieu, stt from gl.%I where %s order by stt desc %s) s',
      '[]', b, w, case when lim is null then '' else 'limit ' || lim end) into r;
    if u.khach then
      select coalesce(jsonb_agg((select coalesce(jsonb_object_agg(e.key, e.value), '{}') from jsonb_each(d) e
        where e.key !~* 'SĐT|Điện thoại|Gmail|Email|Đơn giá|Thành tiền|Giá trị|Số tiền|Lương|Chữ ký|Ký KS|Ký NT')), '[]') into r from jsonb_array_elements(r) d;
    end if;
    o := o || jsonb_build_object(coalesce(x->>'ten', b), r);
  end loop;
  return o;
end $$;

-- thử phiên (ứng dụng gọi để biết phiên Supabase còn hiệu lực)
create or replace function public.gl_toi(p_phien text) returns jsonb language plpgsql stable security definer set search_path = gl, public, extensions as $$
declare u gl.phien;
begin u := gl.nguoi(p_phien); return jsonb_build_object('ten', u.ten, 'nhom', u.nhom, 'het', u.het); end $$;

-- quyền chạy: chỉ các hàm gl_*; không ai đụng trực tiếp schema gl
revoke all on all functions in schema gl from public, anon, authenticated;
revoke all on all tables in schema gl from public, anon, authenticated;
do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'gl\_%' loop
    execute format('revoke all on function %s from public, authenticated', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;
alter database postgres set timezone to 'Asia/Ho_Chi_Minh';
