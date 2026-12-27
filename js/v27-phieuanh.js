/* GreenLog 0.27.0–0.27.1 · Tạo phiếu giao việc từ ảnh chụp màn hình phiếu yêu cầu của hệ thống khách sạn (chỉ Trưởng bộ phận)
   - Chọn / dán ảnh, hoặc từ thư viện ảnh bấm Chia sẻ → GreenLog (Android, app đã cài).
   - Máy chủ dùng Gemini đọc ảnh → app điền sẵn form "Tạo phiếu giao việc". Anh xem lại, bấm Tạo phiếu thì mới tạo.
   - Chống trùng: dòng "🏨 Yêu cầu hệ thống khách sạn" cuối mô tả; trùng người yêu cầu + giờ + tiêu đề (hoặc mã yêu cầu) thì báo phiếu đã có. */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API) return; const S = G.S; const { esc, chay } = G;
  const duoc = () => !!(G.laAnhVu && G.laAnhVu());
  const NGUON = 'Hệ thống khách sạn';
  const CHIASE = 'greenlog-chiase';
  const urlChiaSe = () => new URL('chiase/phieu', location.origin + location.pathname).href;
  const kd = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();

  /* ảnh chụp màn hình: giữ rõ chữ cho AI (cạnh dài 1800), bản đính kèm phiếu nhỏ hơn (1280) */
  const nen = (file, max, q) => new Promise((ok, loi) => { const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', q)); };
    img.onerror = () => { URL.revokeObjectURL(url); loi(new Error('Không đọc được ảnh này')); }; img.src = url; });

  /* khớp vị trí: mã AI chọn → Villa N (theo hướng trong nội dung) → tên khu / vị trí trùng → để "vị trí khác" */
  const khopVT = (k) => {
    const ds = S.dm.vitri || []; const ra = (v) => ({ ma: v.ma, ten: `${v.ten} · ${v.kv}`, phu: v.kv, cum: v.cum, kv: v.kv });
    const a = ds.find((v) => v.ma === k.maVT); if (a) return ra(a);
    const chu = kd([k.viTri, k.moTa, k.tieuDe].join(' ')); const mv = kd(k.viTri).match(/villa\s*0*(\d+)/) || chu.match(/villa\s*0*(\d+)/);
    if (mv) { const cua = ds.filter((v) => kd(v.kv) === 'villa ' + mv[1]); const mat = /hong/.test(chu) ? 'hong villa' : /phia sau|san sau|\bsau villa/.test(chu) ? 'phia sau villa' : 'phia truoc villa';
      const v = cua.find((x) => kd(x.ten) === mat) || cua[0]; if (v) return ra(v); }
    const vt = kd(k.viTri); if (vt) { const v = ds.find((x) => kd(x.kv) === vt || kd(x.ten) === vt || kd(x.ten + ' ' + x.kv) === vt); if (v) return ra(v); }
    return k.viTri ? { ten: k.viTri, khac: true } : null;
  };
  /* khớp loại lỗi: đúng tên trong danh mục → gần đúng → giữ tiêu đề (lỗi khác) */
  const khopLoi = (k) => {
    const ds = S.dm.loi || []; const ra = (l) => ({ ten: l.ten, muc: l.muc, nhom: l.nhom });
    const a = ds.find((l) => kd(l.ten) === kd(k.loi)); if (a) return ra(a);
    const b = k.loi ? ds.find((l) => kd(l.ten).includes(kd(k.loi)) || kd(k.loi).includes(kd(l.ten))) : null; if (b) return ra(b);
    const t = k.tieuDeVi || k.tieuDe; return t ? { ten: t, nhom: k.nhom || 'Khác', khac: true } : null;
  };
  const dongNguon = (k) => '🏨 Yêu cầu hệ thống khách sạn: ' + [k.tieuDe, [k.nguoiYC, k.boPhan ? `(${k.boPhan})` : ''].filter(Boolean).join(' '), k.thoiGian, k.maYC ? 'mã ' + k.maYC : ''].filter(Boolean).join(' · ');

  /* phiếu đã tạo từ cùng yêu cầu */
  const timTrungDS = (ds, k, vt) => {
    const coYC = ds.filter((p) => /🏨 Yêu cầu hệ thống khách sạn/.test(p['Mô tả'] || ''));
    if (k.maYC) { const p = coYC.find((x) => kd(x['Mô tả']).includes(kd('mã ' + k.maYC))); if (p) return p; }
    if (!k.thoiGian || !k.nguoiYC) return null;
    return coYC.find((p) => { const m = kd(p['Mô tả']); return m.includes(kd(k.thoiGian)) && m.includes(kd(k.nguoiYC)) && (!k.tieuDe || m.includes(kd(k.tieuDe))) && (!vt || !vt.ma || p['Mã vị trí'] === vt.ma); }) || null;
  };

  /* 0.27.1: mở form ngay (ảnh đã đính kèm), AI đọc chữ trong ảnh song song với tải phiếu cũ để kiểm tra trùng; đọc xong tự điền các ô còn trống */
  async function docVaTao(file, opt) {
    const anh = await nen(file, 1280, 0.8); const t0 = Date.now();
    const pAI = API.goi('ai.phieuAnh', { anh: [anh], dsLoi: (S.dm.loi || []).map((l) => `${l.nhom}|${l.ten}`).join('\n') }); // danh sách loại lỗi ngắn (80 dòng); vị trí app tự khớp
    const pPhieu = API.goi('docNhieu', { ds: [{ bang: 'Phieu', gioiHan: 800 }] }).then((x) => (x || {}).Phieu || []).catch(() => []);
    pAI.catch(() => {}); // lỗi xử lý ở dưới
    G.taoPhieu({ tieuDe: '📷 Phiếu từ ảnh', muc: 'Trung bình', nguon: NGUON, anh: [anh], sau: opt.sau, khiMo: (f) => {
      const tt = G.h('<div class="the" id="pa_tt" style="padding:8px 10px;margin:0 0 10px;background:var(--xanh-nhat)">⏳ Đang đọc ảnh… các ô sẽ tự điền. Anh có thể chọn trước người giao.</div>');
      f.o.querySelector('.o').before(tt);
      (async () => {
        let k; try { k = await pAI; } catch (e) { if (tt.isConnected) { tt.style.background = '#FDEDEC'; tt.textContent = '⚠ Không đọc được ảnh: ' + e.message + ' Anh tự điền các ô.'; } return; }
        if (!tt.isConnected) return;
        const vt = khopVT(k); const loi = khopLoi(k);
        if (loi && !f.coLoi()) f.datLoi(loi); if (vt && !f.coVT()) f.datVT(vt);
        if (k.vip || k.khan) f.datMuc('Cao'); else if (loi && loi.muc && f.muc() === 'Trung bình') f.datMuc(loi.muc);
        const mt = f.o.querySelector('#mt'); const them = [k.moTa, dongNguon(k)].filter(Boolean).join('\n'); if (mt) mt.value = mt.value.trim() ? mt.value.trim() + '\n' + them : them;
        const thieu = [!vt || vt.khac ? 'vị trí' : '', !loi || loi.khac ? 'loại lỗi (đang để theo tiêu đề)' : ''].filter(Boolean);
        const giay = Math.round((Date.now() - t0) / 1000);
        tt.style.background = !k.chac || thieu.length ? '#FEF5E7' : 'var(--xanh-nhat)';
        tt.textContent = (!k.chac ? '⚠ Ảnh chưa rõ hoặc không giống phiếu yêu cầu, kiểm tra kỹ. ' : '✅ Đã đọc ảnh (' + giay + ' giây). ') + (thieu.length ? 'Kiểm tra lại ' + thieu.join(', ') + '.' : 'Kiểm tra lại rồi bấm Tạo phiếu.');
        const ds = await pPhieu; if (!tt.isConnected) return;
        const trung = timTrungDS(ds, k, vt);
        if (trung) { const c = G.h(`<div class="the" style="padding:8px 10px;margin:0 0 10px;background:#FDEDEC">⚠ Phiếu này có vẻ đã tạo: <b>${esc(trung['Mã phiếu'])}</b> · ${esc(trung['Loại lỗi'])} (${esc(trung['Trạng thái'])}). <a href="#/phieu/${encodeURIComponent(trung['Mã phiếu'])}">Mở phiếu đó</a></div>`); tt.after(c); }
      })();
    } });
  }

  /* chọn ảnh: chọn từ máy hoặc dán (Ctrl+V / giữ → Dán) */
  G.phieuTuAnh = function (opt, file) {
    opt = opt || {};
    if (!duoc()) return G.bao('Chức năng này chỉ dành cho Trưởng bộ phận', true);
    if (file) return chay(() => docVaTao(file, opt));
    G.hop('📷 Tạo phiếu từ ảnh', `<p class="mo" style="margin-top:0">Chụp màn hình phiếu yêu cầu trên hệ thống khách sạn, rồi chọn ảnh đó. GreenLog đọc ảnh và điền sẵn phiếu, anh kiểm tra rồi bấm Tạo phiếu.</p>
      <div class="o-anh3"><button type="button" id="pa_thu">🖼️<br>Chọn ảnh</button><button type="button" id="pa_dan">📋<br>Dán ảnh</button></div><input type="file" accept="image/*" class="an" id="pa_tep">
      <p class="mo" style="margin:8px 0 0">Trên Android: mở ảnh trong thư viện → Chia sẻ → GreenLog là vào thẳng bước này.</p>`, (o, dong) => {
      const xong = (f) => { if (!f) return; dong(); document.removeEventListener('paste', nghe); chay(() => docVaTao(f, opt)); };
      const tep = o.querySelector('#pa_tep'); o.querySelector('#pa_thu').onclick = () => tep.click(); tep.onchange = () => xong(tep.files[0]);
      o.querySelector('#pa_dan').onclick = () => chay(async () => {
        if (!navigator.clipboard || !navigator.clipboard.read) throw new Error('Máy này chưa cho dán ảnh bằng nút. Dùng "Chọn ảnh".');
        for (const it of await navigator.clipboard.read()) { const t = it.types.find((x) => x.startsWith('image/')); if (t) return xong(new File([await it.getType(t)], 'dan.png', { type: t })); }
        throw new Error('Bộ nhớ tạm chưa có ảnh. Sao chép ảnh rồi bấm lại.'); });
      const nghe = (e) => { if (!o.isConnected) return document.removeEventListener('paste', nghe); const f = [...((e.clipboardData || {}).files || [])].find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); xong(f); } };
      document.addEventListener('paste', nghe);
    });
  };

  /* màn riêng: Thêm → Tạo phiếu từ ảnh; ảnh chia sẻ từ thư viện vào #/phieuanh/chiase */
  G.man.phieuanh = { ten: 'Tạo phiếu từ ảnh', bt: '📷', ic: 'phieu', nhom: 'Kế hoạch', ph: duoc, fn: async (x) => {
    const m = G.khung('📷 Tạo phiếu từ ảnh', 'Ảnh chụp phiếu yêu cầu của hệ thống khách sạn', '#/phieu');
    const sau = (r) => { location.hash = '#/phieu/' + encodeURIComponent(r.ma); };
    if (!duoc()) { m.innerHTML = '<div class="the mo">Chức năng này chỉ dành cho Trưởng bộ phận.</div>'; return; }
    m.innerHTML = `<div class="the"><p class="mo" style="margin-top:0">Chụp màn hình phiếu trên hệ thống khách sạn → chọn ảnh → GreenLog điền sẵn phiếu giao việc (vị trí, việc, mô tả, người yêu cầu, ảnh). Anh kiểm tra rồi bấm Tạo phiếu.</p>
      <button class="nut chinh rong" id="pa_mo">📷 Chọn ảnh phiếu</button></div>`;
    m.querySelector('#pa_mo').onclick = () => G.phieuTuAnh({ sau });
    if (x === 'chiase') {
      history.replaceState(null, '', '#/phieuanh');
      let f = null; try { const c = await caches.open(CHIASE); const r = await c.match(urlChiaSe()); if (r) { const b = await r.blob(); f = new File([b], 'chiase.jpg', { type: b.type || 'image/jpeg' }); await c.delete(urlChiaSe()); } } catch (e) { /* không có ảnh */ }
      if (f) G.phieuTuAnh({ sau }, f); else G.bao('Không nhận được ảnh chia sẻ. Bấm "Chọn ảnh phiếu".', true);
    }
  } };
})();
