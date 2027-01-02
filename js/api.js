/* GreenLog – lớp dữ liệu.
   Chế độ thật: gửi tới Apps Script (apps-script/Code.gs).
   Chế độ chạy thử: chạy cùng quy tắc ngay trên máy, dữ liệu mẫu, lưu trong trình duyệt.
   Mọi bảng dùng đúng tên trang và tên cột như trong Google Sheets, nên báo cáo hai chế độ giống nhau. */
(function () {
  const CFG = window.GL_CONFIG;
  const LS = {
    get: (k, d) => { try { const v = localStorage.getItem('gl_' + k); if (v) return JSON.parse(v);
      if (k === 'token') { const c = (document.cookie.match(/(?:^|; )gl_tk=([^;]+)/) || [])[1]; if (c) { localStorage.setItem('gl_token', JSON.stringify(decodeURIComponent(c))); return decodeURIComponent(c); } } // bản dự phòng: iPhone đôi khi mất dữ liệu localStorage khi app bị tắt đột ngột
      return d; } catch (e) { return d; } },
    set: (k, v) => { try { if (k === 'token') document.cookie = 'gl_tk=' + encodeURIComponent(v) + '; max-age=' + 60 * 86400 + '; path=/; secure; samesite=strict'; } catch (e) { /* bỏ qua */ }
      try { localStorage.setItem('gl_' + k, JSON.stringify(v)); } catch (e) { throw new Error('Bộ nhớ máy đầy. Vào Thêm → Dọn ảnh chạy thử (giữ nguyên dữ liệu).'); } },
    del: (k) => { try { localStorage.removeItem('gl_' + k); if (k === 'token') document.cookie = 'gl_tk=; max-age=0; path=/; secure; samesite=strict'; } catch (e) {} },
  };
  /* mục 196: link khách. ?khach=MÃ → khách xem số liệu thật (chỉ xem) · ?thamquan=1 → khách tham quan, dữ liệu mẫu mới tinh mỗi lần mở */
  try { const qs = new URLSearchParams(location.search);
    const xoaThu = () => Object.keys(localStorage).filter((k) => k.startsWith('gl_tb_')).forEach((k) => localStorage.removeItem(k));
    if (qs.get('khach')) { LS.set('che_do', 'that'); LS.set('khach_ma', qs.get('khach')); LS.del('token'); LS.del('tham_quan'); history.replaceState(null, '', location.pathname + location.hash); }
    else if (qs.get('thamquan')) { xoaThu(); LS.set('che_do', 'thu'); LS.set('thu_i', 0); LS.set('thu_user', true); LS.set('tham_quan', 1); LS.del('token'); LS.del('khach_ma'); history.replaceState(null, '', location.pathname); }
    else if (LS.get('tham_quan')) { xoaThu(); } /* mở lại lần sau: dữ liệu khách đã thử được xóa */
  } catch (e) { /* bỏ qua */ }
  /* 30/11: đã nối máy chủ thật → máy nào đang ở chạy thử thì mở lại màn đăng nhập một lần (dữ liệu chạy thử trên máy vẫn giữ, vẫn chọn lại được) */
  try { const C = window.GL_CONFIG || {}; if (C.API_URL && C.CLIENT_ID && LS.get('che_do') === 'thu' && !LS.get('tham_quan') && !LS.get('da_chuyen_that')) { LS.del('thu_user'); LS.set('da_chuyen_that', 1); } } catch (e) { /* bỏ qua */ }
  /* cờ "đã nạp mẫu" của dữ liệu chạy thử: bảng mẫu trống (bị xóa khi bộ nhớ đầy) thì bỏ cờ để nạp lại, không mất danh sách cây đặc biệt, SOP */
  const CO_MAU = ['mau04', 'mau_rac26b', 'va_dd59', 'mau_sop1', 'mau_sop_nt1', 'cdb_049', 'don_bongoc_049'];
  try { if (LS.get('che_do') === 'thu') { const rong = (b) => !(LS.get('tb_' + b, []) || []).length;
    if (rong('CayDacBiet')) LS.del('cdb_049');
    const sop = (LS.get('tb_ThuVienSOP', []) || []).map((x) => x['Mã SOP']); if (!sop.includes('SOP-PHUN-01')) LS.del('mau_sop1'); if (!sop.includes('SOP-NT-01')) LS.del('mau_sop_nt1');
    if (rong('NhatKyPhunBon') && rong('Phieu') && rong('DiemDanh')) LS.del('mau04');
    else if (rong('KhuPhuTrach') && LS.get('mau04')) LS.set('tb_KhuPhuTrach', [['Hotel', 'CN04'], ['Hotel', 'CN07'], ['Aura', 'CN09'], ['Residences', 'CN10'], ['Residences', 'CN11'], ['Villa 1 - 14', 'CN13'], ['Villa 1 - 14', 'CN14'], ['Villa 15 - 24', 'CN15'], ['Villa 15 - 24', 'CN18'], ['Villa 25 - 48', 'CN19'], ['Villa 25 - 48', 'CN20'], ['Villa 49 - 80', 'CN21'], ['Villa 49 - 80', 'CN23'], ['Villa 49 - 80', 'CN25'], ['Villa 49 - 80', 'CN26'], ['Islander', 'CN27'], ['Public', 'CN28']].map(([c, m]) => ({ 'Cụm': c, 'Mã CN': m, 'Người ghi': 'Trưởng bộ phận' }))); /* người theo cụm bị mất khi xóa dữ liệu thử: nạp lại */ } } catch (e) { /* bỏ qua */ }
  const z = (n) => String(n).padStart(2, '0');
  const ngay = (d) => { d = d || new Date(); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
  const bayGio = () => { const d = new Date(); return ngay(d) + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()) + ':' + z(d.getSeconds()); };
  function ky(d) {
    const p = d.split('-').map(Number); let y = p[0], m = p[1];
    if (p[2] >= 20) { m++; if (m > 12) { m = 1; y++; } }
    const py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1;
    return { ten: 'T' + z(m) + '.' + y, tu: py + '-' + z(pm) + '-20', den: y + '-' + z(m) + '-19' };
  }

  /* Bảng → [phân hệ, cấp tối thiểu để ghi]. Đọc cần cấp Xem (1). Giống hệt BANG trong Code.gs */
  const BANG = {
    DiemDanh: ['diemdanh', 3], DuyetCong: ['diemdanh', 3], PhieuSuaCong: ['diemdanh', 3], // TickDinhKy, AnhNgay, DiemDanh, DuyetCong, Phieu: chỉ ghi qua hàm riêng
    TickDinhKy: ['dinhky', 3], AnhNgay: ['dinhky', 3], Tuoi: ['dinhky', 2], ViecHangNgay: ['dinhky', 2], KeHoachDinhKy: ['kehoach', 2],
    DongHoNuoc: ['donghonuoc', 2], VuonUom: ['vuonuom', 2], VuonUomNoiThat: ['noibo', 2],
    VeSinhBien: ['noibo', 2], KiemTraBien: ['noibo', 2], VuonRau: ['noibo', 2], ThuHoach: ['noibo', 2], CayNoiThat: ['noibo', 2],
    RacHuuCo: ['noibo', 2], PhanCompost: ['noibo', 2], MaySangCat: ['noibo', 2],
    Phieu: ['phieu', 3], PhieuLichSu: ['phieu', 3], DichHai: ['phieu', 2], DichHaiCapNhat: ['phieu', 2], SoTrongCay: ['phieu', 2], BatThuong: ['phieu', 2],
    NhatKyPhunBon: ['phunbon', 2], NhatKyPhunBonChiTiet: ['phunbon', 2], DeXuatThuoc: ['phunbon', 2], CongThucPha: ['phunbon', 3],
    DuAn: ['duan', 3], DuAnGiaiDoan: ['duan', 3], DuAnVatTu: ['duan', 3], DuAnTienDo: ['duan', 2],
    SuKien: ['sukien', 3], KeHoachTuan: ['kehoach', 2], TuanTra: ['tuantra', 3],
    ChamDiem: ['homnay', 3], KyCham: ['homnay', 3], CanhBaoBao: ['homnay', 3], ViecLapLai: ['homnay', 3],
    VanChuyen: ['dinhky', 3], ViecPhatSinh: ['homnay', 2], BanGiao: ['noibo', 2], Hop: ['homnay', 3], DaoTao: ['homnay', 3], ThuVienSOP: ['homnay', 3],
    CongNhanDangKy: ['congnhan', 2], PhanQuyen: ['danhmuc', 3], UyQuyen: ['danhmuc', 3], ThoiTiet: ['homnay', 1], NhatKyThayDoi: ['homnay', 3],
  };
  /* cột tự điền: người, giờ */
  const COT_NGUOI = ['Người thêm', 'Người ghi', 'Người tạo', 'Người tick', 'Người phun', 'Người báo', 'Người chấm', 'Người đọc', 'Người đăng ký', 'Người đề xuất', 'Người lập', 'Người phát hiện', 'Người tuần tra', 'Người kích hoạt', 'Người'];
  const COT_GIO = ['Giờ thêm', 'Giờ ghi', 'Giờ tạo', 'Giờ tick', 'Giờ đăng ký', 'Thời điểm', 'Ngày giờ', 'Kích hoạt lúc', 'Cập nhật gần nhất'];
  const laDuyet = (doi) => Object.keys(doi).some((k) => ['Khóa', 'Người duyệt', 'Giờ duyệt'].includes(k) || String(doi[k]) === 'Đã duyệt');
  const MA_SO = { ViecPhatSinh: ['Mã PS', 'PS'], Hop: ['Mã họp', 'H'], DaoTao: ['Mã ĐT', 'ĐT'], ThuVienSOP: ['Mã SOP', 'SOP'], Phieu: ['Mã phiếu', 'P'], DichHai: ['Mã DH', 'DH'], NhatKyPhunBon: ['Mã NK', 'NK'], SuKien: ['Mã SK', 'SK'], DuAn: ['Mã DA', 'DA'],
    TuanTra: ['Mã tuần tra', 'TT'], ViecLapLai: ['Mã LL', 'LL'], CongNhanDangKy: ['Mã ĐK', 'ĐK'], DeXuatThuoc: ['Mã ĐX', 'ĐX'], KeHoachTuan: ['Mã KHT', 'KT'],
    KeHoachDinhKy: ['Mã KH', 'KH'], CongThucPha: ['Mã CT', 'CT'], PhieuSuaCong: ['Mã phiếu', 'SC'], CanhBaoBao: ['Mã đợt', 'BAO'] };

  /* ---------- Chế độ thật ---------- */
  /* Mất sóng vẫn lưu: lệnh ghi được xếp hàng trên máy (mỗi lệnh một mã), tự gửi lại khi có mạng; máy chủ bỏ qua mã đã nhận */
  const GHI = ['ghi', 'ghiNhieu', 'thayNhom', 'sua', 'dinhKy.luu', 'phieu.tao', 'phieu.chuyen', 'diemDanh.gui', 'diemDanh.tuDiem', 'diemDanh.huyTuDiem', 'vanChuyen.gui'];
  const hang = () => LS.get('hang', []);
  /* 01/12 · Giảm tải máy chủ: mỗi máy chỉ gửi tối đa 4 yêu cầu cùng lúc (máy chủ Google chỉ chịu ~30 việc cùng lúc cho cả đội) */
  const DUONG = { dang: 0, cho: [] };
  const xinLuot = () => new Promise((ok) => { if (DUONG.dang < 4) { DUONG.dang++; ok(); } else DUONG.cho.push(ok); });
  const traLuot = () => { const n = DUONG.cho.shift(); if (n) n(); else DUONG.dang--; };
  async function guiMot(action, body, cid) {
    await xinLuot();
    try {
      const res = await fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ action, token: LS.get('token'), cid }, body || {})) });
      return await res.json();
    } finally { traLuot(); }
  }
  /* 01/12 · Gộp đọc: các lần đọc cùng lúc của một màn hình được gộp lại (mỗi yêu cầu tối đa 8 bảng),
     bảng trùng chỉ đọc một lần; kết quả giữ trong bộ nhớ 20 giây (không lưu xuống máy, tắt app là mất) */
  const NHO = new Map(); const GOM = { ds: [], hen: 0 };
  async function docGom(ds) {
    if (typeof napCho === 'function') await napCho();
    const kq = await Promise.all(ds.map((x) => docMot(x)));
    const o = {}; ds.forEach((x, i) => { o[x.ten || x.bang] = kq[i]; if (!x.loc && Array.isArray(kq[i])) BAN_DOC[x.bang] = kq[i]; else if (Array.isArray(kq[i])) BAN_DOC[x.bang] = (BAN_DOC[x.bang] || []).concat(kq[i]).slice(-3000); });
    return phuLen(o, ds);
  }
  const hoiMay = (x) => new Promise((ok, loi) => { GOM.ds.push({ x, ok, loi }); if (!GOM.hen) GOM.hen = setTimeout(guiGom, 30); });
  function docMot(x) { // 02/12: có bản đã lưu trên máy (IndexedDB) thì hiện ngay rồi cập nhật ngầm
    const k = JSON.stringify([x.bang, x.loc || null, x.gioiHan || null, x.cot || null]); const kk = toi() + '|' + k;
    const c = NHO.get(k); if (c && Date.now() - c.t < 20000) return c.p.then((r) => JSON.parse(JSON.stringify(r)));
    const moi = () => { const p = hoiMay(x); NHO.set(k, { t: Date.now(), p }); p.then((d) => { if (coIDB) IDB.dat('nho', { k: kk, t: Date.now(), d }).catch(() => {}); }, () => NHO.delete(k)); return p; };
    if (x.moi) return moi().then((r) => JSON.parse(JSON.stringify(r))); // 03/12: báo cáo, ảnh gửi nhóm… cần số mới nhất, không dùng bản đã lưu
    const p = (coIDB && !API.thu() ? IDB.lay('nho', kk).catch(() => null) : Promise.resolve(null)).then((cu) => {
      if (!cu) return moi();
      /* 03/12: bản đã lưu quá 5 phút mà đang có mạng → chờ bản mới (tối đa 5 giây) thay vì hiện số cũ */
      if (Date.now() - cu.t > 300000 && navigator.onLine) { const m2 = moi(); return Promise.race([m2, new Promise((ok) => setTimeout(() => ok(null), 5000))]).then((d) => { if (d) return d; m2.then((d2) => { if (JSON.stringify(d2) !== JSON.stringify(cu.d)) veLai(); }, () => {}); return cu.d; }, () => cu.d); }
      if (Date.now() - cu.t > 30000) moi().then((d) => { if (JSON.stringify(d) !== JSON.stringify(cu.d)) veLai(); }, () => {}); // làm mới ngầm
      else NHO.set(k, { t: cu.t, p: Promise.resolve(cu.d) });
      return cu.d;
    });
    return p.then((r) => JSON.parse(JSON.stringify(r)));
  }
  function guiGom() {
    const ds = GOM.ds; GOM.ds = []; GOM.hen = 0;
    // mỗi nhóm tối đa 8 bảng, không trùng tên bảng (máy chủ lọc quyền riêng tư theo tên bảng nên giữ nguyên tên)
    const cacNhom = [];
    ds.forEach((y) => { let g = cacNhom.find((n) => n.length < 8 && !n.some((z) => z.x.bang === y.x.bang)); if (!g) { g = []; cacNhom.push(g); } g.push(y); });
    const gui = (nhom, lan) => goiThat('docNhieu', { ds: nhom.map((y) => { const o = Object.assign({}, y.x); delete o.ten; delete o.moi; return o; }) })
      .then((kq) => nhom.forEach((y) => y.ok((kq && kq[y.x.bang]) || [])))
      .catch((e) => { const mang = /mạng|bận|phản hồi/i.test(e.message || '');
        if (mang && (lan || 0) < 3) setTimeout(() => gui(nhom, (lan || 0) + 1), 1500 * Math.pow(2, lan || 0)); // rớt mạng: tự thử lại 1,5s → 3s → 6s
        else if (nhom.length > 1 && !mang) nhom.forEach((y) => gui([y], 0)); else nhom.forEach((y) => y.loi(e)); }); // một bảng không có quyền → đọc riêng từng bảng
    cacNhom.forEach(gui);
  }
  async function goiThat(action, body) {
    if (!LS.get('token') && LS.get('khach_ma')) { const r = await (await fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'khach.vao', ma: LS.get('khach_ma') }) })).json();
      if (!r.ok) { LS.del('khach_ma'); throw new Error(r.loi || 'Link khách không dùng được'); } LS.set('token', r.data.token); }
    const cid = GHI.includes(action) ? 'C' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) : '';
    if (cid && !coIDB && hang().length) { await API.guiHang(); }
    let j;
    try { j = await guiMot(action, body, cid); }
    catch (e) {
      if (!cid) throw new Error(navigator.onLine === false ? 'Điện thoại đang mất mạng. Thử lại khi có sóng.' : 'Máy chủ đang bận, chưa phản hồi. Thử lại sau ít phút.');
      if (coIDB) { await xepHang(action, body); } else { LS.set('hang', hang().concat([{ cid, action, body, luc: bayGio() }])); } API.baoHang();
      window.dispatchEvent(new CustomEvent('gl-hang'));
      return action === 'ghiNhieu' ? (body.dong || []) : Object.assign({ xepHang: true }, body.dong || {});
    }
    if (!j.ok) {
      if (j.loi === 'HET_PHIEN') { LS.del('token'); if (!LS.get('khach_ma')) location.reload(); else return goiThat(action, body); }
      throw new Error(j.loi || 'Lỗi không rõ');
    }
    if (j.hoan && !(body && body.imLang)) window.dispatchEvent(new CustomEvent('gl-hoan', { detail: j.hoan }));
    return j.data;
  }

  /* ---------- Chế độ chạy thử ---------- */
  const CAP = { 'Không thấy': 0, 'Xem': 1, 'Ghi': 2, 'Duyệt': 3 };
  const MAC_DINH = { // [Tổ trưởng, Quản lý nhà thầu, Nhân viên nội bộ, Trưởng bộ phận] – giống PhanQuyenMacDinh
    homnay: ['Ghi', 'Xem', 'Ghi', 'Duyệt'], diemdanh: ['Ghi', 'Ghi', 'Không thấy', 'Duyệt'], congnhan: ['Xem', 'Ghi', 'Không thấy', 'Duyệt'],
    dinhky: ['Ghi', 'Xem', 'Không thấy', 'Duyệt'], noibo: ['Không thấy', 'Không thấy', 'Ghi', 'Duyệt'],
    vuonuom: ['Ghi|Xem', 'Xem', 'Không thấy', 'Duyệt'], donghonuoc: ['Ghi|Không thấy', 'Xem', 'Không thấy', 'Duyệt'],
    phieu: ['Ghi', 'Ghi', 'Ghi', 'Duyệt'], phunbon: ['Ghi', 'Ghi', 'Ghi', 'Duyệt'], duan: ['Ghi', 'Xem', 'Ghi', 'Duyệt'],
    sukien: ['Ghi', 'Xem', 'Ghi', 'Duyệt'], kehoach: ['Ghi', 'Ghi', 'Ghi', 'Duyệt'], tuantra: ['Xem', 'Không thấy', 'Không thấy', 'Duyệt'],
    ai: ['Ghi', 'Không thấy', 'Ghi', 'Duyệt'], baocao: ['Không thấy', 'Xem', 'Không thấy', 'Duyệt'], danhmuc: ['Không thấy', 'Không thấy', 'Không thấy', 'Duyệt'],
  };
  const NHOM_COT = { 'Tổ trưởng': 0, 'Quản lý nhà thầu': 1, 'Nhân viên nội bộ': 2, 'Trưởng bộ phận': 3 };
  const NGUOI_THU = [
    { ten: 'Lê Vũ', nhom: 'Trưởng bộ phận', vaiTro: 'Trưởng bộ phận cảnh quan', doi: '', gmail: 'levule15101994@gmail.com' },
    { ten: 'Phan Văn Thìn', nhom: 'Tổ trưởng', vaiTro: 'Tổ trưởng đội cơ động', doi: 'Đội cơ động', gmail: 'thin@vd' },
    { ten: 'Phạm Nhật Trường', nhom: 'Tổ trưởng', vaiTro: 'Tổ trưởng đội khu vực', doi: 'Đội khu vực', gmail: 'truong@vd' },
    { ten: 'Mai Hòa Pháp', nhom: 'Quản lý nhà thầu', vaiTro: 'Quản lý nhà thầu', doi: '', gmail: 'maihoaphap1994@gmail.com' },
    { ten: 'Nguyễn Tấn Hiệp', nhom: 'Nhân viên nội bộ', vaiTro: 'Nhân viên nội bộ', doi: '', gmail: 'hiepnguyen97979@gmail.com' },
    { ten: 'Lê Hửu Nghị', nhom: 'Nhân viên nội bộ', vaiTro: 'Nhân viên nội bộ', doi: '', gmail: 'lehuunghinghi070@gmail.com' },
  ];
  function quyenThu(u) {
    const q = {}; const c = NHOM_COT[u.nhom];
    Object.keys(MAC_DINH).forEach((k) => {
      let v = MAC_DINH[k][c];
      if (v.includes('|')) v = u.ten.endsWith('Trường') ? v.split('|')[0] : v.split('|')[1];
      q[k] = CAP[v];
    });
    // chỉnh riêng + ủy quyền (bảng PhanQuyen, UyQuyen)
    const PH = { 'Hôm nay / Lịch': 'homnay' };
    tb('PhanQuyen').forEach((r) => {
      const ap = String(r['Áp cho (nhóm hoặc Gmail)']).trim();
      if (ap !== u.nhom && ap.toLowerCase() !== u.gmail && ap !== u.ten) return;
      const k = PH[r['Phân hệ']] || r['Phân hệ']; if (k in q) q[k] = CAP[r['Cấp (Không thấy/Xem/Ghi/Duyệt)']] || 0;
    });
    const hn = ngay();
    tb('UyQuyen').forEach((r) => {
      if (r['Người nhận'] !== u.ten || r['Từ ngày'] > hn || r['Đến ngày'] < hn) return;
      const k = r['Phân hệ']; if (k in q) q[k] = Math.max(q[k], CAP[r['Cấp']] || 0);
    });
    if (!u._thay) tb('UyQuyen').forEach((r) => { /* 28/12: tổ trưởng thay ca */
      if (r['Phân hệ'] !== 'Thay ca' || r['Người nhận'] !== u.ten || r['Từ ngày'] > hn || r['Đến ngày'] < hn || r['Đang hiệu lực'] === 'Không') return;
      const g = NGUOI_THU.find((x) => x.ten === r['Người được thay']); if (!g) return;
      const tq = quyenThu(Object.assign({}, g, { _thay: true })); Object.keys(tq).forEach((k) => { q[k] = Math.max(q[k] || 0, tq[k] || 0); }); });
    return q;
  }
  const HAN_GIO = { 'Khẩn cấp': 2, 'Cao': 24, 'Trung bình': 72, 'Thấp': 168 };
  let DM = null;
  async function dm() { if (!DM) DM = await (await fetch('js/demo-data.json')).json(); return DM; }
  const tb = (k) => LS.get('tb_' + k, []);
  const luuTb = (k, v) => LS.set('tb_' + k, v);
  function can(u, ph, cap) { if ((u.quyen[ph] || 0) < cap) throw new Error('Anh/chị chưa có quyền này'); }
  function quyenBang(u, bang, cap, hd) {
    const b = BANG[bang]; if (!b) throw new Error('Không có bảng ' + bang);
    if (bang === 'DuAnTienDo' && cap === 2 && (u.quyen.duan || 0) >= 2) return; // ghi tiến độ
    if (bang === 'SuKien' && hd === 'sua' && cap === 2 && (u.quyen.sukien || 0) >= 2) return; // thêm ảnh sự kiện
    if (cap >= 2 && u.nhom === 'Quản lý nhà thầu' && (API.NHA_THAU_GHI || []).includes(bang)) return; // anh Pháp cập nhật báo cáo tuần, kế hoạch tuần
    if (cap >= 2) cap = Math.max(cap, b[1]); // ghi: theo mức tối thiểu của bảng
    can(u, b[0], cap);
  }
  /* ảnh bắt buộc cho mọi đầu việc (mục 18) – máy chủ cũng chặn; ngoại lệ: checklist Vị Garden (VuonRau) */
  const COT_ANH = { Tuoi: 'Ảnh', ViecHangNgay: 'Ảnh', VeSinhBien: 'Ảnh', KiemTraBien: 'Ảnh', CayNoiThat: 'Ảnh', PhanCompost: 'Ảnh', VuonUom: 'Ảnh', VuonUomNoiThat: 'Ảnh', DongHoNuoc: 'Ảnh', ThuHoach: 'Ảnh cân', NhatKyPhunBon: 'Ảnh', SoTrongCay: 'Ảnh', TuiThuocDua: 'Ảnh', BaoTriMay: 'Ảnh', DichHai: 'Ảnh', BatThuong: 'Ảnh' };
  function canAnh(bang, dong) {
    const c = COT_ANH[bang]; if (!c || !dong.length) return;
    if (dong.every((x) => x['Nhập bổ sung'] === 'Trưởng bộ phận nhập thay')) return; // 0.18: Trưởng bộ phận nhập thay ngày cũ, ảnh không bắt buộc
    if (bang === 'TuiThuocDua' && dong.every((x) => x['Loại dòng'] === 'Cây')) return;
    if (bang === 'DongHoNuoc' && dong.every((x) => ['Không bơm', 'Đầu kỳ'].includes(x['Trạng thái']) || !!x['Nhập bổ sung'])) return; // mục 94 · NC12: đầu kỳ, bổ sung ngày cũ (TBP) không bắt ảnh, ghi rõ "Chưa có ảnh minh chứng"
    if (bang === 'MaySangCat' && dong.every((x) => x['Loại'] === 'Không sàng' || x['Bảo trì'] === 'Đọc đồng hồ giờ' || x['Bảo trì'] === 'Đổ xăng')) return; // mục 73
    const co = (x) => { const v = x[c] != null ? x[c] : x['Ảnh']; return Array.isArray(v) ? v.length > 0 : !!String(v || '').trim(); };
    if (!dong.some(co)) throw new Error('Cần ít nhất 1 ảnh hiện trường cho việc này');
  }
  function maMoi(bang) {
    const m = MA_SO[bang]; if (!m) return null;
    const d = new Date(); const ds = tb(bang);
    const tien = m[1] + String(d.getFullYear()).slice(2) + z(d.getMonth() + 1) + z(d.getDate()) + '-';
    const n = ds.filter((r) => String(r[m[0]] || '').startsWith(tien)).length + 1;
    return [m[0], tien + String(n).padStart(3, '0')];
  }
  function dien(u, bang, dong) {
    const r = Object.assign({}, dong);
    COT_NGUOI.forEach((c) => { if (c in r && !r[c]) r[c] = u.ten; });
    COT_GIO.forEach((c) => { if (c in r && !r[c]) r[c] = bayGio(); });
    if (!COT_GIO.some((c) => c in r) && !('Giờ' in r)) r['Giờ ghi'] = bayGio(); // 0.4.9 mục 150
    if ('Ngày' in r && !r['Ngày']) r['Ngày'] = ngay();
    const m = maMoi(bang); if (m && !r[m[0]]) r[m[0]] = m[1];
    Object.keys(r).forEach((k) => { if (r[k] == null) r[k] = ''; else if (Array.isArray(r[k])) r[k] = r[k].join(' | '); else r[k] = String(r[k]); });
    return r;
  }
  const khop = (r, loc) => !loc || Object.keys(loc).every((k) => {
    const v = loc[k];
    if (Array.isArray(v)) return v.includes(r[k]);
    if (v && typeof v === 'object') return (v.tu == null || r[k] >= v.tu) && (v.den == null || r[k] <= v.den);
    return r[k] === v;
  });

  /* hoàn tác 10 giây: lưu cách khôi phục, trả mã */
  let HOAN = null;
  function nhoHoan(u, info) { const t = 'H' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); const all = LS.get('hoan', {}); Object.keys(all).forEach((k) => { if (Date.now() - all[k].luc > 6e5) delete all[k]; }); all[t] = Object.assign({ ai: u.ten, luc: Date.now() }, info); LS.set('hoan', all); HOAN = t; return t; }
  const DOI_TT = (r) => r['Trạng thái'] || 'Xong';
  const THU = {
    async hoanTac(u, r) {
      const all = LS.get('hoan', {}); const h = all[r.ma];
      if (!h || h.ai !== u.ten) throw new Error('Không hoàn tác được nữa (quá thời gian).');
      if (Date.now() - h.luc > 120000) throw new Error('Đã quá thời gian hoàn tác.');
      (h.xoa || []).forEach((x) => { luuTb(x.bang, tb(x.bang).filter((y) => !khop(y, x.khoa))); });
      if (h.them) luuTb(h.them.bang, tb(h.them.bang).concat(h.them.dong));
      (h.khoi || []).forEach((x) => { const ds = tb(x.bang); ds.forEach((y) => { if (khop(y, x.khoa)) Object.assign(y, x.cu); }); luuTb(x.bang, ds); });
      delete all[r.ma]; LS.set('hoan', all); return { ok: true };
    },
    async 'vanChuyen.gui'(u, r) {
      can(u, 'dinhky', 2); const hn = ngay(); const doi = r.doi || u.doi || 'Chung';
      const cu = tb('VanChuyen').filter((x) => x['Ngày'] === hn && x['Đội'] === doi);
      if (cu.length && (u.quyen.homnay || 0) < 3) throw new Error('Hôm nay ' + doi + ' đã gửi lúc ' + cu[0]['Giờ ghi'].slice(11, 16) + '. Cần sửa thì báo Trưởng bộ phận.');
      if ((r.anh || []).length < 2 && (u.quyen.homnay || 0) < 3) throw new Error('Cần ít nhất 2 ảnh của vài chuyến trong ngày');
      const gio = bayGio(); const ds = tb('VanChuyen').filter((x) => !(x['Ngày'] === hn && x['Đội'] === doi));
      const moi = r.ds.filter((x) => +x.n > 0).map((x, i) => ({ 'Ngày': hn, 'Đội': doi, 'Loại hàng': x.loai, 'Nhóm': /rác cắt tỉa/i.test(x.loai) ? 'Rác cắt tỉa' : 'Khác', 'Số chuyến': String(x.n), 'Mã DA': r.maDA || '', 'Ghi chú': r.ghiChu || '', 'Ảnh': i === 0 ? (r.anh || []).join(' | ') : '', 'Người ghi': u.ten, 'Giờ ghi': gio }));
      luuTb('VanChuyen', ds.concat(moi)); return { n: moi.length };
    },
    async 'danhMuc.lamMoi'(u) { can(u, 'homnay', 3); return { n: 0 }; },
    async 'congNhan.sua'(u, r) {
      can(u, 'congnhan', 3); const d = await dm(); const sua = tb('CongNhanSua');
      const goc = d.congnhan.find((x) => x.ma === r.ma) || {}; const cu = Object.assign({}, goc, sua.find((x) => x.ma === r.ma) || {});
      let ma = r.ma;
      if (!ma) { const tat = d.congnhan.concat(sua); ma = 'CN' + String(Math.max(...tat.map((y) => +String(y.ma).slice(2) || 0)) + 1).padStart(2, '0'); }
      const moi = Object.assign({ tt: 'Đang làm' }, cu, r.doi, { ma });
      luuTb('CongNhanSua', sua.filter((x) => x.ma !== ma).concat([moi]));
      const nk = tb('NhatKyThayDoi'); Object.keys(r.doi).forEach((k) => { if (String(cu[k] || '') !== String(r.doi[k])) nk.push({ 'Thời điểm': bayGio(), 'Người': u.ten, 'Trang': 'CongNhan', 'Mã bản ghi': ma, 'Trường': k, 'Giá trị cũ': cu[k] || '', 'Giá trị mới': r.doi[k], 'Lý do': r.lyDo || (r.ma ? 'Trưởng bộ phận sửa' : 'Thêm mới') }); });
      luuTb('NhatKyThayDoi', nk); return { ma };
    },
    async khoiDong(u) {
      const d = await dm();
      const sua = tb('CongNhanSua'); const cn = d.congnhan.map((x) => Object.assign({}, x, (sua.find((y) => y.ma === x.ma) || {}))).concat(sua.filter((y) => !d.congnhan.some((x) => x.ma === y.ma)));
      const dx = tb('DeXuatThuoc').filter((x) => x['Trạng thái (Chờ duyệt/Đã duyệt/Từ chối)'] !== 'Từ chối').map((x) => ({ ma: x['Mã ĐX'], ten: x['Tên thuốc/phân'], nhom: x['Loại'], dvt: '', cachLy: +x['Cách ly đề xuất (ngày)'] || 14,
        tt: x['Trạng thái (Chờ duyệt/Đã duyệt/Từ chối)'] === 'Đã duyệt' ? 'Đang dùng' : 'Chờ duyệt', khongPha: x['Không pha chung với'] || '' }));
      const tcR = tb('UyQuyen').filter((x) => x['Phân hệ'] === 'Thay ca' && x['Người nhận'] === u.ten && x['Đang hiệu lực'] !== 'Không' && x['Từ ngày'] <= ngay() && x['Đến ngày'] >= ngay()).pop();
      if (tcR) u = Object.assign({}, u, { thayCa: { nguoi: tcR['Người được thay'], doi: tcR['Đội'], den: tcR['Đến ngày'] } });
      return Object.assign({}, d, { user: u, ky: ky(ngay()), congnhan: (u.quyen.diemdanh || u.quyen.congnhan || u.quyen.baocao || u.quyen.homnay >= 3) ? cn : [],
        thuoc: d.thuoc.concat(dx), hangrao: d.hangrao.concat(tb('HangRaoThem')), congThuc: tb('CongThucPha'), nguoi: NGUOI_THU.map((n) => ({ ten: n.ten, nhom: n.nhom, doi: n.doi, gmail: n.gmail })), coThoiTiet: false, coAI: false });
    },
    async 'congNhan.duyet'(u, r) {
      can(u, 'congnhan', 3);
      const dk = tb('CongNhanDangKy'); const x = dk.find((y) => y['Mã ĐK'] === r.ma); if (!x) throw new Error('Không thấy đăng ký');
      x['Trạng thái duyệt'] = r.dongY ? 'Đã duyệt' : 'Từ chối'; x['Người duyệt'] = u.ten; x['Giờ duyệt'] = bayGio(); luuTb('CongNhanDangKy', dk);
      if (!r.dongY) return { ok: true };
      const d = await dm(); const sua = tb('CongNhanSua'); const loai = x['Loại (Mới/Thay đổi/Nghỉ việc)'];
      let ma = x['Mã CN'];
      if (loai === 'Mới') { const tat = d.congnhan.concat(sua); ma = 'CN' + String(Math.max(...tat.map((y) => +String(y.ma).slice(2) || 0)) + 1).padStart(2, '0'); }
      const cu = sua.find((y) => y.ma === ma) || {}; const goc = d.congnhan.find((y) => y.ma === ma) || {};
      const moi = Object.assign({ ma, ten: x['Họ và tên'], tt: 'Đang làm' }, goc, cu);
      if (x['Đội']) moi.doi = x['Đội']; if (x['Chức danh']) moi.cd = x['Chức danh']; if (x['Khu vực phụ trách']) moi.kv = x['Khu vực phụ trách']; if (x['Số điện thoại']) moi.sdt = x['Số điện thoại'];
      if (loai === 'Nghỉ việc') moi.tt = 'Đã nghỉ';
      luuTb('CongNhanSua', sua.filter((y) => y.ma !== ma).concat([moi]));
      return { ok: true, ma };
    },
    /* ---- chung ---- */
    async docNhieu(u, r) {
      const out = {};
      r.ds.forEach((x) => { quyenBang(u, x.bang, 1); let rows = tb(x.bang).filter((y) => khop(y, x.loc)); if (x.gioiHan) rows = rows.slice(-x.gioiHan); out[x.ten || x.bang] = rows; });
      return out;
    },
    async thayNhom(u, r) { // thay toàn bộ nhóm dòng khớp khóa (vd: người của một khu phụ trách)
      quyenBang(u, r.bang, 3); const ds = tb(r.bang).filter((x) => !khop(x, r.khoa)); const moi = r.dong.map((x) => dien(u, r.bang, x));
      luuTb(r.bang, ds.concat(moi)); return { n: moi.length };
    },
    async ghi(u, r, noiBo) {
      if (!noiBo) quyenBang(u, r.bang, 2);
      if (!noiBo) canAnh(r.bang, [r.dong]);
      const ds = tb(r.bang); const dong = dien(u, r.bang, r.dong); ds.push(dong); luuTb(r.bang, ds);
      if (!noiBo) nhoHoan(u, { xoa: [{ bang: r.bang, khoa: dong }] }); return dong;
    },
    async ghiNhieu(u, r) { // ghi nhiều dòng; r.thay = các cột khóa → xóa dòng cũ trùng khóa trước khi ghi
      quyenBang(u, r.bang, 2); canAnh(r.bang, r.dong);
      let ds = tb(r.bang); const moi = r.dong.map((x) => dien(u, r.bang, x));
      const bo = r.thay ? ds.filter((o) => moi.some((n) => r.thay.every((k) => o[k] === n[k]))) : [];
      if (r.thay) ds = ds.filter((o) => !bo.includes(o));
      luuTb(r.bang, ds.concat(moi)); nhoHoan(u, { xoa: moi.map((x) => ({ bang: r.bang, khoa: x })), them: bo.length ? { bang: r.bang, dong: bo } : null }); return moi;
    },
    async sua(u, r) {
      quyenBang(u, r.bang, laDuyet(r.doi) ? 3 : 2, 'sua');
      const ds = tb(r.bang); let n = 0;
      ds.forEach((x) => { if (khop(x, r.khoa)) { Object.keys(r.doi).forEach((k) => { x[k] = String(r.doi[k] == null ? '' : r.doi[k]); }); n++; } });
      luuTb(r.bang, ds);
      if (r.bang !== 'NhatKyThayDoi' && r.lyDo) { const nk = tb('NhatKyThayDoi'); nk.push(dien(u, 'NhatKyThayDoi', { 'Thời điểm': '', 'Người': '', 'Trang': r.bang, 'Mã bản ghi': JSON.stringify(r.khoa), 'Trường': Object.keys(r.doi).join(', '), 'Giá trị mới': Object.values(r.doi).join(', '), 'Lý do': r.lyDo })); luuTb('NhatKyThayDoi', nk); }
      return { n };
    },
    async xoa(u, r) { // chỉ xóa dòng của chính mình trong hôm nay (đánh nhầm); Trưởng bộ phận xóa được mọi dòng
      quyenBang(u, r.bang, 2);
      const ds = tb(r.bang); const hn = ngay(); let n = 0;
      const giu = ds.filter((x) => {
        if (!khop(x, r.khoa)) return true;
        const cua = COT_NGUOI.some((c) => x[c] === u.ten) && Object.keys(x).some((k) => String(x[k]).startsWith(hn));
        if (u.quyen.homnay >= 3 || cua) { n++; return false; } return true;
      });
      if (!n) throw new Error('Chỉ xóa được dòng do mình ghi trong hôm nay.');
      luuTb(r.bang, giu); return { n };
    },
    /* ---- điểm danh ---- */
    async 'diemDanh.gui'(u, r) {
      if (u.nhom === 'Quản lý nhà thầu') throw new Error('Anh Pháp chỉ tự điểm danh cho mình');
      return ghiDD(u, r);
    },
    async 'diemDanh.tuDiem'(u, r) {
      const d = await dm(); const cn = d.congnhan.find((x) => x.ten === u.ten);
      if (!cn) throw new Error('Không có tên trong danh sách công nhân');
      if (r.buoi === 'Chiều' && bayGio().slice(11, 16) < '13:00') throw new Error('Điểm danh buổi chiều mở từ 13:00.');
      return ghiDD(u, { ngay: ngay(), buoi: r.buoi, doi: 'Quản lý nhà thầu', ds: [{ ma: cn.ma, tt: 'Có mặt' }] });
    },
    async 'diemDanh.huyTuDiem'(u, r) {
      const d = await dm(); const cn = d.congnhan.find((x) => x.ten === u.ten); if (!cn) throw new Error('Không có tên trong danh sách công nhân');
      const hn = ngay(); if (tb('DuyetCong').some((x) => x['Ngày'] === hn && x['Buổi'] === r.buoi && x['Đội'] === 'Quản lý nhà thầu' && x['Khóa'] === 'Có')) throw new Error('Trưởng bộ phận đã duyệt buổi này, không hủy được.');
      luuTb('DiemDanh', tb('DiemDanh').filter((x) => !(x['Ngày'] === hn && x['Buổi'] === r.buoi && x['Mã CN'] === cn.ma)));
      luuTb('DuyetCong', tb('DuyetCong').filter((x) => !(x['Ngày'] === hn && x['Buổi'] === r.buoi && x['Đội'] === 'Quản lý nhà thầu'))); return { ok: true };
    },
    async 'diemDanh.duyet'(u, r) {
      can(u, 'diemdanh', 3);
      const loc = (x) => x['Ngày'] === r.ngay && x['Buổi'] === r.buoi && (!r.doi || x['Đội'] === r.doi);
      const coAnh = (x) => x['Đội'] === 'Quản lý nhà thầu' || !!String(x['Ảnh tập thể'] || '').trim();
      const du = tb('DuyetCong'); const chon = du.filter((x) => loc(x) && x['Khóa'] !== 'Có');
      if (!chon.length) throw new Error(r.doi ? 'Chưa có điểm danh của ' + r.doi + ' buổi này' : 'Không có buổi nào chờ duyệt');
      const duoc = chon.filter(coAnh); const bo = chon.filter((x) => !coAnh(x));
      if (!duoc.length) throw new Error('Chưa có ảnh tập thể, chưa duyệt được: ' + bo.map((x) => x['Đội']).join(', '));
      const doiDuoc = duoc.map((x) => x['Đội']); const gio = bayGio();
      duoc.forEach((x) => Object.assign(x, { 'Người duyệt': u.ten, 'Giờ duyệt': gio, 'Khóa': 'Có' })); luuTb('DuyetCong', du);
      const dd = tb('DiemDanh'); dd.forEach((x) => { if (loc(x) && doiDuoc.includes(x['Đội'])) x['Trạng thái duyệt'] = 'Đã duyệt'; }); luuTb('DiemDanh', dd);
      return { ok: true, doi: doiDuoc, boQua: bo.map((x) => x['Đội']) };
    },
    /* ---- định kỳ: lưu nhiều vị trí + ảnh một lần ---- */
    async 'dinhKy.luu'(u, r) {
      can(u, 'dinhky', 2);
      if ((!r.anh || !r.anh.length) && !(r.trangThai === 'Đang làm' && r.tuKeHoach)) throw new Error('Cần ít nhất 1 ảnh hiện trường'); // mục 86: giao việc sáng → Đang làm, ảnh chụp lúc xong
      r.anh = r.anh || [];
      const tt = r.trangThai === 'Đang làm' ? 'Đang làm' : 'Xong';
      const t = tb('TickDinhKy'); const hn = ngay(); const k = ky(hn).ten; const gio = bayGio(); const hoan = { xoa: [], khoi: [] };
      r.ds.forEach((x) => {
        const mo = t.find((y) => y['Mã việc'] === r.viec && y['Mã vị trí'] === x.vt && y['Trạng thái'] === 'Đang làm');
        if (mo) {
          if (tt === 'Đang làm') return;
          const khoa = { 'Mã việc': r.viec, 'Mã vị trí': x.vt, 'Bắt đầu': mo['Bắt đầu'], 'Trạng thái': 'Đang làm' };
          hoan.khoi.push({ bang: 'TickDinhKy', khoa: { 'Mã việc': r.viec, 'Mã vị trí': x.vt, 'Bắt đầu': mo['Bắt đầu'], 'Ngày xong': hn }, cu: { 'Trạng thái': 'Đang làm', 'Ngày xong': '', 'Số ngày': '', 'Kỳ': mo['Kỳ'] } });
          if (r.mucDich || x.md) mo['Mục đích phun'] = x.md || r.mucDich;
          Object.assign(mo, { 'Trạng thái': 'Xong', 'Ngày xong': hn, 'Kỳ': k, 'Số ngày': String(Math.round((new Date(hn) - new Date(mo['Bắt đầu'])) / 864e5) + 1), 'Người tick': u.ten, 'Giờ tick': gio, 'Ghi chú': [mo['Ghi chú'], r.ghiChu].filter(Boolean).join(' · ') });
          return void khoa;
        }
        const kx = r.kyBu && (r.kyBu.ds || []).includes(x.vt) && !t.some((y) => y['Kỳ'] === r.kyBu.ten && y['Mã việc'] === r.viec && y['Mã vị trí'] === x.vt && DOI_TT(y) === 'Xong') ? r.kyBu.ten : k; // làm dồn: tính cho kỳ cũ trước
        const truoc = t.filter((y) => y['Kỳ'] === kx && y['Mã việc'] === r.viec && y['Mã vị trí'] === x.vt && DOI_TT(y) === 'Xong').length;
        if (truoc && !x.lyDo) throw new Error('Vị trí ' + x.vt + ' đã làm trong kỳ. Chọn lý do làm thêm.');
        t.push({ 'Ngày': hn, 'Kỳ': kx, 'Làm dồn': kx !== k ? 'Có' : '', 'Mã việc': r.viec, 'Mã vị trí': x.vt, 'Mã KH': '', 'Lần': String(truoc + 1), 'Lý do làm thêm': x.lyDo || '', 'Mục đích phun': x.md || r.mucDich || '', 'Mã dịch hại': r.maDH || '', 'Người tick': u.ten, 'Giờ tick': gio, 'Ghi chú': r.ghiChu || '',
          'Trạng thái': tt, 'Bắt đầu': hn, 'Ngày xong': tt === 'Xong' ? hn : '', 'Số ngày': tt === 'Xong' ? '1' : '', 'Mã NK': r.maNK || '' });
        hoan.xoa.push({ bang: 'TickDinhKy', khoa: { 'Mã việc': r.viec, 'Mã vị trí': x.vt, 'Giờ tick': gio } });
      });
      luuTb('TickDinhKy', t);
      const a = tb('AnhNgay');
      r.anh.forEach((x) => a.push({ 'Ngày': hn, 'Mã việc': r.viec, 'Khu vực': [...new Set(r.ds.map((d) => d.kv))].join(', '), 'Link ảnh': x, 'Nguồn ảnh': 'Chụp', 'Mã băm': r.bam || '', 'Người chụp': u.ten, 'Giờ': gio, 'GPS': '' }));
      luuTb('AnhNgay', a); hoan.xoa.push({ bang: 'AnhNgay', khoa: { 'Mã việc': r.viec, 'Giờ': gio, 'Người chụp': u.ten } });
      nhoHoan(u, hoan);
      return { n: r.ds.length };
    },
    /* ---- phiếu ---- */
    async 'phieu.tao'(u, r) {
      can(u, 'phieu', 2);
      const han = /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(r.han || '') ? new Date(r.han.replace(' ', 'T')) : new Date(Date.now() + (HAN_GIO[r.muc] || 72) * 36e5); // 0.25.2: hạn truyền vào (villa khách đến)
      const p = await THU.ghi(u, { bang: 'Phieu', dong: { 'Mã phiếu': '', 'Loại': r.loaiPhieu || 'Lỗi', 'Nguồn': r.nguon || 'Nhân viên tự phát hiện', 'Nhóm lỗi': r.nhom || '', 'Loại lỗi': r.loai,
        'Mức độ': r.muc, 'Mã vị trí': r.vt || '', 'Vị trí khác': r.vtKhac || '', 'Mô tả': r.moTa || '', 'Giao cho': r.giao || '', 'Người tạo': '', 'Giờ tạo': '',
        'Hạn': ngay(han) + ' ' + z(han.getHours()) + ':' + z(han.getMinutes()), 'Ảnh trước': (r.anh || []).join(' | '), 'Chi tiết trồng': r.trong ? JSON.stringify(r.trong) : '', 'Trạng thái': 'Mới', 'Số lần trả lại': '0', 'Mã tuần tra': r.maTT || '', 'Mã sự kiện': r.maSK || '', 'Mã dự án': r.maDA || '', 'Mã lặp lại': r.maLL || '' } }, true);
      await THU.ghi(u, { bang: 'PhieuLichSu', dong: { 'Mã phiếu': p['Mã phiếu'], 'Thời điểm': '', 'Hành động': 'Tạo', 'Người': '' } }, true);
      return { ma: p['Mã phiếu'] };
    },
    async 'phieu.chuyen'(u, r) {
      can(u, 'phieu', r.hd === 'duyet' || r.hd === 'traLai' ? 3 : 2);
      const ds = tb('Phieu'); const p = ds.find((x) => x['Mã phiếu'] === r.ma);
      if (!p) throw new Error('Không tìm thấy phiếu');
      const now = bayGio();
      if (r.hd === 'nhan') Object.assign(p, { 'Người nhận': u.ten, 'Giờ nhận': now, 'Trạng thái': 'Đang xử lý' });
      if (r.hd === 'xong') { if (!(r.anh && r.anh.length)) throw new Error('Cần ảnh sau khi xử lý'); if (p['Chi tiết trồng'] && !(r.anhTrong && r.anhTrong.length)) throw new Error('Phiếu trồng cây cần ảnh trong khi trồng'); Object.assign(p, { 'Ảnh sau': r.anh.join(' | '), 'Ảnh trong': (r.anhTrong || []).join(' | '), 'Giờ xong': now, 'Trạng thái': (p['Loại'] === 'Chăm sóc cây trong villa' || p['Loại lỗi'] === 'Chăm sóc cây bên trong villa') ? 'Đã duyệt' : 'Báo xong' }); } // mục 91: phiếu ghi nhận cây trong villa đóng luôn
      if (r.hd === 'duyet') { Object.assign(p, { 'Giờ duyệt': now, 'Trạng thái': 'Đã duyệt' }); if (p['Chi tiết trồng']) ghiTrong(u, p); }
      if (r.hd === 'traLai') Object.assign(p, { 'Trạng thái': 'Bị trả lại', 'Số lần trả lại': String(+p['Số lần trả lại'] + 1) });
      luuTb('Phieu', ds);
      await THU.ghi(u, { bang: 'PhieuLichSu', dong: { 'Mã phiếu': r.ma, 'Thời điểm': '', 'Hành động': r.hd, 'Người': '', 'Ghi chú': r.ghiChu || '' } }, true);
      return { ok: true };
    },
    /* ---- thời tiết, AI: cần mã ở chế độ thật ---- */
    async thoiTiet() { return null; },
    async 'ai.cay'() { throw new Error('AI nhận diện cây chỉ chạy khi đã nối dữ liệu thật và có mã Pl@ntNet.'); },
    async 'ai.phieuAnh'() { throw new Error('Đọc ảnh phiếu chỉ chạy khi đã nối dữ liệu thật và có mã Gemini.'); },
    async 'ai.trieuChung'() { throw new Error('AI phân tích triệu chứng chỉ chạy khi đã nối dữ liệu thật và có mã Gemini.'); },
  };
  function ghiTrong(u, p) { // phiếu trồng dặm được duyệt → Sổ trồng cây + tiến độ dự án
    const c = JSON.parse(p['Chi tiết trồng']); const so = tb('SoTrongCay'); let n = so.length;
    c.cay.forEach((x, i) => so.push({ 'STT': String(++n), 'Thời gian': ngay(), 'Khu vực': c.kv || '', 'Mã vị trí': p['Mã vị trí'], 'Vị trí khác': p['Vị trí khác'], 'Hình thức': c.ht, 'Nguồn cây': c.nc, 'Mã cây': x.ma || '', 'Tên cây': x.ten, 'ĐVT': x.dvt, 'Số lượng': String(x.sl),
      'Chất cải tạo đất hữu cơ (bao)': i === 0 ? String(c.bao || '') : '', 'Cây trước khi cải tạo': c.truoc || '', 'Ghi chú': 'Từ phiếu ' + p['Mã phiếu'], 'Ảnh': [p['Ảnh trước'], p['Ảnh trong'], p['Ảnh sau']].filter(Boolean).join(' | '), 'Mã DA': c.da || '', 'Mã phiếu': p['Mã phiếu'], 'Người ghi': p['Người nhận'] || u.ten }));
    luuTb('SoTrongCay', so);
  }
  /* 0.28.6: công theo ca (mỗi ca 8 tiếng = 1 công); không có ca thì 0,5 như cũ */
  const congCaDD = (x) => { const c = Number(x.cong); return x.ca && isFinite(c) && c >= 0 && c <= 1.5 ? String(Math.round(c * 1000) / 1000) : '0.5'; };
  async function ghiDD(u, r) {
    can(u, 'diemdanh', 2);
    const anh = (u.quyen.diemdanh || 0) >= 3;
    const doi = r.doi || u.doi || 'Chưa phân đội';
    const d = await dm(); const cnMap = {}; d.congnhan.concat(tb('CongNhanSua')).forEach((x) => { cnMap[x.ma] = x; });
    const cu = tb('DiemDanh').filter((x) => x['Ngày'] === r.ngay && x['Buổi'] === r.buoi);
    const khoaDoi = tb('DuyetCong').some((x) => x['Ngày'] === r.ngay && x['Buổi'] === r.buoi && x['Đội'] === doi && x['Khóa'] === 'Có');
    const thay = !anh && u.doi && doi.toLowerCase() !== u.doi.toLowerCase() && doi !== 'Quản lý nhà thầu';
    if (thay) {
      const khac = tb('DuyetCong').find((x) => x['Ngày'] === r.ngay && x['Buổi'] === r.buoi && x['Đội'] === doi && x['Người gửi'] !== u.ten);
      if (khac) throw new Error(doi + ' đã được ' + khac['Người gửi'] + ' điểm danh buổi này.');
    }
    if (!anh && r.ngay !== ngay()) throw new Error('Chỉ điểm danh cho hôm nay.');
    if (!anh && doi !== 'Quản lý nhà thầu' && !(r.anh || []).length) throw new Error('Cần 1 ảnh tập thể đầu ca buổi ' + String(r.buoi).toLowerCase() + '.');
    if (!anh) {
      if (khoaDoi) throw new Error('Buổi này Trưởng bộ phận đã duyệt và khóa. Cần sửa thì báo Trưởng bộ phận.');
      const khoa = r.ds.filter((x) => cu.some((c) => c['Mã CN'] === x.ma && c['Trạng thái duyệt'] === 'Đã duyệt'));
      if (khoa.length) throw new Error('Đã khóa, không sửa được: ' + khoa.map((x) => (cnMap[x.ma] || {}).ten || x.ma).join(', ') + '. Cần sửa thì báo Trưởng bộ phận.');
      const khac = r.ds.filter((x) => cu.some((c) => c['Mã CN'] === x.ma && c['Người ghi'] !== u.ten));
      if (khac.length) throw new Error('Đã được tổ trưởng khác điểm danh: ' + khac.map((x) => (cnMap[x.ma] || {}).ten || x.ma).join(', '));
    }
    const ma = r.ds.map((x) => x.ma);
    const dd = tb('DiemDanh').filter((x) => !(x['Ngày'] === r.ngay && x['Buổi'] === r.buoi && ma.includes(x['Mã CN'])));
    const gio = bayGio(); const nk = tb('NhatKyThayDoi');
    r.ds.forEach((x) => {
      const c = cu.find((y) => y['Mã CN'] === x.ma);
      if (anh && c && c['Trạng thái (Có mặt/Vắng/Về sớm)'] !== x.tt) nk.push({ 'Thời điểm': gio, 'Người': u.ten, 'Trang': 'DiemDanh', 'Mã bản ghi': r.ngay + '/' + r.buoi + '/' + x.ma, 'Trường': 'Trạng thái', 'Giá trị cũ': c['Trạng thái (Có mặt/Vắng/Về sớm)'], 'Giá trị mới': x.tt, 'Lý do': r.lyDo || 'Trưởng bộ phận sửa trực tiếp' });
      dd.push({ 'Ngày': r.ngay, 'Buổi': r.buoi, 'Mã CN': x.ma, 'Họ tên': (cnMap[x.ma] || {}).ten || '', 'Đội': anh ? (c ? c['Đội'] : (cnMap[x.ma] || {}).doi || 'Chưa phân đội') : doi,
        'Trạng thái (Có mặt/Vắng/Về sớm)': x.tt, 'Giờ về': x.gioVe || '', 'Lý do': x.lyDo || '', 'Công': x.tt === 'Có mặt' ? congCaDD(x) : '0', 'Ca': x.ca || '', 'Giờ ca': x.gioCa || '', 'Ảnh tập thể': '',
        'Người ghi': anh && c ? c['Người ghi'] : u.ten, 'Giờ ghi': gio, 'Trạng thái duyệt': anh ? 'Đã duyệt' : 'Chờ duyệt' });
    });
    luuTb('DiemDanh', dd); if (anh) luuTb('NhatKyThayDoi', nk);
    if (!anh) {
      const du = tb('DuyetCong').filter((x) => !(x['Ngày'] === r.ngay && x['Buổi'] === r.buoi && x['Đội'] === doi));
      du.push({ 'Ngày': r.ngay, 'Buổi': r.buoi, 'Đội': doi, 'Người gửi': u.ten, 'Giờ gửi': gio, 'Người duyệt': '', 'Giờ duyệt': '', 'Khóa': 'Không',
        'Ảnh tập thể': (r.anh || []).join(' | '), 'Ghi chú': thay ? 'Điểm danh giúp (tổ trưởng ' + doi + ' nghỉ) · ' + u.ten : '' }); luuTb('DuyetCong', du);
    }
    return { ok: true };
  }

  /* ---------- Mặt ngoài ---------- */

  /* ===================== 02/12 · ĐỒNG BỘ OFFLINE-FIRST =====================
     Bấm Lưu → ghi bền xuống máy (IndexedDB, chờ ghi xong mới báo) → giao diện phản hồi ngay →
     tự gửi lên máy chủ theo thứ tự, mỗi lệnh có mã riêng (máy chủ bỏ qua mã đã nhận, chống trùng),
     lỗi mạng thì thử lại với thời gian chờ tăng dần (2s, 4s, 8s… tối đa 5 phút),
     máy chủ từ chối thì giữ lại, báo rõ cho người dùng, không tự xóa.
     Hàng đợi gắn với tài khoản: tài khoản khác đăng nhập trên cùng máy không gửi hộ, không thấy. */
  const IDB = (() => { let p;
    const mo = () => p || (p = new Promise((ok, loi) => { const r = indexedDB.open('greenlog', 1);
      r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('hang')) d.createObjectStore('hang', { keyPath: 'cid' }); if (!d.objectStoreNames.contains('nho')) d.createObjectStore('nho', { keyPath: 'k' }); };
      r.onsuccess = () => ok(r.result); r.onerror = () => { p = null; loi(r.error); }; }));
    const chay = async (st, mode, fn, ben) => { const d = await mo(); return new Promise((ok, loi) => { let t; try { t = d.transaction(st, mode, ben ? { durability: 'strict' } : undefined); } catch (e) { t = d.transaction(st, mode); }
      let kq; const r = fn(t.objectStore(st)); if (r) r.onsuccess = () => { kq = r.result; }; t.oncomplete = () => ok(kq); t.onerror = t.onabort = () => loi(t.error || new Error('Không lưu được trên máy')); }); };
    return { dat: (st, v, ben) => chay(st, 'readwrite', (s) => s.put(v), ben), lay: (st, k) => chay(st, 'readonly', (s) => s.get(k)), het: (st) => chay(st, 'readonly', (s) => s.getAll()), xoa: (st, k) => chay(st, 'readwrite', (s) => s.delete(k), true), xoaHet: (st) => chay(st, 'readwrite', (s) => s.clear()) };
  })();
  const coIDB = typeof indexedDB !== 'undefined';
  const toi = () => (window.GL && GL.S && GL.S.u && (GL.S.u.gmail || GL.S.u.email || GL.S.u.ten)) || '';
  let CHO = []; let CHO_SAN = null; let HET_PHIEN = false; // gương trong bộ nhớ của hàng đợi trên máy
  const napCho = () => CHO_SAN || (CHO_SAN = (coIDB ? IDB.het('hang').catch(() => []) : Promise.resolve([])).then((ds) => { CHO = ds || []; return CHO; }));
  const BAN_DOC = {}; // bảng → dòng đọc gần nhất (để kiểm tra trước khi lưu tức thì)
  const GAN_DAY = []; // lệnh đã gửi xong trong 2 phút gần đây: còn phủ lên dữ liệu cũ tới khi số mới về
  const laAnh = (v) => (Array.isArray(v) ? v.some(laAnh) : typeof v === 'string' && v.indexOf('data:image') === 0);
  const ngau = () => { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let t = ''; for (let i = 0; i < 4; i++) t += c[Math.floor(Math.random() * c.length)]; return t; };
  const maNgay = (tien) => { const d = new Date(); return tien + String(d.getFullYear()).slice(2) + z(d.getMonth() + 1) + z(d.getDate()) + '-' + ngau(); };
  const phang = (r) => { const o = {}; Object.keys(r).forEach((k) => { const v = r[k]; o[k] = v == null ? '' : Array.isArray(v) ? v.join(' | ') : String(v); }); return o; };
  function dienNhanh(u, bang, dong) { // điền giống máy chủ, giữ nguyên ảnh dạng mảng để máy chủ tự lưu
    const g = Object.assign({}, dong); const gio = bayGio();
    COT_GIO.forEach((c) => { if (c in g && !g[c]) g[c] = gio; });
    if (!COT_GIO.some((c) => c in g) && !('Giờ' in g)) g['Giờ ghi'] = gio;
    if ('Ngày' in g && !g['Ngày']) g['Ngày'] = ngay();
    const m = MA_SO[bang]; if (m && !g[m[0]]) g[m[0]] = maNgay(m[1]);
    const r = Object.assign({}, g); COT_NGUOI.forEach((c) => { if (c in r && !r[c]) r[c] = u.ten; });
    return { gui: g, hien: phang(r) };
  }
  /* tìm một dòng trong dữ liệu đã nhớ (để kiểm tra trước khi lưu tức thì) */
  function timDong(bang, dk) { const out = []; (BAN_DOC[bang] || []).forEach((r) => { if (dk(r)) out.push(r); }); return out; } // dòng đã đọc gần nhất của bảng
  const TT = 'Trạng thái (Có mặt/Vắng/Về sớm)';
  /* Mỗi lệnh lưu tức thì kèm "phủ": cách màn hình hiện thay đổi trước khi máy chủ trả số mới
     { bang, them: [dòng], thay: [cột khóa], bo: [cột bỏ qua khi so] } hoặc { bang, khoa, doi } */
  const LAM = {
    ghi(u, b) { if (!b.bang || !b.dong) return null; quyenBang(u, b.bang, 2); canAnh(b.bang, [b.dong]);
      const d = dienNhanh(u, b.bang, b.dong); return { gui: Object.assign({}, b, { dong: d.gui }), kq: d.hien, phu: [{ bang: b.bang, them: [d.hien] }] }; },
    ghiNhieu(u, b) { if (!b.bang || !Array.isArray(b.dong)) return null; quyenBang(u, b.bang, 2); canAnh(b.bang, b.dong);
      const ds = b.dong.map((x) => dienNhanh(u, b.bang, x)); const hien = ds.map((d) => d.hien);
      return { gui: Object.assign({}, b, { dong: ds.map((d) => d.gui) }), kq: hien, phu: [{ bang: b.bang, them: hien, thay: b.thay }] }; },
    sua(u, b) { if (!b.bang || !b.khoa || !b.doi) return null; quyenBang(u, b.bang, laDuyet(b.doi) ? 3 : 2, 'sua');
      return { gui: b, kq: { n: 1 }, phu: [{ bang: b.bang, khoa: b.khoa, doi: phang(b.doi) }] }; },
    'phieu.tao'(u, r) { can(u, 'phieu', 2);
      const han = /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(r.han || '') ? new Date(r.han.replace(' ', 'T')) : new Date(Date.now() + (HAN_GIO[r.muc] || 72) * 36e5); const ma = r.ma || maNgay('P'); const gio = bayGio();
      const p = { 'Mã phiếu': ma, 'Loại': r.loaiPhieu || 'Lỗi', 'Nguồn': r.nguon || 'Nhân viên tự phát hiện', 'Nhóm lỗi': r.nhom || '', 'Loại lỗi': r.loai, 'Mức độ': r.muc, 'Mã vị trí': r.vt || '', 'Vị trí khác': r.vtKhac || '',
        'Mô tả': r.moTa || '', 'Giao cho': r.giao || '', 'Người tạo': u.ten, 'Giờ tạo': gio, 'Hạn': ngay(han) + ' ' + z(han.getHours()) + ':' + z(han.getMinutes()), 'Ảnh trước': r.anh || [], 'Trạng thái': 'Mới', 'Số lần trả lại': '0',
        'Mã tuần tra': r.maTT || '', 'Mã sự kiện': r.maSK || '', 'Mã dự án': r.maDA || '', 'Mã lặp lại': r.maLL || '', 'Chi tiết trồng': r.trong ? JSON.stringify(r.trong) : '' };
      return { gui: Object.assign({}, r, { ma }), kq: { ma }, phu: [{ bang: 'Phieu', them: [phang(p)], bo: ['Giờ tạo', 'Hạn'] }, { bang: 'PhieuLichSu', them: [{ 'Mã phiếu': ma, 'Thời điểm': gio, 'Hành động': 'Tạo', 'Người': u.ten }], thay: ['Mã phiếu', 'Hành động'], bo: ['Thời điểm'] }] }; },
    'phieu.chuyen'(u, r) { can(u, 'phieu', r.hd === 'duyet' || r.hd === 'traLai' ? 3 : 2);
      const p = timDong('Phieu', (x) => x['Mã phiếu'] === r.ma)[0]; if (!p) return null; // chưa có trên máy → hỏi máy chủ
      const gio = bayGio(); let doi;
      if (r.hd === 'nhan') doi = { 'Người nhận': u.ten, 'Giờ nhận': gio, 'Trạng thái': 'Đang xử lý' };
      else if (r.hd === 'xong') { if (!(r.anh || []).length) throw new Error('Cần ảnh sau khi xử lý'); if (p['Chi tiết trồng'] && !(r.anhTrong || []).length) throw new Error('Phiếu trồng cây cần ảnh trong khi trồng');
        doi = { 'Ảnh sau': r.anh, 'Ảnh trong': r.anhTrong || [], 'Giờ xong': gio, 'Trạng thái': (p['Loại'] === 'Chăm sóc cây trong villa' || p['Loại lỗi'] === 'Chăm sóc cây bên trong villa') ? 'Đã duyệt' : 'Báo xong' }; }
      else if (r.hd === 'duyet') { if (p['Chi tiết trồng']) return null; doi = { 'Giờ duyệt': gio, 'Trạng thái': 'Đã duyệt' }; } // trồng cây: máy chủ còn ghi sổ trồng → đi đường cũ
      else if (r.hd === 'traLai') doi = { 'Trạng thái': 'Bị trả lại', 'Số lần trả lại': String(Number(p['Số lần trả lại'] || 0) + 1) };
      else return null;
      return { gui: r, kq: { ok: true }, phu: [{ bang: 'Phieu', khoa: { 'Mã phiếu': r.ma }, doi: phang(doi) },
        { bang: 'PhieuLichSu', them: [{ 'Mã phiếu': r.ma, 'Thời điểm': gio, 'Hành động': r.hd, 'Người': u.ten, 'Ghi chú': r.ghiChu || '' }], thay: ['Mã phiếu', 'Hành động', 'Người'], bo: ['Thời điểm'] }] }; },
    'diemDanh.gui'(u, r) {
      const congCa = (x) => { const c = Number(x.cong); return x.ca && isFinite(c) && c >= 0 && c <= 1.5 ? String(Math.round(c * 1000) / 1000) : '0.5'; }; // 0.28.6
      if (u.nhom === 'Quản lý nhà thầu') throw new Error('Anh Pháp chỉ tự điểm danh cho mình');
      can(u, 'diemdanh', 2); if (!Array.isArray(r.ds) || !r.ngay || !r.buoi) return null;
      const anh = (u.quyen.diemdanh || 0) >= 3; const doi = r.doi || u.doi || 'Chưa phân đội';
      const cnMap = {}; ((window.GL && GL.S.dm && GL.S.dm.congnhan) || []).forEach((x) => { cnMap[x.ma] = x; }); if (!Object.keys(cnMap).length) return null;
      const cu = timDong('DiemDanh', (x) => x['Ngày'] === r.ngay && x['Buổi'] === r.buoi);
      if (!anh) { // cùng các điều kiện như máy chủ; thiếu dữ liệu để chắc thì đi đường cũ
        const du = timDong('DuyetCong', (x) => x['Ngày'] === r.ngay && x['Buổi'] === r.buoi && x['Đội'] === doi);
        if (r.ngay !== ngay()) throw new Error('Chỉ điểm danh cho hôm nay.');
        if (doi !== 'Quản lý nhà thầu' && !(r.anh || []).length) throw new Error('Cần 1 ảnh tập thể đầu ca buổi ' + String(r.buoi).toLowerCase() + '.');
        if (du.some((x) => x['Khóa'] === 'Có') || cu.some((c) => r.ds.some((x) => c['Mã CN'] === x.ma && (c['Trạng thái duyệt'] === 'Đã duyệt' || c['Người ghi'] !== u.ten)))) return null;
        const thay = u.doi && String(doi).toLowerCase() !== String(u.doi).toLowerCase(); if (thay && du.some((x) => x['Người gửi'] !== u.ten)) return null;
      }
      const gio = bayGio();
      const dd = r.ds.map((x) => { const c = cu.find((y) => y['Mã CN'] === x.ma); const cn = cnMap[x.ma] || {};
        const o = { 'Ngày': r.ngay, 'Buổi': r.buoi, 'Mã CN': x.ma, 'Họ tên': cn.ten || x.ma, 'Đội': anh ? (c ? c['Đội'] : cn.doi || 'Chưa phân đội') : doi, 'Giờ về': x.gioVe || '', 'Lý do': x.lyDo || '',
          'Công': x.tt === 'Có mặt' ? congCa(x) : '0', 'Ca': x.ca || '', 'Giờ ca': x.gioCa || '', 'Ảnh tập thể': '', 'Người ghi': anh && c ? c['Người ghi'] : u.ten, 'Giờ ghi': gio, 'Trạng thái duyệt': anh ? 'Đã duyệt' : 'Chờ duyệt' }; o[TT] = x.tt; return o; });
      const phu = [{ bang: 'DiemDanh', them: dd, thay: ['Ngày', 'Buổi', 'Mã CN'], bo: ['Giờ ghi', 'Họ tên', 'Đội', 'Công'] }];
      if (!anh) phu.push({ bang: 'DuyetCong', them: [{ 'Ngày': r.ngay, 'Buổi': r.buoi, 'Đội': doi, 'Người gửi': u.ten, 'Giờ gửi': gio, 'Khóa': 'Không', 'Ảnh tập thể': (r.anh || []).join(' | '), 'Ghi chú': '' }], thay: ['Ngày', 'Buổi', 'Đội'], bo: ['Giờ gửi', 'Ghi chú'] });
      return { gui: r, kq: { ok: true }, phu };
    },
  };

  const giong = (a2, h, bo) => Object.keys(h).every((k) => (bo || []).includes(k) || (/^(Người|Giờ)/.test(k) && !h[k]) || laAnh(h[k]) || String(a2[k] == null ? '' : a2[k]) === String(h[k]));
  function phuLen(d, ds) { // dòng đã lưu trên máy (chưa gửi / vừa gửi) hiện ngay trên mọi màn hình đọc dữ liệu
    const bay = Date.now(); while (GAN_DAY.length && bay - GAN_DAY[0].daGui > 120000) GAN_DAY.shift();
    const u = toi(); const ops = GAN_DAY.concat(CHO.filter((x) => x.uid === u && x.tt === 'cho' && x.phu)); if (!ops.length) return d;
    ds.forEach((x) => {
      const k = x.ten || x.bang; let rows = d[k]; if (!Array.isArray(rows)) return;
      ops.forEach((o) => (o.phu || []).forEach((p) => {
        if (p.bang !== x.bang) return; const cho = !o.daGui;
        if (p.khoa) { rows.forEach((r) => { if (khop(r, p.khoa)) Object.keys(p.doi).forEach((c) => { if (cho || !laAnh(p.doi[c])) r[c] = p.doi[c]; }); }); return; }
        const m = MA_SO[p.bang] || (p.them.every((h) => h['Mã']) ? ['Mã'] : null); const coRoi = (h) => rows.some((r) => (m && h[m[0]] ? r[m[0]] === h[m[0]] : giong(r, h, p.bo))); // 02/01/2027: bảng có cột Mã thì so theo mã (dòng vừa gửi bị sửa trạng thái không hiện thành 2 dòng)
        if (p.them.every(coRoi)) return;
        if (p.thay) rows = rows.filter((r) => !p.them.some((h) => p.thay.every((c) => r[c] === h[c])));
        p.them.forEach((h) => { if (!coRoi(h) && khop(h, x.loc)) rows.push(Object.assign({}, h)); });
      }));
      d[k] = rows;
    });
    return d;
  }
  const NHANH_DB = ['ghi', 'ghiNhieu', 'sua', 'phieu.tao', 'phieu.chuyen', 'diemDanh.gui'];
  async function xepHang(action, body, phu) {
    await napCho();
    const muc = { cid: 'C' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), uid: toi(), action, body, phu: phu || null, t: Date.now(), lan: 0, sau: 0, tt: 'cho', luc: bayGio() };
    await IDB.dat('hang', muc, true); // chỉ báo xong khi đã ghi bền xuống máy
    CHO.push(muc); capNhatBang(); setTimeout(dongBo, 0); return muc;
  }
  async function ghiMay(action, body) { // trả null nếu lệnh này không chắc chắn làm trên máy được → đi đường cũ (hỏi thẳng máy chủ)
    const u = window.GL && GL.S && GL.S.u; if (!coIDB || !u || !u.quyen || API.laKhach() || !LAM[action]) return null;
    let x;
    try { x = LAM[action](u, body); } catch (e) { if (/ảnh|hôm nay|Anh Pháp|Cần/.test(e.message || '')) throw e; return null; }
    if (!x) return null;
    await xepHang(action, x.gui, x.phu);
    return JSON.parse(JSON.stringify(x.kq));
  }
  let dangDB = false; let veLaiT = 0; let veLaiLuc = 0;
  async function dongBo(epGui) {
    if (dangDB || API.thu() || !LS.get('token') || !coIDB) return; dangDB = true; let daGui = 0;
    try {
      await napCho();
      /* 18/12: mở lại app, có sóng lại → gửi ngay, không chờ hết thời gian hẹn thử lại (trước đây có thể chờ tới 5 phút) */
      if (epGui) CHO.forEach((y) => { if (y.tt === 'cho') y.sau = 0; });
      for (;;) {
        const u = toi(); if (!u) break;
        const x = CHO.filter((y) => y.uid === u && y.tt === 'cho').sort((a, b) => a.t - b.t)[0];
        if (!x || x.sau > Date.now()) break; // giữ đúng thứ tự: lệnh đầu chưa tới giờ thử lại thì chờ
        let j; try { j = await guiMot(x.action, x.body, x.cid); }
        catch (e) { x.lan = (x.lan || 0) + 1; x.sau = Date.now() + Math.min(300000, 2000 * Math.pow(2, x.lan)); await IDB.dat('hang', x).catch(() => {}); break; }
        if (!j.ok && j.loi === 'HET_PHIEN') { HET_PHIEN = true; break; } // giữ lại, gửi sau khi đăng nhập lại
        HET_PHIEN = false;
        if (j.ok) { await IDB.xoa('hang', x.cid); CHO = CHO.filter((y) => y.cid !== x.cid); GAN_DAY.push(Object.assign({ daGui: Date.now() }, x)); daGui++;
          if (j.hoan && !(x.body && x.body.imLang)) window.dispatchEvent(new CustomEvent('gl-hoan', { detail: j.hoan })); }
        else { x.tt = 'loi'; x.loi = String(j.loi || 'Máy chủ từ chối'); await IDB.dat('hang', x, true).catch(() => {});
          try { if (window.GL && GL.bao) GL.bao('⚠️ Một mục chưa lưu được lên máy chủ: ' + x.loi + '. Bấm dòng cảnh báo ở đầu màn hình để xem.', true); } catch (e) { /* bỏ qua */ } }
      }
    } finally { dangDB = false; capNhatBang(); if (daGui) { NHO.clear(); veLai(); } }
  }
  /* 18/12: còn mục chờ gửi → giữ màn hình sáng (điện thoại không tự khóa), gửi xong thì báo và thả ra.
     Ứng dụng web không chạy được khi đã thoát app hoặc khóa màn hình, nên phải giữ app mở đến khi gửi xong. */
  let khoaSang = null; let conCho = 0;
  async function giuSang(can) {
    try {
      if (can && !khoaSang && document.visibilityState === 'visible' && navigator.wakeLock) { khoaSang = await navigator.wakeLock.request('screen'); khoaSang.addEventListener('release', () => { khoaSang = null; }); }
      else if (!can && khoaSang) { const k = khoaSang; khoaSang = null; await k.release(); }
    } catch (e) { khoaSang = null; }
  }
  function capNhatBang() {
    try { const n0 = CHO.filter((x) => x.uid === toi() && x.tt === 'cho').length; giuSang(n0 > 0);
      if (conCho && n0 === 0 && window.GL && GL.bao) GL.bao('✅ Đã gửi hết lên hệ thống'); if (n0 === 0) conCho = 0; } catch (e) { /* bỏ qua */ }
    const u = toi(); const cua = CHO.filter((x) => x.uid === u); const loi = cua.filter((x) => x.tt === 'loi');
    const lau = cua.filter((x) => x.tt === 'cho' && (navigator.onLine === false || Date.now() - x.t > 3000));
    const khac = CHO.filter((x) => x.uid && x.uid !== u && x.tt === 'cho').length;
    const nCho = cua.filter((x) => x.tt === 'cho').length;
    const chu = loi.length ? `⚠️ ${loi.length} mục chưa lưu được lên máy chủ · bấm để xem` : HET_PHIEN && nCho ? `🔑 Phiên đăng nhập hết hạn: ${nCho} mục (điểm danh, báo cáo…) CHƯA lên máy chủ, Trưởng bộ phận chưa thấy. Bấm để đăng nhập lại, app tự gửi.` : lau.length ? (navigator.onLine === false ? `📶 Mất sóng: ${nCho} mục đã lưu trên máy, có sóng app tự gửi. Đừng tắt app.` : `⏳ Đang gửi ${nCho} mục lên hệ thống… Giữ app mở, đừng khóa màn hình đến khi xong.`) : khac ? `ℹ️ Máy này còn ${khac} mục của tài khoản khác chưa gửi (người đó đăng nhập lại để gửi)` : '';
    if (/^(⏳|📶)/.test(chu)) conCho = 1; // chỉ báo "đã gửi hết" khi đã từng hiện dòng đang gửi
    document.querySelectorAll('.bang-hang').forEach((b) => { b.textContent = chu; b.style.display = chu ? '' : 'none'; b.style.cursor = loi.length || (HET_PHIEN && nCho) ? 'pointer' : ''; b.onclick = loi.length ? xemLoi : HET_PHIEN && nCho ? () => { try { API.dangXuat(); } catch (e) { /* bỏ qua */ } location.reload(); } : null; });
  }
  function xemLoi() {
    const u = toi(); const loi = CHO.filter((x) => x.uid === u && x.tt === 'loi'); if (!loi.length) return;
    const o = document.createElement('div'); o.className = 'lop-phu';
    o.innerHTML = `<div class="hop"><h2>Mục chưa lưu được</h2>${loi.map((x) => `<div class="the" data-c="${x.cid}"><b>${(x.body && x.body.bang) || x.action}</b> · ${x.luc}<div class="mo">${String(x.loi).replace(/</g, '&lt;')}</div>
      <div class="nhom-nut"><button class="nut nho" data-thu="${x.cid}">Gửi lại</button><button class="nut nho" data-bo="${x.cid}">Bỏ mục này</button></div></div>`).join('')}<button class="nut rong" id="dongLoi">Đóng</button></div>`;
    document.body.appendChild(o); const dong = () => o.remove(); o.querySelector('#dongLoi').onclick = dong;
    o.querySelectorAll('[data-thu]').forEach((b) => { b.onclick = async () => { const x = CHO.find((y) => y.cid === b.dataset.thu); if (!x) return; x.tt = 'cho'; x.lan = 0; x.sau = 0; await IDB.dat('hang', x, true); dong(); dongBo(); }; });
    o.querySelectorAll('[data-bo]').forEach((b) => { b.onclick = async () => { if (!confirm('Bỏ hẳn mục này? Dữ liệu của mục sẽ không được lưu.')) return; await IDB.xoa('hang', b.dataset.bo); CHO = CHO.filter((y) => y.cid !== b.dataset.bo); dong(); capNhatBang(); }; });
  }
  function veLai() { // vẽ lại màn hình khi có số mới: tối đa 20 giây/lần, không vẽ khi đang nhập hoặc đang mở hộp thoại
    clearTimeout(veLaiT);
    veLaiT = setTimeout(() => {
      const ae = document.activeElement; if ((ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) || document.querySelector('.lop-phu')) { veLai(); return; }
      veLaiLuc = Date.now(); try { if (window.GL && GL.taiLai && GL.S && GL.S.u) GL.taiLai(); } catch (e) { /* bỏ qua */ }
    }, Math.max(800, 20000 - (Date.now() - veLaiLuc)));
  }
  if (coIDB) { // khởi động: chuyển hàng đợi cũ (localStorage) sang IndexedDB một lần, rồi gửi định kỳ
    setTimeout(async () => { try {
      await napCho(); const cu = LS.get('hang', []);
      if (cu.length && toi()) { for (const x of cu) { const m = Object.assign({ uid: toi(), t: Date.now(), lan: 0, sau: 0, tt: 'cho', luc: x.luc || bayGio() }, x); delete m.nhanh; await IDB.dat('hang', m, true); CHO.push(m); } LS.del('hang'); }
      capNhatBang(); dongBo();
    } catch (e) { /* bỏ qua */ } }, 2500);
    setInterval(() => { capNhatBang(); dongBo(); }, 15000);
    window.addEventListener('online', () => dongBo(true));
    document.addEventListener('visibilitychange', () => { dongBo(true); if (document.visibilityState === 'visible') capNhatBang(); }); // ẩn app: tranh thủ gửi trong vài giây còn lại
    window.addEventListener('pageshow', () => dongBo(true));
    window.addEventListener('focus', () => dongBo(true));
  }

  const API = {
    thu: () => LS.get('che_do') === 'thu',
    coThat: () => !!(CFG.API_URL && CFG.CLIENT_ID),
    daDangNhap: () => (API.thu() ? !!LS.get('thu_user') : !!(LS.get('token') || LS.get('khach_ma'))),
    laKhach: () => !API.thu() && !!LS.get('khach_ma'), thamQuan: () => API.thu() && !!LS.get('tham_quan'),
    nguoiThu: NGUOI_THU,
    async vaoThu(i) { LS.del('tham_quan'); LS.del('khach_ma'); LS.set('che_do', 'thu'); LS.set('thu_i', i); LS.set('thu_user', true); },
    async dangNhapGoogle(idToken) {
      const j = await (await fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'dangNhap', idToken }) })).json();
      if (!j.ok) throw new Error(j.loi);
      LS.set('che_do', 'that'); LS.set('token', j.data.token); LS.del('tham_quan'); LS.del('khach_ma');
    },
    dangXuat() { NHO.clear(); Object.keys(BAN_DOC).forEach((k) => delete BAN_DOC[k]); if (coIDB) IDB.xoaHet('nho').catch(() => {}); /* hàng đợi giữ nguyên, gắn với tài khoản */ LS.del('token'); LS.del('thu_user'); LS.del('che_do'); LS.del('khach_ma'); LS.del('tham_quan'); },
    /* xóa dữ liệu chạy thử nhưng giữ lại dữ liệu mẫu anh đã duyệt (cây đặc biệt, SOP…): xóa cờ nạp mẫu để lần mở sau nạp lại */
    xoaDuLieuThu() { Object.keys(localStorage).filter((k) => k.startsWith('gl_tb_')).forEach((k) => localStorage.removeItem(k)); CO_MAU.forEach((k) => LS.del(k)); },
    /* chỉ bỏ ảnh trong dữ liệu chạy thử để giải phóng bộ nhớ, giữ nguyên mọi dòng */
    xoaAnhThu() { let n = 0; Object.keys(localStorage).filter((k) => k.startsWith('gl_tb_')).forEach((k) => { try { const v = localStorage.getItem(k); if (!v || v.indexOf('data:image') < 0) return; const ds = JSON.parse(v); const sach = JSON.parse(JSON.stringify(ds, (kk, x) => (typeof x === 'string' && x.startsWith('data:image') && !/^Ký|Chữ ký/.test(kk) ? (n++, '') : x))); localStorage.setItem(k, JSON.stringify(sach)); } catch (e) { /* bỏ qua */ } }); return n; },
    async goi(action, body) {
      if (API.thu()) {
        const fn = THU[action]; if (!fn) throw new Error('Chưa có ở chế độ chạy thử: ' + action);
        const u = Object.assign({}, NGUOI_THU[LS.get('thu_i', 0)]); u.quyen = quyenThu(u);
        if (u.nhom === 'Tổ trưởng') u.doi = u.doi; HOAN = null;
        const kq = JSON.parse(JSON.stringify(await fn(u, body || {})));
        if (HOAN && GHI.includes(action) && action !== 'hoanTac' && !(body && body.imLang)) window.dispatchEvent(new CustomEvent('gl-hoan', { detail: HOAN }));
        return kq;
      }
      if (action === 'docNhieu') return docGom((body && body.ds) || []);
      if (action === 'khoiDong' && coIDB && !(body && body.moi)) { // mở app: dùng bản lần trước ngay, cập nhật ngầm
        const kk = 'kd|' + LS.get('token'); const cu = await IDB.lay('nho', kk).catch(() => null);
        const moi = () => goiThat('khoiDong', body).then((d) => { IDB.dat('nho', { k: kk, t: Date.now(), d }).catch(() => {}); return d; });
        if (cu) { moi().then((d) => { if (JSON.stringify(d) !== JSON.stringify(cu.d)) { if (window.GL && GL.S) { GL.S.dm = d; GL.S.u = d.user; } veLai(); } }, () => {}); return JSON.parse(JSON.stringify(cu.d)); }
        return moi();
      }
      NHO.clear(); // có ghi/sửa → bỏ bản đọc tạm trong bộ nhớ để lần sau đọc số mới
      if (NHANH_DB.includes(action)) { const r = await ghiMay(action, body || {}); if (r) return r; }
      return goiThat(action, body);
    },
    soHang: () => (coIDB ? CHO.filter((x) => x.uid === toi() && x.tt === 'cho').length : hang().length),
    soChoGui() { const u = toi(); return CHO.filter((x) => x.uid === u && x.tt !== 'xong').length + (coIDB ? 0 : hang().length); },
    baoHang() { if (coIDB) { capNhatBang(); return; } const n = hang().length; document.querySelectorAll('.bang-hang').forEach((b) => { b.textContent = n ? `📶 Mất sóng: ${n} mục đang chờ gửi, tự gửi khi có mạng` : ''; b.style.display = n ? '' : 'none'; }); },
    async guiHang() {
      if (coIDB) return dongBo();
      if (API.thu() || API.guiHang.dang) return; API.guiHang.dang = true;
      try {
        let ds = hang();
        while (ds.length) {
          const x = ds[0]; let j;
          try { j = await guiMot(x.action, x.body, x.cid); } catch (e) { break; }
          if (!j.ok && j.loi === 'HET_PHIEN') break;
          if (!j.ok) { const loi = LS.get('hangLoi', []); loi.push(Object.assign({ loi: j.loi }, x)); LS.set('hangLoi', loi); }
          ds = hang().filter((y) => y.cid !== x.cid); LS.set('hang', ds);
        }
      } finally { API.guiHang.dang = false; API.baoHang(); }
    },
    anhUrl(v) {
      v = String(v || '').trim(); if (!v) return '';
      if (v.startsWith('data:') || v.startsWith('http')) return v;
      if (/^(img|icons)\//.test(v)) return v; // ảnh mẫu trong app
      return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(v) + '&sz=w800';
    },
    /* 04/12: địa chỉ ảnh để VẼ vào ảnh tóm tắt (canvas). drive.google.com/thumbnail không cho đọc chéo (CORS) nên ảnh bị bỏ;
       lh3.googleusercontent.com cho đọc chéo với file chia sẻ "ai có link" → dùng địa chỉ này trước */
    anhCanvas(v) {
      v = String(v || '').trim(); if (!v) return '';
      if (/^(data:|blob:)/.test(v) || /^(img|icons)\//.test(v)) return v;
      const m = v.match(/[?&]id=([\w-]{20,})/) || v.match(/\/d\/([\w-]{20,})/) || v.match(/^([\w-]{20,})$/);
      return m ? 'https://lh3.googleusercontent.com/d/' + m[1] + '=w800' : v;
    },
    LS,
    dsAnh: (v) => String(v || '').split('|').map((s) => s.trim()).filter(Boolean),
    ngay, bayGio, ky, BANG,
  };
  window.GL_API = API;
})();
