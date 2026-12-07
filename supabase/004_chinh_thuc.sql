-- GreenLog · GĐ2 · Chuyển chính thức. Chạy lại an toàn.
-- máy chủ lấy sự kiện thông báo (mỗi phút), lấy xong thì xóa khỏi hàng
create or replace function public.gl_may_lay_su_kien(p_khoa text, p_so int default 50)
returns jsonb language plpgsql security definer set search_path = gl, public, extensions as $$
declare r jsonb;
begin
  perform gl.kiem_may(p_khoa);
  with x as (delete from gl.su_kien where id in (select id from gl.su_kien order by id limit p_so for update skip locked) returning *)
  select coalesce(jsonb_agg(jsonb_build_object('loai', loai, 'bang', bang, 'khoa', khoa, 'du_lieu', du_lieu, 'nguoi', nguoi) order by id), '[]') into r from x;
  return r;
end $$;

-- mỗi phút máy chủ gọi 1 lần: phiếu khẩn cấp chưa ai nhận + sự kiện thông báo (lấy xong thì xóa)
create or replace function public.gl_may_moi_phut(p_khoa text)
returns jsonb language plpgsql security definer set search_path = gl, public, extensions as $$
declare k jsonb := '[]';
begin
  perform gl.kiem_may(p_khoa);
  if to_regclass('gl."Phieu"') is not null then
    select coalesce(jsonb_agg(du_lieu order by stt), '[]') into k from gl."Phieu" where not da_xoa and du_lieu @> '{"Mức độ":"Khẩn cấp","Trạng thái":"Mới"}';
  end if;
  return jsonb_build_object('khan', k, 'su_kien', public.gl_may_lay_su_kien(p_khoa, 50));
end $$;

-- xóa mềm cả bảng (chốt thử nghiệm) — vẫn khôi phục được từ lịch sử/sao lưu
create or replace function public.gl_may_xoa_bang(p_khoa text, p_bang text, p_nguoi text default null)
returns int language plpgsql security definer set search_path = gl, public, extensions as $$
declare n int;
begin
  perform gl.kiem_may(p_khoa);
  if to_regclass(format('gl.%I', p_bang)) is null then return 0; end if;
  execute format('update gl.%I set da_xoa = true, sua_luc = now(), sua_boi = $1 where not da_xoa', p_bang) using coalesce(p_nguoi, 'chot-thu-nghiem');
  get diagnostics n = row_count; return n;
end $$;

-- cờ chính thức (để dọn thử không chạy nhầm sau khi chuyển)
create or replace function public.gl_may_dat_chinh_thuc(p_khoa text, p_bat boolean)
returns void language plpgsql security definer set search_path = gl, public, extensions as $$
begin
  perform gl.kiem_may(p_khoa);
  insert into gl.cau_hinh (k, v) values ('chinh_thuc', to_jsonb(p_bat)) on conflict (k) do update set v = excluded.v;
end $$;

-- dọn dữ liệu do bản thử /sb/ ghi (nguồn 'app'), chỉ khi CHƯA chính thức
create or replace function public.gl_may_don_thu(p_khoa text)
returns jsonb language plpgsql security definer set search_path = gl, public, extensions as $$
declare t text; n int; r jsonb := '{}';
begin
  perform gl.kiem_may(p_khoa);
  if coalesce((select v from gl.cau_hinh where k = 'chinh_thuc'), 'false'::jsonb) = 'true'::jsonb then raise exception 'Đã chính thức, không dọn'; end if;
  for t in select c.relname from pg_class c join pg_namespace s on s.oid = c.relnamespace where s.nspname = 'gl' and c.relkind = 'r'
      and exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'stt' and not a.attisdropped) loop
    execute format('delete from gl.%I where nguon = %L', t, 'app'); get diagnostics n = row_count;
    if n > 0 then r := r || jsonb_build_object(t, n); end if;
  end loop;
  delete from gl.lenh where true; delete from gl.su_kien where true;
  return r;
end $$;

revoke all on all functions in schema gl from public, anon, authenticated;
revoke all on all tables in schema gl from public, anon, authenticated;
do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'gl\_%' loop
    execute format('revoke all on function %s from public, authenticated', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;
