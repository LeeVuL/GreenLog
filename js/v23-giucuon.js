/* GreenLog 0.23.8 · GIỮ VỊ TRÍ CUỘN CHO MỌI MÀN
   Khi một màn tự vẽ lại chính nó (bấm chọn, tick, đổi bộ lọc, lưu xong…), G.khung thay nội dung bằng "Đang tải…"
   làm trang ngắn lại và nhảy lên đầu. Ở đây: nếu vẽ lại đúng màn đang xem thì giữ chiều cao trang, chờ nội dung vẽ xong
   rồi trả về đúng chỗ đang xem và mở lại các mục đang mở. Sang màn khác thì vẫn lên đầu như cũ. */
(function () {
  const G = window.GL; if (!G || !G.khung) return;
  const goc = G.khung; let hashTruoc = null;
  G.khung = function (...a) {
    const h = location.hash; const cung = h === hashTruoc; hashTruoc = h;
    if (!cung || window.scrollY < 40) return goc.apply(this, a);
    const y = window.scrollY; const mo = [...document.querySelectorAll('#noiDung details')].map((d) => d.open);
    document.body.style.minHeight = document.documentElement.scrollHeight + 'px';
    const m = goc.apply(this, a);
    const t0 = Date.now();
    const tra = () => {
      const nd = document.getElementById('noiDung');
      if (location.hash !== h) { document.body.style.minHeight = ''; return; }
      if (nd && nd.querySelector('.dang-tai') && Date.now() - t0 < 10000) { setTimeout(tra, 60); return; }
      const ds = [...document.querySelectorAll('#noiDung details')]; if (ds.length === mo.length) ds.forEach((d, i) => { if (mo[i]) d.open = true; });
      window.scrollTo(0, y);
      [150, 500].forEach((ms) => setTimeout(() => { if (location.hash === h && window.scrollY < y - 4) window.scrollTo(0, y); if (ms === 500) document.body.style.minHeight = ''; }, ms));
    };
    setTimeout(tra, 0);
    return m;
  };
  /* đổi màn (bấm menu, link) thì nhớ lại để lần vẽ đầu của màn mới không bị giữ cuộn */
  window.addEventListener('hashchange', () => { if (location.hash !== hashTruoc) hashTruoc = null; });
})();
