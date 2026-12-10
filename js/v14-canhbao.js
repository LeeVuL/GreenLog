/* GreenLog 0.14.0 · 10/12/2026 · Bất thường tự báo Trưởng bộ phận, không phải tự đi tìm
   - Sau mỗi lần ghi nhật ký máy (Kubota, sàng cát, H.Barber…) hoặc đồng hồ nước: app tự soát.
     Lượt nào "Có bất thường" (chênh lệch ngoài lượt, số lùi, trùng ảnh, chồng giờ…) → ghi 1 dòng CanhBao (mỗi lượt 1 lần)
     → máy chủ gửi thông báo điện thoại loại "Cảnh báo" cho Trưởng bộ phận.
   - Chuông trong app của Trưởng bộ phận: liệt kê mọi bất thường 30 ngày chưa xác minh, bấm vào mở đúng lượt.
   - Xác minh, điều chỉnh hoặc yêu cầu giải trình xong thì tự hết khỏi chuông. */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; if (!API || !G) return;
  Object.assign(API.BANG, { CanhBao: ['homnay', 1] });
  const hn = () => API.ngay();
  const that = (bt) => (bt || []).filter((b) => !/^Thiếu /.test(b));
  const nuocThat = (bt) => (bt || []).filter((b) => !/ảnh/i.test(b));
  const tenMay = (ma) => (G.TB && G.TB.ten ? G.TB.ten(ma) : ma);
  const gioLuot = (r) => r['Giờ nhận'] || r['Giờ bắt đầu'] || '';
  const linkMay = (r) => 'nkmay/' + r._ma + '/' + encodeURIComponent(r._id);
  const linkNuoc = (ma, n) => 'nkdh/' + ma + '/' + n;
  const thu2 = (n) => G.congNgay(n, -((new Date(n + 'T00:00:00').getDay() + 6) % 7)); // đồng hồ đứng số: báo 1 lần mỗi tuần

  const mayBatThuong = async (tuNgay) => { if (!G.tbDoc) return []; const d = await G.tbDoc(); return (d.tatCa || []).filter((r) => r._xm === 'Có bất thường' && that(r._bt).length && r._ngay >= tuNgay); };
  const nuocBatThuong = async (tuNgay) => { if (!G.nuocNap || !G.nuocPhanTich) return []; const rows = await G.nuocNap(true); const out = [];
    [...new Set(rows.map((x) => x['Mã đồng hồ']).filter(Boolean))].forEach((ma) => { G.nuocPhanTich(ma, rows).forEach((x) => {
      const n = x._ngay || String(x['Ngày'] || '').slice(0, 10); if (n >= tuNgay && nuocThat(x._bt).length && !/Đã xác minh|Đã điều chỉnh/.test(x['Xác minh'] || '')) out.push({ ma, n, x, bt: nuocThat(x._bt) }); }); });
    return out; };

  /* ---- soát và gửi (mỗi bản ghi chỉ gửi 1 lần) ---- */
  let dangQuet = null;
  G.cbQuet = (nguon) => { if (dangQuet) return dangQuet; dangQuet = (async () => {
    const tu = G.congNgay(hn(), -2); const can = [];
    if (nguon !== 'nuoc') (await mayBatThuong(tu).catch(() => [])).forEach((r) => can.push({ 'Mã': 'CB-' + r._bang + '-' + r._id, 'Loại': 'Nhật ký máy', 'Mã bản ghi': r._id, 'Link': linkMay(r),
      'Nội dung': `${tenMay(r._ma)} · ${G.ngayVN(r._ngay).slice(0, 5)} ${gioLuot(r)} · ${r._nguoi}: ${that(r._bt).join('; ').replace(/[?.]+$/, '')}. Cần kiểm tra.` }));
    if (nguon !== 'may') (await nuocBatThuong(tu).catch(() => [])).forEach((o) => can.push({ 'Mã': 'CB-DH-' + o.ma + '-' + (o.bt.every((b) => /không đổi/i.test(b)) ? 'KD-' + thu2(o.n) : o.n), 'Loại': 'Đồng hồ nước', 'Mã bản ghi': o.ma + ' ' + o.n, 'Link': linkNuoc(o.ma, o.n),
      'Nội dung': `Đồng hồ nước ${o.ma} · ${G.ngayVN(o.n).slice(0, 5)}: ${o.bt.join('; ').replace(/[?.]+$/, '')}. Cần kiểm tra.` }));
    if (!can.length) return 0;
    const da = new Set(((await G.doc('CanhBao', { 'Ngày': { tu: G.congNgay(hn(), -40) } }).catch(() => null)) || []).map((x) => x['Mã']));
    const daKD = (ma) => { const m = /^CB-DH-(.+)-KD-(\d{4}-\d{2}-\d{2})$/.exec(ma); if (!m) return false; return [...da].some((x) => x.startsWith('CB-DH-' + m[1] + '-') && x.slice(-10) >= m[2]); }; // bản cũ đã báo theo ngày trong tuần này
    let n = 0; for (const c of can) { if (da.has(c['Mã']) || daKD(c['Mã'])) continue;
      try { await API.goi('ghi', { bang: 'CanhBao', imLang: true, dong: Object.assign({ 'Ngày': '', 'Gửi cho': 'Trưởng bộ phận', 'Người ghi': S.u ? S.u.ten : '' }, c) }); da.add(c['Mã']); n++; } catch (e) { /* bỏ qua */ } }
    return n; })().finally(() => { dangQuet = null; }); return dangQuet; };

  /* ---- sau khi ghi nhật ký máy / đồng hồ nước ---- */
  const MAY = ['KubotaLuot', 'MaySangCat', 'KubotaChuyen']; const goc = API.goi.bind(API);
  API.goi = async (lenh, r) => { const kq = await goc(lenh, r);
    if (/^(ghi|ghiNhieu|sua)$/.test(lenh) && r && r.bang && (MAY.includes(r.bang) || r.bang === 'DongHoNuoc') ) {
      setTimeout(() => G.cbQuet(r.bang === 'DongHoNuoc' ? 'nuoc' : 'may').catch(() => {}), 2500); }
    return kq; };
  /* Trưởng bộ phận mở app: soát bù (phòng máy nhân viên mất mạng lúc ghi) */
  setTimeout(() => { try { if (G.laAnhVu && G.laAnhVu()) G.cbQuet().catch(() => {}); } catch (e) { /* bỏ qua */ } }, 20000);

  /* ---- chuông của Trưởng bộ phận ---- */
  const ch0 = G.dsChuong;
  G.dsChuong = async () => { const out = await ch0(); try {
    if (S.u && S.u.nhom === 'Tổ trưởng' && G.ddTraLai) { (await G.doc('DuyetCong', { 'Ngày': hn() }).catch(() => [])).filter((x) => x['Đội'] === S.u.doi && G.ddTraLai(x))
      .forEach((x) => out.unshift({ ten: '↩️ Điểm danh buổi ' + String(x['Buổi']).toLowerCase() + ' bị trả lại', phu: 'Lý do: ' + x['Trả lại'] + ' · sửa rồi gửi lại', link: 'diemdanh' })); }
    if (!G.laAnhVu || !G.laAnhVu()) return out;
    const tu = G.congNgay(hn(), -30);
    (await mayBatThuong(tu).catch(() => [])).sort((a, b) => (b._ngay + gioLuot(b)).localeCompare(a._ngay + gioLuot(a)))
      .forEach((r) => out.push({ ten: `⚠️ ${tenMay(r._ma)}: lượt có bất thường, cần kiểm tra`, phu: `${G.ngayVN(r._ngay).slice(0, 5)} ${gioLuot(r)} · ${r._nguoi} · ${that(r._bt).join('; ')}`.slice(0, 140), link: linkMay(r) }));
    (await nuocBatThuong(G.congNgay(hn(), -7)).catch(() => [])).forEach((o) => out.push({ ten: `⚠️ Đồng hồ nước ${o.ma}: chỉ số bất thường`, phu: `${G.ngayVN(o.n).slice(0, 5)} · ${o.bt.join('; ')}`.slice(0, 140), link: linkNuoc(o.ma, o.n) }));
  } catch (e) { /* bỏ qua */ } return out; };
})();
