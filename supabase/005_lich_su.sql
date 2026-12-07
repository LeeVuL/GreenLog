-- GreenLog · Lịch sử nhập / sửa / xóa dữ liệu + khôi phục bản cũ. Chạy lại an toàn.
-- Ghi thêm lần NHẬP MỚI (nguồn app) vào gl.lich_su; dữ liệu chuyển từ Sheet không ghi để khỏi tràn.
-- gl.ghi_vet và gl.tao_bang (có trigger nhập mới) nằm trong 001_greenlog.sql

-- trigger nhập mới cho mọi bảng dữ liệu (bảng tạo sau cũng có, qua gl.tao_bang)
do $$ declare t text; begin
  for t in select c.relname from pg_class c join pg_namespace s on s.oid = c.relnamespace where s.nspname = 'gl' and c.relkind = 'r'
      and exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'stt' and not a.attisdropped) loop
    execute format('drop trigger if exists ghi_vet_them on gl.%I', t);
    execute format('create trigger ghi_vet_them after insert on gl.%I for each row execute function gl.ghi_vet()', t);
  end loop;
end $$;
create index if not exists lich_su_luc on gl.lich_su (luc desc);

-- xem lịch sử: Trưởng bộ phận (hoặc người có quyền duyệt Hôm nay)
create or replace function public.gl_lich_su(p_phien text, p_bang text default null, p_tu date default null, p_den date default null, p_tim text default null, p_so int default 300)
returns jsonb language plpgsql stable security definer set search_path = gl, public, extensions as $$
declare u gl.phien; r jsonb;
begin
  u := gl.nguoi(p_phien);
  if u.nhom is distinct from 'Trưởng bộ phận' and coalesce((u.quyen->>'homnay')::int, 0) < 3 then raise exception 'Chỉ Trưởng bộ phận xem được lịch sử thay đổi'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'luc', to_char(luc at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS'), 'bang', bang, 'khoa', khoa,
      'hd', hanh_dong, 'nguoi', nguoi, 'cu', cu, 'moi', moi) order by id desc), '[]') into r
  from (select * from gl.lich_su
        where (p_bang is null or bang = p_bang)
          and (p_tu is null or luc >= (p_tu::timestamp at time zone 'Asia/Ho_Chi_Minh'))
          and (p_den is null or luc < ((p_den + 1)::timestamp at time zone 'Asia/Ho_Chi_Minh'))
          and (p_tim is null or p_tim = '' or coalesce(cu::text, '') || coalesce(moi::text, '') || coalesce(nguoi, '') ilike '%' || p_tim || '%')
          and coalesce(nguoi, '') <> 'chuyen-doi'
        order by id desc limit least(coalesce(p_so, 300), 2000)) x;
  return r;
end $$;

-- khôi phục: sửa → đưa về bản cũ; xóa → lấy lại dòng; nhập mới → xóa dòng đó. Mọi lần khôi phục cũng vào lịch sử.
create or replace function public.gl_khoi_phuc(p_phien text, p_id bigint)
returns jsonb language plpgsql security definer set search_path = gl, public, extensions as $$
declare u gl.phien; l gl.lich_su; n int;
begin
  u := gl.nguoi(p_phien);
  if u.nhom is distinct from 'Trưởng bộ phận' then raise exception 'Chỉ Trưởng bộ phận được khôi phục'; end if;
  select * into l from gl.lich_su where id = p_id; if not found then raise exception 'Không thấy dòng lịch sử'; end if;
  if l.hanh_dong = 'sua' then
    execute format('update gl.%I set du_lieu = $1, sua_luc = now(), sua_boi = $2, phien_ban = phien_ban + 1 where khoa = $3', l.bang) using l.cu, u.ten || ' (khôi phục)', l.khoa;
  elsif l.hanh_dong = 'xoa' then
    execute format('update gl.%I set da_xoa = false, sua_luc = now(), sua_boi = $1 where khoa = $2 and da_xoa', l.bang) using u.ten || ' (khôi phục)', l.khoa;
  elsif l.hanh_dong = 'them' then
    execute format('update gl.%I set da_xoa = true, sua_luc = now(), sua_boi = $1 where khoa = $2 and not da_xoa', l.bang) using u.ten || ' (bỏ lần nhập)', l.khoa;
  else raise exception 'Không khôi phục được loại này';
  end if;
  get diagnostics n = row_count;
  return jsonb_build_object('data', jsonb_build_object('n', n));
end $$;

revoke all on all functions in schema gl from public, anon, authenticated;
revoke all on all tables in schema gl from public, anon, authenticated;
do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'gl\_%' loop
    execute format('revoke all on function %s from public, authenticated', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;
