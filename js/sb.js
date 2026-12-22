/* GreenLog 0.7 · Supabase (GĐ2). Nạp TRƯỚC mọi tệp của app, không đổi giao diện hay thao tác.
   - Máy chủ báo đã chuyển chính thức (sb.phien → chinhThuc) thì: đọc thẳng Supabase Singapore; ghi/sửa/xóa/hoàn tác thẳng Supabase;
     ảnh mới gửi riêng từng ảnh lên Google Drive (song song) rồi mới ghi dòng; mở app dùng danh mục lần trước trên máy (máy chủ cập nhật ngầm).
   - Chưa chuyển hoặc không xác định được: gửi y như cũ cho máy chủ (máy chủ tự quyết lưu ở đâu).
   - Mất mạng: lỗi mạng được trả nguyên cho hàng đợi của app (tự gửi lại, chống trùng bằng mã lệnh). */
(function () {
  const SB_URL = 'https://dnbnxawaoivzqmzscmuu.supabase.co';
  const SB_PUB = 'sb_publishable_zTia01m48Z_PjQQu55TXKg_SUGJkC4R'; // khóa công khai
  const f0 = window.fetch.bind(window);
  const LSg = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const LSs = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bộ nhớ đầy: bỏ qua */ } };
  const DO = window.__sbDo = []; const ghiDo = (loai, ms, them) => { DO.push(Object.assign({ loai, ms: Math.round(ms), luc: Date.now() }, them || {})); if (DO.length > 300) DO.shift(); };
  const traVe = (o) => new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } });
  const goiMay = (api, b) => f0(api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b) }).then((r) => r.json());
  async function rpc(ham, body) {
    const t = performance.now();
    const r = await f0(SB_URL + '/rest/v1/rpc/' + ham, { method: 'POST', headers: { apikey: SB_PUB, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => null); ghiDo('supabase:' + ham, performance.now() - t, { ok: r.ok });
    if (!r.ok) throw Object.assign(new Error((j && j.message) || ('Supabase ' + r.status)), { sb: true, ma: r.status });
    return j;
  }
  /* chế độ: hỏi máy chủ (không chặn màn hình), nhớ tới khi phiên Supabase hết hạn */
  let CHE_DO = LSg('gl_sb_mc'); let dangHoi = null;
  const chinhThuc = () => !!(CHE_DO && CHE_DO.chinhThuc && CHE_DO.het > Date.now());
  function hoiCheDo(api, token) {
    if (dangHoi || (CHE_DO && CHE_DO.het > Date.now())) return dangHoi || Promise.resolve();
    return (dangHoi = goiMay(api, { action: 'sb.phien', token }).then((j) => {
      CHE_DO = { chinhThuc: !!(j.ok && j.data && j.data.chinhThuc), het: Date.now() + (j.ok ? 3.5 * 3600e3 : 600e3) }; LSs('gl_sb_mc', CHE_DO);
    }).catch(() => {}).finally(() => { dangHoi = null; }));
  }
  async function damBaoPhien(api, token) {
    const j = await goiMay(api, { action: 'sb.phien', token });
    if (!j.ok) throw Object.assign(new Error(j.loi || 'HET_PHIEN'), { sb: true });
    CHE_DO = { chinhThuc: !!j.data.chinhThuc, het: Date.now() + 3.5 * 3600e3 }; LSs('gl_sb_mc', CHE_DO);
  }
  /* sắp cột đúng thứ tự cũ (jsonb của Supabase tự xếp lại khóa) — cột lạ để sau, giữ nguyên */
  function sapCot(bang, r) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) return r;
    const f = (window.GL_SB_SAU || {})[bang]; // nâng cấp 11: đọc số cũ theo cấu hình (vd giờ máy Kubota), không sửa dữ liệu gốc
    const c = (window.GL_SB_COT || {})[bang]; if (!c) return f ? f(r) : r;
    const o = {}; c.forEach((k) => { if (k in r) o[k] = r[k]; }); Object.keys(r).forEach((k) => { if (!(k in o)) o[k] = r[k]; }); return f ? f(o) : o;
  }
  function sapKetQua(ham, body, d) {
    if (ham === 'gl_doc_nhieu' && d && typeof d === 'object') { (body.p_ds || []).forEach((x) => { const t = x.ten || x.bang; if (Array.isArray(d[t])) d[t] = d[t].map((r) => sapCot(x.bang, r)); }); return d; }
    if (ham === 'gl_ghi' && d && d.data) d.data = Array.isArray(d.data) ? d.data.map((r) => sapCot(body.p_bang, r)) : sapCot(body.p_bang, d.data);
    return d;
  }
  async function goiSB(api, token, ham, body) {
    try {
      let d; try { d = await rpc(ham, body); } catch (e) { if (e.message !== 'HET_PHIEN') throw e; await damBaoPhien(api, token); d = await rpc(ham, body); }
      d = sapKetQua(ham, body, d);
      return traVe(ham === 'gl_doc_nhieu' ? { ok: true, data: d } : Object.assign({ ok: true }, d));
    } catch (e) { if (!e.sb) throw e; return traVe({ ok: false, loi: e.message }); }
  }
  /* ảnh mới: gửi riêng từng ảnh (4 ảnh cùng lúc) lên Drive, thay bằng mã ảnh */
  /* 22/12: một lần ghi phun/bón nhiều vị trí gọi "ghi" từng dòng → trước đây mỗi dòng tải lại cùng bộ ảnh (130 vị trí × 5 ảnh = 650 file).
     Nhớ ảnh đã tải trong 30 phút: cùng một ảnh (cùng nội dung) chỉ tải lên Drive một lần, các dòng sau dùng lại mã ảnh. */
  const ANH_DA_TAI = new Map(); const ANH_LUC = new Map();
  const donAnhCu = () => { const t = Date.now(); for (const [k, v] of ANH_LUC) if (t - v > 30 * 60000) { ANH_LUC.delete(k); ANH_DA_TAI.delete(k); } };
  async function taiAnh(api, token, obj, loai, chung) { /* 15/12: chung = Map dùng chung cho cả lần ghi nhiều dòng → một ảnh gắn cho nhiều người chỉ tải lên một lần */
    donAnhCu(); chung = chung || ANH_DA_TAI;
    const ds = []; const gom = (v) => { if (typeof v === 'string' && /^data:image/.test(v)) ds.push(v); };
    Object.keys(obj || {}).forEach((k) => { const v = obj[k]; if (Array.isArray(v)) v.forEach(gom); else if (typeof v === 'string' && v.indexOf('data:image') >= 0) v.split(' | ').forEach(gom); });
    if (!ds.length) return obj;
    const ma = chung || new Map(); let i = 0;
    const tho = async () => { while (i < ds.length) { const x = ds[i++]; if (ma.has(x)) { while (ma.has(x) && ma.get(x) === null) await new Promise((r) => setTimeout(r, 150)); if (ma.has(x)) continue; } ma.set(x, null);
      const j = await goiMay(api, { action: 'anh.luu', token, anh: [x], loai }); if (!j.ok) { ma.delete(x); throw Object.assign(new Error(j.loi || 'Không lưu được ảnh'), { sb: true }); } ma.set(x, j.data[0]); if (ma === ANH_DA_TAI) ANH_LUC.set(x, Date.now()); } };
    await Promise.all([tho(), tho(), tho(), tho()]);
    const doi = (v) => (typeof v === 'string' && ma.has(v) ? ma.get(v) : v);
    const out = {}; Object.keys(obj).forEach((k) => { const v = obj[k];
      out[k] = Array.isArray(v) ? v.map(doi) : (typeof v === 'string' && v.indexOf('data:image') >= 0 ? v.split(' | ').map(doi).join(' | ') : v); });
    return out;
  }
  async function ghiNhanh(api, b) {
    const cid = b.cid || null; const tk = b.token;
    try {
      if (b.action === 'ghi') return await goiSB(api, tk, 'gl_ghi', { p_phien: tk, p_bang: b.bang, p_dong: await taiAnh(api, tk, b.dong, b.bang), p_nhieu: false, p_thay: null, p_cid: cid });
      if (b.action === 'ghiNhieu') { const ds = []; const chungAnh = new Map(); for (const x of b.dong || []) ds.push(await taiAnh(api, tk, x, b.bang, chungAnh));
        return await goiSB(api, tk, 'gl_ghi', { p_phien: tk, p_bang: b.bang, p_dong: ds, p_nhieu: true, p_thay: b.thay || null, p_cid: cid }); }
      if (b.action === 'sua') return await goiSB(api, tk, 'gl_sua', { p_phien: tk, p_bang: b.bang, p_khoa: b.khoa, p_doi: await taiAnh(api, tk, b.doi, b.bang), p_ly_do: b.lyDo || null, p_cid: cid });
      if (b.action === 'xoa') return await goiSB(api, tk, 'gl_xoa', { p_phien: tk, p_bang: b.bang, p_khoa: b.khoa, p_cid: cid });
      if (b.action === 'hoanTac' && /^SB:/.test(b.ma || '')) return await goiSB(api, tk, 'gl_hoan_tac', { p_phien: tk, p_ma: b.ma });
    } catch (e) { if (!e.sb) throw e; return traVe({ ok: false, loi: e.message }); }
    return null;
  }
  /* mở app nhanh: danh mục + thông tin tài khoản lần trước trên máy, máy chủ cập nhật ngầm */
  async function bamNgan(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join(''); }
  async function khoiDongNhanh(api, o, b) {
    const k = 'gl_kd_' + await bamNgan(b.token || ''); const cu = LSg(k);
    const guiB = Object.assign({}, b); if (cu) delete guiB.bam;
    const lamMoi = f0(api, Object.assign({}, o, { body: JSON.stringify(guiB) })).then((r) => r.json()).then((j) => {
      if (j && j.ok && j.data) { try { Object.keys(localStorage).filter((x) => x.indexOf('gl_kd_') === 0 && x !== k).forEach((x) => localStorage.removeItem(x)); } catch (e) { /* */ }
        LSs(k, { luc: Date.now(), data: j.data, bam: j.bam }); }
      return j; });
    if (cu && cu.data && !b.moi) { lamMoi.catch(() => {}); return traVe({ ok: true, data: cu.data, bam: cu.bam }); } // moi: làm mới danh mục → chờ bản mới
    return traVe(await lamMoi);
  }
  /* cho các màn chỉ có trên Supabase (lịch sử thay đổi…) */
  window.GL_SB = {
    san: () => chinhThuc(),
    goi: async (ham, body) => {
      const api = window.GL_CONFIG && window.GL_CONFIG.API_URL; const token = LSg('gl_token');
      if (!token) throw new Error('Chưa đăng nhập');
      const b = Object.assign({ p_phien: token }, body || {});
      try { return await rpc(ham, b); } catch (e) { if (e.message !== 'HET_PHIEN') throw e; await damBaoPhien(api, token); return rpc(ham, b); }
    },
  };
  window.fetch = async function (url, o) {
    const api = window.GL_CONFIG && window.GL_CONFIG.API_URL;
    if (!(api && url === api && o && String(o.method).toUpperCase() === 'POST' && typeof o.body === 'string')) return f0(url, o);
    let b; try { b = JSON.parse(o.body); } catch (e) { return f0(url, o); }
    if (!b.token || b.action === 'dangNhap' || b.action === 'sb.phien') return f0(url, o);
    hoiCheDo(api, b.token);
    if (!chinhThuc()) return f0(url, o); // chưa chuyển: y như cũ
    const t = performance.now();
    if (b.action === 'khoiDong') { const r = await khoiDongNhanh(api, o, b); ghiDo('khoiDong', performance.now() - t); return r; }
    if (b.action === 'docNhieu') { const r = await goiSB(api, b.token, 'gl_doc_nhieu', { p_phien: b.token, p_ds: b.ds }); ghiDo('doc', performance.now() - t); return r; }
    const r = await ghiNhanh(api, b); if (r) { ghiDo('ghi:' + b.action, performance.now() - t); return r; }
    return f0(url, o); // lệnh nghiệp vụ khác: máy chủ xử lý (máy chủ lưu Supabase)
  };
})();
