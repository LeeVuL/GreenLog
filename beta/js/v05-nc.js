/* GreenLog 0.6 · nâng cấp sau vận hành thử (07/12/2026)
   NC09: bảng công + tăng ca xuất Excel 5 sheet, có kiểm tra sai lệch trước khi xuất.
   Nguyên tắc: chỉ đọc, không sửa dữ liệu gốc; họ tên lấy theo Mã CN từ danh mục công nhân (không đoán). */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API) return;
  const S = G.S; const GIO_CONG = 8; // quy định hiện hành: 8 giờ tăng ca = 1 công (giữ nguyên)
  const so = (x) => { const n = Number(String(x == null ? '' : x).replace(',', '.')); return isFinite(n) ? n : 0; };
  const lam3 = (x) => Math.round(x * 1000) / 1000;
  const dsNgay = (tu, den) => { const o = []; for (let n = tu; n <= den; n = G.congNgay(n, 1)) o.push(n); return o; };
  const TT_DD = 'Trạng thái (Có mặt/Vắng/Về sớm)';
  /* lệnh còn chờ gửi trên máy này (IndexedDB 'greenlog' → 'hang') */
  const choGui = () => new Promise((ok) => { try { const r = indexedDB.open('greenlog'); r.onsuccess = () => { try { const db = r.result; if (!db.objectStoreNames.contains('hang')) return ok([]);
    const q = db.transaction('hang').objectStore('hang').getAll(); q.onsuccess = () => ok(q.result || []); q.onerror = () => ok([]); } catch (e) { ok([]); } }; r.onerror = () => ok([]); } catch (e) { ok([]); } });

  /* gom dữ liệu kỳ: điểm danh gốc (không trộn tăng ca), tăng ca gốc, danh mục */
  async function taiDuLieu(tu, den) {
    const d = await API.goi('docNhieu', { khongTC: true, ds: [{ bang: 'DiemDanh', loc: { 'Ngày': { tu, den } }, moi: true }, { bang: 'TangCa', loc: { 'Ngày': { tu, den } }, moi: true }] });
    return { dd: d.DiemDanh || [], tc: d.TangCa || [], cn: S.dm.congnhan || [], cho: await choGui() };
  }
  G.cong5 = taiDuLieu;

  /* tính toàn bộ 5 sheet + danh sách vấn đề (dùng chung cho màn hình, Excel và kiểm thử) */
  function tinh(x, tu, den) {
    const ngay = dsNgay(tu, den); const cnMa = {}; x.cn.forEach((c) => { cnMa[c.ma] = c; });
    const ten = (ma, du) => (cnMa[ma] && cnMa[ma].ten) || du || '';
    const vd = []; const van = (loai, r, chiTiet) => vd.push([loai, r['Ngày'] || '', r['Mã CN'] || '', r['Họ tên'] || ten(r['Mã CN']), r['Đội'] || '', chiTiet || '']);
    // --- điểm danh
    const nguoi = {}; const lay = (ma, doi) => nguoi[ma] || (nguoi[ma] = { ma, ten: ten(ma), doi: doi || (cnMa[ma] && cnMa[ma].doi) || '', sang: 0, chieu: 0, khac: 0, congDuyet: 0, gioTC: 0, gioTCCho: 0, ngay: {}, tcNgay: {} });
    const khoaDD = {};
    x.dd.forEach((r) => {
      const ma = String(r['Mã CN'] || '').trim(); const c = so(r['Công']); const bu = String(r['Buổi'] || '');
      if (!ma) { van('Thiếu mã nhân viên', r, 'Dòng điểm danh ' + bu + ' của "' + (r['Họ tên'] || '?') + '" không có Mã CN'); return; }
      if (!cnMa[ma]) van('Mã không có trong danh mục', r, 'Mã ' + ma + ' không có trong danh sách công nhân');
      if (!r['Họ tên'] && !ten(ma)) van('Thiếu họ tên', r, 'Điểm danh ' + bu);
      const k = r['Ngày'] + '|' + bu + '|' + ma; if (khoaDD[k]) van('Dữ liệu trùng', r, 'Điểm danh ' + bu + ' ghi ' + (khoaDD[k] + 1) + ' lần'); khoaDD[k] = (khoaDD[k] || 0) + 1;
      if (r['Trạng thái duyệt'] !== 'Đã duyệt') van('Chưa phê duyệt', r, 'Điểm danh ' + bu + ' · ' + (r[TT_DD] || r['Trạng thái'] || ''));
      if (![0, 0.5, 1].includes(c)) van('Sai lệch công quy đổi', r, 'Công ' + r['Công'] + ' ở buổi ' + bu + ' (thường là 0, 0,5 hoặc 1)');
      const p = lay(ma, r['Đội']); if (/sáng/i.test(bu)) p.sang += c; else if (/chiều/i.test(bu)) p.chieu += c; else p.khac += c;
      if (r['Trạng thái duyệt'] === 'Đã duyệt') p.congDuyet += c; p.ngay[r['Ngày']] = (p.ngay[r['Ngày']] || 0) + c;
    });
    // --- tăng ca
    const khoaTC = {}; const tcDong = [];
    x.tc.forEach((r) => {
      const ma = String(r['Mã CN'] || '').trim(); const gio = so(r['Số giờ']); const duyet = r['Trạng thái duyệt'] === 'Đã duyệt';
      if (!ma) { van('Thiếu mã nhân viên', r, 'Dòng tăng ca ' + gio + ' giờ không có Mã CN — cần xác minh'); }
      else if (!cnMa[ma]) van('Thiếu họ tên', r, 'Tăng ca: mã ' + ma + ' không có trong danh sách công nhân — cần xác minh');
      const k = r['Ngày'] + '|' + ma + '|' + (r['Buổi'] || ''); if (khoaTC[k]) van('Dữ liệu trùng', r, 'Tăng ca ' + (r['Buổi'] || '') + ' ghi ' + (khoaTC[k] + 1) + ' lần'); khoaTC[k] = (khoaTC[k] || 0) + 1;
      if (!duyet) van('Chưa phê duyệt', r, 'Tăng ca ' + gio + ' giờ');
      if (!(gio > 0) || gio > 12) van('Sai lệch công quy đổi', r, 'Số giờ tăng ca "' + r['Số giờ'] + '"');
      tcDong.push([ma, ten(ma), r['Đội'] || '', r['Ngày'] || '', r['Buổi'] || '', gio, lam3(gio / GIO_CONG), r['Lý do'] || '', r['Người ghi'] || '', r['Giờ ghi'] || '', r['Trạng thái duyệt'] || 'Chờ duyệt', r['Người duyệt'] || '', r['Giờ duyệt'] || '']);
      if (!ma) return; const p = lay(ma, r['Đội']); if (duyet) { p.gioTC += gio; p.tcNgay[r['Ngày']] = (p.tcNgay[r['Ngày']] || 0) + gio; } else p.gioTCCho += gio;
    });
    // --- thiếu điểm danh: người đang làm, ngày đã qua, đội đó có điểm danh mà người này không có dòng nào
    const hn = API.ngay(); const doiCoDD = {}; x.dd.forEach((r) => { doiCoDD[r['Ngày'] + '|' + r['Đội']] = 1; });
    x.cn.filter((c) => c.tt !== 'Đã nghỉ' && c.doi && !/quản lý/i.test(c.doi)).forEach((c) => ngay.forEach((n) => {
      if (n >= hn || !doiCoDD[n + '|' + c.doi]) return; if (!x.dd.some((r) => r['Ngày'] === n && r['Mã CN'] === c.ma)) van('Thiếu điểm danh', { 'Ngày': n, 'Mã CN': c.ma, 'Họ tên': c.ten, 'Đội': c.doi }, 'Đội có điểm danh ngày này nhưng không có dòng của người này'); }));
    // --- chưa đồng bộ (trên máy đang xuất)
    x.cho.filter((h) => /DiemDanh|TangCa|diemDanh/i.test(JSON.stringify(h.body || {}) + (h.action || ''))).forEach((h) => vd.push(['Chưa đồng bộ', String(h.luc || '').slice(0, 10), '', '', '', 'Lệnh ' + h.action + ' còn nằm trên máy này, chưa gửi lên máy chủ']));
    // --- sheet 1
    const ds = Object.values(nguoi).sort((a, b) => (a.doi + a.ma < b.doi + b.ma ? -1 : 1));
    const s1 = [['Mã nhân viên', 'Họ tên', 'Đội', 'Công ca sáng', 'Công ca chiều', 'Tổng công thường', 'Tổng giờ tăng ca (đã duyệt)', 'Tổng công tăng ca (quy đổi, đã duyệt)', 'Giờ tăng ca chờ duyệt', 'Tổng công được xác nhận']]
      .concat(ds.map((p) => [p.ma, p.ten, p.doi, lam3(p.sang), lam3(p.chieu), lam3(p.sang + p.chieu + p.khac), lam3(p.gioTC), lam3(p.gioTC / GIO_CONG), lam3(p.gioTCCho), lam3(p.congDuyet + p.gioTC / GIO_CONG)]));
    // --- sheet 2: mỗi người 2 hàng (công thường, tăng ca quy công) để ô nào cũng là số
    const s2 = [['Mã nhân viên', 'Họ tên', 'Đội', 'Loại'].concat(ngay.map((n) => n.slice(8) + '/' + n.slice(5, 7) + (new Date(n).getDay() === 0 ? ' CN' : ''))).concat(['Tổng'])];
    ds.forEach((p) => { const a = ngay.map((n) => (p.ngay[n] ? lam3(p.ngay[n]) : '')); const b = ngay.map((n) => (p.tcNgay[n] ? lam3(p.tcNgay[n] / GIO_CONG) : ''));
      s2.push([p.ma, p.ten, p.doi, 'Công thường'].concat(a).concat([lam3(Object.values(p.ngay).reduce((t, v) => t + v, 0))]));
      if (p.gioTC) s2.push([p.ma, p.ten, p.doi, 'Tăng ca (công)'].concat(b).concat([lam3(p.gioTC / GIO_CONG)])); });
    const s3 = [['Mã nhân viên', 'Họ tên', 'Đội', 'Ngày', 'Buổi', 'Số giờ', 'Công quy đổi', 'Lý do', 'Người ghi', 'Thời gian ghi', 'Trạng thái duyệt', 'Người duyệt', 'Thời gian duyệt']].concat(tcDong.sort((a, b) => (a[3] + a[0] < b[3] + b[0] ? -1 : 1)));
    const cotDD = ['Ngày', 'Buổi', 'Mã CN', 'Họ tên', 'Đội', TT_DD, 'Giờ về', 'Lý do', 'Công', 'Người ghi', 'Giờ ghi', 'Trạng thái duyệt'];
    const s4 = [cotDD.map((c) => (c === TT_DD ? 'Trạng thái' : c === 'Giờ ghi' ? 'Thời gian ghi' : c === 'Mã CN' ? 'Mã nhân viên' : c))].concat(x.dd.slice().sort((a, b) => (a['Ngày'] + a['Buổi'] + a['Mã CN'] < b['Ngày'] + b['Buổi'] + b['Mã CN'] ? -1 : 1)).map((r) => cotDD.map((c) => (c === 'Họ tên' ? r[c] || ten(r['Mã CN']) : c === 'Công' ? so(r[c]) : r[c] == null ? '' : r[c]))));
    const s5 = [['Vấn đề', 'Ngày', 'Mã nhân viên', 'Họ tên', 'Đội', 'Chi tiết']].concat(vd.sort((a, b) => (a[0] + a[1] < b[0] + b[1] ? -1 : 1)));
    const tong = { congThuong: lam3(ds.reduce((t, p) => t + p.sang + p.chieu + p.khac, 0)), gioTC: lam3(ds.reduce((t, p) => t + p.gioTC, 0)), xacNhan: lam3(ds.reduce((t, p) => t + p.congDuyet + p.gioTC / GIO_CONG, 0)) };
    const dem = {}; vd.forEach((v) => { dem[v[0]] = (dem[v[0]] || 0) + 1; });
    return { s1, s2, s3, s4, s5, vd, dem, tong };
  }
  G.cong5Tinh = tinh;

  /* xuất: cảnh báo trước nếu còn vấn đề, vẫn cho xuất để kiểm tra */
  G.xuatCong5 = async (k) => {
    const den = k.den < API.ngay() ? k.den : API.ngay();
    const x = await taiDuLieu(k.tu, den); const r = tinh(x, k.tu, den);
    if (r.vd.length) {
      const ds = Object.keys(r.dem).map((t) => `<li>${G.esc(t)}: <b>${r.dem[t]}</b></li>`).join('');
      const ok = await new Promise((xong) => G.hop('⚠️ Bảng công chưa đủ điều kiện chốt', `<p style="margin-top:0">Còn <b>${r.vd.length}</b> vấn đề chưa xác minh:</p><ul style="margin:0 0 10px 18px;padding:0">${ds}</ul>
        <p class="mo">Vẫn xuất được để kiểm tra. Chi tiết từng dòng nằm ở sheet <b>05 Kiểm tra sai lệch</b>.</p><button class="nut chinh rong" id="x">⬇ Vẫn xuất Excel</button><button class="nut rong" id="h" style="margin-top:8px">Để sau</button>`,
      (o, dong) => { o.querySelector('#x').onclick = () => { dong(); xong(true); }; o.querySelector('#h').onclick = () => { dong(); xong(false); }; }));
      if (!ok) return;
    }
    await G.xlsx(`GreenLog_BangCong_${k.ten.replace(/\./g, '-')}_${k.tu}_${den}`, [
      { ten: '01 Tổng hợp công', hang: r.s1, tong: true }, { ten: '02 Bảng công theo ngày', hang: r.s2, tong: false }, { ten: '03 Chi tiết tăng ca', hang: r.s3, tong: true },
      { ten: '04 Điểm danh gốc', hang: r.s4, tong: true }, { ten: '05 Kiểm tra sai lệch', hang: r.vd.length ? r.s5 : r.s5.concat([['Không có vấn đề', '', '', '', '', 'Dữ liệu đủ điều kiện xác nhận']]), tong: false }]);
    G.bao(`Đã xuất bảng công ${k.ten}${r.vd.length ? ` · ${r.vd.length} vấn đề cần xem` : ''}`);
  };
  const kyTu = (ten) => { if (!ten) return S.dm.ky; const [mm, yy] = ten.slice(1).split('.').map(Number); return API.ky(`${yy}-${String(mm).padStart(2, '0')}-01`); };
  /* nút xuất trên màn Bảng công và Danh sách tăng ca */
  const bc0 = G.man.baocao && G.man.baocao.fn;
  if (bc0) G.man.baocao.fn = async (loai, ...a) => { const r = await bc0(loai, ...a);
    if (loai === 'cong') { const t = document.querySelector('#noiDung #tai'); const st = G.man.baocao.st || {}; const k = st.ky && st.ky !== S.dm.ky.ten ? kyTu(st.ky) : S.dm.ky;
      if (t) { t.textContent = '⬇ Xuất Excel (5 sheet: tổng hợp, theo ngày, tăng ca, điểm danh gốc, kiểm tra)'; t.onclick = () => G.chay(() => G.xuatCong5(k), t); } }
    return r; };
  if (G.man.tangca) { const tc0 = G.man.tangca.fn; G.man.tangca.fn = async (kyTen, ...a) => { const r = await tc0(kyTen, ...a);
    const t = document.querySelector('#noiDung #tai'); if (t) { t.textContent = '⬇ Xuất Excel bảng công + tăng ca'; t.onclick = () => G.chay(() => G.xuatCong5(kyTu(kyTen)), t); } return r; }; }
})();

/* NC07 (07/12): "Hỗ trợ vệ sinh bãi biển" của Đội cơ động (CD01) — mục riêng ở A. Hằng ngày, đọc thẳng từ việc giao trong ngày
   (GiaoViecNgay, Mã nguồn HN:CD01:<ngày>), KHÔNG tạo bản ghi mới, KHÔNG gộp với "Vệ sinh bãi biển" của nhân viên nội bộ.
   Ngày không có kế hoạch hỗ trợ thì không tính là chưa hoàn thành. */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API) return; const { esc } = G; const S = G.S;
  G.IC.ho_tro_bien = '<svg viewBox="0 0 64 64" role="img" aria-label="Hỗ trợ vệ sinh bãi biển"><rect x="1" y="1" width="62" height="62" rx="14" fill="#EEF2EE"/><path d="M4 30c5-4 9-4 14 0s9 4 14 0 9-4 14 0 9 4 14 0" stroke="#4E8FB8" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M4 38c5-3 9-3 14 0s9 3 14 0 9-3 14 0 9 3 14 0V58H4z" fill="#E9D7A8"/><circle cx="26" cy="21" r="4.2" fill="#3B423D"/><path d="M26 25.5v11M26 29l-6 5M26 29l7 3M26 36.5l-4 9M26 36.5l4 9" stroke="#3B423D" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M33 32l9 14M38 46h8" stroke="#8A5A2B" stroke-width="2.6" stroke-linecap="round"/><circle cx="50" cy="16" r="9" fill="#1F5132"/><path d="M50 11.5v9M45.5 16h9" stroke="#CDE87A" stroke-width="3" stroke-linecap="round"/></svg>';
  const laCD01 = (g) => /^HN:CD01:/.test(String(g['Mã nguồn'] || ''));
  const soNguoi = (g) => +g['Số người thực'] || String(g['Người'] || '').split(', ').filter(Boolean).length || 0;
  const tai = async (tu, den) => (await G.doc('GiaoViecNgay', { 'Ngày': { tu, den } }).catch(() => [])).filter(laCD01).sort((a, b) => (a['Ngày'] < b['Ngày'] ? 1 : -1));
  G.htBien = tai;
  const st = { k: 'thang' };
  const khoang = () => { const hn = API.ngay(); if (st.k === 'tuan') { const d = new Date(hn); const t = (d.getDay() + 6) % 7; return [G.congNgay(hn, -t), hn]; } if (st.k === 'tuy') return [st.tu || G.dauThang(), st.den || hn]; return G.khoang(st.k); };
  G.man.htbien = { ten: 'Hỗ trợ vệ sinh bãi biển', bt: '🏖', an: true, fn: async () => {
    const m = G.khung('Hỗ trợ vệ sinh bãi biển', 'Đội cơ động · đầu ca sáng · lấy từ kế hoạch và báo xong của tổ trưởng', '#/viec');
    const [tu, den] = khoang(); const ds = await tai(tu, den);
    const xong = ds.filter((g) => g['Trạng thái'] === 'Xong'); const nguoi = xong.reduce((t, g) => t + soNguoi(g), 0);
    const CHIP = { Xong: 'xanh', 'Làm một phần': 'cam', 'Đang làm': 'cam' };
    m.innerHTML = `<div class="chon">${[['ngay', 'Hôm nay'], ['tuan', 'Tuần này'], ['thang', 'Tháng này'], ['ky', 'Kỳ 20→19'], ['nam', 'Từ đầu năm'], ['tuy', 'Tùy chọn']].map(([k, t]) => `<button data-k="${k}" class="${st.k === k ? 'dang' : ''}">${t}</button>`).join('')}</div>
      ${st.k === 'tuy' ? `<div class="luoi2" style="margin-bottom:10px"><label class="o"><span>Từ ngày</span><input type="date" id="tu" value="${tu}"></label><label class="o"><span>Đến ngày</span><input type="date" id="den" value="${den}"></label></div>` : ''}
      <div class="the"><div class="mo">${G.ngayVN(tu)} → ${G.ngayVN(den)}</div><div class="luoi2" style="margin-top:6px"><div><div class="so-lon">${xong.length}/${ds.length}</div><div class="mo">buổi xong / buổi có kế hoạch</div></div><div><div class="so-lon">${nguoi}</div><div class="mo">lượt người tham gia</div></div></div>
        <p class="mo" style="margin:8px 0 0">Khác với việc Vệ sinh bãi biển của nhân viên nội bộ — hai việc tính riêng. Ngày không có kế hoạch hỗ trợ không bị tính là chưa làm.</p></div>
      ${ds.length ? `<button class="nut nho" id="xl" style="margin-bottom:8px">⬇ Xuất Excel</button>` : ''}
      ${ds.length ? ds.map((g) => { const ng = String(g['Người'] || '').split(', ').filter(Boolean); const tt = g['Trạng thái'] || 'Chưa làm';
        return `<div class="the"><div class="hang"><b class="gian">${esc(G.ngayVN(g['Ngày']))} · ca sáng</b><span class="chip ${CHIP[tt] || 'tt-chua'}">${tt === 'Xong' ? '✓ ' : tt === 'Chưa làm' ? '○ ' : '⏳ '}${esc(tt)}</span></div>
          <div class="mo">👥 ${soNguoi(g)} người${ng.length ? ': ' + esc(ng.join(', ')) : ''}${g['Giờ cập nhật'] ? ' · báo xong lúc ' + esc(String(g['Giờ cập nhật']).slice(11, 16)) : ''}</div>
          ${g['Ghi chú'] ? `<div>${esc(g['Ghi chú'])}</div>` : ''}${g['Ảnh'] ? `<div class="anh-luoi">${G.xemAnh(g['Ảnh'])}</div>` : tt === 'Xong' ? '<div class="mo">📷 Chưa có ảnh minh chứng</div>' : ''}</div>`; }).join('') : G.trong('Không có buổi hỗ trợ vệ sinh bãi biển nào trong khoảng này.')}`;
    m.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { st.k = b.dataset.k; G.taiLai(); }; });
    ['tu', 'den'].forEach((id) => { const i = m.querySelector('#' + id); if (i) i.onchange = () => { st[id] = i.value; G.taiLai(); }; });
    const xl = m.querySelector('#xl'); if (xl) xl.onclick = () => G.chay(() => G.xlsx(`GreenLog_HoTroVeSinhBaiBien_${tu}_${den}`, [{ ten: 'Hỗ trợ VS bãi biển', hang: [['Ngày', 'Ca', 'Đội', 'Trạng thái', 'Số người', 'Danh sách nhân viên', 'Giờ báo xong', 'Ghi chú', 'Ảnh']].concat(ds.map((g) => [g['Ngày'], 'Sáng', g['Đội'] || 'Đội cơ động', g['Trạng thái'] || 'Chưa làm', soNguoi(g), String(g['Người'] || ''), g['Giờ cập nhật'] || '', g['Ghi chú'] || '', API.dsAnh(g['Ảnh']).map((a) => API.anhUrl(a)).join(' | ')])) }]), xl);
  } };
  /* ô ở A. Hằng ngày (màn Việc) — hiện trạng thái hôm nay; chỉ phía nhà thầu + Trưởng bộ phận (nhân viên nội bộ không thấy việc nhà thầu) */
  const v0 = G.man.viec && G.man.viec.fn;
  if (v0) G.man.viec.fn = async (...a) => { const r = await v0(...a);
    try { const h = [...document.querySelectorAll('#noiDung h2.tieu-nhom')].find((x) => /^A\. Hằng ngày/.test(x.textContent)); const luoi = h && h.nextElementSibling;
      if (luoi && !luoi.querySelector('[href="#/htbien"]')) {
        const vc = luoi.querySelector('[href="#/vanchuyen"]'); const o = G.h(`<a class="o-viec" href="#/htbien">${G.ic('ho_tro_bien', 52)}<b>Hỗ trợ VS bãi biển</b><small id="htbHn">…</small></a>`);
        if (vc) vc.insertAdjacentElement('afterend', o); else luoi.appendChild(o);
        const hn = API.ngay(); const g = (await tai(hn, hn))[0]; const s = o.querySelector('#htbHn');
        if (s) s.textContent = !g ? 'Hôm nay không có kế hoạch' : g['Trạng thái'] === 'Xong' ? `✓ Xong · ${soNguoi(g)} người` : '○ ' + (g['Trạng thái'] || 'Chưa làm'); } } catch (e) { /* bỏ qua */ }
    return r; };
})();

/* NC06 (07/12): phạm vi dữ liệu — Nội bộ Mövenpick / Nhà thầu PQC / Phối hợp / Chưa rõ.
   Căn cứ đơn vị, đội, người được giao, người báo, đối tượng nhắc nhở — không dựa vào tên việc hay tên khu vực. */
(function () {
  const G = window.GL; if (!G) return; const S = G.S;
  const BANG_NB = ['BatThuong', 'CayNoiThat', 'VeSinhBien', 'KiemTraBien', 'MaySangCat', 'VuonRau', 'ThuHoach', 'RacHuuCo', 'VuonUomNoiThat', 'NghiNoiBo'];
  const tenNB = () => { const a = ((S.dm && S.dm.nguoi) || []).filter((x) => /nội bộ/i.test(x.nhom || '')).map((x) => x.ten); return a.length ? a : ['Nguyễn Tấn Hiệp', 'Lê Hữu Nghị']; };
  const tenPQC = () => ((S.dm && S.dm.congnhan) || []).map((x) => x.ten);
  const COT = ['Phạm vi', 'Giao đội', 'Giao cho', 'Đội/Người', 'Đội', 'Đội phụ trách', 'Người báo', 'Người gửi', 'Người', 'Người ghi'];
  const tu1 = (v) => { v = String(v || '').trim(); if (!v) return '';
    if (/^phối hợp/i.test(v)) return 'PH'; if (/nội bộ|mövenpick/i.test(v) || tenNB().some((t) => v.includes(t))) return 'NB';
    if (/đội cơ động|đội khu vực|quản lý nhà thầu|pqc|nhà thầu/i.test(v) || tenPQC().includes(v)) return 'PQC'; return ''; };
  /* trả về 'PQC' | 'NB' | 'PH' | '?' */
  G.phamVi = (bang, x) => { if (BANG_NB.includes(bang) || (bang === 'BatThuong')) return 'NB'; if (x && x['Mã điểm'] && /^NT/.test(x['Mã điểm'])) return 'NB';
    for (const c of COT) { const p = tu1(x && x[c]); if (p) return p; } return '?'; };
  G.locPQC = (bang, ds) => (ds || []).filter((x) => G.phamVi(bang, x) !== 'NB');
})();

/* NC10B (07/12): trải nghiệm theo vai trò (MÔ PHỎNG) cho Trưởng bộ phận.
   Dùng chế độ chạy thử có sẵn: giao diện, danh mục, biểu mẫu đúng theo vai; dữ liệu mẫu chỉ nằm trên máy này —
   không gửi gì lên máy chủ, không thông báo thật, không ảnh hưởng công, KPI, báo cáo. Phiên đăng nhập thật giữ nguyên để quay về. */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API) return; const { esc } = G; const LS = API.LS;
  const VAI = [[1, 'Tổ trưởng đội cơ động', 'Phan Văn Thìn'], [2, 'Tổ trưởng đội khu vực', 'Phạm Nhật Trường'], [3, 'Quản lý nhà thầu PQC', 'Mai Hòa Pháp'], [4, 'Nhân viên nội bộ', 'Nguyễn Tấn Hiệp'], [0, 'Trưởng bộ phận (dữ liệu mẫu)', 'Lê Vũ']];
  const dangMP = () => API.thu() && !!LS.get('mo_phong', null);
  G.vaoMoPhong = (i) => { const v = VAI.find((x) => x[0] === i); LS.set('mo_phong', { vai: v[1], luc: Date.now() }); API.vaoThu(i); location.hash = '#/'; location.reload(); };
  G.raMoPhong = () => { LS.del('mo_phong'); LS.set('che_do', 'that'); LS.del('thu_user'); location.hash = '#/'; location.reload(); };
  G.man.vaitro = { ten: 'Trải nghiệm theo vai trò', bt: '👁', nhom: 'Quản trị', ph: () => G.laAnhVu && G.laAnhVu() && !API.thu(), fn: async () => {
    const m = G.khung('Trải nghiệm theo vai trò', 'Xem đúng giao diện của từng người để hướng dẫn, đào tạo', '#/them');
    if (!G.laAnhVu() || API.thu()) { m.innerHTML = G.trong('Chỉ Trưởng bộ phận dùng được chức năng này.'); return; }
    m.innerHTML = `<div class="the the-mo"><b>👁 Chế độ mô phỏng</b><p class="mo" style="margin:4px 0 0">App chuyển sang giao diện của vai được chọn với <b>dữ liệu mẫu</b>. Mọi thao tác thử chỉ lưu trên máy này, <b>không ghi vào dữ liệu thật</b>, không gửi thông báo, không ảnh hưởng công, KPI, báo cáo. Bấm "↩ Quay về" ở đầu màn hình để trở lại tài khoản của anh, không cần đăng nhập lại.</p></div>
      <div class="ds">${VAI.map(([i, ten, ng]) => `<button class="muc" data-vai="${i}" style="text-align:left;cursor:pointer"><span class="gian"><b>${esc(ten)}</b><div class="mo">giao diện như ${esc(ng)}</div></span>›</button>`).join('')}</div>
      <div class="the" style="margin-top:12px"><b>✍ Cập nhật thật thay mặt đội</b><p class="mo" style="margin:4px 0 0">Muốn sửa dữ liệu thật thay một đội (báo cáo tuần, kế hoạch tuần tới): vào <a href="#/hop">Họp thứ Hai</a> → bấm ✏️ Cập nhật ở dòng của đội đó. App ghi rõ người thực hiện là anh, thay mặt đội.</p></div>`;
    m.querySelectorAll('[data-vai]').forEach((b) => { b.onclick = async () => { if (await G.xacNhan('Chuyển sang giao diện "' + VAI.find((x) => x[0] === +b.dataset.vai)[1] + '" với dữ liệu mẫu?', 'Chuyển')) G.vaoMoPhong(+b.dataset.vai); }; });
  } };
  /* dải báo đang mô phỏng + nút quay về, trên mọi màn */
  const kh = G.khung; G.khung = function (...a) { const r = kh.apply(this, a);
    try { if (dangMP() && !document.querySelector('.bang-mophong')) { const v = LS.get('mo_phong', {}); const dau = document.querySelector('header.dau');
      const el = G.h(`<div class="bang-mophong" style="background:#5B3E99;color:#fff;padding:8px 12px;display:flex;gap:10px;align-items:center;font-size:14px;position:sticky;top:0;z-index:40"><span class="gian">👁 Đang trải nghiệm: <b>${esc(v.vai || '')}</b> · dữ liệu mẫu, không ghi vào dữ liệu thật</span><button class="nut nho" style="background:#fff;color:#5B3E99">↩ Quay về</button></div>`);
      el.querySelector('button').onclick = G.raMoPhong; (dau ? dau.parentNode : document.body).insertBefore(el, dau || document.body.firstChild); } } catch (e) { /* bỏ qua */ }
    return r; };
  const cd0 = G.theCaiDat; G.theCaiDat = () => (cd0 ? cd0() : '') + (G.laAnhVu && G.laAnhVu() && !API.thu() ? '<a class="the" href="#/vaitro" style="display:block;color:inherit;text-decoration:none"><h2 style="margin:0">👁 Trải nghiệm theo vai trò ›</h2><p class="mo" style="margin:4px 0 0">Xem giao diện tổ trưởng, quản lý nhà thầu, nhân viên nội bộ để hướng dẫn</p></a>' : '');
})();

/* NC04 + NC08 (07/12): MỘT cơ chế chung gắn ảnh với đúng đầu việc — dùng cho ảnh báo cáo cuối ngày và nhật ký thi công.
   Ảnh của một việc lấy theo nguồn của chính việc đó (Mã nguồn): việc hằng ngày → ViecHangNgay/Tưới/Vận chuyển/Vườn ươm/Đồng hồ nước của đúng mã việc;
   định kỳ → TickDinhKy của đúng mã việc trong ngày; phiếu → ảnh sau của đúng phiếu; phát sinh → ảnh của dòng đó. Không lấy ảnh việc khác.
   Ưu tiên ảnh kết quả (ảnh cuối cùng của lần báo xong). Ảnh điểm danh tách ca sáng / ca chiều, từng đội. */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API) return;
  const ds = (v) => API.dsAnh(v || '').filter(Boolean);
  const NGAY = (r) => String(r['Ngày xong'] || r['Ngày'] || r['Ngày giờ'] || '').slice(0, 10);
  G.anhLienKet = (d, ngay, doi) => {
    const daDung = new Set(); const chon = (list) => { const l = list.filter(Boolean); const moi = l.filter((a) => !daDung.has(a)); const a = (moi.length ? moi : l).slice(-1)[0] || ''; if (a) daDung.add(a); return a; };
    const cua = (bang) => (d[bang] || []).filter((r) => NGAY(r) === ngay);
    const theoDoi = (r) => !doi || !r['Đội'] || r['Đội'] === doi;
    // điểm danh: ảnh tập thể từng đội, từng ca
    const dd = { 'Sáng': [], 'Chiều': [] };
    cua('DuyetCong').filter(theoDoi).forEach((r) => { const b = /chiều/i.test(r['Buổi'] || '') ? 'Chiều' : /sáng/i.test(r['Buổi'] || '') ? 'Sáng' : ''; if (!b) return; ds(r['Ảnh tập thể']).forEach((a) => { daDung.add(a); dd[b].push({ doi: r['Đội'] || '', anh: a, gio: String(r['Giờ gửi'] || r['Giờ ghi'] || '').slice(11, 16) }); }); });
    // ảnh theo nguồn của từng việc
    const nguon = (g) => { const n = String(g['Mã nguồn'] || ''); const [loai, ma] = n.split(':'); const rieng = ds(g['Ảnh']);
      if (loai === 'HN') { const them = { DV09: cua('Tuoi'), CN04: cua('VanChuyen').filter(theoDoi), DV17: cua('VuonUom'), DV12: cua('DongHoNuoc') }[ma] || cua('ViecHangNgay').filter((r) => r['Mã việc'] === ma && theoDoi(r)); return them.flatMap((r) => ds(r['Ảnh'] || r['Ảnh sau'])).concat(rieng); }
      if (loai === 'DK') { const vt = String(g['Mã vị trí'] || '').split(/[|,]\s*/).filter(Boolean); const t = cua('TickDinhKy').filter((r) => r['Mã việc'] === ma && (!vt.length || vt.includes(r['Mã vị trí']))); return t.flatMap((r) => ds(r['Ảnh'])).concat(rieng); }
      if (loai === 'P') { const p = (d.Phieu || []).find((x) => x['Mã phiếu'] === ma); return p ? ds(p['Ảnh sau']).concat(ds(p['Ảnh xong']), rieng) : rieng; }
      return rieng; };
    const gv = cua('GiaoViecNgay').filter(theoDoi);
    const viec = gv.map((g) => { const tt = g['Trạng thái'] || 'Chưa làm'; return { ten: g['Nội dung'] || '', vt: g['Vị trí'] || '', tt, doi: g['Đội'] || '', anh: tt === 'Chưa làm' ? '' : chon(nguon(g)) }; });
    // phiếu không nằm trong kế hoạch ngày, việc phát sinh
    (d.Phieu || []).filter((p) => (!doi || p['Giao cho'] === doi) && [String(p['Giờ xong'] || p['Giờ báo xong'] || '').slice(0, 10)].includes(ngay) && !gv.some((g) => g['Mã nguồn'] === 'P:' + p['Mã phiếu']))
      .forEach((p) => viec.push({ ten: '📋 ' + (p['Mô tả'] || p['Loại lỗi'] || 'Phiếu'), vt: G.tenVT ? G.tenVT(p['Mã vị trí'], p['Vị trí khác']) : '', tt: 'Xong', doi: p['Giao cho'] || '', anh: chon(ds(p['Ảnh sau']).concat(ds(p['Ảnh xong']))) }));
    cua('ViecPhatSinh').filter(theoDoi).forEach((r) => viec.push({ ten: '➕ ' + (r['Mô tả'] || r['Loại việc'] || 'Việc phát sinh'), vt: G.tenVT ? G.tenVT(r['Mã vị trí'], r['Vị trí khác']) : '', tt: 'Xong', doi: r['Đội'] || '', anh: chon(ds(r['Ảnh sau']).concat(ds(r['Ảnh']), ds(r['Ảnh trước']))) }));
    return { dd, viec };
  };
})();

/* NC04: ảnh báo cáo cuối ngày gửi Zalo — đủ ảnh điểm danh 2 ca, mỗi đầu việc một ảnh đại diện có chú thích, không giới hạn cứng số ảnh;
   dài quá thì tự chia thành nhiều ảnh (Trang 1/2…), không bỏ nội dung. Ảnh kế hoạch đầu ngày giữ như cũ. */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API || !G.anhNgay) return; const S = G.S;
  const TT_DD = 'Trạng thái (Có mặt/Vắng/Về sớm)'; const hn = () => API.ngay(); const gio = () => API.bayGio().slice(11, 16);
  const F = (s, b) => `${b ? 700 : 500} ${s}px "Be Vietnam Pro", system-ui, sans-serif`;
  const catDong = (x, t, w) => { const tu = String(t || '').split(/\s+/); const out = []; let l = ''; tu.forEach((a) => { const th = l ? l + ' ' + a : a; if (x.measureText(th).width > w && l) { out.push(l); l = a; } else l = th; }); if (l) out.push(l); return out.length ? out : ['']; };
  const tai1 = (src) => new Promise((ok) => { if (!src) return ok(null); const i = new Image(); i.crossOrigin = 'anonymous'; let xong = false; const t = setTimeout(() => { if (!xong) { xong = true; ok(null); } }, 9000);
    i.onload = () => { if (!xong) { xong = true; clearTimeout(t); ok(i); } }; i.onerror = () => { if (!xong) { xong = true; clearTimeout(t); ok(null); } }; i.src = src; });
  const taiAnh = async (a) => { const s = String(a || '').trim(); if (!s) return null; const u = /^(data:|blob:|img\/|icons\/)/.test(s) ? s : API.anhCanvas ? API.anhCanvas(s) : 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(s) + '=w800';
    return (await tai1(u)) || (u !== API.anhUrl(s) ? tai1(API.anhUrl(s)) : null); };
  const docM = async (bang, loc, gh) => { try { return (await API.goi('docNhieu', { ds: [{ bang, loc, gioiHan: gh, moi: true }] }))[bang] || []; } catch (e) { return G.doc(bang, loc, gh).catch(() => []); } };
  G.duLieuNgay = async (ngay, doi) => { const L = { 'Ngày': ngay }; const [GiaoViecNgay, DiemDanh, DuyetCong, Phieu, ViecPhatSinh, TickDinhKy, ViecHangNgay, Tuoi, VanChuyen, VuonUom, DongHoNuoc, NgayLamViec, KhoKhan] = await Promise.all([
    docM('GiaoViecNgay', Object.assign({ 'Đội': doi }, L)), docM('DiemDanh', L), docM('DuyetCong', L), docM('Phieu', {}, 2000), docM('ViecPhatSinh', L), docM('TickDinhKy', { 'Kỳ': API.ky(ngay).ten }), docM('ViecHangNgay', L), docM('Tuoi', L), docM('VanChuyen', L), docM('VuonUom', L), docM('DongHoNuoc', L), docM('NgayLamViec', L), docM('KhoKhan', L)]);
    return { GiaoViecNgay, DiemDanh, DuyetCong, Phieu, ViecPhatSinh, TickDinhKy, ViecHangNgay, Tuoi, VanChuyen, VuonUom, DongHoNuoc, NgayLamViec, KhoKhan }; };

  async function veCuoiNgay(doi, coAnh) {
    const ngay = hn(); const d = await G.duLieuNgay(ngay, doi); const lk = G.anhLienKet(d, ngay, doi);
    const dem = (b) => d.DiemDanh.filter((r) => r['Đội'] === doi && r['Buổi'] === b && /Có mặt/.test(r[TT_DD] || '')).length;
    const viec = lk.viec; const xong = viec.filter((v) => v.tt === 'Xong').length;
    const ghiChu = d.NgayLamViec.filter((r) => r['Đội'] === doi && r['Loại'] === 'Chốt ngày' && r['Ghi chú']).map((r) => r['Ghi chú'])
      .concat(d.KhoKhan.filter((r) => !r['Đội'] || r['Đội'] === doi).map((r) => '⚠ ' + (r['Loại'] ? r['Loại'] + ': ' : '') + (r['Mô tả'] || '')));
    const W = 1080, P = 48; const nhap = document.createElement('canvas').getContext('2d');
    /* khối: { h, ve(x, y) } — ảnh nạp trước để biết khối nào có ảnh */
    const anhDD = coAnh === false ? [] : await Promise.all(['Sáng', 'Chiều'].map(async (b) => ({ b, ds: await Promise.all(lk.dd[b].map(async (a) => Object.assign({ im: await taiAnh(a.anh) }, a))) })));
    const anhViec = coAnh === false ? viec.map(() => null) : await Promise.all(viec.map((v) => (v.anh ? taiAnh(v.anh) : null)));
    const khoi = [];
    khoi.push({ h: 120, ve: (x, y) => { const o4 = [[`${xong}/${viec.length}`, 'việc xong'], [String(dem('Sáng') || '—'), 'có mặt sáng'], [String(dem('Chiều') || '—'), 'có mặt chiều']];
      o4.forEach(([a, b], i) => { const w = (W - P * 2 - 40) / 3; const x0 = P + i * (w + 20); x.fillStyle = '#FFFFFF'; x.beginPath(); x.roundRect(x0, y, w, 90, 18); x.fill(); x.fillStyle = '#14351F'; x.font = F(40, true); x.fillText(a, x0 + 22, y + 52); x.fillStyle = '#5E6F63'; x.font = F(22); x.fillText(b, x0 + 22, y + 80); }); } });
    const tieuMuc = (t) => ({ h: 64, ve: (x, y) => { x.fillStyle = '#14351F'; x.font = F(30, true); x.fillText(t, P, y + 44); } });
    khoi.push(tieuMuc('Kết quả công việc'));
    if (!viec.length) khoi.push({ h: 70, ve: (x, y) => { x.fillStyle = '#5E6F63'; x.font = F(28); x.fillText('Chưa có việc nào được giao.', P, y + 40); } });
    viec.forEach((v) => { nhap.font = F(28, true); const l1 = catDong(nhap, v.ten, W - P * 2 - 260); nhap.font = F(22); const l2 = v.vt ? catDong(nhap, v.vt, W - P * 2 - 80) : [];
      const h = 30 + l1.length * 38 + l2.length * 30 + 16;
      khoi.push({ h: h + 10, ve: (x, y) => { const ok = v.tt === 'Xong'; const mot = /một phần|Đang/.test(v.tt); x.fillStyle = '#FFFFFF'; x.beginPath(); x.roundRect(P, y, W - P * 2, h, 16); x.fill();
        x.fillStyle = ok ? '#2E7D4F' : mot ? '#C98B1E' : '#B3412F'; x.font = F(30, true); x.fillText(ok ? '✓' : mot ? '◐' : '✕', P + 18, y + 44);
        x.fillStyle = '#14261B'; l1.forEach((l, k) => { x.font = F(28, true); x.fillText(l, P + 60, y + 44 + k * 38); });
        x.fillStyle = '#5E6F63'; x.font = F(22); l2.forEach((l, k) => x.fillText(l, P + 60, y + 44 + l1.length * 38 + k * 30 - 4));
        const nhan = ok ? 'Xong' : mot ? 'Một phần' : 'Chưa làm'; x.font = F(22, true); const tw = x.measureText(nhan).width; x.fillStyle = ok ? '#E3F1E6' : mot ? '#FBEFD5' : '#F6E0DC'; x.beginPath(); x.roundRect(W - P - tw - 40, y + 16, tw + 24, 38, 19); x.fill();
        x.fillStyle = ok ? '#2E7D4F' : mot ? '#9A6A12' : '#B3412F'; x.fillText(nhan, W - P - tw - 28, y + 43); } }); });
    const veAnh = (x, im, x0, y0, w, h) => { x.save(); x.beginPath(); x.roundRect(x0, y0, w, h, 14); x.clip(); if (im) { const r = Math.max(w / im.width, h / im.height); const sw = w / r, sh = h / r; x.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x0, y0, w, h); } else { x.fillStyle = '#E9EDE7'; x.fillRect(x0, y0, w, h); x.fillStyle = '#7A8A7E'; x.font = F(24, true); x.fillText('📷 Chưa có ảnh minh chứng', x0 + 24, y0 + h / 2 + 8); } x.restore(); };
    const luoi = (o) => { // o: [{ im, cap1, cap2 }] → hàng 2 ảnh
      for (let i = 0; i < o.length; i += 2) { const hang = o.slice(i, i + 2); const w = (W - P * 2 - 20) / 2;
        khoi.push({ h: 300 + 86, ve: (x, y) => hang.forEach((a, k) => { const x0 = P + k * (w + 20); veAnh(x, a.im, x0, y, w, 290); x.fillStyle = '#14261B'; x.font = F(22, true); catDong(x, a.cap1, w - 8).slice(0, 1).forEach((l) => x.fillText(l, x0 + 4, y + 322));
          x.fillStyle = '#5E6F63'; x.font = F(20); catDong(x, a.cap2, w - 8).slice(0, 1).forEach((l) => x.fillText(l, x0 + 4, y + 350)); }) }); } };
    if (coAnh !== false) {
      khoi.push(tieuMuc('Ảnh điểm danh ca sáng và ca chiều'));
      luoi(anhDD.flatMap(({ b, ds }) => (ds.length ? ds.map((a) => ({ im: a.im, cap1: 'Điểm danh ca ' + b.toLowerCase(), cap2: (a.doi || doi) + (a.gio ? ' · gửi ' + a.gio : '') })) : [{ im: null, cap1: 'Điểm danh ca ' + b.toLowerCase(), cap2: 'Chưa có ảnh tập thể ca ' + b.toLowerCase() }])));
      const coViec = viec.map((v, i) => ({ v, im: anhViec[i] })).filter((a) => a.v.tt !== 'Chưa làm');
      if (coViec.length) { khoi.push(tieuMuc('Ảnh từng đầu việc')); luoi(coViec.map((a) => ({ im: a.im, cap1: a.v.ten.replace(/^[^\wÀ-ỹ]+/, ''), cap2: (a.v.vt || doi) + (a.v.anh ? '' : ' · chưa có ảnh') }))); }
    }
    if (ghiChu.length) { khoi.push(tieuMuc('Ghi chú, khó khăn')); ghiChu.forEach((g) => { nhap.font = F(24); const l = catDong(nhap, g, W - P * 2 - 30); khoi.push({ h: l.length * 34 + 16, ve: (x, y) => { x.fillStyle = '#14261B'; x.font = F(24); l.forEach((t, k) => x.fillText(t, P + 10, y + 30 + k * 34)); } }); }); }
    /* chia trang: tối đa ~4600px mỗi ảnh (điện thoại mở nhẹ, Zalo không nén hỏng) */
    const DAU1 = 230, DAU2 = 150, CHAN = 80, TOI_DA = 4600; const trang = []; let cur = { khoi: [], h: DAU1 };
    khoi.forEach((k, i) => { const tieuCuoi = k.h === 64 && i + 1 < khoi.length; const can = k.h + (tieuCuoi ? khoi[i + 1].h : 0);
      if (cur.khoi.length && cur.h + can + CHAN > TOI_DA) { trang.push(cur); cur = { khoi: [], h: DAU2 }; } cur.khoi.push(k); cur.h += k.h; });
    trang.push(cur);
    return trang.map((t, ti) => { const cv = document.createElement('canvas'); const H = t.h + CHAN + 20; cv.width = W; cv.height = H; const x = cv.getContext('2d');
      x.fillStyle = '#F3F5F1'; x.fillRect(0, 0, W, H); const dauH = ti ? DAU2 - 20 : DAU1 - 10; x.fillStyle = '#14351F'; x.fillRect(0, 0, W, dauH);
      x.fillStyle = '#C8E05A'; x.font = F(ti ? 24 : 30, true); x.fillText('🌱 GreenLog · Cảnh quan Mövenpick Resort Waverly Phu Quoc', P, ti ? 44 : 64);
      x.fillStyle = '#FFFFFF'; x.font = F(ti ? 36 : 52, true); x.fillText('KẾT QUẢ ' + String(doi).toUpperCase() + (trang.length > 1 ? ` · ${ti + 1}/${trang.length}` : ''), P, ti ? 96 : 140);
      if (!ti) { x.font = F(30); x.fillStyle = '#DDE8D8'; x.fillText(`${G.thu(ngay)}, ${G.ngayVN(ngay)} · gửi lúc ${gio()}`, P, 190); }
      let y = ti ? DAU2 : DAU1 + 20; t.khoi.forEach((k) => { k.ve(x, y); y += k.h; });
      x.fillStyle = '#8A9A8E'; x.font = F(22); x.fillText(`Gửi từ GreenLog · số liệu đến lúc gửi${trang.length > 1 ? ` · trang ${ti + 1}/${trang.length}` : ''}`, P, H - 34); return cv; });
  }
  G.veCuoiNgay = veCuoiNgay;
  const goc = G.anhNgay; G.anhNgay = async (loai, doi, coAnh) => (loai === 'cuoi' ? (await veCuoiNgay(doi, coAnh))[0] : goc(loai, doi, coAnh));
  const blobCua = (cv) => new Promise((ok, no) => { try { cv.toBlob((b) => (b ? ok(b) : no(new Error('rỗng'))), 'image/png'); } catch (e) { no(e); } });
  const gui0 = G.guiAnhNgay;
  G.guiAnhNgay = async (loai, doi, chu) => {
    if (loai !== 'cuoi') return gui0(loai, doi, chu);
    let cvs = await veCuoiNgay(doi); let blobs;
    try { blobs = await Promise.all(cvs.map(blobCua)); } catch (e) { cvs = await veCuoiNgay(doi, false); blobs = await Promise.all(cvs.map(blobCua)); }
    const files = blobs.map((b, i) => new File([b], `GreenLog_KetQua_${String(doi).replace(/\s+/g, '')}_${hn()}${blobs.length > 1 ? '_' + (i + 1) : ''}.png`, { type: 'image/png' }));
    if (navigator.canShare && navigator.canShare({ files }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) { try { await navigator.share({ files, title: 'GreenLog' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const urls = blobs.map((b) => URL.createObjectURL(b));
    G.hop('📤 Gửi ảnh vào nhóm Zalo', `${urls.length > 1 ? `<p class="mo" style="margin-top:0">Báo cáo dài nên chia thành <b>${urls.length} ảnh</b>, gửi đủ cả ${urls.length}.</p>` : ''}${urls.map((u, i) => `<img src="${u}" alt="" style="width:100%;border-radius:12px;border:1px solid var(--vien);margin-bottom:8px">
      <div class="nhom-nut" style="margin-bottom:12px"><button class="nut chinh" data-cp="${i}">📋 Sao chép ảnh ${urls.length > 1 ? i + 1 : ''}</button><a class="nut" href="${u}" download="${G.esc(files[i].name)}">⬇ Tải ảnh ${urls.length > 1 ? i + 1 : ''}</a></div>`).join('')}
      ${chu ? '<button class="nut rong" id="chu">Gửi dạng chữ</button>' : ''}`, (o) => {
      o.querySelectorAll('[data-cp]').forEach((b) => { b.onclick = () => G.chay(async () => { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blobs[+b.dataset.cp] })]); G.bao('Đã chép ảnh · dán vào Zalo'); }, b); });
      const c = o.querySelector('#chu'); if (c) c.onclick = () => G.guiZalo(chu, ''); });
  };
})();
