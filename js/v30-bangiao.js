/* GreenLog 0.28.4 (31/12/2026) – Bàn giao ca nội bộ (không bắt buộc)
   - Tại màn mỗi việc nội bộ (#/nb/...): nút "📝 Bàn giao ca sau" — mô tả (gõ hoặc nói) + tối đa 3 ảnh, giao cho bạn còn lại (đổi được).
   - Người ca sau: thẻ "Bàn giao cho bạn" trên Hôm nay + đầu màn việc đó → "Đã nhận" → "Đã làm theo bàn giao".
   - Sổ bàn giao (#/bangiao, #/bangiao/<việc>): tìm chữ, lọc việc / người / trạng thái. Một bảng duy nhất: BanGiao.
   - Hôm người được giao nghỉ (NghiNoiBo) thì bàn giao hiện cho Trưởng bộ phận. */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay, bao } = G;
  const hn = () => API.ngay();
  const VIEC = { bien: 'Vệ sinh bãi biển', ktbien: 'Kiểm tra bãi biển', vuonrau: 'Chăm sóc Vị Garden', thuhoach: 'Thu hoạch Vị Garden', noithat: 'Cây nội thất',
    vuonuomnt: 'Vườn ươm nội thất', rac: 'Thu gom rác hữu cơ, ủ compost', compost: 'Phân compost', may: 'Máy sàng cát', hangrao: 'Rác bên kia hàng rào' };
  const TT = { cho: 'Chờ nhận', nhan: 'Đã nhận', lam: 'Đã làm' };
  const laNB = () => S.u && (S.u.nhom === 'Nhân viên nội bộ' || G.laAnhVu());
  const nguoiNB = () => { const ds = (S.dm.nguoi || []).filter((x) => x.nhom === 'Nhân viên nội bộ').map((x) => x.ten); return ds.length ? ds : ['Nguyễn Tấn Hiệp', 'Lê Hửu Nghị']; };
  const ngan = (t) => String(t || '').split(' ').pop();
  const docTatCa = () => G.doc('BanGiao').catch(() => []);
  const mo = (x) => x['Trạng thái'] !== TT.lam;
  /* bàn giao "của tôi": giao cho tôi; Trưởng bộ phận nhận thay khi người được giao nghỉ hôm nay */
  const cuaToi = async (ds) => { const nghi = G.nghiNB ? await G.nghiNB().catch(() => []) : [];
    return ds.filter((x) => mo(x) && (x['Giao cho'] === S.u.ten || (G.laAnhVu() && (x['Giao cho'] === 'Trưởng bộ phận' || nghi.includes(x['Giao cho']))))); };

  const anhHTML = (v) => (v && G.xemAnh ? `<div class="hang" style="gap:4px;flex-wrap:wrap;margin-top:4px">${G.xemAnh(v)}</div>` : '');
  const gioN = (g) => (g ? `${G.ngayVN(String(g).slice(0, 10)).slice(0, 5)} ${String(g).slice(11, 16)}` : '');
  const motDong = (x, nut) => `<div class="bg-dong" style="padding:8px 0;border-bottom:1px solid var(--vien2,#E7ECE6)">
    <div class="hang" style="gap:6px"><b class="gian">${esc(x['Tên việc'] || VIEC[x['Việc']] || x['Việc'])}</b><span class="chip ${x['Trạng thái'] === TT.lam ? 'xanh' : x['Trạng thái'] === TT.nhan ? '' : 'cam'}">${esc(x['Trạng thái'])}</span></div>
    <div class="mo">${esc(ngan(x['Người giao']))} giao ${esc(gioN(x['Giờ giao']))} → ${esc(x['Giao cho'] === 'Trưởng bộ phận' ? 'Trưởng bộ phận' : ngan(x['Giao cho']))}${x['Giờ nhận'] ? ` · ${esc(ngan(x['Người nhận']))} nhận ${esc(gioN(x['Giờ nhận']))}` : ''}${x['Giờ làm'] ? ` · làm xong ${esc(gioN(x['Giờ làm']))}` : ''}</div>
    <div style="margin-top:4px;white-space:pre-wrap">${esc(x['Nội dung'])}</div>${anhHTML(x['Ảnh'])}
    ${x['Kết quả'] || x['Ảnh kết quả'] ? `<div class="mo" style="margin-top:4px">↳ Kết quả: ${esc(x['Kết quả'] || '')}</div>${anhHTML(x['Ảnh kết quả'])}` : ''}
    ${nut ? `<div class="hang" style="gap:6px;margin-top:6px">${x['Trạng thái'] === TT.cho ? `<button type="button" class="nut nho chinh" data-bgnhan="${esc(x['Mã'])}">✓ Đã nhận</button>` : ''}${x['Trạng thái'] === TT.nhan ? `<button type="button" class="nut nho chinh" data-bglam="${esc(x['Mã'])}">✓ Đã làm theo bàn giao</button>` : ''}</div>` : ''}</div>`;

  /* ---------- giao ---------- */
  G.banGiaoMoi = (viec, sau) => {
    const ten = VIEC[viec] || viec; const ban = nguoiNB().filter((t) => t !== S.u.ten); const mac = ban[0] || 'Trưởng bộ phận';
    G.hop('📝 Bàn giao ca sau · ' + ten, `<p class="mo" style="margin-top:0">Ghi rõ đang làm tới đâu, ở chỗ nào, ca sau cần làm gì. Ví dụ: "Đang ủ ở đống góc trái gần vòi nước, mai đổ tiếp vào đống này".</p>
      <label class="o"><span>Nội dung bàn giao *</span><textarea id="bgND" rows="4" placeholder="Mô tả việc cần bàn giao"></textarea></label><button type="button" class="nut nho mic" id="bgMic">🎤 Nói</button>
      <div class="buoc" style="margin-top:10px"><span>📷</span>Ảnh hiện trạng (không bắt buộc, tối đa 3)</div><div id="bgAnh"></div>
      <div class="mo" style="margin-top:10px">Giao cho</div><div class="chon boc">${ban.concat(['Trưởng bộ phận']).map((t) => `<button type="button" data-bgai="${esc(t)}" class="${t === mac ? 'dang' : ''}">${esc(t === 'Trưởng bộ phận' ? t : ngan(t))}</button>`).join('')}</div>
      <button class="nut chinh rong" id="bgLuu" style="margin-top:12px">Gửi bàn giao</button>`, (o, dong) => {
      let ai = mac; const nd = o.querySelector('#bgND'); if (G.mic) G.mic(o.querySelector('#bgMic'), nd);
      const anh = G.oAnh(o.querySelector('#bgAnh'), { toiDa: 3 });
      o.querySelectorAll('[data-bgai]').forEach((b) => { b.onclick = () => { ai = b.dataset.bgai; o.querySelectorAll('[data-bgai]').forEach((x) => x.classList.toggle('dang', x === b)); }; });
      o.querySelector('#bgLuu').onclick = (e) => chay(async () => {
        const v = nd.value.trim(); if (!v) throw new Error('Nhập nội dung bàn giao');
        await API.goi('ghi', { bang: 'BanGiao', dong: { 'Mã': G.ma('BG'), 'Ngày': hn(), 'Việc': viec, 'Tên việc': ten, 'Người giao': S.u.ten, 'Giờ giao': API.bayGio(),
          'Giao cho': ai, 'Nội dung': v, 'Ảnh': anh.ds(), 'Trạng thái': TT.cho } });
        dong(); bao(`Đã bàn giao cho ${ai === 'Trưởng bộ phận' ? ai : ngan(ai)}`); if (sau) sau(); else G.taiLai();
      }, e.target);
    });
  };

  /* ---------- nhận / làm ---------- */
  const suaBG = (ma, doi) => API.goi('sua', { bang: 'BanGiao', khoa: { 'Mã': ma }, doi });
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-bgnhan],[data-bglam],[data-bgmoi]'); if (!t) return; e.preventDefault();
    if (t.dataset.bgmoi) return G.banGiaoMoi(t.dataset.bgmoi);
    if (t.dataset.bgnhan) return chay(async () => { await suaBG(t.dataset.bgnhan, { 'Trạng thái': TT.nhan, 'Người nhận': S.u.ten, 'Giờ nhận': API.bayGio() }); bao('Đã nhận bàn giao'); G.taiLai(); }, t);
    if (t.dataset.bglam) G.hop('✓ Đã làm theo bàn giao', `<label class="o"><span>Kết quả (không bắt buộc)</span><textarea id="bgKQ" rows="2" placeholder="Ví dụ: đã đổ thêm 25 kg vào đống góc trái"></textarea></label><button type="button" class="nut nho mic" id="bgMic2">🎤 Nói</button>
        <div class="buoc" style="margin-top:10px"><span>📷</span>Ảnh sau khi làm (không bắt buộc)</div><div id="bgAnh2"></div><button class="nut chinh rong" id="bgOk" style="margin-top:12px">Xác nhận đã làm</button>`, (o, dong) => {
      const kq = o.querySelector('#bgKQ'); if (G.mic) G.mic(o.querySelector('#bgMic2'), kq); const anh = G.oAnh(o.querySelector('#bgAnh2'), { toiDa: 3 });
      o.querySelector('#bgOk').onclick = (ev) => chay(async () => {
        const doi = { 'Trạng thái': TT.lam, 'Giờ làm': API.bayGio(), 'Kết quả': kq.value.trim(), 'Ảnh kết quả': anh.ds() };
        const cu = (await docTatCa()).find((x) => x['Mã'] === t.dataset.bglam); if (cu && !cu['Giờ nhận']) Object.assign(doi, { 'Người nhận': S.u.ten, 'Giờ nhận': API.bayGio() });
        await suaBG(t.dataset.bglam, doi); dong(); bao('Đã ghi làm theo bàn giao'); G.taiLai(); }, ev.target);
    });
  });

  /* ---------- thẻ đầu màn việc nội bộ ---------- */
  let dangVe = false;
  async function theViec() {
    const mm = /^#\/nb\/([a-z]+)/.exec(location.hash); if (!mm || !VIEC[mm[1]] || !laNB() || dangVe) return;
    const m = document.getElementById('noiDung'); if (!m || m.querySelector('.bg-the') || !m.children.length) return;
    dangVe = true;
    try {
      const k = mm[1]; const ds = (await docTatCa()).filter((x) => x['Việc'] === k); const cho = (await cuaToi(ds));
      const khac = ds.filter((x) => mo(x) && !cho.includes(x)); const n = ds.length;
      if (m.querySelector('.bg-the') || !location.hash.startsWith('#/nb/' + k)) return;
      m.insertAdjacentHTML('afterbegin', `<div class="the bg-the" style="${cho.length ? 'background:#FFF8E6;border:1px solid #E3B341' : ''}">
        ${cho.length ? `<b>📝 Bàn giao cho bạn (${cho.length})</b>${cho.map((x) => motDong(x, true)).join('')}` : ''}
        ${khac.length ? `<div class="mo" style="margin-top:${cho.length ? 8 : 0}px">Đang chờ người khác nhận: ${khac.map((x) => `${esc(ngan(x['Người giao']))} → ${esc(x['Giao cho'] === 'Trưởng bộ phận' ? 'Trưởng bộ phận' : ngan(x['Giao cho']))} (${esc(x['Trạng thái'].toLowerCase())})`).join('; ')}</div>` : ''}
        <div class="hang" style="gap:8px;margin-top:${cho.length || khac.length ? 8 : 0}px"><button type="button" class="nut rong" data-bgmoi="${k}">📝 Bàn giao ca sau</button>${n ? `<a class="nut nho" href="#/bangiao/${k}">Lịch sử (${n})</a>` : ''}</div></div>`);
    } finally { dangVe = false; }
  }
  new MutationObserver(() => { if (/^#\/nb\//.test(location.hash)) setTimeout(theViec, 250); }).observe(document.documentElement, { childList: true, subtree: true });

  /* ---------- Hôm nay của nhân viên nội bộ ---------- */
  const hnm = G.manHomNayMoi;
  if (hnm) G.manHomNayMoi = async (...a) => { const r = await hnm(...a);
    try { if (S.u.nhom !== 'Nhân viên nội bộ') return r; const cho = await cuaToi(await docTatCa()); const m = document.getElementById('noiDung');
      if (cho.length && m && !m.querySelector('.bg-hn')) m.insertAdjacentHTML('afterbegin', `<div class="the bg-hn" style="background:#FFF8E6;border:1px solid #E3B341"><b>📝 Bàn giao cho bạn (${cho.length})</b>${cho.map((x) => motDong(x, true)).join('')}<a class="nut nho" href="#/bangiao" style="margin-top:6px">Sổ bàn giao</a></div>`);
    } catch (e) { /* bỏ qua */ }
    return r; };

  /* ---------- Trưởng bộ phận: dòng tóm tắt trên thẻ Nội bộ ---------- */
  const tnb = G.theNoiBo;
  if (tnb) G.theNoiBo = async (ngay) => { const h = await tnb(ngay); if (!G.laAnhVu()) return h;
    const ds = (await docTatCa()).filter(mo); if (!ds.length) return h; const toi = await cuaToi(ds);
    return h + `<div class="the bg-tbp"><b>📝 Bàn giao nội bộ đang mở (${ds.length})</b>${(toi.length ? toi : []).map((x) => motDong(x, true)).join('')}
      <div class="mo" style="margin-top:4px">${ds.filter((x) => !toi.includes(x)).map((x) => `${esc(x['Tên việc'])}: ${esc(ngan(x['Người giao']))} → ${esc(ngan(x['Giao cho']))} · ${esc(x['Trạng thái'].toLowerCase())}`).join('<br>')}</div><a class="nut nho" href="#/bangiao" style="margin-top:6px">Sổ bàn giao</a></div>`; };

  /* ---------- Sổ bàn giao ---------- */
  G.man.bangiao = { ten: 'Sổ bàn giao', bt: '📝', nhom: 'Việc hằng ngày', ph: 'noibo', fn: async (viec) => {
    const m = G.khung('📝 Sổ bàn giao' + (viec && VIEC[viec] ? ' · ' + VIEC[viec] : ''), 'Bàn giao ca giữa nhân viên nội bộ', viec ? '#/nb/' + viec : '#/viec');
    const ds = (await docTatCa()).sort((a, b) => String(b['Giờ giao'] || '').localeCompare(String(a['Giờ giao'] || '')));
    const st = { q: '', viec: viec && VIEC[viec] ? viec : '', ai: '', tt: '' };
    const ve = () => {
      const q = st.q.toLowerCase(); const loc = ds.filter((x) => (!st.viec || x['Việc'] === st.viec) && (!st.tt || x['Trạng thái'] === st.tt)
        && (!st.ai || x['Người giao'] === st.ai || x['Giao cho'] === st.ai || x['Người nhận'] === st.ai)
        && (!q || [x['Nội dung'], x['Kết quả'], x['Tên việc']].join(' ').toLowerCase().includes(q)));
      const viecCo = [...new Set(ds.map((x) => x['Việc']))];
      m.querySelector('#bgDS').innerHTML = loc.map((x) => motDong(x, (x['Giao cho'] === S.u.ten || G.laAnhVu()) && mo(x))).join('') || G.trong('Chưa có bàn giao nào');
      m.querySelector('#bgLoc').innerHTML = `<div class="chon boc">${[''].concat(viecCo).map((k) => `<button type="button" data-lv="${k}" class="${st.viec === k ? 'dang' : ''}">${k ? esc(VIEC[k] || k) : 'Tất cả việc'}</button>`).join('')}</div>
        <div class="chon boc">${['', TT.cho, TT.nhan, TT.lam].map((k) => `<button type="button" data-lt="${k}" class="${st.tt === k ? 'dang' : ''}">${k || 'Mọi trạng thái'}</button>`).join('')}</div>
        <div class="chon boc">${[''].concat(nguoiNB()).map((k) => `<button type="button" data-la="${esc(k)}" class="${st.ai === k ? 'dang' : ''}">${k ? esc(ngan(k)) : 'Mọi người'}</button>`).join('')}</div>`;
      m.querySelectorAll('[data-lv]').forEach((b) => { b.onclick = () => { st.viec = b.dataset.lv; ve(); }; });
      m.querySelectorAll('[data-lt]').forEach((b) => { b.onclick = () => { st.tt = b.dataset.lt; ve(); }; });
      m.querySelectorAll('[data-la]').forEach((b) => { b.onclick = () => { st.ai = b.dataset.la; ve(); }; });
    };
    m.innerHTML = `<div class="the"><input id="bgQ" type="search" placeholder="Tìm trong nội dung bàn giao, ví dụ: đống, Residences…"><div id="bgLoc" style="margin-top:6px"></div></div><div class="the" id="bgDS"></div>`;
    m.querySelector('#bgQ').oninput = (e) => { st.q = e.target.value.trim(); ve(); };
    ve();
  } };
})();
