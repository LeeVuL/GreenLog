/* GreenLog 0.24 · 21/12/2026 · BÁO CÁO TUẦN, KẾ HOẠCH TUẦN THEO MẪU QUEN DÙNG (Trưởng bộ phận duyệt 21/12)
   - Một nguồn số liệu: nhật ký hằng ngày → tongHopNgay_ (cùng cách tính với nhật ký thi công và báo cáo 8h), cộng 7 ngày.
   - Mỗi việc một dòng, các cụm gom một ô, có khối lượng; việc có kế hoạch thì so đúng vị trí đã đăng ký.
   - Định kỳ, phun bón tách theo người tích / người ghi → đội; dòng không xác định được đội đưa vào "Ghi nhận chưa rõ đội" (không gán bừa).
   - Nhân lực: công trong ca, tăng ca, tổng công; chốt chính thức = chênh lệch tính cả tăng ca so với định biên.
   - Không ghi dữ liệu. */
(function () {
  const API = window.GL_API; const G = window.GL; if (!API || !G) return; const S = G.S; const esc = G.esc;
  const DOI2 = ['Đội khu vực', 'Đội cơ động'];
  const cn = (d, n) => G.congNgay(d, n); const n5 = (d) => G.ngayVN(d).slice(0, 5);
  const so = (x) => G.so(Math.round((+x || 0) * 100) / 100, 2);
  const dau = (x) => (x > 0 ? '+' : '') + so(x);
  const num = (x) => { const v = +String(x == null ? '' : x).replace(',', '.'); return isFinite(v) ? v : 0; };
  const ngayDS = (tu) => [0, 1, 2, 3, 4, 5, 6].map((i) => cn(tu, i));
  const gopNgay = (ds) => { // ['2026-12-14','2026-12-15','2026-12-17'] → '14–15/12, 17/12'
    const a = [...new Set(ds)].sort(); const out = []; let i = 0;
    while (i < a.length) { let j = i; while (j + 1 < a.length && cn(a[j], 1) === a[j + 1]) j++; out.push(j > i ? `${a[i].slice(8, 10)}–${n5(a[j])}` : n5(a[i])); i = j + 1; }
    return out.join(', ');
  };
  const HN_DAC_BIET = ['DV09', 'DV10', 'DV11', 'DV12', 'DV17', 'CN04'];

  /* 02/01/2027 (anh Vũ duyệt mẫu): họp tuần chỉ tổng hợp — gộp vị trí cả tuần, villa theo mặt + khoảng số, % lũy kế kỳ của từng khu */
  const vitriMa = (m) => ((S.dm && S.dm.vitri) || []).find((v) => v.ma === m);
  const soVilla = (v) => { const x = String((v && v.kv) || '').match(/^villa\s*0*(\d+)$/i); return x ? +x[1] : null; };
  const matVilla = (v) => String(v.ten || '').replace(/\s*villa\s*$/i, '').trim().toLowerCase() || 'villa';
  const khuCua = (v) => (soVilla(v) != null ? 'Villa' : (/^public$/i.test(String(v.cum || '').trim()) || /^public$/i.test(String(v.kv || '').trim()) ? 'Khu công cộng' : String(v.kv || v.cum || 'Khác').replace(/\bPublic\b/g, 'Khu công cộng')));
  const villaSo = () => [...new Set(((S.dm && S.dm.vitri) || []).map(soVilla).filter((x) => x != null))].sort((a, b) => a - b);
  const khoang = (arr) => { const all = villaSo(); const a = [...new Set(arr)].sort((x, y) => x - y); const out = []; let i = 0;
    while (i < a.length) { let j = i; while (j + 1 < a.length && all.indexOf(a[j + 1]) === all.indexOf(a[j]) + 1) j++; out.push(j - i >= 2 ? `${a[i]} → ${a[j]}` : (j > i ? `${a[i]}, ${a[j]}` : `${a[i]}`)); i = j + 1; }
    return out.join(', '); };
  const ORD_MAT = ['phía trước', 'hông', 'phía sau'];
  const noiMat = (ms) => { ms = ms.slice().sort((a, b) => (ORD_MAT.indexOf(a) + 9) % 9 - (ORD_MAT.indexOf(b) + 9) % 9); return ms.length > 1 ? ms.slice(0, -1).join(', ') + ' và ' + ms[ms.length - 1] : ms[0]; };
  /* villa theo mặt: các mặt có cùng khoảng villa thì ghép ("phía trước và hông villa 15 → 48; phía sau villa 25 → 37") */
  const villaTheoMat = (vs) => { const m = {}; vs.forEach((v) => { (m[matVilla(v)] = m[matVilla(v)] || []).push(soVilla(v)); });
    const g = {}; Object.keys(m).forEach((mat) => { const k = khoang(m[mat]); (g[k] = g[k] || []).push(mat); });
    const thu = (k) => Math.min(...g[k].map((m) => (ORD_MAT.indexOf(m) + 9) % 9)); return Object.keys(g).sort((a, b) => thu(a) - thu(b) || parseInt(a, 10) - parseInt(b, 10)).map((k) => `${noiMat(g[k])} villa ${k}`).join('; '); };
  /* villa cho nhổ cỏ: villa làm đủ mọi mặt ghi "đủ N mặt", còn lại theo mặt */
  const villaDuMat = (vs, ap) => { const matCua = {}; ap.filter((v) => soVilla(v) != null).forEach((v) => { (matCua[soVilla(v)] = matCua[soVilla(v)] || new Set()).add(matVilla(v)); });
    const lam = {}; vs.forEach((v) => { (lam[soVilla(v)] = lam[soVilla(v)] || new Set()).add(matVilla(v)); });
    const du = Object.keys(lam).filter((n) => matCua[n] && lam[n].size >= matCua[n].size && matCua[n].size > 1).map(Number);
    const le = vs.filter((v) => !du.includes(soVilla(v)));
    const nMat = du.length ? Math.max(...du.map((n) => matCua[n].size)) : 0;
    return [du.length ? `đủ ${nMat} mặt: ${khoang(du)}` : '', le.length ? villaTheoMat(le) : ''].filter(Boolean).join('; '); };
  const pt = (a, b) => (b ? Math.round(a / b * 100) : 0);
  /* mas: vị trí làm trong tuần · apDS: vị trí áp dụng của việc · lk: Set vị trí đã xong trong kỳ (null = % trong tuần) */
  const gonTuan = (mas, apDS, lk, opt) => { opt = opt || {}; const ap = (apDS || []).map((x) => (typeof x === 'string' ? vitriMa(x) : x)).filter(Boolean);
    const vs = [...new Set(mas)].map(vitriMa).filter(Boolean); const khuDS = []; const theo = {};
    vs.forEach((v) => { const k = khuCua(v); if (!theo[k]) { theo[k] = []; khuDS.push(k); } theo[k].push(v); });
    khuDS.sort((a, b) => (a === 'Villa') - (b === 'Villa'));
    return khuDS.map((k) => { const lam = theo[k]; const apK = ap.filter((v) => khuCua(v) === k); const n = apK.length || lam.length;
      const daK = lk ? apK.filter((v) => lk.has(v.ma)).length : lam.length; const p = opt.khongPT ? '' : ` <b>(${pt(daK, n)}%)</b>`;
      if (k === 'Villa') return `• ${opt.duMat ? 'Villa ' + villaDuMat(lam, ap) : villaTheoMat(lam).replace(/^./, (c) => c.toUpperCase())}${p}`;
      const ten = lam.length >= n ? 'cả khu' : (lam.length <= 2 ? lam.map((v) => esc(String(v.ten || '').replace(new RegExp('\\s*' + k + '$', 'i'), '') || v.ten || '')).join(', ') : `${lam.length}/${n} vị trí`);
      return `• ${esc(k)}: ${ten}${p}`; }); };

  /* nội bộ (Hiệp, Nghị…) không thuộc hồ sơ nhà thầu — cùng quy tắc với nhật ký thi công */
  function boNoiBo(d) {
    const nb = new Set(((S.dm && S.dm.nguoi) || []).filter((x) => /nội bộ/i.test(x.nhom || '')).map((x) => x.ten).concat(((S.dm && S.dm.congnhan) || []).filter((x) => /nội bộ/i.test((x.doi || '') + ' ' + (x.nhom || ''))).map((x) => x.ten)));
    const laNB = (r) => /nội bộ/i.test(String(r['Đội'] || '') + ' ' + String(r['Giao đội'] || '') + ' ' + String(r['Giao cho'] || '')) || nb.has(r['Người ghi']) || nb.has(r['Người']) || nb.has(r['Giao cho']) || nb.has(r['Giao đội']) || nb.has(r['Người gửi']) || nb.has(r['Người tick']);
    const o = {}; Object.keys(d).forEach((k) => { o[k] = Array.isArray(d[k]) ? d[k].filter((r) => !laNB(r)) : d[k]; }); o.VuonUomNoiThat = []; return o;
  }

  async function taiTuan(tu) {
    const den = cn(tu, 6); const loc = { 'Ngày': { tu, den } };
    const ky = [...new Set([API.ky(tu).ten, API.ky(den).ten])];
    const d = await G.docNhieu([{ bang: 'DiemDanh', loc }, { bang: 'GiaoViecNgay', loc }, { bang: 'NgayLamViec', loc }, { bang: 'DongHoNuoc', loc: { 'Ngày': { tu: cn(tu, -10), den } } },
      { bang: 'VanChuyen', loc }, { bang: 'NhatKyPhunBon', loc: { 'Ngày giờ': { tu, den: den + ' 99' } } }, { bang: 'NhatKyPhunBonChiTiet', gioiHan: 12000 }, { bang: 'ViecPhatSinh', loc },
      { bang: 'KhoKhan', loc }, { bang: 'NhacNho', loc }, { bang: 'Tuoi', loc }, { bang: 'ViecHangNgay', loc }, { bang: 'Phieu', gioiHan: 2000 }, { bang: 'VuonUom', loc }, { bang: 'TangCa', loc }, { bang: 'KhachDen', loc: { 'Ngày đến': { tu, den } } }, { bang: 'KhachDenKT', loc }]);
    /* tuần vắt qua hai kỳ (ví dụ 14–20/12: T12 và T01): đọc riêng từng kỳ, mỗi lần một bảng để không ghi đè kết quả */
    const thieu = (d._thieu || []).slice(); const tk = [];
    for (const k of ky) { const r = await G.docNhieu([{ bang: 'TickDinhKy', loc: { 'Kỳ': k } }]); (r.TickDinhKy || []).forEach((x) => tk.push(x)); (r._thieu || []).forEach((x) => thieu.push(x)); }
    d.TickDinhKy = tk; if ((d.NhatKyPhunBonChiTiet || []).length >= 12000) thieu.push('NhatKyPhunBonChiTiet');
    return { d: boNoiBo(d), thieu };
  }

  /* ---------- BÁO CÁO TUẦN ---------- */
  /* opt: { kh: {doi: [KeHoachTuan tuần báo cáo]}, dong: {doi: kq.dong}, ct: {doi: chi tiết báo cáo đội} } */
  G.tuanBC = async (tu, opt) => {
    opt = opt || {}; const ngs = ngayDS(tu); const { d, thieu } = await taiTuan(tu);
    const C = (n) => G.ngucanhTH(n);
    const doiTick = (r) => G.doiCuaDong('TickDinhKy', r); const doiNK = (r) => G.doiCuaDong('NhatKyPhunBon', r);
    const tach = (pred) => Object.assign({}, d, { TickDinhKy: d.TickDinhKy.filter((r) => pred(doiTick(r))), NhatKyPhunBon: d.NhatKyPhunBon.filter((r) => pred(doiNK(r))) });
    const Dd = {}; DOI2.forEach((x) => { Dd[x] = tach((v) => v === x); }); const Drest = tach((v) => !DOI2.includes(v));
    const Fall = {}; const Fd = {}; DOI2.forEach((x) => { Fd[x] = {}; }); const Fr = {};
    ngs.forEach((n) => { const c = C(n); Fall[n] = window.tongHopNgay_(d, n, c); DOI2.forEach((x) => { Fd[x][n] = window.tongHopNgay_(Dd[x], n, c); }); Fr[n] = window.tongHopNgay_(Drest, n, c); });
    const tenViec = (ma) => { const v = (S.dm.dauviec || []).find((x) => x.ma === ma); return v ? v.ten : ma; };
    const chuSo = (n, dv) => `${so(n)}${dv ? ' ' + dv : ''}`;

    /* chủ của việc thường xuyên theo phân công (GiaoViecNgay) */
    const chu = {}; ngs.forEach((n) => Fall[n].viec.forEach((v) => { if (v.nguon === 'HN') { const ma = v.maNguon.split(':')[1]; chu[ma] = chu[ma] || v.doi; } }));

    /* định kỳ + vật tư của một nhóm F (một đội, hoặc phần chưa rõ đội) */
    const kyNay = API.ky(cn(tu, 6)).ten; const denT = cn(tu, 6);
    const dinhKyVatTu = (FX, doi, tkDoi) => {
      const rows = []; const maDS = []; ngs.forEach((n) => FX[n].dinhKy.forEach((x) => { if (!maDS.includes(x.ma)) maDS.push(x.ma); }));
      const phun = {}; const bon = {}; // gộp vật tư cả tuần
      ngs.forEach((n) => { const binhNgay = {}; /* số bình của một lần phun lặp lại trên từng sản phẩm → lấy lớn nhất trong ngày, không cộng theo sản phẩm */
        FX[n].vatTu.phun.forEach((x) => { const k = x.viec.join(',') || 'Phun'; const p = phun[k] = phun[k] || { viec: k, binh: 0, sp: {}, ngay: [], V: new Set() }; Object.keys(FX[n].vatTu.theoV || {}).forEach((v) => p.V.add(v)); binhNgay[k] = Math.max(binhNgay[k] || 0, x.binh); p.sp[x.sp + '|' + x.dvt] = (p.sp[x.sp + '|' + x.dvt] || 0) + x.tong; if (!p.ngay.includes(n)) p.ngay.push(n); });
        Object.keys(binhNgay).forEach((k) => { phun[k].binh += binhNgay[k]; });
        FX[n].vatTu.bon.forEach((x) => { const k = x.nhom || 'Khác'; const b = bon[k] = bon[k] || { nhom: k, sp: {}, vt: 0, ngay: [] }; b.sp[x.sp + '|' + x.dvt] = (b.sp[x.sp + '|' + x.dvt] || 0) + x.tong; b.vt = Math.max(b.vt, x.vt); if (!b.ngay.includes(n)) b.ngay.push(n); }); });
      const spChu = (o) => Object.keys(o).map((k) => { const [sp, dv] = k.split('|'); return `${so(o[k])} ${dv} ${sp}`; }).join(' · ');
      const BON = { DV02: /Cỏ/i, DV03: /Cây bụi/i, DV38: /Thủy sinh/i }; const PHUN = { DV04: /Cỏ/i, DV05: /Cây bụi/i, DV06: /bóng mát|Dừa|Cọ/i };
      const dungBon = new Set(); const dungPhun = new Set();
      maDS.forEach((ma) => {
        let xong = 0; let dang = 0; const nNgay = []; let noi = [];
        ngs.forEach((n) => { const x = FX[n].dinhKy.find((y) => y.ma === ma); if (!x) return; xong += x.xN; if (x.dN) dang = x.dN; nNgay.push(n); });
        const cuoi = ngs.slice().reverse().map((n) => Fall[n].dinhKy.find((y) => y.ma === ma)).find(Boolean);
        /* 02/01/2027: vị trí gộp cả tuần (theo đội) + % lũy kế kỳ của từng khu (cả bộ phận, giống lũy kế việc) */
        const ngT = (r) => String(r['Ngày xong'] || r['Ngày'] || '').slice(0, 10); const ttT = (r) => r['Trạng thái'] || 'Xong';
        const rT = (tkDoi || []).filter((r) => r['Mã việc'] === ma);
        const xongT = [...new Set(rT.filter((r) => ttT(r) === 'Xong' && ngT(r) >= tu && ngT(r) <= denT).map((r) => r['Mã vị trí']))];
        const lkSet = new Set(d.TickDinhKy.filter((r) => r['Mã việc'] === ma && ttT(r) === 'Xong' && ngT(r) <= denT && (!r['Kỳ'] || r['Kỳ'] === kyNay)).map((r) => r['Mã vị trí']));
        const dangT = [...new Set(rT.filter((r) => ttT(r) === 'Đang làm' && !lkSet.has(r['Mã vị trí'])).map((r) => r['Mã vị trí']))];
        let apDS = []; try { apDS = G.dsVT(ma) || []; } catch (e) { apDS = []; }
        if (xongT.length) noi = gonTuan(xongT, apDS, lkSet);
        if (dangT.length) noi.push(`<span style="color:#666">Đang làm: ${gonTuan(dangT, apDS, null, { khongPT: true }).map((x) => x.replace(/^• /, '')).join('; ')}</span>`);
        const tongV = cuoi && cuoi.tong; const xongV = xongT.length || xong;
        let kq = `Tuần: ${xongV} vị trí${tongV ? ` (${pt(xongV, tongV)}%)` : ''}${tongV ? `<br><b>Lũy kế: ${cuoi.lk}/${tongV} (${pt(cuoi.lk, tongV)}%)</b>` : ''}`;
        const mdT = {}; ngs.forEach((n) => { const x = FX[n].dinhKy.find((y) => y.ma === ma); Object.keys((x && x.md) || {}).forEach((k) => { mdT[k] = (mdT[k] || 0) + x.md[k]; }); });
        if (Object.keys(mdT).length) kq += `<br>Mục đích: ${Object.keys(mdT).map((k) => `${esc(k.toLowerCase())} ${mdT[k]}`).join(', ')}`;
        if (BON[ma]) Object.keys(bon).filter((k) => BON[ma].test(k)).forEach((k) => { kq += `<br><b>${esc(spChu(bon[k].sp))}</b>`; dungBon.add(k); });
        if (PHUN[ma]) Object.keys(phun).filter((k) => PHUN[ma].test(k)).forEach((k) => { kq += `<br>${so(phun[k].binh)} bình${phun[k].V.size ? ' ' + [...phun[k].V].join('/') + ' L' : ''}: ${esc(spChu(phun[k].sp))}`; dungPhun.add(k); });
        rows.push({ ma, viec: tenViec(ma), noi: noi.length ? noi.join('<br>') : `Ngày ${gopNgay(nNgay)}`, kq, gc: dang && !dangT.length ? `${dang} vị trí đang làm` : '', loai: 'dk', xong: xongV });
      });
      Object.keys(bon).filter((k) => !dungBon.has(k)).forEach((k) => rows.push({ viec: 'Bón phân ' + k.toLowerCase(), noi: `Ngày ${gopNgay(bon[k].ngay)}${bon[k].vt ? ` · ${bon[k].vt} vị trí` : ''}`, kq: `<b>${esc(spChu(bon[k].sp))}</b>`, gc: '', loai: 'vt' }));
      Object.keys(phun).filter((k) => !dungPhun.has(k)).forEach((k) => rows.push({ viec: k.replace(/^Phun/, 'Phun thuốc').replace(/^Bón lá/, 'Phun phân bón lá'), noi: `Ngày ${gopNgay(phun[k].ngay)}`, kq: `${so(phun[k].binh)} bình${phun[k].V.size ? ' ' + [...phun[k].V].join('/') + ' L' : ''}: ${esc(spChu(phun[k].sp))}`, gc: '', loai: 'vt' }));
      return rows;
    };

    const bcDoi = (doi) => {
      const rows = []; const them = (r) => rows.push(r);
      const lam = (ma) => chu[ma] === doi;
      /* 1. thường xuyên */
      if (lam('DV10')) { const ds = ngs.map((n) => Fall[n].khuVuc.vs).filter((x) => x.coLam || x.tong); const du = ds.filter((x) => x.pt >= 100).length; const tong = (ds[0] || {}).tong || 0;
        them({ viec: 'Vệ sinh, thu gom rác', noi: `Toàn bộ khu vực (${tong} cụm)`, kq: du === 7 ? '<span class="ok">100%</span> · đủ 7/7 ngày' : `Đạt 100%: ${du}/7 ngày${ds.length ? ` · thấp nhất ${Math.min(...ds.map((x) => x.pt))}%` : ''}`, gc: '', canh: du < 7 }); }
      if (lam('DV09')) { const ds = ngs.map((n) => Fall[n].khuVuc.tuoi); const du = ds.filter((x) => x.pt >= 100).length; const mua = ngs.filter((n) => Fall[n].khuVuc.tuoi.mua > 0);
        them({ viec: 'Tưới nước', noi: `Toàn bộ khu vực (${(ds[0] || {}).tong || 0} vị trí)`, kq: du === 7 ? '<span class="ok">100%</span> · đủ 7/7 ngày' : `Đạt 100%: ${du}/7 ngày`, gc: mua.length ? `Mưa: ${gopNgay(mua)}` : 'Không có ngày mưa', canh: du < 7 }); }
      if (lam('DV11')) { /* 02/01/2027: gộp vị trí nhổ cỏ cả tuần, % theo khu trong tuần */
        const mas = new Set(); const nNgay = new Set(); let apNC = []; try { apNC = G.dsVT('DV11') || []; } catch (e) { apNC = []; }
        (d.ViecHangNgay || []).filter((x) => x['Mã việc'] === 'DV11' && ngs.includes(String(x['Ngày']).slice(0, 10))).forEach((x) => {
          const ds = String(x['Mã vị trí'] || '').split('|').map((t) => t.trim()).filter(String);
          if (ds.length) { ds.forEach((m) => mas.add(m)); nNgay.add(String(x['Ngày']).slice(0, 10)); }
          else if (x['Trạng thái'] === 'Xong') { apNC.filter((v) => v.cum === x['Cụm']).forEach((v) => mas.add(v.ma)); nNgay.add(String(x['Ngày']).slice(0, 10)); } });
        const dsNC = gonTuan([...mas], apNC, null, { duMat: true });
        /* gộp các khu làm cả khu vào một dòng */
        const caKhu = dsNC.filter((x) => /: cả khu <b>\(100%\)<\/b>$/.test(x)).map((x) => x.replace(/^• /, '').replace(/: cả khu.*$/, ''));
        const conLai = dsNC.filter((x) => !/: cả khu <b>\(100%\)<\/b>$/.test(x));
        const noiNC = (caKhu.length ? [`• ${caKhu.join(', ')}: cả khu <b>(100%)</b>`] : []).concat(conLai);
        them({ viec: 'Nhổ cỏ dại', noi: noiNC.join('<br>') || '—', kq: mas.size ? `${mas.size} vị trí<br><b>${nNgay.size}/7 ngày có làm</b>` : '<span class="no">Không ghi nhận</span>', gc: '', canh: nNgay.size < 7 }); }
      /* 2. định kỳ + vật tư (tách theo người tích, người phun) */
      dinhKyVatTu(Fd[doi], doi, Dd[doi].TickDinhKy).forEach(them);
      /* 3. vận chuyển, vườn ươm, đồng hồ nước */
      if (lam('CN04')) { const t = {}; let tong = 0; ngs.forEach((n) => { const v = Fall[n].vanChuyen; tong += v.tong; Object.keys(v.theoLoai).forEach((k) => { t[k] = (t[k] || 0) + v.theoLoai[k]; }); });
        them({ viec: 'Vận chuyển rác', noi: 'Toàn bộ khu vực', kq: `<b>${tong} chuyến</b>${Object.keys(t).length ? ': ' + Object.keys(t).map((k) => `${esc(k.replace(/ \(.*\)/, '').toLowerCase())} ${t[k]}`).join(' · ') : ''}`, gc: '' }); }
      if (lam('DV17')) { const vu = d.VuonUom.filter((r) => r['Vườn ươm'] !== 'Vườn ươm cây nội thất' && ngs.includes(String(r['Ngày']).slice(0, 10)));
        const cham = ngs.filter((n) => vu.some((r) => r['Ngày'] === n && r['Loại ghi'] === 'Chăm sóc'));
        const theoCay = (loai) => { const o = {}; vu.filter((r) => r['Loại ghi'] === loai).forEach((r) => { const k = (r['Tên cây'] || 'Cây') + '|' + (r['ĐVT'] || 'cây'); o[k] = (o[k] || 0) + num(r['Số lượng']); }); return Object.keys(o).map((k) => `${k.split('|')[0]} ${so(o[k])} ${k.split('|')[1].toLowerCase()}`).join(', '); };
        const caiTao = vu.reduce((a, r) => a + num(r['Chất cải tạo đất hữu cơ (bao)']), 0);
        const uom = theoCay('Ươm vào'); const xuat = theoCay('Xuất vườn');
        them({ viec: 'Vườn ươm', noi: [...new Set(vu.map((r) => r['Vườn ươm']).filter(Boolean))].join(', ') || 'Vườn ươm cây bụi', kq: [`Chăm sóc ${cham.length}/7 ngày`, uom ? 'Ươm vào: ' + esc(uom) : '', xuat ? 'Xuất vườn: ' + esc(xuat) : ''].filter(Boolean).join('<br>'), gc: caiTao ? `Dùng ${so(caiTao)} bao chất cải tạo đất hữu cơ` : '' }); }
      if (lam('DV12')) { const t = { DH01: 0, DH02: 0 }; const co = { DH01: 0, DH02: 0 }; const hg = { DH01: 0, DH02: 0 }; ngs.forEach((n) => ['DH01', 'DH02'].forEach((k) => { const x = Fall[n].nuoc[k]; if (x && x.dung != null) { t[k] += x.dung; co[k]++; } else if (x && x.hong) hg[k]++; }));
        const dongDH = (k, ten) => `${ten}: ${so(t[k])} m³${co[k] < 7 ? ` (${co[k]}/7 ngày có số${hg[k] ? `, ${hg[k]} ngày đồng hồ hỏng` : ''})` : ''}`;
        them({ viec: 'Đồng hồ nước', noi: 'ĐH1, ĐH2', kq: `${dongDH('DH01', 'ĐH1')}<br>${dongDH('DH02', 'ĐH2')}`, gc: '' }); }
      /* 0.26: villa khách đến (Đội khu vực kiểm tra trước giờ khách đến) */
      if (doi === 'Đội khu vực' && (d.KhachDen || []).length) {
        const theoN = {}; d.KhachDen.forEach((r) => { const n = r['Ngày đến']; if (ngs.includes(n) && (!theoN[n] || String(r['Giờ nhập'] || '') > String(theoN[n]['Giờ nhập'] || ''))) theoN[n] = r; });
        const ktM = {}; (d.KhachDenKT || []).forEach((r) => { const k = r['Ngày'] + '|' + r['Phòng']; if (!ktM[k] || String(r['Giờ ghi'] || '') > String(ktM[k]['Giờ ghi'] || '')) ktM[k] = r; });
        let tong = 0; let dat = 0; let loi = 0; let soPhieu = 0; const nKD = Object.keys(theoN).sort();
        nKD.forEach((n) => { let a = []; try { a = JSON.parse(theoN[n]['Danh sách'] || '[]'); } catch (e) { a = []; } tong += a.length;
          a.forEach((x) => { const k = ktM[n + '|' + x.p]; if (!k) return; if (k['Kết quả'] === 'Đạt') dat++; else { loi++; soPhieu += String(k['Phiếu'] || '').split(' | ').filter(Boolean).length; } }); });
        const chua = tong - dat - loi;
        if (tong) them({ viec: 'Kiểm tra villa khách đến', noi: `Ngày ${gopNgay(nKD)}`, kq: `<b>${tong} phòng</b> · đã kiểm ${dat + loi} (đạt ${dat}${loi ? `, không đạt ${loi} → ${soPhieu} phiếu` : ''})${chua ? ` · <span class="wa">chưa kiểm ${chua}</span>` : ''}`, gc: 'Theo danh sách Arrivals Trưởng bộ phận tải lên' }); }
      /* 4. việc giao khác (thường xuyên khác, việc kế hoạch, việc trong ngày) */
      const khac = {}; ngs.forEach((n) => Fall[n].viec.filter((v) => v.doi === doi && v.nguon !== 'DK' && !(v.nguon === 'HN' && HN_DAC_BIET.includes(v.maNguon.split(':')[1])) && v.nguon !== 'P').forEach((v) => {
        const k = v.ten.trim(); const x = khac[k] = khac[k] || { ten: k, ngay: [], tt: '', kl: '', noi: new Set() }; x.ngay.push(n); x.tt = v.trangThai; x.kl = v.kl && v.kl.chu; if (v.viTri) x.noi.add(v.viTri); }));
      Object.values(khac).forEach((x) => them({ viec: x.ten, noi: [...x.noi].join(' · ') || '—', kq: `${x.ngay.length === 7 ? '7/7 ngày' : 'Ngày ' + gopNgay(x.ngay)}${x.kl && x.kl !== '—' ? ' · ' + esc(x.kl) : ''}${x.tt && x.tt !== 'Xong' ? ` · <span class="wa">${esc(x.tt)}</span>` : ''}`, gc: '' }));
      /* 5. trồng cây + phát sinh (phiếu của đội có hoạt động trong tuần hoặc còn mở) */
      const a = tu; const b = cn(tu, 6) + ' 99';
      const phieu = d.Phieu.filter((p) => G.doiCuaDong('Phieu', p) === doi).filter((p) => { const tao = String(p['Giờ tạo'] || ''); const xong = String(p['Giờ xong'] || p['Giờ duyệt'] || ''); const mo = !/Đã duyệt|Báo xong|Hủy/.test(p['Trạng thái'] || ''); return tao <= b && (mo || xong >= a); });
      const tenP = (p) => { const l = p['Loại lỗi'] || ''; const t = l && !/^(Dịch hại mở|Kiểm tra lại)/.test(l) ? l : (p['Mô tả'] || l); return t.length > 90 ? t.slice(0, 88) + '…' : t; };
      const daMa = new Set(); const pTT = (p) => { const t = p['Trạng thái'] || ''; const x = String(p['Giờ xong'] || '').slice(0, 10); return /Đã duyệt/.test(t) ? `<span class="ok">Xong ${x ? n5(x) : ''}</span>` : /Báo xong/.test(t) ? `<span class="wa">Báo xong${x ? ' ' + n5(x) : ''}, chờ duyệt</span>` : `<span class="wa">${esc(t || 'Mở')}</span>`; };
      const ptrong = phieu.filter((p) => /Trồng cây/.test(p['Loại'] || '')); const pkhac = phieu.filter((p) => !/Trồng cây/.test(p['Loại'] || '')).filter((p) => { const k = (p['Mã phiếu'] || '') + (p['Loại lỗi'] || ''); if (daMa.has(k)) return false; daMa.add(k); return true; });
      if (ptrong.length) them({ viec: 'Trồng dặm / Trồng cải tạo', noi: ptrong.map((p, i) => `${i + 1}. ${esc(tenP(p))}${G.tenVT(p['Mã vị trí'], p['Vị trí khác']) ? ' · ' + esc(G.tenVT(p['Mã vị trí'], p['Vị trí khác'])) : ''}`).join('<br>'), kq: ptrong.map((p, i) => `${i + 1}. ${pTT(p)}`).join('<br>'), gc: ptrong.map((p) => esc(p['Mã phiếu'])).join(', ') });
      if (pkhac.length) them({ viec: 'Phát sinh', noi: pkhac.map((p, i) => `${i + 1}. ${esc(tenP(p))}`).join('<br>'), kq: pkhac.map((p, i) => `${i + 1}. ${pTT(p)}`).join('<br>'), gc: '' });
      d.ViecPhatSinh.filter((r) => G.doiCuaDong('ViecPhatSinh', r) === doi).forEach((r) => them({ viec: 'Việc phát sinh', noi: esc(r['Mô tả'] || r['Loại việc'] || ''), kq: `${n5(r['Ngày'])}${r['Số người'] ? ' · ' + r['Số người'] + ' người' : ''}${r['Số giờ'] ? ' · ' + so(r['Số giờ']) + ' giờ' : ''}`, gc: '' }));
      /* 6. so với kế hoạch tuần: định kỳ so đúng vị trí đã đăng ký; việc khác theo ghi nhận */
      const kh = ((opt.kh || {})[doi] || []); const dongDoi = (opt.dong || {})[doi] || []; const ct = (opt.ct || {})[doi] || {};
      const ngTk = (r) => String(r['Ngày xong'] || r['Ngày'] || '').slice(0, 10);
      const tkXong = d.TickDinhKy.filter((r) => (r['Trạng thái'] || 'Xong') === 'Xong' && ngTk(r) <= cn(tu, 6));
      const theoMa = {}; kh.filter((x) => x['Mã việc']).forEach((x) => { (theoMa[x['Mã việc']] = theoMa[x['Mã việc']] || []).push(x); });
      Object.keys(theoMa).forEach((ma) => {
        const vt = new Set(); const cum = []; theoMa[ma].forEach((x) => { const ds = String(x['Mã vị trí'] || '').split('|').filter(Boolean); if (ds.length) ds.forEach((v) => vt.add(v)); else (G.dsVT(ma) || []).filter((v) => v.cum === x['Cụm']).forEach((v) => vt.add(v.ma)); cum.push(x['Cụm'] + (ds.length ? ` (${ds.length} vị trí)` : '')); });
        const tkMa = tkXong.filter((r) => r['Mã việc'] === ma && vt.has(r['Mã vị trí']));
        const xongTuan = new Set(tkMa.filter((r) => ngTk(r) >= tu).map((r) => r['Mã vị trí'])); const xongTruoc = new Set(tkMa.filter((r) => ngTk(r) < tu && !xongTuan.has(r['Mã vị trí'])).map((r) => r['Mã vị trí']));
        const con = [...vt].filter((v) => !xongTuan.has(v) && !xongTruoc.has(v)); const r = rows.find((y) => y.ma === ma);
        const so_ = `Kế hoạch ${vt.size} vị trí (${cum.join(', ')}) · xong ${xongTuan.size} trong tuần${xongTruoc.size ? ` (+${xongTruoc.size} đã xong trước trong đợt)` : ''} · còn ${con.length}${con.length && con.length <= 8 ? ': ' + con.map((v) => G.tenVT(v)).join(', ') : ''}`;
        if (r) { r.gc = (r.gc ? r.gc + '<br>' : '') + esc(so_); if (con.length) r.canh = true; }
        else them({ ma, viec: tenViec(ma), noi: esc(cum.join(', ')), kq: '<span class="no">Chưa làm</span>', gc: esc(so_), canh: true });
      });
      kh.filter((x) => !x['Mã việc']).forEach((x) => { const dg = dongDoi.find((y) => y.maKHT === x['Mã KHT']); const ph = (ct.kh || {})['KHT|' + x['Mã KHT']];
        const tt = dg && dg.tt === 'co' ? (dg.kq === 'Đã xong' ? '<span class="ok">Đã xong</span>' : `<span class="wa">${esc(dg.kq || 'Đang làm')}</span>`) : dg && dg.tt === 'hoan' ? '<span class="wa">Hoãn</span>'
          : ph && /Đã làm/.test(ph.tt || '') ? '<span class="wa">Đội báo đã làm, chưa có nhật ký</span>' : `<span class="no">${ph && ph.tt ? esc(ph.tt) : 'Chưa có ghi nhận'}</span>`;
        if (rows.some((y) => y.viec === x['Nội dung'])) return;
        them({ viec: x['Nội dung'], noi: esc(G.tenVT(String(x['Mã vị trí'] || '').split('|')[0]) || x['Cụm'] || '—'), kq: tt + (x['Khối lượng'] ? ` · KH: ${esc(x['Khối lượng'])}` : ''), gc: [x['Nguồn'] && /Tiếp tục|Phiếu/.test(x['Nguồn']) ? esc(x['Nguồn']) : '', ph && ph.ly ? 'Lý do: ' + esc(ph.ly) : ''].filter(Boolean).join(' · '), canh: !(dg && dg.tt === 'co') }); });
      return rows;
    };

    const ra = { tu, den: cn(tu, 6), thieu, doi: {}, chuaRo: [] };
    DOI2.forEach((x) => { ra.doi[x] = bcDoi(x); });
    ra.chuaRo = dinhKyVatTu(Fr, '', Drest.TickDinhKy).map((r) => Object.assign(r, { gc: 'Tích / ghi bằng tài khoản không thuộc đội nào, không có nhật ký đội đi kèm · cần xác nhận', canh: true }));
    /* nhân lực: công trong ca (Sáng, Chiều), tăng ca, tổng; định biên theo ngày (CN 20) */
    ra.nl = ngs.map((n) => { const x = Fall[n].nhanLuc; return { ngay: n, ca: x.congCa, tc: x.tangCa, tong: x.cong, db: Fall[n].congHD, vang: x.vang.map((v) => ({ ten: v.ten, doi: v.doi, khi: v.khi })), doi: x.doi.map((y) => ({ doi: y.doi, ca: y.congCa, tc: y.tangCa })) }; });
    return ra;
  };

  /* ---------- KẾ HOẠCH TUẦN ---------- */
  /* khMoi: {doi: [KeHoachTuan tuần kế hoạch]} · bc: kết quả G.tuanBC tuần trước (lấy danh sách việc thường xuyên theo phân công) */
  G.tuanKH = (khMoi, thuongXuyen) => {
    const ra = {};
    DOI2.forEach((doi) => {
      const ds = (khMoi[doi] || []); const rows = [];
      const tx = (thuongXuyen || {})[doi] || []; if (tx.length) rows.push({ viec: 'Việc thường xuyên', noi: esc(tx.join(', ')), kl: 'Hằng ngày', gc: 'Theo phân công' });
      const theoMa = {}; ds.filter((x) => x['Mã việc']).forEach((x) => { (theoMa[x['Mã việc']] = theoMa[x['Mã việc']] || []).push(x); });
      Object.keys(theoMa).forEach((ma) => { let tong = 0; const noi = []; const kl = []; const nguon = [];
        theoMa[ma].forEach((x) => { const v = String(x['Mã vị trí'] || '').split('|').filter(Boolean); const n = v.length || (G.dsVT(ma) || []).filter((y) => y.cum === x['Cụm']).length; tong += n;
          noi.push(v.length ? (window.laPublic_ && window.laPublic_(x['Cụm']) ? G.tomVT(v) : `${x['Cụm']}: ${v.length <= 6 ? v.map((m) => G.tenVT(m)).join(', ') : v.length + ' vị trí'}`) : G.doiTenHien(x['Cụm'])); /* 25/12: Khu công cộng ghi tên từng vị trí */ if (x['Khối lượng'] && !/^\d+ vị trí$/.test(x['Khối lượng'])) kl.push(x['Cụm'] + ': ' + x['Khối lượng']);
          if (/Tiếp tục/.test(x['Nguồn'] || '')) nguon.push(x['Cụm']); });
        rows.push({ viec: G.dvTen(ma), noi: esc(noi.join(' · ')), kl: `${tong} vị trí${kl.length ? '<br>' + esc(kl.join('; ')) : ''}`, gc: nguon.length ? esc(nguon.join(', ')) + ': chuyển từ tuần trước' : '' }); });
      ds.filter((x) => !x['Mã việc']).forEach((x) => rows.push({ viec: x['Nội dung'], noi: esc(String(x['Mã vị trí'] || '').split('|').filter(Boolean).map((m) => G.tenVT(m)).join(', ') || x['Cụm'] || '—'),
        kl: x['Khối lượng'] ? esc(x['Khối lượng']) : '<span class="wa">Chưa ghi khối lượng</span>', gc: esc(/Tiếp tục/.test(x['Nguồn'] || '') ? 'Chuyển từ tuần trước' : /Phiếu/.test(x['Nguồn'] || '') ? 'Theo ' + x['Nguồn'].replace(/^Phiếu/, 'phiếu') : x['Nguồn'] || '') }));
      ra[doi] = rows;
    });
    return ra;
  };
  /* việc thường xuyên theo phân công của từng đội (từ báo cáo tuần) */
  G.tuanThuongXuyen = (bc) => { const o = {}; DOI2.forEach((doi) => { o[doi] = (bc.doi[doi] || []).filter((r) => /^(Vệ sinh|Tưới|Nhổ cỏ|Vận chuyển|Vườn ươm|Đồng hồ)/.test(r.viec) || (/ngày/.test(r.kq) && /7\/7 ngày/.test(r.kq) && !r.ma)).map((r) => r.viec); }); return o; };

  /* ---------- HIỂN THỊ (màn họp, màn đội, bản in dùng chung) ---------- */
  const CSS = `.tbm{border-collapse:collapse;width:100%;font-size:inherit}.tbm th,.tbm td{border:1px solid #2b3a30;padding:4px 6px;vertical-align:top;text-align:left}.tbm th{background:#E7EFE3;text-align:center}
    .tbm td.c{text-align:center}.tbm .ok{color:#0a6b2e;font-weight:700}.tbm .wa{color:#b4621e;font-weight:700}.tbm .no{color:#b3261e;font-weight:700}.tbm tr.canh td{background:#FFF7EE}
    .tbm .tong{background:#123524!important;color:#fff;font-weight:800;font-size:1.08em;text-align:center}.tbm .am{color:#b3261e;font-weight:700}.tbm .duong{color:#0a6b2e;font-weight:700}
    .chot{border:3px solid #123524;border-radius:8px;padding:8px 12px;margin:8px 0;background:#F1F7EE}.chot b.so{font-size:1.5em}.cuon{overflow-x:auto}`;
  G.tuanCSS = CSS;
  G.tuanHTML = {
    bc: (rows, rong) => `<div class="cuon"><table class="tbm"><tr><th style="width:4%">Stt</th><th style="width:20%">Nội dung công việc</th><th style="width:24%">Khu vực</th><th style="width:28%">Kết quả / Khối lượng</th><th>Ghi chú</th></tr>${rows.length ? rows.map((r, i) => `<tr${r.canh ? ' class="canh"' : ''}><td class="c">${i + 1}</td><td>${esc(r.viec)}</td><td>${r.noi || ''}</td><td>${r.kq || ''}</td><td>${r.gc || ''}</td></tr>`).join('') : `<tr><td colspan="5" class="c">${rong || 'Không có ghi nhận'}</td></tr>`}</table></div>`,
    kh: (rows) => `<div class="cuon"><table class="tbm"><tr><th style="width:4%">Stt</th><th style="width:22%">Nội dung công việc</th><th style="width:30%">Khu vực</th><th style="width:22%">Khối lượng kế hoạch</th><th>Ghi chú</th></tr>${rows.length ? rows.map((r, i) => `<tr><td class="c">${i + 1}</td><td>${esc(r.viec)}</td><td>${r.noi || ''}</td><td>${r.kl || ''}</td><td>${r.gc || ''}</td></tr>`).join('') : '<tr><td colspan="5" class="c"><b>Chưa đăng ký</b></td></tr>'}</table></div>`,
    nl: (nl) => {
      const T = (f) => nl.reduce((a, x) => a + f(x), 0); const ca = T((x) => x.ca); const tc = T((x) => x.tc); const tong = T((x) => x.tong); const db = T((x) => x.db);
      const thieuCa = T((x) => Math.max(0, x.db - x.ca)); const duCa = T((x) => Math.max(0, x.ca - x.db)); const cl = tong - db;
      const o = (v) => `<td class="c ${v < 0 ? 'am' : v > 0 ? 'duong' : ''}">${v ? dau(v) : '0'}</td>`;
      const vang = {}; nl.forEach((x) => x.vang.forEach((v) => { const k = v.ten; (vang[k] = vang[k] || { doi: v.doi, ngay: [] }).ngay.push(n5(x.ngay).slice(0, 2) + (v.khi && v.khi !== 'cả ngày' ? ' ' + v.khi : '')); }));
      return `<div class="cuon"><table class="tbm"><tr><th></th>${nl.map((x) => `<th>${G.thuNgan(x.ngay)} ${n5(x.ngay)}</th>`).join('')}<th class="tong">TỔNG</th></tr>
        <tr><td>Công trong ca</td>${nl.map((x) => `<td class="c">${so(x.ca)}</td>`).join('')}<td class="tong">${so(ca)}</td></tr>
        <tr><td>Định biên</td>${nl.map((x) => `<td class="c">${x.db}</td>`).join('')}<td class="tong">${so(db)}</td></tr>
        <tr><td>Chênh lệch trong ca</td>${nl.map((x) => o(x.ca - x.db)).join('')}<td class="tong">−${so(thieuCa)} / +${so(duCa)}</td></tr>
        <tr><td>Tăng ca (công)</td>${nl.map((x) => `<td class="c">${so(x.tc)}</td>`).join('')}<td class="tong">${so(tc)}</td></tr>
        <tr><td><b>Tổng công</b></td>${nl.map((x) => `<td class="c"><b>${so(x.tong)}</b></td>`).join('')}<td class="tong">${so(tong)}</td></tr>
        <tr><td><b>Chênh lệch tính cả tăng ca</b></td>${nl.map((x) => o(x.tong - x.db)).join('')}<td class="tong">${dau(cl)}</td></tr></table></div>
        <div class="chot">Chốt tuần: tổng công <b>${so(tong)}</b> / định biên <b>${so(db)}</b> → <b class="so ${cl < 0 ? 'am' : 'duong'}" style="color:${cl < 0 ? '#b3261e' : '#0a6b2e'}">${cl < 0 ? 'thiếu ' + so(-cl) : cl > 0 ? 'dư ' + so(cl) : 'đủ'} công</b>
          <div style="font-size:.9em;color:#5F6F64;margin-top:2px">Tham khảo: trong ca thiếu ${so(thieuCa)} công, dư ${so(duCa)} công (ngày dư không bù ngày thiếu) · tăng ca ${so(tc)} công (${so(tc * 8)} giờ)</div></div>
        ${Object.keys(vang).length ? `<div style="font-size:.92em"><b>Vắng:</b> ${Object.keys(vang).map((k) => `${esc(k)} (${vang[k].ngay.join(', ')})`).join(' · ')}</div>` : ''}`;
    },
  };

  /* hạn gửi báo cáo tuần: Chủ nhật cuối tuần báo cáo, 20:00 */
  G.hanGuiTuan = (ph) => ph.baoCao.den + ' 20:00';
  G.guiMuon = (ph, gio) => !!gio && String(gio).slice(0, 16) > G.hanGuiTuan(ph);
})();
