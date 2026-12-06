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
