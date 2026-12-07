/* GreenLog 0.7.2 · Lịch sử nhập, sửa, xóa (dữ liệu trên Supabase) — chỉ Trưởng bộ phận.
   Mỗi lần nhập mới / sửa / xóa đều được Supabase lưu lại: lúc nào, ai, giá trị cũ → mới. Khôi phục được bản trước. */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API) return; const { esc } = G;
  const HD = { them: ['＋ Nhập mới', 'xanh'], sua: ['✏️ Sửa', 'cam'], xoa: ['🗑 Xóa', 'do'], khoi_phuc: ['↩ Khôi phục', 'xanh'], xoa_han: ['🗑 Xóa hẳn', 'do'] };
  const tenBang = (b) => ((G._BANG_XEM || []).find((x) => x[0] === b) || [, b])[1];
  const laAnh = (k) => /Ảnh|Hóa đơn|Chứng từ/.test(k);
  const gtri = (k, v) => (v === '' || v == null ? '(trống)' : laAnh(k) ? '(ảnh)' : (k === 'Mã vị trí' && G.tenVT ? G.tenVT(v) : String(v)));
  function noiDung(x) {
    if (x.hd === 'sua') {
      const ks = [...new Set(Object.keys(x.cu || {}).concat(Object.keys(x.moi || {})))].filter((k) => String((x.cu || {})[k] ?? '') !== String((x.moi || {})[k] ?? '') && !/^Giờ (ghi|sửa)$/.test(k));
      return ks.length ? ks.map((k) => `<div><span class="mo">${esc(k)}:</span> <s class="mo">${esc(gtri(k, (x.cu || {})[k]))}</s> → <b>${esc(gtri(k, (x.moi || {})[k]))}</b></div>`).join('') : '<div class="mo">Không đổi nội dung</div>';
    }
    const d = x.moi || x.cu || {};
    return `<div class="mo">${Object.keys(d).filter((k) => d[k] !== '' && d[k] != null && !laAnh(k)).slice(0, 6).map((k) => esc(k) + ': ' + esc(gtri(k, d[k]))).join(' · ')}</div>`;
  }
  G.man.lichsu = { ten: 'Lịch sử nhập, sửa, xóa', bt: '🕘', ic: 'baocao', nhom: 'Quản lý', ph: 'homnay', an: () => !G.laAnhVu(), fn: async (bang, tim) => {
    const m = G.khung('Lịch sử nhập, sửa, xóa', 'Ai, lúc nào, giá trị cũ → mới · khôi phục được bản trước', '#/them');
    if (!G.laAnhVu()) { m.innerHTML = G.trong('Chỉ Trưởng bộ phận xem được lịch sử thay đổi.'); return; }
    if (!window.GL_SB || !GL_SB.san()) { m.innerHTML = G.trong('Lịch sử thay đổi có từ khi GreenLog chạy trên Supabase. Mở lại app sau ít phút.'); return; }
    const hn = API.ngay();
    const st = G.man.lichsu.st || (G.man.lichsu.st = { bang: '', tu: G.congNgay(hn, -7), den: hn, tim: '' });
    if (bang && bang !== '_') st.bang = bang; if (tim) { st.tim = decodeURIComponent(tim); st.tu = G.congNgay(hn, -365); }
    const ds = (G._BANG_XEM || []).filter((x) => !G._duocXem || G._duocXem(x[0]));
    const ve = async () => {
      m.innerHTML = `<div class="the"><div class="luoi2"><label class="o"><span>Loại dữ liệu</span><select id="b"><option value="">Tất cả</option>${ds.map((x) => `<option value="${esc(x[0])}" ${st.bang === x[0] ? 'selected' : ''}>${esc(x[1])}</option>`).join('')}</select></label>
        <label class="o"><span>Tìm chữ (mã, tên, người…)</span><input id="t" value="${esc(st.tim)}" placeholder="vd: KB, Hiệp, Villa 25"></label></div>
        <div class="luoi2" style="margin-top:6px"><label class="o"><span>Từ ngày</span><input type="date" id="tu" value="${esc(st.tu)}"></label><label class="o"><span>Đến ngày</span><input type="date" id="den" value="${esc(st.den)}"></label></div>
        <button class="nut chinh rong" id="loc" style="margin-top:8px">Xem</button></div><div id="kq"><p class="mo">Đang tải…</p></div>`;
      m.querySelector('#loc').onclick = () => { st.bang = m.querySelector('#b').value; st.tim = m.querySelector('#t').value.trim(); st.tu = m.querySelector('#tu').value || st.tu; st.den = m.querySelector('#den').value || st.den; ve(); };
      let r; try { r = await GL_SB.goi('gl_lich_su', { p_bang: st.bang || null, p_tu: st.tu, p_den: st.den, p_tim: st.tim || null, p_so: 500 }); }
      catch (e) { m.querySelector('#kq').innerHTML = G.trong(esc(e.message)); return; }
      const kq = m.querySelector('#kq');
      kq.innerHTML = r.length ? `<p class="mo">${r.length} lần${r.length >= 500 ? ' (500 lần mới nhất — thu hẹp ngày hoặc tìm chữ để xem thêm)' : ''}</p><div class="ds">${r.map((x, i) => `<div class="the" style="padding:10px;margin:0 0 8px">
          <div class="hang"><span class="gian"><b>${esc(tenBang(x.bang))}</b> <span class="chip ${HD[x.hd] ? HD[x.hd][1] : ''}">${esc(HD[x.hd] ? HD[x.hd][0] : x.hd)}</span>
          <div class="mo">${esc(G.ngayVN(x.luc.slice(0, 10)))} ${esc(x.luc.slice(11, 16))} · ${esc(x.nguoi || 'không rõ')}</div></span>
          ${['sua', 'xoa', 'them'].includes(x.hd) ? `<button class="nut nho" data-kp="${i}">${x.hd === 'them' ? '↩ Bỏ lần nhập' : '↩ Khôi phục'}</button>` : ''}</div>${noiDung(x)}</div>`).join('')}</div>`
        : G.trong('Không có lần nhập, sửa, xóa nào trong khoảng này.');
      kq.querySelectorAll('[data-kp]').forEach((b) => { b.onclick = () => G.chay(async () => { const x = r[+b.dataset.kp];
        const hoi = x.hd === 'sua' ? 'Đưa dòng này về nội dung TRƯỚC lần sửa?' : x.hd === 'xoa' ? 'Lấy lại dòng đã xóa?' : 'Bỏ lần nhập này (dòng sẽ bị xóa, vẫn khôi phục lại được)?';
        if (!confirm(hoi)) return; await GL_SB.goi('gl_khoi_phuc', { p_id: x.id }); G.bao('Đã khôi phục'); ve(); }, b); });
    };
    ve();
  } };
  /* lối vào: Báo cáo → 🕘 Lịch sử nhập, sửa, xóa (chỉ Trưởng bộ phận) */
  const bc0 = G.man.baocao && G.man.baocao.fn;
  if (bc0) G.man.baocao.fn = async (loai, ...r) => { await bc0(loai, ...r); if (loai || !G.laAnhVu()) return; const m = document.getElementById('noiDung');
    if (m && !m.querySelector('.vao-lichsu')) m.insertAdjacentHTML('beforeend', `<a class="the-viec vao-lichsu" href="#/lichsu"><span class="gian"><b>🕘 Lịch sử nhập, sửa, xóa</b><div class="mo">Ai nhập, ai sửa, lúc nào, giá trị cũ → mới · khôi phục bản trước</div></span>›</a>`); };
})();
