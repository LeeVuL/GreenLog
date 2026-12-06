/* GreenLog · Bản thử Supabase (GĐ2). Nạp TRƯỚC mọi tệp của app, không sửa mã app:
   1) Tách bộ nhớ: localStorage gl_* → glsb_*, IndexedDB 'greenlog' → 'greenlog_sb' (hàng đợi bản thử không bao giờ gửi vào bản chính thức).
   2) Đọc dữ liệu (docNhieu) đi thẳng tới Supabase Singapore bằng phiên đăng nhập; lần đầu máy chủ đăng ký phiên (chỉ gửi mã băm).
   3) Mọi lệnh khác vẫn qua máy chủ cũ nhưng kèm kho:'sb' → máy chủ ghi vào Supabase, không đụng Google Sheet vận hành, không gửi thông báo.
   4) Đo thời gian thật của từng thao tác: window.__sbDo (xem ở #/sbdo). */
(function () {
  const SB_URL = 'https://dnbnxawaoivzqmzscmuu.supabase.co';
  const SB_PUB = 'sb_publishable_zTia01m48Z_PjQQu55TXKg_SUGJkC4R'; // khóa công khai
  const P = Storage.prototype; const g0 = P.getItem, s0 = P.setItem, r0 = P.removeItem;
  const doiTen = (k) => (typeof k === 'string' && k.indexOf('gl_') === 0 ? 'glsb_' + k.slice(3) : k);
  P.getItem = function (k) { return g0.call(this, doiTen(k)); };
  P.setItem = function (k, v) { return s0.call(this, doiTen(k), v); };
  P.removeItem = function (k) { return r0.call(this, doiTen(k)); };
  try { // lần đầu: dùng luôn đăng nhập của bản chính thức (cùng tài khoản), chế độ thật
    if (!g0.call(localStorage, 'glsb_token') && g0.call(localStorage, 'gl_token')) { s0.call(localStorage, 'glsb_token', g0.call(localStorage, 'gl_token')); s0.call(localStorage, 'glsb_che_do', '"that"'); }
  } catch (e) { /* bỏ qua */ }
  const IDB = IDBFactory.prototype; const o0 = IDB.open;
  IDB.open = function (ten, v) { return o0.call(this, ten === 'greenlog' ? 'greenlog_sb' : ten, v); };

  const DO = window.__sbDo = []; const ghiDo = (loai, ms, them) => { DO.push(Object.assign({ loai, ms: Math.round(ms), luc: Date.now() }, them || {})); if (DO.length > 500) DO.shift(); };
  const f0 = window.fetch.bind(window);
  async function rpc(ham, body) {
    const t = performance.now();
    const r = await f0(SB_URL + '/rest/v1/rpc/' + ham, { method: 'POST', headers: { apikey: SB_PUB, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => null); ghiDo('supabase:' + ham, performance.now() - t, { ok: r.ok });
    if (!r.ok) throw Object.assign(new Error((j && j.message) || ('Supabase ' + r.status)), { sb: true });
    return j;
  }
  async function damBaoPhien(api, token) {
    const r = await f0(api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'sb.phien', token, kho: 'sb' }) });
    const j = await r.json(); if (!j.ok) throw Object.assign(new Error(j.loi || 'Không đăng ký được phiên'), { sb: true });
  }
  const coAnhMoi = (x) => /data:image/.test(JSON.stringify(x || ''));
  function ghiNhanh(b) {
    const cid = b.cid || null;
    if (b.action === 'ghi' && !coAnhMoi(b.dong)) return ['gl_ghi', { p_phien: b.token, p_bang: b.bang, p_dong: b.dong, p_nhieu: false, p_thay: null, p_cid: cid }];
    if (b.action === 'ghiNhieu' && !coAnhMoi(b.dong)) return ['gl_ghi', { p_phien: b.token, p_bang: b.bang, p_dong: b.dong, p_nhieu: true, p_thay: b.thay || null, p_cid: cid }];
    if (b.action === 'sua' && !coAnhMoi(b.doi)) return ['gl_sua', { p_phien: b.token, p_bang: b.bang, p_khoa: b.khoa, p_doi: b.doi, p_ly_do: b.lyDo || null, p_cid: cid }];
    if (b.action === 'xoa') return ['gl_xoa', { p_phien: b.token, p_bang: b.bang, p_khoa: b.khoa, p_cid: cid }];
    if (b.action === 'hoanTac' && /^SB:/.test(b.ma || '')) return ['gl_hoan_tac', { p_phien: b.token, p_ma: b.ma }];
    return null;
  }
  async function goiSB(api, token, ham, body) {
    try {
      let d; try { d = await rpc(ham, body); } catch (e) { if (e.message !== 'HET_PHIEN') throw e; await damBaoPhien(api, token); d = await rpc(ham, body); }
      return traVe(Object.assign({ ok: true }, d));
    } catch (e) { if (!e.sb) throw e; return traVe({ ok: false, loi: e.message }); }
  }
  /* Mở app nhanh (local-first): danh mục + thông tin người dùng lần trước giữ trên máy → hiện ngay;
     máy chủ cập nhật ngầm, lần mở sau dùng bản mới. Quyền vẫn do máy chủ/Supabase kiểm khi đọc ghi. */
  async function bamNgan(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join(''); }
  async function khoiDongNhanh(api, o, b) {
    const k = 'glsb_kd_' + await bamNgan(b.token || ''); let cu = null; try { cu = JSON.parse(g0.call(localStorage, k) || 'null'); } catch (e) { cu = null; }
    const guiB = Object.assign({}, b, { kho: 'sb' }); if (cu) delete guiB.bam;
    const lamMoi = f0(api, Object.assign({}, o, { body: JSON.stringify(guiB) })).then((r) => r.json()).then((j) => {
      if (j && j.ok && j.data) { try { Object.keys(localStorage).filter((x) => x.indexOf('glsb_kd_') === 0 && x !== k).forEach((x) => r0.call(localStorage, x));
        s0.call(localStorage, k, JSON.stringify({ luc: Date.now(), data: j.data, bam: j.bam })); } catch (e) { /* bộ nhớ đầy: bỏ qua */ } }
      return j; });
    if (cu && cu.data) { lamMoi.catch(() => {}); return { tuMay: true, res: traVe({ ok: true, data: cu.data, bam: cu.bam }) }; }
    return { tuMay: false, res: traVe(await lamMoi) };
  }
  const traVe = (o) => new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } });
  async function docSB(api, b) {
    try {
      let d; try { d = await rpc('gl_doc_nhieu', { p_phien: b.token, p_ds: b.ds }); }
      catch (e) { if (e.message !== 'HET_PHIEN') throw e; await damBaoPhien(api, b.token); d = await rpc('gl_doc_nhieu', { p_phien: b.token, p_ds: b.ds }); }
      return traVe({ ok: true, data: d });
    } catch (e) { if (!e.sb) throw e; return traVe({ ok: false, loi: e.message }); } // lỗi mạng: để app tự thử lại như cũ
  }
  /* An toàn: chỉ chạy khi máy chủ đã có chế độ Supabase (lệnh sb.phien). Máy chủ cũ không hiểu kho:'sb' sẽ ghi vào Sheet thật →
     khi đó chặn MỌI lệnh, không gửi gì đi. */
  let SAN = null; const CHUA_BAT = 'Bản thử Supabase chưa bật trên máy chủ (đang chờ duyệt cập nhật). Bản thử không gửi gì để bảo vệ dữ liệu thật.';
  // kết quả kiểm tra giữ 12 giờ trên máy (cùng hạn phiên Supabase) → mở app không phải chờ máy chủ
  const kiemMayChu = (api, token) => {
    if (SAN) return SAN;
    try { const x = JSON.parse(g0.call(localStorage, 'glsb_mc_ok') || 'null'); if (x && x.het > Date.now()) return (SAN = Promise.resolve(true)); } catch (e) { /* bỏ qua */ }
    return (SAN = f0(api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'sb.phien', token, kho: 'sb' }) })
      .then((r) => r.json()).then((j) => { if (!j.ok && /Không có chức năng|chưa được cài/.test(j.loi || '')) { baoChan(); return false; }
        if (j.ok) try { s0.call(localStorage, 'glsb_mc_ok', JSON.stringify({ het: Date.now() + 11 * 3600e3 })); } catch (e) { /* bỏ qua */ }
        return true; }, (e) => { SAN = null; throw e; }));
  };
  function baoChan() { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(30,10,60,.92);color:#fff;display:flex;align-items:center;justify-content:center;padding:24px;font:600 16px system-ui;text-align:center';
    d.textContent = CHUA_BAT; (document.body || document.documentElement).appendChild(d); }
  window.fetch = async function (url, o) {
    const api = window.GL_CONFIG && window.GL_CONFIG.API_URL;
    if (api && url === api && o && String(o.method).toUpperCase() === 'POST' && typeof o.body === 'string') {
      let b; try { b = JSON.parse(o.body); } catch (e) { return f0(url, o); }
      if (b.action !== 'dangNhap' && b.token && !(await kiemMayChu(api, b.token))) return traVe({ ok: false, loi: CHUA_BAT });
      if (b.action !== 'dangNhap' && !b.token) return traVe({ ok: false, loi: CHUA_BAT });
      b.kho = 'sb'; const t = performance.now();
      if (b.action === 'docNhieu') { const r = await docSB(api, b); ghiDo('doc:' + (b.ds || []).map((x) => x.bang).join('+'), performance.now() - t); return r; }
      if (b.action === 'khoiDong') { const r = await khoiDongNhanh(api, o, b); ghiDo('khoiDong' + (r.tuMay ? ':may' : ':may-chu'), performance.now() - t); return r.res; }
      const nhanh = ghiNhanh(b); // ghi chung không kèm ảnh mới → thẳng Supabase (ảnh mới vẫn qua máy chủ để lưu Google Drive)
      if (nhanh) { const r = await goiSB(api, b.token, nhanh[0], nhanh[1]); ghiDo('ghi:' + b.action + ':' + (b.bang || ''), performance.now() - t); return r; }
      const r = await f0(url, Object.assign({}, o, { body: JSON.stringify(b) })); ghiDo('may-chu:' + b.action, performance.now() - t); return r;
    }
    return f0(url, o);
  };
  /* dải nhận biết bản thử */
  document.addEventListener('DOMContentLoaded', () => {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#5b21b6;color:#fff;font:600 11px system-ui;text-align:center;padding:2px 4px;pointer-events:none;opacity:.9';
    d.textContent = 'BẢN THỬ SUPABASE · dữ liệu thử, không ảnh hưởng bản chính thức'; document.body.appendChild(d);
  });
})();
