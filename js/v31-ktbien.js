/* GreenLog 0.28.5 (31/12/2026) – Kiểm tra bãi biển chặt hơn (anh Vũ chốt 31/12)
   - Chỉ buổi Trưa và Chiều (sáng đã có thu gom, vệ sinh). Buổi tự theo giờ: trước 13:30 là Trưa, từ 13:30 là Chiều;
     ghi Trưa sau 13:30 đánh dấu "ghi trễ"; chưa đến 13:30 không ghi Chiều được.
   - Mỗi lượt đúng 1 đoạn bãi, bắt buộc tình trạng và tối thiểu 1 ảnh (tối đa 3). Khác "Sạch" thì bắt buộc ghi chú.
   - Lưới Trưa/Chiều × đoạn bãi: bấm ô trống để ghi nhanh; ô đã kiểm thì hỏi ghi lại.
   - Bất thường: lưu xong hỏi "Tạo phiếu xử lý".
   - Tóm tắt dùng chung (kết thúc ca, thẻ Nội bộ): "Trưa 4/4 · Chiều 3/4", chỉ ghi chi tiết khi bất thường / thiếu / ghi trễ. */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay, bao } = G;
  const hn = () => API.ngay();
  const BUOI = ['Trưa', 'Chiều']; const MOC = '13:30';
  const TT = ['Sạch', 'Có rác trôi dạt', 'Có rong, tảo', 'Cần sàng cát', 'Khác'];
  const gioNay = () => API.bayGio().slice(11, 16);
  const doanDS = () => { const ds = (S.dm.diemkhac || []).filter((x) => x.loai === 'Bãi biển').map((x) => x.ten); return ds.length ? ds : ['Bãi cát Aura', 'Bãi ghế tắm nắng và sân bóng chuyền', 'Villa 01-06', 'Villa 07-14']; };
  const tachDoan = (r) => String(r['Đoạn bãi'] || '').split(/\s*[,|;]\s*/).filter(Boolean);
  const buoiTuGio = () => (gioNay() < MOC ? 'Trưa' : 'Chiều');

  /* tóm tắt một ngày: d = các dòng KiemTraBien của ngày đó */
  G.ktbTomTat = (d, ngay) => {
    const doan = doanDS(); const n = doan.length; const daQua = (ngay || hn()) < hn();
    const phan = BUOI.map((b) => { const r = d.filter((x) => x['Buổi'] === b); const co = new Set(r.flatMap(tachDoan)); return { b, r, co, so: doan.filter((x) => co.has(x)).length }; });
    const ngan = phan.map((p) => `${p.b} ${p.so}/${n}`).join(' · ');
    const ct = [];
    phan.forEach((p) => p.r.filter((x) => x['Tình trạng'] && x['Tình trạng'] !== 'Sạch').forEach((x) => ct.push(`⚠ ${p.b} · ${tachDoan(x).join(', ') || 'không rõ đoạn'}: ${x['Tình trạng']}${x['Ghi chú'] ? ' – ' + x['Ghi chú'] : ''}`)));
    phan.forEach((p) => { const qua = daQua || (p.b === 'Trưa' ? gioNay() >= MOC : gioNay() >= '17:00'); const thieu = doan.filter((x) => !p.co.has(x)); if (qua && thieu.length) ct.push(`⬜ ${p.b} thiếu: ${thieu.join(', ')}`); });
    const tre = d.filter((x) => x['Ghi trễ'] === 'Có').length; if (tre) ct.push(`⏱ ${tre} lượt ghi trễ`);
    return { ngan, chiTiet: ct, chu: ngan + (ct.length ? ' · ' + ct.join(' · ') : '') };
  };

  async function moForm(buoi, doan, sau) {
    const daCo = await G.doc('KiemTraBien', { 'Ngày': hn() }).catch(() => []);
    G.hop('Ghi kiểm tra bãi biển', `<div class="mo" style="margin-top:0">Mỗi lượt 1 đoạn bãi, chụp ảnh chính đoạn đó.</div>
      <div class="o"><span>Buổi *</span><div class="chon">${BUOI.map((b) => `<button type="button" data-kb="${b}">${b}</button>`).join('')}</div><div class="mo" id="kbGhi"></div></div>
      <div class="o"><span>Đoạn bãi * (chọn 1)</span><div class="chon boc">${doanDS().map((x) => `<button type="button" data-kd="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
      <div class="o"><span>Tình trạng *</span><div class="chon boc">${TT.map((x) => `<button type="button" data-kt="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
      <div class="o"><span>Ảnh * (tối thiểu 1, tối đa 3)</span><div id="kbAnh"></div></div>
      <label class="o"><span id="kbGcN">Ghi chú</span><textarea id="kbGC" rows="2" placeholder="Ví dụ: rác nhựa trôi dạt gần chân cầu"></textarea></label><button type="button" class="nut nho mic" id="kbMic">🎤 Nói</button>
      <button class="nut chinh rong" id="kbLuu" style="margin-top:12px">Lưu kiểm tra</button>`, (o, dong) => {
      const st = { b: buoi || buoiTuGio(), d: doan || '', t: '' };
      const anh = G.oAnh(o.querySelector('#kbAnh'), { batBuoc: true, toiDa: 3 }); const gc = o.querySelector('#kbGC'); if (G.mic) G.mic(o.querySelector('#kbMic'), gc);
      const ve = () => {
        o.querySelectorAll('[data-kb]').forEach((x) => { x.classList.toggle('dang', x.dataset.kb === st.b); x.disabled = x.dataset.kb === 'Chiều' && gioNay() < MOC; });
        o.querySelectorAll('[data-kd]').forEach((x) => x.classList.toggle('dang', x.dataset.kd === st.d));
        o.querySelectorAll('[data-kt]').forEach((x) => x.classList.toggle('dang', x.dataset.kt === st.t));
        o.querySelector('#kbGhi').textContent = st.b === 'Trưa' && gioNay() >= MOC ? 'Đã qua buổi trưa: lượt này ghi là "ghi trễ".' : gioNay() < MOC ? 'Buổi chiều tính từ 13:30.' : '';
        o.querySelector('#kbGcN').textContent = st.t && st.t !== 'Sạch' ? 'Ghi chú * (bắt buộc khi không sạch)' : 'Ghi chú';
      };
      o.querySelectorAll('[data-kb]').forEach((x) => { x.onclick = () => { if (x.disabled) return; st.b = x.dataset.kb; ve(); }; });
      o.querySelectorAll('[data-kd]').forEach((x) => { x.onclick = () => { st.d = x.dataset.kd; ve(); }; });
      o.querySelectorAll('[data-kt]').forEach((x) => { x.onclick = () => { st.t = x.dataset.kt; ve(); }; });
      ve();
      o.querySelector('#kbLuu').onclick = (e) => chay(async () => {
        if (st.b === 'Chiều' && gioNay() < MOC) throw new Error('Chưa đến buổi chiều (từ 13:30)');
        if (!st.d) throw new Error('Chọn 1 đoạn bãi'); if (!st.t) throw new Error('Chọn tình trạng');
        const a = anh.ds(); if (!a.length) throw new Error('Cần ít nhất 1 ảnh của đoạn bãi này');
        const g = gc.value.trim(); if (st.t !== 'Sạch' && !g) throw new Error('Ghi chú chỗ chưa sạch (gõ hoặc bấm Nói)');
        if (daCo.some((x) => x['Buổi'] === st.b && tachDoan(x).includes(st.d)) && !(await G.xacNhan(`${st.d} đã kiểm buổi ${st.b.toLowerCase()} hôm nay. Ghi thêm lượt nữa?`))) return;
        await API.goi('ghi', { bang: 'KiemTraBien', dong: { 'Ngày': '', 'Buổi': st.b, 'Đoạn bãi': st.d, 'Tình trạng': st.t, 'Ảnh': a, 'Ghi chú': g, 'Người ghi': '', 'Ghi trễ': st.b === 'Trưa' && gioNay() >= MOC ? 'Có' : '' } });
        dong(); bao(`Đã ghi ${st.b.toLowerCase()} · ${st.d}`);
        if (st.t !== 'Sạch' && G.taoPhieu && await G.xacNhan(`${st.d}: ${st.t}. Tạo phiếu xử lý luôn?`)) {
          G.taoPhieu({ tieuDe: 'Phiếu xử lý bãi biển', moTa: `Bãi biển · ${st.d} · ${st.b.toLowerCase()} ${G.ngayVN(hn())}: ${st.t}. ${g}`, anh: a, nguon: 'Kiểm tra bãi biển' });
        } else if (sau) sau(); else G.taiLai();
      }, e.target);
    });
  }

  G.manKTBien = async () => {
    const m = G.khung('Kiểm tra bãi biển', 'Trưa và chiều · mỗi lượt 1 đoạn bãi, có ảnh', '#/viec');
    const ds = await G.doc('KiemTraBien', { 'Ngày': { tu: G.congNgay(hn(), -6) } }).catch(() => []);
    const hom = ds.filter((x) => x['Ngày'] === hn()); const doan = doanDS(); const tt = G.ktbTomTat(hom, hn()); const ghi = G.q ? G.q('noibo') >= 2 : true;
    const o = (b, d) => { const r = hom.filter((x) => x['Buổi'] === b && tachDoan(x).includes(d)); if (!r.length) return `<td style="text-align:center"><button type="button" class="nut nho" data-o="${b}|${esc(d)}" ${!ghi || (b === 'Chiều' && gioNay() < MOC) ? 'disabled' : ''}>＋</button></td>`;
      const xau = r.some((x) => x['Tình trạng'] !== 'Sạch'); return `<td style="text-align:center"><button type="button" class="nut nho ${xau ? '' : 'chinh'}" data-o="${b}|${esc(d)}" title="${esc(r.map((x) => x['Tình trạng']).join(', '))}">${xau ? '⚠' : '✓'}</button></td>`; };
    m.innerHTML = `<div class="the"><b>Hôm nay: ${esc(tt.ngan)}</b>${tt.chiTiet.length ? `<div class="mo" style="margin-top:4px">${tt.chiTiet.map(esc).join('<br>')}</div>` : ''}
      <div style="overflow-x:auto;margin-top:8px"><table class="bang"><thead><tr><th></th>${doan.map((d) => `<th style="font-size:12px">${esc(d)}</th>`).join('')}</tr></thead>
      <tbody>${BUOI.map((b) => `<tr><th>${b}</th>${doan.map((d) => o(b, d)).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="mo">Bấm ô ＋ để ghi nhanh đoạn đó. ✓ sạch · ⚠ có vấn đề. Buổi chiều tính từ 13:30.</div>
      ${ghi ? '<button class="nut chinh rong" id="kbMoi" style="margin-top:8px">＋ Ghi kiểm tra</button>' : ''}</div>
      <div class="the"><b>7 ngày gần nhất</b><div class="ds">${ds.slice().reverse().map((r) => `<div class="muc"><div class="gian"><b>${G.ngayVN(r['Ngày'])} · ${esc(r['Buổi'])}${r['Ghi trễ'] === 'Có' ? ' · ghi trễ' : ''}</b><div class="mo">${esc(r['Đoạn bãi'])} ${esc(r['Ghi chú'] || '')} · ${esc(String(r['Người ghi'] || '').split(' ').pop())}</div>${G.xemAnh ? `<div class="hang" style="gap:4px;flex-wrap:wrap">${G.xemAnh(r['Ảnh'])}</div>` : ''}</div><span class="chip ${r['Tình trạng'] === 'Sạch' ? 'xanh' : 'cam'}">${esc(r['Tình trạng'])}</span></div>`).join('') || G.trong('Chưa có lượt kiểm tra')}</div></div>`;
    const nut = m.querySelector('#kbMoi'); if (nut) nut.onclick = () => moForm();
    m.querySelectorAll('[data-o]').forEach((b) => { b.onclick = () => { const [bu, d] = b.dataset.o.split('|'); moForm(bu, d); }; });
  };
})();
