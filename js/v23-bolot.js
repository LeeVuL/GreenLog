/* GreenLog 0.23.5 · BỎ HOÀN THÀNH CẢ LƯỢT (chỉ Trưởng bộ phận)
   Trên màn việc định kỳ: liệt kê các lượt đánh dấu Xong trong kỳ, gom theo ngày · người · giờ · cụm, chọn lượt nào thì bỏ cả lượt.
   Không xóa dữ liệu: dòng chuyển "Đã bỏ", ghi chú ai bỏ, lúc nào, lý do — giống nút Bỏ hoàn thành từng vị trí. */
(function () {
  const API = window.GL_API; const G = window.GL; if (!API || !G) return; const S = G.S; const { esc, chay, bao } = G;
  const laTBP = () => !!(G.laAnhVu && G.laAnhVu());
  const cumCua = (ma) => { const v = (S.dm.vitri || []).find((x) => x.ma === ma); return v ? v.cum : ''; };
  const gio = (r) => String(r['Giờ tick'] || '').slice(11, 16);

  async function moBoLuot(maViec) {
    const ky = S.dm.ky; const tenV = G.dvTen(maViec);
    const rows = (await API.goi('docNhieu', { ds: [{ bang: 'TickDinhKy', loc: { 'Mã việc': maViec, 'Kỳ': ky.ten }, gioiHan: 5000, moi: true }] })).TickDinhKy || [];
    const xong = rows.filter((r) => (r['Trạng thái'] || 'Xong') === 'Xong');
    const vtTen = {}; try { (G.dsVT(maViec) || []).forEach((v) => { vtTen[v.ma] = v; }); } catch (e) { /* bỏ qua */ }
    const cum = (ma) => (vtTen[ma] && vtTen[ma].cum) || cumCua(ma) || 'Khác';
    const tongCum = {}; Object.values(vtTen).forEach((v) => { tongCum[v.cum] = (tongCum[v.cum] || 0) + 1; });
    /* lượt = cùng ngày, cùng người, cùng phút, cùng cụm, cùng nguồn (tay hay theo kế hoạch ngày) */
    const luot = {}; xong.forEach((r) => { const nguon = /Giao trong kế hoạch ngày/.test(r['Ghi chú'] || '') ? 'theo kế hoạch ngày' : 'đánh dấu tay';
      const k = [r['Ngày'], r['Người tick'] || '', gio(r), cum(r['Mã vị trí']), nguon].join('|'); (luot[k] = luot[k] || { k, ngay: r['Ngày'], nguoi: r['Người tick'] || '', gio: gio(r), cum: cum(r['Mã vị trí']), nguon, ds: [] }).ds.push(r); });
    const ds = Object.values(luot).sort((a, b) => (b.ngay + b.gio).localeCompare(a.ngay + a.gio));
    const chon = new Set();
    G.hop('🧹 Bỏ hoàn thành theo lượt · ' + tenV, `<p class="mo" style="margin-top:0">Kỳ ${esc(ky.ten)} · ${xong.length} vị trí đang Xong. Chọn lượt đánh dấu sai rồi bấm bỏ. Không xóa dữ liệu: vị trí trở về Chưa làm, app ghi ai bỏ, lúc nào.</p>
      <div class="nhom-nut" style="margin-bottom:6px"><button class="nut nho" id="chonCa">Chọn cả cụm (lượt ≥ 80% cụm)</button><button class="nut nho" id="boChon">Bỏ chọn</button></div>
      <div id="dsL" style="max-height:52vh;overflow:auto">${ds.map((l, i) => { const ca = tongCum[l.cum] && l.ds.length >= tongCum[l.cum] * 0.8;
        return `<label class="hang" style="padding:7px 0;border-bottom:1px solid var(--vien2,#E7ECE6);gap:8px;align-items:flex-start"><input type="checkbox" data-i="${i}" style="margin-top:4px"><span class="gian"><b>${esc(l.cum)}: ${l.ds.length} vị trí</b>${ca ? ' <span class="chip cam">cả cụm</span>' : ''}<br><span class="mo">${esc(G.ngayVN(l.ngay).slice(0, 5))} ${esc(l.gio)} · ${esc(l.nguoi)} · ${esc(l.nguon)}${l.ds.some((r) => r['Ảnh'] && String(r['Ảnh']).length > 2) ? ' · 📷' : ' · không ảnh'}</span></span></label>`; }).join('') || '<div class="mo">Không có lượt nào trong kỳ.</div>'}</div>
      <div class="o" style="margin-top:8px"><span class="nhan-o">Lý do (bắt buộc)</span><input id="ly" placeholder="vd: tổ trưởng chọn nhầm cả cụm"></div>
      <button class="nut chinh rong" id="bo" disabled>Chọn lượt cần bỏ</button>`, (o, dong) => {
      const nut = o.querySelector('#bo');
      const doi = () => { const n = [...chon].reduce((a, i) => a + ds[i].ds.length, 0); nut.disabled = !n; nut.textContent = n ? `Bỏ hoàn thành ${n} vị trí (${chon.size} lượt)` : 'Chọn lượt cần bỏ'; };
      o.querySelectorAll('[data-i]').forEach((c) => { c.onchange = () => { if (c.checked) chon.add(+c.dataset.i); else chon.delete(+c.dataset.i); doi(); }; });
      o.querySelector('#chonCa').onclick = () => { ds.forEach((l, i) => { if (tongCum[l.cum] && l.ds.length >= tongCum[l.cum] * 0.8) { chon.add(i); const c = o.querySelector(`[data-i="${i}"]`); if (c) c.checked = true; } }); doi(); };
      o.querySelector('#boChon').onclick = () => { chon.clear(); o.querySelectorAll('[data-i]').forEach((c) => { c.checked = false; }); doi(); };
      nut.onclick = () => chay(async () => {
        const ly = o.querySelector('#ly').value.trim(); if (!ly) throw new Error('Ghi lý do bỏ');
        const rs = [...chon].flatMap((i) => ds[i].ds); if (!rs.length) return;
        if (!(await G.xacNhan(`Bỏ hoàn thành ${rs.length} vị trí ${tenV}? Các vị trí trở về Chưa làm trong kỳ ${ky.ten}.`, 'Bỏ hoàn thành'))) return;
        const gc = `Bỏ hoàn thành bởi Trưởng bộ phận ${API.bayGio().slice(0, 16)} · ${ly}`; let ok = 0; const loi = [];
        for (let i = 0; i < rs.length; i += 6) {
          await Promise.all(rs.slice(i, i + 6).map((r) => API.goi('sua', { bang: 'TickDinhKy', khoa: { 'Mã việc': maViec, 'Mã vị trí': r['Mã vị trí'], 'Giờ tick': r['Giờ tick'] }, doi: { 'Trạng thái': 'Đã bỏ', 'Ghi chú': [r['Ghi chú'], gc].filter(Boolean).join(' · ') }, lyDo: 'Bỏ hoàn thành cả lượt: ' + ly })
            .then(() => { ok++; }).catch((e) => loi.push(r['Mã vị trí'] + ': ' + e.message))));
          nut.textContent = `Đang bỏ… ${ok}/${rs.length}`;
        }
        dong(); bao(loi.length ? `Đã bỏ ${ok}/${rs.length} · lỗi ${loi.length}, bấm lại để thử tiếp` : `Đã bỏ hoàn thành ${ok} vị trí`, !!loi.length); G.taiLai();
      }, nut);
    }, true);
  }
  G.moBoLuot = moBoLuot;

  const dk = G.man.dinhky && G.man.dinhky.fn;
  if (dk) G.man.dinhky.fn = async (maViec, ...r) => { const out = await dk(maViec, ...r);
    try { if (!laTBP() || !maViec) return out; const m = document.getElementById('noiDung'); if (!m || m.querySelector('#boLuot')) return out;
      const bv = m.querySelector('.bang-viec'); const html = '<button class="nut nho" id="boLuot" style="margin:6px 0">🧹 Bỏ hoàn thành theo lượt</button>';
      if (bv) bv.insertAdjacentHTML('afterend', html); else m.insertAdjacentHTML('afterbegin', html);
      m.querySelector('#boLuot').onclick = () => chay(() => moBoLuot(maViec)); } catch (e) { console.warn(e); }
    return out; };
})();
