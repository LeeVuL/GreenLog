/* GreenLog 0.28.6 (31/12/2026) – Ca làm việc khi điểm danh (anh Vũ chốt 31/12)
   - Mỗi ca 8 tiếng = 1 công. Tổ trưởng chọn ca cho từng người (kể cả mình) lúc điểm danh. Anh Pháp giữ như cũ (7–11, 13–17).
   - Công từng buổi = 1 công × (số phút của ca trong buổi ÷ tổng phút ca); buổi sáng trước 12:00, buổi chiều từ 12:00.
     Ca liền 09:00–17:30 trừ 30 phút nghỉ trưa vào phần chiều. "Ca khác": nhập giờ, công = phút ÷ 480 (tối đa 1; vượt tính tăng ca).
   - Ca không có phút buổi chiều thì không cần điểm danh chiều. */
(function () {
  const G = window.GL;
  const CA = [
    { ma: 'C1', ten: '06:00–10:00 · 13:30–17:30', seg: [['06:00', '10:00'], ['13:30', '17:30']] },
    { ma: 'C2', ten: '05:00–10:00 · 13:30–16:30', seg: [['05:00', '10:00'], ['13:30', '16:30']] },
    { ma: 'C3', ten: '09:00–17:30', seg: [['09:00', '17:30']], nghi: 30 },
  ];
  const phut = (h) => { const m = /^(\d{1,2})[:h.](\d{2})?$/.exec(String(h || '').trim()); return m ? +m[1] * 60 + +(m[2] || 0) : NaN; };
  /* "06:00-11:00, 14:00-17:00" → [['06:00','11:00'],['14:00','17:00']] */
  G.docGioCa = (s) => String(s || '').split(/[,;·]/).map((x) => x.trim().split(/\s*[-–]\s*/)).filter((x) => x.length === 2 && !isNaN(phut(x[0])) && !isNaN(phut(x[1])) && phut(x[1]) > phut(x[0]));
  G.CA_DS = CA;
  G.caTim = (ma, gio) => CA.find((c) => c.ma === ma) || (gio ? { ma: 'KHAC', ten: gio, seg: G.docGioCa(gio), khac: true } : CA[0]);
  /* phút của ca trong buổi: sáng < 12:00 ≤ chiều */
  G.caPhutBuoi = (ca) => { let s = 0; let c = 0; (ca.seg || []).forEach(([a, b]) => { const x = phut(a); const y = phut(b); s += Math.max(0, Math.min(y, 720) - x); c += Math.max(0, y - Math.max(x, 720)); });
    if (ca.nghi) c = Math.max(0, c - ca.nghi); return { s, c, t: s + c }; };
  G.congBuoi = (ca, buoi) => { const p = G.caPhutBuoi(ca); if (!p.t) return 0; const tong = ca.khac ? Math.min(1, p.t / 480) : 1;
    return Math.round(tong * (buoi === 'Chiều' ? p.c : p.s) / p.t * 1000) / 1000; };
  G.caNgan = (ca) => (ca.khac ? 'Ca khác ' + ca.ten : ca.ten);
  G.caCoChieu = (ca) => G.caPhutBuoi(ca).c > 0;
  G.caCoSang = (ca) => G.caPhutBuoi(ca).s > 0;
  const LS = 'gl_ca_cn';
  G.caNho = { lay: (ma) => { try { return (JSON.parse(localStorage.getItem(LS) || '{}'))[ma]; } catch (e) { return null; } },
    luu: (ds) => { try { const o = JSON.parse(localStorage.getItem(LS) || '{}'); ds.forEach((x) => { if (x.ca) o[x.ma] = { ca: x.ca, gio: x.gioCa || '' }; }); localStorage.setItem(LS, JSON.stringify(o)); } catch (e) { /* bỏ qua */ } } };
  /* hộp chọn ca → Promise<{ca, gio}> */
  G.chonCa = (tieuDe, hien) => new Promise((ok) => {
    G.hop(tieuDe || 'Chọn ca làm việc', `<div class="ds">${CA.map((c) => `<button type="button" class="muc nut-muc" data-c="${c.ma}" style="width:100%;text-align:left;${hien && hien.ca === c.ma ? 'border:2px solid var(--xanh)' : ''}"><b>${c.ten}</b><span class="mo"> · ${G.so(G.congBuoi(c, 'Sáng'))} + ${G.so(G.congBuoi(c, 'Chiều'))} công</span></button>`).join('')}</div>
      <div class="o" style="margin-top:10px"><span>Ca khác (linh hoạt theo việc)</span><input type="text" id="caK" placeholder="VD: 06:00-11:00, 14:00-17:00" value="${hien && hien.ca === 'KHAC' ? G.esc(hien.gio) : ''}"></div>
      <div class="mo" id="caKT"></div><button class="nut rong" id="caOk">Dùng ca khác</button>`, (o, dong) => {
      let xong = false; const kt = o.querySelector('#caKT'); const ip = o.querySelector('#caK');
      const tinh = () => { const seg = G.docGioCa(ip.value); if (!seg.length) { kt.textContent = 'Nhập giờ vào–ra, nhiều đoạn cách nhau dấu phẩy.'; return null; } const c = { khac: true, seg }; kt.textContent = `= ${G.so(G.congBuoi(c, 'Sáng') + G.congBuoi(c, 'Chiều'))} công (sáng ${G.so(G.congBuoi(c, 'Sáng'))}, chiều ${G.so(G.congBuoi(c, 'Chiều'))})`; return seg; };
      ip.oninput = tinh; if (ip.value) tinh();
      o.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { xong = true; dong(); ok({ ca: b.dataset.c, gio: '' }); }; });
      o.querySelector('#caOk').onclick = () => { const seg = tinh(); if (!seg) return; xong = true; dong(); ok({ ca: 'KHAC', gio: seg.map((x) => x.join('-')).join(', ') }); };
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
})();
