/* GreenLog 0.21.3 · 16/12/2026 · Bảng chọn vị trí có thêm "✏️ Khác – tự nhập"
   Áp dụng cho mọi bảng chọn vị trí, TRỪ việc định kỳ (bảng có đếm tiến độ: định kỳ, cụm, tưới, đợt villa; kế hoạch tuần định kỳ; chốt vị trí đã xong cuối ngày).
   Tên tự nhập được lưu thẳng vào ô vị trí (như mọi vị trí khác), hiển thị đúng chữ đã gõ. */
(function () {
  const G = window.GL; if (!G || !G.luoiVT) return;
  const esc = G.esc || ((s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]));
  const goc = G.luoiVT;
  const laKhac = (ma) => !G.vt(ma);
  G.luoiVT = function (el, opt) {
    const kq = goc.apply(this, arguments);
    try {
      if (!el || !opt || !opt.st || opt.dem || opt.khongKhac) return kq;
      const st = opt.st; let o = el._khac;
      if (!o || !o.isConnected) { o = document.createElement('div'); o.className = 'vt-khac'; o.style.margin = '6px 0 10px'; el.insertAdjacentElement('afterend', o); el._khac = o; }
      const ve = () => {
        const ds = [...st.chon].filter(laKhac);
        o.innerHTML = `<div class="nhom-nut" style="flex-wrap:wrap;gap:6px"><button type="button" class="nut nho" data-khac-them>✏️ Khác – tự nhập vị trí</button>${ds.map((t) => `<button type="button" class="chip" data-khac-bo="${esc(t)}" title="Bỏ">${esc(t)} ✕</button>`).join('')}</div>`;
        o.querySelector('[data-khac-them]').onclick = async () => {
          const t = String((await G.hoi('Gõ tên vị trí (không có trong danh sách)', '')) || '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
          if (!t) return; st.chon.add(t); ve(); if (opt.doi) opt.doi();
        };
        o.querySelectorAll('[data-khac-bo]').forEach((b) => { b.onclick = () => { st.chon.delete(b.dataset.khacBo); ve(); if (opt.doi) opt.doi(); }; });
      };
      ve();
    } catch (e) { /* bỏ qua */ }
    return kq;
  };
  /* bảng chọn vị trí dạng hộp (phiếu, sự cố, việc phát sinh…): nút "Vị trí khác…" cũ nằm chung thanh với nút Chọn nên bị ẩn khi chưa chọn gì → dùng dòng ✏️ Khác ở trên */
  const st = document.createElement('style'); st.textContent = '.lop-phu #khac{display:none}'; document.head.appendChild(st);
  const cv = G.chonViTri;
  G.chonViTri = async (opt) => {
    const r = await cv(opt); if (!r || !r.nhieu || !r.nhieu.some(laKhac)) return r;
    if (r.nhieu.length === 1) return { ten: r.nhieu[0], khac: true };
    const v0 = G.vt(r.nhieu.find((x) => !laKhac(x))) || {};
    return Object.assign(r, { ten: G.tenVT(r.ma), phu: '', cum: v0.cum, kv: v0.kv });
  };
})();
