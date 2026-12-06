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
