/* GreenLog 0.16.2 · 11/12/2026 · Trưởng bộ phận sửa phiếu giao việc đã tạo (mọi trạng thái)
   Sửa: lỗi / việc cần làm, vị trí, mức độ, hạn, giao cho, mô tả. Ghi lịch sử phiếu (giá trị cũ → mới). Ảnh giữ nguyên. */
(function () {
  const API = window.GL_API; const G = window.GL; if (!API || !G) return; const S = G.S; const { esc, chay, bao } = G;
  const MUC = ['Khẩn cấp', 'Cao', 'Trung bình', 'Thấp']; const GIO = { 'Khẩn cấp': 2, 'Cao': 24, 'Trung bình': 72, 'Thấp': 168 };
  const z = (n) => String(n).padStart(2, '0');
  const dt = (v) => String(v || '').slice(0, 16).replace(' ', 'T');
  const hanTheoMuc = (gioTao, muc) => { const d = new Date(String(gioTao || '').replace(' ', 'T')); if (isNaN(d)) return ''; d.setHours(d.getHours() + (GIO[muc] || 72)); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`; };
  G.suaPhieu = (p) => {
    if (!(G.laAnhVu && G.laAnhVu())) return bao('Chỉ Trưởng bộ phận sửa phiếu');
    const vt0 = p['Mã vị trí'] ? { ma: p['Mã vị trí'], ten: G.tenVT(p['Mã vị trí']) } : (p['Vị trí khác'] ? { ma: '', ten: p['Vị trí khác'], khac: true } : null);
    G.hop('✏️ Sửa phiếu ' + p['Mã phiếu'], `
      <label class="o"><span>Lỗi / việc cần làm</span><div id="oLoi"></div></label>
      <label class="o"><span>Vị trí</span><div id="oVT"></div></label>
      <label class="o"><span>Mức độ</span><div id="muc"></div></label>
      <label class="o"><span>Hạn xử lý</span><input type="datetime-local" id="han" value="${esc(dt(p['Hạn']))}"><small class="mo" id="hanMo">Đổi mức độ thì hạn tự tính lại theo giờ tạo; vẫn sửa tay được.</small></label>
      <label class="o"><span>Giao cho</span><div id="giao"></div></label>
      <label class="o"><span>Mô tả</span><textarea id="mt" rows="4">${esc(p['Mô tả'] || '')}</textarea></label>
      <label class="o"><span>Lý do sửa</span><input type="text" id="lyDo" placeholder="VD: ghi nhầm vị trí"></label>
      <p class="mo">Ảnh, trạng thái và trao đổi của phiếu giữ nguyên. Lịch sử phiếu lưu giá trị cũ.</p>
      <div class="nhom-nut" style="margin-top:10px"><button class="nut" id="huy">Hủy</button><button class="nut chinh" id="luu">Lưu thay đổi</button></div>`, (o, dong) => {
      o.querySelector('#huy').onclick = dong;
      let muc = p['Mức độ'] || 'Trung bình'; let hanTay = false; o.querySelector('#han').oninput = () => { hanTay = true; };
      G.chips(o.querySelector('#muc'), MUC, muc, (x) => { muc = x; if (!hanTay) { const h = hanTheoMuc(p['Giờ tạo'], x); if (h) o.querySelector('#han').value = dt(h); } });
      const loi = G.oChon(o.querySelector('#oLoi'), 'Bấm để chọn lỗi', G.chonLoi, p['Loại lỗi'] ? { ten: p['Loại lỗi'], nhom: p['Nhóm lỗi'] } : null);
      const vt = G.oChon(o.querySelector('#oVT'), 'Bấm để chọn vị trí', () => G.chonViTri(), vt0);
      const ds = G.GIAO_CHO ? G.GIAO_CHO() : []; const giao = G.chips(o.querySelector('#giao'), p['Giao cho'] && !ds.includes(p['Giao cho']) ? ds.concat([p['Giao cho']]) : ds, p['Giao cho'] || '');
      o.querySelector('#luu').onclick = (e) => chay(async () => {
        const doi = {}; const dat = (k, v) => { if (String(v == null ? '' : v) !== String(p[k] == null ? '' : p[k])) doi[k] = v; };
        if (loi.gt) { dat('Loại lỗi', loi.gt.ten); if (loi.gt.nhom) dat('Nhóm lỗi', loi.gt.nhom); }
        if (vt.gt) { dat('Mã vị trí', vt.gt.ma || ''); dat('Vị trí khác', vt.gt.ma ? '' : vt.gt.ten); }
        dat('Mức độ', muc); const h = o.querySelector('#han').value; if (h) dat('Hạn', h.replace('T', ' ')); dat('Giao cho', giao.gt || ''); dat('Mô tả', o.querySelector('#mt').value.trim());
        if (!Object.keys(doi).length) throw new Error('Chưa đổi gì');
        const lyDo = o.querySelector('#lyDo').value.trim() || 'Trưởng bộ phận sửa phiếu';
        await API.goi('sua', { bang: 'Phieu', khoa: { 'Mã phiếu': p['Mã phiếu'] }, doi, lyDo });
        const cu = Object.keys(doi).map((k) => `${k}: ${p[k] || '—'} → ${doi[k] || '—'}`).join('; ');
        await API.goi('ghi', { bang: 'PhieuLichSu', imLang: true, dong: { 'Mã phiếu': p['Mã phiếu'], 'Thời điểm': '', 'Hành động': 'Sửa', 'Người': (S.u && S.u.ten) || '', 'Ghi chú': (lyDo + ' · ' + cu).slice(0, 900) } }).catch(() => {});
        dong(); bao('Đã sửa phiếu ' + p['Mã phiếu']); G.taiLai && G.taiLai(); }, e.target);
    }, true);
  };
})();
