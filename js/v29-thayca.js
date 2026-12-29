/* GreenLog 0.27.6 · Tổ trưởng thay ca (anh chốt 28/12/2026)
   - Trưởng bộ phận đặt: "A thay B · từ ngày … đến ngày …" (lưu ở bảng UyQuyen, Phân hệ = Thay ca).
   - Trong những ngày đó, người thay có nút "Đang làm cho: đội mình / đội được thay"; các màn báo cáo trong ngày chạy theo đội đang chọn.
   - Máy chủ cấp thêm đủ quyền của người được thay; dữ liệu ghi đúng đội, kèm "Ghi thay: A thay B". Hết ngày thì nút tự mất. */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API) return; const S = G.S; const { esc } = G;
  const KC = 'gl_tc_chon'; let tc = null; let taiLuc = 0;
  const hn = () => API.ngay();
  const tenDoi = (ten) => { const n = (S.dm.nguoi || []).find((x) => x.ten === ten); return n ? n.doi : ''; };

  async function tai(ep) {
    if (!S.u || !S.u.ten) return null;
    if (!ep && Date.now() - taiLuc < 10 * 60e3) return tc;
    taiLuc = Date.now(); const n = hn(); const goc = S.u.doiGoc || S.u.doi || '';
    const x0 = S.u.thayCa; /* máy chủ gửi kèm người dùng (tổ trưởng không đọc được bảng ủy quyền) */
    if (x0 && x0.nguoi && (!x0.den || x0.den >= n)) { tc = { nguoi: x0.nguoi, doi: x0.doi || tenDoi(x0.nguoi), goc, den: x0.den }; if (tc.doi === goc) tc = null; return tc; }
    if (!(G.laAnhVu && G.laAnhVu()) && !(API.thu && API.thu())) { tc = null; return tc; }
    let ds = []; try { ds = await G.doc('UyQuyen', null, 500); } catch (e) { return tc; }
    const r = ds.filter((x) => x['Phân hệ'] === 'Thay ca' && x['Người nhận'] === S.u.ten && x['Đang hiệu lực'] !== 'Không' && String(x['Từ ngày']) <= n && String(x['Đến ngày']) >= n).pop();
    tc = r ? { nguoi: r['Người được thay'], doi: r['Đội'] || tenDoi(r['Người được thay']), goc, den: r['Đến ngày'] } : null;
    if (tc && tc.doi === goc) tc = null;
    return tc;
  }
  const dangChon = () => { try { const v = JSON.parse(sessionStorage.getItem(KC) || 'null'); return v && v.ngay === hn() ? v.doi : ''; } catch (e) { return ''; } };
  const ap = () => { if (!S.u) return; if (!tc) { if (S.u.doiGoc) { S.u.doi = S.u.doiGoc; delete S.u.doiGoc; } return; }
    if (!S.u.doiGoc) S.u.doiGoc = S.u.doi; const d = dangChon() || tc.goc; if (S.u.doi !== d) S.u.doi = d; };
  G.thayCa = () => tc;

  function veNut() {
    const cu = document.getElementById('tcThanh');
    if (!tc || !S.u) { if (cu) cu.remove(); return; }
    const d = S.u.doi; const html = `<span>✍ Thay ca ${esc(tc.nguoi)} · đang làm cho:</span><button type="button" data-d="${esc(tc.goc)}" class="${d === tc.goc ? 'dang' : ''}">${esc(tc.goc)}</button><button type="button" data-d="${esc(tc.doi)}" class="${d === tc.doi ? 'dang' : ''}">${esc(tc.doi)}</button>`;
    let t = cu; if (!t) { t = document.createElement('div'); t.id = 'tcThanh'; t.style.cssText = 'position:sticky;top:0;z-index:30;display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:6px 10px;background:#FFF4D6;border-bottom:1px solid #E3B341;font-size:13px';
      const nd = document.getElementById('noiDung'); if (!nd || !nd.parentNode) return; nd.parentNode.insertBefore(t, nd); }
    if (t.dataset.k !== d + tc.nguoi) { t.dataset.k = d + tc.nguoi; t.innerHTML = html + '<style>#tcThanh button{border:1px solid #c9a33a;background:#fff;border-radius:14px;padding:3px 10px;font:inherit}#tcThanh button.dang{background:#2E6B30;color:#fff;border-color:#2E6B30}</style>';
      t.querySelectorAll('[data-d]').forEach((b) => { b.onclick = () => { sessionStorage.setItem(KC, JSON.stringify({ ngay: hn(), doi: b.dataset.d })); ap(); veNut(); G.bao('Đang làm cho ' + b.dataset.d); G.taiLai && G.taiLai(); }; }); }
  }

  /* quyền mới (thêm quyền người được thay) chỉ có sau khi làm mới phiên với máy chủ: làm một lần mỗi ngày */
  async function lamMoiPhien() {
    const k = 'gl_tc_phien'; if (localStorage.getItem(k) === hn() + S.u.ten) return;
    localStorage.removeItem('gl_sb_mc'); localStorage.setItem(k, hn() + S.u.ten);
    try { if (API.lamMoiNguoiDung) await API.lamMoiNguoiDung(); } catch (e) { /* bỏ qua */ }
  }

  /* ghi thay: đánh dấu dòng ghi khi đang làm cho đội được thay */
  const goi0 = API.goi.bind(API);
  API.goi = function (action, body, ...r) {
    if (tc && S.u && S.u.doi === tc.doi && body && (action === 'ghi' || action === 'ghiNhieu')) {
      const dau = `${S.u.ten} thay ${tc.nguoi}`; const them = (d) => (d && typeof d === 'object' && !Array.isArray(d) ? Object.assign({ 'Ghi thay': dau }, d) : d);
      body = Object.assign({}, body, { dong: Array.isArray(body.dong) ? body.dong.map(them) : them(body.dong) });
    }
    if (tc && S.u && S.u.doi === tc.doi && body && action === 'dinhKy.luu') body = Object.assign({}, body, { ghiChu: [body.ghiChu, `${S.u.ten} ghi thay ${tc.nguoi}`].filter(Boolean).join(' · ') });
    return goi0(action, body, ...r);
  };

  async function chay() { const cu = tc; await tai(); if (tc && !cu) lamMoiPhien(); ap(); veNut(); }
  setInterval(() => { if (S.u && S.u.ten) { ap(); veNut(); if (Date.now() - taiLuc > 10 * 60e3) chay(); } }, 1500);
  window.addEventListener('hashchange', () => setTimeout(() => { ap(); veNut(); }, 50));

  /* 0.28.0 (29/12): đầu ca, cuối ca khi thay ca — thẻ tình trạng 2 đội + nút làm tiếp cho đội kia;
     sáng chưa gửi kế hoạch thì Chốt ngày có nút lập kế hoạch bổ sung (ghi Trễ) để chiều vẫn chốt được */
  let dangVe = false;
  async function theHaiDoi() {
    const h = location.hash; const laDau = /^#\/batdaungay/.test(h); const laCuoi = /^#\/chotngay/.test(h); if (!laDau && !laCuoi) return;
    const m = document.getElementById('noiDung'); if (!m || dangVe) return;
    if (laCuoi && !m.querySelector('.cn-bosung')) { const p = [...m.querySelectorAll('p.mo')].find((x) => /Sáng chưa gửi kế hoạch ngày/.test(x.textContent));
      if (p) p.insertAdjacentHTML('afterend', `<div class="cn-bosung" style="margin-top:6px"><div class="mo">Sáng chưa gửi kế hoạch nên chưa có việc để chốt. Lập kế hoạch bổ sung (ghi là gửi trễ), chọn các việc đội đã làm hôm nay, rồi quay lại đây chốt.</div><a class="nut chinh rong" href="#/batdaungay" style="margin-top:6px">＋ Lập kế hoạch bổ sung cho ${esc(S.u.doi || '')}</a></div>`); }
    if (!tc || !S.u || m.querySelector('.tc-haidoi')) return;
    dangVe = true;
    try {
      const nl = await G.doc('NgayLamViec', { 'Ngày': hn() }).catch(() => []);
      const loai = laDau ? 'Bắt đầu ngày' : 'Chốt ngày'; const ten = laDau ? 'Đầu ca' : 'Cuối ca';
      const tt = (d) => { const r = nl.find((x) => x['Đội'] === d && x['Loại'] === loai); return r ? `✓ đã gửi ${esc(String(r['Giờ']).slice(11, 16))}` : 'chưa gửi'; };
      const khac = S.u.doi === tc.goc ? tc.doi : tc.goc;
      if (m.querySelector('.tc-haidoi') || !/^#\/(batdaungay|chotngay)/.test(location.hash)) return;
      m.insertAdjacentHTML('afterbegin', `<div class="the tc-haidoi" style="background:#FFF8E6;border:1px solid #E3B341"><b>✍ ${ten} 2 đội (thay ca ${esc(tc.nguoi)})</b>
        ${[tc.goc, tc.doi].map((d) => `<div class="hang" style="margin-top:4px"><span class="gian">${d === S.u.doi ? '▶ ' : ''}${esc(d)}</span><span class="mo">${tt(d)}</span></div>`).join('')}
        <button type="button" class="nut rong" data-tcsang="${esc(khac)}" style="margin-top:6px">Chuyển sang làm ${ten.toLowerCase()} cho ${esc(khac)} →</button></div>`);
      const b = m.querySelector('[data-tcsang]'); if (b) b.onclick = () => { sessionStorage.setItem(KC, JSON.stringify({ ngay: hn(), doi: b.dataset.tcsang })); ap(); veNut(); G.bao(`${ten} cho ${b.dataset.tcsang}`); G.taiLai && G.taiLai(); };
    } finally { dangVe = false; }
  }
  new MutationObserver(() => { if (/^#\/(batdaungay|chotngay)/.test(location.hash)) setTimeout(theHaiDoi, 300); }).observe(document.documentElement, { childList: true, subtree: true });

  /* Trưởng bộ phận: đặt tổ trưởng thay ca (Thêm → Tổ trưởng thay ca) */
  G.man.thayca = { ten: 'Tổ trưởng thay ca', bt: '🔁', ic: 'vai_tro', nhom: 'Quản lý', ph: () => !!(G.laAnhVu && G.laAnhVu()), fn: async () => {
    const m = G.khung('Tổ trưởng thay ca', 'Người thay làm được mọi báo cáo trong ngày của đội được thay', '#/them');
    if (!G.laAnhVu()) { m.innerHTML = '<div class="the mo">Chỉ Trưởng bộ phận đặt thay ca.</div>'; return; }
    const ds = (await G.doc('UyQuyen', null, 500).catch(() => [])).filter((x) => x['Phân hệ'] === 'Thay ca').reverse();
    const tt = (S.dm.nguoi || []).filter((x) => x.nhom === 'Tổ trưởng');
    m.innerHTML = `<button class="nut chinh rong" id="tcMoi" style="margin-bottom:12px">＋ Đặt thay ca</button>
      <div class="ds">${ds.map((r) => { const con = String(r['Đến ngày']) >= hn() && r['Đang hiệu lực'] !== 'Không';
        return `<div class="muc"><div class="gian"><b>${esc(r['Người nhận'])} thay ${esc(r['Người được thay'] || '')}</b><div class="mo">${esc(r['Đội'] || '')} · ${G.ngayVN(r['Từ ngày'])} → ${G.ngayVN(r['Đến ngày'])}${r['Lý do'] ? ' · ' + esc(r['Lý do']) : ''}</div></div>${con ? `<button class="nut nho" data-huy="${esc(r['Người nhận'] + '|' + r['Từ ngày'])}">Kết thúc</button>` : '<span class="chip">Đã hết</span>'}</div>`; }).join('') || '<div class="muc mo">Chưa có lần thay ca nào.</div>'}</div>`;
    m.querySelectorAll('[data-huy]').forEach((b) => { b.onclick = () => G.chay(async () => { const [ai, tu] = b.dataset.huy.split('|');
      if (!(await G.xacNhan(`Kết thúc thay ca của ${ai}? Từ giờ ${ai} chỉ làm cho đội mình.`, 'Kết thúc'))) return;
      await API.goi('sua', { bang: 'UyQuyen', khoa: { 'Người nhận': ai, 'Phân hệ': 'Thay ca', 'Từ ngày': tu }, doi: { 'Đang hiệu lực': 'Không', 'Đến ngày': hn() < tu ? tu : hn() } }); G.bao('Đã kết thúc thay ca'); G.taiLai(); }, b); });
    m.querySelector('#tcMoi').onclick = () => G.hop('Đặt tổ trưởng thay ca', '<div id="f"></div><button class="nut chinh rong" id="l">Lưu</button>', (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'ai', nhan: 'Người thay', loai: 'chips', ds: tt.map((x) => x.ten), bb: true }, { k: 'cho', nhan: 'Thay cho', loai: 'chips', ds: tt.map((x) => x.ten), bb: true },
        { k: 'tu', nhan: 'Từ ngày', loai: 'ngay', gt: hn(), bb: true }, { k: 'den', nhan: 'Đến ngày', loai: 'ngay', gt: hn(), bb: true }, { k: 'ly', nhan: 'Lý do', loai: 'chu', goiY: 'Ví dụ: Trường nghỉ phép' }]);
      o.querySelector('#l').onclick = (e) => G.chay(async () => { const v = lay();
        if (v.ai === v.cho) throw new Error('Người thay và người được thay phải khác nhau'); if (v.den < v.tu) throw new Error('Ngày kết thúc trước ngày bắt đầu');
        const doi = tenDoi(v.cho); if (!doi) throw new Error('Không rõ đội của ' + v.cho);
        await API.goi('ghi', { bang: 'UyQuyen', dong: { 'Người ủy quyền': S.u.ten, 'Người nhận': v.ai, 'Phân hệ': 'Thay ca', 'Cấp': 'Ghi', 'Từ ngày': v.tu, 'Đến ngày': v.den, 'Lý do': v.ly || '', 'Đang hiệu lực': 'Có', 'Người được thay': v.cho, 'Đội': doi } });
        dong(); G.bao(`Đã đặt ${v.ai} thay ${v.cho} (${doi})`); G.taiLai(); }, e.target);
    });
  } };
})();
