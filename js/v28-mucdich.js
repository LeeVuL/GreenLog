/* GreenLog 0.27.4 · Mục đích phun (phun thuốc cỏ DV04, cây bụi DV05, cây bóng mát DV06) — anh chốt 28/12/2026
   - Chọn nhanh, chọn được nhiều: Phòng bệnh · Phòng sâu · Trị bệnh · Trị sâu · Khác.
   - Cập nhật mọi vị trí: đã phun khác mục đích → ghi luôn; trùng mục đích trong kỳ → hỏi một lần cho cả nhóm (Tiếp tục / Bỏ).
   - Tỷ lệ hoàn thành vẫn theo vị trí (tổng 263); xem chi tiết từng mục đích ở màn việc định kỳ. */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API) return; const S = G.S; const { esc } = G;
  const MD = ['Phòng bệnh', 'Phòng sâu', 'Trị bệnh', 'Trị sâu', 'Khác'];
  const PHUN = ['DV04', 'DV05', 'DV06'];
  const mdCua = (r) => (window.mdTick_ ? window.mdTick_(r) : String(r['Mục đích phun'] || '').split(/\s*[,|]\s*/).filter(Boolean));
  let mdGhi = null; // 0.27.8: mục đích của lần lưu vị trí vừa xong, chỉ dùng cho nhật ký thuốc đi kèm
  let nho = null; // mục đích vừa chọn (dùng lại trong 5 phút cho cùng một lần lưu: nhật ký phun rồi tick vị trí)
  G.MD_PHUN = MD;
  const hoi2 = (cau, nutOk, nutBo) => new Promise((ok) => { let da = false;
    G.hop('Vị trí đã phun cùng mục đích', `<p>${esc(cau)}</p><div class="nhom-nut"><button class="nut" data-k="0">${esc(nutBo)}</button><button class="nut chinh" data-k="1">${esc(nutOk)}</button></div>`, (o, dong) => {
      o.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { da = true; dong(); ok(b.dataset.k === '1'); }; });
      new MutationObserver((_, ob) => { if (!o.isConnected) { ob.disconnect(); if (!da) ok(false); } }).observe(document.body, { childList: true, subtree: true }); }); });

  /* hộp chọn nhanh, chọn nhiều */
  G.chonMucDich = (tieuDe, opt) => new Promise((ok) => {
    const chon = new Set(opt && opt.chon ? opt.chon : opt && opt.trong ? [] : nho && Date.now() - nho.t < 5 * 60e3 ? nho.ds : []); let xong = false;
    G.hop(tieuDe || '🎯 Mục đích phun', `<p class="mo" style="margin-top:0">Chọn một hoặc nhiều (pha chung một bình thì chọn cả hai).</p>
      <div class="chon boc" id="mdp">${MD.map((m) => `<button type="button" data-m="${esc(m)}">${esc(m)}</button>`).join('')}</div>
      <button class="nut chinh rong" id="mdOk" style="margin-top:12px">Xong</button>`, (o, dong) => {
      const ve = () => o.querySelectorAll('[data-m]').forEach((b) => b.classList.toggle('dang', chon.has(b.dataset.m)));
      o.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { const m = b.dataset.m; if (chon.has(m)) chon.delete(m); else chon.add(m); ve(); }; });
      o.querySelector('#mdOk').onclick = () => { if (!chon.size) return G.bao('Chọn ít nhất 1 mục đích', true); xong = true; const ds = MD.filter((m) => chon.has(m)); nho = { ds, t: Date.now() }; dong(); ok(ds); };
      ve();
      new MutationObserver((_, ob) => { if (!o.isConnected) { ob.disconnect(); if (!xong) ok(null); } }).observe(document.body, { childList: true, subtree: true });
    });
  });
  const layMD = async () => { if (nho && Date.now() - nho.t < 5 * 60e3) return nho.ds; return G.chonMucDich(); };

  /* nhật ký phun thuốc: hỏi mục đích trước khi ghi, lưu vào cột Mục đích */
  const ghi0 = G.ghiPhanThuoc;
  if (ghi0) G.ghiPhanThuoc = async (pb, ...a) => {
    if (pb && !pb.ko && !pb.bon && (pb.loai || 'Phun thuốc') === 'Phun thuốc' && !pb.mucDich) {
      const ds = mdGhi && Date.now() - mdGhi.t < 2 * 60e3 ? mdGhi.ds : await layMD(); mdGhi = null; if (!ds) throw new Error('Chưa chọn mục đích phun');
      pb.mucDich = ds.join(', ');
    }
    return ghi0(pb, ...a);
  };

  /* tick vị trí phun: gắn mục đích; vị trí đã phun trùng mục đích trong kỳ → hỏi lại một lần */
  const goi0 = API.goi.bind(API);
  API.goi = async function (action, body, ...r) {
    if (action !== 'dinhKy.luu' || !body || !PHUN.includes(body.viec) || body.trangThai === 'Đang làm' || !Array.isArray(body.ds) || body._mdXong) return goi0(action, body, ...r);
    let cu = []; try { cu = await G.doc('TickDinhKy', { 'Kỳ': S.dm.ky.ten, 'Mã việc': body.viec }); } catch (e) { cu = []; }
    /* 0.27.8: vị trí giao từ kế hoạch sáng đã có mục đích → dùng luôn, không hỏi lại */
    let mdSang = '';
    if (!body.mucDich) { const vts = new Set(body.ds.map((x) => x.vt)); const dang = cu.filter((t) => t['Trạng thái'] === 'Đang làm' && vts.has(t['Mã vị trí']));
      const cac = [...new Set(dang.map((t) => t['Mục đích phun'] || ''))]; if (dang.length && new Set(dang.map((t) => t['Mã vị trí'])).size === vts.size && cac.length === 1 && cac[0]) mdSang = cac[0]; }
    const ds0 = body.mucDich ? String(body.mucDich).split(/\s*,\s*/) : mdSang ? mdSang.split(/\s*,\s*/) : await layMD();
    if (!ds0 || !ds0.length) throw new Error('Chưa chọn mục đích phun');
    const md = ds0.join(', ');
    mdGhi = { ds: ds0, t: Date.now() }; // nhật ký thuốc ghi ngay sau lần lưu này dùng cùng mục đích, không hỏi lại
    const xong = cu.filter((t) => (t['Trạng thái'] || 'Xong') === 'Xong');
    const trung = []; let lanCuoi = '';
    const ds = body.ds.map((x) => {
      const truoc = xong.filter((t) => t['Mã vị trí'] === x.vt); if (!truoc.length) return Object.assign({}, x, { md });
      const daMD = new Set(truoc.flatMap(mdCua)); const tr = ds0.filter((m) => daMD.has(m));
      if (tr.length && !x.lyDo) { trung.push({ x, tr }); truoc.forEach((t) => { const n = String(t['Ngày xong'] || t['Ngày'] || '').slice(0, 10); if (n > lanCuoi) lanCuoi = n; }); return null; }
      return Object.assign({}, x, { md, lyDo: x.lyDo || ('Phun ' + md.toLowerCase()) });
    });
    let giu = ds.filter(Boolean);
    if (trung.length) {
      const mds = [...new Set(trung.flatMap((t) => t.tr))].join(', ').toLowerCase();
      const ten = trung.slice(0, 8).map((t) => G.tenVT ? G.tenVT(t.x.vt) : t.x.vt).join(', ') + (trung.length > 8 ? '…' : '');
      const ok = await hoi2(`${trung.length} vị trí đã phun ${mds} trong kỳ${lanCuoi ? ` (lần gần nhất ${G.ngayVN(lanCuoi).slice(0, 5)})` : ''}: ${ten}. Tiếp tục ghi?`, `Tiếp tục cả ${trung.length}`, `Bỏ ${trung.length} vị trí này`);
      if (ok) giu = giu.concat(trung.map((t) => Object.assign({}, t.x, { md, lyDo: 'Phun lại cùng mục đích (' + md.toLowerCase() + ')' })));
    }
    if (!giu.length) { G.bao('Không có vị trí nào được ghi thêm'); return { ok: true, boQua: true }; }
    return goi0(action, Object.assign({}, body, { ds: giu, mucDich: md, _mdXong: true }), ...r);
  };

  /* màn việc định kỳ phun: không hỏi "làm thêm vì" khi chọn vị trí đã xong (app tự xử lý theo mục đích lúc lưu) */
  const luoi0 = G.luoiVT;
  if (luoi0) G.luoiVT = (goc, opt) => { if (opt && /^#\/dinhky\/DV0[456]\b/.test(location.hash) && opt.st && opt.st.tt !== 'Đang làm') opt = Object.assign({}, opt, { hoiLyDo: false, chonCaXong: true }); return luoi0(goc, opt); };

  /* chi tiết hoàn thành theo mục đích ngay dưới thanh tiến độ */
  let dangTai = false;
  new MutationObserver(() => {
    const m = /^#\/dinhky\/(DV0[456])\b/.exec(location.hash); if (!m || dangTai) return;
    const b = document.querySelector('#noiDung .bang-viec .gian'); if (!b || b.querySelector('.md-phun')) return;
    dangTai = true; const ma = m[1];
    G.doc('TickDinhKy', { 'Kỳ': S.dm.ky.ten, 'Mã việc': ma }).then((t) => {
      const o = {}; t.filter((r) => (r['Trạng thái'] || 'Xong') === 'Xong').forEach((r) => { const ds = mdCua(r); (ds.length ? ds : ['Chưa ghi mục đích']).forEach((k) => { (o[k] = o[k] || new Set()).add(r['Mã vị trí']); }); });
      const thu = MD.concat(['Chưa ghi mục đích']).filter((k) => o[k]);
      if (!b.isConnected || b.querySelector('.md-phun')) return;
      b.insertAdjacentHTML('beforeend', `<small class="md-phun" style="display:block;margin-top:4px">${thu.length ? thu.map((k) => `${esc(k)} <b>${o[k].size}</b>`).join(' · ') : 'Chưa có lượt phun trong kỳ'}</small>`);
    }).catch(() => {}).finally(() => { dangTai = false; });
  }).observe(document.body, { childList: true, subtree: true });
})();
