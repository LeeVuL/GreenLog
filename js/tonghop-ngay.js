/* GreenLog 0.23 · TỔNG HỢP NGÀY DÙNG CHUNG
   Một cách tính duy nhất cho: nhật ký thi công (app), báo cáo 8h (máy chủ Apps Script), báo cáo tuần/kỳ.
   File này chép nguyên văn sang Apps Script (TongHopNgay.gs). Không dùng DOM, không dùng biến của app.
   Nguyên tắc: có làm việc gì thì có trong tổng hợp và có khối lượng.
     - Việc định kỳ: số vị trí xong trong ngày (+ đang làm), lũy kế kỳ / tổng vị trí
     - Vệ sinh, nhổ cỏ: số cụm xong / tổng cụm (%), cụm làm một phần
     - Tưới: số vị trí đã tưới hoặc không cần do mưa / tổng vị trí (%)
     - Vận chuyển: số chuyến theo loại · Đồng hồ nước: m³ · Vườn ươm: số cây ươm, xuất
     - Phiếu: trạng thái · Việc khác, phát sinh: số người, số giờ
   D: các bảng (có thể chưa lọc ngày) · C: { vitri, tongDK, tenViec, congHD, boNoiBo, laNoiBo(row), tenVT(ma, khac) } */
/* 0.26.9: đồng hồ đang hỏng — từ ngày báo hỏng đến khi lắp lại / thay mới (hoặc có lần đọc số bình thường sau đó) thì không cần đọc hằng ngày.
   Trả về ngày bắt đầu hỏng (yyyy-mm-dd) nếu ngày `ngay` đồng hồ `ma` đang hỏng, ngược lại ''. */
function dhHongTu_(rows, ma, ngay) {
  var r = (rows || []).filter(function (x) { return x['Mã đồng hồ'] === ma && String(x['Ngày']).slice(0, 10) <= ngay; })
    .sort(function (a, b) { return (String(a['Ngày']).slice(0, 10) + (a['Giờ ghi'] || '')).localeCompare(String(b['Ngày']).slice(0, 10) + (b['Giờ ghi'] || '')); });
  var hong = '';
  r.forEach(function (x) { var tt = x['Trạng thái'] || ''; var n = String(x['Ngày']).slice(0, 10); var s = x['Chỉ số'];
    if (tt === 'Hỏng') { if (!hong) hong = n; return; }
    if (tt === 'Thay mới') { hong = ''; return; }
    if (hong && n > hong && s !== '' && s != null && (tt === '' || tt === 'Không bơm')) hong = ''; });
  return hong;
}
function tongHopNgay_(D, ngay, C) {
  C = C || {};
  var num = function (x) { var v = +String(x == null ? '' : x).replace(',', '.'); return isFinite(v) ? v : 0; };
  var r2 = function (x) { return Math.round(x * 100) / 100; };
  var ngayCua = function (r) { return String(r['Ngày'] || r['Ngày giờ'] || '').slice(0, 10); };
  var nb = function (r) { return C.boNoiBo && C.laNoiBo ? C.laNoiBo(r) : false; };
  var cua = function (bang) { return (D[bang] || []).filter(function (r) { return ngayCua(r) === ngay && !nb(r); }); };
  var tenVT = C.tenVT || function (ma, khac) { return khac || ma || ''; };
  var F = { ngay: ngay, congHD: C.congHD || 31 };

  /* ---------- 1. NHÂN LỰC: công trong ca = các buổi Sáng, Chiều; tăng ca = buổi Tăng ca ---------- */
  var TT = 'Trạng thái (Có mặt/Vắng/Về sớm)';
  var dd = cua('DiemDanh');
  var coMat = function (r) { return /Có mặt/.test(r[TT] || ''); };
  var DOI = ['Quản lý nhà thầu', 'Đội cơ động', 'Đội khu vực'];
  /* tăng ca: trên app, điểm danh đã có dòng "Tăng ca" (8 giờ = 1 công); máy chủ đọc thẳng bảng TangCa đã duyệt — hai cách cho cùng số */
  var tcBang = D.TangCa && !dd.some(function (x) { return x['Buổi'] === 'Tăng ca'; }) ? cua('TangCa').filter(function (x) { return x['Trạng thái duyệt'] === 'Đã duyệt'; }) : null;
  F.nhanLuc = { doi: DOI.map(function (doi) {
    var r = dd.filter(function (x) { return x['Đội'] === doi; });
    return { doi: doi, sang: r.filter(function (x) { return x['Buổi'] === 'Sáng' && coMat(x); }).length, chieu: r.filter(function (x) { return x['Buổi'] === 'Chiều' && coMat(x); }).length,
      congCa: r2(r.filter(function (x) { return x['Buổi'] !== 'Tăng ca'; }).reduce(function (a, x) { return a + num(x['Công']); }, 0)),
      tangCa: tcBang ? r2(tcBang.filter(function (x) { return x['Đội'] === doi; }).reduce(function (a, x) { return a + num(x['Số giờ']); }, 0) / 8)
        : r2(r.filter(function (x) { return x['Buổi'] === 'Tăng ca'; }).reduce(function (a, x) { return a + num(x['Công']); }, 0)) }; }) };
  var NL = F.nhanLuc;
  NL.sang = NL.doi.reduce(function (a, x) { return a + x.sang; }, 0); NL.chieu = NL.doi.reduce(function (a, x) { return a + x.chieu; }, 0);
  NL.congCa = r2(NL.doi.reduce(function (a, x) { return a + x.congCa; }, 0)); NL.tangCa = r2(NL.doi.reduce(function (a, x) { return a + x.tangCa; }, 0));
  NL.cong = r2(NL.congCa + NL.tangCa); NL.chenh = r2(NL.cong - F.congHD);
  var vg = {}; dd.filter(function (x) { return (x['Buổi'] === 'Sáng' || x['Buổi'] === 'Chiều') && !coMat(x); }).forEach(function (x) {
    var k = x['Họ tên'] || x['Mã CN']; var o = vg[k] = vg[k] || { ten: k, doi: x['Đội'], buoi: [], tt: [], ly: [] };
    o.buoi.push(String(x['Buổi']).toLowerCase()); if (x[TT] && x[TT] !== 'Vắng' && o.tt.indexOf(x[TT]) < 0) o.tt.push(x[TT]); if (x['Lý do'] && o.ly.indexOf(x['Lý do']) < 0) o.ly.push(x['Lý do']); });
  NL.vang = Object.keys(vg).map(function (k) { var o = vg[k]; o.khi = o.buoi.length >= 2 ? 'cả ngày' : o.buoi[0]; o.chu = o.ten + ' (' + [o.khi].concat(o.tt, o.ly).join(', ') + ')'; return o; });
  var coTen = function (b) { var s = {}; dd.filter(function (x) { return x['Buổi'] === b; }).forEach(function (x) { s[x['Mã CN'] || x['Họ tên']] = 1; }); return Object.keys(s).length; };
  NL.thieuDB = F.congHD === 20 ? 0 : Math.max(0, 31 - Math.max(coTen('Sáng'), coTen('Chiều')));

  /* ---------- 2. ĐỘI KHU VỰC: theo cụm ---------- */
  var vtAp = (C.vitri || []).filter(function (v) { return v.ap === 'Có' && v.cum; });
  var cums = []; vtAp.forEach(function (v) { if (cums.indexOf(v.cum) < 0) cums.push(v.cum); });
  cums.sort(function (a, b) { return String(a).localeCompare(String(b), 'vi', { numeric: true }); });
  var hn = cua('ViecHangNgay'); var tuoi = cua('Tuoi');
  var ttCum = function (ma, c) { var r = hn.filter(function (x) { return x['Mã việc'] === ma && x['Cụm'] === c; }); if (!r.length) return ''; return r.some(function (x) { return x['Trạng thái'] === 'Xong'; }) ? 'xong' : 'mot'; };
  var tuoiCum = function (c) { var vs = vtAp.filter(function (v) { return v.cum === c; }).map(function (v) { return v.ma; });
    var t = tuoi.filter(function (x) { return vs.indexOf(x['Mã vị trí']) >= 0; });
    return { tong: vs.length, da: t.filter(function (x) { return /Đã tưới|Xong/.test(x['Trạng thái'] || ''); }).length, mua: t.filter(function (x) { return /mưa|Không cần/i.test(x['Trạng thái'] || ''); }).length, chua: t.filter(function (x) { return /Chưa tưới/.test(x['Trạng thái'] || ''); }).length }; };
  F.khuVuc = { cum: cums.map(function (c) { var t = tuoiCum(c); return { cum: c, vs: ttCum('DV10', c), nc: ttCum('DV11', c), tuoi: t, tuoiXong: t.tong && t.da + t.mua >= t.tong }; }) };
  var KV = F.khuVuc; var pt = function (a, b) { return b ? Math.round(a / b * 100) : 0; };
  /* nhổ cỏ: ghi theo vị trí thực làm — khối lượng là số vị trí, không tính % (dòng cũ chỉ có cụm Xong thì tính cả cụm) */
  var ncVT = {}, ncCa = [];
  hn.filter(function (x) { return x['Mã việc'] === 'DV11'; }).forEach(function (x) { var ds = String(x['Mã vị trí'] || '').split('|').map(function (t) { return t.trim(); }).filter(String);
    if (ds.length) ds.forEach(function (m) { ncVT[m] = 1; });
    else if (x['Trạng thái'] === 'Xong') { if (ncCa.indexOf(x['Cụm']) < 0) ncCa.push(x['Cụm']); vtAp.filter(function (v) { return v.cum === x['Cụm']; }).forEach(function (v) { ncVT[v.ma] = 1; }); } });
  var tenV = function (m) { var v = (C.vitri || []).filter(function (y) { return y.ma === m; })[0]; return v ? v.ten : m; };
  var ncDs = ncCa.map(function (c) { return 'cả cụm ' + tenCum_(c); }).concat(chiTietVT_(Object.keys(ncVT).filter(function (m) { var v = vtAp.filter(function (y) { return y.ma === m; })[0]; return !v || ncCa.indexOf(v.cum) < 0; }), C.vitri, tenV));
  ['vs'].forEach(function (k) { var x = KV.cum.filter(function (c) { return c[k] === 'xong'; }).length, m = KV.cum.filter(function (c) { return c[k] === 'mot'; }).length;
    KV[k] = { xong: x, mot: m, tong: cums.length, pt: pt(x, cums.length), coLam: x + m > 0 }; });
  KV.nc = { soVT: Object.keys(ncVT).length, ds: ncDs, coLam: Object.keys(ncVT).length > 0 };
  var tT = KV.cum.reduce(function (a, c) { return a + c.tuoi.tong; }, 0), tD = KV.cum.reduce(function (a, c) { return a + c.tuoi.da; }, 0), tM = KV.cum.reduce(function (a, c) { return a + c.tuoi.mua; }, 0);
  KV.tuoi = { da: tD, mua: tM, tong: tT, pt: pt(tD + tM, tT), coLam: tD + tM > 0 };

  /* ---------- 3. ĐỊNH KỲ: số vị trí trong ngày, lũy kế kỳ ---------- */
  var ttTick = function (r) { return r['Trạng thái'] || 'Xong'; }; var ngTick = function (r) { return String(r['Ngày xong'] || r['Ngày'] || '').slice(0, 10); };
  var tk = (D.TickDinhKy || []).filter(function (r) { return !nb(r); });
  var tkN = tk.filter(function (r) { return ngTick(r) === ngay || (ttTick(r) === 'Đang làm' && String(r['Ngày']).slice(0, 10) === ngay); });
  var maDK = []; tkN.forEach(function (r) { if (maDK.indexOf(r['Mã việc']) < 0) maDK.push(r['Mã việc']); });
  var demVT = function (rows) { var s = {}; rows.forEach(function (r) { s[r['Mã vị trí']] = 1; }); return Object.keys(s).length; };
  F.dinhKy = maDK.map(function (ma) { var r1 = tkN.filter(function (r) { return r['Mã việc'] === ma; });
    var tong = (C.tongDK || {})[ma] || 0; var lk = demVT(tk.filter(function (r) { return r['Mã việc'] === ma && ttTick(r) === 'Xong' && ngTick(r) <= ngay; }));
    var ng = []; r1.forEach(function (r) { if (r['Người tick'] && ng.indexOf(r['Người tick']) < 0) ng.push(r['Người tick']); });
    return { ma: ma, ten: (C.tenViec || {})[ma] || ma, xN: demVT(r1.filter(function (r) { return ttTick(r) === 'Xong'; })), dN: demVT(r1.filter(function (r) { return ttTick(r) === 'Đang làm'; })),
      lk: tong ? Math.min(lk, tong) : lk, tong: tong, pt: tong ? pt(Math.min(lk, tong), tong) : null, nguoi: ng,
      vt: chiTietVT_(r1.filter(function (r) { return ttTick(r) === 'Xong'; }).map(function (r) { return r['Mã vị trí']; }), C.vitri, function (m) { return tenVT(m); }).join(' · '),
      md: (function () { var o = {}; r1.filter(function (r) { return ttTick(r) === 'Xong'; }).forEach(function (r) { mdTick_(r).forEach(function (m) { (o[m] = o[m] || {})[r['Mã vị trí']] = 1; }); }); Object.keys(o).forEach(function (m) { o[m] = Object.keys(o[m]).length; }); return o; })(),
      vtDang: chiTietVT_(r1.filter(function (r) { return ttTick(r) === 'Đang làm'; }).map(function (r) { return r['Mã vị trí']; }), C.vitri, function (m) { return tenVT(m); }).join(' · ') }; }).filter(function (x) { return x.xN || x.dN; })
    .sort(function (a, b) { return b.xN - a.xN; });
  F.dinhKy.forEach(function (x) { x.mdChu = Object.keys(x.md || {}).map(function (m) { return m.toLowerCase() + ' ' + x.md[m]; }).join(', '); });
  F.dinhKyTong = F.dinhKy.reduce(function (a, x) { return a + x.xN; }, 0);

  /* ---------- 4. VẬN CHUYỂN, NƯỚC, VƯỜN ƯƠM ---------- */
  var vc = cua('VanChuyen'); var vcT = {}; vc.forEach(function (r) { var k = r['Loại hàng'] || r['Nhóm'] || 'Khác'; vcT[k] = (vcT[k] || 0) + num(r['Số chuyến']); });
  F.vanChuyen = { tong: vc.reduce(function (a, r) { return a + num(r['Số chuyến']); }, 0), theoLoai: vcT,
    racCatTia: vc.filter(function (r) { return r['Nhóm'] === 'Rác cắt tỉa'; }).reduce(function (a, r) { return a + num(r['Số chuyến']); }, 0) };
  var dungNuoc = function (ma) { /* cùng quy tắc với màn Đồng hồ nước: bỏ ngày Hỏng, Đầu kỳ là mốc, Thay mới cộng phần đồng hồ cũ, Không bơm = 0 */
    var rows = (D.DongHoNuoc || []).filter(function (x) { return x['Mã đồng hồ'] === ma; }).sort(function (a, b) { return (String(a['Ngày']) + (a['Giờ ghi'] || '')).localeCompare(String(b['Ngày']) + (b['Giờ ghi'] || '')); });
    var o = {}, truoc = null; rows.forEach(function (x) { var tt = x['Trạng thái'] || ''; var s = x['Chỉ số']; var v = +String(s).replace(/[^\d.]/g, ''); var n = String(x['Ngày']).slice(0, 10);
      if (tt === 'Hỏng' || s === '' || s == null || !isFinite(v) || String(s).replace(/[^\d]/g, '') === '') return;
      if (tt === 'Đầu kỳ') { truoc = v; return; }
      if (tt === 'Thay mới') { var cu = +x['Chỉ số cuối đồng hồ cũ']; if (truoc != null && isFinite(cu) && x['Chỉ số cuối đồng hồ cũ'] !== '' && cu >= truoc) o[n] = r2((o[n] || 0) + cu - truoc); truoc = v; return; }
      if (truoc != null) o[n] = tt === 'Không bơm' ? (o[n] || 0) : r2((o[n] || 0) + Math.max(0, v - truoc)); truoc = v; });
    return o; };
  var homTruoc = (function () { var x = new Date(ngay + 'T12:00:00'); x.setDate(x.getDate() - 1); return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); })();
  F.nuoc = {}; ['DH01', 'DH02'].forEach(function (ma) { var t = dungNuoc(ma); F.nuoc[ma] = { dung: t[ngay] != null ? t[ngay] : null, truoc: t[homTruoc] != null ? t[homTruoc] : null, hong: dhHongTu_(D.DongHoNuocTT || D.DongHoNuoc, ma, ngay) }; });
  var vu = cua('VuonUom').filter(function (r) { return r['Vườn ươm'] !== 'Vườn ươm cây nội thất'; });
  F.vuonUom = { uom: vu.filter(function (r) { return r['Loại ghi'] === 'Ươm vào'; }).reduce(function (a, r) { return a + num(r['Số lượng']); }, 0),
    xuat: vu.filter(function (r) { return r['Loại ghi'] === 'Xuất vườn'; }).reduce(function (a, r) { return a + num(r['Số lượng']); }, 0), ghi: vu.length, cham: [] };
  vu.filter(function (r) { return r['Loại ghi'] === 'Chăm sóc'; }).forEach(function (r) { String(r['Việc'] || '').split('|').map(function (x) { return x.trim().toLowerCase(); }).filter(String).forEach(function (x) { if (F.vuonUom.cham.indexOf(x) < 0) F.vuonUom.cham.push(x); }); });

  /* ---------- 5. PHUN, BÓN (theo sản phẩm; bón tách nhóm cây; kg) ---------- */
  var LPB = 'Loại (Phun thuốc/Phun phân bón lá/Bón gốc)';
  var nk = (D.NhatKyPhunBon || []).filter(function (r) { return String(r['Ngày giờ']).slice(0, 10) === ngay && !nb(r); });
  var maNK = {}; nk.forEach(function (n) { maNK[n['Mã NK']] = n; });
  var ct = (D.NhatKyPhunBonChiTiet || []).filter(function (c) { return maNK[c['Mã NK']]; });
  var dvC = function (u) { u = String(u || '').trim(); return /^ml$/i.test(u) ? 'ml' : u; };
  var gop = function (bon) { var g = {}; ct.forEach(function (c) { var n = maNK[c['Mã NK']]; if ((n[LPB] === 'Bón gốc') !== bon) return;
      var k = c['Sản phẩm'] + '|' + dvC(c['ĐVT']) + (bon ? '|' + (n['Nhóm cây'] || '') : '');
      var x = g[k] = g[k] || { sp: c['Sản phẩm'], dvt: dvC(c['ĐVT']), nhom: bon ? (n['Nhóm cây'] || '') : '', tong: 0, binh: 0, lieu: [], viec: [], vt: 0 };
      x.tong += num(c['Tổng lượng']); x.binh += num(n['Số bình']);
      var l = c['Liều / bình'] ? num(c['Liều / bình']) + ' ' + dvC(c['ĐVT']) : ''; if (l && x.lieu.indexOf(l) < 0) x.lieu.push(l);
      var vv = [n[LPB] === 'Phun phân bón lá' ? 'Bón lá' : n[LPB] === 'Bón gốc' ? 'Bón' : 'Phun', n['Nhóm cây']].filter(String).join(' '); if (x.viec.indexOf(vv) < 0) x.viec.push(vv);
      x.vt += String(n['Mã vị trí'] || '').split('|').filter(function (v) { return v.trim(); }).length; });
    return Object.keys(g).map(function (k) { var x = g[k]; x.tong = /^(ml|g)$/i.test(x.dvt) ? Math.round(x.tong) : Math.round(x.tong * 10) / 10; x.binh = Math.round(x.binh * 2) / 2; return x; }); };
  F.vatTu = { phun: gop(false), bon: gop(true),
    soBinh: Math.round(nk.filter(function (n) { return n[LPB] !== 'Bón gốc'; }).reduce(function (a, n) { return a + num(n['Số bình']); }, 0) * 2) / 2 };
  /* 21/12: dung tích bình theo dữ liệu đã ghi (bình 16 L trước đây, 20 L từ 21/12) — không in cố định 16 L */
  var theoV = {}; var nuoc = 0; nk.filter(function (n) { return n[LPB] !== 'Bón gốc'; }).forEach(function (n) { var V = num(n['Dung tích bình (L)']) || 16; theoV[V] = (theoV[V] || 0) + num(n['Số bình']);
    nuoc += n['Tổng nước (L)'] !== '' && n['Tổng nước (L)'] != null ? num(n['Tổng nước (L)']) : num(n['Số bình']) * V; });
  var lamTron = function (x) { return String(Math.round(x * 2) / 2).replace('.', ','); };
  F.vatTu.theoV = theoV; F.vatTu.nuoc = Math.round(nuoc);
  F.vatTu.binhChu = Object.keys(theoV).sort(function (x, y) { return x - y; }).filter(function (V) { return theoV[V] > 0; }).map(function (V) { return lamTron(theoV[V]) + ' bình ' + String(V).replace('.', ',') + ' L'; }).join(' + ') + (nuoc ? ' · ' + Math.round(nuoc) + ' lít nước' : '');

  /* ---------- 6. PHIẾU, PHÁT SINH, NHẮC NHỞ, PHẢN ÁNH KHÁCH ---------- */
  var ph = (D.Phieu || []).filter(function (p) { return !nb(p) && ['Giờ tạo', 'Giờ nhận', 'Giờ xong', 'Giờ báo xong', 'Giờ duyệt'].some(function (k) { return String(p[k] || '').slice(0, 10) === ngay; }); });
  F.phieu = ph.map(function (p) { return { ma: p['Mã phiếu'], loai: p['Loại lỗi'] || p['Loại'] || '', moTa: p['Mô tả'] || '', viTri: tenVT(p['Mã vị trí'], p['Vị trí khác']), trangThai: p['Trạng thái'] || '', giao: p['Giao cho'] || '',
    xong: /Báo xong|Đã duyệt/.test(p['Trạng thái'] || '') }; });
  F.phatSinh = cua('ViecPhatSinh').map(function (r) { var lo = String(r['Loại việc'] || '').trim(), mt = String(r['Mô tả'] || '').trim(); /* 30/12: ghi đủ loại việc, vị trí, khối lượng (màn mới để trống Mô tả) */
    var moTa = [lo, mt && mt !== lo ? mt : '', tenVT(r['Mã vị trí'], r['Vị trí khác']) || '', String(r['Khối lượng'] || '').trim()].filter(String).join(' · ');
    return { moTa: moTa, nguoi: num(r['Số người']), gio: num(r['Số giờ']), doi: r['Đội'] || '', ai: r['Người ghi'] || '' }; });
  F.khoKhan = cua('KhoKhan').map(function (r) { return { loai: r['Loại'] || '', moTa: r['Mô tả'] || '', xong: r['Trạng thái'] === 'Đã xử lý' }; });
  F.nhacNho = cua('NhacNho').map(function (r) { return { nguon: r['Nguồn'] || '', noiDung: r['Nội dung'] || '', xong: r['Trạng thái'] === 'Đã xong', khach: /khách|phàn nàn|complain|guest/i.test(r['Nội dung'] || '') }; });

  /* ---------- 7. TỪNG VIỆC TRONG KẾ HOẠCH NGÀY: luôn có khối lượng ---------- */
  var gv = cua('GiaoViecNgay').filter(function (r) { return r['Đội'] !== 'Nội bộ'; });
  var soNg = function (r) { return num(r['Số người thực']) || String(r['Người'] || '').split(/\s*,\s*/).filter(String).length; };
  var KL = function (r) {
    var m = String(r['Mã nguồn'] || ''); var p = m.split(':'); var loai = p[0], ma = p[1] || '';
    if (loai === 'DK') { var x = F.dinhKy.filter(function (y) { return y.ma === ma; })[0];
      if (x) return { chu: x.xN + ' vị trí xong' + (x.dN ? ' · ' + x.dN + ' đang làm' : '') + (x.tong ? ' · lũy kế ' + x.lk + '/' + x.tong : ''), so: x.xN, dv: 'vị trí' };
      return { chu: r['Tiến độ'] ? 'đang làm ~' + num(r['Tiến độ']) + '%' : 'chưa ghi vị trí', so: 0, dv: 'vị trí' }; }
    if (loai === 'HN') {
      if (ma === 'DV11') return { chu: KV.nc.soVT ? KV.nc.soVT + ' vị trí: ' + KV.nc.ds.join(' · ') : 'chưa ghi vị trí', so: KV.nc.soVT, dv: 'vị trí', tuDong: KV.nc.soVT ? 'Xong' : 'Chưa làm' };
      if (ma === 'DV10') { var k = KV.vs; return { chu: k.xong + '/' + k.tong + ' cụm xong (' + k.pt + '%)' + (k.mot ? ' · ' + k.mot + ' cụm một phần' : ''), so: k.pt, dv: '%', tuDong: k.tong ? (k.xong >= k.tong ? 'Xong' : k.coLam ? 'Làm một phần' : 'Chưa làm') : '' }; }
      if (ma === 'DV09') return { chu: (KV.tuoi.da + KV.tuoi.mua) + '/' + KV.tuoi.tong + ' vị trí (' + KV.tuoi.pt + '%)' + (KV.tuoi.mua ? ' · ' + KV.tuoi.mua + ' mưa không cần tưới' : ''), so: KV.tuoi.pt, dv: '%', tuDong: KV.tuoi.tong ? (KV.tuoi.pt >= 100 ? 'Xong' : KV.tuoi.coLam ? 'Làm một phần' : 'Chưa làm') : '' };
      if (ma === 'DV12') { var mo = function (k, t) { var x = F.nuoc[k]; if (x.hong && x.dung == null) return t + ' đang hỏng từ ' + x.hong.slice(8, 10) + '/' + x.hong.slice(5, 7) + ', chờ sửa'; return t + ' ' + (x.dung == null ? 'chưa có số' : x.dung + ' m³') + (x.truoc != null ? ' (hôm trước ' + x.truoc + ')' : ''); };
        return { chu: mo('DH01', 'ĐH1') + ' · ' + mo('DH02', 'ĐH2'), so: (F.nuoc.DH01.dung || 0) + (F.nuoc.DH02.dung || 0), dv: 'm³' }; }
      if (ma === 'DV17') { var VU = F.vuonUom; var t = [VU.cham.length ? VU.cham.join(', ') : '', VU.uom ? 'ươm ' + VU.uom + ' cây' : '', VU.xuat ? 'xuất ' + VU.xuat + ' cây' : ''].filter(String);
        return { chu: t.length ? t.join(' · ') : 'chưa ghi', so: VU.uom + VU.xuat, dv: 'cây', tuDong: VU.ghi ? 'Xong' : '' }; }
      if (ma === 'CN04') return { chu: F.vanChuyen.tong + ' chuyến' + (F.vanChuyen.racCatTia ? ' (rác cắt tỉa ' + F.vanChuyen.racCatTia + ')' : ''), so: F.vanChuyen.tong, dv: 'chuyến', tuDong: F.vanChuyen.tong ? 'Xong' : '' };
    }
    if (loai === 'P') { var q = (D.Phieu || []).filter(function (y) { return y['Mã phiếu'] === ma; })[0]; return { chu: 'phiếu ' + (q ? q['Trạng thái'] : ''), so: 1, dv: 'phiếu' }; }
    var n = soNg(r); return { chu: n ? n + ' người' + (r['Tiến độ'] && r['Trạng thái'] !== 'Xong' ? ' · ~' + num(r['Tiến độ']) + '%' : '') : '—', so: n, dv: 'người' };
  };
  F.viec = gv.map(function (r) { var kl = KL(r); var tt = kl.tuDong || r['Trạng thái'] || 'Chưa làm';
    var nguoi = String(r['Người'] || '').split(/\s*,\s*/).filter(String);
    return { ma: r['Mã'], doi: r['Đội'], ten: r['Nội dung'] || '', nguon: String(r['Mã nguồn'] || '').split(':')[0], maNguon: r['Mã nguồn'] || '', viTri: (function () { var m = String(r['Mã vị trí'] || '').split(/[|,]\s*/).filter(Boolean); return m.length ? tomTatVT_(m, C.vitri, tenVT) : tenHien_(r['Vị trí']); })(), nguoi: nguoi,
      trangThai: tt, lyDo: tt === 'Xong' ? '' : (r['Lý do'] === 'Khác' ? 'lý do: khác (chưa ghi rõ)' : (r['Lý do'] || '')), kl: kl }; });
  F.keHoach = { tong: F.viec.length, xong: F.viec.filter(function (v) { return v.trangThai === 'Xong'; }).length };
  return F;
}
if (typeof window !== 'undefined') window.tongHopNgay_ = tongHopNgay_;

/* 28/12: mục đích phun của một lần tick (DV04/05/06). Lượt phun cây bóng mát kỳ T01.2027 ghi trước 28/12 chưa có mục đích → Phòng bệnh (anh đã xác nhận) */
function mdTick_(r) { var s = String(r['Mục đích phun'] || '').trim(); if (s) return s.split(/\s*[,|]\s*/).filter(String);
  if (r['Mã việc'] === 'DV06' && r['Kỳ'] === 'T01.2027' && String(r['Ngày xong'] || r['Ngày'] || '').slice(0, 10) <= '2026-12-27') return ['Phòng bệnh']; return []; }
if (typeof window !== 'undefined') window.mdTick_ = mdTick_;
/* 27/12: ghi CỤ THỂ nơi đã làm (nhổ cỏ, việc định kỳ đã tick): gom theo khu; villa ghi đúng số villa theo từng mặt; Khu công cộng ghi tên từng vị trí */
function chiTietVT_(ma, goc, tenKhac) {
  goc = goc || []; var seen = {}; ma = (ma || []).filter(function (m) { if (!m || seen[m]) return false; seen[m] = 1; return true; });
  var vil = {}, vilT = [], kv = {}, kvT = [], khac = [];
  ma.forEach(function (m) { var v = goc.filter(function (y) { return y.ma === m; })[0]; if (!v) { khac.push(tenKhac ? tenKhac(m) : m); return; }
    var mv = String(v.kv || '').match(/^villa\s*0*(\d+)$/i);
    if (mv) { var mat = String(v.ten || '').replace(/\s*villa\s*$/i, '').trim().toLowerCase() || 'villa'; if (!vil[mat]) { vil[mat] = []; vilT.push(mat); } if (vil[mat].indexOf(+mv[1]) < 0) vil[mat].push(+mv[1]); return; }
    var k = laPublic_(v.cum) || laPublic_(v.kv) ? 'Khu công cộng' : tenHien_(v.kv || v.cum || ''); if (!kv[k]) { kv[k] = []; kvT.push(k); }
    var t = String(v.ten || ''); if (k === 'Hotel' && t.length > k.length + 1 && t.slice(-k.length - 1).toLowerCase() === ' ' + k.toLowerCase()) t = t.slice(0, -k.length - 1);
    if (kv[k].indexOf(t) < 0) kv[k].push(t); });
  var out = kvT.map(function (k) { var ds = kv[k]; return ds.length === 1 && ds[0] === k ? k : k + ': ' + ds.join(', '); });
  if (vilT.length) out.push('Villa: ' + vilT.map(function (mat) { return mat + ' villa ' + vil[mat].sort(function (a, b) { return a - b; }).join(', '); }).join('; '));
  return out.concat(khac);
}
/* 25/12: tóm tắt nơi làm từ mã vị trí (dùng chung app + máy chủ): Khu công cộng liệt kê tên từng vị trí đã chọn; cụm khác giữ cách cũ (≤3 khu ghi tên, nhiều hơn ghi số khu) */
function laPublic_(c) { return /^public$/i.test(String(c || '').trim()); }
function tenCum_(c) { return laPublic_(c) ? 'Khu công cộng' : c; }
function tenHien_(s) { return String(s == null ? '' : s).replace(/\bPublic\b/g, 'Khu công cộng'); }
function tomTatVT_(ma, goc, tenKhac) {
  var chon = {}; (ma || []).forEach(function (m) { chon[m] = 1; }); goc = goc || [];
  var cums = []; goc.forEach(function (v) { if (chon[v.ma] && cums.indexOf(v.cum) < 0) cums.push(v.cum); });
  var khac = (ma || []).filter(function (m) { return !goc.some(function (v) { return v.ma === m; }); });
  var t = cums.map(function (c) { var tat = goc.filter(function (v) { return v.cum === c; }); var co = tat.filter(function (v) { return chon[v.ma]; }); var ten = tenCum_(c);
    if (co.length === tat.length) return ten + ' (cả cụm)';
    if (laPublic_(c)) return ten + ': ' + co.map(function (v) { return v.ten; }).join(', ');
    var kv = []; co.forEach(function (v) { if (kv.indexOf(v.kv) < 0) kv.push(v.kv); });
    return kv.length <= 3 ? kv.map(tenHien_).join(', ') : ten + ': ' + kv.length + ' khu'; });
  return t.concat(khac.map(function (m) { return tenKhac ? tenKhac(m) : m; })).join(' · ');
}
