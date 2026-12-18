/* GreenLog 0.22.0 · 18/12/2026 · Tổng quan cho Quản lý nhà thầu và tổ trưởng: chỉ tiến độ việc định kỳ.
   Không có thông tin nội bộ, không có phần phê duyệt (Trưởng bộ phận đã quyết 18/12). Số liệu tính như ô "Định kỳ" ở Tổng quan của Trưởng bộ phận. */
(function () {
  const API = window.GL_API; const G = window.GL; if (!API || !G) return; const S = G.S; const { esc } = G;
  const hn = () => API.ngay(); const so = (n, k) => G.so(n, k == null ? 0 : k);
  const duocXem = () => S.u && !G.laAnhVu() && ['Quản lý nhà thầu', 'Tổ trưởng'].includes(S.u.nhom);
  async function tinh() {
    const k = S.dm.ky; const ngayHN = hn();
    const d = await G.docNhieu([{ bang: 'TickDinhKy', loc: { 'Kỳ': k.ten } }, { bang: 'TickDinhKy', ten: 'tk14', loc: { 'Ngày': { tu: G.congNgay(ngayHN, -15) } } }]);
    const dvDK = S.dm.dauviec.filter((v) => /^DV0[1-8]$/.test(v.ma) || v.ma === 'DV37' || v.ma === 'DV38');
    const td = {}; (d.TickDinhKy || []).forEach((r) => { if ((r['Trạng thái'] || 'Xong') === 'Xong' && String(r['Lần'] || '1') === '1') td[r['Mã việc']] = (td[r['Mã việc']] || 0) + 1; });
    const tongVT = (ma) => G.dsVT(ma).length || 1;
    const thu2 = (n) => G.congNgay(n, -((new Date(n + 'T00:00:00').getDay() + 6) % 7));
    const t2 = thu2(ngayHN); const t2Truoc = G.congNgay(t2, -7); const soNgayTuan = Math.round((new Date(ngayHN) - new Date(t2)) / 864e5);
    const homQua = G.congNgay(ngayHN, -1); const cungNgayTuanTruoc = G.congNgay(t2Truoc, soNgayTuan);
    const tang = {}; const da = new Set(); (d.tk14 || []).forEach((r) => { if ((r['Trạng thái'] || 'Xong') !== 'Xong' || String(r['Lần'] || '1') !== '1') return;
      const kh = [r['Mã việc'], r['Mã vị trí'], r['Kỳ'], r['Ngày']].join('|'); if (da.has(kh)) return; da.add(kh);
      const n = String(r['Ngày xong'] || r['Ngày'] || '').slice(0, 10); const t = tang[r['Mã việc']] || (tang[r['Mã việc']] = { hn: 0, hq: 0, tuan: 0, tuanTruoc: 0 });
      if (n === ngayHN) t.hn++; if (n === homQua) t.hq++; if (n >= t2 && n <= ngayHN) t.tuan++; if (n >= t2Truoc && n <= cungNgayTuanTruoc) t.tuanTruoc++; });
    const tong = Object.values(tang).reduce((a, t) => ({ hn: a.hn + t.hn, hq: a.hq + t.hq, tuan: a.tuan + t.tuan, tuanTruoc: a.tuanTruoc + t.tuanTruoc }), { hn: 0, hq: 0, tuan: 0, tuanTruoc: 0 });
    const pTB = dvDK.reduce((a, v) => a + Math.min(1, (td[v.ma] || 0) / tongVT(v.ma)), 0) / (dvDK.length || 1);
    const tuK = new Date(k.tu), denK = new Date(k.den); const ngayThu = Math.round((new Date(ngayHN) - tuK) / 864e5) + 1; const tongN = Math.round((denK - tuK) / 864e5) + 1;
    return { k, dvDK, td, tongVT, tang, tong, pTB, moc: ngayThu / tongN, ngayThu, tongN };
  }
  G.man.tqdk = { ten: 'Tổng quan', bt: '📊', an: true, fn: async () => {
    const m = G.khung('Tổng quan', `${G.thu()}, ${G.ngayVN(hn())} · tiến độ việc định kỳ`, '#/');
    if (!duocXem() && !G.laAnhVu()) { m.innerHTML = G.trong('Màn này dành cho Quản lý nhà thầu và tổ trưởng'); return; }
    m.innerHTML = '<p class="mo">Đang tính…</p>';
    const x = await tinh(); const IC = {}; (G.MT_DK || []).forEach(([, r]) => r.forEach((y) => { if (y) IC[y[0]] = y[1]; }));
    const muiTen = (a, b) => (a > b ? `<b style="color:var(--xanh,#2e7d32)">▲${a - b}</b>` : a < b ? `<b style="color:var(--do,#c62828)">▼${b - a}</b>` : '<span class="mo">=</span>');
    const dung = x.pTB >= x.moc - 0.1;
    m.innerHTML = `<div class="the"><div class="hang"><div class="gian"><small class="mo">Định kỳ kỳ ${esc(x.k.ten)}</small><div style="font-size:34px;font-weight:800">${Math.round(x.pTB * 100)}%</div></div>
        <span class="chip ${dung ? 'xanh' : 'cam'}">${dung ? 'đúng tiến độ' : 'chậm'} · ngày ${x.ngayThu}/${x.tongN}</span></div>
        <p class="mo" style="margin:6px 0 10px">Mốc kỳ hôm nay: ${Math.round(x.moc * 100)}%. Xanh đúng tiến độ · vàng hơi chậm · đỏ chậm.</p>
        <div class="hang" style="gap:8px;flex-wrap:wrap;margin:0 0 12px"><span class="chip xanh">Hôm nay +${x.tong.hn} vị trí</span><span class="chip">Hôm qua +${x.tong.hq}</span><span class="chip ${x.tong.tuan >= x.tong.tuanTruoc ? 'xanh' : 'cam'}">Tuần này +${x.tong.tuan} (tuần trước cùng kỳ +${x.tong.tuanTruoc})</span></div>
        ${x.dvDK.map((v) => { const n = x.td[v.ma] || 0; const t = x.tongVT(v.ma); const p = Math.min(1, n / t); const tre = x.moc - p; const tg = x.tang[v.ma] || { hn: 0, hq: 0, tuan: 0, tuanTruoc: 0 };
          return `<a href="#/dinhky/${v.ma}" style="display:block;color:inherit;text-decoration:none;margin-bottom:12px"><div class="hang" style="font-size:14px;margin-bottom:4px">${G.ic(IC[v.ma] || 'viec', 26)}<span class="gian">${esc(v.ten)}</span><b>${n}/${t} · ${Math.round(p * 100)}%</b></div>
            <div class="thanh ${tre > 0.25 ? 'do' : tre > 0.1 ? 'cam' : ''}"><i style="width:${Math.round(p * 100)}%"></i></div>
            <div class="mo" style="font-size:12.5px;margin-top:3px">Hôm nay +${tg.hn} · hôm qua +${tg.hq} · tuần này +${tg.tuan} ${muiTen(tg.tuan, tg.tuanTruoc)} so với cùng kỳ tuần trước (+${tg.tuanTruoc})</div></a>`; }).join('')}</div>`;
  } };
  /* lối vào: thẻ "Tiến độ định kỳ" đầu màn Hôm nay của Quản lý nhà thầu, tổ trưởng */
  const hnm = G.manHomNayMoi;
  if (hnm) G.manHomNayMoi = async (...a) => { const r = await hnm(...a);
    try { if (!duocXem()) return r; const nd = document.getElementById('noiDung'); if (!nd || nd.querySelector('#tqdkThe')) return r;
      const x = await tinh(); const dung = x.pTB >= x.moc - 0.1; const nd2 = document.getElementById('noiDung'); if (!nd2 || nd2.querySelector('#tqdkThe')) return r;
      nd2.insertAdjacentHTML('afterbegin', `<a id="tqdkThe" class="the" href="#/tqdk" style="display:flex;gap:12px;align-items:center;color:inherit;text-decoration:none">${G.ic('viec', 40)}<div class="gian"><small class="mo">📊 Tổng quan · định kỳ kỳ ${esc(x.k.ten.split('.')[0])}</small><div style="font-size:22px;font-weight:800">${Math.round(x.pTB * 100)}% <span class="chip ${dung ? 'xanh' : 'cam'}" style="font-size:12px">${dung ? 'đúng tiến độ' : 'chậm'} · ngày ${x.ngayThu}/${x.tongN}</span></div><div class="mo" style="font-size:12.5px">Hôm nay +${x.tong.hn} · tuần này +${x.tong.tuan} vị trí</div></div>›</a>`);
    } catch (e) { /* bỏ qua */ } return r; };
})();
