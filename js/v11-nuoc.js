/* GreenLog 0.11.0 · Nâng cấp 12 — chuẩn hóa nhật ký đồng hồ nước, chỉ số đầu kỳ
   Một nguồn: bảng DongHoNuoc. Một cách tính: G.dungNuoc (mọi báo cáo ngày/tuần/tháng/năm, GM, Sustainability, tưới, Excel đều gọi hàm này).
   Sửa gốc: trước đây báo cáo chỉ đọc các dòng trong khoảng ngày nên ngày đầu khoảng không có chỉ số trước → mất lượng nước (vd 01/12 = 78 m³).
   Nay G.dungNuoc tự lấy chỉ số hợp lệ gần nhất TRƯỚC khoảng (từ bộ nhớ toàn bộ DongHoNuoc), kể cả dòng 'Đầu kỳ'.
   'Đầu kỳ' là căn cứ tính, không phải lượng dùng. 'Thay mới' không lấy chênh lệch giữa 2 đồng hồ; có số cuối đồng hồ cũ thì tính phần dùng của đồng hồ cũ.
   Ngày hỏng: chưa xác định (không coi là 0); ước tính có căn cứ tách riêng, không cộng vào số đo. */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API) return;
  const S = G.S; const { esc } = G; const bao = (t, l) => G.bao(t, l); const chay = (f, b) => G.chay(f, b);
  const hn = () => API.ngay(); const gioNay = () => API.bayGio().slice(11, 16);
  const lam = (x) => Math.round(x * 100) / 100;
  const so = (x, d) => (x == null || x === '' || !isFinite(+x) ? '—' : G.so(+x, d == null ? 2 : d));
  const dsAnh = (v) => (Array.isArray(v) ? v.map(String) : String(v || '').split('|').map((x) => x.trim()).filter(Boolean));
  const diem = () => (S.dm.diemkhac || []).filter((x) => x.loai === 'Đồng hồ nước');
  const tenDH = (ma) => (diem().find((x) => x.ma === ma) || {}).ten || ma;

  /* ================= 1. Bộ nhớ toàn bộ chỉ số (để lấy chỉ số trước khoảng báo cáo) ================= */
  const API_goi = API.goi.bind(API); // gọi thẳng, không qua lớp chặn bên dưới
  G._nuoc = G._nuoc || { rows: null, luc: 0 };
  let dang = null;
  G.nuocNap = (ep) => { if (!ep && G._nuoc.rows && Date.now() - G._nuoc.luc < 60000) return Promise.resolve(G._nuoc.rows); if (!ep && dang) return dang;
    if (G.DH && G.DH.nap && !(G.DH.dong('DH01') || []).length) G.DH.nap(true).catch(() => {}); // cấu hình đồng hồ nước có thể nạp trước khi đăng nhập
    return (dang = Promise.all([API_goi('docNhieu', { ds: [{ bang: 'DongHoNuoc', gioiHan: 20000 }] }), G.DH && G.DH.nap ? G.DH.nap().catch(() => {}) : null]).then((k) => k[0]).then((x) => (x || {}).DongHoNuoc || []).then((r) => { G._nuoc = { rows: r || [], luc: Date.now() }; return G._nuoc.rows; }).catch(() => G._nuoc.rows || []).finally(() => { dang = null; })); };
  const khoaDoc = (x) => String(x['Ngày'] || '').slice(0, 10) + ' ' + (String(x['Giờ đọc'] || '').slice(0, 5) || (x['Trạng thái'] === 'Đầu kỳ' ? '23:59' : String(x['Giờ ghi'] || '').slice(11, 16) || '12:00'));
  const coSo = (x) => x['Chỉ số'] !== '' && x['Chỉ số'] != null && isFinite(+x['Chỉ số']) && x['Trạng thái'] !== 'Hỏng';

  /* ================= 2. Cách tính chung ================= */
  const tinh = (rows) => { const r = rows.slice().sort((a, b) => khoaDoc(a).localeCompare(khoaDoc(b))); const o = {}; let truoc = null;
    r.forEach((x) => { const tt = x['Trạng thái'] || ''; const v = +x['Chỉ số']; const ng = String(x['Ngày']).slice(0, 10);
      if (tt === 'Hỏng' || !coSo(x)) return;
      if (tt === 'Đầu kỳ') { truoc = v; return; } // căn cứ, không phải lượng dùng
      if (tt === 'Thay mới') { const cu = +x['Chỉ số cuối đồng hồ cũ']; if (truoc != null && x['Chỉ số cuối đồng hồ cũ'] !== '' && x['Chỉ số cuối đồng hồ cũ'] != null && isFinite(cu) && cu >= truoc) o[ng] = lam((o[ng] || 0) + cu - truoc); truoc = v; return; }
      if (truoc != null) o[ng] = tt === 'Không bơm' ? (o[ng] || 0) : lam((o[ng] || 0) + Math.max(0, v - truoc));
      truoc = v; });
    return o; };
  const goc = G.dungNuoc;
  G.dungNuoc = (rows) => { rows = rows || []; const all = G._nuoc.rows || []; const theo = {};
    rows.forEach((x) => { const m = x['Mã đồng hồ'] || ''; (theo[m] = theo[m] || []).push(x); });
    const o = {};
    Object.keys(theo).forEach((m) => { const ds = theo[m]; const dau = ds.map((x) => khoaDoc(x)).sort()[0];
      const truoc = all.filter((x) => x['Mã đồng hồ'] === m && coSo(x) && khoaDoc(x) < dau && !ds.includes(x)).sort((a, b) => khoaDoc(a).localeCompare(khoaDoc(b))).pop();
      const t = tinh(truoc ? [truoc].concat(ds) : ds); const ngTruoc = truoc ? String(truoc['Ngày']).slice(0, 10) : '';
      Object.keys(t).forEach((n) => { if (n === ngTruoc && !ds.some((x) => String(x['Ngày']).slice(0, 10) === n)) return; o[n] = lam((o[n] || 0) + t[n]); }); });
    return o; };
  G.dungNuocGoc = goc; // giữ để đối chiếu

  /* ================= 3. Phân tích từng lần đọc: chênh lệch, gộp ngày, cảnh báo ================= */
  const cauHinh = (ma) => { const ds = (G.DH && G.DH.dong ? G.DH.dong(ma) : []).filter((x) => x['Loại'] === 'Cấu hình đồng hồ nước').sort((a, b) => String(a['Giờ ghi'] || '').localeCompare(String(b['Giờ ghi'] || '')));
    return Object.assign({ 'Đơn vị': 'm³', 'Số chữ số thập phân': '0', 'Ngưỡng tăng đột biến (m³/ngày)': '', 'Trạng thái': 'Chưa xác minh' }, ds.pop() || {}); };
  G.nuocCauHinh = cauHinh;
  const ngayGiua = (a, b) => Math.round((Date.parse(b + 'T00:00:00') - Date.parse(a + 'T00:00:00')) / 864e5);
  const kyCua = (n) => { const d = new Date(n + 'T00:00:00'); const t2 = G.congNgay(n, -((d.getDay() + 6) % 7)); const day = +n.slice(8); const ky = day >= 20 ? n.slice(0, 7) : G.congNgay(n.slice(0, 8) + '01', -1).slice(0, 7);
    return { tuan: t2, thang: n.slice(0, 7), nam: n.slice(0, 4), ky }; };
  G.nuocPhanTich = (ma, rows) => { const cfg = cauHinh(ma); const nguong = +cfg['Ngưỡng tăng đột biến (m³/ngày)'] || 0;
    const ds = rows.filter((x) => x['Mã đồng hồ'] === ma).map((x) => Object.assign({}, x)).sort((a, b) => khoaDoc(a).localeCompare(khoaDoc(b)));
    let truoc = null; const dungDs = [];
    ds.forEach((x, i) => { const tt = x['Trạng thái'] || ''; x._ngay = String(x['Ngày']).slice(0, 10); x._bt = []; x._truoc = truoc; x._dung = null; x._loai = '';
      if (tt === 'Đầu kỳ') { x._loai = 'Chỉ số đầu kỳ (căn cứ tính, không phải lượng dùng)'; truoc = x; }
      else if (tt === 'Hỏng') { x._loai = 'Đồng hồ hỏng · lượng nước chưa xác định'; if (x['Ước tính (m³)'] !== '' && x['Ước tính (m³)'] != null) { x._uoc = +x['Ước tính (m³)']; x._loai = 'Đồng hồ hỏng · ước tính ' + so(x._uoc) + ' m³ (tách riêng)'; } }
      else if (tt === 'Không bơm') { x._dung = 0; x._loai = 'Không bơm'; if (truoc && coSo(x) && +x['Chỉ số'] !== +truoc['Chỉ số']) x._bt.push('Ghi "không bơm" nhưng chỉ số khác lần trước'); if (coSo(x)) truoc = x; }
      else if (tt === 'Thay mới') { x._loai = 'Lắp lại / thay đồng hồ · bắt đầu từ ' + so(x['Chỉ số']); const cu = x['Chỉ số cuối đồng hồ cũ'];
        if (truoc && cu !== '' && cu != null) { x._dung = lam(Math.max(0, +cu - +truoc['Chỉ số'])); x._loai += ` · đồng hồ cũ dùng thêm ${so(x._dung)} m³`; }
        else x._bt.push('Thiếu chỉ số cuối đồng hồ cũ: phần nước từ lần đọc trước tới lúc thay chưa xác định'); truoc = x; }
      else if (coSo(x)) {
        if (!truoc) { x._loai = 'Chưa có chỉ số trước: chưa tính được lượng dùng'; x._bt.push('Chưa có chỉ số trước (đặt chỉ số đầu kỳ để tính)'); }
        else { const d = lam(+x['Chỉ số'] - +truoc['Chỉ số']); const nd = ngayGiua(truoc._ngay || String(truoc['Ngày']).slice(0, 10), x._ngay);
          if (d < 0) { x._dung = 0; x._bt.push(`Chỉ số giảm ${so(-d)} so với lần trước (${so(truoc['Chỉ số'])}): xem ảnh, có thể thay đồng hồ hoặc ghi nhầm`); }
          else x._dung = d;
          if (nd > 1) { x._gop = nd; x._loai = `Gộp ${nd} ngày (${G.ngayVN(G.congNgay(truoc._ngay || String(truoc['Ngày']).slice(0, 10), 1)).slice(0, 5)}–${G.ngayVN(x._ngay).slice(0, 5)}), chưa có số từng ngày`;
            const a = kyCua(G.congNgay(truoc._ngay || String(truoc['Ngày']).slice(0, 10), 1)); const b = kyCua(x._ngay);
            const qua = [a.tuan !== b.tuan && 'tuần', a.thang !== b.thang && 'tháng', a.ky !== b.ky && 'kỳ 20–19', a.nam !== b.nam && 'năm'].filter(Boolean);
            if (qua.length) x._bt.push(`Khoảng gộp đi qua ranh giới ${qua.join(', ')}: chưa phân bổ chính xác cho từng kỳ`); }
          const nen = dungDs.slice(-14).filter((y) => y > 0).sort((p, q) => p - q); const tv = nen.length >= 5 ? nen[Math.floor(nen.length / 2)] : 0; const moiNgay = x._dung / Math.max(1, nd);
          if ((nguong && moiNgay > nguong) || (!nguong && tv && moiNgay > tv * 3 && moiNgay - tv > 20)) x._bt.push(`Tăng đột biến: ${so(moiNgay)} m³/ngày${nguong ? ' (ngưỡng ' + so(nguong) + ')' : ' (gấp hơn 3 lần mức thường ' + so(tv) + ')'}`);
          if (x._dung > 0) dungDs.push(moiNgay); }
        truoc = x; }
      if (!['Đầu kỳ', 'Không bơm'].includes(tt) && !dsAnh(x['Ảnh']).length) x._bt.push('Thiếu ảnh minh chứng' + (x['Thiếu minh chứng'] ? ': ' + x['Thiếu minh chứng'] : ''));
      if (tt === 'Đầu kỳ' && !dsAnh(x['Ảnh']).length) x._bt.push('Chưa có ảnh minh chứng (số do người quản lý cung cấp)');
      const raw = String(x['Chỉ số'] == null ? '' : x['Chỉ số']); if (+cfg['Số chữ số thập phân'] === 0 && /\.\d/.test(raw)) x._bt.push('Có phần lẻ trong khi đồng hồ ghi số nguyên: kiểm tra dấu chấm hàng nghìn');
      x._daXM = ['Đã xác minh', 'Đã điều chỉnh'].includes(x['Xác minh']); x._xm = x['Xác minh'] || (x._bt.filter((b) => !/^Thiếu ảnh|^Chưa có ảnh/.test(b)).length ? 'Có bất thường' : 'Chưa xác minh'); });
    // chỉ số đứng yên nhiều ngày liền (không ghi "không bơm")
    for (let i = 3; i < ds.length; i++) { const w = ds.slice(i - 3, i + 1); if (w.every((y) => coSo(y) && !y['Trạng thái'] && +y['Chỉ số'] === +w[0]['Chỉ số'])) { const m = 'Chỉ số không đổi từ ' + G.ngayVN(w[0]._ngay).slice(0, 5) + ': đồng hồ có chạy không, có bơm không?'; if (!ds[i]._bt.includes(m)) ds[i]._bt.push(m); } }
    return ds; };
  // ngày chưa đọc trong khoảng (không coi là 0)
  const ngayThieu = (ds, tu, den) => { const co = new Set(ds.map((x) => x._ngay)); const out = []; for (let n = tu; n <= den && out.length < 400; n = G.congNgay(n, 1)) if (!co.has(n)) out.push(n); return out; };
  /* chuẩn hóa số nhập: đồng hồ số nguyên mà gõ 10.491 / 10,491 → hiểu là 10491 nếu gần lần trước hơn */
  G.nuocChuanSo = (ma, raw, truoc) => { const s = String(raw == null ? '' : raw).trim(); const cfg = cauHinh(ma);
    if (/^\d{1,3}([.,]\d{3})+$/.test(s) && +cfg['Số chữ số thập phân'] === 0) { const a = +s.replace(/[.,]/g, ''); const b = +s.replace(',', '.'); if (truoc == null || Math.abs(a - truoc) <= Math.abs(b - truoc)) return { v: a, doi: `hiểu "${s}" là ${a} (dấu chấm, phẩy là hàng nghìn)` }; return { v: b, doi: '' }; }
    return { v: +s.replace(',', '.'), doi: '' }; };

  /* ================= 4. Màn Nhật ký đồng hồ (#/nkdh/<mã>[/<ngày>]) ================= */
  const KY = [['homnay', 'Hôm nay'], ['tuan', 'Tuần này'], ['thang', 'Tháng này'], ['ky', 'Kỳ 20–19'], ['nam', 'Từ đầu năm'], ['tuy', 'Tùy chọn']];
  const khoang = (st) => { const h = hn(); const y = h.slice(0, 4); if (st.ky === 'homnay') return [h, h];
    if (st.ky === 'tuan') { const d = new Date(h + 'T00:00:00'); return [G.congNgay(h, -((d.getDay() + 6) % 7)), h]; }
    if (st.ky === 'ky') { const k = S.dm && S.dm.ky; if (k && k.tu) return [k.tu, k.den]; const tu = +h.slice(8) >= 20 ? h.slice(0, 8) + '20' : G.congNgay(h.slice(0, 8) + '01', -1).slice(0, 8) + '20'; return [tu, h]; }
    if (st.ky === 'nam') return [y + '-01-01', h]; if (st.ky === 'tuy') return [st.tu || h.slice(0, 8) + '01', st.den || h]; return [h.slice(0, 8) + '01', h]; };
  G.man.nkdh = { ten: 'Nhật ký đồng hồ nước', bt: '🔢', an: true, ph: 'donghonuoc', fn: async (ma0, moNgay) => {
    const ma = ma0 || (diem()[0] || {}).ma; const tbp = G.laAnhVu();
    const m = G.khung('🔢 Nhật ký đồng hồ · ' + tenDH(ma), 'Chỉ số, lượng dùng, ảnh từng lần đọc', '#/donghonuoc'); m.innerHTML = '<div class="the mo">Đang tải…</div>';
    const st = G.man.nkdh.st || (G.man.nkdh.st = { ky: 'thang' });
    if (G.DH) await G.DH.nap().catch(() => {}); const all = await G.nuocNap(true);
    const ds = G.nuocPhanTich(ma, all); const [tu, den] = khoang(st); const d = ds.filter((x) => x._ngay >= tu && x._ngay <= den);
    const dung = G.dungNuoc(all.filter((x) => x['Mã đồng hồ'] === ma && String(x['Ngày']).slice(0, 10) >= tu && String(x['Ngày']).slice(0, 10) <= den));
    const tong = lam(Object.values(dung).reduce((a, b) => a + b, 0)); const uoc = lam(d.reduce((a, x) => a + (x._uoc || 0), 0)); const thieu = ngayThieu(d, tu, den > hn() ? hn() : den).filter((n) => !G.dhHong || !G.dhHong(ma, n, all));
    const hong = d.filter((x) => x['Trạng thái'] === 'Hỏng'); const nHong = (() => { if (!G.dhHong) return hong.length; let k = 0; for (let n = tu, c = 0; n <= (den > hn() ? hn() : den) && c < 400; n = G.congNgay(n, 1), c++) if (G.dhHong(ma, n, all)) k++; return Math.max(k, hong.length); })(); const gop = d.filter((x) => x._gop); const cfg = cauHinh(ma);
    m.innerHTML = `<div class="chon" style="margin-bottom:8px">${diem().map((x) => `<a href="#/nkdh/${x.ma}" class="${x.ma === ma ? 'dang' : ''}" style="text-decoration:none">${esc(x.ten)}</a>`).join('')}</div>
      <div class="hang" style="gap:6px;flex-wrap:wrap;margin-bottom:8px"><div class="chon">${KY.map(([k, t]) => `<button data-ky="${k}" class="${st.ky === k ? 'dang' : ''}">${t}</button>`).join('')}</div>
        ${st.ky === 'tuy' ? `<input type="date" id="tu" value="${tu}" style="max-width:150px"> → <input type="date" id="den" value="${den}" style="max-width:150px">` : ''}</div>
      <p class="mo" style="margin:0 0 8px">${esc(G.ngayVN(tu))} → ${esc(G.ngayVN(den))} · đơn vị ${esc(cfg['Đơn vị'])}, ${+cfg['Số chữ số thập phân'] ? cfg['Số chữ số thập phân'] + ' số lẻ' : 'số nguyên'} (${esc(cfg['Trạng thái'])})${cfg['Nằm trong tổng của'] ? ' · đã nằm trong tổng ' + esc(tenDH(cfg['Nằm trong tổng của'])) + ', không cộng hai đồng hồ' : ''}</p>
      <div class="bc-so"><div class="the so-the"><div><small>Lượng nước đo được</small><b>${so(tong)} m³</b></div></div><div class="the so-the"><div><small>Số lần đọc</small><b>${d.filter((x) => coSo(x) && x['Trạng thái'] !== 'Đầu kỳ').length}</b></div></div>
        <div class="the so-the"><div><small>Ngày chưa đọc</small><b>${thieu.length}</b></div></div><div class="the so-the"><div><small>Ngày đồng hồ hỏng</small><b>${nHong}</b></div></div>
        ${uoc ? `<div class="the so-the"><div><small>Ước tính lúc hỏng (tách riêng)</small><b>${so(uoc)} m³</b></div></div>` : ''}<div class="the so-the"><div><small>Lần đọc có cảnh báo</small><b>${d.filter((x) => x._bt.length).length}</b></div></div></div>
      ${gop.length || thieu.length || hong.length ? `<div class="the the-do" style="padding:8px 10px">${thieu.length ? `<div>⚠ Chưa đọc ${thieu.length} ngày: ${esc(thieu.slice(0, 8).map((n) => G.ngayVN(n).slice(0, 5)).join(', '))}${thieu.length > 8 ? '…' : ''}. Không tính là 0.</div>` : ''}${gop.length ? `<div>⚠ ${gop.length} lần đọc gộp nhiều ngày: lượng nước ghi vào ngày đọc, chưa có số từng ngày.</div>` : ''}${hong.length ? `<div>⚠ ${nHong} ngày đồng hồ hỏng: lượng nước chưa xác định${uoc ? ' (có ước tính tách riêng)' : ''}.</div>` : ''}</div>` : ''}
      ${tbp ? '<div class="nhom-nut" style="margin:8px 0"><button class="nut" id="dauKy">📌 Đặt chỉ số đầu kỳ</button><button class="nut" id="boSung">➕ Bổ sung chỉ số ngày cũ</button><button class="nut" id="cfg">⚙️ Cấu hình đồng hồ</button></div>' : ''}
      <div class="hang" style="margin:6px 0"><b class="gian">${d.length} dòng</b><button class="nut chinh" id="xl">⬇ Xuất Excel</button></div>
      <div class="ds">${d.slice().reverse().map((x) => { const i = ds.indexOf(x); return `<button type="button" class="muc nk-dh" data-i="${i}" style="text-align:left;width:100%"><span class="gian">
        <b>${esc(G.ngayVN(x._ngay))}${x['Giờ đọc'] ? ' ' + esc(x['Giờ đọc']) : ''} · ${esc(x['Trạng thái'] === 'Hỏng' ? 'hỏng' : so(x['Chỉ số'], +cfg['Số chữ số thập phân'] || 0))}</b>${x['Trạng thái'] === 'Đầu kỳ' ? ' <span class="chip">Đầu kỳ</span>' : x._daXM ? ' <span class="chip xanh">Đã xác minh</span>' : ''}${x['Nhập bổ sung'] ? ' <span class="chip">Bổ sung</span>' : ''}
        <span class="mo" style="display:block">${x._dung != null ? `dùng <b>${so(x._dung)} m³</b>` : esc(x._loai || '')}${x._dung != null && x._loai ? ' · ' + esc(x._loai) : ''}${x._truoc ? ' · trước ' + so(x._truoc['Chỉ số'], 0) : ''} · ${esc(x['Người đọc'] || '')}${dsAnh(x['Ảnh']).length ? ' · 📷' : ''}</span>
        ${x._bt.length ? `<span class="mo" style="display:block;color:var(--do)">⚠ ${esc(x._bt.join(' · '))}</span>` : ''}</span>›</button>`; }).join('') || G.trong('Chưa có dữ liệu trong khoảng này.')}</div>`;
    m.querySelectorAll('[data-ky]').forEach((b) => { b.onclick = () => { st.ky = b.dataset.ky; G.taiLai(); }; });
    ['tu', 'den'].forEach((id) => { const el = m.querySelector('#' + id); if (el) el.onchange = () => { st.tu = m.querySelector('#tu').value; st.den = m.querySelector('#den').value; G.taiLai(); }; });
    m.querySelectorAll('.nk-dh').forEach((b) => { b.onclick = () => chiTiet(ma, ds[+b.dataset.i]); });
    m.querySelector('#xl').onclick = () => chay(() => G.xlsx(`GreenLog_DongHoNuoc_${ma}_${tu}_${den}`, [{ ten: 'NhatKy', hang: [['Ngày đọc', 'Giờ đọc', 'Mã đồng hồ', 'Đồng hồ', 'Loại', 'Chỉ số trước', 'Chỉ số', 'Lượng dùng (m³)', 'Ghi chú tính', 'Ước tính lúc hỏng (m³)', 'Cảnh báo', 'Người đọc', 'Thời gian nhập', 'Nguồn dữ liệu', 'Ảnh', 'Xác minh', 'Ghi chú']]
      .concat(d.map((x) => [x._ngay, x['Giờ đọc'] || '', ma, tenDH(ma), x['Trạng thái'] || 'Đọc thường', x._truoc ? +x._truoc['Chỉ số'] : '', coSo(x) ? +x['Chỉ số'] : '', x._dung != null ? x._dung : '', x._loai || '', x._uoc != null ? x._uoc : '', x._bt.join('; '),
        x['Người đọc'] || '', x['Giờ ghi'] || '', x['Nguồn dữ liệu'] || '', dsAnh(x['Ảnh']).length ? 'Có' : 'Không', x['Xác minh'] || '', x['Ghi chú'] || '']))
      .concat([[], ['Tổng đo được (m³)', '', '', '', '', '', '', tong], ['Ước tính lúc hỏng, tách riêng (m³)', '', '', '', '', '', '', uoc], ['Ngày chưa đọc', thieu.join(', ')]]) }]));
    const nut = (id, f) => { const b = m.querySelector('#' + id); if (b) b.onclick = f; };
    nut('dauKy', () => formGhi(ma, 'dauky')); nut('boSung', () => formGhi(ma, 'bosung')); nut('cfg', () => formCfg(ma));
    if (moNgay) { const x = ds.find((y) => y._ngay === decodeURIComponent(moNgay)); if (x) chiTiet(ma, x); }
  } };
  const lai = async (t) => { await G.nuocNap(true); bao(t); G.taiLai(); };
  /* đặt đầu kỳ / bổ sung ngày cũ (Trưởng bộ phận): phân biệt ngày đọc với ngày nhập; không tự tạo ảnh */
  function formGhi(ma, loai) { const dk = loai === 'dauky';
    G.hop(dk ? '📌 Chỉ số đầu kỳ · ' + tenDH(ma) : '➕ Bổ sung chỉ số ngày cũ · ' + tenDH(ma), `<p class="mo" style="margin-top:0">${dk ? 'Chỉ số đầu kỳ là căn cứ tính lượng nước của lần đọc sau, không phải lượng nước tiêu thụ.' : 'Dòng bổ sung được xếp theo ngày đọc thật; lượng dùng các ngày liên quan tự tính lại.'} Ngày đọc đồng hồ khác ngày nhập vào GreenLog (tự ghi).</p><div id="f"></div><button class="nut chinh rong" id="l">Lưu</button>`, (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'ng', nhan: 'Ngày đọc đồng hồ', loai: 'ngay', bb: true, gt: G.congNgay(hn(), -1) }, { k: 'g', nhan: 'Giờ đọc (nếu biết)', loai: 'gio' }, { k: 'cs', nhan: 'Chỉ số (' + cauHinh(ma)['Đơn vị'] + ')', loai: 'chu', bb: true },
        { k: 'ng2', nhan: 'Người đọc / người cung cấp số', loai: 'chu', bb: true, gt: S.u.ten }, { k: 'ngu', nhan: 'Nguồn dữ liệu', loai: 'chu', bb: true, gt: dk ? 'Chỉ số cuối kỳ trước do người quản lý cung cấp' : '' },
        { k: 'anh', nhan: 'Ảnh minh chứng (nếu có)', loai: 'anh', tuyChon: true, toiDa: 2 }, { k: 'gc', nhan: 'Ghi chú', loai: 'mota' }]);
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); if (v.ng > hn()) throw new Error('Ngày đọc không được sau hôm nay');
        const all = await G.nuocNap(true); const trung = all.find((x) => x['Mã đồng hồ'] === ma && String(x['Ngày']).slice(0, 10) === v.ng);
        if (trung && !(await G.xacNhan(`Ngày ${G.ngayVN(v.ng)} đã có dòng ${trung['Trạng thái'] || 'chỉ số ' + trung['Chỉ số']}. Ghi thay dòng đó (dòng cũ vẫn lưu trong lịch sử)?`, 'Ghi thay'))) return;
        const truoc = all.filter((x) => x['Mã đồng hồ'] === ma && coSo(x) && String(x['Ngày']).slice(0, 10) < v.ng).sort((a, b) => khoaDoc(a).localeCompare(khoaDoc(b))).pop();
        const c = G.nuocChuanSo(ma, v.cs, truoc ? +truoc['Chỉ số'] : null); if (!isFinite(c.v)) throw new Error('Chỉ số phải là số');
        if (c.doi && !(await G.xacNhan('Chỉ số: ' + c.doi + '. Đúng không?', 'Đúng'))) return;
        await API.goi('ghiNhieu', { bang: 'DongHoNuoc', thay: ['Ngày', 'Mã đồng hồ'], dong: [{ 'Ngày': v.ng, 'Mã đồng hồ': ma, 'Chỉ số': c.v, 'Trạng thái': dk ? 'Đầu kỳ' : '', 'Giờ đọc': v.g || '', 'Người đọc': v.ng2, 'Người cung cấp': v.ng2,
          'Người cập nhật': S.u.ten, 'Nguồn dữ liệu': v.ngu, 'Ảnh': v.anh, 'Thiếu minh chứng': v.anh.length ? '' : 'Chưa có ảnh minh chứng', 'Nhập bổ sung': dk ? '' : 'Có', 'Ghi chú': v.gc || '' }] });
        dong(); await lai(dk ? 'Đã đặt chỉ số đầu kỳ · lượng dùng lần đọc sau tự tính lại' : 'Đã bổ sung · các ngày liên quan tự tính lại'); }, e.target); }); }
  function formCfg(ma) { const c = cauHinh(ma);
    G.hop('⚙️ Cấu hình · ' + tenDH(ma), '<p class="mo" style="margin-top:0">Mỗi lần lưu là một bản mới, bản cũ giữ trong lịch sử.</p><div id="f"></div><button class="nut chinh rong" id="l">Lưu</button>', (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'dv', nhan: 'Đơn vị', loai: 'chips', ds: ['m³', 'lít'], bb: true, gt: c['Đơn vị'] }, { k: 'dp', nhan: 'Số chữ số sau dấu phẩy trên mặt đồng hồ', loai: 'chips', ds: ['0', '1', '2', '3'], bb: true, gt: String(c['Số chữ số thập phân']) },
        { k: 'ng', nhan: 'Ngưỡng tăng đột biến (m³/ngày, để trống = tự so mức thường)', loai: 'so', gt: c['Ngưỡng tăng đột biến (m³/ngày)'] }, { k: 'cap', nhan: 'Lượng nước đồng hồ này đã nằm trong tổng của đồng hồ nào (để không cộng trùng)', loai: 'chips', ds: ['Không'].concat(diem().filter((x) => x.ma !== ma).map((x) => x.ma + ' · ' + x.ten)), gt: c['Nằm trong tổng của'] ? diem().filter((x) => x.ma === c['Nằm trong tổng của']).map((x) => x.ma + ' · ' + x.ten)[0] : 'Không' },
        { k: 'tt', nhan: 'Trạng thái', loai: 'chips', ds: ['Đã xác minh', 'Chưa xác minh'], bb: true, gt: /Đã/.test(c['Trạng thái']) ? 'Đã xác minh' : 'Chưa xác minh' }, { k: 'cc', nhan: 'Căn cứ', loai: 'mota', bb: true, gt: c['Căn cứ'] || '' }]);
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay();
        await API.goi('ghi', { bang: 'ThietBiDongHo', dong: { 'Mã': G.ma('CH'), 'Ngày': '', 'Mã thiết bị': ma, 'Thiết bị': tenDH(ma), 'Loại': 'Cấu hình đồng hồ nước', 'Đơn vị': v.dv, 'Số chữ số thập phân': v.dp, 'Ngưỡng tăng đột biến (m³/ngày)': v.ng || '',
          'Nằm trong tổng của': v.cap === 'Không' ? '' : String(v.cap).split(' · ')[0], 'Trạng thái': v.tt, 'Căn cứ': v.cc, 'Người ghi': '', 'Giờ ghi': '' } }); if (G.DH) await G.DH.nap(true); dong(); bao('Đã lưu cấu hình'); G.taiLai(); }, e.target); }); }
  const urlAnh = (a, w) => { const s = String(a || '').trim(); if (/^(data:|blob:)/.test(s)) return s; const u = API.anhCanvas ? API.anhCanvas(s) : API.anhUrl(s); return u.replace(/=w\d+$/, '=w' + w).replace(/sz=w\d+/, 'sz=w' + w); };
  /* chi tiết một lần đọc */
  function chiTiet(ma, x) { const tbp = G.laAnhVu(); const cfg = cauHinh(ma);
    const dong = (k, v) => (v === '' || v == null ? '' : `<tr><td class="mo">${esc(k)}</td><td>${v}</td></tr>`);
    const anh = [['Ảnh mặt đồng hồ', x['Ảnh']], ['Ảnh bổ sung', x['Ảnh bổ sung']]].flatMap(([n, v]) => dsAnh(v).map((a) => `<div class="kb-anh-o"><small>${esc(n)}</small> <img src="${esc(urlAnh(a, 480))}" data-full="${esc(a)}" alt="${esc(n)}" onerror="this.outerHTML='<div class=&quot;mo&quot;>⚠ Không tải được ảnh</div>'"></div>`)).join('');
    G.hop(`🔢 ${tenDH(ma)} · ${G.ngayVN(x._ngay)}`, `${x._bt.length ? `<div class="the the-do" style="padding:8px 10px;margin:0 0 8px">${x._bt.map((b) => '<div>⚠ ' + esc(b) + '</div>').join('')}<div class="mo">Cảnh báo chưa phải kết luận ghi sai: xem ảnh rồi xác minh.</div></div>` : ''}
      ${anh ? `<div class="kb-anh">${anh}</div><p class="mo">Chạm ảnh để phóng to, đối chiếu chữ số và đơn vị.</p>` : '<p class="mo">Không có ảnh minh chứng.</p>'}
      <table class="bang kb-ct">${dong('Ngày đọc', esc(G.ngayVN(x._ngay)) + (x['Giờ đọc'] ? ' ' + esc(x['Giờ đọc']) : ''))}${dong('Loại', esc(x['Trạng thái'] || 'Đọc thường'))}
        ${dong('Chỉ số trước', x._truoc ? `${so(x._truoc['Chỉ số'], 0)} <span class="mo">(${esc(G.ngayVN(String(x._truoc['Ngày']).slice(0, 10)))}${x._truoc['Trạng thái'] === 'Đầu kỳ' ? ', đầu kỳ' : ''})</span>` : '—')}
        ${dong('Chỉ số hiện tại', x['Trạng thái'] === 'Hỏng' ? 'không đọc được' : so(x['Chỉ số'], +cfg['Số chữ số thập phân'] || 0) + ' ' + esc(cfg['Đơn vị']))}${dong('Chỉ số cuối đồng hồ cũ', x['Chỉ số cuối đồng hồ cũ'] ? so(x['Chỉ số cuối đồng hồ cũ'], 0) : '')}
        ${dong('Lượng nước sử dụng', x._dung != null ? `<b>${so(x._dung)} m³</b>` : '')}${dong('Cách tính', esc(x._loai))}${dong('Ước tính lúc hỏng (tách riêng)', x._uoc != null ? so(x._uoc) + ' m³ · ' + esc(x['Căn cứ ước tính'] || '') : '')}
        ${dong('Người ghi nhận', esc(x['Người đọc'] || ''))}${dong('Người cung cấp', esc(x['Người cung cấp'] || ''))}${dong('Người cập nhật', esc(x['Người cập nhật'] || ''))}${dong('Thời gian nhập liệu', esc(x['Giờ ghi'] || ''))}
        ${dong('Nguồn dữ liệu', esc(x['Nguồn dữ liệu'] || ''))}${dong('Lý do thay / hỏng', esc(x['Lý do thay'] || ''))}${dong('Mã đồng hồ cũ → mới', esc([x['Mã thiết bị cũ'], x['Mã thiết bị mới']].filter(Boolean).join(' → ')))}
        ${dong('Trạng thái xác minh', esc(x['Xác minh'] || 'Chưa xác minh') + (x['Người xác minh'] ? ' · ' + esc(x['Người xác minh']) : ''))}${dong('Điều chỉnh', esc(x['Lý do điều chỉnh'] ? x['Lý do điều chỉnh'] + ' · số gốc ' + (x['Chỉ số gốc'] || '') : ''))}${dong('Ghi chú', esc(x['Ghi chú'] || ''))}</table>
      <div class="nhom-nut" style="margin-top:10px;flex-wrap:wrap">${tbp && x['Trạng thái'] !== 'Đầu kỳ' && coSo(x) ? '<button class="nut chinh" data-k="xm">✔ Xác minh</button>' : ''}${tbp && x['Trạng thái'] !== 'Hỏng' ? '<button class="nut" data-k="dc">✏️ Điều chỉnh chỉ số</button>' : ''}
        ${tbp && x['Trạng thái'] === 'Hỏng' ? '<button class="nut" data-k="ut">≈ Ghi ước tính có căn cứ</button>' : ''}${tbp ? '<button class="nut" data-k="ls">🕘 Lịch sử chỉnh sửa</button>' : ''}</div>`, (o, dongHop) => {
      o.querySelectorAll('.kb-anh img').forEach((im) => { im.onclick = () => (G.phongAnhDH ? G.phongAnhDH(im.dataset.full) : null); });
      const khoa = { 'Ngày': x['Ngày'], 'Mã đồng hồ': ma }; const sua = (doi, ly) => API.goi('sua', { bang: 'DongHoNuoc', khoa, doi, lyDo: ly });
      const nut = (k, f) => { const b = o.querySelector(`[data-k="${k}"]`); if (b) b.onclick = f; };
      nut('xm', () => chay(async () => { await sua({ 'Xác minh': 'Đã xác minh', 'Người xác minh': S.u.ten, 'Lúc xác minh': API.bayGio() }); dongHop(); await lai('Đã xác minh'); }));
      nut('dc', () => G.hop('✏️ Điều chỉnh chỉ số', '<p class="mo" style="margin-top:0">Giá trị cũ, mới, lý do, người sửa, thời gian đều được lưu.</p><div id="f"></div><button class="nut chinh rong" id="l">Lưu</button>', (h, d) => {
        const lay = G.form(h.querySelector('#f'), [{ k: 'cs', nhan: 'Chỉ số đúng', loai: 'chu', bb: true, gt: x['Chỉ số'] }, { k: 'ly', nhan: 'Lý do', loai: 'chu', bb: true }]);
        h.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); const c = G.nuocChuanSo(ma, v.cs, x._truoc ? +x._truoc['Chỉ số'] : null); if (!isFinite(c.v)) throw new Error('Chỉ số phải là số');
          await sua(Object.assign({ 'Chỉ số': c.v, 'Xác minh': 'Đã điều chỉnh', 'Lý do điều chỉnh': v.ly, 'Người điều chỉnh': S.u.ten, 'Lúc điều chỉnh': API.bayGio() }, x['Chỉ số gốc'] ? {} : { 'Chỉ số gốc': String(x['Chỉ số']) }), v.ly); d(); dongHop(); await lai('Đã điều chỉnh · các ngày liên quan tự tính lại'); }, e.target); }));
      nut('ut', () => G.hop('≈ Ước tính lúc đồng hồ hỏng', '<p class="mo" style="margin-top:0">Ước tính được tách riêng, không cộng vào lượng nước đo được.</p><div id="f"></div><button class="nut chinh rong" id="l">Lưu</button>', (h, d) => {
        const lay = G.form(h.querySelector('#f'), [{ k: 'm3', nhan: 'Ước tính (m³)', loai: 'so', bb: true }, { k: 'cc', nhan: 'Căn cứ ước tính (vd trung bình 7 ngày trước, giờ bơm × lưu lượng)', loai: 'chu', bb: true }]);
        h.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await sua({ 'Ước tính (m³)': v.m3, 'Căn cứ ước tính': v.cc }, 'Ước tính lúc hỏng: ' + v.cc); d(); dongHop(); await lai('Đã ghi ước tính (tách riêng)'); }, e.target); }));
      nut('ls', () => { dongHop(); location.hash = '#/lichsu/DongHoNuoc/' + encodeURIComponent(x['Ngày']); });
    }, true); }

  /* ================= 5. Màn Đồng hồ nước: nạp chỉ số trước khi vẽ, thêm nút Nhật ký, form thay đồng hồ đầy đủ ================= */
  const dh = G.man.donghonuoc;
  if (dh && dh.fn) { const goc0 = dh.fn;
    dh.fn = async (...a) => { await Promise.all([G.nuocNap(true), G.DH ? G.DH.nap().catch(() => {}) : null]); const r = await goc0(...a); const m = document.getElementById('noiDung'); const tbp = G.laAnhVu();
      try { const all = G._nuoc.rows || [];
        m.querySelectorAll('.the').forEach((the) => { const b = the.querySelector('[data-d],[data-moi],[data-hong]'); const h3 = the.querySelector('h3'); const d0 = diem().find((x) => (b && [b.dataset.d, b.dataset.moi, b.dataset.hong].includes(x.ma)) || (h3 && h3.textContent === x.ten)); if (!d0 || the.querySelector('.nut-nkdh')) return;
          const pt = G.nuocPhanTich(d0.ma, all); const homQua = pt.filter((x) => x._ngay >= G.congNgay(hn(), -2) && x._bt.filter((y) => !/^Thiếu ảnh|^Chưa có ảnh/.test(y)).length);
          the.insertAdjacentHTML('beforeend', `${homQua.length ? `<div class="mo" style="color:var(--do);margin-top:6px">⚠ ${esc(homQua.slice(-1)[0]._bt.filter((y) => !/^Thiếu ảnh|^Chưa có ảnh/.test(y))[0])}</div>` : ''}<a class="nut nho nut-nkdh" href="#/nkdh/${d0.ma}" style="margin-top:6px">📒 Nhật ký đồng hồ</a>`);
          // dòng có đầu kỳ: hiện rõ trong bảng 7 ngày
          const dk = all.find((x) => x['Mã đồng hồ'] === d0.ma && x['Trạng thái'] === 'Đầu kỳ' && String(x['Ngày']).slice(0, 10) >= G.congNgay(hn(), -40)); const tb = the.querySelector('table');
          if (dk && tb && !tb.querySelector('.dong-dk')) { const nv = G.ngayVN(String(dk['Ngày']).slice(0, 10)); const co = [...tb.querySelectorAll('tr')].find((tr) => tr.cells[0] && tr.cells[0].textContent.trim() === nv);
            if (co && co.cells[2]) { co.classList.add('dong-dk'); co.cells[2].innerHTML = '<span class="mo">đầu kỳ (căn cứ)</span>'; } else tb.insertAdjacentHTML('beforeend', `<tr class="dong-dk"><td>${nv}</td><td>${so(dk['Chỉ số'], 0)}</td><td class="mo">đầu kỳ (căn cứ)</td></tr>`); } });
        if (tbp && !m.querySelector('.nut-dhql')) m.insertAdjacentHTML('beforeend', '<p class="mo nut-dhql">Đặt chỉ số đầu kỳ, bổ sung ngày cũ, xác minh: mở 📒 Nhật ký đồng hồ.</p>');
      } catch (e) { console.warn(e); } return r; }; }
  /* thay đồng hồ: ghi số cuối đồng hồ cũ, số bắt đầu đồng hồ mới, giờ thay, ảnh 2 đồng hồ, lý do, mã đồng hồ (bắt sự kiện trước form cũ) */
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-moi]'); if (!b || !location.hash.startsWith('#/donghonuoc')) return; e.stopImmediatePropagation(); e.preventDefault(); const ma = b.dataset.moi;
    G.hop('🔧 Lắp lại / thay đồng hồ · ' + tenDH(ma), '<p class="mo" style="margin-top:0">Không tính chênh lệch giữa 2 đồng hồ khác nhau. Lượng nước của đồng hồ cũ tính tới số cuối; đồng hồ mới tính từ số bắt đầu.</p><div id="f"></div><button class="nut chinh rong" id="l">Lưu</button>', (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'cu', nhan: 'Chỉ số cuối của đồng hồ cũ (bỏ trống nếu không đọc được)', loai: 'chu' }, { k: 'moi', nhan: 'Chỉ số bắt đầu đồng hồ mới (m³)', loai: 'chu', bb: true },
        { k: 'g', nhan: 'Giờ thay', loai: 'gio', bb: true, gt: gioNay() }, { k: 'ly', nhan: 'Lý do', loai: 'chips', ds: ['Đồng hồ hỏng', 'Lắp lại sau sửa', 'Thay đồng hồ mới', 'Khác'], bb: true },
        { k: 'mc', nhan: 'Mã / số seri đồng hồ cũ', loai: 'chu' }, { k: 'mm', nhan: 'Mã / số seri đồng hồ mới', loai: 'chu' }, { k: 'Ảnh', nhan: 'Ảnh 2 đồng hồ (cũ và mới)', loai: 'anh', bb: true, toiDa: 4 }]);
      o.querySelector('#l').onclick = (ev) => chay(async () => { const v = lay(); const moi = +String(v.moi).replace(',', '.'); if (!isFinite(moi)) throw new Error('Chỉ số bắt đầu phải là số');
        const cu = v.cu === '' ? '' : +String(v.cu).replace(',', '.'); if (cu !== '' && !isFinite(cu)) throw new Error('Chỉ số cuối đồng hồ cũ phải là số');
        await API.goi('ghiNhieu', { bang: 'DongHoNuoc', thay: ['Ngày', 'Mã đồng hồ'], dong: [{ 'Ngày': hn(), 'Mã đồng hồ': ma, 'Người đọc': '', 'Trạng thái': 'Thay mới', 'Chỉ số': moi, 'Chỉ số cuối đồng hồ cũ': cu, 'Giờ đọc': v.g, 'Lý do thay': v.ly, 'Mã thiết bị cũ': v.mc || '', 'Mã thiết bị mới': v.mm || '', 'Ảnh': v['Ảnh'] }] });
        dong(); await lai('Đã ghi thay đồng hồ'); }, ev.target); }); }, true);
  /* ghi chỉ số hằng ngày: tự lưu giờ đọc (không thêm bước), cảnh báo dấu hàng nghìn */
  API.goi = function (ham, body, ...r) {
    // báo cáo nào đọc DongHoNuoc cũng chờ có chỉ số trước khoảng (một nguồn, cùng cách tính)
    if (ham === 'docNhieu' && body && Array.isArray(body.ds) && body.ds.some((x) => x && x.bang === 'DongHoNuoc')) return Promise.all([API_goi(ham, body, ...r), G.nuocNap().catch(() => null)]).then(([kq]) => kq); try { if (ham === 'ghiNhieu' && body && body.bang === 'DongHoNuoc' && Array.isArray(body.dong)) body.dong = body.dong.map((d) => Object.assign({ 'Giờ đọc': d['Ngày'] === hn() ? gioNay() : '' }, d)); } catch (e) { /* bỏ qua */ }
    const p = API_goi(ham, body, ...r); if (body && body.bang === 'DongHoNuoc' && /^(ghi|ghiNhieu|sua|xoa)$/.test(ham)) Promise.resolve(p).then(() => G.nuocNap(true)).catch(() => {}); return p; };
  G.nuocNap().catch(() => {}); window.addEventListener('hashchange', () => { G.nuocNap().catch(() => {}); });
  // Báo cáo theo từng việc · Đồng hồ nước: bấm dòng → nhật ký đồng hồ
  const vaBC = () => { const b = (G.BC_VIEC || []).find((y) => y.k === 'donghonuoc'); if (!b || b._nc12) return; b._nc12 = true; b.mo = (r) => { location.hash = '#/nkdh/' + (r['Mã đồng hồ'] || '') + '/' + encodeURIComponent(String(r['Ngày']).slice(0, 10)); }; };
  vaBC(); setTimeout(vaBC, 0);
})();
