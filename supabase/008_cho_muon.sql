-- GreenLog · Nâng cấp 11 bổ sung (07/12/2026): cho mượn, bàn giao, thu hồi máy móc, thiết bị
-- Chạy sau 007_thiet_bi.sql. Chạy lại nhiều lần được.
--  MayChoMuon   : phiếu cho mượn / bàn giao (1 dòng 1 phiếu, mã CM…). Chỉ Trưởng bộ phận ghi (cấp 3).
--  MayChoMuonNK : nhật ký trong thời gian cho mượn (vận hành, nhiên liệu, sự cố, gia hạn, ghi chú) — ghi rõ người cung cấp, người nhập.
--  MayChoMuonBB : các phiên bản biên bản đã xác nhận (bản chụp nội dung lúc xác nhận, không sửa).
--  Máy chủ: 1 thiết bị chỉ 1 phiếu đang hiệu lực; máy đang cho mượn thì không nhận máy / bắt đầu sàng theo quy trình thường.

insert into gl.cau_hinh_bang (bang, phan_he, cap_ghi) values ('MayChoMuon', 'homnay', 3), ('MayChoMuonNK', 'homnay', 3), ('MayChoMuonBB', 'homnay', 3)
  on conflict (bang) do nothing;
select gl.tao_bang('MayChoMuon'); select gl.tao_bang('MayChoMuonNK'); select gl.tao_bang('MayChoMuonBB');

create or replace function gl.cm_hieu_luc(tt text) returns boolean language sql immutable as $$
  select coalesce(tt, '') in ('Chờ phê duyệt', 'Đã phê duyệt', 'Đã bàn giao', 'Đang cho mượn', 'Chờ kiểm tra khi trả') $$;
create or replace function gl.cm_dang_giu(ma text) returns jsonb language sql stable as $$
  select du_lieu from gl."MayChoMuon" where not da_xoa and du_lieu->>'Mã thiết bị' = ma
    and du_lieu->>'Trạng thái' in ('Đã bàn giao', 'Đang cho mượn', 'Chờ kiểm tra khi trả') limit 1 $$; -- chưa nghiệm thu xong thì chưa dùng lại

-- 1 thiết bị chỉ 1 phiếu đang hiệu lực
create or replace function gl.cm_mot_phieu() returns trigger language plpgsql as $$
declare x jsonb;
begin
  if new.da_xoa or not gl.cm_hieu_luc(new.du_lieu->>'Trạng thái') then return new; end if;
  perform pg_advisory_xact_lock(hashtext('gl.MayChoMuon.hieu_luc'));
  select du_lieu into x from gl."MayChoMuon" where khoa <> new.khoa and not da_xoa and gl.cm_hieu_luc(du_lieu->>'Trạng thái')
    and du_lieu->>'Mã thiết bị' = new.du_lieu->>'Mã thiết bị' limit 1;
  if x is not null then
    raise exception 'Thiết bị % đã có phiếu % (%, %). Mỗi thiết bị chỉ một phiếu cho mượn đang hiệu lực.',
      new.du_lieu->>'Mã thiết bị', x->>'Mã phiếu', x->>'Trạng thái', x->>'Đơn vị nhận';
  end if;
  return new;
end $$;
drop trigger if exists cm_mot_phieu on gl."MayChoMuon";
create trigger cm_mot_phieu before insert or update on gl."MayChoMuon" for each row execute function gl.cm_mot_phieu();

-- máy đang cho mượn: không nhận máy Kubota / không bắt đầu sàng theo quy trình thường
create or replace function gl.cm_chan_dung() returns trigger language plpgsql as $$
declare ma text; x jsonb;
begin
  if new.da_xoa then return new; end if;
  if tg_table_name = 'KubotaLuot' then
    if coalesce(new.du_lieu->>'Trạng thái', '') <> 'Đang dùng' or (tg_op = 'UPDATE' and old.du_lieu->>'Trạng thái' = 'Đang dùng') then return new; end if;
    ma := coalesce(nullif(new.du_lieu->>'Thiết bị', ''), 'KB');
  else
    if coalesce(new.du_lieu->>'Bảo trì', '') <> 'Vận hành' or coalesce(new.du_lieu->>'Giờ kết thúc', '') <> '' or tg_op = 'UPDATE' then return new; end if;
    ma := case when new.du_lieu->>'Máy' ilike '%barber%' then 'HB' when new.du_lieu->>'Máy' ilike '%sand%' then 'SM' else new.du_lieu->>'Máy' end;
  end if;
  x := gl.cm_dang_giu(ma);
  if x is not null then
    raise exception '%', case when x->>'Trạng thái' = 'Chờ kiểm tra khi trả' then format('Máy vừa thu hồi (phiếu %s), đang chờ Trưởng bộ phận nghiệm thu. Chưa dùng được.', x->>'Mã phiếu')
      else format('Máy đang cho %s mượn (phiếu %s, hạn trả %s). Không nhận máy theo quy trình thường cho tới khi thu hồi.', coalesce(x->>'Đơn vị nhận', ''), x->>'Mã phiếu', coalesce(x->>'Hạn trả', '')) end;
  end if;
  return new;
end $$;
drop trigger if exists cm_chan_dung on gl."KubotaLuot";
create trigger cm_chan_dung before insert or update on gl."KubotaLuot" for each row execute function gl.cm_chan_dung();
drop trigger if exists cm_chan_dung on gl."MaySangCat";
create trigger cm_chan_dung before insert or update on gl."MaySangCat" for each row execute function gl.cm_chan_dung();

-- biên bản đã xác nhận: không sửa, không xóa (muốn đổi thì tạo phiên bản mới)
create or replace function gl.bb_khong_sua() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and (new.du_lieu is distinct from old.du_lieu or new.da_xoa <> old.da_xoa) then
    raise exception 'Biên bản đã xác nhận không sửa, không xóa được. Cần thay đổi thì lập phiên bản mới.'; end if;
  return new;
end $$;
drop trigger if exists bb_khong_sua on gl."MayChoMuonBB";
create trigger bb_khong_sua before update on gl."MayChoMuonBB" for each row execute function gl.bb_khong_sua();

revoke all on all functions in schema gl from public, anon, authenticated;
revoke all on all tables in schema gl from public, anon, authenticated;
do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'gl\_%' loop
    execute format('revoke all on function %s from public, authenticated', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;
