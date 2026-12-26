/* GreenLog 0.26 – 26/12: anh Pháp (Quản lý nhà thầu) xem mọi việc liên quan 2 tổ trưởng,
   nhật ký các việc đó, xem và xuất báo cáo bảng công. Chỉ xem, không sửa, không duyệt. */
(function () {
  const G = window.GL; const S = G.S; const API = window.GL_API; const { esc } = G;
  const hn = () => API.ngay();
  const duoc = () => !!S.u && (G.laAnhVu() || S.u.nhom === 'Quản lý nhà thầu');
  const toTruong = () => {
    const ds = ((S.dm && S.dm.nguoi) || []).filter((n) => n.nhom === 'Tổ trưởng' && n.tt !== 'Đã nghỉ');
    return ds.length ? ds.map((n) => ({ ten: n.ten, doi: n.doi || '' })) : [];
  };
  const tenDV = (ma) => { const v = ((S.dm && S.dm.dauviec) || []).find((x) => x.ma === ma); return v ? v.ten : ma || ''; };
  const ngay10 = (v) => String(v || '').slice(0, 10);
  const gio = (v) => String(v || '').slice(11, 16);
  const anhDs = (rows) => (G.anhCua ? G.anhCua(rows) : []).slice(0, 8);
  const anhHtml = (rows) => { const a = anhDs(rows); return a.length ? `<div class="tt-anh">${G.xemAnh(a.join(' | '))}</div>` : ''; };

  async function taiNgay(ngay) {
    const lay = (bang, loc, gh) => ({ bang, loc, gioiHan: gh });
    const d = await G.docNhieu([
      lay('NgayLamViec', { 'Ngày': ngay }), lay('DiemDanh', { 'Ngày': ngay }), lay('DuyetCong', { 'Ngày': ngay }), lay('GiaoViecNgay', { 'Ngày': ngay }),
      lay('ViecHangNgay', { 'Ngày': ngay }), lay('TickDinhKy', { 'Ngày': ngay }), lay('Tuoi', { 'Ngày': ngay }), lay('ViecPhatSinh', { 'Ngày': ngay }),
      lay('TienDoViec', { 'Ngày': ngay }), lay('VanChuyen', { 'Ngày': ngay }), lay('KhachDenKT', { 'Ngày': ngay }),
      lay('Phieu', null, 800), lay('NhatKyPhunBon', null, 1500), lay('SoTrongCay', null, 800),
    ]);
    return d;
  }

  function phan(d, ngay, t) {
    const laNguoi = (x, ...cot) => cot.some((c) => x[c] === t.ten);
    const laDoi = (x) => t.doi && (x['Đội'] === t.doi || x['Đội/Người'] === t.doi);
    const out = [];
    const ca = d.NgayLamViec.filter((x) => laDoi(x) || laNguoi(x, 'Người'));
    const bd = ca.find((x) => /Bắt đầu/i.test(x['Loại'])); const ch = ca.find((x) => /Chốt ngày|Kết thúc/i.test(x['Loại']));
    out.push({ k: 'ca', ten: '🕖 Ca làm việc', dong: [bd ? 'Bắt đầu ngày ' + gio(bd['Giờ']) : 'Chưa bắt đầu ngày', ch ? 'Chốt ngày ' + gio(ch['Giờ']) : 'Chưa chốt ngày'], rows: [] });
    const dd = d.DiemDanh.filter((x) => laDoi(x)); const dc = d.DuyetCong.filter((x) => laDoi(x));
    const dongDD = ['Sáng', 'Chiều'].map((b) => { const r = dd.filter((x) => x['Buổi'] === b); if (!r.length) return `${b}: chưa điểm danh`; const co = r.filter((x) => /Có mặt|Về sớm/.test(x['Trạng thái (Có mặt/Vắng/Về sớm)'] || x['Trạng thái'] || '')).length; const du = dc.find((x) => x['Buổi'] === b);
      return `${b}: ${co}/${r.length} có mặt${du && du['Khóa'] === 'Có' ? ' · đã duyệt' : du && du['Người gửi'] ? ' · đã gửi ' + gio(du['Giờ gửi']) : ''}`; });
    out.push({ k: 'dd', ten: '👷 Điểm danh đội', dong: dongDD, rows: dc });
    const gv = d.GiaoViecNgay.filter((x) => laDoi(x) || laNguoi(x, 'Người'));
    if (gv.length) out.push({ k: 'gv', ten: '📋 Việc giao trong ngày', dong: gv.map((x) => `${x['Nội dung'] || ''}${x['Trạng thái'] ? ' · ' + x['Trạng thái'] : ''}`), rows: gv });
    const tk = d.TickDinhKy.filter((x) => laNguoi(x, 'Người tick'));
    if (tk.length) { const nhom = {}; tk.forEach((x) => { const k = tenDV(x['Mã việc']); nhom[k] = (nhom[k] || 0) + 1; });
      out.push({ k: 'dk', ten: '✅ Việc định kỳ', dong: Object.keys(nhom).map((k) => `${k}: ${nhom[k]} vị trí`), rows: tk }); }
    const vh = d.ViecHangNgay.filter((x) => laNguoi(x, 'Người ghi'));
    if (vh.length) out.push({ k: 'vh', ten: '🧹 Việc hằng ngày', dong: vh.map((x) => `${tenDV(x['Mã việc'])}${x['Cụm'] ? ' · ' + x['Cụm'] : ''} · ${x['Trạng thái'] || ''} ${gio(x['Giờ'])}`), rows: vh });
    const tu = d.Tuoi.filter((x) => laNguoi(x, 'Người ghi'));
    if (tu.length) out.push({ k: 'tu', ten: '💧 Tưới nước', dong: [`${tu.filter((x) => /Đã tưới|Xong/i.test(x['Trạng thái'] || '')).length} vị trí đã tưới · ${tu.length} lượt ghi`], rows: [] });
    const ps = d.ViecPhatSinh.filter((x) => laNguoi(x, 'Người ghi'));
    if (ps.length) out.push({ k: 'ps', ten: '➕ Việc phát sinh', dong: ps.map((x) => `${x['Loại việc'] || ''}: ${x['Mô tả'] || ''}${x['Số giờ'] ? ' · ' + x['Số giờ'] + ' giờ' : ''}`), rows: ps });
    const td = d.TienDoViec.filter((x) => laDoi(x) || laNguoi(x, 'Người ghi'));
    if (td.length) out.push({ k: 'td', ten: '📈 Tiến độ việc nhiều ngày', dong: td.map((x) => `${x['Nội dung'] || ''} · ${x['Tiến độ'] || ''}${x['Kết quả'] ? ' · ' + x['Kết quả'] : ''}`), rows: td });
    const pb = d.NhatKyPhunBon.filter((x) => ngay10(x['Ngày giờ']) === ngay && laNguoi(x, 'Người ghi'));
    if (pb.length) out.push({ k: 'pb', ten: '🧪 Phun, bón', dong: pb.map((x) => `${String(x['Loại (Phun thuốc/Phun phân bón lá/Bón gốc)'] || '').split('/')[0]} · ${x['Công thức pha'] || ''}${x['Số bình'] ? ' · ' + x['Số bình'] + ' bình' : ''}`), rows: pb });
    const st = d.SoTrongCay.filter((x) => ngay10(x['Thời gian']) === ngay && laNguoi(x, 'Người ghi'));
    if (st.length) out.push({ k: 'st', ten: '🌳 Trồng cây', dong: st.map((x) => `${x['Tên cây'] || ''} · ${x['Số lượng'] || ''} ${x['ĐVT'] || ''}`), rows: st });
    const vc = d.VanChuyen.filter((x) => laDoi(x) || laNguoi(x, 'Người ghi'));
    if (vc.length) out.push({ k: 'vc', ten: '🚜 Vận chuyển', dong: vc.map((x) => `${x['Loại hàng'] || ''}: ${x['Số chuyến'] || 0} chuyến`), rows: vc });
    const kd = d.KhachDenKT.filter((x) => laNguoi(x, 'Người ghi'));
    if (kd.length) out.push({ k: 'kd', ten: '🛎️ Villa khách đến', dong: kd.map((x) => `${x['Phòng']}: ${x['Kết quả'] || ''}`), rows: kd });
    const ph = d.Phieu.filter((x) => (ngay10(x['Giờ tạo']) === ngay && laNguoi(x, 'Người tạo')) || ((ngay10(x['Giờ nhận']) === ngay || ngay10(x['Giờ xong']) === ngay) && laNguoi(x, 'Người nhận')));
    if (ph.length) out.push({ k: 'ph', ten: '🎫 Phiếu', dong: ph.map((x) => `${x['Mã phiếu']} · ${x['Loại lỗi'] || x['Loại'] || ''} · ${x['Trạng thái'] || ''}`), rows: ph, link: (i) => '#/phieu/' + encodeURIComponent(ph[i]['Mã phiếu']) });
    return out;
  }

  G.man.viectt = { ten: 'Việc của tổ trưởng', bt: '🧑‍🌾', ic: 'bao_cao', nhom: 'Báo cáo', ph: duoc, fn: async (ngay) => {
    if (!duoc()) { const m = G.khung('Không có quyền', '', '#/'); m.innerHTML = '<div class="the mo">Chỉ Trưởng bộ phận và Quản lý nhà thầu.</div>'; return; }
    ngay = /^\d{4}-\d{2}-\d{2}$/.test(ngay || '') ? ngay : hn();
    const st = G.man.viectt.st || (G.man.viectt.st = { ai: '' });
    const m = G.khung('Việc của tổ trưởng', G.ngayVN(ngay) + ' · chỉ xem', '#/');
    const tts = toTruong();
    m.innerHTML = '<div class="the mo">Đang tải…</div>';
    const d = await taiNgay(ngay);
    const truoc = G.congNgay(ngay, -1); const sau = G.congNgay(ngay, 1);
    const chon = tts.filter((t) => !st.ai || t.ten === st.ai);
    const khoi = chon.map((t) => ({ t, ds: phan(d, ngay, t) }));
    m.innerHTML = `<div class="hang" style="gap:6px;flex-wrap:wrap;margin-bottom:8px">
        <a class="nut nho" href="#/viectt/${truoc}">‹ ${esc(G.ngayVN(truoc).slice(0, 5))}</a>
        <input type="date" id="ttNgay" value="${ngay}" max="${hn()}" style="max-width:160px">
        ${ngay < hn() ? `<a class="nut nho" href="#/viectt/${sau}">${esc(G.ngayVN(sau).slice(0, 5))} ›</a>` : ''}</div>
      <div class="chon"><button data-ai="" class="${!st.ai ? 'dang' : ''}">Cả ${tts.length} tổ trưởng</button>${tts.map((t) => `<button data-ai="${esc(t.ten)}" class="${st.ai === t.ten ? 'dang' : ''}">${esc(t.ten.split(' ').slice(-1)[0])} · ${esc(t.doi.replace('Đội ', ''))}</button>`).join('')}</div>
      ${khoi.map(({ t, ds }) => `<div class="the"><h2 style="margin-bottom:4px">${esc(t.ten)}</h2><div class="mo" style="margin-bottom:6px">Tổ trưởng ${esc(t.doi)}</div>
        ${ds.map((p) => `<div class="tt-muc"><b>${p.ten}</b><ul style="margin:4px 0 6px 18px;padding:0">${p.dong.map((x, i) => `<li>${p.link ? `<a href="${p.link(i)}">${esc(x)}</a>` : esc(x)}</li>`).join('')}</ul>${anhHtml(p.rows)}</div>`).join('')}
        ${ds.length <= 2 ? '<p class="mo">Chưa có việc nào được ghi trong ngày.</p>' : ''}</div>`).join('') || '<div class="the mo">Chưa có tổ trưởng trong danh sách người dùng.</div>'}
      <div class="the"><h2>Nhật ký và báo cáo</h2>
        <a class="the-viec" href="#/nhatky/${ngay}"><span class="gian"><b>📖 Nhật ký thi công ${esc(G.ngayVN(ngay))}</b><div class="mo">Trang nhật ký ngày, có ảnh</div></span>›</a>
        <a class="the-viec" href="#/baocao/cong"><span class="gian"><b>🧾 Bảng công</b><div class="mo">Xem và tải Excel theo kỳ</div></span>›</a>
        <a class="the-viec" href="#/hoso"><span class="gian"><b>📁 Hồ sơ cuối kỳ</b><div class="mo">Bảng công chi tiết, nhật ký cả kỳ, xuất PDF</div></span>›</a>
        <a class="the-viec" href="#/dulieu"><span class="gian"><b>🗂 Xem, lọc, xuất dữ liệu</b><div class="mo">Theo ngày, đội, người</div></span>›</a>
        <button class="nut rong" id="ttXuat" style="margin-top:8px">⬇ Tải Excel ngày ${esc(G.ngayVN(ngay))}</button></div>`;
    m.querySelector('#ttNgay').onchange = (e) => { if (e.target.value) location.hash = '#/viectt/' + e.target.value; };
    m.querySelectorAll('[data-ai]').forEach((b) => { b.onclick = () => { st.ai = b.dataset.ai; G.taiLai(); }; });
    m.querySelector('#ttXuat').onclick = () => { const h = [['Ngày', 'Tổ trưởng', 'Đội', 'Mục', 'Nội dung']]; khoi.forEach(({ t, ds }) => ds.forEach((p) => p.dong.forEach((x) => h.push([G.ngayVN(ngay), t.ten, t.doi, p.ten.replace(/^\S+\s/, ''), x])))); G.taiCSV('Viec_to_truong_' + ngay, h); };
  } };

  /* lối vào nhanh trên màn đầu của anh Pháp */
  const sv = G.sauVe;
  const gan = () => {
    try { if (S.u && S.u.nhom === 'Quản lý nhà thầu' && /^#?\/?$/.test(location.hash)) { const nd = document.getElementById('noiDung');
      if (nd && !nd.querySelector('#ttLoi')) nd.insertAdjacentHTML('afterbegin', `<a id="ttLoi" class="the" href="#/viectt" style="display:flex;gap:12px;align-items:center;color:inherit;text-decoration:none"><span style="flex:0 0 auto">${G.ic('viec_tt', 40)}</span><div class="gian"><b>Việc của 2 tổ trưởng hôm nay</b><div class="mo">Việc đã làm, nhật ký, ảnh · bảng công</div></div>›</a>`); } } catch (e) { /* bỏ qua */ } };
  G.sauVe = (...a) => { const r = sv ? sv(...a) : undefined; gan(); setTimeout(gan, 900); setTimeout(gan, 2500); return r; };
})();
