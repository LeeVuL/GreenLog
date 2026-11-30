/* GreenLog 0.4.11 · mục 180: thư viện dịch hại theo nhóm cây (≥10 loại mỗi cây, gồm nấm, vi khuẩn)
   mỗi loại 3 công thức luân phiên khác nhóm tác động (IRAC cho sâu, FRAC cho nấm) để tránh kháng thuốc.
   Liều là liều thường dùng cho bình 16 lít; luôn đối chiếu nhãn sản phẩm và Danh mục thuốc BVTV được phép sử dụng tại Việt Nam.
   Không dùng hoạt chất đã bị loại khỏi danh mục (carbendazim, benomyl, thiophanate-methyl, glyphosate, 2,4-D, paraquat, chlorpyrifos ethyl…). */
(function () {
  const G = window.GL;
  /* sp: tên sản phẩm (khớp danh mục thuốc nếu có), hc: hoạt chất, nhom: nhóm tác động, lieu: liều / bình 16 L, dvt */
  const SP = {
    movento: { sp: 'Movento 150OD', hc: 'Spirotetramat', nhom: 'IRAC 23', lieu: 16, dvt: 'ml' },
    closer: { sp: 'Closer 500WG', hc: 'Sulfoxaflor', nhom: 'IRAC 4C', lieu: 4, dvt: 'g' },
    oshin: { sp: 'Oshin 20WP', hc: 'Dinotefuran', nhom: 'IRAC 4A', lieu: 10, dvt: 'g', loai: 'Thuốc trừ sâu' },
    chess: { sp: 'Chess 50WG', hc: 'Pymetrozine', nhom: 'IRAC 9B', lieu: 8, dvt: 'g', loai: 'Thuốc trừ sâu' },
    radiant: { sp: 'Radiant 60SC', hc: 'Spinetoram', nhom: 'IRAC 5', lieu: 15, dvt: 'ml' },
    minecto: { sp: 'Minecto Star 60WG', hc: 'Cyantraniliprole + Pymetrozine', nhom: 'IRAC 28 + 9B', lieu: 16, dvt: 'g' },
    abamectin: { sp: 'Reasgant 3.6EC', hc: 'Abamectin', nhom: 'IRAC 6', lieu: 10, dvt: 'ml', loai: 'Thuốc trừ sâu, nhện' },
    oberon: { sp: 'Oberon 240SC', hc: 'Spiromesifen', nhom: 'IRAC 23', lieu: 8, dvt: 'ml', loai: 'Thuốc trừ nhện' },
    nissorun: { sp: 'Nissorun 5EC', hc: 'Hexythiazox', nhom: 'IRAC 10A', lieu: 8, dvt: 'ml', loai: 'Thuốc trừ nhện' },
    admiral: { sp: 'Admiral 10EC', hc: 'Pyriproxyfen', nhom: 'IRAC 7C', lieu: 10, dvt: 'ml', loai: 'Thuốc trừ sâu' },
    prevathon: { sp: 'Prevathon 5SC', hc: 'Chlorantraniliprole', nhom: 'IRAC 28', lieu: 25, dvt: 'ml' },
    emamectin: { sp: 'Proclaim 5WG', hc: 'Emamectin benzoate', nhom: 'IRAC 6', lieu: 5, dvt: 'g', loai: 'Thuốc trừ sâu' },
    bt: { sp: 'Delfin WG', hc: 'Bacillus thuringiensis', nhom: 'IRAC 11A (sinh học)', lieu: 15, dvt: 'g', loai: 'Thuốc trừ sâu sinh học' },
    decis: { sp: 'Decis Repel 2.5EC', hc: 'Deltamethrin', nhom: 'IRAC 3A', lieu: 10, dvt: 'ml' },
    actara: { sp: 'Actara 25WG', hc: 'Thiamethoxam', nhom: 'IRAC 4A', lieu: 4, dvt: 'g', loai: 'Thuốc trừ sâu' },
    padan: { sp: 'Padan 95SP', hc: 'Cartap', nhom: 'IRAC 14', lieu: 20, dvt: 'g', loai: 'Thuốc trừ sâu' },
    padanG: { sp: 'Padan 4G', hc: 'Cartap (hạt)', nhom: 'IRAC 14', lieu: 50, dvt: 'g/cây', loai: 'Thuốc trừ sâu', khongPha: true },
    metarhizium: { sp: 'Ometar (nấm xanh)', hc: 'Metarhizium anisopliae', nhom: 'Sinh học', lieu: 30, dvt: 'g', loai: 'Thuốc trừ sâu sinh học' },
    pheromone: { sp: 'Bẫy pheromone đuông dừa', hc: 'Ferrugineol', nhom: 'Bẫy, không phun', lieu: 1, dvt: 'bẫy/0,5 ha', loai: 'Bẫy', khongPha: true },
    virtako: { sp: 'Virtako 40WG', hc: 'Chlorantraniliprole + Thiamethoxam', nhom: 'IRAC 28 + 4A', lieu: 3, dvt: 'g', loai: 'Thuốc trừ sâu' },
    toxbait: { sp: 'Tox Bait (bả ốc)', hc: 'Metaldehyde', nhom: 'Bả ốc', lieu: 300, dvt: 'g/100 m²', khongPha: true },
    neem: { sp: 'Vineem 1500EC', hc: 'Azadirachtin', nhom: 'Thảo mộc', lieu: 20, dvt: 'ml', loai: 'Thuốc trừ sâu sinh học' },
    amistartop: { sp: 'Amistar Top 325SC', hc: 'Azoxystrobin + Difenoconazole', nhom: 'FRAC 11 + 3', lieu: 10, dvt: 'ml', loai: 'Thuốc trừ nấm' },
    amistar: { sp: 'Amistar 250SC', hc: 'Azoxystrobin', nhom: 'FRAC 11', lieu: 8, dvt: 'ml', loai: 'Thuốc trừ nấm' },
    mancozeb: { sp: 'Dithane M-45 80WP', hc: 'Mancozeb', nhom: 'FRAC M3', lieu: 40, dvt: 'g', loai: 'Thuốc trừ nấm' },
    antracol: { sp: 'Antracol 70WP', hc: 'Propineb', nhom: 'FRAC M3', lieu: 40, dvt: 'g', loai: 'Thuốc trừ nấm' },
    coc85: { sp: 'Coc 85WP', hc: 'Copper oxychloride', nhom: 'FRAC M1', lieu: 30, dvt: 'g', loai: 'Thuốc trừ nấm, khuẩn' },
    kocide: { sp: 'Kocide 46.1WG', hc: 'Copper hydroxide', nhom: 'FRAC M1', lieu: 20, dvt: 'g', loai: 'Thuốc trừ nấm, khuẩn' },
    anvil: { sp: 'Anvil 5SC', hc: 'Hexaconazole', nhom: 'FRAC 3', lieu: 20, dvt: 'ml', loai: 'Thuốc trừ nấm' },
    kumulus: { sp: 'Kumulus 80WG', hc: 'Lưu huỳnh', nhom: 'FRAC M2', lieu: 40, dvt: 'g', loai: 'Thuốc trừ nấm, nhện' },
    aliette: { sp: 'Aliette 800WG', hc: 'Fosetyl-aluminium', nhom: 'FRAC P07', lieu: 40, dvt: 'g' },
    ridomil: { sp: 'Ridomil Gold 68WG', hc: 'Metalaxyl-M + Mancozeb', nhom: 'FRAC 4 + M3', lieu: 40, dvt: 'g', loai: 'Thuốc trừ nấm' },
    tricho: { sp: 'Trichoderma (nấm đối kháng)', hc: 'Trichoderma spp.', nhom: 'Sinh học', lieu: 100, dvt: 'g (tưới gốc)', loai: 'Chế phẩm sinh học' },
    validacin: { sp: 'Validacin 5SL', hc: 'Validamycin', nhom: 'FRAC 26', lieu: 30, dvt: 'ml', loai: 'Thuốc trừ nấm' },
    kasumin: { sp: 'Kasumin 2SL', hc: 'Kasugamycin', nhom: 'FRAC 24', lieu: 30, dvt: 'ml', loai: 'Thuốc trừ khuẩn' },
    starner: { sp: 'Starner 20WP', hc: 'Oxolinic acid', nhom: 'FRAC 31', lieu: 20, dvt: 'g', loai: 'Thuốc trừ khuẩn' },
    vaniva: { sp: 'Vaniva 450SC', hc: 'theo nhãn', nhom: 'Tuyến trùng, nấm rễ', lieu: 20, dvt: 'ml' },
    paecilo: { sp: 'Palila 500WP', hc: 'Paecilomyces lilacinus', nhom: 'Sinh học', lieu: 50, dvt: 'g (tưới gốc)', loai: 'Chế phẩm sinh học' },
    thanho: { sp: 'Thần Hổ', hc: 'Chất bám dính, loang trải', nhom: 'Phụ gia', lieu: 5, dvt: 'ml' },
  };
  const CT = (a, b, c, ghi) => ({ ct: [a, b, c].map((x) => (typeof x === 'string' ? SP[x] : x)), ghi: ghi || '' });
  const THU_CONG = (t) => ({ sp: t, hc: '', nhom: 'Thủ công, canh tác', lieu: '', dvt: '', khongPha: true, thuCong: true });
  /* loai: Côn trùng / Nhện / Nấm / Vi khuẩn / Tuyến trùng / Nhuyễn thể */
  const SAU = {
    'Rệp sáp': { loai: 'Côn trùng', nhan: 'Cụm trắng như bông ở nách lá, đọt, rễ; lá dính, muội đen', ...CT('movento', 'closer', 'oshin', 'Thêm Thần Hổ 5 ml cho thuốc bám qua lớp sáp. Phun lại sau 10–14 ngày, đổi sang công thức kế tiếp.') },
    'Rệp vảy': { loai: 'Côn trùng', nhan: 'Vảy nâu, trắng bám chặt thân, gân lá; cây vàng, suy', ...CT('movento', 'oshin', THU_CONG('Chà bỏ bằng bàn chải mềm + lau cồn 70° (cây nội thất)'), 'Chỉ phun khi rệp non mới nở (vảy mềm).') },
    'Rệp muội': { loai: 'Côn trùng', nhan: 'Rệp nhỏ xanh, đen bám đọt non; lá xoăn, dính', ...CT('closer', 'chess', 'neem') },
    'Bọ trĩ': { loai: 'Côn trùng', nhan: 'Lá non xoăn, cuốn, vệt bạc; hoa thâm, rụng nụ', ...CT('radiant', 'abamectin', 'minecto', 'Phun chiều mát, ướt đều mặt dưới lá và nụ.') },
    'Nhện đỏ': { loai: 'Nhện', nhan: 'Lá lấm tấm vàng bạc, mặt dưới có tơ mịn, chấm đỏ li ti; nặng khi nắng nóng', ...CT('abamectin', 'oberon', 'nissorun', 'Không dùng thuốc nhóm Cúc (Decis) vì làm nhện bùng phát.') },
    'Rầy phấn trắng': { loai: 'Côn trùng', nhan: 'Đàn rầy trắng bay lên khi chạm lá; trứng mặt dưới lá', ...CT('admiral', 'oshin', 'movento') },
    'Sâu ăn lá': { loai: 'Côn trùng', nhan: 'Lá bị khuyết, thủng; có phân sâu đen dưới tán', ...CT('prevathon', 'emamectin', 'bt', 'Phun khi sâu còn nhỏ, chiều mát.') },
    'Sâu đục thân, cành': { loai: 'Côn trùng', nhan: 'Lỗ đục có mùn cưa, nhựa chảy; cành héo đột ngột', ...CT('prevathon', 'virtako', THU_CONG('Cắt bỏ cành bị đục, dùng dây thép luồn giết sâu trong lỗ'), 'Bơm thuốc vào lỗ đục rồi bịt bằng đất sét.') },
    'Bọ cánh cứng hại dừa': { loai: 'Côn trùng', nhan: 'Lá ngọn chưa nở bị gặm thành vệt nâu, lá cháy khô từ ngọn (Brontispa)', ...CT('metarhizium', 'actara', 'padan', 'Phun, rải vào nõn lá ngọn. Có thể dùng túi thuốc họ dừa treo nõn.') },
    'Đuông dừa': { loai: 'Côn trùng', nhan: 'Lỗ đục ở thân, gốc tàu lá có dịch nâu mùi chua; ngọn héo, gãy', ...CT('pheromone', 'prevathon', 'padanG', 'Bơm Prevathon 30 ml / 1 lít nước vào lỗ đục rồi bịt lại. Chặt bỏ, đốt cây chết.') },
    'Bọ hung hại dừa': { loai: 'Côn trùng', nhan: 'Lỗ đục ở nách bẹ ngọn, lá non mở ra bị cắt hình chữ V (Oryctes)', ...CT('padanG', 'metarhizium', THU_CONG('Dùng móc sắt bắt bọ trong lỗ, dọn đống mùn, thân mục quanh khu (nơi đẻ trứng)')) },
    'Sùng trắng (ấu trùng bọ hung)': { loai: 'Côn trùng', nhan: 'Cỏ vàng từng mảng, nhấc lên như thảm vì rễ bị cắn; đào thấy sâu trắng cong chữ C', ...CT('virtako', 'metarhizium', 'prevathon', 'Tưới đẫm nước sau khi xử lý để thuốc ngấm xuống vùng rễ.') },
    'Dế nhũi': { loai: 'Côn trùng', nhan: 'Đường đất nổi gồ trên mặt cỏ, cỏ héo theo vệt', ...CT('padanG', 'metarhizium', THU_CONG('Đổ nước xà phòng (30 ml/4 lít) để dế bò lên rồi bắt')) },
    'Sâu keo hại cỏ': { loai: 'Côn trùng', nhan: 'Cỏ bị cắn trụi từng vệt, ban đêm thấy sâu; chim tụ lại mổ', ...CT('prevathon', 'emamectin', 'bt', 'Phun chiều tối.') },
    'Ruồi đục quả': { loai: 'Côn trùng', nhan: 'Quả có chấm đen nhỏ, thối nhũn bên trong, có dòi', ...CT(THU_CONG('Bẫy Methyl eugenol treo tán'), 'neem', THU_CONG('Bao quả, nhặt quả rụng chôn sâu'), 'Cây ăn trái gần khách: ưu tiên bẫy và bao quả.') },
    'Ruồi đất (ruồi nấm)': { loai: 'Côn trùng', nhan: 'Ruồi đen nhỏ bay quanh chậu, ấu trùng trong giá thể ẩm', ...CT('bt', THU_CONG('Để giá thể khô mặt 2–3 cm giữa 2 lần tưới'), THU_CONG('Bẫy dính vàng cắm chậu')) },
    'Đốm lá': { loai: 'Nấm', nhan: 'Đốm nâu, đen tròn có viền vàng; lá vàng rụng sớm', ...CT('amistartop', 'mancozeb', 'coc85', 'Cắt bỏ lá bệnh, tránh tưới lên lá chiều tối.') },
    'Thán thư': { loai: 'Nấm', nhan: 'Vết cháy nâu lõm ở mép, chóp lá có vòng đồng tâm; cành khô ngọn', ...CT('amistartop', 'antracol', 'kocide') },
    'Phấn trắng': { loai: 'Nấm', nhan: 'Lớp bột trắng như phấn trên lá, đọt; lá biến dạng', ...CT('anvil', 'kumulus', 'amistar', 'Lưu huỳnh không phun khi trời trên 32°C.') },
    'Gỉ sắt': { loai: 'Nấm', nhan: 'Mụn nhỏ màu cam, nâu đỏ mặt dưới lá; chạm vào ra bột', ...CT('anvil', 'amistar', 'mancozeb') },
    'Nấm hồng': { loai: 'Nấm', nhan: 'Lớp nấm màu hồng trắng bám vỏ cành, nứt vỏ, cành khô', ...CT('validacin', 'kocide', 'anvil', 'Cạo vết bệnh rồi quét thuốc đặc (Kocide 100 g/1 lít).') },
    'Muội đen': { loai: 'Nấm', nhan: 'Lớp đen như bồ hóng phủ mặt lá (do rệp, rầy tiết mật)', ...CT(THU_CONG('Trị rệp sáp, rệp muội, rầy trước'), 'coc85', THU_CONG('Phun rửa nước sạch có pha xà phòng loãng')) },
    'Thối rễ, thối gốc': { loai: 'Nấm', nhan: 'Cây héo dù đất ẩm, gốc thâm nhũn, rễ nâu đen bong vỏ (Phytophthora, Pythium)', ...CT('aliette', 'ridomil', 'tricho', 'Tưới gốc. Cải thiện thoát nước, không tưới đẫm liên tục.') },
    'Thối nõn': { loai: 'Nấm', nhan: 'Lá ngọn dừa, cau vàng rồi rút ra dễ dàng, nõn thối mùi hôi', ...CT('aliette', 'ridomil', 'kocide', 'Cắt sạch phần thối, đổ thuốc vào nõn.') },
    'Đốm nâu cỏ (Rhizoctonia)': { loai: 'Nấm', nhan: 'Vòng tròn cỏ nâu khô đường kính 0,3–1 m, viền sẫm buổi sáng', ...CT('validacin', 'amistar', 'anvil', 'Giảm đạm, tưới sáng sớm, không tưới chiều.') },
    'Đốm đô la cỏ': { loai: 'Nấm', nhan: 'Đốm nhỏ cỡ đồng xu màu rơm trên mặt cỏ, sáng có tơ nấm', ...CT('anvil', 'amistartop', 'mancozeb', 'Bón bổ sung đạm nhẹ nếu cỏ đói.') },
    'Thối rễ cỏ (Pythium)': { loai: 'Nấm', nhan: 'Mảng cỏ nhũn, bóng nhờn sau mưa nóng, lan theo dòng nước', ...CT('ridomil', 'aliette', 'tricho') },
    'Cháy lá vi khuẩn': { loai: 'Vi khuẩn', nhan: 'Vết úng nước rồi cháy nâu có viền vàng, lan theo gân lá; rỉ dịch khi ẩm', ...CT('kocide', 'kasumin', 'starner', 'Cắt bỏ phần bệnh, sát trùng dụng cụ cắt.') },
    'Thối nhũn vi khuẩn': { loai: 'Vi khuẩn', nhan: 'Gốc, củ, thân mọng nước thối nhũn, mùi hôi (Erwinia)', ...CT('kasumin', 'starner', 'kocide') },
    'Héo xanh vi khuẩn': { loai: 'Vi khuẩn', nhan: 'Cây héo rũ khi lá còn xanh, cắt thân ngâm nước có dịch trắng đục chảy ra', ...CT(THU_CONG('Nhổ bỏ cây bệnh, rải vôi hố trồng'), 'kasumin', 'tricho', 'Không chữa được cây đã héo; xử lý để chặn lây sang cây bên cạnh.') },
    'Tuyến trùng rễ': { loai: 'Tuyến trùng', nhan: 'Rễ có nốt sần, u bướu; cây còi, vàng dù bón đủ', ...CT('vaniva', 'paecilo', 'abamectin', 'Tưới gốc. Bổ sung phân hữu cơ hoai.') },
    'Ốc sên': { loai: 'Nhuyễn thể', nhan: 'Lá non bị gặm, vệt nhớt bạc trên lá, lối đi', ...CT('toxbait', THU_CONG('Bắt tay buổi tối sau mưa'), THU_CONG('Rắc vôi bột, tro quanh gốc')) },
    'Ốc bươu vàng': { loai: 'Nhuyễn thể', nhan: 'Ổ trứng hồng trên thân, thành hồ; lá súng, sen bị cắn', ...CT(THU_CONG('Vớt ốc, cạo bỏ ổ trứng hồng mỗi tuần'), THU_CONG('Đặt cọc tre làm nơi đẻ để dễ thu trứng'), THU_CONG('Thả cá ăn ốc non nếu hồ có cá')), ghi: 'Không dùng thuốc diệt ốc trong hồ có cá.' },
    'Rệp đen súng, sen': { loai: 'Côn trùng', nhan: 'Rệp đen bám dày mặt lá súng, sen nổi', ...CT(THU_CONG('Dìm lá xuống nước, dùng vòi xịt nước cuốn rệp'), THU_CONG('Cắt bỏ lá bị nặng'), 'neem'), ghi: 'Hồ có cá: chỉ xử lý thủ công.' },
    'Thối thân cây thủy sinh': { loai: 'Nấm', nhan: 'Thân, cuống lá nhũn đen dưới mặt nước', ...CT(THU_CONG('Cắt bỏ phần thối, vớt lá mục'), THU_CONG('Thay 1/3 nước, tăng tuần hoàn'), THU_CONG('Giảm phân bón viên trong chậu')), ghi: 'Không phun thuốc xuống hồ.' },
    'Tảo, rêu hồ': { loai: 'Tảo', nhan: 'Nước xanh đục, sợi rêu bám thành, lá', ...CT(THU_CONG('Vớt rêu, cọ thành hồ'), THU_CONG('Tăng cây che mặt nước (súng, bèo) lên 50–60%'), THU_CONG('Giảm phân, kiểm tra bơm lọc')) },
    'Đốm lá thủy sinh': { loai: 'Nấm', nhan: 'Lá súng, sen có đốm nâu loang, mép thối', ...CT(THU_CONG('Cắt bỏ lá bệnh ngay'), THU_CONG('Giữ mực nước ổn định'), THU_CONG('Giãn mật độ cây')) },
  };
  const NHOM = {
    'Cây bóng mát': ['Rệp sáp', 'Rệp muội', 'Bọ trĩ', 'Nhện đỏ', 'Sâu ăn lá', 'Sâu đục thân, cành', 'Đốm lá', 'Thán thư', 'Nấm hồng', 'Muội đen', 'Thối rễ, thối gốc', 'Cháy lá vi khuẩn'],
    'Họ dừa, cau': ['Bọ cánh cứng hại dừa', 'Đuông dừa', 'Bọ hung hại dừa', 'Rệp sáp', 'Nhện đỏ', 'Sâu ăn lá', 'Thối nõn', 'Đốm lá', 'Thán thư', 'Cháy lá vi khuẩn', 'Thối rễ, thối gốc'],
    'Cây bụi – Cây viền': ['Rệp sáp', 'Rệp muội', 'Bọ trĩ', 'Nhện đỏ', 'Rầy phấn trắng', 'Sâu ăn lá', 'Đốm lá', 'Thán thư', 'Phấn trắng', 'Muội đen', 'Thối rễ, thối gốc', 'Cháy lá vi khuẩn', 'Ốc sên'],
    'Cây hoa – Hoa thời vụ': ['Rệp muội', 'Bọ trĩ', 'Nhện đỏ', 'Rầy phấn trắng', 'Sâu ăn lá', 'Đốm lá', 'Phấn trắng', 'Thán thư', 'Gỉ sắt', 'Thối rễ, thối gốc', 'Cháy lá vi khuẩn', 'Thối nhũn vi khuẩn', 'Ốc sên', 'Tuyến trùng rễ'],
    'Cỏ thảm – Phủ nền': ['Sâu keo hại cỏ', 'Sùng trắng (ấu trùng bọ hung)', 'Dế nhũi', 'Rệp sáp', 'Đốm nâu cỏ (Rhizoctonia)', 'Đốm đô la cỏ', 'Gỉ sắt', 'Thối rễ cỏ (Pythium)', 'Đốm lá', 'Tuyến trùng rễ', 'Ốc sên'],
    'Cây nội thất – Cây bóng râm': ['Rệp sáp', 'Rệp vảy', 'Nhện đỏ', 'Bọ trĩ', 'Rầy phấn trắng', 'Ruồi đất (ruồi nấm)', 'Đốm lá', 'Thán thư', 'Thối rễ, thối gốc', 'Thối nhũn vi khuẩn', 'Cháy lá vi khuẩn', 'Muội đen'],
    'Cây leo': ['Rệp sáp', 'Rệp muội', 'Bọ trĩ', 'Nhện đỏ', 'Rầy phấn trắng', 'Sâu ăn lá', 'Đốm lá', 'Thán thư', 'Phấn trắng', 'Muội đen', 'Thối rễ, thối gốc', 'Cháy lá vi khuẩn'],
    'Cây ăn trái': ['Rệp sáp', 'Rệp muội', 'Bọ trĩ', 'Nhện đỏ', 'Sâu ăn lá', 'Sâu đục thân, cành', 'Ruồi đục quả', 'Thán thư', 'Đốm lá', 'Phấn trắng', 'Thối rễ, thối gốc', 'Cháy lá vi khuẩn'],
    'Thủy sinh': ['Rệp đen súng, sen', 'Ốc bươu vàng', 'Sâu ăn lá', 'Thối thân cây thủy sinh', 'Đốm lá thủy sinh', 'Tảo, rêu hồ', 'Ốc sên', 'Rệp muội', 'Muội đen', 'Thối nhũn vi khuẩn'],
    'Rau – Gia vị': ['Rệp muội', 'Bọ trĩ', 'Nhện đỏ', 'Rầy phấn trắng', 'Sâu ăn lá', 'Ốc sên', 'Đốm lá', 'Phấn trắng', 'Thối rễ, thối gốc', 'Thối nhũn vi khuẩn', 'Héo xanh vi khuẩn', 'Tuyến trùng rễ'],
  };
  const HO_DUA = /dừa|cau|cọ|chà là|kè|palm|cau vua|cau trắng|lá nón/i;
  G.SAU_HAI = SAU; G.SAU_SP = SP;
  G.nhomSauCay = (c) => { if (!c) return []; if (HO_DUA.test(c.ten + ' ' + (c.en || ''))) return 'Họ dừa, cau'; return NHOM[c.nhom] ? c.nhom : (/cỏ/i.test(c.nhom) ? 'Cỏ thảm – Phủ nền' : 'Cây bụi – Cây viền'); };
  /* danh sách dịch hại của 1 cây: dịch hại riêng đã ghi trong danh mục + nhóm cây (≥10) */
  G.sauCuaCay = (c) => { if (!c || /Cỏ dại/i.test(c.nhom || '')) return []; const rieng = String(c.dh || '').split(',').map((x) => x.trim()).filter(Boolean); return [...new Set(rieng.concat(NHOM[G.nhomSauCay(c)] || []))]; };
  /* rau Vị garden, cây ăn trái: ưu tiên công thức sinh học, ghi chú cách ly thu hoạch */
  G.ctSau = (ten, c) => { const s = SAU[ten]; if (!s) { const g = (G.S.dm.dhThuoc || []).find((y) => y.dh === ten); return g ? { loai: '', nhan: g.nhan, ct: [{ sp: g.chinh }, { sp: g.luan }].filter((x) => x.sp), ghi: g.ghi } : null; }
    const an = c && /Rau|ăn trái/i.test(c.nhom || ''); return Object.assign({}, s, { ghi: [s.ghi, an ? 'Cây cho thu hoạch: phải qua đủ ngày cách ly trước khi hái; ưu tiên công thức sinh học.' : ''].filter(Boolean).join(' ') }); };
})();
