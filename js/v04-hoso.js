/* GreenLog 0.4 – hồ sơ cuối kỳ theo bộ mẫu đã duyệt HoSoCuoiKy_Mau_v3 (24/11/2026): bìa nhật ký, trang nhật ký hằng ngày,
   phiếu yêu cầu nghiệm thu YCNT (ngày 18), biên bản nghiệm thu BBNT (ngày 19), phụ lục kết quả dịch vụ kỳ, bảng công chi tiết. Luôn tiếng Việt. */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, q, chay, bao } = G;
  const hn = () => API.ngay();
  const goc = () => location.origin + location.pathname.replace(/index\.html$/, '');
  const IMG = (f) => goc() + 'img/hoso/' + f;
  const DK = '#123524', DK2 = '#1F4D2B', LI = '#C9E265', BG = '#F2F5EF', MU = '#5F6F64';
  const CT = { congTrinh: 'Khu nghỉ dưỡng Mövenpick Resort Waverly Phu Quoc', diaChi: 'Tổ 1, khu phố Ông Lang, đặc khu Phú Quốc, tỉnh An Giang', cdt: 'Công ty Cổ phần Ngôi Sao Cửa Dương', nt: 'Công ty TNHH Xây dựng và Cảnh quan Phú Quốc',
    hopDong: 'Dịch vụ cung cấp dịch vụ bảo trì, chăm sóc thảm cỏ, cây xanh, cây cảnh tại Khu nghỉ dưỡng Mövenpick Resort Waverly Phu Quoc' };
  const KY_NT = '<b>Mai Hòa Pháp</b><br><span class="mu">Trưởng Phòng Quản Lý Cảnh Quan</span>';
  const KY_KS = '<b>Lê Vũ</b><br><span class="mu">Trưởng bộ phận Cảnh Quan</span>';
  const BASE = `*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Be Vietnam Pro',Inter,Arial,sans-serif;color:#14261B;font-size:9.4px}
.pg{position:relative;overflow:hidden;background:#fff;width:210mm;height:297mm;padding:9mm 11mm 12mm;page-break-after:always}.pg.ngang{width:297mm;height:210mm;padding:6mm 9mm 10mm}
.top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid ${DK};padding-bottom:6px;margin-bottom:7px}
.logo{display:flex;gap:7px;align-items:center;font-weight:800;font-size:11.5px;color:${DK}}.logo i{width:22px;height:22px;border-radius:7px;background:${LI};display:grid;place-items:center;font-style:normal}
h1{font-size:16px;color:${DK};margin-top:5px}.meta{color:${MU};font-size:8.8px;line-height:1.5}
h2{font-size:10.5px;color:#fff;background:${DK};padding:4px 9px;border-radius:6px;margin:7px 0 4px;display:flex;justify-content:space-between}h2 b{color:${LI};font-weight:600}
table{width:100%;border-collapse:collapse}th{background:#E7EFE3;color:${DK};font-size:8.6px;text-align:left;padding:3px 5px;font-weight:700}td{padding:2.5px 5px;border-bottom:1px solid #E6ECE4;vertical-align:top}
.r{text-align:right}.c{text-align:center}.b{font-weight:700}.mu{color:${MU}}.red{color:#14261B}
.chip{display:inline-block;padding:1px 6px;border-radius:99px;font-size:8px;font-weight:700;white-space:nowrap}.g{background:#E5F4E4;color:#1F6B35}.o{background:#FCEBDD;color:#B4621E}.rd{background:#FBE3E2;color:#B33A36}.gr{background:#EEF1EC;color:${MU}}
.grid{display:grid;gap:7px}.box{background:${BG};border-radius:8px;padding:6px 8px}.box .k{font-size:8.3px;color:${MU}}.box .v{font-size:13px;font-weight:800;color:${DK}}
.ph{border-radius:6px;height:64px;object-fit:cover;width:100%}
.sig{display:flex;justify-content:space-around;text-align:center;margin-top:8px;font-size:9px}.cho-ky{height:40mm}
.pg.nk{display:flex;flex-direction:column}.nk-than{flex:1;min-height:0;overflow:hidden}.nk-dau{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid ${DK};padding-bottom:4px;margin-bottom:6px;font-size:9px;color:${MU}}.nk-dau b{color:${DK};font-size:11px}
.hang-anh{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:6px}.ph2{width:100%;height:46mm;object-fit:cover;border-radius:6px;display:block}.ph2.trong{background:#EEF1EC;display:grid;place-items:center;color:${MU};font-size:9px}
.cap{font-size:8.4px;margin-top:2px;line-height:1.3;height:22px;overflow:hidden}.tiep{font-size:8.6px;color:${MU};font-style:italic;margin:2px 0 3px}.ky{break-inside:avoid}
@media screen{.tong-trang{position:sticky;top:0;background:${DK};color:#fff;text-align:center;padding:6px;font:600 13px sans-serif;margin:-10px -10px 10px;z-index:2}}@media print{.tong-trang{display:none}}
.foot{position:absolute;bottom:6mm;left:11mm;right:11mm;display:flex;justify-content:space-between;color:${MU};font-size:8px;border-top:1px solid #E6ECE4;padding-top:3px}
.ck{display:inline-block;width:9px;height:9px;border:1.3px solid ${DK};border-radius:2px;margin-right:4px;vertical-align:-1px}.ck.x{background:${DK}}
.tnr{font-family:'Times New Roman',Tinos,serif;color:#000;font-size:13px}`;
  const HDR = `Công trình: ${CT.congTrinh} · ${CT.diaChi}<br>Chủ đầu tư: ${CT.cdt} · Nhà thầu: ${CT.nt}`;
  const top = (title, right) => `<div class="top"><div><div class="logo"><i>✓</i>GreenLog · Bộ phận Cảnh quan</div><h1>${title}</h1><div class="meta">${HDR}</div></div><div class="meta" style="text-align:right"><div style="display:flex;gap:10px;justify-content:flex-end;align-items:center;margin-bottom:5px"><img src="${IMG('mvp.svg')}" style="height:26px"><img src="${IMG('pqc.svg')}" style="height:32px"></div>${right}</div></div>`;
  const soKy = (k) => k.ten.slice(1, 3) + '-' + k.ten.slice(4); // 11-2026
  const maKy = (k) => k.ten.slice(6, 8) + k.ten.slice(1, 3); // 2611
  const quyenSo = (k) => { const [mm, yy] = k.ten.slice(1).split('.').map(Number); const goc_ = G.caiDat('Quyển nhật ký gốc', '2026-11:2'); const [gk, gs] = goc_.split(':'); const [gy, gm] = gk.split('-').map(Number); return String((yy - gy) * 12 + (mm - gm) + +gs).padStart(2, '0'); };

  async function taiKy(k) {
    const loc = { 'Ngày': { tu: k.tu, den: k.den } };
    const d = await G.docNhieu([{ bang: 'DiemDanh', loc }, { bang: 'DuyetCong', loc }, { bang: 'GiaoViecNgay', loc }, { bang: 'NgayLamViec', loc }, { bang: 'DongHoNuoc', loc: { 'Ngày': { tu: G.congNgay(k.tu, -3), den: k.den } } },
      { bang: 'VanChuyen', loc }, { bang: 'NhatKyPhunBon', loc: { 'Ngày giờ': { tu: k.tu, den: k.den + ' 99' } } }, { bang: 'NhatKyPhunBonChiTiet', gioiHan: 8000 }, { bang: 'ViecPhatSinh', loc }, { bang: 'KhoKhan', loc }, { bang: 'NhacNho', loc },
      { bang: 'AnhNgay', loc }, { bang: 'Tuoi', loc }, { bang: 'ViecHangNgay', loc }, { bang: 'TickDinhKy', loc: { 'Kỳ': k.ten } }, { bang: 'ChamDiem', loc }, { bang: 'Phieu', gioiHan: 2000 }, { bang: 'VuonUom', loc }, { bang: 'VuonUomNoiThat', loc }, { bang: 'SoTrongCay', gioiHan: 3000 }, { bang: 'NghiemThu', loc: { 'Kỳ': k.ten } }]);
    Object.keys(d).forEach((x) => { d[x] = d[x] || []; }); return d;
  }

  /* ---- (1) BÌA ---- */
  const bia = (k) => `<div class="pg tnr" style="padding:0"><div style="position:absolute;inset:14mm;border:4px double #000;padding:20mm 14mm 14mm">
    <div style="display:flex;justify-content:space-between;align-items:center;margin:-10mm 0 8mm"><img src="${IMG('mvp.svg')}" style="height:46px"><img src="${IMG('pqc.svg')}" style="height:58px"></div><div class="c b" style="font-size:40px">NHẬT KÝ THI CÔNG</div>
    <div class="c b" style="font-size:16px;margin-top:6px">Quyển số (No): ${quyenSo(k)} (BẢN CHÍNH)</div><div class="c b" style="font-size:16px">(Từ ngày ${G.ngayVN(k.tu)} đến ngày ${G.ngayVN(k.den)})</div>
    <table style="margin:14mm auto 0;font-size:13.5px;line-height:1.5;width:92%"><tr><td class="b" style="width:30%;vertical-align:top;border:0">Hợp đồng:</td><td class="b" style="border:0">${CT.hopDong}</td></tr><tr><td class="b" style="border:0">Địa điểm:</td><td class="b" style="border:0">${CT.diaChi}</td></tr><tr><td class="b" style="border:0">Chủ đầu tư:</td><td class="b" style="border:0">${CT.cdt}</td></tr><tr><td class="b" style="border:0">Đơn vị thi công:</td><td class="b" style="border:0">${CT.nt}</td></tr></table>
    <img src="${IMG('cover_aerial.jpg')}" style="display:block;margin:12mm auto 0;width:150mm;height:106mm;object-fit:cover"><div class="c b" style="position:absolute;bottom:14mm;left:0;right:0;font-size:15px;font-style:italic">PHÚ QUỐC, ${k.den.slice(0, 4)}</div></div></div>`;

  /* ---- (2) TRANG NHẬT KÝ HẰNG NGÀY ---- */
  /* 03/12: nhật ký thi công là hồ sơ với nhà thầu → bỏ mọi việc của nhân viên nội bộ (Hiệp, Nghị): việc, phiếu, ảnh, phun bón, nhắc nhở, khó khăn, vườn ươm nội thất */
  function boNoiBo(d) {
    const nb = new Set(((S.dm && S.dm.nguoi) || []).filter((x) => /nội bộ/i.test(x.nhom || '')).map((x) => x.ten).concat(((S.dm && S.dm.congnhan) || []).filter((x) => /nội bộ/i.test((x.doi || '') + ' ' + (x.nhom || ''))).map((x) => x.ten)));
    const laNB = (r) => /nội bộ/i.test(String(r['Đội'] || '') + ' ' + String(r['Giao đội'] || '') + ' ' + String(r['Giao cho'] || '')) || nb.has(r['Người ghi']) || nb.has(r['Người']) || nb.has(r['Giao cho']) || nb.has(r['Giao đội']) || nb.has(r['Người gửi']) || nb.has(r['Người tick']);
    const o = {}; Object.keys(d).forEach((k) => { o[k] = Array.isArray(d[k]) ? d[k].filter((r) => !laNB(r)) : d[k]; });
    o.VuonUomNoiThat = []; return o;
  }
  function trangNK(d, ngay, k, stt) {
    d = boNoiBo(d);
    const dd = d.DiemDanh.filter((r) => r['Ngày'] === ngay); const nlv = d.NgayLamViec.filter((r) => r['Ngày'] === ngay); const chot = nlv.filter((r) => r['Loại'] === 'Chốt ngày');
    const dem = (doi, b) => dd.filter((r) => (doi ? r['Đội'] === doi : true) && r['Buổi'] === b && /Có mặt/.test(r['Trạng thái (Có mặt/Vắng/Về sớm)'])).length;
    const cong = (doi) => dd.filter((r) => !doi || r['Đội'] === doi).reduce((a, r) => a + (+r['Công'] || 0), 0);
    const anhTT = (doi) => { const x = d.DuyetCong.find((r) => r['Ngày'] === ngay && r['Đội'] === doi && r['Buổi'] === 'Sáng'); const g_ = x ? String(x['Giờ gửi']).slice(11, 16) : ''; return x ? (g_ > '07:30' ? `<span class="chip o">${esc(g_)} · gửi muộn</span>` : `<span class="chip g">${esc(g_)}</span>`) : '<span class="mu">—</span>'; };
    /* 0.22.4: ghi đủ tên người vắng, vắng 2 buổi gom "cả ngày"; tách thiếu định biên (chưa có người trong danh sách điểm danh) */
    const vangR = dd.filter((r) => !/Có mặt/.test(r['Trạng thái (Có mặt/Vắng/Về sớm)'])); const vangG = {};
    vangR.forEach((r) => { const t = r['Họ tên'] || ''; const x = vangG[t] = vangG[t] || { b: new Set(), ly: new Set() }; x.b.add(r['Buổi']); if (r['Lý do']) x.ly.add(r['Lý do']); });
    const vang = Object.keys(vangG).map((t) => `${t} (${vangG[t].b.size > 1 ? 'cả ngày' : [...vangG[t].b][0].toLowerCase()}${vangG[t].ly.size ? ', ' + [...vangG[t].ly].join('; ') : ''})`);
    const coTen = (b) => new Set(dd.filter((r) => r['Buổi'] === b).map((r) => r['Mã CN'] || r['Họ tên'])).size;
    const thieuDB = G.congHD(ngay) === 20 ? 0 : Math.max(0, 31 - Math.max(coTen('Sáng'), coTen('Chiều')));
    const cn20 = G.congHD(ngay) === 20; // Chủ nhật, ngày lễ: định biên 20
    const so0 = (x) => G.so(Math.round(+x || 0), 0); const so1_ = (x) => G.so(Math.round((+x || 0) * 10) / 10, 1); const binh05 = (x) => G.so(Math.round((+x || 0) * 2) / 2, 1);
    const dvChuan = (u) => (/^ml$/i.test(String(u || '').trim()) ? 'ml' : String(u || '').trim());
    const soDV = (x, u) => (/^(ml|g)$/i.test(dvChuan(u)) ? so0(x) : so1_(x));
    const dh = (ma) => { const t = G.dungNuoc(d.DongHoNuoc.filter((x) => x['Mã đồng hồ'] === ma)); return t[ngay] != null ? t[ngay] : null; };
    const n1 = dh('DH01'), n2 = dh('DH02');
    const dhTruoc = (ma) => { const t = G.dungNuoc(d.DongHoNuoc.filter((x) => x['Mã đồng hồ'] === ma)); const h = G.congNgay(ngay, -1); return t[h] != null ? t[h] : null; };
    const nuocTxt = (ma, v) => `${ma === 'DH01' ? 'Đồng hồ 1' : 'Đồng hồ 2'}: ${v == null ? 'chưa có số' : G.so(v, 1) + ' m³'}${dhTruoc(ma) != null ? ' (hôm trước ' + G.so(dhTruoc(ma), 1) + ' m³)' : ''}`; const vc = d.VanChuyen.filter((r) => r['Ngày'] === ngay);
    const gv = d.GiaoViecNgay.filter((r) => r['Ngày'] === ngay);
    const mua = d.Tuoi.some((r) => r['Ngày'] === ngay && r['Hôm nay mưa'] === 'Có');
    const chip = (t) => (t === 'Xong' ? '<span class="chip g">Xong</span>' : t === 'Làm một phần' ? '<span class="chip o">Một phần</span>' : t === 'Chưa làm' ? '<span class="chip rd">Hoãn</span>' : t === 'Chưa xong' ? '<span class="chip o">Chưa xong</span>' : `<span class="chip gr">${esc(t || '')}</span>`);
    const phN = (d.Phieu || []).filter((p) => String(p['Giờ tạo'] || '').slice(0, 10) === ngay || String(p['Giờ xong'] || p['Giờ báo xong'] || '').slice(0, 10) === ngay);
    const ttPh = (t) => (/Báo xong|Đã duyệt/.test(t) ? 'Xong' : /Đang xử lý/.test(t) ? 'Làm một phần' : 'Chưa làm');
    /* 175+198: mục 2 gọn: gom theo việc, gộp vị trí; Đội khu vực là bảng cụm (vệ sinh · nhổ cỏ · tưới) + việc khác gom lại */
    const MUC = { 'Xong': 0, 'Làm một phần': 1, 'Chưa làm': 2 };
    const gopVT = (ds) => { const u = [...new Set(ds.flatMap((x) => String(x || '').split(/\s*[,|]\s*/)).filter(Boolean))]; const vil = u.filter((x) => /^Villa\s*\d+/i.test(x)).map((x) => +x.match(/\d+/)[0]).sort((a, b) => a - b);
      const khac = u.filter((x) => !/^Villa\s*\d+/i.test(x)); let vs = ''; if (vil.length) { const r = []; let i = 0; while (i < vil.length) { let j = i; while (j + 1 < vil.length && vil[j + 1] === vil[j] + 1) j++; r.push(j > i + 1 ? vil[i] + '–' + vil[j] : vil.slice(i, j + 1).join(', ')); i = j + 1; } vs = 'Villa ' + r.join(', '); }
      const all = (vs ? [vs] : []).concat(khac); return all.length > 4 ? all.slice(0, 3).join(' · ') + ` · và ${all.length - 3} nơi khác` : all.join(' · '); };
    const gomViec = (rows) => { const g = {}; rows.forEach((r) => { const k = r['Nội dung'] || ''; (g[k] = g[k] || []).push(r); });
      return Object.keys(g).map((k) => { const ds = g[k]; let tt = ds.map((r) => r['Trạng thái']).sort((x, y) => (MUC[y] ?? 1) - (MUC[x] ?? 1))[0]; if (tt === 'Đang làm' && chot.length && ds.every((r) => /^HN:/.test(String(r['Mã nguồn'] || '')))) tt = 'Chưa xong'; const td = ds.filter((r) => r['Tiến độ'] && r['Trạng thái'] !== 'Xong').map((r) => +r['Tiến độ'] || 0);
        const ng = [...new Set(ds.flatMap((r) => String(r['Người'] || '').split(/\s*,\s*/)).filter(Boolean))];
        return `<tr><td>${esc(k)}${ds.length > 1 ? ` <span class="mu">(${ds.length})</span>` : ''}</td><td>${esc(gopVT(ds.map((r) => r['Vị trí'])))}</td><td class="mu">${esc(ng.join(', '))}</td><td>${chip(tt)}${td.length ? ' ~' + Math.round(td.reduce((a, x) => a + x, 0) / td.length) + '%' : ''}${tt === 'Xong' ? '' : ds.map((r) => r['Lý do']).filter(Boolean).slice(0, 1).map((x) => ' ' + esc(x === 'Khác' ? 'Khác (chưa ghi rõ lý do)' : x)).join('')}</td></tr>`; }).join(''); };
    const viecDoi = (doi) => gv.filter((r) => r['Đội'] === doi).concat(phN.filter((p) => p['Giao cho'] === doi && !gv.some((r) => r['Mã nguồn'] === 'P:' + p['Mã phiếu'])).map((p) => ({ 'Nội dung': '📋 Phiếu ' + (p['Mô tả'] || p['Loại lỗi'] || ''), 'Vị trí': G.tenVT(p['Mã vị trí'], p['Vị trí khác']), 'Người': p['Người nhận'] || '', 'Trạng thái': ttPh(p['Trạng thái']) })));
    const hdn = (d.ViecHangNgay || []).filter((r) => r['Ngày'] === ngay); const tuoiN = d.Tuoi.filter((r) => r['Ngày'] === ngay);
    const vtAp = ((S.dm && S.dm.vitri) || []).filter((v) => v.ap === 'Có' && v.cum); const cums = [...new Set(vtAp.map((v) => v.cum))].sort((a, b) => String(a).localeCompare(String(b), 'vi', { numeric: true }));
    const nguoiCum = (c) => ((S.dm && S.dm.khu) || []).filter((x) => x['Cụm'] === c).map((x) => (((S.dm && S.dm.congnhan) || []).find((n) => n.ma === x['Mã CN']) || {}).ten || '').filter(Boolean).map((t) => t.split(' ').pop());
    const dau = (ma, c) => { const r = hdn.find((x) => x['Mã việc'] === ma && x['Cụm'] === c); return r ? (r['Trạng thái'] === 'Xong' ? '✓' : '½') : '<span class="mu">—</span>'; };
    const tuoiCum = (c) => { const vs = vtAp.filter((v) => v.cum === c).map((v) => v.ma); const n = tuoiN.filter((r) => vs.includes(r['Mã vị trí']) && /Đã tưới|Xong|Không cần/.test(r['Trạng thái'] || '')).length; return n ? (n >= vs.length ? '✓' : n + '/' + vs.length) : '<span class="mu">—</span>'; };
    const bangCum = cums.length ? `<tr><td colspan="4" style="padding:0"><table style="margin:0"><tr><th>Cụm</th><th>Người phụ trách</th><th class="r">Vệ sinh</th><th class="r">Nhổ cỏ</th><th class="r">Tưới</th></tr>${cums.map((c) => `<tr><td>${esc(c)}</td><td class="mu">${esc(nguoiCum(c).join(', '))}</td><td class="r">${dau('DV10', c)}</td><td class="r">${dau('DV11', c)}</td><td class="r">${tuoiCum(c)}</td></tr>`).join('')}</table></td></tr>` : '';
    const vuDong = (() => { const r = (d.VuonUom || []).concat(d.VuonUomNoiThat || []).filter((x) => x['Ngày'] === ngay && x['Tên cây']); if (!r.length) return ''; const u = r.filter((x) => x['Loại ghi'] !== 'Xuất vườn'), xv = r.filter((x) => x['Loại ghi'] === 'Xuất vườn');
      return `<tr><td>🌱 Vườn ươm</td><td colspan="2" class="mu">${u.length ? 'ươm ' + u.length + ' loại' : ''}${u.length && xv.length ? ' · ' : ''}${xv.length ? 'xuất ' + xv.length + ' loại' : ''}</td><td>${chip('Xong')}</td></tr>`; })();
    const thuongNgay = /^(Vệ sinh|Nhổ cỏ|Tưới)/;
    /* 0.22.4: việc khu vực chỉ tính Xong khi mọi cụm đều ✓ (½ không tính xong) */
    const htCum = (ma) => cums.every((c) => (ma === 'DV09' ? tuoiCum(c) === '✓' : dau(ma, c) === '✓'));
    const xongThat = (r) => { if (r['Trạng thái'] !== 'Xong') return false; const m = /^HN:(DV09|DV10|DV11)$/.exec(String(r['Mã nguồn'] || '')); return m && r['Đội'] === 'Đội khu vực' && cums.length ? htCum(m[1]) : true; };
    const xong = gv.filter(xongThat).length;
    const wrows = `<tr><td colspan="4" class="b" style="background:${BG};color:${DK}">Đội cơ động · ${dem('Đội cơ động', 'Sáng')} người</td></tr>` + (gomViec(viecDoi('Đội cơ động')) || '<tr><td colspan="4" class="mu">Không có kế hoạch ngày</td></tr>')
      + `<tr><td colspan="4" class="b" style="background:${BG};color:${DK}">Đội khu vực · ${dem('Đội khu vực', 'Sáng')} người · ${cums.length} cụm</td></tr>` + bangCum + gomViec(viecDoi('Đội khu vực').filter((r) => !thuongNgay.test(r['Nội dung'] || ''))) + vuDong
      + `<tr><td>💧 Nước tưới sử dụng</td><td colspan="3">${esc(nuocTxt('DH01', n1))} · ${esc(nuocTxt('DH02', n2))}</td></tr>`;
    const nk = d.NhatKyPhunBon.filter((r) => String(r['Ngày giờ']).slice(0, 10) === ngay);
    /* 175: mục 3 chỉ tổng theo sản phẩm, tách Phun / Bón gốc, liều giữ nguyên để đối chiếu, một dòng tổng */
    const LPB = 'Loại (Phun thuốc/Phun phân bón lá/Bón gốc)'; const ct = d.NhatKyPhunBonChiTiet.filter((c) => nk.some((n) => n['Mã NK'] === c['Mã NK']));
    const gopSP = (goc) => { const g = {}; ct.forEach((c) => { const n = nk.find((x) => x['Mã NK'] === c['Mã NK']); if ((n[LPB] === 'Bón gốc') !== goc) return; const k = c['Sản phẩm'] + '|' + dvChuan(c['ĐVT']) + (goc ? '|' + (n['Nhóm cây'] || '') : '');
        const x = g[k] = g[k] || { sp: c['Sản phẩm'], dvt: dvChuan(c['ĐVT']), nhom: goc ? n['Nhóm cây'] || '' : '', tong: 0, binh: 0, lieu: new Set(), viec: new Set(), cl: 0, vt: 0 };
        x.tong += +c['Tổng lượng'] || 0; x.binh += +n['Số bình'] || 0; if (c['Liều / bình']) x.lieu.add(G.so(+c['Liều / bình'] || 0, 1) + ' ' + dvChuan(c['ĐVT'])); x.viec.add([n[LPB] === 'Phun phân bón lá' ? 'Bón lá' : n[LPB] === 'Bón gốc' ? '' : 'Phun', n['Nhóm cây']].filter(Boolean).join(' ')); x.cl = Math.max(x.cl, +n['Cách ly dài nhất (ngày)'] || 0); x.vt += String(n['Mã vị trí'] || '').split('|').filter((v) => v.trim()).length; });
      return Object.values(g); };
    const phun = gopSP(false), bon = gopSP(true);
    /* 0.22.4: bỏ cột cách ly (chỉ theo dõi trên app), làm tròn số, bón tách theo nhóm cây, không cộng chéo các sản phẩm */
    const vt = (phun.length ? `<tr><td colspan="3" class="b" style="background:${BG};color:${DK}">Phun · ${binh05(nk.filter((n) => n[LPB] !== 'Bón gốc').reduce((a, n) => a + (+n['Số bình'] || 0), 0))} bình 16 L</td></tr>` + phun.map((x) => `<tr><td>${esc(x.sp)}<div class="mu">${esc([...x.viec].join(', '))}</div></td><td>${esc([...x.lieu].join(' / ') || '—')}/bình${x.binh ? ' × ' + binh05(x.binh) + ' bình' : ''}</td><td class="r">${soDV(x.tong, x.dvt)} ${esc(x.dvt)}</td></tr>`).join('') : '')
      + (bon.length ? `<tr><td colspan="3" class="b" style="background:${BG};color:${DK}">Bón gốc</td></tr>` + bon.map((x) => `<tr><td>${esc(x.sp)}<div class="mu">${esc(x.nhom ? 'Bón ' + x.nhom.toLowerCase() : '')}</div></td><td class="mu">${x.vt ? x.vt + ' vị trí' : ''}</td><td class="r">${soDV(x.tong, x.dvt)} ${esc(x.dvt)}</td></tr>`).join('') : '');
    const vu = '';
    const ps = d.ViecPhatSinh.filter((r) => r['Ngày'] === ngay).map((r) => `<tr><td><span class="chip o">Phát sinh</span> ${esc(r['Mô tả'])}${r['Số người'] ? ' · ' + esc(r['Số người']) + ' người' : ''}${r['Số giờ'] ? ' · ' + esc(r['Số giờ']) + ' giờ' : ''}</td></tr>`)
      .concat(d.KhoKhan.filter((r) => r['Ngày'] === ngay).map((r) => `<tr><td><span class="chip rd">Khó khăn</span> ${esc(r['Loại'])}: ${esc(r['Mô tả'])}</td></tr>`))
      .concat(d.NhacNho.filter((r) => r['Ngày'] === ngay).map((r) => `<tr><td>${/khách|phàn nàn|complain|guest/i.test(r['Nội dung'] || '') ? '<span class="chip rd">Phản ánh khách</span>' : '<span class="chip gr">Nhắc nhở</span>'} ${esc(r['Nguồn'])}: ${esc(r['Nội dung'])}${r['Trạng thái'] === 'Đã xong' ? ' → xong' : ''}</td></tr>`)).join('') || '<tr><td class="mu">Không có</td></tr>';
    const anh = [...new Set(d.AnhNgay.filter((r) => r['Ngày'] === ngay).map((r) => r['Link ảnh']).concat(d.DuyetCong.filter((r) => r['Ngày'] === ngay).flatMap((r) => API.dsAnh(r['Ảnh tập thể'])))
      .concat(d.TickDinhKy.filter((r) => (r['Ngày xong'] || r['Ngày']) === ngay).flatMap((r) => API.dsAnh(r['Ảnh'])))
      .concat(gv.flatMap((r) => API.dsAnh(r['Ảnh']))).concat(phN.flatMap((p) => API.dsAnh(p['Ảnh sau']))).filter(Boolean))].slice(0, 12);
    const yk = chot.map((r) => r['Ý kiến giám sát']).filter(Boolean).join(' · ') || '';
    const nguoiLap = [...new Set(nlv.map((r) => r['Người ghi']).filter(Boolean))].join(' · ') || 'Phan Văn Thìn · Phạm Nhật Trường';
    const daChot = chot.length && chot.every((r) => r['Trạng thái'] === 'Đã chốt');
    /* 07/12 (nâng cấp 08): nhật ký là dòng nội dung, trình duyệt tự chia thành nhiều trang A4 dọc (Trang X/Y), không giới hạn số trang,
       bảng dài lặp lại hàng tiêu đề, ảnh không bị cắt, khối ý kiến + chữ ký luôn đi cùng nhau ở cuối. Ảnh: điểm danh 2 ca + 1 ảnh đại diện mỗi đầu việc. */
    /* 0.22.4: khối lượng việc định kỳ trong ngày (căn cứ nghiệm thu) */
    const ttT = (r) => r['Trạng thái'] || 'Xong'; const ngT = (r) => r['Ngày xong'] || r['Ngày'];
    const tkN = d.TickDinhKy.filter((r) => ngT(r) === ngay || (ttT(r) === 'Đang làm' && r['Ngày'] === ngay));
    const dkV = [...new Set(tkN.map((r) => r['Mã việc']))].map((ma) => { const v = (S.dm.dauviec || []).find((x) => x.ma === ma) || { ten: ma }; const r1 = tkN.filter((r) => r['Mã việc'] === ma);
      const xN = new Set(r1.filter((r) => ttT(r) === 'Xong').map((r) => r['Mã vị trí'])).size; const dN = new Set(r1.filter((r) => ttT(r) === 'Đang làm').map((r) => r['Mã vị trí'])).size;
      const tong = (G.dsVT ? G.dsVT(ma).length : 0) || 0; const lk_ = new Set(d.TickDinhKy.filter((r) => r['Mã việc'] === ma && ttT(r) === 'Xong' && ngT(r) <= ngay).map((r) => r['Mã vị trí'])).size;
      const ng = [...new Set(r1.map((r) => r['Người tick']).filter(Boolean))]; return { ten: v.ten, xN, dN, tong, lk: tong ? Math.min(lk_, tong) : lk_, ng }; }).filter((x) => x.xN || x.dN).sort((a, b) => b.xN - a.xN);
    const dkTong = dkV.reduce((a, x) => a + x.xN, 0);
    const dkHtml = `<h2>3. Khối lượng việc định kỳ<b>${dkTong ? dkTong + ' vị trí xong · ' + dkV.length + ' việc' : ''}</b></h2><table class="chia" data-ten="3. Khối lượng việc định kỳ"><tr><th style="width:34%">Việc</th><th class="r">Xong hôm nay</th><th class="r">Lũy kế kỳ</th><th>Người ghi</th></tr>${dkV.map((x) => `<tr><td>${esc(x.ten)}</td><td class="r b">${x.xN} vị trí${x.dN ? ` <span class="mu">· ${x.dN} đang làm</span>` : ''}</td><td class="r">${x.lk}${x.tong ? '/' + x.tong + ' · ' + Math.round(x.lk / x.tong * 100) + '%' : ''}</td><td class="mu">${esc(x.ng.map((t) => t.split(' ').pop()).join(', '))}</td></tr>`).join('') || '<tr><td colspan="4" class="mu">Không có việc định kỳ trong ngày</td></tr>'}</table>`;
    const lk = G.anhLienKet ? G.anhLienKet(d, ngay) : { dd: { 'Sáng': [], 'Chiều': [] }, viec: [] };
    const oAnh = (a, c1, c2) => `<div class="o-anh">${a ? `<img class="ph2" src="${esc(API.anhUrl(a))}">` : '<div class="ph2 trong">📷 Chưa có ảnh minh chứng</div>'}<div class="cap"><b>${esc(c1)}</b>${c2 ? `<br><span class="mu">${esc(c2)}</span>` : ''}</div></div>`;
    const hangAnh = (ds) => { const o = []; for (let i = 0; i < ds.length; i += 3) o.push(`<div class="khoi hang-anh">${ds.slice(i, i + 3).join('')}</div>`); return o.join(''); };
    ['Sáng', 'Chiều'].forEach((b) => { const da = new Set(); lk.dd[b] = lk.dd[b].filter((a) => { const k_ = a.doi || ''; if (da.has(k_)) return false; da.add(k_); return true; }); }); // 0.22.4: mỗi đội mỗi ca 1 ảnh
    const anhDD = ['Sáng', 'Chiều'].flatMap((b) => (lk.dd[b].length ? lk.dd[b].map((a) => oAnh(a.anh, 'Điểm danh ca ' + b.toLowerCase(), (a.doi || '') + (a.gio ? ' · ' + a.gio : ''))) : [oAnh('', 'Điểm danh ca ' + b.toLowerCase(), 'Chưa có ảnh tập thể')]));
    const nhomViec = {}; lk.viec.filter((v) => v.tt !== 'Chưa làm').forEach((v) => { const k = v.doi + '|' + v.ten; const x = nhomViec[k] = nhomViec[k] || { ten: v.ten, doi: v.doi, vt: [], anh: '' }; if (v.vt) x.vt.push(v.vt); if (!x.anh && v.anh) x.anh = v.anh; });
    const anhViec = Object.values(nhomViec).filter((x) => x.anh).map((x) => oAnh(x.anh, x.ten.replace(/^[^\wÀ-ỹ]+/, ''), [x.doi, gopVT(x.vt)].filter(Boolean).join(' · ')));
    const thieuAnh = Object.values(nhomViec).filter((x) => !x.anh).map((x) => x.ten.replace(/^[^\wÀ-ỹ]+/, ''));
    const maNK = 'NK-' + ngay.replace(/-/g, '');
    return `<div class="nk-nguon" data-ma="${maNK}" data-ngay="${G.thu(ngay)} ${G.ngayVN(ngay)}">
      <div class="khoi">${top('NHẬT KÝ THI CÔNG HẰNG NGÀY', `Ngày <b style="color:#14261B">${G.thu(ngay)} ${G.ngayVN(ngay)}</b><br>Trang số ${String(stt).padStart(3, '0')} · kỳ ${G.ngayVN(k.tu).slice(0, 5)}–${G.ngayVN(k.den).slice(0, 5)}<br>${daChot ? `<span class="chip g">Đã chốt · Trưởng bộ phận duyệt</span>` : chot.length ? '<span class="chip o">Tổ trưởng đã chốt · chờ duyệt</span>' : '<span class="chip gr">Chưa chốt ngày</span>'}`)}</div>
      <div class="khoi"><div class="grid" style="grid-template-columns:repeat(6,1fr)"><div class="box"><div class="k">Thời tiết</div><div class="v">${mua ? 'Có mưa' : 'Không mưa'}</div><div class="k">${mua ? 'Tổ trưởng báo mưa, không tưới' : 'theo tổ trưởng'}</div></div>
        <div class="box"><div class="k">Công thực tế / HĐ</div><div class="v">${G.so(cong())}/${G.congHD(ngay)}</div><div class="k">${dem('', 'Sáng')} người · chênh ${cong() - G.congHD(ngay) > 0 ? '+' : ''}${G.so(cong() - G.congHD(ngay))}</div></div>
        <div class="box"><div class="k">Định kỳ hôm nay</div><div class="v">${dkTong} vị trí</div><div class="k">${dkV.length} việc</div></div>
        <div class="box"><div class="k">Kế hoạch ngày</div><div class="v">${xong}/${gv.length} việc</div><div class="k">${gv.length - xong ? gv.length - xong + ' chưa xong trọn' : 'xong hết'}</div></div>
        <div class="box"><div class="k">Phiếu</div><div class="v">${phN.length}</div><div class="k">${phN.length ? phN.filter((p) => /Báo xong|Đã duyệt/.test(p['Trạng thái'])).length + ' đã xử lý' : 'không có'}</div></div>
        <div class="box"><div class="k">Vận chuyển</div><div class="v">${vc.reduce((a, r) => a + (+r['Số chuyến'] || 0), 0)} chuyến</div><div class="k">rác cắt tỉa ${vc.filter((r) => r['Nhóm'] === 'Rác cắt tỉa').reduce((a, r) => a + (+r['Số chuyến'] || 0), 0)}</div></div></div></div>
      <h2>1. Nhân lực<b>${vang.length ? vang.length + ' người vắng' : 'Không ai vắng'}${thieuDB ? ' · thiếu định biên ' + thieuDB : ''}</b></h2>
      <table class="chia" data-ten="1. Nhân lực"><tr><th>Đội</th><th class="r">Định biên</th><th class="r">Sáng</th><th class="r">Chiều</th><th class="r">Công</th><th>Ảnh tập thể</th></tr>
        <tr><td>Quản lý</td><td class="r">${cn20 ? '—' : 1}</td><td class="r">${dem('Quản lý nhà thầu', 'Sáng')}</td><td class="r">${dem('Quản lý nhà thầu', 'Chiều')}</td><td class="r">${G.so(cong('Quản lý nhà thầu'))}</td><td class="mu">—</td></tr>
        <tr><td>Đội cơ động</td><td class="r">${cn20 ? '—' : 10}</td><td class="r">${dem('Đội cơ động', 'Sáng')}</td><td class="r">${dem('Đội cơ động', 'Chiều')}</td><td class="r">${G.so(cong('Đội cơ động'))}</td><td>${anhTT('Đội cơ động')}</td></tr>
        <tr><td>Đội khu vực</td><td class="r">${cn20 ? '—' : 20}</td><td class="r">${dem('Đội khu vực', 'Sáng')}</td><td class="r">${dem('Đội khu vực', 'Chiều')}</td><td class="r">${G.so(cong('Đội khu vực'))}</td><td>${anhTT('Đội khu vực')}</td></tr>
        <tr><td class="b">Tổng</td><td class="r b">${G.congHD(ngay)}</td><td class="r b">${dem('', 'Sáng')}</td><td class="r b">${dem('', 'Chiều')}</td><td class="r b">${G.so(cong())}</td><td class="mu">${(() => { const ca_ = (dem('', 'Sáng') + dem('', 'Chiều')) / 2; const tc = cong() - ca_; return `Trong ca ${G.so(ca_)}${tc > 0.001 ? ' + tăng ca ' + G.so(tc) : ''} · HĐ ${G.congHD(ngay)}${G.congHD(ngay) === 20 ? ' (CN, lễ)' : ''}`; })()}</td></tr>
        <tr><td colspan="6">${vang.length ? '<b>Vắng:</b> ' + esc(vang.join(' · ')) : '<span class="mu">Không ai vắng</span>'}${thieuDB ? ` · <b>Thiếu định biên:</b> ${thieuDB} người (chưa có trong danh sách điểm danh)` : ''}</td></tr></table>
      <h2>2. Công việc theo kế hoạch ngày<b>${nlv.find((r) => r['Loại'] === 'Bắt đầu ngày') ? 'Kế hoạch gửi ' + esc(String(nlv.find((r) => r['Loại'] === 'Bắt đầu ngày')['Giờ']).slice(11, 16)) : ''}${chot[0] ? ' · chốt ' + esc(String(chot[0]['Giờ']).slice(11, 16)) : ''}</b></h2>
      <table class="chia" data-ten="2. Công việc"><tr><th style="width:30%">Công việc</th><th style="width:25%">Vị trí</th><th>Người thực hiện</th><th style="width:20%">Kết quả</th></tr>${wrows}</table>
      ${dkHtml}
      <h2>4. Vật tư, thuốc, phân</h2><table class="chia" data-ten="4. Vật tư, thuốc, phân"><tr><th>Loại</th><th>Liều / lượng</th><th class="r">Tổng</th></tr>${vt + vu || '<tr><td colspan="3" class="mu">Không dùng</td></tr>'}</table>
      <h2>5. Phát sinh, nhắc nhở, phản ánh khách</h2><table class="chia" data-ten="5. Phát sinh, nhắc nhở, phản ánh khách"><tr><th>Nội dung</th></tr>${ps}</table>
      <h2>6. Ảnh điểm danh<b>mỗi đội mỗi ca 1 ảnh</b></h2>${hangAnh(anhDD)}
      <h2>7. Ảnh từng đầu việc<b>${anhViec.length} việc có ảnh${thieuAnh.length ? ' · ' + thieuAnh.length + ' thiếu ảnh' : ''}</b></h2>${anhViec.length ? hangAnh(anhViec) : '<div class="khoi mu">Không có ảnh việc trong ngày.</div>'}${thieuAnh.length ? `<div class="khoi mu" style="margin:2px 0 4px">📷 Chưa có ảnh minh chứng: ${esc(thieuAnh.join(' · '))}</div>` : ''}
      <div class="khoi ky"><h2>8. Ý kiến giám sát</h2><div class="box" style="background:#fff;border:1px solid #E1E8DE;min-height:26px">${esc(yk)}</div>
      <div class="meta" style="margin-top:5px">Người lập: ${esc(nguoiLap)} – chốt trên app${chot.length ? '<br>' + chot.map((r) => `${esc(r['Đội'] || '')}: tổ trưởng chốt ${esc(G.ngayVN(String(r['Giờ'] || '').slice(0, 10)).slice(0, 5))} ${esc(String(r['Giờ'] || '').slice(11, 16))}${r['Giờ duyệt'] ? ` · Trưởng bộ phận duyệt ${esc(G.ngayVN(String(r['Giờ duyệt']).slice(0, 10)).slice(0, 5))} ${esc(String(r['Giờ duyệt']).slice(11, 16))}` : ' · chờ Trưởng bộ phận duyệt'}`).join('<br>') : ''}</div>
      <div class="sig"><div style="width:42%">ĐẠI DIỆN NHÀ THẦU<br>${CT.nt.toUpperCase()}<div class="cho-ky"></div>${KY_NT}</div><div style="width:42%">ĐẠI DIỆN KHÁCH SẠN<br>MÖVENPICK RESORT WAVERLY PHU QUOC<div class="cho-ky"></div>${KY_KS}</div></div></div></div>`;
  }
  /* ---- số liệu kỳ dùng chung cho YCNT, BBNT, phụ lục ---- */
  async function soKyNT(d, k) {
    const dvs = S.dm.dauviec.filter((v) => /^DV0[1-8]$/.test(v.ma) || v.ma === 'DV37' || v.ma === 'DV38');
    const dk = dvs.map((v) => { const n = G.dsVT(v.ma).length || 1; const x = new Set(d.TickDinhKy.filter((r) => r['Mã việc'] === v.ma && (r['Trạng thái'] || 'Xong') === 'Xong').map((r) => r['Mã vị trí'])).size; return { ten: v.ten, n, x: Math.min(x, n) }; });
    const tn = dk.reduce((a, x) => a + x.n, 0), tx = dk.reduce((a, x) => a + x.x, 0);
    const c = await G.tinhCong(k.tu, k.den); const cd = d.ChamDiem; const dat = cd.filter((r) => (r['Kết quả'] || (+r['Điểm (1–5)'] >= 4 ? 'Đạt' : '')) === 'Đạt').length;
    const loi = d.Phieu.filter((p) => String(p['Giờ tạo']).slice(0, 10) >= k.tu && String(p['Giờ tạo']).slice(0, 10) <= k.den); const loiXong = loi.filter((p) => p['Trạng thái'] === 'Đã duyệt').length;
    const bv = G.tinhBV(await G.taiBV(k.tu, k.den), k.tu, k.den);
    return { dk, tn, tx, pDK: tn ? tx / tn * 100 : 0, c, diem: cd.length ? dat / cd.length * 100 : null, luot: new Set(cd.map((r) => r['Mã lượt'] || r['Ngày'] + r['Mã vị trí'])).size, loi: loi.length, loiXong, bv, soTrang: [...new Set(d.NgayLamViec.map((r) => r['Ngày']))].length };
  }
  const so1 = (x) => G.so(x, 1);

  /* ---- (3) PHIẾU YÊU CẦU NGHIỆM THU · YCNT/CSCQ-MVP/MM-YYYY · ngày 18 ---- */
  const row = (vi, en, v) => `<tr><td style="width:30%" class="mu">${vi} / <i>${en}</i></td><td class="b">${v}</td></tr>`;
  const ycnt = (k, s, nt) => { const so = `YCNT/CSCQ-MVP/${soKy(k)}`; const ngay18 = G.congNgay(k.den, -1); return `<div class="pg">
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid ${DK};padding-bottom:7px"><img src="${IMG('mvp.svg')}" style="height:40px"><div style="text-align:center"><div style="font-size:19px;font-weight:800;color:${DK};letter-spacing:.5px">INSPECTION REQUEST</div><div style="font-size:15px;font-weight:700;color:${DK2}">PHIẾU YÊU CẦU NGHIỆM THU</div></div><img src="${IMG('pqc.svg')}" style="height:48px"></div>
    <div style="display:flex;justify-content:space-between;margin:6px 0 2px" class="meta"><span>GreenLog · Bộ phận Cảnh quan</span><span>Số <b>${so}</b> · Ngày <b>${G.ngayVN(ngay18)}</b> · <span class="chip ${nt ? 'g' : 'o'}">${nt ? 'Đã nghiệm thu' : 'Chờ nghiệm thu'}</span></span></div>
    <h2>Thông tin chung<b>General information</b></h2><table>${row('Công trình', 'Project', CT.congTrinh)}${row('Địa chỉ', 'Address', CT.diaChi)}${row('Chủ đầu tư', 'Owner', CT.cdt.toUpperCase())}${row('Nhà thầu', 'Contractor', CT.nt.toUpperCase())}${row('Số tham chiếu', 'Doc ref No', so)}${row('Ngày', 'Date', G.ngayVN(ngay18))}</table>
    <h2>Nội dung đề nghị nghiệm thu<b>Detailed description of works to be inspected</b></h2>
    <table><tr><th style="width:28%">HẠNG MỤC<br><i style="font-weight:500">Construction item</i></th><th style="width:30%">CÔNG VIỆC<br><i style="font-weight:500">Construction job</i></th><th>VỊ TRÍ<br><i style="font-weight:500">Location</i></th><th style="width:18%">THỜI GIAN<br><i style="font-weight:500">Time</i></th></tr>
    <tr><td>Chăm sóc cảnh quan ${CT.congTrinh}</td><td>Nghiệm thu công tác chăm sóc bảo dưỡng cây xanh cảnh quan ${CT.congTrinh} <b>(Tháng ${soKy(k).replace('-', '/')} · kỳ ${G.ngayVN(k.tu)} – ${G.ngayVN(k.den)})</b></td><td>${CT.congTrinh}</td><td class="b">13h30' ngày ${G.ngayVN(k.den)}</td></tr></table>
    <h2>Hồ sơ kèm theo<b>Attached documents · GreenLog</b></h2>
    <table><tr><th>#</th><th>Tài liệu</th><th>Số hiệu</th><th>Ghi chú</th></tr><tr><td>1</td><td>Nhật ký thi công – Quyển ${quyenSo(k)} (bản chính)</td><td>NK-${maKy(k)}</td><td>${s.soTrang} trang · ${G.ngayVN(k.tu)} – ${G.ngayVN(k.den)}</td></tr>
    <tr><td>2</td><td>Bảng công chi tiết kỳ</td><td>BC-${maKy(k)}</td><td>${G.so(s.c.tt)} / ${G.so(s.c.hd + 12)} công</td></tr><tr><td>3</td><td>Phụ lục kết quả dịch vụ kỳ (nếu dùng)</td><td>PL-${maKy(k)}</td><td>Hoàn thành định kỳ ${so1(s.pDK)}%</td></tr><tr><td>4</td><td>Sơ đồ khu vực đánh dấu (nếu có)</td><td>—</td><td class="mu">Attach marked-up drawing</td></tr></table>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px"><div class="box" style="text-align:center;height:62mm;position:relative;background:#fff;border:1px solid #E1E8DE"><b style="color:${DK}">YÊU CẦU BỞI / <i>REQUESTED BY</i></b><br><span class="mu">Đại diện nhà thầu – ${CT.nt}</span><div style="position:absolute;bottom:10px;left:0;right:0">${KY_NT}</div></div>
    <div class="box" style="text-align:center;height:62mm;position:relative;background:#fff;border:1px solid #E1E8DE"><b style="color:${DK}">XÁC NHẬN BỞI / <i>ACKNOWLEDGED BY</i></b><br><span class="mu">Đại diện khách sạn Mövenpick Resort Waverly Phu Quoc</span><div style="position:absolute;bottom:10px;left:0;right:0">${KY_KS}</div></div></div>
    <div class="foot"><span>App tự tạo ngày 18 hằng tháng · số hiệu nối với nhật ký, bảng công, biên bản nghiệm thu BBNT/CSCQ-MVP/${soKy(k)}</span><span>YCNT-${maKy(k)}</span></div></div>`; };

  /* ---- (4) BIÊN BẢN NGHIỆM THU · BBNT/CSCQ-MVP/MM-YYYY · ngày 19 ---- */
  const kv = (a, b) => `<tr><td style="width:24%" class="mu">${a}</td><td>${b}</td></tr>`;
  const bbnt = (k, s, nt) => { nt = nt || {}; const [y, mth, dd] = k.den.split('-'); const kl = nt['Kết luận'] || 'Đồng ý nghiệm thu'; const ck = (t) => `<span class="ck ${kl === t ? 'x' : ''}"></span>`;
    return `<div class="pg" style="font-size:9.8px"><div style="display:flex;justify-content:space-between;align-items:center"><img src="${IMG('mvp.svg')}" style="height:40px"><div style="text-align:center;line-height:1.45"><div class="b" style="font-size:11px">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div><div class="b">Độc lập – Tự do – Hạnh phúc</div><div class="mu" style="font-style:italic">Phú Quốc, ngày ${dd} tháng ${mth} năm ${y}</div></div><img src="${IMG('pqc.svg')}" style="height:48px"></div>
    <div style="text-align:center;border-bottom:3px solid ${DK};padding:8px 0 7px"><div style="font-size:19px;font-weight:800;color:${DK}">BIÊN BẢN NGHIỆM THU</div><div class="b" style="color:${DK2}">Số: BBNT/CSCQ-MVP/${soKy(k)} &nbsp;<span class="chip ${nt['Trạng thái'] === 'Đã nghiệm thu' ? 'g' : 'o'}">${esc(nt['Trạng thái'] || 'Bản nháp')}</span></div></div>
    <h2>Thông tin chung</h2><table>${kv('Công trình', '<b>' + CT.congTrinh + '</b>')}${kv('Hạng mục', 'Chăm sóc cảnh quan ' + CT.congTrinh)}${kv('Địa điểm thi công', CT.diaChi)}</table>
    <h2>1. Đối tượng nghiệm thu</h2><div style="padding:2px 5px"><b>Nghiệm thu công tác chăm sóc cây xanh cảnh quan ${CT.congTrinh} tháng ${mth}/${y} (kỳ ${G.ngayVN(k.tu)} – ${G.ngayVN(k.den)})</b></div>
    <h2>2. Thành phần trực tiếp tham gia nghiệm thu</h2><table><tr><th colspan="2">Đại diện: MÖVENPICK RESORT WAVERLY PHU QUOC – ${CT.cdt.toUpperCase()}</th></tr><tr><td style="width:45%">Ông: <b>Lê Vũ</b></td><td>Chức vụ: Trưởng bộ phận Cảnh Quan</td></tr><tr><td>Ông: ....................................</td><td>Chức vụ: ....................................</td></tr>
      <tr><th colspan="2">Đại diện: ${CT.nt.toUpperCase()}</th></tr><tr><td>Ông: <b>Mai Hòa Pháp</b></td><td>Chức vụ: Trưởng Phòng Quản Lý Cảnh Quan</td></tr><tr><td>Ông: ....................................</td><td>Chức vụ: ....................................</td></tr></table>
    <h2>3. Thời gian nghiệm thu</h2><table>${kv('Bắt đầu', `13h30' ngày ${G.ngayVN(k.den)}`)}${kv('Kết thúc', `17h30' ngày ${G.ngayVN(k.den)}`)}${kv('Tại', 'Mövenpick Resort Waverly Phu Quoc, ' + CT.diaChi)}</table>
    <h2>4. Đánh giá các hạng mục thi công</h2><div class="b" style="color:${DK2};margin:3px 0 2px">Về tài liệu làm căn cứ nghiệm thu</div>
    <table><tr><th>#</th><th>Căn cứ</th><th>Số hiệu</th></tr><tr><td>1</td><td>Phiếu yêu cầu nghiệm thu công việc của nhà thầu chăm sóc bảo dưỡng cây xanh</td><td>YCNT/CSCQ-MVP/${soKy(k)}</td></tr><tr><td>2</td><td>Tình hình chăm sóc bảo dưỡng cây xanh thực tế tại khu nghỉ dưỡng</td><td class="mu">Kiểm tra hiện trường ${G.ngayVN(k.den).slice(0, 5)}</td></tr>
      <tr><td>3</td><td>Nhật ký thi công tháng ${mth}/${y}</td><td>NK-${maKy(k)} · ${s.soTrang} trang</td></tr><tr><td>4</td><td>Quy định nghiệm thu hiện hành</td><td class="mu">—</td></tr><tr><td>5</td><td>Phụ lục kết quả dịch vụ kỳ (nếu dùng)</td><td>PL-${maKy(k)}</td></tr></table>
    <div class="b" style="color:${DK2};margin:6px 0 2px">Về chất lượng thi công</div>
    <div class="grid" style="grid-template-columns:repeat(4,1fr)">${[['Hoàn thành việc định kỳ', so1(s.pDK) + '%'], ['Tỷ lệ tiêu chí đạt (chấm điểm)', s.diem == null ? '—' : so1(s.diem) + '%'], ['Công thực tế / hợp đồng', `${G.so(s.c.tt)} / ${G.so(s.c.hd + 12)}`], ['Lỗi đã khắc phục', `${s.loiXong} / ${s.loi}`]].map(([a, b]) => `<div class="box"><div class="k">${a}</div><div class="v">${b}</div></div>`).join('')}</div>
    <div style="padding:4px 5px">${esc(nt['Chất lượng'] || 'Đảm bảo chất lượng theo Hợp đồng.')}</div>
    <h2>B) Các ý kiến khác (nếu có)</h2><div style="padding:2px 5px;line-height:1.7">${esc(nt['Ý kiến'] || '').replace(/\n/g, '<br>') || '.......................................................................................................................................................'}</div>
    <h2>5. Kết luận</h2><div class="box" style="background:#fff;border:1px solid #E1E8DE;line-height:1.8">${ck('Đồng ý nghiệm thu')}<b>Đồng ý nghiệm thu</b> công tác chăm sóc cây xanh cảnh quan cho Mövenpick Resort Waverly Phu Quoc tháng ${mth}/${y}<br>${ck('Đồng ý, khắc phục tồn tại')}Đồng ý nghiệm thu, nhà thầu khắc phục tồn tại theo mục B &nbsp;&nbsp; ${ck('Chưa đồng ý')}Chưa đồng ý nghiệm thu</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:9px"><div class="box" style="text-align:center;height:58mm;position:relative;background:#fff;border:1px solid #E1E8DE"><b style="color:${DK}">ĐẠI DIỆN KHÁCH SẠN</b><br><span class="mu">Mövenpick Resort Waverly Phu Quoc</span><div style="position:absolute;bottom:8px;left:0;right:0">${KY_KS}</div></div>
    <div class="box" style="text-align:center;height:58mm;position:relative;background:#fff;border:1px solid #E1E8DE"><b style="color:${DK}">ĐẠI DIỆN NHÀ THẦU</b><br><span class="mu">${CT.nt}</span><div style="position:absolute;bottom:8px;left:0;right:0">${KY_NT}</div></div></div>
    <div class="foot"><span>App tự lập ngày 19 khi đóng kỳ · nối với YCNT/CSCQ-MVP/${soKy(k)}, NK-${maKy(k)}, BC-${maKy(k)}</span><span>BBNT-${maKy(k)}</span></div></div>`; };

  /* ---- (5) PHỤ LỤC KẾT QUẢ DỊCH VỤ KỲ ---- */
  const phuLuc = (k, s, d) => { const ton = d.Phieu.filter((p) => !/Đã duyệt/.test(p['Trạng thái']) && String(p['Giờ tạo']).slice(0, 10) <= k.den).slice(0, 8); const bv = s.bv;
    return `<div class="pg" style="font-size:9.6px">${top(`PHỤ LỤC KẾT QUẢ DỊCH VỤ KỲ ${G.ngayVN(k.tu)} – ${G.ngayVN(k.den)}`, `Đính kèm BBNT/CSCQ-MVP/${soKy(k)}<br>Số liệu tự tổng hợp từ nhật ký thi công`)}
    <div class="grid" style="grid-template-columns:repeat(5,1fr)">${[['Hoàn thành định kỳ', so1(s.pDK) + '%', `${s.tx}/${s.tn} lượt vị trí`], ['Tiêu chí đạt', s.diem == null ? '—' : so1(s.diem) + '%', `${s.luot} lượt chấm`], ['Lỗi phát hiện', s.loi, `${s.loiXong} đã khắc phục`], ['Công thực tế', G.so(s.c.tt), `hợp đồng ${G.so(s.c.hd + 12)}`], ['Chênh lệch công', G.so(s.c.chenhThang), 'gồm 12 giám sát']].map(([a, b, c]) => `<div class="box"><div class="k">${a}</div><div class="v">${b}</div><div class="k">${c}</div></div>`).join('')}</div>
    <h2>1. Việc định kỳ theo kế hoạch kỳ</h2><table><tr><th>#</th><th>Đầu việc</th><th class="r">Kế hoạch</th><th class="r">Thực hiện</th><th class="r">Đạt</th><th></th></tr>${s.dk.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.ten)}</td><td class="r">${x.n}</td><td class="r">${x.x}</td><td class="r">${so1(x.x / x.n * 100)}%</td><td>${x.x >= x.n ? '<span class="chip g">Đạt</span>' : `<span class="chip o">Không hoàn thành ${x.n - x.x}</span>`}</td></tr>`).join('')}</table>
    <h2>2. Chất lượng &amp; tồn tại</h2><table><tr><th>Tồn tại</th><th>Vị trí</th><th>Hạn khắc phục</th><th>Trạng thái</th></tr>${ton.map((p) => `<tr><td>${esc(p['Mô tả'] || p['Loại lỗi'])}</td><td>${esc(G.tenVT(p['Mã vị trí'], p['Vị trí khác']))}</td><td>${esc(G.gioVN(p['Hạn']))}</td><td>${esc(p['Trạng thái'])}</td></tr>`).join('') || '<tr><td colspan="4" class="mu">Không có tồn tại</td></tr>'}</table>
    <h2>3. Nhân công &amp; vật tư</h2><div class="mu" style="line-height:1.6">Công thực tế ${G.so(s.c.tt)} · hợp đồng ${G.so(s.c.hd + 12)} (${G.so(s.c.hd)} theo ngày + 12 giám sát) · chênh ${G.so(s.c.chenhThang)} công (chi tiết: Bảng công chi tiết kỳ).<br>
      Thuốc BVTV ${G.so(bv.bvtv.so, 2)} L + ${G.so(bv.bvtv.kg, 2)} kg · phân vô cơ ${G.so(bv.phanvoco.kg, 1)} kg + ${G.so(bv.phanvoco.so, 2)} L · mùn cưa ${G.so(bv.muncua.so)} bao (${G.so(bv.muncua.so * 25)} kg) · ${G.so(bv.vanchuyen.so)} chuyến vận chuyển (${esc(bv.vanchuyen.phu || '')}).</div>
    <div class="foot"><span>GreenLog tự tổng hợp khi đóng kỳ</span><span>PL-${maKy(k)}</span></div></div>`; };

  /* ---- (6) BẢNG CÔNG CHI TIẾT ---- */
  const bangCong = (k, c) => { const wd = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']; const nen = (n) => (new Date(n).getDay() === 0 || G.laLe(n) ? 'background:#F6F0DE' : '');
    const nguoi = c.cn.filter((x) => c.ngay.some((n) => c.cong[x.ma + '|' + n]));
    const cell = (v, n) => `<td class="c" style="${nen(n)};color:${!v ? '#B33A36' : v === 0.5 ? '#B4621E' : '#14261B'};padding:1.5px 0">${v === 1 ? '1' : v === 0.5 ? '½' : v ? G.so(v) : '·'}</td>`;
    return `<div class="pg ngang">${top(`BẢNG CÔNG CHI TIẾT KỲ ${G.ngayVN(k.tu)} – ${G.ngayVN(k.den)}`, `Attendance Staff Report · tháng ${soKy(k).replace('-', '/')}<br>Nhà thầu PQC · ${nguoi.length} người trong kỳ`)}
    <table style="font-size:7.4px"><tr><th class="c">#</th><th>Họ và tên</th>${c.ngay.map((n) => `<th class="c" style="padding:2px 0;${nen(n) ? 'background:#EFE3BE' : ''}">${+n.slice(8)}<br><span style="font-weight:500">${G.laLe(n) ? 'Lễ' : wd[new Date(n).getDay()]}</span></th>`).join('')}<th class="r">Tổng</th></tr>
    ${nguoi.map((x, i) => { let t = 0; const cs = c.ngay.map((n) => { const v = c.cong[x.ma + '|' + n] || 0; t += v; return cell(v, n); }).join(''); return `<tr><td class="c">${i + 1}</td><td style="white-space:nowrap">${esc(x.ten)}</td>${cs}<td class="r b">${G.so(t)}</td></tr>`; }).join('')}
    <tr style="background:${BG}"><td></td><td class="b">Thực tế</td>${c.ngTT.map((v, i) => `<td class="c b" style="${nen(c.ngay[i])}">${G.so(v)}</td>`).join('')}<td class="r b">${G.so(c.tt)}</td></tr>
    <tr><td></td><td class="mu">Hợp đồng (31 / CN, lễ 20)</td>${c.ngHD.map((v, i) => `<td class="c" style="${nen(c.ngay[i])}">${v}</td>`).join('')}<td class="r">${c.hd}</td></tr>
    <tr><td></td><td class="b">Chênh lệch</td>${c.ngTT.map((v, i) => `<td class="c b" style="${nen(c.ngay[i])};color:${v - c.ngHD[i] < 0 ? '#B33A36' : '#1F6B35'}">${G.so(v - c.ngHD[i])}</td>`).join('')}<td class="r b">${G.so(c.chenh)}</td></tr></table>
    <div class="grid" style="grid-template-columns:1.2fr 1fr 1fr;margin-top:6px;align-items:start"><table><tr><th colspan="2">Tổng hợp kỳ</th></tr><tr><td>I. Công thực tế</td><td class="r b">${G.so(c.tt)} công</td></tr><tr><td>II. Công hợp đồng: ${c.hd} theo ngày + 12 giám sát</td><td class="r b">${c.hd + 12} công</td></tr><tr><td>Chênh lệch (I – II)</td><td class="r b" style="color:${c.chenhThang < 0 ? '#B33A36' : '#1F6B35'}">${G.so(c.chenhThang)} công</td></tr></table>
    <div class="meta" style="font-size:8.3px">Ký hiệu: 1 = cả ngày · ½ = một buổi · · = vắng · cột vàng = Chủ nhật / lễ${c.le.length ? ' (' + c.le.map(([n, t]) => G.ngayVN(n).slice(0, 5) + ' ' + esc(t)).join('; ') + ')' : ''}. Số lấy từ điểm danh sáng/chiều Trưởng bộ phận đã duyệt.</div>
    <div class="sig" style="margin-top:0"><div style="width:45%">Đại diện nhà thầu<br>&nbsp;<div class="cho-ky"></div>${KY_NT}</div><div style="width:45%">Đại diện khách sạn<br><span style="white-space:nowrap">Mövenpick Resort Waverly Phu Quoc</span><div class="cho-ky"></div>${KY_KS}</div></div></div>
    <div class="foot"><span>GreenLog xuất cùng nhật ký và biên bản nghiệm thu khi đóng kỳ</span><span>BC-${maKy(k)}</span></div></div>`; };

  /* 07/12 (nâng cấp 08): chia trang A4 tự động cho nhật ký (chạy trong cửa sổ in và khung xem trước) */
  const PHAN_TRANG = `<script>(function(){function chia(){document.querySelectorAll('.nk-nguon').forEach(function(src){var ma=src.dataset.ma,ngay=src.dataset.ngay,ds=[],than,pg;
function moi(){pg=document.createElement('div');pg.className='pg nk';pg.innerHTML=(ds.length?'<div class="nk-dau"><b>NHẬT KÝ THI CÔNG · '+ngay+'</b><span>GreenLog · '+ma+'</span></div>':'')+'<div class="nk-than"></div><div class="foot"><span>GreenLog · Nhật ký thi công '+ngay+' · '+ma+'</span><span class="so"></span></div>';src.parentNode.insertBefore(pg,src);than=pg.querySelector('.nk-than');ds.push(pg);}
function tran(){return than.scrollHeight>than.clientHeight+1;}
function sangTrang(el){var truoc=than.lastElementChild;var keo=truoc&&/^H[23]$/.test(truoc.tagName)?truoc:null;if(keo)than.removeChild(keo);moi();if(keo)than.appendChild(keo);if(el)than.appendChild(el);}
moi();var items=[].slice.call(src.children);
items.forEach(function(el){if(el.matches('table.chia')){var rows=[].slice.call(el.rows),dau=rows[0],t=el.cloneNode(false);t.appendChild(dau.cloneNode(true));than.appendChild(t);var co=0;
rows.slice(1).forEach(function(r){t.appendChild(r);if(tran()){t.removeChild(r);if(!co){than.removeChild(t);sangTrang(null);}else{moi();var c=document.createElement('div');c.className='tiep';c.textContent=(el.dataset.ten||'')+' (tiếp)';than.appendChild(c);}t=el.cloneNode(false);t.appendChild(dau.cloneNode(true));than.appendChild(t);t.appendChild(r);}co++;});}
else{than.appendChild(el);if(tran()&&than.children.length>1){than.removeChild(el);sangTrang(el);}}});
src.parentNode.removeChild(src);ds.forEach(function(p,k){p.querySelector('.so').textContent='Trang '+(k+1)+'/'+ds.length;});});
var tt=document.querySelector('.tong-trang');if(tt)tt.textContent='Xem trước bản in A4 · tổng '+document.querySelectorAll('.pg').length+' trang';}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(chia);else window.addEventListener('load',chia);})();<\/script>`;
  const inHoSo = (tieuDe, body) => { const w = window.open('', '_blank'); if (!w) throw new Error('Trình duyệt chặn cửa sổ in. Cho phép cửa sổ bật lên rồi thử lại.');
    w.document.write(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${esc(tieuDe)}</title><style>*{-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4;margin:0}@page ngang{size:A4 landscape}.pg.ngang{page:ngang}${BASE}@media screen{body{background:#ddd}.pg{margin:0 auto 12px;box-shadow:0 2px 8px rgba(0,0,0,.15)}}</style></head><body>${body}${PHAN_TRANG}<script>setTimeout(()=>print(),1800)<\/script></body></html>`); w.document.close(); };
  G.hoSoHTML = { bia, trangNK, ycnt, bbnt, phuLuc, bangCong, BASE, taiKy, soKyNT };

  /* ---------- màn Hồ sơ cuối kỳ ---------- */
  G.man.hoso = { ten: 'Hồ sơ cuối kỳ', ic: 'bao_cao', bt: '📁', nhom: 'Báo cáo', ph: () => G.laAnhVu() || G.qv('DV29') >= 1, fn: async () => {
    const st = G.man.hoso.st || (G.man.hoso.st = { ky: API.ky(G.congNgay(S.dm.ky.tu, -1)).ten });
    const kys = []; let n = S.dm.ky.tu; for (let i = 0; i < 6; i++) { kys.push(API.ky(n)); n = G.congNgay(API.ky(n).tu, -1); }
    const k = kys.find((x) => x.ten === st.ky) || kys[1];
    const m = G.khung('Hồ sơ cuối kỳ', `Kỳ ${k.ten} · mẫu đã duyệt 24/11/2026 · luôn xuất tiếng Việt`, '#/baocao');
    const d = await taiKy(k); const s = await soKyNT(d, k); const nt = d.NghiemThu.find((x) => x['Kỳ'] === k.ten);
    const ngay = []; for (let x = k.tu; x <= k.den && x <= hn(); x = G.congNgay(x, 1)) ngay.push(x);
    const daChot = ngay.filter((x) => d.NgayLamViec.some((r) => r['Ngày'] === x && r['Loại'] === 'Chốt ngày'));
    m.innerHTML = `<div class="chon">${kys.map((x) => `<button data-k="${x.ten}" class="${x.ten === k.ten ? 'dang' : ''}">${x.ten}</button>`).join('')}</div>
      <div class="the"><h2>Bộ hồ sơ kỳ ${esc(k.ten)}</h2><table class="bang">
        <tr><td>(1) Bìa nhật ký</td><td>Quyển số ${quyenSo(k)}</td><td><button class="nut nho" data-in="bia">Xem</button></td></tr>
        <tr><td>(2) Nhật ký thi công hằng ngày</td><td>${daChot.length}/${ngay.length} ngày đã chốt</td><td><button class="nut nho" data-in="nk">Xem</button></td></tr>
        <tr><td>(3) Phiếu yêu cầu nghiệm thu YCNT/CSCQ-MVP/${soKy(k)}</td><td>tự tạo ngày ${G.ngayVN(G.congNgay(k.den, -1))}</td><td><button class="nut nho" data-in="yc">Xem</button></td></tr>
        <tr><td>(4) Biên bản nghiệm thu BBNT/CSCQ-MVP/${soKy(k)}</td><td>${nt ? esc(nt['Trạng thái']) : 'chưa lập'}</td><td><button class="nut nho" data-in="bb">Xem</button>${G.laAnhVu() ? ' <button class="nut nho chinh" id="lapBB">Lập / sửa</button>' : ''}</td></tr>
        <tr><td>(5) Phụ lục kết quả dịch vụ kỳ</td><td>Định kỳ ${so1(s.pDK)}%</td><td><button class="nut nho" data-in="pl">Xem</button></td></tr>
        <tr><td>(6) Bảng công chi tiết</td><td>${G.so(s.c.tt)} / ${G.so(s.c.hd + 12)} công</td><td><button class="nut nho" data-in="bc">Xem</button></td></tr></table>
        <button class="nut chinh rong" data-in="tat" style="margin-top:10px">⬇ Xuất cả bộ (PDF)</button>
        <p class="mo">Hồ sơ pháp lý ký với nhà thầu luôn xuất tiếng Việt; phiếu yêu cầu nghiệm thu giữ song ngữ. Logo Mövenpick + PQC và ảnh phối cảnh lấy từ bộ mẫu đã duyệt.</p></div>`;
    m.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { st.ky = b.dataset.k; G.taiLai(); }; });
    const phan = { bia: () => bia(k), nk: () => ngay.map((x, i) => trangNK(d, x, k, i + 1)).join(''), yc: () => ycnt(k, s, nt), bb: () => bbnt(k, s, nt), pl: () => phuLuc(k, s, d), bc: () => bangCong(k, s.c) };
    m.querySelectorAll('[data-in]').forEach((b) => { b.onclick = () => chay(async () => { const x = b.dataset.in; inHoSo('Hồ sơ cuối kỳ ' + k.ten, x === 'tat' ? ['bia', 'nk', 'yc', 'bb', 'pl', 'bc'].map((y) => phan[y]()).join('') : phan[x]()); }); });
    const lb = m.querySelector('#lapBB'); if (lb) lb.onclick = () => G.hop('Biên bản nghiệm thu ' + k.ten, '<div id="f"></div><button class="nut chinh rong" id="l">Lưu</button>', (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'cl', nhan: 'Về chất lượng thi công', loai: 'mota', gt: (nt || {})['Chất lượng'] || 'Đảm bảo chất lượng theo Hợp đồng.' }, { k: 'yk', nhan: 'B) Các ý kiến khác', loai: 'mota', gt: (nt || {})['Ý kiến'] || s.dk.filter((x) => x.x < x.n).map((x) => `– ${x.ten} đạt ${so1(x.x / x.n * 100)}%, phần còn lại hoàn thành trước ${G.ngayVN(G.congNgay(k.den, 6))}.`).join('\n') },
        { k: 'kl', nhan: 'Kết luận', loai: 'chips', ds: ['Đồng ý nghiệm thu', 'Đồng ý, khắc phục tồn tại', 'Chưa đồng ý'], bb: true, gt: (nt || {})['Kết luận'] || 'Đồng ý nghiệm thu' }, { k: 'tt', nhan: 'Trạng thái', loai: 'chips', ds: ['Bản nháp', 'Đã nghiệm thu'], bb: true, gt: (nt || {})['Trạng thái'] || 'Bản nháp' }]);
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); await API.goi('ghiNhieu', { bang: 'NghiemThu', thay: ['Kỳ'], dong: [{ 'Kỳ': k.ten, 'Ngày': k.den, 'Số': 'BBNT/CSCQ-MVP/' + soKy(k), 'Chất lượng': v.cl, 'Ý kiến': v.yk, 'Kết luận': v.kl, 'Trạng thái': v.tt, 'Người lập': S.u.ten, 'Giờ lập': API.bayGio() }] }); dong(); bao('Đã lưu biên bản'); G.taiLai(); }, e.target);
    });
  } };
  /* xem một trang nhật ký (sau khi chốt ngày) */
  G.man.nhatky = { an: true, fn: async (ngay) => { ngay = ngay || hn(); const k = API.ky(ngay); const d = await taiKy(k); const m = G.khung('Nhật ký thi công ' + G.ngayVN(ngay), 'Trang tự tạo khi chốt ngày', '#/');
    const trang = trangNK(d, ngay, k, Math.round((new Date(ngay) - new Date(k.tu)) / 864e5) + 1);
    m.innerHTML = `<button class="nut chinh rong" id="in" style="margin-bottom:10px">⬇ In / PDF</button><iframe style="width:100%;height:80vh;border:0;border-radius:12px;background:#ddd" srcdoc="${esc('<!doctype html><html><head><meta charset=utf-8><style>' + BASE + 'body{background:#ddd;padding:10px}.pg{margin:0 auto 12px}</style></head><body><div class="tong-trang"></div>' + trang + PHAN_TRANG + '</body></html>')}"></iframe>`;
    m.querySelector('#in').onclick = () => chay(async () => inHoSo('Nhật ký ' + ngay, trangNK(d, ngay, k, Math.round((new Date(ngay) - new Date(k.tu)) / 864e5) + 1))); } };

  /* ============ 03/12 · NHẬT KÝ NỘI BỘ (Hiệp, Nghị): xem từng ngày, in / PDF một ngày hoặc cả khoảng, tải Excel ============ */
  const NB_NGUON = { 'nb/bien': ['VeSinhBien', 'Vệ sinh bãi biển'], 'nb/ktbien': ['KiemTraBien', 'Kiểm tra bãi biển'], 'nb/may': ['MaySangCat', 'Máy sàng cát'], 'nb/vuonrau': ['VuonRau', 'Chăm sóc Vị Garden'], 'nb/thuhoach': ['ThuHoach', 'Thu hoạch Vị Garden'],
    'nb/noithat': ['CayNoiThat', 'Cây nội thất'], 'nb/vuonuomnt': ['VuonUomNoiThat', 'Vườn ươm nội thất'], 'nb/rac': ['RacHuuCo', 'Thu gom rau củ làm compost'], 'nb/compost': ['PhanCompost', 'Compost'] };
  const jp = (v) => { try { const x = JSON.parse(v || '[]'); return Array.isArray(x) ? x : []; } catch (e) { return []; } };
  async function taiNB(tu, den) {
    const bangs = [...new Set(Object.values(NB_NGUON).map((x) => x[0]))];
    const ds = [{ bang: 'NgayLamViec', loc: { 'Ngày': { tu, den }, 'Loại': 'Kết thúc ca' } }, { bang: 'NghiNoiBo', loc: { 'Ngày': { tu, den } } }].concat(bangs.map((b) => ({ bang: b, loc: { 'Ngày': { tu, den } } })));
    const d = await API.goi('docNhieu', { ds: ds.map((x) => Object.assign(x, { moi: true })) }).catch(() => ({})); Object.keys(d).forEach((k) => { d[k] = d[k] || []; }); return d;
  }
  function ngayNB(d, ngay) {
    const kc = (d.NgayLamViec || []).filter((r) => r['Ngày'] === ngay && r['Đội'] === 'Nội bộ');
    const nghi = (d.NghiNoiBo || []).filter((r) => r['Ngày'] === ngay).map((r) => r['Người']);
    const anh = []; Object.keys(NB_NGUON).forEach((l) => { const [b, ten] = NB_NGUON[l]; (d[b] || []).filter((r) => String(r['Ngày']).slice(0, 10) === ngay).forEach((r) => API.dsAnh(r['Ảnh']).forEach((a) => anh.push({ a, ten }))); });
    return { kc, nghi, anh };
  }
  function htmlNgayNB(d, ngay, inAn) {
    const { kc, nghi, anh } = ngayNB(d, ngay);
    const nguoi = kc.map((r) => { const lam = jp(r['Đã làm']); const sot = jp(r['Còn sót']); const them = jp(r['Làm thêm']);
      return `<div class="khoi" style="margin:6px 0 10px"><b>${esc(r['Người'] || '')}</b> <span class="mu">· kết thúc ca ${esc(String(r['Giờ'] || '').slice(11, 16))}${r['Đúng hạn'] === 'Trễ' ? ' (trễ)' : ''}</span>
        <table style="margin-top:4px"><tr><th style="width:40%">Việc</th><th>Kết quả</th><th style="width:60px">Giờ</th><th style="width:60px">Ảnh</th></tr>
        ${lam.map((x) => `<tr><td>✓ ${esc(x.viec || '')}</td><td>${esc(x.kl || 'Xong')}${x.ai ? ' · ' + esc(x.ai) : ''}</td><td>${esc(x.gio || '')}</td><td>${x.anh ? '📷 ' + x.anh : ''}</td></tr>`).join('')}
        ${sot.map((x) => `<tr><td>✕ ${esc(typeof x === 'string' ? x : x.viec || x.ten || '')}</td><td class="mu">Còn sót${x && x.ly ? ' · ' + esc(x.ly) : ''}</td><td></td><td></td></tr>`).join('')}
        ${them.filter(Boolean).map((x) => `<tr><td>＋ ${esc(typeof x === 'string' ? x : x.ten || '')}</td><td class="mu">Làm thêm</td><td></td><td></td></tr>`).join('')}
        ${!lam.length && !sot.length && !them.length ? '<tr><td colspan="4" class="mu">Không có việc ghi nhận</td></tr>' : ''}</table>${r['Ghi chú'] ? `<div class="mu" style="margin-top:3px">Ghi chú: ${esc(r['Ghi chú'])}</div>` : ''}</div>`; }).join('');
    const anhHtml = anh.slice(0, inAn ? 8 : 24).map((x) => `<figure style="display:inline-block;width:${inAn ? '24%' : '120px'};margin:2px;vertical-align:top"><img src="${esc(API.anhUrl(x.a))}" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:6px"><figcaption class="mu" style="font-size:8px">${esc(x.ten)}</figcaption></figure>`).join('');
    return `<h2 style="margin:4px 0">${G.thu(ngay)} ${G.ngayVN(ngay)}</h2>${nghi.length ? `<div class="mu">Nghỉ: ${esc(nghi.join(', '))}</div>` : ''}`
      + (nguoi || '<p class="mu">Chưa có kết thúc ca.</p>') + (anh.length ? `<div style="margin-top:6px"><b>Ảnh trong ngày (${anh.length})</b><div>${anhHtml}</div></div>` : '');
  }
  /* trang in theo mẫu nhật ký thi công (chỉ logo Mövenpick, chỗ ký Trưởng bộ phận) */
  const topNB = (title, right) => `<div class="top"><div><div class="logo"><i>✓</i>GreenLog · Bộ phận Cảnh quan</div><h1>${title}</h1><div class="meta">Mövenpick Resort Waverly Phu Quoc · Bộ phận Cảnh quan · Nhân viên nội bộ</div></div><div class="meta" style="text-align:right"><div style="display:flex;justify-content:flex-end;margin-bottom:5px"><img src="${IMG('mvp.svg')}" style="height:30px"></div>${right}</div></div>`;
  function trangNB(d, ngay, stt) {
    const { kc, nghi, anh } = ngayNB(d, ngay);
    const lam = kc.flatMap((r) => jp(r['Đã làm']).map((x) => Object.assign({ nguoi: r['Người'] }, x)));
    const sot = kc.flatMap((r) => jp(r['Còn sót']).map((x) => ({ nguoi: r['Người'], ten: typeof x === 'string' ? x : x.viec || x.ten || '', ly: x && x.ly ? x.ly : '', mai: x && x.mai ? x.mai : '' })));
    const them = kc.flatMap((r) => jp(r['Làm thêm']).filter(Boolean).map((x) => ({ nguoi: r['Người'], ten: typeof x === 'string' ? x : x.ten || '' })));
    const ten2 = ((S.dm && S.dm.nguoi) || []).filter((x) => /nội bộ/i.test(x.nhom || '')).map((x) => x.ten); const dsNg = ten2.length ? ten2 : ['Nguyễn Tấn Hiệp', 'Lê Hửu Nghị'];
    const coMat = dsNg.filter((t) => !nghi.includes(t)).length;
    const ngan = (t) => String(t || '').split(' ').pop();
    return `<div class="pg">${topNB('NHẬT KÝ CÔNG VIỆC NỘI BỘ HẰNG NGÀY', `Ngày <b style="color:#14261B">${G.thu(ngay)} ${G.ngayVN(ngay)}</b>${stt ? `<br>Trang số ${String(stt).padStart(3, '0')}` : ''}<br>${kc.length ? `<span class="chip g">Đã kết thúc ca · ${kc.length} người</span>` : '<span class="chip gr">Chưa kết thúc ca</span>'}`)}
      <div class="grid" style="grid-template-columns:repeat(5,1fr)"><div class="box"><div class="k">Nhân sự nội bộ</div><div class="v">${coMat}/${dsNg.length}</div><div class="k">${nghi.length ? 'Nghỉ: ' + esc(nghi.map(ngan).join(', ')) : 'Đủ người'}</div></div>
        <div class="box"><div class="k">Việc đã làm</div><div class="v">${lam.length}</div><div class="k">&nbsp;</div></div>
        <div class="box"><div class="k">Việc còn sót</div><div class="v">${sot.length}</div><div class="k">${sot.length ? 'làm tiếp / có lý do' : '&nbsp;'}</div></div>
        <div class="box"><div class="k">Việc làm thêm</div><div class="v">${them.length}</div><div class="k">&nbsp;</div></div>
        <div class="box"><div class="k">Ảnh hiện trường</div><div class="v">${anh.length}</div><div class="k">&nbsp;</div></div></div>
      <h2>1. Nhân sự<b>${nghi.length ? 'Nghỉ: ' + esc(nghi.join(' · ')) : 'Đủ người'}</b></h2>
      <table><tr><th>Họ tên</th><th>Tình trạng</th><th>Kết thúc ca</th><th>Ghi chú</th></tr>${dsNg.map((t) => { const r = kc.find((x) => x['Người'] === t); const n = nghi.includes(t);
        return `<tr><td>${esc(t)}</td><td>${n ? '<span class="chip o">Nghỉ</span>' : '<span class="chip g">Làm việc</span>'}</td><td>${r ? esc(String(r['Giờ'] || '').slice(11, 16)) + (r['Đúng hạn'] === 'Trễ' ? ' <span class="chip rd">Trễ</span>' : '') : n ? '<span class="mu">—</span>' : '<span class="mu">chưa gửi</span>'}</td><td class="mu">${r ? esc(r['Ghi chú'] || '') : ''}</td></tr>`; }).join('')}</table>
      <h2>2. Công việc đã làm</h2>
      <table><tr><th style="width:30%">Công việc</th><th>Kết quả · khối lượng</th><th>Người thực hiện</th><th class="r">Giờ</th><th class="r">Ảnh</th></tr>${lam.map((x) => `<tr><td>${esc(x.viec || '')}</td><td>${esc(x.kl || 'Xong')}</td><td>${esc(x.ai || ngan(x.nguoi))}</td><td class="r">${esc(x.gio || '')}</td><td class="r">${x.anh ? x.anh : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="mu">Chưa có việc ghi nhận</td></tr>'}</table>
      <div class="grid" style="grid-template-columns:1fr 1fr;margin-top:2px"><div><h2>3. Việc còn sót</h2><table><tr><th>Việc</th><th>Lý do · hướng xử lý</th></tr>${sot.map((x) => `<tr><td>${esc(x.ten)}</td><td class="mu">${esc([x.ly, x.mai].filter(Boolean).join(' · ') || ngan(x.nguoi))}</td></tr>`).join('') || '<tr><td colspan="2" class="mu">Không có</td></tr>'}</table></div>
        <div><h2>4. Việc làm thêm</h2><table><tr><th>Việc</th><th>Người</th></tr>${them.map((x) => `<tr><td>${esc(x.ten)}</td><td class="mu">${esc(ngan(x.nguoi))}</td></tr>`).join('') || '<tr><td colspan="2" class="mu">Không có</td></tr>'}</table></div></div>
      <h2>5. Hình ảnh hiện trường<b>${anh.length} ảnh</b></h2><div class="grid" style="grid-template-columns:repeat(6,1fr)">${anh.slice(0, 12).map((x) => `<div><img class="ph" src="${esc(API.anhUrl(x.a))}"><div class="mu" style="font-size:7.5px">${esc(x.ten)}</div></div>`).join('') || '<span class="mu">Chưa có ảnh</span>'}</div>
      <h2>6. Ý kiến Trưởng bộ phận</h2><div class="box" style="background:#fff;border:1px solid #E1E8DE;min-height:26px"></div>
      <div class="sig"><div style="width:42%">NGƯỜI LẬP<br>NHÂN VIÊN NỘI BỘ<div class="cho-ky"></div><b>${esc(kc.map((r) => r['Người']).join(' · ') || dsNg.join(' · '))}</b></div><div style="width:42%">TRƯỞNG BỘ PHẬN CẢNH QUAN<br>MÖVENPICK RESORT WAVERLY PHU QUOC<div class="cho-ky"></div>${KY_KS}</div></div>
      <div class="foot"><span>Tự tạo từ Kết thúc ca nội bộ · GreenLog</span><span>NKNB-${ngay.replace(/-/g, '')}</span></div></div>`;
  }
  G.man.nhatkynb = { ten: 'Nhật ký nội bộ', bt: '📒', nhom: 'Báo cáo', ph: () => G.laAnhVu(), cap: 3, fn: async (ngay) => {
    ngay = /^\d{4}-\d{2}-\d{2}$/.test(ngay || '') ? ngay : hn();
    const m = G.khung('Nhật ký nội bộ', 'Hiệp, Nghị · ' + G.thu(ngay) + ' ' + G.ngayVN(ngay), '#/baocao');
    const d = await taiNB(ngay, ngay);
    m.innerHTML = `<div class="hang nav-ngay" style="gap:6px;flex-wrap:wrap;margin-bottom:10px"><a class="nut" href="#/nhatkynb/${G.congNgay(ngay, -1)}">‹ Ngày trước</a><input type="date" id="ngNB" value="${ngay}" max="${hn()}" style="max-width:170px">${ngay < hn() ? `<a class="nut" href="#/nhatkynb/${G.congNgay(ngay, 1)}">Ngày sau ›</a>` : ''}</div>
      <div class="nhom-nut" style="margin-bottom:10px"><button class="nut chinh" id="inNgay">⬇ In / PDF ngày này</button><button class="nut" id="xuat">⬇ Xuất nhiều ngày (PDF / Excel)</button></div>
      <iframe style="width:100%;height:80vh;border:0;border-radius:12px;background:#ddd" srcdoc="${esc('<!doctype html><html><head><meta charset=utf-8><style>' + BASE + 'body{background:#ddd;padding:10px}.pg{margin:auto}</style></head><body>' + trangNB(d, ngay) + '</body></html>')}"></iframe><p class="mo">Nhật ký nội bộ chỉ để Trưởng bộ phận xem, không nằm trong hồ sơ với nhà thầu.</p>`;
    m.querySelector('#ngNB').onchange = (e) => { if (e.target.value) location.hash = '#/nhatkynb/' + e.target.value; };
    m.querySelector('#inNgay').onclick = () => chay(async () => inHoSo('Nhật ký nội bộ ' + ngay, trangNB(d, ngay)));
    m.querySelector('#xuat').onclick = () => { const k = API.ky(ngay);
      G.hop('Xuất nhật ký nội bộ', `<div class="chon" id="kh">${[['ky', 'Kỳ ' + k.ten + ' (20 → 19)'], ['thang', 'Tháng ' + ngay.slice(5, 7) + '/' + ngay.slice(0, 4)], ['tuy', 'Tự chọn']].map(([a, b], i) => `<button data-kh="${a}" class="${i ? '' : 'dang'}">${b}</button>`).join('')}</div>
        <div class="hang" style="gap:6px;margin:8px 0"><input type="date" id="tu" value="${k.tu}"><span>→</span><input type="date" id="den" value="${k.den < hn() ? k.den : hn()}"></div>
        <div class="nhom-nut"><button class="nut chinh" id="pdf">⬇ In / PDF</button><button class="nut" id="xls">⬇ Excel</button></div>`, (o) => {
        const dat = (a, b) => { o.querySelector('#tu').value = a; o.querySelector('#den').value = b < hn() ? b : hn(); };
        o.querySelectorAll('[data-kh]').forEach((b) => { b.onclick = () => { o.querySelectorAll('[data-kh]').forEach((x) => x.classList.toggle('dang', x === b)); const t = ngay.slice(0, 8);
          if (b.dataset.kh === 'ky') dat(k.tu, k.den); if (b.dataset.kh === 'thang') { const cuoi = new Date(+ngay.slice(0, 4), +ngay.slice(5, 7), 0).getDate(); dat(t + '01', t + String(cuoi).padStart(2, '0')); } }; });
        const khoang = () => { const tu = o.querySelector('#tu').value; const den = o.querySelector('#den').value; if (!tu || !den || tu > den) throw new Error('Chọn khoảng ngày đúng'); const ds = []; for (let n = tu; n <= den; n = G.congNgay(n, 1)) ds.push(n); return { tu, den, ds }; };
        o.querySelector('#pdf').onclick = (e) => chay(async () => { const { tu, den, ds } = khoang(); const dd = await taiNB(tu, den);
          inHoSo('Nhật ký nội bộ ' + tu + '_' + den, ds.map((n, i) => trangNB(dd, n, i + 1)).join('')); }, e.target);
        o.querySelector('#xls').onclick = (e) => chay(async () => { const { tu, den, ds } = khoang(); const dd = await taiNB(tu, den); const rows = [['Ngày', 'Người', 'Loại', 'Việc', 'Kết quả', 'Giờ', 'Ảnh']];
          ds.forEach((n) => { const { kc, nghi } = ngayNB(dd, n); nghi.forEach((t) => rows.push([G.ngayVN(n), t, 'Nghỉ', '', '', '', '']));
            kc.forEach((r) => { jp(r['Đã làm']).forEach((x) => rows.push([G.ngayVN(n), r['Người'], 'Đã làm', x.viec || '', x.kl || 'Xong', x.gio || '', x.anh || ''])); jp(r['Còn sót']).forEach((x) => rows.push([G.ngayVN(n), r['Người'], 'Còn sót', typeof x === 'string' ? x : x.viec || x.ten || '', x && x.ly ? x.ly : '', '', ''])); jp(r['Làm thêm']).filter(Boolean).forEach((x) => rows.push([G.ngayVN(n), r['Người'], 'Làm thêm', typeof x === 'string' ? x : x.ten || '', '', '', ''])); }); });
          G.taiCSV('NhatKyNoiBo_' + tu + '_' + den, rows); }, e.target);
      }); };
  } };
  /* lối vào: Báo cáo (Trưởng bộ phận) */
  const bcNB = G.man.baocao && G.man.baocao.fn;
  if (bcNB) G.man.baocao.fn = async (loai, ...a) => { await bcNB(loai, ...a); if (loai || !G.laAnhVu()) return; const m = document.getElementById('noiDung'); if (!m || m.querySelector('.vao-nknb')) return;
    m.insertAdjacentHTML('beforeend', '<a class="the-viec vao-nknb" href="#/nhatkynb"><span class="gian"><b>📒 Nhật ký nội bộ (Hiệp, Nghị)</b><span class="mo"> · xem từng ngày, in / PDF, Excel</span></span>›</a>'); };
})();
