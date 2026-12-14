/* GreenLog 0.19.5 · 14/12/2026 · Trưởng bộ phận chốt: việc ĐỊNH KỲ không cập nhật riêng mặt hông villa nữa.
   - Mỗi villa còn 2 mặt: "Phía trước villa" và "Phía sau + hông villa" (hông làm chung, tính chung với mặt sau). Một căn xong khi đủ 2 mặt.
   - Chỉ áp dụng cho việc định kỳ (danh sách vị trí G.dsVT và nhật ký TickDinhKy). Tưới, phiếu giao việc, việc phát sinh, phun bón vẫn chọn được mặt hông.
   - Nhật ký mặt hông đã ghi trước đây vẫn giữ trên máy chủ (không xóa), chỉ không tính vào tiến độ, lũy kế, báo cáo việc định kỳ. */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S;
  const laHong = (v) => !!v && G.laVilla(v) && G.mat(v.ten) === 'Hông';
  const laSau = (v) => !!v && G.laVilla(v) && /sau/i.test(v.ten || '');
  G.laHongVilla = (ma) => laHong(G.vt(ma));
  const ds0 = G.dsVT;
  G.dsVT = (ma) => (ds0(ma) || []).filter((v) => !laHong(v)).map((v) => (laSau(v) ? Object.assign({}, v, { ten: 'Phía sau + hông villa' }) : v));
  /* đọc nhật ký định kỳ: bỏ dòng mặt hông villa cũ khỏi mọi phép tính */
  const goi0 = API.goi.bind(API);
  API.goi = async function (l, r) {
    const kq = await goi0(l, r);
    try { if (l === 'docNhieu' && kq && r && Array.isArray(r.ds)) r.ds.forEach((x) => { if (x && x.bang === 'TickDinhKy') { const k = x.ten || x.bang; if (Array.isArray(kq[k])) kq[k] = kq[k].filter((t) => !G.laHongVilla(t['Mã vị trí'])); } }); } catch (e) { /* giữ nguyên */ }
    return kq;
  };
})();
