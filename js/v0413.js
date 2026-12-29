/* GreenLog 0.4.13 · Giai đoạn 2 phần còn lại: bảng điểm nhà thầu PQC, chi phí, thời tiết vào kế hoạch, sổ tài sản cây, Mầm hiểu hơn */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay, q } = G;
  const bao = (t, l) => G.bao(t, l); const hn = () => API.ngay(); const so = (x, d) => G.so(+x || 0, d || 0);
  Object.assign(API.BANG, { MamHoc: ['homnay', 1] });

  /* ============ Bảng điểm nhà thầu PQC theo kỳ (100 điểm) ============ */
  const TRONG_SO = [['Việc định kỳ hoàn thành', 35], ['Phiếu xử lý xong', 20], ['Phiếu xử lý đúng hạn', 15], ['Chấm điểm chất lượng đạt', 20], ['Đủ công so với hợp đồng', 10]];
  G.diemPQC = async (k) => { const d = await G.hoSoHTML.taiKy(k); const s = await G.hoSoHTML.soKyNT(d, k);
    const ph = (d.Phieu || []).filter((p) => String(p['Giờ tạo']).slice(0, 10) >= k.tu && String(p['Giờ tạo']).slice(0, 10) <= k.den);
    const dungHan = ph.filter((p) => p['Giờ xong'] && p['Hạn'] && String(p['Giờ xong']) <= String(p['Hạn'])).length; const traLai = ph.reduce((a, p) => a + (+p['Số lần trả lại'] || 0), 0);
    const cong = s.c || {}; const tlCong = cong.hd ? Math.min(1, (cong.tt || 0) / cong.hd) : 1;
    const ty = [s.pDK / 100, ph.length ? s.loiXong / ph.length : 1, ph.length ? dungHan / ph.length : 1, s.diem == null ? 1 : s.diem / 100, tlCong];
    const muc = TRONG_SO.map(([ten, w], i) => ({ ten, w, ty: Math.max(0, Math.min(1, ty[i] || 0)), diem: Math.round(w * Math.max(0, Math.min(1, ty[i] || 0)) * 10) / 10 }));
    const tong = Math.round(muc.reduce((a, x) => a + x.diem, 0) - Math.min(10, traLai)); const xl = tong >= 90 ? 'Xuất sắc' : tong >= 80 ? 'Tốt' : tong >= 65 ? 'Đạt' : 'Chưa đạt';
    return { k, muc, tong, xl, traLai, ph: ph.length, dungHan, cong, s }; };
  G.man.diempqc = { ten: 'Bảng điểm nhà thầu PQC', bt: '🏅', nhom: 'Báo cáo', ph: 'baocao', cap: 3, fn: async () => {
    const st = G.man.diempqc.st || (G.man.diempqc.st = { lui: 0 }); const k0 = S.dm.ky; let k = k0; for (let i = 0; i < st.lui; i++) k = API.ky(G.congNgay(k.tu, -1));
    const m = G.khung('Bảng điểm nhà thầu PQC', `Kỳ ${k.ten} · ${G.ngayVN(k.tu)} → ${G.ngayVN(k.den)}`);
    const r = await G.diemPQC(k); const truoc = await G.diemPQC(API.ky(G.congNgay(k.tu, -1))).catch(() => null);
    m.innerHTML = `<div class="nhom-nut" style="margin-bottom:10px"><button class="nut nho" id="tr">‹ Kỳ trước</button>${st.lui ? '<button class="nut nho" id="sa">Kỳ sau ›</button>' : ''}<button class="nut nho" id="in">🖨 In</button></div>
      <div class="the" style="text-align:center"><div class="mo">Tổng điểm</div><div style="font-size:44px;font-weight:800;color:var(--xanh-dam,#123524)">${r.tong}</div><span class="chip ${r.tong >= 80 ? 'xanh' : r.tong >= 65 ? '' : 'do'}">${r.xl}</span>${truoc ? `<div class="mo" style="margin-top:6px">Kỳ trước ${truoc.tong} · ${r.tong >= truoc.tong ? '▲' : '▼'} ${Math.abs(r.tong - truoc.tong)}</div>` : ''}</div>
      <div class="the"><table class="bang" style="width:100%"><tr><th>Tiêu chí</th><th>Trọng số</th><th>Đạt</th><th>Điểm</th></tr>${r.muc.map((x) => `<tr><td>${esc(x.ten)}</td><td>${x.w}</td><td>${Math.round(x.ty * 100)}%</td><td><b>${x.diem}</b></td></tr>`).join('')}<tr><td>Trừ: phiếu bị trả lại</td><td>tối đa 10</td><td>${r.traLai} lần</td><td><b>−${Math.min(10, r.traLai)}</b></td></tr></table>
      <p class="mo">Định kỳ ${so(r.s.tx)}/${so(r.s.tn)} vị trí · ${r.ph} phiếu, ${r.s.loiXong} xong, ${r.dungHan} đúng hạn · công ${so(r.cong.tt, 1)}/${so(r.cong.hd)} · chấm điểm ${r.s.diem == null ? 'chưa chấm' : Math.round(r.s.diem) + '% đạt'}</p></div>`;
    m.querySelector('#tr').onclick = () => { st.lui++; G.taiLai(); }; const sa = m.querySelector('#sa'); if (sa) sa.onclick = () => { st.lui--; G.taiLai(); };
    m.querySelector('#in').onclick = () => G.inA4('Bảng điểm PQC ' + k.ten, `<div style="font-family:Arial;padding:14mm"><h2 style="color:#123524">BẢNG ĐIỂM NHÀ THẦU CẢNH QUAN · KỲ ${esc(k.ten)}</h2><p>Mövenpick Resort Waverly Phu Quoc · ${G.ngayVN(k.tu)} → ${G.ngayVN(k.den)}</p><h1>${r.tong}/100 · ${r.xl}</h1>${m.querySelector('table').outerHTML}<div style="display:flex;justify-content:space-between;margin-top:20px;text-align:center"><div style="width:44%">Đại diện nhà thầu<div style="height:40mm"></div></div><div style="width:44%">Trưởng bộ phận Cảnh quan<div style="height:40mm"></div><b>Lê Vũ</b></div></div></div>`);
  } };

  /* ============ Chi phí theo kỳ: vật tư xuất kho, nhiên liệu, dự án ============ */
  G.man.chiphi = { ten: 'Chi phí bộ phận', bt: '💰', nhom: 'Báo cáo', ph: 'baocao', cap: 3, fn: async () => {
    const k = S.dm.ky; const m = G.khung('Chi phí bộ phận', `Kỳ ${k.ten} · ${G.ngayVN(k.tu)} → ${G.ngayVN(k.den)}`);
    const d = await G.docNhieu([{ bang: 'KhoGiaoDich', loc: { 'Ngày': { tu: k.tu, den: k.den } } }, { bang: 'KhoVatTu' }, { bang: 'MaySangCat', gioiHan: 2000 }, { bang: 'DuAnNTThanhToan' }, { bang: 'DungCu' }]).catch(() => ({}));
    const gia = (ma, ten) => { const v = (d.KhoVatTu || []).find((x) => x['Mã VT'] === ma || x['Tên'] === ten) || {}; const gd = (d.KhoGiaoDich || []).filter((x) => (x['Mã VT'] === ma || x['Tên VT'] === ten) && +x['Đơn giá'] > 0).pop(); return +(gd ? gd['Đơn giá'] : v['Đơn giá']) || 0; };
    const xuat = (d.KhoGiaoDich || []).filter((x) => /xuất/i.test(x['Loại'] || '')); const nhap = (d.KhoGiaoDich || []).filter((x) => /nhập/i.test(x['Loại'] || ''));
    const nhom = {}; xuat.forEach((x) => { const v = (d.KhoVatTu || []).find((y) => y['Mã VT'] === x['Mã VT']) || {}; const n = v['Nhóm'] || 'Khác'; const t = +x['Thành tiền'] || (+x['Số lượng'] || 0) * gia(x['Mã VT'], x['Tên VT']); (nhom[n] = nhom[n] || { tien: 0, dong: [] }); nhom[n].tien += t; nhom[n].dong.push([x['Tên VT'], x['Số lượng'], t]); });
    const tongXuat = Object.values(nhom).reduce((a, x) => a + x.tien, 0); const tongNhap = nhap.reduce((a, x) => a + (+x['Thành tiền'] || (+x['Số lượng'] || 0) * (+x['Đơn giá'] || 0)), 0);
    const tuTra = nhap.filter((x) => /tự|cá nhân|anh vũ|trưởng bộ phận/i.test(x['Nguồn'] || '')).reduce((a, x) => a + (+x['Thành tiền'] || 0), 0);
    const nl = (d.MaySangCat || []).filter((x) => String(x['Ngày'] || x['Giờ'] || '').slice(0, 10) >= k.tu && +x['Nhiên liệu (lít)'] > 0).reduce((a, x) => a + (+x['Nhiên liệu (lít)'] || 0), 0);
    const tt = (d.DuAnNTThanhToan || []).filter((x) => x['Ngày'] >= k.tu && x['Ngày'] <= k.den).reduce((a, x) => a + (+x['Số tiền'] || 0), 0);
    m.innerHTML = `<div class="kpi-luoi" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px">${[['Vật tư đã dùng', so(tongXuat) + ' đ'], ['Đã mua nhập kho', so(tongNhap) + ' đ'], ['Anh tự chi, cần hoàn', so(tuTra) + ' đ'], ['Nhiên liệu', so(nl, 1) + ' lít'], ['Trả nhà thầu dự án', so(tt) + ' đ']].map(([a, b]) => `<div class="the" style="margin:0"><div class="mo">${a}</div><b style="font-size:18px">${b}</b></div>`).join('')}</div>
      <div class="the"><h2 style="margin-top:0">Vật tư đã dùng theo nhóm</h2>${Object.keys(nhom).sort((a, b) => nhom[b].tien - nhom[a].tien).map((n) => `<details><summary><b>${esc(n)}</b> · ${so(nhom[n].tien)} đ</summary><div class="mo">${nhom[n].dong.slice(0, 40).map(([t, sl, tien]) => `${esc(t)} × ${esc(sl)} = ${so(tien)} đ`).join('<br>')}</div></details>`).join('') || '<p class="mo">Kỳ này chưa xuất kho.</p>'}
      <p class="mo">Món chưa có đơn giá tính 0 đ. Nhập giá khi nhập kho để chi phí đủ.</p></div>`;
    if (G.xuatBang) { /* nút xuất có sẵn */ }
  } };

  /* ============ Thời tiết Phú Quốc vào kế hoạch: mưa thì nhắc dời phun, bón; nắng gắt thì nhắc tưới ============ */
  const TT_KEY = 'tt_pq'; const VIEC_MUA = /phun|bón|bon|cắt cỏ|cat co/i;
  G.thoiTiet = async () => { const c = API.LS.get(TT_KEY, null); if (c && Date.now() - c.luc < 3 * 36e5) return c.d;
    try { const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=10.283&longitude=103.924&daily=precipitation_probability_max,precipitation_sum,temperature_2m_max,wind_speed_10m_max&timezone=Asia%2FBangkok&forecast_days=7'); const j = await r.json();
      const d = (j.daily.time || []).map((t, i) => ({ ngay: t, mua: j.daily.precipitation_probability_max[i], mm: j.daily.precipitation_sum[i], nhiet: j.daily.temperature_2m_max[i], gio: j.daily.wind_speed_10m_max[i] })); API.LS.set(TT_KEY, { luc: Date.now(), d }); return d; } catch (e) { return c ? c.d : []; } };
  const canhBaoNgay = (x) => { const c = []; if (x.mua >= 60 || x.mm >= 10) c.push(`🌧 mưa ${x.mua}% (${so(x.mm, 1)} mm): dời phun thuốc, bón phân, cắt cỏ`); if (x.gio >= 30) c.push(`💨 gió ${so(x.gio)} km/h: không phun`); if (x.nhiet >= 34 && x.mua < 40) c.push(`☀️ ${so(x.nhiet)}°C: tưới sớm, tránh phun giữa trưa`); return c; };
  const chenTT = async (el, ngays) => { const d = await G.thoiTiet(); if (!d.length || !el || el.querySelector('.tt-pq')) return; const ds = d.filter((x) => ngays.includes(x.ngay)); if (!ds.length) return;
    const box = document.createElement('div'); box.className = 'the tt-pq'; box.style.padding = '8px 10px';
    box.innerHTML = `<div class="hang" style="flex-wrap:wrap;gap:6px">${ds.map((x) => `<span class="chip ${x.mua >= 60 ? 'cam' : ''}" title="${esc(canhBaoNgay(x).join(' · '))}">${G.thuNgan ? G.thuNgan(x.ngay) : ''} ${G.ngayVN(x.ngay).slice(0, 5)} · ${x.mua >= 60 ? '🌧' : x.mua >= 30 ? '⛅' : '☀️'} ${x.mua}% · ${so(x.nhiet)}°</span>`).join('')}</div>${ds.flatMap((x) => canhBaoNgay(x).map((c) => `<div class="mo">${G.ngayVN(x.ngay).slice(0, 5)}: ${esc(c)}</div>`)).join('')}`;
    el.insertAdjacentElement('afterbegin', box); };
  new MutationObserver(() => { const nd = document.getElementById('noiDung'); if (!nd || nd.querySelector('.tt-pq') || nd._ttDang) return;
    if (/^#\/kehoach\b/.test(location.hash) && nd.querySelector('#truoc')) { nd._ttDang = 1; const st = (G.man.kehoach || {}).st || { tu: G.dauTuan() }; const ngs = []; for (let i = 0; i < 7; i++) ngs.push(G.congNgay(st.tu, i)); chenTT(nd, ngs).finally(() => { nd._ttDang = 0; }); }
    else if (/^#\/(homnay)?$/.test(location.hash) && nd.querySelector('.chao')) { nd._ttDang = 1; G.thoiTiet().then((d) => { const x = d.find((y) => y.ngay === hn()); const c = x ? canhBaoNgay(x) : []; if (c.length && !nd.querySelector('.tt-pq')) { const b = document.createElement('div'); b.className = 'canh-bao tt-pq'; b.innerHTML = '🌦 Thời tiết hôm nay: ' + c.map(esc).join(' · '); const ch = nd.querySelector('.chao'); ch.insertAdjacentElement('afterend', b); } }).finally(() => { nd._ttDang = 0; }); } })
    .observe(document.body, { childList: true, subtree: true });
  /* khi giao việc phun / bón vào ngày dự báo mưa: hỏi lại */
  const goi0 = API.goi.bind(API);
  API.goi = async function (l, r) { try { if ((l === 'ghi' || l === 'ghiNhieu') && r && /^(KeHoachTuan|GiaoViecNgay)$/.test(r.bang) && !r._daHoiTT) { const ds = [].concat(r.dong || []); const d = API.LS.get(TT_KEY, null); const tt = d ? d.d : [];
      const xau = ds.map((x) => ({ x, ng: x['Ngày'] || x['Hạn'] || x['Từ ngày'] })).map((y) => ({ ...y, t: tt.find((z) => z.ngay === y.ng) })).filter((y) => y.t && (y.t.mua >= 60 || y.t.gio >= 30) && VIEC_MUA.test((y.x['Nội dung'] || '') + ' ' + (y.x['Động từ'] || '') + ' ' + (G.dvTen ? G.dvTen(y.x['Mã việc'] || '') : '')));
      if (xau.length && !(await G.xacNhan(`Dự báo ${G.ngayVN(xau[0].ng)} mưa ${xau[0].t.mua}%${xau[0].t.gio >= 30 ? ', gió mạnh' : ''}. Vẫn xếp việc phun, bón, cắt cỏ vào ngày này?`, 'Vẫn xếp'))) throw new Error('Đã hủy. Chọn ngày khác cho việc này.'); } } catch (e) { if (/Đã hủy/.test(e.message)) throw e; } return goi0(l, r); };

  /* ============ Sổ tài sản cây: tổng hợp cây đang có theo loại, nơi trồng, năm trồng (từ Sổ trồng cây, cây đặc biệt) ============ */
  G.man.taisancay = { ten: 'Sổ tài sản cây', bt: '🌳', nhom: 'Cây xanh', ph: 'dinhky', cap: 1, fn: async () => {
    const m = G.khung('Sổ tài sản cây', 'Cây đã trồng, đang theo dõi · theo loại và nơi trồng');
    const d = await G.docNhieu([{ bang: 'SoTrongCay', gioiHan: 10000 }, { bang: 'CayDacBiet', gioiHan: 2000 }]).catch(() => ({ SoTrongCay: [], CayDacBiet: [] }));
    const st = G.man.taisancay.st || (G.man.taisancay.st = { tim: '', nhom: '' });
    const dong = {}; const them = (ten, noi, sl, dvt, ngay, nguon) => { const k = ten + '|' + noi + '|' + dvt; const x = dong[k] = dong[k] || { ten, noi, dvt, sl: 0, dau: ngay, cuoi: ngay, nguon: new Set() }; x.sl += +sl || 0; if (ngay && (!x.dau || ngay < x.dau)) x.dau = ngay; if (ngay && ngay > x.cuoi) x.cuoi = ngay; x.nguon.add(nguon); };
    (d.SoTrongCay || []).forEach((r) => them(r['Tên cây'], r['Khu vực'] || G.tenVT(r['Mã vị trí'], r['Vị trí khác']) || 'Chưa rõ', r['Số lượng'], r['ĐVT'] || 'Cây', String(r['Thời gian']).slice(0, 10), 'Sổ trồng cây' + (r['Mã DA'] ? ' · ' + r['Mã DA'] : '')));
    (d.CayDacBiet || []).filter((r) => r['Trạng thái'] !== 'Đã đưa ra').forEach((r) => them(r['Tên cây'], [r['Cụm'], r['Khu vực']].filter(Boolean).join(' · ') || 'Chưa rõ', r['Số lượng'], r['ĐVT'] || 'Cây', r['Ngày đưa vào'], 'Cây chăm sóc đặc biệt'));
    const nhomCay = (ten) => { const c = (S.dm.cay || []).find((x) => String(ten || '').toLowerCase().startsWith(String(x.ten).split(' (')[0].toLowerCase())); return c ? c.nhom : 'Khác'; };
    const ve = () => { const ds = Object.values(dong).filter((x) => (!st.tim || (x.ten + ' ' + x.noi).toLowerCase().includes(st.tim.toLowerCase())) && (!st.nhom || nhomCay(x.ten) === st.nhom)).sort((a, b) => a.ten.localeCompare(b.ten, 'vi'));
      const tong = {}; ds.forEach((x) => { tong[x.dvt] = (tong[x.dvt] || 0) + x.sl; });
      m.innerHTML = `<input type="search" id="tim" placeholder="Tìm loại cây, nơi trồng" value="${esc(st.tim)}" style="width:100%;margin-bottom:6px"><div class="chon boc">${['', ...new Set(Object.values(dong).map((x) => nhomCay(x.ten)))].map((n) => `<button data-n="${esc(n)}" class="${st.nhom === n ? 'dang' : ''}">${esc(n || 'Mọi nhóm')}</button>`).join('')}</div>
        <div class="the"><b>${ds.length} dòng</b> · ${Object.keys(tong).map((u) => so(tong[u]) + ' ' + esc(u)).join(' · ') || '—'}<div class="nhom-nut" style="margin-top:6px"><button class="nut nho" id="xl">⬇ Excel</button></div></div>
        <div class="cuon"><table class="bang"><tr><th>Loại cây</th><th>Nơi trồng</th><th>Số lượng</th><th>Trồng từ</th><th>Gần nhất</th><th>Nguồn</th></tr>${ds.map((x) => `<tr><td>${esc(x.ten)}</td><td>${esc(x.noi)}</td><td>${so(x.sl)} ${esc(x.dvt)}</td><td>${G.ngayVN(x.dau)}</td><td>${G.ngayVN(x.cuoi)}</td><td class="mo">${esc([...x.nguon].join(', '))}</td></tr>`).join('')}</table></div>`;
      const ti = m.querySelector('#tim'); ti.oninput = () => { st.tim = ti.value; clearTimeout(ti._h); ti._h = setTimeout(() => { ve(); const x = m.querySelector('#tim'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }, 350); };
      m.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => { st.nhom = b.dataset.n; ve(); }; });
      m.querySelector('#xl').onclick = () => chay(() => G.xlsx('GreenLog_SoTaiSanCay_' + hn(), [{ ten: 'TaiSanCay', hang: [['Loại cây', 'Nhóm', 'Nơi trồng', 'Số lượng', 'ĐVT', 'Trồng từ', 'Gần nhất', 'Nguồn']].concat(ds.map((x) => [x.ten, nhomCay(x.ten), x.noi, x.sl, x.dvt, x.dau, x.cuoi, [...x.nguon].join(', ')])) }])); };
    ve(); } };

  /* ============ 194 · Mầm hiểu hơn: dịch hại, thuốc, kho thuốc, cách ly, phiếu chưa nhận; nhớ câu trước; ghi lại câu chưa hiểu để dạy ============ */
  const bo = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
  const nho = { sau: null, cay: null, ct: 0 };
  const traSau = (ten, c, ctThu) => { const s = G.ctSau(ten, c); if (!s) return null; const ct = (s.ct || []).filter(Boolean); const i = (ctThu || 0) % ct.length; nho.sau = ten; nho.cay = c; nho.ct = i;
    const x = ct[i]; const t = G.SAU_SP ? (S.dm.thuoc || []).find((y) => bo(y.tenNgan || y.ten) === bo(x.sp)) : null;
    return { chu: `${ten}${c ? ' trên ' + c.ten : ''}: ${s.nhan}.\nCông thức ${i + 1}/${ct.length}: ${x.sp}${x.lieu ? (/\//.test(x.dvt) ? ` ${x.lieu} ${x.dvt}` : ` ${G.so(G.lamTronLieu ? G.lamTronLieu(x.lieu * (G.binhV ? G.binhV() : 20) / 16) : x.lieu)} ${x.dvt}/bình ${G.binhV ? G.binhV() : 20} lít`) : ''}${x.nhom ? ` (${x.nhom})` : ''}${t ? ` · ${G.ttKho(t)}` : ''}.${s.ghi ? '\n' + s.ghi : ''}\nLần sau đổi sang công thức kế tiếp để không bị kháng thuốc.`,
      hoi: [['Công thức khác', 'công thức khác'], ['Mở danh mục thuốc', 'mở danh mục thuốc']] }; };
  const goc = G.traLoiMam;
  G.traLoiMam = async (cau, nguon) => { const t = ' ' + bo(cau) + ' '; let r = null;
    try {
      if (/cong thuc khac|thuoc khac|cach khac|con gi nua|lan sau dung gi/.test(t) && nho.sau) r = traSau(nho.sau, nho.cay, nho.ct + 1);
      if (!r && G.SAU_HAI) { const sau = Object.keys(G.SAU_HAI).sort((a, b) => b.length - a.length).find((k) => t.includes(' ' + bo(k.split(' (')[0]) + ' ') || t.includes(bo(k.split(',')[0])));
        const cay = (S.dm.cay || []).filter((c) => t.includes(' ' + bo(String(c.ten).split(' (')[0]) + ' ')).sort((a, b) => b.ten.length - a.ten.length)[0];
        if (sau && /tri|xu ly|phun|thuoc|chua|diet|bi|lam sao|the nao/.test(t)) r = traSau(sau, cay, 0);
        else if (cay && /sau|benh|dich hai|bi gi|hay bi/.test(t)) { const ds = G.sauCuaCay(cay); nho.cay = cay; r = { chu: `${cay.ten} hay gặp ${ds.length} loại: ${ds.join(', ')}. Anh chị hỏi "trị ${ds[0]}" để Mầm chỉ công thức.`, hoi: ds.slice(0, 4).map((x) => ['Trị ' + x, 'trị ' + x + ' trên ' + cay.ten]) }; } }
      if (!r && /cach ly|dang cach ly|vua phun/.test(t) && G.taiCachLy) { await G.taiCachLy(); const vt = Object.keys(G._cl.vt || {}); const cum = Object.keys(G._cl.cum || {});
        r = { chu: vt.length || cum.length ? `Đang cách ly thuốc: ${[...new Set(vt.map((m_) => (G.vt(m_) || {}).ten || m_))].slice(0, 12).join(', ')}${cum.length ? (vt.length ? '; ' : '') + 'cụm ' + cum.join(', ') : ''}. Lâu nhất đến ${G.ngayVN(Object.values(G._cl.vt || {}).concat(Object.values(G._cl.cum || {})).sort().pop())}.` : 'Hiện không có vị trí nào đang cách ly thuốc.' }; }
      if (!r && /(thuoc|phan).*(chua co|het hang|can mua|thieu)|kho chua co/.test(t)) { const ds = (S.dm.thuoc || []).filter((x) => ['Kho chưa có', 'Hết hàng'].includes(G.ttKho(x))); r = { chu: ds.length ? `${ds.length} thuốc chưa có hoặc hết: ${ds.slice(0, 10).map((x) => x.tenNgan || x.ten).join(', ')}${ds.length > 10 ? '…' : ''}.` : 'Thuốc trong danh mục đều có trong kho.', nut: [['Mở danh mục thuốc', 'thuoc']] }; }
      if (!r && /phieu.*(chua nhan|moi|chua ai nhan)/.test(t)) { const ds = await G.doc('Phieu', { 'Trạng thái': 'Mới' }).catch(() => []); const cua = G.laAnhVu() ? ds : ds.filter((p) => [S.u.doi, S.u.ten].includes(p['Giao cho'])); r = { chu: cua.length ? `${cua.length} phiếu chưa nhận: ${cua.slice(0, 6).map((p) => p['Mã phiếu'] + ' ' + p['Loại lỗi'] + ' (' + p['Giao cho'] + ')').join('; ')}.` : 'Không có phiếu nào chưa nhận.', nut: [['Mở Phiếu', 'phieu']] }; }
      if (!r && /mo danh muc thuoc/.test(t)) { location.hash = '#/thuoc'; r = { chu: 'Mầm mở Danh mục thuốc, phân rồi nhé.' }; }
    } catch (e) { console.warn(e); }
    if (!r) r = await goc(cau, nguon);
    try { const hieu = r && r.chu && !/chưa hiểu|chưa chắc/.test(r.chu); if (!hieu) API.goi('ghi', { bang: 'MamHoc', dong: { 'Câu hỏi': String(cau).slice(0, 300), 'Người': S.u.ten, 'Giờ': API.bayGio(), 'Mầm trả lời': r && r.chu ? String(r.chu).slice(0, 200) : '(chưa trả lời được)', 'Đã dạy': '' }, imLang: true }).catch(() => {}); } catch (e) { /* bỏ qua */ }
    return r; };
  G.man.mamhoc = { ten: 'Mầm chưa hiểu', bt: '🌱', nhom: 'Theo dõi', ph: 'homnay', cap: 3, fn: async () => { const m = G.khung('Câu Mầm chưa hiểu', 'Để dạy Mầm ở đợt sửa sau');
    const ds = (await G.doc('MamHoc', null, 500).catch(() => [])).filter((x) => !String(x['Mầm trả lời']).startsWith('👍')).slice().reverse(); m.innerHTML = `<p class="mo">Mỗi câu Mầm không trả lời được được ghi lại ở đây. Đợt sửa sau em dạy Mầm theo danh sách này.</p><div class="ds">${ds.map((x) => `<div class="muc"><div class="gian"><b>${esc(x['Câu hỏi'])}</b><div class="mo">${esc(String(x['Người']).split(' ').pop())} · ${esc(String(x['Giờ']).slice(0, 16))} · ${esc(x['Mầm trả lời'])}</div></div>${x['Đã dạy'] ? '<span class="chip xanh">Đã dạy</span>' : ''}</div>`).join('') || G.trong('Chưa có câu nào.')}</div>`; } };
})();

/* 194 · 👍/👎 dưới mỗi câu trả lời của Mầm: câu chê được ghi vào "Mầm chưa hiểu" để dạy ở đợt sau */
(function () { const API = window.GL_API; const G = window.GL; const S = G.S;
  new MutationObserver(() => { document.querySelectorAll('.tl-hang.tl:not([data-dg])').forEach((el) => { el.dataset.dg = 1; const bong = el.querySelector('.tl-bong'); if (!bong || !bong.textContent.trim()) return;
    const truoc = (() => { let p = el.previousElementSibling; while (p && !p.classList.contains('toi')) p = p.previousElementSibling; return p ? p.textContent.trim() : ''; })(); if (!truoc) return;
    const d = document.createElement('div'); d.className = 'mo'; d.style.cssText = 'font-size:12px;margin-top:4px;display:flex;gap:10px';
    d.innerHTML = '<a href="javascript:void 0" data-v="👍">👍 Đúng ý</a><a href="javascript:void 0" data-v="👎">👎 Chưa đúng</a>';
    d.querySelectorAll('a').forEach((a) => { a.onclick = () => { const v = a.dataset.v; d.textContent = v === '👍' ? 'Cảm ơn anh chị 🌱' : 'Mầm ghi lại để học thêm 🌱';
      API.goi('ghi', { bang: 'MamHoc', imLang: true, dong: { 'Câu hỏi': truoc.slice(0, 300), 'Người': S.u.ten, 'Giờ': API.bayGio(), 'Mầm trả lời': (v === '👎' ? '👎 ' : '👍 ') + bong.textContent.trim().slice(0, 200), 'Đã dạy': '' } }).catch(() => {}); }; });
    bong.appendChild(d); }); }).observe(document.body, { childList: true, subtree: true });
})();
