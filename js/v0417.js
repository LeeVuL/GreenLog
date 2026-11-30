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
  const MAU_THU = () => [{ ten: 'Tiệc cưới Minh – Lan', loai: 'Tiệc cưới', batDau: G.congNgay(hn(), 5) + ' 17:30', ketThuc: G.congNgay(hn(), 5) + ' 22:00', diaDiem: 'Ballroom', soKhach: 250, yeuCau: 'Cắt cỏ, dọn lá lối vào Ballroom, thêm chậu cây xanh hai bên cổng', nguonTin: 'Sales', tinCay: { ten: 0.95, batDau: 0.9, diaDiem: 0.9, soKhach: 0.6 } }];
  const timVT = (t) => { const b = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); const x = (S.dm.vitri || []).find((v) => t && (b(v.ten) === b(t) || b(t).includes(b(v.ten)) && v.ten.length > 3)); return x || null; };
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
      for (const f of fs) { if (/\.docx$/i.test(f.name)) chu += `\nFile ${f.name}:\n` + await chuDocx(f); else if (/\.xlsx$/i.test(f.name)) chu += `\nFile ${f.name}:\n` + await chuXlsx(f); else tep.push({ ten: f.name, mime: f.type || (/\.pdf$/i.test(f.name) ? 'application/pdf' : 'image/jpeg'), data: await docFile(f) }); }
      bao('Đang đọc ' + fs.length + ' file…');
      let ds; if (API.thu()) { ds = MAU_THU(); bao('Chế độ chạy thử không gọi Gemini: hiện kết quả mẫu để anh xem cách làm'); } else ds = (await API.goi('ai.suKien', { tep, chu })).suKien || [];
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
