/* GreenLog 0.12.0 · 08/12/2026 · Trưởng bộ phận sửa được mọi bản ghi sau khi đã tạo
   1. Sự kiện, tiệc: nút ✏️ Sửa sự kiện trong chi tiết (tên, loại, giờ, vị trí, số khách, yêu cầu, nguồn, đội, trạng thái).
   2. Mọi loại dữ liệu: Báo cáo → 🗂 Xem, lọc, xuất mọi dữ liệu → bấm dòng → ✏️ Sửa dòng này.
   Sửa nào cũng ghi lý do, lưu lịch sử (cũ → mới, người sửa, lúc sửa) ở máy chủ; ảnh gốc không đổi ở đây. */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay, bao } = G;
  const laTBP = () => G.laAnhVu && G.laAnhVu();
  const anhCot = (k) => /Ảnh|Hóa đơn|File/.test(k);
  const KHONG_SUA = ['Giờ ghi']; // 0.18: Trưởng bộ phận sửa được cả người ghi (nhập thay nhân viên)

  /* khóa của dòng: cột "Mã …" có giá trị duy nhất trong danh sách; không có thì so khớp các cột đang có */
  const khoaCua = (r, rows) => {
    const ma = Object.keys(r).filter((k) => /^Mã/.test(k) && r[k] !== '' && r[k] != null);
    for (const k of ma) if (!rows || rows.filter((x) => String(x[k]) === String(r[k])).length === 1) return { [k]: r[k] };
    const kh = {}; Object.keys(r).forEach((k) => { if (!/^_/.test(k) && !anhCot(k) && r[k] !== '' && r[k] != null && typeof r[k] !== 'object') kh[k] = String(r[k]); }); return kh;
  };

  G.suaDong = (bang, r, opt) => {
    opt = opt || {}; if (!laTBP()) return bao('Chỉ Trưởng bộ phận sửa được');
    const cot = Object.keys(r).filter((k) => k && !/^_/.test(k) && !anhCot(k) && typeof r[k] !== 'object');
    G.hop('✏️ Sửa · ' + (opt.ten || bang), `<p class="mo" style="margin-top:0">Sửa ô cần đổi rồi ghi lý do. Ảnh giữ nguyên. Lịch sử lưu giá trị cũ.</p>
      ${cot.map((k, i) => { const v = String(r[k] == null ? '' : r[k]); const khoa = KHONG_SUA.includes(k);
        return `<label class="o"><span>${esc(k)}${khoa ? ' <small class="mo">(tự ghi)</small>' : ''}</span>${v.length > 60 || /\n/.test(v) ? `<textarea data-c="${i}" rows="${Math.min(10, 2 + Math.ceil(v.length / 60))}" ${khoa ? 'disabled' : ''}>${esc(v)}</textarea>` : `<input type="text" data-c="${i}" value="${esc(v)}" ${khoa ? 'disabled' : ''}>`}</label>`; }).join('')}
      <label class="o"><span>Lý do sửa *</span><input type="text" id="lyDo" placeholder="VD: ghi chú quá dài, rút gọn"></label>
      <div class="nhom-nut" style="margin-top:10px"><button class="nut" id="huy">Hủy</button><button class="nut chinh" id="luu">Lưu thay đổi</button></div>`, (o, dong) => {
      o.querySelector('#huy').onclick = dong;
      o.querySelector('#luu').onclick = (e) => chay(async () => {
        const doi = {}; o.querySelectorAll('[data-c]').forEach((el) => { const k = cot[+el.dataset.c]; if (el.disabled) return; const v = el.value; if (v !== String(r[k] == null ? '' : r[k])) doi[k] = v; });
        if (!Object.keys(doi).length) throw new Error('Chưa đổi ô nào');
        const lyDo = o.querySelector('#lyDo').value.trim(); if (!lyDo) throw new Error('Ghi lý do sửa');
        await API.goi('sua', { bang, khoa: opt.khoa || khoaCua(r, opt.rows), doi, lyDo });
        dong(); bao('Đã sửa ' + Object.keys(doi).length + ' ô'); G.taiLai(); }, e.target);
    }, true);
  };

  /* sự kiện, tiệc: form đầy đủ như lúc tạo, điền sẵn giá trị cũ */
  G.suaSuKien = (s) => {
    if ((G.q ? G.q('sukien') : 3) < 3 && !laTBP()) return bao('Chỉ Trưởng bộ phận sửa được');
    const dt = (v) => String(v || '').slice(0, 16).replace(' ', 'T');
    const loaiDS = S.dm.loaiSuKien || ['Tiệc cưới', 'Team building', 'BBQ', 'Romantic', 'Khác'];
    G.hop('✏️ Sửa sự kiện', '<div id="f"></div><label class="o"><span>Lý do sửa</span><input type="text" id="lyDo" placeholder="VD: rút gọn yêu cầu"></label><div class="nhom-nut" style="margin-top:10px"><button class="nut" id="huy">Hủy</button><button class="nut chinh" id="luu">Lưu thay đổi</button></div>', (o, dong) => {
      const vt0 = s['Mã vị trí'] ? { ma: s['Mã vị trí'], ten: G.tenVT(s['Mã vị trí']) } : (s['Vị trí khác'] ? { ma: '', ten: s['Vị trí khác'], khac: true } : null);
      const lay = G.form(o.querySelector('#f'), [
        { k: 'ten', nhan: 'Tên sự kiện', loai: 'chu', bb: true, gt: s['Tên'] || '' },
        { k: 'loai', nhan: 'Loại', loai: 'chips', ds: loaiDS.includes(s['Loại']) ? loaiDS : loaiDS.concat(s['Loại'] ? [s['Loại']] : []), bb: true, gt: s['Loại'] || '' },
        { k: 'bd', nhan: 'Bắt đầu', loai: 'ngaygio', bb: true, gt: dt(s['Bắt đầu']) }, { k: 'kt', nhan: 'Kết thúc', loai: 'ngaygio', gt: dt(s['Kết thúc']) },
        { k: 'vt', nhan: 'Vị trí', loai: 'vitri', gt: vt0 }, { k: 'sk', nhan: 'Số khách', loai: 'so', gt: s['Số khách'] || '' },
        { k: 'yc', nhan: 'Yêu cầu', loai: 'mota', gt: s['Yêu cầu'] || '' },
        { k: 'ng', nhan: 'Nguồn tin', loai: 'chips', ds: ['Sales', 'Marketing', 'F&B', 'Khác'], gt: s['Nguồn tin'] || '' },
        { k: 'doi', nhan: 'Đội phụ trách', loai: 'chips', ds: ['Đội cơ động', 'Đội khu vực', 'Nhân viên nội bộ'], bb: true, gt: s['Đội phụ trách'] || '' },
        { k: 'tt', nhan: 'Trạng thái', loai: 'chips', ds: ['Sắp tới', 'Đã chuẩn bị', 'Đã xong', 'Hủy'], gt: s['Trạng thái'] || '' }]);
      o.querySelector('#huy').onclick = dong;
      o.querySelector('#luu').onclick = (e) => chay(async () => {
        const v = lay(); if (v.kt && v.kt < v.bd) throw new Error('Giờ kết thúc trước giờ bắt đầu');
        const moi = { 'Tên': v.ten, 'Loại': v.loai, 'Bắt đầu': v.bd, 'Kết thúc': v.kt, 'Số khách': String(v.sk == null ? '' : v.sk), 'Yêu cầu': v.yc, 'Nguồn tin': v.ng, 'Đội phụ trách': v.doi, 'Trạng thái': v.tt };
        if (v.vt) { moi['Mã vị trí'] = v.vt.ma || ''; moi['Vị trí khác'] = v.vt.ma ? '' : (v.vt.ten || ''); }
        const doi = {}; Object.keys(moi).forEach((k) => { if (String(moi[k] || '') !== String(s[k] || '')) doi[k] = moi[k]; });
        if (!Object.keys(doi).length) throw new Error('Chưa đổi gì');
        await API.goi('sua', { bang: 'SuKien', khoa: { 'Mã SK': s['Mã SK'] }, doi, lyDo: o.querySelector('#lyDo').value.trim() || 'Trưởng bộ phận sửa sự kiện' });
        /* đồng bộ phiếu "Chuẩn bị sự kiện" đang mở của sự kiện này (tên, yêu cầu, giờ, số khách, đội, hạn) */
        let soPhieu = 0; try { const ds = ((await API.goi('docNhieu', { ds: [{ bang: 'Phieu', moi: true }] })) || {}).Phieu || [];
          const ten0 = 'Chuẩn bị sự kiện: ' + (s['Tên'] || ''); const sau = Object.assign({}, s, doi);
          for (const p of ds.filter((x) => (x['Mã sự kiện'] === s['Mã SK'] || x['Loại lỗi'] === ten0) && !['Đã duyệt', 'Đã đóng', 'Hủy'].includes(x['Trạng thái']))) {
            const bd = String(sau['Bắt đầu'] || ''); const d2 = { 'Loại lỗi': 'Chuẩn bị sự kiện: ' + sau['Tên'], 'Mô tả': [sau['Yêu cầu'], bd ? 'Sự kiện ' + (G.gioVN ? G.gioVN(bd) : bd) : '', sau['Số khách'] ? sau['Số khách'] + ' khách' : ''].filter(Boolean).join(' · '), 'Mã sự kiện': s['Mã SK'] };
            if (doi['Đội phụ trách']) d2['Giao cho'] = doi['Đội phụ trách']; if (doi['Bắt đầu'] && bd) d2['Hạn'] = G.congNgay(bd.slice(0, 10), -1) + ' 16:00';
            if (doi['Mã vị trí'] != null) { d2['Mã vị trí'] = doi['Mã vị trí']; d2['Vị trí khác'] = doi['Vị trí khác'] || ''; }
            const that = {}; Object.keys(d2).forEach((k) => { if (String(d2[k] || '') !== String(p[k] || '')) that[k] = d2[k]; });
            if (Object.keys(that).length) { await API.goi('sua', { bang: 'Phieu', khoa: { 'Mã phiếu': p['Mã phiếu'] }, doi: that, lyDo: 'Đồng bộ theo sự kiện đã sửa' }); soPhieu++; } } } catch (er) { console.warn(er); }
        dong(); document.querySelectorAll('.lop-phu').forEach((x) => x.remove()); bao('Đã sửa sự kiện' + (soPhieu ? ` và cập nhật ${soPhieu} phiếu chuẩn bị` : '')); G.taiLai(); }, e.target);
    }, true);
  };
})();
