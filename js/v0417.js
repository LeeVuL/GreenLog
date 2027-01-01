/* GreenLog 0.4.17 · mục 196 tài khoản khách (2 loại) · mục 189 sự kiện từ ảnh, file, email */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay, q } = G;
  const bao = (t, l) => G.bao(t, l); const hn = () => API.ngay();
  Object.assign(API.BANG, { KhachXem: ['danhmuc', 3], KhachXemLog: ['danhmuc', 3], SuKienCho: ['sukien', 2] });

  /* ================= 196 · khách ================= */
  const AN_KHACH = ['ghichu', 'chiphi', 'diemdanh', 'congnhan', 'mamhoc', 'khach', 'phanquyen', 'caidat', 'kho'];
  const css = document.createElement('style');
  css.textContent = `body.la-khach .fab-tl,body.la-khach #nutTao,body.la-khach #nutKK,body.la-khach .nut-gy,body.la-khach .nut.chinh:not(.cho-khach),body.la-khach #nutHoan{display:none!important}
  .bang-khach{position:sticky;top:0;z-index:50;background:#123524;color:#C8E25A;text-align:center;font-size:12.5px;padding:5px 8px}.bang-khach a{color:#fff}`;
  document.head.appendChild(css);
  const dauKhach = () => { const k = API.laKhach && API.laKhach(); const t = API.thamQuan && API.thamQuan(); document.body.classList.toggle('la-khach', !!k);
    let b = document.querySelector('.bang-khach'); if (!k && !t) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.className = 'bang-khach'; document.body.prepend(b); }
    b.innerHTML = k ? '👁 Bạn đang xem GreenLog với tư cách khách · chỉ xem, không sửa được' : '🧭 Tham quan GreenLog · dữ liệu mẫu, thử thoải mái, tự xóa khi mở lại';
    if (k && AN_KHACH.includes((location.hash.match(/^#\/([^/?]+)/) || [])[1])) location.hash = '#/'; };
  window.addEventListener('hashchange', dauKhach); new MutationObserver(() => { if (document.getElementById('noiDung') && !document.body.dataset.k17) { document.body.dataset.k17 = 1; dauKhach(); } }).observe(document.body, { childList: true });
  setTimeout(dauKhach, 1500);
  const ch0 = G.dsChuong; if (ch0) G.dsChuong = async (...a) => ((API.laKhach && API.laKhach()) ? [] : ch0(...a));
  /* màn quản lý link khách (Trưởng bộ phận) */
  G.man.khach = { ten: 'Tài khoản khách', bt: '🔗', nhom: 'Danh mục', ph: 'danhmuc', cap: 3, fn: async () => {
    const m = G.khung('Tài khoản khách', 'Link xem cho lãnh đạo, bộ phận khác · link tham quan cho khách ngoài');
    const goc = location.origin + location.pathname.replace(/index\.html$/, '');
    const [ds, log] = await Promise.all([G.doc('KhachXem').catch(() => []), G.doc('KhachXemLog', null, 3000).catch(() => [])]);
    const chep = async (t) => { try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); bao('Đã chép link'); } } catch (e) { /* bỏ qua */ } };
    m.innerHTML = `<div class="the"><h2 style="margin-top:0">🧭 Khách tham quan</h2><p class="mo">Một link cố định cho người ngoài xem thử. Chạy dữ liệu mẫu trên máy của khách, thử được mọi chức năng, không đụng dữ liệu thật, mở lại là sạch.</p>
      <div class="hang" style="gap:6px"><input type="text" readonly value="${esc(goc)}?thamquan=1" style="flex:1"><button class="nut nho cho-khach" id="cpTQ">📤 Gửi</button></div></div>
      <div class="the"><h2 style="margin-top:0">👁 Khách xem số liệu thật</h2><p class="mo">Cho GM, lãnh đạo, trưởng bộ phận khác xem số liệu thật. Chỉ xem, có hạn, thu hồi lúc nào cũng được. Ẩn: bảng công, tăng ca, tiền, số điện thoại, ghi chú riêng, Mầm, nút Tạo.</p>
      ${API.thu() ? '<p class="canh-bao">Link xem số liệu thật chỉ chạy khi đăng nhập bằng Google (có máy chủ). Ở chế độ chạy thử anh vẫn tạo thử được.</p>' : ''}<button class="nut chinh rong cho-khach" id="moiK">＋ Tạo link khách xem</button>
      <div class="ds" style="margin-top:8px">${ds.slice().reverse().map((k) => { const l = log.filter((x) => x['Mã khách'] === k['Mã']); const het = k['Thu hồi'] === 'Có' || k['Hết hạn'] < hn();
        return `<div class="muc"><div class="gian"><b>${esc(k['Tên'])}</b><div class="mo">Hết hạn ${G.ngayVN(k['Hết hạn'])} · ${l.length} lượt xem${l.length ? ' · lần cuối ' + esc(String(l[l.length - 1]['Giờ']).slice(0, 16)) : ''}${k['Ghi chú'] ? ' · ' + esc(k['Ghi chú']) : ''}</div></div>
          ${het ? `<span class="chip">${k['Thu hồi'] === 'Có' ? 'Đã thu hồi' : 'Hết hạn'}</span>` : `<button class="nut nho cho-khach" data-gui="${esc(k['Mã'])}">📤</button><button class="nut nho cho-khach" data-thu="${esc(k['Mã'])}">Thu hồi</button>`}</div>`; }).join('') || '<p class="mo">Chưa có link nào.</p>'}</div></div>`;
    m.querySelector('#cpTQ').onclick = () => chep(`Mời anh chị tham quan GreenLog (dữ liệu mẫu): ${goc}?thamquan=1`);
    m.querySelectorAll('[data-gui]').forEach((b) => { b.onclick = () => chep(`Link xem GreenLog (chỉ xem): ${goc}?khach=${b.dataset.gui}`); });
    m.querySelectorAll('[data-thu]').forEach((b) => { b.onclick = () => chay(async () => { if (!(await G.xacNhan('Thu hồi link này? Người đang xem sẽ bị đẩy ra ngay.', 'Thu hồi'))) return; await API.goi('sua', { bang: 'KhachXem', khoa: { 'Mã': b.dataset.thu }, doi: { 'Thu hồi': 'Có' }, lyDo: 'Thu hồi link khách' }); bao('Đã thu hồi'); G.taiLai(); }, b); });
    m.querySelector('#moiK').onclick = () => G.hop('Tạo link khách xem', '<div id="f"></div><button class="nut chinh rong cho-khach" id="l">Tạo link</button>', (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'ten', nhan: 'Cho ai xem', loai: 'chu', bb: true, goiY: 'vd: GM, Trưởng bộ phận Buồng' }, { k: 'ngay', nhan: 'Xem được trong', loai: 'chips', ds: ['1 ngày', '7 ngày', '30 ngày', '90 ngày'], bb: true, gt: '7 ngày' }, { k: 'gc', nhan: 'Ghi chú', loai: 'mota' }]);
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); const ma = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/-/g, '').slice(0, 20);
        await API.goi('ghi', { bang: 'KhachXem', dong: { 'Mã': ma, 'Tên': v.ten, 'Hết hạn': G.congNgay(hn(), parseInt(v.ngay, 10)), 'Thu hồi': '', 'Ghi chú': v.gc || '', 'Người tạo': '', 'Giờ tạo': API.bayGio() } });
        dong(); await chep(`Link xem GreenLog cho ${v.ten} (chỉ xem, hết hạn sau ${v.ngay}): ${goc}?khach=${ma}`); G.taiLai(); }, e.target); });
  } };

  /* ================= 189 · sự kiện từ ảnh, file, email ================= */
  const docFile = (f) => new Promise((ok, loi) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = loi; r.readAsDataURL(f); });
  const chuDocx = async (f) => { const z = await window.JSZip.loadAsync(f); const x = await z.file('word/document.xml').async('string'); return x.replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/\n{3,}/g, '\n\n'); };
  const chuXlsx = async (f) => { const rows = await G._v49.docXlsx(f); return (rows || []).map((r) => (r || []).join(' | ')).join('\n'); };
  /* đọc sự kiện ngay trên máy, không cần Gemini (BEO Excel, Word, email chữ): ngày, giờ, địa điểm, loại, số khách, người liên hệ, sales, yêu cầu setup */
  const THANG = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const z2 = (n) => String(n).padStart(2, '0');
  const ngayTu = (x) => { if (typeof x === 'number' && x > 40000 && x < 60000) { const d = new Date(Math.round((x - 25569) * 864e5)); return d.toISOString().slice(0, 10); }
    const t = String(x || ''); let m = t.match(/\b(\d{1,2})[-\s/]([A-Za-z]{3})[a-z]*[-\s/,]*(\d{2,4})\b/); if (m && THANG[m[2].toLowerCase()]) { const y = m[3].length === 2 ? 2000 + +m[3] : +m[3]; return `${y}-${z2(THANG[m[2].toLowerCase()])}-${z2(m[1])}`; }
    m = t.match(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b/); if (m) return `${m[3]}-${z2(m[2])}-${z2(m[1])}`; m = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/); return m ? m[0] : ''; };
  const gioTu = (t) => { const m = String(t || '').match(/(\d{1,2})[:hH.](\d{2})?\s*(?:[-–~]|to|đến)\s*(\d{1,2})[:hH.](\d{2})?/); return m ? [`${z2(m[1])}:${m[2] || '00'}`, `${z2(m[3])}:${m[4] || '00'}`] : null; };
  const LOAI = [[/wedding|cưới|vow renewal|ceremony/i, 'Tiệc cưới'], [/team ?building/i, 'Team building'], [/bbq|barbecue|nướng/i, 'BBQ'], [/romantic|honeymoon|proposal|cầu hôn|dinner for two/i, 'Romantic']];
  G.docSuKienCucBo = (rows, chu) => {
    rows = rows || String(chu || '').split('\n').map((l) => l.split(/\s*\|\s*/)); const dong = rows.map((r) => (r || []).filter((x) => x !== '' && x != null).join(' | ')); const tat = dong.join('\n');
    const sau = (re) => { for (const r of rows) { const c = (r || []).map((x) => (x == null ? '' : x)); for (let i = 0; i < c.length; i++) { const v = String(c[i]); const m = v.match(re); if (m) { const tail = v.slice(m.index + m[0].length).replace(/^[\s:|-]+/, '').trim(); if (tail) return tail; const nx = c.slice(i + 1).find((y) => String(y).trim() !== ''); if (nx != null) return nx; } } } return ''; };
    const duoiCot = (re) => { for (let i = 0; i < rows.length; i++) { const r = rows[i] || []; const j = r.findIndex((x) => re.test(String(x || '').trim())); if (j >= 0) { for (let k = i + 1; k < Math.min(rows.length, i + 4); k++) { const v = (rows[k] || [])[j]; if (v !== '' && v != null) return v; } } } return ''; };
    const ngay = ngayTu(duoiCot(/^(date|ngày)$/i)) || ngayTu(sau(/\b(date|ngày tổ chức|ngày)\s*:/i)) || ngayTu(tat);
    const gio = gioTu(duoiCot(/^(time|giờ|thời gian)$/i)) || gioTu(sau(/\b(time|giờ|thời gian)\s*:/i)) || gioTu(tat);
    const noi = String(duoiCot(/^(venue|địa điểm|location)$/i) || sau(/\b(venue|địa điểm|location)\s*:/i) || sau(/\b(ceremony|reception|dinner)\s*:/i) || '').replace(/^'+/, '').trim();
    const kieu = String(sau(/booking type\s*:?/i) || ''); const loai = (LOAI.find(([re]) => re.test(kieu + ' ' + tat)) || [null, 'Khác'])[1];
    const lh = String(sau(/contact person\s*:?/i) || sau(/guest name\s*:?|tên khách\s*:/i) || '').replace(/\s*[-–]?\s*\+?\d[\d\s]{7,}$/, '').trim();
    const sk = String(sau(/\b(pax|number of guests|no\. of guests|số khách|guests)\s*:?/i) || '').match(/\d+/); const so2 = String(sau(/\bnumber\s*:/i) || '').match(/(\d+)\s*A/i);
    const sales = String(sau(/sales in charge\s*:?/i) || '');
    const setup = (() => { const i = dong.findIndex((l) => /please prepare|yêu cầu|requirement/i.test(l)); return i >= 0 ? dong.slice(i, i + 6).filter((l) => !/^[A-Z&/| ]{2,}$/.test(l.trim())).join('\n').replace(/^[\s\S]*?(please prepare with|yêu cầu)\s*:?/i, '').trim() : ''; })();
    const ten = [kieu.trim() || loai, lh].filter(Boolean).join(' · ');
    return [{ ten: ten || 'Sự kiện', loai, batDau: ngay ? `${ngay} ${gio ? gio[0] : '00:00'}` : '', ketThuc: ngay ? `${ngay} ${gio ? gio[1] : '23:00'}` : '', diaDiem: noi, soKhach: sk ? +sk[0] : so2 ? +so2[1] : '', yeuCau: setup,
      nguonTin: sales ? 'Sales · ' + sales.replace(/\s*\(?\+?\d[\d\s()+-]{7,}$/, '').trim() : '', tinCay: { ten: lh ? 0.8 : 0.4, batDau: ngay && gio ? 0.9 : ngay ? 0.5 : 0.1, diaDiem: noi ? 0.85 : 0.1, soKhach: sk || so2 ? 0.7 : 0.2 } }]; };
  const timVT = (t) => { if (!t) return null; const b = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase().trim(); const tt = b(t); const vs = S.dm.vitri || [];
    return vs.find((v) => b(v.ten) === tt) || vs.filter((v) => v.ten.length > 3 && (tt.includes(b(v.ten)) || b(v.ten).includes(tt))).sort((a, c) => Math.abs(a.ten.length - t.length) - Math.abs(c.ten.length - t.length))[0] || null; };
  const giao = (a, b) => a.bd < (b['Kết thúc'] || b['Bắt đầu']) && (a.kt || a.bd) > b['Bắt đầu'];
  async function xemTruoc(dsSK, nguon, file, maCho) {
    const cu = await G.doc('SuKien', null, 500).catch(() => []); let i = 0;
    const ve = () => { const x = dsSK[i]; if (!x) return; const v = timVT(x.diaDiem); const tc = x.tinCay || {}; const vang = (k) => ((tc[k] ?? 1) < 0.7 ? 'background:#FFF6C9;border-radius:6px;padding:2px 4px' : '');
      const bd = String(x.batDau || '').replace('T', ' ').slice(0, 16), kt = String(x.ketThuc || '').replace('T', ' ').slice(0, 16);
      const trung = cu.filter((s) => String(s['Bắt đầu']).slice(0, 10) === bd.slice(0, 10) && (String(s['Tên']).toLowerCase().split(' ').some((w) => w.length > 3 && String(x.ten).toLowerCase().includes(w))));
      const dung = cu.filter((s) => (v ? s['Mã vị trí'] === v.ma : s['Vị trí khác'] && s['Vị trí khác'] === x.diaDiem) && giao({ bd, kt }, s) && !trung.includes(s));
      G.hop(`Sự kiện ${i + 1}/${dsSK.length} · xem trước`, `<p class="mo" style="margin-top:0">App đọc từ ${esc(nguon)}. Ô <span style="background:#FFF6C9;padding:0 4px">vàng</span> là chỗ app chưa chắc, anh kiểm lại. Chưa lưu gì cho đến khi bấm Lưu.</p>
        ${trung.length ? `<div class="canh-bao">⚠ Có thể trùng: ${trung.map((s) => esc(s['Tên']) + ' (' + esc(G.gioVN(s['Bắt đầu'])) + ')').join(', ')}</div>` : ''}${dung.length ? `<div class="canh-bao">⚠ Trùng giờ cùng địa điểm: ${dung.map((s) => esc(s['Tên']) + ' ' + esc(G.gioVN(s['Bắt đầu']))).join(', ')}</div>` : ''}
        <div id="f"></div><label class="o" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="phieu" checked style="width:20px;height:20px"> Tạo phiếu chuẩn bị (hạn 1 ngày trước sự kiện)</label>
        <div class="nhom-nut"><button class="nut" id="bo">Bỏ qua</button><button class="nut chinh" id="l">Lưu sự kiện</button></div>`, (o, dong) => {
        const lay = G.form(o.querySelector('#f'), [{ k: 'ten', nhan: 'Tên sự kiện', loai: 'chu', bb: true, gt: x.ten || '' }, { k: 'loai', nhan: 'Loại', loai: 'chips', ds: S.dm.loaiSuKien || ['Tiệc cưới', 'Team building', 'BBQ', 'Romantic', 'Khác'], bb: true, gt: (S.dm.loaiSuKien || []).includes(x.loai) ? x.loai : 'Khác' },
          { k: 'bd', nhan: 'Bắt đầu', loai: 'ngaygio', bb: true, gt: bd.replace(' ', 'T') }, { k: 'kt', nhan: 'Kết thúc', loai: 'ngaygio', bb: true, gt: (kt || bd).replace(' ', 'T') }, { k: 'vt', nhan: 'Vị trí' + (v ? '' : ' (app đọc được: ' + (x.diaDiem || '?') + ')'), loai: 'vitri', bb: true, gt: v || (x.diaDiem ? { ma: '', ten: x.diaDiem } : null) },
          { k: 'sk', nhan: 'Số khách', loai: 'so', gt: x.soKhach || '' }, { k: 'yc', nhan: 'Yêu cầu', loai: 'mota', gt: x.yeuCau || '' }, { k: 'ng', nhan: 'Nguồn tin', loai: 'chips', ds: ['Sales', 'Marketing', 'F&B', 'Khác'], gt: ['Sales', 'Marketing', 'F&B'].find((n) => String(x.nguonTin || '').includes(n)) || 'Khác' },
          { k: 'doi', nhan: 'Đội phụ trách', loai: 'chips', ds: ['Đội cơ động', 'Đội khu vực', 'Nhân viên nội bộ'], bb: true, gt: 'Đội cơ động' }]);
        const map = { ten: 'ten', bd: 'batDau', vt: 'diaDiem', sk: 'soKhach' }; Object.keys(map).forEach((k) => { const el = o.querySelector(`#f [data-f="${['ten', 'loai', 'bd', 'kt', 'vt', 'sk'].indexOf(k)}"]`); const lb = el && el.closest('.o'); if (lb && vang(map[k])) lb.setAttribute('style', vang(map[k])); });
        const tiep = () => { dong(); i++; if (i < dsSK.length) ve(); else if (maCho) API.goi('sua', { bang: 'SuKienCho', khoa: { 'Mã': maCho }, doi: { 'Trạng thái': 'Đã duyệt', 'Người duyệt': S.u.ten, 'Giờ duyệt': API.bayGio() } }).then(() => G.taiLai()).catch(() => {}); else G.taiLai(); };
        o.querySelector('#bo').onclick = tiep;
        o.querySelector('#l').onclick = (e) => chay(async () => { const f = lay(); if (f.kt < f.bd) throw new Error('Giờ kết thúc trước giờ bắt đầu'); const bd_ = f.bd.replace('T', ' '), kt_ = f.kt.replace('T', ' ');
          const r = await API.goi('ghi', { bang: 'SuKien', dong: { 'Mã SK': '', 'Tên': f.ten, 'Loại': f.loai, 'Bắt đầu': bd_, 'Kết thúc': kt_, 'Mã vị trí': f.vt.ma || '', 'Vị trí khác': f.vt.ma ? '' : f.vt.ten || '', 'Số khách': f.sk || '', 'Yêu cầu': f.yc || '', 'Nguồn tin': f.ng || '', 'File đính kèm': file || '', 'Đội phụ trách': f.doi, 'Ảnh trước tiệc': '', 'Ảnh sau tiệc': '', 'Trạng thái': 'Sắp tới' } });
          if (o.querySelector('#phieu').checked) await API.goi('phieu.tao', { loai: 'Chuẩn bị sự kiện: ' + f.ten, nhom: 'Sự kiện', muc: 'Cao', vt: f.vt.ma || '', vtKhac: f.vt.ma ? '' : f.vt.ten, giao: f.doi, nguon: 'Sự kiện', maSK: (r && r['Mã SK']) || '', moTa: [f.yc, `Sự kiện ${G.gioVN(bd_)}`, f.sk ? f.sk + ' khách' : ''].filter(Boolean).join(' · '), anh: [], han: G.congNgay(bd_.slice(0, 10), -1) }).then((kp) => kp && kp.ma ? API.goi('sua', { bang: 'Phieu', khoa: { 'Mã phiếu': kp.ma }, doi: { 'Hạn': G.congNgay(bd_.slice(0, 10), -1) + ' 16:00' }, lyDo: 'Hạn chuẩn bị: trước ngày sự kiện' }) : null).catch((er) => bao('Đã lưu sự kiện, chưa tạo được phiếu: ' + er.message, true));
          bao('Đã lưu ' + f.ten + (r && r['Mã SK'] ? ' (' + r['Mã SK'] + ')' : '')); tiep(); }, e.target); }); };
    ve();
  }
  G.suKienTuFile = () => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*,.pdf,.xlsx,.docx'; inp.multiple = true;
    inp.onchange = () => chay(async () => { const fs = [...inp.files].slice(0, 4); if (!fs.length) return; let chu = ''; const tep = [];
      let rowsX = null;
      for (const f of fs) { if (/\.docx$/i.test(f.name)) chu += `\nFile ${f.name}:\n` + await chuDocx(f); else if (/\.xlsx$/i.test(f.name)) { const r = await G._v49.docXlsx(f); rowsX = (rowsX || []).concat(r); chu += `\nFile ${f.name}:\n` + r.map((x) => (x || []).map((y) => (typeof y === 'number' && y > 40000 && y < 60000 ? ngayTu(y) : y)).join(' | ')).join('\n'); } else tep.push({ ten: f.name, mime: f.type || (/\.pdf$/i.test(f.name) ? 'application/pdf' : 'image/jpeg'), data: await docFile(f) }); }
      bao('Đang đọc ' + fs.length + ' file…');
      /* Excel, Word: app tự đọc từng ô ngay trên máy (không đoán); ảnh, PDF: Gemini đọc (khi đăng nhập Google) */
      let ds = [];
      if (chu.trim()) ds = G.docSuKienCucBo(rowsX, rowsX ? '' : chu);
      if ((!ds.length || !ds[0].batDau) && !API.thu() && (tep.length || chu.trim())) { const g = (await API.goi('ai.suKien', { tep, chu }).catch((e) => { bao('Gemini: ' + e.message, true); return {}; })).suKien || []; if (g.length) ds = g; }
      if (!ds.length && tep.length && API.thu()) throw new Error('Chế độ chạy thử chưa đọc được ảnh, PDF (cần Gemini khi đăng nhập Google). File Excel, Word thì đọc được ngay.');
      if (!ds.length) throw new Error('Không tìm thấy sự kiện nào trong file');
      const anhLuu = tep.filter((t) => /^image\//.test(t.mime)).slice(0, 1).map((t) => 'data:' + t.mime + ';base64,' + t.data);
      xemTruoc(ds, fs.map((f) => f.name).join(', '), anhLuu.length && !API.thu() ? '' : '', null); });
    inp.click(); };
  const goc = G.man.sukien.fn;
  G.man.sukien.fn = async (...a) => { await goc(...a); const m = document.getElementById('noiDung'); if (!m || q('sukien') < 2) return;
    const cho = (await G.doc('SuKienCho').catch(() => [])).filter((x) => x['Trạng thái'] === 'Chờ duyệt'); const dc = ((await G.doc('CaiDat').catch(() => [])).filter((x) => x['Khóa'] === 'Email nhận sự kiện').pop() || {})['Giá trị'] || '';
    const box = document.createElement('div'); box.innerHTML = `<div class="nhom-nut" style="margin-bottom:10px;flex-wrap:wrap"><button class="nut chinh" id="tuFile">📷 Tạo từ ảnh, file (PDF, Excel, Word)</button></div>
      ${cho.length ? `<div class="the" style="border-left:5px solid #E8B36B"><b>📨 ${cho.length} email sự kiện chờ duyệt</b>${cho.map((c, i) => `<div class="muc" data-c="${i}" style="cursor:pointer"><div class="gian">${esc(c['Tiêu đề'])}<div class="mo">${esc(c['Người gửi'])} · ${esc(c['Ngày nhận'])} · ${(() => { try { return JSON.parse(c['Sự kiện (JSON)']).length; } catch (e) { return 0; } })()} sự kiện</div></div>›</div>`).join('')}</div>` : ''}
      <p class="mo" style="margin-top:0">📧 Sales, F&B, Marketing chuyển tiếp email đặt tiệc tới ${dc ? `<b>${esc(dc)}</b>` : 'hộp thư riêng của GreenLog (chưa cài)'}: mỗi giờ hộp thư gửi email, file đính kèm về app và đưa vào danh sách chờ duyệt ở đây. GreenLog không đọc Gmail cá nhân của ai.</p>`;
    const moi = m.querySelector('#moi'); (moi || m.firstChild) ? m.insertBefore(box, moi ? moi.nextSibling : m.firstChild) : m.appendChild(box);
    box.querySelector('#tuFile').onclick = G.suKienTuFile;
    box.querySelectorAll('[data-c]').forEach((r) => { r.onclick = () => { const c = cho[+r.dataset.c]; let ds = []; try { ds = JSON.parse(c['Sự kiện (JSON)']); } catch (e) { ds = []; } if (!ds.length) return emailTho(c); xemTruoc(ds, 'email "' + c['Tiêu đề'] + '"', String(c['File'] || ''), c['Mã']); }; }); };
  /* email chưa đọc tự động được (chưa có mã Gemini hoặc file lạ): xem file gốc, tạo bằng tay, hoặc bỏ qua */
  const emailTho = (c) => { const tep = String(c['File'] || '').split(' | ').filter(Boolean);
    G.hop('📨 ' + (c['Tiêu đề'] || 'Email sự kiện'), `<p class="mo" style="margin-top:0">${esc(c['Người gửi'] || '')} · ${esc(c['Ngày nhận'] || '')}</p><p>App chưa tự đọc được email này. Mở file gốc để xem, rồi bấm Tạo từ file và chọn lại file đó (tải về máy trước).</p>
      ${tep.length ? `<div class="ds">${tep.map((u, i) => `<a class="muc" href="${esc(u)}" target="_blank" rel="noopener">📎 File ${i + 1}<span class="mo">mở ›</span></a>`).join('')}</div>` : '<p class="mo">Email không có file đính kèm.</p>'}
      <div class="nhom-nut" style="margin-top:12px"><button class="nut chinh" id="tf">📷 Tạo từ file</button><button class="nut" id="bq">Bỏ qua email này</button></div>`, (o, dong) => {
      o.querySelector('#tf').onclick = () => { dong(); G.suKienTuFile(); };
      o.querySelector('#bq').onclick = (e) => G.chay(async () => { await API.goi('sua', { bang: 'SuKienCho', khoa: { 'Mã': c['Mã'] }, doi: { 'Trạng thái': 'Bỏ qua', 'Giờ duyệt': API.bayGio() } }); dong(); G.bao('Đã bỏ qua'); G.taiLai(); }, e.target); }); };
  /* chuông Trưởng bộ phận: email sự kiện chờ duyệt */
  const ch = G.dsChuong; if (ch) G.dsChuong = async (...a) => { const out = (await ch(...a)) || []; try { if (q('sukien') >= 2 && !(API.laKhach && API.laKhach())) { const n = (await G.doc('SuKienCho').catch(() => [])).filter((x) => x['Trạng thái'] === 'Chờ duyệt').length; if (n) out.unshift({ ten: `📨 ${n} email sự kiện chờ duyệt`, phu: 'Sales, F&B, Marketing gửi', link: 'sukien' }); } } catch (e) { /* bỏ qua */ } return out; };
})();

/* ============ 190 (30/11): giờ tăng ca đã duyệt cộng vào công: 8 giờ = 1 công (1 ca + tăng ca 2 giờ = 1,25 công) ============
   khi đọc Điểm danh để tính công (bảng công, nhật ký, báo cáo, họp, bảng điểm PQC…), app thêm 1 dòng "Tăng ca" cho mỗi người có tăng ca đã duyệt;
   riêng màn Điểm danh không thêm để không lẫn vào danh sách điểm danh */
(function () {
  const API = window.GL_API; const GIO_CONG = 8;
  const goi0 = API.goi.bind(API);
  API.goi = async function (l, r) { const out = await goi0(l, r);
    try { if (l !== 'docNhieu' || !r || !Array.isArray(r.ds) || r.khongTC || /^#\/diemdanh/.test(location.hash)) return out;
      const dd = r.ds.filter((x) => x.bang === 'DiemDanh' && !(x.loc && x.loc['Buổi'])); if (!dd.length) return out;
      for (const x of dd) { const k = x.ten || 'DiemDanh'; const loc = Object.assign({}, x.loc || {}); delete loc['Trạng thái (Có mặt/Vắng/Về sớm)']; delete loc['Trạng thái'];
        const tc = ((await goi0('docNhieu', { ds: [{ bang: 'TangCa', loc }] }).catch(() => ({}))).TangCa || []).filter((t) => t['Trạng thái duyệt'] === 'Đã duyệt' && +t['Số giờ'] > 0);
        if (!tc.length || !out[k]) continue;
        const dsCN = ((window.GL && window.GL.S && window.GL.S.dm && window.GL.S.dm.congnhan) || []); const tenCN = (ma) => (dsCN.find((c) => c.ma === ma) || {}).ten || ''; /* 07/12 (nâng cấp 09): dòng tăng ca có đủ họ tên, người ghi, duyệt */
        out[k] = out[k].concat(tc.map((t) => ({ 'Ngày': t['Ngày'], 'Mã CN': t['Mã CN'], 'Họ tên': tenCN(t['Mã CN']), 'Đội': t['Đội'], 'Buổi': 'Tăng ca', 'Buổi tăng ca': t['Buổi'] || '', 'Số giờ tăng ca': +t['Số giờ'] || 0, 'Người ghi': t['Người ghi'] || '', 'Giờ ghi': t['Giờ ghi'] || '', 'Trạng thái duyệt': t['Trạng thái duyệt'] || '', 'Người duyệt': t['Người duyệt'] || '', 'Giờ duyệt': t['Giờ duyệt'] || '', 'Trạng thái (Có mặt/Vắng/Về sớm)': 'Có mặt', 'Trạng thái': 'Có mặt', 'Công': Math.round(+t['Số giờ'] / GIO_CONG * 1000) / 1000, 'Ghi chú': 'Tăng ca ' + t['Số giờ'] + ' giờ' + (t['Lý do'] ? ' · ' + t['Lý do'] : ''), 'Tăng ca': true }))); } } catch (e) { /* bỏ qua */ }
    return out; };
})();

/* ============ 30/11 · ảnh 3 máy (Sand Man, H.Barber Surf Rake, Kubota L5018VN) ============ */
(function () {
  const G = window.GL; if (!G) return;
  const ANH = { SM: ['img/may/sandman.jpg', 'Sand Man'], HB: ['img/may/hbarber.jpg', 'H.Barber Surf Rake'], KB: ['img/may/kubota.jpg', 'Kubota L5018VN'] };
  const TEN = { 'Sand Man': 'SM', 'H.Barber': 'HB', Kubota: 'KB' };
  G.anhMay = (ma, co) => { const a = ANH[ma] || ANH[TEN[ma]]; if (!a) return '';
    return `<img class="anh-may ${co === 'lon' ? 'am-lon' : 'am-nho'}${(ANH[ma] ? ma : TEN[ma]) === 'SM' ? '' : ' am-nen'}" src="${a[0]}" alt="${a[1]}" loading="lazy" data-xemmay="${a[0]}">`; };
  document.addEventListener('click', (e) => { const i = e.target.closest && e.target.closest('[data-xemmay]'); if (!i) return;
    e.preventDefault(); G.hop(i.alt, `<img src="${i.dataset.xemmay}" alt="${i.alt}" style="width:100%;border-radius:12px">`); });
  const st = document.createElement('style');
  st.textContent = '.anh-may{display:block;object-fit:cover;border-radius:12px;background:#eef2ee;cursor:zoom-in}.am-lon{width:100%;height:170px;margin:-2px 0 10px}.am-nho{width:100%;height:84px}.dai-may{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 12px}.dai-may small{display:block;text-align:center;margin-top:3px}.may-the2 .hang{flex-wrap:wrap}.am-nen{object-fit:contain;background:#fff}';
  document.head.appendChild(st);
  const nb = G.man.nb; if (!nb || !nb.fn) return; const goc = nb.fn;
  nb.fn = async (loai, ...a) => { const r = await goc(loai, ...a); if (loai !== 'may' || !(G.q && G.q('noibo') >= 1)) return r;
    const m = document.getElementById('noiDung'); if (m && !m.querySelector('.dai-may')) {
      const p = m.querySelector('.khung-nd, .noi-dung') || m; const html = `<div class="dai-may">${['SM', 'HB', 'KB'].map((k) => `<div>${G.anhMay(k, 'nho')}<small class="mo">${ANH[k][1]}</small></div>`).join('')}</div>`;
      const dau = p.querySelector('p.mo, .nhom-nut, .the'); dau ? dau.insertAdjacentHTML('beforebegin', html) : p.insertAdjacentHTML('afterbegin', html); }
    return r; };
})();

/* ============ 30/11 · mượn, cho mượn dụng cụ: nhân viên tự ghi, có trạng thái Đang cho mượn / Quá hạn trả ============ */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API) return; const S = G.S; const { esc, chay, bao } = G;
  const ngan = (t) => String(t || '').split(' ').pop();
  const gioHM = (v) => String(v || '').slice(11, 16);
  const ai = (m) => m['Mượn cho'] || m['Người'];
  const quaHan = (m) => { const h = m['Hẹn trả']; if (!h) return String(m['Giờ mượn'] || '').slice(0, 10) < API.ngay(); return API.bayGio().slice(0, 16) > String(h).replace(' ', 'T').slice(0, 16); };
  G.ttMuon = (m) => { const qh = quaHan(m); const h = m['Hẹn trả'] ? String(m['Hẹn trả']).replace('T', ' ') : '';
    const hen = h ? (h.slice(0, 10) === API.ngay() ? 'hẹn trả ' + h.slice(11, 16) : 'hẹn trả ' + G.ngayVN(h.slice(0, 10)).slice(0, 5) + ' ' + h.slice(11, 16)) : '';
    return `<span class="chip ${qh ? 'do' : 'cam'}">${qh ? '🔴 Quá hạn trả' : '🟠 Đang cho mượn'}</span> ${esc(ai(m))} · từ ${esc(gioHM(m['Giờ mượn']))}${hen ? ' · ' + esc(hen) : ''}${m['Mượn cho'] && m['Người ghi'] ? ' · ' + esc(ngan(m['Người ghi'])) + ' ghi' : ''}`; };
  G._muTra = [];
  G.tomTatMuon = (dc, mu) => { const chung = dc.filter((x) => x['Loại'] === 'Chung'); const dang = mu.length; const qh = mu.filter(quaHan).length;
    const kho = chung.filter((x) => !mu.some((m) => m['Mã DC'] === x['Mã DC'])).length;
    return `<div class="the"><b>Trạng thái mượn</b><div class="hang" style="gap:6px;flex-wrap:wrap;margin-top:6px"><span class="chip xanh">🟢 Ở kho ${kho}</span><span class="chip cam">🟠 Đang cho mượn ${dang}</span>${qh ? `<span class="chip do">🔴 Quá hạn trả ${qh}</span>` : ''}</div>
      ${mu.length ? `<div class="ds" style="margin-top:8px">${mu.map((m) => { const duoc = (G.laAnhVu && G.laAnhVu()) || m['Người'] === S.u.ten || m['Người ghi'] === S.u.ten;
        return `<div class="muc" style="gap:8px"><div class="gian"><b>${esc(m['Mã DC'])} · ${esc(m['Tên'])}</b><div class="mo">${G.ttMuon(m)}</div></div>${duoc ? `<button class="nut chinh" data-tra="${esc(m['Mã'])}" style="min-height:44px;white-space:nowrap">↩ ${m['Mượn cho'] || (G.laAnhVu && G.laAnhVu()) ? 'Nhận lại' : 'Trả'}</button>` : ''}</div>`; }).join('')}
      ${mu.length ? '<p class="mo" style="margin:6px 0 0">Khi đồ được mang về, bấm ↩ Nhận lại, chụp ảnh đồ đã cất, chọn tình trạng Tốt, Hỏng hay Mất.</p>' : ''}</div>` : ''}${G.daTraGanDay()}</div>`; };
  const nguoiCho = () => { const ds = ((S.dm && S.dm.nguoi) || []).map((n) => n.ten).filter((t) => t && t !== S.u.ten); return ds; };
  G.formMuonDC = (ds, mu) => {
    if (!ds.length) return bao('Không còn dụng cụ nào ở kho để mượn');
    const mot = ds.length === 1; const gioMac = API.bayGio().slice(11, 16) < '17:00' ? '17:00' : '';
    G.hop(mot ? '🧰 Mượn · ' + ds[0]['Tên'] : '🧰 Mượn, cho mượn dụng cụ', `${mot ? '' : '<p class="mo" style="margin-top:0">Chọn món cần mượn (chọn được nhiều món):</p>'}<div id="f"></div><button class="nut chinh rong" id="l" style="min-height:56px">Lưu · bắt đầu mượn lúc này</button>`, (o, dong) => {
      const truong = [];
      if (!mot) truong.push({ k: 'mon', nhan: 'Dụng cụ', loai: 'nhieu', ds: ds.map((x) => x['Mã DC'] + ' · ' + x['Tên']), bb: true });
      truong.push({ k: 'cho', nhan: 'Ai mượn', loai: 'chips', ds: ['Tôi', 'Người khác'], bb: true, gt: 'Tôi' },
        { k: 'ten', nhan: 'Tên người mượn (nhân viên PQC, bộ phận khác…)', loai: 'chu', khi: (v) => v.cho === 'Người khác' },
        { k: 'hen', nhan: 'Hẹn trả lúc', loai: 'gio', gt: gioMac }, { k: 'gc', nhan: 'Ghi chú (không bắt buộc)', loai: 'chu' });
      const lay = G.form(o.querySelector('#f'), truong);
      const oTen = o.querySelector('#f [data-fo="' + truong.findIndex((t) => t.k === 'ten') + '"] input'); if (oTen) { oTen.setAttribute('list', 'dsNguoiMuon'); oTen.insertAdjacentHTML('afterend', `<datalist id="dsNguoiMuon">${nguoiCho().map((t) => `<option value="${esc(t)}">`).join('')}</datalist>`); }
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); const chon = mot ? ds : ds.filter((x) => (v.mon || []).includes(x['Mã DC'] + ' · ' + x['Tên']));
        if (!chon.length) throw new Error('Chọn ít nhất 1 dụng cụ'); const khac = v.cho === 'Người khác'; if (khac && !String(v.ten || '').trim()) throw new Error('Nhập tên người mượn');
        const henTra = v.hen ? API.ngay() + ' ' + v.hen : '';
        for (const c of chon) { await API.goi('ghi', { bang: 'DungCuMuon', dong: { 'Mã': G.ma('MU'), 'Mã DC': c['Mã DC'], 'Tên': c['Tên'], 'Người': S.u.ten, 'Mượn cho': khac ? v.ten.trim() : '', 'Hẹn trả': henTra, 'Người ghi': S.u.ten, 'Giờ mượn': API.bayGio(), 'Giờ trả': '', 'Ngày': '', 'Ghi chú': v.gc || '' } });
          if (G._lsDC) await G._lsDC({ 'Mã DC': c['Mã DC'], 'Tên': c['Tên'], 'Loại': khac ? 'Cho mượn' : 'Mượn', 'Ghi chú': khac ? 'Cho ' + v.ten.trim() + ' mượn' : '' }).catch(() => null); }
        dong(); bao((khac ? 'Đã cho ' + v.ten.trim() + ' mượn ' : 'Đã mượn ') + chon.map((x) => x['Tên']).join(', ')); G.taiLai(); }, e.target);
    });
  };
  G.formTraDC = (m) => { if (!m) return;
    G.hop((m['Mượn cho'] ? 'Nhận lại · ' : 'Trả · ') + m['Tên'], `<p class="mo" style="margin-top:0">${G.ttMuon(m)}</p><div id="f"></div><button class="nut chinh rong" id="l" style="min-height:56px">Xác nhận đã cất lại kho</button>`, (o, dong) => {
      const tbp = G.laAnhVu && G.laAnhVu();
      const lay = G.form(o.querySelector('#f'), [{ k: 'anh', nhan: tbp ? 'Ảnh dụng cụ khi nhận lại (nên chụp)' : 'Chụp ảnh dụng cụ đã cất lại kho (bắt buộc)', loai: 'anh', toiDa: 2, bb: !tbp, tuyChon: tbp, khi: (v) => v.tt !== 'Mất' }, { k: 'tt', nhan: 'Tình trạng khi trả', loai: 'chips', ds: ['Tốt', 'Hỏng', 'Mất'], bb: true, gt: 'Tốt' }, { k: 'gc', nhan: 'Ghi chú', loai: 'chu', khi: (v) => v.tt !== 'Tốt' }]);
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); const anh = (v.anh || []).join(' | ');
        if (!tbp && v.tt !== 'Mất' && !anh) throw new Error('Cần ảnh: chụp dụng cụ đã cất lại kho');
        await API.goi('sua', { bang: 'DungCuMuon', khoa: { 'Mã': m['Mã'] }, doi: { 'Ảnh trả': anh, 'Giờ trả': API.bayGio(), 'Người nhận lại': S.u.ten, 'Tình trạng trả': v.tt, 'Ghi chú': [m['Ghi chú'], v.gc].filter(Boolean).join(' · ') } });
        if (G._lsDC) await G._lsDC({ 'Mã DC': m['Mã DC'], 'Tên': m['Tên'], 'Loại': 'Trả', 'Ảnh': anh, 'Ghi chú': ai(m) + ' trả · ' + v.tt }).catch(() => null);
        if (v.tt !== 'Tốt') await API.goi('sua', { bang: 'DungCu', khoa: { 'Mã DC': m['Mã DC'] }, doi: { 'Trạng thái': 'Báo ' + v.tt.toLowerCase(), 'Ghi chú': (ai(m) + ' trả: ' + (v.gc || v.tt)) } });
        dong(); bao(v.tt === 'Tốt' ? 'Đã cất lại kho' : 'Đã ghi ' + v.tt.toLowerCase() + ' · báo Trưởng bộ phận'); G.taiLai(); }, e.target);
    });
  };
})();

/* 30/11 · trả dụng cụ phải có ảnh: danh sách đã trả 7 ngày gần đây kèm ảnh để Trưởng bộ phận kiểm chứng */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API) return; const { esc } = G;
  G.daTraGanDay = () => { const tu = G.congNgay(API.ngay(), -7); const r = (G._muTra || []).filter((m) => m['Giờ trả'] && String(m['Giờ trả']).slice(0, 10) >= tu).slice(-15).reverse();
    if (!r.length) return '';
    return `<details style="margin-top:8px"><summary><b>Đã trả 7 ngày gần đây (${r.length})</b>${r.some((m) => !m['Ảnh trả'] && m['Tình trạng trả'] !== 'Mất') ? ' · <span class="chip cam">có lượt trả không ảnh</span>' : ''}</summary><div class="ds">${r.map((m) => `<div class="muc" style="gap:8px;align-items:flex-start"><div class="gian"><b>${esc(m['Mã DC'])} · ${esc(m['Tên'])}</b><div class="mo">${esc(m['Mượn cho'] || m['Người'])} · trả ${esc(G.ngayVN(String(m['Giờ trả']).slice(0, 10)).slice(0, 5))} ${esc(String(m['Giờ trả']).slice(11, 16))} · ${esc(m['Tình trạng trả'] || 'Tốt')}${m['Người nhận lại'] ? ' · ' + esc(String(m['Người nhận lại']).split(' ').pop()) + ' nhận' : ''}</div>${m['Ảnh trả'] ? `<div class="anh-tra">${G.xemAnh(m['Ảnh trả'])}</div>` : m['Tình trạng trả'] === 'Mất' ? '' : '<span class="chip cam">Không có ảnh</span>'}</div></div>`).join('')}</div></details>`; };
  const st = document.createElement('style'); st.textContent = '.anh-tra img{width:84px;height:84px;object-fit:cover;border-radius:8px;margin:4px 4px 0 0;cursor:zoom-in}'; document.head.appendChild(st);
})();

/* ============ 30/11 · Thời tiết Phú Quốc: thẻ luôn hiện ở Hôm nay / Tổng quan + màn #/thoitiet (7 ngày, từng giờ hôm nay) ============ */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API) return; const { esc } = G;
  const so = (n, k) => G.so(+n || 0, k == null ? 0 : k);
  const KEY = 'tt_pq3'; // 02/12: đúng tọa độ khách sạn (Ông Lang 10.283, 103.924) — bỏ bộ nhớ cũ của tọa độ sai
  const ICON = (c, mua) => { c = +c; if (c >= 95) return '⛈'; if (c >= 80 || c >= 61) return '🌧'; if (c >= 51) return '🌦'; if (c >= 45) return '🌫'; if (c === 3) return '☁️'; if (c === 2 || c === 1) return mua >= 40 ? '🌦' : '⛅'; return mua >= 60 ? '🌧' : '☀️'; };
  const MO_TA = (c) => { c = +c; if (c >= 95) return 'Dông'; if (c >= 80) return 'Mưa rào'; if (c >= 61) return 'Mưa'; if (c >= 51) return 'Mưa phùn'; if (c >= 45) return 'Sương mù'; if (c === 3) return 'Nhiều mây'; if (c === 2) return 'Có mây'; if (c === 1) return 'Ít mây'; return 'Nắng'; };
  G.thoiTietDu = async (ep) => { const c = API.LS.get(KEY, null); if (!ep && c && Date.now() - c.luc < 2 * 36e5) return c;
    try { const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=10.283&longitude=103.924&timezone=Asia%2FBangkok&forecast_days=7'
        + '&daily=weather_code,precipitation_probability_max,precipitation_sum,temperature_2m_max,temperature_2m_min,wind_speed_10m_max,uv_index_max'
        + '&hourly=weather_code,precipitation_probability,precipitation,temperature_2m,wind_speed_10m&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m');
      const j = await r.json(); const D = j.daily || {}; const H = j.hourly || {};
      const ngay = (D.time || []).map((t, i) => ({ ngay: t, code: D.weather_code[i], mua: D.precipitation_probability_max[i], mm: D.precipitation_sum[i], nhiet: D.temperature_2m_max[i], thap: D.temperature_2m_min[i], gio: D.wind_speed_10m_max[i], uv: D.uv_index_max[i] }));
      const gio = (H.time || []).map((t, i) => ({ t, code: H.weather_code[i], mua: H.precipitation_probability[i], mm: H.precipitation[i], nhiet: H.temperature_2m[i], gio: H.wind_speed_10m[i] }));
      const out = { luc: Date.now(), ngay, gio, now: j.current || null }; API.LS.set(KEY, out);
      API.LS.set('tt_pq', { luc: Date.now(), d: ngay.map((x) => ({ ngay: x.ngay, mua: x.mua, mm: x.mm, nhiet: x.nhiet, gio: x.gio })) }); // cho phần nhắc dời phun, bón cũ
      return out; } catch (e) { return c || null; } };
  const canhBao = (x) => { const c = []; if (x.mua >= 60 || x.mm >= 10) c.push(`🌧 Mưa ${x.mua}%: dời phun thuốc, bón phân, cắt cỏ`); if (x.gio >= 30) c.push(`💨 Gió ${so(x.gio)} km/h: không phun`); if (x.nhiet >= 34 && x.mua < 40) c.push(`☀️ ${so(x.nhiet)}°C: tưới sớm, tránh phun giữa trưa`); if (x.uv >= 9) c.push(`🧢 UV ${so(x.uv)}: đội nón, áo dài tay`); return c; };
  const gioTot = (gio, ngay) => { const h = gio.filter((x) => x.t.slice(0, 10) === ngay && +x.t.slice(11, 13) >= 6 && +x.t.slice(11, 13) <= 17);
    const ok = h.filter((x) => x.mua < 30 && x.gio < 20).map((x) => +x.t.slice(11, 13)); if (!ok.length) return 'Hôm nay không có khung giờ khô ráo, ít gió để phun';
    const kh = []; let a = ok[0], b = ok[0]; ok.slice(1).forEach((n) => { if (n === b + 1) b = n; else { kh.push([a, b]); a = b = n; } }); kh.push([a, b]);
    return 'Giờ hợp phun thuốc: ' + kh.map(([x, y]) => `${x}h–${y + 1}h`).join(', '); };
  const theNho = (d) => { const hn = API.ngay(); const x = d.ngay.find((y) => y.ngay === hn) || d.ngay[0]; if (!x) return ''; const now = d.now; const cb = canhBao(x);
    return `<a class="the tt-the tt-pq" href="#/thoitiet" style="display:block;color:inherit;text-decoration:none">
      <div class="hang" style="gap:12px;align-items:center"><div style="font-size:40px;line-height:1">${ICON(now ? now.weather_code : x.code, x.mua)}</div>
        <div class="gian"><b>Thời tiết Phú Quốc hôm nay</b><div class="mo">${esc(MO_TA(now ? now.weather_code : x.code))} · ${now ? 'đang ' + so(now.temperature_2m) + '°C · ' : ''}${so(x.thap)}–${so(x.nhiet)}°C · mưa ${x.mua}% · gió ${so(x.gio)} km/h</div></div><span class="mo">›</span></div>
      <div class="tt-7">${d.ngay.slice(1, 7).map((y) => `<span><small>${esc(G.thuNgan ? G.thuNgan(y.ngay) : G.ngayVN(y.ngay).slice(0, 5))}</small><b>${ICON(y.code, y.mua)}</b><small>${so(y.nhiet)}° · ${y.mua}%</small></span>`).join('')}</div>
      ${cb.length ? `<div class="tt-cb">${cb.map(esc).join('<br>')}</div>` : ''}<div class="mo" style="margin-top:4px">${esc(gioTot(d.gio, x.ngay))}</div></a>`; };
  /* thẻ trên Hôm nay / Tổng quan */
  const chen = async () => { const nd = document.getElementById('noiDung'); if (!nd || nd.querySelector('.tt-the') || nd._tt2) return;
    if (!/^#\/(homnay|tongquan)?$/.test(location.hash || '#/')) return; if (document.body.classList.contains('la-khach')) return;
    nd._tt2 = 1; try { const d = await G.thoiTietDu(); if (!d || !d.ngay || !d.ngay.length || nd.querySelector('.tt-the')) return;
      nd.querySelectorAll('.canh-bao.tt-pq').forEach((x) => x.remove()); // thay dòng cảnh báo cũ
      const ch = nd.querySelector('.chao'); const html = theNho(d);
      if (ch) ch.insertAdjacentHTML('afterend', html); else { const dau = nd.firstElementChild; dau ? dau.insertAdjacentHTML('afterend', html) : nd.insertAdjacentHTML('afterbegin', html); } } finally { nd._tt2 = 0; } };
  new MutationObserver(() => { clearTimeout(G._ttT); G._ttT = setTimeout(chen, 150); }).observe(document.body, { childList: true, subtree: true });
  /* màn chi tiết */
  G.man.thoitiet = { ten: 'Thời tiết Phú Quốc', bt: '🌦', nhom: 'Theo dõi', ph: 'homnay', cap: 1, fn: async () => {
    const m = G.khung('Thời tiết Phú Quốc', 'Dự báo 7 ngày · từng giờ hôm nay · nguồn Open-Meteo', '#/');
    m.innerHTML = '<div class="the mo">Đang tải dự báo…</div>';
    const d = await G.thoiTietDu(G.man.thoitiet._moi); G.man.thoitiet._moi = 0;
    if (!d || !d.ngay || !d.ngay.length) { m.innerHTML = '<div class="the">Chưa tải được thời tiết. Điện thoại cần có mạng, thử lại sau ít phút.</div><button class="nut chinh rong" id="ttLai">↻ Thử lại</button>'; m.querySelector('#ttLai').onclick = () => { G.man.thoitiet._moi = 1; G.taiLai(); }; return; }
    const hn = API.ngay();
    const gNay = +API.bayGio().slice(11, 13); const homNay = d.gio.filter((x) => x.t.slice(0, 10) === hn && +x.t.slice(11, 13) >= gNay);
    const ds = homNay.length ? homNay : d.gio.filter((x) => x.t.slice(0, 10) === hn);
    m.innerHTML = theNho(d).replace('<a class="the tt-the tt-pq" href="#/thoitiet"', '<div class="the tt-the"').replace(/<span class="mo">›<\/span><\/div>/, '</div>').replace(/<\/a>$/, '</div>')
      + `<h3 class="tieu-nhom">Từng giờ hôm nay</h3><div class="the tt-gio">${ds.map((x) => `<span class="${x.mua >= 60 ? 'mua' : ''}"><small>${x.t.slice(11, 13)}h</small><b>${ICON(x.code, x.mua)}</b><small>${so(x.nhiet)}°</small><small>💧${x.mua}%</small><small>💨${so(x.gio)}</small></span>`).join('')}</div>
      <h3 class="tieu-nhom">7 ngày tới</h3><div class="ds">${d.ngay.map((x) => { const cb = canhBao(x); return `<div class="muc" style="gap:10px;align-items:flex-start"><div style="font-size:30px">${ICON(x.code, x.mua)}</div><div class="gian"><b>${esc(G.thu ? (x.ngay === hn ? 'Hôm nay' : (G.thuNgan ? G.thuNgan(x.ngay) : '')) : '')} ${G.ngayVN(x.ngay).slice(0, 5)} · ${esc(MO_TA(x.code))}</b>
        <div class="mo">${so(x.thap)}–${so(x.nhiet)}°C · mưa ${x.mua}%${x.mm ? ' (' + so(x.mm, 1) + ' mm)' : ''} · gió ${so(x.gio)} km/h${x.uv != null ? ' · UV ' + so(x.uv) : ''}</div>${cb.length ? `<div class="tt-cb">${cb.map(esc).join('<br>')}</div>` : ''}<div class="mo">${esc(gioTot(d.gio, x.ngay))}</div></div></div>`; }).join('')}</div>
      <p class="mo">Cập nhật lúc ${new Date(d.luc).toTimeString().slice(0, 5)} · app tự làm mới mỗi 2 giờ · <a href="#/thoitiet" id="ttMoi">↻ Làm mới ngay</a></p>
      <p class="mo">Vị trí dự báo: Mövenpick Resort Waverly Phú Quốc, bãi Ông Lang. Xem bản đồ mưa, gió trực tiếp: <a href="https://www.windy.com/10.283/103.924?10.283,103.924,11" target="_blank" rel="noopener">Windy ↗</a></p>`;
    const nut = m.querySelector('#ttMoi'); if (nut) nut.onclick = (e) => { e.preventDefault(); G.man.thoitiet._moi = 1; G.taiLai(); }; } };
  const st = document.createElement('style');
  st.textContent = '.tt-7{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin-top:10px;text-align:center}.tt-7 span{display:flex;flex-direction:column;align-items:center;background:#f3f6f3;border-radius:10px;padding:4px 2px}.tt-7 b{font-size:20px;line-height:1.3}.tt-7 small{font-size:11px;opacity:.8}'
    + '.tt-cb{margin-top:8px;padding:8px 10px;border-radius:10px;background:#fff4e5;color:#8a4b00;font-size:13px}'
    + '.tt-gio{display:flex;gap:6px;overflow-x:auto;padding:10px}.tt-gio span{flex:0 0 56px;display:flex;flex-direction:column;align-items:center;background:#f3f6f3;border-radius:10px;padding:6px 2px}.tt-gio span.mua{background:#e6f0fb}.tt-gio b{font-size:20px}.tt-gio small{font-size:11px}';
  document.head.appendChild(st);
})();

/* 30/11 · rà lại màn đã chốt mà đang bị ẩn khỏi menu Thêm: Túi thuốc họ dừa, Chốt năm kỳ công → hiện lại */
(function () { const G = window.GL; if (!G || !G.man) return;
  ['tuithuoc', 'chotnam'].forEach((k) => { if (G.man[k]) G.man[k].an = false; }); })();

/* ============ 30/11 · Thử nghiệm đến 19/12, dữ liệu thật từ 20/12/2026: dòng báo cho mọi người + màn "Chốt thử nghiệm" của Trưởng bộ phận ============ */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API) return; const S = G.S; const { esc, chay, bao } = G;
  const tt = () => (S.dm && S.dm.thuNghiem) || null;
  const dangThu = () => !API.thu() && !API.laKhach() && tt() && !tt().chot;
  const ngayThat = () => (tt() && tt().ngayThat) || '2026-12-20';
  const kh = G.khung; G.khung = function (...a) { const m = kh.apply(this, a);
    try { if (dangThu() && !document.querySelector('.bang-thunghiem')) { const dau = document.querySelector('header.dau');
      if (dau) dau.insertAdjacentHTML('beforebegin', `<div class="bang-thu bang-thunghiem">🧪 Đang thử nghiệm · dữ liệu thật tính từ ${G.ngayVN(ngayThat())}${G.laAnhVu() ? ' · <a href="#/thunghiem" style="color:inherit;font-weight:700">Chốt thử nghiệm ›</a>' : ''}</div>`);
      /* 0.23.9: máy còn danh mục cũ → hỏi máy chủ một lần; đã chốt thì bỏ dòng thử nghiệm ngay, không chờ mở lại app */
      if (!G._ktThuNghiem) { G._ktThuNghiem = true; API.goi('thuNghiem.tt', {}).then((t) => { if (t && t.chot) { S.dm.thuNghiem = t; document.querySelectorAll('.bang-thunghiem').forEach((x) => x.remove()); } }).catch(() => { G._ktThuNghiem = false; }); } } } catch (e) { /* bỏ qua */ }
    return m; };
  /* gợi ý giữ / xóa từng bảng khi chốt (máy chủ cũng chặn xóa các bảng hệ thống) */
  const TEN = { CayDacBiet: 'Danh sách cây chăm sóc đặc biệt', KhoVatTu: 'Danh mục vật tư', DungCu: 'Danh sách dụng cụ (đang cấp cho ai)', KhuPhuTrach: 'Phân khu phụ trách',
    ThuVienSOP: 'Thư viện SOP', SOPDoc: 'Nội dung SOP', CongThucPha: 'Công thức pha thuốc', ViecLapLai: 'Việc lặp lại', GhiChu: 'Ghi chú cá nhân', MamHoc: 'Câu hỏi Mầm chưa hiểu',
    KhachXem: 'Link khách xem', AnhDaiDien: 'Ảnh đại diện', DeXuatThuoc: 'Đề xuất thuốc, phân', DeXuatCay: 'Đề xuất cây', GopY: 'Góp ý app', KyDinhKy: 'Kỳ định kỳ', KhoThuoc: 'Tình trạng kho thuốc',
    DiemDanh: 'Điểm danh', DuyetCong: 'Duyệt công', TangCa: 'Tăng ca', Phieu: 'Phiếu giao việc', TickDinhKy: 'Việc định kỳ đã làm', KeHoachDinhKy: 'Kế hoạch định kỳ tháng', KeHoachTuan: 'Kế hoạch tuần',
    NhatKyPhunBon: 'Nhật ký phun, bón', VanChuyen: 'Vận chuyển', KhoGiaoDich: 'Nhập, xuất kho', DungCuMuon: 'Mượn, trả dụng cụ', DaoTao: 'Lớp đào tạo', Hop: 'Biên bản họp', DuAn: 'Dự án nội bộ', DuAnNT: 'Dự án nhà thầu', SuKien: 'Sự kiện' };
  G.man.thunghiem = { ten: 'Chốt thử nghiệm', bt: '🧪', nhom: 'Quản trị', ph: 'homnay', cap: 3, fn: async (buoc) => {
    const m = G.khung('Chốt thử nghiệm', 'Bắt đầu dữ liệu thật từ ' + G.ngayVN(ngayThat()), '#/them');
    if (API.thu()) { m.innerHTML = '<div class="the">Đây là chế độ chạy thử trên máy này. Chốt thử nghiệm chỉ dùng khi app đã nối dữ liệu thật.</div>'; return; }
    if (buoc === 'daudky' || (tt() && tt().chot)) return dauKy(m);
    m.innerHTML = '<div class="the mo">Đang đọc các bảng dữ liệu…</div>';
    const r = await API.goi('thuNghiem.chot', { chiXem: true }); const ds = r.bang.filter((x) => !x.khoa).sort((a, b) => (a.giu - b.giu) || (b.dong - a.dong));
    m.innerHTML = `<div class="the the-mo"><b>Khi bấm Chốt, app sẽ:</b><ol style="margin:6px 0 0 18px;padding:0">
        <li>Sao lưu nguyên file dữ liệu thử nghiệm vào thư mục 04_SaoLuu trên Drive (không mất gì).</li>
        <li>Xóa số liệu ở các bảng được đánh dấu <b>Xóa</b> bên dưới.</li><li>Giữ nguyên các bảng <b>Giữ</b>, người dùng, phân quyền, ghi chú cá nhân và toàn bộ danh mục trong file Dữ liệu nền.</li></ol>
        <p class="mo" style="margin:8px 0 0">Ảnh đã chụp vẫn nằm trong thư mục ảnh trên Drive. Sau khi chốt, anh nhập tồn kho đầu kỳ ở bước kế tiếp.</p></div>
      <div class="ds">${ds.map((x) => `<label class="muc" style="gap:10px;cursor:pointer"><input type="checkbox" data-b="${esc(x.ten)}" ${x.giu ? '' : 'checked'} style="width:20px;height:20px"><span class="gian"><b>${esc(TEN[x.ten] || x.ten)}</b><small class="mo">${esc(x.ten)} · ${x.dong} dòng</small></span><span class="chip ${x.giu ? 'xanh' : 'cam'}" data-nhan="${esc(x.ten)}">${x.giu ? 'Giữ' : 'Xóa'}</span></label>`).join('')}</div>
      <div class="the" style="margin-top:12px"><label class="o"><span>Gõ chữ <b>CHỐT</b> để xác nhận</span><input id="xn" autocomplete="off" placeholder="CHỐT"></label><button class="nut chinh rong" id="chot" style="min-height:56px;background:#9b2c2c">🧪 Chốt thử nghiệm · bắt đầu dữ liệu thật</button></div>`;
    m.querySelectorAll('[data-b]').forEach((c) => { c.onchange = () => { const n = m.querySelector(`[data-nhan="${c.dataset.b}"]`); n.textContent = c.checked ? 'Xóa' : 'Giữ'; n.className = 'chip ' + (c.checked ? 'cam' : 'xanh'); }; });
    m.querySelector('#chot').onclick = (e) => chay(async () => { const xoa = [...m.querySelectorAll('[data-b]:checked')].map((c) => c.dataset.b);
      if (m.querySelector('#xn').value.trim().toUpperCase() !== 'CHỐT') throw new Error('Gõ đúng chữ CHỐT để xác nhận');
      if (!(await G.xacNhan(`Sao lưu rồi xóa số liệu ở ${xoa.length} bảng. Tiếp tục?`, 'Chốt'))) return;
      const kq = await API.goi('thuNghiem.chot', { xoa, xacNhan: 'CHỐT' }); S.dm.thuNghiem = kq.tt; document.querySelectorAll('.bang-thunghiem').forEach((x) => x.remove());
      bao(`Đã chốt · xóa ${kq.soDong} dòng · bản sao lưu đã lưu trên Drive`); location.hash = '#/thunghiem/daudky'; }, e.target);
  } };
  async function dauKy(m) {
    const vt = (await G.doc('KhoVatTu', null, 2000).catch(() => [])).filter((x) => x['Trạng thái'] !== 'Ngừng dùng');
    const t = tt() || {};
    m.innerHTML = `<div class="the" style="border-left:4px solid #2f7d32"><b>✓ Đã chốt thử nghiệm${t.chot ? ' lúc ' + esc(String(t.chot).slice(11, 16)) + ' ' + G.ngayVN(String(t.chot).slice(0, 10)) : ''}</b>${t.saoLuu ? `<div class="mo">Bản sao lưu dữ liệu thử nghiệm: <a href="${esc(t.saoLuu)}" target="_blank" rel="noopener">mở trên Drive</a></div>` : ''}</div>
      <h3 class="tieu-nhom">Nhập tồn kho đầu kỳ</h3><p class="mo">Đếm thực tế trong kho rồi điền số. Bỏ trống món nào thì bỏ qua món đó. Dụng cụ đang cấp cho từng người vẫn giữ nguyên; lần kiểm tra dụng cụ ngẫu nhiên đầu tiên sẽ xác nhận lại.</p>
      ${vt.length ? `<div class="ds">${vt.map((v) => `<div class="muc" style="gap:10px"><span class="gian"><b>${esc(v['Tên'])}</b><small class="mo">${esc(v['Nhóm'] || '')}${v['Vị trí kho'] ? ' · ' + esc(v['Vị trí kho']) : ''}</small></span><input type="number" inputmode="decimal" min="0" step="any" data-vt="${esc(v['Mã VT'])}" data-ten="${esc(v['Tên'])}" style="max-width:96px;text-align:right"><b style="min-width:36px">${esc(v['ĐVT'] || '')}</b></div>`).join('')}</div>
        <button class="nut chinh rong" id="luuDK" style="min-height:56px;margin-top:12px">Lưu tồn đầu kỳ</button>` : G.trong('Danh mục vật tư đang trống')}`;
    const b = m.querySelector('#luuDK'); if (b) b.onclick = (e) => chay(async () => { const ds = [...m.querySelectorAll('[data-vt]')].filter((i) => i.value !== '').map((i) => ({ ma: i.dataset.vt, ten: i.dataset.ten, sl: +String(i.value).replace(',', '.') }));
      if (!ds.length) throw new Error('Chưa điền số nào'); const kq = await API.goi('thuNghiem.dauKy', { ds }); bao('Đã lưu tồn đầu kỳ ' + kq.n + ' món'); location.hash = '#/kho/vattu'; }, e.target);
  }
})();

/* ============ TBP điều chỉnh bảng công: bấm ô công của một người trong một ngày → sửa Sáng/Chiều (có lý do, ghi nhật ký) ============ */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay } = G;
  const TT = 'Trạng thái (Có mặt/Vắng/Về sớm)'; const CHON = ['Có mặt', 'Về sớm', 'Vắng'];
  const LY = ['Về sớm sau khi điểm danh', 'Điểm danh nhầm', 'Quên điểm danh', 'Làm bù', 'Sửa giờ tăng ca'];
  async function suaO(ma, ngay) {
    const cn = (S.dm.congnhan || []).find((x) => x.ma === ma) || { ma, ten: ma };
    const dd = (await API.goi('docNhieu', { ds: [{ bang: 'DiemDanh', loc: { 'Ngày': ngay, 'Mã CN': ma } }] })).DiemDanh || [];
    const cu = {}; ['Sáng', 'Chiều'].forEach((b) => { const r = dd.find((x) => x['Buổi'] === b); cu[b] = r ? (r[TT] || '') : ''; });
    const tcDs = ((await API.goi('docNhieu', { ds: [{ bang: 'TangCa', loc: { 'Ngày': ngay, 'Mã CN': ma } }] })).TangCa || []);
    /* 03/12: tăng ca tách theo buổi; dòng cũ chưa có buổi tính vào Chiều */
    const tcB = { 'Sáng': tcDs.filter((r) => r['Buổi'] === 'Sáng'), 'Chiều': tcDs.filter((r) => r['Buổi'] !== 'Sáng') };
    const gioB = (b) => tcB[b].reduce((t, r) => t + (+r['Số giờ'] || 0), 0); const choB = (b) => tcB[b].some((r) => r['Trạng thái duyệt'] !== 'Đã duyệt');
    const moi = Object.assign({}, cu); let ly = '';
    G.hop(`✏️ Sửa công · ${cn.ten} · ${G.ngayVN(ngay)}`, ['Sáng', 'Chiều'].map((b) => `<div style="margin:6px 0 4px"><b>${b}</b> <span class="mo">· hiện: ${cu[b] ? esc(cu[b]) + (cu[b] === 'Có mặt' ? ' (½ công)' : ' (0 công)') : 'chưa điểm danh'}</span></div>
        <div class="chon" data-buoi="${b}">${CHON.map((t) => `<button type="button" data-t="${t}" class="${cu[b] === t ? 'dang' : ''}">${t}${t === 'Có mặt' ? ' · ½' : ' · 0'}</button>`).join('')}</div>`).join('')
      + `<div style="margin:10px 0 4px"><b>Tăng ca</b> <span class="mo">· 8 giờ = 1 công · để 0 = không tăng ca buổi đó</span></div>`
      + ['Sáng', 'Chiều'].map((b) => `<div class="hang" style="gap:6px;margin-bottom:4px"><span style="min-width:52px">${b}</span><input type="number" data-tc="${b}" value="${gioB(b) || ''}" placeholder="0" min="0" step="0.5" style="max-width:90px"><span class="mo">giờ · hiện: ${gioB(b) ? G.so(gioB(b)) + ' giờ' + (tcB[b].length > 1 ? ' (' + tcB[b].length + ' dòng)' : '') + (choB(b) ? ' · chờ duyệt' : ' · đã duyệt') : 'không có'}</span></div>`).join('')
      + `<div style="margin:10px 0 4px"><b>Lý do</b> <span class="mo">(bắt buộc, ghi vào nhật ký)</span></div><div class="chon" id="lyc">${LY.map((l) => `<button type="button" data-l="${l}">${l}</button>`).join('')}</div>
        <input type="text" id="lyk" placeholder="hoặc ghi lý do khác" style="margin-top:6px">
        <button class="nut chinh rong" id="luuCong" style="margin-top:12px">Lưu công</button>`, (o, dong) => {
      o.querySelectorAll('[data-buoi]').forEach((g) => g.querySelectorAll('[data-t]').forEach((x) => { x.onclick = () => { moi[g.dataset.buoi] = x.dataset.t; g.querySelectorAll('[data-t]').forEach((y) => y.classList.toggle('dang', y === x)); }; }));
      o.querySelectorAll('[data-l]').forEach((x) => { x.onclick = () => { ly = ly === x.dataset.l ? '' : x.dataset.l; o.querySelectorAll('[data-l]').forEach((y) => y.classList.toggle('dang', y.dataset.l === ly)); }; });
      o.querySelector('#luuCong').onclick = (e) => chay(async () => {
        const doi = ['Sáng', 'Chiều'].filter((b) => moi[b] !== cu[b]);
        const tcMoi = {}; ['Sáng', 'Chiều'].forEach((b) => { tcMoi[b] = +o.querySelector(`[data-tc="${b}"]`).value || 0; }); if (tcMoi['Sáng'] < 0 || tcMoi['Chiều'] < 0) throw new Error('Số giờ tăng ca chưa đúng');
        const doiTC = ['Sáng', 'Chiều'].filter((b) => tcMoi[b] !== gioB(b) || (tcMoi[b] > 0 && (tcB[b].length > 1 || choB(b) || tcB[b].some((r) => r['Buổi'] !== b))));
        if (!doi.length && !doiTC.length) { dong(); return; }
        const lyDo = [ly, o.querySelector('#lyk').value.trim()].filter(Boolean).join(' · '); if (!lyDo) throw new Error('Chọn hoặc ghi lý do sửa công');
        if (doi.length) {
        for (const b of doi) {
          const t = moi[b]; const rCa = dd.find((x) => x['Buổi'] === b && x['Ca']) || dd.find((x) => x['Ca']); const cong = t === 'Có mặt' ? (rCa && G.caTim ? G.congBuoi(G.caTim(rCa['Ca'], rCa['Giờ ca']), b) : 0.5) : 0; // 0.28.6 theo ca
          await API.goi('ghi', { bang: 'PhieuSuaCong', dong: { 'Mã phiếu': '', 'Ngày': ngay, 'Buổi': b, 'Mã CN': ma, 'Giá trị cũ': cu[b] || '(chưa có)', 'Giá trị mới': t, 'Lý do': lyDo, 'Người đề nghị': S.u.ten, 'Giờ': API.bayGio(), 'Người duyệt': S.u.ten, 'Kết quả': 'Đã sửa' } });
          if (cu[b]) await API.goi('sua', { bang: 'DiemDanh', khoa: { 'Ngày': ngay, 'Buổi': b, 'Mã CN': ma }, doi: { [TT]: t, 'Công': cong }, lyDo });
          else await API.goi('ghi', { bang: 'DiemDanh', dong: { 'Ngày': ngay, 'Buổi': b, 'Mã CN': ma, 'Họ tên': cn.ten, 'Đội': cn.doi || '', [TT]: t, 'Công': cong, 'Lý do': lyDo, 'Người ghi': '', 'Giờ ghi': '', 'Trạng thái duyệt': 'Đã duyệt' } });
        }
        }
        for (const b of doiTC) {
          await API.goi('ghi', { bang: 'PhieuSuaCong', dong: { 'Mã phiếu': '', 'Ngày': ngay, 'Buổi': 'Tăng ca ' + b, 'Mã CN': ma, 'Giá trị cũ': gioB(b) ? G.so(gioB(b)) + ' giờ' : '(không có)', 'Giá trị mới': tcMoi[b] ? G.so(tcMoi[b]) + ' giờ' : '(bỏ)', 'Lý do': lyDo, 'Người đề nghị': S.u.ten, 'Giờ': API.bayGio(), 'Người duyệt': S.u.ten, 'Kết quả': 'Đã sửa' } });
          const g = tcB[b][0] || tcDs[0] || {};
          if (tcMoi[b] > 0) await API.goi('ghiNhieu', { bang: 'TangCa', thay: ['Ngày', 'Mã CN', 'Buổi'], dong: [{ 'Ngày': ngay, 'Buổi': b, 'Mã CN': ma, 'Đội': g['Đội'] || cn.doi || '', 'Số giờ': String(tcMoi[b]), 'Lý do': g['Lý do'] || '', 'Ảnh': g['Ảnh'] || '', 'Người ghi': g['Người ghi'] || '',
            'Trạng thái duyệt': 'Đã duyệt', 'Người duyệt': S.u.ten, 'Giờ duyệt': API.bayGio(), 'Khóa': 'Có' }] });
          else if (tcB[b].some((r) => r['Buổi'] === b)) await API.goi('xoa', { bang: 'TangCa', khoa: { 'Ngày': ngay, 'Mã CN': ma, 'Buổi': b } });
          /* dòng cũ chưa ghi buổi (tính vào Chiều): đã thay bằng dòng mới có buổi thì bỏ dòng cũ */
          if (b === 'Chiều' && tcB[b].some((r) => !r['Buổi'])) await API.goi('xoa', { bang: 'TangCa', khoa: { 'Ngày': ngay, 'Mã CN': ma, 'Buổi': '' } });
        }
        dong(); G.bao('Đã sửa công ' + cn.ten + ' ngày ' + G.ngayVN(ngay)); G.taiLai();
      }, e.target);
    });
  }
  G.suaCongO = suaO;
  const bc0 = G.man.baocao && G.man.baocao.fn;
  if (bc0) G.man.baocao.fn = async (loai, ...a) => { await bc0(loai, ...a);
    if (loai !== 'cong' || !G.laAnhVu()) return;
    const m = document.getElementById('noiDung'); if (!m) return;
    const st = G.man.baocao.st || {}; const k = st.ky && st.ky !== S.dm.ky.ten ? (() => { const [mm, yy] = st.ky.slice(1).split('.').map(Number); return API.ky(`${yy}-${String(mm).padStart(2, '0')}-01`); })() : S.dm.ky;
    const bs = m.querySelectorAll('table.bang'); const t = bs[bs.length - 1]; if (!t) return;
    const nut = m.querySelector('#tai');
    if (nut && !m.querySelector('#suaCong')) nut.insertAdjacentHTML('afterend', ' <button class="nut nho" id="suaCong" style="margin-bottom:8px">✏️ Sửa công</button><p class="mo" style="margin:0 0 6px">Bấm vào ô công của một người để sửa (ví dụ về sớm sau khi điểm danh → 0 công).</p>');
    const sc = m.querySelector('#suaCong'); if (sc) sc.onclick = () => G.chonDS('Chọn công nhân', (S.dm.congnhan || []).filter((x) => x.tt !== 'Đã nghỉ').map((x) => ({ ten: x.ten, phu: x.ma + ' · ' + (x.doi || ''), ma: x.ma }))).then((c) => {
      if (!c) return; G.hop('Ngày cần sửa', `<input type="date" id="ng" value="${API.ngay()}" min="${k.tu}" max="${API.ngay()}"><button class="nut chinh rong" id="ok" style="margin-top:10px">Tiếp</button>`, (o, dong) => {
        o.querySelector('#ok').onclick = () => { const n = o.querySelector('#ng').value; if (!n) return; dong(); chay(() => suaO(c.ma, n)); }; }); });
    [...t.querySelectorAll('tr')].slice(1).forEach((tr) => { const td = tr.querySelectorAll('td'); const ma = td[0] && td[0].textContent.trim(); if (!ma) return;
      td.forEach((c, j) => { if (j < 3 || j === td.length - 1) return; const n = G.congNgay(k.tu, j - 3); if (n > API.ngay()) return;
        c.style.cursor = 'pointer'; c.title = 'Bấm để sửa công'; c.onclick = () => chay(() => suaO(ma, n)); }); });
  };

  /* Danh sách tăng ca theo kỳ công: theo người, theo ngày; sửa được từng ngày */
  const so = (x) => G.so(x);
  G.man.tangca = { ten: 'Tăng ca', bt: '⏰', nhom: 'Báo cáo', ph: 'homnay', cap: 3, fn: async (kyTen) => {
    const k = kyTen ? (() => { const [mm, yy] = kyTen.slice(1).split('.').map(Number); return API.ky(`${yy}-${String(mm).padStart(2, '0')}-01`); })() : S.dm.ky;
    const m = G.khung('Danh sách tăng ca', `Kỳ ${k.ten} · ${G.ngayVN(k.tu)}–${G.ngayVN(k.den)} · 8 giờ = 1 công`, '#/baocao');
    const kys = []; let n = S.dm.ky.tu; for (let i = 0; i < 6; i++) { kys.push(API.ky(n).ten); n = G.congNgay(API.ky(n).tu, -1); }
    const ds = ((await API.goi('docNhieu', { ds: [{ bang: 'TangCa', loc: { 'Ngày': { tu: k.tu, den: k.den } } }] })).TangCa || []).sort((a, b) => (a['Ngày'] < b['Ngày'] ? -1 : 1));
    const ten = (ma) => ((S.dm.congnhan || []).find((x) => x.ma === ma) || {}).ten || ma;
    const duyet = ds.filter((r) => r['Trạng thái duyệt'] === 'Đã duyệt'); const cho = ds.filter((r) => r['Trạng thái duyệt'] !== 'Đã duyệt');
    const gio = (rs) => rs.reduce((t, r) => t + (+r['Số giờ'] || 0), 0);
    const dem = {}; ds.forEach((r) => { const x = r['Ngày'] + '|' + r['Mã CN'] + '|' + (r['Buổi'] || '') + '|' + r['Đội']; dem[x] = (dem[x] || 0) + 1; }); const trung = Object.values(dem).reduce((t, v) => t + v - 1, 0);
    const nguoi = {}; duyet.forEach((r) => { const x = nguoi[r['Mã CN']] = nguoi[r['Mã CN']] || { ma: r['Mã CN'], doi: r['Đội'], ngay: {}, gio: 0 }; x.ngay[r['Ngày']] = (x.ngay[r['Ngày']] || 0) + (+r['Số giờ'] || 0); x.gio += +r['Số giờ'] || 0; });
    const nds = Object.values(nguoi).sort((a, b) => b.gio - a.gio);
    const h = ['Mã', 'Họ tên', 'Đội', 'Số ngày', 'Tổng giờ', 'Quy ra công']; const rows = nds.map((x) => [x.ma, ten(x.ma), x.doi || '', Object.keys(x.ngay).length, so(x.gio), so(Math.round(x.gio / 8 * 1000) / 1000)]);
    const theoNgay = {}; ds.forEach((r) => { const x = r['Ngày'] + '|' + r['Đội'] + '|' + (r['Buổi'] || ''); (theoNgay[x] = theoNgay[x] || []).push(r); });
    m.innerHTML = `<div class="chon">${kys.map((x) => `<button data-k="${x}" class="${x === k.ten ? 'dang' : ''}">${x}</button>`).join('')}</div>
      <div class="the"><div class="luoi2"><div><div class="so-lon">${so(gio(duyet))}</div><div class="mo">giờ đã duyệt · ${so(Math.round(gio(duyet) / 8 * 100) / 100)} công</div></div><div><div class="so-lon">${so(gio(cho))}</div><div class="mo">giờ chờ duyệt</div></div></div>
        ${trung ? `<p style="color:var(--do);margin:8px 0 0"><b>${trung} dòng bị ghi trùng</b> — bấm ✏️ Sửa ở ngày có dấu ⚠️ để gộp.</p>` : ''}</div>
      <h3 style="font-size:14px">Theo người (đã duyệt)</h3>
      ${rows.length ? `<button class="nut nho" id="tai" style="margin-bottom:8px">⬇ Tải Excel</button><div class="the cuon-ngang"><table class="bang"><tr>${h.map((x) => `<th>${esc(x)}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table></div>` : '<p class="mo">Chưa có giờ tăng ca nào được duyệt trong kỳ.</p>'}
      <h3 style="font-size:14px">Theo ngày</h3>
      ${Object.keys(theoNgay).length ? Object.keys(theoNgay).reverse().map((x) => { const rs = theoNgay[x]; const [ng, d, bu] = x.split('|'); const c = rs.some((r) => r['Trạng thái duyệt'] !== 'Đã duyệt'); const tr = rs.length - new Set(rs.map((r) => r['Mã CN'])).size;
        return `<div class="the"><div class="hang"><b class="gian">${G.ngayVN(ng)} · ${esc(d)}${bu ? ' · ' + esc(bu) : ''}${tr ? ' ⚠️' : ''}</b><span class="chip ${c ? 'cam' : 'xanh'}">${c ? 'Chờ duyệt' : 'Đã duyệt'}</span></div>
          <div class="mo">${rs.length} dòng · ${so(gio(rs))} giờ${tr ? ` · <b style="color:var(--do)">${tr} dòng trùng</b>` : ''}</div><div class="mo">${rs.map((r) => esc(ten(r['Mã CN'])) + ' ' + so(r['Số giờ']) + 'h').join(' · ')}</div>
          <div class="hang" style="gap:6px;margin-top:8px">${c ? `<a class="nut nho" href="#/diemdanh">Duyệt ở Điểm danh</a>` : ''}<button class="nut nho" data-sua="${esc(x)}">✏️ Sửa</button></div></div>`; }).join('') : '<p class="mo">Kỳ này chưa có tăng ca.</p>'}`;
    m.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { location.hash = '#/tangca/' + b.dataset.k; }; });
    const t = m.querySelector('#tai'); if (t) t.onclick = () => G.taiCSV('TangCa_' + k.ten, [h].concat(rows));
    m.querySelectorAll('[data-sua]').forEach((b) => { b.onclick = () => { const rs = theoNgay[b.dataset.sua]; if (G.suaTangCa) G.suaTangCa(rs[0]['Đội'], rs); }; });
  } };
  const bc1 = G.man.baocao && G.man.baocao.fn;
  if (bc1) G.man.baocao.fn = async (loai, ...a) => { await bc1(loai, ...a);
    if (loai || !G.laAnhVu()) return; const m = document.getElementById('noiDung'); if (!m || m.querySelector('.vao-tangca')) return;
    const c = m.querySelector('a[href="#/baocao/cong"]'); const html = '<a class="the-viec vao-tangca" href="#/tangca"><span class="gian"><b>⏰ Danh sách tăng ca</b><span class="mo"> · theo người, theo ngày, sửa giờ</span></span>›</a>';
    if (c) c.insertAdjacentHTML('afterend', html); else m.insertAdjacentHTML('beforeend', html); };
})();

/* ============ 02/12 · Kho & tài sản → ⛽ Nhiên liệu: xăng (Sand Man), dầu (Kubota kéo H.Barber) — đã đổ bao nhiêu, chạy bao nhiêu giờ, lít/giờ, tồn kho ============ */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; if (!G || !G.man || !G.man.kho) return; const { esc } = G;
  const so = (n, k) => G.so(Math.round((+n || 0) * 10) / 10, k == null ? 1 : k);
  const MAY = [{ may: 'Sand Man', nl: 'Xăng', re: /xăng/i, phu: 'máy sàng cát, động cơ Honda' }, { may: 'Kubota', nl: 'Dầu diesel', re: /dầu\s*(diesel|do)|diesel/i, phu: 'máy kéo, kéo H.Barber và chở hàng' }];
  const KH = [['thang', 'Tháng này'], ['nam', 'Từ đầu năm'], ['ngay', 'Hôm nay']];
  const st = { kh: 'thang' };
  async function manNL(o) {
    const [tu, den] = G.khoang(st.kh); const trong = (d) => { d = String(d || '').slice(0, 10); return d >= tu && d <= den; };
    const [sc, kl0, ton] = await Promise.all([G.doc('MaySangCat').catch(() => []), G.doc('KubotaLuot').catch(() => []), G.khoTon ? G.khoTon().catch(() => []) : []]);
    if (G.DH) await G.DH.nap().catch(() => {}); const kl = G.kbChuan ? G.kbChuan(kl0, sc) : kl0; // nâng cấp 11: giờ máy Kubota chuẩn hóa
    const lanDo = [];
    sc.filter((x) => /^Đổ (xăng|dầu)/.test(x['Bảo trì'] || '') && +x['Nhiên liệu (lít)'] > 0).forEach((x) => lanDo.push({ ngay: String(x['Ngày'] || x['Giờ ghi'] || '').slice(0, 10), may: x['Máy'], l: +x['Nhiên liệu (lít)'], gio: x['Giờ máy'], nguon: x['Nguồn nhiên liệu'] || '', ai: x['Người ghi'] || '', anh: String(x['Ảnh'] || '').split(' | ').filter(Boolean).length }));
    kl.filter((x) => +x['Dầu (lít)'] > 0).forEach((x) => lanDo.push({ ngay: String(x['Ngày'] || '').slice(0, 10), may: 'Kubota', l: +x['Dầu (lít)'], gio: isFinite(x._tra) ? G.DH.fmt('KB', x._tra) : x['Đồng hồ trả'] || '', nguon: 'Ghi lúc trả máy', ai: x['Người'] || '', anh: 0 }));
    lanDo.sort((a, b) => (a.ngay < b.ngay ? 1 : -1));
    const gioChay = (may) => may === 'Kubota' ? kl.filter((x) => trong(x['Ngày'])).reduce((a, x) => a + (isFinite(x._gio) ? x._gio : 0), 0)
      : sc.filter((x) => x['Máy'] === may && x['Bảo trì'] === 'Vận hành' && trong(x['Ngày'] || x['Giờ bắt đầu'])).reduce((a, x) => a + (+x['Số giờ'] || 0), 0);
    const the = [];
    for (const m of MAY) {
      const ds = lanDo.filter((x) => x.may === m.may && trong(x.ngay)); const l = ds.reduce((a, x) => a + x.l, 0); const h = gioChay(m.may);
      const th = G.tieuHao ? await G.tieuHao(m.may).catch(() => null) : null; const cuoi = lanDo.find((x) => x.may === m.may);
      const kho = ton.find((x) => m.re.test(x.v['Tên'] || ''));
      the.push(`<div class="the"><div class="hang"><h2 class="gian" style="margin:0">${m.may === 'Kubota' ? '🚜' : '🏖'} ${esc(m.may)} · ${esc(m.nl)}</h2><button class="nut nho" data-do="${esc(m.may)}">⛽ Ghi đổ</button></div>
        <div class="mo" style="margin:2px 0 8px">${esc(m.phu)}</div>
        <div class="luoi2"><div><div class="so-lon">${so(l)}</div><div class="mo">lít đã đổ · ${ds.length} lần</div></div><div><div class="so-lon">${so(h)}</div><div class="mo">giờ chạy</div></div></div>
        <p style="margin:8px 0 0">Tiêu hao: <b>${h > 0 && l > 0 && (m.may !== 'Kubota' || ds.length >= 2) ? so(l / h) + ' lít/giờ' : m.may === 'Kubota' && l > 0 ? 'chưa đủ dữ liệu (cần ít nhất 2 lần đổ)' : '—'}</b>${th ? ` <span class="mo">· lần đổ gần nhất ~${so(th.cuoi)} lít/giờ, trung bình ${so(th.tb)}</span>` : ''}${th && th.bat ? ' <b style="color:var(--do)">⚠ cao bất thường, kiểm tra rò rỉ / đổ sai</b>' : ''}</p>
        <p class="mo" style="margin:4px 0 0">Lần đổ cuối: ${cuoi ? `${G.ngayVN(cuoi.ngay)} · ${so(cuoi.l)} lít${cuoi.ai ? ' · ' + esc(cuoi.ai) : ''}` : 'chưa ghi'} · Trong kho: ${kho ? `<b>${so(kho.t)} ${esc(kho.v['ĐVT'] || 'lít')}</b>` : 'chưa có món "' + esc(m.nl) + '" trong Vật tư'}</p></div>`);
    }
    const ds = lanDo.filter((x) => trong(x.ngay)); const h = ['Ngày', 'Máy', 'Lít', 'Giờ máy', 'Lấy từ', 'Người', 'Ảnh'];
    const rows = ds.map((x) => [G.ngayVN(x.ngay), x.may, so(x.l), x.gio || '', x.nguon, x.ai, x.anh ? '📷 ' + x.anh : '']);
    o.innerHTML = `<div class="chon">${KH.map(([k, t]) => `<button data-kh="${k}" class="${st.kh === k ? 'dang' : ''}">${t}</button>`).join('')}</div>${the.join('')}
      <div class="the"><div class="hang"><h2 class="gian" style="margin:0">Các lần đổ nhiên liệu</h2>${rows.length ? '<button class="nut nho" id="taiNL">⬇ Excel</button>' : ''}</div>
      ${rows.length ? `<div class="cuon-ngang"><table class="bang"><tr>${h.map((x) => `<th>${esc(x)}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>` : '<p class="mo">Chưa có lần đổ nào trong khoảng này.</p>'}
      <p class="mo" style="margin:8px 0 0">Mua xăng, dầu về kho thì nhập ở tab <a href="#/kho/vattu">📦 Vật tư</a>. Đổ từ kho thì app tự trừ tồn kho.</p></div>`;
    o.querySelectorAll('[data-kh]').forEach((b) => { b.onclick = () => { st.kh = b.dataset.kh; G.taiLai(); }; });
    o.querySelectorAll('[data-do]').forEach((b) => { b.onclick = () => { if (G.moDoNhienLieu) G.moDoNhienLieu(b.dataset.do, () => G.taiLai()); }; });
    const t = o.querySelector('#taiNL'); if (t) t.onclick = () => G.taiCSV('NhienLieu_' + tu + '_' + den, [h].concat(rows));
  }
  const k0 = G.man.kho.fn;
  G.man.kho.fn = async (tab, ...a) => {
    if (tab !== 'nhienlieu') { await k0(tab, ...a); } else {
      await k0('may', ...a); const m = document.getElementById('noiDung'); const o = m && m.querySelector('#khoNoi'); if (!o) return;
      m.querySelectorAll('.kho-tab a').forEach((x) => x.classList.remove('dang')); o.innerHTML = '<div class="dang-tai">Đang tải…</div>'; await manNL(o);
      m.querySelectorAll('.link-bt').forEach((x) => x.remove()); }
    const m = document.getElementById('noiDung'); const tb = m && m.querySelector('.kho-tab'); if (!tb || tb.querySelector('[href="#/kho/nhienlieu"]')) return;
    const a2 = G.h(`<a href="#/kho/nhienlieu" class="${tab === 'nhienlieu' ? 'dang' : ''}">⛽ Nhiên liệu</a>`); const may = tb.querySelector('[href="#/kho/may"]'); if (may) may.insertAdjacentElement('afterend', a2); else tb.appendChild(a2);
  };
})();

/* ============ 02/12 · TBP sửa số chuyến Kubota của nhân viên (ghi nhầm loại hàng, bấm dư) — trong danh sách "Kubota hôm nay" ============ */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; if (!G || !G.man || !G.man.nb) return; const { esc, chay } = G;
  const HANG = ['Rác cắt tỉa', 'Rác bãi biển', 'Rác hữu cơ về khu ủ', 'Cây, chậu', 'Vật tư, đất, cát', 'Đồ sự kiện', 'Hỗ trợ bộ phận khác', 'Khác'];
  function suaChuyen(l, ch) {
    const dem = {}; HANG.forEach((h) => { dem[h] = ch.filter((c) => c['Loại hàng'] === h).length; }); const goc = Object.assign({}, dem);
    G.hop(`✏️ Sửa chuyến Kubota · ${String(l['Người']).split(' ').pop()} ${l['Giờ nhận'] || ''}`, `<p class="mo" style="margin-top:0">Bấm − / ＋ để chỉnh đúng số chuyến từng loại hàng.</p><div class="ds" id="dsCh"></div><button class="nut chinh rong" id="luuCh" style="margin-top:10px">Lưu</button>`, (o, dong) => {
      const ve = () => { o.querySelector('#dsCh').innerHTML = HANG.map((h, i) => `<div class="muc hang" style="gap:8px"><span class="gian">${esc(h)}${dem[h] !== goc[h] ? ` <span class="mo">(trước ${goc[h]})</span>` : ''}</span><button type="button" class="tron" data-tr="${i}">−</button><b class="so-vua" style="min-width:24px;text-align:center">${dem[h]}</b><button type="button" class="tron chinh" data-cg="${i}">＋</button></div>`).join('');
        o.querySelectorAll('[data-tr]').forEach((b) => { b.onclick = () => { const h = HANG[+b.dataset.tr]; dem[h] = Math.max(0, dem[h] - 1); ve(); }; });
        o.querySelectorAll('[data-cg]').forEach((b) => { b.onclick = () => { const h = HANG[+b.dataset.cg]; dem[h] += 1; ve(); }; }); };
      ve();
      o.querySelector('#luuCh').onclick = (e) => chay(async () => {
        const them = []; const bo = [];
        HANG.forEach((h) => { const d = dem[h] - goc[h]; if (d > 0) for (let i = 0; i < d; i++) them.push({ 'Mã': G.ma('CH'), 'Ngày': l['Ngày'], 'Giờ': API.bayGio().slice(11, 16), 'Mã lượt': l['Mã'], 'Loại hàng': h, 'Bộ phận': '', 'Người ghi': S.u.ten });
          if (d < 0) ch.filter((c) => c['Loại hàng'] === h).slice(d).forEach((c) => bo.push(c['Mã'])); });
        if (!them.length && !bo.length) { dong(); return; }
        if (them.length) await API.goi('ghiNhieu', { bang: 'KubotaChuyen', dong: them });
        for (const ma of bo) await API.goi('xoa', { bang: 'KubotaChuyen', khoa: { 'Mã': ma } });
        dong(); G.bao('Đã sửa số chuyến Kubota'); G.taiLai(); }, e.target);
    });
  }
  const nb0 = G.man.nb.fn;
  G.man.nb.fn = async (loai, ...r) => { const out = await nb0(loai, ...r);
    try { if (loai !== 'may' || !G.laAnhVu()) return out; const m = document.getElementById('noiDung'); if (!m || m.querySelector('[data-suach]')) return out;
      const h3 = [...m.querySelectorAll('h3')].find((x) => /^Kubota hôm nay/.test(x.textContent)); const ds = h3 && h3.nextElementSibling; if (!ds) return out;
      const [lu, chs] = await Promise.all([G.doc('KubotaLuot', { 'Ngày': API.ngay() }), G.doc('KubotaChuyen', { 'Ngày': API.ngay() })]);
      [...ds.querySelectorAll(':scope > .muc')].forEach((el) => { const b = (el.querySelector('b') || {}).textContent || '';
        const l = lu.find((x) => b.indexOf(String(x['Giờ nhận'] || '') + '–') === 0 && b.indexOf(String(x['Người'] || '')) > 0); if (!l) return;
        const bt = G.h('<button class="nut nho" data-suach="1">✏️ Sửa chuyến</button>'); bt.onclick = () => suaChuyen(l, chs.filter((c) => c['Mã lượt'] === l['Mã'])); el.appendChild(bt); });
    } catch (e) { console.warn(e); }
    return out; };
})();

/* ============ 02/12 · Phiếu trồng dặm / cải tạo: Trưởng bộ phận chỉ tạo yêu cầu (vị trí, ảnh, mô tả, dự án nếu có);
   người làm khi báo xong mới ghi hình thức, nguồn cây, loại cây, số lượng (lưu tạm ở TraoDoi); lúc duyệt app chép vào phiếu rồi máy chủ ghi Sổ trồng cây ============ */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; if (!G) return; const { esc, chay } = G;
  const LOAI = 'Chi tiết trồng (người làm ghi)';
  const ctCua = (p) => { try { return JSON.parse(p['Chi tiết trồng'] || '{}'); } catch (e) { return {}; } };
  const choGhi = (p) => { const c = ctCua(p); return !!c.cho && !(c.cay || []).length; };
  const layGhi = async (ma) => { const ds = await G.doc('TraoDoi', { 'Mã': ma }).catch(() => []); const r = ds.filter((x) => x['Loại'] === LOAI).pop(); try { return r ? JSON.parse(r['Nội dung']) : null; } catch (e) { return null; } };
  const tomTat = (c) => `<b>${esc(c.ht || '')}</b>${c.nc ? ' · ' + esc(c.nc) : ''}<div class="mo">${(c.cay || []).map((x) => `${esc(x.ten)} ${esc(x.sl)} ${esc(x.dvt)}`).join(' · ')}${c.bao ? ` · ${esc(c.bao)} bao cải tạo đất` : ''}${c.truoc ? ` · trước đó: ${esc(c.truoc)}` : ''}</div>`;
  const choXong = async () => { for (let i = 0; i < 60 && API.soHang() > 0; i++) await new Promise((r) => setTimeout(r, 1000)); if (API.soHang() > 0) throw new Error('Chưa gửi xong dữ liệu lên máy chủ, thử lại sau ít phút'); };

  /* 1) Trưởng bộ phận tạo yêu cầu */
  G.taoPhieuTrong = async (opt) => {
    const dsDA = (await G.doc('DuAn').catch(() => [])).filter((a) => !/Hoàn thành|Đã đóng|Hủy/i.test(a['Trạng thái'] || ''));
    G.hop('Yêu cầu trồng dặm, trồng cải tạo', `<p class="mo" style="margin-top:0">Anh chỉ cần vị trí, ảnh hiện trạng và mô tả. Hình thức, nguồn cây, loại cây, số lượng do người làm ghi khi báo xong.</p><div id="f"></div><button class="nut chinh rong" id="l">Tạo yêu cầu</button>`, (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'vt', nhan: 'Vị trí (cụm → vị trí)', loai: 'vitri', bb: true }, { k: 'yc', nhan: 'Cần làm', loai: 'chips', ds: ['Trồng dặm', 'Trồng cải tạo'] },
        { k: 'anh', nhan: 'Ảnh hiện trạng (bắt buộc)', loai: 'anh', bb: true, toiDa: 4 }, { k: 'mt', nhan: 'Mô tả yêu cầu', loai: 'mota', goiY: 'vd: trồng dặm hàng viền bị chết, cải tạo bồn trước villa' }]
        .concat(dsDA.length ? [{ k: 'da', nhan: 'Thuộc dự án (nếu có)', loai: 'chips', ds: dsDA.map((a) => a['Tên dự án'] || a['Tên'] || a['Mã DA']) }] : [])
        .concat([{ k: 'giao', nhan: 'Giao cho', loai: 'chips', ds: G.GIAO_CHO(), bb: true }, { k: 'muc', nhan: 'Mức độ', loai: 'chips', ds: G.MUC, gt: 'Trung bình', bb: true }]));
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); if (!(v.anh || []).length) throw new Error('Cần ít nhất 1 ảnh hiện trạng');
        const a = v.da ? dsDA.find((x) => (x['Tên dự án'] || x['Tên'] || x['Mã DA']) === v.da) : null; const da = a ? a['Mã DA'] : '';
        const r = await API.goi('phieu.tao', { loaiPhieu: 'Trồng cây', loai: (v.yc || 'Trồng dặm / cải tạo') + ' · chờ người làm ghi cây', nhom: 'Trồng cây', muc: v.muc, vt: v.vt.ma || '', vtKhac: v.vt.ma ? '' : v.vt.ten, giao: v.giao,
          nguon: 'Nhân viên tự phát hiện', moTa: v.mt || '', anh: v.anh, maDA: da, trong: { cho: 1, ht: v.yc || '', nc: '', kv: v.vt.kv || '', da, bao: '', truoc: '', cay: [] } });
        dong(); G.bao('Đã tạo yêu cầu ' + (r && r.ma ? r.ma : '') + '. Người làm ghi loại cây, số lượng khi báo xong.'); if (opt && opt.sau) opt.sau(r); }, e.target);
    }, true);
  };

  /* 2) phần "chi tiết trồng" trong phiếu: yêu cầu mới thì hiện chỗ chờ + nội dung người làm đã ghi */
  const mt0 = G.moTaTrong;
  G.moTaTrong = (p) => { if (!choGhi(p)) return mt0 ? mt0(p) : '';
    const c = ctCua(p); const id = 'tg' + String(p['Mã phiếu']).replace(/\W/g, '');
    setTimeout(async () => { const el = document.getElementById(id); if (!el) return; const g = await layGhi(p['Mã phiếu']); if (g) el.innerHTML = '✍️ Người làm đã ghi: ' + tomTat(g); }, 0);
    return `<div class="the" style="padding:10px;background:var(--xanh-nhat)" data-trongcho="${esc(p['Mã phiếu'])}">${c.ht ? '<b>Cần ' + esc(c.ht.toLowerCase()) + '</b> · ' : ''}<span class="mo">Hình thức, nguồn cây, loại cây, số lượng: người làm ghi khi báo xong</span><div id="${id}" style="margin-top:4px"></div></div>`; };

  /* form người làm ghi cây */
  function formGhi(p, xong) {
    const c = ctCua(p); const cay = [];
    G.hop('Ghi cây đã trồng · ' + p['Mã phiếu'], `<div id="f"></div><h3 class="tieu-nhom">Cây trồng</h3><div id="dc"></div><button class="nut rong" id="them">＋ Thêm loại cây</button><div id="f2" style="margin-top:12px"></div><button class="nut chinh rong" id="ok" style="margin-top:10px">Tiếp tục báo xong</button>`, (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'ht', nhan: 'Hình thức', loai: 'chips', ds: ['Trồng dặm', 'Trồng cải tạo'], gt: c.ht || '', bb: true }, { k: 'nc', nhan: 'Nguồn cây', loai: 'chips', ds: S.dm.nguonCay || ['Tự ươm', 'Mua mới', 'Bứng chuyển', 'Cắt cắm', 'Tách bụi', 'Gieo hạt', 'Khác'], bb: true }]);
      const lay2 = G.form(o.querySelector('#f2'), [{ k: 'bao', nhan: 'Chất cải tạo đất hữu cơ (bao, 1 bao = 25 kg)', loai: 'so' }, { k: 'truoc', nhan: 'Cây trước khi cải tạo', loai: 'chu' }]);
      const ve = () => { o.querySelector('#dc').innerHTML = cay.map((x, i) => `<div class="the" style="padding:10px;margin-bottom:6px"><div class="hang"><b class="gian">${esc(x.c.ten)}</b><button class="nut nho" data-x="${i}">✕</button></div><div class="dong-sp" style="grid-template-columns:1fr 1fr"><input type="number" placeholder="Số lượng" data-sl="${i}" value="${esc(x.sl)}"><select data-dvt="${i}">${['Cây', 'Bụi', 'm²', 'Chậu'].map((d) => `<option ${d === x.dvt ? 'selected' : ''}>${d}</option>`).join('')}</select></div></div>`).join('') || '<p class="mo">Chưa thêm cây nào</p>';
        o.querySelectorAll('[data-sl]').forEach((i) => { i.oninput = () => { cay[+i.dataset.sl].sl = i.value; }; }); o.querySelectorAll('[data-dvt]').forEach((s) => { s.onchange = () => { cay[+s.dataset.dvt].dvt = s.value; }; });
        o.querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => { cay.splice(+b.dataset.x, 1); ve(); }; }); };
      ve();
      o.querySelector('#them').onclick = async () => { const x = await G.chonCay(true); if (x) { cay.push({ c: x, sl: '', dvt: /bóng mát/i.test(x.nhom || '') ? 'Cây' : /cỏ/i.test(x.nhom || '') ? 'm²' : 'Bụi' }); ve(); } };
      o.querySelector('#ok').onclick = (e) => chay(async () => { const v = Object.assign(lay(), lay2()); if (!cay.length) throw new Error('Thêm ít nhất 1 loại cây'); if (cay.some((x) => !(+x.sl > 0))) throw new Error('Nhập số lượng từng loại cây');
        const nd = { ht: v.ht, nc: v.nc, bao: v.bao || '', truoc: v.truoc || '', cay: cay.map((x) => ({ ma: x.c.ma || '', ten: x.c.ten, sl: x.sl, dvt: x.dvt })) };
        await API.goi('ghi', { bang: 'TraoDoi', dong: { 'Mã': p['Mã phiếu'], 'Loại': LOAI, 'Người': S.u.ten, 'Vai': 'Người làm', 'Nội dung': JSON.stringify(nd), 'Ảnh': [], 'Thời điểm': '' } });
        dong(); xong(); }, e.target);
    }, true);
  }

  /* 3) móc vào nút Báo xong (người làm) và Duyệt (Trưởng bộ phận) của phiếu trồng chờ ghi cây */
  const moc = () => document.querySelectorAll('[data-trongcho]').forEach((el) => { const lop = el.closest('.lop-phu'); if (!lop || lop._mocTrong) return; lop._mocTrong = 1;
    const ma = el.dataset.trongcho; const tim = async () => (await G.doc('Phieu', { 'Mã phiếu': ma })).find((x) => x['Mã phiếu'] === ma);
    const bx = lop.querySelector('#xong'); if (bx && bx.onclick) { const goc = bx.onclick; const hd = bx.closest('#hanhDong');
      if (hd && !hd.querySelector('.ghi-cay-nhac')) bx.insertAdjacentHTML('beforebegin', '<p class="mo ghi-cay-nhac" style="margin:6px 0">Bấm Báo xong, app hỏi tiếp hình thức, nguồn cây, loại cây, số lượng.</p>');
      bx.onclick = async (e) => { const g = await layGhi(ma); if (g) return goc(e); const p = await tim(); if (!p) return goc(e); formGhi(p, () => goc(e)); }; }
    const bd = lop.querySelector('[data-x=duyet]'); if (bd && bd.onclick) { const goc = bd.onclick;
      bd.onclick = (e) => chay(async () => { const p = await tim(); if (!p || !choGhi(p)) return goc(e); const g = await layGhi(ma); if (!g) throw new Error('Người làm chưa ghi loại cây, số lượng — bấm Trả lại để họ ghi');
        const c = Object.assign(ctCua(p), g); delete c.cho;
        await API.goi('sua', { bang: 'Phieu', khoa: { 'Mã phiếu': ma }, doi: { 'Chi tiết trồng': JSON.stringify(c), 'Loại lỗi': c.ht + ': ' + c.cay.map((x) => `${x.ten} ${x.sl} ${x.dvt}`).join(', ') } });
        await choXong(); goc(e); }, bd); } });
  new MutationObserver(() => { clearTimeout(G._mocT); G._mocT = setTimeout(moc, 80); }).observe(document.body, { childList: true, subtree: true });
})();

/* ============ 02/12 · Gửi Zalo kèm ảnh: phiếu có ảnh thì chia sẻ cả ảnh (ảnh trước / trong / sau) cùng nội dung ============ */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !G.guiZalo) return;
  const goc = G.guiZalo;
  const urlAnh = (v) => { v = String(v || '').trim(); if (!v) return ''; if (/^data:|^blob:|^https?:/.test(v)) return v; if (/^(img|icons)\//.test(v)) return v; return 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(v) + '=w1600'; };
  const layFile = async (ds) => { const out = []; for (const [i, v] of ds.slice(0, 6).entries()) { try { const r = await Promise.race([fetch(urlAnh(v)), new Promise((_, x) => setTimeout(() => x(new Error('chậm')), 8000))]); if (!r.ok) continue; const b = await r.blob(); if (!/^image\//.test(b.type)) continue;
    out.push(new File([b], `GreenLog_${i + 1}.${(b.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg')}`, { type: b.type })); } catch (e) { /* bỏ ảnh lỗi */ } } return out; };
  const anhPhieu = async (ma) => { try { const p = (await G.doc('Phieu', { 'Mã phiếu': ma })).find((x) => x['Mã phiếu'] === ma); if (!p) return [];
    return ['Ảnh trước', 'Ảnh trong', 'Ảnh sau'].flatMap((k) => String(p[k] || '').split(' | ').map((x) => x.trim()).filter(Boolean)); } catch (e) { return []; } };
  G.guiZalo = async function (text, duong, anh) {
    try { const n = API.soChoGui ? API.soChoGui() : 0; if (n && !(await G.xacNhan(`Còn ${n} mục trên máy CHƯA lên máy chủ (mất sóng hoặc hết phiên đăng nhập). Trưởng bộ phận sẽ chưa thấy trên app. Vẫn gửi Zalo?`))) return; } catch (e) { /* bỏ qua */ }
    let ds = Array.isArray(anh) ? anh : String(anh || '').split(' | ').filter(Boolean);
    if (!ds.length && /^phieu\//.test(duong || '')) ds = await anhPhieu(String(duong).slice(6));
    if (!ds.length || !navigator.share || !navigator.canShare) return goc(text, duong);
    const noiDung = text + '\n👉 Mở: ' + G.linkApp(duong);
    G.bao('Đang chuẩn bị ảnh để gửi…');
    const files = await layFile(ds);
    if (!files.length || !navigator.canShare({ files })) return goc(text, duong);
    try { await navigator.clipboard.writeText(noiDung); } catch (e) { /* bỏ qua */ }
    const chiaSe = async () => { try { await navigator.share({ files, text: noiDung, title: 'GreenLog' }); return true; } catch (e) { if (e.name === 'AbortError') return true; if (e.name === 'NotAllowedError') return false; return goc(text, duong).then(() => true); } };
    if (await chiaSe()) return;
    /* trình duyệt đòi bấm lại (mất lượt chạm khi tải ảnh) → một nút để gửi */
    G.hop('📤 Gửi Zalo kèm ảnh', `<p class="mo" style="margin-top:0">Đã sẵn sàng ${files.length} ảnh. Nội dung cũng đã được chép sẵn — nếu Zalo chỉ nhận ảnh, giữ ô tin nhắn → Dán.</p><button class="nut chinh rong" id="guiAnh">📤 Gửi Zalo (${files.length} ảnh)</button>`, (o, dong) => {
      o.querySelector('#guiAnh').onclick = async () => { await chiaSe(); dong(); }; });
  };
})();

/* ============ 02/12 · Chuông: thông báo đã xem thì ẩn (còn trong mục "Đã xem"), số đỏ chỉ đếm cái chưa xem; người nghỉ không báo "chưa kết thúc ca" ============ */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !G.dsChuong) return; const { esc } = G;
  const KEY = 'chuongXem';
  const xem = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const luu = (m) => { try { const ks = Object.keys(m); if (ks.length > 400) ks.slice(0, ks.length - 400).forEach((k) => delete m[k]); localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { /* đầy bộ nhớ */ } };
  const ds0 = G.dsChuong;
  G.dsChuong = async () => { let out = await ds0();
    try { const nghi = G.nghiNB ? await G.nghiNB(API.ngay()).catch(() => []) : []; if (nghi.length) out = out.filter((x) => !(/chưa kết thúc ca/.test(x.ten) && nghi.some((t) => x.ten.indexOf(t) >= 0))); } catch (e) { /* bỏ qua */ }
    /* dấu của từng thông báo: đổi nội dung (vd nhân viên nhắn thêm) thì hiện lại */
    let td = []; if (out.some((x) => /^batthuong\//.test(x.link || ''))) td = await G.doc('TraoDoi').catch(() => []);
    out.forEach((x) => { let dau = x.ten + '|' + (x.phu || '') + '|' + (x.link || '');
      if (/^batthuong\//.test(x.link || '')) { const ma = decodeURIComponent(x.link.slice(10)); const c = td.filter((t) => t['Mã'] === ma).pop(); dau += '|' + (c ? (c['Thời điểm'] || c['Giờ ghi'] || '') : ''); }
      if (/chưa kết thúc ca|đã kết thúc ca|Sắp hết ca/.test(x.ten)) dau += '|' + API.ngay();
      x.dau = dau; });
    return out; };
  G.demChuong = () => { G.dsChuong().then((ds) => { const m = xem(); const n = ds.filter((x) => !m[x.dau]).length; const s = document.getElementById('soChuong'); if (s) { s.textContent = n; s.classList.toggle('an', !n); } }).catch(() => {}); };
  G.moChuong = async () => {
    const ds = await G.dsChuong(); const m = xem(); const moi = ds.filter((x) => !m[x.dau]); const cu = ds.filter((x) => m[x.dau]);
    const dong1 = (x, i, mo) => `<a class="muc" href="#/${x.link}" data-dau="${esc(x.dau)}" style="color:inherit;text-decoration:none${mo ? ';opacity:.55' : ''}"><div class="gian"><b>${esc(x.ten)}</b><div class="mo">${esc(x.phu || '')}</div></div>›</a>`;
    G.hop('Thông báo', (moi.length ? `<div class="ds">${moi.map((x, i) => dong1(x, i)).join('')}</div>` : G.trong('Không có thông báo mới.'))
      + (moi.length ? '<button class="nut nho rong" id="xemHet" style="margin-top:8px">✓ Đánh dấu đã xem hết</button>' : '')
      + (cu.length ? `<details style="margin-top:10px"><summary class="mo">Đã xem (${cu.length}) — vẫn cần xử lý</summary><div class="ds">${cu.map((x, i) => dong1(x, i, 1)).join('')}</div></details>` : ''),
    (o, dong) => {
      o.querySelectorAll('a[data-dau]').forEach((a) => { a.addEventListener('click', () => { const mm = xem(); mm[a.dataset.dau] = Date.now(); luu(mm); dong(); G.demChuong(); }); });
      const xh = o.querySelector('#xemHet'); if (xh) xh.onclick = () => { const mm = xem(); moi.forEach((x) => { mm[x.dau] = Date.now(); }); luu(mm); dong(); G.demChuong(); };
    });
  };
  setTimeout(() => G.demChuong(), 1500);
})();

/* ============ 02/12 · "Hỗ trợ vệ sinh bãi biển" (CD01) và việc tổ trưởng tự thêm: bấm ✓ Xong thì chụp ảnh sau khi làm + số người + ghi chú; Trưởng bộ phận bấm dòng xem được ============ */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G) return; const { chay } = G;
  const canAnh = (g) => /^HN:CD01:/.test(String(g['Mã nguồn'] || '')) || g['Nguồn'] === 'Tổ trưởng thêm';
  document.addEventListener('click', async (e) => {
    const b = e.target.closest && e.target.closest('[data-tt]'); if (!b || !/Xong/.test(b.textContent || '')) return;
    if (b._choPhep) { b._choPhep = 0; return; }
    e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();
    const ma = b.dataset.tt; let g = null; try { g = (await G.doc('GiaoViecNgay', { 'Ngày': API.ngay() })).find((x) => x['Mã'] === ma); } catch (er) { /* */ }
    if (!g || !canAnh(g)) { b._choPhep = 1; b.click(); return; }
    G.hop('✓ Xong · ' + g['Nội dung'], `<div id="f"></div><button class="nut chinh rong" id="l">Lưu, báo xong</button>`, (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'anh', nhan: 'Ảnh sau khi làm (bắt buộc)', loai: 'anh', bb: true, toiDa: 3 }, { k: 'sn', nhan: 'Số người đã làm', loai: 'so', gt: String((String(g['Người'] || '').split(', ').filter(Boolean)).length || g['Số người'] || '') }, { k: 'gc', nhan: 'Ghi chú', loai: 'mota' }]);
      o.querySelector('#l').onclick = (ev) => chay(async () => { const v = lay(); if (!(v.anh || []).length) throw new Error('Cần ít nhất 1 ảnh sau khi làm');
        await API.goi('sua', { bang: 'GiaoViecNgay', khoa: { 'Mã': ma }, doi: { 'Trạng thái': 'Xong', 'Giờ cập nhật': API.bayGio(), 'Ảnh': v.anh.join(' | '), 'Số người thực': v.sn || '', 'Ghi chú': v.gc || '' } });
        dong(); G.bao('Đã báo xong kèm ảnh'); G.taiLai(); }, ev.target);
    }, true);
  }, true);
})();

/* ============ 03/12 · Cây nội thất: bấm vào tên điểm → xem các lần ghi (việc, số chậu, người, giờ) kèm ảnh nhân viên chụp ============ */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !G.man || !G.man.nb) return; const { esc } = G;
  async function xemDiem(ma, ten) {
    const ds = ((await API.goi('docNhieu', { ds: [{ bang: 'CayNoiThat', loc: { 'Mã điểm': ma, 'Ngày': { tu: G.congNgay(API.ngay(), -30) } } }] })).CayNoiThat || [])
      .sort((a, b) => (String(b['Ngày']) + (b['Giờ ghi'] || '') > String(a['Ngày']) + (a['Giờ ghi'] || '') ? 1 : -1));
    const coAnh = ds.filter((r) => r['Ảnh']).length;
    G.hop('🪴 ' + ten, `<p class="mo" style="margin-top:0">30 ngày gần nhất · ${ds.length} lần ghi · ${coAnh} lần có ảnh</p>` + (ds.length ? ds.map((r) => `<div class="the" style="padding:10px;margin-bottom:8px">
        <div class="hang"><b class="gian">${esc(r['Việc'] || 'Tưới nước')}${r['Tên phân'] ? ' · ' + esc(r['Tên phân']) : ''}</b>${r['Bất thường'] === 'Có' ? '<span class="chip cam">🥀 Bất thường</span>' : ''}</div>
        <div class="mo">${G.ngayVN(r['Ngày'])}${r['Giờ ghi'] ? ' · ' + esc(String(r['Giờ ghi']).slice(11, 16)) : ''} · ${esc(r['Số chậu tưới'] || 0)} chậu · ${esc(r['Người ghi'] || '')}</div>
        ${r['Ghi chú'] ? `<div style="margin-top:4px">${esc(r['Ghi chú'])}</div>` : ''}
        ${r['Ảnh'] ? `<div style="margin-top:6px">${G.xemAnh(r['Ảnh'])}</div>` : '<div class="mo" style="margin-top:4px">Không có ảnh</div>'}</div>`).join('') : G.trong('Chưa có lần ghi nào trong 30 ngày.')), null, true);
  }
  const nb0 = G.man.nb.fn;
  G.man.nb.fn = async (loai, ...r) => { const out = await nb0(loai, ...r);
    try { if (loai !== 'noithat') return out; const m = document.getElementById('noiDung'); if (!m) return out;
      m.querySelectorAll('.muc').forEach((el) => { const b = el.querySelector('[data-p]'); const ten = el.querySelector('.gian b'); if (!b || !ten || el._xemAnh) return; el._xemAnh = 1;
        const g = el.querySelector('.gian'); g.style.cursor = 'pointer'; g.insertAdjacentHTML('beforeend', '<div class="mo" style="color:var(--xanh)">📷 Bấm xem ảnh, lịch sử ›</div>');
        g.onclick = () => G.chay(() => xemDiem(b.dataset.p, ten.textContent)); }); } catch (e) { console.warn(e); }
    return out; };
})();

/* ============ 03/12 · "⚠ Cỏ cao chỗ này": Trưởng bộ phận báo khi đi kiểm tra → hôm sau "Nhổ cỏ dại" lên đầu gợi ý của tổ trưởng
   kèm các chỗ ưu tiên; tổ trưởng ghi nhổ cỏ ở chỗ đó thì tự hết (lưu ở NhacNho, Loại = Cỏ cao) ============ */
(function () {
  const G = window.GL; const API = window.GL_API; const S = G && G.S; if (!G || !G.man || !G.man.cum) return; const { esc, chay } = G;
  const DOI = 'Đội khu vực';
  const moCoCao = async () => (await G.doc('NhacNho', { 'Loại': 'Cỏ cao' }).catch(() => [])).filter((x) => !/Đã xong|Bỏ/.test(x['Trạng thái'] || ''));
  const vtCua = (ma) => (S.dm.vitri || []).find((v) => v.ma === ma) || {};
  /* tự hết: có ghi Nhổ cỏ dại ở đúng vị trí đó (hoặc cả cụm) từ ngày báo trở đi */
  async function donCoCao() {
    const ds = await moCoCao(); if (!ds.length) return ds;
    const tu = ds.map((x) => String(x['Ngày'] || x['Giờ ghi'] || '').slice(0, 10)).sort()[0] || API.ngay();
    const ghi = await G.doc('ViecHangNgay', { 'Mã việc': 'DV11', 'Ngày': { tu } }).catch(() => []); const con = [];
    for (const x of ds) { const ng = String(x['Ngày'] || x['Giờ ghi'] || '').slice(0, 10); const v = vtCua(x['Mã vị trí']);
      const tg = (g) => (String(g['Giờ ghi'] || '').length >= 16 ? String(g['Giờ ghi']) : g['Ngày'] + ' ' + (String(g['Giờ'] || '').slice(-8) || '23:59')); const moc = String(x['Giờ ghi'] || ng + ' 00:00');
      const r = ghi.find((g) => g['Ngày'] >= ng && tg(g) >= moc && g['Cụm'] === v.cum && (!g['Mã vị trí'] || String(g['Mã vị trí']).split(/[|,]/).map((t) => t.trim()).includes(x['Mã vị trí'])));
      if (r) await API.goi('sua', { bang: 'NhacNho', khoa: { 'Mã': x['Mã'] }, doi: { 'Trạng thái': 'Đã xong', 'Xử lý': 'Đã nhổ cỏ ' + G.ngayVN(r['Ngày']) + (r['Người ghi'] ? ' · ' + r['Người ghi'] : '') } }).catch(() => {});
      else con.push(x); }
    return con;
  }
  G.donCoCao = donCoCao;
  function baoCoCao(xong) {
    G.hop('⚠ Cỏ cao chỗ này', '<p class="mo" style="margin-top:0">Ngày mai việc "Nhổ cỏ dại" của Đội khu vực sẽ lên đầu, ghi rõ chỗ này. Tổ trưởng ghi nhổ cỏ ở đây thì tự hết.</p><div id="f"></div><button class="nut chinh rong" id="l">Báo</button>', (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'vt', nhan: 'Vị trí', loai: 'vitri', bb: true }, { k: 'anh', nhan: 'Ảnh (không bắt buộc)', loai: 'anh', tuyChon: true, toiDa: 2 }, { k: 'gc', nhan: 'Ghi chú', loai: 'chu', goiY: 'vd: cỏ trổ bông, cao quá đầu gối' }]);
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); if (!v.vt || !v.vt.ma) throw new Error('Chọn vị trí cụ thể');
        await API.goi('ghi', { bang: 'NhacNho', dong: { 'Mã': G.ma('NN'), 'Ngày': '', 'Loại': 'Cỏ cao', 'Nguồn': 'Trưởng bộ phận kiểm tra', 'Nội dung': '🌿 Cỏ cao: ' + v.vt.ten + (v.gc ? ' · ' + v.gc : ''), 'Mã vị trí': v.vt.ma, 'Ảnh': v.anh || [], 'Giao đội': DOI, 'Hạn': G.congNgay(API.ngay(), 1), 'Trạng thái': 'Mới', 'Người ghi': '' } });
        dong(); G.bao('Đã báo cỏ cao: ' + v.vt.ten); if (xong) xong(); }, e.target);
    }, true);
  }
  G.baoCoCao = baoCoCao;
  /* nút trên màn Nhổ cỏ dại (chỉ Trưởng bộ phận) + danh sách chỗ đang báo */
  const c0 = G.man.cum.fn;
  G.man.cum.fn = async (maViec, ...r) => { const out = await c0(maViec, ...r);
    try { if (maViec !== 'DV11') return out; const m = document.getElementById('noiDung'); if (!m || m.querySelector('.co-cao')) return out;
      const con = await donCoCao(); const anh = G.laAnhVu();
      if (!anh && !con.length) return out;
      m.insertAdjacentHTML('afterbegin', `<div class="the co-cao" style="border-left:4px solid var(--cam)"><div class="hang"><b class="gian">⚠ Chỗ cỏ cao cần ưu tiên (${con.length})</b>${anh ? '<button class="nut nho" id="baoCo">⚠ Cỏ cao chỗ này</button>' : ''}</div>
        ${con.length ? con.map((x) => `<div class="mo" style="margin-top:4px">• ${esc(vtCua(x['Mã vị trí']).ten || x['Nội dung'])} <span class="chip">${esc(vtCua(x['Mã vị trí']).cum || '')}</span> · báo ${G.ngayVN(String(x['Ngày'] || x['Giờ ghi']).slice(0, 10)).slice(0, 5)}</div>`).join('') : '<div class="mo">Chưa có chỗ nào đang báo.</div>'}</div>`);
      const b = m.querySelector('#baoCo'); if (b) b.onclick = () => baoCoCao(() => G.taiLai()); } catch (e) { console.warn(e); }
    return out; };
  /* gợi ý đầu ngày của Đội khu vực: Nhổ cỏ dại lên đầu, ghi các chỗ ưu tiên */
  const gy = G.goiYNgay;
  if (gy) G.goiYNgay = async (doi, ngay) => { const out = await gy(doi, ngay);
    try { if (doi !== DOI) return out; const con = await donCoCao(); if (!con.length) return out;
      const i = out.findIndex((x) => /^HN:DV11/.test(x.ma || '')); if (i < 0) return out; const x = out.splice(i, 1)[0];
      x.vt = '⚠ Ưu tiên: ' + con.map((c) => vtCua(c['Mã vị trí']).ten || '').filter(Boolean).join(', '); x.nguon = '⚠ Trưởng bộ phận báo cỏ cao'; out.unshift(x); } catch (e) { console.warn(e); }
    return out; };
})();
