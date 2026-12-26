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

  /* 0.26.8: giọng bé Mầm (AI, Zephyr) — máy chủ tạo sẵn lúc 6:15, app tải từng phần qua API rồi ghép lại để phát */
  const AI = {};
  const b64 = (s) => { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  const ghepWav = (ds) => { const hz = new DataView(ds[0].buffer).getUint32(24, true); const n = ds.reduce((a, u) => a + u.length - 44, 0); const out = new Uint8Array(44 + n); out.set(ds[0].subarray(0, 44)); const v = new DataView(out.buffer); v.setUint32(4, 36 + n, true); v.setUint32(40, n, true); v.setUint32(24, hz, true); v.setUint32(28, hz * 2, true);
    let o = 44; ds.forEach((u) => { out.set(u.subarray(44), o); o += u.length - 44; }); return new Blob([out], { type: 'audio/wav' }); };
  async function taiGiongAI(ngay, tao, tienDo) {
    if (AI[ngay]) return AI[ngay];
    try { const c = await caches.open('greenlog-giong'); const r = await c.match('/giong/' + ngay + '.wav'); if (r) { AI[ngay] = URL.createObjectURL(await r.blob()); return AI[ngay]; } } catch (e) { /* bỏ qua */ }
    const dau = await API.goi('baoCao.giongTai', { ngay, phan: 0, tao: !!tao }); if (!dau || !dau.co) return null;
    const ds = [b64(dau.data)]; if (tienDo) tienDo(1, dau.so);
    for (let i = 1; i < dau.so; i++) { const x = await API.goi('baoCao.giongTai', { ngay, phan: i }); ds.push(b64(x.data)); if (tienDo) tienDo(i + 1, dau.so); }
    const blob = ghepWav(ds); try { const c = await caches.open('greenlog-giong'); await c.put('/giong/' + ngay + '.wav', new Response(blob)); const ks = await c.keys(); ks.filter((k) => !k.url.includes(ngay)).slice(0, -6).forEach((k) => c.delete(k)); } catch (e) { /* bỏ qua */ }
    AI[ngay] = URL.createObjectURL(blob); return AI[ngay]; }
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
    const coAI = G.laAnhVu(); let aiCo = null; if (coAI) { try { aiCo = await API.goi('baoCao.giongTai', { ngay, chiHoi: true }); } catch (e) { aiCo = null; } }
    m.innerHTML = `${coAI ? `<div class="the" id="aiThe" style="text-align:center"><div style="font-size:44px;line-height:1">🌱</div><b>Giọng bé Mầm</b><div class="mo" id="aiTT" style="margin:4px 0 10px">${aiCo && aiCo.co ? `Đã sẵn sàng · khoảng ${Math.max(1, Math.round((aiCo.giay || 0) / 60))} phút` : 'Máy chủ tạo sẵn lúc 6:15 mỗi sáng. Chưa có bản cho ngày này.'}</div>
        ${aiCo && aiCo.co ? '<button class="nut chinh" id="aiChay" style="min-height:72px;min-width:72%;font-size:22px">▶ Nghe bé Mầm</button>' : '<button class="nut chinh" id="aiTao" style="min-height:56px;min-width:72%">🎙️ Tạo giọng bé Mầm ngay (1–3 phút)</button>'}
        <audio id="aiAudio" controls preload="none" style="width:100%;margin-top:10px;display:none"></audio></div>` : ''}
      <details class="the" ${coAI ? '' : 'open'} style="padding:0"><summary style="padding:12px 14px;cursor:pointer"><b>${coAI ? 'Giọng đọc của điện thoại' : 'Nghe báo cáo'}</b></summary>
      <div class="nghe-the" style="text-align:center;padding:0 14px 14px">
        <div style="font-size:52px;line-height:1">🌱</div><div id="ngheTT" class="mo" style="margin:6px 0 12px"></div>
        <button class="nut chinh" id="ngheChay" style="min-height:72px;min-width:72%;font-size:22px">▶ Nghe</button>
        <div class="nhom-nut" style="justify-content:center;margin-top:12px"><button class="nut" id="ngheLui">⏮ Câu trước</button><button class="nut" id="ngheDung">⏹ Dừng</button><button class="nut" id="ngheToi">Câu sau ⏭</button></div>
        <div class="hang" style="justify-content:center;gap:6px;margin-top:12px"><span class="mo">Tốc độ</span>${[0.85, 0.95, 1.1, 1.25].map((t) => `<button class="nut nho${DOC.toc === t ? ' chinh' : ''}" data-toc="${t}">${String(t).replace('.', ',')}×</button>`).join('')}</div>
        <div class="hang" style="justify-content:center;gap:6px;margin-top:10px;flex-wrap:wrap"><span class="mo">Giọng</span><select id="ngheGiong" style="max-width:220px"></select><button class="nut nho" id="ngheThu">▶ Nghe thử</button></div>
        <p class="mo" id="ngheGoiY" style="font-size:12.5px;margin:8px 0 0"></p></div></details>
      <div class="hang" style="gap:6px;justify-content:center;margin:8px 0"><a class="nut nho" href="#/nghe/${truoc}">‹ ${esc(vn(truoc))}</a>${sau < hn() ? `<a class="nut nho" href="#/nghe/${sau}">${esc(vn(sau))} ›</a>` : ''}<button class="nut nho" id="ngheMoi">↻ Lấy lại</button></div>
      <details class="the"><summary><b>Xem chữ báo cáo</b></summary><div style="white-space:pre-wrap;font-size:14px;margin-top:8px">${esc(ds.join('\n\n'))}</div></details>
      <p class="mo" style="font-size:12.5px">Mẹo: thêm lối tắt <b>${esc(location.origin + location.pathname)}#/nghe</b> ra màn hình điện thoại để mở là nghe ngay. Khi đang đọc, giữ màn hình mở để máy không ngắt tiếng.</p>`;
    const capNhat = () => { const tt = m.querySelector('#ngheTT'); if (!tt) return; tt.textContent = DOC.chay ? `Đang đọc ${Math.min(DOC.i + 1, DOC.ds.length)}/${DOC.ds.length}` : DOC.i >= DOC.ds.length ? 'Đã đọc xong' : DOC.i ? `Tạm dừng ở câu ${DOC.i + 1}/${DOC.ds.length}` : `${DOC.ds.length} câu · khoảng ${Math.max(1, Math.round(DOC.ds.join(' ').split(/\s+/).length / 150 / DOC.toc))} phút`;
      m.querySelector('#ngheChay').textContent = DOC.chay ? '⏸ Tạm dừng' : DOC.i && DOC.i < DOC.ds.length ? '▶ Nghe tiếp' : '▶ Nghe'; };
    const au = m.querySelector('#aiAudio');
    const phatAI = async (tao) => { const tt = m.querySelector('#aiTT'); dung(); try {
        if (tao) tt.textContent = 'Bé Mầm đang tập đọc… khoảng 1–3 phút, anh chờ chút nhé';
        const url = await taiGiongAI(ngay, tao, (i, n) => { tt.textContent = `Đang tải giọng ${i}/${n}…`; });
        if (!url) { tt.textContent = 'Chưa có giọng bé Mầm cho ngày này.'; return; }
        au.style.display = ''; au.src = url; au.playbackRate = DOC.toc; await au.play().catch(() => {}); tt.textContent = 'Đang đọc · có thể tua, tạm dừng ở thanh bên dưới';
        const b = m.querySelector('#aiTao'); if (b) b.remove(); const c = m.querySelector('#aiChay'); if (c) c.textContent = '⏯ Tạm dừng / nghe tiếp';
      } catch (e) { tt.textContent = 'Chưa phát được: ' + e.message + ' · anh dùng giọng điện thoại bên dưới'; } };
    const aiC = m.querySelector('#aiChay'); if (aiC) aiC.onclick = () => { if (au.src && au.style.display !== 'none') { if (au.paused) au.play(); else au.pause(); return; } phatAI(false); };
    const aiT = m.querySelector('#aiTao'); if (aiT) aiT.onclick = () => { aiT.disabled = true; phatAI(true); };
    m.querySelector('#ngheChay').onclick = () => { if (au && !au.paused) au.pause(); if (DOC.chay) { dung(); capNhat(); return; } if (DOC.i >= DOC.ds.length) DOC.i = 0; DOC.chay = true; speechSynthesis.cancel(); capNhat(); docTiep(capNhat); };
    m.querySelector('#ngheDung').onclick = () => { dung(); DOC.i = 0; capNhat(); };
    const nhay = (d) => { const dang = DOC.chay; dung(); DOC.i = Math.max(0, Math.min(DOC.ds.length - 1, DOC.i + d)); if (dang) { DOC.chay = true; docTiep(capNhat); } capNhat(); };
    m.querySelector('#ngheLui').onclick = () => nhay(-1); m.querySelector('#ngheToi').onclick = () => nhay(1);
    m.querySelectorAll('[data-toc]').forEach((b) => { b.onclick = () => { DOC.toc = +b.dataset.toc; try { localStorage.setItem('gl_ngheToc', String(DOC.toc)); } catch (e) { /* bỏ qua */ } m.querySelectorAll('[data-toc]').forEach((y) => y.classList.toggle('chinh', y === b)); if (au) au.playbackRate = DOC.toc; if (DOC.chay) { dung(); DOC.chay = true; docTiep(capNhat); } capNhat(); }; });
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
  window.addEventListener('hashchange', () => { if (!/^#\/nghe/.test(location.hash)) { dung(); const a = document.getElementById('aiAudio'); if (a) a.pause(); } });

  /* nút 🎧 trên màn đầu (Trưởng bộ phận, Quản lý nhà thầu) và trong Mầm */
  const gan = () => { try {
    if (!duoc()) return; const nd = document.getElementById('noiDung'); if (!nd) return;
    if (/^#?\/?$/.test(location.hash) && !nd.querySelector('#ngheLoi')) nd.insertAdjacentHTML('afterbegin', `<a id="ngheLoi" class="the" href="#/nghe" style="display:flex;gap:12px;align-items:center;color:inherit;text-decoration:none"><span style="flex:0 0 auto">${G.ic('nghe_bc', 40)}</span><div class="gian"><b>Nghe báo cáo hôm qua</b><div class="mo">Bé Mầm đọc kết quả ngày ${esc(vn(homQua()))}</div></div>›</a>`);
    if (/^#\/troly/.test(location.hash) && !nd.querySelector('#ngheMam')) nd.insertAdjacentHTML('afterbegin', '<a id="ngheMam" class="nut chinh rong" href="#/nghe" style="margin-bottom:10px">🎧 Nghe báo cáo hôm qua</a>');
  } catch (e) { /* bỏ qua */ } };
  const sv = G.sauVe;
  G.sauVe = (...a) => { const r = sv ? sv(...a) : undefined; gan(); setTimeout(gan, 900); setTimeout(gan, 2500); return r; };
})();
