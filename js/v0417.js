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
          if (o.querySelector('#phieu').checked) await API.goi('phieu.tao', { loai: 'Chuẩn bị sự kiện: ' + f.ten, nhom: 'Sự kiện', muc: 'Cao', vt: f.vt.ma || '', vtKhac: f.vt.ma ? '' : f.vt.ten, giao: f.doi, nguon: 'Sự kiện', moTa: [f.yc, `Sự kiện ${G.gioVN(bd_)}`, f.sk ? f.sk + ' khách' : ''].filter(Boolean).join(' · '), anh: [], han: G.congNgay(bd_.slice(0, 10), -1) }).catch((er) => bao('Đã lưu sự kiện, chưa tạo được phiếu: ' + er.message, true));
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
      <p class="mo" style="margin-top:0">📧 Sales, F&B, Marketing chuyển tiếp email đặt tiệc tới ${dc ? `<b>${esc(dc)}</b>` : 'địa chỉ +sukien (Trưởng bộ phận chạy caiEmailSuKien một lần)'}: mỗi giờ app đọc email, file đính kèm và đưa vào danh sách chờ duyệt ở đây.</p>`;
    const moi = m.querySelector('#moi'); (moi || m.firstChild) ? m.insertBefore(box, moi ? moi.nextSibling : m.firstChild) : m.appendChild(box);
    box.querySelector('#tuFile').onclick = G.suKienTuFile;
    box.querySelectorAll('[data-c]').forEach((r) => { r.onclick = () => { const c = cho[+r.dataset.c]; let ds = []; try { ds = JSON.parse(c['Sự kiện (JSON)']); } catch (e) { ds = []; } if (!ds.length) return bao('Email này không có sự kiện nào', true); xemTruoc(ds, 'email "' + c['Tiêu đề'] + '"', String(c['File'] || ''), c['Mã']); }; }); };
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
        out[k] = out[k].concat(tc.map((t) => ({ 'Ngày': t['Ngày'], 'Mã CN': t['Mã CN'], 'Đội': t['Đội'], 'Buổi': 'Tăng ca', 'Trạng thái (Có mặt/Vắng/Về sớm)': 'Có mặt', 'Trạng thái': 'Có mặt', 'Công': Math.round(+t['Số giờ'] / GIO_CONG * 1000) / 1000, 'Ghi chú': 'Tăng ca ' + t['Số giờ'] + ' giờ' + (t['Lý do'] ? ' · ' + t['Lý do'] : ''), 'Tăng ca': true }))); } } catch (e) { /* bỏ qua */ }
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
