/* GreenLog · Kết thúc ca cho nhân viên nội bộ (mục 62) · ca kết thúc 17:30 */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay, bao } = G;
  const hn = () => API.ngay(); const gioNay = () => API.bayGio().slice(11, 16);
  const GIO_CA = '17:30';
  const LY_CHUNG = ['Ưu tiên việc khác', 'Thiếu người', 'Khác'];
  const LY_VIEC = { 'nb/bien': ['Mưa', 'Bãi biển nhiều rác', 'Triều cao'], 'nb/ktbien': ['Mưa', 'Triều cao'], 'nb/may': ['Mưa, cát ướt', 'Máy hỏng', 'Hết nhiên liệu', 'Khách đông trên bãi'],
    'nb/vuonrau': ['Mưa', 'Thiếu vật tư'], 'nb/noithat': ['Khu vực có khách / sự kiện', 'Thiếu phân, vật tư'], 'nb/vuonuomnt': ['Mưa', 'Thiếu vật tư'], 'nb/rac': ['Bếp, bar không có rác', 'Xe hỏng'],
    'kho/dungcu': ['Chưa kịp kiểm', 'Đồ đang cho mượn', 'Đồ đang đi sửa'], 'kho/may': ['Máy đang dùng', 'Thiếu phụ tùng, nhớt', 'Chờ ENG', 'Mưa'], viec: ['Mưa', 'Thiếu vật tư'] };
  const LY_DO = (link) => (LY_VIEC[link] || ['Mưa', 'Thiếu vật tư']).concat(LY_CHUNG.filter((x) => !(/^kho\//.test(link) && x === 'Thiếu người')));
  const json = (s, d) => { try { return JSON.parse(s || ''); } catch (e) { return d; } };
  const CO_DINH = [['nb/bien', 'Vệ sinh bãi biển'], ['nb/ktbien', 'Kiểm tra bãi biển'], ['nb/may', 'Vận hành máy sàng cát'], ['nb/vuonrau', 'Chăm sóc Vị Garden'],
    ['nb/noithat', 'Cây nội thất'], ['nb/vuonuomnt', 'Vườn ươm nội thất'], ['nb/rac', 'Thu gom rau củ làm compost']];

  /* danh sách việc trong ngày của nội bộ: cố định + lịch + làm tiếp từ hôm trước + phiếu, setup, cây bất thường */
  G.viecNoiBo = async (ngay, tt) => {
    ngay = ngay || hn(); tt = tt || (ngay === hn() ? await G.trangThaiHomNay().catch(() => ({})) : {});
    const [gv, hv, d] = await Promise.all([G.doc('GiaoViecNgay', { 'Ngày': ngay, 'Đội': 'Nội bộ' }), G.doc('HoanViec', { 'Ngày làm bù': ngay, 'Đội': 'Nội bộ' }), G.docNhieu([{ bang: 'Phieu', gioiHan: 500 }, { bang: 'BatThuong', gioiHan: 300 }])]);
    const dang = (l) => gv.find((g) => g['Mã nguồn'] === l);
    const ds = CO_DINH.concat(G.lichNoiBo(new Date(ngay)).map((x) => ['nb/hangrao', x[1]])).map(([l, t]) => {
      const x = tt[l]; const g = dang(l);
      const kl = x && G.klViec ? G.klViec(l, x.ds) : ''; const na = x && G.anhCua ? G.anhCua(x.ds).length : 0;
      return { ten: t, link: l, kl, na, tt: x ? 'xong' : g ? 'dang' : 'chua', phu: x ? `✓ ${x.gio} ${x.ai}${kl ? ' · ' + kl : ''}${na ? ' · 📷 ' + na : ''}` : g ? `◐ bắt đầu ${String(g['Giờ'] || '').slice(11, 16)} · ${g['Người'] || ''}` : '', ai: x ? x.ai : g ? g['Người'] : '', gio: x ? x.gio : '' };
    });
    /* 0.26: mục 🎫 là phiếu — phiếu còn mở đã tự hiện ở dưới, phiếu đã Báo xong/Đã duyệt thì không còn sót, nên không làm tiếp từ HoanViec */
    hv.forEach((h) => { if (/^🎫/.test(h['Việc'] || '')) return; if (!ds.some((x) => x.ten === h['Việc'])) ds.push({ ten: h['Việc'], link: h['Liên kết'] || 'viec', tt: 'chua', phu: '↺ Làm tiếp từ ' + G.ngayVN(h['Ngày']).slice(0, 5) + ' · ' + (h['Lý do'] || '') }); });
    (d.Phieu || []).filter((p) => (p['Giao cho'] === 'Nội bộ' || p['Loại'] === 'Setup cây nội thất') && !/Đã duyệt|Báo xong/.test(p['Trạng thái'])).forEach((p) => ds.push({ ten: '🎫 ' + (p['Mô tả'] || p['Loại lỗi'] || p['Loại'] || ''), link: p['Loại'] === 'Setup cây nội thất' ? 'nb/noithat' : 'phieu', tt: /Báo xong/.test(p['Trạng thái']) ? 'xong' : /Đang/.test(p['Trạng thái']) ? 'dang' : 'chua', phu: p['Trạng thái'] === 'Bị trả lại' ? '↺ Trưởng bộ phận yêu cầu làm lại' + (p['Yêu cầu làm lại'] ? ': ' + p['Yêu cầu làm lại'] : '') : p['Mã phiếu'] + ' · ' + p['Trạng thái'] }));
    [].filter(() => false).forEach((x) => ds.push({ ten: '🥀 ' + x['Tên cây'] + ' · ' + x['Tình trạng'], link: 'batthuong/' + encodeURIComponent(G.maBT ? G.maBT(x) : ''), tt: 'dang', phu: 'Đang trao đổi với Trưởng bộ phận' }));
    return ds;
  };
  G.batDauViecNB = async (link, ten) => { await API.goi('ghi', { bang: 'GiaoViecNgay', dong: { 'Mã': G.ma('GV'), 'Ngày': hn(), 'Đội': 'Nội bộ', 'Nguồn': 'Nội bộ', 'Mã nguồn': link, 'Nội dung': ten, 'Người': S.u.ten, 'Giờ': API.bayGio(), 'Trạng thái': 'Đang làm' } }); bao('Đã bắt đầu ' + ten); };

  /* ---------- màn Kết thúc ca (Hiệp, Nghị) ---------- */
  async function manKetThucCa() {
    if (S.u.nhom !== 'Nhân viên nội bộ') return manXem();
    const m = G.khung('🌇 Kết thúc ca', `${G.thu()}, ${G.ngayVN(hn())} · ca kết thúc ${GIO_CA}`, '#/');
    const cu = (await G.doc('NgayLamViec', { 'Ngày': hn(), 'Loại': 'Kết thúc ca' })).find((x) => x['Người'] === S.u.ten);
    if (cu) { m.innerHTML = tomTat(cu) + `<p class="mo">Đã kết thúc ca lúc ${esc(String(cu['Giờ']).slice(11, 16))}. Cần sửa thì báo Trưởng bộ phận.</p>`; return; }
    const viec = await G.viecNoiBo(hn());
    const ps = (await G.doc('ViecPhatSinh', { 'Ngày': hn() })).filter((x) => (x['Người ghi'] || '') === S.u.ten);
    const daLam = viec.filter((x) => x.tt === 'xong'); const sot = viec.filter((x) => x.tt !== 'xong');
    const st = {}; sot.forEach((x, i) => { st[i] = { ly: '', xl: 'Làm tiếp ngày mai' }; });
    const ve = () => {
      const tomNgay = daLam.filter((x) => x.kl).map((x) => x.kl).join(' · ');
      m.innerHTML = `${tomNgay ? `<div class="the"><b>Hôm nay:</b> ${esc(tomNgay)}</div>` : ''}<div class="the the-xanh"><b>✅ Đã làm (${daLam.length})</b>${daLam.map((x) => `<div class="mo">• ${esc(x.ten)} · ${esc(x.phu)}</div>`).join('') || '<div class="mo">Chưa có</div>'}</div>
        <div class="the ${sot.length ? 'the-mo' : ''}"><b>⬜ Còn sót (${sot.length})</b>${sot.length ? '<div class="mo">Chọn lý do cho từng việc (bắt buộc).</div>' : '<div class="mo">Không sót việc nào.</div>'}
        ${sot.map((x, i) => `<div style="border-top:1px solid #E3E8E3;padding:8px 0"><b>${esc(x.ten)}</b>${x.phu ? `<div class="mo">${esc(x.phu)}</div>` : ''}
          <div class="chon boc">${LY_DO(x.link).map((l) => `<button type="button" data-i="${i}" data-ly="${l}" class="${st[i].ly === l ? 'dang' : ''}">${l}</button>`).join('')}</div>
          <div class="chon">${['Làm tiếp ngày mai', 'Bỏ'].map((k) => `<button type="button" data-i="${i}" data-xl="${k}" class="${st[i].xl === k ? 'dang' : ''}">${k}</button>`).join('')}</div></div>`).join('')}</div>
        <div class="the"><b>➕ Làm thêm (${ps.length})</b>${ps.map((x) => `<div class="mo">• ${esc(G.chuPS ? G.chuPS(x) : x['Mô tả'] || x['Nội dung'] || '')}</div>`).join('') || '<div class="mo">Việc phát sinh anh/chị ghi hôm nay sẽ hiện ở đây.</div>'}<button type="button" class="nut nho" id="themPS" style="margin-top:6px">＋ Thêm việc đã làm</button></div>
        <div class="the"><b>Ghi chú</b><div class="hang"><textarea id="gc" rows="3" placeholder="Ghi chú cho Trưởng bộ phận"></textarea></div><button type="button" class="nut nho" id="mic">🎤 Nói</button></div>
        <button class="nut chinh rong" id="gui">Gửi kết thúc ca</button>`;
      m.querySelectorAll('[data-ly]').forEach((b) => { b.onclick = () => { st[+b.dataset.i].ly = b.dataset.ly; ve(); }; });
      m.querySelectorAll('[data-xl]').forEach((b) => { b.onclick = () => { st[+b.dataset.i].xl = b.dataset.xl; ve(); }; });
      G.mic(m.querySelector('#mic'), m.querySelector('#gc')); const tps = m.querySelector('#themPS'); if (tps) tps.onclick = () => G.moViecKhac ? G.moViecKhac() : (location.hash = '#/phatsinh');
      m.querySelector('#gui').onclick = (e) => chay(async () => {
        const thieu = sot.filter((_, i) => !st[i].ly); if (thieu.length) throw new Error('Chọn lý do cho: ' + thieu.map((x) => x.ten).join(', '));
        const mai = G.congNgay(hn(), 1);
        const conSot = sot.map((x, i) => ({ viec: x.ten, link: x.link, ly: st[i].ly, xl: st[i].xl }));
        await API.goi('ghi', { bang: 'NgayLamViec', dong: { 'Ngày': hn(), 'Đội': 'Nội bộ', 'Người': S.u.ten, 'Loại': 'Kết thúc ca', 'Giờ': API.bayGio(), 'Đúng hạn': gioNay() <= GIO_CA ? 'Có' : 'Trễ',
          'Đã làm': JSON.stringify(daLam.map((x) => ({ viec: x.ten, gio: x.gio, ai: x.ai, kl: x.kl || '', anh: x.na || 0, link: x.link }))), 'Còn sót': JSON.stringify(conSot), 'Làm thêm': JSON.stringify(ps.map((x) => (G.chuPS ? G.chuPS(x) : x['Mô tả'] || x['Nội dung'] || ''))), 'Ghi chú': m.querySelector('#gc').value, 'Trạng thái': 'Chờ anh xem' } });
        const tiep = conSot.filter((x) => x.xl === 'Làm tiếp ngày mai' && !/^🎫/.test(x.viec || ''));
        if (tiep.length) await API.goi('ghiNhieu', { bang: 'HoanViec', dong: tiep.map((x) => ({ 'Mã': G.ma('HV'), 'Ngày': hn(), 'Đội': 'Nội bộ', 'Việc': x.viec, 'Liên kết': x.link, 'Lý do': x.ly, 'Ngày làm bù': mai, 'Người': S.u.ten })) });
        const gcV = m.querySelector('#gc') ? m.querySelector('#gc').value : ''; bao('Đã gửi · Trưởng bộ phận nhận thông báo'); location.hash = '#/';
        /* 0.4.9 mục 152: ảnh tóm tắt ca để gửi nhóm Zalo */ if (G.guiAnhCa) setTimeout(() => G.guiAnhCa({ daLam, conSot, them: ps.map((x) => (G.chuPS ? G.chuPS(x) : x['Mô tả'] || x['Nội dung'] || '')), gc: gcV }).catch((er) => bao(er.message, true)), 600);
      }, e.target);
    };
    ve();
  }
  const tomTat = (r) => {
    const da = json(r['Đã làm'], []); const sot = json(r['Còn sót'], []); const them = json(r['Làm thêm'], []);
    return `<div class="the the-xanh"><b>✅ Đã làm (${da.length})</b>${da.map((x) => `<div class="mo">• ${esc(x.viec)}${x.kl ? ' · <b>' + esc(x.kl) + '</b>' : ''}${x.gio ? ' · ' + esc(x.gio) : ''}${x.ai ? ' · ' + esc(x.ai) : ''}${x.anh && x.link ? ` · <a href="#/xemviec/${encodeURIComponent(x.link)}/${esc(r['Ngày'])}">📷 ${x.anh} ảnh</a>` : ''}</div>`).join('') || '<div class="mo">—</div>'}</div>
      <div class="the ${sot.length ? 'the-mo' : ''}"><b style="${sot.length ? 'color:var(--cam)' : ''}">⬜ Còn sót (${sot.length})</b>${sot.map((x) => `<div class="mo" style="color:var(--cam)">• ${esc(x.viec)} · ${esc(x.ly)} · ${esc(x.xl)}</div>`).join('') || '<div class="mo">Không sót việc nào</div>'}</div>
      ${them.length ? `<div class="the"><b>➕ Làm thêm (${them.length})</b>${them.map((x) => `<div class="mo">• ${esc(x)}</div>`).join('')}</div>` : ''}
      ${r['Ghi chú'] ? `<div class="the"><b>Ghi chú</b><div class="mo">${esc(r['Ghi chú'])}</div></div>` : ''}${r['Anh nhắn'] ? `<div class="the"><b>Trưởng bộ phận nhắn</b><div class="mo">${esc(r['Anh nhắn'])}</div></div>` : ''}`;
  };

  /* ---------- Trưởng bộ phận xem ngày của từng người ---------- */
  G.theNoiBo = async (ngay) => {
    const nb = (S.dm.nguoi || []).filter((x) => x.nhom === 'Nhân viên nội bộ').map((x) => x.ten);
    const ten = nb.length ? nb : ['Nguyễn Tấn Hiệp', 'Lê Hửu Nghị'];
    const kc = await G.doc('NgayLamViec', { 'Ngày': ngay, 'Loại': 'Kết thúc ca' }); const viec = await G.viecNoiBo(ngay); const nghi = G.nghiNB ? await G.nghiNB(ngay).catch(() => []) : []; const ngan = (t) => t.split(' ').pop(); const lamThay = ten.filter((t) => !nghi.includes(t)).map(ngan).join(', ');
    const xong = viec.filter((x) => x.tt === 'xong').length;
    return `<div class="the"><div class="hang"><h2 class="gian">Nội bộ · ${xong}/${viec.length} việc</h2><a class="nut nho" href="#/ketthucca/xem/${ngay}">Xem chi tiết ›</a></div>${ten.map((t) => { const r = kc.find((x) => x['Người'] === t);
      const sot = r ? json(r['Còn sót'], []).length : 0;
      return `<a class="muc" href="#/ketthucca/xem/${ngay}" style="color:inherit;text-decoration:none"><div class="gian"><b>${esc(t)}</b><div class="mo">${r ? `Kết thúc ca ${esc(String(r['Giờ']).slice(11, 16))} · ${json(r['Đã làm'], []).length} đã làm${sot ? ` · <span style="color:var(--cam)">${sot} còn sót</span>` : ''}` : nghi.includes(t) ? `<span style="color:var(--cam)">Nghỉ${lamThay ? ' · ' + esc(lamThay) + ' làm thay' : ''}</span>` : ngay === hn() && gioNay() <= GIO_CA ? 'Đang trong ca' : '<span style="color:var(--do)">Chưa kết thúc ca</span>'}</div></div>${r ? `<span class="chip ${r['Trạng thái'] === 'Đã xem' ? 'xanh' : 'cam'}">${esc(r['Trạng thái'])}</span>` : ''}</a>`; }).join('')}</div>`;
  };
  /* 0.28.2 (30/12): Trưởng bộ phận đánh dấu nội bộ nghỉ (kể cả cả hai cùng nghỉ) và ghi kết thúc ca thay — việc chưa làm có lý do "cả hai nghỉ" để lưu nhật ký */
  const NGUOI_THAY = 'Nội bộ (cả hai nghỉ)';
  const tnbGoc = G.theNoiBo;
  G.theNoiBo = async (ngay) => {
    const h = await tnbGoc(ngay); if (!G.laAnhVu()) return h;
    const nb = (S.dm.nguoi || []).filter((x) => x.nhom === 'Nhân viên nội bộ').map((x) => x.ten); const ten = nb.length ? nb : ['Nguyễn Tấn Hiệp', 'Lê Hửu Nghị'];
    const nghi = await G.nghiNB(ngay).catch(() => []); const kc = await G.doc('NgayLamViec', { 'Ngày': ngay, 'Loại': 'Kết thúc ca' }).catch(() => []);
    const daGhi = kc.find((x) => x['Người'] === NGUOI_THAY); const caHai = ten.every((t) => nghi.includes(t));
    return h + `<div class="the nb-nghi"><b>Nhân viên nội bộ nghỉ ${ngay === hn() ? 'hôm nay' : G.ngayVN(ngay)}</b><div class="mo">Bấm để đánh dấu nghỉ hoặc bỏ nghỉ.</div>
      <div class="chon boc" style="margin-top:6px">${ten.map((t) => `<button type="button" data-nbnghi="${esc(t)}" data-ngay="${ngay}" class="${nghi.includes(t) ? 'dang' : ''}">${nghi.includes(t) ? '✓ ' : ''}${esc(t.split(' ').pop())} nghỉ</button>`).join('')}</div>
      ${caHai ? (daGhi ? `<div class="mo" style="margin-top:6px">✓ Đã ghi kết thúc ca nội bộ lúc ${esc(String(daGhi['Giờ']).slice(11, 16))} · <a href="#/ketthucca/xem/${ngay}">Xem</a></div>`
        : `<a class="nut chinh rong" href="#/ketthucca/thay/${ngay}" style="margin-top:8px">🌇 Ghi kết thúc ca nội bộ (cả hai nghỉ)</a><div class="mo">Việc nào có người làm thì anh cập nhật như mọi khi. Việc chưa làm sẽ ghi "chưa thực hiện vì cả hai nhân viên nội bộ nghỉ".</div>`) : ''}</div>`;
  };
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-nbnghi]'); if (!b || !G.laAnhVu()) return; e.preventDefault();
    chay(async () => { const t = b.dataset.nbnghi; const ng = b.dataset.ngay || hn(); const nghi = await G.nghiNB(ng);
      if (nghi.includes(t)) await API.goi('xoa', { bang: 'NghiNoiBo', khoa: { 'Ngày': ng, 'Người': t } }); else await API.goi('ghi', { bang: 'NghiNoiBo', dong: { 'Ngày': ng, 'Người': t, 'Người ghi': '' } });
      bao(nghi.includes(t) ? `Đã bỏ nghỉ ${t.split(' ').pop()}` : `Đã ghi ${t.split(' ').pop()} nghỉ`); G.taiLai(); }, b); });

  async function manThay(ngay) {
    ngay = ngay || hn();
    const m = G.khung('🌇 Kết thúc ca nội bộ · cả hai nghỉ', `${G.thu(ngay)}, ${G.ngayVN(ngay)} · Trưởng bộ phận ghi`, '#/homnay');
    if (!G.laAnhVu()) { m.innerHTML = G.trong('Chỉ Trưởng bộ phận ghi được.'); return; }
    const kc = await G.doc('NgayLamViec', { 'Ngày': ngay, 'Loại': 'Kết thúc ca' }); const cu = kc.find((x) => x['Người'] === NGUOI_THAY);
    if (cu) { m.innerHTML = tomTat(cu) + `<p class="mo">Đã ghi lúc ${esc(String(cu['Giờ']).slice(11, 16))}.</p>`; return; }
    const viec = await G.viecNoiBo(ngay); const daLam = viec.filter((x) => x.tt === 'xong'); const sot = viec.filter((x) => x.tt !== 'xong');
    const LY0 = 'Cả hai nhân viên nội bộ nghỉ';
    const st = {}; sot.forEach((x, i) => { st[i] = { ly: LY0, xl: 'Bỏ' }; });
    const ve = () => {
      m.innerHTML = `<div class="the the-xanh"><b>✅ Đã làm (${daLam.length})</b>${daLam.map((x) => `<div class="mo">• ${esc(x.ten)} · ${esc(x.phu)}</div>`).join('') || '<div class="mo">Chưa có việc nào được cập nhật hôm nay</div>'}<div class="mo" style="margin-top:4px">Việc có người làm thì cập nhật ở mục Việc như mọi khi, rồi quay lại đây.</div></div>
        <div class="the ${sot.length ? 'the-mo' : ''}"><b>⬜ Chưa thực hiện (${sot.length})</b><div class="mo">Mặc định lý do "${LY0}". Đổi nếu khác.</div>
        ${sot.map((x, i) => `<div style="border-top:1px solid #E3E8E3;padding:8px 0"><b>${esc(x.ten)}</b>
          <div class="chon boc">${[LY0].concat(LY_DO(x.link)).map((l) => `<button type="button" data-i="${i}" data-ly="${esc(l)}" class="${st[i].ly === l ? 'dang' : ''}">${esc(l)}</button>`).join('')}</div>
          <div class="chon">${['Bỏ', 'Làm tiếp ngày mai'].map((k) => `<button type="button" data-i="${i}" data-xl="${k}" class="${st[i].xl === k ? 'dang' : ''}">${k}</button>`).join('')}</div></div>`).join('')}</div>
        <div class="the"><b>Ghi chú</b><textarea id="gc" rows="2" placeholder="Ví dụ: Hiệp nghỉ phép, Nghị nghỉ ốm"></textarea></div>
        <button class="nut chinh rong" id="gui">Lưu kết thúc ca nội bộ</button>`;
      m.querySelectorAll('[data-ly]').forEach((b) => { b.onclick = () => { st[+b.dataset.i].ly = b.dataset.ly; ve(); }; });
      m.querySelectorAll('[data-xl]').forEach((b) => { b.onclick = () => { st[+b.dataset.i].xl = b.dataset.xl; ve(); }; });
      m.querySelector('#gui').onclick = (e) => chay(async () => {
        const conSot = sot.map((x, i) => ({ viec: x.ten, link: x.link, ly: st[i].ly, xl: st[i].xl }));
        await API.goi('ghi', { bang: 'NgayLamViec', dong: { 'Ngày': ngay, 'Đội': 'Nội bộ', 'Người': NGUOI_THAY, 'Loại': 'Kết thúc ca', 'Giờ': API.bayGio(), 'Đúng hạn': 'Có',
          'Đã làm': JSON.stringify(daLam.map((x) => ({ viec: x.ten, gio: x.gio, ai: x.ai, kl: x.kl || '', anh: x.na || 0, link: x.link }))), 'Còn sót': JSON.stringify(conSot), 'Làm thêm': '[]', 'Ghi chú': m.querySelector('#gc').value, 'Trạng thái': 'Đã xem' } });
        const tiep = conSot.filter((x) => x.xl === 'Làm tiếp ngày mai' && !/^🎫/.test(x.viec || ''));
        if (tiep.length) await API.goi('ghiNhieu', { bang: 'HoanViec', dong: tiep.map((x) => ({ 'Mã': G.ma('HV'), 'Ngày': ngay, 'Đội': 'Nội bộ', 'Việc': x.viec, 'Liên kết': x.link, 'Lý do': x.ly, 'Ngày làm bù': G.congNgay(ngay, 1), 'Người': S.u.ten })) });
        bao('Đã lưu kết thúc ca nội bộ'); location.hash = '#/ketthucca/xem/' + ngay;
      }, e.target);
    };
    ve();
  }
  async function manXem(ngay) {
    ngay = ngay || hn();
    const m = G.khung('Một ngày của nội bộ', `${G.thu(ngay)}, ${G.ngayVN(ngay)}`, '#/homnay');
    const kc = await G.doc('NgayLamViec', { 'Ngày': ngay, 'Loại': 'Kết thúc ca' });
    m.innerHTML = `<div class="hang" style="margin-bottom:10px"><input type="date" id="ng" value="${ngay}" max="${hn()}" style="max-width:180px"></div>` + (kc.length ? kc.map((r, i) => `<div class="the"><div class="hang"><h2 class="gian">${esc(r['Người'])}</h2><span class="mo">Kết thúc ca ${esc(String(r['Giờ']).slice(11, 16))}${r['Đúng hạn'] === 'Trễ' ? ' · trễ' : ''}</span><span class="chip ${r['Trạng thái'] === 'Đã xem' ? 'xanh' : 'cam'}" style="margin-left:6px">${esc(r['Trạng thái'] || '')}</span></div>${tomTat(r)}
      ${G.laAnhVu() && r['Trạng thái'] !== 'Đã xem' ? `<div class="hang"><input id="nhan${i}" placeholder="Nhắn lại (không bắt buộc)"><button class="nut chinh nho" data-xem="${i}">✓ Đã xem</button></div>` : ''}</div>`).join('') : G.trong('Chưa ai kết thúc ca ngày này.'));
    m.querySelector('#ng').onchange = (e) => { if (e.target.value) location.hash = '#/ketthucca/xem/' + e.target.value; };
    m.querySelectorAll('[data-xem]').forEach((b) => { b.onclick = () => chay(async () => { const r = kc[+b.dataset.xem];
      await API.goi('sua', { bang: 'NgayLamViec', khoa: { 'Ngày': r['Ngày'], 'Loại': 'Kết thúc ca', 'Người': r['Người'] }, doi: { 'Trạng thái': 'Đã xem', 'Anh nhắn': m.querySelector('#nhan' + b.dataset.xem).value } }); bao('Đã xem'); G.taiLai(); }, b); });
  }
  G.man.ketthucca = { an: true, thay: true, fn: (a, b) => (a === 'xem' ? manXem(b) : a === 'thay' ? manThay(b) : manKetThucCa()) };

  /* chèn thẻ Nội bộ vào "Hôm nay toàn bộ phận" */
  const homGoc = G.man.homnay.fn;
  G.man.homnay = Object.assign(G.man.homnay, { fn: async (x) => {
    await homGoc(x); if (x === 'mai' || !G.laAnhVu()) return;
    const m = document.getElementById('noiDung'); if (!m) return;
    try { m.insertAdjacentHTML('beforeend', await G.theNoiBo(hn())); } catch (e) { console.error(e); }
  } });

  /* chuông: nhắc 17:15 cho nội bộ, 17:45 báo Trưởng bộ phận */
  const chuong = G.dsChuong;
  G.dsChuong = async () => {
    const out = await chuong(); try {
      const g = gioNay(); if (g < '17:15') return out;
      const kc = await G.doc('NgayLamViec', { 'Ngày': hn(), 'Loại': 'Kết thúc ca' });
      if (S.u.nhom === 'Nhân viên nội bộ' && !kc.some((x) => x['Người'] === S.u.ten)) out.push({ ten: '🌇 Sắp hết ca ' + GIO_CA + ': bấm Kết thúc ca', phu: 'Xem đã làm gì, còn sót gì', link: 'ketthucca' });
      if (G.laAnhVu()) {
        kc.filter((x) => x['Trạng thái'] !== 'Đã xem').forEach((x) => out.push({ ten: '🌇 ' + x['Người'] + ' đã kết thúc ca', phu: json(x['Còn sót'], []).length + ' việc còn sót', link: 'ketthucca/xem/' + hn() }));
        if (g >= '17:45') { const nghi = await G.nghiNB().catch(() => []); ['Nguyễn Tấn Hiệp', 'Lê Hửu Nghị'].filter((t) => !nghi.includes(t) && !kc.some((x) => x['Người'] === t)).forEach((t) => out.push({ ten: '🔴 ' + t + ' chưa kết thúc ca', phu: 'Quá ' + GIO_CA, link: 'ketthucca/xem/' + hn() })); }
      }
    } catch (e) { /* bỏ qua */ } return out;
  };
})();
