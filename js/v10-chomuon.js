/* GreenLog 0.10.0 · Nâng cấp 11 bổ sung — cho mượn, bàn giao, thu hồi máy móc, thiết bị
   Dùng chung mã thiết bị (SM/HB/KB), hồ sơ, nhật ký vận hành, quy tắc đồng hồ đã có. Không tạo hệ thống máy móc riêng.
   Bảng: MayChoMuon (phiếu), MayChoMuonNK (nhật ký trong thời gian mượn, gia hạn, sự cố), MayChoMuonBB (phiên bản biên bản đã xác nhận).
   Đơn vị mượn không cần tài khoản GreenLog: Trưởng bộ phận nhập thay, ghi rõ người cung cấp thông tin và người nhập.
   "Landscape vận hành máy hỗ trợ bộ phận khác" KHÔNG phải cho mượn: ghi ở lượt vận hành (Công việc: Hỗ trợ bộ phận khác). */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API || !G.TB || !G.DH) return;
  const S = G.S; const { esc } = G; const bao = (t, l) => G.bao(t, l); const chay = (f, b) => G.chay(f, b);
  const TB = G.TB; const DH = G.DH;
  Object.assign(API.BANG, { MayChoMuon: ['homnay', 3], MayChoMuonNK: ['homnay', 3], MayChoMuonBB: ['homnay', 3] });
  const hn = () => API.ngay(); const bayGio = () => API.bayGio().slice(0, 16);
  const lam = (x, d) => { const k = Math.pow(10, d == null ? 1 : d); return Math.round(x * k) / k; };
  const vi = (x, d) => (isFinite(x) ? Number(lam(x, d == null ? 1 : d)).toLocaleString('vi-VN', { minimumFractionDigits: d == null ? 1 : d, maximumFractionDigits: d == null ? 1 : d }) : '—');
  const dsAnh = (v) => (Array.isArray(v) ? v.map(String) : String(v || '').split('|').map((x) => x.trim()).filter(Boolean));
  const phut = (s) => { const m = String(s || '').match(/^(\d{4}-\d\d-\d\d)[ T](\d{1,2}):(\d{2})/); return m ? Date.parse(m[1] + 'T' + m[2].padStart(2, '0') + ':' + m[3] + ':00') / 60000 : NaN; };
  const ngayGio = (s) => (s ? G.ngayVN(String(s).slice(0, 10)) + ' ' + String(s).slice(11, 16) : '—');
  const khoang = (p) => { if (!isFinite(p)) return '—'; const a = Math.abs(p); const d = Math.floor(a / 1440); const h = Math.floor((a % 1440) / 60); const m = Math.round(a % 60); return (d ? d + ' ngày ' : '') + (h ? h + ' giờ ' : '') + (!d ? m + ' phút' : ''); };

  /* ================= 1. Danh mục nghiệp vụ, trạng thái, checklist ================= */
  const LOAI = ['Cho bộ phận nội bộ mượn', 'Cho nhà thầu mượn', 'Cho đơn vị bên ngoài mượn', 'Bàn giao bảo trì, sửa chữa'];
  const TT = ['Chờ phê duyệt', 'Đã phê duyệt', 'Đã bàn giao', 'Đang cho mượn', 'Chờ kiểm tra khi trả', 'Đã thu hồi', 'Đã kết thúc', 'Đã hủy'];
  const HIEU_LUC = TT.slice(0, 5); const DANG_GIU = ['Đã bàn giao', 'Đang cho mượn', 'Chờ kiểm tra khi trả'];
  const TT_MAU = { 'Chờ phê duyệt': 'cam', 'Đã phê duyệt': '', 'Đã bàn giao': 'cam', 'Đang cho mượn': 'cam', 'Chờ kiểm tra khi trả': 'cam', 'Đã thu hồi': 'xanh', 'Đã kết thúc': '', 'Đã hủy': '' };
  // checklist mặc định theo loại máy (Trưởng bộ phận sửa ở Hồ sơ máy → "Checklist bàn giao", mỗi dòng một mục)
  const CL_MAC = {
    KB: ['Động cơ khởi động, nổ êm', 'Không rò rỉ dầu, nhớt, nước làm mát', 'Phanh, phanh tay', 'Lốp, bánh xe', 'Đèn, còi, đồng hồ', 'Thủy lực, trục PTO', 'Thân máy, ghế, kính'],
    SM: ['Động cơ khởi động, nổ êm', 'Dây curoa, xích truyền động', 'Lưới sàng, băng chuyền', 'Bánh xe, khung', 'Thân máy, thùng chứa'],
    HB: ['Răng cào, băng tải', 'Thủy lực (ống, khớp nối)', 'Khung kéo, chốt kéo', 'Thùng chứa, cơ cấu đổ', 'Lốp, bánh xe'],
  };
  const clCua = (ma) => { const t = TB.hoSo(ma)['Checklist bàn giao']; return t ? String(t).split(/\n|;/).map((x) => x.trim()).filter(Boolean) : CL_MAC[ma] || ['Tình trạng động cơ', 'Tình trạng thân máy']; };
  const NL = ['Đầy', '3/4', '1/2', '1/4', 'Gần hết', 'Không áp dụng'];
  const coDH = (ma) => TB.pp(ma) === 'A';

  /* ================= 2. Đọc dữ liệu (một nguồn) + bộ nhớ cho các màn khác ================= */
  G._cm = G._cm || { phieu: [], nk: [], bb: [] };
  G.cmNap = async () => { const x = await G.docNhieu([{ bang: 'MayChoMuon', gioiHan: 3000 }, { bang: 'MayChoMuonNK', gioiHan: 10000 }, { bang: 'MayChoMuonBB', gioiHan: 5000 }]).catch(() => ({}));
    G._cm = { phieu: x.MayChoMuon || [], nk: x.MayChoMuonNK || [], bb: x.MayChoMuonBB || [] }; return G._cm; };
  G.cmDangGiu = (ma) => G._cm.phieu.find((p) => p['Mã thiết bị'] === ma && DANG_GIU.includes(p['Trạng thái'])) || null;
  /* giờ máy phát sinh trong thời gian cho mượn: có đồng hồ = trả − giao (chuẩn hóa); không đồng hồ = số giờ có căn cứ; không đủ = chưa xác định */
  G.cmGio = (p) => { const ma = p['Mã thiết bị']; const nk = G._cm.nk.filter((n) => n['Mã phiếu'] === p['Mã phiếu'] && n['Loại'] === 'Vận hành');
    const nkGio = nk.length ? lam(nk.reduce((a, n) => a + (+n['Số giờ'] || 0), 0), 1) : NaN;
    if (coDH(ma)) { const a = p['Giờ máy giao'] !== '' && p['Giờ máy giao'] != null ? +p['Giờ máy giao'] : DH.gio(ma, p['Đồng hồ giao']); const b = p['Giờ máy trả'] !== '' && p['Giờ máy trả'] != null ? +p['Giờ máy trả'] : DH.gio(ma, p['Đồng hồ trả']);
      const g = isFinite(a) && isFinite(b) ? lam(DH.tichLuy(ma, b, String(p['Trả lúc'] || '')) - DH.tichLuy(ma, a, String(p['Bàn giao lúc'] || '')), 2) : NaN;
      return { gio: g, nkGio, cach: isFinite(g) ? 'Đồng hồ: trả − giao (đã chuẩn hóa)' : 'Chưa xác định (thiếu số đồng hồ)', lech: isFinite(g) && isFinite(nkGio) ? lam(g - nkGio, 1) : NaN }; }
    if (p['Giờ máy cho mượn'] !== '' && p['Giờ máy cho mượn'] != null && isFinite(+p['Giờ máy cho mượn'])) return { gio: +p['Giờ máy cho mượn'], nkGio, cach: 'Số giờ có căn cứ: ' + (p['Căn cứ giờ'] || '') };
    if (isFinite(nkGio)) return { gio: nkGio, nkGio, cach: 'Theo nhật ký vận hành bên mượn cung cấp' };
    return { gio: NaN, nkGio, cach: 'Chưa xác định (không đủ dữ liệu)' }; };
  /* dùng cho chênh lệch ngoài lượt Kubota: giờ máy của các phiếu cho mượn nằm trong khoảng [tu, den] (phút) */
  G.tbMuonTrong = (ma, tu, den) => G._cm.phieu.filter((p) => p['Mã thiết bị'] === ma && p['Bàn giao lúc'] && p['Trả lúc'] && phut(p['Bàn giao lúc']) >= tu - 5 && (!isFinite(den) || phut(p['Trả lúc']) <= den + 5))
    .reduce((o, p) => { const g = G.cmGio(p).gio; if (isFinite(g)) { o.gio = lam(o.gio + g, 2); o.ma.push(p['Mã phiếu']); } return o; }, { gio: 0, ma: [] });
  const canhBao = (p) => { const t = []; const nay = phut(bayGio());
    if (['Đã bàn giao', 'Đang cho mượn'].includes(p['Trạng thái']) && p['Hạn trả']) { const con = phut(p['Hạn trả']) - nay; const nhac = (+p['Nhắc trước (giờ)'] || 24) * 60;
      if (con < 0) t.push('Quá hạn ' + khoang(-con)); else if (con <= nhac) t.push('Sắp đến hạn: còn ' + khoang(con)); }
    if (G._cm.nk.some((n) => n['Mã phiếu'] === p['Mã phiếu'] && n['Loại'] === 'Sự cố') || p['Hư hỏng mới']) t.push('Có sự cố');
    if (p['Trạng thái'] === 'Chờ kiểm tra khi trả') t.push('Chưa nghiệm thu');
    if (p['Kết quả nghiệm thu'] === 'Chưa đạt') t.push('Nghiệm thu chưa đạt');
    return t; };
  G.cmCanhBao = canhBao;

  /* ================= 3. Widget checklist + phụ kiện ================= */
  const oCL = (el, muc, truoc) => { const KQ = ['Tốt', 'Có vấn đề', 'Không kiểm tra'];
    el.innerHTML = muc.map((m, i) => { const t = (truoc || []).find((x) => x.muc === m);
      return `<div class="cl-dong" data-i="${i}"><div><b>${esc(m)}</b>${t ? ` <span class="mo">· lúc giao: ${esc(t.kq)}${t.gc ? ' (' + esc(t.gc) + ')' : ''}</span>` : ''}</div>
        <div class="chon">${KQ.map((k) => `<button type="button" data-k="${k}" class="${k === 'Tốt' ? 'dang' : ''}">${k}</button>`).join('')}</div><input class="cl-gc" placeholder="Ghi chú (nếu có vấn đề)"></div>`; }).join('');
    el.querySelectorAll('.cl-dong').forEach((d) => d.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { d.querySelectorAll('[data-k]').forEach((y) => y.classList.toggle('dang', y === b)); }; }));
    return () => [...el.querySelectorAll('.cl-dong')].map((d, i) => ({ muc: muc[i], kq: (d.querySelector('[data-k].dang') || {}).dataset.k || 'Không kiểm tra', gc: d.querySelector('.cl-gc').value.trim() })); };
  const docPK = (t) => String(t || '').split(/\n/).map((x) => x.trim()).filter(Boolean);
  const oPKTra = (el, ds) => { el.innerHTML = ds.length ? ds.map((m, i) => `<div class="cl-dong" data-i="${i}"><b>${esc(m)}</b><div class="chon">${['Còn đủ', 'Thiếu', 'Hỏng'].map((k) => `<button type="button" data-k="${k}" class="${k === 'Còn đủ' ? 'dang' : ''}">${k}</button>`).join('')}</div></div>`).join('') : '<p class="mo">Lúc giao không kèm phụ kiện.</p>';
    el.querySelectorAll('.cl-dong').forEach((d) => d.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => d.querySelectorAll('[data-k]').forEach((y) => y.classList.toggle('dang', y === b)); }));
    return () => [...el.querySelectorAll('.cl-dong')].map((d, i) => ({ muc: ds[i], kq: (d.querySelector('[data-k].dang') || {}).dataset.k })); };
  const jp = (s) => { try { return typeof s === 'string' ? JSON.parse(s || '[]') : s || []; } catch (e) { return []; } };

  /* ================= 4. Màn danh sách + báo cáo (#/chomuon) ================= */
  const LOC = [['hl', 'Đang hiệu lực'], ['sap', 'Sắp đến hạn'], ['qua', 'Quá hạn'], ['ve', 'Đã thu hồi'], ['sc', 'Có sự cố'], ['nt', 'Chưa nghiệm thu'], ['all', 'Tất cả']];
  const loc = (p, k) => { const c = canhBao(p); return k === 'all' ? true : k === 'hl' ? HIEU_LUC.includes(p['Trạng thái']) : k === 'sap' ? c.some((x) => /^Sắp/.test(x)) : k === 'qua' ? c.some((x) => /^Quá/.test(x))
    : k === 've' ? ['Đã thu hồi', 'Đã kết thúc'].includes(p['Trạng thái']) : k === 'sc' ? c.includes('Có sự cố') : k === 'nt' ? p['Trạng thái'] === 'Chờ kiểm tra khi trả' || p['Kết quả nghiệm thu'] === 'Chưa đạt' : true; };
  G.man.chomuon = { ten: 'Cho mượn, bàn giao máy', bt: '🤝', an: true, ph: 'homnay', fn: async (maMo) => {
    const m = G.khung('🤝 Cho mượn, bàn giao máy', 'Máy đang ở đâu, ai chịu trách nhiệm, khi nào trả', '#/bcmay'); m.innerHTML = '<div class="the mo">Đang tải…</div>';
    const st = G.man.chomuon.st || (G.man.chomuon.st = { loc: 'hl', tb: '', dv: '' });
    try { await Promise.all([DH.nap(), G.cmNap()]); } catch (e) { m.innerHTML = G.trong(e.message); return; }
    const tbp = G.laAnhVu(); const all = G._cm.phieu.slice().sort((a, b) => String(b['Ngày tạo'] || b['Giờ ghi'] || '').localeCompare(String(a['Ngày tạo'] || a['Giờ ghi'] || '')));
    const d = all.filter((p) => loc(p, st.loc) && (!st.tb || p['Mã thiết bị'] === st.tb) && (!st.dv || p['Đơn vị nhận'] === st.dv));
    const dvDS = [...new Set(all.map((p) => p['Đơn vị nhận']).filter(Boolean))].sort();
    const tk = thongKe(all.filter((p) => (!st.tb || p['Mã thiết bị'] === st.tb) && (!st.dv || p['Đơn vị nhận'] === st.dv) && !['Đã hủy'].includes(p['Trạng thái'])));
    m.innerHTML = (G.tbTab ? G.tbTab('') : '') + `${tbp ? '<button class="nut chinh rong" id="moi" style="min-height:52px;margin-bottom:8px">＋ Lập phiếu cho mượn / bàn giao</button>' : ''}
      <div class="chon" style="margin-bottom:8px;flex-wrap:wrap">${LOC.map(([k, t]) => `<button data-loc="${k}" class="${st.loc === k ? 'dang' : ''}">${t} (${all.filter((p) => loc(p, k)).length})</button>`).join('')}</div>
      <div class="hang" style="gap:8px;flex-wrap:wrap"><label class="o"><span>Thiết bị</span><select id="lTb"><option value="">Tất cả</option>${TB.ds().map((ma) => `<option value="${ma}" ${st.tb === ma ? 'selected' : ''}>${esc(TB.ten(ma))}</option>`).join('')}</select></label>
        <label class="o"><span>Đơn vị</span><select id="lDv"><option value="">Tất cả</option>${dvDS.map((n) => `<option ${st.dv === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>
      <div class="ds">${d.map((p, i) => { const c = canhBao(p); const g = G.cmGio(p);
        return `<button type="button" class="muc cm-p" data-i="${i}" style="text-align:left;width:100%"><span class="gian"><b>${esc(p['Mã phiếu'])} · ${esc(TB.ten(p['Mã thiết bị']))} → ${esc(p['Đơn vị nhận'] || '')}</b> <span class="chip ${TT_MAU[p['Trạng thái']] || ''}">${esc(p['Trạng thái'])}</span>
          <span class="mo" style="display:block">${esc(p['Loại hình'] || '')} · chịu trách nhiệm ${esc(p['Người chịu trách nhiệm'] || '—')} · giao ${esc(ngayGio(p['Bàn giao lúc'] || p['Dự kiến giao']))} · hạn ${esc(ngayGio(p['Hạn trả']))}${isFinite(g.gio) ? ' · ' + vi(g.gio) + ' giờ máy' : ''}</span>
          ${c.length ? `<span class="mo" style="display:block;color:var(--do)">⚠ ${esc(c.join(' · '))}</span>` : ''}</span>›</button>`; }).join('') || G.trong('Không có phiếu nào.')}</div>
      <div class="the"><b>Thống kê</b><table class="bang">${tk.tong.map(([k, v]) => `<tr><td class="mo">${esc(k)}</td><td>${esc(String(v))}</td></tr>`).join('')}</table>
        ${tk.theoMay.length ? `<b>Theo thiết bị</b><table class="bang"><tr><th>Máy</th><th>Lần</th><th>Giờ máy</th></tr>${tk.theoMay.map((r) => `<tr><td>${esc(r[0])}</td><td>${r[1]}</td><td>${esc(r[2])}</td></tr>`).join('')}</table>` : ''}
        ${tk.theoDV.length ? `<b>Theo đơn vị</b><table class="bang"><tr><th>Đơn vị</th><th>Lần</th><th>Thời gian giữ</th></tr>${tk.theoDV.map((r) => `<tr><td>${esc(r[0])}</td><td>${r[1]}</td><td>${esc(r[2])}</td></tr>`).join('')}</table>` : ''}</div>
      <button class="nut rong" id="xl">⬇ Xuất Excel</button>`;
    m.querySelectorAll('[data-loc]').forEach((b) => { b.onclick = () => { st.loc = b.dataset.loc; G.taiLai(); }; });
    m.querySelector('#lTb').onchange = (e) => { st.tb = e.target.value; G.taiLai(); }; m.querySelector('#lDv').onchange = (e) => { st.dv = e.target.value; G.taiLai(); };
    m.querySelectorAll('.cm-p').forEach((b) => { b.onclick = () => G.cmChiTiet(d[+b.dataset.i]); });
    const moi = m.querySelector('#moi'); if (moi) moi.onclick = () => G.cmLap(st.tb || '');
    m.querySelector('#xl').onclick = () => chay(() => xuat(all.filter((p) => (!st.tb || p['Mã thiết bị'] === st.tb) && (!st.dv || p['Đơn vị nhận'] === st.dv))));
    if (maMo) { const p = all.find((y) => y['Mã phiếu'] === decodeURIComponent(maMo)); if (p) G.cmChiTiet(p); }
  } };
  function thongKe(ds) { const giu = (p) => { const a = phut(p['Bàn giao lúc']); const b = p['Trả lúc'] ? phut(p['Trả lúc']) : DANG_GIU.includes(p['Trạng thái']) ? phut(bayGio()) : NaN; return isFinite(a) && isFinite(b) ? b - a : 0; };
    const gm = (p) => { const g = G.cmGio(p).gio; return isFinite(g) ? g : 0; }; const nl = (p) => (+p['Nhiên liệu bên mượn (lít)'] || 0) + G._cm.nk.filter((n) => n['Mã phiếu'] === p['Mã phiếu']).reduce((a, n) => a + (+n['Nhiên liệu (lít)'] || 0), 0);
    const cp = (p) => +String(p['Chi phí phát sinh'] || '').replace(/[^\d]/g, '') || 0;
    const theoMay = TB.ds().map((ma) => { const x = ds.filter((p) => p['Mã thiết bị'] === ma); return x.length ? [TB.ten(ma), x.length, vi(x.reduce((a, p) => a + gm(p), 0))] : null; }).filter(Boolean);
    const dv = {}; ds.forEach((p) => { const k = p['Đơn vị nhận'] || '—'; dv[k] = dv[k] || [0, 0]; dv[k][0] += 1; dv[k][1] += giu(p); });
    return { theoMay, theoDV: Object.keys(dv).map((k) => [k, dv[k][0], khoang(dv[k][1])]), tong: [['Số lần cho mượn, bàn giao', ds.length], ['Tổng thời gian cho mượn', khoang(ds.reduce((a, p) => a + giu(p), 0))],
      ['Tổng giờ máy phát sinh', vi(ds.reduce((a, p) => a + gm(p), 0))], ['Phiếu giờ máy chưa xác định', ds.filter((p) => p['Bàn giao lúc'] && !isFinite(G.cmGio(p).gio) && p['Trả lúc']).length],
      ['Nhiên liệu (lít)', vi(ds.reduce((a, p) => a + nl(p), 0))], ['Chi phí phát sinh (đ)', ds.reduce((a, p) => a + cp(p), 0).toLocaleString('vi-VN')],
      ['Phiếu có sự cố, hư hỏng', ds.filter((p) => canhBao(p).includes('Có sự cố')).length], ['Số lần gia hạn', G._cm.nk.filter((n) => n['Loại'] === 'Gia hạn' && ds.some((p) => p['Mã phiếu'] === n['Mã phiếu'])).length]] }; }

  /* ================= 5. Lập phiếu (Trưởng bộ phận) + kiểm tra trước ================= */
  G.cmLap = (ma0) => chay(async () => { await Promise.all([G.cmNap(), DH.nap()]); const x = await G.tbDoc();
    G.hop('＋ Phiếu cho mượn / bàn giao', `<p class="mo" style="margin-top:0">Landscape vận hành máy giúp bộ phận khác thì KHÔNG lập phiếu này: ghi ở lượt vận hành, công việc "Hỗ trợ bộ phận khác".</p><div id="kt"></div><div id="f"></div>
      <label class="o" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="duyet" style="width:auto" checked> Tôi phê duyệt luôn (bỏ chọn nếu cần cấp trên duyệt)</label><button class="nut chinh rong" id="l">Lưu phiếu</button>`, (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [
        { k: 'ma', nhan: 'Thiết bị', loai: 'chips', ds: TB.ds().map((y) => TB.ten(y)), bb: true, gt: ma0 ? TB.ten(ma0) : '' },
        { k: 'loai', nhan: 'Loại hình', loai: 'chips', ds: LOAI, bb: true },
        { k: 'dv', nhan: 'Đơn vị nhận', loai: 'chu', bb: true, goiY: [...new Set(G._cm.phieu.map((p) => p['Đơn vị nhận']).filter(Boolean))] },
        { k: 'dd', nhan: 'Người đại diện bên nhận', loai: 'chu', bb: true }, { k: 'lh', nhan: 'Liên hệ (điện thoại, email)', loai: 'chu' },
        { k: 'tn', nhan: 'Người trực tiếp chịu trách nhiệm', loai: 'chu', bb: true }, { k: 'md', nhan: 'Mục đích sử dụng', loai: 'chu', bb: true }, { k: 'dd2', nhan: 'Địa điểm sử dụng', loai: 'chu', bb: true },
        { k: 'ng', nhan: 'Ngày bàn giao', loai: 'ngay', bb: true, gt: hn() }, { k: 'g', nhan: 'Giờ bàn giao', loai: 'gio', bb: true, gt: bayGio().slice(11) },
        { k: 'hn', nhan: 'Ngày dự kiến trả', loai: 'ngay', bb: true, gt: G.congNgay(hn(), 1) }, { k: 'hg', nhan: 'Giờ dự kiến trả', loai: 'gio', bb: true, gt: '17:00' },
        { k: 'nh', nhan: 'Nhắc trước hạn trả (giờ)', loai: 'so', gt: 24 },
        { k: 'dk', nhan: 'Điều kiện và trách nhiệm sử dụng', loai: 'mota', gt: 'Bên nhận chỉ dùng đúng mục đích, địa điểm; người vận hành phải biết vận hành máy; không cho bên thứ ba mượn lại; báo ngay khi có sự cố; trả đúng hạn, đúng tình trạng lúc nhận (trừ hao mòn bình thường).' },
        { k: 'gc', nhan: 'Ghi chú', loai: 'mota' }, { k: 'anh', nhan: 'Ảnh, tài liệu (vd email đề nghị, giấy mượn)', loai: 'anh', tuyChon: true, toiDa: 4 }]);
      const kt = o.querySelector('#kt'); const veKT = () => { const ten = (o.querySelector('#f [data-f="0"] .dang') || {}).textContent; const ma = ten ? TB.ma(ten) : ''; kt.innerHTML = ma ? kiemTruoc(ma, x).map((t) => `<div class="the ${t[0] ? 'the-do' : ''}" style="padding:6px 10px;margin:0 0 6px">${t[0] ? '⚠' : '✓'} ${esc(t[1])}</div>`).join('') : ''; };
      o.querySelector('#f').addEventListener('click', () => setTimeout(veKT, 0)); veKT();
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); const ma = TB.ma(v.ma); const chan = kiemTruoc(ma, x).filter((t) => t[0] === 2);
        if (chan.length) throw new Error(chan[0][1]); const duyet = o.querySelector('#duyet').checked;
        if (phut(v.hn + ' ' + v.hg) <= phut(v.ng + ' ' + v.g)) throw new Error('Hạn trả phải sau lúc bàn giao');
        const p = { 'Mã phiếu': G.ma('CM'), 'Ngày tạo': hn(), 'Mã thiết bị': ma, 'Thiết bị': TB.hoSo(ma)['Model'] || TB.ten(ma), 'Loại hình': v.loai, 'Đơn vị nhận': v.dv, 'Người đại diện': v.dd, 'Liên hệ': v.lh, 'Người chịu trách nhiệm': v.tn,
          'Mục đích': v.md, 'Địa điểm': v.dd2, 'Dự kiến giao': v.ng + ' ' + v.g, 'Hạn trả': v.hn + ' ' + v.hg, 'Hạn trả ban đầu': v.hn + ' ' + v.hg, 'Nhắc trước (giờ)': v.nh || 24, 'Điều kiện': v.dk, 'Ghi chú': v.gc, 'Tài liệu': v.anh,
          'Người lập': S.u.ten, 'Trạng thái': duyet ? 'Đã phê duyệt' : 'Chờ phê duyệt', 'Người phê duyệt': duyet ? S.u.ten : '', 'Lúc phê duyệt': duyet ? API.bayGio() : '', 'Giờ ghi': '' };
        await API.goi('ghi', { bang: 'MayChoMuon', dong: p }); await bbLuu(p, 'Đăng ký mượn'); dong(); bao('Đã lập phiếu ' + p['Mã phiếu']); location.hash = '#/chomuon/' + p['Mã phiếu']; G.taiLai(); }, e.target);
    }, true); });
  /* [mức, nội dung]: 2 = chặn, 1 = cảnh báo (người có thẩm quyền quyết), 0 = đạt */
  function kiemTruoc(ma, x) { const out = []; const t = (x.tt || {})[ma] || {}; const hl = G._cm.phieu.find((p) => p['Mã thiết bị'] === ma && HIEU_LUC.includes(p['Trạng thái']));
    if (hl) out.push([2, `Đã có phiếu ${hl['Mã phiếu']} (${hl['Trạng thái']}, ${hl['Đơn vị nhận']}): mỗi máy chỉ một phiếu đang hiệu lực.`]); else out.push([0, 'Không có phiếu cho mượn khác đang hiệu lực']);
    if (t.mo) out.push([1, `Máy đang được ${t.mo._nguoi} dùng từ ${ma === 'KB' ? t.mo['Giờ nhận'] : t.mo['Giờ bắt đầu']}: phải trả máy, kết thúc phiên trước khi bàn giao.`]); else out.push([0, 'Máy không có người đang dùng']);
    if (['Đang sửa chữa', 'Ngừng hoạt động', 'Đang bảo trì'].includes(t.tt)) out.push([1, `Máy ${t.tt.toLowerCase()}${t.ly ? ' (' + t.ly + ')' : ''}: kiểm tra kỹ trước khi cho mượn.`]); else out.push([0, 'Không có báo hỏng, bảo trì đang mở']);
    const homNay = (ma === 'KB' ? x.kb : x.sang.filter((s) => s._ma === ma)).filter((s) => s._ngay === hn()); if (homNay.length) out.push([1, `Hôm nay máy đã có ${homNay.length} lượt dùng nội bộ: xem lịch để tránh trùng.`]);
    return out; }

  /* ================= 6. Chi tiết phiếu + các bước ================= */
  G.cmChiTiet = (p) => { const tbp = G.laAnhVu(); const ma = p['Mã thiết bị']; const c = canhBao(p); const g = G.cmGio(p); const nk = G._cm.nk.filter((n) => n['Mã phiếu'] === p['Mã phiếu']);
    const bb = G._cm.bb.filter((b) => b['Mã phiếu'] === p['Mã phiếu']); const nay = phut(bayGio()); const a = phut(p['Bàn giao lúc']); const h = phut(p['Hạn trả']);
    const dong = (k, v) => (v === '' || v == null ? '' : `<tr><td class="mo">${esc(k)}</td><td>${v}</td></tr>`);
    const clG = jp(p['Checklist giao']); const clT = jp(p['Checklist trả']); const pkG = docPK(p['Phụ kiện giao']); const pkT = jp(p['Phụ kiện trả']);
    const doiChieu = clG.length ? `<table class="bang"><tr><th>Mục</th><th>Lúc giao</th><th>Lúc trả</th></tr>${clG.map((r) => { const t = clT.find((y) => y.muc === r.muc); const xau = t && t.kq === 'Có vấn đề' && r.kq !== 'Có vấn đề';
      return `<tr${xau ? ' style="color:var(--do)"' : ''}><td>${esc(r.muc)}</td><td>${esc(r.kq)}${r.gc ? ' · ' + esc(r.gc) : ''}</td><td>${t ? esc(t.kq) + (t.gc ? ' · ' + esc(t.gc) : '') : '—'}</td></tr>`; }).join('')}
      ${pkG.map((k) => { const t = pkT.find((y) => y.muc === k); return `<tr${t && t.kq !== 'Còn đủ' ? ' style="color:var(--do)"' : ''}><td>Phụ kiện: ${esc(k)}</td><td>Giao</td><td>${t ? esc(t.kq) : '—'}</td></tr>`; }).join('')}
      <tr><td>Nhiên liệu</td><td>${esc(p['Nhiên liệu giao'] || '—')}</td><td>${esc(p['Nhiên liệu trả'] || '—')}</td></tr><tr><td>Chạy thử</td><td>${esc(p['Chạy thử giao'] || '—')}</td><td>${esc(p['Chạy thử trả'] || '—')}</td></tr>
      ${coDH(ma) ? `<tr><td>Đồng hồ giờ máy</td><td>${esc(p['Giờ máy giao'] || '—')}</td><td>${esc(p['Giờ máy trả'] || '—')}</td></tr>` : ''}</table>` : '';
    const anh = (nhan, v) => dsAnh(v).map((x) => `<div class="kb-anh-o"><small>${esc(nhan)}</small><img src="${esc(urlAnh(x, 480))}" data-full="${esc(x)}" alt="${esc(nhan)}" onerror="this.outerHTML='<div class=&quot;mo&quot;>⚠ Không tải được ảnh</div>'"></div>`).join('');
    const html = `<div class="hang" style="gap:6px;flex-wrap:wrap;margin-bottom:6px"><span class="chip ${TT_MAU[p['Trạng thái']] || ''}">${esc(p['Trạng thái'])}</span>${c.map((t) => `<span class="chip do">${esc(t)}</span>`).join('')}</div>
      ${DANG_GIU.slice(0, 2).includes(p['Trạng thái']) ? `<div class="the" style="padding:8px 10px;margin:0 0 8px"><b>${esc(p['Đơn vị nhận'])}</b> đang giữ máy · chịu trách nhiệm ${esc(p['Người chịu trách nhiệm'])}<div class="mo">Đã mượn ${khoang(nay - a)} · ${h >= nay ? 'còn ' + khoang(h - nay) : '<b style="color:var(--do)">quá hạn ' + khoang(nay - h) + '</b>'} · hạn trả ${esc(ngayGio(p['Hạn trả']))}</div></div>` : ''}
      <table class="bang kb-ct">${dong('Mã phiếu', esc(p['Mã phiếu']))}${dong('Thiết bị', esc(ma + ' · ' + (p['Thiết bị'] || '')))}${dong('Loại hình', esc(p['Loại hình']))}${dong('Đơn vị nhận', esc(p['Đơn vị nhận']))}
        ${dong('Người đại diện', esc(p['Người đại diện']))}${dong('Liên hệ', esc(p['Liên hệ']))}${dong('Người chịu trách nhiệm', esc(p['Người chịu trách nhiệm']))}${dong('Mục đích', esc(p['Mục đích']))}${dong('Địa điểm', esc(p['Địa điểm']))}
        ${dong('Người lập', esc(p['Người lập']))}${dong('Người phê duyệt', esc([p['Người phê duyệt'], p['Lúc phê duyệt']].filter(Boolean).join(' · ')))}
        ${dong('Bàn giao', p['Bàn giao lúc'] ? esc(ngayGio(p['Bàn giao lúc']) + ' · ' + (p['Người bàn giao'] || '') + ' giao cho ' + (p['Người nhận máy'] || '')) : esc('dự kiến ' + ngayGio(p['Dự kiến giao'])))}
        ${dong('Hạn trả', esc(ngayGio(p['Hạn trả'])) + (p['Hạn trả ban đầu'] && p['Hạn trả ban đầu'] !== p['Hạn trả'] ? ` <span class="mo">(ban đầu ${esc(ngayGio(p['Hạn trả ban đầu']))})</span>` : ''))}
        ${dong('Thu hồi', p['Trả lúc'] ? esc(ngayGio(p['Trả lúc']) + ' · ' + (p['Người trả'] || '') + ' trả, ' + (p['Người tiếp nhận'] || '') + ' nhận') : '')}
        ${dong('Giờ máy phát sinh', p['Bàn giao lúc'] ? `<b>${isFinite(g.gio) ? vi(g.gio) + ' giờ' : 'chưa xác định'}</b> <span class="mo">· ${esc(g.cach)}</span>${isFinite(g.nkGio) && coDH(ma) ? ` · nhật ký bên mượn ${vi(g.nkGio)} giờ${isFinite(g.lech) && Math.abs(g.lech) > 0.5 ? ' <b style="color:var(--do)">(lệch ' + vi(g.lech) + ' giờ)</b>' : ''}` : ''}` : '')}
        ${dong('Hư hỏng có sẵn lúc giao', esc(p['Hư hỏng có sẵn']))}${dong('Hư hỏng mới', esc(p['Hư hỏng mới']))}${dong('Chi phí phát sinh', esc(p['Chi phí phát sinh'] ? Number(String(p['Chi phí phát sinh']).replace(/[^\d]/g, '')).toLocaleString('vi-VN') + ' đ (chưa quy trách nhiệm, chờ xác minh)' : ''))}
        ${dong('Nghiệm thu', esc([p['Kết quả nghiệm thu'], p['Ghi chú nghiệm thu'], p['Người nghiệm thu'], p['Lúc nghiệm thu']].filter(Boolean).join(' · ')))}${dong('Báo hỏng liên kết', esc(p['Mã báo hỏng']))}
        ${dong('Điều kiện', esc(p['Điều kiện']))}${dong('Ghi chú', esc(p['Ghi chú']))}</table>
      ${doiChieu ? '<h3 style="margin:10px 0 4px">Đối chiếu lúc giao và lúc trả</h3>' + doiChieu : ''}
      <div class="kb-anh" style="margin-top:8px">${anh('Đồng hồ lúc giao', p['Ảnh đồng hồ giao'])}${anh('Đồng hồ lúc trả', p['Ảnh đồng hồ trả'])}${anh('Lúc giao', p['Ảnh giao'])}${anh('Lúc trả', p['Ảnh trả'])}${anh('Tài liệu', p['Tài liệu'])}</div>
      ${nk.length ? `<h3 style="margin:10px 0 4px">Nhật ký trong thời gian mượn, gia hạn</h3>${nk.map((n) => `<div class="muc" style="display:block"><b>${esc(n['Loại'])}</b> · ${esc(ngayGio(n['Lúc']))}${n['Số giờ'] ? ' · ' + esc(n['Số giờ']) + ' giờ' : ''}${n['Nhiên liệu (lít)'] ? ' · ' + esc(n['Nhiên liệu (lít)']) + ' lít' : ''}${n['Hạn cũ'] ? ` · ${esc(ngayGio(n['Hạn cũ']))} → ${esc(ngayGio(n['Hạn mới']))}` : ''}
        <div>${esc(n['Nội dung'] || '')}</div><div class="mo">Cung cấp: ${esc(n['Người cung cấp'] || '—')} · nhập: ${esc(n['Người nhập'] || '')}${n['Người phê duyệt'] ? ' · duyệt: ' + esc(n['Người phê duyệt']) : ''}</div>${dsAnh(n['Ảnh']).length ? `<div class="kb-anh">${anh('Ảnh', n['Ảnh'])}</div>` : ''}</div>`).join('')}` : ''}
      ${bb.length ? `<h3 style="margin:10px 0 4px">Biên bản đã xác nhận</h3>${bb.map((b, i) => `<button class="nut nho" data-bb="${i}">🖨 ${esc(b['Loại'])} · bản ${esc(b['Phiên bản'])} · ${esc(String(b['Lúc'] || '').slice(0, 16))}</button>`).join(' ')}` : ''}
      <div class="nhom-nut" style="margin-top:10px;flex-wrap:wrap">${tbp ? nutTheo(p) : '<p class="mo">Chỉ Trưởng bộ phận thao tác phiếu cho mượn.</p>'}</div>`;
    G.hop(`🤝 ${p['Mã phiếu']} · ${TB.ten(ma)}`, html, (o, dongHop) => {
      o.querySelectorAll('.kb-anh img').forEach((im) => { im.onclick = () => G.phongAnhDH(im.dataset.full); });
      o.querySelectorAll('[data-bb]').forEach((b) => { b.onclick = () => chay(() => inBB(bb[+b.dataset.bb])); });
      const nut = (k, f) => { const b = o.querySelector(`[data-k="${k}"]`); if (b) b.onclick = () => { f(dongHop); }; };
      nut('duyet', (d0) => G.hop('Phê duyệt cho mượn', '<div id="f"></div><button class="nut chinh rong" id="l">Phê duyệt</button>', (h2, d) => { const lay = G.form(h2.querySelector('#f'), [{ k: 'ng', nhan: 'Người phê duyệt', loai: 'chu', bb: true, gt: S.u.ten }, { k: 'gc', nhan: 'Ghi chú phê duyệt', loai: 'chu' }]);
        h2.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await sua(p, { 'Trạng thái': 'Đã phê duyệt', 'Người phê duyệt': v.ng, 'Lúc phê duyệt': API.bayGio(), 'Ghi chú phê duyệt': v.gc }); d(); d0(); xong('Đã phê duyệt', p); }, e.target); }));
      nut('huy', (d0) => G.hop('Hủy phiếu', '<div id="f"></div><button class="nut rong" id="l">Hủy phiếu</button>', (h2, d) => { const lay = G.form(h2.querySelector('#f'), [{ k: 'ly', nhan: 'Lý do hủy', loai: 'chu', bb: true }]);
        h2.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await sua(p, { 'Trạng thái': 'Đã hủy', 'Lý do hủy': v.ly, 'Người hủy': S.u.ten }, v.ly); d(); d0(); xong('Đã hủy phiếu', p); }, e.target); }));
      nut('giao', (d0) => banGiao(p, d0)); nut('tra', (d0) => thuHoi(p, d0)); nut('nt', (d0) => nghiemThu(p, d0));
      nut('gh', (d0) => G.hop('Gia hạn', `<p class="mo" style="margin-top:0">Hạn hiện tại ${esc(ngayGio(p['Hạn trả']))}. Mọi lần gia hạn đều lưu hạn cũ, hạn mới, lý do, người duyệt.</p><div id="f"></div><button class="nut chinh rong" id="l">Gia hạn</button>`, (h2, d) => {
        const lay = G.form(h2.querySelector('#f'), [{ k: 'n', nhan: 'Ngày trả mới', loai: 'ngay', bb: true, gt: String(p['Hạn trả']).slice(0, 10) }, { k: 'g', nhan: 'Giờ', loai: 'gio', bb: true, gt: String(p['Hạn trả']).slice(11, 16) || '17:00' }, { k: 'ly', nhan: 'Lý do', loai: 'chu', bb: true }, { k: 'ng', nhan: 'Người phê duyệt', loai: 'chu', bb: true, gt: S.u.ten }]);
        h2.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); const moi = v.n + ' ' + v.g; if (phut(moi) <= phut(p['Hạn trả'])) throw new Error('Hạn mới phải sau hạn hiện tại');
          await ghiNK(p, { 'Loại': 'Gia hạn', 'Hạn cũ': p['Hạn trả'], 'Hạn mới': moi, 'Nội dung': v.ly, 'Người phê duyệt': v.ng, 'Người cung cấp': p['Đơn vị nhận'] });
          await sua(p, { 'Hạn trả': moi, 'Số lần gia hạn': (+p['Số lần gia hạn'] || 0) + 1 }, 'Gia hạn: ' + v.ly); d(); d0(); xong('Đã gia hạn đến ' + ngayGio(moi), p); }, e.target); }));
      nut('nk', (d0) => G.hop('Ghi nhật ký trong thời gian mượn', '<p class="mo" style="margin-top:0">Bên mượn không có tài khoản: Trưởng bộ phận nhập thay theo thông tin, bằng chứng nhận được. Ghi đúng người cung cấp.</p><div id="f"></div><button class="nut chinh rong" id="l">Lưu</button>', (h2, d) => {
        const lay = G.form(h2.querySelector('#f'), [{ k: 'l', nhan: 'Loại', loai: 'chips', ds: ['Vận hành', 'Nhiên liệu', 'Sự cố', 'Bảo trì, sửa chữa', 'Ghi chú quản lý'], bb: true, gt: 'Vận hành' },
          { k: 'ng', nhan: 'Ngày', loai: 'ngay', bb: true, gt: hn() }, { k: 'gio', nhan: 'Số giờ vận hành (nếu có)', loai: 'so' }, { k: 'dh', nhan: coDH(ma) ? 'Số đồng hồ (nếu có, có dấu chấm)' : 'Số đồng hồ (không áp dụng)', loai: 'chu' },
          { k: 'nl', nhan: 'Nhiên liệu (lít, nếu có)', loai: 'so' }, { k: 'nd', nhan: 'Nội dung', loai: 'mota', bb: true }, { k: 'cc', nhan: 'Người cung cấp thông tin', loai: 'chu', bb: true, gt: p['Người chịu trách nhiệm'] || '' }, { k: 'anh', nhan: 'Ảnh, bằng chứng', loai: 'anh', tuyChon: true, toiDa: 4 }]);
        h2.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await ghiNK(p, { 'Loại': v.l, 'Ngày': v.ng, 'Số giờ': v.gio || '', 'Đồng hồ': v.dh || '', 'Nhiên liệu (lít)': v.nl || '', 'Nội dung': v.nd, 'Người cung cấp': v.cc, 'Ảnh': v.anh });
          d(); d0(); xong('Đã ghi nhật ký', p); }, e.target); }));
      nut('kt', (d0) => G.hop('Kết thúc phiếu', '<p class="mo" style="margin-top:0">Đóng hồ sơ phiếu sau khi đã thu hồi, xử lý xong chi phí, hư hỏng (nếu có).</p><div id="f"></div><button class="nut chinh rong" id="l">Kết thúc</button>', (h2, d) => { const lay = G.form(h2.querySelector('#f'), [{ k: 'gc', nhan: 'Kết luận', loai: 'chu', bb: true }]);
        h2.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await sua(p, { 'Trạng thái': 'Đã kết thúc', 'Kết luận': v.gc, 'Người kết thúc': S.u.ten, 'Lúc kết thúc': API.bayGio() }); d(); d0(); xong('Đã kết thúc phiếu', p); }, e.target); }));
      nut('in', () => chay(async () => { await inBB({ 'Loại': p['Trả lúc'] ? 'Thu hồi' : p['Bàn giao lúc'] ? 'Bàn giao' : 'Đăng ký mượn', 'Phiên bản': 'nháp', 'Lúc': API.bayGio(), 'Nội dung': JSON.stringify(p), 'Mã phiếu': p['Mã phiếu'] }); }));
    }, true); };
  const nutTheo = (p) => { const t = p['Trạng thái']; const b = [];
    if (t === 'Chờ phê duyệt') b.push('<button class="nut chinh" data-k="duyet">✔ Phê duyệt</button>');
    if (t === 'Đã phê duyệt') b.push('<button class="nut chinh" data-k="giao">📦 Bàn giao máy</button>');
    if (['Chờ phê duyệt', 'Đã phê duyệt'].includes(t)) b.push('<button class="nut" data-k="huy">✕ Hủy phiếu</button>');
    if (['Đã bàn giao', 'Đang cho mượn'].includes(t)) b.push('<button class="nut chinh" data-k="tra">↩ Thu hồi máy</button><button class="nut" data-k="gh">⏩ Gia hạn</button><button class="nut" data-k="nk">✍️ Ghi nhật ký, sự cố</button>');
    if (t === 'Chờ kiểm tra khi trả') b.push('<button class="nut chinh" data-k="nt">✔ Nghiệm thu</button>');
    if (t === 'Đã thu hồi') b.push('<button class="nut" data-k="kt">Kết thúc phiếu</button>');
    b.push('<button class="nut" data-k="in">🖨 In bản nháp</button>'); return b.join(''); };
  const sua = (p, doi, lyDo) => API.goi('sua', { bang: 'MayChoMuon', khoa: { 'Mã phiếu': p['Mã phiếu'] }, doi, lyDo });
  const ghiNK = (p, d) => API.goi('ghi', { bang: 'MayChoMuonNK', dong: Object.assign({ 'Mã NK': G.ma('NKM'), 'Mã phiếu': p['Mã phiếu'], 'Mã thiết bị': p['Mã thiết bị'], 'Lúc': API.bayGio(), 'Người nhập': S.u.ten }, d) });
  const xong = (t, p) => { bao(t); G.taiLai(); setTimeout(() => { const q = G._cm.phieu.find((y) => y['Mã phiếu'] === p['Mã phiếu']); if (q && location.hash.startsWith('#/chomuon')) G.cmChiTiet(q); }, 1500); };
  const urlAnh = (a, w) => { const s = String(a || '').trim(); if (/^(data:|blob:)/.test(s)) return s; const u = API.anhCanvas ? API.anhCanvas(s) : API.anhUrl(s); return u.replace(/=w\d+$/, '=w' + w).replace(/sz=w\d+/, 'sz=w' + w); };

  /* bàn giao: checklist, đồng hồ (quy tắc chuẩn hóa), nhiên liệu, phụ kiện, ảnh, xác nhận hai bên */
  function banGiao(p, d0) { const ma = p['Mã thiết bị']; chay(async () => { const x = await G.tbDoc(); const t = x.tt[ma] || {};
    if (t.mo) throw new Error(`Máy đang được ${t.mo._nguoi} dùng: kết thúc lượt trước rồi mới bàn giao.`);
    const ht = ma === 'KB' ? G.kbHienTai(x.kb) : null;
    G.hop('📦 Bàn giao ' + TB.ten(ma) + ' cho ' + p['Đơn vị nhận'], `${kiemTruoc(ma, x).filter((y) => y[0] === 1).map((y) => `<div class="the the-do" style="padding:6px 10px;margin:0 0 6px">⚠ ${esc(y[1])}</div>`).join('')}
      ${coDH(ma) ? `<div class="o"><span style="display:block;font-weight:600">Số đồng hồ lúc giao * <span class="mo">(lần ghi gần nhất ${ht ? esc(DH.fmt(ma, ht.h)) : '—'})</span></span><input id="dh" inputmode="decimal" placeholder="${ht ? esc(DH.fmt(ma, ht.h)) : ''}" style="font-size:20px"><p class="mo" id="dhG">Ghi đúng như màn hình, có dấu chấm</p><div id="dhA"></div></div>` : ''}
      <div id="f"></div><h3 style="margin:8px 0 4px">Checklist kỹ thuật lúc giao</h3><div id="cl"></div><div id="f2"></div>
      <label class="o" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="xn" style="width:auto"> Hai bên đã cùng kiểm tra và sẽ ký biên bản bàn giao</label><button class="nut chinh rong" id="l" style="min-height:52px">Xác nhận bàn giao</button>`, (o, dong) => {
      const anhDH = coDH(ma) ? G.oAnhDongHo(o.querySelector('#dhA')) : null; const dh = o.querySelector('#dh');
      if (dh) dh.oninput = () => { const v = DH.gio(ma, dh.value); o.querySelector('#dhG').textContent = isFinite(v) ? `= ${DH.fmt(ma, v)} trên đồng hồ${ht && v < ht.h - DH.res(ma) ? ' · ⚠ nhỏ hơn lần ghi trước' : ht ? ' · tăng ' + vi(v - ht.h) + ' giờ so với lần ghi trước' : ''}` : 'Chỉ ghi chữ số và dấu chấm'; };
      const lay = G.form(o.querySelector('#f'), [{ k: 'nn', nhan: 'Người nhận máy (bên mượn, có mặt)', loai: 'chu', bb: true, gt: p['Người chịu trách nhiệm'] || p['Người đại diện'] }, { k: 'nl', nhan: 'Mức nhiên liệu / pin', loai: 'chips', ds: NL, bb: true, gt: /Không có động cơ/.test(TB.hoSo(ma)['Nhiên liệu'] || '') ? 'Không áp dụng' : '' }]);
      const layCL = oCL(o.querySelector('#cl'), clCua(ma));
      const lay2 = G.form(o.querySelector('#f2'), [{ k: 'pk', nhan: 'Phụ kiện giao kèm (mỗi dòng một món, ghi số lượng)', loai: 'mota', gt: ma === 'KB' ? 'Chìa khóa × 1' : '' }, { k: 'hh', nhan: 'Hư hỏng có sẵn', loai: 'mota' },
        { k: 'ct', nhan: 'Kết quả chạy thử', loai: 'chips', ds: ['Đạt', 'Không đạt', 'Không chạy thử'], bb: true, gt: 'Đạt' }, { k: 'a1', nhan: 'Ảnh toàn bộ thiết bị', loai: 'anh', bb: true, toiDa: 4 }, { k: 'a2', nhan: 'Ảnh chi tiết', loai: 'anh', tuyChon: true, toiDa: 6 }]);
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); const v2 = lay2(); const cl = layCL(); if (!o.querySelector('#xn').checked) throw new Error('Đánh dấu hai bên đã cùng kiểm tra');
        let dhV = NaN; if (coDH(ma)) { dhV = DH.gio(ma, dh.value); if (!isFinite(dhV)) throw new Error('Ghi số đồng hồ lúc giao'); if (!anhDH.anh) throw new Error('Chụp ảnh đồng hồ lúc giao'); }
        if (v2.ct === 'Không đạt' && !confirm('Chạy thử không đạt. Vẫn bàn giao?')) return;
        const doi = { 'Trạng thái': 'Đang cho mượn', 'Bàn giao lúc': bayGio(), 'Người bàn giao': S.u.ten, 'Người nhận máy': v.nn, 'Nhiên liệu giao': v.nl, 'Checklist giao': JSON.stringify(cl), 'Phụ kiện giao': v2.pk, 'Hư hỏng có sẵn': v2.hh, 'Chạy thử giao': v2.ct, 'Ảnh giao': (v2.a1 || []).concat(v2.a2 || []) };
        if (coDH(ma)) Object.assign(doi, { 'Đồng hồ giao': dh.value.trim(), 'Giờ máy giao': DH.fmt(ma, dhV), 'Ảnh đồng hồ giao': [anhDH.anh], 'Nguồn ảnh đồng hồ giao': anhDH.nguon });
        await sua(p, doi); await G.cmNap(); await bbLuu(G._cm.phieu.find((y) => y['Mã phiếu'] === p['Mã phiếu']) || Object.assign({}, p, doi), 'Bàn giao'); dong(); d0(); xong('Đã bàn giao · máy chuyển sang Đang cho mượn', p); }, e.target);
    }, true); }); }
  /* thu hồi: checklist như lúc giao, đối chiếu, giờ máy, chi phí (không tự tính bồi thường) → Chờ kiểm tra khi trả */
  function thuHoi(p, d0) { const ma = p['Mã thiết bị']; const g0 = G.cmGio(p);
    G.hop('↩ Thu hồi ' + TB.ten(ma) + ' từ ' + p['Đơn vị nhận'], `${coDH(ma) ? `<div class="o"><span style="display:block;font-weight:600">Số đồng hồ lúc trả * <span class="mo">(lúc giao ${esc(p['Giờ máy giao'] || '—')})</span></span><input id="dh" inputmode="decimal" style="font-size:20px"><p class="mo" id="dhG">Ghi đúng như màn hình, có dấu chấm</p><div id="dhA"></div></div>`
      : `<div class="the" style="padding:6px 10px">Máy không có đồng hồ: ghi số giờ chạy nếu có căn cứ (nhật ký bên mượn${isFinite(g0.nkGio) ? ': ' + vi(g0.nkGio) + ' giờ' : ' chưa có'}), không có thì để trống = chưa xác định. Không lấy cả thời gian mượn làm giờ chạy.</div>`}
      <div id="f"></div><h3 style="margin:8px 0 4px">Checklist kỹ thuật lúc trả</h3><div id="cl"></div><h3 style="margin:8px 0 4px">Phụ kiện</h3><div id="pk"></div><div id="f2"></div><button class="nut chinh rong" id="l" style="min-height:52px">Xác nhận đã nhận lại máy</button>`, (o, dong) => {
      const anhDH = coDH(ma) ? G.oAnhDongHo(o.querySelector('#dhA')) : null; const dh = o.querySelector('#dh'); const giao = +p['Giờ máy giao'];
      if (dh) dh.oninput = () => { const v = DH.gio(ma, dh.value); o.querySelector('#dhG').textContent = isFinite(v) ? `= ${DH.fmt(ma, v)} · phát sinh ${vi(v - giao)} giờ máy${v < giao ? ' · ⚠ nhỏ hơn lúc giao' : ''}` : 'Chỉ ghi chữ số và dấu chấm'; };
      const lay = G.form(o.querySelector('#f'), [{ k: 'nt', nhan: 'Người trả (bên mượn)', loai: 'chu', bb: true, gt: p['Người nhận máy'] || '' }, { k: 'nn', nhan: 'Người tiếp nhận', loai: 'chu', bb: true, gt: S.u.ten }, { k: 'nl', nhan: 'Mức nhiên liệu / pin', loai: 'chips', ds: NL, bb: true, gt: p['Nhiên liệu giao'] || '' }]
        .concat(coDH(ma) ? [] : [{ k: 'gio', nhan: 'Số giờ máy chạy (có căn cứ)', loai: 'so', gt: isFinite(g0.nkGio) ? g0.nkGio : '' }, { k: 'cc', nhan: 'Căn cứ số giờ', loai: 'chu' }]));
      const layCL = oCL(o.querySelector('#cl'), clCua(ma), jp(p['Checklist giao'])); const layPK = oPKTra(o.querySelector('#pk'), docPK(p['Phụ kiện giao']));
      const lay2 = G.form(o.querySelector('#f2'), [{ k: 'ct', nhan: 'Kết quả chạy thử', loai: 'chips', ds: ['Đạt', 'Không đạt', 'Không chạy thử'], bb: true, gt: 'Đạt' }, { k: 'hh', nhan: 'Hư hỏng mới (nếu có)', loai: 'mota' },
        { k: 'cp', nhan: 'Chi phí phát sinh (đ, nếu có, chưa quy trách nhiệm)', loai: 'so' }, { k: 'a1', nhan: 'Ảnh khi nhận lại', loai: 'anh', bb: true, toiDa: 6 }]);
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); const v2 = lay2(); const cl = layCL(); const pk = layPK();
        const doi = { 'Trạng thái': 'Chờ kiểm tra khi trả', 'Trả lúc': bayGio(), 'Người trả': v.nt, 'Người tiếp nhận': v.nn, 'Nhiên liệu trả': v.nl, 'Checklist trả': JSON.stringify(cl), 'Phụ kiện trả': JSON.stringify(pk), 'Chạy thử trả': v2.ct,
          'Hư hỏng mới': [v2.hh, pk.filter((y) => y.kq !== 'Còn đủ').map((y) => 'Phụ kiện ' + y.muc + ': ' + y.kq).join('; ')].filter(Boolean).join(' · '), 'Chi phí phát sinh': v2.cp || '', 'Ảnh trả': v2.a1 };
        if (coDH(ma)) { const t = DH.gio(ma, dh.value); if (!isFinite(t)) throw new Error('Ghi số đồng hồ lúc trả'); if (!anhDH.anh) throw new Error('Chụp ảnh đồng hồ lúc trả');
          if (isFinite(giao) && t < giao - DH.res(ma) && !confirm('Số lúc trả nhỏ hơn lúc giao. Có thay đồng hồ không? Vẫn lưu để Trưởng bộ phận kiểm tra?')) return;
          Object.assign(doi, { 'Đồng hồ trả': dh.value.trim(), 'Giờ máy trả': DH.fmt(ma, t), 'Ảnh đồng hồ trả': [anhDH.anh], 'Nguồn ảnh đồng hồ trả': anhDH.nguon }); }
        else Object.assign(doi, { 'Giờ máy cho mượn': v.gio === '' || v.gio == null ? '' : v.gio, 'Căn cứ giờ': v.gio === '' || v.gio == null ? 'Chưa xác định' : v.cc || 'Nhật ký bên mượn' });
        await sua(p, doi); await G.cmNap(); await bbLuu(G._cm.phieu.find((y) => y['Mã phiếu'] === p['Mã phiếu']) || Object.assign({}, p, doi), 'Thu hồi'); dong(); d0(); xong('Đã nhận lại máy · chờ nghiệm thu', p); }, e.target);
    }, true); }
  /* nghiệm thu: Đạt → Đã thu hồi (máy sẵn sàng). Chưa đạt → Đã thu hồi + báo hỏng liên kết (máy KHÔNG tự về Sẵn sàng) */
  function nghiemThu(p, d0) { G.hop('✔ Nghiệm thu máy trả về', '<div id="f"></div><button class="nut chinh rong" id="l">Lưu kết quả</button>', (o, dong) => {
    const lay = G.form(o.querySelector('#f'), [{ k: 'kq', nhan: 'Kết quả', loai: 'chips', ds: ['Đạt', 'Chưa đạt'], bb: true, gt: p['Hư hỏng mới'] || p['Chạy thử trả'] === 'Không đạt' ? 'Chưa đạt' : 'Đạt' }, { k: 'gc', nhan: 'Nhận xét', loai: 'chu' },
      { k: 'bh', nhan: 'Chưa đạt: tạo báo hỏng liên kết phiếu này', loai: 'chips', ds: ['Có', 'Không'], gt: 'Có' }]);
    o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); const doi = { 'Trạng thái': 'Đã thu hồi', 'Kết quả nghiệm thu': v.kq, 'Ghi chú nghiệm thu': v.gc, 'Người nghiệm thu': S.u.ten, 'Lúc nghiệm thu': API.bayGio() };
      if (v.kq === 'Chưa đạt' && v.bh === 'Có') { const mh = G.ma('MH'); await API.goi('ghi', { bang: 'MayHong', dong: { 'Mã': mh, 'Ngày báo': hn(), 'Máy': TB.ten(p['Mã thiết bị']), 'Lỗi': 'Hư hỏng sau cho mượn (phiếu ' + p['Mã phiếu'] + '): ' + (p['Hư hỏng mới'] || v.gc || 'xem phiếu'),
        'Ảnh': dsAnh(p['Ảnh trả']).join(' | '), 'Người báo': '', 'Trạng thái': 'Báo ENG', 'Thợ ngoài': '', 'Chi phí': '', 'Ngày xong': '', 'Số ngày nằm': '', 'Mã phiếu cho mượn': p['Mã phiếu'] } }); doi['Mã báo hỏng'] = mh;
        await bbLuu(Object.assign({}, p, doi), 'Ghi nhận hư hỏng'); }
      await sua(p, doi); dong(); d0(); xong(v.kq === 'Đạt' ? 'Nghiệm thu đạt · máy sẵn sàng' : 'Nghiệm thu chưa đạt · máy chưa sẵn sàng' + (doi['Mã báo hỏng'] ? ', đã tạo báo hỏng ' + doi['Mã báo hỏng'] : ''), p); }, e.target); }); }

  /* ================= 7. Biên bản A4 (phiên bản đã xác nhận lưu lại, không sửa) ================= */
  async function bbLuu(p, loai) { const cu = G._cm.bb.filter((b) => b['Mã phiếu'] === p['Mã phiếu'] && b['Loại'] === loai).length;
    await API.goi('ghi', { bang: 'MayChoMuonBB', dong: { 'Mã BB': G.ma('BB'), 'Mã phiếu': p['Mã phiếu'], 'Loại': loai, 'Phiên bản': String(cu + 1), 'Lúc': API.bayGio(), 'Người lập': S.u.ten, 'Nội dung': JSON.stringify(p) } }); }
  async function inBB(b) { const p = jp(b['Nội dung']); const ma = p['Mã thiết bị']; const loai = b['Loại']; const hs = TB.hoSo(ma);
    const cl = (k) => jp(p[k]); const row = (k, v) => (v ? `<tr><td class="k">${esc(k)}</td><td>${esc(String(v))}</td></tr>` : '');
    const img = (v, n) => dsAnh(v).filter((a) => !/^data:/.test(a)).map((a) => `<figure><img src="${esc(urlAnh(a, 800))}"><figcaption>${esc(n)}</figcaption></figure>`).join('');
    const clTab = (k, tieu) => (cl(k).length ? `<h2>${tieu}</h2><table class="t"><tr><th>Mục kiểm tra</th><th>Kết quả</th><th>Ghi chú</th></tr>${cl(k).map((r) => `<tr><td>${esc(r.muc)}</td><td>${esc(r.kq)}</td><td>${esc(r.gc || '')}</td></tr>`).join('')}</table>` : '');
    const tieuDe = { 'Đăng ký mượn': 'PHIẾU ĐĂNG KÝ MƯỢN THIẾT BỊ', 'Bàn giao': 'BIÊN BẢN BÀN GIAO THIẾT BỊ', 'Thu hồi': 'BIÊN BẢN THU HỒI THIẾT BỊ', 'Ghi nhận hư hỏng': 'BIÊN BẢN GHI NHẬN HƯ HỎNG' }[loai] || 'BIÊN BẢN';
    const g = G.cmGio(p);
    const html = `<style>@page{size:A4;margin:14mm 14mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:Arial,sans-serif;font-size:12.5px;color:#123524;margin:0}
      h1{font-size:18px;text-align:center;margin:4px 0 2px}.sub{text-align:center;color:#555;margin-bottom:10px}h2{font-size:13.5px;margin:12px 0 4px;border-bottom:1px solid #9bb;padding-bottom:2px}
      table{width:100%;border-collapse:collapse;page-break-inside:auto}tr{page-break-inside:avoid}td,th{border:1px solid #bcc;padding:4px 6px;vertical-align:top;text-align:left}td.k{width:34%;color:#456}
      .anh{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}figure{margin:0;page-break-inside:avoid}figure img{width:100%;height:150px;object-fit:cover;border:1px solid #ccc}figcaption{font-size:10.5px;color:#555}
      .ky{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:18px;page-break-inside:avoid}.ky div{text-align:center;min-height:110px}.ky b{display:block}.ky span{display:block;color:#666;font-size:11px}.chan{margin-top:14px;color:#777;font-size:10.5px}</style>
      <div class="sub">Mövenpick Resort Phú Quốc · Bộ phận Cảnh quan · GreenLog</div><h1>${tieuDe}</h1><div class="sub">Số: ${esc(p['Mã phiếu'])} · bản ${esc(b['Phiên bản'])} · lập ${esc(String(b['Lúc'] || '').slice(0, 16))}</div>
      <h2>Thiết bị</h2><table>${row('Mã thiết bị', ma)}${row('Thiết bị', hs['Model'] || p['Thiết bị'])}${row('Số serial', hs['Số serial'] || 'chưa có')}${row('Phương pháp ghi giờ', TB.PP[TB.pp(ma)])}</table>
      <h2>Hai bên</h2><table>${row('Loại hình', p['Loại hình'])}${row('Bên cho mượn', 'Bộ phận Cảnh quan (Landscape)')}${row('Đơn vị nhận', p['Đơn vị nhận'])}${row('Người đại diện', p['Người đại diện'])}${row('Liên hệ', p['Liên hệ'])}
        ${row('Người chịu trách nhiệm', p['Người chịu trách nhiệm'])}${row('Người phê duyệt', [p['Người phê duyệt'], p['Lúc phê duyệt']].filter(Boolean).join(' · '))}${row('Mục đích', p['Mục đích'])}${row('Địa điểm', p['Địa điểm'])}
        ${row('Bàn giao', p['Bàn giao lúc'] ? ngayGio(p['Bàn giao lúc']) + ' · ' + (p['Người bàn giao'] || '') + ' giao, ' + (p['Người nhận máy'] || '') + ' nhận' : 'dự kiến ' + ngayGio(p['Dự kiến giao']))}${row('Hạn trả', ngayGio(p['Hạn trả']))}
        ${loai === 'Thu hồi' || loai === 'Ghi nhận hư hỏng' ? row('Thu hồi', ngayGio(p['Trả lúc']) + ' · ' + (p['Người trả'] || '') + ' trả, ' + (p['Người tiếp nhận'] || '') + ' nhận') : ''}</table>
      ${p['Điều kiện'] ? `<h2>Điều kiện và trách nhiệm sử dụng</h2><p>${esc(p['Điều kiện'])}</p>` : ''}
      ${loai !== 'Đăng ký mượn' ? `<h2>Tình trạng</h2><table>${row('Đồng hồ giờ máy lúc giao', p['Giờ máy giao'] ? p['Giờ máy giao'] + ' (số ghi ' + p['Đồng hồ giao'] + ')' : '')}${row('Đồng hồ giờ máy lúc trả', p['Giờ máy trả'] ? p['Giờ máy trả'] + ' (số ghi ' + p['Đồng hồ trả'] + ')' : '')}
        ${loai !== 'Bàn giao' ? row('Giờ máy phát sinh', isFinite(g.gio) ? vi(g.gio) + ' giờ · ' + g.cach : 'Chưa xác định') : ''}${row('Nhiên liệu lúc giao', p['Nhiên liệu giao'])}${loai !== 'Bàn giao' ? row('Nhiên liệu lúc trả', p['Nhiên liệu trả']) : ''}
        ${row('Phụ kiện giao kèm', docPK(p['Phụ kiện giao']).join('; '))}${loai !== 'Bàn giao' ? row('Phụ kiện lúc trả', jp(p['Phụ kiện trả']).map((y) => y.muc + ': ' + y.kq).join('; ')) : ''}${row('Hư hỏng có sẵn lúc giao', p['Hư hỏng có sẵn'] || 'Không')}
        ${row('Chạy thử lúc giao', p['Chạy thử giao'])}${loai !== 'Bàn giao' ? row('Chạy thử lúc trả', p['Chạy thử trả']) + row('Hư hỏng mới', p['Hư hỏng mới'] || 'Không') + row('Chi phí phát sinh (chưa quy trách nhiệm)', p['Chi phí phát sinh'] ? Number(String(p['Chi phí phát sinh']).replace(/[^\d]/g, '')).toLocaleString('vi-VN') + ' đ' : '') : ''}
        ${row('Kết quả nghiệm thu', [p['Kết quả nghiệm thu'], p['Ghi chú nghiệm thu']].filter(Boolean).join(' · '))}${row('Báo hỏng liên kết', p['Mã báo hỏng'])}</table>
        ${clTab('Checklist giao', 'Checklist kỹ thuật lúc giao')}${loai !== 'Bàn giao' ? clTab('Checklist trả', 'Checklist kỹ thuật lúc trả') : ''}
        <h2>Hình ảnh minh chứng</h2><div class="anh">${img(p['Ảnh đồng hồ giao'], 'Đồng hồ lúc giao')}${img(p['Ảnh giao'], 'Lúc giao')}${loai !== 'Bàn giao' ? img(p['Ảnh đồng hồ trả'], 'Đồng hồ lúc trả') + img(p['Ảnh trả'], 'Lúc trả') : ''}</div>` : `${row('', '')}<h2>Ghi chú</h2><p>${esc(p['Ghi chú'] || '')}</p>`}
      <div class="ky"><div><b>BÊN GIAO</b><span>(ký, ghi rõ họ tên)</span><br><br><br><br>${esc(loai === 'Thu hồi' ? p['Người trả'] || '' : p['Người bàn giao'] || p['Người lập'] || '')}</div>
        <div><b>BÊN NHẬN</b><span>(ký, ghi rõ họ tên)</span><br><br><br><br>${esc(loai === 'Thu hồi' ? p['Người tiếp nhận'] || '' : p['Người nhận máy'] || p['Người đại diện'] || '')}</div>
        <div><b>NGƯỜI PHÊ DUYỆT</b><span>(ký, ghi rõ họ tên)</span><br><br><br><br>${esc(p['Người phê duyệt'] || '')}</div></div>
      <div class="chan">Biên bản tạo từ GreenLog, mã phiếu ${esc(p['Mã phiếu'])}. Nội dung khớp bản đã xác nhận lưu trên hệ thống, không sửa sau khi xác nhận.</div>`;
    G.inA4(tieuDe + ' ' + p['Mã phiếu'], html); }

  /* ================= 8. Xuất Excel ================= */
  async function xuat(ds) { const nk = G._cm.nk.filter((n) => ds.some((p) => p['Mã phiếu'] === n['Mã phiếu']));
    const ph = [['Mã phiếu', 'Thiết bị', 'Loại hình', 'Đơn vị nhận', 'Người đại diện', 'Người chịu trách nhiệm', 'Mục đích', 'Địa điểm', 'Trạng thái', 'Cảnh báo', 'Người phê duyệt', 'Bàn giao lúc', 'Hạn trả', 'Hạn ban đầu', 'Số lần gia hạn', 'Trả lúc',
      'Giờ máy giao', 'Giờ máy trả', 'Giờ máy phát sinh', 'Cách tính giờ', 'Nhiên liệu giao', 'Nhiên liệu trả', 'Hư hỏng có sẵn', 'Hư hỏng mới', 'Chi phí phát sinh', 'Nghiệm thu', 'Báo hỏng', 'Xem (đăng nhập GreenLog)']]
      .concat(ds.map((p) => { const g = G.cmGio(p); return [p['Mã phiếu'], TB.ten(p['Mã thiết bị']), p['Loại hình'], p['Đơn vị nhận'], p['Người đại diện'], p['Người chịu trách nhiệm'], p['Mục đích'], p['Địa điểm'], p['Trạng thái'], canhBao(p).join('; '), p['Người phê duyệt'],
        p['Bàn giao lúc'] || '', p['Hạn trả'], p['Hạn trả ban đầu'] || '', p['Số lần gia hạn'] || 0, p['Trả lúc'] || '', p['Giờ máy giao'] || '', p['Giờ máy trả'] || '', isFinite(g.gio) ? g.gio : 'Chưa xác định', g.cach, p['Nhiên liệu giao'] || '', p['Nhiên liệu trả'] || '',
        p['Hư hỏng có sẵn'] || '', p['Hư hỏng mới'] || '', p['Chi phí phát sinh'] || '', p['Kết quả nghiệm thu'] || '', p['Mã báo hỏng'] || '', G.linkApp('chomuon/' + p['Mã phiếu'])]; }));
    const n = [['Mã phiếu', 'Loại', 'Lúc', 'Số giờ', 'Đồng hồ', 'Nhiên liệu (lít)', 'Hạn cũ', 'Hạn mới', 'Nội dung', 'Người cung cấp', 'Người nhập', 'Người phê duyệt']].concat(nk.map((x) => [x['Mã phiếu'], x['Loại'], x['Lúc'], x['Số giờ'] || '', x['Đồng hồ'] || '', x['Nhiên liệu (lít)'] || '', x['Hạn cũ'] || '', x['Hạn mới'] || '', x['Nội dung'] || '', x['Người cung cấp'] || '', x['Người nhập'] || '', x['Người phê duyệt'] || '']));
    const tk = thongKe(ds.filter((p) => p['Trạng thái'] !== 'Đã hủy'));
    const t = [['Chỉ số', 'Giá trị']].concat(tk.tong).concat([['', ''], ['Theo thiết bị', 'Số lần / giờ máy']]).concat(tk.theoMay.map((r) => [r[0], r[1] + ' lần · ' + r[2] + ' giờ'])).concat([['', ''], ['Theo đơn vị', 'Số lần / thời gian giữ']]).concat(tk.theoDV.map((r) => [r[0], r[1] + ' lần · ' + r[2]]));
    await G.xlsx('GreenLog_ChoMuonMay_' + hn(), [{ ten: 'PhieuChoMuon', hang: ph }, { ten: 'NhatKyGiaHan', hang: n }, { ten: 'ThongKe', hang: t }]); }

  /* ================= 9. Gắn vào các màn đã có ================= */
  // trạng thái máy: Đang cho mượn / Chờ nghiệm thu (ưu tiên hơn Sẵn sàng); thẻ máy có nút Cho mượn
  const doc0 = G.tbDoc; G.tbDoc = async () => { await G.cmNap(); const x = await doc0();
    TB.ds().forEach((ma) => { const p = G.cmDangGiu(ma); if (!p) return; const t = x.tt[ma] = x.tt[ma] || { ma, ten: TB.ten(ma) };
      t.tt = p['Trạng thái'] === 'Chờ kiểm tra khi trả' ? 'Chờ nghiệm thu' : p['Loại hình'] === 'Bàn giao bảo trì, sửa chữa' ? 'Đang sửa chữa' : 'Đang cho mượn';
      t.ly = (p['Loại hình'] === 'Bàn giao bảo trì, sửa chữa' ? 'bàn giao ' : '') + p['Đơn vị nhận'] + ' · hạn ' + ngayGio(p['Hạn trả']); t.phieu = p; t.mo = null; });
    TB._tt = x.tt; x.cm = G._cm; return x; };
  const the0 = G.tbTheHTML; G.tbTheHTML = (tt) => the0(tt).replace(/<a class="nut nho" href="#\/nkmay\/(\w+)">📒 Nhật ký<\/a>/g, (s, ma) => { const t = tt[ma] || {};
    return `<div style="display:flex;flex-direction:column;gap:4px">${s}${t.phieu ? `<a class="nut nho" href="#/chomuon/${esc(t.phieu['Mã phiếu'])}">🤝 Phiếu</a>` : G.laAnhVu() ? `<button class="nut nho" data-cmlap="${ma}">🤝 Cho mượn</button>` : ''}</div>`; })
    .replace(/<span class="chip (\w*)">(Đang cho mượn|Chờ nghiệm thu)<\/span>/g, '<span class="chip cam">$2</span>');
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-cmlap]'); if (b) G.cmLap(b.dataset.cmlap); });
  // màn Máy bãi biển: máy đang cho mượn → ẩn nút nhận máy, bắt đầu sàng của máy đó (máy chủ cũng chặn)
  const nb = G.man.nb; if (nb && nb.fn) { const goc = nb.fn; nb.fn = async (loai, ...a) => { const r = await goc(loai, ...a); if (loai !== 'may') return r;
    try { const m = document.getElementById('noiDung'); const kb = G.cmDangGiu('KB'); const nhan = m.querySelector('#nhan');
      if (kb && nhan) { nhan.outerHTML = `<div class="the the-do" style="padding:8px 10px">🤝 Kubota đang ${kb['Trạng thái'] === 'Chờ kiểm tra khi trả' ? 'chờ nghiệm thu sau khi cho mượn' : 'cho ' + esc(kb['Đơn vị nhận']) + ' mượn, hạn ' + esc(ngayGio(kb['Hạn trả']))}. Không nhận máy được.</div>`; }
      const bd = m.querySelector('#bdSang'); if (bd && TB.ds().filter((ma) => ma !== 'KB').every((ma) => G.cmDangGiu(ma))) bd.outerHTML = '<div class="the the-do" style="padding:8px 10px">🤝 Cả hai máy sàng đang cho mượn hoặc chờ nghiệm thu.</div>';
    } catch (e) { /* bỏ qua */ } return r; }; }
  /* 17/12: Kho & tài sản › Máy móc: máy đang cho mượn/bàn giao/chờ nghiệm thu → thẻ máy hiện đúng trạng thái, không hiện "đang rảnh · Bắt đầu chạy" */
  if (G._kho && G._kho.manMay) { const mm0 = G._kho.manMay; G._kho.manMay = async (o, ...a) => { const r = await mm0(o, ...a);
    try { await G.cmNap(); const MAY = G._kho.MAY || []; [...o.querySelectorAll('.may-the2')].forEach((t, i) => { const m = MAY[i]; const p = m && G.cmDangGiu(m.ma); if (!p) return;
      const nhan = p['Trạng thái'] === 'Chờ kiểm tra khi trả' ? '🟠 Chờ nghiệm thu' : p['Loại hình'] === 'Bàn giao bảo trì, sửa chữa' ? '🟠 Đang sửa chữa' : '🟠 Đang cho mượn';
      const chip = t.querySelector('.hang .chip'); if (chip) { chip.className = 'chip cam'; chip.textContent = nhan; }
      const so = t.querySelector('.so-lon'); if (so && !t.querySelector('.may-dung')) so.insertAdjacentHTML('beforebegin', `<div class="may-dung mo" style="margin:6px 0">🤝 ${p['Trạng thái'] === 'Chờ kiểm tra khi trả' ? 'Đã trả, chờ nghiệm thu' : 'Đang ở <b>' + esc(p['Đơn vị nhận']) + '</b> · hạn trả ' + esc(ngayGio(p['Hạn trả']))} · <a href="#/chomuon/${esc(p['Mã phiếu'])}">Xem phiếu ${esc(p['Mã phiếu'])}</a></div>`); });
    } catch (e) { /* bỏ qua */ } return r; }; }
  const tc = TB.canhBaoDung; TB.canhBaoDung = (ten) => { const p = G.cmDangGiu(TB.ma(ten)); return p ? `${TB.ten(TB.ma(ten))} đang ${p['Trạng thái'] === 'Chờ kiểm tra khi trả' ? 'chờ nghiệm thu' : 'cho ' + p['Đơn vị nhận'] + ' mượn'} (phiếu ${p['Mã phiếu']}): máy chủ sẽ chặn bắt đầu.` : tc(ten); };
  // giờ máy tích lũy, bảo trì: máy không có đồng hồ cộng thêm giờ cho mượn đã xác định (Kubota đã có trong đồng hồ)
  const gt0 = G.gioMayTong; if (gt0) G.gioMayTong = async (...a) => { const o = await gt0(...a); try { await G.cmNap();
    TB.ds().filter((ma) => !coDH(ma)).forEach((ma) => { const g = G._cm.phieu.filter((p) => p['Mã thiết bị'] === ma && p['Trả lúc']).reduce((s, p) => s + (isFinite(G.cmGio(p).gio) ? G.cmGio(p).gio : 0), 0); if (g && o && typeof o === 'object') o[ma] = lam((+o[ma] || 0) + g, 1); }); } catch (e) { /* bỏ qua */ } return o; };
  // Hồ sơ máy: lịch sử cho mượn + nút lập phiếu
  const hs0 = G.man.hosomay && G.man.hosomay.fn; if (hs0) G.man.hosomay.fn = async (maMay, ...a) => { const r = await hs0(maMay, ...a);
    try { const ma = TB.ma(maMay || 'SM'); const m = document.getElementById('noiDung'); if (!m || m.querySelector('.cm-hoso')) return r; await G.cmNap(); const ds = G._cm.phieu.filter((p) => p['Mã thiết bị'] === ma);
      const html = `<div class="the cm-hoso"><div class="hang"><h3 class="gian" style="margin:0">🤝 Cho mượn, bàn giao</h3>${G.laAnhVu() ? `<button class="nut nho chinh" data-cmlap="${ma}">＋ Lập phiếu</button>` : ''}</div>
        ${ds.length ? ds.slice(-6).reverse().map((p) => `<a class="muc" href="#/chomuon/${esc(p['Mã phiếu'])}" style="display:block"><b>${esc(p['Mã phiếu'])}</b> · ${esc(p['Đơn vị nhận'])} · <span class="chip ${TT_MAU[p['Trạng thái']] || ''}">${esc(p['Trạng thái'])}</span><div class="mo">${esc(ngayGio(p['Bàn giao lúc'] || p['Dự kiến giao']))} → ${esc(ngayGio(p['Trả lúc'] || p['Hạn trả']))}${isFinite(G.cmGio(p).gio) ? ' · ' + vi(G.cmGio(p).gio) + ' giờ máy' : ''}</div></a>`).join('') : '<p class="mo">Chưa cho mượn lần nào.</p>'}</div>`;
      const sau = m.querySelector('.tb-hoso:last-of-type') || m.querySelector('.the'); if (sau) sau.insertAdjacentHTML('afterend', html); else m.insertAdjacentHTML('afterbegin', html); } catch (e) { console.warn(e); } return r; };
  // Báo cáo + báo cáo máy: lối vào
  const bc0 = G.man.baocao && G.man.baocao.fn; if (bc0) G.man.baocao.fn = async (loai, ...r) => { await bc0(loai, ...r); if (loai || !G.laAnhVu()) return; const m = document.getElementById('noiDung');
    if (m && !m.querySelector('.vao-cm')) m.insertAdjacentHTML('beforeend', '<a class="the-viec vao-cm" href="#/chomuon"><span class="gian"><b>🤝 Cho mượn, bàn giao máy</b><div class="mo">Máy đang ở đâu, ai chịu trách nhiệm, hạn trả, quá hạn, sự cố · biên bản · Excel</div></span>›</a>'); };
  const tab0 = G.tbTab; G.tbTab = (ma) => tab0(ma).replace('</div>', '<a href="#/chomuon" style="text-decoration:none">🤝 Cho mượn</a></div>');
  // chuông Trưởng bộ phận: chờ duyệt, sắp đến hạn, quá hạn, chờ nghiệm thu
  const ch0 = G.dsChuong; G.dsChuong = async () => { const out = await ch0(); try { if (!G.laAnhVu()) return out; await G.cmNap();
    G._cm.phieu.forEach((p) => { const c = canhBao(p); const lk = 'chomuon/' + encodeURIComponent(p['Mã phiếu']); const ten = TB.ten(p['Mã thiết bị']);
      if (p['Trạng thái'] === 'Chờ phê duyệt') out.push({ ten: `🤝 Phiếu cho mượn ${ten} chờ phê duyệt`, phu: p['Đơn vị nhận'] + ' · ' + p['Mục đích'], link: lk });
      c.filter((t) => /^(Quá hạn|Sắp đến hạn|Chưa nghiệm thu)/.test(t)).forEach((t) => out.push({ ten: `${/^Quá/.test(t) ? '⏰' : '🤝'} ${ten} cho ${p['Đơn vị nhận']} mượn: ${t.toLowerCase()}`, phu: `Phiếu ${p['Mã phiếu']} · hạn ${ngayGio(p['Hạn trả'])} · ${p['Người chịu trách nhiệm'] || ''}`, link: lk })); }); } catch (e) { /* bỏ qua */ } return out; };
})();
