/* GreenLog 0.16.0 · 11/12/2026 · Ghi thuốc đã phun theo kiểu "chọn thuốc trước"
   - Tổ trưởng chọn thuốc → app gợi ý liều từ công thức đã duyệt (sửa được), thêm dòng để pha thêm thuốc khác.
   - 0.27.9: chọn dung tích bình trước (16/20/25 L hoặc số khác), liều tự tính theo bình; số bình nhập sau cùng. Nhập số bình (2,5 = 2 bình đầy + nửa bình). App tự cộng dồn như cũ.
   - Pha chung có hại / trùng nhóm / liều cao: cảnh báo ngay nhưng VẪN cho lưu; lưu xong gửi cảnh báo cho Trưởng bộ phận.
   Giữ nguyên dữ liệu trả về của G.ktct.doc để nhật ký, cộng dồn, báo cáo cuối ca không đổi. */
(function () {
  const API = window.GL_API; const G = window.GL; if (!API || !G || !G.ktct) return; const S = G.S; const { esc } = G;
  const num = (v) => +String(v == null ? '' : v).replace(',', '.') || 0;
  const so = (v) => { const x = Math.round(num(v) * 1000) / 1000; return String(x).replace('.', ','); };
  const LS_V = 'pb20_V'; /* 21/12: đội đổi sang bình 20 L — khóa mới để máy đang nhớ 16 L chuyển về mặc định 20 L */ const LS_R = 'pb16_rows_';
  /* 0.27.9 (29/12): chọn dung tích bình TRƯỚC, app tính liều theo bình đó; làm tròn 0,5 mL/g cho dễ đong (dưới 2 thì 0,1) */
  const lamTron = (x) => { x = num(x); return x >= 2 ? Math.round(x * 2 - 1e-9) / 2 : Math.round(x * 10 - 1e-9) / 10; };
  G.lamTronLieu = lamTron; G.binhV = () => num(API.LS.get(LS_V, '')) || 20; G.datBinhV = (v) => { if (num(v) > 0) API.LS.set(LS_V, num(v)); };
  G.binhChonHTML = (V) => `<div class="chon boc" style="margin:4px 0 0;align-items:center">${[16, 20, 25].map((v) => `<button type="button" data-binhv="${v}" class="${num(V) === v ? 'dang' : ''}">${v} L</button>`).join('')}
    <label class="o" style="margin:0;width:110px;display:inline-block"><input type="number" step="any" min="1" inputmode="decimal" data-binhkhac="1" placeholder="Khác (L)" value="${[16, 20, 25].includes(num(V)) ? '' : esc(V)}"></label></div>`;
  const thuoc = (ma) => (S.dm.thuoc || []).find((t) => t.ma === ma) || null;
  const tenT = (t) => (t && (t.tenNgan || t.ten)) || '';
  const laRai = (t) => /\b(\d+(GR|AB|GB|RB))\b|bait|bả|hạt rải/i.test(tenT(t) + ' ' + ((t && t.dc && t.dc.lieu) || ''));
  const dvMacDinh = (t) => /WG|WP|SP|GR|AB|DF|\bkg\b|gói|\bg\b/i.test(tenT(t) + ' ' + ((t && t.dvt) || '')) ? 'g' : 'mL';

  /* gợi ý liều cho 1 thuốc từ công thức đã duyệt (mỗi vấn đề 1 gợi ý) */
  const goiY = (t) => { if (!G.ctDS) return []; const out = [];
    G.ctDS().moi.filter((c) => c.tt === 'Đã duyệt' && c.tp.some((x) => x.ma === t.ma)).forEach((c) => { const x = c.tp.find((y) => y.ma === t.ma);
      if (out.some((o) => o.vd === c.vd && o.dl === x.dl)) return; out.push({ ma: c.ma, pb: c.pb, ten: c.ten, vd: c.vd, dl: x.dl, dv: x.dv, coso: c.coso, V0: c.V0 || 16, A0: c.A0, ct: c, don: c.tp.length === 1 }); });
    return out.sort((a, b) => (b.don - a.don)); };
  const lieuNhan = (t) => { const s = String((t.dc && t.dc.lieu) || t.lieu16 || ''); const m = /(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*\d+(?:[.,]\d+)?)?\s*(mL|ml|g)\s*\/\s*bình\s*16/i.exec(s) || /=\s*(\d+(?:[.,]\d+)?)\s*(mL|ml|g)\s*\/\s*bình/i.exec(s); return m ? { dl: num(m[1]), dv: /g/i.test(m[2]) && !/ml/i.test(m[2]) ? 'g' : 'mL' } : /thần hổ/i.test(tenT(t)) ? { dl: 5, dv: 'mL' } : null; }; // Thần Hổ: 5 mL/bình 16 L theo bảng dịch hại

  /* ===== cảnh báo pha chung ===== */
  const NHOM = [ // [tên nhóm, regex nhận diện theo tên/hoạt chất]
    ['Cúc tổng hợp (pyrethroid)', /karate|decis|lambda|deltamethrin|cypermethrin|sieugon/i],
    ['Diamide (nhóm 28)', /prevathon|minecto|virtako|chlorantraniliprole|cyantraniliprole|benevia/i],
    ['Neonicotinoid (nhóm 4A)', /confid|imidacloprid|thiamethoxam|virtako|actara/i],
    ['Carbamate', /marshal|carbosulfan|excel basa|fenobucarb|sieugon|isoprocarb/i],
    ['Avermectin', /reasgant|abamectin|tasieu|emamectin/i],
    ['Strobilurin + Triazole', /paramax|amistar|azoxystrobin|difenoconazole/i],
    ['Mancozeb', /ridomil|antracol|mancozeb|propineb/i],
  ];
  const KIEM = /boóc|bordeaux|vôi|đồng|copper|kasuran|coc ?85|champion|funguran|cuprous|oxychloride/i;
  const KY_KIEM = /karate|decis|nilmite|aliette|marshal|excel basa|prevathon|radiant|reasgant|tasieu|confid/i;
  const PBL = /phân bón lá|kích thích|atonik|b1|n3m|vitamin/i;
  G.ktCanhBao = (rows) => { const cb = []; const ds = rows.filter((r) => r.t); const ten = (r) => tenT(r.t); const chuoi = (r) => ten(r) + ' ' + (r.t.hc || '') + ' ' + ((r.t.dc && r.t.dc.dk) || '');
    if (ds.length >= 4) cb.push(`Pha chung ${ds.length} loại trong 1 bình: dễ phản ứng, cháy lá`);
    NHOM.forEach(([n, re]) => { const tr = ds.filter((r) => re.test(chuoi(r))); if (tr.length >= 2) cb.push(`${tr.map(ten).join(' + ')} cùng nhóm ${n}: dư hoạt chất, dễ ngộ độc cây, nhanh kháng thuốc`); });
    const kiem = ds.filter((r) => KIEM.test(chuoi(r))); const ky = ds.filter((r) => KY_KIEM.test(ten(r)));
    if (kiem.length && ky.length) cb.push(`${ky.map(ten).join(', ')} không pha với thuốc gốc đồng, chất kiềm (${kiem.map(ten).join(', ')}): thuốc mất tác dụng`);
    const nil = ds.find((r) => /nilmite/i.test(ten(r))); const pbl = ds.filter((r) => r !== nil && PBL.test(ten(r) + ' ' + (G.nhomThuoc ? G.nhomThuoc(r.t) : '')));
    if (nil && pbl.length) cb.push(`Nilmite không pha với phân bón lá (${pbl.map(ten).join(', ')})`);
    const co = ds.filter((r) => /newco|mcpa|2,4-d|glyphosate|paraquat|thuốc trừ cỏ/i.test(chuoi(r) + ' ' + (r.t.nhom || '')));
    if (co.length) cb.push(`${co.map(ten).join(', ')} là thuốc trừ cỏ: ${ds.length > 1 ? 'không pha chung với thuốc khác, ' : ''}dùng bình riêng, tạt sang cây cảnh sẽ chết cây`);
    ds.filter((r) => laRai(r.t)).forEach((r) => cb.push(`${ten(r)} là thuốc rải (hạt, bả), không pha nước phun`));
    ds.filter((r) => !r.t.choPhep && (r.t.tt === 'Ngưng dùng' || (r.t.dc && r.t.dc.tt === 'Hết hiệu lực'))).forEach((r) => cb.push(`${ten(r)} đã hết hạn đăng ký`));
    ds.forEach((r) => { const k = String(r.t.khongPha || ''); if (!k) return; ds.filter((o) => o !== r).forEach((o) => { const w = ten(o).split(/\s+/)[0]; if (w && w.length > 2 && k.toLowerCase().includes(w.toLowerCase())) cb.push(`Nhãn ${ten(r)} ghi không pha với ${ten(o)}`); }); });
    ds.forEach((r) => { if (r.goc && num(r.dl) > r.goc * 1.5) cb.push(`${ten(r)} ${so(r.dl)} ${r.dv}/bình, cao hơn công thức (${so(r.goc)} ${r.dv}) quá 50%`); });
    return [...new Set(cb)]; };

  /* ===== khối nhập ===== */
  const html0 = G.ktct.html;
  G.ktct.html = (key, nhom, loai, n, vd0) => html0(key, nhom, loai, n, vd0).replace('data-ktct="1"', `data-ktct="1" data-n="${+n || 0}"`).replace('chọn phương án đã duyệt, nhập số bình', 'chọn dung tích bình → thuốc → số bình, app tự tính liều');
  G.ktct.gan = (el) => { if (el.dataset.ganKT) return; el.dataset.ganKT = 1; const loai = el.dataset.loai; const key = el.dataset.viec || loai;
    const st = el._st = { loai, nhom: el.dataset.nhom, vd: el.dataset.vd || '', V: num(API.LS.get(LS_V, '')) || 20, nb: '', rows: [], ko: false, raiA: '', them: [], n0: +el.dataset.n || 0 };
    const ganGoiY = (r, giuDL) => { r.gy = goiY(r.t); const chon = r.gy.find((g) => st.vd && g.vd === st.vd) || r.gy[0]; r.rai = laRai(r.t) || !!(chon && chon.coso === 'Theo diện tích');
      if (chon) { datGY(r, chon); if (!giuDL) r.dl = r.goc; if (!st.vd && loai === 'Phun thuốc') st.vd = chon.vd; }
      else { const l = lieuNhan(r.t); r.g = null; r.dv = l ? l.dv : dvMacDinh(r.t); r.g0 = l ? l.dl / 16 : 0; r.goc = r.g0 ? lamTron(r.g0 * st.V) : 0; if (!giuDL) r.dl = l ? r.goc : ''; } r.tay = false; };
    const datGY = (r, g) => { r.g = g; r.dv = g.dv; if (g.coso === 'Theo bình') { r.g0 = g.dl / (g.V0 || 16); r.goc = lamTron(r.g0 * st.V); } else { r.g0 = 0; r.goc = g.dl; } };
    const doiV = (moi) => { moi = num(moi); if (!(moi > 0)) { ve(); return; } st.V = moi; API.LS.set(LS_V, moi);
      st.rows.forEach((r) => { if (r.rai || !r.g0) return; r.goc = lamTron(r.g0 * moi); if (r.tay) r.canhV = true; else r.dl = r.goc; }); ve(); };
    const ve = () => { const W = num(st.nb) * num(st.V); st._W = W;
      st.rows.forEach((r) => { r.tong = r.rai ? num(r.tongTay) : Math.round(num(r.dl) * num(st.nb) * 1000) / 1000; });
      const cb = G.ktCanhBao(st.rows); st._cb = cb;
      const vds = loai === 'Phun thuốc' ? [...new Set(st.rows.flatMap((r) => (r.gy || []).map((g) => g.vd)).filter(Boolean))] : [];
      const coBinh = st.rows.some((r) => r.t && !r.rai);
      const clThieu = st.rows.filter((r) => r.t && (r.t.cachLy == null || r.t.cachLy === '')).map((r) => tenT(r.t));
      const cl = st.rows.reduce((x, r) => Math.max(x, +((r.t || {}).cachLy) || 0), 0);
      const b0 = +el.dataset.b0 || 0; /* màn Ghi phun: tiếp số bước sau Vị trí, Nhóm cây */
      const tongDong = st.rows.filter((r) => r.t).map((r) => `${esc(tenT(r.t))} <b>${so(r.tong)} ${esc(r.dv)}</b>`).join(' · ');
      el.querySelector('.ktct-noi').innerHTML = st.ko ? '<p class="mo">Lượt này không dùng thuốc, phân.</p>' : `
        <div class="buoc" style="margin-top:8px"><span>${b0 + 1}</span>Dung tích bình phun</div>${G.binhChonHTML(st.V)}
        <div class="buoc" style="margin-top:12px"><span>${b0 + 2}</span>${loai === 'Phun phân bón lá' ? 'Phân bón lá' : 'Thuốc'} pha trong 1 bình ${so(st.V)} L</div>
        ${st.rows.map((r, i) => `<div class="the" style="background:#fff;margin:8px 0 0;padding:8px">
          <div class="hang" style="gap:6px;align-items:center"><b class="gian">${esc(tenT(r.t))}</b><button type="button" class="xx" data-xoa="${i}" aria-label="Bỏ">✕</button></div>
          ${r.gy && r.gy.length > 1 ? `<div class="chon boc" style="margin:4px 0">${r.gy.map((g, j) => `<button type="button" data-gy="${i}:${j}" class="${r.g === g ? 'dang' : ''}">${esc(g.vd)} ${so(g.coso === 'Theo bình' ? lamTron(g.dl * st.V / (g.V0 || 16)) : g.dl)} ${esc(g.dv)}</button>`).join('')}</div>` : ''}
          ${r.rai ? `<label class="o" style="margin:4px 0 0"><span>Lượng đã rải (${esc(r.dv)})${r.g ? ' · công thức ' + so(r.g.dl) + ' ' + esc(r.g.dv) + '/m²' : ''}</span><input type="number" step="any" min="0" inputmode="decimal" data-tt="${i}" value="${esc(r.tongTay || '')}"></label>`
            : `<div class="hang" style="gap:8px;align-items:flex-end;margin-top:4px"><label class="o" style="margin:0;width:140px"><span>Liều / bình ${so(st.V)} L (${esc(r.dv)})</span><input type="number" step="any" min="0" inputmode="decimal" data-dl="${i}" value="${esc(r.dl)}"></label>
              <div class="chon" style="margin:0">${['mL', 'g'].map((u) => `<button type="button" data-dv="${i}:${u}" class="${r.dv === u ? 'dang' : ''}">${u}</button>`).join('')}</div></div>
              <div class="mo" style="font-size:12px">${r.g ? 'Theo công thức đã duyệt' + (r.g.vd ? ' (' + esc(r.g.vd) + ')' : '') + ', tính cho bình ' + so(st.V) + ' L' : r.goc ? 'Theo nhãn, tính cho bình ' + so(st.V) + ' L' : 'Chưa có công thức: nhập liều theo nhãn chai'}${r.tay && r.goc ? ' · đã sửa tay (gợi ý ' + so(r.goc) + ' ' + esc(r.dv) + ')' : ''}</div>
              ${r.canhV ? `<div class="mo" style="font-size:12px;color:var(--cam,#B4621E)">⚠ Đã đổi sang bình ${so(st.V)} L: liều này là liều tự sửa, app giữ nguyên. Kiểm tra lại (gợi ý cho bình ${so(st.V)} L là ${so(r.goc)} ${esc(r.dv)}). <button type="button" class="nut nho" data-dunggy="${i}">Dùng ${so(r.goc)} ${esc(r.dv)}</button></div>` : ''}`}
        </div>`).join('')}
        <button type="button" class="nut rong" data-them="1" style="margin-top:8px">＋ ${st.rows.length ? 'Thêm thuốc pha chung' : 'Chọn thuốc đã dùng'}</button>
        ${cb.length ? `<div class="canh-bao" style="margin-top:8px;border-color:var(--do,#c0392b)"><b>⚠️ Cảnh báo pha thuốc</b><ul style="margin:4px 0 0 18px;padding:0">${cb.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><div class="mo" style="margin-top:4px">Vẫn lưu được. Lưu xong app báo Trưởng bộ phận.</div></div>` : ''}
        ${coBinh ? `<div class="buoc" style="margin-top:12px"><span>${b0 + 3}</span>Số bình đã phun</div>
          <div class="hang" style="gap:8px;align-items:center;margin-top:4px"><button type="button" class="tron" data-nbc="-1">−</button><label class="o" style="margin:0;width:110px"><input type="number" step="0.5" min="0" inputmode="decimal" data-k="nb" value="${esc(st.nb)}" placeholder="VD: 3 hoặc 2,5"></label><button type="button" class="tron chinh" data-nbc="1">＋</button></div>
          ${num(st.nb) ? `<div class="the" style="background:#fff;margin-top:6px;padding:8px"><div><b>${so(st.nb)} bình × ${so(st.V)} L = ${so(W)} L nước</b></div><div style="margin-top:2px">${tongDong}</div>${cl ? `<div class="mo">Cách ly ${cl} ngày, đến ${G.ngayVN(G.congNgay(API.ngay(), cl))}</div>` : ''}${st.n0 ? `<div class="mo">Chia đều cho ${st.n0 + st.them.length} vị trí</div>` : ''}</div>` : ''}` : ''}
        ${st.n0 ? `<div style="margin-top:8px">${st.them.length ? `<div class="mo">Phun thêm ngoài kế hoạch (cùng lượt pha): <b>${st.them.map((m) => esc((G.vt && (G.vt(m) || {}).ten) || m)).join(', ')}</b></div>` : ''}
          <button type="button" class="nut nho" data-vtthem="1" style="margin-top:4px">＋ Vị trí phun thêm ngoài kế hoạch${st.them.length ? ' (' + st.them.length + ')' : ''}</button>
          <div class="mo" style="font-size:12px">Số bình nhập là TỔNG của cả lượt, gồm cả vị trí thêm. Khi ghi việc phát sinh ở các vị trí này thì đánh dấu "Lượt này không dùng thuốc, phân" để không cộng thuốc 2 lần.</div></div>` : ''}
        ${vds.length > 1 ? `<div class="mo" style="margin-top:8px">Trị vấn đề</div><div class="chon boc" style="margin:4px 0">${vds.map((v) => `<button type="button" data-vd="${esc(v)}" class="${st.vd === v ? 'dang' : ''}">${esc(v)}</button>`).join('')}</div>` : ''}
        ${clThieu.length ? `<div class="mo" style="color:var(--cam);margin-top:4px">Chưa có thông tin cách ly: ${clThieu.map(esc).join(', ')}</div>` : ''}`;
      el.querySelector('.ktct-noi').insertAdjacentHTML('beforeend', `<label class="hang" style="gap:6px;margin-top:6px"><input type="checkbox" data-ko="1" ${st.ko ? 'checked' : ''}> <span class="mo">Lượt này không dùng thuốc, phân</span></label>`); };
    el._ve = ve;
    /* lấy lại thuốc lần trước của việc này (tiện cho việc định kỳ) */
    try { (API.LS.get(LS_R + key, []) || []).forEach((x) => { const t = thuoc(x.ma); if (t && t.tt !== 'Ngưng dùng') { const r = { t, dl: '', dv: x.dv }; ganGoiY(r); if (x.dl) { r.dl = x.dl; r.tay = Math.abs(num(x.dl) - (r.goc || 0)) > 1e-6; } st.rows.push(r); } }); } catch (e) { /* bỏ qua */ }
    el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !el.contains(b)) return;
      if (b.dataset.them) { Promise.resolve(G.chonThuoc()).then((x) => { if (x && x.t) { if (st.rows.some((r) => r.t.ma === x.t.ma)) { G.bao && G.bao('Thuốc này đã có trong bình'); return; } const r = { t: x.t, dl: '', dv: 'mL' }; ganGoiY(r); st.rows.push(r); ve(); } }); }
      else if (b.dataset.xoa != null) { st.rows.splice(+b.dataset.xoa, 1); ve(); }
      else if (b.dataset.gy) { const [i, j] = b.dataset.gy.split(':').map(Number); const r = st.rows[i]; const g = r.gy[j]; datGY(r, g); r.dl = r.goc; r.tay = false; r.canhV = false; if (loai === 'Phun thuốc') st.vd = g.vd; ve(); }
      else if (b.dataset.binhv) { doiV(b.dataset.binhv); }
      else if (b.dataset.nbc) { st.nb = String(Math.max(0, num(st.nb) + +b.dataset.nbc)); ve(); }
      else if (b.dataset.dunggy != null) { const r = st.rows[+b.dataset.dunggy]; r.dl = r.goc; r.tay = false; r.canhV = false; ve(); }
      else if (b.dataset.dv) { const [i, u] = b.dataset.dv.split(':'); st.rows[+i].dv = u; ve(); }
      else if (b.dataset.vd != null) { st.vd = b.dataset.vd; ve(); }
      else if (b.dataset.vtthem) { const s2 = { cum: '', mat: 'Cả 3', chon: new Set(st.them) };
        G.hop('＋ Vị trí phun thêm ngoài kế hoạch', '<p class="mo" style="margin-top:0">Chọn các vị trí đã phun cùng lượt pha này. Thuốc, nước chia đều cho tất cả vị trí.</p><div id="lv"></div><button class="nut chinh rong" id="l" style="margin-top:10px">Xong</button>', (o, dong) => {
          G.luoiVT(o.querySelector('#lv'), { ds: (S.dm.vitri || []).filter((v) => v.ap === 'Có'), st: s2, coMat: true });
          o.querySelector('#l').onclick = () => { st.them = [...s2.chon]; dong(); ve(); }; }); } });
    el.addEventListener('change', (e) => { const x = e.target;
      if (x.dataset.ko) { st.ko = x.checked; ve(); return; }
      if (x.dataset.binhkhac) { doiV(x.value); return; }
      if (x.dataset.k === 'nb') { st.nb = x.value; ve(); return; }
      if (x.dataset.dl != null) { const r = st.rows[+x.dataset.dl]; r.dl = x.value; r.tay = !!r.goc && Math.abs(num(x.value) - r.goc) > 1e-6; r.canhV = false; ve(); return; }
      if (x.dataset.tt != null) { st.rows[+x.dataset.tt].tongTay = x.value; ve(); } });
    ve(); };

  G.ktct.doc = (el) => { const st = el._st; if (!st) return null; const viec = el.dataset.viec; if (st.ko) return { ko: true, viec };
    if (!st.rows.length) throw new Error('Chọn thuốc, phân đã dùng (hoặc đánh dấu "Lượt này không dùng thuốc, phân")');
    const binh = st.rows.filter((r) => !r.rai); const rai = st.rows.filter((r) => r.rai); const V = num(st.V); const nb = num(st.nb);
    if (binh.length) { if (!(V > 0)) throw new Error('Nhập dung tích bình'); if (!(nb > 0)) throw new Error('Nhập số bình đã phun'); binh.forEach((r) => { if (!(num(r.dl) > 0)) throw new Error('Nhập liều / bình của ' + tenT(r.t)); }); }
    rai.forEach((r) => { if (!(num(r.tongTay) > 0)) throw new Error('Nhập lượng đã rải của ' + tenT(r.t)); });
    const n = Math.floor(nb); const rr = Math.round((nb - n) * V * 100) / 100; const W = nb * V;
    const ds = st.rows.map((r) => ({ sp: tenT(r.t), ma: r.t.ma, lieu: r.rai ? '' : num(r.dl), dvt: r.dv, tong: r.rai ? num(r.tongTay) : Math.round(num(r.dl) * nb * 1000) / 1000,
      tinh: r.rai ? num(r.tongTay) : Math.round((r.goc || num(r.dl)) * nb * 1000) / 1000, dl: r.rai ? num(r.tongTay) : num(r.dl), coso: r.rai ? 'Rải theo diện tích' : (r.g ? 'Theo bình (gợi ý công thức)' : 'Tự nhập theo bình'), cachLy: r.t.cachLy }));
    /* công thức khớp: 1 thuốc hoặc đúng bộ thuốc của 1 công thức đã duyệt, liều không chỉnh */
    let ct = null; const khongChinh = st.rows.every((r) => r.g && Math.abs(num(r.dl) - (r.goc || 0)) < 1e-6);
    if (khongChinh && G.ctDS) { const ma = st.rows.map((r) => r.t.ma).sort().join('|'); const c = G.ctDS().moi.find((x) => x.tt === 'Đã duyệt' && x.tp.map((y) => y.ma).sort().join('|') === ma && (!st.vd || x.vd === st.vd)) || (st.rows.length === 1 ? st.rows[0].g.ct : null);
      if (c) ct = { ma: c.ma, pb: c.pb, ten: c.ten, coso: c.coso, V0: c.V0, A0: c.A0 }; }
    API.LS.set(LS_R + (viec || st.loai), st.rows.map((r) => ({ ma: r.t.ma, dv: r.dv, dl: r.goc && Math.abs(num(r.dl) - r.goc) > 1e-6 ? r.dl : '' })));
    const cb = G.ktCanhBao(st.rows);
    return { viec, bon: false, ds, binh: binh.length ? Math.round(nb * 100) / 100 : '', sp: ds.map((x) => x.sp).join(' + '), cachLy: Math.max(0, ...ds.map((a) => +a.cachLy || 0)), loai: st.loai, vd: st.vd,
      vtThem: st.them.slice(), ct, V: binh.length ? V : '', n: binh.length ? n : '', r: binh.length ? rr : '', W: binh.length ? W : '', A: '', doiThuoc: !ct, canhBao: cb }; };

  /* ===== lưu xong: có cảnh báo thì báo Trưởng bộ phận ===== */
  const ghi0 = G.ghiPhanThuoc;
  if (ghi0) G.ghiPhanThuoc = async (pb, ...a) => { if (pb && pb.vtThem && pb.vtThem.length && Array.isArray(a[0])) a[0] = [...new Set(a[0].concat(pb.vtThem))]; const kq = await ghi0(pb, ...a);
    if (pb && pb.canhBao && pb.canhBao.length) { const ng = (S.u && S.u.ten) || ''; const vts = a[0] || []; const vt = vts.slice(0, 3).map((m) => (G.vt && (G.vt(m) || {}).ten) || m).join(', ') + (vts.length > 3 ? ' +' + (vts.length - 3) : '');
      const maCB = 'CB-PT-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      try { await API.goi('ghi', { bang: 'CanhBao', imLang: true, dong: { 'Mã': maCB, 'Ngày': '', 'Gửi cho': 'Trưởng bộ phận', 'Người ghi': ng, 'Loại': 'Pha thuốc', 'Mã bản ghi': pb.viec || '', 'Link': 'phunbon',
        'Nội dung': `${ng} pha ${pb.sp}${pb.binh ? ' (' + String(pb.binh).replace('.', ',') + ' bình ' + pb.V + ' L)' : ''}${vt ? ' · ' + vt : ''}: ${pb.canhBao.join('; ')}. Cần kiểm tra.` } }); } catch (e) { console.warn(e); }
      /* 12/12: tự đưa vào mục "Lưu ý trong họp" của họp thứ Hai (⚠ Pha kỵ) */
      try { await API.goi('ghi', { bang: 'DuaVaoHop', dong: { 'Mã': G.ma('GH'), 'Ngày': '', 'Loại': 'Pha kỵ', 'Liên kết': '#/phunbon', 'Tiêu đề': maCB, 'Nội dung': `Pha thuốc sai · ${ng}: ${pb.sp}${vt ? ' · ' + vt : ''} → ${pb.canhBao.join('; ')}`, 'Đội': (S.u && S.u.doi) || 'Đội cơ động', 'Trạng thái': 'Chờ họp', 'Người ghi': ng } }); } catch (e) { console.warn(e); } }
    return kq; };

  /* 12/12: cảnh báo pha thuốc đã có trước bản này → đưa vào họp một lần (Trưởng bộ phận mở app) */
  G.phaVaoHop = async () => { if (!G.laAnhVu || !G.laAnhVu()) return 0;
    const d = await API.goi('docNhieu', { ds: [{ bang: 'CanhBao', loc: { 'Ngày': { tu: G.congNgay(API.ngay(), -30) } } }, { bang: 'DuaVaoHop', gioiHan: 1000 }] });
    const co = new Set((d.DuaVaoHop || []).map((x) => x['Tiêu đề'])); let n = 0;
    for (const x of (d.CanhBao || []).filter((x) => x['Loại'] === 'Pha thuốc' && !co.has(x['Mã']))) {
      await API.goi('ghi', { bang: 'DuaVaoHop', dong: { 'Mã': G.ma('GH'), 'Ngày': '', 'Loại': 'Pha kỵ', 'Liên kết': '#/phunbon', 'Tiêu đề': x['Mã'], 'Nội dung': 'Pha thuốc sai · ' + String(x['Nội dung'] || '').replace(/\. Cần kiểm tra\.$/, ''), 'Đội': (((S.dm && S.dm.nguoi) || []).find((u) => u.ten === x['Người ghi']) || {}).doi || 'Đội cơ động', 'Trạng thái': 'Chờ họp', 'Người ghi': x['Người ghi'] || '' } }); n++; }
    return n; };
  setTimeout(() => { try { if (S.u && G.laAnhVu && G.laAnhVu() && !localStorage.getItem('pvh1212')) G.phaVaoHop().then(() => localStorage.setItem('pvh1212', '1')).catch(() => {}); } catch (e) { /* bỏ qua */ } }, 6000);

  /* chuông Trưởng bộ phận: cảnh báo pha thuốc 14 ngày */
  const ch0 = G.dsChuong;
  if (ch0) G.dsChuong = async () => { const out = await ch0(); try { if (!G.laAnhVu || !G.laAnhVu()) return out;
    const ds = ((await G.doc('CanhBao', { 'Ngày': { tu: G.congNgay(API.ngay(), -14) } }).catch(() => [])) || []).filter((x) => x['Loại'] === 'Pha thuốc');
    ds.slice(-20).reverse().forEach((x) => out.push({ ten: '⚠️ Pha thuốc sai: đã đưa vào họp thứ Hai', phu: String(x['Nội dung'] || '').slice(0, 160), link: 'hop' })); } catch (e) { /* bỏ qua */ } return out; };
})();
