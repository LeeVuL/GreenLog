-- 21/12/2026: mọi người dùng đăng nhập (trừ khách) gửi được Góp ý app; đổi trạng thái góp ý vẫn theo quyền Phiếu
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

-- xóa: truyền hd = 'xoa' (giống máy chủ Apps Script) để ngoại lệ Góp ý chỉ áp cho gửi mới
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
