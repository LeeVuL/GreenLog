/* GreenLog 0.8.0 · Nâng cấp 11 — Nhật ký vận hành và kiểm soát tính chính xác của đồng hồ máy Kubota
   Nguyên nhân gốc (07/12): đồng hồ Kubota L5018VN hiện 4 chữ số giờ + 1 chữ số 0,1 giờ (vd 2685.8), nhân viên ghi liền 26858,
   app cũ coi là giờ nguyên nên 1 lượt 68 phút thành 3 giờ máy, chênh lệch ngoài lượt 90 "giờ" (thật là 9,0 giờ).
   Cách sửa: KHÔNG sửa số cũ. Bảng ThietBiDongHo ghi cấu hình đồng hồ từng thiết bị (số chữ số thập phân, thay đồng hồ);
   app đọc số gốc theo cấu hình đó → giờ máy chuẩn hóa. Dùng chung cho mọi thiết bị có đồng hồ giờ (mã thiết bị), làm Kubota trước. */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API) return;
  const S = G.S; const { esc } = G; const bao = (t, l) => G.bao(t, l); const chay = (f, b) => G.chay(f, b);
  Object.assign(API.BANG, { ThietBiDongHo: ['homnay', 3] });
  const hn = () => API.ngay(); const gioNay = () => API.bayGio().slice(11, 16);
  const lam = (x, d) => { const k = Math.pow(10, d == null ? 1 : d); return Math.round(x * k) / k; };

  /* ================= 1. Cấu hình đồng hồ từng thiết bị ================= */
  // mặc định khi chưa đọc được bảng ThietBiDongHo (giống dòng DH-KB-01 trên máy chủ)
  const MAC_DINH = { KB: [{ 'Mã': 'DH-KB-01', 'Mã thiết bị': 'KB', 'Thiết bị': 'Kubota L5018VN', 'Loại': 'Cấu hình đồng hồ', 'Từ lúc': '', 'Số chữ số thập phân': '1', 'Trạng thái': 'Đã xác minh' }] };
  const TEN_TB = { KB: 'Kubota L5018VN' };
  let CFG = (() => { try { return JSON.parse(localStorage.getItem('gl_dh_cfg')) || null; } catch (e) { return null; } })();
  const dsCua = (ma) => ((CFG && CFG[ma]) || MAC_DINH[ma] || []).slice().sort((a, b) => (String(a['Từ lúc'] || '') + (a['Giờ ghi'] || '')).localeCompare(String(b['Từ lúc'] || '') + (b['Giờ ghi'] || '')));
  let napLuc = 0; let napDang = null;
  const DH = G.DH = {
    nap: (ep) => { if (!ep && napDang) return napDang; if (!ep && Date.now() - napLuc < 60000 && CFG) return Promise.resolve(CFG);
      return (napDang = G.doc('ThietBiDongHo').then((rows) => { const o = {}; rows.forEach((r) => { const m = r['Mã thiết bị'] || 'KB'; (o[m] = o[m] || []).push(r); });
        CFG = Object.assign({}, MAC_DINH, o); napLuc = Date.now(); try { localStorage.setItem('gl_dh_cfg', JSON.stringify(CFG)); } catch (e) { /* bỏ qua */ } return CFG; })
        .catch(() => CFG || MAC_DINH).finally(() => { napDang = null; })); },
    /* cấu hình có hiệu lực lúc `luc` (YYYY-MM-DD HH:MM; '' = đầu) */
    cauHinh(ma, luc) { const ds = dsCua(ma).filter((x) => ['Cấu hình đồng hồ', 'Thay đồng hồ'].includes(x['Loại'] || 'Cấu hình đồng hồ')); let c = ds[0] || { 'Số chữ số thập phân': '0', 'Trạng thái': 'Chưa xác minh' };
      ds.forEach((x) => { if (!x['Từ lúc'] || !luc || String(x['Từ lúc']) <= luc) c = x; }); return c; },
    dp(ma, luc) { const n = parseInt(DH.cauHinh(ma, luc)['Số chữ số thập phân'], 10); return isFinite(n) && n > 0 ? Math.min(n, 3) : 0; },
    xacMinh(ma) { return /Đã xác minh/.test(DH.cauHinh(ma)['Trạng thái'] || ''); },
    /* số ghi trên đồng hồ (gốc) → giờ máy. Có dấu chấm/phẩy = đã là giờ; chỉ có chữ số = đọc như màn hình (chữ số cuối là phần lẻ theo cấu hình) */
    gio(ma, raw, luc) { const s = String(raw == null ? '' : raw).trim().replace(',', '.'); if (!s) return NaN;
      if (/^\d+\.\d*$/.test(s)) return +s; if (/^\d+$/.test(s)) return +s / Math.pow(10, DH.dp(ma, luc)); return NaN; },
    fmt(ma, h, luc) { return isFinite(h) ? Number(h).toFixed(Math.max(1, DH.dp(ma, luc))) : ''; },
    /* khoảng giờ (0,3 giờ) viết kiểu Việt; số đồng hồ (2686.1) viết như màn hình đồng hồ, dấu chấm, không tách nghìn */
    hien(ma, h, luc) { const d = Math.max(1, DH.dp(ma, luc)); return isFinite(h) ? Number(lam(h, d)).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—'; },
    so(ma, h, luc) { return isFinite(h) ? DH.fmt(ma, h, luc) : '—'; },
    res(ma, luc) { return Math.pow(10, -DH.dp(ma, luc)); },
    /* các lần thay đồng hồ: cộng dồn để giờ tích lũy không bị đặt lại */
    thay(ma) { return dsCua(ma).filter((x) => x['Loại'] === 'Thay đồng hồ' && x['Từ lúc']).map((x) => {
      const truoc = String(x['Từ lúc']); const cu = DH.gio(ma, x['Số cuối đồng hồ cũ'], truoc.slice(0, 10) + ' 00:00'); const moi = DH.gio(ma, x['Số đầu đồng hồ mới'], truoc);
      return { luc: truoc, bu: (isFinite(cu) ? cu : 0) - (isFinite(moi) ? moi : 0), r: x }; }); },
    tichLuy(ma, h, luc) { return isFinite(h) ? h + DH.thay(ma).filter((t) => !luc || t.luc <= luc).reduce((a, t) => a + t.bu, 0) : NaN; },
    /* số cũ lưu ở bảng khác (BaoTriPH, MaySangCat: Giờ máy, Đồng hồ giờ) */
    soCu(ma, v) { return DH.gio(ma, v); },
  };
  DH.dong = (ma) => dsCua(ma); // mọi dòng cấu hình, hồ sơ của một thiết bị (dùng ở v09-thietbi)
  G.soGioGhi = (ma, h) => (ma === 'KB' || ma === 'Kubota' ? DH.fmt('KB', +h) : h);
  DH.nap().catch(() => {});

  /* số cũ của Kubota ở bảng bảo trì, sàng cát (đổ dầu): đọc ra giờ chuẩn hóa ngay lúc đọc, số gốc giữ ở cột "… (số ghi gốc)" */
  const laKB = (r) => /kubota/i.test(String(r['Máy'] || ''));
  const chuanCot = (r, ks) => { if (!r || !laKB(r)) return r; ks.forEach((k) => { const v = r[k]; if (v === '' || v == null) return; const s = String(v).trim();
    if (/^\d+$/.test(s) && DH.dp('KB') > 0) { r[k + ' (số ghi gốc)'] = s; r[k] = DH.fmt('KB', DH.gio('KB', s)); } }); return r; };
  window.GL_SB_SAU = Object.assign(window.GL_SB_SAU || {}, {
    BaoTriPH: (r) => chuanCot(r, ['Giờ máy']), MaySangCat: (r) => chuanCot(r, ['Giờ máy', 'Đồng hồ giờ']),
    SuaChuaMay: (r) => chuanCot(r, ['Giờ máy']), BaoTriMay: (r) => chuanCot(r, ['Giờ máy', 'Đồng hồ giờ']) });

  /* ================= 2. Tính toán từng lượt ================= */
  const phutCua = (ngay, gio) => { const n = String(ngay || '').slice(0, 10); const g = String(gio || '').match(/(\d{1,2}):(\d{2})/); if (!/^\d{4}-\d\d-\d\d$/.test(n) || !g) return NaN;
    return Date.parse(n + 'T' + g[1].padStart(2, '0') + ':' + g[2] + ':00') / 60000; };
  const lucNhan = (r) => String(r['Ngày'] || '').slice(0, 10) + ' ' + String(r['Giờ nhận'] || '').slice(0, 5);
  const lucTra = (r) => String(r['Ngày trả'] || r['Ngày'] || '').slice(0, 10) + ' ' + String(r['Giờ trả'] || '').slice(0, 5);
  const dsAnh = (v) => (API.dsAnh ? API.dsAnh(v) : String(v || '').split('|').map((x) => x.trim()).filter(Boolean));
  const choDB = (v) => dsAnh(v).some((a) => /^data:/.test(a)) || (Array.isArray(v) && v.some((a) => /^data:/.test(String(a))));
  const TT_QL = ['Chờ giải trình', 'Đã giải trình', 'Đã xác minh', 'Đã điều chỉnh'];
  const XM_MAU = { 'Chờ xác minh': '', 'Đủ minh chứng': 'xanh', 'Có bất thường': 'do', 'Chờ giải trình': 'cam', 'Đã giải trình': 'cam', 'Đã xác minh': 'xanh', 'Đã điều chỉnh': 'xanh', 'Đang dùng': 'cam' };
  G.KB_TT = Object.keys(XM_MAU);
  /* rows: KubotaLuot; sang: MaySangCat (giờ H.Barber kéo bằng Kubota) → mỗi dòng thêm các trường _ (không lưu lên máy chủ) */
  G.kbChuan = (rows, sang) => {
    const ma = 'KB'; const ds = rows.filter((r) => r && (r['Thiết bị'] || 'KB') === ma)
      .map((r) => Object.assign({}, r)).sort((a, b) => lucNhan(a).localeCompare(lucNhan(b)) || String(a['Giờ ghi'] || '').localeCompare(String(b['Giờ ghi'] || '')));
    const hb = (sang || []).filter((x) => x['Máy'] === 'H.Barber' && x['Bảo trì'] === 'Vận hành' && x['Giờ bắt đầu']);
    const bayGioP = phutCua(hn(), gioNay());
    const idAnh = {}; // mã ảnh Drive → các chỗ dùng (phát hiện ảnh trùng)
    ds.forEach((r, i) => {
      const ln = lucNhan(r); const lt = lucTra(r);
      r._luc = ln; r._nhanRaw = r['Đồng hồ nhận'] ?? ''; r._traRaw = r['Đồng hồ trả'] ?? '';
      r._nhan = r['Giờ máy nhận'] !== '' && r['Giờ máy nhận'] != null ? +r['Giờ máy nhận'] : DH.gio(ma, r._nhanRaw, ln);
      r._tra = r['Giờ máy trả'] !== '' && r['Giờ máy trả'] != null ? +r['Giờ máy trả'] : DH.gio(ma, r._traRaw, lt);
      r._mo = r['Trạng thái'] === 'Đang dùng';
      r._gio = !r._mo && isFinite(r._nhan) && isFinite(r._tra) ? lam(DH.tichLuy(ma, r._tra, lt) - DH.tichLuy(ma, r._nhan, ln), 2) : NaN;
      const p0 = phutCua(r['Ngày'], r['Giờ nhận']); let p1 = r._mo ? bayGioP : phutCua(r['Ngày trả'] || r['Ngày'], r['Giờ trả']);
      if (isFinite(p0) && isFinite(p1) && p1 < p0 && !r['Ngày trả']) p1 += 1440; // trả sau nửa đêm
      r._p0 = p0; r._p1 = p1; r._giu = isFinite(p0) && isFinite(p1) ? Math.max(0, p1 - p0) : NaN; // phút giữ máy
      // lượt trước theo thời gian thực
      const tr = ds.slice(0, i).filter((x) => isFinite(x._tra) || isFinite(x._nhan)).pop();
      r._truoc = tr || null; r._lech = NaN; r._keo = 0; r._chuaGT = 0;
      if (tr && isFinite(r._nhan)) {
        const base = isFinite(tr._tra) ? DH.tichLuy(ma, tr._tra, lucTra(tr)) : DH.tichLuy(ma, tr._nhan, tr._luc);
        r._lech = lam(DH.tichLuy(ma, r._nhan, ln) - base, 2);
        const tu = isFinite(tr._p1) ? tr._p1 : tr._p0;
        r._keo = lam(hb.filter((x) => { const q = phutCua(x['Ngày'], x['Giờ bắt đầu']); return isFinite(q) && q >= tu && (!isFinite(p0) || q <= p0); })
          .reduce((a, x) => a + (+x['Số giờ'] || 0), 0), 1);
        const res = DH.res(ma, ln);
        const mu = G.tbMuonTrong ? G.tbMuonTrong(ma, tu, p0) : { gio: 0, ma: [] }; r._muon = mu.gio; r._muonMa = mu.ma; // giờ máy lúc cho mượn (phiếu đã thu hồi) không phải chênh lệch chưa giải trình
        const con = lam(Math.max(0, r._lech - r._keo - r._muon), 2);
        r._chuaGT = con > res + 1e-9 && !['Đã giải trình', 'Đã xác minh', 'Đã điều chỉnh'].includes(r['Xác minh']) ? con : 0;
        r._conLech = con > res + 1e-9 ? con : 0;
      }
      // bất thường (không kết luận ai vi phạm)
      const bt = []; const res = DH.res(ma, ln);
      if (!isFinite(r._nhan) || (!r._mo && r._traRaw !== '' && !isFinite(r._tra))) bt.push('Số đồng hồ sai định dạng');
      if (isFinite(r._gio) && r._gio < -1e-9) bt.push('Đồng hồ trả nhỏ hơn đồng hồ nhận');
      if (isFinite(r._lech) && r._lech < -res - 1e-9) bt.push(`Đồng hồ nhận thấp hơn lần trả trước ${DH.hien(ma, -r._lech)} giờ`);
      if (isFinite(r._gio) && isFinite(r._giu) && r._gio > r._giu / 60 + 2 * res + 1e-9) bt.push(`Giờ máy ${DH.hien(ma, r._gio)} lớn hơn thời gian giữ máy ${Math.round(r._giu)} phút`);
      if (r._conLech) bt.push(`Chênh lệch ngoài lượt ${DH.hien(ma, r._conLech)} giờ${r._keo ? ` (đã trừ ${G.so(r._keo, 1)} giờ kéo H.Barber)` : ''}${r._muon ? ` (đã trừ ${DH.hien(ma, r._muon)} giờ cho mượn)` : ''}`);
      r._thieu = []; if (!dsAnh(r['Ảnh nhận']).length) r._thieu.push('ảnh nhận'); if (!r._mo && !dsAnh(r['Ảnh trả']).length) r._thieu.push('ảnh trả');
      if (r._thieu.length) bt.push('Thiếu ' + r._thieu.join(', '));
      r._dongBo = choDB(r['Ảnh nhận']) || choDB(r['Ảnh trả']) || r._choGui ? 'Chờ đồng bộ' : 'Đã đồng bộ';
      ['Ảnh nhận', 'Ảnh trả'].forEach((k) => dsAnh(r[k]).filter((a) => !/^data:/.test(a)).forEach((a) => { (idAnh[a] = idAnh[a] || []).push([r, k]); }));
      r._bt = bt;
    });
    // ảnh trùng: cùng 1 ảnh dùng cho 2 chỗ (trừ bàn giao: ảnh nhận của người sau = ảnh trả của người trước)
    Object.values(idAnh).forEach((ch) => { if (ch.length < 2) return; const banGiao = ch.length === 2 && ch.some(([r, k]) => k === 'Ảnh trả' && r['Bàn giao cho']) && ch.some(([, k]) => k === 'Ảnh nhận');
      if (banGiao) return; ch.forEach(([r, k]) => { const m = `${k} trùng ảnh ở lượt khác`; if (!r._bt.includes(m)) r._bt.push(m); }); });
    // chồng chéo thời gian giữ máy
    ds.forEach((a, i) => ds.slice(i + 1).forEach((b) => { if (!isFinite(a._p0) || !isFinite(b._p0)) return;
      if (a._p0 < b._p1 && b._p0 < a._p1 && a._p1 - b._p0 > 0.5 && b._p1 - a._p0 > 0.5) { a._bt.push('Chồng thời gian với lượt của ' + (b['Người'] || '')); b._bt.push('Chồng thời gian với lượt của ' + (a['Người'] || '')); } }));
    ds.forEach((r) => {
      const btThat = r._bt.filter((x) => !/^Thiếu /.test(x));
      r._xm = r._mo ? 'Đang dùng' : TT_QL.includes(r['Xác minh']) ? r['Xác minh'] : btThat.length ? 'Có bất thường' : r._thieu.length && !r['Ngoại lệ'] ? 'Chờ xác minh' : 'Đủ minh chứng';
      r._daXM = ['Đã xác minh', 'Đã điều chỉnh'].includes(r._xm);
      r._daSua = !!(r['Đồng hồ nhận gốc'] || r['Đồng hồ trả gốc'] || r['Xác minh'] === 'Đã điều chỉnh');
    });
    return ds;
  };
  /* đồng hồ hiện tại (giờ chuẩn hóa, tích lũy) — dùng chung cho thẻ Kubota, bảo trì, nhiên liệu */
  G.kbHienTai = (ds) => { const c = ds.filter((r) => isFinite(r._tra) || isFinite(r._nhan)).pop(); if (!c) return null;
    const h = isFinite(c._tra) ? c._tra : c._nhan; const luc = isFinite(c._tra) ? lucTra(c) : c._luc;
    return { h, raw: isFinite(c._tra) ? c._traRaw : c._nhanRaw, tich: DH.tichLuy('KB', h, luc), luc, r: c }; };
  G.kbCanhBao = (ds) => { const t = []; if (!DH.xacMinh('KB')) t.push('độ phân giải đồng hồ chưa xác minh');
    const c = (ds || []).filter((r) => r._chuaGT).length; if (c) t.push(c + ' lượt có chênh lệch giờ máy chưa giải trình'); return t.length ? '⚠ Giờ máy Kubota chưa xác minh đủ: ' + t.join(', ') : ''; };

  /* ================= 3. Ảnh đồng hồ: chụp trực tiếp (ưu tiên) / ảnh có sẵn (đánh dấu) ================= */
  const nenDH = (file) => new Promise((ok, loi) => { const fr = new FileReader(); fr.onload = () => { const img = new Image();
    img.onload = () => { const max = 1600; const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.85)); }; // đủ nét để đọc chữ số và dấu chấm
    img.onerror = () => loi(new Error('Không đọc được ảnh này')); img.src = fr.result; }; fr.onerror = () => loi(new Error('Không đọc được tệp')); fr.readAsDataURL(file); });
  G.oAnhDongHo = (goc) => {
    const st = { anh: '', nguon: '', dau: '' };
    goc.innerHTML = `<div class="o-anh3" style="grid-template-columns:2fr 1fr"><button type="button" data-a="chup" style="min-height:64px">📷<br>Chụp đồng hồ</button><button type="button" data-a="thu">🖼️<br>Ảnh có sẵn</button></div>
      <input type="file" accept="image/*" capture="environment" class="an" data-i="chup"><input type="file" accept="image/*" class="an" data-i="thu"><div class="dh-xem"></div>`;
    const xem = goc.querySelector('.dh-xem');
    const ve = () => { xem.innerHTML = st.anh ? `<div class="anh-nho" style="width:100%;max-width:320px"><img src="${st.anh}" alt="" style="width:100%;height:auto"><button type="button" data-x="1">✕</button></div>
      <p class="mo" style="margin:4px 0 0">${st.nguon === 'Chụp trực tiếp' ? '✓ Chụp trực tiếp' : '⚠ Ảnh có sẵn trong máy, sẽ ghi là ảnh bổ sung'} · xem lại ảnh có đọc rõ các chữ số không</p>` : '';
      const x = xem.querySelector('[data-x]'); if (x) x.onclick = () => { st.anh = ''; st.nguon = ''; st.dau = ''; ve(); }; };
    goc.querySelectorAll('input[type=file]').forEach((i) => { i.onchange = () => chay(async () => { const f = i.files[0]; i.value = ''; if (!f) return;
      st.anh = await nenDH(f); st.dau = f.size + '-' + (f.lastModified || 0);
      st.nguon = i.dataset.i === 'chup' && (!f.lastModified || Math.abs(Date.now() - f.lastModified) < 10 * 60000) ? 'Chụp trực tiếp' : 'Ảnh có sẵn (bổ sung)'; ve(); }); });
    goc.querySelector('[data-a=chup]').onclick = () => goc.querySelector('[data-i=chup]').click();
    goc.querySelector('[data-a=thu]').onclick = () => goc.querySelector('[data-i=thu]').click();
    return st;
  };

  /* ================= 4. Form nhận / trả máy dùng chung =================
     o: { tieuDe, loai: 'nhan'|'tra', truoc: kbHienTai, nhan: lượt đang mở (khi trả), them: [trường G.form] } → Promise<giá trị | null> */
  G.kbForm = (o) => new Promise((xong) => {
    const ma = 'KB'; const dp = Math.max(1, DH.dp(ma)); const tr = o.truoc; let daXong = false;
    const goiY = dp ? `Ghi đúng như màn hình, CÓ dấu chấm: vd ${tr ? DH.fmt(ma, tr.h) : '2686.1'}` : 'Ghi đúng số trên màn hình';
    const dong0 = G.hop(o.tieuDe, `<p class="mo" style="margin-top:0">${o.loai === 'nhan' ? 'Chụp màn hình đồng hồ giờ máy rồi ghi số đang hiện.' : 'Chụp đồng hồ lúc trả máy rồi ghi số đang hiện.'}</p>
      ${tr ? `<div class="the" style="margin:0 0 8px;padding:8px 10px"><small class="mo">${o.nhanTu ? 'Số lúc ' + esc(o.nhanTu) + ' nhận máy' : o.loai === 'nhan' ? 'Số lúc trả máy gần nhất' : 'Số lúc nhận lượt này'}</small><div><b style="font-size:20px">${esc(DH.fmt(ma, o.loai === 'nhan' ? tr.h : o.nhan._nhan))}</b> giờ
        <span class="mo">· ${esc(o.loai === 'nhan' ? G.ngayVN(tr.luc.slice(0, 10)).slice(0, 5) + ' ' + tr.luc.slice(11) + ' · ' + (tr.r['Bàn giao cho'] || tr.r['Người trả'] || tr.r['Người'] || '') : (o.nhan['Giờ nhận'] || ''))}</span></div></div>` : ''}
      <label class="o"><span>Số giờ trên đồng hồ <b style="color:var(--do)">*</b></span><input id="dhSo" inputmode="decimal" autocomplete="off" placeholder="${esc(tr ? DH.fmt(ma, tr.h) : '2686.1')}" style="font-size:22px;letter-spacing:2px"></label>
      <p class="mo" id="dhGoiY" style="margin:2px 0 8px">${esc(goiY)}</p>
      <div class="o"><span style="display:block;font-size:13px;font-weight:600;margin-bottom:6px">Ảnh đồng hồ giờ máy <b style="color:var(--do)">*</b></span><div id="dhAnh"></div></div>
      <label class="o" style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="khongAnh" style="width:auto"> Không chụp được ảnh (camera hỏng, mất mạng…)</label>
      <div id="lyKhong" style="display:none"><label class="o"><span>Vì sao không có ảnh?</span><input id="lyKA" placeholder="vd: camera hỏng, mượn máy khác chụp sau"></label></div>
      <div id="f2"></div><label class="o" id="oGC"><span id="nhanGC">Ghi chú (không bắt buộc)</span><textarea id="gc" rows="2"></textarea></label>
      <button class="nut chinh rong" id="luu" style="min-height:52px">Lưu</button>`, (h, dong) => {
      const anh = G.oAnhDongHo(h.querySelector('#dhAnh')); const so = h.querySelector('#dhSo'); const goi = h.querySelector('#dhGoiY');
      const lay2 = o.them && o.them.length ? G.form(h.querySelector('#f2'), o.them) : () => ({});
      h.querySelector('#khongAnh').onchange = (e) => { h.querySelector('#lyKhong').style.display = e.target.checked ? '' : 'none'; };
      let canGC = '';
      const kiem = () => { const raw = so.value.trim(); canGC = ''; if (!raw) { goi.textContent = goiY; goi.style.color = ''; return null; }
        let v = DH.gio(ma, raw); let doan = '';
        // ghi thiếu số lẻ (vd 2686 khi màn hình 2686.0): cách đọc chữ số không hợp lý mà đọc là giờ nguyên lại khớp → hiểu là giờ nguyên, báo rõ
        const moc = o.loai === 'nhan' ? (tr ? tr.h : NaN) : o.nhan._nhan;
        if (/^\d+$/.test(raw) && DH.dp(ma) > 0 && isFinite(moc) && Math.abs(v - moc) > 50 && Math.abs(+raw - moc) <= 50) { v = +raw; doan = ` (hiểu là ${DH.fmt(ma, v)}, lần sau ghi cả số sau dấu chấm)`; }
        if (!isFinite(v)) { goi.textContent = '⚠ Chỉ ghi chữ số và dấu chấm, vd ' + (tr ? DH.fmt(ma, tr.h) : '2686.1'); goi.style.color = 'var(--do)'; return null; }
        let t = `= ${DH.fmt(ma, v)} trên đồng hồ${doan}`; let mau = '';
        if (o.loai === 'nhan' && tr) { const d = lam(v - tr.h, 2); const gioQua = (Date.parse(hn() + 'T' + gioNay() + ':00') - Date.parse(tr.luc.replace(' ', 'T') + ':00')) / 36e5;
          if (d < -DH.res(ma) - 1e-9) { t += ` · ⚠ nhỏ hơn lần trả trước ${DH.fmt(ma, tr.h)}. Xem lại số, nhớ dấu chấm.`; mau = 'var(--do)'; canGC = 'Số nhỏ hơn lần trước: ghi rõ vì sao (thay đồng hồ, đọc nhầm…)'; }
          else if (isFinite(gioQua) && d > gioQua + 0.5) { t += ` · ⚠ tăng ${DH.hien(ma, d)} giờ trong ${G.so(gioQua, 1)} giờ đồng hồ: không thể. Xem lại số, nhớ dấu chấm.`; mau = 'var(--do)'; canGC = 'Số tăng nhiều hơn thời gian trôi qua: ghi rõ vì sao'; }
          else if (d > DH.res(ma) + 1e-9) { t += ` · chênh ${DH.hien(ma, d)} giờ so với lần trả trước (máy chạy ngoài lượt?)`; mau = 'var(--cam, #b45309)'; } else t += ' · khớp lần trả trước ✓'; }
        if (o.loai === 'tra') { const d = lam(v - o.nhan._nhan, 2); const giu = (Date.parse(hn() + 'T' + gioNay() + ':00') - Date.parse(o.nhan._luc.replace(' ', 'T') + ':00')) / 60000;
          if (d < -1e-9) { t += ` · ⚠ nhỏ hơn lúc nhận ${DH.fmt(ma, o.nhan._nhan)}`; mau = 'var(--do)'; canGC = 'chan'; }
          else { t += ` · lượt này ${DH.hien(ma, d)} giờ máy, giữ máy ${Math.round(giu)} phút`;
            if (isFinite(giu) && d > giu / 60 + 2 * DH.res(ma) + 1e-9) { t += ' · ⚠ giờ máy lớn hơn thời gian giữ máy. Xem lại số, nhớ dấu chấm.'; mau = 'var(--do)'; canGC = 'Giờ máy lớn hơn thời gian giữ máy: ghi rõ vì sao'; } } }
        goi.textContent = t; goi.style.color = mau; h.querySelector('#nhanGC').textContent = canGC && canGC !== 'chan' ? canGC + ' *' : 'Ghi chú (không bắt buộc)'; return v; };
      so.oninput = kiem;
      h.querySelector('#luu').onclick = (e) => chay(async () => {
        const v = kiem(); if (v == null) throw new Error('Ghi số giờ trên đồng hồ');
        if (canGC === 'chan') throw new Error('Số lúc trả nhỏ hơn lúc nhận (' + DH.fmt(ma, o.nhan._nhan) + '). Xem lại số; thay đồng hồ thì báo Trưởng bộ phận.');
        const gc = h.querySelector('#gc').value.trim(); if (canGC && !gc) throw new Error(canGC);
        const khong = h.querySelector('#khongAnh').checked; const ly = h.querySelector('#lyKA').value.trim();
        if (!anh.anh && !khong) throw new Error('Cần ảnh đồng hồ. Không chụp được thì đánh dấu "Không chụp được ảnh" và ghi lý do.');
        if (!anh.anh && !ly) throw new Error('Ghi lý do không có ảnh');
        const them = lay2(); daXong = true; dong();
        xong(Object.assign({ raw: so.value.trim(), h: v, anh: anh.anh ? [anh.anh] : [], nguon: anh.anh ? anh.nguon : '', dau: anh.dau, thieu: anh.anh ? '' : 'Thiếu ảnh ' + (o.loai === 'nhan' ? 'nhận' : 'trả') + ': ' + ly, gc }, them));
      }, e.target);
      setTimeout(() => so.focus(), 200);
    });
    const kt = setInterval(() => { if (!document.querySelector('#dhSo')) { clearInterval(kt); if (!daXong) xong(null); } }, 400); void dong0;
  });

  /* ================= 5. Xem ảnh phóng to (chạm để phóng, kéo để xem chữ số) ================= */
  const urlAnh = (a, w) => { const s = String(a || '').trim(); if (/^(data:|blob:)/.test(s)) return s; const u = API.anhCanvas ? API.anhCanvas(s) : API.anhUrl ? API.anhUrl(s) : s; return u.replace(/=w\d+$/, '=w' + w).replace(/sz=w\d+/, 'sz=w' + w); };
  G.phongAnhDH = (a) => { const src = urlAnh(a, 2000); let z = 1;
    const l = G.h(`<div class="lop-phu den" style="align-items:stretch;justify-content:stretch;flex-direction:column;padding:0">
      <div style="display:flex;gap:6px;padding:8px;justify-content:flex-end"><button class="nut nho" data-z="-">－</button><button class="nut nho" data-z="+">＋</button><button class="nut nho" data-z="0">⟲</button><button class="nut nho" data-z="x">✕ Đóng</button></div>
      <div class="zoom-o" style="flex:1;overflow:auto;-webkit-overflow-scrolling:touch;text-align:center"><img src="${esc(src)}" alt="Ảnh đồng hồ" style="max-width:100%;max-height:none;touch-action:pinch-zoom"></div>
      <p class="mo" style="color:#ddd;text-align:center;margin:4px">Chạm ảnh hoặc ＋ để phóng to · kéo để xem chỗ khác</p></div>`);
    const img = l.querySelector('img'); const box = l.querySelector('.zoom-o');
    const dat = (n, cx, cy) => { const r0 = box.getBoundingClientRect(); const fx = cx == null ? 0.5 : (cx - r0.left + box.scrollLeft) / img.clientWidth; const fy = cy == null ? 0.5 : (cy - r0.top + box.scrollTop) / img.clientHeight;
      z = Math.max(1, Math.min(6, n)); img.style.maxWidth = 'none'; img.style.width = (z * 100) + '%'; if (z === 1) { img.style.maxWidth = '100%'; img.style.width = ''; }
      requestAnimationFrame(() => { box.scrollLeft = fx * img.clientWidth - box.clientWidth / 2; box.scrollTop = fy * img.clientHeight - box.clientHeight / 2; }); };
    img.onclick = (e) => dat(z >= 3 ? 1 : z + 1.5, e.clientX, e.clientY);
    img.onerror = () => { box.innerHTML = '<p style="color:#fff;padding:20px">⚠ Không tải được ảnh này (ảnh đã bị xóa trên Drive, chưa chia sẻ, hoặc đang mất mạng).</p>'; };
    l.querySelectorAll('[data-z]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); const k = b.dataset.z; if (k === 'x') return l.remove(); dat(k === '+' ? z + 1 : k === '-' ? z - 1 : 1); }; });
    document.body.appendChild(l); };
  const oAnh = (v, nhan, nguon) => { const ds = dsAnh(v);
    if (!ds.length) return `<div class="kb-anh-o trong"><small>${esc(nhan)}</small><div class="mo">Không có ảnh</div></div>`;
    return ds.map((a, i) => `<div class="kb-anh-o"><small>${esc(nhan)}${ds.length > 1 ? ' ' + (i + 1) : ''}${nguon ? ' · ' + esc(nguon) : ''}</small>${/^data:/.test(a) ? '<div class="mo">⏳ Ảnh trên máy, chờ đồng bộ</div>' : ''}
      <img src="${esc(urlAnh(a, 480))}" data-full="${esc(a)}" alt="${esc(nhan)}" onerror="this.outerHTML='<div class=&quot;mo&quot; style=&quot;padding:18px 6px&quot;>⚠ Không tải được ảnh (có thể đã bị xóa hoặc chưa chia sẻ)</div>'"></div>`).join(''); };

  /* ================= 6. Chi tiết một lượt + xác minh, giải trình, điều chỉnh ================= */
  const NGUYEN_NHAN = ['Sử dụng máy nhưng chưa ghi nhật ký', 'Kéo máy sàng H.Barber', 'Nhập sai số đồng hồ', 'Đọc sai phần thập phân', 'Bảo trì hoặc chạy thử', 'Người khác sử dụng máy', 'Thay thế đồng hồ', 'Dữ liệu đồng bộ chậm', 'Nguyên nhân khác'];
  const tom = (r, ch) => { const c = ch.filter((y) => y['Mã lượt'] === r['Mã']); const o = {}; c.forEach((y) => { o[y['Loại hàng']] = (o[y['Loại hàng']] || 0) + 1; }); return { n: c.length, o }; };
  const gioP = (p) => (isFinite(p) ? Math.floor(p / 60) + ' giờ ' + Math.round(p % 60) + ' phút' : '—');
  const chipXM = (r) => `<span class="chip ${XM_MAU[r._xm] || ''}">${esc(r._xm)}</span>`;
  G.kbChiTiet = (r, ctx) => {
    const ma = 'KB'; const tbp = G.laAnhVu(); const t = tom(r, ctx.chuyen || []); const tr = r._truoc;
    const dong = (k, v) => (v === '' || v == null ? '' : `<tr><td class="mo">${esc(k)}</td><td>${v}</td></tr>`);
    const html = `<div class="hang" style="gap:6px;flex-wrap:wrap;margin-bottom:6px">${chipXM(r)}<span class="chip ${r._dongBo === 'Đã đồng bộ' ? '' : 'cam'}">${esc(r._dongBo)}</span>${r._daSua ? '<span class="chip">Đã chỉnh sửa</span>' : ''}</div>
      ${r._bt.length ? `<div class="the the-do" style="padding:8px 10px;margin:0 0 8px">${r._bt.map((x) => `<div>⚠ ${esc(x)}</div>`).join('')}<div class="mo" style="margin-top:4px">Chênh lệch chưa phải là vi phạm: cần xem ảnh và giải trình trước khi kết luận.</div></div>` : ''}
      <div class="kb-anh">${oAnh(r['Ảnh nhận'], 'Đồng hồ lúc nhận', r['Nguồn ảnh nhận'])}${r._mo ? '' : oAnh(r['Ảnh trả'], 'Đồng hồ lúc trả', r['Nguồn ảnh trả'])}${dsAnh(r['Ảnh bổ sung']).length ? oAnh(r['Ảnh bổ sung'], 'Ảnh bổ sung') : ''}${dsAnh(r['Bằng chứng điều chỉnh']).length ? oAnh(r['Bằng chứng điều chỉnh'], 'Bằng chứng điều chỉnh') : ''}</div>
      <p class="mo" style="margin:2px 0 8px">Chạm ảnh để phóng to, đọc rõ chữ số và dấu chấm.</p>
      <table class="bang kb-ct">
        ${dong('Mã nhật ký', esc(r['Mã'] || ''))}${dong('Thiết bị', esc((r['Thiết bị'] || 'KB') + ' · ' + (TEN_TB[r['Thiết bị'] || 'KB'] || '')))}
        ${dong('Người nhận máy', esc(r['Người'] || ''))}${dong('Nhận máy lúc', esc(G.ngayVN(r['Ngày']) + ' ' + (r['Giờ nhận'] || '')))}
        ${dong('Đồng hồ lúc nhận', `<b>${esc(DH.so(ma, r._nhan))}</b> <span class="mo">(số ghi: ${esc(r._nhanRaw || '—')})</span>`)}
        ${dong('Người trả máy', esc(r._mo ? '— đang dùng' : (r['Người trả'] || r['Người'] || '') + (r['Bàn giao cho'] ? ' · bàn giao cho ' + r['Bàn giao cho'] : '')))}
        ${dong('Trả máy lúc', r._mo ? '' : esc(G.ngayVN(r['Ngày trả'] || r['Ngày']) + ' ' + (r['Giờ trả'] || '')))}
        ${dong('Đồng hồ lúc trả', r._mo ? '' : `<b>${esc(DH.so(ma, r._tra))}</b> <span class="mo">(số ghi: ${esc(r._traRaw || '—')})</span>`)}
        ${dong('Thời gian giữ máy', esc(gioP(r._giu)) + (r._mo ? ' (đến giờ)' : ''))}
        ${dong('Giờ máy vận hành', r._mo ? '' : `<b>${esc(DH.hien(ma, r._gio))} giờ</b>${r._daXM ? ' · đã xác minh' : ' · chưa xác minh'}`)}
        ${dong('Đồng hồ lượt trước', tr ? `${esc(DH.so(ma, isFinite(tr._tra) ? tr._tra : tr._nhan))} <span class="mo">(${esc(G.ngayVN(String(tr['Ngày trả'] || tr['Ngày']).slice(0, 10)).slice(0, 5))} ${esc(tr['Giờ trả'] || tr['Giờ nhận'] || '')} · ${esc(tr['Bàn giao cho'] || tr['Người trả'] || tr['Người'] || '')})</span>` : '—')}
        ${dong('Chênh lệch ngoài lượt', isFinite(r._lech) ? `${esc(DH.hien(ma, r._lech))} giờ${r._keo ? ` · trong đó ${esc(G.so(r._keo, 1))} giờ kéo H.Barber` : ''}${r._muon ? ` · ${esc(DH.hien(ma, r._muon))} giờ cho mượn (${esc((r._muonMa || []).join(', '))})` : ''}${r._chuaGT ? ` · <b style="color:var(--do)">${esc(DH.hien(ma, r._chuaGT))} giờ chưa giải trình</b>` : ''}` : '—')}
        ${dong('Nội dung công việc', esc(r['Công việc'] || ''))}
        ${dong('Số chuyến', t.n ? esc(Object.keys(t.o).map((k) => k + ' ' + t.o[k]).join(', ') + ` (tổng ${t.n})`) : '0')}
        ${dong('Nhiên liệu', r['Dầu (lít)'] ? esc(r['Dầu (lít)'] + ' lít dầu') : '')}
        ${dong('Tình trạng thiết bị', esc(r['Tình trạng máy'] || ''))}
        ${dong('Ghi chú', esc([r['Ghi chú nhận'], r['Ghi chú trả'], r['Ghi chú']].filter(Boolean).join(' · ')))}
        ${dong('Thiếu minh chứng', esc(r['Thiếu minh chứng'] || ''))}${dong('Ngoại lệ đã xác nhận', esc(r['Ngoại lệ'] || ''))}
        ${dong('Yêu cầu giải trình', esc(r['Yêu cầu giải trình'] || ''))}${dong('Giải trình', esc([r['Nguyên nhân'], r['Giải trình'], r['Người giải trình'], r['Lúc giải trình']].filter(Boolean).join(' · ')))}
        ${dong('Điều chỉnh', r['Lý do điều chỉnh'] ? esc(`${r['Lý do điều chỉnh']} · ${r['Người điều chỉnh'] || ''} ${r['Lúc điều chỉnh'] || ''} · số gốc nhận ${r['Đồng hồ nhận gốc'] || r._nhanRaw}${r['Đồng hồ trả gốc'] ? ', trả ' + r['Đồng hồ trả gốc'] : ''}`) : '')}
        ${dong('Kết quả kiểm tra', esc([r['Kết quả kiểm tra'], r['Người xác minh'], r['Lúc xác minh']].filter(Boolean).join(' · ')))}
        ${dong('Người ghi nhận', esc(r['Người'] || ''))}${dong('Tạo lúc', esc(r['Giờ ghi'] || ''))}${dong('Cập nhật', esc([r['Lúc xác minh'], r['Lúc điều chỉnh'], r['Lúc giải trình']].filter(Boolean).sort().pop() || ''))}
        ${dong('Trạng thái đồng bộ', esc(r._dongBo))}${dong('Trạng thái xác minh', esc(r._xm))}
      </table>
      <div class="nhom-nut" style="margin-top:10px;flex-wrap:wrap">
        ${tbp && !r._mo ? `<button class="nut chinh" data-k="xm">✔ Xác nhận số liệu</button><button class="nut" data-k="yc">❓ Yêu cầu giải trình</button><button class="nut" data-k="dc">✏️ Điều chỉnh số đồng hồ</button>${r._thieu.length ? '<button class="nut" data-k="nl">✔ Xác nhận ngoại lệ thiếu ảnh</button>' : ''}<button class="nut" data-k="pg">📋 Chuyển thành phiếu giao việc</button>` : ''}
        ${!tbp && r['Xác minh'] === 'Chờ giải trình' ? '<button class="nut chinh" data-k="gt">✍️ Giải trình</button>' : ''}
        ${(r._thieu.length || tbp) && (tbp || r['Người'] === S.u.ten) ? '<button class="nut" data-k="bs">📷 Bổ sung ảnh</button>' : ''}
        ${tbp ? '<button class="nut" data-k="ls">🕘 Lịch sử thay đổi</button>' : ''}</div>`;
    G.hop(`🚜 Lượt ${G.ngayVN(r['Ngày']).slice(0, 5)} ${r['Giờ nhận'] || ''} · ${String(r['Người'] || '').split(' ').pop()}`, html, (o, dongHop) => {
      o.querySelectorAll('.kb-anh img').forEach((im) => { im.onclick = () => G.phongAnhDH(im.dataset.full); });
      const sua = (doi, lyDo) => API.goi('sua', { bang: 'KubotaLuot', khoa: { 'Mã': r['Mã'] }, doi, lyDo });
      const xongLam = (t) => { dongHop(); bao(t); if (ctx.lai) ctx.lai(); else G.taiLai(); };
      const nut = (k, f) => { const b = o.querySelector(`[data-k="${k}"]`); if (b) b.onclick = f; };
      nut('xm', () => G.hop('✔ Xác nhận số liệu', '<p class="mo" style="margin-top:0">Đã xem ảnh đồng hồ và số liệu khớp.</p><div id="f"></div><button class="nut chinh rong" id="l">Xác nhận</button>', (h, d) => {
        const lay = G.form(h.querySelector('#f'), [{ k: 'kq', nhan: 'Kết quả kiểm tra', loai: 'chu', gt: r._chuaGT ? 'Đã xem ảnh, chênh lệch được chấp nhận' : 'Ảnh đồng hồ khớp số ghi' }]);
        h.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await sua({ 'Xác minh': 'Đã xác minh', 'Kết quả kiểm tra': v.kq, 'Người xác minh': S.u.ten, 'Lúc xác minh': API.bayGio() }); d(); xongLam('Đã xác nhận'); }, e.target); }));
      nut('yc', () => G.hop('❓ Yêu cầu giải trình', '<div id="f"></div><button class="nut chinh rong" id="l">Gửi yêu cầu</button>', (h, d) => {
        const lay = G.form(h.querySelector('#f'), [{ k: 'nd', nhan: 'Cần giải trình điều gì', loai: 'mota', bb: true, gt: r._bt.join('; ') }]);
        h.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await sua({ 'Xác minh': 'Chờ giải trình', 'Yêu cầu giải trình': v.nd }); d(); xongLam('Đã yêu cầu giải trình · người dùng máy sẽ thấy trên chuông'); }, e.target); }));
      nut('gt', () => G.hop('✍️ Giải trình', '<div id="f"></div><button class="nut chinh rong" id="l">Gửi giải trình</button>', (h, d) => {
        const lay = G.form(h.querySelector('#f'), [{ k: 'nn', nhan: 'Nguyên nhân', loai: 'chips', ds: NGUYEN_NHAN, bb: true }, { k: 'nd', nhan: 'Giải trình cụ thể', loai: 'mota', bb: true }]);
        h.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await sua({ 'Xác minh': 'Đã giải trình', 'Nguyên nhân': v.nn, 'Giải trình': v.nd, 'Người giải trình': S.u.ten, 'Lúc giải trình': API.bayGio() }); d(); xongLam('Đã gửi giải trình'); }, e.target); }));
      nut('nl', () => G.hop('✔ Xác nhận ngoại lệ thiếu ảnh', '<div id="f"></div><button class="nut chinh rong" id="l">Xác nhận ngoại lệ</button>', (h, d) => {
        const lay = G.form(h.querySelector('#f'), [{ k: 'nd', nhan: 'Vì sao chấp nhận', loai: 'chu', bb: true, gt: r['Thiếu minh chứng'] || '' }]);
        h.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await sua({ 'Ngoại lệ': v.nd, 'Xác minh': 'Đã xác minh', 'Kết quả kiểm tra': 'Ngoại lệ thiếu ảnh: ' + v.nd, 'Người xác minh': S.u.ten, 'Lúc xác minh': API.bayGio() }); d(); xongLam('Đã xác nhận ngoại lệ'); }, e.target); }));
      nut('dc', () => G.hop('✏️ Điều chỉnh số đồng hồ', `<p class="mo" style="margin-top:0">Chỉ điều chỉnh khi có bằng chứng (ảnh đồng hồ). Số gốc, người sửa, lý do được lưu lại, không xóa ảnh gốc.</p><div id="f"></div><div class="o"><span style="display:block;font-size:13px;font-weight:600;margin:6px 0">Ảnh bằng chứng (nếu có)</span><div id="bc"></div></div><button class="nut chinh rong" id="l">Lưu điều chỉnh</button>`, (h, d) => {
        const lay = G.form(h.querySelector('#f'), [{ k: 'n', nhan: 'Đồng hồ lúc nhận (giờ, có dấu chấm)', loai: 'chu', bb: true, gt: DH.fmt(ma, r._nhan) }, { k: 't', nhan: 'Đồng hồ lúc trả (giờ, có dấu chấm)', loai: 'chu', gt: r._mo ? '' : DH.fmt(ma, r._tra) },
          { k: 'ly', nhan: 'Lý do', loai: 'chips', ds: NGUYEN_NHAN.filter((x) => !/^Sử dụng|^Kéo|^Người khác/.test(x)), bb: true }, { k: 'ct', nhan: 'Ghi rõ', loai: 'chu', bb: true }]);
        const bc = G.oAnhDongHo(h.querySelector('#bc'));
        h.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); const n = DH.gio(ma, v.n); const t = v.t === '' ? NaN : DH.gio(ma, v.t);
          if (!isFinite(n) || (v.t !== '' && !isFinite(t))) throw new Error('Số đồng hồ chỉ gồm chữ số và dấu chấm'); if (isFinite(t) && t < n) throw new Error('Số lúc trả nhỏ hơn lúc nhận');
          const doi = { 'Đồng hồ nhận': v.n.includes('.') ? v.n : DH.fmt(ma, n), 'Giờ máy nhận': DH.fmt(ma, n), 'Xác minh': 'Đã điều chỉnh', 'Lý do điều chỉnh': v.ly + ': ' + v.ct, 'Người điều chỉnh': S.u.ten, 'Lúc điều chỉnh': API.bayGio() };
          if (!r['Đồng hồ nhận gốc']) doi['Đồng hồ nhận gốc'] = String(r._nhanRaw);
          if (isFinite(t)) { doi['Đồng hồ trả'] = v.t.includes('.') ? v.t : DH.fmt(ma, t); doi['Giờ máy trả'] = DH.fmt(ma, t); doi['Số giờ'] = DH.fmt(ma, t - n); if (!r['Đồng hồ trả gốc']) doi['Đồng hồ trả gốc'] = String(r._traRaw); }
          if (bc.anh) doi['Bằng chứng điều chỉnh'] = dsAnh(r['Bằng chứng điều chỉnh']).concat([bc.anh]);
          await sua(doi, v.ly + ': ' + v.ct); d(); xongLam('Đã điều chỉnh · giữ số gốc và lý do'); }, e.target); }));
      nut('bs', () => G.hop('📷 Bổ sung ảnh', '<p class="mo" style="margin-top:0">Ảnh bổ sung lưu riêng, không thay ảnh gốc.</p><div id="bs"></div><button class="nut chinh rong" id="l">Lưu ảnh</button>', (h, d) => {
        const a = G.oAnhDongHo(h.querySelector('#bs'));
        h.querySelector('#l').onclick = (e) => chay(async () => { if (!a.anh) throw new Error('Chọn ảnh'); await sua({ 'Ảnh bổ sung': dsAnh(r['Ảnh bổ sung']).concat([a.anh]) }); d(); xongLam('Đã lưu ảnh bổ sung'); }, e.target); }));
      nut('pg', () => chay(async () => { const p = await API.goi('phieu.tao', { loaiPhieu: 'Giao việc', nguon: 'Trưởng bộ phận giao', nhom: 'Máy móc', loai: 'Kiểm tra nhật ký Kubota', muc: 'Trung bình', vtKhac: 'Kubota L5018VN',
        moTa: `Lượt ${G.ngayVN(r['Ngày'])} ${r['Giờ nhận'] || ''} của ${r['Người'] || ''} (mã ${r['Mã']}): ${r._bt.join('; ') || 'kiểm tra số đồng hồ'}`, giao: '' }); bao('Đã tạo phiếu ' + ((p && p.ma) || '')); }));
      nut('ls', () => { dongHop(); location.hash = '#/lichsu/KubotaLuot/' + encodeURIComponent(r['Mã'] || ''); });
    }, true);
  };

  /* ================= 7. Màn Nhật ký vận hành ================= */
  const KY = [['homnay', 'Hôm nay'], ['tuan', 'Tuần này'], ['thang', 'Tháng này'], ['ky', 'Kỳ công 20–19'], ['nam', 'Từ đầu năm'], ['tuy', 'Tùy chọn']];
  const khoang = (st) => { const h = hn(); const y = h.slice(0, 4); const m = h.slice(5, 7);
    if (st.ky === 'homnay') return [h, h];
    if (st.ky === 'tuan') { const d = new Date(h + 'T00:00:00'); const lui = (d.getDay() + 6) % 7; return [G.congNgay(h, -lui), h]; }
    if (st.ky === 'ky') { const k = S.dm && S.dm.ky; if (k && k.tu) return [k.tu, k.den]; const d = +h.slice(8); const tu = d >= 20 ? h.slice(0, 8) + '20' : G.congNgay(h.slice(0, 8) + '01', -1).slice(0, 8) + '20'; return [tu, G.congNgay(G.congNgay(tu.slice(0, 8) + '01', 40).slice(0, 8) + '01', -1).slice(0, 8) + '19']; }
    if (st.ky === 'nam') return [y + '-01-01', h]; if (st.ky === 'tuy') return [st.tu || y + '-' + m + '-01', st.den || h];
    return [y + '-' + m + '-01', h]; };
  const docHet = async () => { await DH.nap(); if (G.cmNap) await G.cmNap(); const x = await G.docNhieu([{ bang: 'KubotaLuot', gioiHan: 20000 }, { bang: 'KubotaChuyen', gioiHan: 40000 }, { bang: 'MaySangCat', gioiHan: 20000 }]);
    return { ds: G.kbChuan(x.KubotaLuot || [], x.MaySangCat || []), chuyen: x.KubotaChuyen || [], sang: x.MaySangCat || [] }; };
  G.kbDoc = docHet;
  const tinhCS = (d, all, x) => { const ma = 'KB'; const s = (f) => lam(d.reduce((a, r) => a + (f(r) || 0), 0), 1);
    const ch = x.chuyen.filter((c) => d.some((r) => r['Mã'] === c['Mã lượt'])); const loai = {}; ch.forEach((c) => { loai[c['Loại hàng']] = (loai[c['Loại hàng']] || 0) + 1; });
    const daXM = d.filter((r) => r._daXM); const dauLuot = s((r) => +r['Dầu (lít)']);
    const [tu, den] = x.khoang; const doDau = x.sang.filter((r) => laKB(r) && /^Đổ dầu/.test(r['Bảo trì'] || '') && +r['Nhiên liệu (lít)'] > 0 && String(r['Ngày']).slice(0, 10) >= tu && String(r['Ngày']).slice(0, 10) <= den);
    const lit = lam(dauLuot + doDau.reduce((a, r) => a + (+r['Nhiên liệu (lít)'] || 0), 0), 1); const gXM = s((r) => (r._daXM && isFinite(r._gio) ? r._gio : 0));
    const tongG = s((r) => (isFinite(r._gio) ? r._gio : 0)); const soLanDo = doDau.length + d.filter((r) => +r['Dầu (lít)'] > 0).length; // tiêu hao chỉ tính khi ≥ 2 lần đổ và giờ máy gần như đã xác minh hết
    return { cs: [['Tổng lượt sử dụng', d.length], ['Giờ máy đã ghi nhận', DH.hien(ma, s((r) => (isFinite(r._gio) ? r._gio : 0)))], ['Giờ máy đã xác minh', DH.hien(ma, gXM)],
      ['Chênh lệch ngoài lượt', DH.hien(ma, s((r) => (isFinite(r._lech) && r._lech > 0 ? r._lech : 0)))], ['Chênh lệch chưa giải trình', DH.hien(ma, s((r) => r._chuaGT))],
      ['Lượt thiếu ảnh', d.filter((r) => r._thieu.length).length], ['Lượt có bất thường', d.filter((r) => r._bt.some((b) => !/^Thiếu /.test(b))).length], ['Lượt đã chỉnh sửa', d.filter((r) => r._daSua).length],
      ['Lượt đã xác minh', daXM.length], ['Tổng số chuyến', ch.length], ['Nhiên liệu (lít)', G.so(lit, 1)],
      ['Tiêu hao (lít/giờ)', soLanDo >= 2 && gXM >= 5 && gXM >= 0.9 * tongG ? G.so(lit / gXM, 2) : 'Chưa đủ dữ liệu']], loai, ch }; };
  G.man.kbnk = { ten: 'Nhật ký vận hành Kubota', bt: '📒', an: true, ph: 'homnay', fn: async (maMo) => {
    const m = G.khung('📒 Nhật ký vận hành · Kubota', 'Ai dùng máy, lúc nào, bao nhiêu giờ, làm gì · ảnh đồng hồ từng lượt', G.man.kbnk.lui || '#/nb/may');
    m.innerHTML = '<div class="the mo">Đang tải nhật ký…</div>';
    const st = G.man.kbnk.st || (G.man.kbnk.st = { ky: 'thang', nguoi: '', loai: '', xm: '', tu: '', den: '' });
    let x; try { x = await docHet(); } catch (e) { m.innerHTML = G.trong(e.message); return; }
    const [tu, den] = khoang(st); x.khoang = [tu, den]; const tbp = G.laAnhVu();
    const trong = x.ds.filter((r) => r['Ngày'] >= tu && String(r['Ngày']).slice(0, 10) <= den);
    const nguoiDS = [...new Set(x.ds.map((r) => r['Người']).filter(Boolean))].sort(); const loaiDS = G.KUBOTA_HANG || [];
    const d = trong.filter((r) => (!st.nguoi || r['Người'] === st.nguoi) && (!st.xm || r._xm === st.xm || (st.xm === 'Có bất thường' && r._bt.some((b) => !/^Thiếu /.test(b))) || (st.xm === 'Thiếu ảnh' && r._thieu.length))
      && (!st.loai || x.chuyen.some((c) => c['Mã lượt'] === r['Mã'] && c['Loại hàng'] === st.loai)));
    const { cs, loai } = tinhCS(d, x.ds, x); const cb = G.kbCanhBao(trong); const ht = G.kbHienTai(x.ds); const cfg = DH.cauHinh('KB');
    m.innerHTML = (G.tbTab ? G.tbTab('KB') : '') + `<div class="hang" style="gap:6px;flex-wrap:wrap;margin-bottom:8px"><div class="chon">${KY.map(([k, t]) => `<button data-ky="${k}" class="${st.ky === k ? 'dang' : ''}">${t}</button>`).join('')}</div>
        ${st.ky === 'tuy' ? `<input type="date" id="tu" value="${tu}" style="max-width:150px"> → <input type="date" id="den" value="${den}" style="max-width:150px">` : ''}</div>
      <p class="mo" style="margin:0 0 8px">${esc(G.ngayVN(tu))} → ${esc(G.ngayVN(den))} · đồng hồ hiện tại <b>${ht ? esc(DH.so('KB', ht.h)) : '—'}</b> · ${esc(DH.dp('KB') ? `đồng hồ ${DH.dp('KB')} số lẻ (${cfg['Trạng thái'] || 'chưa xác minh'})` : 'đồng hồ số nguyên')}${tbp ? ' · <a href="javascript:void 0" id="cauHinh">⚙️ Cấu hình đồng hồ</a>' : ''}</p>
      ${cb ? `<div class="the the-do" style="padding:8px 10px">${esc(cb)}</div>` : ''}
      <div class="hang" style="gap:8px;flex-wrap:wrap"><label class="o"><span>Người</span><select id="lNg"><option value="">Tất cả</option>${nguoiDS.map((n) => `<option ${st.nguoi === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <label class="o"><span>Loại công việc</span><select id="lLoai"><option value="">Tất cả</option>${loaiDS.map((n) => `<option ${st.loai === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <label class="o"><span>Trạng thái</span><select id="lXm"><option value="">Tất cả</option>${G.KB_TT.concat(['Thiếu ảnh']).map((n) => `<option ${st.xm === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>
      <div class="bc-so">${cs.map(([l, v]) => `<div class="the so-the"><div><small>${esc(l)}</small><b>${esc(String(v))}</b></div></div>`).join('')}</div>
      ${Object.keys(loai).length ? `<div class="the"><b>Số chuyến theo loại công việc</b><table class="bang">${Object.keys(loai).sort((a, b) => loai[b] - loai[a]).map((k) => `<tr><td>${esc(k)}</td><td>${loai[k]}</td></tr>`).join('')}</table></div>` : ''}
      <div class="hang" style="margin:10px 0 6px"><b class="gian">${d.length} lượt${d.length !== trong.length ? ' (đã lọc)' : ''}</b><button class="nut chinh" id="xl">⬇ Xuất Excel</button></div>
      <div class="ds">${d.slice().reverse().map((r, i) => `<button type="button" class="muc kb-luot" data-i="${d.length - 1 - i}" style="text-align:left;width:100%">
        <span class="gian"><b>${esc(G.ngayVN(r['Ngày']).slice(0, 5))} ${esc(r['Giờ nhận'] || '')}–${esc(r._mo ? 'đang dùng' : r['Giờ trả'] || '')} · ${esc(r['Người'] || '')}</b> ${chipXM(r)}
        <span class="mo" style="display:block">${esc(DH.so('KB', r._nhan))} → ${r._mo ? '…' : esc(DH.so('KB', r._tra))} · ${r._mo ? '' : `<b>${esc(DH.hien('KB', r._gio))} giờ máy</b> · `}giữ ${isFinite(r._giu) ? Math.round(r._giu) : '—'} phút${isFinite(r._lech) && Math.abs(r._lech) > 1e-9 ? ` · trước lượt ${r._lech > 0 ? '+' : ''}${esc(DH.hien('KB', r._lech))} giờ` : ''} · 📷 ${2 - r._thieu.length - (r._mo ? 1 : 0)}/${r._mo ? 1 : 2}${r._dongBo !== 'Đã đồng bộ' ? ' · ⏳ chờ đồng bộ' : ''}</span>
        ${r._bt.filter((b) => !/^Thiếu /.test(b)).length ? `<span class="mo" style="display:block;color:var(--do)">⚠ ${esc(r._bt.filter((b) => !/^Thiếu /.test(b)).join(' · '))}</span>` : ''}</span>›</button>`).join('') || G.trong('Không có lượt nào trong khoảng này.')}</div>`;
    const lai = () => G.taiLai();
    m.querySelectorAll('[data-ky]').forEach((b) => { b.onclick = () => { st.ky = b.dataset.ky; lai(); }; });
    ['tu', 'den'].forEach((id) => { const el = m.querySelector('#' + id); if (el) el.onchange = () => { st.tu = m.querySelector('#tu').value; st.den = m.querySelector('#den').value; lai(); }; });
    m.querySelector('#lNg').onchange = (e) => { st.nguoi = e.target.value; lai(); }; m.querySelector('#lLoai').onchange = (e) => { st.loai = e.target.value; lai(); }; m.querySelector('#lXm').onchange = (e) => { st.xm = e.target.value; lai(); };
    m.querySelectorAll('.kb-luot').forEach((b) => { b.onclick = () => G.kbChiTiet(d[+b.dataset.i], { chuyen: x.chuyen, lai }); });
    m.querySelector('#xl').onclick = () => chay(() => G.kbXuat(d, x, tu, den));
    const ch = m.querySelector('#cauHinh'); if (ch) ch.onclick = () => G.kbCauHinh();
    if (maMo) { const r = x.ds.find((y) => y['Mã'] === decodeURIComponent(maMo)); if (r) G.kbChiTiet(r, { chuyen: x.chuyen, lai }); }
  } };

  /* ================= 8. Xuất Excel: chi tiết, tổng hợp, bất thường ================= */
  G.kbXuat = async (d, x, tu, den) => { const ma = 'KB'; const so = (v) => (isFinite(v) ? lam(v, 2) : '');
    const link = (r) => G.linkApp('kbnk/' + encodeURIComponent(r['Mã'] || ''));
    const ct = [['Mã nhật ký', 'Thiết bị', 'Người nhận', 'Ngày nhận', 'Giờ nhận', 'Số ghi lúc nhận', 'Giờ máy lúc nhận', 'Người trả', 'Ngày trả', 'Giờ trả', 'Số ghi lúc trả', 'Giờ máy lúc trả',
      'Thời gian giữ máy (phút)', 'Giờ máy vận hành', 'Giờ máy lượt trước', 'Chênh lệch ngoài lượt (giờ)', 'Trong đó kéo H.Barber (giờ)', 'Chênh lệch chưa giải trình (giờ)', 'Số chuyến', 'Chuyến theo loại', 'Dầu (lít)',
      'Công việc', 'Tình trạng máy', 'Ghi chú', 'Nguồn ảnh nhận', 'Nguồn ảnh trả', 'Thiếu minh chứng', 'Bất thường', 'Trạng thái xác minh', 'Giải trình', 'Điều chỉnh', 'Kết quả kiểm tra', 'Đồng bộ', 'Tạo lúc', 'Xem ảnh minh chứng (đăng nhập GreenLog)']]
      .concat(d.map((r) => { const t = tom(r, x.chuyen); const tr = r._truoc;
        return [r['Mã'] || '', r['Thiết bị'] || 'KB', r['Người'] || '', r['Ngày'] || '', r['Giờ nhận'] || '', String(r._nhanRaw), so(r._nhan), r._mo ? '' : r['Người trả'] || r['Người'] || '', r._mo ? '' : r['Ngày trả'] || r['Ngày'] || '', r['Giờ trả'] || '',
          String(r._traRaw || ''), so(r._tra), isFinite(r._giu) ? Math.round(r._giu) : '', so(r._gio), tr ? so(isFinite(tr._tra) ? tr._tra : tr._nhan) : '', so(r._lech), r._keo || '', r._chuaGT || '', t.n,
          Object.keys(t.o).map((k) => k + ' ' + t.o[k]).join(', '), r['Dầu (lít)'] || '', r['Công việc'] || '', r['Tình trạng máy'] || '', [r['Ghi chú nhận'], r['Ghi chú trả'], r['Ghi chú']].filter(Boolean).join(' · '),
          r['Nguồn ảnh nhận'] || (dsAnh(r['Ảnh nhận']).length ? 'Không rõ (trước nâng cấp)' : ''), r['Nguồn ảnh trả'] || (dsAnh(r['Ảnh trả']).length ? 'Không rõ (trước nâng cấp)' : ''), r['Thiếu minh chứng'] || r._thieu.join(', '),
          r._bt.join('; '), r._xm, [r['Nguyên nhân'], r['Giải trình']].filter(Boolean).join(': '), r['Lý do điều chỉnh'] || '', r['Kết quả kiểm tra'] || '', r._dongBo, r['Giờ ghi'] || '', link(r)]; }));
    const { cs, loai } = tinhCS(d, x.ds, x);
    const th = [['Chỉ số', 'Giá trị']].concat([['Khoảng thời gian', G.ngayVN(tu) + ' → ' + G.ngayVN(den)], ['Cấu hình đồng hồ', `${DH.dp(ma)} số lẻ · ${DH.cauHinh(ma)['Trạng thái'] || ''}`]]).concat(cs.map(([a, b]) => [a, b]))
      .concat([['', ''], ['Số chuyến theo loại công việc', '']]).concat(Object.keys(loai).map((k) => [k, loai[k]]))
      .concat([['', ''], ['Giờ máy theo người', '']]).concat(Object.entries(d.reduce((o, r) => { o[r['Người']] = lam((o[r['Người']] || 0) + (isFinite(r._gio) ? r._gio : 0), 2); return o; }, {})).map(([a, b]) => [a, b]));
    const bt = [['Mã nhật ký', 'Ngày', 'Giờ nhận', 'Người', 'Bất thường', 'Chênh lệch chưa giải trình (giờ)', 'Trạng thái xác minh', 'Xem (đăng nhập GreenLog)']]
      .concat(d.filter((r) => r._bt.length).map((r) => [r['Mã'] || '', r['Ngày'] || '', r['Giờ nhận'] || '', r['Người'] || '', r._bt.join('; '), r._chuaGT || '', r._xm, link(r)]));
    await G.xlsx(`GreenLog_NhatKyKubota_${tu}_${den}`, [{ ten: 'ChiTiet', hang: ct }, { ten: 'TongHop', hang: th }, { ten: 'BatThuong', hang: bt }]); };

  /* ================= 9. Cấu hình đồng hồ (Trưởng bộ phận) ================= */
  G.kbCauHinh = () => chay(async () => { await DH.nap(true); const ds = dsCua('KB').filter((x) => x['Loại'] !== 'Hồ sơ thiết bị');
    G.hop('⚙️ Đồng hồ giờ máy · Kubota', `<p class="mo" style="margin-top:0">Mỗi lần đổi cấu hình là một dòng mới, không ghi đè. Số cũ trong nhật ký giữ nguyên, app đọc lại theo cấu hình.</p>
      ${ds.map((c) => `<div class="the" style="padding:8px 10px;margin:0 0 6px"><b>${esc(c['Loại'] || '')}</b> · ${esc(c['Từ lúc'] ? 'từ ' + c['Từ lúc'] : 'từ đầu')} · ${esc(c['Số chữ số thập phân'] || '0')} số lẻ · <span class="chip ${/Đã xác minh/.test(c['Trạng thái'] || '') ? 'xanh' : 'cam'}">${esc(c['Trạng thái'] || '')}</span>
        ${c['Số cuối đồng hồ cũ'] ? `<div class="mo">Đồng hồ cũ dừng ở ${esc(c['Số cuối đồng hồ cũ'])} · đồng hồ mới bắt đầu ${esc(c['Số đầu đồng hồ mới'])}</div>` : ''}<div class="mo">${esc(c['Căn cứ'] || c['Ghi chú'] || '')}</div><div class="mo">${esc([c['Người ghi'], c['Giờ ghi']].filter(Boolean).join(' · '))}</div></div>`).join('')}
      <div class="nhom-nut"><button class="nut chinh" id="ch">Đổi cấu hình / xác nhận</button><button class="nut" id="td">Ghi thay đồng hồ</button></div>`, (o, dong) => {
      const ghi = async (dongMoi) => { await API.goi('ghi', { bang: 'ThietBiDongHo', dong: Object.assign({ 'Mã': G.ma('DH'), 'Ngày': '', 'Mã thiết bị': 'KB', 'Thiết bị': TEN_TB.KB, 'Người ghi': '', 'Giờ ghi': '' }, dongMoi) }); await DH.nap(true); };
      o.querySelector('#ch').onclick = () => G.hop('Cấu hình đồng hồ Kubota', '<div id="f"></div><button class="nut chinh rong" id="l">Lưu</button>', (h, d) => { const c = DH.cauHinh('KB');
        const lay = G.form(h.querySelector('#f'), [{ k: 'dp', nhan: 'Số chữ số sau dấu chấm', loai: 'chips', ds: ['0', '1', '2'], bb: true, gt: String(DH.dp('KB')) }, { k: 'tt', nhan: 'Trạng thái', loai: 'chips', ds: ['Đã xác minh', 'Chưa xác minh'], bb: true, gt: /Đã/.test(c['Trạng thái'] || '') ? 'Đã xác minh' : 'Chưa xác minh' },
          { k: 'cc', nhan: 'Căn cứ (ảnh đồng hồ thật, sổ tay máy…)', loai: 'mota', bb: true, gt: c['Căn cứ'] || '' }]);
        h.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await ghi({ 'Loại': 'Cấu hình đồng hồ', 'Từ lúc': c['Từ lúc'] || '', 'Số chữ số thập phân': v.dp, 'Định dạng': v.dp === '0' ? 'Số nguyên giờ' : `Số giờ + ${v.dp} chữ số lẻ, có dấu chấm`, 'Trạng thái': v.tt, 'Căn cứ': v.cc }); d(); dong(); bao('Đã lưu cấu hình đồng hồ'); G.taiLai(); }, e.target); });
      o.querySelector('#td').onclick = () => G.hop('Ghi thay đồng hồ Kubota', '<p class="mo" style="margin-top:0">Giờ máy tích lũy không bị đặt lại: app cộng dồn số của đồng hồ cũ.</p><div id="f"></div><button class="nut chinh rong" id="l">Lưu</button>', (h, d) => {
        const lay = G.form(h.querySelector('#f'), [{ k: 'ng', nhan: 'Ngày thay', loai: 'ngay', bb: true, gt: hn() }, { k: 'g', nhan: 'Giờ thay (HH:MM)', loai: 'chu', bb: true, gt: gioNay() }, { k: 'cu', nhan: 'Số cuối đồng hồ cũ', loai: 'chu', bb: true }, { k: 'moi', nhan: 'Số đầu đồng hồ mới', loai: 'chu', bb: true, gt: '0' },
          { k: 'dp', nhan: 'Đồng hồ mới có mấy số lẻ', loai: 'chips', ds: ['0', '1', '2'], bb: true, gt: String(DH.dp('KB')) }, { k: 'anh', nhan: 'Ảnh đồng hồ cũ, mới', loai: 'anh', tuyChon: true, toiDa: 3 }, { k: 'gc', nhan: 'Ghi chú', loai: 'mota' }]);
        h.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await ghi({ 'Loại': 'Thay đồng hồ', 'Từ lúc': v.ng + ' ' + v.g, 'Số chữ số thập phân': v.dp, 'Số cuối đồng hồ cũ': v.cu, 'Số đầu đồng hồ mới': v.moi, 'Trạng thái': 'Đã xác minh', 'Ảnh': v.anh, 'Ghi chú': v.gc, 'Căn cứ': 'Trưởng bộ phận ghi thay đồng hồ' }); d(); dong(); bao('Đã ghi thay đồng hồ'); G.taiLai(); }, e.target); });
    }); });

  /* ================= 10. Báo cáo Kubota (Báo cáo theo từng việc): số chuẩn hóa, bấm dòng mở nhật ký ================= */
  const vaBC = () => { const b = (G.BC_VIEC || []).find((y) => y.k === 'kubota'); if (!b || b._nc11) return; b._nc11 = true;
    b.ten = 'Kubota: giờ máy, chuyến (nhật ký vận hành)'; b.extra = [{ bang: 'KubotaChuyen' }, { bang: 'MaySangCat', gioiHan: 20000 }];
    b.chuan = (rows, x) => { const ds = G.kbChuan(rows, x.MaySangCat || []); const map = {}; ds.forEach((r) => { map[r['Mã']] = r; });
      rows.forEach((r) => { const c = map[r['Mã']]; if (!c) return; Object.assign(r, { 'Giờ máy nhận (chuẩn hóa)': DH.fmt('KB', c._nhan), 'Giờ máy trả (chuẩn hóa)': c._mo ? '' : DH.fmt('KB', c._tra), 'Giờ máy vận hành': isFinite(c._gio) ? lam(c._gio, 2) : '',
        'Giữ máy (phút)': isFinite(c._giu) ? Math.round(c._giu) : '', 'Chênh lệch ngoài lượt': isFinite(c._lech) ? lam(c._lech, 2) : '', 'Chênh lệch chưa giải trình': c._chuaGT || '', 'Trạng thái xác minh': c._xm, 'Bất thường': c._bt.join('; ') }); }); };
    b.gt = (r) => +r['Giờ máy vận hành'] || 0;
    b.cs = (d, ct, x) => { const ch = (x.KubotaChuyen || []).filter((c) => d.some((r) => r['Mã'] === c['Mã lượt']));
      return [['Số lượt', d.length], ['Giờ máy vận hành', lam(d.reduce((a, r) => a + (+r['Giờ máy vận hành'] || 0), 0), 1)], ['Giờ máy đã xác minh', lam(d.filter((r) => /Đã (xác minh|điều chỉnh)/.test(r['Trạng thái xác minh'])).reduce((a, r) => a + (+r['Giờ máy vận hành'] || 0), 0), 1)],
        ['Chênh lệch chưa giải trình', lam(d.reduce((a, r) => a + (+r['Chênh lệch chưa giải trình'] || 0), 0), 1)], ['Số chuyến', ch.length], ['Dầu (lít)', d.reduce((a, r) => a + (+r['Dầu (lít)'] || 0), 0)]]; };
    const themCu = b.them; b.them = (d, ct, x) => { const n = {}; d.forEach((r) => { n[r['Người']] = lam((n[r['Người']] || 0) + (+r['Giờ máy vận hành'] || 0), 2); });
      const h = themCu ? themCu(d, ct, x) : ''; return h.replace(/<table class="bang"><tr><th>Người<\/th>[\s\S]*$/, '') + `<table class="bang"><tr><th>Người</th><th>Giờ máy</th></tr>${Object.keys(n).map((k) => `<tr><td>${esc(k)}</td><td>${n[k]}</td></tr>`).join('')}</table>`; };
    b.cot = ['Mã', 'Ngày', 'Người', 'Giờ nhận', 'Giờ trả', 'Đồng hồ nhận', 'Đồng hồ trả', 'Giờ máy nhận (chuẩn hóa)', 'Giờ máy trả (chuẩn hóa)', 'Giờ máy vận hành', 'Giữ máy (phút)', 'Chênh lệch ngoài lượt', 'Chênh lệch chưa giải trình', 'Trạng thái xác minh', 'Bất thường', 'Dầu (lít)', 'Nhận bàn giao từ', 'Bàn giao cho'];
    b.mo = (r) => { location.hash = '#/kbnk/' + encodeURIComponent(r['Mã'] || ''); }; };
  vaBC(); setTimeout(vaBC, 0);
})();
