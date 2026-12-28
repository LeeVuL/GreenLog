/* GreenLog 0.25.5 · 25/12/2026 · Villa khách đến + Villa riêng tư (Trưởng bộ phận đã duyệt thiết kế 25/12)
   - Trưởng bộ phận tải danh sách "Arrivals: Detailed" (file PDF hoặc ảnh) → app gộp theo phòng, chỉ lấy villa 01–80 và Residences 2001–2031 số lẻ.
     Chỉ lưu: phòng, ngày đến, ngày đi, giờ đến, VIP. Không lưu tên khách, số đặt phòng, số khách.
   - Đội khu vực kiểm tra từng villa trước 12:00 (tải sau 10:00 cùng ngày thì hạn = 2 giờ sau khi xác nhận).
     Checklist vệ sinh – mỹ quan 4 mục, villa 01–24 thêm hồ thủy sinh. Mặc định đạt, bấm 1 nút; mục lỗi thì bấm vào mục đó. Ảnh không bắt buộc.
   - Villa riêng tư: không làm việc, không đi ngang đến hạn (mặc định 12:00 ngày khách đi). Ai cũng xem được; app chặn ghi việc ở villa đó;
     máy chủ báo khi bật, khi mở lại, khi hết hạn. */
(function () {
  const API = window.GL_API; const G = window.GL; if (!API || !G) return; const S = G.S; const { esc, chay, bao } = G;
  Object.assign(API.BANG, { KhachDen: ['homnay', 3], KhachDenKT: ['homnay', 2], VillaRiengTu: ['homnay', 3] });
  if (window.GL_SB_COT) Object.assign(window.GL_SB_COT, {
    KhachDen: ['Mã', 'Ngày đến', 'Danh sách', 'Số phòng', 'Nguồn', 'Hạn kiểm tra', 'Người nhập', 'Giờ nhập'],
    KhachDenKT: ['Mã', 'Ngày', 'Phòng', 'Kết quả', 'Lỗi', 'Ghi chú', 'Ảnh', 'Phiếu', 'Chi tiết', 'Người ghi', 'Giờ ghi'],
    VillaRiengTu: ['Mã', 'Phòng', 'Từ ngày', 'Đến ngày', 'Đến giờ', 'Ghi chú', 'Trạng thái', 'Người ghi', 'Giờ ghi', 'Người mở', 'Giờ mở'] });
  const hn = () => API.ngay(); const bayGio = () => API.bayGio();
  const laTBP = () => !!(G.laAnhVu && G.laAnhVu());
  const duocKT = () => laTBP() || !!(S.u && S.u.doi === 'Đội khu vực' && S.u.nhom === 'Tổ trưởng');
  const vn = (d) => (d ? String(d).slice(8, 10) + '/' + String(d).slice(5, 7) : '');
  const congNgay = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return API.ngay(x); };

  /* ---------- phòng ---------- */
  const maPhong = (s) => { const n = +String(s == null ? '' : s).replace(/\D/g, ''); if (n >= 1 && n <= 80) return 'V' + String(n).padStart(2, '0'); if (n >= 2001 && n <= 2031 && n % 2) return String(n); return null; };
  const laVilla = (p) => p && p[0] === 'V'; const soV = (p) => +String(p).slice(1);
  const ngan = (p) => (laVilla(p) ? 'V' + soV(p) : p);
  const tenP = (p) => (laVilla(p) ? 'Villa ' + soV(p) : 'Phòng ' + p);
  const coHo = (p) => laVilla(p) && soV(p) <= 24;
  const maVTCua = (p) => (laVilla(p) ? ((S.dm && S.dm.vitri) || []).filter((v) => v.kv === 'Villa ' + soV(p)).map((v) => v.ma) : []);
  Object.assign(G, { kdMaPhong: maPhong, kdTenPhong: tenP });

  const MUC = [['sach', 'Lối đi, sân vườn sạch', 'không rác, không lá rụng'], ['co', 'Cỏ và bồn cây gọn', 'không cỏ dại, viền cắt gọn'],
    ['cay', 'Cây đẹp', 'không cành khô, lá vàng, hoa héo'], ['gon', 'Gọn gàng', 'không còn dụng cụ, vòi tưới, không đọng nước'],
    ['ho', 'Hồ thủy sinh', 'không rác, không lá nổi, cây thủy sinh gọn']];
  const mucCua = (p) => MUC.filter((m) => m[0] !== 'ho' || coHo(p));
  /* 28/12: ghi chú riêng cho mục không đạt — nút chọn nhanh theo mục (chọn nhiều) + nói / gõ thêm */
  const GOIY = { sach: ['Có rác', 'Lá rụng', 'Lối đi bẩn'], co: ['Cỏ dại', 'Viền chưa cắt', 'Bồn cây lộn xộn'], cay: ['Cành khô', 'Lá vàng', 'Hoa héo', 'Cây sâu bệnh'],
    gon: ['Còn dụng cụ', 'Vòi tưới', 'Đọng nước', 'Rác lá'], ho: ['Có rác', 'Lá nổi', 'Cây thủy sinh rậm', 'Nước đục'] };

  /* ---------- đọc dữ liệu (nhớ ngắn) ---------- */
  const NHO = {};
  const nho = async (k, f, ms, moi) => { const c = NHO[k]; if (!moi && c && Date.now() - c.t < (ms || 20000)) return c.v; const v = await f(); NHO[k] = { t: Date.now(), v }; return v; };
  const quen = () => { Object.keys(NHO).forEach((k) => delete NHO[k]); };
  const docKD = (ngay, moi) => nho('kd' + ngay, async () => { const rows = await G.doc('KhachDen', { 'Ngày đến': ngay }).catch(() => []);
    const r = rows.sort((a, b) => String(a['Giờ nhập'] || '').localeCompare(String(b['Giờ nhập'] || ''))).pop(); if (!r) return null;
    let ds = []; try { ds = JSON.parse(r['Danh sách'] || '[]'); } catch (e) { ds = []; }
    return { r, ds, han: r['Hạn kiểm tra'] || '12:00' }; }, 20000, moi);
  const docKT = (ngay, moi) => nho('kt' + ngay, async () => { const rows = await G.doc('KhachDenKT', { 'Ngày': ngay }).catch(() => []); const m = {};
    rows.sort((a, b) => String(a['Giờ ghi'] || '').localeCompare(String(b['Giờ ghi'] || ''))).forEach((x) => { m[x['Phòng']] = x; }); return m; }, 15000, moi);
  const docRT = (moi) => nho('rt', async () => G.doc('VillaRiengTu').catch(() => []), 30000, moi);
  const hetLuc = (r) => (r['Đến ngày'] || '') + ' ' + (r['Đến giờ'] || '12:00');
  const dangRT = (r, luc) => { luc = luc || bayGio().slice(0, 16); return r['Trạng thái'] === 'Đang riêng tư' && String(r['Từ ngày'] || '') <= luc.slice(0, 10) && hetLuc(r) > luc; };
  G.kdRiengTu = async (moi) => (await docRT(moi)).filter((r) => dangRT(r));

  /* ---------- đọc file PDF "Arrivals: Detailed" theo tọa độ chữ ---------- */
  const reNgay = /^\d\d\/\d\d\/\d\d$/; const reGio = /^\d\d:\d\d$/;
  const doiNgay = (s) => (reNgay.test(s || '') ? '20' + s.slice(6, 8) + '-' + s.slice(3, 5) + '-' + s.slice(0, 2) : '');
  G.kdTachPDF = (pages) => { const out = [];
    (pages || []).forEach((items) => {
      const tieuDe = (k) => items.find((t) => t.s.trim() === k); const x = (k) => { const t = tieuDe(k); return t ? t.x : null; };
      const td = tieuDe('Dep.Date'); if (!td) return; const xDen = x('Arr. Date'); const xDi = td.x; const xGio = x('Arr. Time'); const xVip = x('VIP');
      const neo = items.filter((t) => /^\d{4}$/.test(t.s.trim()) && t.x < 25 && t.y < td.y - 20).sort((a, b) => b.y - a.y);
      neo.forEach((r, i) => { const duoi = Math.max(i + 1 < neo.length ? neo[i + 1].y + 3 : -1e9, r.y - 26);
        const trong = items.filter((t) => t !== r && t.y <= r.y + 3 && t.y > duoi);
        const gan = (x0, re) => { if (x0 == null) return ''; const c = trong.filter((t) => re.test(t.s.trim()) && Math.abs(t.x - x0) < 20).sort((a, b) => Math.abs(a.x - x0) - Math.abs(b.x - x0)); return c[0] ? c[0].s.trim() : ''; };
        out.push({ so: r.s.trim(), den: doiNgay(gan(xDen, reNgay)), di: doiNgay(gan(xDi, reNgay)), gio: gan(xGio, reGio), vip: gan(xVip, /\S/) }); });
    });
    return out; };
  /* gộp nhiều dòng (mỗi người ở chung 1 dòng) thành 1 phòng; bỏ phòng ngoài phạm vi */
  G.kdGop = (rows) => { const m = {}; const demNgay = {};
    (rows || []).forEach((x) => { const p = maPhong(x.so); if (!p) return; if (x.den) demNgay[x.den] = (demNgay[x.den] || 0) + 1;
      const o = m[p] || (m[p] = { p, di: '', gio: '', vip: '', nghi: false });
      if (x.di && x.di > o.di) o.di = x.di; if (x.gio && (!o.gio || x.gio < o.gio)) o.gio = x.gio;
      if (x.vip && String(o.vip).split(', ').indexOf(x.vip) < 0) o.vip = o.vip ? o.vip + ', ' + x.vip : x.vip; if (x.nghi) o.nghi = true; });
    const ngay = Object.keys(demNgay).sort((a, b) => demNgay[b] - demNgay[a])[0] || '';
    return { ngay, ds: Object.values(m).sort((a, b) => thuTuP(a.p) - thuTuP(b.p)) }; };
  const thuTuP = (p) => (laVilla(p) ? soV(p) : +p);

  let PDFJS = null;
  const napPDF = async () => { if (PDFJS) return PDFJS; const goc = new URL('js/lib/', location.href).href;
    PDFJS = await import(goc + 'pdf.min.mjs'); PDFJS.GlobalWorkerOptions.workerSrc = goc + 'pdf.worker.min.mjs'; return PDFJS; };
  async function docPDF(file) {
    const pdfjs = await napPDF(); const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; const pages = []; const anh = [];
    for (let i = 1; i <= doc.numPages; i++) { const pg = await doc.getPage(i); const tc = await pg.getTextContent();
      pages.push(tc.items.filter((t) => t.str && t.str.trim()).map((t) => ({ s: t.str, x: t.transform[4], y: t.transform[5] }))); }
    const rows = G.kdTachPDF(pages);
    if (rows.length) return { rows, nguon: 'File PDF' };
    /* PDF dạng ảnh (scan): vẽ từng trang thành ảnh rồi cho AI đọc */
    for (let i = 1; i <= Math.min(doc.numPages, 10); i++) { const pg = await doc.getPage(i); const vp = pg.getViewport({ scale: 2 });
      const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise; anh.push(cv.toDataURL('image/jpeg', 0.85)); }
    return { rows: await docAnhAI(anh), nguon: 'PDF dạng ảnh (AI đọc)', ai: true };
  }
  const nenAnhLon = (file) => new Promise((ok, loi) => { const r = new FileReader(); r.onerror = () => loi(new Error('Không đọc được ảnh'));
    r.onload = () => { const img = new Image(); img.onerror = () => loi(new Error('Không mở được ảnh')); img.onload = () => { const k = Math.min(1, 2200 / Math.max(img.width, img.height));
      const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); ok(cv.toDataURL('image/jpeg', 0.85)); }; img.src = r.result; };
    r.readAsDataURL(file); });
  async function docAnhAI(anh) {
    if (API.thu()) throw new Error('Bản chạy thử không có AI đọc ảnh. Dùng file PDF.');
    const kq = await API.goi('ai.khachDen', { anh });
    return ((kq && kq.dong) || []).map((x) => ({ so: x.phong, den: doiNgay(x.den) || x.den || '', di: doiNgay(x.di) || x.di || '', gio: reGio.test(x.gio || '') ? x.gio : '', vip: x.vip || '', nghi: x.chac === false }));
  }

  /* ---------- màn nhập: xem lại rồi xác nhận ---------- */
  function hanKT(ngay) { if (ngay > hn()) return '12:00'; const d = new Date(Date.now() + 2 * 3600e3); const g = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    return d.getHours() >= 10 && g > '12:00' ? g : '12:00'; }
  function moXemLai(goc) {
    const st = { ngay: goc.ngay || hn(), ds: goc.ds.map((x) => Object.assign({}, x)), nguon: goc.nguon, ai: goc.ai };
    G.hop('🛎️ Danh sách khách đến', '<div id="kdXL"></div>', (o, dong) => {
      const ve = () => { const v = st.ds.filter((x) => laVilla(x.p)); const r = st.ds.filter((x) => !laVilla(x.p));
        const dong1 = (x) => `<div class="hang kd-dong${x.vip ? ' kd-vip' : ''}${x.nghi ? ' kd-nghi' : ''}" style="gap:8px;padding:7px 8px;border-radius:8px;margin-bottom:4px">
          <b style="min-width:58px">${x.vip ? '⭐ ' : ''}${esc(ngan(x.p))}</b><span class="gian mo" style="font-size:13px">${x.gio ? 'đến ' + esc(x.gio) + ' · ' : ''}${x.di ? 'đi ' + esc(vn(x.di)) : 'chưa rõ ngày đi'}${x.vip ? ' · VIP ' + esc(x.vip) : ''}${x.nghi ? ' · <b>AI chưa chắc, soát lại</b>' : ''}</span>
          <button type="button" class="nut nho" data-x="${esc(x.p)}" aria-label="Bỏ ${esc(ngan(x.p))}">✕</button></div>`;
        o.querySelector('#kdXL').innerHTML = `<p class="mo" style="margin-top:0">Nguồn: ${esc(st.nguon)}${st.ai ? ' · <b>AI đọc ảnh có thể sai, anh soát lại với danh sách gốc</b>' : ''}. Không lưu tên khách.</p>
          <label class="buoc-nho">Ngày khách đến</label><input type="date" id="kdNgay" value="${esc(st.ngay)}" min="${hn()}">
          <div class="buoc-nho" style="margin-top:10px">Villa (${v.length})</div>${v.map(dong1).join('') || '<p class="mo">Không có villa</p>'}
          <div class="buoc-nho">Residences 2001–2031 số lẻ (${r.length})</div>${r.map(dong1).join('') || '<p class="mo">Không có phòng</p>'}
          <div class="hang" style="gap:6px;margin-top:8px"><input id="kdThem" inputmode="numeric" placeholder="Thêm: số villa hoặc phòng" class="gian"><input id="kdThemDi" type="date" title="Ngày đi" style="max-width:150px"><button type="button" class="nut nho" id="kdThemB">＋</button></div>
          <label class="hang" style="gap:6px;margin-top:6px"><input type="checkbox" id="kdThemVip"> VIP</label>
          <p class="mo">Hạn kiểm tra: <b id="kdHan">${esc(hanKT(st.ngay))}</b>. Đội khu vực nhận tin ngay khi xác nhận.</p>
          <button class="nut chinh rong" id="kdLuu">✅ Xác nhận ${st.ds.length} phòng · gửi Đội khu vực</button>`;
        o.querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => { st.ds = st.ds.filter((x) => x.p !== b.dataset.x); ve(); }; });
        o.querySelector('#kdNgay').onchange = (e) => { st.ngay = e.target.value; o.querySelector('#kdHan').textContent = hanKT(st.ngay); };
        o.querySelector('#kdThemB').onclick = () => { const p = maPhong(o.querySelector('#kdThem').value); if (!p) return bao('Chỉ nhận villa 1–80 hoặc phòng 2001–2031 số lẻ', true);
          st.ds = st.ds.filter((x) => x.p !== p).concat([{ p, di: o.querySelector('#kdThemDi').value || '', gio: '', vip: o.querySelector('#kdThemVip').checked ? 'VIP' : '' }]).sort((a, b) => thuTuP(a.p) - thuTuP(b.p)); ve(); };
        o.querySelector('#kdLuu').onclick = () => chay(async () => {
          if (!st.ngay || st.ngay < hn()) throw new Error('Chọn ngày khách đến từ hôm nay trở đi'); if (!st.ds.length) throw new Error('Danh sách trống');
          const ds = st.ds.map((x) => ({ p: x.p, di: x.di || '', gio: x.gio || '', vip: x.vip || '' }));
          await API.goi('ghi', { bang: 'KhachDen', dong: { 'Mã': 'KD' + bayGio().replace(/\D/g, '').slice(2, 14), 'Ngày đến': st.ngay, 'Danh sách': JSON.stringify(ds), 'Số phòng': String(ds.length),
            'Nguồn': st.nguon, 'Hạn kiểm tra': hanKT(st.ngay), 'Người nhập': S.u.ten, 'Giờ nhập': bayGio() } });
          quen(); dong(); bao('Đã gửi danh sách ' + ds.length + ' phòng ngày ' + vn(st.ngay) + ' cho Đội khu vực'); location.hash = '#/khachden/' + st.ngay; G.taiLai(); }, o.querySelector('#kdLuu'));
      };
      ve();
    }, true);
  }
  function moNhap(kieu) {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = kieu === 'pdf' ? 'application/pdf,.pdf' : 'image/*'; if (kieu !== 'pdf') inp.multiple = true;
    inp.onchange = () => chay(async () => { const fs = [...inp.files]; if (!fs.length) return;
      bao(kieu === 'pdf' ? 'Đang đọc file…' : 'AI đang đọc ảnh, chờ khoảng 10–30 giây…');
      let kq;
      if (kieu === 'pdf') kq = await docPDF(fs[0]);
      else { const anh = []; for (const f of fs.slice(0, 8)) anh.push(await nenAnhLon(f)); kq = { rows: await docAnhAI(anh), nguon: 'Ảnh (AI đọc)', ai: true }; }
      const g = G.kdGop(kq.rows);
      if (!g.ds.length) throw new Error(kq.rows.length ? 'Danh sách không có villa 01–80 hay phòng 2001–2031 số lẻ nào' : 'Không đọc được dòng nào. Kiểm tra lại file hoặc ảnh.');
      moXemLai({ ngay: g.ngay >= hn() ? g.ngay : hn(), ds: g.ds, nguon: kq.nguon, ai: kq.ai });
    });
    inp.click();
  }

  /* ---------- kiểm tra 1 villa ---------- */
  /* hạn phiếu: trước giờ khách đến; không có giờ đến thì 14:00 (giờ nhận phòng); đã quá giờ thì 2 tiếng từ bây giờ */
  const hanPhieu = (ngay, x) => { const h = ngay + ' ' + (x.gio || '14:00'); const now = bayGio().slice(0, 16);
    if (h > now) return h; const d = new Date(Date.now() + 2 * 3600e3); return API.ngay(d) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  function moKiemTra(ngay, x) {
    const st = {}; const anhO = {}; const ds = mucCua(x.p);
    G.hop(`${x.vip ? '⭐ ' : ''}Kiểm tra ${tenP(x.p)}`, `<p class="mo" style="margin-top:0">${x.gio ? 'Khách đến ' + esc(x.gio) + ' · ' : ''}${x.di ? 'đi ' + esc(vn(x.di)) : ''}${x.vip ? ' · <b>VIP ' + esc(x.vip) + '</b>' : ''}</p>
      <p class="mo">Bấm <b>Đạt</b> hoặc <b>Không đạt</b> cho từng mục. Mục không đạt: chụp 1 ảnh, app tự tạo phiếu giao Đội khu vực.</p>
      ${ds.map((m) => `<div class="kd-muc" data-m="${esc(m[0])}"><div><b>${esc(m[1])}</b><div class="mo" style="font-size:13px">${esc(m[2])}</div></div>
        <div class="kd-chon"><button type="button" class="kd-ok" data-v="dat">✅ Đạt</button><button type="button" class="kd-ko" data-v="khong">❌ Không đạt</button></div>
        <div class="kd-anh" hidden><div class="buoc-nho" style="margin-top:8px">Ảnh chỗ chưa đạt (bắt buộc)</div><div class="kd-anhO"></div>
          <div class="buoc-nho" style="margin-top:8px">Ghi chú chỗ chưa đạt (không bắt buộc)</div><div class="chon boc kd-goiy">${(GOIY[m[0]] || []).map((g) => `<button type="button" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div>
          <textarea id="kdGC_${esc(m[0])}" class="kd-gcm" rows="2" placeholder="Ví dụ: cành khô cây đại góc hồ"></textarea><button type="button" class="nut nho mic" data-mic="kdGC_${esc(m[0])}">🎤 Nói</button></div></div>`).join('')}
      <div class="buoc-nho">Ảnh chung villa (không bắt buộc, tối đa 3)</div><div id="kdAnhChung"></div>
      <div class="buoc-nho">Ghi chú (không bắt buộc)</div><textarea id="kdGC" rows="2" placeholder="Ví dụ: cỏ dại phía sau villa"></textarea>
      <button class="nut chinh rong" id="kdLuuKT" style="margin-top:12px" disabled></button>`, (o, dong) => {
      const nut = o.querySelector('#kdLuuKT'); const anhChung = G.oAnh(o.querySelector('#kdAnhChung'), { toiDa: 3 }); G.ganMic(o);
      o.querySelectorAll('.kd-goiy [data-g]').forEach((b) => { b.onclick = () => { const ta = b.closest('.kd-anh').querySelector('textarea'); const g = b.dataset.g;
        const ds0 = ta.value.split(/\s*,\s*/).map((x) => x.trim()).filter(Boolean); const co = ds0.some((x) => x.toLowerCase() === g.toLowerCase());
        ta.value = (co ? ds0.filter((x) => x.toLowerCase() !== g.toLowerCase()) : ds0.concat([g])).join(', '); b.classList.toggle('dang', !co); }; });
      const gcMuc = (k) => { const t = o.querySelector('#kdGC_' + k); return t ? t.value.trim() : ''; };
      const capNhat = () => { const chon = ds.filter((m) => st[m[0]]).length; const ko = ds.filter((m) => st[m[0]] === 'khong').length;
        nut.disabled = chon < ds.length; nut.textContent = chon < ds.length ? `Còn ${ds.length - chon} mục chưa chọn` : ko ? `Lưu · tạo ${ko} phiếu` : '✅ Lưu: villa đạt'; };
      o.querySelectorAll('.kd-muc').forEach((el) => { const k = el.dataset.m;
        el.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { st[k] = b.dataset.v;
          el.querySelectorAll('[data-v]').forEach((y) => y.classList.toggle('dang', y === b)); el.classList.toggle('loi', st[k] === 'khong'); el.classList.toggle('ok', st[k] === 'dat');
          const a = el.querySelector('.kd-anh'); a.hidden = st[k] !== 'khong';
          if (st[k] === 'khong' && !anhO[k]) anhO[k] = G.oAnh(el.querySelector('.kd-anhO'), { batBuoc: true, tuKhoa: true, toiDa: 2 });
          capNhat(); }; }); });
      capNhat();
      nut.onclick = () => chay(async () => {
        const ko = ds.filter((m) => st[m[0]] === 'khong');
        for (const m of ko) if (!anhO[m[0]] || !anhO[m[0]].ds().length) throw new Error('Chụp 1 ảnh cho mục chưa đạt: ' + m[1]);
        const gc = o.querySelector('#kdGC').value.trim(); const maVT = maVTCua(x.p)[0] || ''; const phieu = []; const han = hanPhieu(ngay, x);
        for (const m of ko) { const r = await API.goi('phieu.tao', { loai: 'Chưa đạt: ' + m[1], nhom: 'Villa khách đến', muc: x.vip ? 'Khẩn cấp' : 'Cao', vt: maVT, vtKhac: maVT ? '' : tenP(x.p) + ' (Residences)',
          giao: 'Đội khu vực', nguon: 'Villa khách đến', han, moTa: `${tenP(x.p)} có khách đến ${vn(ngay)}${x.gio ? ' lúc ' + x.gio : ''}${x.vip ? ' (VIP)' : ''}. Chưa đạt: ${m[1]} (${m[2]}).${gcMuc(m[0]) ? ' Ghi chú: ' + gcMuc(m[0]) + '.' : ''}${gc ? ' ' + gc : ''}`, anh: anhO[m[0]].ds() });
          if (r && r.ma) phieu.push(r.ma); }
        await API.goi('ghi', { bang: 'KhachDenKT', dong: { 'Mã': 'KT' + bayGio().replace(/\D/g, '').slice(2, 14) + x.p, 'Ngày': ngay, 'Phòng': x.p, 'Kết quả': ko.length ? 'Có lỗi' : 'Đạt',
          'Lỗi': ko.map((m) => m[1]).join(' | '), 'Ghi chú': gc, 'Ảnh': anhChung.ds(), 'Phiếu': phieu.join(' | '), 'Chi tiết': JSON.stringify(ds.map((m) => ({ m: m[0], ten: m[1], kq: st[m[0]] === 'khong' ? 'Không đạt' : 'Đạt', ...(st[m[0]] === 'khong' && gcMuc(m[0]) ? { gc: gcMuc(m[0]) } : {}) }))), 'Người ghi': S.u.ten, 'Giờ ghi': bayGio() } });
        delete NHO['kt' + ngay]; delete NHO['ph' + ngay]; dong(); bao(ko.length ? `${ngan(x.p)}: đã tạo ${phieu.length} phiếu cho Đội khu vực` : ngan(x.p) + ': đạt'); G.taiLai(); }, nut);
    }, true);
  }
  const docPhieu = (ngay, moi) => nho('ph' + ngay, async () => { const m = {}; (await G.doc('Phieu', { 'Nguồn': 'Villa khách đến' }).catch(() => [])).forEach((p) => { m[p['Mã phiếu']] = p; }); return m; }, 20000, moi);
  const xongPhieu = (p) => p && ['Báo xong', 'Đã duyệt'].includes(p['Trạng thái']);

  /* ---------- màn Villa khách đến ---------- */
  const thuTuHien = (a, b) => (!!b.vip - !!a.vip) || ((a.gio || '99') < (b.gio || '99') ? -1 : (a.gio || '99') > (b.gio || '99') ? 1 : 0) || (thuTuP(a.p) - thuTuP(b.p));
  G.man.khachden = { ten: 'Villa khách đến', bt: '🛎️', an: true, fn: async (thamSo) => {
    const ngay = /^\d{4}-\d\d-\d\d$/.test(thamSo || '') ? thamSo : hn();
    const m = G.khung('Villa khách đến', `${G.ngayVN ? G.ngayVN(ngay) : vn(ngay)} · kiểm tra vệ sinh, mỹ quan`, '#/');
    m.innerHTML = '<p class="mo">Đang tải…</p>';
    const [kd, kt, rt, kdMai, ph] = await Promise.all([docKD(ngay, true), docKT(ngay, true), G.kdRiengTu(true), ngay === hn() ? docKD(congNgay(ngay, 1)) : Promise.resolve(null), docPhieu(ngay, true)]);
    const pCua = (k) => String((k && k['Phiếu']) || '').split(' | ').filter(Boolean).map((ma) => ph[ma] || { 'Mã phiếu': ma });
    const rtM = {}; rt.forEach((r) => { rtM[r['Phòng']] = r; });
    const tab = `<div class="chon" style="margin-bottom:10px">${[[hn(), 'Hôm nay'], [congNgay(hn(), 1), 'Ngày mai']].map(([d, t]) => `<a href="#/khachden/${d}" class="${d === ngay ? 'dang' : ''}" style="text-decoration:none;padding:6px 12px;border-radius:16px;border:1px solid var(--vien,#ddd);color:inherit;white-space:nowrap">${t}</a>`).join(' ')}
      <a href="#/riengtu" style="text-decoration:none;padding:6px 12px;border-radius:16px;border:1px solid #e53935;color:#c62828;white-space:nowrap">🔒 Villa riêng tư (${rt.length})</a></div>`;
    const nutNhap = laTBP() ? `<div class="the"><b>Tải danh sách Arrivals</b><p class="mo" style="margin:4px 0 8px">Chụp màn hình danh sách (Win+Shift+S) rồi bấm Ctrl+V ngay tại màn này. Ảnh do AI đọc, cần soát lại. File PDF đọc chính xác. Tải lại cùng ngày thì danh sách mới thay danh sách cũ.</p>
      <div class="nhom-nut"><button class="nut chinh" id="kdPDF">📄 Tải file PDF</button><button class="nut" id="kdAnhB">📋 Dán ảnh chụp màn hình</button></div></div>` : '';
    if (!kd) { m.innerHTML = tab + '<div id="kdTim"></div>' + nutNhap + G.trong(`Chưa có danh sách khách đến ngày ${vn(ngay)}`); ganNhap(m); veTim(m.querySelector('#kdTim'), rtM); return; }
    const luc = bayGio().slice(0, 16); const quaHan = ngay < hn() || (ngay === hn() && luc.slice(11) >= kd.han);
    const stM = G.man.khachden.st || (G.man.khachden.st = { loc: 'tat' }); const sx = docSX('kdSX', { k: 'mac', tang: true });
    const ds = kd.ds.slice().sort(thuTuHien); if (sx.k !== 'mac') ds.sort((a, b) => { const v = sx.k === 'so' ? thuTuP(a.p) - thuTuP(b.p) : sx.k === 'gio' ? String(a.gio || '99').localeCompare(String(b.gio || '99')) : String(a.di || '9999').localeCompare(String(b.di || '9999')); return (sx.tang ? v : -v) || (thuTuP(a.p) - thuTuP(b.p)); });
    const lam = ds.filter((x) => !rtM[x.p]); const dat = lam.filter((x) => kt[x.p] && kt[x.p]['Kết quả'] === 'Đạt').length; const loi = lam.filter((x) => kt[x.p] && kt[x.p]['Kết quả'] === 'Có lỗi').length; const chua = lam.length - dat - loi;
    const tongHop = `<div class="the"><div class="hang" style="flex-wrap:wrap;gap:6px"><b class="gian">${kd.ds.length} phòng khách đến ${vn(ngay)}</b><span class="chip ${quaHan && chua ? 'do' : 'cam'}">hạn ${esc(kd.han)}</span></div>
      <div class="kd-loc" style="margin-top:8px">${[['tat', 'Tất cả ' + kd.ds.length, ''], ['dat', 'Đạt ' + dat, 'xanh'], ['khong', 'Không đạt ' + loi, loi ? 'do' : ''], ['chua', 'Chưa kiểm ' + chua, chua ? 'cam' : '']].map(([k, t, c]) => `<button type="button" class="chip ${c}${stM.loc === k ? ' dang' : ''}" data-loc="${k}">${t}</button>`).join('')}${rt.length && ds.length > lam.length ? `<span class="chip">🔒 riêng tư ${ds.length - lam.length}</span>` : ''}</div>
      <div class="hang" style="gap:6px;margin-top:8px;flex-wrap:wrap"><span class="mo" style="font-size:13px">Sắp xếp</span><select id="kdSX" style="max-width:170px">${[['mac', 'VIP, giờ đến (mặc định)'], ['so', 'Số villa'], ['gio', 'Giờ đến'], ['di', 'Ngày đi']].map(([k, t]) => `<option value="${k}"${sx.k === k ? ' selected' : ''}>${t}</option>`).join('')}</select>${sx.k !== 'mac' ? `<button type="button" class="nut nho" id="kdSXc">${sx.tang ? '↑ Tăng dần' : '↓ Giảm dần'}</button>` : ''}</div>
      <p class="mo" style="margin:6px 0 0">Nhập lúc ${esc(String(kd.r['Giờ nhập'] || '').slice(11, 16))} ${esc(vn(kd.r['Giờ nhập']))} · ${esc(kd.r['Nguồn'] || '')}${kdMai ? ` · <a href="#/khachden/${congNgay(ngay, 1)}">ngày mai ${kdMai.ds.length} phòng</a>` : ''}</p></div>`;
    const the = (x) => { const r = rtM[x.p]; const k = kt[x.p];
      const pp = pCua(k); const daXL = pp.length && pp.every(xongPhieu);
      const tt = r ? `<span class="chip do">🔒 riêng tư</span>` : k ? (k['Kết quả'] === 'Đạt' ? '<span class="chip xanh">✓ Đạt</span>' : daXL ? '<span class="chip xanh">✓ Đã xử lý</span>' : `<span class="chip do">⚠️ Không đạt${pp.length ? ' · ' + pp.length + ' phiếu' : ''}</span>`) : `<span class="chip ${quaHan ? 'do' : 'cam'}">${quaHan ? 'Quá hạn' : 'Chưa kiểm'}</span>`;
      const phu = [x.gio ? 'đến ' + x.gio : '', x.di ? 'đi ' + vn(x.di) : '', x.vip ? 'VIP ' + x.vip : ''].filter(Boolean).join(' · ');
      const ct = r ? `<div class="mo" style="color:#c62828">Không làm việc, không đi ngang đến ${esc(vn(r['Đến ngày']))} ${esc(r['Đến giờ'] || '12:00')}</div>`
        : k ? `<div class="mo" style="font-size:12.5px">${esc(String(k['Người ghi'] || '').split(' ').pop())} · ${esc(String(k['Giờ ghi'] || '').slice(11, 16))}${k['Lỗi'] ? ' · ' + esc((() => { let c = []; try { c = JSON.parse(k['Chi tiết'] || '[]'); } catch (e) { c = []; } const g = {}; c.forEach((y) => { if (y.gc) g[y.ten] = y.gc; }); return String(k['Lỗi']).split(' | ').map((t) => g[t] ? `${t} (${g[t]})` : t).join(', '); })()) : ''}${k['Ghi chú'] ? ' · ' + esc(k['Ghi chú']) : ''}</div>${pp.map((p) => `<a class="mo" style="display:block;font-size:12.5px" href="#/phieu/${encodeURIComponent(p['Mã phiếu'])}">🎫 ${esc(p['Mã phiếu'])}${p['Loại lỗi'] ? ' · ' + esc(String(p['Loại lỗi']).replace(/^Chưa đạt: /, '')) : ''}${p['Trạng thái'] ? ' · ' + esc(p['Trạng thái']) : ''}</a>`).join('')}` : '';
      return `<div class="the kd-the${x.vip ? ' kd-vip' : ''}${r ? ' kd-rt' : ''}" data-xem="${esc(x.p)}" style="margin-bottom:8px;cursor:pointer"><div class="hang" style="gap:8px"><b style="font-size:17px">${x.vip ? '⭐ ' : ''}${esc(ngan(x.p))}</b><span class="gian mo" style="font-size:13px">${esc(phu)}</span>${tt}</div>${ct}
        <div class="nhom-nut" style="margin-top:6px">${!r && duocKT() && ngay <= congNgay(hn(), 1) ? `<button class="nut nho${k ? '' : ' chinh'}" data-kt="${esc(x.p)}">${k ? 'Kiểm lại' : 'Kiểm tra'}</button>` : ''}${laTBP() && !r ? `<button class="nut nho" data-rt="${esc(x.p)}">🔒 Riêng tư</button>` : ''}</div></div>`; };
    const loai = (x) => { if (rtM[x.p]) return 'rt'; const k = kt[x.p]; return !k ? 'chua' : k['Kết quả'] === 'Đạt' ? 'dat' : 'khong'; };
    const hien = ds.filter((x) => stM.loc === 'tat' || loai(x) === stM.loc);
    m.innerHTML = tab + '<div id="kdTim"></div>' + tongHop + (hien.map(the).join('') || '<div class="the mo">Không có villa nào trong mục này.</div>') + nutNhap; veTim(m.querySelector('#kdTim'), rtM);
    m.querySelectorAll('[data-loc]').forEach((b) => { b.onclick = () => { stM.loc = b.dataset.loc; G.taiLai(); }; });
    m.querySelector('#kdSX').onchange = (e) => { luuSX('kdSX', { k: e.target.value, tang: sx.tang }); G.taiLai(); };
    const sxc = m.querySelector('#kdSXc'); if (sxc) sxc.onclick = () => { luuSX('kdSX', { k: sx.k, tang: !sx.tang }); G.taiLai(); };
    m.querySelectorAll('[data-xem]').forEach((el) => { el.onclick = (e) => { if (e.target.closest('button,a')) return; const x = ds.find((y) => y.p === el.dataset.xem); xemVilla(ngay, x, kt[x.p], rtM[x.p], pCua(kt[x.p])); }; });
    m.querySelectorAll('[data-kt]').forEach((b) => { b.onclick = () => { const x = ds.find((y) => y.p === b.dataset.kt); moKiemTra(ngay, x); }; });
    m.querySelectorAll('[data-rt]').forEach((b) => { b.onclick = () => { const x = ds.find((y) => y.p === b.dataset.rt); moThemRT({ p: x.p, den: x.di || '' }); }; });
    ganNhap(m);
  } };
  /* sắp xếp: nhớ trên máy này */
  function docSX(k, md) { try { return Object.assign({}, md, JSON.parse(localStorage.getItem('gl_' + k) || '{}')); } catch (e) { return md; } }
  function luuSX(k, v) { try { localStorage.setItem('gl_' + k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } }
  /* bấm thẻ villa: trạng thái từng mục + ảnh (ảnh chung, ảnh mục không đạt, ảnh sau khi sửa) */
  function xemVilla(ngay, x, k, r, pp) {
    const ds = mucCua(x.p); let ct = []; try { ct = JSON.parse((k && k['Chi tiết']) || '[]'); } catch (e) { ct = []; }
    const loi = String((k && k['Lỗi']) || '').split(' | ').filter(Boolean);
    const kqMuc = (m) => { const c = ct.find((y) => y.m === m[0]); return c ? c.kq : k ? (loi.includes(m[1]) ? 'Không đạt' : 'Đạt') : ''; };
    const phMuc = (m) => pp.filter((p) => String(p['Loại lỗi'] || p['Loại'] || '').replace(/^Chưa đạt: /, '') === m[1]);
    const tt = r ? '🔒 Riêng tư' : !k ? 'Chưa kiểm' : k['Kết quả'] === 'Đạt' ? '✅ Đạt' : pp.length && pp.every(xongPhieu) ? '✅ Đã xử lý' : '⚠️ Không đạt';
    G.hop(`${x.vip ? '⭐ ' : ''}${tenP(x.p)}`, `<p class="mo" style="margin-top:0">${[x.gio ? 'Khách đến ' + esc(x.gio) + ' ' + esc(vn(ngay)) : 'Khách đến ' + esc(vn(ngay)), x.di ? 'đi ' + esc(vn(x.di)) : '', x.vip ? '<b>VIP ' + esc(x.vip) + '</b>' : ''].filter(Boolean).join(' · ')}</p>
      <div class="the" style="margin:0 0 8px"><b>${tt}</b>${k ? `<div class="mo" style="font-size:13px">${esc(k['Người ghi'] || '')} · ${esc(String(k['Giờ ghi'] || '').slice(11, 16))} ${esc(vn(k['Giờ ghi']))}</div>` : ''}${r ? `<div class="mo" style="color:#c62828">Không làm việc, không đi ngang đến ${esc(vn(r['Đến ngày']))} ${esc(r['Đến giờ'] || '12:00')}</div>` : ''}</div>
      ${k ? ds.map((m) => { const q = kqMuc(m); const ps = phMuc(m); return `<div class="kd-muc ${q === 'Đạt' ? 'ok' : q ? 'loi' : ''}" style="display:block"><div class="hang" style="gap:8px"><b class="gian">${esc(m[1])}</b><span class="chip ${q === 'Đạt' ? 'xanh' : 'do'}">${q === 'Đạt' ? '✅ Đạt' : '❌ Không đạt'}</span></div>${(() => { const c = ct.find((y) => y.m === m[0]); return c && c.gc ? `<div class="mo" style="font-size:13px;margin-top:2px">📝 ${esc(c.gc)}</div>` : ''; })()}
        ${ps.map((p) => `<a class="mo" style="display:block;font-size:13px;margin-top:4px" href="#/phieu/${encodeURIComponent(p['Mã phiếu'])}">🎫 ${esc(p['Mã phiếu'])} · ${esc(p['Trạng thái'] || '')}</a>${p['Ảnh trước'] ? `<div class="mo" style="font-size:12px">Ảnh lúc kiểm</div>${G.xemAnh(p['Ảnh trước'])}` : ''}${p['Ảnh sau'] ? `<div class="mo" style="font-size:12px">Ảnh sau khi sửa</div>${G.xemAnh(p['Ảnh sau'])}` : ''}`).join('')}</div>`; }).join('') : '<p class="mo">Chưa có kết quả kiểm tra.</p>'}
      ${k && k['Ảnh'] ? `<div class="buoc-nho">Ảnh chung villa</div>${G.xemAnh(k['Ảnh'])}` : ''}${k && k['Ghi chú'] ? `<p><b>Ghi chú:</b> ${esc(k['Ghi chú'])}</p>` : ''}
      ${!r && duocKT() && ngay <= congNgay(hn(), 1) ? `<button class="nut chinh rong" id="kdXemKT" style="margin-top:10px">${k ? 'Kiểm lại' : 'Kiểm tra'}</button>` : ''}`, (o, dong) => {
      const b = o.querySelector('#kdXemKT'); if (b) b.onclick = () => { dong(); moKiemTra(ngay, x); }; }, true);
  }
  function ganNhap(m) { const a = m.querySelector('#kdPDF'); if (a) a.onclick = () => moNhap('pdf'); const b = m.querySelector('#kdAnhB'); if (b) b.onclick = () => moDan(); }
  /* dán ảnh chụp màn hình: Ctrl+V ngay trên màn Villa khách đến (Trưởng bộ phận) hoặc nút Dán; nhiều trang thì dán lần lượt rồi đọc 1 lần */
  let DAN = null;
  const layAnhDan = (e) => [...((e.clipboardData || {}).files || [])].filter((f) => /^image\//.test(f.type));
  document.addEventListener('paste', (e) => { if (!/^#\/khachden/.test(location.hash) || !laTBP() || document.querySelector('.lop-phu .kd-muc')) return; const fs = layAnhDan(e); if (!fs.length) return;
    e.preventDefault(); e.stopPropagation(); chay(async () => { if (!DAN) moDan(); for (const f of fs) await DAN.them(f); }); }, true);
  function moDan() {
    if (DAN) return; const ds = [];
    G.hop('📋 Dán ảnh danh sách khách đến', `<p class="mo" style="margin-top:0">Chụp màn hình danh sách (Win+Shift+S), rồi bấm <b>Ctrl+V</b>. Danh sách nhiều trang thì chụp và dán lần lượt từng trang, xong bấm <b>Đọc danh sách</b>.</p>
      <div id="danO" style="border:2px dashed var(--vien,#bbb);border-radius:12px;padding:14px;text-align:center;min-height:90px"><div class="mo" id="danGoi">Chưa có ảnh · bấm Ctrl+V để dán</div><div class="luoi-anh" id="danLuoi"></div></div>
      <div class="nhom-nut" style="margin-top:10px"><button type="button" class="nut" id="danNut">📋 Dán</button><button type="button" class="nut" id="danChon">🖼️ Chọn ảnh</button></div>
      <button class="nut chinh rong" id="danDoc" style="margin-top:12px" disabled>🔎 Đọc danh sách</button><input type="file" accept="image/*" multiple class="an" id="danTep">`, (o, dong) => {
      const ve = () => { o.querySelector('#danLuoi').innerHTML = ds.map((d, i) => `<div class="anh-nho"><img src="${d}" alt="Trang ${i + 1}"><button type="button" data-x="${i}">✕</button></div>`).join('');
        o.querySelector('#danGoi').textContent = ds.length ? ds.length + ' ảnh · dán tiếp trang sau hoặc bấm Đọc danh sách' : 'Chưa có ảnh · bấm Ctrl+V để dán';
        o.querySelector('#danDoc').disabled = !ds.length; o.querySelector('#danDoc').textContent = ds.length ? `🔎 Đọc danh sách (${ds.length} ảnh)` : '🔎 Đọc danh sách';
        o.querySelectorAll('[data-x]').forEach((x) => { x.onclick = () => { ds.splice(+x.dataset.x, 1); ve(); }; }); };
      DAN = { them: async (f) => { if (ds.length >= 8) return bao('Tối đa 8 ảnh mỗi lần', true); ds.push(await nenAnhLon(f)); ve(); } };
      o.querySelector('#danNut').onclick = () => chay(async () => {
        if (!navigator.clipboard || !navigator.clipboard.read) throw new Error('Trình duyệt này không cho dán bằng nút. Bấm Ctrl+V.');
        let n = 0; for (const it of await navigator.clipboard.read()) { const t = it.types.find((x) => x.startsWith('image/')); if (t) { await DAN.them(new File([await it.getType(t)], 'dan.png', { type: t })); n++; } }
        if (!n) throw new Error('Bộ nhớ tạm chưa có ảnh. Chụp màn hình (Win+Shift+S) rồi bấm lại.'); });
      const tep = o.querySelector('#danTep'); o.querySelector('#danChon').onclick = () => tep.click();
      tep.onchange = () => chay(async () => { for (const f of [...tep.files]) await DAN.them(f); tep.value = ''; });
      o.querySelector('#danDoc').onclick = () => chay(async () => { bao('AI đang đọc ' + ds.length + ' ảnh, chờ khoảng 10–30 giây…');
        const rows = await docAnhAI(ds.slice()); const g = G.kdGop(rows);
        if (!g.ds.length) throw new Error(rows.length ? 'Ảnh không có villa 01–80 hay phòng 2001–2031 số lẻ nào' : 'AI không đọc được dòng nào. Chụp rõ hơn rồi dán lại.');
        DAN = null; dong(); moXemLai({ ngay: g.ngay >= hn() ? g.ngay : hn(), ds: g.ds, nguon: 'Ảnh chụp màn hình (AI đọc)', ai: true }); }, o.querySelector('#danDoc'));
      ve();
    }, true);
    const kt = setInterval(() => { if (!document.querySelector('.lop-phu #danO')) { clearInterval(kt); DAN = null; } }, 400);
  }

  /* ---------- tra nhanh: villa đang có khách, ngày đi (từ các danh sách đã tải trong 60 ngày) ---------- */
  const docLuuTru = (moi) => nho('lt', async () => { const rows = await G.doc('KhachDen', { 'Ngày đến': { tu: congNgay(hn(), -60) } }).catch(() => []);
    const theoNgay = {}; rows.forEach((r) => { const n = r['Ngày đến']; if (!theoNgay[n] || String(r['Giờ nhập'] || '') > String(theoNgay[n]['Giờ nhập'] || '')) theoNgay[n] = r; });
    const ds = []; Object.keys(theoNgay).forEach((n) => { let a = []; try { a = JSON.parse(theoNgay[n]['Danh sách'] || '[]'); } catch (e) { a = []; }
      a.forEach((x) => ds.push(Object.assign({}, x, { den: n, r: theoNgay[n] }))); });
    return ds; }, 20000, moi);
  /* lượt ở hiện tại của mỗi phòng: lượt đến gần nhất ≤ hôm nay mà chưa qua ngày đi; lượt sắp tới: ngày đến > hôm nay */
  const tinhLuuTru = (ds) => { const h = hn(); const dang = {}; const sap = {};
    ds.forEach((x) => { if (x.den <= h && (x.di ? x.di >= h : x.den === h)) { if (!dang[x.p] || x.den > dang[x.p].den) dang[x.p] = x; }
      else if (x.den > h) { if (!sap[x.p] || x.den < sap[x.p].den) sap[x.p] = x; } });
    return { dang, sap }; };
  async function veTim(goc, rtM) {
    if (!goc) return; const lt = tinhLuuTru(await docLuuTru()); const h = hn();
    const sx = docSX('kdSXlt', { k: 'di', tang: true });
    const ds = Object.values(lt.dang).sort((a, b) => { const v = sx.k === 'so' ? thuTuP(a.p) - thuTuP(b.p) : sx.k === 'den' ? String(a.den).localeCompare(String(b.den)) : String(a.di || '9999').localeCompare(String(b.di || '9999')); return (sx.tang ? v : -v) || (thuTuP(a.p) - thuTuP(b.p)); });
    const dongLT = (x, sap) => { const out = !sap && x.di === h; const r = rtM && rtM[x.p];
      return `<div class="hang" style="gap:8px;padding:6px 0;border-top:1px solid var(--vien,#e3e7e3)"><b style="min-width:52px">${x.vip ? '⭐ ' : ''}${esc(ngan(x.p))}</b>
        <span class="gian" style="font-size:13.5px">${sap ? 'sắp đến ' : 'đến '}${esc(vn(x.den))} · ${x.di ? 'đi <b>' + esc(vn(x.di)) + '</b>' : 'chưa rõ ngày đi'}${out ? ' <span class="chip cam">trả phòng hôm nay</span>' : ''}${r ? ' <span class="chip do">🔒 riêng tư</span>' : ''}</span>
        ${laTBP() ? `<button class="nut nho" data-sdi="${esc(x.p)}|${esc(x.den)}">Sửa ngày đi</button>` : ''}</div>`; };
    goc.innerHTML = `<div class="the"><div class="hang" style="gap:8px"><input id="kdTimO" type="search" inputmode="numeric" placeholder="🔍 Tìm villa: gõ số, ví dụ 25" class="gian"><button class="nut nho" id="kdDang">🏠 Đang có khách (${ds.length})</button></div>
      <div id="kdTimKQ"></div><div id="kdDangDS" ${goc._mo ? '' : 'hidden'}><div class="hang" style="gap:6px;margin:8px 0 4px;flex-wrap:wrap"><span class="mo" style="font-size:13px">Sắp xếp</span><select id="ltSX" style="max-width:140px">${[['so', 'Số villa'], ['den', 'Ngày đến'], ['di', 'Ngày đi']].map(([k, t]) => `<option value="${k}"${sx.k === k ? ' selected' : ''}>${t}</option>`).join('')}</select><button type="button" class="nut nho" id="ltSXc">${sx.tang ? '↑ Tăng dần' : '↓ Giảm dần'}</button></div>${ds.map((x) => dongLT(x)).join('') || '<p class="mo">Chưa có villa nào đang có khách trong các danh sách đã tải.</p>'}
      <p class="mo" style="font-size:12px;margin:6px 0 0">Theo các danh sách Arrivals đã tải lên app. Khách gia hạn hoặc trả phòng sớm thì bấm Sửa ngày đi.</p></div></div>`;
    const kq = goc.querySelector('#kdTimKQ');
    goc.querySelector('#kdTimO').oninput = (e) => { const p = maPhong(e.target.value); if (!e.target.value.trim()) { kq.innerHTML = ''; return; }
      if (!p) { kq.innerHTML = '<p class="mo">Chỉ tìm villa 1–80 hoặc phòng 2001–2031 số lẻ.</p>'; return; }
      const a = lt.dang[p]; const b = lt.sap[p]; const r = rtM && rtM[p];
      kq.innerHTML = (a ? dongLT(a) : `<div class="hang" style="padding:6px 0;border-top:1px solid var(--vien,#e3e7e3)"><b style="min-width:52px">${esc(ngan(p))}</b><span class="mo">Hiện chưa có thông tin khách</span></div>`)
        + (b ? dongLT(b, true) : '') + (r ? `<p style="color:#c62828;margin:4px 0">🔒 Riêng tư đến ${esc(vn(r['Đến ngày']))} ${esc(r['Đến giờ'] || '12:00')}</p>` : ''); ganSua(); };
    goc.querySelector('#kdDang').onclick = () => { const d = goc.querySelector('#kdDangDS'); d.hidden = !d.hidden; goc._mo = !d.hidden; };
    goc.querySelector('#ltSX').onchange = (e) => { luuSX('kdSXlt', { k: e.target.value, tang: sx.tang }); goc._mo = true; veTim(goc, rtM); };
    goc.querySelector('#ltSXc').onclick = () => { luuSX('kdSXlt', { k: sx.k, tang: !sx.tang }); goc._mo = true; veTim(goc, rtM); };
    const ganSua = () => goc.querySelectorAll('[data-sdi]').forEach((b) => { b.onclick = () => suaNgayDi(...b.dataset.sdi.split('|')); });
    ganSua();
  }
  async function suaNgayDi(p, den) {
    const kd = await docKD(den, true); if (!kd) return bao('Không tìm thấy danh sách ngày ' + vn(den), true); const x = kd.ds.find((y) => y.p === p); if (!x) return bao('Không tìm thấy ' + ngan(p), true);
    G.hop('Sửa ngày đi · ' + tenP(p), `<p class="mo" style="margin-top:0">Khách đến ${esc(vn(den))}. Ngày đi hiện tại: <b>${esc(x.di ? vn(x.di) : 'chưa rõ')}</b></p>
      <div class="buoc-nho">Ngày đi mới</div><input type="date" id="sdNgay" value="${esc(x.di || '')}" min="${esc(den)}">
      <button class="nut chinh rong" id="sdLuu" style="margin-top:12px">Lưu ngày đi</button>`, (o, dong) => {
      o.querySelector('#sdLuu').onclick = () => chay(async () => { const d = o.querySelector('#sdNgay').value; if (!d) throw new Error('Chọn ngày đi');
        const ds = kd.ds.map((y) => (y.p === p ? Object.assign({}, y, { di: d }) : y));
        await API.goi('sua', { bang: 'KhachDen', khoa: { 'Mã': kd.r['Mã'] }, doi: { 'Danh sách': JSON.stringify(ds) }, lyDo: `Sửa ngày đi ${ngan(p)}: ${x.di || 'trống'} → ${d}` });
        quen(); dong(); bao(`${ngan(p)}: ngày đi ${vn(d)}`); G.taiLai(); }, o.querySelector('#sdLuu'));
    });
  }

  /* ---------- Villa riêng tư ---------- */
  function moThemRT(goi) {
    goi = goi || {};
    G.hop('🔒 Villa riêng tư', `<p class="mo" style="margin-top:0">Mọi người không làm việc, không đi ngang khu vực này đến hết hạn. App gửi tin cho tất cả và chặn ghi việc ở villa này.</p>
      <div class="buoc-nho">Villa / phòng</div><input id="rtP" inputmode="numeric" placeholder="Ví dụ: 25 hoặc 2001" value="${esc(goi.p ? ngan(goi.p).replace(/^V/, '') : '')}">
      <div class="hang" style="gap:8px;margin-top:8px"><div class="gian"><div class="buoc-nho">Đến ngày (ngày khách đi)</div><input type="date" id="rtDen" value="${esc(goi.den || '')}" min="${hn()}"></div>
        <div style="max-width:120px"><div class="buoc-nho">Đến giờ</div><input type="time" id="rtGio" value="12:00"></div></div>
      <div class="buoc-nho">Ghi chú (không bắt buộc)</div><input id="rtGC" placeholder="Ví dụ: khách yêu cầu riêng tư tuyệt đối">
      <button class="nut chinh rong" id="rtLuu" style="margin-top:12px">🔒 Bật riêng tư · báo mọi người</button>`, (o, dong) => {
      o.querySelector('#rtLuu').onclick = () => chay(async () => {
        const p = maPhong(o.querySelector('#rtP').value); if (!p) throw new Error('Chỉ nhận villa 1–80 hoặc phòng 2001–2031 số lẻ');
        const den = o.querySelector('#rtDen').value; const gio = o.querySelector('#rtGio').value || '12:00'; if (!den) throw new Error('Chọn ngày hết riêng tư (ngày khách đi)');
        if (den + ' ' + gio <= bayGio().slice(0, 16)) throw new Error('Hạn phải sau thời điểm hiện tại');
        if ((await G.kdRiengTu(true)).some((r) => r['Phòng'] === p)) throw new Error(ngan(p) + ' đang riêng tư rồi');
        await API.goi('ghi', { bang: 'VillaRiengTu', dong: { 'Mã': 'RT' + bayGio().replace(/\D/g, '').slice(2, 14) + p, 'Phòng': p, 'Từ ngày': hn(), 'Đến ngày': den, 'Đến giờ': gio,
          'Ghi chú': o.querySelector('#rtGC').value.trim(), 'Trạng thái': 'Đang riêng tư', 'Người ghi': S.u.ten, 'Giờ ghi': bayGio() } });
        quen(); dong(); bao('🔒 ' + ngan(p) + ' riêng tư đến ' + vn(den) + ' ' + gio + ' · đã báo mọi người'); G.taiLai(); }, o.querySelector('#rtLuu'));
    });
  }
  G.man.riengtu = { ten: 'Villa riêng tư', bt: '🔒', an: true, fn: async () => {
    const m = G.khung('🔒 Villa riêng tư', 'Không làm việc, không đi ngang khu vực này', '#/khachden');
    m.innerHTML = '<p class="mo">Đang tải…</p>';
    const tat = await docRT(true); const luc = bayGio().slice(0, 16);
    const dang = tat.filter((r) => dangRT(r, luc)).sort((a, b) => hetLuc(a).localeCompare(hetLuc(b)));
    const tu7 = congNgay(hn(), -7); const xong = tat.filter((r) => !dangRT(r, luc) && String(r['Giờ mở'] || hetLuc(r)).slice(0, 10) >= tu7).sort((a, b) => hetLuc(b).localeCompare(hetLuc(a)));
    const the = (r, d) => `<div class="the${d ? ' kd-rt' : ''}" style="margin-bottom:8px;${d ? '' : 'opacity:.65'}"><div class="hang" style="gap:8px"><b style="font-size:18px">${d ? '🔒' : '🔓'} ${esc(tenP(r['Phòng']))}</b><span class="gian"></span>
        ${d ? `<span class="chip do">đến ${esc(vn(r['Đến ngày']))} ${esc(r['Đến giờ'] || '12:00')}</span>` : `<span class="chip">${r['Trạng thái'] === 'Đã mở' ? 'mở lại ' + esc(String(r['Giờ mở'] || '').slice(11, 16) + ' ' + vn(r['Giờ mở'])) : 'hết hạn ' + esc(vn(r['Đến ngày']))}</span>`}</div>
        ${r['Ghi chú'] ? `<div class="mo">${esc(r['Ghi chú'])}</div>` : ''}<div class="mo" style="font-size:12px">Từ ${esc(vn(r['Từ ngày']))}</div>
        ${d && laTBP() ? `<button class="nut nho" data-mo="${esc(r['Mã'])}" style="margin-top:6px">🔓 Mở lại ngay</button>` : ''}</div>`;
    m.innerHTML = (laTBP() ? '<button class="nut chinh rong" id="rtThem" style="margin-bottom:10px">＋ Thêm villa riêng tư</button>' : '')
      + (dang.length ? dang.map((r) => the(r, true)).join('') : G.trong('Hiện không có villa riêng tư'))
      + (xong.length ? '<div class="buoc-nho" style="margin-top:14px">Đã mở lại trong 7 ngày qua</div>' + xong.map((r) => the(r, false)).join('') : '');
    const t = m.querySelector('#rtThem'); if (t) t.onclick = () => moThemRT();
    m.querySelectorAll('[data-mo]').forEach((b) => { b.onclick = () => chay(async () => { const r = dang.find((x) => x['Mã'] === b.dataset.mo);
      if (!(await G.xacNhan('Mở lại ' + tenP(r['Phòng']) + ' và báo mọi người?'))) return;
      await API.goi('sua', { bang: 'VillaRiengTu', khoa: { 'Mã': r['Mã'] }, doi: { 'Trạng thái': 'Đã mở', 'Người mở': S.u.ten, 'Giờ mở': bayGio() } });
      quen(); bao('🔓 Đã mở lại ' + ngan(r['Phòng']) + ' · đã báo mọi người'); G.taiLai(); }, b); });
  } };

  /* biểu tượng cùng nét với bộ cũ: villa + vali + dấu kiểm (khách đến) · villa + biển cấm người đi (riêng tư) */
  const SK = 'stroke="#2A3A30" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"';
  const nenK = '<rect x="1" y="1" width="62" height="62" rx="14" fill="#EEF2EE"/>';
  const datK = '<path d="M5 54h54" stroke="#9DB3A2" stroke-width="1.4" stroke-linecap="round"/>';
  const villa = (x) => `<path d="M${x} 30 l14 -11 l14 11" fill="#2C5A41" ${SK}/><path d="M${x-2} 31 l16 -13 l16 13" fill="none" stroke="#2C5A41" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="${x+2}" y="30" width="24" height="24" fill="#FFFFFF" ${SK}/><rect x="${x+11}" y="41" width="6" height="13" fill="#C9A86A" ${SK}/>
    <rect x="${x+5}" y="34" width="5" height="5" fill="#BFD8E6" ${SK}/><rect x="${x+18}" y="34" width="5" height="5" fill="#BFD8E6" ${SK}/>
    <path d="M${x-4} 54 q-2 -8 2 -12 q3 4 0 12" fill="#6E9E77" ${SK}/>`;
  const ICKD = {
    khach_den: `<svg viewBox="0 0 64 64" role="img">${nenK}${datK}${villa(8)}
      <rect x="41" y="42" width="11" height="12" rx="2" fill="#C9A86A" ${SK}/><path d="M44 42 v-3 h5 v3" fill="none" ${SK}/><path d="M41 47 h11" ${SK}/><circle cx="43.5" cy="54.5" r="1.2" fill="#2A3A30"/><circle cx="49.5" cy="54.5" r="1.2" fill="#2A3A30"/>
      <circle cx="49" cy="17" r="8" fill="#2E7D32"/><path d="M45 17 l3 3 l5.5 -6" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    rieng_tu: `<svg viewBox="0 0 64 64" role="img">${nenK}${datK}${villa(6)}
      <path d="M47 33 v21" stroke="#2A3A30" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="47" cy="26" r="11" fill="#FFFFFF" stroke="#C62828" stroke-width="3"/>
      <circle cx="47.5" cy="20.5" r="1.8" fill="#2A3A30"/><path d="M47 23 l-1 5 l3 3 M46 28 l-3 4 M47 24 l3 2" fill="none" stroke="#2A3A30" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M39.2 18.2 l15.6 15.6" stroke="#C62828" stroke-width="3" stroke-linecap="round"/></svg>`,
  };
  if (G.IC) Object.assign(G.IC, ICKD); window.GL_IC = Object.assign(window.GL_IC || {}, ICKD);
  /* lối vào trong "Tất cả chức năng" */
  G.man._khachden = { ten: 'Villa khách đến', bt: '🛎️', ic: 'khach_den', nhom: 'Việc hằng ngày', ph: 'homnay', fn: () => { location.hash = '#/khachden'; } };
  G.man._riengtu = { ten: 'Villa riêng tư', bt: '🔒', ic: 'rieng_tu', nhom: 'Việc hằng ngày', ph: 'homnay', fn: () => { location.hash = '#/riengtu'; } };

  /* ---------- màn Hôm nay: thẻ riêng tư (mọi người) + thẻ khách đến (tổ trưởng Đội khu vực, Trưởng bộ phận) ---------- */
  /* gắn sau khi màn chính (Hôm nay của mọi người, Tổng quan của Trưởng bộ phận) vẽ xong */
  const sv = G.sauVe;
  G.sauVe = (...a) => { const r = sv ? sv(...a) : undefined; if (!/^#?\/?$/.test(location.hash)) return r; theHomNay(); return r; };
  async function theHomNay() { const r = undefined;
    try { const nd = document.getElementById('noiDung'); if (!S.u || !nd || nd.querySelector('#kdHN')) return r;
      const [rt, kd, kt] = await Promise.all([G.kdRiengTu(), docKD(hn()), docKT(hn())]); const nd2 = document.getElementById('noiDung'); if (!nd2 || nd2.querySelector('#kdHN')) return r;
      let html = '';
      if (rt.length) html += `<a class="the kd-rt" href="#/riengtu" style="display:block;color:inherit;text-decoration:none"><b>🔒 Không làm việc, không đi ngang</b><div style="margin-top:4px">${rt.map((x) => `<b>${esc(ngan(x['Phòng']))}</b> <small class="mo">đến ${esc(vn(x['Đến ngày']))} ${esc(x['Đến giờ'] || '12:00')}</small>`).join(' · ')}</div></a>`;
      if (kd && (duocKT() || S.u.doi === 'Đội khu vực')) { const rtP = new Set(rt.map((x) => x['Phòng'])); const lam = kd.ds.filter((x) => !rtP.has(x.p)); const xong = lam.filter((x) => kt[x.p]).length; const vip = lam.filter((x) => x.vip).length;
        const qh = bayGio().slice(11, 16) >= kd.han && xong < lam.length;
        html += `<a class="the" href="#/khachden" style="display:flex;gap:12px;align-items:center;color:inherit;text-decoration:none"><span style="font-size:30px">🛎️</span><div class="gian"><b>Villa khách đến hôm nay: ${lam.length}</b>${vip ? ` <span class="chip kd-vipchip">⭐ VIP ${vip}</span>` : ''}
          <div class="mo">Đã kiểm ${xong}/${lam.length} · hạn ${esc(kd.han)}</div></div><span class="chip ${xong >= lam.length ? 'xanh' : qh ? 'do' : 'cam'}">${xong >= lam.length ? 'Xong' : qh ? 'Quá hạn' : 'Còn ' + (lam.length - xong)}</span></a>`; }
      if (html) nd2.insertAdjacentHTML('afterbegin', `<div id="kdHN">${html}</div>`);
    } catch (e) { /* bỏ qua */ } return r; }

  /* ---------- chặn ghi việc ở villa riêng tư (trừ Trưởng bộ phận; phiếu báo lỗi, dịch hại, bất thường vẫn ghi được) ---------- */
  const KHONG_CHAN = ['Phieu', 'PhieuLichSu', 'DichHai', 'DichHaiCapNhat', 'BatThuong', 'KhachDen', 'KhachDenKT', 'VillaRiengTu', 'GopY', 'NhatKyThayDoi', 'CanhBao', 'ThongBaoLog'];
  const vtBiChan = async () => { const rt = await G.kdRiengTu(); const m = {}; rt.forEach((r) => maVTCua(r['Phòng']).forEach((v) => { m[v] = r; })); return m; };
  G.kdKiemVT = async (maVT) => { if (laTBP()) return null; const m = await vtBiChan(); const ds = String(maVT || '').split(/\s*[|,]\s*/).filter(Boolean); const r = ds.map((v) => m[v]).find(Boolean); return r || null; };
  const goi = API.goi;
  API.goi = async (action, b) => {
    try { if ((action === 'ghi' || action === 'ghiNhieu') && b && !KHONG_CHAN.includes(b.bang) && S.u && !laTBP()) {
      const ds = action === 'ghi' ? [b.dong] : (b.dong || []); const coVT = ds.filter((d) => d && d['Mã vị trí']);
      if (coVT.length) { const m = await vtBiChan(); const trung = coVT.map((d) => String(d['Mã vị trí']).split(/\s*[|,]\s*/).map((v) => m[v]).find(Boolean)).find(Boolean);
        if (trung) throw Object.assign(new Error(`🔒 ${tenP(trung['Phòng'])} đang riêng tư đến ${vn(trung['Đến ngày'])} ${trung['Đến giờ'] || '12:00'}: không làm việc, không ghi việc ở đây.`), { rt: true }); } }
    } catch (e) { if (e.rt) throw e; }
    return goi(action, b); };
  Object.keys(goi).forEach((k) => { if (!(k in API.goi)) API.goi[k] = goi[k]; });
  const cv = G.chonViTri;
  if (cv) G.chonViTri = async (opt) => { const r = await cv(opt); try { if (!r || laTBP()) return r; const ds = r.nhieu || (r.ma ? String(r.ma).split(/\s*\|\s*/) : []); if (!ds.length) return r;
    const m = await vtBiChan(); const bo = ds.filter((v) => m[v]); if (!bo.length) return r;
    const con = ds.filter((v) => !m[v]); const ten = [...new Set(bo.map((v) => ngan(m[v]['Phòng'])))].join(', ');
    bao(`🔒 ${ten} đang riêng tư, đã bỏ khỏi danh sách`, true); if (!con.length) return null;
    const v0 = G.vt(con[0]) || {}; return Object.assign({}, r, { ma: con.join(' | '), nhieu: con, ten: con.length === 1 ? v0.ten : G.tenVT(con.join('|')), phu: con.length === 1 ? v0.kv : '', cum: v0.cum, kv: v0.kv, caNhom: false });
  } catch (e) { return r; } };

  /* ---------- chuông Trưởng bộ phận: villa kiểm có lỗi hôm nay ---------- */
  const ch0 = G.dsChuong;
  if (ch0) G.dsChuong = async () => { const out = await ch0(); try { if (!laTBP()) return out; const kt = await docKT(hn());
    Object.values(kt).filter((x) => x['Kết quả'] === 'Có lỗi').forEach((x) => out.unshift({ ten: `🛎️ ${ngan(x['Phòng'])} khách đến: ${String(x['Lỗi'] || '').split(' | ').join(', ')}`, phu: `${String(x['Người ghi'] || '').split(' ').pop()} · ${String(x['Giờ ghi'] || '').slice(11, 16)}`, link: 'khachden' }));
  } catch (e) { /* bỏ qua */ } return out; };

  /* ---------- thanh menu dưới: thêm "Khách đến" (sau Tổng quan) và "Lịch" (trước Thêm), nút ＋ vẫn ở giữa (Trưởng bộ phận duyệt 25/12) ---------- */
  const thayMenu = () => S.u && (laTBP() || ['Tổ trưởng', 'Quản lý nhà thầu'].includes(S.u.nhom));
  const kh0 = G.khung;
  G.khung = function (...a) { const r = kh0.apply(this, a);
    try { const nav = document.querySelector('nav.duoi'); if (!nav || nav.querySelector('.nv-kd') || !thayMenu()) return r;
      const tuyen = location.hash.replace(/^#\/?/, '').split('/')[0]; const ds = nav.children; if (ds.length < 5) return r;
      const muc = (k, ten, ic, cls) => { const x = document.createElement('a'); x.href = '#/' + k; x.className = cls + (tuyen === k ? ' dang' : ''); x.style.position = 'relative';
        x.innerHTML = `<span class="bt">${G.ic(ic, 26)}</span>${esc(ten)}`; return x; };
      const kd = muc('khachden', 'Khách đến', 'khach_den', 'nv-kd'); kd.insertAdjacentHTML('beforeend', '<span class="so-do an" id="soKD" style="position:absolute;top:2px;right:calc(50% - 22px)"></span>');
      nav.insertBefore(kd, ds[1]); nav.insertBefore(muc('lich', 'Lịch', 'lich', 'nv-lich'), nav.lastElementChild);
      nav.classList.add('nv7'); demKD(); } catch (e) { /* bỏ qua */ }
    return r; };
  async function demKD() { try { const [kd, kt, rt] = await Promise.all([docKD(hn()), docKT(hn()), G.kdRiengTu()]); const el = document.getElementById('soKD'); if (!el || !kd) return;
    const rtP = new Set(rt.map((x) => x['Phòng'])); const n = kd.ds.filter((x) => !rtP.has(x.p) && !kt[x.p]).length; el.textContent = n; el.classList.toggle('an', !n); } catch (e) { /* bỏ qua */ } }
  /* thử nghiệm đã chốt từ 20/12: bỏ mục "Chốt thử nghiệm" khỏi app (máy chủ, dữ liệu, bản sao lưu giữ nguyên) */
  delete G.man.thunghiem;

  /* ---------- việc định kỳ: mặt trước và hông villa luôn đi cùng nhau (Trưởng bộ phận 25/12) ----------
     Lưu tick định kỳ có mặt trước (hoặc hông) của villa mà thiếu mặt kia thì tự thêm mặt kia, trừ khi mặt kia đã xong trong kỳ. */
  const banHong = (ma) => { const v = G.vt(ma); if (!v || !G.laVilla(v)) return null; const m = G.mat(v.ten); if (m !== 'Trước' && m !== 'Hông') return null;
    const muon = m === 'Trước' ? 'Hông' : 'Trước'; const x = ((S.dm && S.dm.vitri) || []).find((y) => y.kv === v.kv && y.cum === v.cum && G.mat(y.ten) === muon); return x ? x.ma : null; };
  G.dkBanHong = banHong;
  const goiDK = API.goi;
  API.goi = async (action, b) => {
    if (action === 'dinhKy.luu' && b && b.viec && Array.isArray(b.ds) && b.ds.length) { try {
      const co = new Set(b.ds.map((x) => x.vt)); const them = [];
      const apDung = new Set(((G.dsVT && G.dsVT(b.viec)) || []).map((v) => v.ma));
      b.ds.forEach((x) => { const p = banHong(x.vt); if (p && !co.has(p) && (!apDung.size || apDung.has(p))) { co.add(p); them.push({ x, p }); } });
      if (them.length) { const ky = (S.dm && S.dm.ky && S.dm.ky.ten) || '';
        const t = (await G.doc('TickDinhKy', { 'Mã việc': b.viec, 'Kỳ': ky }).catch(() => [])) || [];
        const xong = new Set(t.filter((r) => /Xong/.test(r['Trạng thái'] || 'Xong')).map((r) => r['Mã vị trí']));
        them.forEach(({ x, p }) => { if (b.trangThai !== 'Đang làm' && xong.has(p) && !x.lyDo) return; b.ds.push(Object.assign({}, x, { vt: p })); }); }
    } catch (e) { /* lỗi thì lưu như người dùng chọn */ } }
    return goiDK(action, b); };
  Object.keys(goiDK).forEach((k) => { if (!(k in API.goi)) API.goi[k] = goiDK[k]; });

  const css = document.createElement('style');
  css.textContent = `.kd-vip{background:#fff8e1 !important;border-left:4px solid #f9a825 !important;color:#1f2a1f}.kd-rt{background:#ffebee !important;border-left:4px solid #e53935 !important;color:#1f2a1f}
    .kd-nghi{outline:2px dashed #fb8c00}.kd-dong{background:rgba(0,0,0,.04)}.kd-vipchip{background:#fff3c4;color:#8a6d00}.kd-loc{display:flex;gap:6px;flex-wrap:wrap}.kd-loc button.chip{cursor:pointer;border:1px solid transparent;font:inherit}.kd-loc button.chip.dang{outline:2px solid var(--chinh,#2e7d32);outline-offset:1px;font-weight:700}
    .kd-muc{padding:10px;margin-bottom:8px;border-radius:10px;border:1px solid var(--vien,#d9ded9);background:#fff;color:#1f2a1f}.kd-muc .mo{color:#5f6b5f}
    .kd-muc.ok{border-color:#81c784;background:#f1f8e9}.kd-muc.loi{border-color:#e57373;background:#ffebee}
    .kd-chon{display:flex;gap:8px;margin-top:8px}.kd-chon button{flex:1;padding:10px 6px;border-radius:10px;border:1px solid #c9d1c9;background:#fff;color:#1f2a1f;font:inherit;font-weight:600}
    nav.duoi.nv7 a:not(.cong){font-size:10.5px;line-height:1.15;padding:6px 0 6px;min-width:0;min-height:64px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:2px}nav.duoi.nv7 a.cong{width:58px;height:58px;margin-left:2px;margin-right:2px}#soKD{background:#e53935;color:#fff;border-radius:999px;font-size:10px;line-height:16px;min-width:16px;padding:0 4px;font-weight:700}#soKD.an{display:none}
    .kd-chon .kd-ok.dang{background:#2e7d32;border-color:#2e7d32;color:#fff}.kd-chon .kd-ko.dang{background:#c62828;border-color:#c62828;color:#fff}`;
  document.head.appendChild(css);
})();
