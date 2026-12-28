/* GreenLog 0.4.10 · Giai đoạn 0 (đợt sửa 166–203), phần A: lỗi dùng hằng ngày
   201 phiếu mới báo ngay cho tổ trưởng / nội bộ (chuông, Hôm nay, thông báo nổi); quá giờ chưa nhận thì báo Trưởng bộ phận
   171+174 việc đếm chuyến (vận chuyển) đã gửi số chuyến + ảnh là Xong, không hỏi ảnh lần 2
   176 ô vị trí đã Hoàn thành không bị chạm nhầm; bấm vào mở chi tiết, bỏ hoàn thành phải bấm nút riêng + xác nhận
   199 ô villa hiện 3 vạch có chữ Trước · Hông · Sau theo màu trạng thái
   200 cảnh báo cách ly thuốc ngay trên bảng chọn vị trí + Hôm nay của mọi vai
   166 điện thoại: gom 💡 ? ⚠ vào nút ⋯ để tên màn hình hiện đủ
   167 ẩn nút Mầm khi đang ở bảng chọn vị trí
   168 thanh "Chạm vào vị trí để chọn" chỉ hiện khi đã chọn */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, q, chay } = G;
  const hn = () => API.ngay(); const bao = (t, l) => G.bao(t, l); const LS = API.LS;

  const css = document.createElement('style');
  css.textContent = `
  .o-villa{position:relative}
  .mat3n{display:flex;gap:4px;margin-top:3px}
  .mat3n span{display:flex;flex-direction:column;align-items:center;font-size:9px;line-height:1.05;font-weight:600}
  .mat3n i{display:block;width:15px;height:5px;border-radius:3px;background:var(--vien2,#D5DDD7);margin-bottom:2px}
  .mat3n i.xong{background:var(--xanh)} .mat3n i.dang{background:#D9A93E} .mat3n i.c{background:#fff;box-shadow:0 0 0 2px var(--xanh) inset}
  .o-villa.xong .mat3n i.xong{background:#fff} .o-villa.xong .mat3n i:not(.xong){background:rgba(255,255,255,.35)}
  .o-villa .cl,.muc .cl{position:absolute;top:1px;right:3px;font-size:11px}
  .muc{position:relative}
  .the-phieu-moi{border:2px solid #E0A23B;background:#FFF8E8}
  .the-phieu-moi .muc.khan{border-left:4px solid var(--do,#C0392B)}
  .thanh-duoi:has(button[disabled]){display:none}
  body.an-mam .fab-tl{display:none!important}
  .bang-cl{background:#FFF1E0;border:1px solid #E8B36B;border-radius:12px;padding:8px 10px;margin:0 0 10px;font-size:13px}
  @media (max-width:700px){ .dau .nut-gy,.dau .nut-hd,.dau #nutKK{display:none!important} }
  .dau .nut-ba{display:none} @media (max-width:700px){ .dau .nut-ba{display:inline-block} }
  .gl-noi{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:9999;max-width:92vw;width:420px;background:#fff;border:2px solid #E0A23B;border-radius:14px;padding:12px 14px;box-shadow:0 8px 24px rgba(0,0,0,.18)}
  .gl-noi.khan{border-color:var(--do,#C0392B)}
  `;
  document.head.appendChild(css);

  /* ============ 200 · bộ nhớ cách ly thuốc (vị trí → ngày hết cách ly) ============ */
  G._cl = G._cl || { vt: {}, cum: {}, luc: 0 };
  let veLuoi = null;
  G.taiCachLy = async () => {
    if (Date.now() - G._cl.luc < 60000) return G._cl;
    try {
      const ds = await G.doc('NhatKyPhunBon', { 'Hết cách ly': { tu: hn() } });
      const vt = {}; const cum = {};
      ds.filter((r) => +r['Cách ly dài nhất (ngày)'] > 0 && r['Hết cách ly'] >= hn()).forEach((r) => {
        const den = r['Hết cách ly'];
        const ds_ = String(r['Mã vị trí'] || '').split('|').map((x) => x.trim()).filter(Boolean);
        if (ds_.length) ds_.forEach((m_) => { if (!vt[m_] || vt[m_] < den) vt[m_] = den; });
        else if (r['Cụm']) { if (!cum[r['Cụm']] || cum[r['Cụm']] < den) cum[r['Cụm']] = den; }
      });
      const doi = JSON.stringify([vt, cum]) !== JSON.stringify([G._cl.vt, G._cl.cum]);
      G._cl = { vt, cum, luc: Date.now() };
      if (doi && veLuoi) try { veLuoi(); } catch (e) { /* bỏ qua */ }
    } catch (e) { /* bỏ qua */ }
    return G._cl;
  };
  /* lưu nhật ký phun xong thì cập nhật cảnh báo ngay, không chờ 60 giây */
  { const g0 = API.goi.bind(API); API.goi = function (l, r) { const p = g0(l, r); if (r && r.bang === 'NhatKyPhunBon' && /^ghi/.test(l)) Promise.resolve(p).then(() => { G._cl.luc = 0; setTimeout(() => G.taiCachLy(), 300); }).catch(() => {}); return p; }; }
  G.hetCachLy = (ma) => { const v = G.vt(ma) || {}; const a = G._cl.vt[ma] || ''; const b = (v.cum && G._cl.cum[v.cum]) || ''; return a > b ? a : b; };

  /* ============ 176 + 199 + 200 · bảng chọn vị trí ============ */
  const NGAN = { 'Trước': 'T', 'Hông': 'H', 'Sau': 'S' };
  G.luoiVT = function (goc, opt) {
    const st = opt.st;
    if (opt.gopMat && st && (st.mat === 'Trước' || st.mat === 'Hông')) st.mat = 'Trước + hông';
    const daXong = (ma) => !opt.chonCaXong && opt.trangThai(ma).cls === 'xong'; // 0.27.7: phun thuốc chọn được cả vị trí đã xong
    const ve = () => {
      const ds = opt.ds; const cums = [...new Set(ds.map((v) => v.cum))];
      if (!st.cum || !cums.includes(st.cum)) st.cum = cums[0];
      const trong = ds.filter((v) => v.cum === st.cum);
      const villa = trong.length && trong.every((v) => G.laVilla(v));
      const cl = trong.filter((v) => G.hetCachLy(v.ma));
      let html = '';
      if (cl.length) { const den = cl.map((v) => G.hetCachLy(v.ma)).sort().pop(); const ten = [...new Set(cl.map((v) => (G.laVilla(v) ? 'V' + G.soVilla(v.kv) : v.ten)))];
        html += G.lang && G.lang() === 'en' ? `<div class="bang-cl">⚠ <b>Pesticide re-entry period</b>: ${esc(ten.slice(0, 12).join(', '))}${ten.length > 12 ? '…' : ''} until ${G.ngayVN(den).slice(0, 5)}. Tiles marked ⚠ are still restricted.</div>` : `<div class="bang-cl">⚠ <b>Đang cách ly thuốc</b>: ${esc(ten.slice(0, 12).join(', '))}${ten.length > 12 ? '…' : ''} đến ${G.ngayVN(den).slice(0, 5)}. Ô có dấu ⚠ là vị trí còn cách ly.</div>`; }
      /* 07/12 (nâng cấp 02): đếm Chưa làm / Đang làm / Hoàn thành theo đúng việc + kỳ đang mở; lọc nhanh; chữ + biểu tượng, không chỉ màu */
      const dem = opt.dem ? { chua: 0, dang: 0, xong: 0 } : null; const loai = (ma) => { const c = opt.trangThai(ma).cls; return c === 'xong' ? 'xong' : c === 'dang' || c === 'motphan' ? 'dang' : 'chua'; };
      const conCum = {}; if (dem) ds.forEach((v) => { const l = loai(v.ma); dem[l]++; if (l !== 'xong') conCum[v.cum] = (conCum[v.cum] || 0) + 1; });
      if (dem) { st.loc = st.loc || '';
        html += `<div class="dem-tt"><button type="button" data-loc="" class="${!st.loc ? 'dang' : ''}">Tất cả <b>${ds.length}</b></button><button type="button" data-loc="chua" class="tt-chua ${st.loc === 'chua' ? 'dang' : ''}">○ Chưa làm <b>${dem.chua}</b></button><button type="button" data-loc="dang" class="tt-dang ${st.loc === 'dang' ? 'dang' : ''}">⏳ Đang làm <b>${dem.dang}</b></button><button type="button" data-loc="xong" class="tt-xong ${st.loc === 'xong' ? 'dang' : ''}">✓ Hoàn thành <b>${dem.xong}</b></button></div>`; }
      html += `<div class="chon boc">${cums.map((c) => `<button type="button" data-cum="${esc(c)}" class="${st.cum === c ? 'dang' : ''}">${esc(c)}${dem ? ` <small class="${conCum[c] ? '' : 'het'}">${conCum[c] ? 'còn ' + conCum[c] : '✓'}</small>` : ''}</button>`).join('')}</div>`;
      const hienLoc = (vs) => !dem || !st.loc || vs.some((v) => loai(v.ma) === st.loc);
      const nhieuMat = villa && trong.length > new Set(trong.map((v) => v.kv)).size;
      if (opt.coMat !== false && nhieuMat) html += `<div class="buoc-nho">Chọn mặt · bấm villa nào thì chọn mặt đó của villa ấy · muốn chọn hết bấm "Chọn cả cụm"</div><div class="chon">${(opt.gopMat && trong.some((v) => G.mat(v.ten) === 'Hông') ? ['Cả 3', 'Trước + hông', 'Sau'] : trong.some((v) => G.mat(v.ten) === 'Hông') ? ['Cả 3', 'Trước', 'Hông', 'Sau'] : ['Cả 3', 'Trước', 'Sau']).map((x) => { const nhan = opt.gopMat && x === 'Cả 3' ? 'Cả villa' : x; return `<button type="button" data-mat="${x}" class="${(st.mat || 'Cả 3') === x ? 'dang' : ''}">${nhan}</button>`; }).join('')}</div>`;
      html += `<div class="nhom-nut" style="margin:4px 0 8px"><button type="button" class="nut nho" id="caCum">Chọn cả cụm</button>${villa ? `<button type="button" class="nut nho ${st._day ? 'chinh' : ''}" id="chonDay">${st._day ? (st._dayTu ? `Chạm villa cuối dãy (từ V${G.soVilla(st._dayTu)})` : 'Chạm villa đầu dãy') : '↔ Chọn dãy villa'}</button>` : ''}<button type="button" class="nut nho" id="boCum">Bỏ chọn cụm</button></div>`;
      /* 0.18 (yêu cầu 4): chọn nhanh dãy villa đã hoàn tất: bấm "↔ Chọn dãy" → chạm villa đầu → chạm villa cuối */
      if (villa) {
        const nhom = {}; trong.forEach((v) => { (nhom[v.kv] = nhom[v.kv] || []).push(v); });
        const mat = st.mat && st.mat !== 'Cả 3' ? st.mat : '';
        html += `<div class="luoi-villa${opt.dem ? ' co-tt' : ''}">${Object.keys(nhom).filter((kv) => hienLoc(nhom[kv])).map((kv) => {
          const vs = nhom[kv]; const tts = vs.map((v) => opt.trangThai(v.ma)); const nChon = vs.filter((v) => st.chon.has(v.ma)).length;
          const xong = tts.filter((t) => t.cls === 'xong').length; const dang = tts.filter((t) => t.cls === 'dang').length;
          const cls = nChon ? 'chon' : xong === vs.length ? 'xong' : dang ? 'dang' : xong ? 'motphan' : '';
          const sub = nChon ? `chọn ${nChon}` : dang ? '⏳ ' + (tts.find((t) => t.cls === 'dang').sub || 'Đang làm') : !opt.dem ? '' : xong === vs.length ? '✓ Xong' : xong ? `◐ ${xong}/${vs.length} xong` : '○ Chưa làm';
          const nhieu = vs.length > 1;
          const vach = nhieu ? `<span class="mat3n">${vs.map((v) => { const t = opt.trangThai(v.ma).cls; const c = st.chon.has(v.ma) ? 'c' : t; return `<span><i class="${c}"></i>${NGAN[G.mat(v.ten)] || '·'}</span>`; }).join('')}</span>` : '';
          const canh = vs.some((v) => G.hetCachLy(v.ma)) ? '<span class="cl" title="Đang cách ly thuốc">⚠</span>' : '';
          return `<button type="button" class="o-villa ${cls}" data-kv="${esc(kv)}">${canh}<b>V${G.soVilla(kv)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${vach}</button>`;
        }).join('')}</div>`;
        st._nhom = nhom; st._mat = mat;
      } else {
        const thuTu = { dang: 0, chua: 1, xong: 2 }; const trong2 = dem ? trong.filter((v) => hienLoc([v])).sort((a, b) => thuTu[loai(a.ma)] - thuTu[loai(b.ma)]) : trong;
        html += `<div class="ds">${trong2.map((v) => { const t = opt.trangThai(v.ma); const c = st.chon.has(v.ma); return `<div class="muc ${c ? 'da-chon' : t.cls === 'xong' ? 'da-lam' : t.cls === 'dang' ? 'dang-lam' : ''}" data-vt="${v.ma}" style="cursor:pointer">${G.hetCachLy(v.ma) ? '<span class="cl">⚠</span>' : ''}<span class="chon-vt">${c || t.cls === 'xong' ? '✓' : t.cls === 'dang' ? '◐' : ''}</span><div class="gian">${esc(v.ten)}${v.kv && v.kv !== v.cum ? `<div class="mo">${esc(v.kv)}</div>` : ''}${t.sub ? `<div class="mo">${esc(t.sub)}</div>` : ''}</div>${dem && !c ? `<span class="chip tt-${loai(v.ma)}">${{ chua: '○ Chưa làm', dang: '⏳ Đang làm', xong: '✓ Xong' }[loai(v.ma)]}</span>` : ''}</div>`; }).join('')}</div>`;
      }
      goc.innerHTML = html;
      goc.querySelectorAll('[data-cum]').forEach((b) => { b.onclick = () => { st.cum = b.dataset.cum; ve(); }; });
      goc.querySelectorAll('[data-loc]').forEach((b) => { b.onclick = () => { st.loc = b.dataset.loc; ve(); }; });
      /* 03/12: chọn mặt chỉ đổi cách chọn (bấm villa nào thì chọn mặt đó của villa ấy), KHÔNG tự chọn cả cụm; muốn chọn hết thì bấm "Chọn cả cụm" */
      goc.querySelectorAll('[data-mat]').forEach((b) => { b.onclick = () => { const mat = b.dataset.mat; st.mat = mat; st._mat = mat === 'Cả 3' ? '' : mat; st._matTu = ''; ve(); }; });
      /* 0.25.5: việc định kỳ gộp mặt trước + hông (Trưởng bộ phận 25/12) */
      const matCua = (v) => { const m = G.mat(v.ten); return opt.gopMat && (m === 'Trước' || m === 'Hông') ? 'Trước + hông' : m; };
      const hopLe = (v) => !st._mat || !villa || matCua(v) === st._mat;
      goc.querySelector('#caCum').onclick = () => { const vs = trong.filter(hopLe).filter((v) => !st.chon.has(v.ma)); themChon(vs); ve(); };
      goc.querySelector('#boCum').onclick = () => { trong.forEach((v) => st.chon.delete(v.ma)); doi(); ve(); };
      const cd = goc.querySelector('#chonDay'); if (cd) cd.onclick = () => { st._day = !st._day; st._dayTu = ''; ve(); };
      goc.querySelectorAll('[data-kv]').forEach((b) => { b.onclick = () => {
        if (st._day) { const kv = b.dataset.kv; if (!st._dayTu) { st._dayTu = kv; return ve(); }
          const a = G.soVilla(st._dayTu), z = G.soVilla(kv); const lo = Math.min(a, z), hi = Math.max(a, z);
          const vs = Object.keys(st._nhom).filter((k) => G.soVilla(k) >= lo && G.soVilla(k) <= hi).flatMap((k) => st._nhom[k]).filter(hopLe).filter((v) => !st.chon.has(v.ma) && !daXong(v.ma));
          st._day = false; st._dayTu = ''; themChon(vs); if (G.bao) G.bao(`Đã chọn dãy V${lo}–V${hi}: ${vs.length} vị trí`); return ve(); }
        const vs = st._nhom[b.dataset.kv].filter(hopLe);
        if (vs.length && vs.some((v) => st.chon.has(v.ma)) && vs.filter((v) => !daXong(v.ma)).every((v) => st.chon.has(v.ma))) { vs.forEach((v) => st.chon.delete(v.ma)); doi(); return ve(); }
        const chua = vs.filter((v) => !st.chon.has(v.ma) && !daXong(v.ma));
        if (!chua.length && vs.some((v) => daXong(v.ma))) return moXong(vs.filter((v) => daXong(v.ma)));
        themChon(chua); ve(); }; });
      goc.querySelectorAll('[data-vt]').forEach((b) => { b.onclick = () => { const ma = b.dataset.vt; if (st.chon.has(ma)) { st.chon.delete(ma); doi(); return ve(); }
        if (daXong(ma)) return moXong([trong.find((v) => v.ma === ma)]);
        themChon([trong.find((v) => v.ma === ma)]); ve(); }; });
    };
    const doi = () => { if (opt.doi) opt.doi(); };
    function themChon(vs) { // 176: chọn hàng loạt không bao giờ đụng vào vị trí đã xong
      const bo = vs.filter((v) => daXong(v.ma)); vs = vs.filter((v) => !daXong(v.ma));
      vs.forEach((v) => st.chon.add(v.ma)); if (bo.length) bao(`Giữ nguyên ${bo.length} vị trí đã xong`); doi();
    }
    /* bấm vào ô đã Hoàn thành: xem chi tiết; làm thêm hoặc bỏ hoàn thành phải bấm nút riêng */
    function moXong(vs) {
      const ten = (v) => (G.laVilla(v) ? `${v.kv} · ${G.mat(v.ten)}` : v.ten);
      const maViec = (location.hash.match(/#\/dinhky\/([^/?]+)/) || [])[1] || '';
      const boDuoc = !!maViec && q('dinhky') >= 3; // chỉ Trưởng bộ phận được bỏ kết quả đã ghi
      G.hop(vs.length > 1 ? `${vs[0].kv} · đã hoàn thành` : ten(vs[0]), `<div class="ds">${vs.map((v) => { const t = opt.trangThai(v.ma); return `<div class="muc"><div class="gian"><b>✓ ${esc(ten(v))}</b><div class="mo">${esc(t.sub || 'Đã hoàn thành trong kỳ')}${G.hetCachLy(v.ma) ? ' · ⚠ cách ly đến ' + G.ngayVN(G.hetCachLy(v.ma)).slice(0, 5) : ''}</div></div>${boDuoc ? `<button class="nut nho" data-bo="${esc(v.ma)}">↺ Bỏ hoàn thành</button>` : ''}</div>`; }).join('')}</div>
        <p class="mo">Vị trí đã xong được giữ nguyên, chạm nhầm không làm mất kết quả.${maViec && !boDuoc ? ' Ghi nhầm thì báo Trưởng bộ phận bỏ hoàn thành.' : ''}</p>
        ${opt.hoiLyDo ? '<button class="nut rong" id="lamThem">＋ Làm thêm lần nữa trong kỳ</button>' : ''}`, (o, dong) => {
        const lt = o.querySelector('#lamThem'); if (lt) lt.onclick = async () => { const l = await G.chonDS('Làm thêm vì:', ['Làm lại vì chưa đạt', 'Theo yêu cầu', 'Khác']); if (!l) return;
          vs.forEach((v) => { st.chon.add(v.ma); (st.lyDo = st.lyDo || {})[v.ma] = l.ten; }); doi(); dong(); ve(); };
        o.querySelectorAll('[data-bo]').forEach((b) => { b.onclick = () => chay(async () => {
          const v = vs.find((x) => x.ma === b.dataset.bo);
          if (!(await G.xacNhan(`Bỏ hoàn thành ${ten(v)}? Vị trí trở về Chưa làm trong kỳ này. App ghi lại ai bỏ, lúc nào.`, 'Bỏ hoàn thành'))) return;
          const rows = await G.doc('TickDinhKy', { 'Mã việc': maViec, 'Mã vị trí': v.ma, 'Kỳ': S.dm.ky.ten });
          const xong = rows.filter((r) => (r['Trạng thái'] || 'Xong') === 'Xong');
          if (!xong.length) throw new Error('Không thấy lần hoàn thành trong kỳ này');
          for (const r of xong) await API.goi('sua', { bang: 'TickDinhKy', khoa: { 'Mã việc': maViec, 'Mã vị trí': v.ma, 'Giờ tick': r['Giờ tick'] }, doi: { 'Trạng thái': 'Đã bỏ', 'Ghi chú': [r['Ghi chú'], `Bỏ hoàn thành bởi ${G.laAnhVu() ? "Trưởng bộ phận" : S.u.ten} ${API.bayGio().slice(0, 16)}`].filter(Boolean).join(' · ') }, lyDo: 'Bỏ hoàn thành' });
          dong(); bao('Đã bỏ hoàn thành ' + ten(v)); G.taiLai(); }, b); });
      });
    }
    veLuoi = ve; ve();
    G.taiCachLy();
    return { ve };
  };

  /* ============ 201 · phiếu mới phải đến được người nhận ============ */
  const cuaToi = (p) => { const g = p['Giao cho'] || ''; return g === S.u.doi || g === S.u.ten || p['Người nhận'] === S.u.ten || (S.u.nhom === 'Nhân viên nội bộ' && /Nội bộ/.test(g)); };
  G.phieuCanNhan = async () => {
    if (!S.u || G.laAnhVu()) return [];
    const ds = await G.doc('Phieu', {}).catch(() => []);
    return ds.filter((p) => (p['Trạng thái'] === 'Mới' || p['Trạng thái'] === 'Bị trả lại') && cuaToi(p));
  };
  const phutTu = (gio) => { const t = Date.parse(String(gio || '').replace(' ', 'T')); return isNaN(t) ? 0 : (Date.now() - t) / 6e4; };
  const ch0 = G.dsChuong;
  G.dsChuong = async () => {
    const out = ch0 ? await ch0() : [];
    try {
      if (!G.laAnhVu()) {
        (await G.phieuCanNhan()).reverse().forEach((p) => out.unshift({ ten: (p['Trạng thái'] === 'Bị trả lại' ? '↩ Phiếu bị trả lại ' : '🎫 Phiếu mới ') + p['Mã phiếu'] + ' · ' + p['Loại lỗi'], phu: `${G.tenVT(p['Mã vị trí'], p['Vị trí khác'])} · ${p['Mức độ']} · hạn ${G.gioVN(p['Hạn'])}`, link: 'phieu/' + encodeURIComponent(p['Mã phiếu']) }));
      } else {
        const ds = await G.doc('Phieu', { 'Trạng thái': 'Mới' }).catch(() => []);
        ds.filter((p) => p['Giao cho'] && phutTu(p['Giờ tạo']) >= (p['Mức độ'] === 'Khẩn cấp' ? 10 : 30)).forEach((p) => out.unshift({ ten: `⏰ ${p['Giao cho']} chưa nhận phiếu ${p['Mã phiếu']}`, phu: `${p['Loại lỗi']} · giao ${Math.round(phutTu(p['Giờ tạo']))} phút trước`, link: 'phieu/' + encodeURIComponent(p['Mã phiếu']) }));
      }
    } catch (e) { /* bỏ qua */ }
    return out;
  };
  /* thông báo nổi khi có phiếu mới chưa báo; khẩn cấp có tiếng */
  const keu = () => { try { const c = new (window.AudioContext || window.webkitAudioContext)(); [0, 0.25, 0.5].forEach((t) => { const o = c.createOscillator(); const g = c.createGain(); o.frequency.value = 880; o.connect(g); g.connect(c.destination); g.gain.value = 0.15; o.start(c.currentTime + t); o.stop(c.currentTime + t + 0.15); }); } catch (e) { /* bỏ qua */ } };
  G.kiemPhieuMoi = async () => {
    if (!S.u || G.laAnhVu() || document.querySelector('.gl-noi')) return;
    const ds = await G.phieuCanNhan(); const da = LS.get('phieu_da_bao', []);
    const moi = ds.filter((p) => !da.includes(p['Mã phiếu'] + '|' + p['Trạng thái']));
    if (!moi.length) return;
    LS.set('phieu_da_bao', da.concat(moi.map((p) => p['Mã phiếu'] + '|' + p['Trạng thái'])).slice(-300));
    const khan = moi.some((p) => p['Mức độ'] === 'Khẩn cấp');
    const el = G.h(`<div class="gl-noi ${khan ? 'khan' : ''}"><b>${khan ? '🚨' : '🎫'} ${moi.length} phiếu mới giao cho ${esc(S.u.doi || 'anh/chị')}</b>
      <div class="mo" style="margin:4px 0 8px">${moi.slice(0, 3).map((p) => esc(p['Loại lỗi'] + ' · ' + G.tenVT(p['Mã vị trí'], p['Vị trí khác']))).join('<br>')}</div>
      <div class="nhom-nut"><button class="nut chinh" data-xem>Xem phiếu</button><button class="nut" data-dong>Để sau</button></div></div>`);
    el.querySelector('[data-xem]').onclick = () => { el.remove(); location.hash = moi.length === 1 ? '#/phieu/' + encodeURIComponent(moi[0]['Mã phiếu']) : '#/phieu'; };
    el.querySelector('[data-dong]').onclick = () => el.remove();
    document.body.appendChild(el); if (khan) keu();
    if (G.demChuong) G.demChuong();
  };
  setInterval(() => { if (S.u && document.visibilityState === 'visible') { G.kiemPhieuMoi().catch(() => {}); if (G.demChuong) G.demChuong(); } }, 300000); // 01/12: 5 phút/lần, chỉ khi đang mở app

  /* Hôm nay (mọi vai trừ Trưởng bộ phận): khối phiếu cần nhận + cảnh báo cách ly ở trên cùng */
  const hnm = G.manHomNayMoi;
  if (hnm) G.manHomNayMoi = async (...a) => {
    await hnm(...a);
    try {
      const m = document.getElementById('noiDung'); const chao = m && m.querySelector('.chao'); if (!chao) return;
      m.querySelectorAll('.the-phieu-moi,.cl-homnay').forEach((x) => x.remove());
      const ds = await G.phieuCanNhan(); let html = '';
      if (ds.length) html += `<div class="the the-phieu-moi"><h2 style="margin-top:0">🎫 Phiếu mới cần nhận (${ds.length})</h2><div class="ds">${ds.map((p) => `<a class="muc ${p['Mức độ'] === 'Khẩn cấp' ? 'khan' : ''}" href="#/phieu/${encodeURIComponent(p['Mã phiếu'])}" style="color:inherit;text-decoration:none"><div class="gian"><b>${esc(p['Loại lỗi'])}</b><div class="mo">📍 ${esc(G.tenVT(p['Mã vị trí'], p['Vị trí khác']))} · ${esc(p['Mức độ'])} · hạn ${esc(G.gioVN(p['Hạn']))}${p['Trạng thái'] === 'Bị trả lại' ? ' · <b style="color:var(--do)">bị trả lại</b>' : ''}</div></div>›</a>`).join('')}</div><p class="mo" style="margin:6px 0 0">Mở phiếu, bấm <b>Nhận việc</b> để báo đã nhận.</p></div>`;
      await G.taiCachLy(); const ma = Object.keys(G._cl.vt); const cum = Object.keys(G._cl.cum);
      if ((ma.length || cum.length) && S.u.nhom !== 'Nhân viên nội bộ') {
        const ten = [...new Set(ma.map((x) => { const v = G.vt(x) || {}; return v.cum || x; }).concat(cum))];
        const den = Object.values(G._cl.vt).concat(Object.values(G._cl.cum)).sort().pop();
        html += G.lang && G.lang() === 'en' ? `<div class="canh-bao cl-homnay">⚠️ Pesticide re-entry period: ${esc(ten.slice(0, 6).join(', '))} · until ${G.ngayVN(den).slice(0, 5)}. Do not spray again; ask guests to keep away from sprayed areas.</div>` : `<div class="canh-bao cl-homnay">⚠️ Đang cách ly thuốc: ${esc(ten.slice(0, 6).join(', '))} · đến ${G.ngayVN(den).slice(0, 5)}. Không phun chồng, báo khách tránh khu vừa phun.</div>`;
      }
      if (html) chao.insertAdjacentHTML('afterend', html);
      G.kiemPhieuMoi().catch(() => {});
    } catch (e) { console.warn(e); }
  };

  /* ============ 171 + 174 · việc vận chuyển đã gửi số chuyến + ảnh là Xong ============ */
  const vtt = G.viecTT;
  if (vtt) G.viecTT = async (gv) => {
    const out = await vtt(gv);
    out.forEach((x) => {
      if (x.maViec !== 'CN04' || x.tt === 'xong') return;
      const so = +(String(x.tien || '').match(/(\d+)\s*chuyến/) || [])[1] || 0;
      if (!so) return;
      x.tt = 'xong'; x.phu = String(x.phu || '').replace(/^⏳ Đang làm · ngày \d+( · ~\d+%)? · /, '');
      API.goi('sua', { bang: 'GiaoViecNgay', khoa: { 'Mã': x.ma }, doi: { 'Trạng thái': 'Xong', 'Giờ cập nhật': API.bayGio() } }).catch(() => {});
    });
    return out;
  };
  /* ✓ Xong trên dòng có số liệu ở màn riêng: chốt luôn, không bắt chụp ảnh lần 2 */
  const gtt = G.ganTT;
  if (gtt) G.ganTT = (m, gv, viec) => {
    gtt(m, gv, viec);
    m.querySelectorAll('[data-tt]').forEach((b) => { const x = viec.find((y) => y.ma === b.dataset.tt); if (!x || x.thuCong || !x.link || x.tt !== 'dang') return;
      b.onclick = (e) => { e.stopPropagation(); chay(async () => { await API.goi('sua', { bang: 'GiaoViecNgay', khoa: { 'Mã': x.ma }, doi: { 'Trạng thái': 'Xong', 'Giờ cập nhật': API.bayGio() } }); bao('Đã chuyển Xong · ảnh đã có ở lần ghi trước'); G.taiLai(); }, b); }; });
  };

  /* ============ 166 · 167 · khung màn hình ============ */
  const kh = G.khung;
  G.khung = function (...a) {
    const m = kh.apply(this, a);
    setTimeout(() => {
      const dau = document.querySelector('header.dau');
      if (dau && !dau.querySelector('.nut-ba')) {
        const b = G.h('<button class="nut-tron nut-ba" title="Thêm" aria-label="Thêm">⋯</button>');
        b.onclick = () => {
          const ds = [['.nut-gy', '💡 Góp ý app'], ['.nut-hd', '❓ Hướng dẫn màn này'], ['#nutKK', '⚠ Báo khó khăn']].filter(([s]) => dau.querySelector(s));
          G.hop('Thêm', `<div class="ds">${ds.map(([s, t]) => `<button class="muc" data-s="${esc(s)}" style="width:100%;text-align:left;background:none">${t}</button>`).join('')}</div>`, (o, dong) => {
            o.querySelectorAll('[data-s]').forEach((x) => { x.onclick = () => { dong(); const t = dau.querySelector(x.dataset.s); if (t) t.click(); }; }); });
        };
        const ch = dau.querySelector('#nutChuong'); if (ch) ch.insertAdjacentElement('beforebegin', b);
      }
      G.taiCachLy();
    }, 0);
    return m;
  };
  const anMam = () => { document.body.classList.toggle('an-mam', !!document.querySelector('#noiDung #caCum')); };
  new MutationObserver(anMam).observe(document.body, { childList: true, subtree: true });
})();

/* ============ Phần B: nghiệp vụ ============ */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, q, chay } = G;
  const hn = () => API.ngay(); const bao = (t, l) => G.bao(t, l); const LS = API.LS;

  /* 179 · dịch hại: phạm vi "1 cây"; mức độ tính theo lá/cành khi chỉ 1 cây */
  const bs0 = G.boSungDM;
  G.boSungDM = async (...a) => { const r = bs0 ? await bs0(...a) : undefined; const d = S.dm;
    if (d && Array.isArray(d.phamVi) && !d.phamVi.includes('1 cây')) d.phamVi.unshift('1 cây'); return r; };
  if (S.dm && Array.isArray(S.dm.phamVi) && !S.dm.phamVi.includes('1 cây')) S.dm.phamVi.unshift('1 cây');
  const MOT_CAY = 'Với 1 cây (tính theo lá, cành bị hại): Nhẹ dưới 25% · Trung bình 25–50% · Nặng 50–75% · Rất nặng trên 75%, có nguy cơ chết cây';
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.lop-phu button'); if (!b) return; const lop = b.closest('.lop-phu');
    if (!lop || !/Báo phát hiện dịch hại/.test((lop.querySelector('h2') || {}).textContent || '')) return;
    setTimeout(() => { const ghi = [...lop.querySelectorAll('p.mo')].find((p) => /Nhẹ/.test(p.textContent) && /Rất nặng/.test(p.textContent)); if (!ghi) return;
      if (!ghi.dataset.goc) ghi.dataset.goc = ghi.textContent;
      const mot = [...lop.querySelectorAll('button.dang, .chon .dang')].some((x) => x.textContent.trim() === '1 cây');
      ghi.textContent = mot ? MOT_CAY : ghi.dataset.goc; }, 0);
  }, true);
})();

/* ============ 193 · định biên và người phụ trách từng cụm, chỉnh ngay trên Sơ đồ cụm ============ */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, q, chay } = G;
  const hn = () => API.ngay(); const bao = (t, l) => G.bao(t, l);
  Object.assign(API.BANG, { DieuNguoiTam: ['congnhan', 3], LichSuKhu: ['congnhan', 3] });
  const KHOA_DB = 'Định biên khu';
  const nvKhu = () => (G.DINH_BIEN.find((x) => x[0] === 'Đội khu vực' && /khu vực/i.test(x[1])) || [0, 0, 17])[2];
  /* phân công có hiệu lực ngày d: lịch sử (ngày cũ) + điều người tạm thời trong ngày */
  G.khuNgay = async (ngay) => {
    const goc = S.dm.khuGoc || S.dm.khu || []; let base = goc.slice();
    if (ngay < hn()) {
      const ls = await G.doc('LichSuKhu').catch(() => []);
      [...new Set(ls.map((r) => r['Cụm']))].forEach((c) => {
        const r = ls.filter((x) => x['Cụm'] === c && x['Ngày'] <= ngay).sort((a, b) => (a['Ngày'] < b['Ngày'] ? -1 : 1)).pop();
        if (!r) return; base = base.filter((x) => x['Cụm'] !== c);
        String(r['Mã CN'] || '').split(',').filter(Boolean).forEach((ma) => base.push({ 'Cụm': c, 'Mã CN': ma }));
      });
    }
    const tam = await G.doc('DieuNguoiTam', { 'Ngày': ngay }).catch(() => []);
    tam.forEach((t) => { if (t['Từ cụm']) base = base.filter((r) => !(r['Mã CN'] === t['Mã CN'] && r['Cụm'] === t['Từ cụm'])); if (t['Đến cụm']) base.push({ 'Cụm': t['Đến cụm'], 'Mã CN': t['Mã CN'], tam: true }); });
    return base;
  };
  const bs0 = G.boSungDM;
  G.boSungDM = async (...a) => { const r = bs0 ? await bs0(...a) : undefined;
    try {
      const cd = await G.doc('CaiDat', { 'Khóa': KHOA_DB }).catch(() => []);
      if (cd.length) { const x = JSON.parse(cd[cd.length - 1]['Giá trị'] || '{}'); Object.keys(x).forEach((k) => { G.DINH_BIEN_KHU[k] = +x[k] || 0; }); }
      S.dm.khuGoc = S.dm.khu || []; S.dm.khu = await G.khuNgay(hn());
    } catch (e) { /* bỏ qua */ }
    return r; };

  const tenCN = (ma) => ((S.dm.congnhan || []).find((x) => x.ma === ma) || {}).ten || ma;
  function suaCum(c, ngay, xong) {
    const goc = S.dm.khuGoc || []; const hieuLuc = S.dm.khu || [];
    let db = G.DINH_BIEN_KHU[c] || 0; const ban = hieuLuc.filter((r) => r['Cụm'] === c).map((r) => r['Mã CN']); const chon = ban.slice();
    let kieu = 'luon';
    const ve = (o) => {
      o.querySelector('#db').textContent = db;
      o.querySelector('#ng').innerHTML = chon.map((ma) => `<span class="chip"><a href="javascript:void 0" data-nguoi="${esc(ma)}" style="color:inherit">${esc(tenCN(ma))}${vtCua(ma, c) ? ' · ' + esc(vtCua(ma, c)) : ''}</a> <button type="button" data-bo="${esc(ma)}" style="border:0;background:none;padding:0 0 0 4px">✕</button></span>`).join('') || '<span class="mo">Chưa có người</span>';
      o.querySelector('#vuot').textContent = db && chon.length > db ? `Đang ${chon.length} người, vượt định biên ${db}` : '';
      o.querySelectorAll('[data-bo]').forEach((b) => { b.onclick = () => { chon.splice(chon.indexOf(b.dataset.bo), 1); ve(o); }; });
      o.querySelectorAll('[data-nguoi]').forEach((b) => { b.onclick = () => { if (dongHop) dongHop(); khuNguoi(b.dataset.nguoi, xong); }; });
    };
    let dongHop = null; const chuyenHan = new Set();
    G.hop(c, `<div class="hang" style="gap:10px;align-items:center"><span class="gian"><b>Định biên</b></span><button class="nut nho" id="tru">−</button><b id="db" style="min-width:24px;text-align:center"></b><button class="nut nho" id="cong">+</button><span>người</span></div>
      <div style="margin:12px 0 4px"><b>Người phụ trách</b></div><div class="chon boc" id="ng"></div><div class="mo" id="vuot" style="color:var(--do)"></div>
      <button class="nut nho" id="them" style="margin-top:8px">＋ Thêm người</button>
      <div style="margin:14px 0 4px"><b>Áp dụng</b></div><div class="chon" id="kieu"><button type="button" data-k="luon" class="dang">Từ hôm nay</button><button type="button" data-k="tam">Chỉ hôm nay</button></div>
      <p class="mo" id="kieuMo">Đổi lâu dài: từ mai Bắt đầu ngày tự điền theo phân công mới.</p>
      <p class="mo" style="margin:6px 0 0">Chạm tên một người để giao nhiều khu hoặc chỉ một vài vị trí (vd KTX + Đường N4 + STP).</p>
      <button class="nut chinh rong" id="luu">Lưu</button>`, (o, dong) => {
      dongHop = dong; ve(o);
      o.querySelector('#tru').onclick = () => { db = Math.max(0, db - 1); ve(o); };
      o.querySelector('#cong').onclick = () => { db += 1; ve(o); };
      o.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { kieu = b.dataset.k; o.querySelectorAll('[data-k]').forEach((x) => x.classList.toggle('dang', x === b)); o.querySelector('#kieuMo').textContent = kieu === 'tam' ? 'Điều người tạm thời trong hôm nay, mai tự trở về như cũ.' : 'Đổi lâu dài: từ mai Bắt đầu ngày tự điền theo phân công mới.'; }; });
      o.querySelector('#them').onclick = async () => {
        const ds = (S.dm.congnhan || []).filter((x) => x.tt !== 'Đã nghỉ' && x.doi === 'Đội khu vực' && !chon.includes(x.ma))
          .map((x) => { const o2 = hieuLuc.filter((r) => r['Mã CN'] === x.ma && r['Cụm'] !== c).map((r) => r['Cụm']); return { ma: x.ma, ten: x.ten, phu: o2.length ? 'đang ở ' + o2.join(', ') : (x.cd || '') }; });
        const x = await G.chonDS('Thêm người vào ' + c, ds); if (!x) return;
        const o2 = hieuLuc.filter((r) => r['Mã CN'] === x.ma && r['Cụm'] !== c).map((r) => r['Cụm']);
        if (o2.length) { const k = await G.chonDS(x.ten + ' đang phụ trách ' + o2.join(', '), [{ ten: 'Phụ trách thêm ' + c, phu: 'giữ cả ' + o2.join(', '), k: 'kiem' }, { ten: 'Chuyển hẳn sang ' + c, phu: 'bỏ ' + o2.join(', '), k: 'chuyen' }]);
          if (!k) return; if (k.k === 'chuyen') chuyenHan.add(x.ma); else chuyenHan.delete(x.ma); }
        chon.push(x.ma); ve(o); };
      o.querySelector('#luu').onclick = (e) => chay(async () => {
        const vao = chon.filter((m) => !ban.includes(m)); const ra = ban.filter((m) => !chon.includes(m));
        const cuCum = (ma) => hieuLuc.filter((r) => r['Mã CN'] === ma && r['Cụm'] !== c).map((r) => r['Cụm']);
        const chuyen = vao.filter((ma) => chuyenHan.has(ma) && cuCum(ma).length);
        if (chuyen.length && !(await G.xacNhan(chuyen.map((ma) => `${tenCN(ma)}: chuyển từ ${cuCum(ma).join(', ')} sang ${c}`).join('\n') + '?', 'Chuyển'))) return;
        if (db !== (G.DINH_BIEN_KHU[c] || 0)) { G.DINH_BIEN_KHU[c] = db; await API.goi('ghiNhieu', { bang: 'CaiDat', thay: ['Khóa'], dong: [{ 'Khóa': KHOA_DB, 'Giá trị': JSON.stringify(G.DINH_BIEN_KHU) }] }); }
        if (vao.length || ra.length) {
          if (kieu === 'tam') {
            const dong2 = vao.map((ma) => ({ 'Ngày': ngay, 'Mã CN': ma, 'Từ cụm': cuCum(ma)[0] || '', 'Đến cụm': c, 'Người ghi': '' })).concat(ra.map((ma) => ({ 'Ngày': ngay, 'Mã CN': ma, 'Từ cụm': c, 'Đến cụm': '', 'Người ghi': '' })));
            await API.goi('ghiNhieu', { bang: 'DieuNguoiTam', dong: dong2 });
          } else {
            const ls = await G.doc('LichSuKhu').catch(() => []);
            const doiCum = { [c]: chon.slice() };
            chuyen.forEach((ma) => cuCum(ma).forEach((k) => { doiCum[k] = (doiCum[k] || goc.filter((r) => r['Cụm'] === k).map((r) => r['Mã CN'])).filter((x) => x !== ma); }));
            const anh = [];
            for (const k of Object.keys(doiCum)) {
              if (!ls.some((r) => r['Cụm'] === k)) anh.push({ 'Ngày': '2000-01-01', 'Cụm': k, 'Mã CN': goc.filter((r) => r['Cụm'] === k).map((r) => r['Mã CN']).join(','), 'Người ghi': '' });
              anh.push({ 'Ngày': ngay, 'Cụm': k, 'Mã CN': doiCum[k].join(','), 'Người ghi': '' });
              await API.goi('thayNhom', { bang: 'KhuPhuTrach', khoa: { 'Cụm': k }, dong: doiCum[k].map((ma) => ({ 'Cụm': k, 'Mã CN': ma, 'Vị trí': vtMa(ma, k), 'Người ghi': '' })) });
            }
            await API.goi('ghiNhieu', { bang: 'LichSuKhu', dong: anh });
          }
        }
        S.dm.khu = await G.doc('KhuPhuTrach'); await G.boSungDM().catch(() => {});
        dong(); bao(`Đã lưu ${c}${kieu === 'tam' ? ' (chỉ hôm nay)' : ''}`); if (xong) xong();
      }, e.target);
    });
  }
  G.suaCum = suaCum;
  /* một người phụ trách nhiều cụm, hoặc chỉ vài vị trí trong cụm (cột "Vị trí" của KhuPhuTrach: mã vị trí, cách nhau dấu phẩy; trống = cả cụm) */
  const dongCua = (ma, c) => (S.dm.khuGoc || S.dm.khu || []).find((r) => r['Mã CN'] === ma && r['Cụm'] === c);
  const vtMa = (ma, c) => String((dongCua(ma, c) || {})['Vị trí'] || '');
  const tenVT = (m) => ((S.dm.vitri || []).find((v) => v.ma === m) || {}).ten || m;
  function vtCua(ma, c) { const v = vtMa(ma, c).split(',').filter(Boolean); return v.length ? v.map(tenVT).join(', ') : ''; }
  G.vtCua = vtCua;
  function khuNguoi(ma, xong) {
    const goc = S.dm.khuGoc || S.dm.khu || [];
    const cums = [...new Set(Object.keys(G.DINH_BIEN_KHU).concat((S.dm.vitri || []).map((v) => v.cum)).filter(Boolean))];
    const chon = {}; goc.filter((r) => r['Mã CN'] === ma && r['Cụm']).forEach((r) => { chon[r['Cụm']] = new Set(String(r['Vị trí'] || '').split(',').filter(Boolean)); });
    const cu = JSON.stringify(Object.keys(chon).sort().map((k) => [k, [...chon[k]].sort()]));
    const mo = new Set(Object.keys(chon).filter((k) => chon[k].size));
    const vtCum = (c) => (S.dm.vitri || []).filter((v) => v.cum === c);
    G.hop('Khu phụ trách · ' + tenCN(ma), '<p class="mo" style="margin-top:0">Tick cụm để giao cả cụm. Bấm "Chọn vị trí" nếu người này chỉ lo vài chỗ trong cụm (vd Đường N4, STP trong Public).</p><div class="ds" id="dsCum"></div><button class="nut chinh rong" id="luuNg" style="margin-top:10px">Lưu</button>', (o, dong) => {
      const ve = () => { o.querySelector('#dsCum').innerHTML = cums.map((c) => { const co = !!chon[c]; const n = co ? chon[c].size : 0; const khac = goc.filter((r) => r['Cụm'] === c && r['Mã CN'] !== ma).map((r) => tenCN(r['Mã CN']).split(' ').pop());
        return `<div class="muc" style="display:block"><label class="hang" style="cursor:pointer"><input type="checkbox" data-cum="${esc(c)}" ${co ? 'checked' : ''}><span class="gian"><b>${esc(c)}</b> <span class="mo">${co ? (n ? n + ' vị trí' : 'cả cụm') : ''}${khac.length ? ' · cùng: ' + esc(khac.join(', ')) : ''}</span></span>${co ? `<button type="button" class="nut nho" data-mo="${esc(c)}">${mo.has(c) ? 'Thu gọn' : 'Chọn vị trí'}</button>` : ''}</label>
          ${co && mo.has(c) ? `<div style="padding:4px 0 6px 28px">${vtCum(c).map((v) => `<label class="hang" style="cursor:pointer;padding:2px 0"><input type="checkbox" data-vt="${esc(v.ma)}" data-c="${esc(c)}" ${chon[c].has(v.ma) ? 'checked' : ''}><span class="gian">${esc(v.ten)}</span></label>`).join('')}<div class="mo">Không tick vị trí nào = cả cụm</div></div>` : ''}</div>`; }).join('');
        o.querySelectorAll('[data-cum]').forEach((i) => { i.onchange = () => { const c = i.dataset.cum; if (i.checked) chon[c] = chon[c] || new Set(); else { delete chon[c]; mo.delete(c); } ve(); }; });
        o.querySelectorAll('[data-mo]').forEach((b) => { b.onclick = (e) => { e.preventDefault(); const c = b.dataset.mo; if (mo.has(c)) mo.delete(c); else mo.add(c); ve(); }; });
        o.querySelectorAll('[data-vt]').forEach((i) => { i.onchange = () => { const s2 = chon[i.dataset.c]; if (i.checked) s2.add(i.dataset.vt); else s2.delete(i.dataset.vt); ve(); }; }); };
      ve();
      o.querySelector('#luuNg').onclick = (e) => chay(async () => {
        const moi = JSON.stringify(Object.keys(chon).sort().map((k) => [k, [...chon[k]].sort()])); if (moi === cu) { dong(); return; }
        const dong2 = Object.keys(chon).map((c) => ({ 'Cụm': c, 'Mã CN': ma, 'Vị trí': [...chon[c]].join(','), 'Người ghi': '' }));
        const cumDoi = [...new Set(goc.filter((r) => r['Mã CN'] === ma).map((r) => r['Cụm']).concat(Object.keys(chon)))].filter(Boolean);
        const ls = await G.doc('LichSuKhu').catch(() => []); const anh = [];
        cumDoi.forEach((k) => { const ds = goc.filter((r) => r['Cụm'] === k && r['Mã CN'] !== ma).map((r) => r['Mã CN']).concat(chon[k] ? [ma] : []);
          if (!ls.some((r) => r['Cụm'] === k)) anh.push({ 'Ngày': '2000-01-01', 'Cụm': k, 'Mã CN': goc.filter((r) => r['Cụm'] === k).map((r) => r['Mã CN']).join(','), 'Người ghi': '' });
          anh.push({ 'Ngày': hn(), 'Cụm': k, 'Mã CN': ds.join(','), 'Người ghi': '' }); });
        await API.goi('thayNhom', { bang: 'KhuPhuTrach', khoa: { 'Mã CN': ma }, dong: dong2 });
        if (anh.length) await API.goi('ghiNhieu', { bang: 'LichSuKhu', dong: anh });
        S.dm.khu = await G.doc('KhuPhuTrach'); await G.boSungDM().catch(() => {});
        dong(); bao('Đã lưu khu phụ trách của ' + tenCN(ma)); if (xong) xong(); else G.taiLai();
      }, e.target);
    });
  }
  G.khuNguoi = khuNguoi;
  const hn0 = G.man.homnay && G.man.homnay.fn;
  if (hn0) G.man.homnay.fn = async (arg) => {
    const ngay = /^\d{4}-\d{2}-\d{2}$/.test(arg || '') && arg < hn() ? arg : '';
    const giu = S.dm.khu;
    if (ngay) { try { S.dm.khu = await G.khuNgay(ngay); } catch (e) { /* bỏ qua */ } }
    try { await hn0(arg); } finally { if (ngay) S.dm.khu = giu; }
    try {
      const m = document.getElementById('noiDung'); const the = m && [...m.querySelectorAll('.the')].find((x) => /^Sơ đồ cụm/.test((x.querySelector('b') || {}).textContent || ''));
      if (!the) return; const o = [...the.querySelectorAll('div > div')].filter((x) => x.parentElement && x.parentElement.style.display === 'grid'); const cums = Object.keys(G.DINH_BIEN_KHU);
      const tong = cums.reduce((t, c) => t + (G.DINH_BIEN_KHU[c] || 0), 0); const n = nvKhu();
      if (!the.querySelector('.dbk')) the.querySelector('b').insertAdjacentHTML('afterend', ` <span class="mo dbk">· định biên khu ${tong}/${n} người${tong !== n ? ' ⚠' : ''}</span>`);
      if (ngay || arg === 'mai' || q('congnhan') < 3) return;
      o.forEach((el, i) => { const c = cums[i]; if (!c) return; el.style.cursor = 'pointer'; el.title = 'Chạm để đổi định biên, người phụ trách'; el.onclick = () => suaCum(c, hn(), () => G.taiLai()); });
      the.insertAdjacentHTML('beforeend', '<div class="mo" style="margin-top:6px">Chạm vào một cụm để đổi định biên và người phụ trách.</div>');
    } catch (e) { console.warn(e); }
  };
})();

/* ============ 190 · Tăng ca: nút ngay cạnh Sáng / Chiều trong Điểm danh ============ */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, q, chay } = G;
  const hn = () => API.ngay(); const bao = (t, l) => G.bao(t, l);
  Object.assign(API.BANG, { TangCa: ['diemdanh', 2] });
  const LY = ['Sự kiện', 'Mưa bão', 'Việc gấp', 'Khác'];
  const tenCN = (ma) => ((S.dm.congnhan || []).find((x) => x.ma === ma) || {}).ten || ma;
  async function moTangCa() {
    const laTBP = G.laAnhVu(); let doi = laTBP ? 'Đội cơ động' : S.u.doi; let gio = 2; let ly = ''; const rieng = {}; const chon = new Set();
    let buoi = API.bayGio().slice(11, 16) < '12:00' ? 'Sáng' : 'Chiều'; // 03/12: mỗi buổi tăng ca là một phiên riêng
    const ddAll = await G.doc('DiemDanh', { 'Ngày': hn() }).catch(() => []);
    const dsNg = () => { const dd = ddAll.filter((r) => r['Buổi'] === buoi); const cm = dd.filter((r) => r['Đội'] === doi && /Có mặt/.test(r['Trạng thái (Có mặt/Vắng/Về sớm)'] || r['Trạng thái'] || '')).map((r) => r['Mã CN']);
      const cn = (S.dm.congnhan || []).filter((x) => x.tt !== 'Đã nghỉ' && x.doi === doi);
      return cm.length ? cn.filter((x) => cm.includes(x.ma)) : cn; };
    G.hop('⏰ Tăng ca hôm nay', `<div style="margin:0 0 4px"><b>Tăng ca buổi</b> <span class="mo">(mỗi buổi gửi riêng, không gộp)</span></div><div class="chon" id="buoiTC">${['Sáng', 'Chiều'].map((b) => `<button type="button" data-bu="${b}" class="${b === buoi ? 'dang' : ''}">${b}</button>`).join('')}</div>${laTBP ? '<div class="chon" id="doi">' + ['Đội cơ động', 'Đội khu vực'].map((d) => `<button type="button" data-d="${d}" class="${d === doi ? 'dang' : ''}">${d}</button>`).join('') + '</div>' : ''}
      <div style="margin:8px 0 4px"><b>Số tiếng</b></div><div class="hang" style="gap:6px;flex-wrap:wrap"><div class="chon" id="gio" style="margin:0">${[1, 2, 3, 4].map((g) => `<button type="button" data-g="${g}" class="${g === gio ? 'dang' : ''}">${g} tiếng</button>`).join('')}</div><input type="number" id="gioKhac" min="0.5" step="0.5" placeholder="khác" style="max-width:80px"></div>
      <div style="margin:10px 0 4px"><b>Lý do</b> <span class="mo">(không bắt buộc)</span></div><div class="chon" id="ly">${LY.map((l) => `<button type="button" data-l="${l}">${l}</button>`).join('')}</div>
      <div class="hang" style="margin:10px 0 4px"><b class="gian">Người tăng ca</b><button type="button" class="nut nho" id="tatCa">Chọn tất cả</button></div>
      <p class="mo" style="margin:0 0 4px">Danh sách người có mặt buổi đã chọn. Ai làm khác số tiếng chung thì sửa ô giờ bên cạnh.</p><div class="ds" id="ng"></div>
      <div class="o" style="margin:10px 0"><span class="nhan-o">Ảnh tập thể lúc xong (không bắt buộc)</span><div id="anh"></div></div>
      <button class="nut chinh rong" id="luu">Gửi Trưởng bộ phận duyệt</button>`, (o, dong) => {
      const anh = G.oAnh(o.querySelector('#anh'), { tuyChon: true, batBuoc: false, toiDa: 2 });
      o.querySelectorAll('[data-bu]').forEach((b) => { b.onclick = () => { buoi = b.dataset.bu; o.querySelectorAll('[data-bu]').forEach((x) => x.classList.toggle('dang', x === b)); if (typeof ve === 'function') ve(); }; });
      const ve = () => { o.querySelector('#ng').innerHTML = dsNg().map((x) => `<label class="muc"><input type="checkbox" data-cn="${x.ma}" ${chon.has(x.ma) ? 'checked' : ''}><div class="gian">${esc(x.ten)}<div class="mo">${esc(x.cd || '')}</div></div><input type="number" data-rg="${x.ma}" value="${rieng[x.ma] || ''}" placeholder="${gio}" min="0.5" step="0.5" style="max-width:64px"></label>`).join('') || '<p class="mo">Chưa có người</p>';
        o.querySelectorAll('[data-cn]').forEach((i) => { i.onchange = () => { if (i.checked) chon.add(i.dataset.cn); else chon.delete(i.dataset.cn); }; });
        o.querySelectorAll('[data-rg]').forEach((i) => { i.oninput = () => { rieng[i.dataset.rg] = i.value; if (i.value) { chon.add(i.dataset.rg); const c = o.querySelector(`[data-cn="${i.dataset.rg}"]`); if (c) c.checked = true; } }; }); };
      ve();
      o.querySelectorAll('[data-d]').forEach((b) => { b.onclick = () => { doi = b.dataset.d; chon.clear(); o.querySelectorAll('[data-d]').forEach((x) => x.classList.toggle('dang', x === b)); ve(); }; });
      o.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => { gio = +b.dataset.g; o.querySelector('#gioKhac').value = ''; o.querySelectorAll('[data-g]').forEach((x) => x.classList.toggle('dang', x === b)); ve(); }; });
      o.querySelector('#gioKhac').oninput = (e) => { if (+e.target.value > 0) { gio = +e.target.value; o.querySelectorAll('[data-g]').forEach((x) => x.classList.remove('dang')); } };
      o.querySelectorAll('[data-l]').forEach((b) => { b.onclick = () => { ly = ly === b.dataset.l ? '' : b.dataset.l; o.querySelectorAll('[data-l]').forEach((x) => x.classList.toggle('dang', x.dataset.l === ly)); }; });
      o.querySelector('#tatCa').onclick = () => { dsNg().forEach((x) => chon.add(x.ma)); ve(); };
      o.querySelector('#luu').onclick = (e) => chay(async () => {
        if (!chon.size) throw new Error('Chọn người tăng ca');
        const a = anh.ds ? anh.ds() : [];
        await API.goi('ghiNhieu', { bang: 'TangCa', thay: ['Ngày', 'Mã CN', 'Đội', 'Buổi'], dong: [...chon].map((ma) => ({ 'Ngày': hn(), 'Buổi': buoi, 'Mã CN': ma, 'Đội': doi, 'Số giờ': String(+rieng[ma] || gio), 'Lý do': ly, 'Ảnh': a, 'Người ghi': '', 'Trạng thái duyệt': 'Chờ duyệt' })) });
        dong(); bao(`Đã gửi tăng ca ${chon.size} người`); G.taiLai(); }, e.target);
    });
  }
  G.moTangCa = moTangCa; G.suaTangCa = (d, rs) => suaTangCa(d, rs);
  async function theTangCa(m) {
    const ngay = (m.querySelector('#ngay') || {}).value || hn();
    const ds = await G.doc('TangCa', { 'Ngày': ngay }).catch(() => []); m.querySelectorAll('.the-tc').forEach((x) => x.remove());
    if (!ds.length) return;
    const nhom = {}; ds.forEach((r) => { const k = r['Đội'] + '|' + (r['Buổi'] || ''); (nhom[k] = nhom[k] || []).push(r); });
    const html = Object.keys(nhom).sort((a, b) => (a.split('|')[1] === 'Sáng' ? 0 : 1) - (b.split('|')[1] === 'Sáng' ? 0 : 1)).map((d) => { const rs = nhom[d]; const tenNhom = d.split('|')[0] + (d.split('|')[1] ? ' · ' + d.split('|')[1] : ''); const tong = rs.reduce((t, r) => t + (+r['Số giờ'] || 0), 0); const cho = rs.filter((r) => r['Trạng thái duyệt'] !== 'Đã duyệt');
      return `<div class="the the-tc"><div class="hang"><b class="gian">⏰ Tăng ca · ${esc(tenNhom)}</b>${cho.length ? '<span class="chip cam">Chờ duyệt</span>' : '<span class="chip xanh">Đã duyệt</span>'}</div>
        <div class="mo">${rs.length} người · ${G.so(tong)} giờ${rs[0]['Lý do'] ? ' · ' + esc(rs[0]['Lý do']) : ''}</div><div class="mo">${rs.map((r) => esc(tenCN(r['Mã CN'])) + ' ' + G.so(r['Số giờ']) + 'h').join(' · ')}</div>
        ${G.laAnhVu() ? `<div class="hang" style="gap:6px;margin-top:8px">${cho.length ? `<button class="nut chinh nho" data-duyettc="${esc(d)}">Duyệt tăng ca</button>` : ''}<button class="nut nho" data-suatc="${esc(d)}">✏️ Sửa</button></div>` : ''}</div>`; }).join('');
    const c = m.querySelector('[data-b="Chiều"]'); const hang = c && c.closest('.hang'); if (hang) hang.insertAdjacentHTML('afterend', html); else m.insertAdjacentHTML('afterbegin', html);
    m.querySelectorAll('[data-duyettc]').forEach((b) => { b.onclick = () => chay(async () => { for (const r of nhom[b.dataset.duyettc].filter((x) => x['Trạng thái duyệt'] !== 'Đã duyệt'))
      await API.goi('sua', { bang: 'TangCa', khoa: Object.assign({ 'Ngày': r['Ngày'], 'Mã CN': r['Mã CN'], 'Đội': r['Đội'] }, r['Buổi'] ? { 'Buổi': r['Buổi'] } : {}), doi: { 'Trạng thái duyệt': 'Đã duyệt', 'Khóa': 'Có', 'Người duyệt': S.u.ten, 'Giờ duyệt': API.bayGio() } });
      bao('Đã duyệt tăng ca'); G.taiLai(); }, b); });
    m.querySelectorAll('[data-suatc]').forEach((b) => { b.onclick = () => suaTangCa(b.dataset.suatc.split('|')[0], nhom[b.dataset.suatc]); });
  }
  /* TBP sửa tăng ca: gộp dòng trùng, đổi số giờ, bỏ người ghi nhầm */
  function suaTangCa(doi, rs) {
    const buoi = rs[0]['Buổi'] || ''; const kb = buoi ? { 'Buổi': buoi } : {};
    const theo = {}; rs.forEach((r) => { (theo[r['Mã CN']] = theo[r['Mã CN']] || []).push(r); });
    const ma = Object.keys(theo); const trung = rs.length - ma.length;
    const gioCua = (k) => { const ds = theo[k]; return +ds[ds.length - 1]['Số giờ'] || 0; };
    G.hop('✏️ Sửa tăng ca · ' + doi + (buoi ? ' · ' + buoi : ''), `<p class="mo" style="margin:0 0 6px">Ngày ${esc(rs[0]['Ngày'])}.${trung ? ` <b>Có ${trung} dòng bị ghi trùng</b> — khi lưu mỗi người chỉ còn 1 dòng.` : ''} Bỏ dấu ✓ để xóa người ghi nhầm, sửa số giờ ở ô bên phải.</p>
      <div class="ds">${ma.map((k) => `<label class="muc"><input type="checkbox" data-giu="${esc(k)}" checked><div class="gian">${esc(tenCN(k))}${theo[k].length > 1 ? ` <span class="chip cam">trùng ×${theo[k].length}</span>` : ''}</div><input type="number" data-gio="${esc(k)}" value="${gioCua(k)}" min="0.5" step="0.5" style="max-width:64px"></label>`).join('')}</div>
      <button class="nut chinh rong" id="luuSua" style="margin-top:10px">Lưu</button>`, (o, dong) => {
      o.querySelector('#luuSua').onclick = (e) => chay(async () => {
        const giu = []; const bo = [];
        ma.forEach((k) => { const c = o.querySelector(`[data-giu="${k}"]`); (c && c.checked ? giu : bo).push(k); });
        const dong1 = giu.map((k) => { const ds = theo[k]; const duyet = ds.every((r) => r['Trạng thái duyệt'] === 'Đã duyệt'); const goc = ds.find((r) => r['Ảnh']) || ds[ds.length - 1];
          const g = +o.querySelector(`[data-gio="${k}"]`).value; if (!(g > 0)) throw new Error('Số giờ của ' + tenCN(k) + ' chưa đúng');
          const doiGio = g !== gioCua(k);
          return { 'Ngày': goc['Ngày'], 'Mã CN': k, 'Đội': doi, 'Số giờ': String(g), 'Lý do': goc['Lý do'] || '', 'Ảnh': goc['Ảnh'] || '', 'Người ghi': goc['Người ghi'] || '',
            'Trạng thái duyệt': duyet && !doiGio ? 'Đã duyệt' : 'Chờ duyệt', 'Người duyệt': duyet && !doiGio ? (goc['Người duyệt'] || '') : '', 'Giờ duyệt': duyet && !doiGio ? (goc['Giờ duyệt'] || '') : '', 'Khóa': duyet && !doiGio ? (goc['Khóa'] || '') : '' }; });
        const canGhi = dong1.filter((d) => theo[d['Mã CN']].length > 1 || d['Số giờ'] !== String(gioCua(d['Mã CN'])));
        if (!canGhi.length && !bo.length) { dong(); return; }
        if (bo.length && !(await G.xacNhan(`Xóa tăng ca của ${bo.length} người: ${bo.map(tenCN).join(', ')}?`, 'Xóa'))) return;
        if (canGhi.length) await API.goi('ghiNhieu', { bang: 'TangCa', thay: buoi ? ['Ngày', 'Mã CN', 'Đội', 'Buổi'] : ['Ngày', 'Mã CN', 'Đội'], dong: canGhi.map((d) => Object.assign(d, kb)) });
        for (const k of bo) await API.goi('xoa', { bang: 'TangCa', khoa: Object.assign({ 'Ngày': rs[0]['Ngày'], 'Mã CN': k, 'Đội': doi }, kb) });
        dong(); bao('Đã sửa tăng ca'); G.taiLai(); }, e.target);
    });
  }
  let cho = 0;
  new MutationObserver(() => { clearTimeout(cho); cho = setTimeout(() => {
    if (!/^#\/diemdanh/.test(location.hash) || !S.u || S.u.nhom === 'Quản lý nhà thầu') return;
    const m = document.getElementById('noiDung'); const c = m && m.querySelector('[data-b="Chiều"]'); if (!c || c.parentElement.querySelector('[data-tc]')) return;
    if (q('diemdanh') >= 2) { const b = G.h('<button type="button" data-tc="1">⏰ Tăng ca</button>'); b.onclick = moTangCa; c.insertAdjacentElement('afterend', b); }
    theTangCa(m).catch(() => {});
  }, 120); }).observe(document.body, { childList: true, subtree: true });
  /* bảng công kỳ: thêm bảng Tăng ca (giờ), không trộn vào công thường */
  let tcAll = [];
  const nap = () => G.doc('TangCa', { 'Trạng thái duyệt': 'Đã duyệt' }).then((d) => { tcAll = d; }).catch(() => {});
  setTimeout(() => { if (S.u) nap(); }, 3000);
  const ho = G.hoSoHTML;
  if (ho && ho.bangCong) { const bc0 = ho.bangCong; ho.bangCong = (k, c) => { let h = bc0(k, c); nap();
    const ds = tcAll.filter((r) => r['Ngày'] >= k.tu && r['Ngày'] <= k.den); const tong = {}; ds.forEach((r) => { tong[r['Mã CN']] = (tong[r['Mã CN']] || 0) + (+r['Số giờ'] || 0); });
    const ks = Object.keys(tong); if (!ks.length) return h;
    const bang = `<table style="font-size:8px;margin-top:6px;max-width:60%"><tr><th colspan="3">Tăng ca trong kỳ (giờ, đã duyệt) · đã cộng vào công: 8 giờ = 1 công</th></tr>${ks.map((ma, i) => `<tr><td class="c">${i + 1}</td><td>${esc(tenCN(ma))}</td><td class="r b">${G.so(tong[ma])} giờ</td></tr>`).join('')}<tr><td></td><td class="b">Tổng</td><td class="r b">${G.so(ks.reduce((t, x) => t + tong[x], 0))} giờ</td></tr></table>`;
    const i = h.indexOf('<div class="grid"'); return i > 0 ? h.slice(0, i) + bang + h.slice(i) : h; }; }
})();

/* ============ 203 · ghi đổ nhiên liệu: Sand Man (xăng), Kubota (dầu); lít/giờ, trừ kho nếu lấy từ kho ============ */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay } = G;
  const hn = () => API.ngay(); const bao = (t, l) => G.bao(t, l);
  const MAY = { 'Sand Man': 'Xăng', 'Kubota': 'Dầu (diesel)' };
  const gioMay = async (may) => {
    if (may === 'Kubota') { const k = await G.kubota().catch(() => ({ dongHo: 0 })); return Math.round((k.dongHo || 0) * 10) / 10; } // nâng cấp 11: giờ chuẩn hóa
    const sc = await G.doc('MaySangCat', { 'Máy': may }).catch(() => []); return Math.round(sc.filter((x) => x['Bảo trì'] === 'Vận hành').reduce((a, x) => a + (+x['Số giờ'] || 0), 0) * 10) / 10;
  };
  const lanDo = async (may) => (await G.doc('MaySangCat', { 'Máy': may }).catch(() => [])).filter((x) => /^Đổ (xăng|dầu)/.test(x['Bảo trì'] || '') && +x['Nhiên liệu (lít)'] > 0);
  /* lít/giờ = số lít lần đổ sau chia số giờ chạy giữa hai lần đổ */
  G.tieuHao = async (may) => { const ds = (await lanDo(may)).filter((x) => x['Giờ máy'] !== '' && x['Giờ máy'] != null).sort((a, b) => (+a['Giờ máy'] || 0) - (+b['Giờ máy'] || 0));
    const muc = []; for (let i = 1; i < ds.length; i++) { const h = (+ds[i]['Giờ máy']) - (+ds[i - 1]['Giờ máy']); if (h > 0) muc.push((+ds[i]['Nhiên liệu (lít)']) / h); }
    if (!muc.length) return null; const cuoi = muc[muc.length - 1]; const tb = muc.slice(0, -1).reduce((a, b) => a + b, 0) / Math.max(1, muc.length - 1);
    return { cuoi, tb: muc.length > 1 ? tb : cuoi, bat: muc.length > 2 && cuoi > tb * 1.5 }; };
  function moDo(mayChon, xong) {
    G.hop('⛽ Ghi đổ nhiên liệu', '<div id="f"></div><p class="mo" id="gm"></p><button class="nut chinh rong" id="l">Lưu</button>', async (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'may', nhan: 'Máy', loai: 'chips', ds: Object.keys(MAY).map((m) => m + ' · ' + MAY[m]), bb: true, gt: mayChon + ' · ' + MAY[mayChon] },
        { k: 'l', nhan: 'Số lít', loai: 'so', bb: true }, { k: 'ng', nhan: 'Lấy từ', loai: 'chips', ds: ['Kho', 'Cây xăng'], gt: 'Kho' },
        { k: 'anh', nhan: 'Ảnh đồng hồ bơm / hóa đơn (không bắt buộc)', loai: 'anh', tuyChon: true, toiDa: 2 }]);
      const gm = await gioMay(mayChon); o.querySelector('#gm').textContent = `Giờ máy lúc đổ: ${gm} giờ (app tự lấy)`;
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); const may = String(v.may).split(' · ')[0]; const g = may === mayChon ? gm : await gioMay(may);
        await API.goi('ghi', { bang: 'MaySangCat', dong: { 'Ngày': '', 'Máy': may, 'Bảo trì': may === 'Kubota' ? 'Đổ dầu' : 'Đổ xăng', 'Nhiên liệu (lít)': v.l, 'Giờ máy': String(may === 'Kubota' && G.soGioGhi ? G.soGioGhi('KB', g) : g), 'Nguồn nhiên liệu': v.ng || '', 'Ảnh': (v.anh || []).join(' | '), 'Người ghi': '' } });
        if (v.ng === 'Kho') { try { const kho = await G.doc('KhoVatTu'); const vt = kho.find((x) => (may === 'Kubota' ? /dầu\s*(diesel|do)|diesel/i : /xăng/i).test(x['Tên'] || ''));
          if (vt) await API.goi('ghi', { bang: 'KhoGiaoDich', dong: { 'Mã GD': G.ma('GD'), 'Ngày': '', 'Giờ': API.bayGio(), 'Mã VT': vt['Mã VT'], 'Tên VT': vt['Tên'], 'Loại': 'Xuất', 'Số lượng': v.l, 'Việc': 'Đổ nhiên liệu ' + may, 'Mã ghi gốc': '', 'Người': '', 'Ảnh': '', 'Ghi chú': '' } }); } catch (er) { /* bỏ qua */ } }
        const th = await G.tieuHao(may); dong();
        bao(`Đã ghi ${v.l} lít · ${may}${th ? ` · ~${G.so(th.cuoi, 1)} lít/giờ` : ''}${th && th.bat ? ' · ⚠ cao bất thường' : ''}`, th && th.bat); if (xong) xong(); }, e.target);
    });
  }
  G.moDoNhienLieu = moDo;
  const nb0 = G.man.nb && G.man.nb.fn;
  if (nb0) G.man.nb.fn = async (loai, ...r) => {
    const out = await nb0(loai, ...r);
    if (loai !== 'may') return out;
    try {
      const m = document.getElementById('noiDung'); const x = m.querySelector('#xangS');
      if (x) { x.textContent = '⛽ Ghi đổ nhiên liệu'; x.onclick = () => moDo('Sand Man', () => G.taiLai()); }
      const kb = m.querySelector('#theKubota'); const dung = !!x;
      if (kb && dung && !kb.querySelector('.do-dau')) { const b = G.h('<button class="nut nho do-dau" style="margin-top:8px">⛽ Ghi đổ nhiên liệu</button>'); b.onclick = () => moDo('Kubota', () => G.taiLai()); kb.appendChild(b); }
      for (const [may, el] of [['Sand Man', x && x.parentElement], ['Kubota', kb]]) { if (!el) continue; const th = await G.tieuHao(may); const ds = await lanDo(may); const cuoi = ds[ds.length - 1];
        if (cuoi || th) el.insertAdjacentHTML('beforeend', `<div class="mo" style="margin-top:6px">${MAY[may]}: ${cuoi ? `lần cuối ${esc(cuoi['Nhiên liệu (lít)'])} lít ${G.ngayVN(cuoi['Ngày']).slice(0, 5)}` : 'chưa ghi'}${th ? ` · ~${G.so(th.cuoi, 1)} lít/giờ${th.bat ? ' · <b style="color:var(--do)">⚠ cao bất thường so với trung bình ' + G.so(th.tb, 1) + '</b>' : ''}` : ''}</div>`); }
    } catch (e) { console.warn(e); }
    return out;
  };
})();

/* ============ 202 · checklist bảo trì 3 máy theo tài liệu hãng (chỉ theo giờ chạy) ============ */
(function () {
  const G = window.GL; const M = G.MAY_MOC; if (!M) return;
  const may = (ma) => M.find((x) => x.ma === ma) || {};
  Object.assign(may('SM'), { cach: 'Cộng giờ từ lúc Bắt đầu đến Kết thúc sàng · động cơ Honda 5,5 HP · bãi biển nóng, nhiều cát nên lịch dày hơn mức chuẩn', moc: [
    { k: 'SM20', h: 20, dau: true, ten: '20 giờ đầu', ds: ['Thay nhớt lần đầu'] },
    { k: 'SM25', h: 25, ten: 'Mỗi 25 giờ', ds: ['Vệ sinh lọc gió (bãi cát nhiều bụi)', 'Kiểm tra lưới sàng, rách thì thay', 'Kiểm tra dây curoa: mòn, nứt, độ căng', 'Kiểm tra mức dầu hộp số', 'Kiểm tra lốp, tay phanh và cần ly hợp hai bánh'] },
    { k: 'SM50', h: 50, ten: 'Mỗi 50 giờ', ds: ['Thay nhớt động cơ'] },
    { k: 'SM100', h: 100, ten: 'Mỗi 100 giờ', ds: ['Kiểm tra, chỉnh bugi', 'Vệ sinh cốc lắng xăng'] },
    { k: 'SM300', h: 300, ten: 'Mỗi 300 giờ', ds: ['Thay lọc gió', 'Thay bugi', 'Vệ sinh bình xăng và lọc xăng, kiểm tra ống xăng', 'Thay dầu hộp số (hãng không ghi chu kỳ, chờ ENG hoặc đại lý xác nhận)', 'Báo ENG chỉnh xupap, cầm chừng'] }] });
  Object.assign(may('HB'), { ten: 'H.Barber', cach: 'Barber Surf Rake 400 · cộng giờ từ lúc Bắt đầu đến Kết thúc sàng · rửa sạch máy sau mỗi lần chạy · bảo dưỡng: tắt hẳn bơm thủy lực, xả áp, kéo phanh tay Kubota', moc: [
    { k: 'HB40', h: 40, ten: 'Mỗi 40 giờ', ds: ['Bơm mỡ (NLGI số 2): con lăn 8", ổ bi trục chính, ổ bi trục trên, ổ bi bánh xe, chốt xi lanh', 'Thay răng cào gãy, gỡ vật vướng; không chạy khi gãy quá 50 răng', 'Kiểm tra độ căng băng tải hai bên: rơ quá 4 cm thì siết', 'Kiểm tra áp suất lốp 18 PSI (≈ 1,24 bar), hai lốp như nhau'] },
    { k: 'HB100', h: 100, ten: 'Mỗi 100 giờ', ds: ['Tra dầu xích con lăn trong hộp xích', 'Lau sạch, tra dầu đầu xi lanh'] },
    { k: 'HB200', h: 200, ten: 'Mỗi 200 giờ', ds: ['Thay lọc dầu thủy lực', 'Vệ sinh nắp thông hơi bình dầu thủy lực', 'Kiểm tra mức dầu thủy lực', 'Kiểm tra, chỉnh xích truyền động trục chính · chỉ dùng chất bôi trơn khô, KHÔNG bơm mỡ (mỡ bám cát)', 'Tra dầu chốt tăng đơ tấm gạt'] },
    { k: 'HB500', h: 500, ten: 'Mỗi 500 giờ', ds: ['Siết lại bu lông đầu băng tải', 'Chỉnh, thay mỡ hoặc thay bạc đạn bánh xe', 'Vệ sinh lưới lọc bình dầu thủy lực', 'Vệ sinh, bơm mỡ cụm tăng đơ tấm gạt'] },
    { k: 'HB1000', h: 1000, ten: 'Mỗi 1.000 giờ', ds: ['Thay dầu thủy lực ISO 32, khoảng 38 lít'] }] });
  /* 30/11: anh xác nhận máy là Kubota L5018VN (động cơ V2403-M-DI 4 xi lanh, 50 HP, số cơ, bình dầu 48 lít), dùng làm đầu kéo H.Barber.
     Khung bảo dưỡng chuẩn dòng L của Kubota, rút ngắn vì chạy cát, muối, kéo máy sàng liên tục (điều kiện khắc nghiệt) */
  Object.assign(may('KB'), { cach: 'Kubota L5018VN · động cơ V2403-M-DI 50 HP · theo đồng hồ giờ máy lúc Nhận, Trả máy · lịch chuẩn dòng L, rút ngắn cho bãi biển (cát, muối) · đối chiếu sổ tay đi kèm máy · MỖI NGÀY trước khi chạy: xem nhớt, nước làm mát, dầu truyền động, lốp, rò rỉ; vệ sinh lưới két nước; chạy bãi biển xong xịt rửa nước ngọt gầm, càng nâng, trục PTO (chống muối)', moc: [
    { k: 'KB50D', h: 50, dau: true, ten: '50 giờ đầu (máy mới)', ds: ['Thay nhớt máy và lọc nhớt', 'Thay lọc dầu thủy lực (lọc dầu truyền động)', 'Siết lại bulong bánh xe'] },
    { k: 'KB50', h: 50, ten: 'Mỗi 50 giờ', ds: ['Bơm mỡ các vú mỡ: trục trước, khớp lái, càng nâng 3 điểm, trục PTO và trục các đăng nối H.Barber', 'Vệ sinh lọc gió thô (bụi cát nhiều)', 'Kiểm tra ắc quy, cọc bình, dây điện', 'Kiểm tra công tắc an toàn khởi động', 'Siết bulong bánh xe'] },
    { k: 'KB100', h: 100, ten: 'Mỗi 100 giờ', ds: ['Thay nhớt máy và lọc nhớt (chuẩn 200 giờ, rút còn 100 giờ vì kéo nặng trên cát)', 'Kiểm tra dây curoa quạt, độ căng', 'Kiểm tra, chỉnh hành trình tự do bàn đạp ly hợp và phanh'] },
    { k: 'KB200', h: 200, ten: 'Mỗi 200 giờ', ds: ['Thay lọc dầu thủy lực (lọc dầu truyền động)', 'Xả nước, cặn ở cốc lọc nhiên liệu', 'Kiểm tra ống két nước, ống nhiên liệu, kẹp ống', 'Kiểm tra độ chụm bánh trước'] },
    { k: 'KB400', h: 400, ten: 'Mỗi 400 giờ', ds: ['Thay dầu truyền động, thủy lực (dầu Kubota UDT hoặc tương đương)', 'Thay dầu cầu trước (4WD)', 'Thay lọc nhiên liệu'] },
    { k: 'KB800', h: 800, ten: 'Mỗi 800 giờ', ds: ['Báo ENG hoặc đại lý chỉnh khe hở xupap', 'Kiểm tra kim phun'] },
    { k: 'KB1000', h: 1000, ten: 'Mỗi 1.000 giờ hoặc mỗi năm', ds: ['Thay lọc gió thô và lọc gió tinh', 'Thay nước làm mát (2 năm một lần nếu chưa tới 1.000 giờ)'] }] });
})();

/* ============ 195 · kiểm tra dụng cụ: 4 lần/tháng, mỗi lần một phần, hết tháng đủ tất cả dụng cụ đang giữ ============
   - danh sách mỗi lần do app bốc ngẫu nhiên (cố định theo người + tháng), chỉ biết vào đúng ngày được giao
   - lần bị lỡ thì phần còn lại dồn sang lần sau; lần 4 kiểm hết phần còn lại */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay } = G;
  const bao = (t, l) => G.bao(t, l);
  const bam = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const tron = (ds, hat) => ds.map((x) => [bam(hat + x['Mã DC']), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  G.phanKiemDC = async (r, giu) => {
    const thang = r['Tháng'] || String(r['Ngày giao'] || '').slice(0, 7);
    const rows = (await G.doc('KiemTraDC', { 'Tháng': thang }).catch(() => [])).filter((x) => x['Người'] === r['Người'] && x['Mã KT'] !== r['Mã KT'] && x['Trạng thái'] === 'Đã nộp');
    const da = new Set(rows.flatMap((x) => String(x['Danh sách DC'] || '').split(',').filter(Boolean)));
    const con = tron(giu.filter((x) => !da.has(x['Mã DC'])), r['Người'] + thang);
    const lan = Math.min(4, +r['Lần'] || 1); const conLan = Math.max(1, 4 - lan + 1);
    const n = lan >= 4 ? con.length : Math.ceil(con.length / conLan);
    /* món vừa cấp phát (kể cả cấp lại sau mất, hỏng) sau lần kiểm gần nhất: luôn kiểm ở lần kế tiếp */
    const moc = rows.map((x) => String(x['Giờ nộp'] || x['Ngày giao'] || '').slice(0, 10)).sort().pop() || '';
    const moi = giu.filter((x) => String(x['Ngày giao'] || '').slice(0, 10) > moc && String(x['Ngày giao'] || '').slice(0, 7) === thang);
    const phan = con.slice(0, n); moi.forEach((x) => { if (!phan.includes(x)) phan.push(x); });
    return { phan, moi: moi.length, da: giu.filter((x) => da.has(x['Mã DC'])).length, tong: giu.length };
  };
  const K = G._kho; if (!K) return;
  K.formKiemTra = (r, giu) => chay(async () => {
    const { phan, da, tong, moi } = await G.phanKiemDC(r, giu);
    if (!phan.length) { bao(`Tháng này đã kiểm đủ ${tong}/${tong} món`); return; }
    G.hop(`Kiểm tra dụng cụ · lần ${r['Lần']}/4`, `<p class="mo" style="margin-top:0">Hôm nay kiểm <b>${phan.length} món</b> dưới đây (tháng này đã kiểm ${da}/${tong}${moi ? `, có ${moi} món mới cấp phát` : ''}). Bày ra, chụp ảnh, bỏ chọn món nào không đủ hoặc bị hỏng.</p><div class="ds">${phan.map((x) => `<label class="muc"><input type="checkbox" data-c="${esc(x['Mã DC'])}" checked> <span class="gian">${esc(x['Mã DC'])} · ${esc(x['Tên'])}</span></label>`).join('')}</div><div id="f"></div><button class="nut chinh rong" id="l">Gửi</button>`, (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [{ k: 'anh', nhan: 'Ảnh các món trên', loai: 'anh', bb: true, toiDa: 3 }, { k: 'gc', nhan: 'Ghi chú (món thiếu, hỏng thế nào)', loai: 'mota' }]);
      o.querySelector('#l').onclick = (e) => chay(async () => { const v = lay(); const thieu = phan.filter((x) => !o.querySelector(`[data-c="${x['Mã DC']}"]`).checked);
        if (thieu.length && !v.gc) throw new Error('Ghi rõ món thiếu, hỏng thế nào');
        await API.goi('sua', { bang: 'KiemTraDC', khoa: { 'Mã KT': r['Mã KT'] }, doi: { 'Trạng thái': 'Đã nộp', 'Kết quả': (thieu.length ? 'Thiếu, hỏng: ' + thieu.map((x) => x['Tên']).join(', ') : 'Đủ') + ` · ${phan.length} món · đã kiểm ${da + phan.length}/${tong}`, 'Danh sách DC': phan.map((x) => x['Mã DC']).join(','), 'Ảnh': (v.anh || []).join(' | '), 'Ghi chú': v.gc || '', 'Giờ nộp': API.bayGio() } });
        for (const x of thieu) await API.goi('sua', { bang: 'DungCu', khoa: { 'Mã DC': x['Mã DC'] }, doi: { 'Trạng thái': 'Báo thiếu, hỏng' } });
        dong(); bao(thieu.length ? 'Đã gửi, Trưởng bộ phận sẽ xem món thiếu' : `Đã gửi · đủ ${phan.length} món · tháng này đã kiểm ${da + phan.length}/${tong}`); G.taiLai(); }, e.target);
    });
  });
  /* đổi lời nhắc trên thẻ "Hôm nay kiểm tra dụng cụ" */
  new MutationObserver(() => { const b = document.getElementById('ktNop'); const p = b && b.previousElementSibling;
    if (p && !p.dataset.d195) { p.dataset.d195 = 1; p.textContent = 'Hôm nay app bốc một phần dụng cụ bạn đang giữ. Bấm để xem món nào, bày ra, chụp ảnh. Hết tháng sẽ kiểm đủ tất cả.'; } })
    .observe(document.body, { childList: true, subtree: true });
})();

/* ============ 181 · một nút ＋ Tạo duy nhất, đủ mọi loại phiếu, chia nhóm (thêm Phiếu trồng dặm, cải tạo · Tăng ca) ============ */
(function () {
  const G = window.GL; const { esc, q } = G;
  G.moTao = () => {
    const anh = G.laAnhVu(); const pb = q('phunbon') >= 2 && G.qv('CN07') >= 2;
    const nhom = [
      ['Giao việc', [
        q('phieu') >= 2 ? ['phieu', '🎫 Phiếu giao việc', () => (G.taoPhieu ? G.taoPhieu() : (location.hash = '#/phieu'))] : null,
        q('phieu') >= 2 && G.taoPhieuTrong ? ['trong_cay', '🌱 Phiếu trồng dặm, cải tạo', () => G.taoPhieuTrong({})] : null,
        G.qv('CN06') >= 2 ? ['phat_sinh', '⚡ Việc phát sinh', () => { location.hash = '#/phatsinh'; }] : null,
        anh ? ['noi_that', '🪴 Phiếu setup cây nội thất', () => G.taoSetupNT()] : null]],
      ['Ghi ngoài hiện trường', [
        pb ? ['phun_bui', '🧪 Phun thuốc', () => { location.hash = '#/phunbon/thuoc'; }] : null,
        pb ? ['phun_bon', '🍃 Phun phân bón lá', () => { location.hash = '#/phunbon/la'; }] : null,
        pb ? ['bon_phan_bui', '🌱 Bón gốc', () => { location.hash = '#/phunbon/goc'; }] : null,
        q('phieu') >= 2 && G.qv('CN08') >= 2 ? ['dich_hai', '🐛 Hồ sơ dịch hại', () => { location.hash = '#/dichhai'; }] : null,
        q('phieu') >= 2 && G.qv('CN09') >= 2 ? ['trong_cay', '🌳 Sổ trồng cây', () => { location.hash = '#/sotrongcay'; }] : null,
        G.moTangCa && q('diemdanh') >= 2 ? ['lich', '⏰ Tăng ca', () => G.moTangCa()] : null,
        ['bao', '⚠ Báo khó khăn', () => G.baoKhoKhan({ nguon: 'Tạo nhanh' })]]],
      ['Họp, ghi chú', [
        anh ? ['nhac_nho', '📣 Nhắc nhở (từ Zalo bộ phận khác)', () => G.moNhacNho()] : null,
        anh ? ['hop', '👥 Họp đột xuất', () => { location.hash = '#/hop/dxmoi'; }] : null,
        anh ? ['lich', '📌 Ghi chú đưa vào họp', () => G.ghimHop({ loai: 'Ghi chú', tieuDe: '' })] : null]],
      ['Khác', [['lich', '📝 Ghi chú', () => G.moGhiChu(false)], ['lich', '☑ Danh sách việc', () => G.moGhiChu(true)], ['dao_tao', '🎓 Đăng ký lớp đào tạo', () => { location.hash = '#/daotao/moi'; }]]],
    ].map(([t, ds]) => [t, ds.filter(Boolean)]).filter((x) => x[1].length);
    const tat = nhom.flatMap((x) => x[1]); let i = 0;
    G.hop('Tạo mới', nhom.map(([t, ds]) => `<h3 class="tieu-nhom" style="margin:10px 0 2px">${esc(t)}</h3><div class="ds">${ds.map((x) => `<button class="muc" data-i="${i++}" style="width:100%;border:0;background:none;text-align:left;font:inherit;cursor:pointer">${G.ic(x[0], 34)}<b class="gian">${esc(x[1])}</b>›</button>`).join('')}</div>`).join(''), (o, dong) => {
      o.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { dong(); setTimeout(() => tat[+b.dataset.i][2](), 50); }; });
    });
  };
})();

/* ============ 172 · Việc phát sinh: ghi như một phiếu giao việc, KHÔNG ô nào bắt buộc ============
   vị trí · công việc (việc định kỳ / việc trong kế hoạch ngày / Khác + mô tả) · ảnh · khối lượng · người làm · giờ từ–đến (bỏ trống = lúc bấm) */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay } = G;
  const hn = () => API.ngay(); const bao = (t, l) => G.bao(t, l);
  const goc = G.man.phatsinh.fn;
  const soGio = (a, b) => { const p = (s) => { const x = String(s || '').match(/(\d{1,2}):(\d{2})/); return x ? +x[1] * 60 + +x[2] : null; }; const x = p(a), y = p(b); return x != null && y != null && y > x ? Math.round((y - x) / 6) / 10 : ''; };
  const moForm = async () => {
    /* 09/12: gọn như phiếu giao việc · tên công việc, vị trí, khối lượng, ảnh · 1 nút Ghi */
    const daGhi = [...new Set(((await G.doc('ViecPhatSinh').catch(() => [])) || []).slice(-80).map((x) => x['Loại việc']).filter((x) => x && x !== 'Khác'))].reverse().slice(0, 8);
    G.hop('Việc phát sinh', '<div id="f"></div><button class="nut chinh rong" id="xg" style="margin-top:10px">✓ Ghi việc phát sinh</button>', (o, dong) => {
      const lay = G.form(o.querySelector('#f'), [
        { k: 'ten', nhan: 'Tên công việc', loai: 'chu', bb: true, goiY: 'VD: dọn cây đổ sau mưa' },
        { k: 'vt', nhan: 'Vị trí', loai: 'vitri' },
        { k: 'kl', nhan: 'Khối lượng', loai: 'chu', goiY: 'VD: 20 m², 3 chuyến, 15 cây' },
        { k: 'anh', nhan: 'Hình ảnh', loai: 'anh', toiDa: 4, tuyChon: true }]);
      if (daGhi.length) { const f = o.querySelector('#f'); const goi = document.createElement('div'); goi.className = 'hang'; goi.style.cssText = 'flex-wrap:wrap;gap:6px;margin:0 0 8px';
        goi.innerHTML = '<span class="mo" style="font-size:12px;width:100%">Việc hay ghi (bấm để chọn):</span>' + daGhi.map((t, i) => `<button type="button" class="chip" data-g="${i}" style="border:0;cursor:pointer">${esc(t)}</button>`).join('');
        f.prepend(goi); goi.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => { const ip = f.querySelector('input[type=text], input:not([type])'); if (ip) { ip.value = daGhi[+b.dataset.g]; ip.dispatchEvent(new Event('input')); } }; }); }
      o.querySelector('#xg').onclick = (e) => chay(async () => {
        const v = lay(); const bay = API.bayGio();
        await API.goi('ghi', { bang: 'ViecPhatSinh', dong: { 'Mã PS': '', 'Ngày': '', 'Loại việc': String(v.ten || '').trim() || 'Khác', 'Mô tả': '', 'Khối lượng': v.kl || '', 'Mã vị trí': (v.vt && v.vt.ma) || '', 'Vị trí khác': v.vt && !v.vt.ma ? v.vt.ten || '' : '', 'Số người': 1, 'Người làm': '', 'Hỗ trợ': '', 'Bắt đầu': bay, 'Kết thúc': bay, 'Số giờ': '', 'Ảnh trước': [], 'Ảnh sau': v.anh || [], 'Trạng thái': 'Xong', 'Người ghi': S.u.ten } });
        dong(); bao('Đã ghi việc phát sinh'); G.taiLai();
      }, e.target);
    });
  };
  G.man.phatsinh.fn = async (...a) => {
    const moNgay = G.man.phatsinh.moNgay; G.man.phatsinh.moNgay = false;
    await goc(...a); const m = document.getElementById('noiDung'); if (!m) return;
    const bd = m.querySelector('#bd'); if (bd) { bd.textContent = '＋ Ghi việc phát sinh'; bd.onclick = () => moForm(); }
    m.querySelectorAll('.mo').forEach((el) => { el.innerHTML = el.innerHTML.replace(/ × (0|) giờ/g, '').replace(/ · (|0) người\b/g, ''); });
    if (moNgay && bd) moForm();
  };
  G.moViecKhac = () => { G.man.phatsinh.moNgay = true; location.hash = '#/phatsinh'; };
  /* Kết thúc: ảnh sau, kết quả đều không bắt buộc */
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('#noiDung [data-kt]'); if (!b || !/^#\/phatsinh/.test(location.hash)) return;
    e.stopPropagation(); e.preventDefault();
    chay(async () => { const x = (await G.doc('ViecPhatSinh', { 'Mã PS': b.dataset.kt })).find((y) => y['Mã PS'] === b.dataset.kt); if (!x) return;
      G.hop('Kết thúc việc phát sinh', `<p class="mo" style="margin-top:0">Bắt đầu ${esc(String(x['Bắt đầu']).slice(11, 16))} · bỏ trống giờ thì lấy giờ lúc bấm</p><div id="f"></div><button class="nut chinh rong" id="l">■ Kết thúc</button>`, (o, dong) => {
        const lay = G.form(o.querySelector('#f'), [{ k: 'den', nhan: 'Đến giờ', loai: 'gio' }, { k: 'kl', nhan: 'Khối lượng', loai: 'mota', gt: x['Khối lượng'] || '' }, { k: 'anh', nhan: 'Ảnh sau khi làm', loai: 'anh', toiDa: 3, tuyChon: true }, { k: 'gc', nhan: 'Kết quả', loai: 'mota' }]);
        o.querySelector('#l').onclick = (ev) => chay(async () => { const v = lay(); const kt = v.den ? String(x['Bắt đầu']).slice(0, 10) + ' ' + v.den : API.bayGio();
          await API.goi('sua', { bang: 'ViecPhatSinh', khoa: { 'Mã PS': x['Mã PS'] }, doi: { 'Kết thúc': kt, 'Số giờ': soGio(x['Bắt đầu'], kt), 'Khối lượng': v.kl || '', 'Ảnh sau': (v.anh || []).join(' | '), 'Trạng thái': 'Xong', 'Mô tả': (x['Mô tả'] || '') + (v.gc ? ' · ' + v.gc : '') } });
          if (x['Liên kết']) await API.goi('sua', { bang: 'GiaoViecNgay', khoa: { 'Mã': x['Liên kết'] }, doi: { 'Trạng thái': 'Xong', 'Giờ cập nhật': API.bayGio() } }).catch(() => {});
          if (x['Mã việc'] && x['Mã vị trí']) await API.goi('dinhKy.luu', { viec: x['Mã việc'], anh: v.anh || [], ghiChu: 'Từ việc phát sinh', ds: [{ vt: x['Mã vị trí'], kv: (G.vt(x['Mã vị trí']) || {}).kv, lyDo: '' }] }).catch(() => {});
          dong(); bao('Đã kết thúc'); G.taiLai(); }, ev.target);
      }); });
  }, true);
})();

/* ============ 188 · Gắn tài liệu SOP cho lớp: thư viện trống thì nói rõ + nút mở thư viện; có thì danh sách tìm nhanh, bấm chọn ============ */
(function () {
  const API = window.GL_API; const G = window.GL; const { esc, chay } = G;
  const bao = (t, l) => G.bao(t, l); const json = (s, d) => { try { return JSON.parse(s) || d; } catch (e) { return d; } };
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('#ganSOP'); if (!b) return;
    const ma = decodeURIComponent((location.hash.match(/^#\/daotao\/([^/?]+)/) || [])[1] || ''); if (!ma) return;
    e.stopPropagation(); e.preventDefault();
    chay(async () => {
      const [sop, lop] = await Promise.all([G.doc('ThuVienSOP', null, 500).catch(() => []), G.doc('DaoTao', { 'Mã ĐT': ma }).catch(() => [])]);
      const daGan = String((lop[0] || {})['Tài liệu'] || '').split(' | ').filter(Boolean);
      if (!sop.length) {
        G.hop('Gắn tài liệu SOP', `<div class="canh-bao">Thư viện SOP chưa có tài liệu nào nên chưa có gì để gắn.</div><p class="mo">Thêm tài liệu (kèm ngân hàng câu hỏi) vào Thư viện SOP trước, rồi quay lại đây bấm gắn.</p><div class="nhom-nut"><a class="nut" href="#/sop">📚 Mở Thư viện SOP</a>${G.laAnhVu() ? '<a class="nut chinh" href="#/sop/moi">＋ Thêm SOP</a>' : ''}</div>`, (o, dong) => { o.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => dong())); });
        return;
      }
      const ds = sop.map((y) => ({ ma: y['Mã SOP'], ten: y['Tên tài liệu'], cd: y['Chủ đề'] || '', nhap: y['Trạng thái'] === 'Nháp', cau: json(y['Câu hỏi'], []).length }));
      G.hop('Gắn tài liệu SOP', `<input type="search" id="tim" placeholder="Tìm tên tài liệu, chủ đề" style="width:100%;margin-bottom:8px"><div class="ds" id="dsS">${ds.map((y) => `<label class="muc" data-t="${esc((y.ten + ' ' + y.cd + ' ' + y.ma).toLowerCase())}"><input type="checkbox" data-s="${esc(y.ma)}" ${daGan.includes(y.ma) ? 'checked' : ''}> <span class="gian"><b>${esc(y.ten)}</b><span class="mo" style="display:block">${esc(y.cd)}${y.cd ? ' · ' : ''}${y.cau ? y.cau + ' câu hỏi' : 'chưa có câu hỏi'}${y.nhap ? ' · bản nháp' : ''}</span></span></label>`).join('')}</div><p class="mo">Câu hỏi kiểm tra lấy tự động từ ngân hàng câu hỏi của tài liệu đã gắn.</p><button class="nut chinh rong" id="l">Lưu</button>`, (o, dong) => {
        o.querySelector('#tim').oninput = (ev) => { const t = ev.target.value.trim().toLowerCase(); o.querySelectorAll('#dsS [data-t]').forEach((x) => { x.style.display = !t || x.dataset.t.includes(t) ? '' : 'none'; }); };
        o.querySelector('#l').onclick = (ev) => chay(async () => { const chon = [...o.querySelectorAll('[data-s]:checked')].map((x) => x.dataset.s);
          if (!chon.length) throw new Error('Chọn ít nhất 1 tài liệu');
          await API.goi('sua', { bang: 'DaoTao', khoa: { 'Mã ĐT': ma }, doi: { 'Tài liệu': chon.join(' | ') } }); dong(); bao('Đã gắn ' + chon.length + ' tài liệu'); G.taiLai(); }, ev.target);
      });
    });
  }, true);
})();

/* ============ 183 · ký biên bản họp ngay trên app (✍ Ký tại đây) · ô ký 40 mm ============
   chữ ký lưu bảng ChuKy (mỗi vai 1 chữ ký / biên bản, ký lại thì thay) · in PDF tự chèn chữ ký vào ô */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay } = G;
  const bao = (t, l) => G.bao(t, l);
  Object.assign(API.BANG, { ChuKy: ['homnay', 1] });
  const vaiToi = () => (G.laAnhVu() ? 'KS' : (S.u.doi === 'Quản lý nhà thầu' || S.u.nhom === 'Quản lý nhà thầu' || /nhà thầu/i.test(S.u.vaiTro || '')) ? 'NT' : '');
  const TEN_VAI = { NT: 'Đại diện nhà thầu', KS: 'Đại diện khách sạn' };
  G.kyTay = (ma, loai) => new Promise((xong) => {
    const vai = vaiToi(); if (!vai) { bao('Chỉ đại diện nhà thầu hoặc Trưởng bộ phận ký biên bản', true); return xong(null); }
    G.hop('✍ Ký tại đây · ' + TEN_VAI[vai], '<p class="mo" style="margin-top:0">Ký bằng ngón tay trong khung. Ký lại thì bấm Xóa.</p><canvas id="cv" width="600" height="260" style="width:100%;height:auto;border:2px dashed var(--vien2,#ccd);border-radius:12px;background:#fff;touch-action:none"></canvas><div class="nhom-nut" style="margin-top:8px"><button class="nut" id="xoa">Xóa</button><button class="nut chinh" id="l">Lưu chữ ký</button></div>', (o, dong) => {
      const cv = o.querySelector('#cv'); const c = cv.getContext('2d'); c.lineWidth = 3.2; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#0B2A6B'; let ve = false, co = false;
      const xy = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
      cv.onpointerdown = (e) => { ve = true; co = true; cv.setPointerCapture(e.pointerId); c.beginPath(); c.moveTo(...xy(e)); };
      cv.onpointermove = (e) => { if (!ve) return; c.lineTo(...xy(e)); c.stroke(); };
      cv.onpointerup = cv.onpointercancel = () => { ve = false; };
      o.querySelector('#xoa').onclick = () => { c.clearRect(0, 0, cv.width, cv.height); co = false; };
      o.querySelector('#l').onclick = (e) => chay(async () => { if (!co) throw new Error('Chưa ký');
        const anh = cv.toDataURL('image/png');
        await API.goi('ghiNhieu', { bang: 'ChuKy', thay: ['Mã tài liệu', 'Vai'], dong: [{ 'Loại tài liệu': loai || 'Biên bản họp', 'Mã tài liệu': ma, 'Vai': vai, 'Người ký': S.u.ten, 'Chữ ký': anh, 'Giờ ký': API.bayGio() }] });
        dong(); bao('Đã lưu chữ ký · in PDF sẽ có chữ ký'); xong(vai); }, e.target);
    });
  });
  const chenKy = async (html) => { if (!/class="o-ky" data-ma="[^"]+"/.test(html)) return html;
    const mas = [...new Set([...html.matchAll(/class="o-ky" data-ma="([^"]+)"/g)].map((m) => m[1]))]; const ky = (await G.doc('ChuKy').catch(() => [])).filter((x) => mas.includes(x['Mã tài liệu']));
    return html.replace(/<div class="o-ky" data-ma="([^"]+)" data-vai="(\w+)"><\/div>/g, (all, ma, vai) => { const k = ky.filter((x) => x['Mã tài liệu'] === ma && x['Vai'] === vai).pop(); return k && /^data:image\/png;base64,/.test(k['Chữ ký']) ? `<div class="o-ky" data-ma="${ma}" data-vai="${vai}"><img src="${k['Chữ ký']}" alt="chữ ký"></div>` : all; }); };
  const inGoc = G.inA4; G.inA4 = function (t, html) { if (typeof html === 'string' && html.includes('o-ky')) { const w = window.open('', '_blank'); const goc = window.open; window.open = () => w;
      return chenKy(html).then((h2) => inGoc.call(G, t, h2)).finally(() => { window.open = goc; }); } return inGoc.apply(G, arguments); };
  /* nút ký trên màn hình họp */
  new MutationObserver(() => { const pdf = document.getElementById('pdf'); const ma = decodeURIComponent((location.hash.match(/^#\/hop\/([^/?]+)/) || [])[1] || '');
    if (!pdf || !ma || /^(dx|dxmoi|moi)$/.test(ma) || document.getElementById('kyTay') || !vaiToi()) return;
    pdf.insertAdjacentHTML('afterend', '<button class="nut" id="kyTay">✍ Ký tại đây</button>');
    document.getElementById('kyTay').onclick = () => G.kyTay(ma, 'Biên bản họp'); }).observe(document.body, { childList: true, subtree: true });
})();
