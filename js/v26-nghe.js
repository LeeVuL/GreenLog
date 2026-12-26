/* GreenLog 0.26 – 26/12: bé Mầm đọc báo cáo ngày hôm trước bằng giọng nói (nghe khi chạy xe).
   Cùng nội dung báo cáo 8h gửi Zalo. Nghe lúc nào cũng được: nút 🎧 trên màn đầu, trong Mầm, hoặc lối tắt #/nghe. */
(function () {
  const G = window.GL; const S = G.S; const API = window.GL_API; const { esc, bao } = G;
  const duoc = () => !!S.u && (G.laAnhVu() || S.u.nhom === 'Quản lý nhà thầu');
  const hn = () => API.ngay();
  const homQua = () => G.congNgay(hn(), -1);
  const NHO = {};
  const vn = (d) => String(d).slice(8, 10) + '/' + String(d).slice(5, 7);

  /* chữ báo cáo → câu đọc tự nhiên: bỏ biểu tượng, đọc số, ngày, đơn vị */
  const SO = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  function chuoiDoc(t) {
    return String(t || '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{25A0}-\u{25FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, '')
      .replace(/[•▪︎·|]/g, ', ').replace(/→/g, ' sang ').replace(/[–—]/g, ' đến ')
      .replace(/(\d{1,2})\/(\d{1,2})\/(\d{4})/g, 'ngày $1 tháng $2 năm $3').replace(/(ngày|đến|từ|hạn|trước|sau|lúc|kỳ|đi|đến)\s+(\d{1,2})\/(\d{1,2})\b/gi, '$1 ngày $2 tháng $3').replace(/\b(\d+(?:,\d+)?)\/(\d+(?:,\d+)?)\b/g, '$1 trên $2')
      .replace(/(\d+),(\d+)/g, '$1 phẩy $2').replace(/(\d+)\s*%/g, '$1 phần trăm')
      .replace(/(\d+)\s*m³/g, '$1 mét khối').replace(/(\d+)\s*m²/g, '$1 mét vuông').replace(/(\d+)\s*kg\b/g, '$1 ki lô gam').replace(/(\d+)\s*L\b/g, '$1 lít')
      .replace(/(\d{1,2}):(\d{2})/g, (m, h, p) => `${+h} giờ${+p ? ' ' + +p : ''}`)
      .replace(/\bTBP\b/g, 'Trưởng bộ phận').replace(/\bKH\b/g, 'kế hoạch').replace(/\bV(\d{1,2})\b/g, 'villa $1').replace(/\bSOP\b/g, 'ét o pê')
      .replace(/\b0(\d)\b/g, (m, d) => SO[+d])
      .replace(/\*+/g, '').replace(/\s*,(\s*,)+/g, ',').replace(/[ \t]+/g, ' ').replace(/\s+,/g, ',').replace(/^[,.\s]+/, '').trim();
  }
  /* chia câu ngắn: trình duyệt hay ngắt khi một câu đọc quá dài */
  function chiaCau(ds) {
    const out = [];
    ds.forEach((t) => String(t).split('\n').forEach((dong) => {
      const c = chuoiDoc(dong); if (!c || /^[,.\s]+$/.test(c)) return;
      c.split(/(?<=[^\d\s][.;!?])\s+/).forEach((x) => { while (x.length > 220) { const i = x.lastIndexOf(',', 220); const k = i > 60 ? i + 1 : 220; out.push(x.slice(0, k)); x = x.slice(k); } if (x.trim()) out.push(x.trim()); });
    }));
    return out;
  }
  /* 0.26.7: ưu tiên giọng anh đã chọn → giọng nâng cao (Enhanced/Premium/Nâng cao) → giọng tự nhiên → giọng tiếng Việt bất kỳ */
  const dsViet = () => ((window.speechSynthesis && speechSynthesis.getVoices()) || []).filter((v) => /^vi(-|_|$)/i.test(v.lang));
  const tot = (v) => /Enhanced|Premium|Nâng cao|Cao cấp|Natural|Neural|Online|Google/i.test(v.name);
  const giongViet = () => { const ds = dsViet(); let chon = ''; try { chon = localStorage.getItem('gl_ngheGiong') || ''; } catch (e) { /* bỏ qua */ }
    return ds.find((v) => v.voiceURI === chon || v.name === chon) || ds.find((v) => /Enhanced|Premium|Nâng cao|Cao cấp/i.test(v.name)) || ds.find(tot) || ds[0] || null; };

  const DOC = { ds: [], i: 0, chay: false, toc: 0.95 };
  try { DOC.toc = +localStorage.getItem('gl_ngheToc') || 0.95; } catch (e) { /* bỏ qua */ }
  function docTiep(capNhat) {
    if (!DOC.chay || DOC.i >= DOC.ds.length) { DOC.chay = false; capNhat(); return; }
    const u = new SpeechSynthesisUtterance(DOC.ds[DOC.i]); const g = giongViet(); if (g) u.voice = g; u.lang = 'vi-VN'; u.rate = DOC.toc;
    u.onend = () => { if (!DOC.chay) return; DOC.i++; capNhat(); docTiep(capNhat); };
    u.onerror = (e) => { if (e.error === 'interrupted' || e.error === 'canceled') return; DOC.chay = false; capNhat(); bao('Máy không đọc được: ' + (e.error || ''), true); };
    speechSynthesis.speak(u);
  }
  const dung = () => { DOC.chay = false; try { speechSynthesis.cancel(); } catch (e) { /* bỏ qua */ } };

  async function layBaoCao(ngay, moi) {
    if (!moi && NHO[ngay] && Date.now() - NHO[ngay].t < 10 * 60e3) return NHO[ngay].v;
    const lk = 'gl_bcn_' + ngay + '_' + (S.u && S.u.nhom);
    if (!moi) { try { const c = JSON.parse(localStorage.getItem(lk) || 'null'); if (c && c.v && c.v.length) { NHO[ngay] = { t: Date.now(), v: c.v }; return c.v; } } catch (e) { /* bỏ qua */ } }
    const r = await API.goi('baoCao.ngay', { ngay, moi: !!moi });
    const v = (r && r.ds) || []; NHO[ngay] = { t: Date.now(), v }; try { if (v.length) localStorage.setItem(lk, JSON.stringify({ v })); } catch (e) { /* bỏ qua */ } return v;
  }

  G.man.nghe = { ten: 'Nghe báo cáo hôm qua', bt: '🎧', ic: 'tro_ly', nhom: 'Báo cáo', ph: duoc, fn: async (ngay) => {
    dung();
    if (!duoc()) { const m = G.khung('Không có quyền', '', '#/'); m.innerHTML = '<div class="the mo">Chỉ Trưởng bộ phận và Quản lý nhà thầu.</div>'; return; }
    ngay = /^\d{4}-\d{2}-\d{2}$/.test(ngay || '') ? ngay : homQua();
    const m = G.khung('🎧 Nghe báo cáo', 'Bé Mầm đọc báo cáo ngày ' + G.ngayVN(ngay), '#/');
    if (!window.speechSynthesis) { m.innerHTML = '<div class="the mo">Trình duyệt này không đọc được bằng giọng nói. Mở bằng Chrome trên điện thoại.</div>'; return; }
    m.innerHTML = '<div class="the mo">Bé Mầm đang lấy báo cáo… Sau 6:00 sáng máy chủ đã tính sẵn nên mở là có; trước đó lần đầu có thể mất 1–2 phút.</div>';
    let ds;
    try { ds = await layBaoCao(ngay); } catch (e) { m.innerHTML = `<div class="the mo">Chưa lấy được báo cáo: ${esc(e.message)}</div>`; return; }
    if (!document.body.contains(m)) return;
    DOC.ds = [`Chào ${S.u.nhom === 'Trưởng bộ phận' ? 'anh' : 'anh ' + String(S.u.ten || '').split(' ').pop()}, bé Mầm báo cáo kết quả công việc ngày ${+ngay.slice(8, 10)} tháng ${+ngay.slice(5, 7)}.`].concat(chiaCau(ds)).concat(['Hết báo cáo. Chúc anh một ngày làm việc tốt.']); DOC.i = 0;
    const truoc = G.congNgay(ngay, -1); const sau = G.congNgay(ngay, 1);
    m.innerHTML = `<div class="the nghe-the" style="text-align:center">
        <div style="font-size:52px;line-height:1">🌱</div><div id="ngheTT" class="mo" style="margin:6px 0 12px"></div>
        <button class="nut chinh" id="ngheChay" style="min-height:72px;min-width:72%;font-size:22px">▶ Nghe</button>
        <div class="nhom-nut" style="justify-content:center;margin-top:12px"><button class="nut" id="ngheLui">⏮ Câu trước</button><button class="nut" id="ngheDung">⏹ Dừng</button><button class="nut" id="ngheToi">Câu sau ⏭</button></div>
        <div class="hang" style="justify-content:center;gap:6px;margin-top:12px"><span class="mo">Tốc độ</span>${[0.85, 0.95, 1.1, 1.25].map((t) => `<button class="nut nho${DOC.toc === t ? ' chinh' : ''}" data-toc="${t}">${String(t).replace('.', ',')}×</button>`).join('')}</div>
        <div class="hang" style="justify-content:center;gap:6px;margin-top:10px;flex-wrap:wrap"><span class="mo">Giọng</span><select id="ngheGiong" style="max-width:220px"></select><button class="nut nho" id="ngheThu">▶ Nghe thử</button></div>
        <p class="mo" id="ngheGoiY" style="font-size:12.5px;margin:8px 0 0"></p></div>
      <div class="hang" style="gap:6px;justify-content:center;margin:8px 0"><a class="nut nho" href="#/nghe/${truoc}">‹ ${esc(vn(truoc))}</a>${sau < hn() ? `<a class="nut nho" href="#/nghe/${sau}">${esc(vn(sau))} ›</a>` : ''}<button class="nut nho" id="ngheMoi">↻ Lấy lại</button></div>
      <details class="the"><summary><b>Xem chữ báo cáo</b></summary><div style="white-space:pre-wrap;font-size:14px;margin-top:8px">${esc(ds.join('\n\n'))}</div></details>
      <p class="mo" style="font-size:12.5px">Mẹo: thêm lối tắt <b>${esc(location.origin + location.pathname)}#/nghe</b> ra màn hình điện thoại để mở là nghe ngay. Khi đang đọc, giữ màn hình mở để máy không ngắt tiếng.</p>`;
    const capNhat = () => { const tt = m.querySelector('#ngheTT'); if (!tt) return; tt.textContent = DOC.chay ? `Đang đọc ${Math.min(DOC.i + 1, DOC.ds.length)}/${DOC.ds.length}` : DOC.i >= DOC.ds.length ? 'Đã đọc xong' : DOC.i ? `Tạm dừng ở câu ${DOC.i + 1}/${DOC.ds.length}` : `${DOC.ds.length} câu · khoảng ${Math.max(1, Math.round(DOC.ds.join(' ').split(/\s+/).length / 150 / DOC.toc))} phút`;
      m.querySelector('#ngheChay').textContent = DOC.chay ? '⏸ Tạm dừng' : DOC.i && DOC.i < DOC.ds.length ? '▶ Nghe tiếp' : '▶ Nghe'; };
    m.querySelector('#ngheChay').onclick = () => { if (DOC.chay) { dung(); capNhat(); return; } if (DOC.i >= DOC.ds.length) DOC.i = 0; DOC.chay = true; speechSynthesis.cancel(); capNhat(); docTiep(capNhat); };
    m.querySelector('#ngheDung').onclick = () => { dung(); DOC.i = 0; capNhat(); };
    const nhay = (d) => { const dang = DOC.chay; dung(); DOC.i = Math.max(0, Math.min(DOC.ds.length - 1, DOC.i + d)); if (dang) { DOC.chay = true; docTiep(capNhat); } capNhat(); };
    m.querySelector('#ngheLui').onclick = () => nhay(-1); m.querySelector('#ngheToi').onclick = () => nhay(1);
    m.querySelectorAll('[data-toc]').forEach((b) => { b.onclick = () => { DOC.toc = +b.dataset.toc; try { localStorage.setItem('gl_ngheToc', String(DOC.toc)); } catch (e) { /* bỏ qua */ } m.querySelectorAll('[data-toc]').forEach((y) => y.classList.toggle('chinh', y === b)); if (DOC.chay) { dung(); DOC.chay = true; docTiep(capNhat); } capNhat(); }; });
    m.querySelector('#ngheMoi').onclick = () => G.chay(async () => { delete NHO[ngay]; bao('Đang tính lại báo cáo, khoảng 1–2 phút…'); await layBaoCao(ngay, true); G.taiLai(); }, m.querySelector('#ngheMoi'));
    const veGiong = () => { const sel = m.querySelector('#ngheGiong'); if (!sel) return; const ds = dsViet(); const g = giongViet();
      sel.innerHTML = ds.length ? ds.map((v) => `<option value="${esc(v.voiceURI)}"${g && v.voiceURI === g.voiceURI ? ' selected' : ''}>${esc(v.name)}${tot(v) ? ' ⭐' : ''}</option>`).join('') : '<option>Máy chưa có giọng tiếng Việt</option>';
      const goiY = m.querySelector('#ngheGoiY'); const ios = /iPhone|iPad/i.test(navigator.userAgent);
      if (goiY) goiY.innerHTML = !ds.length ? 'Máy chưa có giọng tiếng Việt. ' + (ios ? 'Vào Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → Tiếng Việt, tải giọng về.' : 'Vào Cài đặt → Chuyển văn bản thành giọng nói → tải tiếng Việt.')
        : ds.some((v) => /Enhanced|Premium|Nâng cao|Cao cấp/i.test(v.name)) ? 'Giọng có ⭐ là giọng chất lượng cao.' : ios ? 'Muốn giọng đỡ máy móc: Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → Tiếng Việt → tải giọng có chữ "Nâng cao", rồi mở lại trang này.' : 'Muốn giọng tự nhiên hơn: tải thêm giọng tiếng Việt chất lượng cao trong cài đặt giọng nói của máy.'; };
    m.querySelector('#ngheGiong').onchange = (e) => { try { localStorage.setItem('gl_ngheGiong', e.target.value); } catch (x) { /* bỏ qua */ } if (DOC.chay) { dung(); DOC.chay = true; docTiep(capNhat); } };
    m.querySelector('#ngheThu').onclick = () => { dung(); const u = new SpeechSynthesisUtterance('Chào anh, bé Mầm đọc báo cáo bằng giọng này. Hôm qua đội khu vực có mười chín người, vận chuyển mười hai chuyến.'); const g = giongViet(); if (g) u.voice = g; u.lang = 'vi-VN'; u.rate = DOC.toc; speechSynthesis.speak(u); };
    veGiong(); capNhat();
    if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => { veGiong(); capNhat(); };
  } };
  /* rời màn thì ngừng đọc */
  window.addEventListener('hashchange', () => { if (!/^#\/nghe/.test(location.hash)) dung(); });

  /* nút 🎧 trên màn đầu (Trưởng bộ phận, Quản lý nhà thầu) và trong Mầm */
  const gan = () => { try {
    if (!duoc()) return; const nd = document.getElementById('noiDung'); if (!nd) return;
    if (/^#?\/?$/.test(location.hash) && !nd.querySelector('#ngheLoi')) nd.insertAdjacentHTML('afterbegin', `<a id="ngheLoi" class="the" href="#/nghe" style="display:flex;gap:12px;align-items:center;color:inherit;text-decoration:none"><span style="font-size:28px">🎧</span><div class="gian"><b>Nghe báo cáo hôm qua</b><div class="mo">Bé Mầm đọc kết quả ngày ${esc(vn(homQua()))}</div></div>›</a>`);
    if (/^#\/troly/.test(location.hash) && !nd.querySelector('#ngheMam')) nd.insertAdjacentHTML('afterbegin', '<a id="ngheMam" class="nut chinh rong" href="#/nghe" style="margin-bottom:10px">🎧 Nghe báo cáo hôm qua</a>');
  } catch (e) { /* bỏ qua */ } };
  const sv = G.sauVe;
  G.sauVe = (...a) => { const r = sv ? sv(...a) : undefined; gan(); setTimeout(gan, 900); setTimeout(gan, 2500); return r; };
})();
