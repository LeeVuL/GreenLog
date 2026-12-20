/* GreenLog 0.21.2 · 16/12/2026 · Việc lặp lại tự tạo phiếu (chạy ở app, ghi thẳng vào máy chủ Supabase)
   Trước đây việc 6h sáng chạy ở Apps Script, đọc/ghi Google Sheet cũ nên sau khi chuyển dữ liệu sang Supabase không tạo phiếu nào.
   Nay: người có quyền tạo phiếu mở app sau 6h → app tạo phiếu cho việc lặp lại đến hạn HÔM NAY (mỗi việc mỗi ngày đúng 1 phiếu,
   mã phiếu cố định theo ngày + mã việc lặp lại nên nhiều máy mở cùng lúc không tạo trùng). Phiếu giao đúng đội → hiện trong việc hôm nay của tổ trưởng.
   Sửa thêm: tham số 'Thứ 5', 'Chủ Nhật' (cách form lưu) trước đây không khớp 'T5', 'CN' nên lịch không nhận ra ngày đến hạn. */
(function () {
  const API = window.GL_API; const G = window.GL; if (!API || !G) return; const S = G.S;
  const THU = { 'chủ nhật': 'CN', cn: 'CN', 'thứ 2': 'T2', 'thứ hai': 'T2', 'thứ 3': 'T3', 'thứ ba': 'T3', 'thứ 4': 'T4', 'thứ tư': 'T4', 'thứ 5': 'T5', 'thứ năm': 'T5', 'thứ 6': 'T6', 'thứ sáu': 'T6', 'thứ 7': 'T7', 'thứ bảy': 'T7' };
  const chuanThu = (ts) => String(ts || '').split(',').map((x) => { const k = x.trim().toLowerCase(); return THU[k] || x.trim().toUpperCase(); }).join(',');
  const goc = G.denHanLapLai;
  if (goc) G.denHanLapLai = (r, d) => goc(r && r['Chu kỳ'] === 'Thứ trong tuần' ? Object.assign({}, r, { 'Tham số': chuanThu(r['Tham số']) }) : r, d);
  const hn = () => API.ngay();
  G.chayLapLai = async (ep) => {
    if (!S.u || !G.denHanLapLai || (G.q && G.q('phieu') < 2)) return { bo: 'không có quyền' };
    if (new Date().getHours() < 6 && !ep) return { bo: 'trước 6h' };
    const k = 'gl_laplai_' + hn(); const lan = +localStorage.getItem(k) || 0; if (!ep && Date.now() - lan < 30 * 60000) return { bo: 'vừa chạy' };
    const ds = await G.doc('ViecLapLai', {}).catch(() => null); if (!ds) return { bo: 'lỗi đọc' };
    const den = ds.filter((r) => G.denHanLapLai(r, new Date(hn() + 'T08:00:00'))); const tao = [];
    if (den.length) { const ph = await API.goi('docNhieu', { ds: [{ bang: 'Phieu', gioiHan: 3000, moi: true }] }).then((x) => x.Phieu || []).catch(() => null); // 0.23: đọc mới từ máy chủ, tránh tạo trùng từ nhiều máy if (!ph) return { bo: 'lỗi đọc phiếu' };
      for (const r of den) { const ma = 'P' + hn().replace(/-/g, '').slice(2) + '-' + String(r['Mã LL'] || '').split('-').pop().replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 5).padEnd(3, 'X');
        if (ph.some((p) => p['Mã phiếu'] === ma || (p['Mã lặp lại'] === r['Mã LL'] && String(p['Giờ tạo'] || '').slice(0, 10) === hn()))) continue;
        const vt = /^VT\d+$/.test(r['Mã vị trí'] || '') ? r['Mã vị trí'] : '';
        await API.goi('phieu.tao', { ma, loai: r['Nội dung'], nhom: 'Việc lặp lại', muc: r['Mức độ'] || 'Trung bình', vt, vtKhac: vt ? '' : (r['Mã vị trí'] || ''), giao: r['Người phụ trách'] || '', nguon: 'Bộ phận khác', moTa: r['Nội dung'] + ' · 🔁 lặp lại ' + (r['Chu kỳ'] === 'Thứ trong tuần' ? 'mỗi ' : '') + (r['Tham số'] || r['Chu kỳ'] || ''), maLL: r['Mã LL'] });
        tao.push(ma); } }
    try { localStorage.setItem(k, String(Date.now())); } catch (e) { /* bỏ qua */ }
    return { den: den.length, tao };
  };
  /* tổ trưởng mở "Bắt đầu ngày" → tạo phiếu lặp lại trước khi lấy gợi ý, để việc lặp lại có ngay trong danh sách */
  const gy = G.goiYNgay; if (gy) G.goiYNgay = async (doi, ngay) => { if (!ngay || ngay === hn()) await G.chayLapLai().catch(() => {}); return gy(doi, ngay); };
  setTimeout(() => { G.chayLapLai().catch(() => {}); }, 6000);
  setInterval(() => { G.chayLapLai().catch(() => {}); }, 30 * 60000);
})();
