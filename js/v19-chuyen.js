/* GreenLog 0.19.7 · 14/12/2026 · Chuyển việc trong ngày
   - Việc mặc định giao theo người (G.CHU_NB: rác hữu cơ → Nghị, bãi biển → Hiệp…) có nút "🔄 Chuyển cho người khác hôm nay".
     Trưởng bộ phận bấm được; người đang giữ việc cũng bấm được.
   - Người nhận thấy việc ngay trên Hôm nay / Việc của mình, tự ghi như việc của mình (Người ghi = người nhận).
   - Người chuyển đi thấy dòng mờ "Đã chuyển cho …", không bị tính là sót việc.
   - Chỉ hiệu lực trong ngày; hôm sau tự về người mặc định. Mỗi lần chuyển / trả lại là 1 dòng ChuyenViec (lưu lịch sử, không xóa).
   - Nhân viên tự chuyển → chuông của Trưởng bộ phận báo. */
(function () {
  const API = window.GL_API; const G = window.GL; if (!API || !G || !G.CHU_NB) return; const S = G.S; const { esc, chay, bao } = G;
  Object.assign(API.BANG, { ChuyenViec: ['homnay', 2] });
  if (window.GL_SB_COT) window.GL_SB_COT.ChuyenViec = ['Ngày', 'Mã việc', 'Tên việc', 'Từ', 'Cho', 'Người chuyển', 'Giờ chuyển', 'Lý do', 'Người ghi', 'Giờ ghi'];
  const hn = () => API.ngay(); const ngan = (t) => String(t || '').split(' ').pop();
  const laNB = () => S.u && S.u.nhom === 'Nhân viên nội bộ';
  const laTBP = () => !!(G.laAnhVu && G.laAnhVu());
  const GOC = Object.assign({}, G.CHU_NB); G.CHU_NB_GOC = GOC;
  const nbDs = () => ((S.dm && S.dm.nguoi) || []).filter((n) => n.nhom === 'Nhân viên nội bộ').map((n) => n.ten);
  const tenDu = (x) => nbDs().find((t) => ngan(t) === x) || x;
  const TEN = { 'nb/bien': 'Vệ sinh bãi biển', 'nb/ktbien': 'Kiểm tra bãi biển', 'nb/may': 'Vận hành máy sàng cát', 'nb/noithat': 'Cây nội thất', 'nb/vuonuomnt': 'Vườn ươm nội thất',
    'nb/hangrao': 'Hàng rào', batthuong: 'Cây bất thường', 'nb/vuonrau': 'Chăm sóc Vị Garden', 'nb/thuhoach': 'Thu hoạch Vị Garden', 'nb/rac': 'Thu gom rác hữu cơ' };
  const tenViec = (l) => TEN[l] || l;

  /* ---- đọc chuyển việc của 1 ngày (nhớ 15 giây) ---- */
  const NHO = {};
  const docCV = async (ngay, moi) => { ngay = ngay || hn(); const c = NHO[ngay];
    if (!moi && c && Date.now() - c.t < 15000) return c.ds;
    const rows = await G.doc('ChuyenViec', { 'Ngày': ngay }).catch(() => (c ? c.ds : []));
    NHO[ngay] = { t: Date.now(), ds: rows || [] }; return NHO[ngay].ds; };
  /* dòng cuối cùng của mỗi việc = hiện trạng; Cho trùng người mặc định = đã trả lại */
  const hienTai = (rows) => { const m = {}; [...rows].sort((a, b) => String(a['Giờ chuyển'] || a['Giờ ghi'] || '').localeCompare(String(b['Giờ chuyển'] || b['Giờ ghi'] || '')))
    .forEach((r) => { const l = r['Mã việc']; if (!l || !GOC[l]) return; if (ngan(r['Cho']) === GOC[l]) delete m[l]; else m[l] = r; }); return m; };
  const apDung = (m) => { const o = Object.assign({}, GOC); Object.keys(m).forEach((l) => { o[l] = ngan(m[l]['Cho']); }); G.CHU_NB = o; return o; };
  G.chuyenNgay = async (ngay, moi) => hienTai(await docCV(ngay, moi));
  G.chuViec = async (link, ngay) => { const m = await G.chuyenNgay(ngay); return m[link] ? ngan(m[link]['Cho']) : GOC[link]; };

  /* ---- danh sách việc trong ngày: chủ việc theo chuyển việc ---- */
  const vnb = G.viecNoiBo;
  if (vnb) G.viecNoiBo = async (ngay, tt) => { ngay = ngay || hn();
    const m = await G.chuyenNgay(ngay); apDung(m);
    let ds; try { ds = await vnb(ngay, tt); } finally { if (ngay !== hn()) apDung(await G.chuyenNgay(hn())); }
    const toi = S.u ? ngan(S.u.ten) : '';
    return ds.map((x) => { const r = m[x.link]; if (!r) return x;
      const tu = ngan(r['Từ']); const cho = ngan(r['Cho']);
      x.chuyen = { tu, cho, boi: r['Người chuyển'] };
      if (laNB() && cho === toi) x.phu = '🔄 Chuyển từ ' + tu + (x.phu ? ' · ' + x.phu : '');
      else if (!laNB()) x.phu = (x.phu ? x.phu + ' · ' : '') + '🔄 ' + tu + ' → ' + cho;
      return x; }); };

  /* ---- màn Việc: áp chủ việc hôm nay trước khi vẽ, ghi nhãn ---- */
  const veViec = G.man.viec && G.man.viec.fn;
  if (veViec) G.man.viec.fn = async (...a) => { const m = await G.chuyenNgay(hn()).catch(() => ({})); apDung(m);
    await veViec(...a); const nd = document.getElementById('noiDung'); if (!nd || !laNB()) return; const toi = ngan(S.u.ten);
    Object.keys(m).forEach((l) => { const r = m[l]; const a2 = nd.querySelector(`a[href="#/${l}"]`);
      if (a2 && ngan(r['Cho']) === toi) { const b = a2.querySelector('b'); if (b && !a2.querySelector('.nhan-cv')) b.insertAdjacentHTML('afterend', `<small class="mo nhan-cv">chuyển từ ${esc(ngan(r['Từ']))}</small>`); } });
    theDaChuyen(nd, m, 'afterbegin'); };

  /* thẻ mờ "Đã chuyển cho …" cho người chuyển đi */
  function theDaChuyen(nd, m, vt, moc) {
    if (!laNB() || nd.querySelector('.the-dachuyen')) return; const toi = ngan(S.u.ten);
    const di = Object.keys(m).filter((l) => ngan(m[l]['Từ']) === toi && ngan(m[l]['Cho']) !== toi); if (!di.length) return;
    const html = `<div class="the the-dachuyen" style="opacity:.75"><b>🔄 Việc đã chuyển hôm nay</b>${di.map((l) => { const r = m[l];
      return `<div class="mo">• ${esc(tenViec(l))} → <b>${esc(ngan(r['Cho']))}</b> · ${laTenTBP(r['Người chuyển']) ? 'Trưởng bộ phận chuyển' : esc(ngan(r['Người chuyển'])) + ' chuyển'} lúc ${esc(String(r['Giờ chuyển'] || '').slice(11, 16))}${r['Lý do'] ? ' · ' + esc(r['Lý do']) : ''}</div>`; }).join('')}<div class="mo" style="margin-top:4px">Không cần ghi gì thêm. Hôm sau việc tự về lại bạn.</div></div>`;
    if (moc) moc.insertAdjacentHTML('afterend', html); else nd.insertAdjacentHTML(vt, html); }
  const laTenTBP = (t) => t === 'Trưởng bộ phận' || ((S.dm && S.dm.nguoi) || []).some((n) => n.ten === t && n.nhom === 'Trưởng bộ phận');

  /* ---- Hôm nay của nội bộ ---- */
  const hnMoi = G.manHomNayMoi;
  if (hnMoi) G.manHomNayMoi = async (...a) => { await hnMoi(...a); if (!laNB()) return; const nd = document.getElementById('noiDung'); if (!nd) return;
    const m = await G.chuyenNgay(hn()).catch(() => ({})); theDaChuyen(nd, m, 'afterbegin', nd.querySelector('.the-nghi') || nd.querySelector('.chao')); };

  /* ---- màn của từng việc: thẻ "Hôm nay ai làm" + nút chuyển ---- */
  const sv = G.sauVe;
  G.sauVe = (...a) => { const r = sv ? sv(...a) : undefined; try { ganThe(); } catch (e) { /* bỏ qua */ } return r; };
  async function ganThe() {
    const h = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent); const link = h[0] === 'nb' ? 'nb/' + h[1] : h[0];
    if (!GOC[link] || h.length > (h[0] === 'nb' ? 2 : 1) || !S.u || !(laTBP() || laNB())) return;
    const m = await G.chuyenNgay(hn()); const nd = document.getElementById('noiDung'); if (!nd || nd.querySelector('.the-cv')) return;
    const r = m[link]; const chu = r ? ngan(r['Cho']) : GOC[link]; const toi = ngan(S.u.ten);
    const duocChuyen = laTBP() || chu === toi; const duocTra = r && (laTBP() || toi === ngan(r['Từ']) || toi === chu);
    nd.insertAdjacentHTML('afterbegin', `<div class="the the-cv hang" style="flex-wrap:wrap;gap:8px"><div class="gian">👤 Hôm nay: <b>${esc(chu)}</b> ${r
      ? `<span class="mo">· chuyển từ ${esc(ngan(r['Từ']))} · ${laTenTBP(r['Người chuyển']) ? 'Trưởng bộ phận' : esc(ngan(r['Người chuyển']))} chuyển ${esc(String(r['Giờ chuyển'] || '').slice(11, 16))}${r['Lý do'] ? ' · ' + esc(r['Lý do']) : ''}</span>`
      : '<span class="mo">· mặc định</span>'}</div>
      ${duocChuyen ? '<button class="nut nho" id="cvChuyen">🔄 Chuyển cho người khác hôm nay</button>' : ''}${duocTra ? `<button class="nut nho" id="cvTra">↩ Trả lại ${esc(GOC[link])}</button>` : ''}</div>`);
    const b1 = nd.querySelector('#cvChuyen'); if (b1) b1.onclick = () => G.moChuyenViec(link, chu);
    const b2 = nd.querySelector('#cvTra'); if (b2) b2.onclick = () => chay(async () => { await ghiCV(link, tenDu(chu), tenDu(GOC[link]), 'Trả lại người mặc định'); bao('Đã trả việc về ' + GOC[link]); G.taiLai(); }, b2);
  }

  const ghiCV = async (link, tu, cho, ly) => { await API.goi('ghi', { bang: 'ChuyenViec', dong: { 'Ngày': hn(), 'Mã việc': link, 'Tên việc': tenViec(link), 'Từ': tu, 'Cho': cho,
    'Người chuyển': S.u.ten, 'Giờ chuyển': API.bayGio(), 'Lý do': ly || '', 'Người ghi': '' } }); delete NHO[hn()]; apDung(await G.chuyenNgay(hn(), true)); };

  G.moChuyenViec = async (link, chu) => {
    const nghi = G.nghiNB ? await G.nghiNB().catch(() => []) : [];
    const ds = nbDs().filter((t) => ngan(t) !== chu && !nghi.includes(t));
    if (!ds.length) return bao('Không còn nhân viên nội bộ nào đang đi ca để nhận việc này', true);
    const st = { ai: ds.length === 1 ? ds[0] : '', ly: '' };
    G.hop('🔄 Chuyển việc hôm nay', `<p class="mo" style="margin-top:0"><b>${esc(tenViec(link))}</b> · hôm nay của <b>${esc(chu)}</b>. Chỉ áp dụng hôm nay, mai tự về lại ${esc(GOC[link])}.</p>
      <div class="buoc-nho">Giao cho</div><div class="chon" id="cvAi">${ds.map((t) => `<button type="button" data-ai="${esc(t)}" class="${st.ai === t ? 'dang' : ''}">${esc(ngan(t))}</button>`).join('')}</div>
      <div class="buoc-nho">Lý do (không bắt buộc)</div><div class="chon" id="cvLy">${['Bận việc khác', 'Nghỉ nửa buổi', 'Hỗ trợ đội khác'].map((x) => `<button type="button" data-ly="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <button class="nut chinh rong" id="cvLuu" style="margin-top:12px">Chuyển việc</button>`, (o, dong) => {
      o.querySelectorAll('[data-ai]').forEach((b) => { b.onclick = () => { st.ai = b.dataset.ai; o.querySelectorAll('[data-ai]').forEach((x) => x.classList.toggle('dang', x === b)); }; });
      o.querySelectorAll('[data-ly]').forEach((b) => { b.onclick = () => { st.ly = st.ly === b.dataset.ly ? '' : b.dataset.ly; o.querySelectorAll('[data-ly]').forEach((x) => x.classList.toggle('dang', x.dataset.ly === st.ly)); }; });
      o.querySelector('#cvLuu').onclick = () => chay(async () => { if (!st.ai) throw new Error('Chọn người nhận việc');
        await ghiCV(link, tenDu(chu), st.ai, st.ly); dong(); bao('Đã chuyển ' + tenViec(link) + ' cho ' + ngan(st.ai) + ' hôm nay'); G.taiLai(); }, o.querySelector('#cvLuu'));
    });
  };

  /* ---- chuông của Trưởng bộ phận: nhân viên tự chuyển việc ---- */
  const ch0 = G.dsChuong;
  if (ch0) G.dsChuong = async () => { const out = await ch0(); try { if (!laTBP()) return out;
    (await docCV(hn())).filter((r) => !laTenTBP(r['Người chuyển'])).forEach((r) => out.unshift({ ten: `🔄 ${ngan(r['Người chuyển'])} chuyển "${r['Tên việc'] || tenViec(r['Mã việc'])}" cho ${ngan(r['Cho'])}`,
      phu: `Hôm nay ${String(r['Giờ chuyển'] || '').slice(11, 16)}${r['Lý do'] ? ' · ' + r['Lý do'] : ''}`, link: r['Mã việc'] }));
  } catch (e) { /* bỏ qua */ } return out; };

  /* áp ngay khi mở app */
  setTimeout(() => { if (S.u) G.chuyenNgay(hn()).then(apDung).catch(() => {}); }, 1500);
})();
