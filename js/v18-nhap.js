/* GreenLog 0.18.0 · 14/12/2026 · YÊU CẦU 5: nhập dữ liệu từ file mẫu do GreenLog cung cấp (chỉ Trưởng bộ phận)
   Chọn loại dữ liệu → Tải file mẫu → Điền → Tải file lên → Xem trước → Xác nhận lưu.
   - Mỗi loại có mẫu riêng: sheet "Dữ liệu" (điền) + sheet "Hướng dẫn" (trường bắt buộc, đơn vị, cách điền ngày/kỳ, ví dụ).
   - Xem trước: kỳ dữ liệu, số dòng, tổng theo đơn vị, dòng lỗi (số dòng · trường · lý do), cảnh báo trùng / chồng lấn.
   - Tải lại cùng file: dòng đã nhập có "Mã nhập" trùng → bỏ qua, số liệu không tăng lần hai.
   - Giữ đúng độ chi tiết: có ngày → ghi theo ngày thực hiện; chỉ có tổng tháng → ghi cấp tháng (không chia xuống tuần/ngày).
     Tháng đã có nhật ký chi tiết → báo cáo dùng nhật ký chi tiết, tổng tháng không cộng thêm. */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay, bao } = G;
  const num = (v) => (G.soHoc ? G.soHoc(v) : +v);
  const vn = (n) => G.so(Math.round((+n || 0) * 100) / 100, 2);
  const bo = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
  const docNgay = (v) => { if (v == null || v === '') return ''; if (typeof v === 'number' || /^\d{5}(\.\d+)?$/.test(String(v))) return new Date(Math.round((+v - 25569) * 864e5)).toISOString().slice(0, 10);
    const s = String(v).trim(); let m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0]; return null; };
  const hopLeNgay = (d) => d && !isNaN(new Date(d + 'T00:00:00')) && API.ngay(new Date(d + 'T00:00:00')) === d;
  const KPI = [['reuse', 'Nước thải tái sử dụng', 'm³'], ['comp', 'Rác hữu cơ làm phân (thu gom rau củ)', 'kg'], ['nur', 'Cây ươm vườn ươm (đã ươm)', 'chậu'], ['plant', 'Cây trồng mới / trồng dặm', 'cây'], ['beach', 'Rác thu gom bãi biển', 'kg'], ['harv', 'Thu hoạch Vị Garden', 'kg']];
  const nguoiDS = () => (G.dsNguoiTBP ? G.dsNguoiTBP() : (S.dm.nguoi || []).map((x) => x.ten));
  /* tìm vị trí theo chữ: mã VT, "tên · khu", hoặc "Villa 5" (mọi mặt của villa cho việc đó) */
  const timVT = (s, maViec) => { const t = bo(s); if (!t) return []; const ds = maViec ? G.dsVT(maViec) : S.dm.vitri; const m = ds.find((v) => bo(v.ma) === t); if (m) return [m];
    const a = ds.filter((v) => bo(v.ten + ' · ' + v.kv) === t || bo(v.kv + ' · ' + v.ten) === t || bo(v.ten) === t); if (a.length === 1) return a;
    const vm = t.match(/^(villa|v)\s*0*(\d+)$/); if (vm) return ds.filter((v) => G.laVilla(v) && G.soVilla(v.kv) === +vm[2]);
    const b = ds.filter((v) => bo(v.kv) === t); return b.length ? b : a.slice(0, 1); };
  const timViec = (s) => { const t = bo(s); return (S.dm.dauviec || []).find((v) => bo(v.ma) === t || bo(v.ten) === t) || null; };

  /* ---------- các loại dữ liệu ---------- */
  /* truong: [tên cột trong file, bắt buộc, kiểu, đơn vị/cách điền, ví dụ] · doi(dòng) → bản ghi GreenLog (hoặc nhiều) · khoa: khóa tự nhiên để báo trùng/chồng lấn */
  const LOAI = [
    { k: 'rac', ten: 'Thu gom rác hữu cơ (rau củ bếp, bar)', bang: 'RacHuuCo', truong: [['Ngày', 1, 'ngay', 'dd/mm/yyyy', '05/11/2026'], ['Khối lượng (kg)', 1, 'so', 'kg', '35,5'], ['Người thực hiện', 0, 'nguoi', 'họ tên đúng như trong GreenLog', 'Lê Hửu Nghị'], ['Ghi chú', 0, 'chu', '', '']],
      doi: (r) => ({ 'Ngày': r['Ngày'], 'kg rác thu gom': r['Khối lượng (kg)'], 'Người ghi': r['Người thực hiện'] || S.u.ten, 'Ghi chú': r['Ghi chú'] }), khoa: (x) => x['Ngày'], cotGt: [['kg rác thu gom', 'kg']] },
    { k: 'thuhoach', ten: 'Thu hoạch Vị Garden', bang: 'ThuHoach', truong: [['Ngày', 1, 'ngay', 'dd/mm/yyyy', '05/11/2026'], ['Tên cây', 1, 'chu', 'tên rau, cây', 'Húng lủi'], ['Khối lượng (kg)', 1, 'so', 'kg', '2,4'], ['Bộ phận nhận', 0, 'chu', 'Bếp / Bar / Nhà hàng', 'Bếp'], ['Người thực hiện', 0, 'nguoi', 'họ tên', 'Lê Hửu Nghị']],
      doi: (r) => ({ 'Ngày': r['Ngày'], 'Tên cây': r['Tên cây'], 'kg': r['Khối lượng (kg)'], 'Bếp nhận': r['Bộ phận nhận'], 'Người ghi': r['Người thực hiện'] || S.u.ten }), khoa: (x) => x['Ngày'] + '|' + bo(x['Tên cây']), cotGt: [['kg', 'kg']] },
    { k: 'bien', ten: 'Rác thu gom bãi biển', bang: 'VeSinhBien', truong: [['Ngày', 1, 'ngay', 'dd/mm/yyyy', '05/11/2026'], ['Buổi', 0, 'chu', 'Sáng / Chiều', 'Sáng'], ['Rác thu gom (kg)', 1, 'so', 'kg', '12'], ['Người thực hiện', 0, 'nguoi', 'họ tên', 'Nguyễn Tấn Hiệp']],
      doi: (r) => ({ 'Ngày': r['Ngày'], 'Buổi': r['Buổi'], 'kg rác': r['Rác thu gom (kg)'], 'Người ghi': r['Người thực hiện'] || S.u.ten }), khoa: (x) => x['Ngày'] + '|' + bo(x['Buổi']), cotGt: [['kg rác', 'kg']] },
    { k: 'vanchuyen', ten: 'Vận chuyển (số chuyến)', bang: 'VanChuyen', truong: [['Ngày', 1, 'ngay', 'dd/mm/yyyy', '11/12/2026'], ['Đội', 1, 'chon:Đội cơ động|Đội khu vực|Nhân viên nội bộ', 'chọn đúng tên đội', 'Đội cơ động'], ['Loại hàng', 1, 'chu', 'vd: Rác cắt tỉa, Đất, Vật tư', 'Rác cắt tỉa'], ['Nhóm', 0, 'chu', 'vd: Rác cắt tỉa', 'Rác cắt tỉa'], ['Số chuyến', 1, 'so', 'chuyến', '6'], ['Người thực hiện', 1, 'nguoi', 'họ tên người ghi', 'Phan Văn Thìn']],
      doi: (r) => ({ 'Ngày': r['Ngày'], 'Đội': r['Đội'], 'Loại hàng': r['Loại hàng'], 'Nhóm': r['Nhóm'] || r['Loại hàng'], 'Số chuyến': r['Số chuyến'], 'Người ghi': r['Người thực hiện'] }), khoa: (x) => x['Ngày'] + '|' + bo(x['Đội']) + '|' + bo(x['Loại hàng']), cotGt: [['Số chuyến', 'chuyến']] },
    { k: 'vattu', ten: 'Vật tư kho (nhập, xuất)', bang: 'KhoGiaoDich', truong: [['Ngày', 1, 'ngay', 'dd/mm/yyyy', '05/11/2026'], ['Loại', 1, 'chon:Nhập|Xuất', 'Nhập hoặc Xuất', 'Nhập'], ['Tên vật tư', 1, 'chu', 'tên như trong danh mục', 'Phân NPK 20-20-15'], ['Số lượng', 1, 'so', 'theo ĐVT', '10'], ['ĐVT', 1, 'chu', 'kg, lít, bao, cái…', 'kg'], ['Đơn giá (đ)', 0, 'so', 'đồng / ĐVT', '25000'], ['Việc / nơi dùng', 0, 'chu', '', ''], ['Người thực hiện', 0, 'nguoi', 'họ tên', '']],
      doi: (r) => ({ 'Mã GD': '', 'Ngày': r['Ngày'], 'Loại': r['Loại'], 'Tên VT': r['Tên vật tư'], 'Mã VT': ((S.dm.vattu || []).find((v) => bo(v.ten) === bo(r['Tên vật tư'])) || {}).ma || '', 'Số lượng': r['Số lượng'], 'ĐVT': r['ĐVT'], 'Đơn giá': r['Đơn giá (đ)'], 'Thành tiền': r['Đơn giá (đ)'] && r['Số lượng'] ? String(+r['Đơn giá (đ)'] * +r['Số lượng']) : '', 'Việc': r['Việc / nơi dùng'], 'Người': r['Người thực hiện'] || S.u.ten, 'Người ghi': r['Người thực hiện'] || S.u.ten, 'Nguồn': 'Nhập file' }),
      khoa: (x) => x['Ngày'] + '|' + x['Loại'] + '|' + bo(x['Tên VT']), cotGt: [['Số lượng', (x) => x['ĐVT'] || 'đv']] },
    { k: 'dinhky', ten: 'Khối lượng việc định kỳ (vị trí đã xong)', bang: 'TickDinhKy', truong: [['Ngày xong', 1, 'ngay', 'dd/mm/yyyy (ngày hoàn tất)', '05/11/2026'], ['Việc', 1, 'viec', 'tên việc hoặc mã DV', 'Cắt tỉa cây bụi'], ['Vị trí', 1, 'vitri', '"Villa 5" (mọi mặt) hoặc tên vị trí · khu, hoặc mã VT', 'Villa 5'], ['Người thực hiện', 0, 'nguoi', 'họ tên tổ trưởng', 'Phạm Nhật Trường']],
      doi: (r) => (r._vt || []).map((v) => ({ 'Ngày': r['Ngày xong'], 'Kỳ': API.ky(r['Ngày xong']).ten, 'Mã việc': r._viec.ma, 'Mã vị trí': v.ma, 'Lần': '1', 'Người tick': r['Người thực hiện'] || S.u.ten, 'Trạng thái': 'Xong', 'Ngày xong': r['Ngày xong'], 'Ghi chú': 'Nhập từ file' })),
      khoa: (x) => x['Kỳ'] + '|' + x['Mã việc'] + '|' + x['Mã vị trí'], motLan: true, cotGt: [['_dem', 'vị trí']] },
    { k: 'nuoc', ten: 'Chỉ số đồng hồ nước', bang: 'DongHoNuoc', truong: [['Ngày', 1, 'ngay', 'dd/mm/yyyy', '05/11/2026'], ['Mã đồng hồ', 1, 'chon:DH01|DH02', 'DH01 nước sau xử lý · DH02 tổng tưới', 'DH01'], ['Chỉ số', 1, 'so', 'm³ (số trên đồng hồ)', '9800'], ['Người đọc', 0, 'nguoi', 'họ tên', '']],
      doi: (r) => ({ 'Ngày': r['Ngày'], 'Mã đồng hồ': r['Mã đồng hồ'], 'Chỉ số': r['Chỉ số'], 'Người đọc': r['Người đọc'] || S.u.ten, 'Thiếu minh chứng': 'Nhập từ file' }), khoa: (x) => x['Ngày'] + '|' + x['Mã đồng hồ'], cotGt: [] },
    { k: 'thang', ten: 'Tổng tháng (chỉ có số cả tháng)', bang: 'BaoCaoGM', capThang: true, truong: [['Năm', 1, 'nam', 'yyyy', '2026'], ['Tháng', 1, 'thang', '1 → 12', '11'], ['Chỉ tiêu', 1, 'chon:' + KPI.map((x) => x[1]).join('|'), 'chọn đúng tên chỉ tiêu', KPI[1][1]], ['Giá trị', 1, 'so', 'theo đơn vị của chỉ tiêu', '820']],
      doi: (r) => { const kp = KPI.find((x) => x[1] === r['Chỉ tiêu']); return { 'Loại': 'Số liệu cũ', 'Năm': String(r['Năm']), 'Tháng': String(+r['Tháng']), 'Chỉ số': kp[0], 'Giá trị': r['Giá trị'], 'Đơn vị': kp[2], 'Nguồn': 'Nhập file' }; },
      khoa: (x) => x['Năm'] + '|' + x['Tháng'] + '|' + x['Chỉ số'], cotGt: [['Giá trị', (x) => (KPI.find((k) => k[0] === x['Chỉ số']) || [])[2] || '']] },
  ];
  G.LOAI_NHAP = LOAI;

  /* ---------- file mẫu ---------- */
  const taiMau = (L) => chay(async () => {
    const dau = L.truong.map((t) => t[0] + (t[1] ? ' *' : ''));
    const huong = [['Trường', 'Bắt buộc', 'Đơn vị / cách điền', 'Ví dụ']].concat(L.truong.map((t) => [t[0], t[1] ? 'Có' : 'Không', t[2].startsWith('chon:') ? 'Chọn một: ' + t[2].slice(5).split('|').join(' / ') : t[3], t[4]]))
      .concat([[''], ['Cách điền'], ['• Mỗi dòng là một lần ghi. Không đổi tên cột ở sheet "Dữ liệu". Cột có dấu * là bắt buộc.'],
        [L.capThang ? '• Đây là số TỔNG CẢ THÁNG: GreenLog ghi ở cấp tháng cho báo cáo tháng và năm, KHÔNG chia xuống tuần hay ngày.' : '• Ngày ghi theo ngày thực hiện, dạng dd/mm/yyyy (vd 05/11/2026). Không ghi ngày sau hôm nay.'],
        [L.capThang ? '• Tháng nào đã có nhật ký chi tiết trong GreenLog thì báo cáo dùng nhật ký chi tiết, tổng tháng chỉ để đối chiếu (không cộng hai lần).' : '• Số thập phân dùng dấu phẩy hoặc dấu chấm đều được (35,5 hoặc 35.5).'],
        ['• Tải lại cùng một file: dòng đã nhập sẽ được nhận ra và bỏ qua, số liệu không tăng lần hai.'], ['• Chỉ Trưởng bộ phận nhập được. Mẫu: ' + L.ten + ' · GreenLog ' + ((window.GL_CFG || {}).ver || '')]]);
    await G.xlsx('GreenLog_Mau_' + L.k, [{ ten: 'Dữ liệu', hang: [dau], tong: false }, { ten: 'Hướng dẫn', hang: huong, tong: false }]);
  });

  /* ---------- đọc + kiểm tra ---------- */
  const maNhap = (L, x) => { const s = L.k + '|' + JSON.stringify(Object.keys(x).sort().filter((k) => !/^(Người ghi|Người|Người tick|Người đọc|Ghi chú|Nguồn|Mã GD)$/.test(k)).map((k) => [k, String(x[k])])); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return 'NF-' + L.k + '-' + h.toString(36); };
  async function kiemTra(L, rows) {
    const dau = (rows[0] || []).map((c) => String(c == null ? '' : c).replace(/\s*\*\s*$/, '').trim());
    const loi = []; const tot = []; const hn = API.ngay(); const nguoi = new Set(nguoiDS().map(bo));
    const thieuCot = L.truong.filter((t) => t[1] && !dau.includes(t[0])); if (thieuCot.length) return { loiFile: 'File thiếu cột: ' + thieuCot.map((t) => t[0]).join(', ') + '. Hãy dùng đúng file mẫu của loại "' + L.ten + '".' };
    rows.slice(1).forEach((hang, i) => { const so = i + 2; if (!hang || hang.every((c) => c === '' || c == null)) return;
      const r = {}; let ok = true; const bao1 = (tr, ly) => { loi.push({ so, tr, ly }); ok = false; };
      L.truong.forEach(([ten, bb, kieu]) => { const j = dau.indexOf(ten); let v = j >= 0 ? hang[j] : ''; v = v == null ? '' : v; const s = String(v).trim();
        if (s === '') { if (bb) bao1(ten, 'Bỏ trống trường bắt buộc'); r[ten] = ''; return; }
        if (kieu === 'ngay') { const d = docNgay(v); if (!d || !hopLeNgay(d)) bao1(ten, `Ngày "${s}" sai dạng (cần dd/mm/yyyy)`); else if (d > hn) bao1(ten, `Ngày ${G.ngayVN(d)} sau hôm nay`); else r[ten] = d; return; }
        if (kieu === 'so') { const n = num(v); if (isNaN(n)) bao1(ten, `"${s}" không phải số`); else if (n < 0) bao1(ten, 'Số âm'); else r[ten] = String(n); return; }
        if (kieu === 'nam') { if (!/^20\d{2}$/.test(s)) bao1(ten, `Năm "${s}" sai`); else r[ten] = s; return; }
        if (kieu === 'thang') { if (!(+s >= 1 && +s <= 12 && Number.isInteger(+s))) bao1(ten, `Tháng "${s}" phải từ 1 đến 12`); else r[ten] = String(+s); return; }
        if (kieu.startsWith('chon:')) { const ds = kieu.slice(5).split('|'); const m = ds.find((x) => bo(x) === bo(s)); if (!m) bao1(ten, `"${s}" không có trong danh sách: ${ds.join(' / ')}`); else r[ten] = m; return; }
        if (kieu === 'nguoi') { if (!nguoi.has(bo(s))) bao1(ten, `Không có người "${s}" trong GreenLog`); else r[ten] = nguoiDS().find((x) => bo(x) === bo(s)); return; }
        if (kieu === 'viec') { const v2 = timViec(s); if (!v2) bao1(ten, `Không có việc "${s}"`); else { r[ten] = v2.ten; r._viec = v2; } return; }
        if (kieu === 'vitri') { r[ten] = s; return; }
        r[ten] = s; });
      if (L.k === 'dinhky' && r._viec && r['Vị trí']) { r._vt = timVT(r['Vị trí'], r._viec.ma); if (!r._vt.length) bao1('Vị trí', `Không tìm thấy vị trí "${r['Vị trí']}" của việc ${r._viec.ten}`); }
      if (L.capThang && r['Năm'] && r['Tháng'] && `${r['Năm']}-${String(r['Tháng']).padStart(2, '0')}` > hn.slice(0, 7)) bao1('Tháng', 'Tháng chưa tới');
      if (ok) [].concat(L.doi(r)).forEach((x) => tot.push({ so, x }));
    });
    /* trùng trong file + so với GreenLog */
    const cu = (await G.doc(L.bang, undefined, 30000).catch(() => [])) || [];
    const daNhap = new Set(cu.map((x) => x['Mã nhập']).filter(Boolean)); const khoaCu = {}; cu.forEach((x) => { const k = L.khoa(x); (khoaCu[k] = khoaCu[k] || []).push(x); });
    const trongFile = {}; const daCo = []; const chong = []; const trungFile = []; const moi = [];
    tot.forEach((t) => { t.x['Mã nhập'] = maNhap(L, t.x); const k = L.khoa(t.x);
      if (daNhap.has(t.x['Mã nhập'])) return daCo.push(t);
      if (trongFile[k] && L.capThang) return trungFile.push(t); if (trongFile[k] && JSON.stringify(trongFile[k].x) === JSON.stringify(t.x)) return trungFile.push(t); trongFile[k] = t;
      if (khoaCu[k] && (L.capThang || L.motLan || L.k === 'nuoc')) { t.chong = khoaCu[k]; return chong.push(t); }
      if (khoaCu[k]) { t.chong = khoaCu[k]; chong.push(t); return; }
      moi.push(t); });
    /* cấp tháng: tháng đã có nhật ký chi tiết → báo trước */
    let chiTietThang = {}; if (L.capThang && moi.concat(chong).length) { const thang = [...new Set(moi.concat(chong).map((t) => t.x['Năm'] + '-' + String(t.x['Tháng']).padStart(2, '0')))].sort();
      const tu = thang[0] + '-01'; const z = thang[thang.length - 1]; const den = API.ngay(new Date(+z.slice(0, 4), +z.slice(5, 7), 0)); const d = await G.taiBV(tu, den < API.ngay() ? den : API.ngay());
      thang.forEach((m) => { const a = m + '-01'; const b = API.ngay(new Date(+m.slice(0, 4), +m.slice(5, 7), 0)); const bv = G._tinhBVGoc ? G._tinhBVGoc(d, a, b) : G.tinhBV(d, a, b);
        chiTietThang[m] = { reuse: bv.nuoc.so, comp: bv.compost.so, nur: bv.vuonuom.so, beach: bv.racbien.so, harv: bv.vigarden.so }; }); }
    return { loi, tot, daCo, chong, trungFile, moi, chiTietThang, soDong: rows.slice(1).filter((h) => h && h.some((c) => c !== '' && c != null)).length };
  }

  /* ---------- màn hình ---------- */
  const st = { k: '', kq: null, ten: '', chong: 'bo' };
  G.man.nhapfile = { ten: 'Nhập dữ liệu từ file mẫu', bt: '📥', ic: 'baocao', nhom: 'Quản lý', ph: () => G.laAnhVu(), fn: async (k) => {
    if (!G.laAnhVu()) { location.hash = '#/'; return; }
    const L = LOAI.find((x) => x.k === k);
    const m = G.khung(L ? '📥 ' + L.ten : '📥 Nhập dữ liệu từ file mẫu', L ? 'Tải mẫu → điền → tải lên → xem trước → xác nhận' : 'Bước 1: chọn loại dữ liệu', L ? '#/nhapfile' : '#/dulieu');
    if (!L) { m.innerHTML = `<p class="mo">Dùng để nhập hàng loạt, kể cả dữ liệu quá khứ. Mỗi loại có file mẫu riêng.</p><div class="ds">${LOAI.map((x) => `<a class="muc" href="#/nhapfile/${x.k}" style="color:inherit"><div class="gian"><b>${esc(x.ten)}</b><div class="mo">${x.capThang ? 'Cấp tháng · dùng cho báo cáo tháng, năm' : 'Theo ngày thực hiện'} · ${x.truong.filter((t) => t[1]).map((t) => t[0]).join(', ')}</div></div>›</a>`).join('')}</div>`; return; }
    if (st.k !== k) { st.k = k; st.kq = null; st.ten = ''; }
    const kq = st.kq;
    const tongDV = (ds) => { const o = {}; ds.forEach((t) => (L.cotGt || []).forEach(([c, dv]) => { const u = typeof dv === 'function' ? dv(t.x) : dv; o[u] = (o[u] || 0) + (c === '_dem' ? 1 : +t.x[c] || 0); })); return o; };
    const ky = (ds) => { if (L.capThang) { const t = ds.map((x) => x.x['Năm'] + '-' + String(x.x['Tháng']).padStart(2, '0')).sort(); return t.length ? `tháng ${+t[0].slice(5)}/${t[0].slice(0, 4)} → ${+t[t.length - 1].slice(5)}/${t[t.length - 1].slice(0, 4)}` : '—'; }
      const t = ds.map((x) => x.x['Ngày']).filter(Boolean).sort(); return t.length ? `${G.ngayVN(t[0])} → ${G.ngayVN(t[t.length - 1])}` : '—'; };
    const luu = kq ? kq.moi.concat(st.chong === 'them' ? kq.chong.filter((t) => !L.capThang && !L.motLan) : []).concat(L.capThang && st.chong === 'thay' ? kq.chong : []) : [];
    m.innerHTML = `<div class="the"><b>Bước 2 · Tải file mẫu</b><p class="mo" style="margin:4px 0 8px">Sheet "Dữ liệu" để điền, sheet "Hướng dẫn" ghi trường bắt buộc, đơn vị, cách điền ${L.capThang ? 'kỳ (năm, tháng)' : 'ngày'}.</p><button class="nut" id="mau">⬇ Tải file mẫu (.xlsx)</button></div>
      <div class="the"><b>Bước 3–4 · Tải file đã điền lên</b><p class="mo" style="margin:4px 0 8px">Chấp nhận .xlsx hoặc .csv theo đúng mẫu.</p><input type="file" id="file" accept=".xlsx,.csv" class="an"><button class="nut chinh" id="chon">📎 Chọn file</button>${st.ten ? ` <span class="mo">${esc(st.ten)}</span>` : ''}</div>
      ${kq && kq.loiFile ? `<div class="canh-bao do">${esc(kq.loiFile)}</div>` : ''}
      ${kq && !kq.loiFile ? `<div class="the"><b>Bước 5 · Xem trước</b>
        <table class="bang" style="margin-top:8px"><tr><td>Kỳ dữ liệu</td><td><b>${esc(ky(kq.tot))}</b> ${L.capThang ? '<span class="chip">cấp tháng</span>' : '<span class="chip">theo ngày</span>'}</td></tr>
          <tr><td>Số dòng trong file</td><td><b>${kq.soDong}</b></td></tr><tr><td>Dòng hợp lệ</td><td><b>${kq.tot.length}</b>${L.k === 'dinhky' ? ' vị trí' : ''}</td></tr>
          <tr><td>Dòng lỗi cần sửa</td><td><b style="color:${kq.loi.length ? '#B23A2B' : 'inherit'}">${new Set(kq.loi.map((x) => x.so)).size}</b></td></tr>
          <tr><td>Sẽ lưu mới</td><td><b style="color:#1F6B35">${luu.length}</b> · tổng ${Object.entries(tongDV(luu)).map(([u, v]) => `<b>${vn(v)} ${esc(u)}</b>`).join(' · ') || '—'}</td></tr>
          <tr><td>Tổng cả file (hợp lệ)</td><td>${Object.entries(tongDV(kq.tot)).map(([u, v]) => `${vn(v)} ${esc(u)}`).join(' · ') || '—'}</td></tr>
          ${kq.daCo.length ? `<tr><td>Đã nhập trước đây (bỏ qua)</td><td><b>${kq.daCo.length}</b> · tải lại cùng file không cộng lần hai</td></tr>` : ''}
          ${kq.trungFile.length ? `<tr><td>Trùng ngay trong file (bỏ qua)</td><td><b>${kq.trungFile.length}</b></td></tr>` : ''}</table>
        ${kq.loi.length ? `<h3 style="margin:12px 0 6px;color:#B23A2B">Dòng cần sửa (${kq.loi.length} lỗi)</h3><div class="cuon-ngang"><table class="bang"><tr><th>Dòng</th><th>Trường</th><th>Lý do</th></tr>${kq.loi.slice(0, 200).map((x) => `<tr><td>${x.so}</td><td>${esc(x.tr)}</td><td>${esc(x.ly)}</td></tr>`).join('')}</table></div><p class="mo">Sửa trong file rồi tải lại; các dòng đúng vẫn lưu được ngay.</p>` : ''}
        ${kq.chong.length ? `<div class="canh-bao" style="margin-top:10px">⚠ <b>${kq.chong.length} dòng trùng hoặc chồng lấn</b> với dữ liệu đã có trong GreenLog (${L.capThang ? 'cùng năm, tháng, chỉ tiêu' : L.motLan ? 'vị trí đã tính hoàn tất trong đợt: một căn chỉ tính một lần' : 'cùng ngày' + (L.k === 'vanchuyen' ? ', đội, loại hàng' : L.k === 'nuoc' ? ', đồng hồ' : '')}).
          <div class="cuon-ngang"><table class="bang" style="margin-top:6px"><tr><th>Dòng</th><th>Trong file</th><th>Đã có trong GreenLog</th></tr>${kq.chong.slice(0, 50).map((t) => `<tr><td>${t.so}</td><td>${esc(moTa(L, t.x))}</td><td>${esc(t.chong.slice(0, 3).map((y) => moTa(L, y) + (y['Nguồn'] === 'Nhập file' ? ' (nhập file)' : ' (nhật ký)')).join(' · '))}</td></tr>`).join('')}</table></div>
          <div class="chon boc" style="margin-top:6px"><button type="button" data-ch="bo" class="${st.chong === 'bo' ? 'dang' : ''}">Bỏ qua các dòng này (khuyên dùng)</button>${L.capThang ? `<button type="button" data-ch="thay" class="${st.chong === 'thay' ? 'dang' : ''}">Thay số tháng cũ bằng số mới</button>` : L.motLan || L.k === 'nuoc' ? '' : `<button type="button" data-ch="them" class="${st.chong === 'them' ? 'dang' : ''}">Vẫn thêm (là lần ghi khác)</button>`}</div></div>` : ''}
        ${L.capThang && Object.keys(kq.chiTietThang).length ? `<div class="the" style="background:#F4F7F2;margin-top:10px"><b>Nhật ký chi tiết đã có trong các tháng này</b>${Object.keys(kq.chiTietThang).map((mm) => { const c = kq.chiTietThang[mm]; const co = luu.concat(kq.chong).filter((t) => t.x['Năm'] + '-' + String(t.x['Tháng']).padStart(2, '0') === mm && +c[t.x['Chỉ số']] > 0);
          return co.length ? `<div class="mo">Tháng ${+mm.slice(5)}/${mm.slice(0, 4)}: ${co.map((t) => `${esc((KPI.find((k) => k[0] === t.x['Chỉ số']) || [])[1])} đã có ${vn(c[t.x['Chỉ số']])} ${esc(t.x['Đơn vị'] || '')} từ nhật ký → báo cáo dùng số nhật ký, tổng tháng ${vn(t.x['Giá trị'])} chỉ lưu để đối chiếu, không cộng thêm`).join('; ')}</div>` : ''; }).join('') || '<div class="mo">Các tháng này chưa có nhật ký chi tiết: báo cáo tháng, năm sẽ dùng số tổng tháng.</div>'}</div>` : ''}
        <button class="nut chinh rong" id="luu" style="margin-top:12px" ${luu.length ? '' : 'disabled'}>Bước 6 · Xác nhận lưu ${luu.length} dòng</button></div>` : ''}`;
    m.querySelector('#mau').onclick = () => taiMau(L);
    const f = m.querySelector('#file'); m.querySelector('#chon').onclick = () => f.click();
    f.onchange = () => chay(async () => { const fl = f.files[0]; if (!fl) return; st.ten = fl.name;
      let rows; if (/\.csv$/i.test(fl.name)) { const t = await fl.text(); const sep = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
        rows = t.replace(/^﻿/, '').split(/\r?\n/).map((l) => { const o = []; let c = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === sep && !q) { o.push(c); c = ''; } else c += ch; } o.push(c); return o; }); }
      else rows = await G._v49.docXlsx(fl);
      st.kq = await kiemTra(L, rows || []); st.chong = 'bo'; G.taiLai(); });
    m.querySelectorAll('[data-ch]').forEach((b) => { b.onclick = () => { st.chong = b.dataset.ch; G.taiLai(); }; });
    const nl = m.querySelector('#luu'); if (nl) nl.onclick = (e) => chay(async () => {
      if (!(await G.xacNhan(`Lưu ${luu.length} dòng vào "${L.ten}"? Báo cáo, lọc, biểu đồ và xuất file dùng ngay dữ liệu này.`, 'Lưu'))) return;
      const lo = 'LO-' + API.bayGio().replace(/\D/g, '').slice(2, 14);
      const ds = luu.map((t) => Object.assign({}, t.x, { 'Nguồn': t.x['Nguồn'] || 'Nhập file', 'Lô nhập': lo, 'File nhập': st.ten, 'Nhập bổ sung': L.capThang ? '' : 'Trưởng bộ phận nhập thay', 'Người nhập': S.u.ten }));
      for (let i = 0; i < ds.length; i += 200) {
        const goi = ds.slice(i, i + 200);
        if (L.capThang) await API.goi('ghiNhieu', { bang: L.bang, thay: ['Loại', 'Năm', 'Tháng', 'Chỉ số'], dong: goi });
        else await API.goi('ghiNhieu', { bang: L.bang, dong: goi });
      }
      st.kq = null; st.ten = ''; bao(`Đã lưu ${ds.length} dòng (lô ${lo})`); location.hash = L.capThang ? '#/dulieu/BaoCaoGM' : '#/dulieu/' + L.bang; }, e.target);
  } };
  const moTa = (L, x) => (L.capThang ? `T${x['Tháng']}/${x['Năm']} ${x['Chỉ số']}: ${x['Giá trị']}` : L.k === 'dinhky' ? `${G.ngayVN(x['Ngày'])} ${G.tenVT ? G.tenVT(x['Mã vị trí']) : x['Mã vị trí']}`
    : `${G.ngayVN(x['Ngày'])} · ${Object.keys(x).filter((k) => /kg|Số chuyến|Số lượng|Chỉ số|Tên cây|Đội|Loại hàng|Tên VT/.test(k) && x[k] !== '' && k !== 'Mã nhập').map((k) => x[k]).join(' · ')}`);

  /* ---------- tổng tháng vào số liệu bền vững (Tổng quan, báo cáo tháng/năm) ----------
     chỉ cộng khi CẢ THÁNG nằm trong khoảng xem và tháng đó KHÔNG có nhật ký chi tiết; không chia xuống ngày (khóa "yyyy-mm-00") */
  const taiGoc = G.taiBV; const tinhGoc = G.tinhBV; G._tinhBVGoc = tinhGoc;
  if (taiGoc && tinhGoc) {
    G.taiBV = async (tu, den) => { const d = await taiGoc(tu, den); try { d._thang = ((await G.doc('BaoCaoGM', undefined, 2000)) || []).filter((r) => r['Loại'] === 'Số liệu cũ'); } catch (e) { d._thang = []; } return d; };
    const BV_K = { reuse: 'nuoc', comp: 'compost', nur: 'vuonuom', beach: 'racbien', harv: 'vigarden' };
    G.tinhBV = (d, tu, den) => { const out = tinhGoc(d, tu, den); const th = d._thang || []; if (!th.length) return out;
      for (let m = tu.slice(0, 7); m <= den.slice(0, 7); m = API.ngay(new Date(+m.slice(0, 4), +m.slice(5, 7), 1)).slice(0, 7)) {
        const a = m + '-01'; const b = API.ngay(new Date(+m.slice(0, 4), +m.slice(5, 7), 0)); if (a < tu || b > den) continue;
        Object.keys(BV_K).forEach((kp) => { const o = out[BV_K[kp]]; if (!o) return; const r = th.find((x) => x['Năm'] === m.slice(0, 4) && String(+x['Tháng']) === String(+m.slice(5, 7)) && x['Chỉ số'] === kp); if (!r || !(+r['Giá trị'] > 0)) return;
          const coCT = Object.keys(o.chuoi || {}).some((n) => n.slice(0, 7) === m && +o.chuoi[n] > 0); if (coCT) return;
          const v = +r['Giá trị']; o.so = (+o.so || 0) + v; o.chuoi = o.chuoi || {}; o.chuoi[m + '-00'] = v; if (Array.isArray(o.dong)) o.dong.push({ 'Ngày': m + '-01', 'Nguồn': 'Tổng tháng (nhập file)', 'Ghi chú': `Cả tháng ${+m.slice(5)}/${m.slice(0, 4)}, không chia theo ngày`, [(o.cot || [])[1] || 'Giá trị']: v });
          if (kp === 'reuse' && o.tong != null) o.phu = `Tái sử dụng ${G.so(o.so, 0)} m³ (gồm tổng tháng đã nhập) · Tổng tưới ${G.so(o.tong, 0)} m³`; }); }
      return out; };
  }
})();
