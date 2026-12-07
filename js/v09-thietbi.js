/* GreenLog 0.9.0 · Nâng cấp 11 mở rộng — nhật ký vận hành dùng chung cho MỌI máy móc, thiết bị
   Danh mục thật (07/12): Sand Man (SM), H.Barber Surf Rake 400 (HB, Kubota kéo), Kubota L5018VN (KB). Không tự thêm tài sản.
   Một mã thiết bị (SM/HB/KB) dùng xuyên suốt: nhật ký vận hành, nhiên liệu, bảo trì, báo hỏng, sửa chữa, linh kiện, hồ sơ kỹ thuật.
   Phương pháp ghi giờ theo hồ sơ từng máy: A đồng hồ giờ máy (KubotaLuot) · B bắt đầu–kết thúc (MaySangCat) · C phụ thuộc máy kéo · D theo lượt.
   Không tạo bảng nhật ký riêng cho từng máy: phiên sàng cát (MaySangCat) vừa là nhật ký máy, vừa là báo cáo bãi biển, báo cáo công việc. */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API || !G.DH) return;
  const S = G.S; const { esc } = G; const bao = (t, l) => G.bao(t, l); const chay = (f, b) => G.chay(f, b);
  const hn = () => API.ngay(); const gioNay = () => API.bayGio().slice(11, 16);
  const lam = (x, d) => { const k = Math.pow(10, d == null ? 1 : d); return Math.round(x * k) / k; };
  const vi = (x, d) => (isFinite(x) ? Number(lam(x, d == null ? 1 : d)).toLocaleString('vi-VN', { minimumFractionDigits: d == null ? 1 : d, maximumFractionDigits: d == null ? 1 : d }) : '—');
  const dsAnh = (v) => (Array.isArray(v) ? v.map(String) : String(v || '').split('|').map((x) => x.trim()).filter(Boolean));
  const ngan = (t) => String(t || '').split(' ').pop();

  /* ================= 1. Danh mục + hồ sơ kỹ thuật ================= */
  const PP = { A: 'Đồng hồ giờ máy (giờ thực tế)', B: 'Bắt đầu – kết thúc (giờ ước tính)', C: 'Phụ thuộc máy kéo, bắt đầu – kết thúc (giờ ước tính)', D: 'Theo lượt sử dụng' };
  const HS = { // giống dòng 'Hồ sơ thiết bị' trên máy chủ (007_thiet_bi.sql); máy chủ có bản mới hơn thì dùng bản đó
    SM: { 'Mã thiết bị': 'SM', 'Thiết bị': 'Sand Man', 'Model': 'Sand Man 850', 'Nhóm thiết bị': 'Máy sàng cát bãi biển (tự hành)', 'Phương pháp': 'B', 'Có đồng hồ giờ': 'Không', 'Nhiên liệu': 'Xăng (động cơ Honda 5,5 HP)', 'Yêu cầu ảnh': 'Ảnh bãi sau khi sàng (không bắt buộc)', 'Máy kéo': '', 'Đơn vị quản lý': 'Bộ phận Cảnh quan', 'Người được dùng': 'Nhân viên nội bộ, Tổ trưởng, Trưởng bộ phận', 'Một người dùng một lúc': 'Có' },
    HB: { 'Mã thiết bị': 'HB', 'Thiết bị': 'H.Barber', 'Model': 'H.Barber Surf Rake 400', 'Nhóm thiết bị': 'Máy sàng cát kéo theo', 'Phương pháp': 'C', 'Có đồng hồ giờ': 'Không', 'Nhiên liệu': 'Không có động cơ riêng (chạy bằng thủy lực, PTO của Kubota)', 'Yêu cầu ảnh': 'Ảnh bãi sau khi sàng (không bắt buộc)', 'Máy kéo': 'KB', 'Đơn vị quản lý': 'Bộ phận Cảnh quan', 'Người được dùng': 'Nhân viên nội bộ, Tổ trưởng, Trưởng bộ phận', 'Một người dùng một lúc': 'Có' },
    KB: { 'Mã thiết bị': 'KB', 'Thiết bị': 'Kubota', 'Model': 'Kubota L5018VN (động cơ V2403-M-DI, 50 HP)', 'Nhóm thiết bị': 'Máy kéo, vận chuyển', 'Phương pháp': 'A', 'Có đồng hồ giờ': 'Có', 'Nhiên liệu': 'Dầu diesel', 'Yêu cầu ảnh': 'Ảnh đồng hồ lúc nhận và trả (bắt buộc)', 'Máy kéo': '', 'Thiết bị phụ thuộc': 'HB', 'Đơn vị quản lý': 'Bộ phận Cảnh quan', 'Người được dùng': 'Nhân viên nội bộ, Tổ trưởng, Trưởng bộ phận', 'Một người dùng một lúc': 'Có' },
  };
  const ANH = { SM: 'img/may/sandman.jpg', HB: 'img/may/hbarber.jpg', KB: 'img/may/kubota.jpg' };
  const TB = G.TB = {
    PP,
    ds: () => ((G.MAY_MOC || []).map((m) => m.ma).filter(Boolean).length ? (G.MAY_MOC || []).map((m) => m.ma) : ['SM', 'HB', 'KB']),
    ten: (ma) => ((G.MAY_MOC || []).find((m) => m.ma === ma) || {}).ten || (HS[ma] || {})['Thiết bị'] || ma,
    ma: (x) => { const s = String(x || ''); if (HS[s]) return s; const m = (G.MAY_MOC || []).find((y) => y.ten === s || y.ma === s); if (m) return m.ma; if (/kubota/i.test(s)) return 'KB'; if (/barber/i.test(s)) return 'HB'; if (/sand/i.test(s)) return 'SM'; return s; },
    hoSo: (ma) => { const r = G.DH.dong(ma).filter((x) => x['Loại'] === 'Hồ sơ thiết bị').sort((a, b) => String(a['Giờ ghi'] || '').localeCompare(String(b['Giờ ghi'] || ''))).pop();
      return Object.assign({}, HS[ma] || { 'Mã thiết bị': ma, 'Thiết bị': TB.ten(ma), 'Phương pháp': 'D' }, r || {}); },
    pp: (ma) => (TB.hoSo(ma)['Phương pháp'] || 'D').slice(0, 1),
    anh: (ma) => ANH[ma] || '',
    canAnh: (ma) => /bắt buộc\)?$/i.test(TB.hoSo(ma)['Yêu cầu ảnh'] || '') && !/không bắt buộc/i.test(TB.hoSo(ma)['Yêu cầu ảnh'] || ''),
    _tt: {},
    canhBaoDung: (ten) => { const t = TB._tt[TB.ma(ten)]; return t && ['Đang sửa chữa', 'Ngừng hoạt động', 'Đang bảo trì'].includes(t.tt) ? `${TB.ten(TB.ma(ten))}: ${t.tt.toLowerCase()}${t.ly ? ' (' + t.ly + ')' : ''}. Chỉ chạy khi đã kiểm tra an toàn.` : ''; },
  };

  /* ================= 2. Phiên vận hành phương pháp B, C (bảng MaySangCat) ================= */
  const phutCua = (ngay, gio) => { const n = String(ngay || '').slice(0, 10); const g = String(gio || '').match(/(\d{1,2}):(\d{2})/); if (!/^\d{4}-\d\d-\d\d$/.test(n) || !g) return NaN; return Date.parse(n + 'T' + g[1].padStart(2, '0') + ':' + g[2] + ':00') / 60000; };
  const TT_QL = ['Chờ giải trình', 'Đã giải trình', 'Đã xác minh', 'Đã điều chỉnh'];
  G.sangPhien = (sc, kbDs) => {
    const bay = phutCua(hn(), gioNay()); const kbTu = (kbDs || []).length ? (kbDs || [])[0]._luc : '';
    const ds = (sc || []).filter((x) => x['Bảo trì'] === 'Vận hành' && x['Giờ bắt đầu'] && /Sand|Barber/i.test(x['Máy'] || ''))
      .map((x) => Object.assign({}, x)).sort((a, b) => (String(a['Ngày']) + a['Giờ bắt đầu']).localeCompare(String(b['Ngày']) + b['Giờ bắt đầu']));
    ds.forEach((r) => { const ma = TB.ma(r['Máy']); r._ma = ma; r._bang = 'MaySangCat'; r._pp = TB.pp(ma);
      r._khoa = r['Mã'] ? { 'Mã': r['Mã'] } : { 'Ngày': r['Ngày'], 'Máy': r['Máy'], 'Giờ bắt đầu': r['Giờ bắt đầu'] };
      r._id = r['Mã'] || [String(r['Ngày']).slice(0, 10), ma, String(r['Giờ bắt đầu']).replace(':', '')].join('-');
      r._ngay = String(r['Ngày']).slice(0, 10); r._nguoi = r['Người ghi'] || ''; r._mo = !r['Giờ kết thúc']; r._luc = r._ngay + ' ' + r['Giờ bắt đầu'];
      r._p0 = phutCua(r._ngay, r['Giờ bắt đầu']); r._p1 = r._mo ? (r._ngay === hn() ? bay : NaN) : phutCua(r._ngay, r['Giờ kết thúc']); if (isFinite(r._p1) && r._p1 < r._p0 && !r._mo) r._p1 += 1440;
      r._dung = (+r['Tạm dừng (phút)'] || 0) + (r['Tạm dừng từ'] && r._mo ? Math.max(0, bay - phutCua(r._ngay, r['Tạm dừng từ'])) : 0);
      r._giu = isFinite(r._p0) && isFinite(r._p1) ? Math.max(0, r._p1 - r._p0) : NaN;
      r._gio = r._mo ? NaN : r['Số giờ'] !== '' && r['Số giờ'] != null && isFinite(+r['Số giờ']) ? +r['Số giờ'] : isFinite(r._giu) ? lam(Math.max(0, r._giu - r._dung) / 60, 1) : NaN;
      r._khuVuc = Array.isArray(r['Đoạn bãi']) ? r['Đoạn bãi'].join(', ') : r['Đoạn bãi'] || '';
      r._anh = [['Ảnh bãi sau khi sàng', r['Ảnh']], ['Ảnh bổ sung', r['Ảnh bổ sung']]].filter((a) => dsAnh(a[1]).length);
      const bt = [];
      if (r._mo && r._ngay < hn()) bt.push('Chưa bấm kết thúc (từ ngày ' + G.ngayVN(r._ngay).slice(0, 5) + ')');
      else if (r._mo && isFinite(r._giu) && r._giu - r._dung > 240) bt.push(`Đang chạy ${vi((r._giu - r._dung) / 60)} giờ, có thể quên bấm kết thúc`);
      if (!r._mo && isFinite(r._giu) && r._giu < 2) bt.push('Thời gian chạy dưới 2 phút (bắt đầu và kết thúc gần như cùng lúc)');
      if (!r._mo && isFinite(r._gio) && isFinite(r._giu) && r._gio > r._giu / 60 + 0.15) bt.push('Giờ ghi lớn hơn thời gian từ bắt đầu đến kết thúc');
      if (r._pp === 'C' && kbDs && kbTu && r._luc >= kbTu) { // máy kéo: tìm lượt Kubota bao trùm phiên này
        const kl = kbDs.find((k) => isFinite(k._p0) && k._p0 - 10 <= r._p0 && (!isFinite(k._p1) || r._p0 <= k._p1 + 10));
        r._keo = kl || null; if (!kl) bt.push('Kubota kéo nhưng không có lượt nhận máy Kubota lúc này (giờ này nằm trong chênh lệch ngoài lượt của Kubota)'); }
      if (TB.canAnh(ma) && !r._mo && !r._anh.length) bt.push('Thiếu ảnh');
      r._thieu = TB.canAnh(ma) && !r._mo && !r._anh.length ? ['ảnh'] : [];
      r._dongBo = dsAnh(r['Ảnh']).some((a) => /^data:/.test(a)) ? 'Chờ đồng bộ' : 'Đã đồng bộ';
      r._bt = bt; });
    ds.forEach((a, i) => ds.slice(i + 1).forEach((b) => { if (a._ma !== b._ma || !isFinite(a._p0) || !isFinite(b._p0)) return; const a1 = isFinite(a._p1) ? a._p1 : a._p0; const b1 = isFinite(b._p1) ? b._p1 : b._p0;
      if (a._p0 < b1 && b._p0 < a1) { a._bt.push('Chồng thời gian với phiên ' + b['Giờ bắt đầu']); b._bt.push('Chồng thời gian với phiên ' + a['Giờ bắt đầu']); } }));
    ds.forEach((r) => { const btThat = r._bt.filter((x) => !/^Thiếu /.test(x));
      r._xm = r._mo ? 'Đang dùng' : TT_QL.includes(r['Xác minh']) ? r['Xác minh'] : btThat.length ? 'Có bất thường' : r._thieu.length && !r['Ngoại lệ'] ? 'Chờ xác minh' : 'Đủ minh chứng';
      r._daXM = ['Đã xác minh', 'Đã điều chỉnh'].includes(r._xm); r._daSua = !!(r['Giờ bắt đầu gốc'] || r['Giờ kết thúc gốc']); });
    return ds;
  };
  /* Kubota (phương pháp A) đưa về cùng dạng */
  const kbPhien = (ds) => ds.map((r) => Object.assign(r, { _ma: 'KB', _bang: 'KubotaLuot', _pp: 'A', _khoa: { 'Mã': r['Mã'] }, _id: r['Mã'], _ngay: String(r['Ngày']).slice(0, 10), _nguoi: r['Người'] || '', _khuVuc: '',
    _anh: [['Đồng hồ lúc nhận', r['Ảnh nhận']], ['Đồng hồ lúc trả', r['Ảnh trả']], ['Ảnh bổ sung', r['Ảnh bổ sung']]].filter((a) => dsAnh(a[1]).length) }));

  /* một lần đọc cho mọi màn (cùng nguồn dữ liệu) */
  G.tbDoc = async () => { await G.DH.nap();
    const x = await G.docNhieu([{ bang: 'KubotaLuot', gioiHan: 20000 }, { bang: 'KubotaChuyen', gioiHan: 40000 }, { bang: 'MaySangCat', gioiHan: 20000 }, { bang: 'MayHong', gioiHan: 2000 }, { bang: 'BaoTriPH', gioiHan: 3000 }, { bang: 'SuaChuaMay', gioiHan: 3000 }]);
    const kb = kbPhien(G.kbChuan(x.KubotaLuot || [], x.MaySangCat || [])); const sang = G.sangPhien(x.MaySangCat || [], kb);
    const tt = trangThai(x, kb, sang); TB._tt = tt;
    return { kb, sang, tatCa: kb.concat(sang), chuyen: x.KubotaChuyen || [], sc: x.MaySangCat || [], hong: x.MayHong || [], ph: x.BaoTriPH || [], sua: x.SuaChuaMay || [], tt }; };

  /* ================= 3. Trạng thái thực tế từng máy ================= */
  const TT_MAU = { 'Sẵn sàng': 'xanh', 'Đang sử dụng': 'cam', 'Đang bảo trì': 'cam', 'Đang sửa chữa': 'do', 'Ngừng hoạt động': 'do' };
  function trangThai(x, kb, sang) { const o = {};
    TB.ds().forEach((ma) => { const ten = TB.ten(ma); const hong = (x.MayHong || []).filter((h) => TB.ma(h['Máy']) === ma && h['Trạng thái'] !== 'Đã sửa xong');
      const bt = (x.BaoTriPH || []).filter((b) => TB.ma(b['Máy']) === ma && b['Trạng thái'] === 'Đã phát hành');
      const ph = (ma === 'KB' ? kb : sang.filter((s) => s._ma === ma)); const mo = ph.filter((p) => p._mo && p._ngay === hn()).pop(); const cuoi = ph.filter((p) => !p._mo).pop();
      let tt = 'Sẵn sàng'; let ly = '';
      if (hong.length) { tt = hong.some((h) => /Không nổ|không chạy/i.test(h['Lỗi'] || '')) ? 'Ngừng hoạt động' : 'Đang sửa chữa'; ly = hong[hong.length - 1]['Lỗi'] || ''; }
      else if (mo) tt = 'Đang sử dụng'; else if (bt.length) { tt = 'Đang bảo trì'; ly = bt[bt.length - 1]['Mốc'] || ''; }
      o[ma] = { ma, ten, tt, ly, mo, cuoi, dangDung: !!mo }; });
    return o; }

  /* ================= 4. Thẻ 3 máy ở màn Máy bãi biển (thay dải ảnh cũ) ================= */
  G.tbTheHTML = (tt) => `<div class="tb-dai">${TB.ds().map((ma) => { const t = tt[ma] || { tt: 'Sẵn sàng' }; const h = TB.hoSo(ma); const pp = TB.pp(ma);
    const ct = t.mo ? `${esc(ngan(t.mo._nguoi))} · từ ${esc(ma === 'KB' ? t.mo['Giờ nhận'] : t.mo['Giờ bắt đầu'])}` : t.cuoi ? `Lần gần nhất ${esc(G.ngayVN(t.cuoi._ngay).slice(0, 5))} ${esc(ma === 'KB' ? t.cuoi['Giờ nhận'] + '–' + (t.cuoi['Giờ trả'] || '') : t.cuoi['Giờ bắt đầu'] + '–' + (t.cuoi['Giờ kết thúc'] || ''))} · ${esc(ngan(t.cuoi._nguoi))}${isFinite(t.cuoi._gio) ? ' · ' + vi(t.cuoi._gio) + ' giờ' + (pp === 'A' ? '' : ' (ước tính)') : ''}` : 'Chưa có lượt nào';
    return `<div class="the tb-the"><a href="#/hosomay/${ma}" class="tb-anh" aria-label="Hồ sơ ${esc(h['Model'] || t.ten)}"><img src="${esc(TB.anh(ma))}" alt="${esc(h['Model'] || t.ten)}" loading="lazy"></a>
      <div class="gian"><a href="#/hosomay/${ma}" class="tb-ten"><b>${esc(String(h['Model'] || t.ten).replace(/\s*\(.*\)$/, ''))}</b></a> <span class="chip ${TT_MAU[t.tt] || ''}">${esc(t.tt)}</span>
        <div class="mo">${ct}${t.ly && t.tt !== 'Đang sử dụng' ? ' · ' + esc(t.ly) : ''}</div></div>
      <a class="nut nho" href="#/nkmay/${ma}">📒 Nhật ký</a></div>`; }).join('')}</div>`;
  const nb = G.man.nb; if (nb && nb.fn) { const goc = nb.fn;
    nb.fn = async (loai, ...a) => { const r = await goc(loai, ...a); if (loai !== 'may') return r;
      try { const m = document.getElementById('noiDung'); const x = await G.tbDoc(); const html = G.tbTheHTML(x.tt);
        const cu = m.querySelector('.dai-may'); if (cu) cu.outerHTML = html; else if (!m.querySelector('.tb-dai')) m.insertAdjacentHTML('afterbegin', html); } catch (e) { console.warn(e); }
      return r; }; }

  /* ================= 5. Màn Nhật ký vận hành dùng chung (#/nkmay/<mã>[/<mã nhật ký>]) ================= */
  G.tbTab = (ma) => `<div class="chon" style="margin-bottom:8px">${TB.ds().map((m) => `<a href="#/nkmay/${m}" class="${m === ma ? 'dang' : ''}" style="text-decoration:none">${esc(TB.ten(m))}</a>`).join('')}<a href="#/bcmay" style="text-decoration:none">Tất cả máy</a></div>`;
  const KY = [['homnay', 'Hôm nay'], ['tuan', 'Tuần này'], ['thang', 'Tháng này'], ['ky', 'Kỳ công 20–19'], ['nam', 'Từ đầu năm'], ['tuy', 'Tùy chọn']];
  const khoang = (st) => { const h = hn(); const y = h.slice(0, 4); const m = h.slice(5, 7);
    if (st.ky === 'homnay') return [h, h];
    if (st.ky === 'tuan') { const d = new Date(h + 'T00:00:00'); return [G.congNgay(h, -((d.getDay() + 6) % 7)), h]; }
    if (st.ky === 'ky') { const k = S.dm && S.dm.ky; if (k && k.tu) return [k.tu, k.den]; const d = +h.slice(8); const tu = d >= 20 ? h.slice(0, 8) + '20' : G.congNgay(h.slice(0, 8) + '01', -1).slice(0, 8) + '20'; return [tu, G.congNgay(G.congNgay(tu.slice(0, 8) + '01', 40).slice(0, 8) + '01', -1).slice(0, 8) + '19']; }
    if (st.ky === 'nam') return [y + '-01-01', h]; if (st.ky === 'tuy') return [st.tu || y + '-' + m + '-01', st.den || h]; return [y + '-' + m + '-01', h]; };
  const chonKy = (st) => `<div class="hang" style="gap:6px;flex-wrap:wrap;margin-bottom:8px"><div class="chon">${KY.map(([k, t]) => `<button data-ky="${k}" class="${st.ky === k ? 'dang' : ''}">${t}</button>`).join('')}</div>
    ${st.ky === 'tuy' ? `<input type="date" id="tu" value="${khoang(st)[0]}" style="max-width:150px"> → <input type="date" id="den" value="${khoang(st)[1]}" style="max-width:150px">` : ''}</div>`;
  const ganKy = (m, st) => { m.querySelectorAll('[data-ky]').forEach((b) => { b.onclick = () => { st.ky = b.dataset.ky; G.taiLai(); }; });
    ['tu', 'den'].forEach((id) => { const el = m.querySelector('#' + id); if (el) el.onchange = () => { st.tu = m.querySelector('#tu').value; st.den = m.querySelector('#den').value; G.taiLai(); }; }); };
  const chipXM = (r) => `<span class="chip ${{ 'Có bất thường': 'do', 'Chờ giải trình': 'cam', 'Đã giải trình': 'cam', 'Đang dùng': 'cam' }[r._xm] || (r._daXM || r._xm === 'Đủ minh chứng' ? 'xanh' : '')}">${esc(r._xm)}</span>`;
  const nhienLieu = (x, ma, tu, den) => (x.sc || []).filter((r) => TB.ma(r['Máy']) === ma && /^Đổ (xăng|dầu)/.test(r['Bảo trì'] || '') && +r['Nhiên liệu (lít)'] > 0 && String(r['Ngày']).slice(0, 10) >= tu && String(r['Ngày']).slice(0, 10) <= den)
    .reduce((a, r) => a + (+r['Nhiên liệu (lít)'] || 0), 0) + (ma === 'KB' ? x.kb.filter((r) => r._ngay >= tu && r._ngay <= den).reduce((a, r) => a + (+r['Dầu (lít)'] || 0), 0) : 0);

  G.man.nkmay = { ten: 'Nhật ký vận hành máy', bt: '📒', an: true, ph: 'homnay', fn: async (ma0, maMo) => {
    const ma = TB.ma(ma0 || 'SM');
    if (ma === 'KB') { G.man.kbnk.lui = '#/nb/may'; return G.man.kbnk.fn(maMo); } // Kubota: giữ nguyên màn đã nghiệm thu, cùng dữ liệu
    const hs = TB.hoSo(ma); const pp = TB.pp(ma);
    const m = G.khung('📒 Nhật ký vận hành · ' + (hs['Model'] || TB.ten(ma)), PP[pp] || '', '#/nb/may'); m.innerHTML = '<div class="the mo">Đang tải nhật ký…</div>';
    const st = G.man.nkmay.st || (G.man.nkmay.st = { ky: 'thang', nguoi: '', kv: '', xm: '' });
    let x; try { x = await G.tbDoc(); } catch (e) { m.innerHTML = G.trong(e.message); return; }
    const [tu, den] = khoang(st); const all = x.sang.filter((r) => r._ma === ma); const trong = all.filter((r) => r._ngay >= tu && r._ngay <= den);
    const d = trong.filter((r) => (!st.nguoi || r._nguoi === st.nguoi) && (!st.kv || r._khuVuc.includes(st.kv)) && (!st.xm || r._xm === st.xm));
    const nguoiDS = [...new Set(all.map((r) => r._nguoi).filter(Boolean))].sort(); const kvDS = [...new Set(all.flatMap((r) => r._khuVuc.split(',').map((y) => y.trim())).filter(Boolean))].sort();
    const s = (f) => lam(d.reduce((a, r) => a + (f(r) || 0), 0), 1); const lit = nhienLieu(x, ma, tu, den);
    const cs = [['Lượt vận hành', d.length], ['Giờ vận hành ước tính', vi(s((r) => (isFinite(r._gio) ? r._gio : 0)))], ['Thời gian giữ máy (giờ)', vi(s((r) => (isFinite(r._giu) ? r._giu / 60 : 0)))], ['Tạm dừng (giờ)', vi(s((r) => r._dung / 60))],
      ['Nhiên liệu (lít)', /Không có động cơ/.test(hs['Nhiên liệu'] || '') ? 'Không có động cơ riêng' : vi(lit)], ['Lượt có bất thường', d.filter((r) => r._bt.some((b) => !/^Thiếu /.test(b))).length], ['Lượt chưa xác minh', d.filter((r) => !r._daXM && !r._mo).length], ['Lượt đã xác minh', d.filter((r) => r._daXM).length]]
      .concat(TB.canAnh(ma) ? [['Lượt thiếu ảnh', d.filter((r) => r._thieu.length).length]] : [])
      .concat(pp === 'C' ? [['Lượt không có lượt Kubota', d.filter((r) => r._bt.some((b) => /^Kubota kéo/.test(b))).length]] : []);
    m.innerHTML = G.tbTab(ma) + chonKy(st) + `<p class="mo" style="margin:0 0 8px">${esc(G.ngayVN(tu))} → ${esc(G.ngayVN(den))} · ${esc(PP[pp])}${pp === 'C' ? ' · máy kéo: ' + esc(TB.ten(hs['Máy kéo'] || 'KB')) : ''} · <a href="#/hosomay/${ma}">Hồ sơ máy</a></p>
      <div class="hang" style="gap:8px;flex-wrap:wrap"><label class="o"><span>Người</span><select id="lNg"><option value="">Tất cả</option>${nguoiDS.map((n) => `<option ${st.nguoi === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <label class="o"><span>Khu vực</span><select id="lKv"><option value="">Tất cả</option>${kvDS.map((n) => `<option ${st.kv === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <label class="o"><span>Trạng thái</span><select id="lXm"><option value="">Tất cả</option>${(G.KB_TT || []).map((n) => `<option ${st.xm === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>
      <div class="bc-so">${cs.map(([l, v]) => `<div class="the so-the"><div><small>${esc(l)}</small><b>${esc(String(v))}</b></div></div>`).join('')}</div>
      <div class="hang" style="margin:10px 0 6px"><b class="gian">${d.length} lượt</b><button class="nut chinh" id="xl">⬇ Xuất Excel</button></div>
      <div class="ds">${d.slice().reverse().map((r, i) => `<button type="button" class="muc nk-luot" data-i="${d.length - 1 - i}" style="text-align:left;width:100%"><span class="gian">
        <b>${esc(G.ngayVN(r._ngay).slice(0, 5))} ${esc(r['Giờ bắt đầu'])}–${esc(r._mo ? (r['Tạm dừng từ'] ? 'tạm dừng' : 'đang chạy') : r['Giờ kết thúc'])} · ${esc(r._nguoi)}</b> ${chipXM(r)}
        <span class="mo" style="display:block">${r._mo ? '' : `<b>${vi(r._gio)} giờ</b> ước tính · `}giữ ${isFinite(r._giu) ? Math.round(r._giu) : '—'} phút${r._dung ? ' · dừng ' + Math.round(r._dung) + ' phút' : ''}${r._khuVuc ? ' · ' + esc(r._khuVuc) : ''}${r._keo ? ' · Kubota: lượt ' + esc(ngan(r._keo['Người'])) + ' ' + esc(r._keo['Giờ nhận']) : ''}${r._anh.length ? ' · 📷' : ''}</span>
        ${r._bt.filter((b) => !/^Thiếu /.test(b)).length ? `<span class="mo" style="display:block;color:var(--do)">⚠ ${esc(r._bt.filter((b) => !/^Thiếu /.test(b)).join(' · '))}</span>` : ''}</span>›</button>`).join('') || G.trong('Không có lượt nào trong khoảng này.')}</div>`;
    ganKy(m, st);
    m.querySelector('#lNg').onchange = (e) => { st.nguoi = e.target.value; G.taiLai(); }; m.querySelector('#lKv').onchange = (e) => { st.kv = e.target.value; G.taiLai(); }; m.querySelector('#lXm').onchange = (e) => { st.xm = e.target.value; G.taiLai(); };
    m.querySelectorAll('.nk-luot').forEach((b) => { b.onclick = () => G.nkChiTiet(d[+b.dataset.i], { x }); });
    m.querySelector('#xl').onclick = () => chay(() => G.tbXuat(d, x, tu, den, TB.ten(ma)));
    if (maMo) { const r = all.find((y) => y._id === decodeURIComponent(maMo)); if (r) G.nkChiTiet(r, { x }); }
  } };

  /* ================= 6. Chi tiết một phiên (B, C) + xác minh, giải trình, điều chỉnh ================= */
  const NGUYEN_NHAN = ['Quên bấm kết thúc', 'Quên bấm bắt đầu', 'Ghi nhầm máy', 'Mất mạng, đồng bộ chậm', 'Bảo trì hoặc chạy thử', 'Người khác sử dụng máy', 'Nguyên nhân khác'];
  const urlAnh = (a, w) => { const s = String(a || '').trim(); if (/^(data:|blob:)/.test(s)) return s; const u = API.anhCanvas ? API.anhCanvas(s) : API.anhUrl(s); return u.replace(/=w\d+$/, '=w' + w).replace(/sz=w\d+/, 'sz=w' + w); };
  const oAnh = (nhan, v) => dsAnh(v).map((a) => `<div class="kb-anh-o"><small>${esc(nhan)}</small>${/^data:/.test(a) ? '<div class="mo">⏳ Ảnh trên máy, chờ đồng bộ</div>' : ''}<img src="${esc(urlAnh(a, 480))}" data-full="${esc(a)}" alt="${esc(nhan)}" onerror="this.outerHTML='<div class=&quot;mo&quot; style=&quot;padding:18px 6px&quot;>⚠ Không tải được ảnh</div>'"></div>`).join('');
  G.nkChiTiet = (r, ctx) => {
    if (r._ma === 'KB') return G.kbChiTiet(r, { chuyen: (ctx.x || {}).chuyen || [], lai: ctx.lai });
    const tbp = G.laAnhVu(); const hs = TB.hoSo(r._ma);
    const dong = (k, v) => (v === '' || v == null ? '' : `<tr><td class="mo">${esc(k)}</td><td>${v}</td></tr>`);
    const html = `<div class="hang" style="gap:6px;flex-wrap:wrap;margin-bottom:6px">${chipXM(r)}<span class="chip ${r._dongBo === 'Đã đồng bộ' ? '' : 'cam'}">${esc(r._dongBo)}</span>${r._daSua ? '<span class="chip">Đã chỉnh sửa</span>' : ''}</div>
      ${r._bt.length ? `<div class="the the-do" style="padding:8px 10px;margin:0 0 8px">${r._bt.map((b) => `<div>⚠ ${esc(b)}</div>`).join('')}<div class="mo" style="margin-top:4px">Bất thường chưa phải là vi phạm: cần xem lại và giải trình trước khi kết luận.</div></div>` : ''}
      ${r._anh.length ? `<div class="kb-anh">${r._anh.map(([n, v]) => oAnh(n, v)).join('')}</div><p class="mo" style="margin:2px 0 8px">Chạm ảnh để phóng to.</p>` : '<p class="mo">Phiên này không có ảnh (máy này không bắt buộc ảnh).</p>'}
      <table class="bang kb-ct">${dong('Mã nhật ký', esc(r._id))}${dong('Thiết bị', esc(r._ma + ' · ' + (hs['Model'] || '')))}${dong('Người sử dụng', esc(r._nguoi))}
        ${dong('Ngày vận hành', esc(G.ngayVN(r._ngay)))}${dong('Bắt đầu – kết thúc', esc(r['Giờ bắt đầu'] + ' – ' + (r['Giờ kết thúc'] || 'đang chạy')))}
        ${dong('Tạm dừng', r._dung ? Math.round(r._dung) + ' phút' + (r['Tạm dừng từ'] && r._mo ? ' (đang dừng từ ' + esc(r['Tạm dừng từ']) + ')' : '') : '')}
        ${dong('Thời gian giữ máy', isFinite(r._giu) ? Math.round(r._giu) + ' phút' : '')}${dong('Giờ vận hành', r._mo ? '' : `<b>${vi(r._gio)} giờ</b> · ước tính`)}
        ${dong('Phương pháp xác định giờ', esc(PP[r._pp] || ''))}${dong('Khu vực thực hiện', esc(r._khuVuc))}
        ${r._pp === 'C' ? dong('Máy kéo', r._keo ? `Kubota · lượt ${esc(G.ngayVN(r._keo._ngay).slice(0, 5))} ${esc(r._keo['Giờ nhận'])}–${esc(r._keo['Giờ trả'] || '')} của ${esc(r._keo['Người'])} <button class="nut nho" data-k="kb">Mở lượt Kubota</button>` : 'Kubota · không có lượt nhận máy tương ứng') : ''}
        ${dong('Nhiên liệu', esc(/Không có động cơ/.test(hs['Nhiên liệu'] || '') ? 'Không ghi riêng (dùng động cơ Kubota, đã tính ở Kubota)' : hs['Nhiên liệu'] + ' · ghi ở ⛽ Ghi đổ nhiên liệu'))}
        ${dong('Ghi chú', esc(r['Ghi chú'] || ''))}${dong('Yêu cầu giải trình', esc(r['Yêu cầu giải trình'] || ''))}${dong('Giải trình', esc([r['Nguyên nhân'], r['Giải trình'], r['Người giải trình'], r['Lúc giải trình']].filter(Boolean).join(' · ')))}
        ${dong('Điều chỉnh', r['Lý do điều chỉnh'] ? esc(`${r['Lý do điều chỉnh']} · ${r['Người điều chỉnh'] || ''} ${r['Lúc điều chỉnh'] || ''} · giờ gốc ${r['Giờ bắt đầu gốc'] || r['Giờ bắt đầu']}–${r['Giờ kết thúc gốc'] || r['Giờ kết thúc'] || ''}`) : '')}
        ${dong('Kết quả kiểm tra', esc([r['Kết quả kiểm tra'], r['Người xác minh'], r['Lúc xác minh']].filter(Boolean).join(' · ')))}
        ${dong('Ghi lúc', esc(r['Giờ ghi'] || ''))}${dong('Trạng thái xác minh', esc(r._xm))}${dong('Trạng thái đồng bộ', esc(r._dongBo))}</table>
      <div class="nhom-nut" style="margin-top:10px;flex-wrap:wrap">
        ${tbp && !r._mo ? '<button class="nut chinh" data-k="xm">✔ Xác nhận</button><button class="nut" data-k="yc">❓ Yêu cầu giải trình</button><button class="nut" data-k="dc">✏️ Điều chỉnh giờ</button><button class="nut" data-k="pg">📋 Chuyển thành phiếu giao việc</button>' : ''}
        ${!tbp && r['Xác minh'] === 'Chờ giải trình' ? '<button class="nut chinh" data-k="gt">✍️ Giải trình</button>' : ''}
        ${tbp || r._nguoi === S.u.ten ? '<button class="nut" data-k="bs">📷 Bổ sung ảnh</button>' : ''}${tbp ? '<button class="nut" data-k="ls">🕘 Lịch sử thay đổi</button>' : ''}</div>`;
    G.hop(`📒 ${TB.ten(r._ma)} · ${G.ngayVN(r._ngay).slice(0, 5)} ${r['Giờ bắt đầu']}`, html, (o, dongHop) => {
      o.querySelectorAll('.kb-anh img').forEach((im) => { im.onclick = () => G.phongAnhDH(im.dataset.full); });
      const sua = (doi, lyDo) => API.goi('sua', { bang: 'MaySangCat', khoa: r._khoa, doi, lyDo });
      const xong = (t) => { dongHop(); bao(t); G.taiLai(); };
      const nut = (k, f) => { const b = o.querySelector(`[data-k="${k}"]`); if (b) b.onclick = f; };
      nut('kb', () => { dongHop(); G.kbChiTiet(r._keo, { chuyen: (ctx.x || {}).chuyen || [] }); });
      nut('xm', () => G.hop('✔ Xác nhận phiên chạy máy', '<div id="f"></div><button class="nut chinh rong" id="l">Xác nhận</button>', (h, d) => {
        const lay = G.form(h.querySelector('#f'), [{ k: 'kq', nhan: 'Kết quả kiểm tra', loai: 'chu', gt: r._bt.length ? 'Đã xem, chấp nhận' : 'Số liệu hợp lý' }]);
        h.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await sua({ 'Xác minh': 'Đã xác minh', 'Kết quả kiểm tra': v.kq, 'Người xác minh': S.u.ten, 'Lúc xác minh': API.bayGio() }); d(); xong('Đã xác nhận'); }, e.target); }));
      nut('yc', () => G.hop('❓ Yêu cầu giải trình', '<div id="f"></div><button class="nut chinh rong" id="l">Gửi yêu cầu</button>', (h, d) => {
        const lay = G.form(h.querySelector('#f'), [{ k: 'nd', nhan: 'Cần giải trình điều gì', loai: 'mota', bb: true, gt: r._bt.join('; ') }]);
        h.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await sua({ 'Xác minh': 'Chờ giải trình', 'Yêu cầu giải trình': v.nd }); d(); xong('Đã yêu cầu giải trình'); }, e.target); }));
      nut('gt', () => G.hop('✍️ Giải trình', '<div id="f"></div><button class="nut chinh rong" id="l">Gửi</button>', (h, d) => {
        const lay = G.form(h.querySelector('#f'), [{ k: 'nn', nhan: 'Nguyên nhân', loai: 'chips', ds: NGUYEN_NHAN, bb: true }, { k: 'nd', nhan: 'Giải trình cụ thể', loai: 'mota', bb: true }]);
        h.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await sua({ 'Xác minh': 'Đã giải trình', 'Nguyên nhân': v.nn, 'Giải trình': v.nd, 'Người giải trình': S.u.ten, 'Lúc giải trình': API.bayGio() }); d(); xong('Đã gửi giải trình'); }, e.target); }));
      nut('dc', () => G.hop('✏️ Điều chỉnh giờ chạy máy', '<p class="mo" style="margin-top:0">Giờ gốc, người sửa, lý do được lưu lại.</p><div id="f"></div><button class="nut chinh rong" id="l">Lưu</button>', (h, d) => {
        const lay = G.form(h.querySelector('#f'), [{ k: 'bd', nhan: 'Bắt đầu', loai: 'gio', bb: true, gt: r['Giờ bắt đầu'] }, { k: 'kt', nhan: 'Kết thúc', loai: 'gio', bb: true, gt: r['Giờ kết thúc'] }, { k: 'ly', nhan: 'Lý do', loai: 'chu', bb: true }]);
        h.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); const a = phutCua(r._ngay, v.bd); const b = phutCua(r._ngay, v.kt); if (!(b > a)) throw new Error('Kết thúc phải sau bắt đầu');
          const doi = { 'Giờ bắt đầu': v.bd, 'Giờ kết thúc': v.kt, 'Số giờ': lam(Math.max(0, b - a - r._dung) / 60, 1), 'Xác minh': 'Đã điều chỉnh', 'Lý do điều chỉnh': v.ly, 'Người điều chỉnh': S.u.ten, 'Lúc điều chỉnh': API.bayGio() };
          if (!r['Giờ bắt đầu gốc']) { doi['Giờ bắt đầu gốc'] = r['Giờ bắt đầu']; doi['Giờ kết thúc gốc'] = r['Giờ kết thúc']; }
          if (!r['Mã']) doi['Mã'] = r._id; // gắn mã cố định trước khi đổi giờ bắt đầu (khóa cũ dùng giờ bắt đầu)
          await sua(doi, v.ly); d(); xong('Đã điều chỉnh'); }, e.target); }));
      nut('bs', () => G.hop('📷 Bổ sung ảnh', '<div id="f"></div><button class="nut chinh rong" id="l">Lưu ảnh</button>', (h, d) => {
        const lay = G.form(h.querySelector('#f'), [{ k: 'anh', nhan: 'Ảnh bổ sung (không thay ảnh gốc)', loai: 'anh', bb: true, toiDa: 3 }]);
        h.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await sua({ 'Ảnh bổ sung': dsAnh(r['Ảnh bổ sung']).concat(v.anh) }); d(); xong('Đã lưu ảnh bổ sung'); }, e.target); }));
      nut('pg', () => chay(async () => { const p = await API.goi('phieu.tao', { loaiPhieu: 'Giao việc', nguon: 'Trưởng bộ phận giao', nhom: 'Máy móc', loai: 'Kiểm tra nhật ký ' + TB.ten(r._ma), muc: 'Trung bình', vtKhac: hs['Model'] || TB.ten(r._ma),
        moTa: `Phiên ${G.ngayVN(r._ngay)} ${r['Giờ bắt đầu']}–${r['Giờ kết thúc'] || ''} của ${r._nguoi}: ${r._bt.join('; ') || 'kiểm tra'}`, giao: '' }); bao('Đã tạo phiếu ' + ((p && p.ma) || '')); }));
      nut('ls', () => { dongHop(); location.hash = '#/lichsu/MaySangCat/' + encodeURIComponent(r['Mã'] || r['Giờ bắt đầu']); });
    }, true);
  };

  /* ================= 7. Báo cáo tổng hợp toàn bộ máy (#/bcmay) ================= */
  G.man.bcmay = { ten: 'Báo cáo máy móc, thiết bị', bt: '🚜', an: true, ph: 'homnay', fn: async () => {
    const m = G.khung('🚜 Máy móc, thiết bị · tổng hợp', 'Giờ thực tế (đồng hồ) và giờ ước tính tách riêng', '#/baocao'); m.innerHTML = '<div class="the mo">Đang tổng hợp…</div>';
    const st = G.man.bcmay.st || (G.man.bcmay.st = { ky: 'thang', tb: '', nguoi: '', xm: '' });
    let x; try { x = await G.tbDoc(); } catch (e) { m.innerHTML = G.trong(e.message); return; }
    const [tu, den] = khoang(st);
    const d = x.tatCa.filter((r) => r._ngay >= tu && r._ngay <= den && (!st.tb || r._ma === st.tb) && (!st.nguoi || r._nguoi === st.nguoi) && (!st.xm || r._xm === st.xm || (st.xm === 'Chưa xác minh' && !r._daXM && !r._mo)));
    const hang = TB.ds().filter((ma) => !st.tb || ma === st.tb).map((ma) => tongMay(ma, d.filter((r) => r._ma === ma), x, tu, den));
    const nguoiDS = [...new Set(x.tatCa.map((r) => r._nguoi).filter(Boolean))].sort();
    m.innerHTML = G.tbTab('') + chonKy(st) + `<p class="mo" style="margin:0 0 8px">${esc(G.ngayVN(tu))} → ${esc(G.ngayVN(den))}</p>
      <div class="hang" style="gap:8px;flex-wrap:wrap"><label class="o"><span>Thiết bị</span><select id="lTb"><option value="">Tất cả</option>${TB.ds().map((ma) => `<option value="${ma}" ${st.tb === ma ? 'selected' : ''}>${esc(TB.ten(ma))}</option>`).join('')}</select></label>
        <label class="o"><span>Người</span><select id="lNg"><option value="">Tất cả</option>${nguoiDS.map((n) => `<option ${st.nguoi === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <label class="o"><span>Trạng thái</span><select id="lXm"><option value="">Tất cả</option>${(G.KB_TT || []).concat(['Chưa xác minh']).map((n) => `<option ${st.xm === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>
      ${hang.map((h) => `<div class="the"><div class="hang"><h3 class="gian" style="margin:0">${esc(h.ten)}</h3><a class="nut nho" href="#/nkmay/${h.ma}">📒 Nhật ký</a><a class="nut nho" href="#/hosomay/${h.ma}">📜 Hồ sơ</a></div>
        <table class="bang">${h.dong.map(([k, v]) => `<tr><td class="mo">${esc(k)}</td><td>${esc(String(v))}</td></tr>`).join('')}</table></div>`).join('')}
      <button class="nut chinh rong" id="xl">⬇ Xuất Excel</button>`;
    ganKy(m, st);
    m.querySelector('#lTb').onchange = (e) => { st.tb = e.target.value; G.taiLai(); }; m.querySelector('#lNg').onchange = (e) => { st.nguoi = e.target.value; G.taiLai(); }; m.querySelector('#lXm').onchange = (e) => { st.xm = e.target.value; G.taiLai(); };
    m.querySelector('#xl').onclick = () => chay(() => G.tbXuat(d, x, tu, den, 'TatCaMay', hang));
  } };
  /* phân loại giờ: Kubota theo công việc ghi lúc trả máy; máy sàng là vận hành nội bộ */
  const loaiGio = (r) => { const cv = String(r['Công việc'] || ''); if (/Bảo trì, chạy thử/.test(cv)) return 'thu'; if (cv && cv.split(',').map((y) => y.trim()).filter(Boolean).every((y) => y === 'Hỗ trợ bộ phận khác')) return 'ho'; return 'noi'; };
  function tongMay(ma, d, x, tu, den) { const hs = TB.hoSo(ma); const pp = TB.pp(ma); const s = (f) => lam(d.reduce((a, r) => a + (f(r) || 0), 0), 1);
    const g = s((r) => (isFinite(r._gio) ? r._gio : 0)); const nguoi = [...new Set(d.map((r) => ngan(r._nguoi)).filter(Boolean))].join(', '); const kv = [...new Set(d.flatMap((r) => r._khuVuc.split(',').map((y) => y.trim())).filter(Boolean))].join(', ');
    const trongK = (v) => { v = String(v || '').slice(0, 10); return v >= tu && v <= den; };
    const hong = x.hong.filter((h) => TB.ma(h['Máy']) === ma && trongK(h['Ngày báo'])); const sua = x.sua.filter((h) => TB.ma(h['Máy']) === ma && trongK(h['Ngày sửa']));
    const cp = sua.reduce((a, h) => a + (+String(h['Tổng chi phí'] || '').replace(/\./g, '') || 0), 0) + hong.filter((h) => !sua.some((y) => y['Mã hỏng gốc'] === h['Mã'])).reduce((a, h) => a + (+String(h['Chi phí'] || '').replace(/\./g, '') || 0), 0);
    const ngung = sua.reduce((a, h) => a + (+h['Số ngày ngừng'] || 0), 0) + hong.filter((h) => !sua.some((y) => y['Mã hỏng gốc'] === h['Mã'])).reduce((a, h) => a + (+h['Số ngày nằm'] || 0), 0);
    const bt = x.ph.filter((b) => TB.ma(b['Máy']) === ma); const cho = bt.filter((b) => /Chờ phát hành|Đã phát hành/.test(b['Trạng thái'])); const xongBT = bt.filter((b) => b['Trạng thái'] === 'Đã xong').pop();
    const lit = nhienLieu(x, ma, tu, den);
    return { ma, ten: hs['Model'] || TB.ten(ma), pp, gio: g, dong: [['Phương pháp', PP[pp]], ['Tổng lượt vận hành', d.length],
      [pp === 'A' ? 'Giờ máy thực tế (đồng hồ)' : 'Thời gian vận hành ước tính (giờ)', vi(g)], ['Giờ đã xác minh', vi(s((r) => (r._daXM && isFinite(r._gio) ? r._gio : 0)))],
      ['· vận hành nội bộ', vi(s((r) => (loaiGio(r) === 'noi' && isFinite(r._gio) ? r._gio : 0)))], ['· hỗ trợ bộ phận khác', vi(s((r) => (loaiGio(r) === 'ho' && isFinite(r._gio) ? r._gio : 0)))],
      ['· chạy thử, bảo trì', vi(s((r) => (loaiGio(r) === 'thu' && isFinite(r._gio) ? r._gio : 0)))], ['· chưa xác minh', vi(s((r) => (!r._daXM && isFinite(r._gio) ? r._gio : 0)))],
      ['Giờ máy cho mượn (không tính khối lượng Landscape)', (() => { const ps = ((G._cm || {}).phieu || []).filter((p) => p['Mã thiết bị'] === ma && p['Bàn giao lúc'] && String(p['Bàn giao lúc']).slice(0, 10) <= den && String(p['Trả lúc'] || '9999').slice(0, 10) >= tu);
        const gs = ps.map((p) => G.cmGio(p).gio); return ps.length ? vi(gs.filter(isFinite).reduce((a, b) => a + b, 0)) + (gs.some((y) => !isFinite(y)) ? ' (có phiếu chưa xác định)' : '') + ' · ' + ps.length + ' phiếu' : '0'; })()],
      ['Người sử dụng', nguoi || '—'], ['Khu vực hoạt động', kv || '—'], ['Nhiên liệu (lít)', /Không có động cơ/.test(hs['Nhiên liệu'] || '') ? 'Không có động cơ riêng' : vi(lit)],
      ['Chi phí sửa chữa (đ)', cp ? cp.toLocaleString('vi-VN') : '—'], ['Số lần hư hỏng', hong.length], ['Ngày ngừng hoạt động', ngung || 0],
      ['Lịch bảo trì', cho.length ? cho.map((b) => b['Mốc'] + ' (' + b['Trạng thái'].toLowerCase() + ')').join('; ') : xongBT ? 'Lần gần nhất ' + G.ngayVN(xongBT['Ngày xong']) : 'Chưa đến mốc'],
      ['Nhật ký thiếu minh chứng', d.filter((r) => r._thieu.length).length], ['Nhật ký có bất thường', d.filter((r) => r._bt.some((b) => !/^Thiếu /.test(b))).length], ['Nhật ký chưa xác minh', d.filter((r) => !r._daXM && !r._mo).length]] }; }

  /* ================= 8. Xuất Excel (dùng chung) ================= */
  G.tbXuat = async (d, x, tu, den, ten, hang) => { const so = (v) => (isFinite(v) ? lam(v, 2) : '');
    const link = (r) => G.linkApp('nkmay/' + r._ma + '/' + encodeURIComponent(r._id));
    const ct = [['Mã nhật ký', 'Thiết bị', 'Model', 'Phương pháp', 'Người sử dụng', 'Ngày', 'Bắt đầu / nhận', 'Kết thúc / trả', 'Tạm dừng (phút)', 'Thời gian giữ máy (phút)', 'Giờ máy thực tế (đồng hồ)', 'Giờ vận hành ước tính',
      'Số đồng hồ đầu', 'Số đồng hồ cuối', 'Khu vực', 'Máy kéo / lượt Kubota', 'Dầu (lít) trong lượt', 'Bất thường', 'Trạng thái xác minh', 'Giải trình', 'Điều chỉnh', 'Kết quả kiểm tra', 'Đồng bộ', 'Xem ảnh, chi tiết (đăng nhập GreenLog)']]
      .concat(d.map((r) => { const a = r._pp === 'A'; return [r._id, TB.ten(r._ma), TB.hoSo(r._ma)['Model'] || '', PP[r._pp] || '', r._nguoi, r._ngay, a ? r['Giờ nhận'] || '' : r['Giờ bắt đầu'] || '', a ? r['Giờ trả'] || '' : r['Giờ kết thúc'] || '',
        r._dung ? Math.round(r._dung) : '', isFinite(r._giu) ? Math.round(r._giu) : '', a ? so(r._gio) : '', a ? '' : so(r._gio), a ? G.DH.fmt('KB', r._nhan) : '', a && !r._mo ? G.DH.fmt('KB', r._tra) : '', r._khuVuc,
        r._keo ? `${r._keo['Người']} ${r._keo['Giờ nhận']}–${r._keo['Giờ trả'] || ''}` : '', a ? r['Dầu (lít)'] || '' : '', r._bt.join('; '), r._xm, [r['Nguyên nhân'], r['Giải trình']].filter(Boolean).join(': '), r['Lý do điều chỉnh'] || '', r['Kết quả kiểm tra'] || '', r._dongBo, link(r)]; }));
    const th = [['Thiết bị', 'Chỉ số', 'Giá trị']].concat((hang || TB.ds().filter((ma) => d.some((r) => r._ma === ma)).map((ma) => tongMay(ma, d.filter((r) => r._ma === ma), x, tu, den))).flatMap((h) => h.dong.map(([k, v]) => [h.ten, k, v])));
    const bt = [['Mã nhật ký', 'Thiết bị', 'Ngày', 'Người', 'Bất thường', 'Trạng thái xác minh', 'Xem']].concat(d.filter((r) => r._bt.length).map((r) => [r._id, TB.ten(r._ma), r._ngay, r._nguoi, r._bt.join('; '), r._xm, link(r)]));
    const btr = [['Thiết bị', 'Mốc', 'Trạng thái', 'Giờ máy', 'Ngày tạo', 'Ngày xong', 'Giao cho']].concat(x.ph.filter((b) => b['Mốc'] !== 'Mốc khởi điểm' && b['Trạng thái'] !== 'Đã hủy').map((b) => [b['Máy'], b['Mốc'], b['Trạng thái'], b['Giờ máy'], b['Ngày tạo'], b['Ngày xong'] || '', b['Giao cho'] || '']));
    await G.xlsx(`GreenLog_NhatKyMay_${String(ten).replace(/[^\w.-]+/g, '')}_${tu}_${den}`, [{ ten: 'PhienVanHanh', hang: ct }, { ten: 'TongHop', hang: th }, { ten: 'BatThuong', hang: bt }, { ten: 'BaoTri', hang: btr }]); };

  /* ================= 9. Lối vào từ các module (cùng một nguồn dữ liệu) ================= */
  // Báo cáo → 🚜 Máy móc, thiết bị
  const bc0 = G.man.baocao && G.man.baocao.fn;
  if (bc0) G.man.baocao.fn = async (loai, ...r) => { await bc0(loai, ...r); if (loai || !G.laAnhVu()) return; const m = document.getElementById('noiDung');
    if (m && !m.querySelector('.vao-bcmay')) m.insertAdjacentHTML('beforeend', '<a class="the-viec vao-bcmay" href="#/bcmay"><span class="gian"><b>🚜 Máy móc, thiết bị · nhật ký vận hành</b><div class="mo">Từng máy: lượt, giờ thực tế và ước tính, nhiên liệu, hỏng, bảo trì, bất thường · xuất Excel</div></span>›</a>'); };
  // Kho & tài sản → Máy móc: nút Nhật ký, ghi rõ giờ thực tế / ước tính
  const k0 = G.man.kho && G.man.kho.fn;
  if (k0) G.man.kho.fn = async (tab, ...a) => { const r = await k0(tab, ...a);
    document.querySelectorAll('#noiDung .may-the2').forEach((the) => { const b = the.querySelector('.nut-hsm'); const ma = b && b.dataset.hsm; if (!ma || the.querySelector('.nut-nk')) return;
      b.insertAdjacentHTML('afterend', `<a class="nut nho nut-nk" href="#/nkmay/${ma}">📒 Nhật ký vận hành</a>`);
      const sl = the.querySelector('.so-lon'); if (sl) sl.insertAdjacentHTML('afterend', `<div class="mo">${TB.pp(ma) === 'A' ? 'Giờ máy thực tế theo đồng hồ' : 'Giờ vận hành ước tính (bắt đầu – kết thúc), không có đồng hồ'}</div>`); });
    return r; };
  // Báo cáo theo từng việc → Máy sàng cát: bấm một phiên chạy máy → mở nhật ký máy đó
  const vaBC = () => { const b = (G.BC_VIEC || []).find((y) => y.k === 'nb/may'); if (!b || b._nc11) return; b._nc11 = true;
    b.mo = (r) => { if (r['Bảo trì'] === 'Vận hành' && r['Giờ bắt đầu']) { const ma = TB.ma(r['Máy']); location.hash = '#/nkmay/' + ma + '/' + encodeURIComponent(r['Mã'] || [String(r['Ngày']).slice(0, 10), ma, String(r['Giờ bắt đầu']).replace(':', '')].join('-')); }
      else G.hop(String(r['Máy'] || '') + ' · ' + G.ngayVN(r['Ngày']), `<table class="bang">${Object.keys(r).filter((k) => r[k] !== '' && r[k] != null && !/^_/.test(k)).map((k) => `<tr><td class="mo">${esc(k)}</td><td>${esc(String(r[k]))}</td></tr>`).join('')}</table>`); }; };
  vaBC(); setTimeout(vaBC, 0);
  // Hồ sơ máy: hồ sơ kỹ thuật + tóm tắt vận hành + lối vào nhật ký
  const hs0 = G.man.hosomay && G.man.hosomay.fn;
  if (hs0) G.man.hosomay.fn = async (maMay, ...a) => { const r = await hs0(maMay, ...a);
    try { const ma = TB.ma(maMay || 'SM'); const m = document.getElementById('noiDung'); if (!m || m.querySelector('.tb-hoso')) return r;
      const x = await G.tbDoc(); const ds = x.tatCa.filter((p) => p._ma === ma); const hs = TB.hoSo(ma); const pp = TB.pp(ma); const hn30 = G.congNgay(hn(), -30); const d30 = ds.filter((p) => p._ngay >= hn30);
      const KS = ['Model', 'Số serial', 'Nhóm thiết bị', 'Có đồng hồ giờ', 'Nhiên liệu', 'Yêu cầu ảnh', 'Máy kéo', 'Thiết bị phụ thuộc', 'Đơn vị quản lý', 'Người được dùng', 'Một người dùng một lúc'];
      const moc = ((G.MAY_MOC || []).find((y) => y.ma === ma) || { moc: [] }).moc.map((c) => c.ten).join(' · ');
      const html = `<div class="the tb-hoso"><div class="hang"><h3 class="gian" style="margin:0">📋 Hồ sơ kỹ thuật · mã ${esc(ma)}</h3>${G.laAnhVu() ? '<button class="nut nho" id="suaHS">✏️ Sửa</button>' : ''}</div>
        <table class="bang">${KS.map((k) => `<tr><td class="mo">${esc(k)}</td><td>${esc(k === 'Máy kéo' || k === 'Thiết bị phụ thuộc' ? (hs[k] ? TB.ten(hs[k]) : '') : hs[k] || (k === 'Số serial' ? 'chưa có' : ''))}</td></tr>`).join('')}
          <tr><td class="mo">Phương pháp ghi giờ</td><td>${esc(PP[pp])}${pp === 'A' ? ' · ' + esc(G.DH.dp(ma) ? G.DH.dp(ma) + ' số lẻ' : 'số nguyên') : ''}</td></tr><tr><td class="mo">Chu kỳ bảo trì</td><td>${esc(moc || 'chưa có')}</td></tr></table></div>
        <div class="the tb-hoso"><div class="hang"><h3 class="gian" style="margin:0">📒 Vận hành 30 ngày</h3><a class="nut nho chinh" href="#/nkmay/${ma}">Mở nhật ký</a></div>
        <div class="mo">${d30.length} lượt · ${vi(d30.reduce((a2, p) => a2 + (isFinite(p._gio) ? p._gio : 0), 0))} giờ ${pp === 'A' ? 'thực tế (đồng hồ)' : 'ước tính'} · ${d30.filter((p) => p._bt.some((b) => !/^Thiếu /.test(b))).length} lượt có bất thường · ${d30.filter((p) => !p._daXM && !p._mo).length} lượt chưa xác minh</div></div>`;
      const dau = m.querySelector('.the'); if (dau) dau.insertAdjacentHTML('afterend', html); else m.insertAdjacentHTML('afterbegin', html);
      const b = m.querySelector('#suaHS'); if (b) b.onclick = () => suaHoSo(ma);
    } catch (e) { console.warn(e); }
    return r; };
  function suaHoSo(ma) { const hs = TB.hoSo(ma);
    G.hop('✏️ Hồ sơ kỹ thuật · ' + TB.ten(ma), '<p class="mo" style="margin-top:0">Lưu thành bản mới, bản cũ vẫn giữ trong lịch sử.</p><div id="f"></div><button class="nut chinh rong" id="l">Lưu</button>', (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'Model', nhan: 'Model', loai: 'chu', gt: hs['Model'] || '' }, { k: 'Số serial', nhan: 'Số serial', loai: 'chu', gt: hs['Số serial'] || '' }, { k: 'Nhóm thiết bị', nhan: 'Nhóm thiết bị', loai: 'chu', gt: hs['Nhóm thiết bị'] || '' },
        { k: 'Phương pháp', nhan: 'Phương pháp ghi giờ vận hành', loai: 'chips', ds: Object.keys(PP).map((k) => k + ' · ' + PP[k]), bb: true, gt: TB.pp(ma) + ' · ' + PP[TB.pp(ma)] },
        { k: 'Nhiên liệu', nhan: 'Nhiên liệu / nguồn năng lượng', loai: 'chu', gt: hs['Nhiên liệu'] || '' }, { k: 'Yêu cầu ảnh', nhan: 'Yêu cầu ảnh minh chứng', loai: 'chu', gt: hs['Yêu cầu ảnh'] || '' },
        { k: 'Đơn vị quản lý', nhan: 'Đơn vị quản lý', loai: 'chu', gt: hs['Đơn vị quản lý'] || '' }, { k: 'Người được dùng', nhan: 'Người được phép sử dụng', loai: 'chu', gt: hs['Người được dùng'] || '' }]);
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); v['Phương pháp'] = String(v['Phương pháp']).slice(0, 1);
        if (v['Phương pháp'] !== TB.pp(ma) && !confirm('Đổi phương pháp ghi giờ chỉ có hiệu lực với cách hiển thị, cách ghi của nhân viên vẫn giữ như hiện tại cho tới khi cập nhật màn hình ghi. Tiếp tục?')) return;
        await API.goi('ghi', { bang: 'ThietBiDongHo', dong: Object.assign({}, hs, v, { 'Mã': G.ma('HS'), 'Ngày': '', 'Loại': 'Hồ sơ thiết bị', 'Mã thiết bị': ma, 'Người ghi': '', 'Giờ ghi': '' }) }); await G.DH.nap(true); dong(); bao('Đã lưu hồ sơ kỹ thuật'); G.taiLai(); }, e.target); }); }

  /* ================= 10. Chuông: phiên quên kết thúc, giải trình ================= */
  const ch0 = G.dsChuong;
  G.dsChuong = async () => { const out = await ch0(); try {
    if (!(G.q && G.q('noibo') >= 1) && !G.laAnhVu()) return out;
    const sc = await G.doc('MaySangCat', { 'Ngày': { tu: G.congNgay(hn(), -7) } }).catch(() => []); const ds = G.sangPhien(sc, null);
    ds.filter((r) => r._mo && r._ngay < hn() && (G.laAnhVu() || r._nguoi === S.u.ten)).forEach((r) => out.push({ ten: `⏹ ${TB.ten(r._ma)} chưa bấm kết thúc`, phu: `Phiên ${G.ngayVN(r._ngay).slice(0, 5)} ${r['Giờ bắt đầu']} · ${ngan(r._nguoi)}`, link: 'nkmay/' + r._ma + '/' + encodeURIComponent(r._id) }));
    ds.filter((r) => r['Xác minh'] === 'Chờ giải trình' && !G.laAnhVu()).forEach((r) => out.push({ ten: `❓ ${TB.ten(r._ma)}: Trưởng bộ phận cần giải trình`, phu: `${G.ngayVN(r._ngay).slice(0, 5)} ${r['Giờ bắt đầu']} · ${r['Yêu cầu giải trình'] || ''}`.slice(0, 120), link: 'nkmay/' + r._ma + '/' + encodeURIComponent(r._id) }));
    if (G.laAnhVu()) ds.filter((r) => r._xm === 'Đã giải trình').forEach((r) => out.push({ ten: `✍️ ${TB.ten(r._ma)}: đã giải trình, chờ xác minh`, phu: `${G.ngayVN(r._ngay).slice(0, 5)} ${r['Giờ bắt đầu']} · ${ngan(r._nguoi)}`, link: 'nkmay/' + r._ma + '/' + encodeURIComponent(r._id) }));
  } catch (e) { /* bỏ qua */ } return out; };
})();
