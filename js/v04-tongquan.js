/* GreenLog 0.4 – Tổng quan (Trưởng bộ phận): 8 ô chỉ số, Phát triển bền vững, ma trận định kỳ, nhân sự, chờ duyệt, đang diễn ra; bấm thẻ nào cũng ra chi tiết */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, q, chay, bao } = G;
  const hn = () => API.ngay();
  const so = (n, k) => G.so(n, k == null ? 1 : k);
  const sum = (ds, f) => ds.reduce((a, r) => a + (+f(r) || 0), 0);
  const trongKhoang = (d, tu, den) => d >= tu && d <= den;

  /* ---------- số liệu bền vững ---------- */
  const LOAI_PB = 'Loại (Phun thuốc/Phun phân bón lá/Bón gốc)';
  const doiDV = (r) => { const dv = String(r['ĐVT'] || '').toLowerCase(); const n = +r['Tổng lượng'] || 0; if (dv === 'ml') return ['l', n / 1000]; if (dv === 'g') return ['kg', n / 1000]; if (dv === 'l' || dv === 'lít') return ['l', n]; if (dv === 'kg') return ['kg', n]; if (dv === 'bao') return ['kg', n * 25]; return [dv || 'kg', n]; };
  const huuCo = (ten) => /compost|hữu cơ|trùn|vi sinh/i.test(ten || '');
  G.BV = [
    { k: 'compost', ten: 'Hữu cơ tuần hoàn', mo: 'kg rau củ từ bếp và bar làm compost', ic: 'compost', dv: 'kg', bang: 'RacHuuCo', ngay: 'Ngày', gt: (r) => +r['kg rác thu gom'] || 0, cot: ['Ngày', 'kg rác thu gom', 'Ghi chú', 'Người ghi'] },
    { k: 'muncua', ten: 'Chất cải tạo đất hữu cơ', ic: 'chat_cai_tao', dv: 'bao', ghep: true },
    { k: 'vigarden', ten: 'Thu hoạch Vị Garden', ic: 'thu_hoach', dv: 'kg', bang: 'ThuHoach', ngay: 'Ngày', gt: (r) => +r.kg || 0, cot: ['Ngày', 'Vườn', 'Tên cây', 'kg', 'Bộ phận nhận', 'Ghi chú', 'Người ghi'] },
    { k: 'racbien', ten: 'Rác bãi biển', ic: 'bai_bien', dv: 'kg', bang: 'VeSinhBien', ngay: 'Ngày', gt: (r) => +r['kg rác'] || 0, cot: ['Ngày', 'Buổi', 'kg rác', 'Người ghi'] },
    { k: 'nuoc', ten: 'Nước tưới', ic: 'tuoi', dv: 'm³', ghep: true },
    { k: 'vuonuom', ten: 'Vườn ươm cây bụi', ic: 'vuon_uom', dv: 'cây', ghep: true },
    { k: 'trongcay', ten: 'Trồng cải tạo, trồng dặm', ic: 'trong_cay', dv: 'cây', ghep: true },
    { k: 'vanchuyen', ten: 'Vận chuyển', ic: 'van_chuyen', dv: 'chuyến', bang: 'VanChuyen', ngay: 'Ngày', gt: (r) => +r['Số chuyến'] || 0, cot: ['Ngày', 'Đội', 'Loại hàng', 'Nhóm', 'Số chuyến', 'Người ghi'] },
    { k: 'bvtv', ten: 'Thuốc BVTV', ic: 'thuoc', dv: 'lít | kg', ghep: true },
    { k: 'phanvoco', ten: 'Phân bón vô cơ', ic: 'phan_vo_co', dv: 'lít | kg', ghep: true },
  ];
  /* đọc mọi bảng cần cho [tu, den] (đồng hồ nước lấy thêm 1 ngày trước để tính chênh lệch) */
  G.taiBV = async (tu, den) => {
    const loc = { 'Ngày': { tu, den } };
    const d = await G.docNhieu([{ bang: 'RacHuuCo', loc }, { bang: 'PhanCompost', loc }, { bang: 'ThuHoach', loc }, { bang: 'VeSinhBien', loc }, { bang: 'VanChuyen', loc }, { bang: 'VuonUom', loc }, { bang: 'VuonUomNoiThat', loc },
      { bang: 'DongHoNuoc', loc: { 'Ngày': { tu: G.congNgay(tu, -3), den } } }, { bang: 'SoTrongCay', loc: { 'Thời gian': { tu, den: den + ' 99' } } }, { bang: 'DuAnTienDo', loc },
      { bang: 'NhatKyPhunBon', loc: { 'Ngày giờ': { tu, den: den + ' 99' } } }, { bang: 'NhatKyPhunBonChiTiet', gioiHan: 5000 }, { bang: 'PhunLai', loc: { 'Ngày': { tu, den } } }]);
    Object.keys(d).forEach((k) => { d[k] = d[k] || []; });
    return d;
  };
  /* trả về { k: { so, phu, chuoi: {ngay: giá trị}, dong: [hàng chi tiết] } } */
  G.tinhBV = (d, tu, den) => {
    const out = {}; const chuoi = (ds, fn, gt) => { const o = {}; ds.forEach((r) => { const n = String(fn(r)).slice(0, 10); o[n] = (o[n] || 0) + gt(r); }); return o; };
    G.BV.filter((b) => !b.ghep).forEach((b) => { const ds = (d[b.bang] || []).filter((r) => trongKhoang(r[b.ngay], tu, den)); out[b.k] = { so: sum(ds, b.gt), chuoi: chuoi(ds, (r) => r[b.ngay], b.gt), dong: ds, cot: b.cot }; });
    const vc = (d.VanChuyen || []).filter((r) => trongKhoang(r['Ngày'], tu, den)); out.vanchuyen.phu = `trong đó rác cắt tỉa ${so(sum(vc.filter((r) => r['Nhóm'] === 'Rác cắt tỉa'), (r) => r['Số chuyến']), 0)} chuyến`;
    // mùn cưa: vườn ươm + dự án + sổ trồng cây
    const mc = [];
    (d.VuonUom || []).concat(d.VuonUomNoiThat || []).forEach((r) => { if (+r['Chất cải tạo đất hữu cơ (bao)']) mc.push({ 'Ngày': r['Ngày'], 'Nguồn': r['Vườn ươm'], 'Chi tiết': r['Tên cây'] || r['Việc'], 'Bao': +r['Chất cải tạo đất hữu cơ (bao)'] }); });
    (d.SoTrongCay || []).forEach((r) => { if (+r['Chất cải tạo đất hữu cơ (bao)']) mc.push({ 'Ngày': String(r['Thời gian']).slice(0, 10), 'Nguồn': 'Sổ trồng cây' + (r['Mã DA'] ? ' · ' + r['Mã DA'] : ''), 'Chi tiết': r['Tên cây'] + ' · ' + (r['Khu vực'] || ''), 'Bao': +r['Chất cải tạo đất hữu cơ (bao)'] }); });
    (d.DuAnTienDo || []).forEach((r) => { if (+r['Mùn cưa (bao)']) mc.push({ 'Ngày': r['Ngày'], 'Nguồn': 'Dự án ' + r['Mã DA'], 'Chi tiết': r['Khối lượng hôm nay'] || '', 'Bao': +r['Mùn cưa (bao)'] }); });
    const mcK = mc.filter((r) => trongKhoang(r['Ngày'], tu, den)); const bao_ = sum(mcK, (r) => r['Bao']);
    out.muncua = { so: bao_, phu: `= ${so(bao_ * 25, 0)} kg · 1 bao 25 kg`, chuoi: chuoi(mcK, (r) => r['Ngày'], (r) => r['Bao']), dong: mcK.map((r) => Object.assign({ 'kg': r['Bao'] * 25 }, r)), cot: ['Ngày', 'Nguồn', 'Chi tiết', 'Bao', 'kg'] };
    // nước: DH01 sau xử lý, DH02 tổng tưới (gồm sau xử lý)
    const dung = (ma) => { const t = G.dungNuoc((d.DongHoNuoc || []).filter((x) => x['Mã đồng hồ'] === ma)); const o = {}; Object.keys(t).forEach((n) => { if (trongKhoang(n, tu, den)) o[n] = t[n]; }); return o; }; // mục 94: bỏ ngày hỏng, thay mới tính lại
    const t1 = dung('DH01'), t2 = dung('DH02'); const ta = Object.values(t1).reduce((a, b) => a + b, 0), tt = Object.values(t2).reduce((a, b) => a + b, 0);
    out.nuoc = { so: ta, tong: tt, tyLe: tt ? Math.round(ta / tt * 100) : 0, phu: `Tái sử dụng ${so(ta, 0)} m³ chiếm tỷ lệ ${tt ? Math.round(ta / tt * 100) : 0}% · Tổng tưới ${so(tt, 0)} m³`, chuoi: t2,
      bieuDo: [{ ten: '💧 Tổng nước tưới (đồng hồ DH02)', chuoi: t2, dv: 'm³', mau: '#2E86C1' }, { ten: '♻️ Nước tái sử dụng (sau xử lý, đồng hồ DH01)', chuoi: t1, dv: 'm³', mau: '#27AE60' }],
      dong: [...new Set(Object.keys(t2).concat(Object.keys(t1)))].sort().map((n) => ({ 'Ngày': n, 'Nước sau xử lý (m³)': t1[n] || 0, 'Tổng nước tưới (m³)': t2[n] || 0, 'Tái sử dụng (%)': t2[n] ? Math.round((t1[n] || 0) / t2[n] * 100) : 0 })), cot: ['Ngày', 'Nước sau xử lý (m³)', 'Tổng nước tưới (m³)', 'Tái sử dụng (%)'] };
    // vườn ươm sân vườn: đã ươm / đã xuất
    const vu = (d.VuonUom || []).filter((r) => r['Vườn ươm'] === 'Vườn ươm cây bụi' && trongKhoang(r['Ngày'], tu, den));
    const uom = vu.filter((r) => r['Loại ghi'] === 'Ươm vào' || /Ươm mới/.test(r['Việc'])); const xuat = vu.filter((r) => r['Loại ghi'] === 'Xuất vườn' || /Xuất cây/.test(r['Việc']));
    out.vuonuom = { so: sum(uom, (r) => r['Số lượng']), xuat: sum(xuat, (r) => r['Số lượng']), phu: `Đã ươm ${so(sum(uom, (r) => r['Số lượng']), 0)} · Đã xuất ${so(sum(xuat, (r) => r['Số lượng']), 0)}`, chuoi: chuoi(uom, (r) => r['Ngày'], (r) => +r['Số lượng'] || 0), dong: uom.concat(xuat), cot: ['Ngày', 'Loại ghi', 'Tên cây', 'Số lượng', 'ĐVT', 'Xuất đi', 'Người ghi'] };
    // 15/12: trồng cải tạo, trồng dặm, trồng mới (sổ trồng cây) · cây/bụi/chậu cộng chung, m² cỏ tách riêng
    const laM2 = (r) => /^(m²|m2|m)$/i.test(String(r['ĐVT'] || '').trim()); const laKhac = (r) => /^khác$/i.test(String(r['ĐVT'] || '').trim()) || r['Hình thức'] === 'Khác';
    const tc = (d.SoTrongCay || []).filter((r) => trongKhoang(String(r['Thời gian']).slice(0, 10), tu, den) && !laKhac(r));
    const tcCay = tc.filter((r) => !laM2(r)); const slg = (r) => +String(r['Số lượng'] || '').replace(',', '.') || 0;
    const theoHT = (re) => sum(tcCay.filter((r) => re.test(r['Hình thức'] || '')), slg); const m2 = sum(tc.filter(laM2), slg);
    out.trongcay = { so: sum(tcCay, slg), m2, phu: `Cải tạo ${so(theoHT(/cải tạo/i), 0)} · dặm ${so(theoHT(/dặm/i), 0)} · mới ${so(theoHT(/mới/i), 0)}${m2 ? ` · cỏ ${so(m2, 1)} m²` : ''} · ${tc.length} lần${G.nhomNguonCay ? ' · ' + G.nhomNguonCay(tcCay, slg).chu : ''}`,
      chuoi: chuoi(tcCay, (r) => r['Thời gian'], slg),
      dong: tc.map((r) => { const v = r['Mã vị trí'] && G.vt ? G.vt(r['Mã vị trí']) : null; return { 'Ngày': String(r['Thời gian']).slice(0, 10), 'Hình thức': r['Hình thức'] || '', 'Nguồn cây': r['Nguồn cây'] || '', 'Khu vực': r['Khu vực'] || (v ? v.kv : ''), 'Vị trí': v ? v.ten : (r['Vị trí khác'] || ''), 'Tên cây': r['Tên cây'] || '', 'Số lượng': slg(r), 'ĐVT': r['ĐVT'] || '', 'Phân hữu cơ (bao)': +r['Chất cải tạo đất hữu cơ (bao)'] || 0, 'Cây trước khi cải tạo': r['Cây trước khi cải tạo'] || '' }; }),
      cot: ['Ngày', 'Hình thức', 'Nguồn cây', 'Khu vực', 'Vị trí', 'Tên cây', 'Số lượng', 'ĐVT', 'Phân hữu cơ (bao)', 'Cây trước khi cải tạo'] };
    // thuốc BVTV, phân vô cơ: tách lít / kg
    const nk = {}; (d.NhatKyPhunBon || []).forEach((r) => { if (trongKhoang(String(r['Ngày giờ']).slice(0, 10), tu, den)) nk[r['Mã NK']] = r; });
    const ct = (d.NhatKyPhunBonChiTiet || []).filter((r) => nk[r['Mã NK']]);
    const spNhom = (ten) => { const t = (S.dm.thuoc || []).find((x) => x.ten === ten || x.tenNgan === ten || String(ten || '').startsWith(x.tenNgan || x.ten)); return t ? G.nhomThuoc(t) : null; };
    const laBVTV = (r) => { const g = spNhom(r['Sản phẩm']); return g ? g === 'Thuốc bảo vệ thực vật' : nk[r['Mã NK']][LOAI_PB] === 'Phun thuốc'; };
    const nhom = (laThuoc) => { const ds = ct.filter((r) => (laThuoc ? laBVTV(r) : (!laBVTV(r) && !huuCo(r['Sản phẩm']) && spNhom(r['Sản phẩm']) !== 'Phụ gia, khác')));
      const l = sum(ds, (r) => (doiDV(r)[0] === 'l' ? doiDV(r)[1] : 0)); const k = sum(ds, (r) => (doiDV(r)[0] === 'kg' ? doiDV(r)[1] : 0));
      return { so: l, kg: k, phu: `${so(l, 2)} lít · ${so(k, 2)} kg (không cộng chung)`, chuoi: chuoi(ds, (r) => nk[r['Mã NK']]['Ngày giờ'], (r) => doiDV(r)[1]),
        dong: ds.map((r) => ({ 'Ngày': String(nk[r['Mã NK']]['Ngày giờ']).slice(0, 10), 'Mã NK': r['Mã NK'], 'Loại': nk[r['Mã NK']][LOAI_PB], 'Sản phẩm': r['Sản phẩm'], 'Lượng': so(doiDV(r)[1], 3), 'Đơn vị': doiDV(r)[0] === 'l' ? 'lít' : 'kg', 'Vị trí': nk[r['Mã NK']]['Cụm'] || '', 'Người': nk[r['Mã NK']]['Người phun'] || '' })),
        cot: ['Ngày', 'Mã NK', 'Loại', 'Sản phẩm', 'Lượng', 'Đơn vị', 'Vị trí', 'Người'] }; };
    out.bvtv = nhom(true); out.phanvoco = nhom(false);
    const hao = (d.PhunLai || []).reduce((a, r) => { try { JSON.parse(r['Lượng hao'] || '[]').forEach(([, n, dv]) => { const x = doiDV({ 'Tổng lượng': n, 'ĐVT': dv }); a[x[0]] = (a[x[0]] || 0) + x[1]; }); } catch (e) { /* bỏ qua */ } return a; }, {});
    if (hao.l || hao.kg) out.bvtv.phu += ` · hao do mưa ${so(hao.l || 0, 2)} lít, ${so(hao.kg || 0, 2)} kg`;
    return out;
  };
  const sparkline = (chuoi, tu, den, mau) => {
    const ngay = []; for (let d = tu; d <= den && ngay.length < 400; d = G.congNgay(d, 1)) ngay.push(d);
    const v = ngay.map((n) => chuoi[n] || 0); const mx = Math.max(1, ...v); if (ngay.length < 2) return '';
    const pts = v.map((x, i) => `${(i / (v.length - 1) * 100).toFixed(1)},${(28 - x / mx * 26).toFixed(1)}`).join(' ');
    return `<svg viewBox="0 0 100 30" preserveAspectRatio="none" style="width:100%;height:26px;margin-top:6px"><polyline points="${pts}" fill="none" stroke="${mau || '#C9E265'}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`;
  };
  const giaTri = (b, x) => {
    if (b.k === 'bvtv' || b.k === 'phanvoco') return `${so(x.so, 2)}<small> lít</small> · ${so(x.kg, 2)}<small> kg</small>`;
    if (b.k === 'nuoc') return `${so(x.so, 0)}<small> m³ · ${x.tyLe}%</small>`;
    if (b.k === 'trongcay') return `${so(x.so, 0)}<small> cây · bụi · chậu</small>`;
    if (b.k === 'vuonuom') return `${so(x.so, 0)}<small> ươm · </small>${so(x.xuat, 0)}<small> xuất</small>`;
    return `${so(x.so, b.dv === 'kg' ? 1 : 0)}<small> ${esc(b.dv)}</small>`;
  };
  G.theBV = (bv, tu, den, nhan) => `<div class="bv-luoi">${G.BV.map((b) => { const x = bv[b.k]; return `<a class="bv-o" href="#/bv/${b.k}">
      <div class="t">${G.ic(b.ic, 26)}<span>${esc(b.ten)}</span></div><div class="so">${giaTri(b, x)}</div>
      <div class="phu">${esc(x.phu || b.mo || nhan || '')}</div>${sparkline(x.chuoi, tu, den)}</a>`; }).join('')}</div>`;

  /* 15/12: nguồn cây — tự tạo (tự ươm, cắt cắm, tách bụi, gieo hạt) · bứng chuyển (tận dụng cây sẵn có) · mua mới (tốn tiền) */
  G.NHOM_NGUON = [['Tự tạo', /tự ươm|cắt cắm|tách bụi|gieo hạt/i], ['Bứng chuyển', /bứng/i], ['Mua mới', /mua/i]];
  G.nhomNguonCay = (ds, slg) => { slg = slg || ((r) => +String(r['Số lượng'] || '').replace(',', '.') || 0); const o = { 'Tự tạo': 0, 'Bứng chuyển': 0, 'Mua mới': 0, 'Chưa ghi': 0 };
    ds.forEach((r) => { const g = G.NHOM_NGUON.find(([, re]) => re.test(r['Nguồn cây'] || '')); o[g ? g[0] : 'Chưa ghi'] += slg(r); });
    const tong = Object.values(o).reduce((a, b) => a + b, 0); const pt = (v) => (tong ? Math.round(v / tong * 100) : 0);
    return { o, tong, chu: `tự tạo ${so(o['Tự tạo'], 0)} (${pt(o['Tự tạo'])}%) · bứng chuyển ${so(o['Bứng chuyển'], 0)} · mua mới ${so(o['Mua mới'], 0)}${o['Chưa ghi'] ? ' · chưa ghi nguồn ' + so(o['Chưa ghi'], 0) : ''}` }; };
  /* ---------- TỔNG QUAN ---------- */
  const st = { khoang: 'ngay', tu: '', den: '' }; // 02/12: mặc định Hôm nay, cần thì chuyển tháng / năm
  async function manTongQuan() {
    if (!G.laAnhVu()) return G.manHomNayMoi ? G.manHomNayMoi() : G.manHomNayGoc();
    if (!G.MT_IC) { G.MT_IC = {}; (G.MT_DK || []).forEach(([, r]) => r.forEach((x) => { if (x) G.MT_IC[x[0]] = x[1]; })); }
    const k = S.dm.ky; const ngayHN = hn(); if (G.kiemKy) G.kiemKy().catch(() => {});
    const m = G.khung('Tổng quan', `${G.thu()}, ${G.ngayVN(ngayHN)} · ${G.laAnhVu() ? 'Trưởng bộ phận Cảnh Quan' : 'Chào anh ' + S.u.ten.split(' ').pop()}`);
    const [tu, den] = st.khoang === 'tuy' ? [st.tu || G.dauThang(), st.den || ngayHN] : G.khoang(st.khoang);
    const [d, bvD] = await Promise.all([G.docNhieu([
      { bang: 'DiemDanh', loc: { 'Ngày': ngayHN } }, { bang: 'DuyetCong', loc: { 'Ngày': ngayHN } }, { bang: 'TickDinhKy', loc: { 'Kỳ': k.ten } }, { bang: 'TickDinhKy', ten: 'tk14', loc: { 'Ngày': { tu: G.congNgay(ngayHN, -15) } } }, { bang: 'Phieu', gioiHan: 500 }, { bang: 'Tuoi', loc: { 'Ngày': ngayHN } },
      { bang: 'ViecPhatSinh', loc: { 'Ngày': ngayHN } }, { bang: 'DichHai', gioiHan: 300 }, { bang: 'BatThuong', gioiHan: 300 }, { bang: 'CongNhanDangKy', loc: { 'Trạng thái duyệt': 'Chờ duyệt' } },
      { bang: 'DeXuatThuoc', loc: { 'Trạng thái (Chờ duyệt/Đã duyệt/Từ chối)': 'Chờ duyệt' } }, { bang: 'SuKien', gioiHan: 100 }, { bang: 'DuAn', gioiHan: 100 }, { bang: 'NhacNho', gioiHan: 300 }, { bang: 'KhoKhan', gioiHan: 300 },
      { bang: 'DuaVaoHop', loc: { 'Trạng thái': 'Chờ họp' } }, { bang: 'DaoTao', gioiHan: 200 }, { bang: 'NgayLamViec', loc: { 'Ngày': ngayHN } }, { bang: 'KyDinhKy', gioiHan: 50 }, { bang: 'HoanViec', gioiHan: 300 }]),
    G.taiBV(tu, den)]);
    Object.keys(d).forEach((x) => { d[x] = d[x] || []; });
    const bv = G.tinhBV(bvD, tu, den);
    // 1 quân số
    const sang = d.DiemDanh.filter((x) => x['Buổi'] === 'Sáng'); const coMat = new Set(sang.filter((x) => /Có mặt/.test(x['Trạng thái (Có mặt/Vắng/Về sớm)'])).map((x) => x['Mã CN']));
    const pMat = (S.dm.congnhan || []).find((x) => /Quản lý/.test(x.cd || '')); if (pMat && d.DiemDanh.some((x) => x['Mã CN'] === pMat.ma)) coMat.add(pMat.ma);
    const db = G.thieuDinhBien(sang.length ? coMat : null, S.dm.khu);
    // 2 định kỳ
    const dvDK = S.dm.dauviec.filter((v) => /^DV0[1-8]$/.test(v.ma) || v.ma === 'DV37' || v.ma === 'DV38');
    const td = {}; d.TickDinhKy.forEach((r) => { if ((r['Trạng thái'] || 'Xong') === 'Xong' && String(r['Lần'] || '1') === '1') td[r['Mã việc']] = (td[r['Mã việc']] || 0) + 1; });
    const tongVT = (ma) => G.dsVT(ma).length || 1;
    /* 08/12: tăng mỗi ngày, mỗi tuần theo ngày làm xong (kể cả tuần trước thuộc kỳ trước) */
    const thu2 = (n) => G.congNgay(n, -((new Date(n + 'T00:00:00').getDay() + 6) % 7));
    const t2 = thu2(ngayHN); const t2Truoc = G.congNgay(t2, -7); const soNgayTuan = Math.round((new Date(ngayHN) - new Date(t2)) / 864e5);
    const homQua = G.congNgay(ngayHN, -1); const cungNgayTuanTruoc = G.congNgay(t2Truoc, soNgayTuan);
    const tang = {}; const tkDa = new Set(); (d.tk14 || []).forEach((r) => { if ((r['Trạng thái'] || 'Xong') !== 'Xong' || String(r['Lần'] || '1') !== '1') return;
      const kh = [r['Mã việc'], r['Mã vị trí'], r['Kỳ'], r['Ngày']].join('|'); if (tkDa.has(kh)) return; tkDa.add(kh);
      const n = String(r['Ngày xong'] || r['Ngày'] || '').slice(0, 10); const t = tang[r['Mã việc']] || (tang[r['Mã việc']] = { hn: 0, hq: 0, tuan: 0, tuanTruoc: 0 });
      if (n === ngayHN) t.hn++; if (n === homQua) t.hq++; if (n >= t2 && n <= ngayHN) t.tuan++; if (n >= t2Truoc && n <= cungNgayTuanTruoc) t.tuanTruoc++; });
    const muiTen = (a, b) => (a > b ? `<b style="color:var(--xanh,#2e7d32)">▲${a - b}</b>` : a < b ? `<b style="color:var(--do,#c62828)">▼${b - a}</b>` : '<span class="mo">=</span>');
    const dongTang = (ma) => { const t = tang[ma] || { hn: 0, hq: 0, tuan: 0, tuanTruoc: 0 };
      return `<div class="mo" style="font-size:12.5px;margin-top:3px">Hôm nay <b style="color:var(--chu,#1b2b22)">+${t.hn}</b> · hôm qua +${t.hq} · tuần này <b style="color:var(--chu,#1b2b22)">+${t.tuan}</b> ${muiTen(t.tuan, t.tuanTruoc)} so với cùng kỳ tuần trước (+${t.tuanTruoc})</div>`; };
    const tongTang = Object.values(tang).reduce((a, t) => ({ hn: a.hn + t.hn, hq: a.hq + t.hq, tuan: a.tuan + t.tuan, tuanTruoc: a.tuanTruoc + t.tuanTruoc }), { hn: 0, hq: 0, tuan: 0, tuanTruoc: 0 });
    const pTB = dvDK.reduce((a, v) => a + Math.min(1, (td[v.ma] || 0) / tongVT(v.ma)), 0) / dvDK.length;
    const tuK = new Date(k.tu), denK = new Date(k.den); const ngayThu = Math.round((new Date(ngayHN) - tuK) / 864e5) + 1; const tongN = Math.round((denK - tuK) / 864e5) + 1; const moc = ngayThu / tongN;
    // 3 phiếu
    const pMo = d.Phieu.filter((x) => x['Trạng thái'] !== 'Đã duyệt'); const pQH = pMo.filter((x) => x['Hạn'] && x['Hạn'] < API.bayGio() && x['Trạng thái'] !== 'Báo xong');
    // 4 chờ duyệt
    const cho = [];
    /* 18/12: điểm danh, tăng ca chờ duyệt tính cả 7 ngày trước (trước đây chỉ hôm nay, buổi sáng → điểm danh chiều, ngày cũ chưa duyệt không hiện) */
    const tu7 = G.congNgay(ngayHN, -7); const nn = (n) => (n === ngayHN ? '' : ' ' + G.ngayVN(n).slice(0, 5));
    const [dc7, tc7] = await Promise.all([G.doc('DuyetCong', { 'Ngày': { tu: tu7, den: ngayHN } }).catch(() => d.DuyetCong), G.doc('TangCa', { 'Ngày': { tu: tu7, den: ngayHN } }).catch(() => [])]);
    dc7.filter((y) => y['Khóa'] !== 'Có' && y['Đội']).forEach((y) => cho.push(['Điểm danh ' + String(y['Buổi'] || '').toLowerCase() + nn(y['Ngày']) + ' · ' + y['Đội'], 'diemdanh/' + y['Ngày'] + '/' + (y['Buổi'] || '')]));
    d.Phieu.filter((x) => x['Trạng thái'] === 'Báo xong').forEach((x) => cho.push(['Phiếu ' + x['Mã phiếu'] + ' · ' + (x['Loại lỗi'] || x['Mô tả'] || ''), 'phieu']));
    d.DichHai.filter((x) => /Báo xong/.test(x['Trạng thái (Phát hiện/Đang xử lý/Báo xong/Đã duyệt)'])).forEach((x) => cho.push(['Dịch hại ' + x['Mã DH'], 'dichhai']));
    d.CongNhanDangKy.forEach((x) => cho.push(['Đăng ký công nhân · ' + x['Họ và tên'], 'congnhan']));
    d.DeXuatThuoc.forEach((x) => cho.push(['Đề xuất thuốc · ' + x['Tên thuốc/phân'], 'thuoc']));
    d.DaoTao.filter((x) => /Chờ duyệt/.test(x['Trạng thái'] || '')).forEach((x) => cho.push(['Đào tạo · ' + x['Nội dung'] + ' (' + x['Trạng thái'] + ')', 'daotao/' + encodeURIComponent(x['Mã ĐT'])]));
    d.KyDinhKy.filter((x) => x['Trạng thái'] === 'Chờ Trưởng bộ phận duyệt kết thúc' && !d.KyDinhKy.some((y) => y['Kỳ'] === x['Kỳ'] && y['Trạng thái'] === 'Đã khóa')).forEach((x) => cho.push(['Kết thúc kỳ ' + x['Kỳ'], 'kydinhky']));
    d.NgayLamViec.filter((x) => x['Loại'] === 'Chốt ngày' && x['Trạng thái'] === 'Chờ anh chốt').forEach((x) => cho.push(['Chốt ngày · ' + x['Đội'], 'homnay']));
    /* 30/11: thêm tăng ca, thuốc bổ sung, email sự kiện chờ duyệt */
    try { const [tc, kt, skc] = await Promise.all([Promise.resolve(tc7), Promise.resolve((S.dm.thuoc || []).filter((t) => t.kho === 'Chờ duyệt bổ sung')), G.doc('SuKienCho').catch(() => [])]);
      const tcCho = {}; tc.filter((x) => x['Trạng thái duyệt'] !== 'Đã duyệt' && x['Trạng thái duyệt'] !== 'Từ chối').forEach((x) => { tcCho[(x['Buổi'] ? x['Buổi'].toLowerCase() + ' ' : '') + G.ngayVN(x['Ngày']).slice(0, 5) + ' · ' + x['Đội']] = 'diemdanh/' + x['Ngày'] + '/' + (x['Buổi'] || ''); });
      Object.keys(tcCho).forEach((k) => cho.push(['Tăng ca ' + k, tcCho[k]]));
      kt.forEach((t) => cho.push(['Bổ sung thuốc · ' + (t.tenNgan || t.ten), 'thuoc'])); skc.filter((x) => x['Trạng thái'] === 'Chờ duyệt').forEach((x) => cho.push(['Email sự kiện · ' + x['Tiêu đề'], 'sukien'])); } catch (e) { /* bỏ qua */ }
    // 5 tưới
    const nVT = S.dm.vitri.filter((v) => v.ap === 'Có').length; const mua = d.Tuoi.filter((x) => /mưa/i.test(x['Trạng thái'])).length;
    // 6 phát sinh
    const ps = d.ViecPhatSinh; const ngGio = sum(ps, (x) => (+x['Số người'] || 1) * (+x['Số giờ'] || 0));
    // 7 dịch hại
    const dhMo = d.DichHai.filter((x) => !/Đã duyệt|Đã đóng/.test(x['Trạng thái (Phát hiện/Đang xử lý/Báo xong/Đã duyệt)'])); const dhNang = dhMo.filter((x) => /Nặng|Rất nặng/.test(x['Mức độ']));
    // 8 cây nội thất bất thường
    const btMo = d.BatThuong.filter((x) => G.btTT(x) !== 'xong' && (x['Mã điểm'] || /^NT/.test(x['Mã vị trí'] || '')));
    const kpi = (ic, ten, gt, chip, cls, link) => `<a class="kpi" href="#/${link}"><span class="ic">${G.ic(ic, 34)}</span><span style="min-width:0"><small>${esc(ten)}</small><b>${gt}</b>${chip ? `<span class="chip ${cls || ''}">${esc(chip)}</span>` : ''}</span></a>`;
    let html = `<div class="kpi8">
      ${kpi('diem_danh', 'Quân số hôm nay', sang.length ? `${coMat.size}/${G.TONG_DINH_BIEN}` : '—', sang.length ? (db.trong.length ? db.trong.length + ' khu trống' : 'đủ khu') : 'chưa điểm danh', db.trong.length || !sang.length ? 'do' : 'xanh', 'homnay')}
      ${kpi('viec', 'Định kỳ kỳ ' + k.ten.split('.')[0], Math.round(pTB * 100) + '%', (pTB >= moc - 0.1 ? 'đúng tiến độ' : 'chậm') + ` (ngày ${ngayThu}/${tongN})`, pTB >= moc - 0.1 ? 'xanh' : 'cam', 'viec')}
      ${kpi('phieu', 'Phiếu đang mở', pMo.length, `${pMo.filter((x) => x['Mức độ'] === 'Khẩn cấp').length} khẩn · ${pQH.length} quá hạn`, pQH.length ? 'do' : '', 'phieu')}
      ${kpi('cho_duyet', 'Chờ duyệt', cho.length, cho.length ? cho.slice(0, 2).map((c) => c[0].split(' · ')[0]).join(' · ') : 'không có', cho.length ? 'vang' : 'xanh', 'cho-duyet')}
      ${kpi('tuoi', 'Tưới hôm nay', `${d.Tuoi.length}/${nVT}`, mua ? mua + ' chỗ mưa bỏ qua' : 'chưa có chỗ mưa', 'xanh', 'tuoi')}
      ${kpi('phat_sinh', 'Việc phát sinh', ps.length, so(ngGio) + ' người-giờ', 'chanh', 'phatsinh')}
      ${kpi('dich_hai', 'Dịch hại đang xử lý', dhMo.length, dhNang.length ? dhNang.length + ' mức nặng' : 'không có mức nặng', dhNang.length ? 'do' : 'xanh', 'dichhai')}
      ${kpi('bat_thuong', 'Cây nội thất bất thường', btMo.length, btMo.length ? 'đang mở · bấm để xử lý' : 'không có', btMo.length ? 'cam' : 'xanh', 'batthuong')}</div>`;
    // khối bền vững
    html += `<div class="bv"><div class="hang" style="flex-wrap:wrap;gap:8px"><div class="gian"><h2>🌿 Phát triển bền vững</h2><div class="mo" style="font-size:13px">Tự cộng từ ghi chép hằng ngày · dùng cho báo cáo GM tháng và lũy kế</div></div>
      <div class="chon" style="margin:0">${['ngay', 'thang', 'nam', 'tuy'].map((x) => `<button data-kh="${x}" class="${st.khoang === x ? 'dang' : ''}">${x === 'tuy' ? 'Tùy chọn' : G.TEN_KHOANG[x]}</button>`).join('')}</div></div>
      ${st.khoang === 'tuy' ? `<div class="hang bv-tuy" style="gap:10px;flex-wrap:wrap;margin:10px 0 4px;justify-content:flex-end"><label class="hang" style="gap:6px">Từ <input type="date" id="bvTu" value="${tu}" max="${ngayHN}"></label><label class="hang" style="gap:6px">Đến <input type="date" id="bvDen" value="${den}" max="${ngayHN}"></label><span class="mo" style="font-size:13px">${G.ngayVN(tu)} → ${G.ngayVN(den)}</span></div>` : ''}${G.theBV(bv, tu, den)}</div>`;
    // ma trận định kỳ + nhân sự + chờ duyệt + đang diễn ra
    const dkHtml = dvDK.map((v) => { const n = td[v.ma] || 0; const t = tongVT(v.ma); const p = Math.min(1, n / t); const tre = moc - p;
      return `<a href="#/dinhky/${v.ma}" style="display:block;color:inherit;text-decoration:none;margin-bottom:10px"><div class="hang" style="font-size:14px;margin-bottom:4px">${G.ic(G.MT_IC ? G.MT_IC[v.ma] || 'viec' : 'viec', 26)}<span class="gian">${esc(v.ten)}</span><b>${n}/${t} · ${Math.round(p * 100)}%</b></div><div class="thanh ${tre > 0.25 ? 'do' : tre > 0.1 ? 'cam' : ''}"><i style="width:${Math.round(p * 100)}%"></i></div>${dongTang(v.ma)}</a>`; }).join('');
    const dangDR = [];
    d.SuKien.filter((x) => String(x['Bắt đầu']).slice(0, 10) >= ngayHN).forEach((x) => dangDR.push(['Sự kiện', `${x['Tên']} · ${G.ngayVN(x['Bắt đầu']).slice(0, 5)}`, 'còn ' + Math.round((new Date(String(x['Bắt đầu']).slice(0, 10)) - new Date(ngayHN)) / 864e5) + ' ngày', 'cam', 'sukien']));
    d.DuAn.filter((x) => x['Trạng thái'] === 'Đang làm').forEach((x) => dangDR.push(['Dự án', x['Tên'], (x['Tiến độ (%)'] || '') + (x['Tiến độ (%)'] ? '%' : 'đang làm'), 'xanh', 'duan/' + encodeURIComponent(x['Mã DA'])]));
    pMo.filter((x) => x['Mức độ'] === 'Khẩn cấp' || pQH.includes(x)).forEach((x) => dangDR.push(['Phiếu', x['Mô tả'] || x['Loại lỗi'], pQH.includes(x) ? 'quá hạn' : 'khẩn', 'do', 'phieu']));
    ps.filter((x) => x['Trạng thái'] === 'Đang làm').forEach((x) => dangDR.push(['Phát sinh', x['Mô tả'], (x['Số người'] || 1) + ' người', 'chanh', 'phatsinh']));
    const nnMo = d.NhacNho.filter((x) => G.nnMo(x)); const kkMo = d.KhoKhan.filter((x) => !/Đã xử lý|Không cần xử lý/.test(x['Trạng thái'] || ''));
    /* 0.23.6: đóng nhắc nhở / khó khăn ngay trên Tổng quan (Trưởng bộ phận); mục để lâu hiện số ngày */
    const laTBPtq = !!(G.laAnhVu && G.laAnhVu()); const tuoiNgay = (ng) => { const n = Math.round((new Date(API.ngay()) - new Date(String(ng || '').slice(0, 10))) / 864e5); return n >= 3 ? ` · <b style="color:#B4621E">${n} ngày</b>` : ''; };
    html += `<div class="luoi-tq">
      <div class="the"><div class="hang"><h2 class="gian" style="margin:0">Việc định kỳ kỳ ${esc(k.ten)}</h2><span class="chip xanh">mốc kỳ: ${Math.round(moc * 100)}%</span></div><p class="mo" style="margin:4px 0 10px">Xanh đúng tiến độ · vàng hơi chậm · đỏ chậm. Định kỳ chỉ 1 biểu đồ tổng.</p>
      <div class="hang" style="gap:8px;flex-wrap:wrap;margin:0 0 12px"><span class="chip xanh">Hôm nay +${tongTang.hn} vị trí</span><span class="chip">Hôm qua +${tongTang.hq}</span><span class="chip ${tongTang.tuan >= tongTang.tuanTruoc ? 'xanh' : 'cam'}">Tuần này +${tongTang.tuan} (tuần trước cùng kỳ +${tongTang.tuanTruoc})</span></div>${dkHtml}</div>
      <div class="the"><div class="hang"><h2 class="gian" style="margin:0">Nhân sự hôm nay</h2>${db.trong.length ? `<span class="chip do">${db.trong.length} khu trống</span>` : ''}</div>
        <div class="hang" style="margin:10px 0;gap:24px"><div><b style="font-size:30px">${sang.length ? coMat.size : '—'}</b><span class="mo">/${G.TONG_DINH_BIEN}</span><div class="mo">có mặt</div></div><div><b style="font-size:30px">${db.thieu.reduce((a, x) => a + x.thieu, 0)}</b><div class="mo">chức danh thiếu</div></div></div>
        ${db.trong.map((c) => `<div>🔴 <b>${esc(c)}</b> trống người hôm nay</div>`).join('')}
        ${db.thieu.length ? `<p class="mo">Thiếu theo định biên: ${db.thieu.map((x) => `${esc(x.cd)} ${x.thieu}`).join(' · ')}</p>` : ''}
        ${sang.filter((x) => !/Có mặt/.test(x['Trạng thái (Có mặt/Vắng/Về sớm)'])).map((x) => `<div class="mo">${esc(x['Họ tên'])} · ${esc(x['Trạng thái (Có mặt/Vắng/Về sớm)'])}${x['Lý do'] ? ' · ' + esc(x['Lý do']) : ''}</div>`).join('')}
        <a href="#/homnay" class="nut nho" style="margin-top:10px;text-decoration:none">Hôm nay toàn bộ phận ›</a></div>
      <div class="the" id="theChoDuyet"><div class="hang"><h2 class="gian" style="margin:0">Chờ duyệt</h2><span class="chip vang">${cho.length}</span></div>
        ${cho.length ? `<table class="bang-tq">${cho.slice(0, 12).map((c) => `<tr><td>${esc(c[0])}</td><td style="text-align:right"><a class="chip xanh" href="#/${c[1]}" style="text-decoration:none">Duyệt</a></td></tr>`).join('')}</table>` : '<p class="mo">Không có việc chờ duyệt.</p>'}</div>
      <div class="the rong2"><div class="hang"><h2 class="gian" style="margin:0">Đang diễn ra</h2><a class="mo" href="#/lich">xem tất cả</a></div>
        <table class="bang-tq"><tr><th>Loại</th><th>Nội dung</th><th>Trạng thái</th></tr>${dangDR.slice(0, 10).map((x) => `<tr><td><span class="chip ${x[3]}">${esc(x[0])}</span></td><td><a href="#/${x[4]}" style="color:inherit">${esc(x[1])}</a></td><td><span class="chip ${x[3]}">${esc(x[2])}</span></td></tr>`).join('') || '<tr><td colspan="3" class="mo">Không có</td></tr>'}</table></div>
      <div class="the"><div class="hang"><h2 class="gian" style="margin:0">📣 Nhắc nhở · ⚠ Khó khăn</h2><button class="nut nho" id="nnMoi">＋ Nhắc nhở</button></div>
        ${nnMo.slice(0, 5).map((x) => `<div style="margin-top:10px"><a href="#/nhacnho" style="color:inherit"><b>${esc(x['Nội dung'])}</b></a><div class="mo">${esc(x['Nguồn'])} → ${esc(x['Giao đội'])} · ${esc(G.ttNN(x))}${tuoiNgay(x['Ngày'])}</div>${laTBPtq ? `<div class="nhom-nut" style="margin-top:4px"><button class="nut nho" data-nnx="${esc(x['Mã'])}" data-t="Đã trao đổi">✓ Đã trao đổi</button><button class="nut nho" data-nnx="${esc(x['Mã'])}" data-t="Tiếp tục theo dõi">Theo dõi tiếp</button><button class="nut nho" data-nnx="${esc(x['Mã'])}" data-t="Lưu trữ">Lưu trữ</button></div>` : ''}</div>`).join('') || '<p class="mo">Không có nhắc nhở đang mở.</p>'}
        ${nnMo.length > 5 ? `<a class="mo" href="#/nhacnho">+ ${nnMo.length - 5} nhắc nhở khác ›</a>` : ''}
        ${kkMo.slice(0, 6).map((x) => `<div style="margin-top:10px">⚠ <b>${esc(x['Loại'])}</b>: ${esc(x['Mô tả'])}<div class="mo">${esc(x['Người báo'])} · ${G.ngayVN(x['Ngày'])}${tuoiNgay(x['Ngày'])}</div>${laTBPtq ? `<div class="nhom-nut" style="margin-top:4px"><button class="nut nho" data-kkx="${esc(x['Mã'])}">✓ Đã xử lý</button><button class="nut nho" data-kkx="${esc(x['Mã'])}" data-bo="1">Không cần xử lý</button></div>` : ''}</div>`).join('')}
        ${kkMo.length > 6 ? `<p class="mo">+ ${kkMo.length - 6} khó khăn khác</p>` : ''}
        <p class="mo" style="margin-top:10px">📌 ${d.DuaVaoHop.length} mục đang chờ đưa vào họp tuần · <a href="#/hop">mở họp</a></p></div>
      <div class="the"><div class="hang"><h2 class="gian" style="margin:0">🥀 Cây nội thất bất thường</h2><span class="chip ${btMo.length ? 'cam' : 'xanh'}">${btMo.length}</span></div>
        ${btMo.slice(0, 6).map((x) => `<a href="#/batthuong/${encodeURIComponent(G.maBT(x))}" style="display:block;color:inherit;margin-top:8px"><b>${esc(x['Tên cây'])}</b> · ${esc(x['Tình trạng'])}<div class="mo">${esc(G.tenVT(x['Mã điểm'] || x['Mã vị trí']))} · ${G.ngayVN(x['Ngày'])}</div></a>`).join('') || '<p class="mo">Không có việc đang mở.</p>'}</div>
      <div class="the"><div class="hang"><h2 class="gian" style="margin:0">🏗️ Dự án đang chạy</h2></div>
        ${d.DuAn.filter((x) => x['Trạng thái'] === 'Đang làm').map((x) => `<a href="#/duan/${encodeURIComponent(x['Mã DA'])}" style="display:block;color:inherit;margin-top:8px"><b>${esc(x['Tên'])}</b><div class="thanh" style="margin-top:4px"><i style="width:${+x['Tiến độ (%)'] || 0}%"></i></div><div class="mo">${G.ngayVN(x['Bắt đầu'])} → ${G.ngayVN(x['Kết thúc'])}</div></a>`).join('') || '<p class="mo">Không có dự án đang chạy.</p>'}</div>
    </div>`;
    m.innerHTML = html;
    /* ô Chờ duyệt: cuộn tới danh sách chờ duyệt ngay trên trang (mỗi dòng có nút Duyệt) */
    const kc = m.querySelector('a.kpi[href="#/cho-duyet"]'); if (kc) kc.onclick = (e) => { e.preventDefault(); const t = m.querySelector('#theChoDuyet'); if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); t.style.outline = '3px solid #E8B36B'; setTimeout(() => { t.style.outline = ''; }, 1800); } };
    m.querySelectorAll('[data-kh]').forEach((b) => { b.onclick = () => { st.khoang = b.dataset.kh; if (st.khoang === 'tuy' && !st.tu) { st.tu = G.dauThang(); st.den = ngayHN; } G.taiLai(); }; });
    const doiTuy = (tuM, denM, giu) => { let a = tuM || G.dauThang(); let b = denM || ngayHN; if (a > b) { if (giu === 'tu') b = a; else a = b; } giu === undefined || Object.assign(st, { tu: a, den: b }); return [a, b]; }; // 0.22.3: tùy chọn khung thời gian
    const iTu = m.querySelector('#bvTu'); const iDen = m.querySelector('#bvDen');
    if (iTu) iTu.onchange = () => { doiTuy(iTu.value, iDen.value, 'tu'); G.taiLai(); };
    if (iDen) iDen.onchange = () => { doiTuy(iTu.value, iDen.value, 'den'); G.taiLai(); };
    m.querySelectorAll('a.bv-o').forEach((a) => { a.addEventListener('click', () => { stCT.khoang = st.khoang; if (st.khoang === 'tuy') { stCT.tu = tu; stCT.den = den; } }); }); // mở chi tiết theo đúng khoảng đang xem
    m.querySelector('#nnMoi').onclick = () => G.moNhacNho();
    m.querySelectorAll('[data-nnx]').forEach((b) => { b.onclick = () => G.chay(async () => { await API.goi('sua', { bang: 'NhacNho', khoa: { 'Mã': b.dataset.nnx }, doi: { 'Trạng thái': b.dataset.t, 'Người xử lý': S.u.ten, 'Giờ xử lý': API.bayGio() } }); G.bao(b.dataset.t); G.taiLai(); }, b); });
    m.querySelectorAll('[data-kkx]').forEach((b) => { b.onclick = () => G.chay(async () => { const bo = !!b.dataset.bo;
      const kq = bo ? '' : await G.hoi('Kết quả xử lý (không bắt buộc, để trống cũng được)', ''); if (kq === null) return;
      const x = d.KhoKhan.find((y) => y['Mã'] === b.dataset.kkx) || {};
      await API.goi('sua', { bang: 'KhoKhan', khoa: { 'Mã': b.dataset.kkx }, doi: { 'Trạng thái': bo ? 'Không cần xử lý' : 'Đã xử lý', 'Nội dung': [x['Nội dung'], (bo ? 'Không cần xử lý' : 'Đã xử lý') + (kq ? ': ' + kq : '') + ' · ' + S.u.ten + ' ' + API.bayGio().slice(0, 16)].filter(Boolean).join(' · ') } });
      G.bao(bo ? 'Đã đóng · không cần xử lý' : 'Đã xử lý'); G.taiLai(); }, b); });
  }
  G.manTongQuan = manTongQuan;
  G.man[''] = { an: true, thay: true, fn: manTongQuan };

  /* ---------- CHI TIẾT một thẻ bền vững ---------- */
  const stCT = { khoang: 'thang', tu: '', den: '' };
  G.man.bv = { an: true, fn: async (key) => {
    const b = G.BV.find((x) => x.k === key); if (!b) { location.hash = '#/'; return; }
    const m = G.khung(b.ten, 'Chi tiết · biểu đồ · bảng ghi gốc · xuất Excel', '#/');
    const [tu, den] = stCT.khoang === 'tuy' ? [stCT.tu || G.dauThang(), stCT.den || hn()] : G.khoang(stCT.khoang);
    const bv = G.tinhBV(await G.taiBV(tu, den), tu, den); const x = bv[key];
    /* 0.18 (yêu cầu 1, 2): lọc theo từng cột trên bảng ghi gốc; khi lọc → số tổng, biểu đồ, bảng, file xuất đều theo dòng đã lọc */
    stCT.loc = stCT.loc || {}; const stL = stCT.loc[key] = stCT.loc[key] || { dk: [], chu: '' }; stCT.bd = stCT.bd || {}; const stB = stCT.bd[key] = stCT.bd[key] || {};
    const dong0 = x.dong || []; const locDang = G.apLoc && G.dangLoc(stL); const dongL = locDang ? G.apLoc(dong0, stL) : dong0;
    const soNgay = Math.round((new Date(den) - new Date(tu)) / 864e5) + 1; const theoThang = soNgay > 62;
    const gom = (ch) => { const o = {}; Object.keys(ch || {}).forEach((n) => { const kk = theoThang ? n.slice(0, 7) : n; o[kk] = (o[kk] || 0) + (+ch[n] || 0); }); return o; };
    const nhom = gom(x.chuoi);
    const truc = []; if (theoThang) { for (let d = tu.slice(0, 7); d <= den.slice(0, 7); d = API.ngay(new Date(+d.slice(0, 4), +d.slice(5, 7), 1)).slice(0, 7)) truc.push(d); } else { for (let d = tu; d <= den; d = G.congNgay(d, 1)) truc.push(d); }
    const mx = Math.max(1, ...truc.map((t) => nhom[t] || 0));
    m.innerHTML = `<div class="chon">${[['ngay', 'Hôm nay'], ['thang', 'Từ đầu tháng'], ['ky', 'Kỳ 20→19'], ['nam', 'Từ đầu năm'], ['tuy', 'Tùy chọn']].map(([kk, t]) => `<button data-kh="${kk}" class="${stCT.khoang === kk ? 'dang' : ''}">${t}</button>`).join('')}</div>
      ${stCT.khoang === 'tuy' ? `<div class="luoi2" style="margin-bottom:10px"><label class="o"><span>Từ ngày</span><input type="date" id="tu" value="${tu}"></label><label class="o"><span>Đến ngày</span><input type="date" id="den" value="${den}"></label></div>` : ''}
      <div class="the"><div class="mo">${G.ngayVN(tu)} → ${G.ngayVN(den)}</div><div class="so-lon">${giaTri(b, x)}</div><div class="mo">${esc(x.phu || '')}</div>
        ${x.bieuDo ? '' : `<div class="bd-cot" style="margin-top:12px">${truc.map((t) => `<div title="${esc(t)}: ${so(nhom[t] || 0, 2)}" style="height:${Math.round((nhom[t] || 0) / mx * 100)}%"></div>`).join('')}</div>
        <div class="bd-nhan"><span>${esc(theoThang ? truc[0] : G.ngayVN(truc[0]).slice(0, 5))}</span><span>${theoThang ? 'theo tháng' : 'theo ngày'}</span><span>${esc(theoThang ? truc[truc.length - 1] : G.ngayVN(truc[truc.length - 1]).slice(0, 5))}</span></div>`}</div>
      ${(x.bieuDo || []).map((bd) => { const g = gom(bd.chuoi); const m2 = Math.max(1, ...truc.map((t) => g[t] || 0)); const tong = truc.reduce((a, t) => a + (g[t] || 0), 0); const coNgay = truc.filter((t) => g[t] > 0).length;
        return `<div class="the bv-bd2"><div class="hang" style="justify-content:space-between"><b>${esc(bd.ten)}</b><b style="color:${bd.mau}">${so(tong, 0)} ${bd.dv}</b></div><div class="mo">TB ${so(coNgay ? tong / coNgay : 0, 0)} ${bd.dv}/${theoThang ? 'tháng' : 'ngày'} có số · cao nhất ${so(m2 > 1 || tong ? m2 : 0, 0)} ${bd.dv}</div>
        <div class="bd-cot" style="margin-top:10px">${truc.map((t) => `<div title="${esc(theoThang ? t : G.ngayVN(t))}: ${so(g[t] || 0, 0)} ${bd.dv}" style="height:${Math.round((g[t] || 0) / m2 * 100)}%;background:${bd.mau}"></div>`).join('')}</div>
        <div class="bd-nhan"><span>${esc(theoThang ? truc[0] : G.ngayVN(truc[0]).slice(0, 5))}</span><span>${theoThang ? 'theo tháng' : 'theo ngày'}</span><span>${esc(theoThang ? truc[truc.length - 1] : G.ngayVN(truc[truc.length - 1]).slice(0, 5))}</span></div>
        ${tong ? '' : '<div class="mo" style="color:#B9770E">Chưa có lượng nước trong khoảng này: kiểm tra chỉ số đồng hồ có được ghi và có thay đổi không.</div>'}</div>`; }).join('')}
      <div id="bvLoc"></div><div id="bvBD"></div>
      <div class="hang" style="margin:6px 0"><input type="search" id="loc" placeholder="Tìm nhanh trong bảng…" class="gian"><button class="nut nho" id="xl">⬇ Xuất Excel${locDang ? ' (' + dongL.length + ' dòng đã lọc)' : ''}</button></div>
      <div class="the cuon-ngang"><table class="bang" id="bang"><tr>${x.cot.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${dongL.slice().sort((a, c) => (String(a['Ngày'] || a['Thời gian']) < String(c['Ngày'] || c['Thời gian']) ? 1 : -1)).map((r) => `<tr>${x.cot.map((c) => `<td>${esc(c === 'Ngày' ? G.ngayVN(r[c]) : r[c])}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${x.cot.length}" class="mo">Chưa có ghi chép</td></tr>`}</table></div>`;
    m.querySelectorAll('[data-kh]').forEach((bt) => { bt.onclick = () => { stCT.khoang = bt.dataset.kh; if (stCT.khoang === 'tuy' && !stCT.tu) { stCT.tu = tu; stCT.den = den; } G.taiLai(); }; });
    const cTu = m.querySelector('#tu'); const cDen = m.querySelector('#den');
    const doiCT = (giu) => { let a = cTu.value || tu; let b = cDen.value || den; if (a > b) { if (giu === 'tu') b = a; else a = b; } stCT.tu = a; stCT.den = b; G.taiLai(); };
    if (cTu && cDen) { cTu.onchange = () => doiCT('tu'); cDen.onchange = () => doiCT('den'); }
    if (G.veBoLoc && dong0.length) { G.veBoLoc(m.querySelector('#bvLoc'), { rows: dong0, cot: x.cot, st: stL, nLoc: dongL.length, doi: () => G.taiLai() });
      if (locDang) { const nc = x.cot.find((c) => c !== 'Ngày' && G.kieuCot(dong0, c) === 'so'); m.querySelector('.so-lon').innerHTML = `${G.so(Math.round(dongL.reduce((a, r) => a + (G.soHoc(r[nc]) || 0), 0) * 100) / 100)} <small>${esc(nc || '')}</small>`;
        m.querySelector('.so-lon').nextElementSibling.textContent = 'Theo bộ lọc: ' + G.moTaLoc(stL).join(' · ');
        m.querySelectorAll('.bv-bd2').forEach((el) => el.remove()); m.querySelectorAll('.bd-cot, .bd-nhan').forEach((el) => el.remove());
        G.veBieuDo(m.querySelector('#bvBD'), { rows: dongL, cot: x.cot, ngay: (r) => r['Ngày'] || r['Thời gian'], st: stB, stLoc: stL, tu, den }); } }
    ['tu', 'den'].forEach((id) => { const i = m.querySelector('#' + id); if (i) i.onchange = () => { stCT[id] = i.value; G.taiLai(); }; });
    const loc = m.querySelector('#loc'); loc.oninput = () => { const t = loc.value.toLowerCase(); m.querySelectorAll('#bang tr').forEach((tr, i) => { if (i) tr.style.display = !t || tr.textContent.toLowerCase().includes(t) ? '' : 'none'; }); };
    m.querySelector('#xl').onclick = () => G.taiCSV(`GreenLog_${b.ten}_${tu}_${den}`, [x.cot].concat(dongL.map((r) => x.cot.map((c) => r[c]))).concat(G.moTaLoc ? [[''], ['Bộ lọc: ' + (G.moTaLoc(stL).join(' · ') || 'không lọc')]] : []));
  } };
})();
