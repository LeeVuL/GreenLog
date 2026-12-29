/* GreenLog 0.4.11 · Giai đoạn 1 + 2 (30/11) */

/* ============ 197 · Tuần tra: mỗi lỗi 3 chạm (ảnh → lỗi hoặc nói → mức độ), tự ghi giờ + GPS, vị trí nhớ lần trước ============ */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay } = G; const LS = API.LS;
  const bao = (t, l) => G.bao(t, l);
  const MUC = ['Khẩn cấp', 'Cao', 'Trung bình', 'Thấp'];
  const hayDung = () => { const dem = LS.get('tt_loi_dem', {}); return (S.dm.loi || []).slice().sort((a, b) => (dem[b.ten] || 0) - (dem[a.ten] || 0)).slice(0, 8); };
  let gps = '';
  const layGPS = () => { try { navigator.geolocation && navigator.geolocation.getCurrentPosition((p) => { gps = p.coords.latitude.toFixed(6) + ',' + p.coords.longitude.toFixed(6); }, () => {}, { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }); } catch (e) { /* bỏ qua */ } };
  G.ghiLoiNhanh = (dang, doi, sau) => {
    layGPS(); const st = { loi: null, vt: LS.get('tt_vt', null) };
    G.hop('📷 Ghi lỗi tuần tra', `<div id="anh"></div>
      <div class="o"><span class="nhan-o">📍 Vị trí</span><div class="hang"><b class="gian" id="vtT"></b><button class="nut nho" id="vtD">Đổi</button></div></div>
      <div class="o"><span class="nhan-o">Lỗi gì?</span><div class="chon boc" id="loi"></div><div class="nhom-nut" style="margin-top:6px"><button class="nut nho" id="tim">🔍 Lỗi khác…</button><button class="nut nho" id="noi">🎤 Nói</button></div></div>
      <div class="o"><span class="nhan-o">Mức độ (bấm là lưu)</span><div class="chon boc" id="muc">${MUC.map((m) => `<button type="button" data-m="${m}" style="min-height:48px">${m}</button>`).join('')}</div></div>`, (o, dong) => {
      const anh = G.oAnh(o.querySelector('#anh'), { batBuoc: true, toiDa: 3 });
      setTimeout(() => { const i = o.querySelector('#anh [data-i=chup]'); if (i) i.click(); }, 0);
      const veVT = () => { o.querySelector('#vtT').textContent = st.vt ? (st.vt.ten + (st.vt.kv ? ' · ' + st.vt.kv : '')) : 'Chưa chọn'; };
      const veLoi = () => { const ds = hayDung(); if (st.loi && !ds.some((l) => l.ten === st.loi.ten)) ds.unshift(st.loi);
        o.querySelector('#loi').innerHTML = ds.map((l, i) => `<button type="button" data-l="${i}" class="${st.loi && st.loi.ten === l.ten ? 'dang' : ''}">${esc(l.ten)}</button>`).join('');
        o.querySelectorAll('#loi [data-l]').forEach((b) => { b.onclick = () => { st.loi = ds[+b.dataset.l]; veLoi(); goiYMuc(); }; }); };
      const goiYMuc = () => o.querySelectorAll('#muc [data-m]').forEach((b) => { b.classList.toggle('goi-y', !!st.loi && b.dataset.m === st.loi.muc); b.style.outline = st.loi && b.dataset.m === st.loi.muc ? '2px solid var(--xanh,#1d6b3a)' : ''; });
      veVT(); veLoi();
      o.querySelector('#vtD').onclick = async () => { const v = await G.chonViTri(); if (v) { st.vt = v; LS.set('tt_vt', { ma: v.ma || '', ten: v.ten, kv: v.kv || '' }); veVT(); } };
      o.querySelector('#tim').onclick = async () => { const l = await G.chonLoi(); if (l) { st.loi = { ten: l.ten, muc: l.muc, nhom: l.nhom }; veLoi(); goiYMuc(); } };
      o.querySelector('#noi').onclick = async () => { const t = await G.mamNghe(); if (!t) return bao('Không nghe rõ, nói lại nhé', true);
        const k = (S.dm.loi || []).find((l) => t.toLowerCase().includes(l.ten.toLowerCase())); st.loi = k ? { ten: k.ten, muc: k.muc, nhom: k.nhom } : { ten: t.charAt(0).toUpperCase() + t.slice(1), muc: 'Trung bình', nhom: 'Khác', noi: true }; veLoi(); goiYMuc(); };
      o.querySelectorAll('#muc [data-m]').forEach((b) => { b.onclick = (e) => chay(async () => {
        const a = anh.kiemTra(); if (!st.loi) throw new Error('Chọn lỗi (hoặc bấm 🎤 Nói)'); if (!st.vt) { const v = await G.chonViTri(); if (!v) throw new Error('Chọn vị trí'); st.vt = v; LS.set('tt_vt', { ma: v.ma || '', ten: v.ten, kv: v.kv || '' }); }
        const r = await API.goi('phieu.tao', { loai: st.loi.ten, nhom: st.loi.nhom || '', muc: b.dataset.m, vt: st.vt.ma || '', vtKhac: st.vt.ma ? '' : st.vt.ten, giao: doi, nguon: 'Tuần tra', moTa: [st.loi.noi ? 'Ghi bằng giọng nói' : '', gps ? 'GPS ' + gps : ''].filter(Boolean).join(' · '), anh: a, maTT: dang['Mã tuần tra'] });
        const dem = LS.get('tt_loi_dem', {}); dem[st.loi.ten] = (dem[st.loi.ten] || 0) + 1; LS.set('tt_loi_dem', dem);
        dong(); bao('Đã ghi lỗi → phiếu ' + r.ma + ' giao ' + doi); if (sau) sau(); }, e.target); });
    });
  };
  const goc = G.man.tuantra.fn;
  G.man.tuantra.fn = async (...a) => { await goc(...a); const b = document.querySelector('#noiDung #loi'); if (!b) return;
    const d = await G.doc('TuanTra', null, 100).catch(() => []); const dang = d.find((x) => !x['Kết thúc'] && x['Người tuần tra'] === S.u.ten); if (!dang) return;
    const doi = (S.dm.nguoi.find((n) => n.ten === dang['Tổ trưởng đi cùng']) || {}).doi || dang['Tổ trưởng đi cùng'];
    b.innerHTML = '📷 Ghi lỗi <small style="display:block;font-weight:400;font-size:12px">ảnh → lỗi → mức độ</small>';
    b.onclick = () => G.ghiLoiNhanh(dang, doi, () => G.taiLai());
    b.insertAdjacentHTML('afterend', '<button class="nut nho" id="loiDu" style="margin:-4px 0 10px">Ghi bằng phiếu đầy đủ</button>');
    document.getElementById('loiDu').onclick = () => G.taoPhieu({ tieuDe: 'Ghi lỗi tuần tra', nguon: 'Tuần tra', giao: doi, maTT: dang['Mã tuần tra'], sau: () => G.taiLai() });
  };
})();

/* ============ 173 · Link việc: Tên việc chọn từ việc định kỳ / kế hoạch hôm nay / gõ tay; kết quả tự cộng tiến độ ============ */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc } = G; const LS = API.LS;
  const hn = () => API.ngay(); let chon = null;
  const goiGoc = API.goi.bind(API);
  API.goi = function (lenh, r) { if (lenh === 'ghi' && r && r.bang === 'LinkViec' && chon) { r.dong = Object.assign({}, r.dong, { 'Mã việc': chon.ma || '', 'Mã GV': chon.gv || '' }); chon = null; } return goiGoc(lenh, r); };
  const goc = G.taoLinkViec;
  G.taoLinkViec = (o) => { chon = null; goc(o); const h = [...document.querySelectorAll('.lop-phu')].pop(); const td = h && h.querySelector('#f [data-f="0"]'); if (!td) return;
    const inp = td.closest('.o') ? td.closest('.o').querySelector('input') : td.querySelector('input'); const o_ = (td.closest('.o') || td);
    o_.insertAdjacentHTML('beforebegin', `<div class="o"><span class="nhan-o">Tên việc lấy từ</span><div class="chon boc" id="tvN"><button type="button" data-n="dk">🔁 Việc định kỳ</button><button type="button" data-n="kh">📋 Kế hoạch hôm nay</button><button type="button" data-n="go" class="dang">✏️ Gõ tên</button></div><div class="mo" id="tvG"></div></div>`);
    const dat = (ten, c, ghi) => { const i = h.querySelector('#f input'); if (i) { i.value = ten; i.dispatchEvent(new Event('input', { bubbles: true })); } chon = c; h.querySelector('#tvG').textContent = ghi || ''; };
    h.querySelectorAll('#tvN [data-n]').forEach((b) => { b.onclick = async () => { h.querySelectorAll('#tvN [data-n]').forEach((x) => x.classList.toggle('dang', x === b));
      if (b.dataset.n === 'go') return dat('', null, '');
      if (b.dataset.n === 'dk') { const x = await G.chonDS('Việc định kỳ', (S.dm.dauviec || []).map((d) => ({ ten: d.ten, phu: d.ma, ma: d.ma }))); if (x) dat(x.ten, { ma: x.ma }, 'Vị trí nhân viên chụp ảnh báo xong sẽ tự cộng vào tiến độ "' + x.ten + '" kỳ này.'); return; }
      const gv = (await G.doc('GiaoViecNgay', { 'Ngày': hn() }).catch(() => [])).filter((r) => G.laAnhVu() || !S.u.doi || r['Đội'] === S.u.doi);
      const x = await G.chonDS('Việc trong kế hoạch hôm nay', gv.map((r) => ({ ten: r['Tên việc'] || r['Việc'] || r['Nội dung'] || r['Mã việc'], phu: [r['Vị trí'], r['Trạng thái']].filter(Boolean).join(' · '), gv: r['Mã'], ma: r['Mã việc'] || '' })));
      if (x) dat(x.ten, { gv: x.gv, ma: x.ma }, 'Nhân viên báo xong thì việc này trong kế hoạch hôm nay tự chuyển Xong.'); }; });
    void inp; };
  /* đồng bộ kết quả link → tiến độ định kỳ và kế hoạch ngày (chạy khi tổ trưởng / TBP mở màn Link việc hoặc Hôm nay) */
  G.dongBoLink = async () => { if (!(G.laAnhVu() || S.u.nhom === 'Tổ trưởng')) return;
    const [ls, kq] = await Promise.all([G.doc('LinkViec', { 'Ngày': hn() }).catch(() => []), G.doc('LinkViecKetQua').catch(() => [])]);
    const da = new Set(LS.get('lv_dongbo', [])); let doi = false;
    for (const r of ls.filter((x) => x['Mã việc'] || x['Mã GV'])) {
      const k = kq.filter((x) => x['Mã link'] === r['Mã link']);
      if (r['Mã việc']) { const vts = [...new Set(k.filter((x) => x['Mục'] && G.vt(x['Mục']) && x['Loại'] !== 'khokhan').map((x) => x['Mục']))].filter((v) => !da.has(r['Mã link'] + v));
        if (vts.length) { const anh = k.flatMap((x) => String(x['Ảnh'] || '').split(' | ').filter(Boolean)).slice(0, 2);
          for (const v of vts) { await API.goi('dinhKy.luu', { viec: r['Mã việc'], anh, ghiChu: 'Từ link việc ' + r['Tiêu đề'] + ' · ' + r['Người nhận'], ds: [{ vt: v, kv: (G.vt(v) || {}).kv, lyDo: '' }] }).catch(() => {}); da.add(r['Mã link'] + v); doi = true; } } }
      if (r['Mã GV'] && r['Trạng thái'] === 'Báo xong' && !da.has(r['Mã link'] + '#gv')) { await API.goi('sua', { bang: 'GiaoViecNgay', khoa: { 'Mã': r['Mã GV'] }, doi: { 'Trạng thái': 'Xong', 'Giờ cập nhật': API.bayGio() } }).catch(() => {}); da.add(r['Mã link'] + '#gv'); doi = true; } }
    LS.set('lv_dongbo', [...da].slice(-500)); return doi; };
  ['linkviec', 'homnay'].forEach((k) => { const m = G.man[k]; if (!m) return; const f = m.fn; m.fn = async (...a) => { const r = await f(...a); G.dongBoLink().catch(() => {}); return r; }; });
})();

/* ============ 187 · Báo cáo dự án chuyên nghiệp: logo, bìa, tổng quan, kế hoạch vs thực hiện, ảnh trước/sau, vật tư, công, chữ ký ============
   2 bản: 1 trang cho GM · đầy đủ cho nội bộ */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay } = G;
  const IMG = (f) => location.origin + location.pathname.replace(/index\.html$/, '') + 'img/hoso/' + f;
  const DK = '#123524', LI = '#C8E25A', BG = '#EEF3E6';
  const CSS = `*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Be Vietnam Pro',Inter,Arial,sans-serif;color:#14261B;font-size:10.5px;line-height:1.45}
  @page{size:A4;margin:12mm 13mm}.trang{page-break-after:always}.trang:last-child{page-break-after:auto}
  .band{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid ${DK};padding-bottom:6px;margin-bottom:10px}.band img{height:38px}
  .bia{background:${DK};color:#fff;border-radius:10px;padding:14px 16px;margin-bottom:10px;position:relative;overflow:hidden}.bia:after{content:'';position:absolute;right:-30px;top:-30px;width:140px;height:140px;border-radius:50%;background:${LI};opacity:.25}
  .bia small{color:${LI};letter-spacing:1.5px;font-weight:700;font-size:9px}.bia h1{font-size:21px;margin:3px 0 4px}.bia .m{opacity:.85;font-size:10px}
  .tt{display:inline-block;padding:2px 9px;border-radius:20px;background:${LI};color:${DK};font-weight:700;font-size:9.5px;margin-left:6px}
  h2{font-size:11.5px;background:${DK};color:#fff;padding:4px 8px;border-radius:5px;margin:11px 0 6px;display:flex;justify-content:space-between}h2 b{color:${LI};font-weight:600}
  .tq{background:${BG};border-left:4px solid ${LI};padding:8px 10px;border-radius:6px}.tq p{margin:2px 0}
  .kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.kpi div{border:1px solid #D6E0CF;border-radius:7px;padding:6px 8px}.kpi b{display:block;font-size:16px;color:${DK}}.kpi span{color:#5F6F63;font-size:9px}
  table{width:100%;border-collapse:collapse}th{background:${BG};text-align:left;font-size:9px;color:#43554A;padding:4px 6px}td{padding:4px 6px;border-bottom:1px solid #E3E9DD;vertical-align:top}.r{text-align:right}
  .bar{height:7px;background:#E3E9DD;border-radius:5px;overflow:hidden;min-width:60px}.bar i{display:block;height:100%;background:${DK}}
  .anh{display:grid;grid-template-columns:1fr 1fr;gap:8px}.anh .c{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.anh img{width:100%;height:30mm;object-fit:cover;border-radius:5px}.anh h3{font-size:10px;margin-bottom:3px;color:${DK}}
  .ky{display:flex;justify-content:space-between;margin-top:14px;text-align:center;break-inside:avoid}.ky>div{width:42%}.o-ky{height:40mm}.mu{color:#6B7A6F}`;
  const so = (x, d) => G.so(x, d || 0);
  G.baoCaoDA = async (ma, ban) => {
    const d = await G.docNhieu([{ bang: 'DuAn' }, { bang: 'DuAnGiaiDoan' }, { bang: 'DuAnVatTu' }, { bang: 'DuAnTienDo', gioiHan: 3000 }, { bang: 'SoTrongCay', gioiHan: 3000 }, { bang: 'NhatKyPhunBon', gioiHan: 2000 }, { bang: 'NhatKyPhunBonChiTiet', gioiHan: 5000 }, { bang: 'ViecPhatSinh', gioiHan: 2000 }, { bang: 'VanChuyen', gioiHan: 3000 }, { bang: 'Phieu', gioiHan: 800 }, { bang: 'KhoVatTu', gioiHan: 500 }].map((x) => Object.assign(x, {})));
    const da = (d.DuAn || []).find((x) => x['Mã DA'] === ma) || {}; const cua = (r) => r['Mã DA'] === ma || r['Mã dự án'] === ma;
    const gd = (d.DuAnGiaiDoan || []).filter(cua).sort((a, b) => (+a.STT || 0) - (+b.STT || 0)); const td = (d.DuAnTienDo || []).filter(cua); const vt = (d.DuAnVatTu || []).filter(cua);
    const tc = (d.SoTrongCay || []).filter(cua); const pb = (d.NhatKyPhunBon || []).filter(cua); const ps = (d.ViecPhatSinh || []).filter(cua); const vc = (d.VanChuyen || []).filter(cua); const ph = (d.Phieu || []).filter(cua);
    const cay = {}; tc.filter((r) => !/m²|m2/i.test(r['ĐVT'])).forEach((r) => { cay[r['Tên cây']] = (cay[r['Tên cây']] || 0) + (+r['Số lượng'] || 0); });
    const tongCay = Object.values(cay).reduce((a, x) => a + x, 0); const m2 = tc.filter((r) => /m²|m2/i.test(r['ĐVT'])).reduce((a, r) => a + (+r['Số lượng'] || 0), 0);
    const bao_ = tc.reduce((a, r) => a + (+r['Chất cải tạo đất hữu cơ (bao)'] || 0), 0) + td.reduce((a, r) => a + (+r['Mùn cưa (bao)'] || 0), 0);
    const ngGio = ps.reduce((a, r) => a + (+r['Số người'] || 1) * (+r['Số giờ'] || 0), 0); const chuyen = vc.reduce((a, r) => a + (+r['Số chuyến'] || 0), 0);
    const ngay = [...new Set([].concat(tc.map((r) => String(r['Thời gian']).slice(0, 10)), pb.map((r) => String(r['Ngày giờ']).slice(0, 10)), ps.map((r) => r['Ngày']), td.map((r) => r['Ngày'])))].filter(Boolean).sort();
    const nguoi = [...new Set([].concat(tc, ps, td, pb).map((r) => r['Người ghi'] || r['Người làm']).flatMap((x) => String(x || '').split(/\s*,\s*/)).filter(Boolean))];
    const sp = {}; (d.NhatKyPhunBonChiTiet || []).filter((x) => pb.some((p) => p['Mã NK'] === x['Mã NK'])).forEach((x) => { const k = x['Sản phẩm'] + '|' + x['ĐVT']; sp[k] = (sp[k] || 0) + (+x['Tổng lượng'] || 0); });
    const gia = (ten) => +(((d.KhoVatTu || []).find((k) => k['Tên'] === ten) || {})['Đơn giá'] || 0);
    const kh = gd.map((g) => { const xong = td.filter((t) => String(t['STT giai đoạn']) === String(g.STT)).reduce((a, t) => a + (+t['Khối lượng hôm nay'] || 0), 0); const kl = +g['Khối lượng'] || 0; return { g, xong, kl, pt: kl ? Math.min(100, Math.round(xong / kl * 100)) : (g['Hoàn thành'] ? 100 : 0) }; });
    const ptTong = kh.length ? Math.round(kh.reduce((a, x) => a + x.pt, 0) / kh.length) : (da['Trạng thái'] === 'Hoàn thành' ? 100 : 0);
    const truoc = tc.flatMap((r) => API.dsAnh(r['Ảnh trước'])).concat(ph.flatMap((p) => API.dsAnh(p['Ảnh trước']))).slice(0, ban === 'gm' ? 3 : 6);
    const sau = tc.flatMap((r) => API.dsAnh(r['Ảnh sau'])).concat(ph.flatMap((p) => API.dsAnh(p['Ảnh sau'])), td.flatMap((t) => API.dsAnh(t['Ảnh']))).slice(0, ban === 'gm' ? 3 : 6);
    const ttVT = (ten) => td.reduce((s_, x) => { const f = String(x['Vật tư dùng'] || '').split(';').map((y) => y.split(':')).find((y) => y[0] && y[0].trim() === ten); return s_ + (f ? +f[1] || 0 : 0); }, 0) + (/cải tạo/i.test(ten) ? tc.reduce((s_, r) => s_ + (+r['Chất cải tạo đất hữu cơ (bao)'] || 0), 0) : 0);
    const vtDong = vt.map((v) => ({ ten: v['Vật tư'], dvt: v['ĐVT'], kh: +v['Kế hoạch'] || 0, tt: ttVT(v['Vật tư']) })).concat(Object.keys(sp).map((k) => { const [t, u] = k.split('|'); return { ten: t, dvt: u, kh: 0, tt: sp[k] }; }))
      .concat(bao_ && !vt.some((x) => /cải tạo/i.test(x['Vật tư'])) ? [{ ten: 'Chất cải tạo đất hữu cơ', dvt: 'bao (25 kg)', kh: 0, tt: bao_ }] : []);
    const tien = vtDong.reduce((a, v) => a + v.tt * gia(v.ten), 0);
    const kpi = [[ptTong + '%', 'Hoàn thành'], [ngay.length, 'Ngày thi công'], tongCay ? [so(tongCay), 'Cây đã trồng'] : null, m2 ? [so(m2) + ' m²', 'Cỏ'] : null, ngGio ? [so(ngGio, 1), 'Người-giờ'] : null, chuyen ? [so(chuyen), 'Chuyến vận chuyển'] : null, nguoi.length ? [nguoi.length, 'Người tham gia'] : null, tien ? [so(tien) + ' đ', 'Chi phí vật tư'] : null].filter(Boolean).slice(0, 8);
    const noiDA = G.tenVT(da['Mã vị trí']) || ''; const tq = [`${esc(da['Loại'] || 'Dự án')}${noiDA ? ' tại ' + esc(noiDA) : ''}, ${G.ngayVN(da['Bắt đầu'])} → ${G.ngayVN(da['Kết thúc'])}.`,
      `Đã thực hiện ${ngay.length} ngày${ngay.length ? ` (${G.ngayVN(ngay[0])} → ${G.ngayVN(ngay[ngay.length - 1])})` : ''}, hoàn thành khoảng ${ptTong}%${tongCay ? `, trồng ${so(tongCay)} cây (${Object.keys(cay).slice(0, 4).map((k) => esc(k)).join(', ')})` : ''}${m2 ? `, ${so(m2)} m² cỏ` : ''}.`,
      da['Ghi chú'] ? 'Ghi chú: ' + esc(da['Ghi chú']) : `Trạng thái: ${esc(da['Trạng thái'] || 'Đang làm')}.`];
    const anhK = (a) => a.map((x) => `<img src="${esc(API.anhUrl(x))}">`).join('');
    const khBang = kh.length ? `<table><tr><th>#</th><th>Hạng mục</th><th class="r">Kế hoạch</th><th class="r">Đã làm</th><th style="width:28%">Tiến độ</th></tr>${kh.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.g['Nội dung'])}<div class="mu">${G.ngayVN(x.g['Bắt đầu'])} → ${G.ngayVN(x.g['Hoàn thành'])}</div></td><td class="r">${x.kl ? so(x.kl) + ' ' + esc(x.g['ĐVT'] || '') : '—'}</td><td class="r">${so(x.xong)}</td><td><div class="bar"><i style="width:${x.pt}%"></i></div><span class="mu">${x.pt}%</span></td></tr>`).join('')}</table>` : '<p class="mu">Chưa lập hạng mục kế hoạch.</p>';
    const vtBang = vtDong.length ? `<table><tr><th>Vật tư</th><th class="r">Kế hoạch</th><th class="r">Thực tế</th><th class="r">Đơn giá</th><th class="r">Thành tiền</th></tr>${vtDong.map((v) => `<tr><td>${esc(v.ten)}</td><td class="r">${v.kh ? so(v.kh, 2) + ' ' + esc(v.dvt) : '—'}</td><td class="r">${so(v.tt, 2)} ${esc(v.dvt)}</td><td class="r">${gia(v.ten) ? so(gia(v.ten)) : '—'}</td><td class="r">${gia(v.ten) ? so(v.tt * gia(v.ten)) : '—'}</td></tr>`).join('')}${tien ? `<tr><td class="r" colspan="4"><b>Tổng</b></td><td class="r"><b>${so(tien)} đ</b></td></tr>` : ''}</table>` : '<p class="mu">Chưa ghi vật tư.</p>';
    const kk = ps.filter((r) => /khó|vướng|chậm|mưa/i.test(r['Mô tả'] || '')).map((r) => r['Mô tả']).concat(ph.filter((p) => p['Trạng thái'] === 'Bị trả lại').map((p) => 'Phiếu ' + p['Mã phiếu'] + ' bị trả lại'));
    const band = `<div class="band"><img src="${IMG('mvp.svg')}"><div style="text-align:center"><b style="font-size:13px;color:${DK};letter-spacing:.5px">BÁO CÁO DỰ ÁN${ban === 'gm' ? ' · TÓM TẮT' : ''}</b><div class="mu">Bộ phận Cảnh quan · ${G.ngayVN(API.ngay())}</div></div><img src="${IMG('pqc.svg')}" style="height:46px"></div>`;
    const bia = `<div class="bia"><small>${esc(ma)} · ${esc(da['Loại'] || 'DỰ ÁN NỘI BỘ').toUpperCase()}</small><h1>${esc(da['Tên'] || ma)}<span class="tt">${esc(da['Trạng thái'] || 'Đang làm')}</span></h1><div class="m">Mövenpick Resort Waverly Phu Quoc · ${esc(G.tenVT(da['Mã vị trí']) || '')}</div></div>`;
    const ky = `<div class="ky"><div>Người lập<div class="o-ky"></div><b>Trưởng bộ phận Cảnh quan</b></div><div>Xác nhận<div class="o-ky"></div><b>Ban Giám đốc</b></div></div>`;
    const anhKhoi = truoc.length || sau.length ? `<div class="anh"><div><h3>Trước</h3><div class="c">${anhK(truoc) || '<span class="mu">Chưa có ảnh</span>'}</div></div><div><h3>Sau</h3><div class="c">${anhK(sau) || '<span class="mu">Chưa có ảnh</span>'}</div></div></div>` : '<p class="mu">Chưa có ảnh.</p>';
    let body = `<div class="trang">${band}${bia}<div class="tq">${tq.map((x) => `<p>${x}</p>`).join('')}</div><h2>Chỉ số chính</h2><div class="kpi">${kpi.map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('')}</div>
      <h2>Kế hoạch và thực hiện<b>${ptTong}%</b></h2>${ban === 'gm' ? khBang.replace(/<div class="mu">[^<]*<\/div>/g, '') : khBang}<h2>Hình ảnh trước, sau</h2>${anhKhoi}${ban === 'gm' ? (tien ? `<h2>Chi phí vật tư<b>${so(tien)} đ</b></h2>` : '') + ky : ''}</div>`;
    if (ban !== 'gm') body += `<div class="trang">${band}<h2>Vật tư và chi phí${tien ? `<b>${so(tien)} đ</b>` : ''}</h2>${vtBang}
      <h2>Khối lượng công</h2><table><tr><th>Nguồn</th><th class="r">Số lần</th><th class="r">Người-giờ / chuyến</th></tr><tr><td>Việc phát sinh thuộc dự án</td><td class="r">${ps.length}</td><td class="r">${so(ngGio, 1)} người-giờ</td></tr><tr><td>Vận chuyển</td><td class="r">${vc.length}</td><td class="r">${so(chuyen)} chuyến</td></tr><tr><td>Phun, bón</td><td class="r">${pb.length}</td><td class="r">—</td></tr><tr><td>Phiếu giao việc</td><td class="r">${ph.length}</td><td class="r">${ph.filter((p) => p['Trạng thái'] === 'Đã duyệt').length} đã duyệt</td></tr></table>
      <h2>Người tham gia<b>${nguoi.length}</b></h2><p>${nguoi.map((x) => esc(x)).join(' · ') || '<span class="mu">—</span>'}</p>
      ${tongCay ? `<h2>Cây đã trồng<b>${so(tongCay)}</b></h2><table><tr><th>Loại cây</th><th class="r">Số lượng</th></tr>${Object.keys(cay).map((k) => `<tr><td>${esc(k)}</td><td class="r">${so(cay[k])}</td></tr>`).join('')}</table>` : ''}
      <h2>Ghi chú, khó khăn</h2>${kk.length ? '<ul style="padding-left:16px">' + kk.slice(0, 10).map((x) => `<li>${esc(x)}</li>`).join('') + '</ul>' : '<p class="mu">Không ghi nhận khó khăn.</p>'}${ky}</div>`;
    return `<style>${CSS}</style>${body}`;
  };
  const goc = G.man.duan.fn;
  G.man.duan.fn = async (ma, ...a) => { await goc(ma, ...a); const b = document.getElementById('bcDA'); if (!b || !ma) return;
    b.textContent = '⬇ Báo cáo 1 trang (gửi GM)'; b.onclick = () => chay(async () => G.inA4('Báo cáo dự án ' + ma, await G.baoCaoDA(ma, 'gm')), b);
    b.insertAdjacentHTML('afterend', '<button class="nut rong" id="bcDA2" style="margin:-20px 0 30px">⬇ Báo cáo đầy đủ (nội bộ)</button>');
    document.getElementById('bcDA2').onclick = (e) => chay(async () => G.inA4('Báo cáo dự án đầy đủ ' + ma, await G.baoCaoDA(ma, 'du')), e.target); };
})();

/* ============ Dự án: Cập nhật tiến độ có chọn loại cây + số lượng → tự ghi Sổ trồng cây (thuộc dự án), cộng vật tư thực tế ============ */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay } = G;
  const bao = (t, l) => G.bao(t, l);
  const goc = G.man.duan.fn;
  G.man.duan.fn = async (ma, ...a) => { await goc(ma, ...a); const cn = document.querySelector('#noiDung #cn'); if (!cn || !ma) return;
    cn.onclick = () => chay(async () => {
      const d = await G.docNhieu([{ bang: 'DuAn' }, { bang: 'DuAnGiaiDoan' }, { bang: 'DuAnVatTu' }, { bang: 'SoTrongCay', gioiHan: 5000 }]);
      const da = d.DuAn.find((x) => x['Mã DA'] === ma) || {}; const gd = d.DuAnGiaiDoan.filter((x) => x['Mã DA'] === ma); const vt = d.DuAnVatTu.filter((x) => x['Mã DA'] === ma);
      const cayCua = (g) => { const t = String((g && g['Nội dung']) || '').toLowerCase(); return (S.dm.cay || []).filter((c) => t.includes(String(c.ten).toLowerCase())).sort((x, y) => y.ten.length - x.ten.length)[0] || null; };
      const cay = []; let gdChon = gd.length === 1 ? gd[0] : null;
      G.hop('Cập nhật tiến độ · ' + (da['Tên'] || ma), `<div class="o"><span class="nhan-o">Giai đoạn *</span><div class="chon boc" id="gd">${gd.map((g) => `<button type="button" data-s="${esc(g.STT)}">${esc(g.STT + '. ' + g['Nội dung'])}</button>`).join('')}</div></div>
        <h3 class="tieu-nhom">Cây trồng hôm nay</h3><div id="dc"></div><button class="nut rong" id="them">＋ Thêm loại cây</button>
        <div id="f" style="margin-top:10px"></div><button class="nut chinh rong" id="l">Lưu</button>`, (o, dong) => {
        const lay = G.form(o.querySelector('#f'), [{ k: 'kl', nhan: 'Khối lượng làm hôm nay (để trống = tổng số cây ở trên)', loai: 'so' }, { k: 'nc', nhan: 'Nguồn cây', loai: 'chips', ds: S.dm.nguonCay || ['Tự ươm', 'Mua mới'] }]
          .concat(vt.map((v, i) => ({ k: 'v' + i, nhan: `${v['Vật tư']} dùng hôm nay (${v['ĐVT']})`, loai: 'so' }))).concat([{ k: 'anh', nhan: 'Ảnh', loai: 'anh', bb: true, toiDa: 6 }, { k: 'gc', nhan: 'Ghi chú, khó khăn', loai: 'mota' }]));
        const veGD = () => o.querySelectorAll('#gd [data-s]').forEach((b) => b.classList.toggle('dang', gdChon && String(gdChon.STT) === b.dataset.s));
        const ve = () => { o.querySelector('#dc').innerHTML = cay.map((x, i) => `<div class="the" style="padding:10px;margin-bottom:6px"><div class="hang"><b class="gian">${esc(x.c.ten)}</b><button class="nut nho" data-x="${i}">✕</button></div><div class="dong-sp" style="grid-template-columns:1fr 1fr"><input type="number" inputmode="decimal" placeholder="Số lượng" data-sl="${i}" value="${esc(x.sl)}"><select data-dvt="${i}">${['Bụi', 'Cây', 'Chậu', 'm²'].map((u) => `<option ${u === x.dvt ? 'selected' : ''}>${u}</option>`).join('')}</select></div></div>`).join('') || '<p class="mo">Chưa chọn cây. Giai đoạn trồng cây thì bấm ＋ Thêm loại cây.</p>';
          o.querySelectorAll('[data-sl]').forEach((i) => { i.oninput = () => { cay[+i.dataset.sl].sl = i.value; }; }); o.querySelectorAll('[data-dvt]').forEach((s) => { s.onchange = () => { cay[+s.dataset.dvt].dvt = s.value; }; }); o.querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => { cay.splice(+b.dataset.x, 1); ve(); }; }); };
        const goiYCay = () => { const c = cayCua(gdChon); if (c && !cay.some((x) => x.c.ten === c.ten)) cay.push({ c, sl: '', dvt: gdChon['ĐVT'] && /bụi|cây|chậu|m²/i.test(gdChon['ĐVT']) ? gdChon['ĐVT'].replace(/^./, (x) => x.toUpperCase()) : 'Cây' }); ve(); };
        o.querySelectorAll('#gd [data-s]').forEach((b) => { b.onclick = () => { gdChon = gd.find((g) => String(g.STT) === b.dataset.s); veGD(); goiYCay(); }; });
        veGD(); if (gdChon) goiYCay(); else ve();
        o.querySelector('#them').onclick = async () => { const x = await G.chonCay(true); if (x) { cay.push({ c: x, sl: '', dvt: /bóng mát|dừa|cau|cọ/i.test((x.nhom || '') + x.ten) ? 'Cây' : /cỏ/i.test(x.nhom || '') ? 'm²' : 'Bụi' }); ve(); } };
        o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); if (!gdChon) throw new Error('Chọn giai đoạn');
          if (cay.some((x) => !(+x.sl > 0))) throw new Error('Nhập số lượng từng loại cây');
          const tong = cay.reduce((s, x) => s + (+x.sl || 0), 0); const kl = v.kl !== '' && v.kl != null ? +v.kl : tong; if (!(kl > 0) && !cay.length) throw new Error('Nhập khối lượng làm hôm nay');
          const vtDung = vt.map((x, i) => (v['v' + i] ? `${x['Vật tư']}: ${v['v' + i]}` : '')).filter(Boolean).join('; ');
          const klTD = cay.length && /trồng/i.test(gdChon['Nội dung'] || '') ? Math.max(0, kl - tong) : kl; /* giai đoạn trồng: số cây đã tính qua Sổ trồng cây, tránh cộng 2 lần */
          await API.goi('ghi', { bang: 'DuAnTienDo', dong: { 'Mã DA': ma, 'STT giai đoạn': gdChon.STT, 'Ngày': '', 'Khối lượng hôm nay': klTD, 'Vật tư dùng': vtDung, 'Cây trồng': cay.map((x) => `${x.c.ten} ${x.sl} ${x.dvt}`).join(', '), 'Ghi chú': v.gc || '', 'Ảnh': v.anh, 'Người ghi': '' } });
          if (cay.length) { const so = d.SoTrongCay.length; const vt0 = String(gdChon['Mã vị trí'] || da['Mã vị trí'] || '').split('|')[0].trim(); const v0 = G.vt(vt0) || {}; 
            await API.goi('ghiNhieu', { bang: 'SoTrongCay', dong: cay.map((x, i) => ({ 'STT': so + i + 1, 'Thời gian': API.ngay(), 'Khu vực': v0.kv || '', 'Mã vị trí': vt0, 'Vị trí khác': vt0 ? '' : (da['Tên'] || ''), 'Hình thức': /dặm/i.test(gdChon['Nội dung']) ? 'Trồng dặm' : 'Trồng cải tạo', 'Nguồn cây': v.nc || '', 'Mã cây': x.c.ma || '', 'Tên cây': x.c.ten, 'ĐVT': x.dvt, 'Số lượng': x.sl,
              'Chất cải tạo đất hữu cơ (bao)': '', /* đã tính qua Vật tư dùng của tiến độ */ 'Ghi chú': 'Từ tiến độ dự án ' + ma + (v.gc ? ' · ' + v.gc : ''), 'Ảnh sau': i === 0 ? (v.anh || []).join(' | ') : '', 'Ảnh': i === 0 ? v.anh : [], 'Mã DA': ma, 'Mã phiếu': '', 'Người ghi': '' })) }); }
          dong(); bao('Đã cập nhật' + (cay.length ? ` · đã ghi ${cay.length} loại cây vào Sổ trồng cây, tính vào dự án` : '')); G.taiLai(); }, e.target);
      });
    });
  };
})();

/* ============ 200 · màn phun thuốc luôn có dòng trạng thái cách ly (kể cả khi không có vị trí nào đang cách ly) ============ */
(function () {
  const G = window.GL; const LOAI = { DV04: 'cỏ', DV05: 'cây bụi', DV06: 'cây bóng mát' };
  new MutationObserver(() => { const m = location.hash.match(/^#\/dinhky\/(DV0[456])\b/); if (!m) return; const nd = document.getElementById('noiDung'); if (!nd || nd.querySelector('.cl-dong') || nd.querySelector('.bang-cl')) return;
    const b = nd.querySelector('button[data-cum]'); if (!b) return; const luoi = b.closest('.chon') || b;
    const el = document.createElement('div'); el.className = 'bang-cl cl-dong'; el.style.background = '#EEF5EA'; el.style.borderColor = '#B9D3A8';
    el.innerHTML = `✓ <b>Cách ly thuốc</b>: hiện không có vị trí ${LOAI[m[1]]} nào đang cách ly. Lưu xong lần phun có chọn thuốc, các ô vừa phun sẽ hiện dấu ⚠ và dòng này chuyển màu cam, ghi rõ cách ly đến ngày nào.`;
    luoi.insertAdjacentElement('beforebegin', el); }).observe(document.body, { childList: true, subtree: true });
})();

/* ============ 180 · dịch hại theo cây (≥10, 3 công thức luân phiên) · thuốc chưa có tự vào danh mục "Kho chưa có" · Pháp báo đã mua → TBP duyệt → "Có trong kho" · bộ lọc ============ */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay } = G;
  const bao = (t, l) => G.bao(t, l);
  Object.assign(API.BANG, { KhoThuoc: ['phunbon', 1] });
  const CL = { movento: 7, closer: 7, oshin: 7, chess: 7, radiant: 7, minecto: 7, abamectin: 7, oberon: 7, nissorun: 7, admiral: 7, prevathon: 7, emamectin: 7, bt: 1, decis: 7, actara: 7, padan: 14, padanG: 14, metarhizium: 0, pheromone: 0, virtako: 7, toxbait: 0, neem: 3, amistartop: 7, amistar: 7, mancozeb: 7, antracol: 7, coc85: 7, kocide: 7, anvil: 7, kumulus: 1, aliette: 7, ridomil: 7, tricho: 0, validacin: 7, kasumin: 7, starner: 7, vaniva: 7, paecilo: 0, thanho: 0 };
  const TT = { co: 'Có trong kho', chua: 'Kho chưa có', cho: 'Chờ duyệt bổ sung', het: 'Hết hàng' }; const MAU = { [TT.co]: 'xanh', [TT.chua]: 'cam', [TT.cho]: 'cam', [TT.het]: 'do' };
  const khop = (a, b) => String(a || '').toLowerCase().replace(/\s+/g, '') === String(b || '').toLowerCase().replace(/\s+/g, '');
  const timThuoc = (ten) => (S.dm.thuoc || []).find((t) => khop(t.tenNgan, ten) || khop(t.ten, ten) || String(t.ten).toLowerCase().startsWith(String(ten).toLowerCase().split(' ')[0] + ' ') && String(t.ten).toLowerCase().includes(String(ten).toLowerCase().split(' ').pop()));
  G.ttKho = (t) => (t && t.kho) || TT.co;
  /* 26/12/2026: đội dùng bình 20 L — đổi liều hiển thị "… /bình 16 L" sang bình 20 L (×1,25). Dữ liệu gốc giữ nguyên; màn ghi phun đã tự quy đổi theo dung tích bình */
  const so20 = (x) => { const v = Math.round(parseFloat(String(x).replace(',', '.')) * 1.25 * 10) / 10; return String(v).replace('.', ','); };
  G.lieu20 = (s) => String(s == null ? '' : s).replace(/(\d+(?:[.,]\d+)?)(\s*[–-]\s*)?(\d+(?:[.,]\d+)?)?\s*(mL|ml|g|kg|L|gói)\s*\/\s*bình\s*16\s*(L|lít)\b/gi, (m, a, gach, b, dv) => so20(a) + (b ? '–' + so20(b) : '') + ' ' + dv + '/bình 20 L').replace(/bình 16 (L|lít)\b/gi, 'bình 20 $1');
  G.so20 = so20;
  G.napKhoThuoc = async () => { const SP = G.SAU_SP || {}; const kt = await G.doc('KhoThuoc', null, 1000).catch(() => []);
    Object.keys(SP).forEach((k) => { const x = SP[k]; if (x.thuCong || timThuoc(x.sp)) return;
      S.dm.thuoc.push({ ma: 'TPX-' + k, ten: x.sp, tenNgan: x.sp, nhom: (x.loai === 'Bẫy' ? 'Bẫy, dụng cụ' : 'Thuốc bảo vệ thực vật / ' + (x.loai || 'Thuốc')) + ' · ' + x.hc + ' (' + x.nhom + ')', dvt: x.dvt === 'g' ? 'Gói' : 'Chai', cachLy: CL[k] ?? 7, tt: 'Đang dùng', khongPha: '', lieu16: x.lieu ? `${x.lieu} ${x.dvt}/bình 16 L` : '', kho: TT.chua, tuThem: true, hc: x.hc, nhomTD: x.nhom }); });
    (S.dm.thuoc || []).forEach((t) => { const r = kt.filter((x) => khop(x['Tên'], t.tenNgan || t.ten) || khop(x['Tên'], t.ten)).pop(); if (r) t.kho = r['Trạng thái']; else if (!t.kho) t.kho = TT.co; });
    G._khoThuoc = kt; };
  const bs = G.boSungDM; G.boSungDM = async (...a) => { const r = bs ? await bs(...a) : undefined; try { if (S.dm && S.dm.thuoc && !S.dm._napKT) { S.dm._napKT = 1; await G.napKhoThuoc(); } } catch (e) { /* bỏ qua */ } return r; };
  const laPhap = () => S.u && (S.u.nhom === 'Quản lý nhà thầu' || S.u.doi === 'Quản lý nhà thầu');
  const ghiKho = (ten, tt, them) => API.goi('ghi', { bang: 'KhoThuoc', dong: Object.assign({ 'Tên': ten, 'Trạng thái': tt, 'Người': S.u.ten, 'Giờ': API.bayGio() }, them || {}) });
  /* Pháp: báo đã mua · TBP: duyệt / trả lại / đánh dấu hết hàng */
  G.xuLyKhoThuoc = (t) => {
    const tt = G.ttKho(t); const anh = G.laAnhVu();
    G.hop(t.tenNgan || t.ten, `<p class="mo" style="margin-top:0">${esc(t.nhom || '')}</p><p>Tình trạng kho: <span class="chip ${MAU[tt] || ''}">${esc(tt)}</span>${t.lieu16 ? ` · liều ${esc(G.lieu20(t.lieu16))}` : ''} · ${esc(G.clChu(t))}</p><div id="f"></div><div class="nhom-nut" id="nn"></div>`, (o, dong) => {
      const nn = o.querySelector('#nn'); let lay = null;
      if (laPhap() && [TT.chua, TT.het].includes(tt)) { lay = G.form(o.querySelector('#f'), [{ k: 'sl', nhan: 'Số lượng đã mua', loai: 'so' }, { k: 'anh', nhan: 'Ảnh hàng, hóa đơn', loai: 'anh', bb: true, toiDa: 3 }, { k: 'gc', nhan: 'Ghi chú', loai: 'mota' }]);
        nn.innerHTML = '<button class="nut chinh rong" id="mua">📦 Báo đã bổ sung thuốc này</button>';
        o.querySelector('#mua').onclick = (e) => chay(async () => { const v = lay(); await ghiKho(t.tenNgan || t.ten, TT.cho, { 'Số lượng': v.sl || '', 'Ảnh': v.anh, 'Ghi chú': v.gc || '' }); dong(); bao('Đã báo Trưởng bộ phận duyệt'); await G.napKhoThuoc(); G.taiLai(); }, e.target); }
      if (anh) { const nut = []; if (tt === TT.cho) nut.push(['ok', '✓ Duyệt: có trong kho', 'chinh'], ['tl', '↩ Trả lại', '']); if (tt === TT.co) nut.push(['het', 'Đánh dấu hết hàng', '']); if (tt === TT.chua) nut.push(['ok', 'Đã có trong kho', 'chinh']);
        const r = (G._khoThuoc || []).filter((x) => khop(x['Tên'], t.tenNgan || t.ten)).pop(); if (r && tt === TT.cho) o.querySelector('#f').innerHTML = `<div class="the" style="padding:10px"><b>${esc(String(r['Người']).split(' ').slice(-2).join(' '))}</b> báo đã bổ sung ${r['Số lượng'] ? esc(r['Số lượng']) + ' ' : ''}lúc ${esc(String(r['Giờ']).slice(11, 16))} ${G.ngayVN(String(r['Giờ']).slice(0, 10)).slice(0, 5)}<div class="mo">${esc(r['Ghi chú'] || '')}</div>${G.xemAnh(r['Ảnh'])}</div>`;
        nn.innerHTML = nut.map(([k, tx, c]) => `<button class="nut ${c}" data-k="${k}">${tx}</button>`).join('') + (nut.length ? '' : '<p class="mo">Không có việc cần làm.</p>');
        nn.querySelectorAll('[data-k]').forEach((b) => { b.onclick = (e) => chay(async () => { const k = b.dataset.k; await ghiKho(t.tenNgan || t.ten, k === 'ok' ? TT.co : k === 'het' ? TT.het : TT.chua, { 'Ghi chú': k === 'tl' ? 'Trả lại: chưa đúng hàng' : '' }); dong(); bao(k === 'ok' ? 'Đã chuyển sang Có trong kho' : 'Đã cập nhật'); await G.napKhoThuoc(); G.taiLai(); }, e.target); }); }
      if (!anh && !laPhap()) nn.innerHTML = '<p class="mo">Thuốc chưa có trong kho thì báo Trưởng bộ phận.</p>';
    });
  };
  /* chuông: TBP thấy thuốc chờ duyệt bổ sung; Pháp thấy thuốc kho chưa có */
  const ch = G.dsChuong; if (ch) G.dsChuong = async (...a) => { const ds = (await ch(...a)) || []; try { if (G.laAnhVu()) (S.dm.thuoc || []).filter((t) => G.ttKho(t) === TT.cho).forEach((t) => ds.unshift({ ten: '📦 Chờ duyệt bổ sung thuốc: ' + (t.tenNgan || t.ten), phu: 'Pháp báo đã mua · bấm để duyệt', link: 'thuoc' })); } catch (e) { /* bỏ qua */ } return ds; };
  /* nhóm lọc */
  const NHOM_LOC = (t) => { const n = (t.nhom || '') + ' ' + t.ten; if (/trừ cỏ|diệt cỏ/i.test(n)) return 'Thuốc trừ cỏ'; if (/kích thích|điều hòa|ra rễ|atonik|N3M|vitamin/i.test(n)) return 'Chất kích thích'; const g = G.nhomThuoc(t); return g === 'Phân bón lá, kích thích' ? 'Phân bón lá' : g === 'Thuốc bảo vệ thực vật' ? 'Thuốc BVTV' : g === 'Phân bón gốc' ? 'Phân bón gốc' : 'Phụ gia, khác'; };
  const doiTuong = (t) => { const SAU = G.SAU_HAI || {}; const ten = t.tenNgan || t.ten; return Object.keys(SAU).filter((k) => (SAU[k].ct || []).some((c) => c && (khop(c.sp, ten) || khop(c.sp, t.ten)))); };
  const goc = G.man.thuoc.fn;
  G.man.thuoc.fn = async (...a) => { await goc(...a); if (a[0]) return; const m = document.getElementById('noiDung'); if (!m) return; if (!S.dm._napKT) { S.dm._napKT = 1; await G.napKhoThuoc(); }
    const nhomCu = new Set((S.dm.thuoc || []).map((t) => G.nhomThuoc(t)));
    [...m.querySelectorAll('h3')].filter((h) => nhomCu.has(h.textContent.trim())).forEach((h) => { const n = h.nextElementSibling; if (n && n.classList.contains('ds')) n.remove(); h.remove(); });
    const st = G._locThuoc || (G._locThuoc = { nhom: '', kho: '', cl: '', dt: '', tim: '' });
    m.querySelectorAll('#locThuoc').forEach((x) => x.remove()); const box = document.createElement('div'); box.id = 'locThuoc'; m.querySelector('.nhom-nut').insertAdjacentElement('afterend', box);
    const chip = (k, ds) => `<div class="chon boc" data-k="${k}">${['', ...ds].map((x) => `<button type="button" data-v="${esc(x)}" class="${st[k] === x ? 'dang' : ''}">${esc(x || 'Tất cả')}</button>`).join('')}</div>`;
    const ve = () => { const NG = 'Ngưng dùng'; const ds = (S.dm.thuoc || []).filter((t) => t.tt !== NG || st.kho === NG || String(st.tim || '').trim()).filter((t) => (!st.nhom || NHOM_LOC(t) === st.nhom) && (!st.kho || (st.kho === NG ? t.tt === NG : G.ttKho(t) === st.kho)) && (!st.cl || (st.cl === 'Không cách ly' ? G.coCL(t) && !(+t.cachLy > 0) : st.cl === 'Chưa có thông tin' ? !G.coCL(t) : st.cl === '1–7 ngày' ? +t.cachLy > 0 && +t.cachLy <= 7 : +t.cachLy > 7)) && (!st.dt || doiTuong(t).includes(st.dt)) && (!st.tim || (t.ten + ' ' + (t.hc || '') + ' ' + (t.nhom || '')).toLowerCase().includes(st.tim.toLowerCase())));
      const dem = (tt) => (S.dm.thuoc || []).filter((t) => G.ttKho(t) === tt).length;
      box.innerHTML = `<div class="the"><h2 style="margin-top:0">Danh mục thuốc, phân <span class="mo">(${ds.length})</span></h2>
        <input type="search" id="timT" placeholder="Tìm tên, hoạt chất" value="${esc(st.tim)}" style="width:100%;margin-bottom:6px">
        <div class="mo">Nhóm</div>${chip('nhom', ['Phân bón gốc', 'Phân bón lá', 'Thuốc BVTV', 'Thuốc trừ cỏ', 'Chất kích thích', 'Phụ gia, khác'])}
        <div class="mo">Tình trạng kho</div>${chip('kho', [TT.co, TT.chua, TT.cho, TT.het, 'Ngưng dùng'])}
        <div class="mo">Cách ly</div>${chip('cl', ['Không cách ly', '1–7 ngày', 'Trên 7 ngày', 'Chưa có thông tin'])}
        <div class="mo">Trị được</div><select id="dtT" style="width:100%"><option value="">Mọi đối tượng dịch hại</option>${Object.keys(G.SAU_HAI || {}).map((k) => `<option ${st.dt === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>
        ${dem(TT.cho) && G.laAnhVu() ? `<div class="canh-bao" style="margin-top:8px">📦 ${dem(TT.cho)} thuốc Pháp báo đã bổ sung, chờ anh duyệt</div>` : ''}${dem(TT.chua) ? `<p class="mo" style="margin:6px 0 0">${dem(TT.chua)} thuốc trong công thức trị dịch hại chưa có trong kho (cam). ${laPhap() ? 'Mua xong bấm vào thuốc để báo.' : ''}</p>` : ''}</div>
        <div class="ds">${ds.map((t, i) => `<div class="muc" data-t="${i}" style="cursor:pointer;${t.tt === 'Ngưng dùng' ? 'opacity:.55' : ''}"><div class="gian"><b>${esc(t.tenNgan || t.ten)}</b>${t.tt === 'Ngưng dùng' ? ` <span class="chip do">Ngưng dùng${t.dc && t.dc.tt === 'Hết hiệu lực' && t.dc.den ? ' · hết hạn đăng ký ' + esc(t.dc.den) : ''}</span>` : ''}<div class="mo">${esc(NHOM_LOC(t))}${t.hc ? ' · ' + esc(t.hc) : ''}${t.lieu16 ? ' · ' + esc(G.lieu20(t.lieu16)) : ''}${doiTuong(t).length ? ' · trị ' + esc(doiTuong(t).slice(0, 3).join(', ')) + (doiTuong(t).length > 3 ? '…' : '') : ''}</div></div><span class="chip ${MAU[G.ttKho(t)] || ''}">${esc(G.ttKho(t))}</span><span class="chip ${G.coCL(t) ? '' : 'cam'}">${esc(G.clChu(t))}</span></div>`).join('') || '<div class="muc mo">Không có thuốc nào khớp bộ lọc</div>'}</div>`;
      box.querySelectorAll('[data-k] [data-v]').forEach((b) => { b.onclick = () => { st[b.parentElement.dataset.k] = b.dataset.v; ve(); }; });
      box.querySelector('#dtT').onchange = (e) => { st.dt = e.target.value; ve(); };
      const ti = box.querySelector('#timT'); ti.oninput = () => { st.tim = ti.value; clearTimeout(ti._h); ti._h = setTimeout(() => { ve(); const x = box.querySelector('#timT'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }, 350); };
      box.querySelectorAll('[data-t]').forEach((r) => { r.onclick = () => G.xuLyKhoThuoc(ds[+r.dataset.t]); }); };
    ve(); };
  /* trang cây: dịch hại ≥10 loại, mỗi loại 3 công thức luân phiên, kèm tình trạng kho */
  G.htmlSauCay = (c) => { const ds = G.sauCuaCay(c); if (!ds.length) return '<p class="mo">Cỏ dại: không chăm sóc, chỉ diệt.</p>';
    return `<p class="mo" style="margin-top:0">${ds.length} loại thường gặp. Mỗi loại 3 công thức thuộc 3 nhóm tác động khác nhau: lần sau đổi sang công thức kế tiếp để không bị kháng thuốc. Liều cho bình 20 lít, đối chiếu nhãn.</p>` + ds.map((ten) => { const s = G.ctSau(ten, c) || {};
      return `<details class="the" style="padding:8px 10px;margin-bottom:6px"><summary><b>${esc(ten)}</b> <span class="chip">${esc(s.loai || '')}</span></summary><div class="mo" style="margin:4px 0">${esc(s.nhan || '')}</div><ol style="margin:4px 0;padding-left:18px">${(s.ct || []).map((x) => { if (!x) return ''; const t = timThuoc(x.sp); const tt = x.thuCong ? '' : G.ttKho(t);
        return `<li><b>${esc(x.sp)}</b>${x.hc ? ` · ${esc(x.hc)}` : ''}${x.nhom ? ` <span class="mo">(${esc(x.nhom)})</span>` : ''}${x.lieu ? ` · ${/\//.test(x.dvt) ? esc(x.lieu) : esc(isFinite(parseFloat(String(x.lieu).replace(',', '.'))) ? G.so20(x.lieu) : x.lieu)} ${esc(x.dvt)}${/\//.test(x.dvt) ? '' : '/bình'}` : ''} ${tt ? `<span class="chip ${MAU[tt] || ''}">${esc(tt)}</span>` : ''}</li>`; }).join('')}</ol>${s.ghi ? `<div class="mo">💡 ${esc(s.ghi)}</div>` : ''}</details>`; }).join(''); };
  new MutationObserver(() => { const m = location.hash.match(/^#\/danhmuccay\/([^/?]+)/); if (!m) return; const nd = document.getElementById('noiDung'); if (!nd || nd.querySelector('.sau-cay')) return;
    const h = [...nd.querySelectorAll('h2')].find((x) => /Dịch hại thường gặp/.test(x.textContent)); if (!h) return; const c = (S.dm.cay || []).find((x) => x.ma === decodeURIComponent(m[1])); if (!c) return;
    const the = h.closest('.the'); h.textContent = 'Dịch hại thường gặp và công thức luân phiên'; const ul = the.querySelector('ul'); const div = document.createElement('div'); div.className = 'sau-cay'; div.innerHTML = G.htmlSauCay(c); if (ul) ul.replaceWith(div); else the.appendChild(div); })
    .observe(document.body, { childList: true, subtree: true });
})();
