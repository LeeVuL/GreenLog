/* GreenLog 0.15.0 · 10/12/2026 · Danh mục vật tư (20 dòng) + CÔNG THỨC PHA duyệt một lần
   - VatTuDanhMuc: tên nguồn, quy cách (chỉ là bao bì, KHÔNG phải liều), trạng thái (Đang dùng / Chờ xác minh) → nhập vào danh mục thuốc, phân.
   - CongThucPha (mỗi dòng 1 thành phần): Mã CT + Phiên bản, nhóm cây, vấn đề, phương thức, cơ sở tính (Theo bình + dung tích chuẩn / Theo diện tích),
     định lượng + đơn vị theo mã vật tư, nguồn đối chiếu, trạng thái duyệt. Chỉ "Đã duyệt" mới gợi ý. Mỗi thuốc luân phiên là MỘT phương án riêng;
     nhiều thuốc trong cùng công thức chỉ khi đúng tổ hợp đó đã duyệt.
   - Khối ghi tại hiện trường: chọn phương án → dung tích bình, số bình đầy, lít bình cuối (hoặc diện tích) → tổng nước, lượng từng vật tư; sửa được lượng thực dùng.
   - Nhật ký lưu phiên bản công thức, định lượng, nước thực pha, lượng theo công thức và lượng thực dùng; sửa công thức sau này không đổi số cũ.
   - Thêm vị trí cho lượt đã ghi: chỉ chia lại, tổng bình và tổng thuốc giữ nguyên. */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; if (!API || !G) return;
  const { esc, chay, bao } = G;
  Object.assign(API.BANG, { VatTuDanhMuc: ['phunbon', 3] });
  const so = (x, n) => G.so(Math.round((+x || 0) * 1000) / 1000, n == null ? 2 : n);
  const num = (v) => +String(v == null ? '' : v).replace(',', '.') || 0;
  const hn = () => API.ngay();
  const laTBP = () => G.laAnhVu && G.laAnhVu();
  const chuan = (s) => String(s || '').toLowerCase().replace(/®|™/g, '').replace(/\s+/g, '').trim();
  const DV = ['mL', 'L', 'g', 'kg'];
  const dvChuan = (d) => { const x = String(d || '').trim(); return /^ml$/i.test(x) ? 'mL' : /^l$|^lít$/i.test(x) ? 'L' : /^kg$/i.test(x) ? 'kg' : /^g$/i.test(x) ? 'g' : x; };
  const NGUON_BANG = 'Bảng vật tư Mövenpick Phú Quốc gửi 10/12/2026';

  /* ================= 20 dòng nguồn ================= */
  const VT20 = [
    // [STT nguồn, nhóm, tên nguồn, quy cách SL, ĐV, bao bì, mã (dùng lại TP… hoặc mới VTM-…), kết quả, tên hiển thị, ghi chú]
    ['PB01', 'Phân bón', 'VITAMIN B1 GROWMORE', 1, 'L', 'chai', 'TP04', 'Dùng lại', 'Vitamin B1 Growmore', 'Trùng TP04 "Vitamin B1 GrowMore" (cùng sản phẩm, nhóm phân bón lá sinh học)'],
    ['T01', 'Thuốc BVTV', 'DECIS REPEL 2.5EC', 500, 'mL', 'chai', 'TP06', 'Dùng lại', 'Decis Repel 2.5EC', 'Trùng TP06 (cùng hàm lượng 2.5, dạng EC)'],
    ['T02', 'Thuốc BVTV', 'Benevia 100 OD', 50, 'mL', 'chai', 'VTM-T02', 'Thêm mới', 'Benevia 100OD', ''],
    ['T03', 'Thuốc BVTV', 'Reasgant 5WG (Reasgant 3.6EC)', 450, 'mL', 'chai', 'VTM-T03', 'Chờ xác minh', 'Reasgant 5WG (Reasgant 3.6EC)', 'Nguồn ghi cả 5WG và 3.6EC, quy cách mL hợp với EC. Chờ đối chiếu nhãn. Không gộp với "Reasgant 3.6EC" trong thư viện.'],
    ['T04', 'Thuốc BVTV', 'KARATE 2.5EC', 250, 'mL', 'chai', 'VTM-T04', 'Thêm mới', 'Karate 2.5EC', 'Nhật ký cũ có ghi tay "Karate" (không mã) — giữ nguyên lịch sử'],
    ['T05', 'Thuốc BVTV', 'Marshal 200Sc', 500, 'mL', 'chai', 'VTM-T05', 'Thêm mới', 'Marshal 200SC', ''],
    ['T06', 'Thuốc BVTV', 'Movento 150OD', 100, 'mL', 'chai', 'TP07', 'Dùng lại', 'Movento 150OD', 'Trùng TP07 (150, OD)'],
    ['T07', 'Thuốc BVTV', 'RADIANT 60SC', 15, 'mL', 'gói', 'TP11', 'Dùng lại', 'Radiant 60SC', 'Trùng TP11 (60, SC)'],
    ['T08', 'Thuốc BVTV', 'Virtako 40WG', 4.5, 'g', 'gói', 'VTM-T08', 'Thêm mới', 'Virtako 40WG', 'Trước đây chỉ có tên trong thư viện dịch hại (chưa có mã)'],
    ['T09', 'Thuốc BVTV', 'Excel Basa 50Ec', 450, 'mL', 'chai', 'VTM-T09', 'Thêm mới', 'Excel Basa 50EC', ''],
    ['T10', 'Thuốc BVTV', 'Tasieu 1.9 Ec', 450, 'mL', 'chai', 'VTM-T10', 'Thêm mới', 'Tasieu 1.9EC', ''],
    ['T11', 'Thuốc BVTV', 'Amistar Top® 325SC', 250, 'mL', 'chai', 'VTM-T11', 'Thêm mới', 'Amistar Top 325SC', 'Trước đây chỉ có tên trong thư viện dịch hại (chưa có mã)'],
    ['T12', 'Thuốc BVTV', 'Ridomil Gold® 68WG', 1, 'kg', 'gói', 'VTM-T12', 'Thêm mới', 'Ridomil Gold 68WG', 'Trước đây chỉ có tên trong thư viện dịch hại (chưa có mã)'],
    ['T13', 'Thuốc BVTV', 'Antracol 70WP', 1, 'kg', 'gói', 'VTM-T13', 'Thêm mới', 'Antracol 70WP', 'Trước đây chỉ có tên trong thư viện dịch hại (chưa có mã)'],
    ['T14', 'Thuốc BVTV', 'Confidon 200SL', 100, 'mL', 'chai', 'VTM-T14', 'Thêm mới', 'Confidon 200SL', ''],
    ['T15', 'Thuốc BVTV', 'Nilmite 550SC', 100, 'mL', 'chai', 'VTM-T15', 'Thêm mới', 'Nilmite 550SC', ''],
    ['T16', 'Thuốc BVTV', 'Thần Hổ', 100, 'mL', 'chai', 'TP16', 'Dùng lại', 'Thần Hổ', 'Trùng TP16 "Chất Lưu Dẫn Thần Hổ" (phụ gia bám dính) — chọn được và ghi lượng thực dùng'],
    ['T17', 'Thuốc BVTV', 'Thuốc trừ ốc Tocbait 60AB', 1, 'kg', 'gói', 'VTM-T17', 'Chờ xác minh', 'Tocbait 60AB (trừ ốc)', 'Gần giống TP15 "Tox Bait (bả ốc)" nhưng chưa xác minh là cùng sản phẩm — không nối'],
    ['T18', 'Thuốc BVTV', 'Sieugon 85 GR', 1, 'kg', 'gói', 'VTM-T18', 'Thêm mới', 'Sieugon 85GR', 'Dạng hạt (GR): chưa xác minh cách dùng'],
    ['T19', 'Thuốc BVTV', 'Newco 500SL', 1, 'L', 'chai', 'VTM-T19', 'Thêm mới', 'Newco 500SL', ''],
  ];
  /* cách ly: chỉ lấy số đã có sẵn trong GreenLog cho 4 thuốc thư viện (v0.4.11); thuốc khác để trống = "chưa có thông tin" */
  const CL_CO = { 'VTM-T08': 7, 'VTM-T11': 7, 'VTM-T12': 7, 'VTM-T13': 7 };

  /* ================= công thức (kế thừa bảng đang vận hành + ứng viên chờ duyệt) ================= */
  const KE_THUA = 'Kế thừa bảng Dịch hại – Thuốc và Liều pha 16L đang vận hành (trước 10/12/2026)';
  const TV = 'Thư viện dịch hại GreenLog 0.4.11 (liều thường dùng) — CHƯA đối chiếu nhãn sản phẩm';
  const ct = (ma, ten, loai, vd, tp, o) => Object.assign({ ma, ten, loai, nhom: 'Tất cả', vd, pt: 'Phun ướt đều tán, cả mặt dưới lá', coso: 'Theo bình', V0: 16, A0: '', tp, nguon: KE_THUA, tt: 'Đã duyệt', ghi: '' }, o || {});
  const CT_SEED = [
    ct('CT-RS-01', 'Rệp sáp · Movento', 'Phun thuốc', 'Rệp sáp', [['TP07', 16, 'mL']], { ghi: 'Phun lại sau 10–14 ngày' }),
    ct('CT-RS-02', 'Rệp sáp · Closer (luân phiên)', 'Phun thuốc', 'Rệp sáp', [['TP13', 4, 'g']]),
    ct('CT-RS-03', 'Rệp sáp · Movento + Thần Hổ (pha chung)', 'Phun thuốc', 'Rệp sáp', [['TP07', 16, 'mL'], ['TP16', 5, 'mL']], { tt: 'Chờ duyệt', ghi: 'Bảng cũ ghi "+ Thần Hổ 5 ml" ở cột ghi chú: tổ hợp pha chung cần anh duyệt riêng' }),
    ct('CT-RM-01', 'Rệp muội · Closer', 'Phun thuốc', 'Rệp muội', [['TP13', 3, 'g']]),
    ct('CT-RM-02', 'Rệp muội · Movento (luân phiên)', 'Phun thuốc', 'Rệp muội', [['TP07', 16, 'mL']]),
    ct('CT-BT-01', 'Bọ trĩ · Radiant', 'Phun thuốc', 'Bọ trĩ', [['TP11', 15, 'mL']]),
    ct('CT-BT-02', 'Bọ trĩ · Minecto Star (luân phiên)', 'Phun thuốc', 'Bọ trĩ', [['TP12', 16, 'g']], { tt: 'Thiếu căn cứ', ghi: 'Hai nguồn lệch: bảng dịch hại ghi 16 g/bình 16 L, bảng liều ghi "gói 25 g pha bình 25 L" — cần đối chiếu nhãn' }),
    ct('CT-SAL-01', 'Sâu ăn lá · Prevathon', 'Phun thuốc', 'Sâu ăn lá', [['TP10', 15, 'mL']]),
    ct('CT-SAL-02', 'Sâu ăn lá · Decis (luân phiên)', 'Phun thuốc', 'Sâu ăn lá', [['TP06', 12, 'mL']], { nhom: 'Tất cả trừ Thủy sinh', ghi: 'Không dùng gần hồ cá, hồ thủy sinh' }),
    ct('CT-SDT-01', 'Sâu đục thân · Prevathon', 'Phun thuốc', 'Sâu đục thân', [['TP10', 15, 'mL']], { ghi: 'Cắt bỏ cành bị đục' }),
    ct('CT-SDT-02', 'Sâu đục thân · Virtako', 'Phun thuốc', 'Sâu đục thân', [['VTM-T08', 3, 'g']], { nguon: TV, tt: 'Chờ duyệt', ghi: 'Liều lấy từ thư viện, cần đối chiếu nhãn Virtako 40WG' }),
    ct('CT-KIEN-01', 'Kiến · Decis', 'Phun thuốc', 'Kiến', [['TP06', 12, 'mL']], { nhom: 'Tất cả trừ Thủy sinh', pt: 'Phun tán hoặc phun đường kiến, tổ kiến', ghi: 'Không dùng gần hồ cá, hồ thủy sinh' }),
    ct('CT-OC-01', 'Ốc sên · Tox Bait (rải bả)', 'Phun thuốc', 'Ốc sên', [['TP15', 1.5, 'g']], { pt: 'Rải bả quanh gốc, chiều mát (không pha)', coso: 'Theo diện tích', V0: '', A0: 1, tt: 'Thiếu căn cứ', ghi: 'Bảng cũ ghi khoảng 1–2 g/m²: anh chọn 1 định lượng cụ thể rồi duyệt' }),
    ct('CT-TR-01', 'Thối rễ · Aliette', 'Phun thuốc', 'Bệnh thối rễ', [['TP08', 40, 'g']], { pt: 'Phun ướt lá và/hoặc tưới quanh gốc theo tán', ghi: 'Giảm tưới, thoát nước' }),
    ct('CT-TR-02', 'Thối rễ · Vaniva (khi có tuyến trùng)', 'Phun thuốc', 'Bệnh thối rễ', [['TP14', '', 'g']], { pt: 'Tưới gốc', tt: 'Thiếu căn cứ', ghi: 'Liều "theo nhãn trên gói": chưa có định lượng' }),
    ct('CT-TR-03', 'Thối rễ · Ridomil Gold', 'Phun thuốc', 'Bệnh thối rễ', [['VTM-T12', 40, 'g']], { pt: 'Tưới gốc', nguon: TV, tt: 'Chờ duyệt' }),
    ct('CT-DL-01', 'Đốm lá · Paramax', 'Phun thuốc', 'Bệnh đốm lá', [['TP09', 16, 'mL']], { ghi: 'Cắt lá bệnh' }),
    ct('CT-DL-02', 'Đốm lá · Amistar Top', 'Phun thuốc', 'Bệnh đốm lá', [['VTM-T11', 10, 'mL']], { nguon: TV, tt: 'Chờ duyệt' }),
    ct('CT-TT-01', 'Thán thư · Paramax', 'Phun thuốc', 'Thán thư', [['TP09', 16, 'mL']]),
    ct('CT-TT-02', 'Thán thư · Amistar Top', 'Phun thuốc', 'Thán thư', [['VTM-T11', 10, 'mL']], { nguon: TV, tt: 'Chờ duyệt' }),
    ct('CT-TT-03', 'Thán thư · Antracol', 'Phun thuốc', 'Thán thư', [['VTM-T13', 40, 'g']], { nguon: TV, tt: 'Chờ duyệt' }),
    ct('CT-PT-01', 'Phấn trắng · Paramax', 'Phun thuốc', 'Nấm phấn trắng', [['TP09', 16, 'mL']]),
    ct('CT-CL-01', 'Cháy lá do nấm · Paramax', 'Phun thuốc', 'Cháy lá', [['TP09', 16, 'mL']], { ghi: 'Do nấm' }),
    ct('CT-CL-02', 'Cháy lá do vi khuẩn · Aliette', 'Phun thuốc', 'Cháy lá', [['TP08', 40, 'g']], { ghi: 'Do vi khuẩn. Kiểm tra cả nắng gắt, mặn, phân quá liều' }),
    ct('CT-LA-01', 'Phục hồi · Atonik', 'Phun phân bón lá', 'Phục hồi, kích thích', [['TP03', 10, 'mL']], { ghi: '7–10 ngày/lần khi cây yếu, mới trồng' }),
    ct('CT-LA-02', 'Kích rễ · N3M phun lá', 'Phun phân bón lá', 'Kích rễ', [['TP05', 16, 'g']], { ghi: 'Phun lá khi ra đọt' }),
    ct('CT-LA-03', 'Kích rễ · Vitamin B1 Growmore', 'Phun phân bón lá', 'Kích rễ', [['TP04', '', 'mL']], { tt: 'Thiếu căn cứ', ghi: 'Bảng cũ ghi khoảng 20–40 ml: anh chọn 1 định lượng cụ thể rồi duyệt' }),
  ];

  /* ================= nạp danh mục ================= */
  G.VT20 = VT20; G.CT_SEED = CT_SEED;
  let vtRows = null; let ctRows = null;
  /* đọc mới nhất từ máy chủ (không dùng bản lưu trên máy) khi cần kiểm tra trùng hoặc sau khi sửa */
  const docMoi = async (bang, gioiHan, moi) => { try { const r = await API.goi('docNhieu', { ds: [{ bang, gioiHan, moi: moi || undefined }] }); return r[bang] || []; } catch (e) { return []; } };
  const GOP_TT = { 'ĐX261212-LRRK': 'VTM-T08', 'TPX-abamectin': 'VTM-T03', 'VTM-T17': 'TP15', 'TPX-toxbait': 'TP15' }; const TEN_DUNG = { TP15: 'Tocbait 60AB (trừ ốc)' }; G.GOP_TT = GOP_TT;
  G.vtNap = async (ep) => {
    if (!vtRows || ep) vtRows = await docMoi('VatTuDanhMuc', 2000, !!ep);
    const ds = S.dm.thuoc = S.dm.thuoc || [];
    vtRows.forEach((r) => { const ma = r['Mã vật tư']; if (!ma) return; let t = ds.find((x) => x.ma === ma);
      const qc = { sl: num(r['Quy cách SL']), dv: dvChuan(r['Quy cách ĐV']), bao: r['Bao bì'] || '', chu: r['Quy cách'] || '' };
      if (!t) { t = { ma, ten: r['Tên'], tenNgan: r['Tên'], nhom: (r['Loại'] === 'Phân bón' ? 'Phân bón' : 'Thuốc bảo vệ thực vật') + (r['Ghi chú'] ? '' : ''), dvt: r['Bao bì'] ? r['Bao bì'][0].toUpperCase() + r['Bao bì'].slice(1) : '',
        cachLy: r['Cách ly (ngày)'] === '' || r['Cách ly (ngày)'] == null ? null : +r['Cách ly (ngày)'], lieu16: '', khongPha: '', moi: true }; ds.push(t); }
      t.tenNguon = r['Tên nguồn']; t.quyCach = [...new Map([...(t.quyCach || []), qc].map((q) => [q.sl + q.dv + q.bao, q])).values()];
      t.ttXM = r['Trạng thái'] || 'Đang dùng'; if (t.moi) t.tt = t.ttXM === 'Đang dùng' ? 'Đang dùng' : 'Chờ xác minh'; t.loaiVT = r['Loại']; });
    /* tên chỉ có trong thư viện (TPX-…) nằm trong dòng nguồn đang chờ xác minh (VD "Reasgant 3.6EC") → cũng chờ xác minh, không thành sản phẩm hoạt động thứ hai */
    vtRows.filter((r) => r['Trạng thái'] === 'Chờ xác minh').forEach((r) => ds.forEach((t) => { if (String(t.ma).startsWith('TPX-') && chuan(r['Tên nguồn']).includes(chuan(t.ten))) { t.tt = 'Chờ xác minh'; t.choXM = r['Mã vật tư']; } }));
    /* 26/12/2026 (Trưởng bộ phận): Tox Bait = Tocbait 60AB → giữ TP15, đổi tên đúng; bỏ dòng trùng Vitarko 40WG (gõ sai, trùng Virtako 40WG), Reasgant 3.6EC (trùng Reasgant 5WG), Tocbait mã mới */
    ds.forEach((t) => { const ten = TEN_DUNG[t.ma]; if (ten && t.ten !== ten) { t.tenKhac = [t.ten, t.tenNgan].filter(Boolean); t.ten = ten; t.tenNgan = ten; } });
    const gop = GOP_TT; const den = (ma) => ds.find((y) => y.ma === gop[ma]);
    ds.forEach((t) => { const y = gop[t.ma] && den(t.ma); if (y) { (y.quyCach = y.quyCach || []).push(...(t.quyCach || [])); if (t.kho === 'Có trong kho' && !y.kho) y.kho = t.kho; } });
    /* bỏ dòng tự sinh từ thư viện (TPX-…) nếu đã có mã thật cùng tên (hoặc tên thật chứa tên thư viện, tên cũ) */
    S.dm.thuoc = ds.filter((t) => !(gop[t.ma] && den(t.ma)) && !(String(t.ma).startsWith('TPX-') && ds.some((y) => y !== t && !String(y.ma).startsWith('TPX-') && !gop[y.ma] && (chuan(y.ten) === chuan(t.ten) || chuan(y.ten).includes(chuan(t.ten)) || (y.tenKhac || []).some((a) => chuan(a) === chuan(t.ten))))));
    return vtRows; };
  G.ctNap = async (ep) => { if (!ctRows || ep) ctRows = await docMoi('CongThucPha', 3000, !!ep); return ctRows; };
  const thuocMa = (ma) => (S.dm.thuoc || []).find((t) => t.ma === (GOP_TT[ma] || ma));
  const conDung = (t) => t && t.tt !== 'Ngưng dùng' && t.tt !== 'Chờ xác minh';
  /* gom thành phần thành công thức, chỉ phiên bản mới nhất của mỗi mã */
  G.ctDS = () => { const o = {}; (ctRows || []).forEach((r) => { const ma = r['Mã CT']; if (!ma) return; const pb = +r['Phiên bản'] || 1;
      const k = ma + '#' + pb; const c = o[k] = o[k] || { ma, pb, ten: r['Tên công thức'], loai: r['Loại'] || 'Phun thuốc', nhom: r['Nhóm cây'] || 'Tất cả', vd: r['Vấn đề'] || '', pt: r['Phương thức'] || '',
        coso: r['Cơ sở tính'] || 'Theo bình', V0: num(r['Dung tích bình chuẩn (L)']) || (r['Cơ sở tính'] ? 0 : 16), A0: num(r['Diện tích chuẩn (m²)']), nguon: r['Nguồn đối chiếu'] || '',
        tt: r['Trạng thái duyệt'] || (r['Đang dùng'] === 'Không' ? 'Ngưng' : 'Chờ duyệt'), nguoiDuyet: r['Người duyệt'] || '', lucDuyet: r['Lúc duyệt'] || '', ghi: r['Ghi chú'] || '', tp: [], cu: !r['Trạng thái duyệt'] };
      c.tp.push({ stt: +r['STT'] || c.tp.length + 1, ma: r['Mã vật tư'] || ((S.dm.thuoc || []).find((t) => chuan(t.tenNgan || t.ten) === chuan(r['Sản phẩm']) || chuan(t.ten) === chuan(r['Sản phẩm'])) || {}).ma || '', ten: r['Sản phẩm'], dl: r['Định lượng'] !== undefined && r['Định lượng'] !== '' ? num(r['Định lượng']) : num(r['Liều / bình']), dv: dvChuan(r['ĐVT']) }); });
    const moiNhat = {}; Object.values(o).forEach((c) => { c.tp.sort((a, b) => a.stt - b.stt); if (!moiNhat[c.ma] || moiNhat[c.ma].pb < c.pb) moiNhat[c.ma] = c; });
    return { tat: Object.values(o), moi: Object.values(moiNhat) }; };
  /* kiểm tra một công thức đủ dữ liệu để tự tính */
  G.ctThieu = (c) => { const t = []; if (!c.tp.length) t.push('chưa có thành phần');
    c.tp.forEach((x) => { if (!x.ma || !thuocMa(x.ma)) t.push(`${x.ten || '?'}: chưa nối mã vật tư`); else if (!conDung(thuocMa(x.ma))) t.push(`${x.ten}: vật tư chờ xác minh`); if (!(x.dl > 0)) t.push(`${x.ten}: chưa có định lượng`); if (!DV.includes(x.dv)) t.push(`${x.ten}: đơn vị "${x.dv}" chưa chuẩn`); });
    if (c.coso === 'Theo bình' && !(c.V0 > 0)) t.push('chưa ghi dung tích bình chuẩn'); if (c.coso === 'Theo diện tích' && !(c.A0 > 0)) t.push('chưa ghi diện tích chuẩn');
    if (!String(c.nguon).trim()) t.push('chưa có nguồn đối chiếu'); return t; };
  const hopNhom = (c, nhom) => { const n = String(c.nhom || 'Tất cả'); if (!nhom) return true; const tru = (n.match(/trừ (.+)$/) || [])[1]; if (tru && tru.split(/,\s*/).includes(nhom)) return false; return /^Tất cả/.test(n) || n.split(/,\s*/).includes(nhom); };
  /* phương án dùng được ngay: đã duyệt, đủ dữ liệu, đúng loại, nhóm cây, vấn đề */
  G.ctPhuongAn = (loai, nhom, vd) => G.ctDS().moi.filter((c) => c.tt === 'Đã duyệt' && c.loai === loai && hopNhom(c, nhom) && (!vd || c.vd === vd) && !G.ctThieu(c).length);
  /* danh sách vấn đề: như hiện nay (bảng Dịch hại – Thuốc) + vấn đề có công thức */
  G.ctVanDe = (loai) => [...new Set((loai === 'Phun thuốc' ? (S.dm.dhThuoc || []).map((x) => x.dh) : []).concat(G.ctDS().moi.filter((c) => c.loai === loai).map((c) => c.vd)).filter(Boolean))];

  /* ====== danh mục: vật tư chờ xác minh không có trong ô chọn ====== */
  const chon0 = G.chonThuoc; if (chon0) G.chonThuoc = (...a) => { const all = S.dm.thuoc; S.dm.thuoc = (all || []).filter((t) => t.tt !== 'Chờ xác minh'); try { return chon0(...a); } finally { S.dm.thuoc = all; } };
  const bs = G.boSungDM; G.boSungDM = async (...a) => { const r = bs ? await bs(...a) : undefined; try { await G.vtNap(); await G.ctNap(); } catch (e) { /* bỏ qua */ } return r; };
  setTimeout(() => { if (S.dm && S.dm.thuoc) { G.vtNap().catch(() => {}); G.ctNap().catch(() => {}); } }, 4000);

  /* ================= cập nhật danh mục + công thức (chạy lại không tạo trùng) ================= */
  G.vtCapNhat = async () => {
    if (!laTBP()) throw new Error('Chỉ Trưởng bộ phận cập nhật danh mục');
    const da = await G.vtNap(true); const daCT = await G.ctNap(true); let them = 0; let themCT = 0;
    for (const v of VT20) { if (da.some((r) => r['Mã vật tư'] === v[6] && r['STT nguồn'] === v[0])) continue;
      await API.goi('ghi', { bang: 'VatTuDanhMuc', imLang: true, dong: { 'Mã vật tư': v[6], 'STT nguồn': v[0], 'Loại': v[1], 'Tên nguồn': v[2], 'Tên': v[8], 'Quy cách SL': v[3], 'Quy cách ĐV': v[4], 'Bao bì': v[5], 'Quy cách': `${String(v[3]).replace('.', ',')} ${v[4]}/${v[5]}`,
        'Kết quả đối chiếu': v[7], 'Trạng thái': v[7] === 'Chờ xác minh' ? 'Chờ xác minh' : 'Đang dùng', 'Cách ly (ngày)': CL_CO[v[6]] ?? '', 'Nguồn': NGUON_BANG, 'Ghi chú': v[9], 'Người cập nhật': S.u.ten, 'Lúc cập nhật': API.bayGio() } }); them++; }
    for (const c of CT_SEED) { if (daCT.some((r) => r['Mã CT'] === c.ma)) continue;
      await API.goi('ghiNhieu', { bang: 'CongThucPha', imLang: true, dong: c.tp.map((x, i) => { const t = thuocMa(x[0]) || {}; return { 'Mã CT': c.ma, 'Phiên bản': 1, 'STT': i + 1, 'Tên công thức': c.ten, 'Loại': c.loai, 'Nhóm cây': c.nhom, 'Vấn đề': c.vd, 'Phương thức': c.pt,
        'Cơ sở tính': c.coso, 'Dung tích bình chuẩn (L)': c.V0, 'Diện tích chuẩn (m²)': c.A0, 'Mã vật tư': x[0], 'Sản phẩm': t.tenNgan || t.ten || x[0], 'Định lượng': x[1], 'Liều / bình': c.coso === 'Theo bình' ? x[1] : '', 'ĐVT': x[2],
        'Nguồn đối chiếu': c.nguon, 'Trạng thái duyệt': c.tt, 'Người duyệt': c.tt === 'Đã duyệt' ? 'Kế thừa bảng đang vận hành' : '', 'Lúc duyệt': c.tt === 'Đã duyệt' ? API.bayGio() : '', 'Ghi chú': c.ghi, 'Đang dùng': c.tt === 'Đã duyệt' ? 'Có' : 'Không' }; }) }); themCT++; }
    await G.vtNap(true); await G.ctNap(true); return { them, themCT };
  };

  /* ================= KHỐI GHI TẠI HIỆN TRƯỜNG ================= */
  /* trạng thái lưu trên phần tử; html(viec/nhóm) → gan(el) → doc(el) */
  const LS_V = 'pb15_V'; const LS_CT = 'pb15_ct_';
  G.ktct = {
    html: (key, nhom, loai, n, vd0) => `<div class="the pb47 ktct" data-viec="${esc(key)}" data-ktct="1" data-nhom="${esc(nhom || '')}" data-loai="${esc(loai || 'Phun thuốc')}" data-vd="${esc(vd0 || '')}" style="background:#F4F8EC;border-color:#CFE0B4;margin:10px 0">
      <b>${loai === 'Phun phân bón lá' ? '🍃 Phân bón lá đã phun' : '🧴 Thuốc đã phun'}</b> <span class="mo">· ${n ? n + ' vị trí · ' : ''}chọn phương án đã duyệt, nhập số bình${n ? ', app chia đều vào nhật ký từng vị trí' : ''}</span><div class="ktct-noi"></div></div>`,
    gan: (el) => { if (el.dataset.ganKT) return; el.dataset.ganKT = 1; const loai = el.dataset.loai; const st = el._st = { loai, nhom: el.dataset.nhom, vd: el.dataset.vd || '', ct: null, tu: false, tp: [], V: num(API.LS.get(LS_V, '')) || 0, n: '', r: '', A: '', thuc: {}, ko: false };
      const cu = API.LS.get(LS_CT + (el.dataset.viec || loai), null); if (cu && !st.vd) st.vd = cu.vd || '';
      const ve = () => {
        const vds = G.ctVanDe(loai); const pa = G.ctPhuongAn(loai, st.nhom, st.vd || (loai === 'Phun thuốc' ? '__' : ''));
        if (!st.ct && !st.tu && cu && pa.some((c) => c.ma === cu.ma)) st.ct = pa.find((c) => c.ma === cu.ma);
        if (st.ct && !pa.some((c) => c.ma === st.ct.ma && c.pb === st.ct.pb)) st.ct = null;
        if (!st.ct && !st.tu && pa.length === 1) st.ct = pa[0];
        const c = st.ct; const V0 = c ? c.V0 : 0; if (!st.V) st.V = V0 || 16;
        const theoBinh = !c || c.coso === 'Theo bình'; const W = theoBinh ? num(st.n) * num(st.V) + num(st.r) : 0;
        const dsTP = c ? c.tp.map((x) => { const t = thuocMa(x.ma); const tinh = theoBinh ? x.dl * W / c.V0 : x.dl * num(st.A) / c.A0; return { ma: x.ma, ten: t.tenNgan || t.ten, dl: x.dl, dv: x.dv, tinh: Math.round(tinh * 1000) / 1000, t }; })
          : st.tp.map((x) => { const tinh = num(x.dl) * (num(st.n) + (num(st.V) ? num(st.r) / num(st.V) : 0)); return { ma: x.t.ma, ten: x.t.tenNgan || x.t.ten, dl: num(x.dl), dv: x.dv, tinh: Math.round(tinh * 1000) / 1000, t: x.t, tay: true }; });
        st._ds = dsTP; st._W = W;
        const g = loai === 'Phun thuốc' && st.vd ? (S.dm.dhThuoc || []).find((x) => x.dh === st.vd) : null;
        const clThieu = dsTP.filter((x) => x.t && (x.t.cachLy == null || x.t.cachLy === '')).map((x) => x.ten);
        el.querySelector('.ktct-noi').innerHTML = st.ko ? '<p class="mo">Lượt này không dùng thuốc, phân.</p>' : `
          ${loai === 'Phun thuốc' ? (() => { const co = vds.filter((v) => G.ctPhuongAn(loai, st.nhom, v).length); const khac = vds.filter((v) => !co.includes(v)); const hien = st.vdKhac ? co.concat(khac) : co.concat(khac.filter((v) => v === st.vd));
            return `<div class="mo" style="margin-top:8px">Vấn đề</div><div class="chon boc" style="margin:4px 0">${hien.map((v) => `<button type="button" data-vd="${esc(v)}" class="${st.vd === v ? 'dang' : ''}">${esc(v)}</button>`).join('')}${khac.length && !st.vdKhac ? '<button type="button" data-vdk="1">＋ Vấn đề khác</button>' : ''}</div>`; })() : ''}
          ${st.vd || loai !== 'Phun thuốc' ? (pa.length ? `<div class="mo" style="margin-top:6px">Phương án đã duyệt · chọn 1</div>${pa.map((p, i) => `<button type="button" class="nut rong ${c && c.ma === p.ma ? 'chinh' : ''}" data-pa="${i}" style="text-align:left;margin-top:6px;display:block">
              <b>Phương án ${i + 1}: ${esc(p.ten)}</b><div class="mo" style="${c && c.ma === p.ma ? 'color:inherit' : ''}">${p.tp.map((x) => `${esc((thuocMa(x.ma) || {}).tenNgan || x.ten)} ${so(p.coso === 'Theo bình' && p.V0 > 0 ? Math.round(x.dl * 20 / p.V0 * 100) / 100 : x.dl)} ${esc(x.dv)}`).join(' + ')} / ${p.coso === 'Theo bình' ? 'bình ' + (p.V0 > 0 ? '20' : so(p.V0)) + ' L' : so(p.A0) + ' m²'} · ${esc(p.pt)}${p.ghi && !/^ĐC \d/.test(p.ghi) ? ' · ' + esc(p.ghi) : ''}</div></button>`).join('')}`
            : `<div class="canh-bao" style="margin-top:6px">Chưa có gợi ý đã xác minh${g && g.ghi ? ' · ' + esc(g.ghi) : ''}.</div>`) : '<p class="mo">Chọn vấn đề để xem phương án.</p>'}
          <button type="button" class="nut nho rong" data-tu="1" style="margin-top:6px">${st.tu ? '↩ Dùng phương án đã duyệt' : '✍️ Không theo công thức (tự chọn vật tư)'}</button>
          ${st.tu ? `<div style="margin-top:6px">${st.tp.map((x, i) => `<div class="dong-sp"><b style="font-size:13px">${esc(x.t.tenNgan || x.t.ten)}</b><input type="number" step="any" inputmode="decimal" data-tl="${i}" value="${esc(x.dl)}" placeholder="lượng/bình"><button type="button" class="xx" data-tx="${i}">✕</button></div>
              <div class="chon boc" style="margin:-2px 0 8px">${DV.map((u) => `<button type="button" data-tu2="${i}" data-v="${u}" class="${x.dv === u ? 'dang' : ''}">${u}/bình</button>`).join('')}</div>`).join('')}<button type="button" class="nut nho" data-them="1">＋ Chọn vật tư</button><div class="mo">Quy cách chai, gói chỉ là bao bì, không điền thành liều.</div></div>` : ''}
          ${c || st.tu ? (theoBinh && !st.chiTiet ? `<label class="o" style="margin-top:8px"><span>Số bình ${so(st.V)} L đã phun</span><input type="number" step="0.5" min="0" inputmode="decimal" data-k="nb" value="${esc(st.nb != null ? st.nb : (num(st.n) + (num(st.V) ? num(st.r) / num(st.V) : 0)) || '')}" placeholder="VD: 3 hoặc 2,5"></label>
              <div class="the" style="background:#fff;margin:8px 0 0;padding:8px"><b>Tổng nước: ${so(W)} L</b> · ${dsTP.map((x) => `${esc(x.ten)} <b>${so(st.thuc[x.ma] != null ? st.thuc[x.ma] : x.tinh)} ${esc(x.dv)}</b>`).join(' + ')}
              ${clThieu.length ? `<div class="mo" style="color:var(--cam)">Chưa có thông tin cách ly: ${clThieu.map(esc).join(', ')}</div>` : ''}</div>
              <button type="button" class="nut nho" data-ctiet="1" style="margin-top:6px">✏️ Bình khác ${so(st.V)} L / chỉnh lượng thực dùng</button>` : `${theoBinh ? `<div class="hang" style="gap:8px;margin-top:8px;flex-wrap:wrap"><label class="o" style="margin:0;width:110px"><span>Dung tích bình (L)</span><input type="number" step="any" inputmode="decimal" data-k="V" value="${esc(st.V)}"></label>
              <label class="o" style="margin:0;width:110px"><span>Số bình đầy</span><input type="number" step="1" min="0" inputmode="numeric" data-k="n" value="${esc(st.n)}"></label>
              <label class="o" style="margin:0;width:130px"><span>Bình cuối chưa đầy (L)</span><input type="number" step="any" min="0" inputmode="decimal" data-k="r" value="${esc(st.r)}" placeholder="bỏ trống nếu đầy"></label></div>`
            : `<label class="o" style="margin-top:8px"><span>Diện tích thực hiện (m²)</span><input type="number" step="any" min="0" inputmode="decimal" data-k="A" value="${esc(st.A)}"></label>`}
            ${c && theoBinh && num(st.V) && num(st.V) !== c.V0 ? `<div class="mo">Công thức tính cho bình ${so(c.V0)} L; app quy đổi theo tổng nước thực pha.</div>` : ''}
            <div class="the" style="background:#fff;margin:8px 0 0;padding:8px">${theoBinh ? `<b>Tổng nước: ${so(W)} L</b>` : `<b>Diện tích: ${so(st.A)} m²</b>`}
              ${dsTP.map((x, i) => `<div class="hang" style="gap:6px;align-items:center;margin-top:4px"><div class="gian">${esc(x.ten)} <span class="mo">theo ${x.tay ? 'liều tự nhập' : 'công thức'}: ${so(x.tinh)} ${esc(x.dv)}</span></div>
                <label class="o" style="margin:0;width:120px"><span style="font-size:11px">Thực dùng (${esc(x.dv)})</span><input type="number" step="any" min="0" inputmode="decimal" data-th="${i}" value="${esc(st.thuc[x.ma] != null ? st.thuc[x.ma] : Math.round(x.tinh * 1000) / 1000)}"></label></div>`).join('')}
              ${clThieu.length ? `<div class="mo" style="color:var(--cam)">Chưa có thông tin cách ly: ${clThieu.map(esc).join(', ')}</div>` : ''}</div>${theoBinh && st.chiTiet ? '<button type="button" class="nut nho" data-ctiet="1" style="margin-top:6px">↩ Thu gọn</button>' : ''}`) : ''}`;
        el.querySelector('.ktct-noi').insertAdjacentHTML('beforeend', `<label class="hang" style="gap:6px;margin-top:6px"><input type="checkbox" data-ko="1" ${st.ko ? 'checked' : ''}> <span class="mo">Lượt này không dùng thuốc, phân</span></label>`);
      };
      el._ve = ve;
      el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !el.contains(b)) return;
        if (b.dataset.vd != null) { st.vd = b.dataset.vd; st.ct = null; st.thuc = {}; ve(); }
        else if (b.dataset.pa != null) { st.ct = G.ctPhuongAn(loai, st.nhom, st.vd || (loai === 'Phun thuốc' ? '__' : ''))[+b.dataset.pa]; st.tu = false; st.thuc = {}; if (st.ct.coso === 'Theo bình' && !num(API.LS.get(LS_V, ''))) st.V = st.ct.V0; ve(); }
        else if (b.dataset.vdk) { st.vdKhac = true; ve(); }
        else if (b.dataset.ctiet) { st.chiTiet = !st.chiTiet; st.nb = null; ve(); }
        else if (b.dataset.tu) { st.tu = !st.tu; st.ct = null; st.thuc = {}; ve(); }
        else if (b.dataset.them) { Promise.resolve(G.chonThuoc()).then((t) => { if (t && t.t) { st.tp.push({ t: t.t, dl: '', dv: 'mL' }); ve(); } }); }
        else if (b.dataset.tx != null) { st.tp.splice(+b.dataset.tx, 1); ve(); }
        else if (b.dataset.tu2 != null) { st.tp[+b.dataset.tu2].dv = b.dataset.v; ve(); } });
      el.addEventListener('change', (e) => { const x = e.target;
        if (x.dataset.ko) { st.ko = x.checked; ve(); return; }
        if (x.dataset.k === 'nb') { const v = num(x.value); st.nb = x.value; st.n = Math.floor(v); st.r = Math.round((v - Math.floor(v)) * num(st.V) * 100) / 100 || ''; st.thuc = {}; ve(); return; }
        if (x.dataset.k) { st[x.dataset.k] = x.value; if (x.dataset.k === 'V' && num(x.value)) API.LS.set(LS_V, num(x.value)); st.thuc = {}; ve(); return; }
        if (x.dataset.tl != null) { st.tp[+x.dataset.tl].dl = x.value; st.thuc = {}; ve(); return; }
        if (x.dataset.th != null) { const it = st._ds[+x.dataset.th]; st.thuc[it.ma] = x.value; } });
      ve(); },
    doc: (el) => { const st = el._st; if (!st) return null; const viec = el.dataset.viec; if (st.ko) return { ko: true, viec };
      const c = st.ct; if (!c && !st.tu) throw new Error(st.vd || el.dataset.loai !== 'Phun thuốc' ? 'Chọn 1 phương án, hoặc bấm "Không theo công thức"' : 'Chọn vấn đề và phương án thuốc');
      if (st.tu && !st.tp.length) throw new Error('Chọn vật tư đã dùng'); if (st.tu && st.tp.some((x) => !(num(x.dl) > 0))) throw new Error('Nhập lượng mỗi bình cho từng vật tư');
      const theoBinh = !c || c.coso === 'Theo bình'; const V = num(st.V); const n = num(st.n); const r = num(st.r);
      if (theoBinh) { if (!(V > 0)) throw new Error('Nhập dung tích bình'); if (!(n > 0 || r > 0)) throw new Error('Nhập số bình đã phun'); if (Math.floor(n) !== n || n < 0) throw new Error('Số bình đầy là số nguyên'); if (r && r >= V) throw new Error('Bình cuối chưa đầy phải ít hơn ' + so(V) + ' L'); }
      else if (!(num(st.A) > 0)) throw new Error('Nhập diện tích thực hiện');
      const ds = st._ds.map((x) => { const thuc = st.thuc[x.ma] != null && st.thuc[x.ma] !== '' ? num(st.thuc[x.ma]) : x.tinh; if (!(thuc > 0)) throw new Error('Nhập lượng thực dùng của ' + x.ten);
        return { sp: x.ten, ma: x.ma, lieu: theoBinh ? (V ? Math.round(x.tinh / ((n * V + r) / V) * 1000) / 1000 : x.dl) : '', dvt: x.dv, tong: thuc, tinh: x.tinh, dl: x.dl, coso: c ? c.coso : 'Tự nhập theo bình', cachLy: x.t ? x.t.cachLy : null }; });
      const binh = theoBinh ? Math.round((n + (V ? r / V : 0)) * 100) / 100 : '';
      API.LS.set(LS_CT + (viec || st.loai), c ? { ma: c.ma, vd: st.vd } : { vd: st.vd });
      return { viec, bon: false, ds, binh, sp: ds.map((x) => x.sp).join(' + '), cachLy: Math.max(0, ...ds.map((a) => +a.cachLy || 0)), loai: st.loai, vd: st.vd,
        ct: c ? { ma: c.ma, pb: c.pb, ten: c.ten, coso: c.coso, V0: c.V0, A0: c.A0 } : null, V: theoBinh ? V : '', n: theoBinh ? n : '', r: theoBinh ? r : '', W: theoBinh ? n * V + r : '', A: theoBinh ? '' : num(st.A), doiThuoc: !c }; },
  };

  /* ================= THÊM VỊ TRÍ CHO LƯỢT ĐÃ GHI (chỉ chia lại, không cộng thuốc) ================= */
  const LP = 'Loại (Phun thuốc/Phun phân bón lá/Bón gốc)';
  G.pbThemVT = async (maNK) => {
    const d = await API.goi('docNhieu', { ds: [{ bang: 'NhatKyPhunBon', gioiHan: 3000, moi: true }, { bang: 'NhatKyPhunBonChiTiet', gioiHan: 8000, moi: true }] });
    const goc = (d.NhatKyPhunBon || []).find((r) => r['Mã NK'] === maNK); if (!goc) throw new Error('Không tìm thấy lượt ' + maNK);
    if (!laTBP() && goc['Người ghi'] && goc['Người ghi'] !== S.u.ten) throw new Error('Chỉ người ghi lượt này hoặc Trưởng bộ phận được sửa');
    const luot = goc['Mã lượt']; const rows = luot ? (d.NhatKyPhunBon || []).filter((r) => r['Mã lượt'] === luot) : [goc];
    const daCo = new Set(rows.flatMap((r) => String(r['Mã vị trí'] || '').split(/\s*\|\s*/)).filter(Boolean));
    const st = { cum: (G.vt([...daCo][0]) || {}).cum || '', mat: 'Cả 3', chon: new Set(daCo) };
    return new Promise((ok) => G.hop('＋ Thêm vị trí cho lượt đã ghi', `<p class="mo" style="margin-top:0">Lượt ${esc(luot || maNK)} · ${esc(goc['Ngày giờ'])} · đang có ${daCo.size} vị trí. Chọn thêm vị trí đã phun cùng lượt. <b>Không nhập lại công thức, tổng bình và tổng thuốc giữ nguyên</b>, app chỉ chia lại cho các vị trí.</p><div id="lv"></div><button class="nut chinh rong" id="l" style="margin-top:10px">Lưu vị trí</button>`, (o, dong) => {
      G.luoiVT(o.querySelector('#lv'), { ds: S.dm.vitri.filter((v) => v.ap === 'Có' || daCo.has(v.ma)), st, trangThai: (v) => ({ cls: daCo.has(v.ma) ? 'xong' : '' }), coMat: true });
      o.querySelector('#l').onclick = (e) => chay(async () => {
        const moi = [...st.chon].filter((x) => !daCo.has(x)); if (!moi.length) throw new Error('Chưa chọn vị trí mới'); const ly = 'Bổ sung vị trí cho lượt đã ghi (không đổi tổng thuốc)';
        if (!luot) { const vts = [...daCo, ...moi]; await API.goi('sua', { bang: 'NhatKyPhunBon', khoa: { 'Mã NK': maNK }, doi: { 'Mã vị trí': vts.join(' | '), 'Vị trí chi tiết': G.tenVT(vts.join('|')), 'Cụm': [...new Set(vts.map((x) => (G.vt(x) || {}).cum).filter(Boolean))].join(', ') }, lyDo: ly }); dong(); bao('Đã thêm ' + moi.length + ' vị trí, tổng thuốc giữ nguyên'); ok(true); return; }
        const N = rows.length + moi.length; const chia = (tong, i) => { const m = Math.round(tong / N * 1000) / 1000; return i < N - 1 ? m : Math.round((tong - m * (N - 1)) * 1000) / 1000; };
        const tongBinh = rows.reduce((a, r) => a + num(r['Số bình']), 0); const tongNuoc = rows.reduce((a, r) => a + num(r['Tổng nước (L)']), 0);
        const ctOf = (ma) => (d.NhatKyPhunBonChiTiet || []).filter((x) => x['Mã NK'] === ma);
        const sp = ctOf(rows[0]['Mã NK']).map((x) => { const cung = rows.flatMap((r) => ctOf(r['Mã NK'])).filter((y) => String(y['STT']) === String(x['STT'])); return { x, tong: cung.reduce((a, y) => a + num(y['Tổng lượng']), 0), tinh: cung.reduce((a, y) => a + num(y['Lượng theo công thức']), 0) }; });
        let i = 0; const ghiChu = (r) => String(r['Ghi chú'] || '').replace(/ chia \d+ vị trí/, '') + ` chia ${N} vị trí`;
        for (const r of rows) { await API.goi('sua', { bang: 'NhatKyPhunBon', khoa: { 'Mã NK': r['Mã NK'] }, doi: Object.assign({ 'Số bình': chia(tongBinh, i), 'Ghi chú': ghiChu(r) }, tongNuoc ? { 'Tổng nước (L)': chia(tongNuoc, i) } : {}), lyDo: ly });
          for (const s of sp) await API.goi('sua', { bang: 'NhatKyPhunBonChiTiet', khoa: { 'Mã NK': r['Mã NK'], 'STT': s.x['STT'] }, doi: Object.assign({ 'Tổng lượng': chia(s.tong, i) }, s.tinh ? { 'Lượng theo công thức': chia(s.tinh, i) } : {}), lyDo: ly }); i++; }
        for (const vt of moi) { const v = G.vt(vt) || {}; const h = Object.assign({}, rows[0]); ['Mã NK', 'Giờ ghi', 'Người ghi', '_k', '_khoa'].forEach((k) => delete h[k]);
          const nk = await API.goi('ghi', { bang: 'NhatKyPhunBon', dong: Object.assign(h, { 'Mã NK': '', 'Mã vị trí': vt, 'Vị trí chi tiết': G.tenVT(vt), 'Cụm': v.cum || '', 'Số bình': chia(tongBinh, i), 'Ghi chú': ghiChu(rows[0]) + ' · vị trí bổ sung', 'Người ghi': '' }, tongNuoc ? { 'Tổng nước (L)': chia(tongNuoc, i) } : {}) });
          await API.goi('ghiNhieu', { bang: 'NhatKyPhunBonChiTiet', dong: sp.map((s) => { const c = Object.assign({}, s.x); delete c._k; delete c._khoa; return Object.assign(c, { 'Mã NK': nk['Mã NK'], 'Tổng lượng': chia(s.tong, i) }, s.tinh ? { 'Lượng theo công thức': chia(s.tinh, i) } : {}); }) }); i++; }
        dong(); bao(`Đã thêm ${moi.length} vị trí · vẫn ${so(tongBinh)} bình, tổng thuốc không đổi`); ok(true);
      }, e.target);
    }));
  };

  /* ================= MÀN QUẢN TRỊ: VẬT TƯ 20 DÒNG + CÔNG THỨC PHA ================= */
  const MAU = { 'Đã duyệt': 'xanh', 'Chờ duyệt': 'cam', 'Thiếu căn cứ': 'do', 'Ngưng': '', 'Thay thế': '' };
  const moTaCT = (c) => c.tp.map((x) => `${(thuocMa(x.ma) || {}).tenNgan || x.ten} ${x.dl > 0 ? so(c.coso === 'Theo bình' && c.V0 > 0 ? Math.round(x.dl * 20 / c.V0 * 100) / 100 : x.dl) : '?'} ${x.dv}`).join(' + ') + (c.coso === 'Theo bình' ? ` / bình ${c.V0 ? '20' : '?'} L` : c.coso === 'Theo diện tích' ? ` / ${c.A0 ? so(c.A0) : '?'} m²` : '');
  G.man.congthuc = { ten: 'Công thức pha & vật tư', ic: 'phun_bui', nhom: 'Cây xanh', ph: 'phunbon', cap: 1, fn: async () => {
    const m = G.khung('Công thức pha & vật tư', 'Duyệt một lần · tổ trưởng chỉ thấy công thức đã duyệt', '#/thuoc');
    await G.vtNap(true); await G.ctNap(true);
    const st = G.man.congthuc.st || (G.man.congthuc.st = { loc: '' });
    const ve = () => { const vt = vtRows || []; const ds = G.ctDS(); const moi = ds.moi.slice().sort((a, b) => (a.loai + a.vd + a.ma).localeCompare(b.loai + b.vd + b.ma, 'vi'));
      const dem = (t) => moi.filter((c) => c.tt === t).length; const loc = moi.filter((c) => !st.loc || c.tt === st.loc);
      const lienKet = (ma) => moi.filter((c) => c.tp.some((x) => x.ma === ma));
      m.innerHTML = `${laTBP() ? `<div class="nhom-nut"><button class="nut chinh" id="cn">⟳ Cập nhật danh mục 20 dòng + công thức</button><button class="nut" id="moiCT">＋ Công thức mới</button><button class="nut" id="xl">⬇ Excel bảng rà soát</button></div>` : ''}
        <div class="the"><h3 style="margin-top:0">Vật tư theo bảng nguồn (${VT20.length} dòng) · đã lưu ${vt.length}</h3><div class="cuon"><table class="bang"><tr><th>STT</th><th>Tên nguồn</th><th>Mã vật tư</th><th>Quy cách (bao bì)</th><th>Kết quả</th><th>Công thức liên kết</th><th>Ghi chú / còn thiếu</th></tr>
          ${VT20.map((v) => { const r = vt.find((x) => x['Mã vật tư'] === v[6] && x['STT nguồn'] === v[0]); const lk = lienKet(v[6]); const t = thuocMa(v[6]);
            return `<tr><td>${v[0]}</td><td>${esc(v[2])}</td><td><b>${esc(v[6])}</b></td><td>${esc(String(v[3]).replace('.', ','))} ${esc(v[4])}/${esc(v[5])}</td><td>${r ? `<span class="chip ${r['Trạng thái'] === 'Chờ xác minh' ? 'cam' : 'xanh'}">${esc(r['Kết quả đối chiếu'])}${r['Trạng thái'] === 'Đang dùng' && v[7] === 'Chờ xác minh' ? ' → đã xác minh' : ''}</span>` : '<span class="chip do">Chưa lưu</span>'}</td>
              <td>${lk.length ? lk.map((c) => `<span class="chip ${MAU[c.tt] || ''}" title="${esc(c.vd)}">${esc(c.vd)} · ${esc(c.tt)}</span>`).join(' ') : '<span class="mo">Chưa có gợi ý đã xác minh</span>'}</td>
              <td class="mo">${esc(v[9])}${t && (t.cachLy == null || t.cachLy === '') ? ' · chưa có thông tin cách ly' : ''}${r && r['Trạng thái'] === 'Chờ xác minh' && laTBP() ? ` <button class="nut nho" data-xm="${esc(v[6])}">Đã đối chiếu nhãn</button>` : ''}</td></tr>`; }).join('')}</table></div>
          <p class="mo">Quy cách chỉ là bao bì đóng gói, không dùng làm liều và không tạo tồn kho.</p></div>
        <div class="chon" style="margin:6px 0">${['', 'Đã duyệt', 'Chờ duyệt', 'Thiếu căn cứ', 'Ngưng'].map((t) => `<button data-loc="${t}" class="${st.loc === t ? 'dang' : ''}">${t || 'Tất cả'} (${t ? dem(t) : moi.length})</button>`).join('')}</div>
        <div class="ds">${loc.map((c) => { const thieu = G.ctThieu(c); return `<div class="muc" style="display:block"><div class="hang"><b class="gian">${esc(c.ten)} <span class="mo">· ${esc(c.ma)} v${c.pb}</span></b><span class="chip ${MAU[c.tt] || ''}">${esc(c.tt)}</span></div>
            <div class="mo">${esc(c.loai)} · ${esc(c.vd)} · nhóm cây: ${esc(c.nhom)} · ${esc(c.pt)} · ${esc(c.coso)}</div>
            <div><b>${esc(moTaCT(c))}</b> <span class="mo">(${c.tp.map((x) => esc(x.ma || '?')).join(', ')})</span></div>
            <div class="mo">Nguồn: ${esc(c.nguon || '—')}${c.nguoiDuyet ? ` · duyệt: ${esc(c.nguoiDuyet === S.u.ten && laTBP() ? 'Trưởng bộ phận' : c.nguoiDuyet)} ${esc(String(c.lucDuyet).slice(0, 10))}` : ''}${c.ghi ? ' · ' + esc(c.ghi) : ''}</div>
            ${thieu.length ? `<div class="mo" style="color:var(--do)">Thiếu: ${thieu.map(esc).join('; ')}</div>` : ''}
            ${laTBP() ? `<div class="nhom-nut" style="margin-top:6px">${c.tt !== 'Đã duyệt' && c.tt !== 'Ngưng' ? `<button class="nut nho chinh" data-duyet="${esc(c.ma)}">✓ Duyệt</button>` : ''}<button class="nut nho" data-sua="${esc(c.ma)}">✏️ Sửa (tạo phiên bản mới)</button>${c.tt !== 'Ngưng' ? `<button class="nut nho" data-ngung="${esc(c.ma)}">Ngưng</button>` : ''}</div>` : ''}</div>`; }).join('') || G.trong('Chưa có công thức. Bấm "Cập nhật danh mục".')}</div>`;
      m.querySelectorAll('[data-loc]').forEach((b) => { b.onclick = () => { st.loc = b.dataset.loc; ve(); }; });
      const cn = m.querySelector('#cn'); if (cn) cn.onclick = () => chay(async () => { const k = await G.vtCapNhat(); bao(k.them || k.themCT ? `Đã thêm ${k.them} vật tư, ${k.themCT} công thức` : 'Đã đủ, không có gì thêm (không tạo trùng)'); ve(); }, cn);
      const xl = m.querySelector('#xl'); if (xl) xl.onclick = () => chay(() => G.xlsx('GreenLog_RaSoat_VatTu_CongThuc_' + hn(), [
        { ten: 'VatTu20', hang: [['STT nguồn', 'Tên nguồn', 'Mã vật tư', 'Quy cách', 'Kết quả', 'Trạng thái', 'Công thức liên kết', 'Ghi chú / còn thiếu']].concat(VT20.map((v) => { const r = vt.find((x) => x['Mã vật tư'] === v[6] && x['STT nguồn'] === v[0]) || {}; return [v[0], v[2], v[6], `${String(v[3]).replace('.', ',')} ${v[4]}/${v[5]}`, r['Kết quả đối chiếu'] || 'Chưa lưu', r['Trạng thái'] || '', lienKet(v[6]).map((c) => c.vd + ' (' + c.tt + ')').join('; ') || 'Chưa có gợi ý đã xác minh', v[9]]; })) },
        { ten: 'CongThuc', hang: [['Mã CT', 'Phiên bản', 'Tên', 'Loại', 'Nhóm cây', 'Vấn đề', 'Phương thức', 'Thành phần (mã · định lượng · đơn vị)', 'Cơ sở tính', 'Dung tích bình chuẩn (L)', 'Diện tích chuẩn (m²)', 'Nguồn đối chiếu', 'Trạng thái', 'Còn thiếu']].concat(moi.map((c) => [c.ma, c.pb, c.ten, c.loai, c.nhom, c.vd, c.pt, c.tp.map((x) => `${x.ma} · ${x.dl || '?'} · ${x.dv}`).join(' + '), c.coso, c.V0 || '', c.A0 || '', c.nguon, c.tt, G.ctThieu(c).join('; ')])) }]), xl);
      m.querySelectorAll('[data-xm]').forEach((b) => { b.onclick = () => chay(async () => { const can = await G.hoi('Căn cứ đối chiếu nhãn (VD: nhãn chai, số đăng ký)'); if (!can) return; const r = vt.find((x) => x['Mã vật tư'] === b.dataset.xm);
        await API.goi('sua', { bang: 'VatTuDanhMuc', khoa: { 'Mã vật tư': b.dataset.xm }, doi: { 'Trạng thái': 'Đang dùng', 'Căn cứ xác minh': can, 'Người xác minh': S.u.ten, 'Lúc xác minh': API.bayGio(), 'Kết quả đối chiếu': (r && r['Kết quả đối chiếu']) || 'Chờ xác minh' }, lyDo: 'Đối chiếu nhãn: ' + can }); await G.vtNap(true); bao('Đã xác minh'); ve(); }, b); });
      const tim = (ma) => moi.find((c) => c.ma === ma);
      m.querySelectorAll('[data-duyet]').forEach((b) => { b.onclick = () => chay(async () => { const c = tim(b.dataset.duyet); const thieu = G.ctThieu(c); if (thieu.length) throw new Error('Chưa duyệt được: ' + thieu.join('; ') + '. Bấm Sửa để bổ sung.');
        if (c.tp.length > 1 && !(await G.xacNhan(`Duyệt tổ hợp PHA CHUNG ${c.tp.length} vật tư: ${moTaCT(c)}?`, 'Duyệt tổ hợp'))) return;
        await API.goi('sua', { bang: 'CongThucPha', khoa: { 'Mã CT': c.ma, 'Phiên bản': String(c.pb) }, doi: { 'Trạng thái duyệt': 'Đã duyệt', 'Đang dùng': 'Có', 'Người duyệt': S.u.ten, 'Lúc duyệt': API.bayGio() }, lyDo: 'Duyệt công thức' }); await G.ctNap(true); bao('Đã duyệt · tổ trưởng thấy ngay'); ve(); }, b); });
      m.querySelectorAll('[data-ngung]').forEach((b) => { b.onclick = () => chay(async () => { const c = tim(b.dataset.ngung); const ly = await G.hoi('Lý do ngưng ' + c.ten); if (!ly) return;
        await API.goi('sua', { bang: 'CongThucPha', khoa: { 'Mã CT': c.ma, 'Phiên bản': String(c.pb) }, doi: { 'Trạng thái duyệt': 'Ngưng', 'Đang dùng': 'Không' }, lyDo: ly }); await G.ctNap(true); ve(); }, b); });
      m.querySelectorAll('[data-sua]').forEach((b) => { b.onclick = () => formCT(tim(b.dataset.sua), ve); });
      const mc = m.querySelector('#moiCT'); if (mc) mc.onclick = () => formCT(null, ve); };
    ve(); } };
  /* sửa = phiên bản mới (phiên bản cũ giữ nguyên để nhật ký cũ tra được) */
  const formCT = (c, sau) => { const tp = c ? c.tp.map((x) => ({ ma: x.ma, dl: x.dl || '', dv: x.dv })) : [];
    G.hop(c ? `✏️ Sửa ${c.ma} → phiên bản ${c.pb + 1}` : '＋ Công thức mới', '<div id="f"></div><div id="tp"></div><button class="nut rong" id="them">＋ Thêm thành phần (vật tư)</button><p class="mo">Nhiều thành phần = PHA CHUNG trong 1 bình. Thuốc luân phiên thì tạo công thức riêng.</p><button class="nut chinh rong" id="l" style="margin-top:10px">Lưu (chờ duyệt)</button>', (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'ten', nhan: 'Tên dễ hiểu', loai: 'chu', bb: true, gt: c ? c.ten : '', goiY: 'VD: Rệp sáp · Movento' }, { k: 'loai', nhan: 'Loại', loai: 'chips', ds: ['Phun thuốc', 'Phun phân bón lá'], bb: true, gt: c ? c.loai : 'Phun thuốc' },
        { k: 'nhom', nhan: 'Nhóm cây', loai: 'chu', bb: true, gt: c ? c.nhom : 'Tất cả', goiY: 'Tất cả · Cỏ, Cây bụi · Tất cả trừ Thủy sinh' }, { k: 'vd', nhan: 'Vấn đề', loai: 'chu', bb: true, gt: c ? c.vd : '' }, { k: 'pt', nhan: 'Phương thức sử dụng', loai: 'chu', bb: true, gt: c ? c.pt : 'Phun ướt đều tán' },
        { k: 'coso', nhan: 'Cơ sở tính', loai: 'chips', ds: ['Theo bình', 'Theo diện tích'], bb: true, gt: c ? c.coso : 'Theo bình' }, { k: 'V0', nhan: 'Dung tích bình chuẩn (L) — khi tính theo bình', loai: 'so', gt: c ? c.V0 || '' : 16 }, { k: 'A0', nhan: 'Diện tích chuẩn (m²) — khi tính theo diện tích', loai: 'so', gt: c ? c.A0 || '' : '' },
        { k: 'nguon', nhan: 'Nguồn đối chiếu (nhãn, tài liệu…)', loai: 'mota', gt: c ? c.nguon : '' }, { k: 'ghi', nhan: 'Ghi chú', loai: 'chu', gt: c ? c.ghi : '' }]);
      const veTP = () => { o.querySelector('#tp').innerHTML = tp.map((x, i) => { const t = thuocMa(x.ma) || {}; return `<div class="dong-sp"><b style="font-size:13px">${esc(t.tenNgan || t.ten || x.ma)} <span class="mo">${esc(x.ma)}</span></b><input type="number" step="any" data-dl="${i}" value="${esc(x.dl)}" placeholder="định lượng"><button class="xx" data-x="${i}">✕</button></div>
        <div class="chon boc" style="margin:-2px 0 8px">${DV.map((u) => `<button data-dv="${i}" data-v="${u}" class="${x.dv === u ? 'dang' : ''}">${u}</button>`).join('')}</div>`; }).join('');
        o.querySelectorAll('[data-dl]').forEach((x) => { x.onchange = () => { tp[+x.dataset.dl].dl = x.value; }; }); o.querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => { tp.splice(+b.dataset.x, 1); veTP(); }; });
        o.querySelectorAll('[data-dv]').forEach((b) => { b.onclick = () => { tp[+b.dataset.dv].dv = b.dataset.v; veTP(); }; }); };
      veTP(); o.querySelector('#them').onclick = async () => { const t = await G.chonThuoc(); if (t && t.t) { tp.push({ ma: t.t.ma, dl: '', dv: 'mL' }); veTP(); } };
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); if (!tp.length) throw new Error('Thêm ít nhất 1 vật tư'); const ma = c ? c.ma : 'CT-' + Date.now().toString(36).toUpperCase(); const pb = c ? c.pb + 1 : 1;
        await API.goi('ghiNhieu', { bang: 'CongThucPha', dong: tp.map((x, i) => { const t = thuocMa(x.ma) || {}; return { 'Mã CT': ma, 'Phiên bản': pb, 'STT': i + 1, 'Tên công thức': v.ten, 'Loại': v.loai, 'Nhóm cây': v.nhom, 'Vấn đề': v.vd, 'Phương thức': v.pt, 'Cơ sở tính': v.coso,
          'Dung tích bình chuẩn (L)': v.coso === 'Theo bình' ? v.V0 || '' : '', 'Diện tích chuẩn (m²)': v.coso === 'Theo diện tích' ? v.A0 || '' : '', 'Mã vật tư': x.ma, 'Sản phẩm': t.tenNgan || t.ten || x.ma, 'Định lượng': x.dl, 'Liều / bình': v.coso === 'Theo bình' ? x.dl : '', 'ĐVT': x.dv,
          'Nguồn đối chiếu': v.nguon, 'Trạng thái duyệt': 'Chờ duyệt', 'Ghi chú': v.ghi, 'Đang dùng': 'Không' }; }) });
        if (c) await API.goi('sua', { bang: 'CongThucPha', khoa: { 'Mã CT': c.ma, 'Phiên bản': String(c.pb) }, doi: { 'Trạng thái duyệt': 'Thay thế', 'Đang dùng': 'Không' }, lyDo: 'Có phiên bản ' + pb }).catch(() => {});
        await G.ctNap(true); dong(); bao(c ? `Đã tạo phiên bản ${pb} · chờ duyệt (bản cũ ngưng, nhật ký cũ giữ nguyên)` : 'Đã lưu · chờ duyệt'); sau && sau(); }, e.target);
    }, true); };

  /* ================= MÀN "GHI PHUN" (menu Phun thuốc / Phun phân bón lá) dùng chung khối công thức ================= */
  const LOAI_CAY = ['Cỏ', 'Cây bụi', 'Hàng rào', 'Cây bóng mát']; const DV_PHUN = { 'Cỏ': 'DV04', 'Cây bụi': 'DV05', 'Hàng rào': 'DV05', 'Cây bóng mát': 'DV06' };
  G.ktctForm = async (loai, maDH) => {
    await G.vtNap(); await G.ctNap(); const loaiTen = loai === 'la' ? 'Phun phân bón lá' : 'Phun thuốc';
    const m = G.khung(loaiTen, maDH ? 'Cho hồ sơ dịch hại ' + maDH : 'Vị trí → nhóm cây → dung tích bình → thuốc → số bình', '#/phunbon');
    const dh = maDH ? (await G.doc('DichHai', { 'Mã DH': maDH }))[0] : null;
    const st = { vt: { cum: '', mat: 'Cả 3', chon: new Set(dh && dh['Mã vị trí'] ? [dh['Mã vị trí']] : []) }, cay: dh ? (/cỏ/i.test(dh['Nhóm cây']) ? 'Cỏ' : /bóng mát/i.test(dh['Nhóm cây']) ? 'Cây bóng mát' : 'Cây bụi') : '' };
    const ve = () => {
      m.innerHTML = `<div class="the"><div class="buoc"><span>1</span>Vị trí</div><div id="lv"></div></div>
        <div class="the"><div class="buoc"><span>2</span>Nhóm cây</div><div class="chon boc" id="cCay">${LOAI_CAY.map((x) => `<button data-v="${x}" class="${st.cay === x ? 'dang' : ''}">${x}</button>`).join('')}</div></div>
        ${st.cay ? G.ktct.html('form-' + loai, st.cay, loaiTen, 0, dh ? dh['Loại dịch hại'] : '') : '<p class="mo">Chọn nhóm cây để xem phương án.</p>'}
        <div class="the"><div id="f2"></div></div><button class="nut chinh rong" id="luu" style="margin-bottom:30px">Lưu nhật ký</button>`;
      G.luoiVT(m.querySelector('#lv'), { ds: S.dm.vitri.filter((v) => v.ap === 'Có'), st: st.vt, trangThai: () => ({ cls: '' }), coMat: true });
      m.querySelectorAll('#cCay [data-v]').forEach((b) => { b.onclick = () => { st.cay = b.dataset.v; ve(); }; });
      const el = m.querySelector('.ktct'); if (el) { el.dataset.b0 = 2; G.ktct.gan(el); }
      const lay2 = G.form(m.querySelector('#f2'), [{ k: 'bh', nhan: 'Bảo hộ đã dùng', loai: 'nhieu', ds: S.dm.baoHo || ['Khẩu trang', 'Găng tay'], gt: ['Khẩu trang', 'Găng tay'] }, { k: 'anh', nhan: 'Ảnh', loai: 'anh', toiDa: 4 }, { k: 'gc', nhan: 'Ghi chú', loai: 'mota' }]);
      m.querySelector('#luu').onclick = (e) => chay(async () => {
        const vts = [...st.vt.chon]; if (!vts.length) throw new Error('Chọn vị trí'); if (!st.cay) throw new Error('Chọn nhóm cây');
        const b = lay2(); const pb = G.ktct.doc(m.querySelector('.ktct')); if (!pb || pb.ko) throw new Error('Chọn thuốc, phân đã dùng');
        pb.nhom = st.cay; pb.maDH = maDH || ''; pb.ghiChu = b.gc; pb.baoHo = b.bh;
        await G.ghiPhanThuoc(pb, vts, b.anh, 'Ghi ' + loaiTen.toLowerCase());
        const dv = loaiTen === 'Phun thuốc' ? DV_PHUN[st.cay] : null;
        if (dv) { const hop_ = new Set(G.dsVT(dv).map((v) => v.ma)); const ds = vts.filter((x) => hop_.has(x)); if (ds.length) await API.goi('dinhKy.luu', { viec: dv, trangThai: 'Xong', daPhan: true, anh: (b.anh || []).slice(0, 2), ghiChu: 'Từ nhật ký ' + loaiTen.toLowerCase(), ds: ds.map((vt) => ({ vt, kv: (G.vt(vt) || {}).kv, lyDo: '' })) }).catch(() => {}); }
        location.hash = maDH ? '#/dichhai' : '#/phunbon/ds-' + loai; }, e.target);
    };
    ve(); };
  const pbFn = G.man.phunbon && G.man.phunbon.fn;
  if (pbFn) G.man.phunbon.fn = (a, b) => (a === 'thuoc' || a === 'la' ? G.ktctForm(a) : a === 'moi' && b ? G.ktctForm('thuoc', b) : pbFn(a, b));
  /* nhật ký phun, bón: nút thêm vị trí cho lượt của mình */
  new MutationObserver(() => { const m = document.getElementById('noiDung'); if (!m || !/^#\/(phunbon|pbthuoc|pbla|pbgoc)/.test(location.hash)) return;
    m.querySelectorAll('[data-nk]:not([data-tvt])').forEach((r) => { r.dataset.tvt = 1; const b = document.createElement('button'); b.className = 'nut nho'; b.textContent = '＋ Thêm vị trí'; b.style.marginTop = '4px';
      b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); chay(async () => { if (await G.pbThemVT(r.dataset.nk)) G.taiLai(); }, b); }; (r.querySelector('.gian') || r).appendChild(b); }); }).observe(document.documentElement, { childList: true, subtree: true });
})();
