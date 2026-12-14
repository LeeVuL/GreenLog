/* GreenLog 0.18.0 · 14/12/2026 · YÊU CẦU 1 + 2
   1. Bộ lọc dùng chung cho mọi báo cáo: lọc theo TỪNG cột, đúng kiểu dữ liệu (khoảng ngày, khoảng số, chọn nhiều giá trị, tìm chữ),
      dùng riêng hoặc kết hợp (điều kiện VÀ). Có cột ảo "Khu vực (cụm)" suy từ vị trí.
   2. Biểu đồ dùng chung: chọn chỉ tiêu (có đơn vị), theo ngày / tuần / tháng, kèm biểu đồ cơ cấu theo một cột.
   Bảng, số tổng, biểu đồ và file xuất cùng lấy MỘT danh sách dòng đã lọc → luôn khớp nhau. */
(function () {
  const API = window.GL_API; const G = window.GL; const { esc } = G;
  const num = (v) => { if (typeof v === 'number') return v; const s = String(v == null ? '' : v).trim().replace(/\s/g, ''); if (!/^-?[\d.,]+$/.test(s)) return NaN; const t = /,\d{1,3}$/.test(s) && !/\.\d{3},/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); return +t; };
  G.soHoc = num;
  const so = (n, k) => G.so(Math.round((+n || 0) * 100) / 100, k == null ? 2 : k);
  const KHU = 'Khu vực (cụm)';
  const laNgay = (v) => /^\d{4}-\d{2}-\d{2}/.test(String(v || ''));
  const tenMa = { 'Mã vị trí': (v) => (G.tenVT ? G.tenVT(v) : v), 'Mã việc': (v) => (G.dvTen ? G.dvTen(v) : v) };

  /* giá trị của 1 ô (kể cả cột ảo) */
  const gtO = (r, c) => {
    if (c === KHU) { const ma = String(r['Mã vị trí'] || '').split(',')[0]; const v = ma && G.vt ? G.vt(ma) : null; return (v && v.cum) || r['Cụm'] || r['Khu vực'] || ''; }
    const v = r[c]; return Array.isArray(v) ? v.join(', ') : v == null ? '' : v;
  };
  G.gtO = gtO;
  const hien = (c, v) => (tenMa[c] && v ? tenMa[c](v) : String(v));

  /* đoán kiểu cột từ dữ liệu */
  const kieu = (rows, c) => {
    if (c === KHU) return 'nhom';
    const vs = rows.map((r) => gtO(r, c)).filter((v) => v !== '' && v != null).slice(0, 400);
    if (!vs.length) return 'nhom';
    if (/^(Ngày|Thời gian|Ngày giờ|Giờ tạo|Ngày trồng|Ngày phát hiện|Ngày báo|Ngày xong|Bắt đầu ngày)/.test(c) || vs.filter(laNgay).length >= vs.length * 0.8) return 'ngay';
    if (!/^Mã|Giờ|SĐT|sdt|Kỳ$|Tuần|Năm|Tháng|STT/.test(c) && vs.filter((v) => !isNaN(num(v))).length >= vs.length * 0.9) return 'so';
    const kh = new Set(vs.map(String)); if (kh.size <= 80 || kh.size <= vs.length * 0.5) return 'nhom';
    return 'chu';
  };
  G.kieuCot = kieu;
  const cotLoc = (rows, cot) => { const c = cot.filter((k) => k && !/^_|^Ảnh|Hóa đơn|File|^Dấu ảnh|^Nguồn ảnh|^Lịch sử$/.test(k));
    if (rows.some((r) => r['Mã vị trí']) && !c.includes(KHU)) c.splice(Math.max(0, c.indexOf('Mã vị trí')), 0, KHU); return c; };
  G.cotLoc = cotLoc;

  /* áp điều kiện: VÀ giữa các điều kiện */
  const khop = (r, d) => { const v = gtO(r, d.c);
    if (d.k === 'nhom') return !d.v || !d.v.length || d.v.includes(String(v));
    if (d.k === 'so') { const n = num(v); if (d.min !== '' && d.min != null && !(n >= +d.min)) return false; if (d.max !== '' && d.max != null && !(n <= +d.max)) return false; return true; }
    if (d.k === 'ngay') { const n = String(v).slice(0, 10); if (d.tu && !(n >= d.tu)) return false; if (d.den && !(n <= d.den)) return false; return true; }
    return !d.q || String(v).toLowerCase().includes(String(d.q).toLowerCase()); };
  const coDK = (d) => (d.k === 'nhom' ? d.v && d.v.length : d.k === 'so' ? (d.min !== '' && d.min != null) || (d.max !== '' && d.max != null) : d.k === 'ngay' ? d.tu || d.den : !!d.q);
  G.apLoc = (rows, st) => { const ds = ((st && st.dk) || []).filter(coDK); const q = st && st.chu ? st.chu.toLowerCase() : '';
    return rows.filter((r) => ds.every((d) => khop(r, d)) && (!q || Object.keys(r).map((k) => hien(k, gtO(r, k))).join(' ').toLowerCase().includes(q))); };
  const moTa1 = (d) => (d.k === 'nhom' ? `${d.c}: ${d.v.map((x) => hien(d.c, x)).join(', ')}` : d.k === 'so' ? `${d.c} ${d.min !== '' && d.min != null ? '≥ ' + d.min : ''}${d.min !== '' && d.min != null && d.max !== '' && d.max != null ? ' và ' : ''}${d.max !== '' && d.max != null ? '≤ ' + d.max : ''}`
    : d.k === 'ngay' ? `${d.c}: ${d.tu ? G.ngayVN(d.tu) : '…'} → ${d.den ? G.ngayVN(d.den) : '…'}` : `${d.c} có "${d.q}"`);
  G.moTaLoc = (st) => [].concat(((st && st.dk) || []).filter(coDK).map(moTa1), st && st.chu ? [`Tìm chữ: "${st.chu}"`] : []);
  G.dangLoc = (st) => G.moTaLoc(st).length > 0;

  /* giao diện bộ lọc: chip điều kiện + "＋ Thêm điều kiện" → chọn cột → nhập theo kiểu */
  G.veBoLoc = (goc, o) => {
    const st = o.st; st.dk = st.dk || []; const rows = o.rows; const cot = cotLoc(rows, o.cot);
    const dsDK = st.dk.filter(coDK); const nLoc = o.nLoc != null ? o.nLoc : G.apLoc(rows, st).length;
    goc.innerHTML = `<div class="the bo-loc" style="padding:10px 12px"><div class="hang" style="gap:6px;flex-wrap:wrap;align-items:center"><b class="gian">🔎 Lọc · ${nLoc}/${rows.length} dòng</b>
        ${dsDK.length || st.chu ? '<button type="button" class="nut nho" data-bl="xoa">✕ Bỏ hết lọc</button>' : ''}</div>
      <div class="hang" style="gap:6px;flex-wrap:wrap;margin:8px 0">${dsDK.map((d) => `<span class="chip xanh" style="display:inline-flex;gap:6px;align-items:center;cursor:pointer" data-sua="${st.dk.indexOf(d)}">${esc(moTa1(d).slice(0, 80))}<b data-bo="${st.dk.indexOf(d)}" style="padding:0 4px">✕</b></span>`).join('')}</div>
      <div class="hang" style="gap:6px;flex-wrap:wrap"><input type="search" data-bl="chu" value="${esc(st.chu || '')}" placeholder="Tìm chữ trong mọi cột" class="gian" style="min-width:150px">
        <select data-bl="cot" style="max-width:220px"><option value="">＋ Lọc theo cột…</option>${cot.map((c) => `<option value="${esc(c)}">${esc(c === 'Mã vị trí' ? 'Vị trí' : c === 'Mã việc' ? 'Việc' : c)}</option>`).join('')}</select></div>
      <div data-bl="form"></div></div>`;
    const xong = () => { if (o.doi) o.doi(); };
    goc.querySelector('[data-bl="chu"]').onchange = (e) => { st.chu = e.target.value.trim(); xong(); };
    const bx = goc.querySelector('[data-bl="xoa"]'); if (bx) bx.onclick = () => { st.dk = []; st.chu = ''; xong(); };
    goc.querySelectorAll('[data-bo]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); st.dk.splice(+b.dataset.bo, 1); xong(); }; });
    goc.querySelectorAll('[data-sua]').forEach((b) => { b.onclick = () => moForm(st.dk[+b.dataset.sua].c); });
    goc.querySelector('[data-bl="cot"]').onchange = (e) => { if (e.target.value) moForm(e.target.value); };
    function moForm(c) {
      const k = kieu(rows, c); let d = st.dk.find((x) => x.c === c); const moi = !d; if (!d) d = { c, k };
      const f = goc.querySelector('[data-bl="form"]'); const nhan = esc(c === 'Mã vị trí' ? 'Vị trí' : c === 'Mã việc' ? 'Việc' : c);
      if (k === 'nhom') {
        const dem = {}; rows.forEach((r) => { const v = String(gtO(r, c)); if (v !== '') dem[v] = (dem[v] || 0) + 1; });
        const vs = Object.keys(dem).sort((a, b) => hien(c, a).localeCompare(hien(c, b), 'vi')); const chon = new Set(d.v || []);
        f.innerHTML = `<div class="the" style="margin:8px 0 0;background:var(--nen2,#F4F7F2)"><b>${nhan}</b> <span class="mo">· chọn một hoặc nhiều giá trị</span>
          ${vs.length > 8 ? '<input type="search" data-tim placeholder="Tìm giá trị…" style="margin:6px 0">' : ''}
          <div data-ds style="max-height:240px;overflow:auto;margin-top:6px">${vs.map((v) => `<label class="hang" style="gap:8px;padding:6px 2px;border-bottom:1px solid #eee" data-gt="${esc(hien(c, v).toLowerCase())}"><input type="checkbox" value="${esc(v)}" ${chon.has(v) ? 'checked' : ''} style="width:20px;height:20px"><span class="gian">${esc(hien(c, v))}</span><small class="mo">${dem[v]}</small></label>`).join('') || '<p class="mo">Cột này chưa có giá trị.</p>'}</div>
          <div class="nhom-nut" style="margin-top:8px"><button type="button" class="nut" data-huy>Đóng</button><button type="button" class="nut chinh" data-ap>Áp dụng</button></div></div>`;
        const tim = f.querySelector('[data-tim]'); if (tim) tim.oninput = () => { const t = tim.value.toLowerCase(); f.querySelectorAll('[data-gt]').forEach((l) => { l.style.display = l.dataset.gt.includes(t) ? '' : 'none'; }); };
        f.querySelector('[data-ap]').onclick = () => { d.v = [...f.querySelectorAll('input[type=checkbox]:checked')].map((i) => i.value); luu(); };
      } else if (k === 'so') {
        const ns = rows.map((r) => num(gtO(r, c))).filter((n) => !isNaN(n)); const mn = ns.length ? Math.min(...ns) : 0; const mx = ns.length ? Math.max(...ns) : 0;
        f.innerHTML = `<div class="the" style="margin:8px 0 0;background:var(--nen2,#F4F7F2)"><b>${nhan}</b> <span class="mo">· khoảng giá trị (đang có ${so(mn)} → ${so(mx)})</span>
          <div class="hang" style="gap:8px;margin-top:6px"><label class="o gian"><span>Từ (≥)</span><input type="number" step="any" inputmode="decimal" data-min value="${esc(d.min == null ? '' : d.min)}"></label><label class="o gian"><span>Đến (≤)</span><input type="number" step="any" inputmode="decimal" data-max value="${esc(d.max == null ? '' : d.max)}"></label></div>
          <div class="nhom-nut"><button type="button" class="nut" data-huy>Đóng</button><button type="button" class="nut chinh" data-ap>Áp dụng</button></div></div>`;
        f.querySelector('[data-ap]').onclick = () => { d.min = f.querySelector('[data-min]').value; d.max = f.querySelector('[data-max]').value; luu(); };
      } else if (k === 'ngay') {
        f.innerHTML = `<div class="the" style="margin:8px 0 0;background:var(--nen2,#F4F7F2)"><b>${nhan}</b> <span class="mo">· khoảng ngày</span>
          <div class="chon boc" style="margin-top:6px">${[['thang', 'Tháng này'], ['thangtruoc', 'Tháng trước'], ['tuan', '7 ngày qua']].map(([a, b]) => `<button type="button" data-nhanh="${a}">${b}</button>`).join('')}</div>
          <div class="hang" style="gap:8px"><label class="o gian"><span>Từ ngày</span><input type="date" data-tu value="${esc(d.tu || '')}"></label><label class="o gian"><span>Đến ngày</span><input type="date" data-den value="${esc(d.den || '')}"></label></div>
          <div class="nhom-nut"><button type="button" class="nut" data-huy>Đóng</button><button type="button" class="nut chinh" data-ap>Áp dụng</button></div></div>`;
        f.querySelectorAll('[data-nhanh]').forEach((b) => { b.onclick = () => { const h = API.ngay(); const y = +h.slice(0, 4), m = +h.slice(5, 7); let a, z;
          if (b.dataset.nhanh === 'thang') { a = h.slice(0, 8) + '01'; z = h; } else if (b.dataset.nhanh === 'thangtruoc') { a = API.ngay(new Date(y, m - 2, 1)); z = API.ngay(new Date(y, m - 1, 0)); } else { a = G.congNgay(h, -6); z = h; }
          f.querySelector('[data-tu]').value = a; f.querySelector('[data-den]').value = z; }; });
        f.querySelector('[data-ap]').onclick = () => { d.tu = f.querySelector('[data-tu]').value; d.den = f.querySelector('[data-den]').value; luu(); };
      } else {
        f.innerHTML = `<div class="the" style="margin:8px 0 0;background:var(--nen2,#F4F7F2)"><label class="o"><span>${nhan} có chứa</span><input type="search" data-q value="${esc(d.q || '')}"></label>
          <div class="nhom-nut"><button type="button" class="nut" data-huy>Đóng</button><button type="button" class="nut chinh" data-ap>Áp dụng</button></div></div>`;
        f.querySelector('[data-ap]').onclick = () => { d.q = f.querySelector('[data-q]').value.trim(); luu(); };
      }
      f.querySelector('[data-huy]').onclick = () => { f.innerHTML = ''; goc.querySelector('[data-bl="cot"]').value = ''; };
      function luu() { if (moi) st.dk.push(d); st.dk = st.dk.filter(coDK); xong(); }
    }
  };

  /* ---------------- BIỂU ĐỒ ---------------- */
  const DV_COT = [[/kg/i, 'kg'], [/m³|m3/i, 'm³'], [/lít|\(l\)/i, 'lít'], [/chuyến/i, 'chuyến'], [/bình/i, 'bình'], [/giờ|Số giờ/i, 'giờ'], [/bao/i, 'bao'], [/chậu/i, 'chậu'], [/công/i, 'công'], [/người/i, 'người'], [/tiền|giá|VNĐ|đ\)/i, 'đ'], [/điểm/i, 'điểm'], [/phút/i, 'phút'], [/ngày/i, 'ngày'], [/%/, '%']];
  const dvCot = (c) => { const m = String(c).match(/\(([^)]+)\)\s*$/); if (m && m[1].length <= 8) return m[1]; const x = DV_COT.find(([re]) => re.test(c)); return x ? x[1] : ''; };
  const COT_DVT = ['ĐVT', 'Đơn vị', 'Đơn vị tính'];
  /* chỉ tiêu: số lần ghi + mỗi cột số (tách theo đơn vị nếu bảng có cột ĐVT) */
  G.chiTieu = (rows, cot, mac) => {
    const ct = [{ k: '_dem', ten: 'Số lần ghi', dv: 'lần', gt: () => 1 }];
    const cDV = COT_DVT.find((c) => rows.some((r) => r[c]));
    cotLoc(rows, cot).filter((c) => c !== KHU && kieu(rows, c) === 'so' && !/^(STT|Lần|Kỳ)$/.test(c)).forEach((c) => {
      const dvs = cDV && /Số lượng|Tổng lượng|Lượng|Liều/.test(c) ? [...new Set(rows.map((r) => String(r[cDV] || '').trim()).filter(Boolean))] : [];
      if (dvs.length > 1) dvs.forEach((u) => ct.push({ k: c + '|' + u, ten: c, dv: u, gt: (r) => (String(r[cDV] || '').trim() === u ? num(gtO(r, c)) || 0 : 0) }));
      else ct.push({ k: c, ten: c, dv: dvs[0] || dvCot(c) || (cDV ? '' : ''), gt: (r) => num(gtO(r, c)) || 0 });
    });
    (mac || []).forEach((m) => { if (ct.some((x) => x.k === m.k)) return; const mau = rows.slice(0, 300);
      /* cột số trùng với chỉ tiêu chính (cùng giá trị mọi dòng) → bỏ cột, giữ tên chỉ tiêu chính */
      for (let i = ct.length - 1; i >= 1; i--) if (mau.length && mau.every((r) => Math.abs((ct[i].gt(r) || 0) - (m.gt(r) || 0)) < 1e-9)) ct.splice(i, 1);
      ct.splice(1, 0, m); });
    return ct;
  };
  const tuanDau = (d) => { const x = new Date(d + 'T00:00:00'); const t = (x.getDay() + 6) % 7; return G.congNgay(d, -t); };
  /* gom theo ngày / tuần / tháng */
  G.gomThoiGian = (rows, ngayCua, gt, kieuTG, tu, den) => {
    const khoa = (n) => (kieuTG === 'thang' ? n.slice(0, 7) : kieuTG === 'tuan' ? tuanDau(n) : n);
    const o = {}; rows.forEach((r) => { const n = String(ngayCua(r) || '').slice(0, 10); if (!laNgay(n)) return; const k = khoa(n); o[k] = (o[k] || 0) + gt(r); });
    const truc = []; if (tu && den && laNgay(tu) && laNgay(den)) { let d = khoa(tu); const het = khoa(den); let an = 0;
      while (d <= het && an++ < 800) { truc.push(d); d = kieuTG === 'thang' ? API.ngay(new Date(+d.slice(0, 4), +d.slice(5, 7), 1)).slice(0, 7) : G.congNgay(d, kieuTG === 'tuan' ? 7 : 1); } }
    Object.keys(o).forEach((k) => { if (!truc.includes(k)) truc.push(k); }); truc.sort();
    return truc.map((k) => [k, o[k] || 0]);
  };
  const nhanTG = (k, kieuTG) => (kieuTG === 'thang' ? 'T' + (+k.slice(5, 7)) + '/' + k.slice(2, 4) : kieuTG === 'tuan' ? 'Tuần ' + G.ngayVN(k).slice(0, 5) : G.ngayVN(k).slice(0, 5));
  const svgCot = (ds, mau, dv, nhan) => {
    const W = Math.max(320, ds.length * 26 + 40); const H = 170; const mx = Math.max(1e-9, ...ds.map((x) => x[1])); const bw = Math.max(6, Math.min(34, (W - 40) / ds.length - 4));
    const buoc = Math.ceil(ds.length / 12);
    return `<div style="overflow-x:auto"><svg viewBox="0 0 ${W} ${H + 34}" width="${W}" height="${H + 34}" role="img" aria-label="Biểu đồ cột" style="max-width:none;font-family:inherit">
      <line x1="30" y1="${H}" x2="${W}" y2="${H}" stroke="#cfd8cc"/><text x="2" y="12" font-size="10" fill="#6b7a6e">${esc(so(mx))}</text><text x="2" y="${H}" font-size="10" fill="#6b7a6e">0</text>
      ${ds.map(([k, v], i) => { const x = 34 + i * ((W - 40) / ds.length); const h = mx ? Math.round(v / mx * (H - 18)) : 0;
        return `<g><title>${esc(nhan(k))}: ${esc(so(v))} ${esc(dv)}</title><rect x="${x.toFixed(1)}" y="${H - h}" width="${bw.toFixed(1)}" height="${h}" rx="3" fill="${mau}"/>${v && ds.length <= 31 ? `<text x="${(x + bw / 2).toFixed(1)}" y="${H - h - 3}" font-size="9" text-anchor="middle" fill="#14261B">${esc(so(v, v >= 100 ? 0 : 1))}</text>` : ''}
          ${i % buoc === 0 ? `<text x="${(x + bw / 2).toFixed(1)}" y="${H + 14}" font-size="9.5" text-anchor="middle" fill="#4b5a4f">${esc(nhan(k))}</text>` : ''}</g>`; }).join('')}</svg></div>`; };
  const svgNgang = (ds, mau, dv) => { const mx = Math.max(1e-9, ...ds.map((x) => x[1])); const tong = ds.reduce((a, x) => a + x[1], 0) || 1;
    return `<div>${ds.map(([k, v]) => `<div style="display:grid;grid-template-columns:minmax(90px,38%) 1fr auto;gap:8px;align-items:center;margin:4px 0" title="${esc(k)}: ${esc(so(v))} ${esc(dv)}"><span style="font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(k)}</span>
      <span style="background:#EDF2EA;border-radius:6px;height:14px"><i style="display:block;height:14px;border-radius:6px;background:${mau};width:${Math.max(1, Math.round(v / mx * 100))}%"></i></span><b style="font-size:12.5px;white-space:nowrap">${esc(so(v))} ${esc(dv)} <span class="mo">${Math.round(v / tong * 100)}%</span></b></div>`).join('')}</div>`; };

  /* khung biểu đồ: chỉ tiêu + thời gian + cơ cấu. o: { rows, cot, ngay(r), st, tu, den, mac:[chỉ tiêu ưu tiên], doi } → trả { ct, chuoi, coCau } để xuất */
  G.veBieuDo = (goc, o) => {
    const st = o.st; const rows = o.rows; const ct = G.chiTieu(rows, o.cot, o.mac);
    if (!ct.some((x) => x.k === st.bd)) st.bd = (o.mac && o.mac[0] && o.mac[0].k) || (ct[1] ? ct[1].k : '_dem');
    const c = ct.find((x) => x.k === st.bd) || ct[0];
    { const dn = ((o.stLoc && o.stLoc.dk) || []).find((x) => x.k === 'ngay' && (x.tu || x.den)); if (dn) { o = Object.assign({}, o); if (dn.tu && (!o.tu || dn.tu > o.tu)) o.tu = dn.tu; if (dn.den && (!o.den || dn.den < o.den)) o.den = dn.den; } }
    const soNgay = o.tu && o.den ? Math.round((new Date(o.den) - new Date(o.tu)) / 864e5) + 1 : 31;
    const tg = st.tg || (soNgay > 92 ? 'thang' : soNgay > 45 ? 'tuan' : 'ngay');
    const chuoi = G.gomThoiGian(rows, o.ngay, c.gt, tg, o.tu, o.den); const tong = rows.reduce((a, r) => a + c.gt(r), 0);
    const cotCC = cotLoc(rows, o.cot).filter((k) => kieu(rows, k) === 'nhom' && !/^Mã (NK|GD|PS|KHT|ĐT|DH|phiếu)|^Giờ|Ngày/.test(k)).filter((k) => new Set(rows.map((r) => String(gtO(r, k))).filter(Boolean)).size > 1);
    if (!cotCC.includes(st.cc)) st.cc = ['Tên cây', 'Sản phẩm', 'Loại hàng', 'Loại dịch hại', 'Tên VT', 'Loại việc', 'Nhóm', 'Khu vực (cụm)', 'Loại ghi', 'Việc', 'Đội', 'Người ghi', 'Người'].find((k) => cotCC.includes(k)) || cotCC.find((k) => !/^(ĐVT|Đơn vị)$/.test(k)) || cotCC[0] || '';
    const cc = {}; if (st.cc) rows.forEach((r) => { const k = hien(st.cc, gtO(r, st.cc)) || '—'; cc[k] = (cc[k] || 0) + c.gt(r); });
    const coCau = Object.keys(cc).map((k) => [k, cc[k]]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
    const tenCT = (x) => `${x.ten}${x.dv ? ' (' + x.dv + ')' : ''}`;
    goc.innerHTML = `<div class="the bd-chung"><div class="hang" style="gap:8px;flex-wrap:wrap;align-items:flex-end"><label class="o gian" style="margin:0"><span>Chỉ tiêu biểu đồ</span><select data-bd="ct">${ct.map((x) => `<option value="${esc(x.k)}" ${x.k === c.k ? 'selected' : ''}>${esc(tenCT(x))}</option>`).join('')}</select></label>
        <div class="chon" style="margin:0">${[['ngay', 'Ngày'], ['tuan', 'Tuần'], ['thang', 'Tháng']].map(([a, b]) => `<button type="button" data-tg="${a}" class="${tg === a ? 'dang' : ''}">${b}</button>`).join('')}</div></div>
      <div style="margin:10px 0 4px"><b>${esc(tenCT(c))} theo ${tg === 'thang' ? 'tháng' : tg === 'tuan' ? 'tuần' : 'ngày'}</b> · tổng <b style="color:#1F6B35">${esc(so(tong))} ${esc(c.dv)}</b>${G.dangLoc(o.stLoc) ? ' <span class="chip xanh">theo bộ lọc</span>' : ''}</div>
      ${rows.length ? svgCot(chuoi, '#1F6B35', c.dv, (k) => nhanTG(k, tg)) : '<p class="mo">Không có dữ liệu thỏa bộ lọc.</p>'}
      ${st.cc && coCau.length ? `<div class="hang" style="gap:8px;margin-top:12px;align-items:center"><b class="gian">Cơ cấu ${esc(tenCT(c))} theo</b><select data-bd="cc" style="max-width:200px">${cotCC.map((k) => `<option ${k === st.cc ? 'selected' : ''} value="${esc(k)}">${esc(k === 'Mã vị trí' ? 'Vị trí' : k === 'Mã việc' ? 'Việc' : k)}</option>`).join('')}</select></div>${svgNgang(coCau.slice(0, 15), '#8DC63F', c.dv)}${coCau.length > 15 ? `<p class="mo">+${coCau.length - 15} mục khác (có trong file xuất)</p>` : ''}` : ''}</div>`;
    goc.querySelector('[data-bd="ct"]').onchange = (e) => { st.bd = e.target.value; G.veBieuDo(goc, o); };
    goc.querySelectorAll('[data-tg]').forEach((b) => { b.onclick = () => { st.tg = b.dataset.tg; G.veBieuDo(goc, o); }; });
    const s2 = goc.querySelector('[data-bd="cc"]'); if (s2) s2.onchange = (e) => { st.cc = e.target.value; G.veBieuDo(goc, o); };
    const kq = { ct: c, tenCT: tenCT(c), tong, chuoi, tg, coCau, cc: st.cc, nhan: (k) => nhanTG(k, tg) }; st._kq = kq; if (o.doiBD) o.doiBD(kq); return kq;
  };
  /* các sheet phụ cho file xuất: bộ lọc + số liệu biểu đồ */
  G.sheetLoc = (stLoc, kq, them) => {
    const sh = [{ ten: 'Bộ lọc', hang: [['Điều kiện lọc']].concat((G.moTaLoc(stLoc).length ? G.moTaLoc(stLoc) : ['Không lọc (toàn bộ dữ liệu trong kỳ)']).map((x) => [x])).concat(them || []) }];
    if (kq) { sh.push({ ten: 'Biểu đồ', hang: [[kq.tg === 'thang' ? 'Tháng' : kq.tg === 'tuan' ? 'Tuần (từ thứ Hai)' : 'Ngày', kq.tenCT]].concat(kq.chuoi.map(([k, v]) => [kq.tg === 'ngay' ? G.ngayVN(k) : kq.nhan(k), Math.round(v * 100) / 100])).concat([['Tổng', Math.round(kq.tong * 100) / 100]]) });
      if (kq.coCau.length) sh.push({ ten: 'Cơ cấu', hang: [[kq.cc, kq.tenCT]].concat(kq.coCau.map(([k, v]) => [k, Math.round(v * 100) / 100])) }); }
    return sh;
  };
  G.htmlLocBD = (stLoc, kq) => `${G.moTaLoc(stLoc).length ? `<p><b>Bộ lọc:</b> ${esc(G.moTaLoc(stLoc).join(' · '))}</p>` : ''}${kq ? `<h3>${esc(kq.tenCT)} theo ${kq.tg === 'thang' ? 'tháng' : kq.tg === 'tuan' ? 'tuần' : 'ngày'} · tổng ${esc(so(kq.tong))} ${esc(kq.ct.dv)}</h3>${svgCot(kq.chuoi, '#1F6B35', kq.ct.dv, kq.nhan)}${kq.coCau.length ? `<h3>Cơ cấu theo ${esc(kq.cc)}</h3>${svgNgang(kq.coCau.slice(0, 20), '#8DC63F', kq.ct.dv)}` : ''}` : ''}`;
})();
