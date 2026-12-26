/* GreenLog 0.15.2 · 11/12/2026 · Đối chiếu danh mục thuốc BVTV với nguồn chính thống
   Nguồn: Danh mục thuốc BVTV được phép sử dụng (Thông tư 75/2025/TT-BNNMT, sửa đổi bởi TT 28/2026/TT-BNNMT),
   phạm vi sử dụng, liều, thời gian cách ly theo hệ thống EcoFarm của Cục Trồng trọt và BVTV
   (tra qua danhmuc.thuocbvtv.com, ngày tra 10–11/12/2026).
   - Ghi đè cách ly, số đăng ký, hiệu lực, liều tham chiếu cho từng mã vật tư (không đổi nhật ký cũ).
   - Thuốc hết hiệu lực đăng ký → Ngưng dùng (không còn trong ô chọn, công thức không gợi ý).
   - Công thức sai liều → phiên bản mới (bản cũ thành "Thay thế"), chạy lại không tạo trùng. */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G && G.S; if (!API || !G) return;
  const { esc, chay, bao } = G;
  const NGAY = '11/12/2026'; const MOC = 'ĐC ' + NGAY;
  const NG = 'Cục Trồng trọt và BVTV (EcoFarm) qua danhmuc.thuocbvtv.com, tra ' + NGAY + '; Danh mục TT 75/2025/TT-BNNMT, TT 28/2026/TT-BNNMT';
  const U = (id, s) => `https://danhmuc.thuocbvtv.com/thuoc/detail/${id}/${s}`;
  const HL = 'Còn hiệu lực'; const HET = 'Hết hiệu lực'; const CDC = 'Chưa đối chiếu'; const LT = 'Lộ trình cấm';
  /* mã vật tư → đối chiếu. cl = cách ly (ngày) dùng trong app (lấy số DÀI NHẤT trong các cây đã đăng ký); null = chưa có căn cứ */
  const DC = {
    TP06: { ten: 'Decis 2.5EC', cl: 6, dk: '4326/CNĐKT-BVTV', den: '04/06/2023', tt: HET, url: U(128, 'decis-25ec'),
      lieu: 'Sâu ăn lá 0,075% = 12 mL/bình 16 L; lúa 16–25 mL/bình 25 L; cách ly 6 ngày', ghi: 'Decis 2.5EC Repel = Deltamethrin 25 g/L, Bayer Việt Nam (đại lý còn bán). Giấy đăng ký 4326/CNĐKT-BVTV hết hạn 04/06/2023, không thấy bản mới trên hệ thống Cục BVTV. Nếu nhãn chai anh đang có ghi số đăng ký còn hạn thì gửi ảnh để mở lại.' },
    TP07: { ten: 'Movento 150OD', cl: 7, dk: '3484/CNĐKT-BVTV', den: '16/01/2028', tt: HL, url: U(144, 'movento-150od'),
      lieu: '16 mL/bình 16 L (0,1%)', ghi: 'Cách ly theo nhãn: khoai tây 7 ngày; dưa hấu, nhãn 5 ngày. App lấy 7 ngày.' },
    TP08: { ten: 'Aliette 800WG', cl: 7, dk: '2202/CNĐKT-BVTV', den: '10/02/2031', tt: HL, url: U(6647, 'aliette-800wg'),
      lieu: 'Hoa hồng: 1 kg/ha, 600 L nước ≈ 27 g/bình 16 L; nho 0,15% (24 g); vải 0,2% (32 g)', ghi: 'Đăng ký hiện hành chỉ còn sương mai (hoa hồng, cải, hành, nho, vải). Liều 40 g (0,25%) là đăng ký hồ tiêu đã hết hạn 26/10/2025. Hoa hồng cách ly 7 ngày.' },
    TP09: { ten: 'Paramax 400SC', cl: 7, dk: '2519/CNĐKT-BVTV', den: '27/05/2027', tt: HL, url: U(5097, 'paramax-400sc'),
      lieu: 'Thán thư xoài 0,06% ≈ 10 mL/bình 16 L', ghi: 'Azoxystrobin 250 + Difenoconazole 150 g/L (Ngọc Yến). Lúa, ngô cách ly 7 ngày. Liều cũ 16 mL/bình là sai (cao hơn nhãn ~60%).' },
    TP10: { ten: 'Prevathon 5SC', cl: 3, dk: '606/CNĐKT-BVTV', den: '01/10/2028', tt: HL, url: U(4659, 'prevathon-5sc'),
      lieu: '0,4–0,5 L/ha, 400–600 L nước ≈ 15 mL/bình 16 L', ghi: 'Cách ly 1–3 ngày tùy cây; app lấy 3 ngày (cũ ghi 7).' },
    TP11: { ten: 'Radiant 60SC', cl: 3, dk: '02/CNĐKT-BVTV', den: '29/05/2030', tt: HL, url: U(5259, 'radiant-60sc'),
      lieu: 'Hoa hồng bọ trĩ 0,3–0,4 L/ha, 320–400 L nước ≈ 12–20 mL/bình 16 L', ghi: 'Đăng ký trên hoa hồng. Cách ly 3 ngày.' },
    TP12: { ten: 'Minecto Star 60WG', cl: 1, dk: '149/CNĐKT-BVTV', den: '02/07/2030', tt: HL, url: U(3105, 'minecto-star-60wg'),
      lieu: 'Hoa hồng bọ trĩ 0,5 kg/ha, 500 L nước = 16 g/bình 16 L', ghi: 'Đăng ký trên hoa hồng, hoa cúc. Cách ly 1 ngày (cũ ghi 14).' },
    TP13: { ten: 'Closer 500WG', cl: 3, dk: '4668/CNĐKT-BVTV', den: '25/10/2027', tt: HL, url: U(5237, 'closer-500wg'),
      lieu: 'Rệp sáp 0,02–0,025% = 3,2–4 g/bình 16 L; rệp muội 60–100 g/ha ≈ 2–3 g/bình 16 L', ghi: 'Cách ly 3 ngày (khoai tây 5 ngày; cũ ghi 5).' },
    TP14: { ten: 'Vaniva 450SC', cl: null, dk: 'Syngenta · Cyclobutrifluram 450 g/L', den: '', tt: CDC, url: 'https://danhmuc.thuocbvtv.com/thuoc/detail/3138/vaniva-450sc',
      lieu: '', ghi: 'Có trong danh mục nhưng là thuốc trừ TUYẾN TRÙNG (nhóm thuốc trừ sâu), không phải thuốc trừ nấm thối rễ. Chưa đối chiếu được liều, cách ly.' },
    TP15: { ten: 'Toxbait 60AB (Tox Bait)', cl: 0, dk: 'Metaldehyde 60 g/kg · bả diệt ốc', den: '', tt: HL, url: '',
      lieu: 'Rải bả, không pha: cây cạn, hoa kiểng 2 kg/1.000 m² (2 g/m²) quanh gốc, chiều mát', ghi: 'Theo bảng Trưởng bộ phận cung cấp 11/12/2026. Không phun nên không tính cách ly; giữ trẻ em, thú cưng xa chỗ rải. Có bản 120AB hàm lượng gấp đôi: kiểm tra bao bì.' },
    'VTM-T02': { ten: 'Benevia 100OD', cl: 5, dk: '4855/CNĐKT-BVTV', den: '16/01/2028', tt: HL, url: U(4649, 'benevia-100-od'),
      lieu: 'Bọ trĩ xoài 0,15% = 24 mL/bình 16 L', ghi: 'Cách ly 3–5 ngày tùy cây; app lấy 5.' },
    'VTM-T05': { ten: 'Marshal 200SC', cl: 14, dk: '1403/CNĐKT-BVTV', den: '14/02/2027', tt: LT, url: U(4655, 'marshal-200sc'),
      lieu: 'Rệp sáp cà phê 1,2–1,4 L/ha ≈ 40 mL/bình 16 L', ghi: 'Carbosulfan bị loại khỏi danh mục (TT 75/2025): chỉ được buôn bán, sử dụng đến hết 10/02/2028. Độc cao, không dùng gần khách, hồ cá. Không mua mới.' },
    'VTM-T08': { ten: 'Virtako 40WG', cl: 7, dk: '203/CNĐKT-BVTV', den: '08/10/2025', tt: HET, url: U(3141, 'virtako-40wg'),
      lieu: '37,5–75 g/ha (lúa)', ghi: 'Giấy đăng ký hết hạn 08/10/2025, không có bản mới. Không mua mới.' },
    'VTM-T10': { ten: 'Tasieu 1.9EC', cl: 7, dk: '3991/CNĐKT-BVTV (Việt Thắng) · Emamectin benzoate', den: '', tt: HL, url: 'https://nongnghiepdep.vn/thuoc-tru-sau-sinh-hoc-tasieu',
      lieu: '0,2–0,3 L/ha, 500–600 L nước = 6–9 mL/bình 16 L', ghi: 'Theo trang đại lý (anh gửi 11/12/2026): cách ly 7 ngày. Trang ghi lẫn hàm lượng 1.9EC/5WG, nên đối chiếu lại nhãn chai.' },
    'VTM-T11': { ten: 'Amistar Top 325SC', cl: 10, dk: '205/CNĐKT-BVTV', den: '20/05/2027', tt: HL, url: U(3071, 'amistar-top-325sc'),
      lieu: 'Thán thư hồ tiêu 0,1% = 16 mL/bình 16 L', ghi: 'Cách ly 10 ngày (cũ ghi 7). Liều cũ 10 mL là liều thư viện, thấp hơn nhãn.' },
    'VTM-T12': { ten: 'Ridomil Gold 68WG', cl: 14, dk: 'Syngenta Việt Nam · Metalaxyl-M 40 + Mancozeb 640 g/kg', den: '', tt: HL, url: 'https://www.syngenta.com.vn/ridomil-goldr-68wg',
      lieu: 'Hồ tiêu chết nhanh 0,3% = 48 g/bình 16 L (600–1000 L nước/ha)', ghi: 'Trang Syngenta Việt Nam: mọi cây đăng ký đều cách ly 14 ngày (cũ ghi 7).' },
    'VTM-T13': { ten: 'Antracol 70WP', cl: 7, dk: '3487/CNĐKT-BVTV', den: '26/10/2025', tt: HET, url: U(115, 'antracol-70wp'),
      lieu: '0,25–0,4% (40–64 g/bình 16 L) theo nhãn cũ', ghi: 'Giấy đăng ký Antracol 70WP hết hạn 26/10/2025. Không mua mới (Antracol 70WG là đăng ký khác).' },
    'VTM-T03': { ten: 'Reasgant 3.6EC', cl: 7, dk: 'Abamectin', den: '', tt: HL, url: '', lieu: '5–8 mL/bình 16 L (0,15–0,25 L/ha); phun chiều mát', ghi: 'Theo bảng Trưởng bộ phận cung cấp 11/12/2026. Chai mL là bản 3.6EC (cách ly 7 ngày); bản 5WG cách ly 17 ngày.' },
    'VTM-T04': { ten: 'Karate 2.5EC', cl: 3, dk: 'Syngenta Việt Nam · Lambda-cyhalothrin 25 g/L', den: '', tt: HL, url: 'https://www.syngenta.com.vn/karater-25ec',
      lieu: 'Sâu ăn lá, bọ trĩ 10–20 mL/bình 16 L (0,25–0,5 L/ha, 400 L nước); rầy nâu, bọ xít muỗi 20–40 mL', ghi: 'Liều, cách ly 3 ngày do Trưởng bộ phận cung cấp 11/12/2026. Không pha với chất kiềm (vôi, Boóc-đô). Rất độc với cá, ong: không phun gần hồ, khi cây đang hoa.' },
    'VTM-T09': { ten: 'Excel Basa 50EC', cl: 14, dk: 'Fenobucarb 50%', den: '', tt: HL, url: '', lieu: '25–50 mL/bình 16 L, phun tập trung thân gốc (trị rầy)', ghi: 'Theo bảng Trưởng bộ phận cung cấp 11/12/2026.' },
    'VTM-T14': { ten: 'Confidor (Imidacloprid)', cl: 7, dk: 'Imidacloprid', den: '', tt: HL, url: '', lieu: 'Bản 100SL: 10–14 mL/bình 16 L', ghi: 'Theo bảng Trưởng bộ phận cung cấp 11/12/2026 cho Confidor 100SL. Danh mục kho ghi "Confidon 200SL": nếu chai là 200SL (gấp đôi hàm lượng) thì liều chỉ còn khoảng 5–7 mL/bình 16 L. Kiểm tra nhãn chai.' },
    'VTM-T15': { ten: 'Nilmite 550SC', cl: 7, dk: 'Fenbutatin oxide 550 g/L · đặc trị nhện', den: '', tt: HL, url: '', lieu: 'Hoa kiểng, cây ăn trái 30–40 mL/100 L ≈ 5–6,5 mL/bình 16 L, ướt 2 mặt lá', ghi: 'Theo bảng Trưởng bộ phận cung cấp 11/12/2026. Không pha với chất kiềm, thuốc gốc đồng, phân bón lá nhiều đạm.' },
    'VTM-T17': { ten: 'Toxbait 60AB (Tocbait)', cl: 0, dk: 'Metaldehyde 60 g/kg · cùng sản phẩm TP15', den: '', tt: HL, url: '', lieu: 'Rải 2 kg/1.000 m² quanh gốc', ghi: 'Theo bảng Trưởng bộ phận cung cấp 11/12/2026: Tocbait = Toxbait 60AB.' },
    'VTM-T18': { ten: 'Sieugon 85GR', cl: 7, dk: 'Alpha-cypermethrin + Fenobucarb + Isoprocarb · hạt rải', den: '', tt: HL, url: '', lieu: 'Rải gốc, không pha: 5–7 kg/ha (0,5–0,7 kg/1.000 m²)', ghi: 'Theo bảng Trưởng bộ phận cung cấp 11/12/2026.' },
    'VTM-T19': { ten: 'Newco 500SL', cl: null, clNhan: 'cách ly: nhãn ghi "không xác định" (thuốc trừ cỏ)', dk: 'MCPA (muối amine) 500 g/L · thuốc trừ cỏ lá rộng', den: '', tt: 'Còn hiệu lực', url: '', lieu: 'Cỏ: 45–70 mL/bình 20–25 L (lúa)', ghi: 'Theo bảng Trưởng bộ phận cung cấp 11/12/2026: nhãn ghi cách ly "không xác định". Dùng bình phun riêng, không để tạt sang cây cảnh lá rộng.' },
  };
  G.DC = DC;
  /* thư viện dịch hại (TPX-…): sửa cách ly theo nhãn đã đối chiếu */
  const DC_TV = { ridomil: 14, closer: 3, radiant: 3, minecto: 1, prevathon: 3, decis: 6, movento: 7, virtako: 7, amistartop: 10, aliette: 7 };

  /* ===== áp vào danh mục đang nạp ===== */
  /* 26/12/2026: Trưởng bộ phận cho phép dùng 3 thuốc đã hết hạn đăng ký (đội vừa nhận hàng): vẫn ghi rõ hết hạn, không chuyển Ngưng dùng, không tính là pha sai */
  const CHO_PHEP = { TP06: 1, 'VTM-T08': 1, 'VTM-T13': 1 }; G.CHO_PHEP_HH = CHO_PHEP;
  G.dcAp = () => { const ds = S && S.dm && S.dm.thuoc; if (!ds) return;
    ds.forEach((t) => { const d = DC[t.ma]; if (d) { t.cachLy = d.cl; t.dc = d; if (d.lieu) t.lieu16 = d.lieu; if (d.clNhan) t.clNhan = d.clNhan; if (d.tt === HET && !CHO_PHEP[t.ma]) t.tt = 'Ngưng dùng'; if (CHO_PHEP[t.ma]) { t.choPhep = true; if (t.tt === 'Ngưng dùng') t.tt = 'Đang dùng'; } return; }
      if (String(t.ma).startsWith('TPX-')) { const k = String(t.ma).slice(4); if (DC_TV[k] != null) t.cachLy = DC_TV[k]; } });
    /* bảng Dịch hại – Thuốc (gợi ý cũ): sửa liều ghi sẵn trong chuỗi */
    (S.dm.dhThuoc || []).forEach((g) => ['chinh', 'luan'].forEach((k) => { const s = g[k]; if (!s || g['_dc' + k]) return; let m = s;
      m = m.replace(/(Paramax[^0-9]*)16\s*ml/i, '$110 ml').replace(/(Aliette[^0-9]*)40\s*g/i, /thối rễ/i.test(g.dh) ? '$132 g' : '$127 g').replace(/(Amistar\s*Top[^0-9]*)10\s*ml/i, '$116 ml');
      if (m !== s) { g[k] = m; g['_dc' + k] = 1; } })); };
  /* "Công thức pha sẵn" (danh mục thuốc, form phun cũ) lấy từ công thức ĐÃ DUYỆT hiện hành thay cho bảng Sheet cũ */
  G.ctDongCu = () => { const S0 = S.dm; if (!S0 || !G.ctDS) return; const ds = G.ctDS().moi.filter((c) => c.tt === 'Đã duyệt' && !G.ctThieu(c).length); if (!ds.length) return;
    S0.congThuc = [].concat(...ds.map((c) => c.tp.map((t) => { const th = (S0.thuoc || []).find((z) => z.ma === t.ma) || {};
      return { 'Mã CT': c.ma, 'Tên công thức': c.ten, 'Loại': c.loai, 'Vấn đề': c.vd, 'Cơ sở tính': c.coso, 'Mã vật tư': t.ma, 'Sản phẩm': th.tenNgan || th.ten || t.ten || t.ma, 'Định lượng': t.dl,
        'Liều / bình': c.coso === 'Theo bình' ? t.dl : '', 'ĐVT': t.dv, 'Đang dùng': 'Có', 'Trạng thái duyệt': 'Đã duyệt' }; }))); };
  const ctNap0 = G.ctNap; if (ctNap0) G.ctNap = async (...a) => { const r = await ctNap0(...a); try { G.ctDongCu(); } catch (e) {} return r; };
  const nap0 = G.vtNap; if (nap0) G.vtNap = async (...a) => { const r = await nap0(...a); G.dcAp(); return r; };
  const bs = G.boSungDM; if (bs) G.boSungDM = async (...a) => { const r = await bs(...a); G.dcAp(); return r; };
  let lan = 0; const t0 = setInterval(() => { lan++; if (S && S.dm && S.dm.thuoc && S.dm.thuoc.length) { G.dcAp(); try { G.ctDongCu(); } catch (e) {} } if (lan > 20) clearInterval(t0); }, 1500);

  /* ===== công thức cần đổi (phiên bản mới) ===== */
  const CT_DC = [
    { ma: 'CT-BT-02', dl: { TP12: 16 }, tt: 'Đã duyệt', ghi: 'Nhãn: hoa hồng bọ trĩ 0,5 kg/ha, 500 L nước = 16 g/bình 16 L; cách ly 1 ngày', url: DC.TP12.url },
    { ma: 'CT-DL-01', dl: { TP09: 10 }, ghi: 'Liều theo nhãn thán thư xoài 0,06% ≈ 10 mL/bình 16 L (cũ 16 mL). Đốm lá không có trong phạm vi đăng ký', url: DC.TP09.url },
    { ma: 'CT-TT-01', dl: { TP09: 10 }, ghi: 'Nhãn: thán thư xoài 0,06% ≈ 10 mL/bình 16 L (cũ 16 mL)', url: DC.TP09.url },
    { ma: 'CT-PT-01', dl: { TP09: 10 }, ghi: 'Liều theo nhãn thán thư 0,06% ≈ 10 mL/bình 16 L (cũ 16 mL). Phấn trắng không có trong phạm vi đăng ký', url: DC.TP09.url },
    { ma: 'CT-CL-01', dl: { TP09: 10 }, ghi: 'Do nấm. Liều theo nhãn thán thư 0,06% ≈ 10 mL/bình 16 L (cũ 16 mL)', url: DC.TP09.url },
    { ma: 'CT-TT-02', dl: { 'VTM-T11': 16 }, tt: 'Đã duyệt', ghi: 'Nhãn: thán thư hồ tiêu 0,1% = 16 mL/bình 16 L; cách ly 10 ngày', url: DC['VTM-T11'].url },
    { ma: 'CT-DL-02', dl: { 'VTM-T11': 16 }, tt: 'Chờ duyệt', ghi: 'Liều theo nhãn 0,1% = 16 mL/bình 16 L (cũ 10 mL). Đốm lá không có trong phạm vi đăng ký: anh duyệt nếu dùng', url: DC['VTM-T11'].url },
    { ma: 'CT-TR-01', dl: { TP08: 32 }, tt: 'Chờ duyệt', ghi: 'Đăng ký thối rễ, chết nhanh (0,25% = 40 g) đã hết hạn 26/10/2025. Nồng độ cao nhất còn đăng ký là 0,2% (vải) = 32 g/bình 16 L: anh duyệt nếu dùng', url: DC.TP08.url },
    { ma: 'CT-CL-02', dl: { TP08: 27 }, tt: 'Chờ duyệt', ghi: 'Đăng ký bạc lá (vi khuẩn) đã hết hạn. Liều hoa hồng còn đăng ký ≈ 27 g/bình 16 L: anh duyệt nếu dùng', url: DC.TP08.url },
    { ma: 'CT-SAL-02', tt: 'Ngưng', ghi: 'Decis 2.5EC hết hạn đăng ký 04/06/2023', url: DC.TP06.url },
    { ma: 'CT-KIEN-01', tt: 'Ngưng', ghi: 'Decis 2.5EC hết hạn đăng ký 04/06/2023: cần chọn thuốc trị kiến khác có đăng ký', url: DC.TP06.url },
    { ma: 'CT-SDT-02', tt: 'Ngưng', ghi: 'Virtako 40WG hết hạn đăng ký 08/10/2025', url: DC['VTM-T08'].url },
    { ma: 'CT-TT-03', tt: 'Ngưng', ghi: 'Antracol 70WP hết hạn đăng ký 26/10/2025', url: DC['VTM-T13'].url },
    { ma: 'CT-TR-03', dl: { 'VTM-T12': 48 }, tt: 'Chờ duyệt', ghi: 'Trang Syngenta: hồ tiêu chết nhanh 0,3% = 48 g/bình 16 L (cũ 40 g), cách ly 14 ngày. Thối rễ cây cảnh không có trong phạm vi đăng ký: anh duyệt nếu dùng', url: 'https://www.syngenta.com.vn/ridomil-goldr-68wg' },
    { ma: 'CT-OC-01', dl: { TP15: 2 }, tt: 'Đã duyệt', ghi: 'Toxbait 60AB (Metaldehyde 60 g/kg): rải 2 kg/1.000 m² = 2 g/m² quanh gốc, chiều mát. Theo bảng TBP 11/12/2026' },
    { ma: 'CT-TR-02', tt: 'Thiếu căn cứ', ghi: 'Vaniva 450SC là thuốc trừ tuyến trùng (Cyclobutrifluram), không trị nấm thối rễ. Chỉ dùng khi xác định có tuyến trùng, cần liều theo nhãn', url: DC.TP14.url },
  ];
  G.CT_DC = CT_DC;
  /* công thức mới (chưa có trong bảng cũ) */
  const CT_MOI = [
    { ma: 'CT-NHEN-01', ten: 'Nhện đỏ · Nilmite', loai: 'Phun thuốc', nhom: 'Tất cả', vd: 'Nhện đỏ', pt: 'Phun ướt đều cả 2 mặt lá (nhện ở mặt dưới), chiều mát', coso: 'Theo bình', V0: 16, A0: '',
      tp: [['VTM-T15', 6, 'mL']], tt: 'Đã duyệt', ghi: 'Nilmite 550SC (Fenbutatin oxide 550 g/L): hoa kiểng 30–40 mL/100 L ≈ 5–6,5 mL/bình 16 L, cách ly 7 ngày. Không pha với chất kiềm, thuốc gốc đồng, phân bón lá nhiều đạm. Theo bảng TBP 11/12/2026' },
  ];
  G.CT_MOI = CT_MOI;
  const num = (v) => +String(v == null ? '' : v).replace(',', '.') || 0;
  /* áp đối chiếu: VatTuDanhMuc (cách ly, nguồn) + công thức phiên bản mới. Chạy lại không tạo trùng */
  G.dcCapNhat = async () => {
    if (!(G.laAnhVu && G.laAnhVu())) throw new Error('Chỉ Trưởng bộ phận cập nhật');
    const vt = await G.vtNap(true); await G.ctNap(true); let suaVT = 0; let moiCT = 0;
    for (const r of vt) { const d = DC[r['Mã vật tư']]; if (!d) continue; const cl = d.cl == null ? '' : d.cl;
      const doi = { 'Cách ly (ngày)': cl, 'Nguồn': NG + (d.url ? ' · ' + d.url : ''), 'Ghi chú': [r['Ghi chú'] && !String(r['Ghi chú']).includes(MOC) ? r['Ghi chú'] : '', MOC + ': ' + (d.dk ? 'ĐK ' + d.dk + (d.den ? ' (đến ' + d.den + ')' : '') + ' · ' : '') + d.tt + '. ' + (d.ghi || '')].filter(Boolean).join(' | ') };
      if (d.tt === HET && !CHO_PHEP[r['Mã vật tư']]) doi['Trạng thái'] = 'Ngưng dùng';
      if (String(r['Cách ly (ngày)']) === String(cl) && String(r['Ghi chú'] || '').includes(MOC)) continue;
      await API.goi('sua', { bang: 'VatTuDanhMuc', khoa: { 'Mã vật tư': r['Mã vật tư'] }, doi, lyDo: 'Đối chiếu Cục BVTV ' + NGAY }); suaVT++; }
    const moi = G.ctDS().moi;
    for (const c of CT_MOI) { if (moi.some((y) => y.ma === c.ma)) continue;
      await API.goi('ghiNhieu', { bang: 'CongThucPha', imLang: true, dong: c.tp.map((x, i) => { const th = (S.dm.thuoc || []).find((z) => z.ma === x[0]) || {};
        return { 'Mã CT': c.ma, 'Phiên bản': 1, 'STT': i + 1, 'Tên công thức': c.ten, 'Loại': c.loai, 'Nhóm cây': c.nhom, 'Vấn đề': c.vd, 'Phương thức': c.pt, 'Cơ sở tính': c.coso, 'Dung tích bình chuẩn (L)': c.V0, 'Diện tích chuẩn (m²)': c.A0,
          'Mã vật tư': x[0], 'Sản phẩm': th.tenNgan || th.ten || x[0], 'Định lượng': x[1], 'Liều / bình': x[1], 'ĐVT': x[2], 'Nguồn đối chiếu': 'Nhãn do Trưởng bộ phận cung cấp 11/12/2026',
          'Trạng thái duyệt': c.tt, 'Người duyệt': 'Trưởng bộ phận (bảng nhãn 11/12/2026)', 'Lúc duyệt': API.bayGio(), 'Ghi chú': MOC + ': ' + c.ghi, 'Đang dùng': 'Có' }; }) });
      moiCT++; }
    for (const x of CT_DC) { const c = moi.find((y) => y.ma === x.ma); if (!c || String(c.ghi).includes(MOC)) continue; const pb = c.pb + 1; const tt = x.tt || c.tt;
      await API.goi('ghiNhieu', { bang: 'CongThucPha', imLang: true, dong: c.tp.map((t, i) => { const dl = x.dl && x.dl[t.ma] != null ? x.dl[t.ma] : t.dl; const th = (S.dm.thuoc || []).find((z) => z.ma === t.ma) || {};
        return { 'Mã CT': c.ma, 'Phiên bản': pb, 'STT': i + 1, 'Tên công thức': c.ten, 'Loại': c.loai, 'Nhóm cây': c.nhom, 'Vấn đề': c.vd, 'Phương thức': c.pt, 'Cơ sở tính': c.coso, 'Dung tích bình chuẩn (L)': c.V0, 'Diện tích chuẩn (m²)': c.A0 || '',
          'Mã vật tư': t.ma, 'Sản phẩm': th.tenNgan || th.ten || t.ten, 'Định lượng': dl, 'Liều / bình': c.coso === 'Theo bình' ? dl : '', 'ĐVT': t.dv, 'Nguồn đối chiếu': NG + (x.url ? ' · ' + x.url : ''),
          'Trạng thái duyệt': tt, 'Người duyệt': tt === 'Đã duyệt' ? 'Trưởng bộ phận (lệnh cập nhật theo nhãn ' + NGAY + ')' : '', 'Lúc duyệt': tt === 'Đã duyệt' ? API.bayGio() : '', 'Ghi chú': MOC + ': ' + x.ghi, 'Đang dùng': tt === 'Đã duyệt' ? 'Có' : 'Không' }; }) });
      await API.goi('sua', { bang: 'CongThucPha', khoa: { 'Mã CT': c.ma, 'Phiên bản': String(c.pb) }, doi: { 'Trạng thái duyệt': 'Thay thế', 'Đang dùng': 'Không' }, lyDo: 'Có phiên bản ' + pb + ' (đối chiếu Cục BVTV)' }).catch(() => {});
      moiCT++; }
    await G.vtNap(true); await G.ctNap(true); return { suaVT, moiCT };
  };

  /* tự áp 1 lần khi Trưởng bộ phận mở app (lệnh cập nhật theo nhãn 11/12/2026) */
  let tuChay = false; const tAuto = setInterval(async () => { if (tuChay || !(G.laAnhVu && G.laAnhVu()) || !(S.dm && S.dm.thuoc && S.dm.thuoc.length)) return; tuChay = true;
    try { await G.ctNap(true); if (!G.ctDS().moi.length) { tuChay = false; return; } clearInterval(tAuto); const ds0 = G.ctDS().moi; const can = ds0.some((c) => CT_DC.some((x) => x.ma === c.ma) && !String(c.ghi).includes(MOC)) || CT_MOI.some((x) => !ds0.some((c) => c.ma === x.ma)); if (!can) return;
      const r = await G.dcCapNhat(); if (r.suaVT || r.moiCT) bao(`Đã áp đối chiếu thuốc BVTV: ${r.suaVT} vật tư, ${r.moiCT} công thức`); } catch (e) { tuChay = false; } }, 6000);
  /* ===== hiển thị: màn Công thức pha thêm bảng đối chiếu + nút cập nhật ===== */
  const MAU = { [HL]: 'xanh', [HET]: 'do', [LT]: 'cam', [CDC]: '' };
  G.dcHtml = () => `<div class="the"><h3 style="margin-top:0">Đối chiếu nguồn chính thống · ${NGAY}</h3><p class="mo" style="margin-top:0">Danh mục được phép (TT 75/2025, TT 28/2026) và nhãn đăng ký trên hệ thống Cục BVTV. Cách ly lấy số dài nhất trong các cây đã đăng ký.</p>
    <div class="cuon"><table class="bang"><tr><th>Mã</th><th>Thuốc</th><th>Đăng ký</th><th>Tình trạng</th><th>Liều theo nhãn</th><th>Cách ly</th><th>Ghi chú</th></tr>
    ${Object.entries(DC).map(([ma, d]) => `<tr><td><b>${esc(ma)}</b></td><td>${d.url ? `<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.ten)}</a>` : esc(d.ten)}</td><td>${esc(d.dk || '')}${d.den ? '<div class="mo">đến ' + esc(d.den) + '</div>' : ''}</td>
      <td><span class="chip ${MAU[d.tt] || ''}">${esc(d.tt)}</span></td><td>${esc(d.lieu || '—')}</td><td>${d.cl == null ? '<span class="mo">chưa có</span>' : esc(d.cl) + ' ngày'}</td><td class="mo">${esc(d.ghi || '')}</td></tr>`).join('')}</table></div>
    ${G.laAnhVu && G.laAnhVu() ? '<button class="nut chinh rong" id="dcCN" style="margin-top:8px">⟳ Áp đối chiếu vào danh mục và công thức</button>' : ''}</div>`;
  new MutationObserver(() => { if (!/^#\/congthuc/.test(location.hash)) return; const m = document.getElementById('noiDung'); if (!m || m.querySelector('#dcKhoi') || !m.querySelector('.the')) return;
    const k = document.createElement('div'); k.id = 'dcKhoi'; k.innerHTML = G.dcHtml(); const dau = m.querySelector('.nhom-nut'); (dau && dau.nextSibling) ? m.insertBefore(k, dau.nextSibling) : m.prepend(k);
    const b = k.querySelector('#dcCN'); if (b) b.onclick = () => chay(async () => { const r = await G.dcCapNhat(); bao(r.suaVT || r.moiCT ? `Đã cập nhật ${r.suaVT} vật tư, ${r.moiCT} công thức` : 'Đã đúng, không có gì đổi'); G.taiLai && G.taiLai(); }, b); }).observe(document.documentElement, { childList: true, subtree: true });
})();
