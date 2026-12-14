/* GreenLog 0.19.0 · 14/12/2026 · YÊU CẦU 6: một giao diện CHI TIẾT CÔNG VIỆC dùng chung cho mọi việc (hằng ngày, định kỳ, phát sinh)
   Mẫu tham chiếu: màn "Hỗ trợ vệ sinh bãi biển" — chọn kỳ → thẻ tổng hợp số lớn → danh sách lần ghi theo ngày, ca, người, khu vực,
   trạng thái, ảnh ngay dưới từng lần ghi. Thêm: bộ lọc theo từng cột, biểu đồ, xuất báo cáo, quyền Trưởng bộ phận trên từng lần ghi.
   - Không tạo bản ghi mới: đọc thẳng dữ liệu, ảnh đã có (G.BC_VIEC mô tả mỗi việc: bảng, lọc, chỉ số).
   - Ảnh: thu nhỏ w320, tải lười, lưu đệm (sw.js), bấm phóng to và vuốt sang ảnh khác (G.thuVienAnh, dùng cho cả app).
   - Một thành phần duy nhất (G.veCTV) cho mọi việc; thêm việc mới chỉ cần thêm 1 dòng mô tả vào G.BC_VIEC. */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc } = G;
  const num = (v) => (G.soHoc ? G.soHoc(v) : +v) || 0;
  const so = (n, k) => G.so(Math.round((+n || 0) * 100) / 100, k == null ? 2 : k);
  const hn = () => API.ngay();

  /* ---------------- ẢNH: thu nhỏ + thư viện phóng to, vuốt ---------------- */
  const coAnh = (u, w) => String(u || '').replace(/([?&]sz=)w\d+/, '$1w' + w).replace(/=w\d+(-h\d+)?$/, '=w' + w);
  G.anhNho = (u) => coAnh(u, 320); G.anhLon = (u) => coAnh(u, 1600);
  G.thuVienAnh = (ds, i) => {
    ds = (ds || []).filter((x) => x && (x.url || typeof x === 'string')).map((x) => (typeof x === 'string' ? { url: x } : x)); if (!ds.length) return;
    let k = Math.max(0, Math.min(ds.length - 1, i || 0));
    const l = G.h(`<div class="lop-phu den tv-anh" style="align-items:center;justify-content:center;flex-direction:column;touch-action:pan-y;user-select:none">
      <div style="position:fixed;top:10px;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:0 12px;color:#fff;z-index:2"><b data-dem style="font-size:14px"></b><button type="button" data-dong class="nut nho" style="background:#0008;color:#fff;border-color:#fff6">✕ Đóng</button></div>
      <img data-img alt="" style="max-width:96vw;max-height:78vh;border-radius:8px;object-fit:contain;transition:opacity .15s">
      <div data-cap style="color:#fff;font-size:13px;margin-top:10px;text-align:center;max-width:92vw"></div>
      <button type="button" data-lui aria-label="Ảnh trước" style="position:fixed;left:6px;top:50%;font-size:30px;background:#0006;color:#fff;border:0;border-radius:50%;width:46px;height:46px">‹</button>
      <button type="button" data-toi aria-label="Ảnh sau" style="position:fixed;right:6px;top:50%;font-size:30px;background:#0006;color:#fff;border:0;border-radius:50%;width:46px;height:46px">›</button>
      ${G.laAnhVu() && G.ghimHop ? '<button type="button" class="nut chanh" data-ghim style="position:fixed;bottom:22px;right:18px">📌 Đưa vào họp</button>' : ''}</div>`);
    const img = l.querySelector('[data-img]');
    const ve = () => { const a = ds[k]; img.style.opacity = '.3'; img.src = G.anhLon(a.url); img.onload = () => { img.style.opacity = '1'; };
      l.querySelector('[data-dem]').textContent = `${k + 1} / ${ds.length}`; l.querySelector('[data-cap]').textContent = a.cap || '';
      l.querySelector('[data-lui]').style.visibility = k > 0 ? 'visible' : 'hidden'; l.querySelector('[data-toi]').style.visibility = k < ds.length - 1 ? 'visible' : 'hidden';
      [k - 1, k + 1].forEach((j) => { if (ds[j]) { const p = new Image(); p.src = G.anhLon(ds[j].url); } }); };
    const di = (d) => { const j = k + d; if (j >= 0 && j < ds.length) { k = j; ve(); } };
    const dong = () => { l.remove(); document.removeEventListener('keydown', phim); };
    const phim = (e) => { if (e.key === 'ArrowLeft') di(-1); else if (e.key === 'ArrowRight') di(1); else if (e.key === 'Escape') dong(); };
    document.addEventListener('keydown', phim);
    l.querySelector('[data-lui]').onclick = (e) => { e.stopPropagation(); di(-1); }; l.querySelector('[data-toi]').onclick = (e) => { e.stopPropagation(); di(1); };
    l.querySelector('[data-dong]').onclick = (e) => { e.stopPropagation(); dong(); };
    const gh = l.querySelector('[data-ghim]'); if (gh) gh.onclick = (e) => { e.stopPropagation(); G.ghimHop({ loai: 'Ảnh', tieuDe: ds[k].cap || 'Ảnh hiện trường', anh: [ds[k].url] }); };
    l.onclick = (e) => { if (e.target === l) dong(); };
    let x0 = null, y0 = null; l.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    l.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; const dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) di(dx < 0 ? 1 : -1); else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) dong(); });
    document.body.appendChild(l); ve();
  };
  /* mọi ảnh đang có trong app (onclick="GL.phongAnh(this.src)") → mở thư viện gồm các ảnh cùng khung, vuốt được */
  const phong0 = G.phongAnh;
  G.phongAnh = (src) => { try { const imgs = [...document.querySelectorAll('img')].filter((x) => x.src === src || x.getAttribute('src') === src);
      const im = imgs.find((x) => x.closest('.lop-phu:not(.tv-anh)')) || imgs[0]; const khung = im && (im.closest('.ctv-ds, .anh-luoi, .bc-anh, .xv-anh, .luoi-anh, .the, .lop-phu'));
      const ds = khung ? [...khung.querySelectorAll('img')].filter((x) => /onclick|phongAnh/.test(x.getAttribute('onclick') || '') || x.dataset.tv != null) : [];
      if (ds.length > 1) return G.thuVienAnh(ds.map((x) => ({ url: x.dataset.goc || x.src, cap: x.alt || x.title || '' })), Math.max(0, ds.indexOf(im))); } catch (e) { /* dùng cách cũ */ }
    return G.thuVienAnh([{ url: src }], 0) || (phong0 && 0); };

  /* ---------------- đọc 1 lần ghi theo cách chung ---------------- */
  const COT_NGUOI = ['Người', 'Người ghi', 'Người tick', 'Người đọc', 'Người phun', 'Người báo', 'Người phát hiện', 'Người tạo', 'Họ tên', 'Người chấm', 'Người gửi', 'Người lập'];
  const COT_GIO = ['Giờ', 'Giờ nhận', 'Giờ bắt đầu', 'Bắt đầu', 'Giờ tick', 'Giờ cập nhật', 'Giờ ghi', 'Ngày giờ', 'Giờ tạo', 'Thời gian'];
  const COT_TT = ['Trạng thái', 'Trạng thái (Phát hiện/Đang xử lý/Báo xong/Đã duyệt)', 'Trạng thái (Có mặt/Vắng/Về sớm)', 'Kết quả', 'Tình trạng'];
  const COT_TEN = ['Nội dung', 'Việc', 'Loại việc', 'Loại dịch hại', 'Mô tả', 'Tên cây', 'Loại hàng', 'Sản phẩm', 'Tên', 'Dịch hại', 'Tên dịch hại', 'Máy', 'Loại ghi', 'Loại'];
  const gioCua = (r) => { for (const c of COT_GIO) { const m = String(r[c] || '').match(/(\d{1,2}):(\d{2})/); if (m) return m[1].padStart(2, '0') + ':' + m[2]; } return ''; };
  const caCua = (r) => { const b = r['Buổi'] || r['Ca']; if (b) return String(b).toLowerCase().replace(/^ca\s*/, ''); const g = gioCua(r); if (!g) return ''; const h = +g.slice(0, 2); return h < 11 ? 'sáng' : h < 14 ? 'trưa' : h < 18 ? 'chiều' : 'tối'; };
  const nguoiCua = (r) => { for (const c of COT_NGUOI) if (r[c]) return String(r[c]); return ''; };
  const kvCua = (r) => { const ma = String(r['Mã vị trí'] || '').split(',').filter(Boolean); if (ma.length) return (G.tenVT ? G.tenVT(ma[0], r['Vị trí khác']) : ma[0]) + (ma.length > 1 ? ` +${ma.length - 1}` : '');
    return r['Đoạn bãi'] || r['Cụm'] || r['Khu vực'] || r['Vườn ươm'] || r['Vườn'] || r['Vị trí khác'] || r['Vị trí'] || r['Địa điểm'] || ''; };
  const ttCua = (r) => { for (const c of COT_TT) if (r[c]) return String(r[c]); return ''; };
  const chipTT = (t) => (!t ? 'xanh' : /Xong|Hoàn thành|Đã|Có mặt|Sạch|Đạt|Đóng/i.test(t) ? 'xanh' : /Đang|một phần|Chờ|Mới|Báo xong|Về sớm/i.test(t) ? 'cam' : /Chưa|Hỏng|Vắng|Không|Trễ|Lỗi/i.test(t) ? 'do' : '');
  /* tiêu đề thẻ = việc gì + cây / sản phẩm / hàng gì (14/12: "Ươm vào" phải kèm tên cây) */
  const COT_VIEC = ['Việc', 'Loại ghi', 'Loại việc', 'Nội dung', 'Mô tả', 'Loại'];
  const COT_CAI = ['Tên cây', 'Sản phẩm', 'Loại hàng', 'Loại dịch hại', 'Dịch hại', 'Tên dịch hại', 'Máy', 'Tên VT', 'Tên'];
  const tenCua = (r, b) => { const tt = ttCua(r); const v = COT_VIEC.map((c) => r[c]).find((x) => x && String(x) !== tt); const cai = COT_CAI.map((c) => r[c]).find((x) => x && String(x) !== String(v || ''));
    const t = [v, cai].filter(Boolean).map(String); if (t.length) return t.join(' · ');
    for (const c of COT_TEN) if (r[c] && String(r[c]) !== tt) return String(r[c]); return r['Mã việc'] && G.dvTen ? G.dvTen(r['Mã việc']) : b.ten; };
  const BO_SO = /^(STT|Lần|Kỳ|Năm|Tháng|Tuần|Mã|Số chữ số|Giờ|Đồng hồ|Chỉ số gốc|SĐT)/;

  /* ---------------- màn chi tiết công việc dùng chung ---------------- */
  const KY = [['ngay', 'Hôm nay'], ['tuan', 'Tuần này'], ['thang', 'Tháng này'], ['thangtruoc', 'Tháng trước'], ['ky', 'Kỳ 20→19'], ['nam', 'Từ đầu năm'], ['tuy', 'Tùy chọn']];
  const khoang = (st) => { const h = hn(); const y = h.slice(0, 4), mo = h.slice(5, 7);
    if (st.ky === 'ngay') return [h, h]; if (st.ky === 'tuan') { const t = (new Date(h + 'T00:00:00').getDay() + 6) % 7; return [G.congNgay(h, -t), h]; }
    if (st.ky === 'thangtruoc') return [API.ngay(new Date(+y, +mo - 2, 1)), API.ngay(new Date(+y, +mo - 1, 0))];
    if (st.ky === 'ky') return [S.dm.ky.tu, S.dm.ky.den]; if (st.ky === 'nam') return [y + '-01-01', h]; if (st.ky === 'tuy') return [st.tu || y + '-' + mo + '-01', st.den || h];
    return [y + '-' + mo + '-01', h]; };
  const ngayCua = (r, c) => String(r[c] || r['Ngày'] || '').slice(0, 10);
  const SO_THE = 30;

  G.veCTV = async (b) => {
    const stAll = G.man.bcviec.stCTV = G.man.bcviec.stCTV || {}; const st = stAll[b.k] = stAll[b.k] || { ky: 'thang', loc: { dk: [], chu: '' }, bd: {}, n: SO_THE };
    const [tu, den] = khoang(st); const c = b.ngay || 'Ngày';
    const m = G.khung(b.ten, `${G.ngayVN(tu)} → ${G.ngayVN(den)} · chi tiết công việc`, b.ve || '#/viec');
    m.innerHTML = '<div class="the mo">Đang tổng hợp…</div>';
    const x = await G.docNhieu([{ bang: b.bang, gioiHan: 20000 }].concat(b.ct ? [{ bang: 'NhatKyPhunBonChiTiet', gioiHan: 40000 }] : []).concat(b.extra || []));
    if (b.chuan) { try { b.chuan(x[b.bang] || [], x); } catch (e) { console.warn(e); } }
    const tatCa = x[b.bang] || [];
    const d0 = tatCa.filter((r) => { const n = ngayCua(r, c); return n >= tu && n <= den && (!b.loc || Object.keys(b.loc).every((k) => r[k] === b.loc[k])) && (!b.locFn || b.locFn(r)); });
    /* phun, bón: ghép lượng từng sản phẩm để lọc, tính, xuất theo sản phẩm */
    const ct0 = b.ct ? (() => { const nk = {}; d0.forEach((r) => { nk[r['Mã NK']] = r; }); return (x.NhatKyPhunBonChiTiet || []).filter((r) => nk[r['Mã NK']]).map((r) => Object.assign({}, nk[r['Mã NK']], r, { 'Ngày': ngayCua(nk[r['Mã NK']], c) })); })() : [];
    const cotGoc = new Set(d0.flatMap((r) => Object.keys(r)).concat(['Khu vực (cụm)']));
    const dkNK = { dk: (st.loc.dk || []).filter((q) => cotGoc.has(q.c)), chu: st.loc.chu }; const dkCT = { dk: (st.loc.dk || []).filter((q) => !cotGoc.has(q.c)) };
    let d = G.apLoc(d0, dkNK); let ct = [];
    if (b.ct) { const maD = new Set(d.map((r) => r['Mã NK'])); ct = G.apLoc(ct0.filter((r) => maD.has(r['Mã NK'])), dkCT); if (dkCT.dk.length) { const maC = new Set(ct.map((r) => r['Mã NK'])); d = d.filter((r) => maC.has(r['Mã NK'])); } }
    const cotLoc = [...new Set(d0.flatMap((r) => Object.keys(r)).concat(b.ct ? ['Sản phẩm', 'Tổng lượng', 'ĐVT'] : []))];
    const cot = b.cot || [...new Set(d.flatMap((r) => Object.keys(r)))].filter((k) => !/^Ảnh|^_|^Dấu ảnh|^Nguồn ảnh/.test(k));
    let cs = []; try { cs = b.cs(d, ct, x) || []; } catch (e) { console.warn(e); }
    let them = ''; try { them = b.them ? b.them(d, ct, x) : ''; } catch (e) { them = ''; }
    const theDS = b.gop ? b.gop(d, x) : d; /* việc định kỳ: một lần lưu = một thẻ (nhiều vị trí + ảnh chung) */
    const ds = theDS.slice().sort((a, z) => { const n1 = ngayCua(a, c) + gioCua(a), n2 = ngayCua(z, c) + gioCua(z); return n1 < n2 ? 1 : n1 > n2 ? -1 : 0; });
    const tatCaAnh = []; const anhDong = (r) => (G.anhCua ? G.anhCua([r]) : []);
    const soCuaDong = (r) => { const o = []; if (b.gt) { const v = b.gt(r); if (v) o.push(`<b>${so(v)}</b> ${esc(b.dvt || '')}`); }
      Object.keys(r).filter((k) => !BO_SO.test(k) && !/Ảnh|^_/.test(k) && r[k] !== '' && r[k] != null && !isNaN(G.soHoc ? G.soHoc(r[k]) : NaN) && !/Ngày|Giờ/.test(k)).slice(0, b.gt ? 2 : 3)
        .forEach((k) => { if (b.gt && Math.abs(num(r[k]) - b.gt(r)) < 1e-9) return; const dv = /^(Số lượng|Tổng lượng|Lượng)$/.test(k) ? (r['ĐVT'] || r['Đơn vị'] || '') : ''; o.push(`${esc(k)}: <b>${esc(String(r[k]))}</b>${dv ? ' ' + esc(dv) : ''}`); }); return o.join(' · '); };
    const veThe = (r) => { const i = theDS.indexOf(r); const tt = ttCua(r); const ng = nguoiCua(r); const kv = r._vtGon ? '' : kvCua(r); const ca = caCua(r); const g = gioCua(r); const a = anhDong(r);
      const ctR = b.ct ? ct.filter((y) => y['Mã NK'] === r['Mã NK']) : [];
      const anhHtml = a.map((p) => { const j = tatCaAnh.length; tatCaAnh.push({ url: p.url, cap: `${G.ngayVN(ngayCua(r, c))}${ca ? ' · ca ' + ca : ''}${ng ? ' · ' + ng : ''}${kv ? ' · ' + kv : ''} · ${p.loai}` });
        return `<img src="${esc(G.anhNho(p.url))}" data-goc="${esc(p.url)}" data-tv="${j}" alt="${esc(p.loai)}" loading="lazy" decoding="async" style="width:84px;height:84px;object-fit:cover;border-radius:8px;background:#EDF2EA;cursor:zoom-in">`; }).join('');
      return `<div class="the ctv-the" data-i="${i}"><div class="hang" style="gap:8px;align-items:flex-start"><div class="gian"><b>${esc(G.ngayVN(ngayCua(r, c)))}${ca ? ' · ca ' + esc(ca) : ''}${g ? ' · ' + esc(g) : ''}</b><div style="margin-top:2px">${esc(tenCua(r, b))}</div></div>
          ${tt ? `<span class="chip ${chipTT(tt)}">${/Xong|Hoàn thành/.test(tt) ? '✓ ' : ''}${esc(tt)}</span>` : '<span class="chip xanh">✓ Đã ghi</span>'}</div>
        <div class="mo" style="margin-top:4px">${ng ? '👤 ' + esc(ng) : ''}${r['Số người thực'] ? ` (${esc(r['Số người thực'])} người)` : ''}${kv ? ' · 📍 ' + esc(kv) : ''}${r['Đội'] && !kv ? ' · 👥 ' + esc(r['Đội']) : ''}${r['Nhập bổ sung'] ? ' · <span class="chip">nhập bổ sung</span>' : ''}</div>
        ${r._vtGon ? `<div style="margin-top:4px">📍 <b>${r._dong.length}</b> vị trí: ${esc(r._vtGon)}</div>` : soCuaDong(r) ? `<div style="margin-top:4px">${soCuaDong(r)}</div>` : ''}
        ${ctR.length ? `<div style="margin-top:4px">${ctR.map((y, j) => `<div class="hang" style="gap:6px">🧪 <span class="gian">${esc(y['Sản phẩm'])}</span><b>${esc(String(y['Tổng lượng'] || ''))} ${esc(y['ĐVT'] || '')}</b>${G.laAnhVu() ? `<button type="button" class="nut nho" data-suact="${i}|${j}">✏️</button>` : ''}</div>`).join('')}</div>` : ''}
        ${r['Ghi chú'] ? `<div style="margin-top:4px">📝 ${esc(String(r['Ghi chú']).slice(0, 300))}</div>` : ''}
        ${a.length ? `<div class="ctv-anh" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${anhHtml}</div>` : '<div class="mo" style="margin-top:6px">📷 Lần ghi này chưa có ảnh</div>'}
        <div class="nhom-nut" style="margin-top:8px;gap:6px"><button type="button" class="nut nho" data-ls="${i}">🕘 Lịch sử</button>${G.laAnhVu() ? `<button type="button" class="nut nho" data-tbs="sua|${i}">✏️ Sửa</button><button type="button" class="nut nho" data-tbs="anh|${i}">🖼 Ảnh</button><button type="button" class="nut nho" data-tbs="xoa|${i}" style="color:#B23A2B">🗑 Xóa</button>` : ''}</div></div>`; };
    const nhom = []; let cu = ''; ds.slice(0, st.n).forEach((r) => { const n = ngayCua(r, c); if (n !== cu) { cu = n; nhom.push(`<div class="mo" style="margin:14px 2px 4px;font-weight:600">${esc(G.thu ? G.thu(new Date(n + 'T00:00:00')) + ', ' : '')}${esc(G.ngayVN(n))} · ${ds.filter((y) => ngayCua(y, c) === n).length} lần ghi</div>`); } nhom.push(veThe(r)); });
    const tongAnh = G.anhCua ? G.anhCua(theDS).length : 0;
    m.innerHTML = `<div class="chon">${KY.map(([k, t]) => `<button data-ky="${k}" class="${st.ky === k ? 'dang' : ''}">${t}</button>`).join('')}</div>
      ${st.ky === 'tuy' ? `<div class="luoi2" style="margin-bottom:10px"><label class="o"><span>Từ ngày</span><input type="date" id="tu" value="${tu}"></label><label class="o"><span>Đến ngày</span><input type="date" id="den" value="${den}"></label></div>` : ''}
      <div class="the"><div class="mo">${G.ngayVN(tu)} → ${G.ngayVN(den)}${G.dangLoc(st.loc) ? ' · theo bộ lọc' : ''}</div>
        <div class="luoi2" style="margin-top:6px">${cs.slice(0, 2).map(([l, v]) => `<div><div class="so-lon">${esc(String(v))}</div><div class="mo">${esc(l)}</div></div>`).join('')}</div>
        ${cs.length > 2 ? `<div class="hang" style="gap:14px;flex-wrap:wrap;margin-top:8px">${cs.slice(2).map(([l, v]) => `<div><b>${esc(String(v))}</b> <span class="mo">${esc(l)}</span></div>`).join('')}</div>` : ''}
        <div class="mo" style="margin-top:8px">${d.length} lần ghi · 📷 ${tongAnh} ảnh${b.ghiChu ? ' · ' + esc(b.ghiChu) : ''}</div></div>
      <div class="nhom-nut" style="margin:0 0 8px">${G.laAnhVu() && G.nhapThay && !b.ct ? '<button class="nut" id="nhapThem">＋ Nhập bổ sung</button>' : ''}<button class="nut chinh" id="xuat">⬇ Xuất báo cáo${G.dangLoc(st.loc) ? ` (${d.length} dòng đã lọc)` : ''}</button>${b.goc ? `<a class="nut" href="${esc(b.goc)}">✍ Ghi nhật ký ›</a>` : ''}</div>
      <div id="ctvLoc"></div><div id="ctvBD"></div>
      ${them ? `<details class="the bc-them"><summary><b>Tổng hợp theo nhóm</b></summary>${them}</details>` : ''}
      <h3 class="tieu-nhom" style="margin-top:14px">Nhật ký (${theDS.length} lần ghi${b.gop ? ' · ' + d.length + ' vị trí' : ''})</h3>
      <div class="ctv-ds">${nhom.join('') || G.trong('Không có lần ghi nào trong khoảng này.')}</div>
      ${ds.length > st.n ? `<button class="nut rong" id="themThe" style="margin:8px 0 30px">Xem thêm ${Math.min(SO_THE, ds.length - st.n)} lần ghi (còn ${ds.length - st.n})</button>` : '<div style="height:30px"></div>'}`;
    m.querySelectorAll('[data-ky]').forEach((bt) => { bt.onclick = () => { st.ky = bt.dataset.ky; st.n = SO_THE; G.taiLai(); }; });
    ['tu', 'den'].forEach((id) => { const el = m.querySelector('#' + id); if (el) el.onchange = () => { st[id] = el.value; G.taiLai(); }; });
    G.veBoLoc(m.querySelector('#ctvLoc'), { rows: b.ct ? ct0 : d0, cot: cotLoc, st: st.loc, nLoc: d.length, doi: () => { st.n = SO_THE; G.taiLai(); } });
    let kqBD = null; kqBD = G.veBieuDo(m.querySelector('#ctvBD'), { rows: b.ct ? ct : d, cot: b.ct ? cotLoc : cot, ngay: (r) => ngayCua(r, c), st: st.bd, stLoc: st.loc, tu, den,
      mac: b.gt ? [{ k: '_gt', ten: b.dvtTen || (b.dvt === 'chuyến' ? 'Số chuyến' : b.dvt === 'chậu' ? 'Số chậu' : b.dvt === 'vị trí' ? 'Số vị trí xong' : 'Khối lượng'), dv: b.dvt || '', gt: b.gt }] : null, doiBD: (k) => { kqBD = k; } });
    const tm = m.querySelector('#themThe'); if (tm) tm.onclick = () => { st.n += SO_THE; G.taiLai(); };
    const nt = m.querySelector('#nhapThem'); if (nt) nt.onclick = () => G.nhapThay(b.bang, { ten: b.ten, rows: tatCa, gt: Object.assign({}, b.loc || {}) });
    m.querySelector('.ctv-ds').addEventListener('click', (e) => { const im = e.target.closest('img[data-tv]'); if (im) { e.preventDefault(); G.thuVienAnh(tatCaAnh, +im.dataset.tv); } });
    m.querySelectorAll('[data-ls]').forEach((bt) => { bt.onclick = () => { const r = theDS[+bt.dataset.ls]; return G.lichSuCua && G.lichSuCua(r._dong ? r._dong[0] : r, b.bang); }; });
    m.querySelectorAll('[data-tbs]').forEach((bt) => { bt.onclick = () => { const [l, i] = bt.dataset.tbs.split('|'); const r = theDS[+i]; const o = { rows: tatCa, ten: b.ten };
      if (r._dong) return l === 'sua' ? suaNhom(b, r) : l === 'anh' ? anhNhom(b, r) : xoaNhom(b, r);
      if (l === 'sua') G.suaDong(b.bang, r, { rows: tatCa, ten: b.ten, khoa: G.khoaDong(r, tatCa) }); else if (l === 'anh') G.suaAnhDong(b.bang, r, o); else G.xoaDong(b.bang, r, o); }; });
    m.querySelectorAll('[data-suact]').forEach((bt) => { bt.onclick = () => { const [i, j] = bt.dataset.suact.split('|').map(Number); const r = theDS[i]; const y = (x.NhatKyPhunBonChiTiet || []).filter((z) => z['Mã NK'] === r['Mã NK'])[j]; if (!y) return;
      G.suaDong('NhatKyPhunBonChiTiet', y, { ten: 'Lượng ' + y['Sản phẩm'], khoa: Object.assign({ 'Mã NK': y['Mã NK'], 'Sản phẩm': y['Sản phẩm'] }, y['STT'] ? { STT: String(y['STT']) } : {}) }); }; });
    const dong = d.map((r) => cot.map((k) => { const v = r[k]; return Array.isArray(v) ? v.join(', ') : typeof v === 'number' ? v : String(v == null ? '' : v); }));
    m.querySelector('#xuat').onclick = () => G.xuatChon({ ten: `GreenLog_${b.ten}_${tu}_${den}`, tieuDe: `${b.ten} · ${G.ngayVN(tu)} → ${G.ngayVN(den)}`, cot, dong,
      anh: (G.anhCua ? G.anhCua(theDS) : []).map((a, i) => ({ ten: `${ngayCua(a.r, c)}_${String(nguoiCua(a.r)).split(' ').pop()}_${i + 1}`, url: a.url })),
      sheets: [{ ten: 'Tóm tắt', hang: [['Chỉ số', 'Giá trị']].concat(cs.map(([l, v]) => [l, typeof v === 'number' ? v : String(v)])) }].concat(G.sheetLoc(st.loc, kqBD, [['Kỳ', G.ngayVN(tu) + ' → ' + G.ngayVN(den)], ['Số dòng', d.length + '/' + d0.length]]))
        .concat([{ ten: 'Nhật ký', hang: [['Ngày', 'Ca', 'Giờ', 'Việc', 'Người thực hiện', 'Khu vực', 'Trạng thái', 'Khối lượng', 'Ghi chú', 'Số ảnh', 'Link ảnh']].concat(ds.map((r) => [ngayCua(r, c), caCua(r), gioCua(r), tenCua(r, b), nguoiCua(r), r._vtGon || kvCua(r), ttCua(r) || 'Đã ghi', r._dong ? r._dong.length : b.gt ? b.gt(r) : '', r['Ghi chú'] || '', anhDong(r).length, anhDong(r).map((p) => p.url).join(' | ')])) }])
        .concat(b.ct ? [{ ten: 'Lượng sản phẩm', hang: [['Ngày', 'Mã NK', 'Sản phẩm', 'Liều / bình', 'ĐVT', 'Tổng lượng', 'Người ghi']].concat(ct.map((r) => [r['Ngày'], r['Mã NK'], r['Sản phẩm'], r['Liều / bình'], r['ĐVT'], num(r['Tổng lượng']), r['Người ghi']])) }] : []),
      tom: `<h2>${esc(b.ten)}</h2><p>${G.ngayVN(tu)} → ${G.ngayVN(den)}</p><table class="bang">${cs.map(([l, v]) => `<tr><td>${esc(l)}</td><td><b>${esc(String(v))}</b></td></tr>`).join('')}</table>${G.htmlLocBD(st.loc, kqBD)}${them}<h3>Chi tiết</h3>` });
  };

  /* ---------------- việc định kỳ: gom tick cùng một lần lưu + ảnh ở AnhNgay (không tạo bản ghi mới) ---------------- */
  const gonVT = (mas) => { const vs = mas.map((m) => G.vt(m)).filter(Boolean); const vil = [...new Set(vs.filter((v) => G.laVilla(v)).map((v) => G.soVilla(v.kv)))].sort((a, z) => a - z); const k = [];
    for (let i = 0; i < vil.length; i++) { let j = i; while (j + 1 < vil.length && vil[j + 1] === vil[j] + 1) j++; k.push(i === j ? 'V' + vil[i] : `V${vil[i]}–${vil[j]}`); i = j; }
    const khac = [...new Set(vs.filter((v) => !G.laVilla(v)).map((v) => v.ten + ' · ' + v.kv))]; const t = k.concat(khac.slice(0, 6)).join(', '); return t + (khac.length > 6 ? ` +${khac.length - 6}` : ''); };
  const gopTick = (d, x) => { const anh = x.AnhNgay || []; const o = new Map();
    d.forEach((r) => { const key = [r['Mã việc'], r['Giờ tick'] || (r['Ngày'] + '|' + (r['Lô nhập'] || '')), r['Trạng thái'] || 'Xong', r['Người tick'] || ''].join('¦'); if (!o.has(key)) o.set(key, []); o.get(key).push(r); });
    return [...o.values()].map((ds) => { const r0 = ds[0]; const ga = r0['Giờ tick'] || ''; const an = ga ? anh.filter((a) => a['Mã việc'] === r0['Mã việc'] && a['Giờ'] === ga) : [];
      return Object.assign({}, r0, { 'Mã vị trí': ds.map((y) => y['Mã vị trí']).join(','), 'Người': r0['Người tick'], 'Ảnh': an.map((a) => a['Link ảnh']).filter(Boolean).join(' | '), _dong: ds, _anh: an, _vtGon: gonVT(ds.map((y) => y['Mã vị trí'])) }); }); };
  const khoaTick = (r) => ({ 'Mã việc': r['Mã việc'], 'Mã vị trí': r['Mã vị trí'], ...(r['Giờ tick'] ? { 'Giờ tick': r['Giờ tick'] } : { 'Ngày': r['Ngày'] }) });
  function suaNhom(b, g) {
    G.hop('✏️ Sửa lần ghi · ' + b.ten, `<p class="mo" style="margin-top:0">${esc(G.ngayVN(g['Ngày']))} · ${esc(g['Người tick'] || '')} · ${g._dong.length} vị trí. Sửa hoặc xóa từng vị trí:</p>
      ${g._dong.map((r, i) => `<div class="hang" style="gap:6px;padding:6px 0;border-bottom:1px solid #eee"><span class="gian">📍 ${esc(G.tenVT ? G.tenVT(r['Mã vị trí']) : r['Mã vị trí'])} <span class="mo">· ${esc(r['Trạng thái'] || 'Xong')}</span></span><button type="button" class="nut nho" data-s="${i}">✏️</button><button type="button" class="nut nho" data-x="${i}" style="color:#B23A2B">🗑</button></div>`).join('')}`, (o, dong) => {
      o.querySelectorAll('[data-s]').forEach((bt) => { bt.onclick = () => { dong(); const r = g._dong[+bt.dataset.s]; G.suaDong(b.bang, r, { ten: b.ten, khoa: khoaTick(r) }); }; });
      o.querySelectorAll('[data-x]').forEach((bt) => { bt.onclick = () => { dong(); const r = g._dong[+bt.dataset.x]; G.xoaDong(b.bang, Object.assign({}, r), { ten: b.ten, rows: [r] }); }; }); }, true);
  }
  function anhNhom(b, g) {
    const bo = new Set(); const an = g._anh || [];
    G.hop('🖼 Sửa ảnh · ' + b.ten, `<p class="mo" style="margin-top:0">Chạm ảnh sai để đánh dấu <b style="color:#B23A2B">xóa</b>, thêm ảnh đúng ở dưới. Vị trí và số liệu giữ nguyên.</p>
      <div style="display:flex;flex-wrap:wrap;gap:6px">${an.map((a, i) => `<button type="button" data-a="${i}" style="position:relative;border:3px solid transparent;border-radius:8px;padding:0;background:none"><img src="${esc(G.anhNho(API.anhUrl(a['Link ảnh'])))}" alt="" style="width:92px;height:92px;object-fit:cover;border-radius:6px"><b data-xx style="display:none;position:absolute;inset:0;background:#B23A2Bb0;color:#fff;align-items:center;justify-content:center;border-radius:6px">Xóa</b></button>`).join('') || '<span class="mo">Lần ghi này chưa có ảnh</span>'}</div>
      <div class="o" style="margin-top:10px"><span class="nhan-o">Thêm ảnh đúng</span><div id="anhMoi"></div></div><label class="o"><span>Lý do *</span><input id="lyDo"></label>
      <div class="nhom-nut"><button class="nut" id="huy">Hủy</button><button class="nut chinh" id="luu">Lưu ảnh</button></div>`, (o, dong) => {
      const oa = G.oAnh(o.querySelector('#anhMoi'), { tuyChon: true, batBuoc: false, toiDa: 8 });
      o.querySelectorAll('[data-a]').forEach((bt) => { bt.onclick = () => { const i = +bt.dataset.a; const xx = bt.querySelector('[data-xx]'); if (bo.has(i)) { bo.delete(i); bt.style.borderColor = 'transparent'; xx.style.display = 'none'; } else { bo.add(i); bt.style.borderColor = '#B23A2B'; xx.style.display = 'flex'; } }; });
      o.querySelector('#huy').onclick = dong;
      o.querySelector('#luu').onclick = (e) => G.chay(async () => { const moi = oa.ds(); if (!bo.size && !moi.length) throw new Error('Chưa chọn ảnh để xóa hoặc thêm'); const ly = o.querySelector('#lyDo').value.trim(); if (!ly) throw new Error('Ghi lý do');
        for (const i of bo) { const a = an[i]; await API.goi('xoa', { bang: 'AnhNgay', khoa: { 'Mã việc': a['Mã việc'], 'Giờ': a['Giờ'], 'Link ảnh': a['Link ảnh'] } }); }
        if (moi.length) await API.goi('ghiNhieu', { bang: 'AnhNgay', dong: moi.map((u) => ({ 'Ngày': g['Ngày'], 'Mã việc': g['Mã việc'], 'Khu vực': g._vtGon, 'Link ảnh': u, 'Nguồn ảnh': 'Trưởng bộ phận bổ sung', 'Người chụp': S.u.ten, 'Giờ': g['Giờ tick'] || API.bayGio() })) });
        await API.goi('ghi', { bang: 'NhatKyThayDoi', imLang: true, dong: { 'Thời điểm': '', 'Người': '', 'Trang': 'AnhNgay', 'Mã bản ghi': g['Mã việc'] + ' · ' + (g['Giờ tick'] || g['Ngày']), 'Trường': 'Ảnh', 'Giá trị cũ': 'xóa ' + bo.size + ' ảnh', 'Giá trị mới': 'thêm ' + moi.length + ' ảnh', 'Lý do': ly } }).catch(() => {});
        dong(); G.bao(`Đã xóa ${bo.size} ảnh, thêm ${moi.length} ảnh`); G.taiLai(); }, e.target); }, true);
  }
  function xoaNhom(b, g) {
    G.hop('🗑 Xóa lần ghi', `<div class="canh-bao do">Xóa ${g._dong.length} vị trí đã ghi lúc ${esc(String(g['Giờ tick'] || g['Ngày']))} (${esc(g._vtGon)}). Báo cáo, tổng, biểu đồ sẽ không tính nữa.</div><label class="o"><span>Lý do *</span><input id="lyDo"></label><div class="nhom-nut"><button class="nut" id="huy">Hủy</button><button class="nut chinh" id="xoa" style="background:#B23A2B;border-color:#B23A2B">Xóa</button></div>`, (o, dong) => {
      o.querySelector('#huy').onclick = dong;
      o.querySelector('#xoa').onclick = (e) => G.chay(async () => { const ly = o.querySelector('#lyDo').value.trim(); if (!ly) throw new Error('Ghi lý do');
        for (const r of g._dong) await API.goi('xoa', { bang: b.bang, khoa: khoaTick(r) });
        await API.goi('ghi', { bang: 'NhatKyThayDoi', imLang: true, dong: { 'Thời điểm': '', 'Người': '', 'Trang': b.bang, 'Mã bản ghi': g['Mã việc'] + ' · ' + (g['Giờ tick'] || g['Ngày']), 'Trường': '(xóa lần ghi)', 'Giá trị cũ': g._vtGon, 'Giá trị mới': '', 'Lý do': ly } }).catch(() => {});
        dong(); G.bao('Đã xóa lần ghi'); G.taiLai(); }, e.target); }, true);
  }

  /* ---------------- mô tả thêm các việc còn thiếu (định kỳ từng đầu việc, phun bón chung, Hỗ trợ VS bãi biển) ---------------- */
  const BC = G.BC_VIEC || [];
  const them1 = (x) => { const i = BC.findIndex((y) => y.k === x.k); if (i >= 0) Object.assign(BC[i], x); else BC.push(x); };
  const dkMoi = () => { (S.dm.dauviec || []).filter((v) => v.lich === 'Có lịch' || /^DV(0[1-8]|3[7-9]|4[0-2])$/.test(v.ma)).forEach((v) => {
    if (BC.some((y) => y.k === 'dk/' + v.ma)) return;
    BC.push({ k: 'dk/' + v.ma, ten: v.ten, nhom: 'Định kỳ theo việc', bang: 'TickDinhKy', loc: { 'Mã việc': v.ma }, extra: [{ bang: 'AnhNgay', gioiHan: 20000 }], gop: gopTick, gt: (r) => ((r['Trạng thái'] || 'Xong') === 'Xong' ? 1 : 0), dvt: 'vị trí', goc: '#/dinhky/' + v.ma, ve: '#/viec',
      cs: (d) => { const xong = d.filter((r) => (r['Trạng thái'] || 'Xong') === 'Xong'); const vt = new Set(xong.map((r) => r['Mã vị trí'])); const tong = (G.dsVT(v.ma) || []).length;
        const can = new Set(xong.map((r) => { const z = G.vt(r['Mã vị trí']); return z && G.laVilla(z) ? z.kv : ''; }).filter(Boolean));
        return [['Vị trí đã xong', `${vt.size}${tong ? '/' + tong : ''}`], ['Lượt hoàn thành', xong.length]].concat(can.size ? [['Căn villa có làm', can.size]] : []).concat([['Đang làm', d.filter((r) => r['Trạng thái'] === 'Đang làm').length]]); },
      them: (d) => { const o = {}; d.forEach((r) => { const z = G.vt(r['Mã vị trí']); const k = (z && z.cum) || '—'; o[k] = (o[k] || 0) + 1; }); return `<table class="bang"><tr><th>Cụm</th><th>Lượt</th></tr>${Object.keys(o).map((k) => `<tr><td>${esc(k)}</td><td>${o[k]}</td></tr>`).join('')}</table>`; } }); }); };
  const pb = BC.find((y) => y.k === 'phunthuoc');
  if (pb && !BC.some((y) => y.k === 'phunbon')) BC.push(Object.assign({}, pb, { k: 'phunbon', ten: 'Phun thuốc, phân bón (tất cả)', loc: null, goc: '#/phunbon',
    cs: (d, ct) => [['Lần phun, bón', d.length], ['Số bình', so(d.reduce((a, r) => a + num(r['Số bình']), 0))], ['Sản phẩm khác nhau', new Set(ct.map((r) => r['Sản phẩm'])).size]] }));
  them1({ k: 'cd/bien', loc: null, locFn: (r) => /^HN:CD01:/.test(String(r['Mã nguồn'] || '')) || r['Nội dung'] === 'Hỗ trợ vệ sinh bãi biển đầu ca sáng', goc: '#/htbien',
    gt: (r) => +r['Số người thực'] || String(r['Người'] || '').split(', ').filter(Boolean).length || 0, dvt: 'người', dvtTen: 'Lượt người',
    cs: (d) => { const xong = d.filter((r) => r['Trạng thái'] === 'Xong'); return [['buổi xong / buổi có kế hoạch', `${xong.length}/${d.length}`], ['lượt người tham gia', xong.reduce((a, r) => a + (+r['Số người thực'] || String(r['Người'] || '').split(', ').filter(Boolean).length || 0), 0)]]; },
    ghiChu: 'khác với Vệ sinh bãi biển của nhân viên nội bộ, hai việc tính riêng' });
  { const dk = BC.find((y) => y.k === 'dinhky'); if (dk) Object.assign(dk, { extra: (dk.extra || []).concat([{ bang: 'AnhNgay', gioiHan: 20000 }]), gop: gopTick }); }
  const GOC = { tuoi: '#/tuoi', 'cum/DV10': '#/cum/DV10', 'cum/DV11': '#/cum/DV11', vanchuyen: '#/vanchuyen', phatsinh: '#/phatsinh', donghonuoc: '#/donghonuoc', vuonuom: '#/vuonuom', sotrongcay: '#/sotrongcay', dichhai: '#/dichhai', tuithuoc: '#/tuithuoc', phieu: '#/phieu' };
  BC.forEach((y) => { if (!y.goc && (GOC[y.k] || /^nb\//.test(y.k))) y.goc = GOC[y.k] || '#/' + y.k; });

  /* đường dẫn màn ghi → mã việc trong danh sách chi tiết */
  G.ctvTuHash = (h) => { h = String(h || '').replace(/^#?\/?/, ''); if (!h) return null; dkMoi();
    const m = h.match(/^dinhky\/(DV\d+)/); if (m) return 'dk/' + m[1]; if (h === 'htbien') return 'cd/bien'; if (/^phunbon/.test(h)) return 'phunbon'; if (/^dot\/(luoi|bao)/.test(h)) return BC.some((y) => y.k === 'dotmua') ? 'dotmua' : null;
    const b = BC.find((y) => y.k === h || y.goc === '#/' + h); return b ? b.k : null; };
  const duocXem = (k) => (G.BC_VIEC || []).some((y) => y.k === k);

  /* nút 📋 trên từng ô việc ở màn Việc + nút "📋 Chi tiết" trên đầu màn ghi */
  const viec0 = G.man.viec && G.man.viec.fn;
  if (viec0) G.man.viec.fn = async (...a) => { const r = await viec0(...a); try { dkMoi(); setTimeout(() => {
    document.querySelectorAll('#noiDung a.o-viec[href^="#/"], #noiDung a[href^="#/dinhky/"], #noiDung a[href^="#/nb/"]').forEach((o) => { if (o.querySelector('.ctv-nut')) return; const k = G.ctvTuHash(o.getAttribute('href')); if (!k || !duocXem(k)) return;
      const n = G.h(`<span class="ctv-nut" role="button" tabindex="0" title="Xem chi tiết công việc" style="position:absolute;top:4px;right:4px;background:#fff;border:1px solid #D5DED2;border-radius:10px;padding:2px 6px;font-size:13px;line-height:1.3;z-index:2">📋</span>`);
      n.onclick = (e) => { e.preventDefault(); e.stopPropagation(); location.hash = '#/bcviec/' + encodeURIComponent(k); }; if (getComputedStyle(o).position === 'static') o.style.position = 'relative'; o.appendChild(n); }); }, 60); } catch (e) { /* bỏ qua */ } return r; };
  const khung0 = G.khung;
  G.khung = function (...a) { const m = khung0.apply(this, a); try { const h = location.hash.replace(/^#\/?/, ''); if (/^bcviec/.test(h)) return m; const k = G.ctvTuHash(h);
    if (k && duocXem(k)) setTimeout(() => { if (document.querySelector('.nut-ctv')) return; document.querySelectorAll('.nut-bc').forEach((x) => x.remove());
      const nut = G.h(`<a class="nut nho nut-ctv" href="#/bcviec/${encodeURIComponent(k)}" title="Chi tiết công việc">📋 Chi tiết</a>`); const nh = document.querySelector('header.dau #nutTao'); const tl = document.querySelector('.dau h1, .tieude, header h1');
      if (nh) nh.insertAdjacentElement('beforebegin', nut); else if (tl) tl.insertAdjacentElement('afterend', nut); }, 0); } catch (e) { /* bỏ qua */ } return m; };
  /* danh sách "Báo cáo theo từng việc": thêm từng việc định kỳ */
  const bc0 = G.man.bcviec && G.man.bcviec.fn; if (bc0) G.man.bcviec.fn = async (...a) => { dkMoi(); return bc0(...a); };
})();
