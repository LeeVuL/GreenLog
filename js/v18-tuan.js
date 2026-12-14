/* GreenLog 0.18.0 · 14/12/2026 · YÊU CẦU 4: kế hoạch tuần theo cụm + tự tổng hợp kết quả họp tuần
   - Đăng ký kế hoạch: chọn đầu việc + cụm là đủ (không bắt đăng ký từng căn).
   - Báo cáo tuần: việc định kỳ theo cụm KHÔNG bị chấm "chưa hoàn thành" vì còn căn; app tự lấy kết quả từ nhật ký.
   - Tổng hợp từ nhật ký (tổ trưởng không nhập lại): tuần này / tuần trước / tăng-giảm (số tuyệt đối, %) / lũy kế đợt trên toàn cụm.
     Một căn chỉ tính hoàn tất MỘT lần trong cùng đợt (kỳ 20→19). Căn villa = xong đủ các mặt của việc đó.
     Tuần trước 0 → chỉ ghi số tăng tuyệt đối, bỏ %. Tuần trước không có nhật ký nào của loại dữ liệu đó → "Chưa đủ dữ liệu so sánh". */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc } = G;
  const num = (v) => (G.soHoc ? G.soHoc(v) : +v) || 0;
  const vn = (n, k) => G.so(Math.round((+n || 0) * 10) / 10, k == null ? 1 : k);
  const ttTick = (r) => r['Trạng thái'] || 'Xong';
  const ngayTick = (r) => String(r['Ngày xong'] || r['Ngày'] || '').slice(0, 10);
  const LOAI_PB = 'Loại (Phun thuốc/Phun phân bón lá/Bón gốc)';
  const cumCua = (r) => { const ma = String(r['Mã vị trí'] || '').split(',')[0]; const v = ma && G.vt(ma); return (v && v.cum) || r['Cụm'] || r['Khu vực'] || r['Vị trí khác'] || 'Chung'; };

  /* câu so sánh theo đúng quy tắc anh đặt */
  G.cauSoSanh = (nay, truoc, coTruoc, dv) => {
    const a = `Tuần này ${vn(nay)} ${dv}`;
    if (!coTruoc) return `${a}. Chưa đủ dữ liệu so sánh.`;
    const d = Math.round((nay - truoc) * 100) / 100; const b = `, tuần trước ${vn(truoc)} ${dv}`;
    if (!d) return `${a}${b}, không đổi.`;
    if (!truoc) return `${a}${b}, tăng ${vn(d)} ${dv}.`;
    return `${a}${b}, ${d > 0 ? 'tăng' : 'giảm'} ${vn(Math.abs(d))} ${dv} (${G.so(Math.round(Math.abs(d) / truoc * 1000) / 10, 1)}%).`;
  };

  /* ---------- việc định kỳ theo cụm ---------- */
  function dinhKy(ticks, kh, t, tt, opt) {
    opt = opt || {};
    /* 15/12: 'có dữ liệu tuần đối chiếu' xét riêng TỪNG việc, không suy từ việc khác */
    const tickCo = (maV, den0) => ticks.some((r) => { if (r['Mã việc'] !== maV) return false; const n = ngayTick(r); return n && n >= G.congNgay(den0, -6) && n <= den0; });
    const viecs = [...new Set(ticks.map((r) => r['Mã việc']).concat(kh.filter((x) => x['Mã việc']).map((x) => x['Mã việc'])))].filter(Boolean);
    const out = [];
    viecs.forEach((maV) => {
      const coTruoc = tickCo(maV, tt.den);
      /* họp tuần: opt.haiMat → căn villa xong khi đủ mặt trước + mặt sau (không đòi hông; dữ liệu hông vẫn giữ) */
      const dsVT = (G.dsVT(maV) || []).filter((v) => v.ap !== 'Không' && !(opt.haiMat && G.laVilla(v) && G.mat && G.mat(v.ten) === 'Hông')); if (!dsVT.length) return;
      const donVi = (v) => (G.laVilla(v) ? v.kv : v.ma);
      /* hoàn tất của từng vị trí trong 1 đợt: lần Xong ĐẦU TIÊN (làm thêm lần 2 không cộng) */
      const xongVT = (kyTen) => { const o = {}; ticks.filter((r) => r['Mã việc'] === maV && r['Kỳ'] === kyTen && ttTick(r) === 'Xong').forEach((r) => { const n = ngayTick(r); if (n && (!o[r['Mã vị trí']] || n < o[r['Mã vị trí']])) o[r['Mã vị trí']] = n; }); return o; };
      const xongDV = (kyTen) => { const x = xongVT(kyTen); const o = {}; const nh = {}; dsVT.forEach((v) => { (nh[donVi(v)] = nh[donVi(v)] || []).push(v); });
        Object.keys(nh).forEach((u) => { const ds = nh[u].map((v) => x[v.ma]); if (ds.every(Boolean)) o[u] = ds.sort().pop(); }); return o; };
      /* tuần có thể vắt qua ngày 20 (2 kỳ): tính hoàn tất theo từng kỳ rồi gộp; lũy kế theo kỳ đang chạy (kỳ của ngày cuối tuần, không quá hôm nay) */
      const gop2 = (a, b) => { const o = Object.assign({}, b); Object.keys(a).forEach((u) => { if (!o[u] || a[u] < o[u]) o[u] = a[u]; }); return o; };
      const theoKy = (x) => { const k1 = API.ky(x.tu).ten, k2 = API.ky(x.den).ten; return k1 === k2 ? xongDV(k1) : gop2(xongDV(k1), xongDV(k2)); };
      const kyN = API.ky(t.den < API.ngay() ? t.den : API.ngay()); const dvL = xongDV(kyN.ten); const dvN = theoKy(t); const dvT = theoKy(tt);
      const cums = [...new Set(dsVT.map((v) => v.cum))];
      cums.forEach((cum) => {
        const vts = dsVT.filter((v) => v.cum === cum); const units = [...new Set(vts.map(donVi))]; const laV = vts.every((v) => G.laVilla(v)); const dv = laV ? 'căn' : 'vị trí';
        const trongTuan = (o, a, b) => units.filter((u) => o[u] && o[u] >= a && o[u] <= b);
        const nay = trongTuan(dvN, t.tu, t.den); const truoc = trongTuan(dvT, tt.tu, tt.den); const luyKe = units.filter((u) => dvL[u] && dvL[u] <= t.den);
        /* hoạt động chưa xong: có nhật ký đang làm hoặc xong một phần trong tuần */
        const vtCum = new Set(vts.map((v) => v.ma));
        const hd = ticks.filter((r) => r['Mã việc'] === maV && vtCum.has(r['Mã vị trí']) && (() => { const n = String(r['Ngày'] || r['Bắt đầu'] || '').slice(0, 10); return n >= t.tu && n <= t.den; })());
        const dang = [...new Set(hd.map((r) => donVi(G.vt(r['Mã vị trí']) || { kv: '', ma: r['Mã vị trí'] })))].filter((u) => !nay.includes(u) && !(dvL[u] && dvL[u] <= t.den));
        const dk = kh.some((x) => x['Mã việc'] === maV && (x['Cụm'] === cum || vts.some((v) => String(x['Mã vị trí'] || '').split(',').includes(v.ma))) && (x['Tuần'] === t.tu));
        if (!opt.tatCa && !nay.length && !truoc.length && !dang.length && !dk) return;
        const ten = laV ? (u) => 'V' + G.soVilla(u) : (u) => (G.vt(u) || {}).ten || u;
        const gon = (us) => { if (!laV) return us.map(ten).join(', '); const so = us.map((u) => G.soVilla(u)).sort((a, b) => a - b); const kq = []; let a = so[0], b = so[0];
          for (let i = 1; i <= so.length; i++) { if (so[i] === b + 1) b = so[i]; else { kq.push(a === b ? 'V' + a : `V${a}–${b}`); a = so[i]; b = so[i]; } } return kq.join(', '); };
        out.push({ loai: 'Định kỳ', viec: (G.dvTen ? G.dvTen(maV) : maV), maV, kv: cum, dv, nay: nay.length, truoc: truoc.length, coTruoc, luyKe: luyKe.length, tong: units.length, dot: kyN.ten,
          dangDS: dang, conLai: units.length - luyKe.length, chiTiet: nay.length ? 'Xong: ' + gon(nay) : '', dangLam: dang.length ? `Đang làm ${dang.length} ${dv}: ${gon(dang)}` : '', dk,
          cau: G.cauSoSanh(nay.length, truoc.length, coTruoc, dv) + ` Lũy kế đợt này ${luyKe.length}/${units.length} ${dv}.` });
      });
    });
    return out;
  }

  /* ---------- việc tính khối lượng ---------- */
  const KL = [
    { bang: 'VanChuyen', viec: (r) => 'Vận chuyển · ' + (r['Nhóm'] || r['Loại hàng'] || 'khác'), kv: (r) => r['Đội'] || 'Chung', dv: () => 'chuyến', gt: (r) => num(r['Số chuyến']) },
    { bang: 'NhatKyPhunBon', ngay: 'Ngày giờ', viec: (r) => r[LOAI_PB] || 'Phun, bón', kv: cumCua, dv: () => 'bình', gt: (r) => num(r['Số bình']) },
    { bang: 'ViecHangNgay', viec: (r) => (G.dvTen ? G.dvTen(r['Mã việc']) : r['Mã việc']), kv: (r) => r['Cụm'] || cumCua(r), dv: () => 'lượt', gt: () => 1 },
    { bang: 'ViecPhatSinh', viec: (r) => 'Việc phát sinh' + (r['Loại việc'] ? ' · ' + r['Loại việc'] : ''), kv: cumCua, dv: () => 'việc', gt: () => 1 },
    { bang: 'VuonUom', viec: (r) => 'Vườn ươm · ' + (r['Loại ghi'] || r['Việc'] || ''), kv: (r) => r['Vườn ươm'] || 'Vườn ươm', dv: (r) => String(r['ĐVT'] || 'cây').toLowerCase(), gt: (r) => num(r['Số lượng']), bo: (r) => !+num(r['Số lượng']) },
    { bang: 'SoTrongCay', ngay: 'Thời gian', viec: () => 'Trồng cây', kv: (r) => r['Khu vực'] || cumCua(r), dv: (r) => String(r['ĐVT'] || 'cây').toLowerCase(), gt: (r) => num(r['Số lượng']) },
    { bang: 'VeSinhBien', viec: () => 'Vệ sinh bãi biển', kv: () => 'Bãi biển', dv: () => 'kg rác', gt: (r) => num(r['kg rác']), nb: true },
    { bang: 'RacHuuCo', viec: () => 'Thu gom rau củ làm compost', kv: () => 'Bếp, bar', dv: () => 'kg', gt: (r) => num(r['kg rác thu gom']), nb: true },
    { bang: 'ThuHoach', viec: () => 'Thu hoạch Vị Garden', kv: () => 'Vị Garden', dv: () => 'kg', gt: (r) => num(r['kg']), nb: true },
  ];
  function khoiLuong(d, t, tt, pqc, opt) {
    const out = []; const kyN = API.ky(t.den);
    KL.forEach((k) => { if (pqc && k.nb) return; let ds = d[k.bang] || []; if (pqc && G.locPQC) ds = G.locPQC(k.bang, ds); const c = k.ngay || 'Ngày';
      const ng = (r) => String(r[c] || '').slice(0, 10); ds = ds.filter((r) => !(k.bo && k.bo(r)));
      if (opt && opt.doi && G.doiCuaDong) ds = ds.filter((r) => G.doiCuaDong(k.bang, r) === opt.doi);
      const nhom = {}; ds.forEach((r) => { const n = ng(r); if (!n || n < kyN.tu && n < tt.tu) return; const key = [k.viec(r), k.kv(r), k.dv(r)].join('|'); const g = nhom[key] = nhom[key] || { nay: 0, truoc: 0, luyKe: 0 }; const v = k.gt(r);
        if (n >= t.tu && n <= t.den) g.nay += v; if (n >= tt.tu && n <= tt.den) { g.truoc += v; g.coTruoc = true; } if (n >= kyN.tu && n <= t.den) g.luyKe += v; });
      Object.keys(nhom).forEach((key) => { const g = nhom[key]; if (!g.nay && !g.truoc) return; const [viec, kv, dv] = key.split('|');
        const coTruoc = g.coTruoc; out.push({ loai: 'Khối lượng', viec, kv, dv, nay: g.nay, truoc: g.truoc, coTruoc, luyKe: g.luyKe, dot: kyN.ten, cau: G.cauSoSanh(g.nay, g.truoc, coTruoc, dv) + ` Lũy kế kỳ ${kyN.ten} ${vn(g.luyKe)} ${dv}.` }); });
    });
    return out.sort((a, b) => a.viec.localeCompare(b.viec, 'vi') || a.kv.localeCompare(b.kv, 'vi'));
  }

  /* t = { tu: thứ Hai, den: Chủ nhật } của tuần cần tổng hợp */
  G.tongHopTuan = async (tu, opt) => {
    opt = opt || {}; const t = { tu, den: G.congNgay(tu, 6) }; const tt = { tu: G.congNgay(tu, -7), den: G.congNgay(tu, -1) };
    const kyA = API.ky(tt.tu).tu < API.ky(t.den).tu ? API.ky(tt.tu).tu : API.ky(t.den).tu; const loc = { 'Ngày': { tu: kyA, den: t.den } };
    const d = await G.docNhieu([{ bang: 'TickDinhKy', gioiHan: 20000 }, { bang: 'KeHoachTuan', gioiHan: 5000 }, { bang: 'VanChuyen', loc }, { bang: 'NhatKyPhunBon', loc: { 'Ngày giờ': { tu: kyA, den: t.den + ' 99' } } },
      { bang: 'ViecHangNgay', loc }, { bang: 'ViecPhatSinh', loc }, { bang: 'VuonUom', loc }, { bang: 'SoTrongCay', loc: { 'Thời gian': { tu: kyA, den: t.den + ' 99' } } }, { bang: 'VeSinhBien', loc }, { bang: 'RacHuuCo', loc }, { bang: 'ThuHoach', loc }]);
    const thieu = (d._thieu || []).slice(); /* nguồn tải lỗi hoặc chạm giới hạn: báo, không coi là 0 */
    Object.keys(d).forEach((k) => { d[k] = d[k] || []; });
    let ticks = d.TickDinhKy.filter((r) => { const n = String(r['Ngày'] || '').slice(0, 10); return n >= kyA && n <= t.den; }); let kh = d.KeHoachTuan;
    if (opt.pqc && G.locPQC) { ticks = G.locPQC('TickDinhKy', ticks); kh = G.locPQC('KeHoachTuan', kh); }
    if (opt.doi) { kh = kh.filter((x) => (x['Đội/Người'] || x['Đội']) === opt.doi); if (G.doiCuaDong) ticks = ticks.filter((r) => G.doiCuaDong('TickDinhKy', r) === opt.doi); }
    return { t, tt, thieu, dinhKy: dinhKy(ticks, kh, t, tt, opt), khoiLuong: khoiLuong(d, t, tt, opt.pqc, opt), _d: d };
  };
  const tieuDe = (th) => `Tuần ${G.ngayVN(th.t.tu).slice(0, 5)}–${G.ngayVN(th.t.den).slice(0, 5)} so với tuần ${G.ngayVN(th.tt.tu).slice(0, 5)}–${G.ngayVN(th.tt.den).slice(0, 5)}`;
  G.htmlTongHopTuan = (th, gon) => `<div class="the th-tuan"><div class="hang" style="gap:8px;flex-wrap:wrap"><h2 class="gian" style="margin:0">📈 Kết quả tuần · tự tổng hợp từ nhật ký</h2>${gon ? '' : '<button class="nut nho" data-thx="1">⬇ Xuất Excel</button>'}</div>
    <p class="mo" style="margin:4px 0 8px">${esc(tieuDe(th))}. Một căn chỉ tính hoàn tất một lần trong đợt. Tổ trưởng không cần nhập lại.</p>
    ${th.dinhKy.length ? `<h3 style="margin:8px 0 4px">Việc định kỳ theo cụm</h3>${th.dinhKy.map((x) => `<div style="padding:8px 0;border-bottom:1px solid #E7ECE6"><b>${esc(x.viec)} · ${esc(x.kv)}</b>${x.dk ? ' <span class="chip">đã đăng ký</span>' : ''}
      <div>${esc(x.cau)}</div>${x.chiTiet || x.dangLam ? `<div class="mo">${esc([x.chiTiet, x.dangLam].filter(Boolean).join(' · '))}</div>` : ''}
      <div style="background:#E7ECE6;border-radius:6px;height:8px;margin-top:4px"><i style="display:block;height:8px;border-radius:6px;background:#1F6B35;width:${x.tong ? Math.round(x.luyKe / x.tong * 100) : 0}%"></i></div></div>`).join('')}` : '<p class="mo">Chưa có nhật ký việc định kỳ trong 2 tuần này.</p>'}
    ${th.khoiLuong.length ? `<h3 style="margin:12px 0 4px">Khối lượng theo việc, khu vực, đơn vị</h3>${th.khoiLuong.map((x) => `<div style="padding:6px 0;border-bottom:1px solid #E7ECE6"><b>${esc(x.viec)} · ${esc(x.kv)}</b><div>${esc(x.cau)}</div></div>`).join('')}` : ''}</div>`;
  G.xuatTongHopTuan = (th) => G.xlsx(`GreenLog_KetQuaTuan_${th.t.tu}`, [{ ten: 'Kết quả tuần', hang: [['Loại', 'Việc', 'Khu vực', 'Đơn vị', 'Tuần này', 'Tuần trước', 'Tăng/giảm', '%', 'Lũy kế', 'Tổng cụm', 'Đợt/Kỳ', 'Nhận xét', 'Chi tiết']]
    .concat(th.dinhKy.concat(th.khoiLuong).map((x) => { const d = x.nay - x.truoc; return [x.loai, x.viec, x.kv, x.dv, x.nay, x.coTruoc ? x.truoc : '', x.coTruoc ? d : '', x.coTruoc && x.truoc ? Math.round(d / x.truoc * 1000) / 10 : '', x.luyKe, x.tong || '', x.dot, x.cau, [x.chiTiet, x.dangLam].filter(Boolean).join(' · ')]; })) }]);
  G.ganTongHopTuan = (goc, th) => { const b = goc.querySelector('[data-thx]'); if (b) b.onclick = () => G.chay(() => G.xuatTongHopTuan(th)); };

  /* ---------- đăng ký kế hoạch: chọn việc + cụm ---------- */
  const khFn = G.man.kehoach && G.man.kehoach.fn;
  if (khFn) G.man.kehoach.fn = async (...a) => { await khFn(...a); const m = document.getElementById('noiDung'); if (!m) return;
    m.querySelectorAll('[data-lkh]').forEach((b) => { const cu = b.onclick; b.textContent = '＋ Chọn cụm'; b.onclick = () => G.chonCumKH(b, cu); }); };
  /* chọn cụm (một hay nhiều) cho 1 việc; muốn chọn từng căn thì bấm "Chọn từng vị trí" (cách cũ) */
  G.chonCumKH = (nut, cachCu) => {
    const the = nut.closest('.muc'); const ten = the ? the.querySelector('b').textContent : ''; const v = (S.dm.dauviec || []).find((x) => x.ten === ten); if (!v) return cachCu && cachCu();
    const st = G.man.kehoach.st || {}; const tu = st.tu || G.thu2(); const ds = G.dsVT(v.ma); const cums = [...new Set(ds.map((x) => x.cum))]; const chon = new Set();
    const doi = v.doi || (/Cắt cỏ|Bón|Phun|Cắt tỉa cây bóng mát/.test(v.ten) ? 'Đội cơ động' : 'Đội khu vực');
    G.hop('Kế hoạch tuần · ' + v.ten, `<p class="mo" style="margin-top:0">Chọn cụm khu vực đội dự kiến làm trong tuần ${G.ngayVN(tu).slice(0, 5)}–${G.ngayVN(G.congNgay(tu, 6)).slice(0, 5)}. Không cần chọn từng căn; trong tuần đội ghi nhật ký như thường lệ, app tự tính kết quả.</p>
      <div class="chon boc" id="cums">${cums.map((c) => `<button type="button" data-c="${esc(c)}">${esc(c)} <small class="mo">${ds.filter((x) => x.cum === c).length}</small></button>`).join('')}</div>
      <button class="nut chinh rong" id="luu" style="margin-top:10px">Lưu kế hoạch</button><button class="nut rong" id="cu" style="margin-top:6px">Chọn từng vị trí (nâng cao)</button>`, (o, dong) => {
      o.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { const c = b.dataset.c; if (chon.has(c)) chon.delete(c); else chon.add(c); b.classList.toggle('dang', chon.has(c)); }; });
      o.querySelector('#cu').onclick = () => { dong(); if (cachCu) cachCu(); };
      o.querySelector('#luu').onclick = (e) => G.chay(async () => { if (!chon.size) throw new Error('Chọn ít nhất 1 cụm');
        await API.goi('ghiNhieu', { bang: 'KeHoachTuan', dong: [...chon].map((c) => ({ 'Mã KHT': '', 'Tuần': tu, 'Mã việc': v.ma, 'Cụm': c, 'Mã vị trí': '', 'Nội dung': v.ten + ' · ' + c, 'Đội/Người': doi, 'Người đăng ký': S.u.ten, 'Ngày': '', 'Từ ngày': tu, 'Hạn': G.congNgay(tu, 6), 'Mức độ': 'Trung bình', 'Nguồn': 'Kế hoạch tuần', 'Trạng thái': 'Đăng ký' })) });
        dong(); G.bao('Đã lên kế hoạch ' + chon.size + ' cụm'); G.taiLai(); }, e.target);
    }, true);
  };
})();
