/* GreenLog 0.4.12 · mục 185, 186, 186a: Dự án nhà thầu (nhà thầu làm, Trưởng bộ phận theo dõi)
   - một dòng thời gian 6 bước: Chuẩn bị → Khởi công → Thi công → Nghiệm thu → Bàn giao → Bảo hành
   - mỗi bước app tự tạo khung biên bản chuẩn, ký ngay trên app (cả 2 bên), bước sau khóa đến khi bước trước ký đủ
   - mọi biên bản tự lấy thông tin dự án (chỉ đọc), sửa ở đầu dự án là mọi biên bản đổi theo
   - thanh toán gắn với biên bản nghiệm thu; lịch bảo hành tự nhắc; không xóa, không bỏ qua bước */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay, q } = G;
  const bao = (t, l) => G.bao(t, l); const hn = () => API.ngay();
  Object.assign(API.BANG, { DuAnNT: ['duan', 3], DuAnNTHoSo: ['duan', 2], DuAnNTThanhToan: ['duan', 3] });
  const BUOC = ['Chuẩn bị', 'Khởi công', 'Thi công', 'Nghiệm thu', 'Bàn giao', 'Bảo hành'];
  /* khung biên bản mỗi bước: [mã, tên, bắt buộc để qua bước, các ô cần điền] */
  const MAU = {
    'Chuẩn bị': [['BBMB', 'Biên bản bàn giao mặt bằng thi công', true, ['Hiện trạng mặt bằng', 'Mốc, ranh giới bàn giao', 'Điện, nước thi công', 'Yêu cầu an toàn, giờ làm việc trong resort']], ['HSNT', 'Hồ sơ nhà thầu (hợp đồng, bản vẽ, tiến độ, danh sách nhân sự)', true, ['Danh mục hồ sơ đã nhận', 'Bản vẽ thi công số', 'Tiến độ thi công duyệt', 'Danh sách công nhân vào resort']]],
    'Khởi công': [['BBKC', 'Biên bản khởi công', true, ['Ngày khởi công thực tế', 'Nhân sự chỉ huy công trường', 'Biện pháp thi công chính', 'Cam kết an toàn, vệ sinh, không làm phiền khách']]],
    'Thi công': [['NKTC', 'Nhật ký thi công (ghi từng ngày)', false, ['Công việc hôm nay', 'Nhân lực, máy', 'Thời tiết', 'Vướng mắc']], ['BBVL', 'Biên bản nghiệm thu vật liệu, cây đầu vào', false, ['Chủng loại, quy cách', 'Số lượng', 'Nguồn gốc', 'Kết luận: đạt / không đạt']], ['BBPS', 'Biên bản phát sinh khối lượng', false, ['Nội dung phát sinh', 'Khối lượng', 'Đơn giá đề xuất', 'Lý do']]],
    'Nghiệm thu': [['BBNT', 'Biên bản nghiệm thu hoàn thành', true, ['Khối lượng hoàn thành so với hợp đồng', 'Chất lượng (cây sống, đúng quy cách, mặt bằng sạch)', 'Tồn tại cần khắc phục, hạn khắc phục', 'Kết luận: đồng ý nghiệm thu / chưa']]],
    'Bàn giao': [['BBBG', 'Biên bản bàn giao đưa vào sử dụng', true, ['Hạng mục bàn giao', 'Hồ sơ hoàn công, bản vẽ hoàn công', 'Hướng dẫn chăm sóc, bảo trì', 'Ngày bắt đầu bảo hành']]],
    'Bảo hành': [['KTBH', 'Biên bản kiểm tra bảo hành (định kỳ)', false, ['Tình trạng cây, hạng mục', 'Số cây chết, hỏng phải thay', 'Hạn nhà thầu thay thế', 'Kết luận']], ['HTBH', 'Biên bản kết thúc bảo hành', true, ['Tình trạng cuối kỳ bảo hành', 'Tồn tại đã khắc phục', 'Đồng ý hoàn trả bảo lãnh, tiền giữ lại']]],
  };
  const TRUONG = [['ten', 'Tên dự án', true], ['nt', 'Nhà thầu', true], ['ntDD', 'Người đại diện nhà thầu'], ['ntSDT', 'Điện thoại nhà thầu'], ['hd', 'Số hợp đồng', true], ['gt', 'Giá trị hợp đồng (đồng)', false, 'so'], ['cdt', 'Chủ đầu tư', false, '', 'Công ty Cổ phần Ngôi Sao Cửa Dương'],
    ['kc', 'Ngày khởi công dự kiến', true, 'ngay'], ['ht', 'Ngày hoàn thành dự kiến', true, 'ngay'], ['bh', 'Thời hạn bảo hành (tháng)', true, 'so', '12'], ['gc', 'Phạm vi công việc', false, 'mota']];
  const COT = { ten: 'Tên', nt: 'Nhà thầu', ntDD: 'Đại diện nhà thầu', ntSDT: 'SĐT nhà thầu', hd: 'Số hợp đồng', gt: 'Giá trị HĐ', cdt: 'Chủ đầu tư', kc: 'Khởi công', ht: 'Hoàn thành dự kiến', bh: 'Bảo hành (tháng)', gc: 'Phạm vi', vt: 'Mã vị trí' };
  const so = (x) => G.so(+x || 0);
  const tai = async () => { const d = await G.docNhieu([{ bang: 'DuAnNT' }, { bang: 'DuAnNTHoSo', gioiHan: 3000 }, { bang: 'DuAnNTThanhToan' }]); return { da: d.DuAnNT || [], hs: d.DuAnNTHoSo || [], tt: d.DuAnNTThanhToan || [] }; };
  const hsCua = (d, ma) => d.hs.filter((x) => x['Mã DANT'] === ma);
  const daKy = (h) => h && h['Ký KS'] && h['Ký NT'];
  /* bước đang ở: bước đầu tiên chưa ký đủ biên bản bắt buộc */
  const buocHienTai = (d, ma) => { const hs = hsCua(d, ma); for (let i = 0; i < BUOC.length; i++) { const can = MAU[BUOC[i]].filter((m) => m[2]); if (!can.every((m) => hs.some((h) => h['Mẫu'] === m[0] && daKy(h)))) return i; } return BUOC.length; };
  const hetBH = (a) => { const bg = a._bg; if (!bg) return ''; const d = new Date(bg); d.setMonth(d.getMonth() + (+a['Bảo hành (tháng)'] || 12)); return d.toISOString().slice(0, 10); };
  /* thông tin dự án in sẵn trên mọi biên bản (chỉ đọc) */
  const dauBB = (a, buoc) => `<table class="ttda"><tr><td>Dự án</td><td><b>${esc(a['Tên'])}</b></td><td>Số hợp đồng</td><td>${esc(a['Số hợp đồng'])}</td></tr><tr><td>Nhà thầu</td><td>${esc(a['Nhà thầu'])}</td><td>Giá trị</td><td>${a['Giá trị HĐ'] ? so(a['Giá trị HĐ']) + ' đ' : '—'}</td></tr>
    <tr><td>Chủ đầu tư</td><td>${esc(a['Chủ đầu tư'] || '')}</td><td>Địa điểm</td><td>Mövenpick Resort Waverly Phu Quoc${a['Mã vị trí'] ? ' · ' + esc(G.tenVT(a['Mã vị trí'])) : ''}</td></tr><tr><td>Khởi công</td><td>${G.ngayVN(a['Khởi công'])}</td><td>Giai đoạn</td><td>${esc(buoc)}</td></tr><tr><td>Bảo hành</td><td>${esc(a['Bảo hành (tháng)'] || '')} tháng</td><td>Mã dự án</td><td>${esc(a['Mã DANT'])}</td></tr></table>`;
  const IMG = (f) => location.origin + location.pathname.replace(/index\.html$/, '') + 'img/hoso/' + f;
  const inBB = (a, h, mau) => { let nd = {}; try { nd = JSON.parse(h['Nội dung'] || '{}'); } catch (e) { nd = {}; }
    const kyO = (k) => (/^data:image\/png/.test(h[k] || '') ? `<img src="${h[k]}" style="max-height:34mm;max-width:90%">` : '');
    return `<style>*{box-sizing:border-box}body{font-family:'Be Vietnam Pro',Arial,sans-serif;font-size:11.5px;color:#14261B;margin:14mm}@page{size:A4;margin:0}.band{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #123524;padding-bottom:6px}.band img{height:40px}h1{text-align:center;font-size:17px;margin:14px 0 4px;color:#123524}.so{text-align:center;color:#5F6F63;margin-bottom:10px}
      table{width:100%;border-collapse:collapse}.ttda td{border:1px solid #D6E0CF;padding:4px 6px;background:#F6F9F2}.ttda td:nth-child(odd){color:#5F6F63;width:16%}.nd td{border:1px solid #D6E0CF;padding:6px;vertical-align:top}.nd td:first-child{width:32%;font-weight:600;background:#EEF3E6}.anh img{width:31%;height:40mm;object-fit:cover;margin:1%;border-radius:4px}
      .ky{display:flex;justify-content:space-between;margin-top:16px;text-align:center;break-inside:avoid}.ky>div{width:44%}.o-ky{height:40mm;display:flex;align-items:center;justify-content:center}</style>
      <div class="band"><img src="${IMG('mvp.svg')}"><div style="text-align:center"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><div>Độc lập – Tự do – Hạnh phúc</div></div><div style="width:90px"></div></div>
      <h1>${esc(mau[1].toUpperCase())}</h1><div class="so">Số: ${esc(h['Số'] || '')} · Ngày ${G.ngayVN(h['Ngày'])}</div>${dauBB(a, h['Bước'])}
      <table class="nd" style="margin-top:10px">${mau[3].map((k) => `<tr><td>${esc(k)}</td><td>${esc(nd[k] || '').replace(/\n/g, '<br>')}</td></tr>`).join('')}${nd['Ghi chú'] ? `<tr><td>Ghi chú</td><td>${esc(nd['Ghi chú'])}</td></tr>` : ''}</table>
      ${API.dsAnh(h['Ảnh']).length ? `<div class="anh" style="margin-top:8px">${API.dsAnh(h['Ảnh']).slice(0, 6).map((x) => `<img src="${esc(API.anhUrl(x))}">`).join('')}</div>` : ''}
      <div class="ky"><div>ĐẠI DIỆN NHÀ THẦU<br>${esc(String(a['Nhà thầu'] || '').toUpperCase())}<div class="o-ky">${kyO('Ký NT')}</div><b>${esc(h['Người ký NT'] || a['Đại diện nhà thầu'] || '')}</b></div><div>ĐẠI DIỆN KHÁCH SẠN<br>MÖVENPICK RESORT WAVERLY PHU QUOC<div class="o-ky">${kyO('Ký KS')}</div><b>Lê Vũ</b><div>Trưởng bộ phận Cảnh quan</div></div></div>`; };
  const kyCanvas = (tieuDe) => new Promise((xong) => { let da = false;
    G.hop('✍ ' + tieuDe, '<p class="mo" style="margin-top:0">Ký bằng ngón tay trong khung.</p><canvas id="cv" width="600" height="260" style="width:100%;height:auto;border:2px dashed #ccd;border-radius:12px;background:#fff;touch-action:none"></canvas><div class="nhom-nut" style="margin-top:8px"><button class="nut" id="xoa">Xóa</button><button class="nut chinh" id="l">Lưu chữ ký</button></div>', (o, dong) => {
      const cv = o.querySelector('#cv'); const c = cv.getContext('2d'); c.lineWidth = 3.2; c.lineCap = 'round'; c.strokeStyle = '#0B2A6B'; let ve = false, co = false;
      const xy = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
      cv.onpointerdown = (e) => { ve = true; co = true; cv.setPointerCapture(e.pointerId); c.beginPath(); c.moveTo(...xy(e)); }; cv.onpointermove = (e) => { if (ve) { c.lineTo(...xy(e)); c.stroke(); } }; cv.onpointerup = cv.onpointercancel = () => { ve = false; };
      o.querySelector('#xoa').onclick = () => { c.clearRect(0, 0, cv.width, cv.height); co = false; };
      o.querySelector('#l').onclick = () => { if (!co) return bao('Chưa ký', true); da = true; xong(cv.toDataURL('image/png')); dong(); };
      const t = setInterval(() => { if (!o.isConnected) { clearInterval(t); if (!da) xong(null); } }, 400); }); });

  /* ---------- màn danh sách: 2 loại dự án ---------- */
  const goc = G.man.duan.fn;
  G.man.duan.fn = async (ma, ...a) => {
    if (ma && /^NT/.test(decodeURIComponent(ma))) return chiTiet(decodeURIComponent(ma));
    await goc(ma, ...a); if (ma) return; const m = document.getElementById('noiDung'); if (!m) return;
    const d = await tai().catch(() => ({ da: [], hs: [], tt: [] }));
    const tab = G._tabDA || 'nb';
    m.insertAdjacentHTML('afterbegin', `<div class="chon" style="margin-bottom:10px" id="tabDA"><button data-t="nb" class="${tab === 'nb' ? 'dang' : ''}">🏡 Dự án nội bộ</button><button data-t="nt" class="${tab === 'nt' ? 'dang' : ''}">🏗️ Dự án nhà thầu (${d.da.length})</button></div><div id="dsNT"></div>`);
    const nb = [...m.children].filter((x) => !['tabDA', 'dsNT'].includes(x.id));
    const ve = () => { const t = G._tabDA || 'nb'; nb.forEach((x) => { x.hidden = t !== 'nb'; }); const box = m.querySelector('#dsNT'); box.hidden = t !== 'nt'; if (t !== 'nt') return;
      box.innerHTML = (q('duan') >= 3 ? '<button class="nut chinh rong" id="moiNT" style="margin-bottom:12px">＋ Dự án nhà thầu mới</button>' : '') + `<p class="mo">Nhà thầu thi công, Trưởng bộ phận theo dõi: hồ sơ từng bước, ký trên app, nghiệm thu, bàn giao, bảo hành.</p>`
        + (d.da.slice().reverse().map((x) => { const b = buocHienTai(d, x['Mã DANT']); return `<a class="muc" href="#/duan/${encodeURIComponent(x['Mã DANT'])}" style="color:inherit;text-decoration:none"><div class="gian"><b>${esc(x['Tên'])}</b><div class="mo">${esc(x['Nhà thầu'])} · HĐ ${esc(x['Số hợp đồng'])}${x['Giá trị HĐ'] ? ' · ' + so(x['Giá trị HĐ']) + ' đ' : ''}</div><div class="thanh"><i style="width:${Math.round(b / BUOC.length * 100)}%"></i></div></div><span class="chip ${b >= BUOC.length ? 'xanh' : ''}">${b >= BUOC.length ? 'Đã kết thúc' : esc(BUOC[b])}</span></a>`; }).join('') || G.trong('Chưa có dự án nhà thầu.'));
      const b = box.querySelector('#moiNT'); if (b) b.onclick = () => suaDA(null); };
    m.querySelectorAll('#tabDA [data-t]').forEach((b) => { b.onclick = () => { G._tabDA = b.dataset.t; m.querySelectorAll('#tabDA [data-t]').forEach((x) => x.classList.toggle('dang', x === b)); ve(); }; });
    ve();
  };
  /* ---------- tạo / sửa thông tin dự án (một chỗ duy nhất, mọi biên bản đổi theo) ---------- */
  function suaDA(a) {
    const st = { cum: '', mat: 'Cả 3', chon: new Set(String((a || {})['Mã vị trí'] || '').split('|').map((x) => x.trim()).filter(Boolean)) };
    G.hop(a ? 'Sửa thông tin dự án' : 'Dự án nhà thầu mới', `<div id="f"></div><div class="o"><span class="nhan-o">Vị trí thi công</span><div id="vt"></div></div>${a ? '<p class="mo">Sửa ở đây thì mọi biên bản của dự án tự đổi theo.</p>' : ''}<button class="nut chinh rong" id="l">${a ? 'Lưu' : 'Tạo dự án'}</button>`, (o, dong) => {
      const lay = G.form(o.querySelector('#f'), TRUONG.map(([k, n, bb, loai, gt]) => ({ k, nhan: n, bb: !!bb, loai: loai || 'chu', gt: a ? a[COT[k]] || '' : gt || '' })));
      G.luoiVT(o.querySelector('#vt'), { ds: S.dm.vitri, st, trangThai: () => ({ cls: '' }), coMat: false });
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); if (v.ht < v.kc) throw new Error('Ngày hoàn thành trước ngày khởi công');
        const dong_ = {}; Object.keys(COT).forEach((k) => { if (k !== 'vt') dong_[COT[k]] = v[k] ?? ''; }); dong_['Mã vị trí'] = [...st.chon].join(' | ');
        if (a) { await API.goi('sua', { bang: 'DuAnNT', khoa: { 'Mã DANT': a['Mã DANT'] }, doi: dong_, lyDo: 'Sửa thông tin dự án' }); dong(); bao('Đã lưu · mọi biên bản đã cập nhật theo'); G.taiLai(); }
        else { const ds = (await G.doc('DuAnNT').catch(() => [])); const ma = 'NT' + String(ds.length + 1).padStart(3, '0'); await API.goi('ghi', { bang: 'DuAnNT', dong: Object.assign({ 'Mã DANT': ma, 'Trạng thái': 'Chuẩn bị', 'Người tạo': '' }, dong_) }); dong(); bao('Đã tạo ' + ma + ' · app đã dựng sẵn khung hồ sơ 6 bước'); location.hash = '#/duan/' + ma; } }, e.target);
    });
  }
  /* ---------- chi tiết: dòng thời gian 6 bước ---------- */
  async function chiTiet(ma) {
    const d = await tai(); const a = d.da.find((x) => x['Mã DANT'] === ma); const m = G.khung(a ? a['Tên'] : 'Dự án nhà thầu', ma, '#/duan'); if (!a) { m.innerHTML = G.trong('Không tìm thấy'); return; }
    const hs = hsCua(d, ma); const b = buocHienTai(d, ma); const bg = hs.find((h) => h['Mẫu'] === 'BBBG' && daKy(h)); a._bg = bg ? bg['Ngày'] : ''; const het = hetBH(a);
    const tt = d.tt.filter((x) => x['Mã DANT'] === ma); const bbnt = hs.find((h) => h['Mẫu'] === 'BBNT' && daKy(h));
    const ql = q('duan') >= 3;
    m.innerHTML = `<div class="the"><div class="hang"><b class="gian">${esc(a['Nhà thầu'])}</b>${ql ? '<button class="nut nho" id="sua">✏️ Sửa thông tin</button>' : ''}</div><div class="mo">HĐ ${esc(a['Số hợp đồng'])}${a['Giá trị HĐ'] ? ' · ' + so(a['Giá trị HĐ']) + ' đ' : ''} · ${G.ngayVN(a['Khởi công'])} → ${G.ngayVN(a['Hoàn thành dự kiến'])} · bảo hành ${esc(a['Bảo hành (tháng)'])} tháng${het ? ' · hết bảo hành ' + G.ngayVN(het) : ''}</div>
      ${a['Đại diện nhà thầu'] ? `<div class="mo">Đại diện: ${esc(a['Đại diện nhà thầu'])} ${a['SĐT nhà thầu'] ? '· ' + esc(a['SĐT nhà thầu']) : ''}</div>` : ''}<div class="nhom-nut" style="margin-top:8px"><button class="nut nho" id="zalo">📤 Gửi tình hình cho nhà thầu (Zalo)</button></div></div>
      <div class="buoc-nt">${BUOC.map((tenB, i) => { const khoa = i > b; const xong = i < b; const mau = MAU[tenB];
        return `<div class="the" style="${khoa ? 'opacity:.55' : ''};border-left:5px solid ${xong ? 'var(--xanh,#1d6b3a)' : i === b ? '#E8B36B' : '#ccc'}"><div class="hang"><b class="gian">${i + 1}. ${esc(tenB)}</b><span class="chip ${xong ? 'xanh' : i === b ? 'cam' : ''}">${xong ? '✓ Đã ký đủ' : i === b ? 'Đang ở bước này' : '🔒 Khóa'}</span></div>
          ${mau.map((mm) => { const ds = hs.filter((h) => h['Mẫu'] === mm[0]); return `<div class="muc" style="padding:6px 0"><div class="gian">${mm[2] ? '' : '<span class="mo">(tùy chọn) </span>'}${esc(mm[1])}${ds.map((h) => `<div class="mo"><a href="javascript:void 0" data-xem="${esc(h['Số'])}">📄 ${esc(h['Số'])} · ${G.ngayVN(h['Ngày'])}</a> ${daKy(h) ? '<span class="chip xanh">Đã ký 2 bên</span>' : `<span class="chip cam">${h['Ký KS'] ? 'Chờ nhà thầu ký' : h['Ký NT'] ? 'Chờ khách sạn ký' : 'Chưa ký'}</span>`}</div>`).join('')}</div>${!khoa && ql && (!ds.length || !mm[2] || !ds.some(daKy)) ? `<button class="nut nho" data-lap="${mm[0]}" data-b="${esc(tenB)}">＋ Lập</button>` : ''}</div>`; }).join('')}
          ${khoa ? `<p class="mo" style="margin:4px 0 0">Mở khi bước ${i} ký đủ biên bản bắt buộc.</p>` : ''}</div>`; }).join('')}</div>
      <div class="the"><h2 style="margin-top:0">Thanh toán</h2><p class="mo" style="margin-top:0">Đợt thanh toán cuối chỉ ghi được khi biên bản nghiệm thu hoàn thành đã ký 2 bên.</p>${tt.map((x) => `<div class="muc"><div class="gian"><b>Đợt ${esc(x['Đợt'])}</b> · ${so(x['Số tiền'])} đ<div class="mo">${esc(x['Điều kiện'] || '')} · ${G.ngayVN(x['Ngày'])}</div></div><span class="chip xanh">Đã ghi</span></div>`).join('') || '<p class="mo">Chưa có đợt nào.</p>'}
        ${ql ? '<button class="nut nho" id="ttMoi">＋ Ghi đợt thanh toán</button>' : ''}<div class="mo" style="margin-top:6px">Đã thanh toán ${so(tt.reduce((s_, x) => s_ + (+x['Số tiền'] || 0), 0))} đ${a['Giá trị HĐ'] ? ' / ' + so(a['Giá trị HĐ']) + ' đ' : ''}</div></div>`;
    const s_ = m.querySelector('#sua'); if (s_) s_.onclick = () => suaDA(a);
    m.querySelector('#zalo').onclick = async () => { const txt = `🏗️ ${a['Tên']} · HĐ ${a['Số hợp đồng']}\nBước hiện tại: ${BUOC[b] || 'Đã kết thúc'}\n${hs.filter((h) => !daKy(h)).map((h) => '• ' + h['Số'] + ': ' + (h['Ký KS'] ? 'chờ nhà thầu ký' : 'chờ ký')).join('\n') || 'Không có biên bản chờ ký'}\n${het ? 'Hết bảo hành: ' + G.ngayVN(het) : ''}\nBộ phận Cảnh quan · Mövenpick Resort Waverly Phu Quoc`;
      try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); bao('Đã chép, dán vào Zalo gửi nhà thầu'); } } catch (e) { /* bỏ qua */ } };
    m.querySelectorAll('[data-lap]').forEach((x) => { x.onclick = () => lapBB(a, x.dataset.lap, x.dataset.b, hs); });
    m.querySelectorAll('[data-xem]').forEach((x) => { x.onclick = () => xemBB(a, hs.find((h) => h['Số'] === x.dataset.xem)); });
    const tm = m.querySelector('#ttMoi'); if (tm) tm.onclick = () => G.hop('Ghi đợt thanh toán', '<div id="f"></div><button class="nut chinh rong" id="l">Lưu</button>', (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'dot', nhan: 'Đợt', loai: 'chips', ds: ['Tạm ứng', 'Theo khối lượng', 'Sau nghiệm thu', 'Hoàn trả bảo hành'], bb: true }, { k: 'tien', nhan: 'Số tiền (đồng)', loai: 'so', bb: true }, { k: 'ngay', nhan: 'Ngày', loai: 'ngay', bb: true }, { k: 'gc', nhan: 'Ghi chú', loai: 'mota' }]);
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); if (v.dot === 'Sau nghiệm thu' && !bbnt) throw new Error('Chưa có biên bản nghiệm thu hoàn thành ký 2 bên'); if (v.dot === 'Hoàn trả bảo hành' && !hs.some((h) => h['Mẫu'] === 'HTBH' && daKy(h))) throw new Error('Chưa có biên bản kết thúc bảo hành ký 2 bên');
        await API.goi('ghi', { bang: 'DuAnNTThanhToan', dong: { 'Mã DANT': ma, 'Đợt': v.dot, 'Số tiền': v.tien, 'Ngày': v.ngay, 'Điều kiện': v.dot === 'Sau nghiệm thu' ? 'Theo BBNT ' + bbnt['Số'] : v.gc || '', 'Người ghi': '' } }); dong(); bao('Đã ghi'); G.taiLai(); }, e.target); });
  }
  /* ---------- lập biên bản: thông tin dự án chỉ đọc, chỉ điền phần nội dung ---------- */
  function lapBB(a, maMau, tenB, hs) {
    const mau = MAU[tenB].find((x) => x[0] === maMau); const n = hs.filter((h) => h['Mẫu'] === maMau).length + 1; const soBB = `${a['Mã DANT']}-${maMau}-${String(n).padStart(2, '0')}`;
    G.hop(mau[1], `<div class="the" style="padding:8px 10px;background:var(--xanh-nhat)"><div class="mo">Thông tin dự án (tự điền, chỉ đọc)</div><div style="font-size:12px">${dauBB(a, tenB)}</div></div><div id="f"></div><button class="nut chinh rong" id="l">Lưu biên bản</button>`, (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'ngay', nhan: 'Ngày lập', loai: 'ngay', bb: true, gt: hn() }].concat(mau[3].map((t, i) => ({ k: 'c' + i, nhan: t, loai: 'mota' }))).concat([{ k: 'gc', nhan: 'Ghi chú', loai: 'mota' }, { k: 'anh', nhan: 'Ảnh hiện trường', loai: 'anh', toiDa: 6, tuyChon: true }]));
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); const nd = {}; mau[3].forEach((t, i) => { nd[t] = v['c' + i] || ''; }); if (v.gc) nd['Ghi chú'] = v.gc;
        await API.goi('ghi', { bang: 'DuAnNTHoSo', dong: { 'Mã DANT': a['Mã DANT'], 'Bước': tenB, 'Mẫu': maMau, 'Số': soBB, 'Ngày': v.ngay, 'Nội dung': JSON.stringify(nd), 'Ảnh': v.anh || [], 'Ký KS': '', 'Ký NT': '', 'Người ký NT': '', 'Người tạo': '' } });
        dong(); bao('Đã lập ' + soBB + ' · ký 2 bên để qua bước'); G.taiLai(); }, e.target); });
  }
  function xemBB(a, h) { if (!h) return; const mau = (MAU[h['Bước']] || []).find((x) => x[0] === h['Mẫu']) || [h['Mẫu'], h['Mẫu'], false, []];
    G.hop(h['Số'], `<div class="nhom-nut" style="flex-wrap:wrap"><button class="nut" id="in">🖨 In PDF</button>${!h['Ký KS'] && G.laAnhVu() ? '<button class="nut chinh" id="kyKS">✍ Khách sạn ký</button>' : ''}${!h['Ký NT'] && q('duan') >= 3 ? '<button class="nut chinh" id="kyNT">✍ Nhà thầu ký trên máy này</button>' : ''}${!h['Ký KS'] && !h['Ký NT'] && q('duan') >= 3 ? '<button class="nut" id="suaBB">✏️ Sửa biên bản</button>' : ''}</div><p class="mo">${daKy(h) ? 'Đã ký đủ 2 bên, không sửa được nữa.' : h['Ký KS'] || h['Ký NT'] ? 'Đã có 1 bên ký nên không sửa được nội dung. Đưa máy cho bên còn lại ký.' : 'Sửa nội dung, thêm ảnh trước khi ký. Đưa máy cho đại diện nhà thầu ký trực tiếp.'}</p>`, (o, dong) => {
      const sb = o.querySelector('#suaBB'); if (sb) sb.onclick = () => { dong(); suaBB(a, h, mau); };
      o.querySelector('#in').onclick = () => G.inA4(h['Số'], inBB(a, h, mau));
      const ky = (cot, ten) => async () => { const anh = await kyCanvas(ten); if (!anh) return; let nguoi = '';
        if (cot === 'Ký NT') { const x = await G.chonDS('Ai ký cho nhà thầu?', [{ ten: a['Đại diện nhà thầu'] || 'Đại diện nhà thầu' }]); nguoi = x ? x.ten : ''; }
        chay(async () => { await API.goi('sua', { bang: 'DuAnNTHoSo', khoa: { 'Số': h['Số'] }, doi: Object.assign({ [cot]: anh }, nguoi ? { 'Người ký NT': nguoi } : {}), lyDo: 'Ký ' + h['Số'] }); dong(); bao('Đã ký'); G.taiLai(); }); };
      const k1 = o.querySelector('#kyKS'); if (k1) k1.onclick = ky('Ký KS', 'Khách sạn ký ' + h['Số']);
      const k2 = o.querySelector('#kyNT'); if (k2) k2.onclick = ky('Ký NT', 'Nhà thầu ký ' + h['Số']); }); }
  /* 02/01/2027 (anh Vũ): sửa biên bản và thêm ảnh khi CHƯA bên nào ký; số biên bản giữ nguyên, lịch sử sửa ghi lại */
  function suaBB(a, h, mau) { let nd = {}; try { nd = JSON.parse(h['Nội dung'] || '{}'); } catch (e) { nd = {}; }
    const anhCu = API.dsAnh(h['Ảnh']);
    G.hop('Sửa ' + h['Số'], `<div id="f"></div><div class="o"><span class="nhan-o">Ảnh hiện trường</span><div id="anh"></div></div><button class="nut chinh rong" id="l">Lưu thay đổi</button>`, (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'ngay', nhan: 'Ngày lập', loai: 'ngay', bb: true, gt: h['Ngày'] || hn() }].concat(mau[3].map((t, i) => ({ k: 'c' + i, nhan: t, loai: 'mota', gt: nd[t] || '' }))).concat([{ k: 'gc', nhan: 'Ghi chú', loai: 'mota', gt: nd['Ghi chú'] || '' }]));
      const anh = G.oAnh(o.querySelector('#anh'), { toiDa: 6, tuyChon: true, batBuoc: false, ban: anhCu });
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); const moi = Object.assign({}, nd); mau[3].forEach((t, i) => { moi[t] = v['c' + i] || ''; }); if (v.gc) moi['Ghi chú'] = v.gc; else delete moi['Ghi chú'];
        await API.goi('sua', { bang: 'DuAnNTHoSo', khoa: { 'Số': h['Số'] }, doi: { 'Ngày': v.ngay, 'Nội dung': JSON.stringify(moi), 'Ảnh': anh.ds() }, lyDo: 'Sửa ' + h['Số'] + ' (chưa ký)' });
        dong(); bao('Đã lưu ' + h['Số']); G.taiLai(); }, e.target); });
  }
  /* nhắc bảo hành: 30 ngày trước hết hạn, và mỗi tháng một lần kiểm tra bảo hành */
  const ch = G.dsChuong; if (ch) G.dsChuong = async (...a) => { const out = (await ch(...a)) || []; try { if (!G.laAnhVu()) return out; const d = await tai();
    d.da.forEach((x) => { const hs = hsCua(d, x['Mã DANT']); const bg = hs.find((h) => h['Mẫu'] === 'BBBG' && daKy(h)); if (!bg || hs.some((h) => h['Mẫu'] === 'HTBH' && daKy(h))) return; x._bg = bg['Ngày']; const het = hetBH(x); const con = Math.round((new Date(het) - new Date(hn())) / 864e5);
      const kt = hs.filter((h) => h['Mẫu'] === 'KTBH').map((h) => h['Ngày']).sort().pop() || bg['Ngày']; const tu = Math.round((new Date(hn()) - new Date(kt)) / 864e5);
      if (con <= 30) out.unshift({ ten: `🛡 ${x['Tên']}: còn ${con} ngày hết bảo hành`, phu: 'Kiểm tra lần cuối, lập biên bản kết thúc bảo hành', link: 'duan/' + x['Mã DANT'] });
      else if (tu >= 30) out.unshift({ ten: `🛡 ${x['Tên']}: đến hạn kiểm tra bảo hành`, phu: `${tu} ngày từ lần kiểm tra trước`, link: 'duan/' + x['Mã DANT'] }); }); } catch (e) { /* bỏ qua */ } return out; };
})();

/* ============ 184 · Dự án nội bộ: Sao chép dự án trước · Lập cả dự án bằng Excel (tải mẫu → điền → tải lên → xem trước → lưu) ============ */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay, q } = G;
  const bao = (t, l) => G.bao(t, l); const hn = () => API.ngay();
  const bo = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
  const ngayX = (x) => { if (x == null || x === '') return ''; if (typeof x === 'number' || /^\d{5}(\.\d+)?$/.test(String(x))) { const d = new Date(Math.round((+x - 25569) * 864e5)); return d.toISOString().slice(0, 10); } const s = String(x).trim(); let m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; m = s.match(/^\d{4}-\d{2}-\d{2}/); return m ? m[0] : ''; };
  const luu = async (h, gd, vt) => { const a = await API.goi('ghi', { bang: 'DuAn', dong: { 'Mã DA': '', 'Tên': h.ten, 'Loại': h.loai, 'Mã vị trí': h.vt, 'Bắt đầu': h.bd, 'Kết thúc': h.kt, 'Trạng thái': 'Đang làm', 'Ghi chú': h.gc || '' } });
    await API.goi('ghiNhieu', { bang: 'DuAnGiaiDoan', dong: gd.map((g, i) => Object.assign({ 'Mã DA': a['Mã DA'], 'STT': i + 1 }, g)) }); if (vt.length) await API.goi('ghiNhieu', { bang: 'DuAnVatTu', dong: vt.map((x) => Object.assign({ 'Mã DA': a['Mã DA'], 'Thực tế': '' }, x)) }); return a['Mã DA']; };
  const lech = (ngay, n) => (ngay ? G.congNgay(ngay, n) : '');
  function saoChep() { chay(async () => { const d = await G.docNhieu([{ bang: 'DuAn' }, { bang: 'DuAnGiaiDoan' }, { bang: 'DuAnVatTu' }]); if (!d.DuAn.length) throw new Error('Chưa có dự án nào để sao chép');
    const x = await G.chonDS('Sao chép từ dự án', d.DuAn.slice().reverse().map((a) => ({ ten: a['Tên'], phu: `${a['Mã DA']} · ${a['Trạng thái']} · ${G.ngayVN(a['Bắt đầu'])}`, a }))); if (!x) return; const a = x.a;
    const gd0 = d.DuAnGiaiDoan.filter((g) => g['Mã DA'] === a['Mã DA']); const vt0 = d.DuAnVatTu.filter((v) => v['Mã DA'] === a['Mã DA']);
    G.hop('Sao chép · ' + a['Tên'], `<p class="mo" style="margin-top:0">Giữ nguyên ${gd0.length} giai đoạn, ${vt0.length} dòng vật tư; ngày tự dời theo ngày bắt đầu mới. Sửa chi tiết sau trong dự án.</p><div id="f"></div><button class="nut chinh rong" id="l">Tạo dự án</button>`, (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'ten', nhan: 'Tên dự án mới', loai: 'chu', bb: true, gt: a['Tên'] + ' (mới)' }, { k: 'bd', nhan: 'Bắt đầu', loai: 'ngay', bb: true, gt: hn() }, { k: 'gc', nhan: 'Ghi chú', loai: 'mota' }]);
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); const n = Math.round((new Date(v.bd) - new Date(a['Bắt đầu'])) / 864e5);
        const ma = await luu({ ten: v.ten, loai: a['Loại'], vt: a['Mã vị trí'], bd: v.bd, kt: lech(a['Kết thúc'], n), gc: v.gc || ('Sao chép từ ' + a['Mã DA']) }, gd0.map((g) => ({ 'Nội dung': g['Nội dung'], 'Khối lượng': g['Khối lượng'], 'ĐVT': g['ĐVT'], 'Bắt đầu': lech(g['Bắt đầu'], n), 'Hoàn thành': lech(g['Hoàn thành'], n), 'Mã vị trí': g['Mã vị trí'] || '', 'Ghi chú': g['Ghi chú'] || '' })), vt0.map((x) => ({ 'STT giai đoạn': x['STT giai đoạn'], 'Vật tư': x['Vật tư'], 'ĐVT': x['ĐVT'], 'Kế hoạch': x['Kế hoạch'] })));
        dong(); bao('Đã tạo ' + ma); location.hash = '#/duan/' + ma; }, e.target); }); }); }
  const COT_GD = ['STT', 'Nội dung giai đoạn', 'Khối lượng', 'ĐVT', 'Bắt đầu (dd/mm/yyyy)', 'Hoàn thành (dd/mm/yyyy)', 'Cụm hoặc vị trí', 'Vật tư', 'Số lượng vật tư', 'ĐVT vật tư'];
  async function taiMau() { const cum = [...new Set(S.dm.vitri.filter((v) => v.cum).map((v) => v.cum))];
    const mau = [['1', 'Dọn mặt bằng, xới đất', '', 'm²', '', '', cum[0] || '', '', '', ''], ['2', 'Trộn chất cải tạo đất', '', 'm²', '', '', cum[0] || '', 'Chất cải tạo đất hữu cơ', '', 'Bao'], ['3', 'Trồng cây Dứa vàng', '', 'Bụi', '', '', cum[0] || '', '', '', ''], ['4', 'Tưới, chăm sóc sau trồng', '', 'Ngày', '', '', cum[0] || '', '', '', '']];
    await G.xlsx('GreenLog_MauDuAn', [{ ten: 'GiaiDoan', hang: [COT_GD].concat(mau) }, { ten: 'DanhMuc', hang: [['Cụm, vị trí có sẵn'], ...cum.map((c) => [c]), [''], ['ĐVT'], ...(S.dm.dvt || ['m²', 'Cây', 'Bụi']).map((u) => [u])] }, { ten: 'HuongDan', hang: [['Điền khối lượng, ngày bắt đầu, ngày hoàn thành cho từng giai đoạn. Thêm dòng nếu cần.'], ['Cột Cụm hoặc vị trí: gõ đúng tên trong trang DanhMuc.'], ['Vật tư: ghi ở dòng giai đoạn dùng vật tư đó.'], ['Lưu file rồi bấm Tải lên trong app, app kiểm tra và cho xem trước rồi mới lưu.']] }]); }
  function taiLenExcel() { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx';
    inp.onchange = () => chay(async () => { const f = inp.files[0]; if (!f) return; const rows = await G._v49.docXlsx(f); if (!rows || rows.length < 2) throw new Error('File trống');
      const gd = [], vt = [], loi = [], vtDA = new Set();
      rows.slice(1).forEach((r, i) => { if (!r || !r.some((x) => x !== '' && x != null)) return; const [stt, nd, kl, dvt, bd0, ht0, noi, vtu, slv, dvtv] = r; const bd = ngayX(bd0), ht = ngayX(ht0); const e = [];
        if (!nd) e.push('thiếu nội dung'); if (!bd) e.push('ngày bắt đầu sai'); if (!ht) e.push('ngày hoàn thành sai'); if (bd && ht && ht < bd) e.push('hoàn thành trước bắt đầu');
        let maVT = ''; if (noi) { const v = S.dm.vitri.find((x) => bo(x.ten) === bo(noi) || bo(x.kv) === bo(noi)); const c = S.dm.vitri.find((x) => bo(x.cum) === bo(noi)); if (v) maVT = v.ma; else if (c) maVT = c.cum; else e.push(`"${noi}" không có trong danh mục`); if (maVT) vtDA.add(maVT); }
        if (e.length) loi.push(`Dòng ${i + 2}: ${e.join(', ')}`);
        gd.push({ 'Nội dung': nd || '', 'Khối lượng': +kl || '', 'ĐVT': dvt || '', 'Bắt đầu': bd, 'Hoàn thành': ht, 'Mã vị trí': maVT }); if (vtu) vt.push({ 'STT giai đoạn': gd.length, 'Vật tư': vtu, 'ĐVT': dvtv || '', 'Kế hoạch': +slv || '' }); void stt; });
      if (!gd.length) throw new Error('Không có giai đoạn nào');
      const bd = gd.map((g) => g['Bắt đầu']).filter(Boolean).sort()[0] || hn(); const kt = gd.map((g) => g['Hoàn thành']).filter(Boolean).sort().pop() || bd;
      G.hop('Xem trước dự án từ Excel', `${loi.length ? `<div class="canh-bao">${loi.map((x) => esc(x)).join('<br>')}<br><b>Sửa file rồi tải lên lại.</b></div>` : ''}<div id="f"></div><div class="cuon"><table class="bang"><tr><th>#</th><th>Giai đoạn</th><th>KL</th><th>Từ</th><th>Đến</th><th>Nơi</th></tr>${gd.map((g, i) => `<tr><td>${i + 1}</td><td>${esc(g['Nội dung'])}</td><td>${esc(g['Khối lượng'])} ${esc(g['ĐVT'])}</td><td>${G.ngayVN(g['Bắt đầu'])}</td><td>${G.ngayVN(g['Hoàn thành'])}</td><td>${esc(G.tenVT(g['Mã vị trí']) || g['Mã vị trí'])}</td></tr>`).join('')}</table></div>${vt.length ? `<p class="mo">${vt.length} dòng vật tư kế hoạch</p>` : ''}${loi.length ? '' : '<button class="nut chinh rong" id="l">Lưu dự án</button>'}`, (o, dong) => {
        const l = o.querySelector('#l'); if (!l) return; const lay = G.form(o.querySelector('#f'), [{ k: 'ten', nhan: 'Tên dự án', loai: 'chu', bb: true, gt: f.name.replace(/\.xlsx$/i, '').replace(/^GreenLog_MauDuAn/, '') }, { k: 'loai', nhan: 'Loại', loai: 'chips', ds: ['Cải tạo cảnh quan', 'Trồng mới', 'Mùa mưa bão', 'Vườn ươm', 'Khác'], bb: true }]);
        l.onclick = (e) => chay(async () => { const v = lay(); const ma = await luu({ ten: v.ten, loai: v.loai, vt: [...vtDA].join(' | '), bd, kt, gc: 'Lập từ Excel' }, gd, vt); dong(); bao('Đã tạo ' + ma); location.hash = '#/duan/' + ma; }, e.target); }); });
    inp.click(); }
  new MutationObserver(() => { if (!/^#\/duan\/?$/.test(location.hash)) return; const b = document.querySelector('#noiDung #moi'); if (!b || document.getElementById('daSC') || q('duan') < 3) return;
    b.insertAdjacentHTML('afterend', '<div class="nhom-nut" style="margin:-4px 0 12px;flex-wrap:wrap"><button class="nut" id="daSC">📋 Sao chép dự án trước</button><button class="nut" id="daMau">📄 Tải file Excel mẫu</button><button class="nut" id="daXL">⬆ Lập cả dự án bằng Excel</button></div>');
    document.getElementById('daSC').onclick = saoChep; document.getElementById('daMau').onclick = () => chay(taiMau); document.getElementById('daXL').onclick = taiLenExcel; }).observe(document.body, { childList: true, subtree: true });
})();
