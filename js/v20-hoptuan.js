/* GreenLog 0.21 (nhánh hop-tuan-pqc) · 15/12/2026 · HỌP TUẦN MVP – PQC: một phiên, một nguồn số liệu
   - Phiên họp cố định theo thứ Hai họp (giờ VN): tuần đối chiếu M-14..M-8, tuần báo cáo M-7..M-1, tuần kế hoạch M..M+6.
     Thứ Bảy, Chủ nhật đã chuẩn bị cho thứ Hai kế tiếp; mở lại thứ Hai vẫn đúng hồ sơ.
   - Tổ trưởng: một màn "Chuẩn bị họp tuần" 3 bước, nháp tự lưu trên máy theo người · đội · phiên, gửi một lần.
   - Pháp: rà soát hai đội + phần quản lý PQC, xác nhận chung một lần (không có báo cáo "đội thứ ba").
   - Trưởng bộ phận: tổng quan 3 dòng, yêu cầu giải trình, mở họp, danh sách tồn trước duyệt, duyệt có bản chốt (biên bản 7 phần).
   - Không tạo bảng mới: dùng KeHoachTuan, BaoCaoTuan, Hop, NhacNho; bỏ chọn kế hoạch = "Đã bỏ" (không xóa). */
(function () {
  const API = window.GL_API; const G = window.GL; if (!API || !G) return; const S = G.S; const { esc, chay, bao } = G;
  const DOI2 = ['Đội khu vực', 'Đội cơ động']; const RS = 'Rà soát PQC'; const MA_DOI = { 'Đội khu vực': 'kv', 'Đội cơ động': 'cd' };
  const hn = () => API.ngay(); const cn = (d, n) => G.congNgay(d, n); const n5 = (d) => G.ngayVN(d).slice(0, 5);
  const so = (n, k) => G.so(Math.round((+n || 0) * 10) / 10, k == null ? 1 : k);
  const laTBP = () => !!(G.laAnhVu && G.laAnhVu()); const laPhap = () => !!(S.u && S.u.nhom === 'Quản lý nhà thầu');
  const doiToi = () => (S.u && DOI2.includes(S.u.doi) ? S.u.doi : '');
  const json = (v, d) => { if (v && typeof v === 'object') return v; try { const x = JSON.parse(v || ''); return x == null ? d : x; } catch (e) { return d; } };
  const KHONG = /Đã bỏ|Xóa/;
  const NHOM = ['', 'Thường xuyên', 'Định kỳ', 'Trồng mới, trồng dặm, cải tạo', 'Vườn ươm', 'Sức khỏe cây, dịch hại', 'Vận hành, bảo trì, vận chuyển', 'Phát sinh khác'];

  /* ---------- 1. PHIÊN HỌP CỐ ĐỊNH ---------- */
  G.phienHop = (ngay) => {
    const d = ngay || hn(); const dow = new Date(d + 'T00:00:00').getDay();
    const M = dow === 6 ? cn(d, 2) : dow === 0 ? cn(d, 1) : cn(d, -(dow - 1));
    const p = { ma: 'HT' + M.replace(/-/g, '').slice(2), hop: M, doiChieu: { tu: cn(M, -14), den: cn(M, -8) }, baoCao: { tu: cn(M, -7), den: cn(M, -1) }, keHoach: { tu: M, den: cn(M, 6) } };
    p.tamTinh = hn() <= p.baoCao.den ? hn() : ''; return p;
  };
  const tenTuan = (t) => `${n5(t.tu)}–${G.ngayVN(t.den)}`;

  /* ---------- 2. ĐỘI CỦA MỘT DÒNG (theo mã đội / vai trò, không theo chuỗi mô tả) ---------- */
  const doiNguoi = (ten) => { ten = String(ten || '').trim(); if (!ten) return ''; const n = ((S.dm && S.dm.nguoi) || []).find((x) => x.ten === ten); if (n && DOI2.includes(n.doi)) return n.doi;
    const c = ((S.dm && S.dm.congnhan) || []).find((x) => x.ten === ten); const dc = c && (c.doi || c.to || c['Đội']); return DOI2.includes(dc) ? dc : ''; };
  G.doiCuaDong = (bang, r) => { if (!r) return ''; for (const c of ['Đội', 'Đội/Người', 'Giao đội', 'Giao cho', 'Đội phụ trách']) if (DOI2.includes(r[c])) return r[c];
    for (const c of ['Người tick', 'Người phun', 'Người ghi', 'Người', 'Người phát hiện', 'Người báo']) { const x = doiNguoi(r[c]); if (x) return x; } return ''; };

  /* ---------- 3. BỘ TỔNG HỢP DÙNG CHUNG ---------- */
  const NGUON_KL = [ // bảng → nhóm việc · mã liên kết · ngày nghiệp vụ · đơn vị (khối lượng lấy từ G.tongHopTuan)
    [/^Trồng cây/, 3, 'sotrongcay'], [/^Vườn ươm/, 4, 'vuonuom'], [/^Phun|^Bón/, 2, 'phunbon'], [/^Vận chuyển/, 6, 'vanchuyen'], [/^Việc phát sinh/, 0, ''], [/./, 1, '']];
  const nhomDK = (maV) => (/^DV(09|10|11)$/.test(maV) ? 1 : 2);
  async function tongHop(ph, doi) {
    const th = await G.tongHopTuan(ph.baoCao.tu, { pqc: true, doi, tatCa: true });
    const kq = { ph, doi, th, thieu: (th.thieu || []).slice() };
    const d = await G.docNhieu([{ bang: 'KeHoachTuan', loc: { 'Tuần': [ph.doiChieu.tu, ph.baoCao.tu, ph.keHoach.tu] } }, { bang: 'HoanViec', gioiHan: 3000 }, { bang: 'Phieu', gioiHan: 2000 },
      { bang: 'ViecPhatSinh', loc: { 'Ngày': { tu: ph.baoCao.tu, den: ph.baoCao.den } } }, { bang: 'NhacNho', gioiHan: 1500 }, { bang: 'DuaVaoHop', gioiHan: 800 }, { bang: 'KhoKhan', loc: { 'Ngày': { tu: ph.baoCao.tu, den: cn(ph.baoCao.den, 1) } } },
      { bang: 'DichHai', gioiHan: 800 }, { bang: 'SuKien', gioiHan: 300 }, { bang: 'GiaoViecNgay', loc: { 'Ngày': { tu: ph.baoCao.tu, den: ph.baoCao.den } } }, { bang: 'BaoCaoTuan', loc: { 'Tuần': ph.baoCao.tu } }, { bang: 'Hop', gioiHan: 80 },
      { bang: 'DiemDanh', loc: { 'Ngày': { tu: ph.baoCao.tu, den: ph.baoCao.den } } }, { bang: 'TangCa', loc: { 'Ngày': { tu: ph.baoCao.tu, den: ph.baoCao.den } } }]);
    kq.thieu = kq.thieu.concat(d._thieu || []);
    const pqc = (b) => (G.locPQC ? G.locPQC(b, d[b] || []) : d[b] || []);
    const cuaDoi = (b, r) => !doi || G.doiCuaDong(b, r) === doi;
    const loc = (b) => pqc(b).filter((r) => cuaDoi(b, r));
    kq.chuaRo = G.phamVi ? ['ViecPhatSinh', 'KhoKhan', 'DuaVaoHop'].flatMap((b) => (d[b] || []).filter((r) => G.phamVi(b, r) === '?' && !G.doiCuaDong(b, r)).map((r) => ({ b, r }))) : [];
    kq.bc = (d.BaoCaoTuan || []).filter((x) => x['Tuần'] === ph.baoCao.tu); kq.hopRow = (d.Hop || []).find((x) => x['Mã họp'] === ph.ma) || null; kq.hopTruoc = (d.Hop || []).filter((x) => x['Mã họp'] < ph.ma && x['Trạng thái'] === 'Đã duyệt kết thúc').slice(-1)[0] || null;
    const khAll = loc('KeHoachTuan').filter((x) => !KHONG.test(x['Trạng thái'] || ''));
    kq.kh = khAll.filter((x) => x['Tuần'] === ph.baoCao.tu); kq.khMoi = khAll.filter((x) => x['Tuần'] === ph.keHoach.tu);
    kq.khKhongDoi = pqc('KeHoachTuan').filter((x) => x['Tuần'] === ph.keHoach.tu && !KHONG.test(x['Trạng thái'] || '') && !G.doiCuaDong('KeHoachTuan', x));
    const hoan = d.HoanViec || []; const gv = d.GiaoViecNgay || [];
    /* BƯỚC 1: đối chiếu hai chiều */
    const dong = [];
    kq.kh.forEach((x) => {
      const ho = hoan.find((h) => h['Mã KHT'] === x['Mã KHT']);
      if (x['Mã việc']) { const r = th.dinhKy.find((y) => y.maV === x['Mã việc'] && y.kv === x['Cụm']);
        const co = r && (r.nay > 0 || r.dangDS.length); dong.push({ khoa: 'KHT|' + x['Mã KHT'], nhom: nhomDK(x['Mã việc']), viec: G.dvTen(x['Mã việc']), noi: x['Cụm'] || G.tenVT(x['Mã vị trí']), doi: G.doiCuaDong('KeHoachTuan', x), maKHT: x['Mã KHT'],
          tt: co ? 'co' : ho ? 'hoan' : 'chuaGhi', kq: r ? r.cau : '', con: r ? (r.dangLam || '') + (r.conLai ? `${r.dangLam ? ' · ' : ''}Còn ${r.conLai} ${r.dv}` : ' · Đã xong đợt') : '', ho, link: '#/bcviec/' + encodeURIComponent('dk/' + x['Mã việc']), r }); return; }
      const g = gv.filter((y) => y['Mã nguồn'] === 'KHT:' + x['Mã KHT']); const xong = /Hoàn thành/.test(x['Trạng thái']) || g.some((y) => y['Trạng thái'] === 'Xong'); const dang = g.some((y) => /Đang|Làm tiếp/.test(y['Trạng thái'] || '')) || !!x['Hoạt động gần nhất'];
      dong.push({ khoa: 'KHT|' + x['Mã KHT'], nhom: 7, viec: x['Nội dung'], noi: G.tenVT(x['Mã vị trí']) || x['Cụm'] || '', doi: G.doiCuaDong('KeHoachTuan', x), maKHT: x['Mã KHT'], tt: xong || dang ? 'co' : ho ? 'hoan' : 'chuaGhi', kq: xong ? 'Đã xong' : dang ? 'Đang làm' : '', con: dang && !xong ? 'Đang làm' : '', ho });
    });
    th.dinhKy.filter((r) => (r.nay > 0 || r.dangDS.length) && !r.dk).forEach((r) => dong.push({ khoa: 'DK|' + r.maV + '|' + r.kv, nhom: nhomDK(r.maV), viec: r.viec, noi: r.kv, tt: 'ngoaiKH', kq: r.cau, con: r.dangLam || (r.conLai ? `Còn ${r.conLai} ${r.dv}` : ''), link: '#/bcviec/' + encodeURIComponent('dk/' + r.maV), r }));
    th.khoiLuong.forEach((r) => { const m = NGUON_KL.find(([re]) => re.test(r.viec)); if (!m || !m[1]) return; if (!r.nay) return;
      dong.push({ khoa: 'KL|' + r.viec + '|' + r.kv + '|' + r.dv, nhom: m[1], viec: r.viec, noi: r.kv, tt: 'kl', kq: r.cau, con: '', link: m[2] ? '#/bcviec/' + m[2] : '', r }); });
    loc('DichHai').filter((x) => !/Đã duyệt/.test(x['Trạng thái (Phát hiện/Đang xử lý/Báo xong/Đã duyệt)'] || '')).forEach((x) => dong.push({ khoa: 'DH|' + x['Mã DH'], nhom: 5, viec: `${x['Loại dịch hại'] || 'Dịch hại'} · ${x['Tên cây'] || ''}`, noi: G.tenVT(x['Mã vị trí'], x['Vị trí chi tiết']) || x['Cụm'] || '', tt: 'kl', kq: x['Trạng thái (Phát hiện/Đang xử lý/Báo xong/Đã duyệt)'] || '', con: x['Mức độ'] || '', link: '#/dichhai' }));
    kq.dong = dong;
    /* phát sinh: mở từ trước, nhận mới, có hoạt động, xong trong tuần, còn mở cuối tuần — mỗi mã một việc */
    const a = ph.baoCao.tu, b = ph.baoCao.den + ' 99'; const ps = [];
    loc('ViecPhatSinh').forEach((x) => ps.push({ ma: x['Mã PS'] || ('PS-' + x['Ngày'] + '-' + (x['Bắt đầu'] || '')), loai: 'Việc phát sinh', nd: x['Mô tả'] || x['Loại việc'] || '', noi: G.tenVT(x['Mã vị trí'], x['Vị trí khác']), tt: x['Trạng thái'] || 'Đã làm', ngay: x['Ngày'], gio: x['Số giờ'] ? so(x['Số giờ']) + ' giờ' : '', anh: x['Ảnh sau'] || x['Ảnh trước'] || '' }));
    loc('Phieu').forEach((x) => { const tao = String(x['Giờ tạo'] || ''); const xong = String(x['Giờ xong'] || x['Giờ duyệt'] || ''); const mo = !/Đã duyệt|Báo xong|Hủy/.test(x['Trạng thái'] || '');
      if (tao > b) return; if (!mo && xong && xong < a) return;
      ps.push({ ma: x['Mã phiếu'], loai: 'Phiếu', nd: x['Mô tả'] || x['Loại lỗi'] || '', noi: G.tenVT(x['Mã vị trí'], x['Vị trí khác']), tt: x['Trạng thái'] || '', ngay: tao.slice(0, 10), choLam: mo && !/Đang làm/.test(x['Trạng thái'] || ''), moTuDau: tao < a, xongTrongTuan: !mo && xong >= a && xong <= b, buocTiep: mo ? 'Còn mở · ' + (x['Hạn'] ? 'hạn ' + G.ngayVN(String(x['Hạn']).slice(0, 10)) : 'chưa có hạn') : '' }); });
    kq.phatSinh = ps;
    /* BƯỚC 2: nhắc nhở, giải trình, tồn tại */
    const bcDoi = doi ? kq.bc.find((x) => x['Đội'] === doi) : null; const ctDoi = json(bcDoi && bcDoi['Chi tiết'], {});
    const luuY = [];
    loc('NhacNho').filter((x) => (G.nnMo ? G.nnMo(x) : !/Đã xong|Bỏ/.test(x['Trạng thái'] || '')) || (x['Ngày'] >= a && x['Ngày'] <= ph.baoCao.den)).forEach((x) => {
      const traLoi = (ctDoi.phanHoi || {})[x['Mã']] || (x['Phản hồi'] ? { nd: x['Phản hồi'], ai: x['Người phản hồi'], luc: x['Giờ phản hồi'] } : null);
      luuY.push({ tt: G.ttNN ? G.ttNN(x) : '', ma: x['Mã'], bang: 'NhacNho', loai: /^Chỉ đạo họp/.test(x['Nguồn'] || '') ? 'chiDao' : x['Cần giải trình'] === 'Có' ? 'giaiTrinh' : x['Mã phiếu'] ? 'hanhDong' : 'traoDoi', nd: x['Nội dung'], han: x['Hạn'] || '', doi: x['Giao đội'], noi: x['Khu vực'] || '', anh: x['Ảnh'] || '', phieu: x['Mã phiếu'] || '', traLoi, ttTraoDoi: G.ttNN ? G.ttNN(x) : x['Trạng thái'], cauHoi: x['Câu hỏi giải trình'] || '' }); });
    loc('DuaVaoHop').filter((x) => x['Trạng thái'] === 'Chờ họp').forEach((x) => luuY.push({ ma: x['Mã'], bang: 'DuaVaoHop', loai: 'traoDoi', nd: (x['Loại'] === 'Pha kỵ' ? '⚠ Pha kỵ: ' : '') + x['Nội dung'], doi: x['Đội'] || '', anh: x['Ảnh'] || '' }));
    loc('KhoKhan').forEach((x) => luuY.push({ ma: x['Mã'], bang: 'KhoKhan', loai: 'traoDoi', nd: `${x['Loại'] ? x['Loại'] + ': ' : ''}${x['Mô tả'] || x['Nội dung'] || ''}`, doi: G.doiCuaDong('KhoKhan', x) }));
    if (kq.hopTruoc) json(kq.hopTruoc['Lưu ý'], []).filter((x) => /Theo dõi|Giao phiếu/.test(x.xl || '') && (!doi || !x.doi || x.doi === doi)).forEach((x) => luuY.push({ ma: 'HT:' + (x.ma || x.nd.slice(0, 30)), bang: 'Hop', loai: x.phieu ? 'hanhDong' : 'traoDoi', nd: '↺ Họp ' + n5(String(kq.hopTruoc['Bắt đầu']).slice(0, 10)) + ': ' + x.nd, phieu: x.phieu || '' }));
    kq.luuY = luuY;
    /* nguồn lực theo ngày (đội) */
    const dd = loc('DiemDanh'); kq.nhanLuc = []; for (let x = ph.baoCao.tu; x <= ph.baoCao.den; x = cn(x, 1)) { const r = dd.filter((y) => y['Ngày'] === x); kq.nhanLuc.push({ ngay: x, co: r.length > 0, tt: r.reduce((s, y) => s + (+y['Công'] || 0), 0), hd: G.congHD ? G.congHD(x) : 0 }); }
    kq.tangCa = loc('TangCa').reduce((s, y) => s + (+y['Số giờ'] || 0), 0);
    kq.hoan = hoan; kq.phieu = loc('Phieu'); kq.suKien = (d.SuKien || []).filter((x) => { const n = String(x['Bắt đầu'] || '').slice(0, 10); return n >= ph.keHoach.tu && n <= ph.keHoach.den && (!doi || !x['Đội phụ trách'] || x['Đội phụ trách'] === doi); });
    kq.bcDoi = bcDoi; kq.ct = ctDoi;
    return kq;
  }
  G.hopTongHop = tongHop;

  /* gợi ý kế hoạch 4 nguồn, gộp trùng theo khóa */
  function goiY(kq) {
    const ph = kq.ph; const out = []; const co = new Set(); const them = (x) => { if (co.has(x.khoa)) return; co.add(x.khoa); out.push(x); };
    kq.khMoi.forEach((x) => them({ khoa: khoaKHT(x), ten: x['Mã việc'] ? G.dvTen(x['Mã việc']) : x['Nội dung'], noi: x['Cụm'] || G.tenVT(x['Mã vị trí']) || '', ly: x['Nguồn'] || 'Đã đăng ký', da: true, kht: x }));
    kq.kh.forEach((x) => { const r = kq.dong.find((y) => y.maKHT === x['Mã KHT']); const xong = r && r.r && !r.r.conLai; if (xong || /Hoàn thành/.test(x['Trạng thái'])) return;
      them({ khoa: x['Mã việc'] ? 'DK|' + x['Mã việc'] + '|' + x['Cụm'] : 'TIEP|' + x['Mã KHT'], ten: x['Mã việc'] ? G.dvTen(x['Mã việc']) : x['Nội dung'], noi: x['Cụm'] || G.tenVT(x['Mã vị trí']) || '', ly: r && r.tt === 'co' ? `Tiếp tục · ${r.con}` : r && r.tt === 'hoan' ? 'Hoãn tuần trước' : 'Chưa có ghi nhận tuần trước', maV: x['Mã việc'], cum: x['Cụm'], tuKHT: x['Mã KHT'], nd: x['Nội dung'] }); });
    kq.th.dinhKy.filter((r) => r.dangDS.length && !r.dk).forEach((r) => them({ khoa: 'DK|' + r.maV + '|' + r.kv, ten: r.viec, noi: r.kv, ly: 'Đang làm dở · ' + r.dangLam, maV: r.maV, cum: r.kv }));
    kq.phieu.filter((x) => !/Đã duyệt|Báo xong|Hủy/.test(x['Trạng thái'] || '')).forEach((x) => them({ khoa: 'P|' + x['Mã phiếu'], ten: '🎫 ' + (x['Mô tả'] || x['Loại lỗi'] || x['Mã phiếu']), noi: G.tenVT(x['Mã vị trí'], x['Vị trí khác']), ly: `Phiếu ${x['Mã phiếu']} · ${x['Trạng thái'] || ''}`, bb: !!(x['Hạn'] && String(x['Hạn']).slice(0, 10) <= ph.keHoach.den), phieu: x['Mã phiếu'] }));
    kq.suKien.forEach((x) => them({ khoa: 'SK|' + x['Mã SK'], ten: '🎉 Chuẩn bị ' + x['Tên'], noi: G.tenVT(x['Mã vị trí'], x['Vị trí khác']), ly: 'Sự kiện ' + G.gioVN(x['Bắt đầu']), bb: true, maSK: x['Mã SK'] }));
    return out;
  }
  const khoaKHT = (x) => x['Khóa KH'] || (x['Mã việc'] ? 'DK|' + x['Mã việc'] + '|' + x['Cụm'] : x['Mã phiếu'] ? 'P|' + x['Mã phiếu'] : 'KHT|' + x['Mã KHT']);

  /* ---------- 4. NHÁP TRÊN MÁY ---------- */
  const khoaNhap = (doi, ph) => `gl_hopnhap|${S.u.ten}|${doi}|${ph.ma}`;
  const docNhap = (doi, ph) => Object.assign({ vt: {}, kl: {} }, json(localStorage.getItem(khoaNhap(doi, ph)), null) || { kh: {}, phanHoi: {}, chon: {}, them: [], gc: '', tt: 'Chưa lưu' });
  const luuNhap = (doi, ph, n) => { n.luc = API.bayGio(); if (n.tt !== 'Đã gửi' || n.sua) n.tt = 'Đã lưu trên máy'; try { localStorage.setItem(khoaNhap(doi, ph), JSON.stringify(n)); } catch (e) { /* đầy bộ nhớ */ } return n; };
  G._hopNhap = { docNhap, luuNhap, khoaNhap };

  /* ---------- 5. MÀN TỔ TRƯỞNG: CHUẨN BỊ HỌP TUẦN ---------- */
  const st = { mo: {} };
  async function manDoi(doi, maPhien) {
    const ph = maPhien ? phienTuMa(maPhien) : G.phienHop(); const thay = laTBP() && doi !== doiToi();
    const m = G.khung('Chuẩn bị họp tuần · ' + doi, `Họp ${G.thu(ph.hop)} ${G.ngayVN(ph.hop)} · báo cáo ${tenTuan(ph.baoCao)} · kế hoạch ${tenTuan(ph.keHoach)}`, '#/hop');
    if (!laTBP() && !laPhap() && doiToi() !== doi) { m.innerHTML = G.trong('Anh/chị chỉ xem và cập nhật đội của mình.'); return; }
    const dl = st.dungLai; st.dungLai = null; const kq = dl && dl.k === ph.ma + '|' + doi ? dl.kq : await tongHop(ph, doi); const gy = goiY(kq); const n = docNhap(doi, ph); const bcDoi = kq.bcDoi;
    const mauBC = dl && dl.k === ph.ma + '|' + doi && dl.mau ? dl.mau : G.tuanBC ? await G.tuanBC(ph.baoCao.tu, { kh: { [doi]: kq.kh }, dong: { [doi]: kq.dong }, ct: { [doi]: json(bcDoi && bcDoi['Chi tiết'], {}) } }).catch((e) => { console.warn(e); return null; }) : null;
    /* vị trí, khối lượng đã đăng ký (lần gửi trước) làm giá trị ban đầu */
    kq.khMoi.forEach((x) => { const k = khoaKHT(x); const v = String(x['Mã vị trí'] || '').split('|').filter(Boolean); if (x['Mã việc'] && v.length && !(k in n.vt)) n.vt[k] = v; if (x['Khối lượng'] && !(k in n.kl) && !x['Mã việc']) n.kl[k] = x['Khối lượng']; });
    const khoaHop = kq.hopRow && /Đang họp|Đang chốt|Đã duyệt kết thúc/.test(kq.hopRow['Trạng thái'] || '') ? kq.hopRow['Trạng thái'] : '';
    const choSua = !laPhap() && (!khoaHop || laTBP());
    // chọn mặc định: đã đăng ký + bắt buộc; nháp đè lên
    gy.forEach((x) => { if (!(x.khoa in n.chon) && (x.da || x.bb)) n.chon[x.khoa] = true; });
    /* 02/01/2027: bỏ phần Gợi ý — chỉ giữ việc đã đăng ký và sự kiện (tự vào kế hoạch); gợi ý khác (tiếp tục, phiếu) không còn chọn */
    gy.forEach((x) => { if (!(x.da || x.bb) && /^(TIEP|P)\|/.test(x.khoa)) delete n.chon[x.khoa]; if (x.da || x.bb) n.chon[x.khoa] = true; });
    const chuaGhi = kq.dong.filter((x) => x.tt === 'chuaGhi' && !(n.kh[x.khoa] && n.kh[x.khoa].tt));
    const gt = kq.luuY.filter((x) => x.loai === 'giaiTrinh'); const gtThieu = gt.filter((x) => !(n.phanHoi[x.ma] && n.phanHoi[x.ma].nd) && !(x.traLoi && x.traLoi.nd));
    const canKT = chuaGhi.length + gtThieu.length;
    const chip = (t) => `<span class="chip ${/Đã gửi/.test(t) ? 'xanh' : /Lỗi/.test(t) ? 'do' : 'cam'}">${esc(t)}</span>`;
    const ttGui = bcDoi && bcDoi['Trạng thái'] === 'Đã gửi' ? `Đã gửi ${String(bcDoi['Giờ gửi'] || '').slice(11, 16)} ${n5(String(bcDoi['Giờ gửi'] || '').slice(0, 10))}${bcDoi['Thay mặt'] ? ' · ' + esc(bcDoi['Người gửi']) + ' gửi thay' : ''}${G.guiMuon && G.guiMuon(ph, bcDoi['Giờ gửi']) ? ' · gửi muộn' : ''}` : '';
    const han = G.hanGuiTuan ? G.hanGuiTuan(ph) : ''; const quaHan = han && !ttGui && API.bayGio().slice(0, 16) > han;
    let h = thay ? `<div class="canh-bao" style="background:#FFF4D6;border-color:#E3B341">✍ Trưởng bộ phận đang xem/cập nhật <b>thay mặt ${esc(doi)}</b>. App ghi người thao tác thật, không ghi là tổ trưởng đã xác nhận.</div>` : '';
    if (khoaHop) h += `<div class="canh-bao">🔒 Phiên họp ${esc(khoaHop.toLowerCase())}${laTBP() ? ' · Trưởng bộ phận vẫn mở được mục cần bổ sung.' : ' · cần sửa thì báo Trưởng bộ phận mở lại.'}</div>`;
    if (kq.thieu.length) h += `<div class="canh-bao do">⚠ Một số nguồn tải lỗi hoặc chạm giới hạn dòng: ${esc(kq.thieu.join(', '))}. Số liệu liên quan <b>chưa đủ</b>, không phải bằng 0. Kéo xuống để tải lại.</div>`;
    h += `<div class="the hang" style="flex-wrap:wrap;gap:8px"><div class="gian"><b>${canKT ? `Cần kiểm tra: ${canKT}` : '✅ Không có ngoại lệ'}</b><div class="mo">${ph.tamTinh ? 'Tạm tính đến ' + G.ngayVN(ph.tamTinh) + ' · ' : ''}Nháp: ${chip(n.tt)}${ttGui ? ' · ' + (/muộn/.test(ttGui) ? `<span class="chip do">${esc(ttGui)}</span>` : chip(ttGui)) : ''}${han ? ` · Hạn gửi: <b${quaHan ? ' style="color:#b3261e"' : ''}>${G.thu(ph.baoCao.den)} ${n5(ph.baoCao.den)} 20:00${quaHan ? ' (đã quá hạn)' : ''}</b>` : ''}</div></div>
      ${canKT ? '<button class="nut nho chinh" id="denNL">Đến mục đầu tiên ›</button>' : '<a class="nut nho chinh" href="#buoc3" id="denKH">Sang kế hoạch ›</a>'}</div>`;
    /* BƯỚC 1 */
    const dongHTML = (x) => { const r = n.kh[x.khoa] || {}; const lb = x.tt === 'ngoaiKH' ? '<span class="chip vang">Ngoài kế hoạch</span> ' : x.tt === 'hoan' ? '<span class="chip">Hoãn</span> ' : '';
      const xl = x.tt === 'chuaGhi' ? `<div class="chon" style="margin:4px 0 0">${['Đã làm, bổ sung nhật ký', 'Chưa làm', 'Cần xác minh'].map((k) => `<button type="button" data-kh="${esc(x.khoa)}" data-v="${k}" class="${r.tt === k ? 'dang' : ''}" ${choSua ? '' : 'disabled'}>${k}</button>`).join('')}</div>
        ${r.tt === 'Chưa làm' ? `<div class="chon" style="margin:4px 0 0">${['☔ Mưa', 'Thiếu người', 'Thiếu vật tư', 'Máy hỏng', 'Ưu tiên việc khác'].map((k) => `<button type="button" data-ly="${esc(x.khoa)}" data-v="${k}" class="${r.ly === k ? 'dang' : ''}">${k}</button>`).join('')}<button type="button" data-tiep="${esc(x.khoa)}" class="${r.tiep !== false ? 'dang' : ''}">${r.tiep !== false ? '✓ ' : ''}Tiếp tục tuần tới</button></div>` : ''}
        ${r.tt === 'Đã làm, bổ sung nhật ký' ? `<div class="mo">Ghi bổ sung nhật ký đúng ngày làm ${x.link ? `<a href="${x.link}">mở nhật ký ›</a>` : ''}; có nhật ký thì cảnh báo tự hết.</div>` : ''}${r.tt === 'Cần xác minh' ? '<div class="mo">Vẫn gửi được · Pháp và Trưởng bộ phận sẽ thấy cảnh báo.</div>' : ''}` : '';
      return `<div class="dong-cham" id="d-${esc(x.khoa)}" style="display:block;padding:8px 0;border-bottom:1px solid var(--vien2,#E7ECE6)"><div>${lb}<b>${esc(x.viec)}</b> · ${esc(x.noi || 'chưa rõ nơi')}${x.link ? ` <a class="mo" href="${x.link}">chi tiết ›</a>` : ''}</div>
        <div class="mo">${x.tt === 'chuaGhi' ? '<b style="color:#B4621E">Chưa có ghi nhận</b>' : esc(x.kq || '')}${x.con ? ' · ' + esc(x.con) : ''}${x.ho ? ' · Hoãn: ' + esc(x.ho['Lý do']) : ''}</div>${xl}</div>`; };
    const nhomHTML = (i) => { const ds = kq.dong.filter((x) => x.nhom === i); const can = ds.filter((x) => x.tt === 'chuaGhi'); const du = ds.filter((x) => x.tt !== 'chuaGhi');
      if (!ds.length) return `<div class="mo" style="padding:4px 0">${i}) ${NHOM[i]}: không phát sinh</div>`;
      return `<div style="margin-top:8px"><b>${i}) ${NHOM[i]}</b> <span class="mo">· ${ds.length} việc${can.length ? ` · <b style="color:#B4621E">${can.length} cần kiểm tra</b>` : ''}</span>${can.map(dongHTML).join('')}
        ${du.length ? `<details ${st.mo['n' + i] ? 'open' : ''} data-mo="n${i}"><summary class="mo">Đã có số liệu (${du.length}) · chạm để xem</summary>${du.map(dongHTML).join('')}</details>` : ''}</div>`; };
    h += `<details class="the" open data-mo="b1"><summary><h2 style="display:inline">Bước 1 · Xem lại tuần ${tenTuan(ph.baoCao)}</h2></summary><p class="mo" style="margin-top:4px">App tự lấy từ nhật ký, phiếu, kế hoạch. Không cần nhập lại số liệu, không cần xác nhận từng dòng đúng.</p>
      ${mauBC ? `<details ${st.mo.mauBC !== false ? 'open' : ''} data-mo="mauBC" style="margin:6px 0 10px"><summary><b>📋 Báo cáo tuần của đội (app tự lập, in vào biên bản)</b></summary><style>${G.tuanCSS}</style>${G.tuanHTML.bc(mauBC.doi[doi] || [])}
        <div class="mo" style="margin-top:4px">Số nào sai thì sửa ở nhật ký ngày đó · việc đã làm mà thiếu thì bấm "＋ Bổ sung việc bị sót" bên dưới · dòng tô màu là việc chưa đạt kế hoạch, cần ghi lý do.</div></details>` : ''}
      ${[1, 2, 3, 4, 5, 6].map(nhomHTML).join('')}
      <div style="margin-top:10px"><b>7) ${NHOM[7]}</b> <span class="mo">· ${kq.phatSinh.length} việc (mỗi mã một việc)</span>${kq.dong.filter((x) => x.nhom === 7).map(dongHTML).join('')}
      ${kq.phatSinh.map((x) => `<div style="padding:6px 0;border-bottom:1px solid var(--vien2,#E7ECE6)"><b>${esc(x.nd || x.loai)}</b> <span class="mo">· ${esc(x.ma)}</span><div class="mo">${esc(x.noi || '')}${x.noi ? ' · ' : ''}${esc(x.tt)}${x.gio ? ' · ' + esc(x.gio) : ''}${x.choLam ? ' · <b>Chờ làm</b> (không tính vào đã thực hiện)' : ''}${x.buocTiep ? ' · ' + esc(x.buocTiep) : ''}${x.anh ? ' · 📷' : ''}</div></div>`).join('') || '<div class="mo">Không phát sinh.</div>'}
      ${choSua ? '<a class="nut nho" href="#/phatsinh" style="margin-top:6px">＋ Bổ sung việc bị sót</a>' : ''}</div></details>`;
    /* BƯỚC 2 */
    const lyHTML = (x) => { const p = n.phanHoi[x.ma] || {}; const da = x.traLoi && x.traLoi.nd;
      return `<div style="padding:8px 0;border-bottom:1px solid var(--vien2,#E7ECE6)" id="l-${esc(x.ma)}"><div><span class="chip ${x.loai === 'chiDao' ? 'cam' : ''}">${x.loai === 'chiDao' ? 'Chỉ đạo của Trưởng bộ phận' + (x.han ? ' · hạn ' + G.ngayVN(x.han) : '') : x.loai === 'giaiTrinh' ? 'Cần giải trình' : x.loai === 'hanhDong' ? 'Cần hành động' : 'Trao đổi'}</span> ${esc(x.nd)}${x.phieu ? ` <a class="mo" href="#/phieu/${encodeURIComponent(x.phieu)}">🎫 ${esc(x.phieu)}</a>` : ''}</div>
        ${x.cauHoi ? `<div class="mo">Câu hỏi: ${esc(x.cauHoi)}</div>` : ''}
        ${x.loai === 'giaiTrinh' || x.loai === 'chiDao' ? (da && !p.nd ? `<div class="mo">✅ Đã trả lời: ${esc(x.traLoi.nd)} · ${esc(x.traLoi.ai || '')} ${esc(String(x.traLoi.luc || '').slice(11, 16))}</div>` : `<textarea data-ph="${esc(x.ma)}" rows="2" placeholder="${x.loai === 'chiDao' ? 'Báo đã xử lý / tiến độ (không bắt buộc)' : 'Trả lời ngắn (gõ hoặc dùng mic của bàn phím)'}" style="width:100%;margin-top:4px" ${choSua ? '' : 'disabled'}>${esc(p.nd || '')}</textarea>`) : ''}
        ${laTBP() && x.bang === 'NhacNho' && x.loai !== 'giaiTrinh' ? `<button class="nut nho" data-ycgt="${esc(x.ma)}">Yêu cầu giải trình</button>` : ''}</div>`; };
    h += `<details class="the" ${st.mo.b2 !== false ? 'open' : ''} data-mo="b2"><summary><h2 style="display:inline">Bước 2 · Phản hồi và đề xuất</h2></summary><p class="mo" style="margin-top:4px">${gt.length ? `Đã trả lời ${gt.length - gtThieu.length}/${gt.length} yêu cầu giải trình.` : 'Không có yêu cầu giải trình.'} Mục chỉ để trao đổi không cần nhập gì.</p>
      ${kq.luuY.length ? kq.luuY.sort((x, y) => ({ chiDao: 0, giaiTrinh: 1 }[x.loai] ?? 2) - ({ chiDao: 0, giaiTrinh: 1 }[y.loai] ?? 2)).map(lyHTML).join('') : '<p class="mo">Không có nhắc nhở, tồn tại trong tuần.</p>'}
      <label class="mo" style="display:block;margin-top:8px">Đề xuất, ý kiến của đội (không bắt buộc)</label><textarea id="gc" rows="2" style="width:100%" ${choSua ? '' : 'disabled'}>${esc(n.gc || '')}</textarea></details>`;
    /* BƯỚC 3 */
    const dvs = (S.dm.dauviec || []).filter((v) => (/^DV0[1-8]$/.test(v.ma) || ['DV37', 'DV38', 'DV39', 'DV40'].includes(v.ma)) && (laTBP() || (G.qv ? G.qv(v.ma) >= 2 : true)));
    const tienDo = (maV, cum) => { const r = kq.th.dinhKy.find((y) => y.maV === maV && y.kv === cum); return r ? `${r.luyKe}/${r.tong} ${r.dv} trong đợt · còn ${r.conLai}${r.dangDS.length ? ' · đang dở ' + r.dangDS.length : ''}` : ''; };
    const chonDS = Object.keys(n.chon).filter((k) => n.chon[k]);
    h += `<details class="the" open id="buoc3" data-mo="b3"><summary><h2 style="display:inline">Bước 3 · Kế hoạch tuần ${tenTuan(ph.keHoach)}</h2></summary>
      <p class="mo" style="margin-top:4px">Việc thường xuyên theo phân công (tưới, vệ sinh, nhổ cỏ) tự có trong kế hoạch, không cần chọn.</p>
      ${(() => { const co = gy.filter((x) => x.da || x.bb); return co.length ? `<div class="the" style="padding:8px;background:var(--nen2,#F3F7EE)"><b>Đã có sẵn trong kế hoạch (${co.length})</b>${co.map((x) => `<div class="mo">• ${esc(x.ten)} · ${esc(x.noi || 'phạm vi chung')}${/^SK\|/.test(x.khoa) ? ' · <b>sự kiện</b>' : x.bb ? ' · <b>phiếu đến hạn trong tuần</b>' : ' · đã đăng ký'}</div>`).join('')}</div>` : ''; })()}
      <div style="margin-top:10px"><b>Việc định kỳ · chọn đầu việc rồi chọn cụm</b>${dvs.map((v) => { const cums = [...new Set((G.dsVT(v.ma) || []).map((x) => x.cum))]; return `<details ${st.mo['dv' + v.ma] ? 'open' : ''} data-mo="dv${v.ma}" style="padding:4px 0"><summary>${esc(v.ten)} <span class="mo">${cums.filter((c) => n.chon['DK|' + v.ma + '|' + c]).length ? '· đã chọn ' + cums.filter((c) => n.chon['DK|' + v.ma + '|' + c]).length + ' cụm' : ''}</span></summary>
        <div class="chon boc">${cums.map((c) => { const k = 'DK|' + v.ma + '|' + c; return `<button type="button" data-cum="${esc(k)}" class="${n.chon[k] ? 'dang' : ''}" ${choSua ? '' : 'disabled'}>${esc(c)}<small class="mo" style="display:block">${esc(tienDo(v.ma, c))}</small></button>`; }).join('')}</div>
        ${cums.filter((c) => n.chon['DK|' + v.ma + '|' + c]).map((c) => { const k = 'DK|' + v.ma + '|' + c; const tong = (G.dsVT(v.ma) || []).filter((y) => y.cum === c).length; const ch = (n.vt[k] || []).length;
          return `<div class="hang" style="gap:6px;padding:3px 0"><span class="gian mo">📍 ${esc(c)}: <b>${ch ? `${ch}/${tong} vị trí đã chọn` : `cả cụm (${tong} vị trí)`}</b></span>${choSua ? `<button type="button" class="nut nho" data-chonvt="${esc(k)}" data-ma="${esc(v.ma)}" data-c="${esc(c)}">${ch ? 'Sửa vị trí' : 'Chọn từng vị trí'}</button>` : ''}</div>`; }).join('')}</details>`; }).join('')}</div>
      ${(() => { const dsKL = gy.filter((x) => n.chon[x.khoa] && !/^DK\|/.test(x.khoa)); return dsKL.length ? `<div style="margin-top:10px"><b>Khối lượng (không bắt buộc)</b><div class="mo">Ghi số cây, chậu, mét, m²… để cuối tuần tính được % hoàn thành.</div>${dsKL.map((x) => `<label class="hang" style="gap:6px;padding:3px 0"><span class="gian">${esc(x.ten)}${x.noi ? ' · ' + esc(x.noi) : ''}</span><input data-kl="${esc(x.khoa)}" value="${esc(n.kl[x.khoa] || '')}" placeholder="vd 120 chậu" style="width:120px" ${choSua ? '' : 'disabled'}></label>`).join('')}</div>` : ''; })()}
      <div style="margin-top:10px"><b>Việc khác đã thêm</b>${(n.them || []).map((x, i) => `<div class="hang" style="padding:4px 0">• <span class="gian">${esc(x.nd)} · ${esc(x.noi || 'phạm vi chung')}${x.sl ? ' · <b>' + esc(x.sl) + '</b>' : ''}</span>${choSua ? `<button class="nut nho" data-xthem="${i}">Bỏ</button>` : ''}</div>`).join('') || '<div class="mo">Chưa có</div>'}
      ${choSua ? '<button class="nut nho" id="themKhac" style="margin-top:6px">＋ Thêm việc khác</button>' : ''}</div></details>`;
    const soChon = chonDS.length + (n.them || []).length;
    h += `<div class="the" style="margin-bottom:30px"><b>Tóm tắt:</b> ${soChon ? soChon + ' việc trong kế hoạch tuần tới' : 'Chưa chọn việc nào (gửi được: "Không có việc bổ sung")'} · ${canKT ? `<b style="color:#B4621E">còn ${canKT} mục cần kiểm tra</b>` : 'không có ngoại lệ'}${gtThieu.length ? ` · còn ${gtThieu.length} nội dung cần trả lời` : ''}
      ${choSua ? `<button class="nut chinh rong" id="gui" style="margin-top:8px">${bcDoi && bcDoi['Trạng thái'] === 'Đã gửi' ? 'Gửi lại báo cáo & kế hoạch' : 'Gửi báo cáo & kế hoạch'}</button>` : ''}</div>`;
    h += KHUNG_ND('Nội dung họp toàn bộ (cả hai đội)', 'biên bản dự thảo, chạm để xem · chỉ xem') + '<a class="nut rong" href="#/hop/xem" style="margin:8px 0 30px">🗂 Xem lại họp tuần các tuần trước ›</a>';
    m.innerHTML = h;
    ganNoiDung(m, ph, () => Promise.all([tongHop(ph, DOI2[0]), tongHop(ph, DOI2[1]), tongHop(ph, '')]));
    /* sự kiện */
    /* 0.23.7: chọn/bỏ chọn không nhảy lên đầu — vẽ lại qua G.taiLai (giữ vị trí cuộn, giữ mục đang mở) và dùng lại số liệu vừa tải */
    const ve = () => { luuNhap(doi, ph, n); st.dungLai = { k: ph.ma + '|' + doi, kq, mau: mauBC }; G.taiLai(); };
    m.querySelectorAll('details[data-mo]').forEach((x) => { x.ontoggle = () => { st.mo[x.dataset.mo] = x.open; }; });
    const nl = m.querySelector('#denNL'); if (nl) nl.onclick = () => { const x = chuaGhi[0] ? m.querySelector('#d-' + CSS.escape(chuaGhi[0].khoa)) : m.querySelector('#l-' + CSS.escape(gtThieu[0].ma)); if (x) { x.closest('details') && (x.closest('details').open = true); x.scrollIntoView({ behavior: 'smooth', block: 'center' }); } };
    m.querySelectorAll('[data-kh]').forEach((b) => { b.onclick = () => { const r = n.kh[b.dataset.kh] = n.kh[b.dataset.kh] || {}; r.tt = r.tt === b.dataset.v ? '' : b.dataset.v; n.sua = true; ve(); }; });
    m.querySelectorAll('[data-ly]').forEach((b) => { b.onclick = () => { n.kh[b.dataset.ly].ly = b.dataset.v; n.sua = true; ve(); }; });
    m.querySelectorAll('[data-tiep]').forEach((b) => { b.onclick = () => { const r = n.kh[b.dataset.tiep]; r.tiep = r.tiep === false; n.sua = true; ve(); }; });
    m.querySelectorAll('[data-ph]').forEach((t) => { t.oninput = () => { n.phanHoi[t.dataset.ph] = { nd: t.value.trim() }; n.sua = true; luuNhap(doi, ph, n); }; });
    const gc = m.querySelector('#gc'); if (gc) gc.oninput = () => { n.gc = gc.value; n.sua = true; luuNhap(doi, ph, n); };
    m.querySelectorAll('[data-chon]').forEach((c) => { c.onchange = () => { n.chon[c.dataset.chon] = c.checked; n.sua = true; luuNhap(doi, ph, n); }; });
    m.querySelectorAll('[data-cum]').forEach((b) => { b.onclick = () => { const k = b.dataset.cum; n.chon[k] = !n.chon[k]; if (!n.chon[k]) delete n.vt[k]; n.sua = true; ve(); }; });
    m.querySelectorAll('[data-kl]').forEach((t) => { t.oninput = () => { n.kl[t.dataset.kl] = t.value.trim(); n.sua = true; luuNhap(doi, ph, n); }; });
    m.querySelectorAll('[data-chonvt]').forEach((b) => { b.onclick = () => { const k = b.dataset.chonvt; const ds = (G.dsVT(b.dataset.ma) || []).filter((y) => y.cum === b.dataset.c); const da = new Set(n.vt[k] || []);
      G.hop('📍 ' + b.dataset.c, `<div class="mo">Không chọn vị trí nào = cả cụm (${ds.length} vị trí).</div><div class="nhom-nut" style="margin:6px 0"><button type="button" class="nut nho" id="tatCa">Chọn tất cả</button><button type="button" class="nut nho" id="boHet">Bỏ hết</button></div>
        <div style="max-height:52vh;overflow:auto">${ds.map((y) => `<label class="hang" style="gap:8px;padding:5px 0;border-bottom:1px solid var(--vien2,#E7ECE6)"><input type="checkbox" value="${esc(y.ma)}" ${da.has(y.ma) ? 'checked' : ''}><span>${esc(y.ten)}${y.kv && y.kv !== y.ten ? ' <span class="mo">· ' + esc(y.kv) + '</span>' : ''}</span></label>`).join('')}</div>
        <button class="nut chinh rong" id="l" style="margin-top:8px">Lưu vị trí</button>`, (o, dong) => {
        const hop = () => [...o.querySelectorAll('input[type=checkbox]')];
        o.querySelector('#tatCa').onclick = () => hop().forEach((c) => { c.checked = true; }); o.querySelector('#boHet').onclick = () => hop().forEach((c) => { c.checked = false; });
        o.querySelector('#l').onclick = () => { const v = hop().filter((c) => c.checked).map((c) => c.value); if (!v.length || v.length === ds.length) delete n.vt[k]; else n.vt[k] = v; n.sua = true; dong(); ve(); }; }); }; });
    m.querySelectorAll('[data-xthem]').forEach((b) => { b.onclick = () => { n.them.splice(+b.dataset.xthem, 1); n.sua = true; ve(); }; });
    m.querySelectorAll('[data-ycgt]').forEach((b) => { b.onclick = async () => { const cau = await G.hoi('Câu hỏi cần đội giải trình'); if (cau == null) return; chay(async () => { await API.goi('sua', { bang: 'NhacNho', khoa: { 'Mã': b.dataset.ycgt }, doi: { 'Cần giải trình': 'Có', 'Câu hỏi giải trình': cau, 'Người yêu cầu': S.u.ten, 'Giờ yêu cầu': API.bayGio() } }); bao('Đã yêu cầu giải trình'); G.taiLai(); }); }; });
    const tk = m.querySelector('#themKhac'); if (tk) tk.onclick = () => G.hop('＋ Thêm việc khác', '<div id="f"></div><button class="nut chinh rong" id="l">Thêm vào kế hoạch</button>', (o, dong) => {
      const cums = [...new Set((S.dm.vitri || []).filter((v) => v.ap === 'Có').map((v) => v.cum))].filter(Boolean);
      const lay = G.form(o.querySelector('#f'), [{ k: 'nd', nhan: 'Làm gì', loai: 'chu', bb: true }, { k: 'nhom', nhan: 'Nhóm việc', loai: 'chips', ds: NHOM.slice(1), gt: 'Phát sinh khác' }, { k: 'noi', nhan: 'Ở đâu (cụm, hoặc bỏ trống nếu phạm vi chung)', loai: 'chips', ds: cums }, { k: 'noi2', nhan: 'Hoặc ghi rõ nơi', loai: 'chu' }, { k: 'sl', nhan: 'Khối lượng (không bắt buộc), ví dụ 120 chậu, 30 m', loai: 'chu' }]);
      o.querySelector('#l').onclick = () => { try { const v = lay(); n.them.push({ nd: v.nd, nhom: v.nhom, noi: v.noi2 || v.noi || '', sl: v.sl || '', ma: G.ma('KHK') }); n.sua = true; dong(); ve(); } catch (e) { bao(e.message, true); } }; });
    const gui = m.querySelector('#gui'); if (gui) gui.onclick = (e) => chay(async () => {
      if (khoaHop && !laTBP()) throw new Error('Phiên họp đã khóa');
      if (thay && !(await G.xacNhan(`Gửi thay mặt ${doi}? App ghi ${S.u.ten} là người gửi.`, 'Gửi thay'))) return;
      try { await guiBaoCao(ph, doi, kq, gy, n, thay); n.tt = 'Đã gửi'; n.sua = false; luuNhap(doi, ph, n); bao('Đã gửi báo cáo & kế hoạch'); G.taiLai(); }
      catch (er) { n.tt = 'Lỗi – Thử lại'; luuNhap(doi, ph, n); throw er; } }, e.target);
  }

  /* gửi: kế hoạch (thêm mới / bỏ chọn = Đã bỏ) + một dòng báo cáo theo (Tuần, Đội); gửi lại không tăng số dòng */
  async function guiBaoCao(ph, doi, kq, gy, n, thay) {
    const hienCo = (await G.doc('KeHoachTuan', { 'Tuần': ph.keHoach.tu })).filter((x) => G.doiCuaDong('KeHoachTuan', x) === doi && !KHONG.test(x['Trạng thái'] || ''));
    const coK = new Map(hienCo.map((x) => [khoaKHT(x), x]));
    const muon = []; Object.keys(n.chon).filter((k) => n.chon[k]).forEach((k) => { const g = gy.find((x) => x.khoa === k); const p = k.split('|');
      const vt = (n.vt || {})[k] || []; const kl = (n.kl || {})[k] || '';
      if (p[0] === 'DK') muon.push({ khoa: k, 'Mã việc': p[1], 'Cụm': p.slice(2).join('|'), 'Nội dung': G.dvTen(p[1]) + ' · ' + p.slice(2).join('|'), 'Nguồn': g && g.tuKHT ? 'Tiếp tục từ ' + g.tuKHT : 'Họp tuần', 'Mã vị trí': vt.join('|'), 'Khối lượng': vt.length ? vt.length + ' vị trí' : '' });
      else if (p[0] === 'P') muon.push({ khoa: k, 'Mã phiếu': p[1], 'Nội dung': g ? g.ten.replace(/^🎫 /, '') : p[1], 'Mã vị trí': '', 'Nguồn': 'Phiếu ' + p[1], 'Khối lượng': kl });
      else if (p[0] === 'SK') muon.push({ khoa: k, 'Mã sự kiện': p[1], 'Nội dung': g ? g.ten.replace(/^🎉 /, '') : p[1], 'Nguồn': 'Sự kiện ' + p[1], 'Khối lượng': kl });
      else if (p[0] === 'TIEP' && g) muon.push({ khoa: k, 'Nội dung': g.nd || g.ten, 'Nguồn': 'Tiếp tục từ ' + p[1], 'Từ KHT': p[1], 'Khối lượng': kl });
      else if ((p[0] === 'KHT' || (p[0] === 'KHAC' && !(n.them || []).some((y) => 'KHAC|' + y.ma === k))) && coK.has(k)) muon.push({ khoa: k, 'Khối lượng': kl }); });
    (n.them || []).forEach((x) => muon.push({ khoa: 'KHAC|' + x.ma, 'Nội dung': x.nd, 'Cụm': x.noi, 'Nhóm việc': x.nhom, 'Nguồn': 'Thêm trong họp tuần', 'Khối lượng': x.sl || '' }));
    // không chọn tiếp → không thêm; bỏ chọn mục đã có → "Đã bỏ" (giữ lịch sử, cảnh báo nếu đã triển khai)
    const moi = muon.filter((x) => !coK.has(x.khoa)).map((x) => Object.assign({ 'Mã KHT': G.ma('KT'), 'Tuần': ph.keHoach.tu, 'Đội/Người': doi, 'Từ ngày': ph.keHoach.tu, 'Hạn': ph.keHoach.den, 'Mức độ': 'Trung bình', 'Trạng thái': 'Đăng ký', 'Người đăng ký': S.u.ten, 'Thay mặt': thay ? doi : '', 'Khóa KH': x.khoa, 'Mã họp': ph.ma }, x, { khoa: undefined }));
    moi.forEach((x) => { delete x.khoa; });
    const giuK = new Set(muon.map((x) => x.khoa)); const bo = hienCo.filter((x) => !giuK.has(khoaKHT(x)));
    const boDuoc = bo.filter((x) => x['Trạng thái'] === 'Đăng ký' && !x['Hoạt động gần nhất']); const boKhong = bo.filter((x) => !boDuoc.includes(x));
    if (boKhong.length && !(await G.xacNhan(`${boKhong.length} mục đã duyệt hoặc đã có hoạt động nên KHÔNG gỡ được ở đây: ${boKhong.map((x) => x['Nội dung']).slice(0, 4).join('; ')}. Vẫn gửi phần còn lại?`, 'Vẫn gửi'))) throw new Error('Đã dừng gửi');
    if (moi.length) await API.goi('ghiNhieu', { bang: 'KeHoachTuan', dong: moi });
    /* mục đã đăng ký: cập nhật vị trí, khối lượng nếu tổ trưởng đổi (chỉ khi còn "Đăng ký" hoặc chưa đổi gì khác) */
    for (const x of muon.filter((y) => coK.has(y.khoa))) { const r = coK.get(x.khoa); const doi_ = {};
      if ('Mã vị trí' in x && String(r['Mã vị trí'] || '') !== x['Mã vị trí'] && r['Mã việc']) doi_['Mã vị trí'] = x['Mã vị trí'];
      if ('Khối lượng' in x && String(r['Khối lượng'] || '') !== x['Khối lượng']) doi_['Khối lượng'] = x['Khối lượng'];
      if (Object.keys(doi_).length && r['Mã KHT']) await API.goi('sua', { bang: 'KeHoachTuan', khoa: { 'Mã KHT': r['Mã KHT'] }, doi: doi_ }); }
    for (const x of boDuoc) await API.goi('sua', { bang: 'KeHoachTuan', khoa: x['Mã KHT'] ? { 'Mã KHT': x['Mã KHT'] } : { 'Tuần': x['Tuần'], 'Khóa KH': khoaKHT(x), 'Đội/Người': x['Đội/Người'] }, doi: { 'Trạng thái': 'Đã bỏ', 'Bỏ lúc': API.bayGio(), 'Bỏ bởi': S.u.ten } });
    const cu = kq.bcDoi || {}; const ctCu = json(cu['Chi tiết'], {});
    const khPH = {}; Object.keys(n.kh).forEach((k) => { if (n.kh[k] && n.kh[k].tt) khPH[k] = n.kh[k]; });
    const phanHoi = Object.assign({}, ctCu.phanHoi || {}); Object.keys(n.phanHoi).forEach((k) => { if (n.phanHoi[k] && n.phanHoi[k].nd) phanHoi[k] = { nd: n.phanHoi[k].nd, ai: S.u.ten, luc: API.bayGio(), thayMat: thay ? doi : '' }; });
    const chuaGhi = kq.dong.filter((x) => x.tt === 'chuaGhi' && !khPH[x.khoa]).length; const gt = kq.luuY.filter((x) => x.loai === 'giaiTrinh'); const gtThieu = gt.filter((x) => !phanHoi[x.ma] && !(x.traLoi && x.traLoi.nd)).length;
    for (const x of kq.luuY.filter((y) => y.loai === 'chiDao' && n.phanHoi[y.ma] && n.phanHoi[y.ma].nd)) { try { await API.goi('sua', { bang: 'NhacNho', khoa: { 'Mã': x.ma }, doi: { 'Phản hồi': n.phanHoi[x.ma].nd, 'Người phản hồi': S.u.ten, 'Giờ phản hồi': API.bayGio() } }); } catch (e) { console.warn(e); } }
    const pb = (+cu['Phiên bản'] || 0) + 1; let ls = json(cu['Lịch sử'], []); ls.push({ luc: API.bayGio(), nguoi: S.u.ten, viec: pb > 1 ? 'Gửi lại' : 'Gửi', thayMat: thay ? doi : '' }); ls = ls.slice(-30);
    await API.goi('ghiNhieu', { bang: 'BaoCaoTuan', thay: ['Tuần', 'Đội'], dong: [{ 'Tuần': ph.baoCao.tu, 'Đội': doi, 'Mã họp': ph.ma, 'Trạng thái': 'Đã gửi', 'Người gửi': S.u.ten, 'Giờ gửi': API.bayGio(), 'Thay mặt': thay ? doi : '', 'Phiên bản': String(pb), 'Lịch sử': JSON.stringify(ls),
      'Còn thiếu': String(chuaGhi + gtThieu), 'Đề xuất': n.gc || '', 'Kết quả': cu['Kết quả'] || '', 'Chi tiết': JSON.stringify({ kh: khPH, phanHoi, soChon: muon.length, khongBoSung: !muon.length, chuaGhi, gtThieu, gt: gt.length }) }] });
  }

  /* ---------- 6. PHÁP: RÀ SOÁT HAI ĐỘI ---------- */
  async function manPhap(maPhien) {
    const ph = maPhien ? phienTuMa(maPhien) : G.phienHop();
    const m = G.khung('Rà soát PQC · họp ' + G.ngayVN(ph.hop), `Báo cáo ${tenTuan(ph.baoCao)} · kế hoạch ${tenTuan(ph.keHoach)}`, '#/hop');
    const [a, b, tat] = await Promise.all([tongHop(ph, DOI2[0]), tongHop(ph, DOI2[1]), tongHop(ph, '')]);
    const rs = tat.bc.find((x) => x['Đội'] === RS); const ct = json(rs && rs['Chi tiết'], {});
    const doiTT = (k) => { const r = k.bcDoi; return r && r['Trạng thái'] === 'Đã gửi' ? `Đã gửi ${String(r['Giờ gửi']).slice(11, 16)} ${n5(String(r['Giờ gửi']).slice(0, 10))} · ${esc(r['Người gửi'])}${r['Thay mặt'] ? ' (thay mặt)' : ''}` : '<b style="color:#B4621E">Chưa gửi</b>'; };
    const xemLai = (k) => rs && ct.xacNhan && k.bcDoi && String(k.bcDoi['Giờ gửi']) > String(ct.xacNhan[k.doi] || '') ? ' <span class="chip cam">Cần xem lại · đội gửi lại sau xác nhận</span>' : '';
    const khChon = (k) => k.khMoi.map((x) => `${x['Mã việc'] ? G.dvTen(x['Mã việc']) : x['Nội dung']} · ${x['Cụm'] || G.tenVT(x['Mã vị trí']) || 'chung'}`);
    const trung = a.khMoi.filter((x) => x['Mã việc'] && b.khMoi.some((y) => y['Mã việc'] === x['Mã việc'] && y['Cụm'] === x['Cụm']));
    const dangDo = tat.th.dinhKy.filter((r) => r.dangDS.length && ![...a.khMoi, ...b.khMoi].some((x) => x['Mã việc'] === r.maV && x['Cụm'] === r.kv));
    const ton = []; [a, b].forEach((k) => { if (!k.bcDoi || k.bcDoi['Trạng thái'] !== 'Đã gửi') ton.push(k.doi + ': chưa gửi báo cáo'); const n = +(k.bcDoi || {})['Còn thiếu'] || 0; if (n) ton.push(`${k.doi}: còn ${n} mục cần kiểm tra/trả lời`);
      const ctk = json((k.bcDoi || {})['Chi tiết'], {}); Object.keys(ctk.kh || {}).filter((x) => ctk.kh[x].tt === 'Cần xác minh').forEach((x) => ton.push(`${k.doi}: cần xác minh ${(k.dong.find((y) => y.khoa === x) || {}).viec || x}`)); });
    if (tat.khKhongDoi.length) ton.push(tat.khKhongDoi.length + ' việc kế hoạch chưa có đội phụ trách');
    const nl = a.nhanLuc.map((x, i) => { const y = b.nhanLuc[i]; return { ngay: x.ngay, co: x.co || y.co, tt: x.tt + y.tt, hd: x.hd }; });
    const cotDoi = (k) => `<div class="the" style="flex:1;min-width:280px"><h3 style="margin:0">${esc(k.doi)}</h3><div class="mo">${doiTT(k)}${xemLai(k)}</div>
      <div>Chưa có ghi nhận: <b>${k.dong.filter((x) => x.tt === 'chuaGhi').length}</b> · ngoài kế hoạch: ${k.dong.filter((x) => x.tt === 'ngoaiKH').length} · phát sinh: ${k.phatSinh.length}</div>
      <div>Giải trình: ${(() => { const g = k.luuY.filter((x) => x.loai === 'giaiTrinh'); const ctk = json((k.bcDoi || {})['Chi tiết'], {}); return `${g.filter((x) => (ctk.phanHoi || {})[x.ma] || (x.traLoi && x.traLoi.nd)).length}/${g.length} đã trả lời`; })()}</div>
      <div style="margin-top:4px"><b>Kế hoạch tuần tới (${k.khMoi.length})</b>${khChon(k).map((x) => `<div class="mo">• ${esc(x)}</div>`).join('') || '<div class="mo">Chưa đăng ký</div>'}</div></div>`;
    if (st.mo.ndHop === undefined) st.mo.ndHop = true;
    m.innerHTML = `<a class="nut rong" href="#/hop/xem" style="margin-bottom:8px">🗂 Xem lại họp tuần các tuần trước ›</a>${KHUNG_ND('Nội dung họp', 'biên bản dự thảo: nhân lực, báo cáo tuần, kế hoạch, chỉ đạo, kết luận · chỉ xem')}<div class="hang" style="gap:10px;flex-wrap:wrap;align-items:stretch">${cotDoi(a)}${cotDoi(b)}</div>
      <div class="the"><h2>Cảnh báo phối hợp</h2>${trung.map((x) => `<div class="mo">⚠ Cả hai đội cùng chọn ${esc(G.dvTen(x['Mã việc']))} · ${esc(x['Cụm'])} (có thể là phối hợp)</div>`).join('') || '<div class="mo">Không có việc trùng.</div>'}
        ${dangDo.map((r) => `<div class="mo">■ Đang dở chưa đội nào chọn tiếp: ${esc(r.viec)} · ${esc(r.kv)} (${esc(r.dangLam)})</div>`).join('')}
        ${tat.khKhongDoi.map((x) => `<div class="mo">? Chưa có đội phụ trách: ${esc(x['Nội dung'])}</div>`).join('')}</div>
      <div class="the"><h2>Nhân lực ${tenTuan(ph.baoCao)}</h2><table class="bang"><tr><th>Ngày</th><th>Thực tế</th><th>Yêu cầu</th><th></th></tr>${nl.map((x) => `<tr><td>${G.thuNgan(x.ngay)} ${n5(x.ngay)}</td><td>${x.co ? so(x.tt) : '—'}</td><td>${x.hd}</td><td>${!x.co ? '<span class="chip cam">Cần kiểm tra</span>' : x.tt < x.hd ? `<span class="chip do">Thiếu ${so(x.hd - x.tt)}</span>` : ''}</td></tr>`).join('')}</table>
        <div class="mo">Tăng ca: ${so(a.tangCa + b.tangCa)} giờ · vật tư, máy móc: xem Kho và Thiết bị (chưa tổng hợp tự động → "Cần kiểm tra").</div></div>
      <div class="the"><h2>Phần quản lý PQC</h2><div id="f"></div>
        ${ton.length ? `<div class="canh-bao">Còn ${ton.length} mục tồn: ${ton.map(esc).join(' · ')}. Xác nhận sẽ trình kèm danh sách này, không ghi "đầy đủ".</div>` : ''}
        ${rs ? `<div class="mo">Đã xác nhận ${esc(String(rs['Giờ gửi']).slice(11, 16))} ${n5(String(rs['Giờ gửi']).slice(0, 10))} · ${esc(rs['Trạng thái'])}</div>` : ''}
        ${laPhap() || laTBP() ? `<button class="nut chinh rong" id="xn" style="margin-top:8px">${rs ? 'Xác nhận lại' : 'Xác nhận chung trình Trưởng bộ phận'}</button>` : ''}</div>`;
    ganNoiDung(m, ph, async () => [a, b, tat]);
    const lay = G.form(m.querySelector('#f'), [{ k: 'gt', nhan: 'Giải trình của PQC', loai: 'mota', gt: ct.gt || '' }, { k: 'pb', nhan: 'Phân bổ nguồn lực', loai: 'mota', gt: ct.pb || '' }, { k: 'ph', nhan: 'Phương án phối hợp hai đội', loai: 'mota', gt: ct.ph || '' }, { k: 'dx', nhan: 'Đề xuất với Mövenpick', loai: 'mota', gt: ct.dx || '' }]);
    const xn = m.querySelector('#xn'); if (xn) xn.onclick = (e) => chay(async () => { const v = lay(); const xacNhan = {}; [a, b].forEach((k) => { xacNhan[k.doi] = k.bcDoi ? String(k.bcDoi['Giờ gửi']) : ''; });
      await API.goi('ghiNhieu', { bang: 'BaoCaoTuan', thay: ['Tuần', 'Đội'], dong: [{ 'Tuần': ph.baoCao.tu, 'Đội': RS, 'Mã họp': ph.ma, 'Trạng thái': ton.length ? 'Xác nhận kèm tồn' : 'Đã xác nhận', 'Người gửi': S.u.ten, 'Giờ gửi': API.bayGio(), 'Thay mặt': laPhap() ? '' : 'Rà soát PQC', 'Còn thiếu': String(ton.length), 'Chi tiết': JSON.stringify(Object.assign({}, v, { xacNhan, ton })) }] });
      bao('Đã xác nhận chung'); G.taiLai(); }, e.target);
  }

  /* ---------- 7. TRƯỞNG BỘ PHẬN: TỔNG QUAN, DUYỆT, BIÊN BẢN ---------- */
  async function manTBP(maPhien) {
    const ph = maPhien ? phienTuMa(maPhien) : G.phienHop();
    const m = G.khung('Họp tuần MVP – PQC · ' + G.thu(ph.hop) + ' ' + G.ngayVN(ph.hop), `${ph.ma} · đối chiếu ${tenTuan(ph.doiChieu)} · báo cáo ${tenTuan(ph.baoCao)} · kế hoạch ${tenTuan(ph.keHoach)}`, '#/');
    const [a, b, tat] = await Promise.all([tongHop(ph, DOI2[0]), tongHop(ph, DOI2[1]), tongHop(ph, '')]);
    const h0 = tat.hopRow; const tt = h0 ? h0['Trạng thái'] : 'Chuẩn bị'; const rs = tat.bc.find((x) => x['Đội'] === RS); const ctRS = json(rs && rs['Chi tiết'], {});
    /* 0.24: báo cáo tuần, kế hoạch tuần theo mẫu quen dùng + nhắc nhở & chỉ đạo + kết luận */
    tat.mau = await mauTuan(ph, a, b).catch((e) => { console.warn(e); return null; });
    tat.chiDao = await docChiDao(ph); tat.ketLuan = h0 ? h0['Quyết định'] || '' : '';
    const muon = (k) => (k.bcDoi && G.guiMuon && G.guiMuon(ph, k.bcDoi['Giờ gửi']) ? ' <span class="chip do">gửi muộn</span>' : '');
    const dong = (k) => { const r = k.bcDoi || {}; const ct = json(r['Chi tiết'], {}); const g = k.luuY.filter((x) => x.loai === 'giaiTrinh'); const da = g.filter((x) => (ct.phanHoi || {})[x.ma] || (x.traLoi && x.traLoi.nd)).length;
      return `<tr><td><a href="#/hop/doi/${encodeURIComponent(k.doi)}/${ph.ma}"><b>${esc(k.doi)}</b></a></td><td>${k.dong.filter((x) => x.tt !== 'chuaGhi').length} có số liệu · <a href="#/hop/doi/${encodeURIComponent(k.doi)}/${ph.ma}"><b style="color:#B4621E">${k.dong.filter((x) => x.tt === 'chuaGhi' && !(ct.kh || {})[x.khoa]).length} chưa ghi nhận</b></a></td><td>${g.length - da ? `<b style="color:#B4621E">thiếu ${g.length - da}</b>` : 'đủ'} / ${g.length}</td><td>${k.khMoi.length}</td><td>${r['Trạng thái'] === 'Đã gửi' ? esc(r['Người gửi']) + ' · ' + esc(String(r['Giờ gửi']).slice(11, 16)) + ' ' + esc(n5(String(r['Giờ gửi']).slice(0, 10))) + (r['Thay mặt'] ? ' (thay mặt)' : '') + muon(k) : '<span class="chip cam">Chưa gửi</span>'}</td></tr>`; };
    const ton = danhSachTon(ph, a, b, tat, rs);
    const ds = (await G.doc('Hop', null, 200).catch(() => [])).filter((x) => x['Loại'] === 'Họp nhà thầu tuần' && x['Trạng thái'] === 'Đã duyệt kết thúc').reverse().slice(0, 12);
    m.innerHTML = `<div class="the"><div class="hang"><b class="gian">Trạng thái phiên</b><span class="chip ${/Đã duyệt/.test(tt) ? 'xanh' : 'cam'}">${esc(tt)}</span></div>${ph.tamTinh ? `<div class="mo">Tuần báo cáo chưa kết thúc · tạm tính đến ${G.ngayVN(ph.tamTinh)}</div>` : ''}
      ${tat.thieu.length ? `<div class="canh-bao do">Nguồn tải lỗi / chạm giới hạn: ${esc(tat.thieu.join(', '))} · không duyệt được cho đến khi tải đủ.</div>` : ''}
      <div class="cuon-ngang"><table class="bang"><tr><th></th><th>Kết quả</th><th>Giải trình</th><th>Kế hoạch</th><th>Gửi</th></tr>${dong(a)}${dong(b)}
      <tr><td><a href="#/hop/phap/${ph.ma}"><b>Rà soát PQC</b></a></td><td colspan="3">${rs ? esc(rs['Trạng thái']) + (+rs['Còn thiếu'] ? ' · ' + rs['Còn thiếu'] + ' mục tồn' : '') : '<span class="chip cam">Chưa xác nhận</span>'}</td><td>${rs ? esc(rs['Người gửi']) + ' · ' + esc(String(rs['Giờ gửi']).slice(11, 16)) : ''}</td></tr></table></div>
      ${tat.chuaRo.length ? `<div class="mo" style="margin-top:6px">? ${tat.chuaRo.length} dòng chưa rõ phạm vi (nội bộ hay PQC) · chưa đưa vào họp, Trưởng bộ phận phân loại.</div>` : ''}</div>
      ${theChiDao(ph, tat, a, b)}
      <div class="the"><h2>Kết luận họp</h2><textarea id="ketLuan" rows="3" style="width:100%" placeholder="Anh ghi kết luận chung của buổi họp (in vào biên bản)" ${/Đã duyệt/.test(tt) ? 'disabled' : ''}>${esc(tat.ketLuan)}</textarea>${/Đã duyệt/.test(tt) ? '' : '<button class="nut nho chinh" id="luuKL" style="margin-top:6px">Lưu kết luận</button>'}</div>
      <div class="the"><div class="hang"><h2 class="gian" style="margin:0">📋 Nội dung họp</h2><span class="mo">kết quả tuần, giải trình, kế hoạch tuần tới của từng đội</span></div>
        <div class="nhom-nut" style="margin:8px 0">${[a, b].map((k) => `<a class="nut nho" href="#/hop/doi/${encodeURIComponent(k.doi)}/${ph.ma}">Mở chi tiết ${esc(k.doi)} ›</a>`).join('')}<a class="nut nho" href="#/hop/phap/${ph.ma}">Rà soát PQC ›</a></div>
        <iframe id="ndHop" title="Nội dung họp" style="width:100%;border:1px solid #E1E8DE;border-radius:10px;min-height:420px;background:#fff"></iframe></div>
      <div class="the"><h2>Trước khi duyệt (${ton.length})</h2>${ton.map((x) => `<div class="mo">• ${esc(x)}</div>`).join('') || '<div class="mo">Không còn mục tồn.</div>'}
      <div class="nhom-nut" style="margin-top:10px">${/Đã duyệt/.test(tt) ? '<button class="nut chinh" id="pdf">⬇ Biên bản (PDF)</button><button class="nut" id="xlsx">⬇ Excel</button><button class="nut" id="dinhChinh">Lập bản đính chính</button>'
        : `${tt === 'Đang họp' ? '<button class="nut nho" id="moKhoa">🔓 Mở lại để chỉnh</button>' : '<button class="nut nho" id="batDau">▶ Bắt đầu họp · khóa sửa tự do</button>'}<button class="nut" id="pdf">Xem trước biên bản</button><button class="nut" id="xlsx">⬇ Excel</button><button class="nut chinh" id="duyet">${tt === 'Đang chốt' ? 'Tiếp tục duyệt (lần trước gián đoạn)' : 'Duyệt kết thúc họp'}</button>`}</div></div>
      <a class="nut rong" href="#/hop/xem" style="margin:8px 0">🗂 Xem lại họp tuần (mọi tuần, mẫu mới) ›</a>
      <div class="the"><h2>Biên bản các tuần</h2>${ds.map((x) => `<div class="hang" style="padding:4px 0"><span class="gian">${esc(x['Tiêu đề'] || x['Mã họp'])}${json(x['Bản chốt'], null) ? '' : ' <span class="mo">(mẫu cũ)</span>'}</span><button class="nut nho" data-bb="${esc(x['Mã họp'])}">PDF</button></div>`).join('') || '<div class="mo">Chưa có.</div>'}
      <div style="margin-top:8px"><a class="nut nho" href="#/hop/dotxuat">Họp đột xuất ›</a> <a class="nut nho" href="#/hop/cu">Màn họp mẫu cũ ›</a></div></div>`;
    const taoHop = async () => { if (h0) return; await API.goi('ghi', { imLang: true, bang: 'Hop', dong: { 'Mã họp': ph.ma, 'Loại': 'Họp nhà thầu tuần', 'Tiêu đề': `Họp nhà thầu tuần ${G.ngayVN(ph.hop)}`, 'Bắt đầu': ph.hop + ' 09:00', 'Địa điểm': 'Văn phòng cảnh quan', 'Người dự': 'Trưởng bộ phận, Mai Hòa Pháp, Phan Văn Thìn, Phạm Nhật Trường', 'Trạng thái': 'Chuẩn bị', 'Người lập': '' } }); };
    suKienChiDao(m, ph, tat, taoHop);
    const lk = m.querySelector('#luuKL'); if (lk) lk.onclick = (e) => chay(async () => { await taoHop(); await API.goi('sua', { bang: 'Hop', khoa: { 'Mã họp': ph.ma }, doi: { 'Quyết định': m.querySelector('#ketLuan').value.trim() } }); bao('Đã lưu kết luận'); G.taiLai(); }, e.target);
    const bd = m.querySelector('#batDau'); if (bd) bd.onclick = () => chay(async () => { await taoHop(); await API.goi('sua', { bang: 'Hop', khoa: { 'Mã họp': ph.ma }, doi: { 'Trạng thái': 'Đang họp', 'Giờ khóa': API.bayGio() } }); G.taiLai(); });
    const mk = m.querySelector('#moKhoa'); if (mk) mk.onclick = () => chay(async () => { await API.goi('sua', { bang: 'Hop', khoa: { 'Mã họp': ph.ma }, doi: { 'Trạng thái': 'Chuẩn bị', 'Giờ mở lại': API.bayGio() } }); G.taiLai(); });
    /* 21/12: hiện ngay nội dung họp trên màn (cùng nội dung biên bản), không phải bấm xem trước mới thấy */
    veNoiDung(m.querySelector('#ndHop'), ph, a, b, tat).catch((e) => console.warn(e));
    const pdf = m.querySelector('#pdf'); if (pdf) pdf.onclick = () => chay(async () => { const snap = json(h0 && h0['Bản chốt'], null) || banChot(ph, a, b, tat, rs, h0); G.inA4('Biên bản họp ' + ph.ma, bienBan(snap)); });
    const xl = m.querySelector('#xlsx'); if (xl) xl.onclick = () => chay(async () => { const snap = json(h0 && h0['Bản chốt'], null) || banChot(ph, a, b, tat, rs, h0); G.xlsx('HopTuan_' + ph.ma, G.excelHopTuan(snap)); });
    const dy = m.querySelector('#duyet'); if (dy) dy.onclick = (e) => chay(async () => {
      if (tat.thieu.length) throw new Error('Còn nguồn tải lỗi hoặc chạm giới hạn: ' + tat.thieu.join(', ') + '. Tải lại rồi duyệt.');
      let ly = ''; if (ton.length) { ly = await G.hoi(`Còn ${ton.length} mục tồn. Ghi lý do duyệt ngoại lệ (các mục này chuyển theo dõi tuần sau):`); if (!ly) return; }
      else if (!(await G.xacNhan('Duyệt kết thúc họp? Kế hoạch tuần tới chuyển "Đang triển khai", lưu bản chốt biên bản.', 'Duyệt'))) return;
      await duyet(ph, a, b, tat, rs, ly, ton); bao('Đã duyệt kết thúc họp'); G.taiLai(); }, e.target);
    const dc = m.querySelector('#dinhChinh'); if (dc) dc.onclick = () => chay(async () => { const ly = await G.hoi('Lý do đính chính'); if (!ly) return;
      const cu = json(h0['Các phiên bản'], []); cu.push({ luc: API.bayGio(), nguoi: S.u.ten, ly: 'Bản cũ trước đính chính', banChot: json(h0['Bản chốt'], null) });
      const moi = banChot(ph, a, b, tat, rs, h0); moi.dinhChinh = { ly, luc: API.bayGio(), lan: cu.length };
      await API.goi('sua', { bang: 'Hop', khoa: { 'Mã họp': ph.ma }, doi: { 'Các phiên bản': JSON.stringify(cu), 'Bản chốt': JSON.stringify(moi), 'Biên bản HTML': '' } }); bao('Đã lưu bản đính chính · bản cũ vẫn giữ'); G.taiLai(); });
    m.querySelectorAll('[data-bb]').forEach((x) => { x.onclick = () => chay(async () => { const h = ds.find((y) => y['Mã họp'] === x.dataset.bb); const s = json(h['Bản chốt'], null);
      if (s) return G.inA4(h['Tiêu đề'], bienBan(s)); if (h['Biên bản HTML']) return G.inA4(h['Tiêu đề'], h['Biên bản HTML']);
      const bd2 = String(h['Bắt đầu']).slice(0, 10); const html = await G._hopCu.bienBan(h, await G._hopCu.soLieuTuan({ tu: cn(bd2, -7), den: cn(bd2, -1) }), { ly: [], daXL: json(h['Lưu ý'], []) });
      G.inA4(h['Tiêu đề'] + ' (bản tái dựng)', '<div style="background:#FCEBDD;padding:6px;font-weight:700">BẢN TÁI DỰNG · hồ sơ cũ không có bản chốt, số liệu dựng lại từ dữ liệu hiện tại</div>' + html); }); });
  }

  /* ---------- 7b. MẪU TUẦN (0.24): báo cáo tuần, kế hoạch tuần, nhắc nhở & chỉ đạo ---------- */
  /* 21/12: nội dung họp (cùng biên bản) — Trưởng bộ phận, Pháp, hai tổ trưởng cùng xem; chỉ Trưởng bộ phận thêm chỉ đạo, ghi kết luận */
  async function veNoiDung(ifr, ph, a, b, tat, dungLai) {
    if (!ifr) return;
    if (tat.mau === undefined) tat.mau = await mauTuan(ph, a, b).catch((e) => { console.warn(e); return null; });
    if (!tat.chiDao) tat.chiDao = await docChiDao(ph); const h0 = tat.hopRow; if (tat.ketLuan == null) tat.ketLuan = h0 ? h0['Quyết định'] || '' : '';
    const rs = tat.bc.find((x) => x['Đội'] === RS); const snap0 = (!dungLai && json(h0 && h0['Bản chốt'], null)) || Object.assign(banChot(ph, a, b, tat, rs, h0), dungLai ? { dungLai: true } : {});
    if (dungLai) tat.snap = snap0;
    ifr.srcdoc = '<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>body{margin:10px}@media(max-width:700px){body{font-size:12px}}</style></head><body>' + G.doiTenHien(bienBan(snap0)) + '</body></html>';
    const caoLai = () => { try { ifr.style.height = (ifr.contentDocument.documentElement.scrollHeight + 6) + 'px'; } catch (e) { /* bỏ qua */ } };
    ifr.onload = () => { caoLai(); setTimeout(caoLai, 400); setTimeout(caoLai, 1500); };
  }
  const KHUNG_ND = (tieuDe, moTa) => `<details class="the" data-mo="ndHop" ${st.mo.ndHop ? 'open' : ''}><summary><b>📋 ${tieuDe}</b> <span class="mo">· ${moTa}</span></summary>
    <iframe id="ndHop" title="Nội dung họp" style="width:100%;border:1px solid #E1E8DE;border-radius:10px;min-height:420px;background:#fff;margin-top:8px"></iframe><div class="mo" id="ndCho">Đang tải nội dung họp…</div></details>`;
  /* mở khung thì mới tải (đỡ chậm màn đội) */
  function ganNoiDung(m, ph, lay) { const d = m.querySelector('details[data-mo="ndHop"]'); if (!d) return; let xong = false;
    const nap = async () => { if (xong) return; xong = true; try {
      const c = st.ndNho; const du = c && c.k === ph.ma && Date.now() - c.t < 120000 ? c.v : (st.ndNho = { k: ph.ma, t: Date.now(), v: lay() }).v; /* vẽ lại màn (chọn việc…) không tải lại 3 lần */
      const [a, b, tat] = await du; await veNoiDung(d.querySelector("#ndHop"), ph, a, b, tat); } catch (e) { console.warn(e); xong = false; st.ndNho = null; } const c = d.querySelector('#ndCho'); if (c) c.remove(); };
    d.addEventListener('toggle', () => { st.mo.ndHop = d.open; if (d.open) nap(); }); if (d.open) nap(); }

  /* ---------- 7c. XEM LẠI HỌP TUẦN (21/12): mọi tuần, dựng lại theo mẫu mới từ dữ liệu thực tế; Trưởng bộ phận, Pháp, tổ trưởng cùng xem ---------- */
  async function manXem() {
    const m = G.khung('Xem lại họp tuần', 'Chọn tuần để xem nhân lực, báo cáo, kế hoạch, chỉ đạo · dựng lại từ dữ liệu thực tế theo mẫu mới', '#/hop');
    const hop = (await G.doc('Hop', null, 400).catch(() => [])).filter((x) => x['Loại'] === 'Họp nhà thầu tuần' || /^HT\d{6}$/.test(x['Mã họp'] || ''));
    const nay = G.phienHop(); const ma = new Set(hop.map((x) => x['Mã họp'])); ma.add(nay.ma);
    for (let i = 1; i <= 8; i++) ma.add(G.phienHop(cn(nay.hop, -7 * i)).ma); // 8 tuần gần nhất, kể cả tuần không họp
    const ds = [...ma].filter((x) => /^HT\d{6}$/.test(x)).sort().reverse();
    m.innerHTML = `<div class="the"><label class="hang" style="gap:8px"><span class="gian"><b>Chọn tuần bất kỳ</b><div class="mo">chọn một ngày trong tuần họp</div></span><input type="date" id="chonNgay" value="${nay.hop}"></label></div>
      <div class="the"><h2>Các tuần</h2>${ds.map((x) => { const ph = phienTuMa(x); const h = hop.find((y) => y['Mã họp'] === x); const tt = h ? h['Trạng thái'] : '';
        return `<a class="hang" href="#/hop/xem/${x}" style="padding:8px 0;border-bottom:1px solid var(--vien2,#E7ECE6);text-decoration:none;color:inherit"><span class="gian"><b>Họp ${G.ngayVN(ph.hop)}</b><div class="mo">Báo cáo ${tenTuan(ph.baoCao)} · kế hoạch ${tenTuan(ph.keHoach)}</div></span>${tt ? `<span class="chip ${/Đã duyệt/.test(tt) ? 'xanh' : 'cam'}">${esc(tt.replace(' kết thúc', ''))}</span>` : '<span class="chip">Không có biên bản</span>'} ›</a>`; }).join('')}</div>`;
    m.querySelector('#chonNgay').onchange = (e) => { if (e.target.value) location.hash = '#/hop/xem/' + G.phienHop(e.target.value).ma; };
  }
  async function manXemTuan(ma) {
    const ph = phienTuMa(ma);
    const m = G.khung('Họp tuần ' + G.ngayVN(ph.hop), `Báo cáo ${tenTuan(ph.baoCao)} · kế hoạch ${tenTuan(ph.keHoach)} · chỉ xem`, '#/hop/xem');
    const [a, b, tat] = await Promise.all([tongHop(ph, DOI2[0]), tongHop(ph, DOI2[1]), tongHop(ph, '')]);
    const h0 = tat.hopRow; const coKy = h0 && json(h0['Bản chốt'], null);
    m.innerHTML = `<div class="the"><div class="nhom-nut"><a class="nut nho" href="#/hop/xem/${G.phienHop(cn(ph.hop, -7)).ma}">‹ Tuần trước</a>${ph.hop < G.phienHop().hop ? `<a class="nut nho" href="#/hop/xem/${G.phienHop(cn(ph.hop, 7)).ma}">Tuần sau ›</a>` : ''}
        <button class="nut nho" id="pdf">PDF</button><button class="nut nho" id="xlsx">⬇ Excel</button>${coKy && laTBP() ? '<button class="nut nho" id="daKy">Bản đã duyệt (PDF)</button>' : ''}</div>
        ${h0 ? `<div class="mo">Biên bản: ${esc(h0['Trạng thái'] || '')}</div>` : '<div class="mo">Tuần này không có biên bản họp · xem báo cáo, kế hoạch từ dữ liệu</div>'}</div>
      <iframe id="ndHop" title="Nội dung họp" style="width:100%;border:1px solid #E1E8DE;border-radius:10px;min-height:420px;background:#fff"></iframe>`;
    await veNoiDung(m.querySelector('#ndHop'), ph, a, b, tat, true);
    m.querySelector('#pdf').onclick = () => chay(async () => { G.inA4('Họp tuần ' + ph.ma, bienBan(tat.snap)); });
    m.querySelector('#xlsx').onclick = () => chay(async () => { G.xlsx('HopTuan_' + ph.ma + '_dungLai', G.excelHopTuan(tat.snap)); });
    const dk = m.querySelector('#daKy'); if (dk) dk.onclick = () => chay(async () => { G.inA4('Biên bản họp ' + ph.ma, bienBan(coKy)); });
  }
  async function mauTuan(ph, a, b) {
    if (!G.tuanBC) return null;
    const by = (f) => ({ [a.doi]: f(a), [b.doi]: f(b) });
    const bc = await G.tuanBC(ph.baoCao.tu, { kh: by((k) => k.kh), dong: by((k) => k.dong), ct: by((k) => json(k.bcDoi && k.bcDoi['Chi tiết'], {})) });
    const kh = G.tuanKH(by((k) => k.khMoi), G.tuanThuongXuyen(bc));
    const gui = by((k) => (k.bcDoi && k.bcDoi['Trạng thái'] === 'Đã gửi' ? { ai: k.bcDoi['Người gửi'], luc: k.bcDoi['Giờ gửi'], thay: k.bcDoi['Thay mặt'] || '', muon: G.guiMuon(ph, k.bcDoi['Giờ gửi']) } : null));
    return { bc, kh, gui, han: G.hanGuiTuan(ph) };
  }
  G.hopMauTuan = mauTuan;
  const LA_CD = /^Chỉ đạo họp/;
  async function docChiDao(ph) {
    const ds = await G.doc('NhacNho', null, 3000).catch(() => []);
    return ds.filter((x) => LA_CD.test(x['Nguồn'] || '') && String(x['Ngày'] || '') <= ph.keHoach.den).filter((x) => G.nnMo(x) || x['Nguồn'] === 'Chỉ đạo họp ' + ph.ma || String(x['Giờ đóng'] || '').slice(0, 10) >= ph.baoCao.tu)
      .map((x) => ({ ma: x['Mã'], nd: x['Nội dung'], doi: x['Giao đội'] || '', nguoi: x['Người phụ trách'] || '', han: x['Hạn'] || '', ngay: x['Ngày'] || '', tuHop: String(x['Nguồn']).replace('Chỉ đạo họp ', ''),
        mo: G.nnMo(x), phanHoi: x['Phản hồi'] || '', ketQua: x['Xử lý'] || '', dong: x['Giờ đóng'] || '', tuan: Math.max(0, Math.floor((new Date(ph.hop) - new Date(x['Ngày'] || ph.hop)) / (7 * 864e5))) }));
  }
  /* gom sẵn: nhắc nhở / khó khăn chưa xử lý, phiếu quá hạn, ghi nhận chưa rõ đội, việc chưa đạt kế hoạch */
  function gomVanDe(ph, tat, a, b) {
    const out = []; const hom = hn();
    tat.luuY.filter((x) => x.loai !== 'chiDao').forEach((x) => out.push({ nhom: x.bang === 'KhoKhan' ? 'Khó khăn đội báo' : x.loai === 'giaiTrinh' ? 'Cần giải trình' : 'Nhắc nhở', nd: x.nd, doi: x.doi || '' }));
    (tat.phieu || []).filter((x) => !/Đã duyệt|Báo xong|Hủy/.test(x['Trạng thái'] || '') && x['Hạn'] && String(x['Hạn']).slice(0, 10) < hom).forEach((x) => out.push({ nhom: 'Phiếu quá hạn', nd: `${x['Mã phiếu']} · ${x['Loại lỗi'] || x['Mô tả'] || ''} (hạn ${G.ngayVN(String(x['Hạn']).slice(0, 10))})`, doi: G.doiCuaDong('Phieu', x) }));
    const m = tat.mau; if (m) {
      m.bc.chuaRo.forEach((r) => out.push({ nhom: 'Dữ liệu chưa khớp', nd: `${r.viec}: ${r.kq.replace(/<[^>]+>/g, ' ')} · tích bằng tài khoản không thuộc đội, không có nhật ký đi kèm`, doi: '' }));
      DOI2.forEach((doi) => (m.bc.doi[doi] || []).filter((r) => r.canh).forEach((r) => out.push({ nhom: 'Chưa đạt kế hoạch', nd: `${r.viec}: ${(r.kq + (r.gc ? ' · ' + r.gc : '')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}`, doi })));
      DOI2.forEach((doi) => { if (m.gui[doi] && m.gui[doi].muon) out.push({ nhom: 'Gửi muộn', nd: `${doi} gửi báo cáo ${String(m.gui[doi].luc).slice(11, 16)} ${n5(String(m.gui[doi].luc).slice(0, 10))} (hạn Chủ nhật 20:00)`, doi }); if (!m.gui[doi]) out.push({ nhom: 'Chưa gửi báo cáo', nd: doi + ' chưa gửi báo cáo tuần', doi }); });
    }
    return out;
  }
  function theChiDao(ph, tat, a, b) {
    const khoa = /Đã duyệt/.test((tat.hopRow || {})['Trạng thái'] || ''); const cd = tat.chiDao || []; const gom = gomVanDe(ph, tat, a, b); st.gom = gom;
    const nhom = [...new Set(gom.map((x) => x.nhom))];
    return `<div class="the"><h2>Nhắc nhở & chỉ đạo của Trưởng bộ phận</h2>
      ${cd.length ? cd.map((x) => `<div style="padding:6px 0;border-bottom:1px solid var(--vien2,#E7ECE6)"><div><b>${esc(x.nd)}</b></div>
        <div class="mo">${esc(x.doi)}${x.nguoi ? ' · ' + esc(x.nguoi) : ''}${x.han ? ' · hạn ' + esc(G.ngayVN(x.han)) : ''} · ${x.mo ? (x.tuHop === ph.ma ? '<span class="chip">Mới</span>' : `<span class="chip cam">Tồn ${Math.max(1, x.tuan)} tuần</span>`) : '<span class="chip xanh">Đã xong</span>'}${x.phanHoi ? ' · Đội trả lời: ' + esc(x.phanHoi) : ''}</div>
        ${x.mo && !khoa ? `<button class="nut nho" data-cdxong="${esc(x.ma)}">✓ Xác nhận đã xong</button>` : ''}</div>`).join('') : '<div class="mo">Chưa có chỉ đạo.</div>'}
      ${khoa ? '' : '<button class="nut nho chinh" id="themCD" style="margin-top:8px">＋ Thêm chỉ đạo</button>'}
      <details style="margin-top:10px" ${st.mo.gom ? 'open' : ''} data-mo="gom"><summary><b>Vấn đề app gom sẵn (${gom.length})</b> <span class="mo">· chạm để xem, chọn điều cần nhắc</span></summary>
        ${nhom.map((g) => `<div style="margin-top:6px"><b>${esc(g)}</b>${gom.map((x, i) => (x.nhom === g ? `<div class="hang" style="padding:4px 0;gap:6px;border-bottom:1px solid var(--vien2,#E7ECE6)"><span class="gian mo">${esc(x.nd)}${x.doi ? ' · ' + esc(x.doi) : ''}</span>${khoa ? '' : `<button class="nut nho" data-gomcd="${i}">＋ Chỉ đạo</button>`}</div>` : '')).join('')}</div>`).join('') || '<div class="mo">Không có.</div>'}</details></div>`;
  }
  function suKienChiDao(m, ph, tat, taoHop) {
    m.querySelectorAll('details[data-mo="gom"]').forEach((x) => { x.ontoggle = () => { st.mo.gom = x.open; }; });
    const moForm = (goc) => G.hop('＋ Chỉ đạo', '<div id="f"></div><button class="nut chinh rong" id="l">Lưu chỉ đạo</button>', (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'nd', nhan: 'Nội dung chỉ đạo, nhắc nhở', loai: 'mota', bb: true, gt: goc ? goc.nd : '' },
        { k: 'doi', nhan: 'Đội chịu trách nhiệm', loai: 'chips', ds: DOI2.concat(['Quản lý nhà thầu', 'PQC (chung)']), bb: true, gt: goc && goc.doi ? goc.doi : '' },
        { k: 'nguoi', nhan: 'Người phụ trách (không bắt buộc)', loai: 'chu' }, { k: 'han', nhan: 'Hạn xử lý (không bắt buộc)', loai: 'ngay', gt: ph.keHoach.den }]);
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await taoHop();
        await API.goi('ghi', { bang: 'NhacNho', dong: { 'Mã': G.ma('NN'), 'Ngày': hn(), 'Nguồn': 'Chỉ đạo họp ' + ph.ma, 'Nội dung': v.nd, 'Giao đội': v.doi, 'Người phụ trách': v.nguoi || '', 'Hạn': v.han || '', 'Phạm vi': 'PQC', 'Trạng thái': 'Tiếp tục theo dõi', 'Ảnh': [], 'Người ghi': '', 'Giờ ghi': '' } });
        dong(); bao('Đã lưu chỉ đạo · đội thấy trong màn chuẩn bị họp'); G.taiLai(); }, e.target); });
    const t = m.querySelector('#themCD'); if (t) t.onclick = () => moForm(null);
    m.querySelectorAll('[data-gomcd]').forEach((x) => { x.onclick = () => moForm(st.gom[+x.dataset.gomcd]); });
    m.querySelectorAll('[data-cdxong]').forEach((x) => { x.onclick = () => chay(async () => { const kq = await G.hoi('Kết quả xử lý (không bắt buộc, có thể để trống)'); if (kq == null) return;
      await API.goi('sua', { bang: 'NhacNho', khoa: { 'Mã': x.dataset.cdxong }, doi: { 'Trạng thái': 'Lưu trữ', 'Xử lý': kq || 'Trưởng bộ phận xác nhận đã xong', 'Người xử lý': S.u.ten, 'Giờ xử lý': API.bayGio(), 'Giờ đóng': API.bayGio() } }); bao('Đã đóng chỉ đạo'); G.taiLai(); }, x); });
  }
  function danhSachTon(ph, a, b, tat, rs) {
    const out = []; [a, b].forEach((k) => { const r = k.bcDoi; const ct = json(r && r['Chi tiết'], {}); if (!r || r['Trạng thái'] !== 'Đã gửi') out.push(`${k.doi}: chưa gửi báo cáo & kế hoạch`);
      k.dong.filter((x) => x.tt === 'chuaGhi' && !(ct.kh || {})[x.khoa]).forEach((x) => out.push(`${k.doi}: chưa có ghi nhận · ${x.viec} · ${x.noi}`));
      Object.keys(ct.kh || {}).filter((x) => ct.kh[x].tt === 'Cần xác minh').forEach((x) => out.push(`${k.doi}: cần xác minh · ${(k.dong.find((y) => y.khoa === x) || {}).viec || x}`));
      k.luuY.filter((x) => x.loai === 'giaiTrinh' && !(ct.phanHoi || {})[x.ma] && !(x.traLoi && x.traLoi.nd)).forEach((x) => out.push(`${k.doi}: chưa phản hồi giải trình · ${x.nd}`)); });
    if (!rs) out.push('Pháp chưa xác nhận rà soát PQC'); else if (+rs['Còn thiếu']) out.push(`Rà soát PQC trình kèm ${rs['Còn thiếu']} mục tồn`);
    tat.khKhongDoi.forEach((x) => out.push('Chưa có đội phụ trách · ' + x['Nội dung']));
    return out;
  }
  /* duyệt nhất quán, tiếp tục an toàn: Đang chốt (lưu bản chốt) → kế hoạch Đang triển khai → Đã duyệt kết thúc */
  async function duyet(ph, a, b, tat, rs, ly, ton) {
    if (!tat.hopRow) await API.goi('ghi', { imLang: true, bang: 'Hop', dong: { 'Mã họp': ph.ma, 'Loại': 'Họp nhà thầu tuần', 'Tiêu đề': `Họp nhà thầu tuần ${G.ngayVN(ph.hop)}`, 'Bắt đầu': ph.hop + ' 09:00', 'Địa điểm': 'Văn phòng cảnh quan', 'Trạng thái': 'Chuẩn bị', 'Người lập': '' } });
    const hop = (await G.doc('Hop', { 'Mã họp': ph.ma }))[0] || {};
    if (hop['Trạng thái'] === 'Đã duyệt kết thúc') return;
    let snap = hop['Trạng thái'] === 'Đang chốt' ? json(hop['Bản chốt'], null) : null;
    if (!snap) { snap = banChot(ph, a, b, tat, rs, hop); snap.duyet = { ly, ton, nguoi: S.u.ten, luc: API.bayGio() };
      await API.goi('sua', { bang: 'Hop', khoa: { 'Mã họp': ph.ma }, doi: { 'Trạng thái': 'Đang chốt', 'Bản chốt': JSON.stringify(snap) } }); }
    const kh = (await G.doc('KeHoachTuan', { 'Tuần': ph.keHoach.tu })).filter((x) => x['Trạng thái'] === 'Đăng ký' && (!G.phamVi || G.phamVi('KeHoachTuan', x) !== 'NB'));
    for (const x of kh) await API.goi('sua', { bang: 'KeHoachTuan', khoa: { 'Mã KHT': x['Mã KHT'] }, doi: { 'Trạng thái': 'Đang triển khai', 'Mã họp duyệt': ph.ma } });
    /* 0.23.6: duyệt họp xong → nhắc nhở đã đưa ra trao đổi chuyển "Đã trao đổi", khó khăn trong tuần chuyển "Đã xử lý" (mục đang "Theo dõi tiếp" hoặc chờ giải trình thì giữ) */
    for (const x of (tat.luuY || [])) { try {
      if (x.bang === 'NhacNho' && (x.loai === 'traoDoi' || (x.loai === 'giaiTrinh' && x.traLoi && x.traLoi.nd)) && x.tt !== 'Tiếp tục theo dõi')
        await API.goi('sua', { bang: 'NhacNho', khoa: { 'Mã': x.ma }, doi: { 'Trạng thái': 'Đã trao đổi', 'Người xử lý': S.u.ten, 'Giờ xử lý': API.bayGio(), 'Xử lý': 'Đã trao đổi trong họp ' + ph.ma } });
      else if (x.bang === 'KhoKhan') await API.goi('sua', { bang: 'KhoKhan', khoa: { 'Mã': x.ma }, doi: { 'Trạng thái': 'Đã xử lý', 'Nội dung': 'Đã trao đổi trong họp ' + ph.ma } });
    } catch (e) { console.warn(e); } }
    const html = bienBan(snap); await API.goi('sua', { bang: 'Hop', khoa: { 'Mã họp': ph.ma }, doi: { 'Trạng thái': 'Đã duyệt kết thúc', 'Kết thúc': API.bayGio(), 'Biên bản HTML': html.length < 180000 ? html : '', 'Lý do duyệt ngoại lệ': ly || '' } });
  }
  /* bản chốt: số liệu + nội dung + nguồn, đủ để in lại đúng như lúc duyệt */
  function banChot(ph, a, b, tat, rs, hop) {
    const gon = (k) => ({ doi: k.doi, bc: k.bcDoi ? { gui: k.bcDoi['Người gửi'], luc: k.bcDoi['Giờ gửi'], thay: k.bcDoi['Thay mặt'], pb: k.bcDoi['Phiên bản'], dx: k.bcDoi['Đề xuất'], ct: json(k.bcDoi['Chi tiết'], {}) } : null,
      dong: k.dong.map((x) => ({ khoa: x.khoa, nhom: x.nhom, viec: x.viec, noi: x.noi, tt: x.tt, kq: x.kq, con: x.con, ho: x.ho ? x.ho['Lý do'] : '', so: x.r && x.r.nay != null ? { nay: x.r.nay, truoc: x.r.truoc, coTruoc: x.r.coTruoc, luyKe: x.r.luyKe, tong: x.r.tong, dv: x.r.dv, dot: x.r.dot } : null })),
      phatSinh: k.phatSinh, luuY: k.luuY.map((x) => ({ ma: x.ma, loai: x.loai, nd: x.nd, phieu: x.phieu, traLoi: x.traLoi, ttTraoDoi: x.ttTraoDoi })), khMoi: k.khMoi.map((x) => ({ ma: x['Mã KHT'], viec: x['Mã việc'] ? G.dvTen(x['Mã việc']) : x['Nội dung'], noi: x['Cụm'] || G.tenVT(x['Mã vị trí']) || '', nguon: x['Nguồn'] || '' })), nhanLuc: k.nhanLuc, tangCa: k.tangCa });
    return { ma: ph.ma, ph, luc: API.bayGio(), trangThai: hop ? hop['Trạng thái'] : 'Chuẩn bị', hop: hop ? { bd: hop['Bắt đầu'], dd: hop['Địa điểm'], nguoi: hop['Người dự'], luuY: json(hop['Lưu ý'], []) } : {}, doi: [gon(a), gon(b)], rs: rs ? { tt: rs['Trạng thái'], ai: rs['Người gửi'], luc: rs['Giờ gửi'], ct: json(rs['Chi tiết'], {}) } : null, thieu: tat.thieu.concat(tat.mau ? tat.mau.bc.thieu : []), ton: danhSachTon(ph, a, b, tat, rs),
      mau: tat.mau || null, chiDao: tat.chiDao || [], ketLuan: tat.ketLuan != null ? tat.ketLuan : (hop ? hop['Quyết định'] || '' : '') };
  }
  /* ---------- 8. BIÊN BẢN 7 PHẦN (từ bản chốt) ---------- */
  function bienBan(s) {
    if (s && s.mau) return bienBanMoi(s);
    const ph = s.ph; const du = /Đã duyệt/.test(s.trangThai || '') || !!s.duyet; const tb = (hd, rs, rong) => `<table><tr>${hd.map((x) => `<th>${x}</th>`).join('')}</tr>${rs.length ? rs.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${hd.length}" class="mo">${rong || 'Không phát sinh'}</td></tr>`}</table>`;
    const css = `@page{size:A4;margin:12mm}body{font-family:'Be Vietnam Pro',Arial,sans-serif;font-size:11.5px;color:#14261B}h1{font-size:18px;margin:4px 0}h2{font-size:12.5px;background:#123524;color:#fff;padding:4px 8px;border-radius:5px;margin:12px 0 5px;break-after:avoid}table{width:100%;border-collapse:collapse;break-inside:auto}tr{break-inside:avoid}th{background:#E7EFE3;text-align:left;padding:4px;font-size:10.5px}td{padding:3px 4px;border-bottom:1px solid #E1E8DE;vertical-align:top}.mo{color:#5F6F64}.du{display:inline-block;padding:2px 8px;border-radius:99px;background:#FCEBDD;color:#B4621E;font-weight:700}.pl{break-before:page}.ky{display:flex;justify-content:space-between;margin-top:16px;text-align:center;break-inside:avoid}.o-ky{height:34mm;display:flex;align-items:center;justify-content:center}.o-ky img{max-height:30mm}`;
    const dois = s.doi; const tatDong = dois.flatMap((k) => k.dong.map((x) => Object.assign({ doi: k.doi }, x)));
    let h = `<div style="display:flex;justify-content:space-between;border-bottom:3px solid #123524;padding-bottom:6px"><div><b>GreenLog · Bộ phận Cảnh Quan</b><h1>BIÊN BẢN HỌP NHÀ THẦU TUẦN · ${G.ngayVN(ph.hop)}</h1>
      <div class="mo">${esc((s.hop && s.hop.bd) ? G.gioVN(s.hop.bd) : G.ngayVN(ph.hop))} · ${esc((s.hop && s.hop.dd) || 'Văn phòng cảnh quan')}<br>Thành phần: Trưởng bộ phận Cảnh quan (chủ trì) · Nhà thầu PQC: Mai Hòa Pháp · Tổ trưởng: Phan Văn Thìn, Phạm Nhật Trường<br>
      Tuần báo cáo ${tenTuan(ph.baoCao)} (đối chiếu ${tenTuan(ph.doiChieu)}) · tuần kế hoạch ${tenTuan(ph.keHoach)}</div></div><div style="text-align:right">${du ? '<b>Đã duyệt</b>' : '<span class="du">DỰ THẢO</span>'}<div class="mo">${esc(s.ma)} · bản chốt ${esc(String(s.luc).slice(0, 16))}${s.dinhChinh ? '<br>Đính chính lần ' + s.dinhChinh.lan + ': ' + esc(s.dinhChinh.ly) : ''}</div></div></div>`;
    // 1 tổng quan
    const dangDo = tatDong.filter((x) => x.so && x.so.tong && x.so.luyKe < x.so.tong && (x.so.nay || /Đang làm/.test(x.con || '')));
    const ps = dois.flatMap((k) => k.phatSinh.map((x) => Object.assign({ doi: k.doi }, x))); const ton = s.ton || [];
    h += `<h2>1. Tổng quan</h2>${tb(['Nội dung', 'Số lượng', 'Ghi chú'], [['Việc có số liệu trong tuần', tatDong.filter((x) => x.tt !== 'chuaGhi').length, ''], ['Kế hoạch chưa có ghi nhận', tatDong.filter((x) => x.tt === 'chuaGhi').length, tatDong.filter((x) => x.tt === 'chuaGhi').slice(0, 3).map((x) => esc(x.viec + ' · ' + x.noi)).join('; ')], ['Việc đang dở', dangDo.length, ''], ['Phát sinh, phiếu', ps.length, ps.filter((x) => x.choLam).length + ' chờ làm'], ['Mục tồn trước duyệt', ton.length, s.duyet && s.duyet.ly ? 'Duyệt ngoại lệ: ' + esc(s.duyet.ly) : '']])}`;
    // 2 nhân sự
    const nl = dois[0].nhanLuc.map((x, i) => { const y = (dois[1].nhanLuc || [])[i] || { tt: 0, co: false }; return { ngay: x.ngay, co: x.co || y.co, tt: x.tt + y.tt, hd: x.hd }; });
    h += `<h2>2. Nhân sự và nguồn lực</h2>${tb([''].concat(nl.map((x) => G.thuNgan(x.ngay) + ' ' + n5(x.ngay))).concat(['Tổng']), [['Thực tế'].concat(nl.map((x) => (x.co ? so(x.tt) : 'Chưa đủ dữ liệu'))).concat([so(nl.reduce((a, x) => a + x.tt, 0))]), ['Yêu cầu'].concat(nl.map((x) => x.hd)).concat([nl.reduce((a, x) => a + x.hd, 0)]), ['Thiếu'].concat(nl.map((x) => (x.co && x.tt < x.hd ? '<b>' + so(x.hd - x.tt) + '</b>' : ''))).concat([''])])}
      <div class="mo">Ngày dư không bù ngày thiếu. Tăng ca: ${so(dois.reduce((a, k) => a + (k.tangCa || 0), 0))} giờ. Vật tư, máy móc ảnh hưởng: ${esc((s.rs && s.rs.ct && s.rs.ct.pb) || 'Cần kiểm tra')}</div>`;
    // 3 + 4 kết quả & so sánh
    const kqRows = []; for (let i = 1; i <= 7; i++) { const ds = tatDong.filter((x) => x.nhom === i && x.tt !== 'chuaGhi'); ds.forEach((x, j) => kqRows.push([j ? '' : `<b>${i}) ${NHOM[i]}</b>`, esc(x.doi.replace('Đội ', '')), esc(x.viec) + (x.tt === 'ngoaiKH' ? ' <span class="mo">(ngoài KH)</span>' : ''), esc(x.noi), x.so ? `${x.so.coTruoc ? x.so.truoc : '—'}` : '', x.so ? `${x.so.nay}` : esc(x.kq || ''), x.so ? (x.so.coTruoc ? (x.so.nay - x.so.truoc >= 0 ? '+' : '') + (x.so.nay - x.so.truoc) + (x.so.truoc ? ` (${so((x.so.nay - x.so.truoc) / x.so.truoc * 100)}%)` : '') : 'Chưa đủ dữ liệu so sánh') : '', x.so ? (x.so.tong ? `${x.so.luyKe}/${x.so.tong} ${esc(x.so.dv)}` : `${so(x.so.luyKe)} ${esc(x.so.dv)} (kỳ)`) : '', x.so && x.so.tong ? `${x.so.tong - x.so.luyKe}` : esc(x.con || '')]));
      if (!ds.length) kqRows.push([`<b>${i}) ${NHOM[i]}</b>`, '', '<span class="mo">Không phát sinh</span>', '', '', '', '', '', '']); }
    h += `<h2>3–4. Kết quả, so sánh và tiến độ</h2><div class="mo">Đối chiếu ${tenTuan(ph.doiChieu)} | báo cáo ${tenTuan(ph.baoCao)} · chênh lệch = báo cáo − đối chiếu · mỗi căn/vị trí tính hoàn tất một lần trong đợt · không cộng lẫn đơn vị</div>${tb(['Nhóm', 'Đội', 'Việc', 'Nơi', 'Tuần ĐC', 'Tuần BC', 'Chênh lệch', 'Lũy kế đợt', 'Còn lại'], kqRows)}`;
    const chua = tatDong.filter((x) => x.tt === 'chuaGhi'); if (chua.length) h += `<div><b>Kế hoạch chưa có ghi nhận:</b> ${chua.map((x) => { const k = dois.find((d) => d.doi === x.doi); const r = k && k.bc && k.bc.ct && k.bc.ct.kh ? k.bc.ct.kh[x.khoa] : null; return esc(`${x.doi.replace('Đội ', '')} · ${x.viec} · ${x.noi}: ${r ? r.tt + (r.ly ? ' (' + r.ly + ')' : '') : 'Chưa phản hồi'}`); }).join('; ')}</div>`;
    // 5 tồn tại
    const ly = dois.flatMap((k) => k.luuY.map((x) => { const ph2 = k.bc && k.bc.ct && k.bc.ct.phanHoi ? k.bc.ct.phanHoi[x.ma] : null; const tl = ph2 || x.traLoi; const kl = ((s.hop && s.hop.luuY) || []).find((y) => y.ma === x.ma);
      return [esc(x.nd), x.loai === 'giaiTrinh' ? (tl && tl.nd ? esc(tl.nd) : '<b>Chưa phản hồi</b>') : '<span class="mo">Chỉ trao đổi</span>', kl ? esc(kl.xl) : '<span class="mo">Chưa trao đổi</span>', esc(k.doi.replace('Đội ', '')), x.phieu ? esc(x.phieu) : esc(x.ttTraoDoi || '')]; }));
    h += `<h2>5. Tồn tại, nhắc nhở, phát sinh</h2>${tb(['Vấn đề', 'Phản hồi PQC', 'Kết luận', 'Phụ trách', 'Trạng thái'], ly, 'Không có nhắc nhở trong tuần')}
      ${ps.length ? tb(['Mã', 'Việc phát sinh / phiếu', 'Nơi', 'Đội', 'Tình trạng'], ps.slice(0, 12).map((x) => [esc(x.ma), esc(x.nd), esc(x.noi || ''), esc(x.doi.replace('Đội ', '')), esc(x.tt) + (x.choLam ? ' · chờ làm' : '')])) + (ps.length > 12 ? `<div class="mo">… còn ${ps.length - 12} dòng ở Phụ lục A</div>` : '') : ''}`;
    // 6 kế hoạch
    h += `<h2>6. Kế hoạch ${tenTuan(ph.keHoach)}</h2>${tb(['Đội', 'Việc', 'Nơi', 'Mới / tiếp tục'], dois.flatMap((k) => (k.khMoi.length ? k.khMoi : []).map((x, i) => [i ? '' : '<b>' + esc(k.doi) + '</b>', esc(x.viec), esc(x.noi || 'phạm vi chung'), /Tiếp tục|Hoãn/.test(x.nguon) ? 'Tiếp tục' : 'Mới'])).concat(dois.filter((k) => !k.khMoi.length).map((k) => ['<b>' + esc(k.doi) + '</b>', k.bc && k.bc.ct && k.bc.ct.khongBoSung ? 'Không có việc bổ sung' : '<b>Chưa đăng ký</b>', '', ''])))}<div class="mo">Việc thường xuyên theo phân công (tưới, vệ sinh, nhổ cỏ) thực hiện hằng ngày ở các cụm phụ trách.</div>`;
    // 7 kết luận
    const kl = ((s.hop && s.hop.luuY) || []).filter((x) => !/Không đưa vào họp|Đưa vào họp PQC/.test(x.xl || ''));
    const rsct = (s.rs && s.rs.ct) || {};
    h += `<h2>7. Kết luận</h2>${tb(['Nội dung', 'Quyết định / đề xuất', 'Phụ trách', 'Mốc'], kl.map((x) => [esc(x.nd), esc(x.xl), esc(x.doi || ''), x.phieu ? esc(x.phieu) : '']).concat(rsct.dx ? [[esc('Đề xuất của PQC: ' + rsct.dx), 'Đề xuất (chưa phải quyết định)', 'PQC', '']] : []), 'Chưa có kết luận ghi trong họp')}
      ${s.rs ? `<div class="mo">Rà soát PQC: ${esc(s.rs.tt)} · ${esc(s.rs.ai || '')} ${esc(String(s.rs.luc || '').slice(0, 16))}${rsct.gt ? ' · Giải trình: ' + esc(rsct.gt) : ''}${rsct.ph ? ' · Phối hợp: ' + esc(rsct.ph) : ''}</div>` : '<div class="mo">Rà soát PQC: chưa xác nhận</div>'}`;
    h += `<div class="ky"><div style="width:45%">Đại diện nhà thầu<div class="o-ky" data-ma="${esc(s.ma)}" data-vai="NT"></div><b>Mai Hòa Pháp</b></div><div style="width:45%">Đại diện khách sạn<div class="o-ky" data-ma="${esc(s.ma)}" data-vai="KS"></div><b>Trưởng bộ phận Cảnh Quan</b></div></div>`;
    if (ps.length > 12 || tatDong.length > 40) h += `<div class="pl"><h2>Phụ lục A · Danh sách đầy đủ (mã đối chiếu)</h2>${tb(['Mã', 'Đội', 'Việc', 'Nơi', 'Kết quả'], tatDong.map((x) => [esc(x.khoa), esc(x.doi), esc(x.viec), esc(x.noi), esc(x.kq || '')]).concat(ps.map((x) => [esc(x.ma), esc(x.doi), esc(x.nd), esc(x.noi || ''), esc(x.tt)])))}</div>`;
    return `<style>${css}</style>${h}`;
  }

  /* ---------- 8b. BIÊN BẢN MẪU TUẦN (0.24): Nhân lực → Báo cáo tuần → Kế hoạch tuần → Nhắc nhở & chỉ đạo → Kết luận ---------- */
  function bienBanMoi(s) {
    const ph = s.ph; const du = /Đã duyệt/.test(s.trangThai || '') || !!s.duyet; const M = s.mau; const H = G.tuanHTML;
    const css = `@page{size:A4;margin:12mm}body{font-family:'Times New Roman',serif;font-size:12.5px;color:#111}h1{font-size:18px;margin:4px 0}h2{font-size:13.5px;background:#123524;color:#fff;padding:4px 8px;border-radius:4px;margin:14px 0 6px;break-after:avoid}h3{font-size:13px;margin:10px 0 4px}tr{break-inside:avoid}.mo{color:#5F6F64}.du{display:inline-block;padding:2px 8px;border-radius:99px;background:#FCEBDD;color:#B4621E;font-weight:700}.ky{display:flex;justify-content:space-between;margin-top:18px;text-align:center;break-inside:avoid}.o-ky{height:34mm;display:flex;align-items:center;justify-content:center}.o-ky img{max-height:30mm}` + (G.tuanCSS || '');
    const gui = (doi) => { const g = M.gui[doi]; return g ? `Gửi ${esc(String(g.luc).slice(11, 16))} ${esc(n5(String(g.luc).slice(0, 10)))} · ${esc(g.ai)}${g.thay ? ' (thay mặt)' : ''}${g.muon ? ' · <b style="color:#b3261e">gửi muộn</b> (hạn CN 20:00)' : ''}` : '<b style="color:#b3261e">Chưa gửi báo cáo</b>'; };
    let h = `<div style="display:flex;justify-content:space-between;border-bottom:3px solid #123524;padding-bottom:6px"><div><b>GreenLog · Bộ phận Cảnh Quan</b><h1>BIÊN BẢN HỌP NHÀ THẦU TUẦN · ${G.ngayVN(ph.hop)}</h1>
      <div class="mo">${esc((s.hop && s.hop.bd) ? G.gioVN(s.hop.bd) : G.ngayVN(ph.hop))} · ${esc((s.hop && s.hop.dd) || 'Văn phòng cảnh quan')}<br>Thành phần: Trưởng bộ phận Cảnh quan (chủ trì) · Nhà thầu PQC: Mai Hòa Pháp · Tổ trưởng: Phan Văn Thìn, Phạm Nhật Trường<br>
      Tuần báo cáo ${tenTuan(ph.baoCao)} · tuần kế hoạch ${tenTuan(ph.keHoach)}</div></div><div style="text-align:right">${du ? '<b>Đã duyệt</b>' : '<span class="du">DỰ THẢO</span>'}<div class="mo">${esc(s.ma)} · bản chốt ${esc(String(s.luc).slice(0, 16))}${s.dinhChinh ? '<br>Đính chính lần ' + s.dinhChinh.lan + ': ' + esc(s.dinhChinh.ly) : ''}</div></div></div>`;
    if (s.dungLai) h += `<div style="background:#FFF4D6;border:1px solid #E3B341;padding:4px 8px;margin-top:6px">Dựng lại từ dữ liệu hiện tại theo mẫu mới, lúc ${esc(String(s.luc).slice(0, 16))}${s.trangThai && /Đã duyệt/.test(s.trangThai) ? ' · buổi họp này đã duyệt; số có thể khác bản đã ký nếu dữ liệu được sửa sau đó' : ''}.</div>`;
    if ((s.thieu || []).length) h += `<div style="background:#FCEBDD;padding:4px 8px;margin-top:6px">⚠ Nguồn tải lỗi / chạm giới hạn: ${esc(s.thieu.join(', '))} · số liệu liên quan chưa đủ, không phải bằng 0.</div>`;
    h += `<h2>I. NHÂN LỰC ${tenTuan(ph.baoCao)}</h2>${H.nl(M.bc.nl)}`;
    h += `<h2>II. BÁO CÁO CÔNG VIỆC TUẦN ${tenTuan(ph.baoCao)}</h2>`;
    DOI2.forEach((doi, i) => { h += `<h3>${i + 1}. ${esc(doi.toUpperCase())} <span class="mo" style="font-weight:400">· ${gui(doi)}</span></h3>${H.bc(M.bc.doi[doi] || [])}`; });
    if (M.bc.chuaRo.length) h += `<h3>3. GHI NHẬN CHƯA RÕ ĐỘI <span class="mo" style="font-weight:400">· cần xác nhận</span></h3>${H.bc(M.bc.chuaRo)}`;
    h += `<h2>III. KẾ HOẠCH CÔNG VIỆC TUẦN ${tenTuan(ph.keHoach)}</h2>`;
    DOI2.forEach((doi, i) => { h += `<h3>${i + 1}. ${esc(doi.toUpperCase())}</h3>${H.kh(M.kh[doi] || [])}`; });
    const cd = s.chiDao || [];
    h += `<h2>IV. NHẮC NHỞ & CHỈ ĐẠO CỦA TRƯỞNG BỘ PHẬN</h2><div class="cuon"><table class="tbm"><tr><th style="width:4%">Stt</th><th>Nội dung</th><th style="width:18%">Phụ trách</th><th style="width:11%">Hạn</th><th style="width:15%">Tình trạng</th><th style="width:20%">Đội trả lời / kết quả</th></tr>${cd.length ? cd.map((x, i) => `<tr><td class="c">${i + 1}</td><td>${esc(x.nd)}</td><td>${esc(x.doi)}${x.nguoi ? '<br>' + esc(x.nguoi) : ''}</td><td class="c">${x.han ? esc(G.ngayVN(x.han)) : ''}</td><td>${x.mo ? (x.tuHop === ph.ma ? 'Mới' : `<b class="wa">Tồn ${Math.max(1, x.tuan)} tuần</b>`) : '<span class="ok">Đã xong</span>'}</td><td>${esc(x.phanHoi || '')}${x.ketQua ? (x.phanHoi ? '<br>' : '') + esc(x.ketQua) : ''}</td></tr>`).join('') : '<tr><td colspan="6" class="c">Không có</td></tr>'}</table></div>`;
    const rsct = (s.rs && s.rs.ct) || {};
    h += `<h2>V. KẾT LUẬN</h2><div style="white-space:pre-wrap;border:1px solid #2b3a30;padding:6px 8px;min-height:40px">${s.ketLuan ? esc(s.ketLuan) : '<span class="mo">Chưa ghi kết luận</span>'}</div>
      ${rsct.dx ? `<div style="margin-top:4px"><b>Đề xuất của PQC:</b> ${esc(rsct.dx)}</div>` : ''}
      <div class="mo" style="margin-top:4px">${s.rs ? `Rà soát PQC: ${esc(s.rs.tt)} · ${esc(s.rs.ai || '')} ${esc(String(s.rs.luc || '').slice(0, 16))}${rsct.gt ? ' · Giải trình: ' + esc(rsct.gt) : ''}` : 'Rà soát PQC: chưa xác nhận'}${s.duyet && s.duyet.ly ? ' · Duyệt ngoại lệ: ' + esc(s.duyet.ly) : ''}</div>`;
    h += `<div class="ky"><div style="width:45%">Đại diện nhà thầu<div class="o-ky" data-ma="${esc(s.ma)}" data-vai="NT"></div><b>Mai Hòa Pháp</b></div><div style="width:45%">Đại diện khách sạn<div class="o-ky" data-ma="${esc(s.ma)}" data-vai="KS"></div><b>Trưởng bộ phận Cảnh Quan</b></div></div>`;
    return `<style>${css}</style>${h}`;
  }
  /* Excel cùng bản chốt với biên bản → cùng số */
  const tron = (x) => String(x == null ? '' : x).replace(/<br>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const excelMau = (s) => (s.mau ? [{ ten: 'Báo cáo tuần', hang: [['Đội', 'Stt', 'Nội dung công việc', 'Khu vực', 'Kết quả / Khối lượng', 'Ghi chú']].concat(DOI2.concat(s.mau.bc.chuaRo.length ? ['Chưa rõ đội'] : []).flatMap((doi) => (doi === 'Chưa rõ đội' ? s.mau.bc.chuaRo : s.mau.bc.doi[doi] || []).map((r, i) => [doi, i + 1, r.viec, tron(r.noi), tron(r.kq), tron(r.gc)]))) },
    { ten: 'Kế hoạch tuần', hang: [['Đội', 'Stt', 'Nội dung công việc', 'Khu vực', 'Khối lượng kế hoạch', 'Ghi chú']].concat(DOI2.flatMap((doi) => (s.mau.kh[doi] || []).map((r, i) => [doi, i + 1, r.viec, tron(r.noi), tron(r.kl), tron(r.gc)]))) },
    { ten: 'Nhân lực', hang: [['Ngày', 'Công trong ca', 'Định biên', 'Chênh lệch trong ca', 'Tăng ca (công)', 'Tổng công', 'Chênh lệch tính cả tăng ca']].concat(s.mau.bc.nl.map((x) => [x.ngay, x.ca, x.db, x.ca - x.db, x.tc, x.tong, x.tong - x.db])) },
    { ten: 'Chỉ đạo', hang: [['Nội dung', 'Đội', 'Người phụ trách', 'Hạn', 'Tình trạng', 'Đội trả lời', 'Kết quả']].concat((s.chiDao || []).map((x) => [x.nd, x.doi, x.nguoi, x.han, x.mo ? (x.tuHop === s.ma ? 'Mới' : 'Tồn ' + Math.max(1, x.tuan) + ' tuần') : 'Đã xong', x.phanHoi, x.ketQua])) }] : []);
  G.excelHopTuan = (s) => excelMau(s).concat([{ ten: 'Kết quả', hang: [['Mã đối chiếu', 'Nhóm', 'Đội', 'Việc', 'Nơi', 'Trạng thái', 'Tuần đối chiếu', 'Tuần báo cáo', 'Chênh lệch', 'Lũy kế đợt', 'Tổng phạm vi', 'Còn lại', 'Đơn vị', 'Kết quả', 'Ghi chú']]
      .concat(s.doi.flatMap((k) => k.dong.map((x) => [x.khoa, NHOM[x.nhom] || '', k.doi, x.viec, x.noi, { co: 'Có số liệu', chuaGhi: 'Chưa có ghi nhận', ngoaiKH: 'Ngoài kế hoạch', hoan: 'Hoãn', kl: 'Khối lượng' }[x.tt] || x.tt,
        x.so && x.so.coTruoc ? x.so.truoc : '', x.so ? x.so.nay : '', x.so && x.so.coTruoc ? x.so.nay - x.so.truoc : '', x.so ? x.so.luyKe : '', x.so && x.so.tong ? x.so.tong : '', x.so && x.so.tong ? x.so.tong - x.so.luyKe : '', x.so ? x.so.dv : '', x.kq || '', x.con || '']))) },
    { ten: 'Phát sinh', hang: [['Mã', 'Đội', 'Loại', 'Nội dung', 'Nơi', 'Tình trạng', 'Chờ làm']].concat(s.doi.flatMap((k) => k.phatSinh.map((x) => [x.ma, k.doi, x.loai, x.nd, x.noi || '', x.tt, x.choLam ? 'Có' : '']))) },
    { ten: 'Nhắc nhở', hang: [['Mã', 'Đội', 'Loại', 'Nội dung', 'Phản hồi']].concat(s.doi.flatMap((k) => k.luuY.map((x) => { const p = k.bc && k.bc.ct && k.bc.ct.phanHoi ? k.bc.ct.phanHoi[x.ma] : null; const t = p || x.traLoi; return [x.ma, k.doi, x.loai, x.nd, x.loai === 'giaiTrinh' ? (t && t.nd) || 'Chưa phản hồi' : '']; }))) },
    { ten: 'Kế hoạch', hang: [['Đội', 'Việc', 'Nơi', 'Nguồn']].concat(s.doi.flatMap((k) => k.khMoi.map((x) => [k.doi, x.viec, x.noi, x.nguon]))) },
    { ten: 'Thông tin', hang: [['Mã phiên', s.ma], ['Tuần đối chiếu', tenTuan(s.ph.doiChieu)], ['Tuần báo cáo', tenTuan(s.ph.baoCao)], ['Tuần kế hoạch', tenTuan(s.ph.keHoach)], ['Bản chốt lúc', s.luc], ['Trạng thái', s.trangThai], ['Nguồn thiếu', (s.thieu || []).join(', ')]] }]);
  G.bienBanHopTuan = bienBan; G.banChotHopTuan = banChot;
  const phienTuMa = (ma) => { const m = /^HT(\d\d)(\d\d)(\d\d)$/.exec(ma || ''); return m ? G.phienHop(`20${m[1]}-${m[2]}-${m[3]}`) : G.phienHop(); };

  /* ---------- 9. ĐIỀU HƯỚNG: #/hop là màn họp tuần mới; họp đột xuất giữ nguyên ---------- */
  const truoc = G.man.hop && G.man.hop.fn;
  if (truoc) G.man.hop = Object.assign(G.man.hop, { fn: async (ma, ma2) => {
    if (ma === 'cu') return truoc('');
    if (ma === 'dotxuat' || ma === 'dxmoi' || /^dx-/.test(ma || '')) return truoc(ma, ma2);
    if (ma === 'doi') { const t = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent); return manDoi(t[2] || '', t[3]); }
    if (ma === 'phap') return manPhap(ma2);
    if (ma === 'xem') return ma2 ? manXemTuan(ma2) : manXem();
    if (ma === 'baocao' || ma === 'kehoach') { const d = (laTBP() && DOI2.includes(ma2)) ? ma2 : doiToi(); if (d) return manDoi(d); }
    if (laTBP()) return manTBP(ma);
    if (laPhap()) return manPhap(ma);
    if (doiToi()) return manDoi(doiToi(), ma);
    return truoc(ma, ma2);
  } });
})();
