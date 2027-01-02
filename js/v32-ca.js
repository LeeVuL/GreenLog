/* GreenLog 0.28.6 (31/12/2026) – Ca làm việc khi điểm danh (anh Vũ chốt 31/12)
   - Mỗi ca 8 tiếng = 1 công. Tổ trưởng chọn ca cho từng người (kể cả mình) lúc điểm danh. Anh Pháp giữ như cũ (7–11, 13–17).
   - Công từng buổi = 1 công × (số phút của ca trong buổi ÷ tổng phút ca); buổi sáng trước 12:00, buổi chiều từ 12:00.
     Ca liền 09:00–17:30 trừ 30 phút nghỉ trưa vào phần chiều. "Ca khác": nhập giờ, công = phút ÷ 480 (tối đa 1; vượt tính tăng ca).
   - Ca không có phút buổi chiều thì không cần điểm danh chiều. */
(function () {
  const G = window.GL;
  /* 02/01/2027: danh sách ca do Trưởng bộ phận cài (Cài đặt → "Ca làm việc"), mặc định 3 ca; mỗi buổi làm theo ca = 0,5 công (chẵn) */
  const CA_MD = [
    { ma: 'C1', gio: '06:00-10:00, 13:30-17:30' },
    { ma: 'C2', gio: '05:00-10:00, 13:30-16:30' },
    { ma: 'C3', gio: '09:00-17:30' },
  ];
  const phut = (h) => { const m = /^(\d{1,2})[:h.](\d{2})?$/.exec(String(h || '').trim()); return m ? +m[1] * 60 + +(m[2] || 0) : NaN; };
  G.docGioCa = (s) => String(s || '').split(/[,;·]/).map((x) => x.trim().split(/\s*[-–]\s*/)).filter((x) => x.length === 2 && !isNaN(phut(x[0])) && !isNaN(phut(x[1])) && phut(x[1]) > phut(x[0]))
    .map((x) => x.map((h) => { const t = phut(h); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); }));
  const tenGio = (seg) => seg.map((x) => x.join('–')).join(' · ');
  const lam = (x) => { const seg = G.docGioCa(x.gio); return { ma: x.ma, gio: x.gio, seg, ten: tenGio(seg), tat: !!x.tat }; };
  G.caDSTho = () => { try { const v = JSON.parse(G.caiDat('Ca làm việc', '') || 'null'); if (Array.isArray(v) && v.length) return v; } catch (e) { /* mặc định */ } return CA_MD; };
  G.caDS = () => G.caDSTho().map(lam).filter((x) => x.seg.length);
  G.caBat = () => G.caDS().filter((x) => !x.tat);
  Object.defineProperty(G, 'CA_DS', { configurable: true, get: () => G.caBat() });
  G.caTim = (ma, gio) => { const c = G.caDS().find((x) => x.ma === ma); if (c) return c; const seg = G.docGioCa(gio); return seg.length ? { ma: ma || 'KHAC', ten: tenGio(seg), seg, khac: true } : G.caBat()[0] || lam(CA_MD[0]); };
  G.caPhutBuoi = (ca) => { let sA = 0; let c = 0; (ca.seg || []).forEach(([a, b]) => { const x = phut(a); const y = phut(b); sA += Math.max(0, Math.min(y, 720) - x); c += Math.max(0, y - Math.max(x, 720)); }); return { s: sA, c, t: sA + c }; };
  /* anh Vũ 02/01: buổi nào ca có giờ làm thì buổi đó 0,5 công, không chia theo phút */
  G.congBuoi = (ca, buoi) => { const p = G.caPhutBuoi(ca); return (buoi === 'Chiều' ? p.c : p.s) > 0 ? 0.5 : 0; };
  G.caNgan = (ca) => ca.ten;
  G.caCoChieu = (ca) => G.caPhutBuoi(ca).c > 0;
  G.caCoSang = (ca) => G.caPhutBuoi(ca).s > 0;
  const LS = 'gl_ca_cn';
  G.caNho = { lay: (ma) => { try { return (JSON.parse(localStorage.getItem(LS) || '{}'))[ma]; } catch (e) { return null; } },
    luu: (ds) => { try { const o = JSON.parse(localStorage.getItem(LS) || '{}'); ds.forEach((x) => { if (x.ca) o[x.ma] = { ca: x.ca, gio: x.gioCa || '' }; }); localStorage.setItem(LS, JSON.stringify(o)); } catch (e) { /* bỏ qua */ } } };
  /* hộp chọn ca → Promise<{ca, gio}> */
  G.chonCa = (tieuDe, hien) => new Promise((ok) => {
    G.hop(tieuDe || 'Chọn ca làm việc', `<div class="ds">${G.caBat().map((c) => `<button type="button" class="muc nut-muc" data-c="${c.ma}" style="width:100%;text-align:left;${hien && hien.ca === c.ma ? 'border:2px solid var(--xanh)' : ''}"><b>${G.esc(G.caNgan(c))}</b></button>`).join('')}</div>`, (o, dong) => {
      let xong = false;
      o.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { xong = true; dong(); ok({ ca: b.dataset.c, gio: (G.caTim(b.dataset.c) || {}).gio || '' }); }; });
      const ob = new MutationObserver(() => { if (!document.body.contains(o)) { ob.disconnect(); if (!xong) ok(null); } }); ob.observe(document.body, { childList: true, subtree: true });
    });
  });
  /* 01/01/2027 (anh Vũ): chọn ca trước → tích những người làm ca đó (không bấm từng người) */
  G.tickNguoiCa = (tieuDe, ds) => new Promise((ok) => {
    const chon = new Set(ds.filter((x) => x.tick).map((x) => x.ma));
    G.hop(tieuDe, `<div class="hang" style="gap:8px;margin-bottom:8px"><button type="button" class="nut nho" id="tnHet">Chọn cả đội</button><button type="button" class="nut nho" id="tnBo">Bỏ chọn hết</button><span class="mo" id="tnDem"></span></div>
      <div class="ds" id="tnDs">${ds.map((x) => `<label class="muc" style="display:flex;gap:10px;align-items:center;cursor:pointer"><input type="checkbox" data-m="${G.esc(x.ma)}" ${chon.has(x.ma) ? 'checked' : ''} style="width:22px;height:22px"><span class="gian"><b>${G.esc(x.ten)}</b><span class="mo"> · ${G.esc(x.cd || '')}${x.caNay ? ' · đang: ' + G.esc(x.caNay) : ''}</span></span></label>`).join('')}</div>
      <button class="nut chinh rong" id="tnOk" style="margin-top:10px">Xong</button>`, (o, dong) => {
      let xong = false; const dem = () => { o.querySelector('#tnDem').textContent = chon.size + '/' + ds.length + ' người'; }; dem();
      o.querySelectorAll('[data-m]').forEach((c) => { c.onchange = () => { if (c.checked) chon.add(c.dataset.m); else chon.delete(c.dataset.m); dem(); }; });
      const datHet = (v) => o.querySelectorAll('[data-m]').forEach((c) => { c.checked = v; if (v) chon.add(c.dataset.m); else chon.delete(c.dataset.m); dem(); });
      o.querySelector('#tnHet').onclick = () => datHet(true); o.querySelector('#tnBo').onclick = () => datHet(false);
      o.querySelector('#tnOk').onclick = () => { xong = true; dong(); ok([...chon]); };
      const ob = new MutationObserver(() => { if (!document.body.contains(o)) { ob.disconnect(); if (!xong) ok(null); } }); ob.observe(document.body, { childList: true, subtree: true });
    });
  });
  /* Cài đặt ca làm việc (chỉ Trưởng bộ phận) */
  G.man.calamviec = { ten: 'Cài đặt ca làm việc', bt: '🕐', nhom: 'Quản lý', ph: 'diemdanh', fn: async () => {
    const m = G.khung('Cài đặt ca làm việc', 'Tổ trưởng chọn ca trong danh sách này khi điểm danh');
    if (!(G.laAnhVu && G.laAnhVu())) { m.innerHTML = G.trong('Chỉ Trưởng bộ phận cài đặt ca làm việc.'); return; }
    let ds = G.caDSTho().map((x) => Object.assign({}, x));
    const luu = async (thongBao) => { await G.datCaiDat('Ca làm việc', JSON.stringify(ds)); G.bao(thongBao); ve(); };
    const ve = () => {
      m.innerHTML = `<div class="ds">${ds.map((x, i) => { const c = lam(x); return `<div class="muc" style="${x.tat ? 'opacity:.55' : ''}"><div class="gian"><b>${G.esc(c.ten || x.gio)}</b><div class="mo">Sáng 0,5 + chiều 0,5 công${x.tat ? ' · <b>đang tắt</b>' : ''}</div></div>
        <div class="hang" style="gap:6px"><button class="nut nho" data-sua="${i}">Sửa giờ</button><button class="nut nho" data-tat="${i}">${x.tat ? 'Bật' : 'Tắt'}</button></div></div>`; }).join('')}</div>
        <button class="nut chinh rong" id="themCa" style="margin-top:12px">＋ Thêm ca mới</button>
        <p class="mo" style="margin-top:10px">Mỗi buổi làm theo ca tính 0,5 công. Ca tắt thì tổ trưởng không chọn được nữa, điểm danh cũ vẫn giữ ca cũ.</p>`;
      m.querySelector('#themCa').onclick = () => nhap('Thêm ca mới', '', (gio) => { ds.push({ ma: 'C' + Date.now().toString(36).slice(-5).toUpperCase(), gio }); return luu('Đã thêm ca'); });
      m.querySelectorAll('[data-sua]').forEach((b) => { b.onclick = () => { const x = ds[+b.dataset.sua]; nhap('Sửa giờ ca', x.gio, (gio) => { x.gio = gio; return luu('Đã sửa ca'); }); }; });
      m.querySelectorAll('[data-tat]').forEach((b) => { b.onclick = () => { const x = ds[+b.dataset.tat]; if (!x.tat && ds.filter((y) => !y.tat).length <= 1) return G.bao('Phải còn ít nhất 1 ca đang bật', true); x.tat = !x.tat; luu(x.tat ? 'Đã tắt ca' : 'Đã bật ca'); }; });
    };
    const nhap = (tieuDe, gio, xong) => G.hop(tieuDe, `<label class="o"><span>Giờ làm (1 hoặc 2 đoạn)</span><input type="text" id="gio" value="${G.esc(gio)}" placeholder="VD: 06:00-11:00, 14:00-17:00"></label><div class="mo" id="kt"></div><button class="nut chinh rong" id="ok">Lưu</button>`, (o, dong) => {
      const ip = o.querySelector('#gio'); const kt = o.querySelector('#kt');
      const tinh = () => { const seg = G.docGioCa(ip.value); kt.textContent = seg.length ? '= ' + tenGio(seg) + (seg.some(([a0]) => phut(a0) < 720) && seg.some(([, b]) => phut(b) > 720) ? ' · sáng + chiều' : ' · thiếu buổi sáng hoặc chiều') : 'Nhập giờ vào–ra, 2 đoạn cách nhau dấu phẩy'; return seg; };
      ip.oninput = tinh; tinh();
      o.querySelector('#ok').onclick = () => { const seg = tinh(); if (!seg.length) return; if (!seg.some(([a0]) => phut(a0) < 720) || !seg.some(([, b0]) => phut(b0) > 720)) { kt.textContent = 'Ca phải có cả buổi sáng và buổi chiều'; kt.style.color = 'var(--do)'; return; } dong(); xong(seg.map((x) => x.join('-')).join(', ')).catch((e) => G.bao(e.message, true)); };
    });
    ve();
  } };
})();
