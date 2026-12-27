/* GreenLog 0.4.16 · mục 191: Ghi chú kiểu Google Keep
   - ghi chú chữ hoặc danh sách tick (bấm tick ngay trên thẻ), ghim lên đầu, nhãn, màu, lưu trữ
   - hạn (ngày, giờ nhắc) hiện trên Lịch; đến hạn thì chuông và Hôm nay nhắc
   - mỗi người chỉ thấy ghi chú của mình */
(function () {
  const API = window.GL_API; const G = window.GL; const S = G.S; const { esc, chay } = G;
  const bao = (t, l) => G.bao(t, l); const hn = () => API.ngay();
  Object.assign(API.BANG, { GhiChu: ['homnay', 1] });
  const MAU = { '': '#fff', vang: '#FFF6C9', xanh: '#E3F4DD', lam: '#DDEEFB', hong: '#FBE1E6', tim: '#ECE3FA', xam: '#EEEEEE' };
  const css = document.createElement('style');
  css.textContent = `.gc-luoi{columns:2 220px;column-gap:10px}.gc-the{break-inside:avoid;margin:0 0 10px;border:1px solid #E1E6DC;border-radius:12px;padding:10px 12px;cursor:pointer;position:relative}
  .gc-the h3{margin:0 18px 4px 0;font-size:15px}.gc-the .nd{white-space:pre-wrap;font-size:13.5px;max-height:9em;overflow:hidden}.gc-the .ghim{position:absolute;right:8px;top:6px;font-size:13px}
  .gc-muc{display:flex;gap:6px;align-items:flex-start;font-size:13.5px;margin:3px 0}.gc-muc input{margin-top:3px;width:17px;height:17px}.gc-muc.xong span{text-decoration:line-through;color:#8A968C}
  .gc-chan{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.gc-chan .chip{font-size:11px}.gc-sua .gc-dong{display:flex;gap:6px;align-items:center;margin:4px 0}.gc-sua .gc-dong input[type=text]{flex:1}
  .gc-mau{display:flex;gap:6px}.gc-mau button{width:28px;height:28px;border-radius:50%;border:1px solid #ccd}.gc-mau button.dang{outline:2px solid #123524}`;
  document.head.appendChild(css);
  const doc = (x) => { try { return JSON.parse(x || '[]'); } catch (e) { return []; } };
  const cuaToi = async () => (await G.doc('GhiChu', null, 2000).catch(() => [])).filter((x) => x['Người ghi'] === S.u.ten && x['Trạng thái'] !== 'Đã xóa');
  const luu = (g) => API.goi('ghiNhieu', { bang: 'GhiChu', thay: ['Mã GC'], dong: [Object.assign({}, g, { 'Người ghi': S.u.ten, 'Giờ sửa': API.bayGio() })] });
  const denHan = (g) => g['Hạn'] && g['Trạng thái'] !== 'Lưu trữ' && !(doc(g['Danh sách']).length && doc(g['Danh sách']).every((i) => i.x)) && g['Hạn'] <= hn();
  const theHTML = (g) => { const ds = doc(g['Danh sách']); const chua = ds.filter((i) => !i.x), xong = ds.filter((i) => i.x); const qh = g['Hạn'] && g['Hạn'] < hn();
    return `<div class="gc-the" data-g="${esc(g['Mã GC'])}" style="background:${MAU[g['Màu'] || ''] || '#fff'}">${g['Ghim'] ? '<span class="ghim">📌</span>' : ''}${g['Tiêu đề'] ? `<h3>${esc(g['Tiêu đề'])}</h3>` : ''}${g['Nội dung'] ? `<div class="nd">${esc(g['Nội dung'])}</div>` : ''}
      ${chua.slice(0, 8).map((i) => `<label class="gc-muc" data-i="${ds.indexOf(i)}"><input type="checkbox"><span>${esc(i.t)}</span></label>`).join('')}${chua.length > 8 ? `<div class="mo">… ${chua.length - 8} mục nữa</div>` : ''}${xong.length ? `<div class="mo">✓ ${xong.length} mục đã xong</div>` : ''}
      <div class="gc-chan">${g['Hạn'] ? `<span class="chip ${qh ? 'do' : g['Hạn'] === hn() ? 'cam' : ''}">⏰ ${G.ngayVN(g['Hạn']).slice(0, 5)}${g['Giờ nhắc'] ? ' ' + esc(g['Giờ nhắc']) : ''}</span>` : ''}${String(g['Nhãn'] || '').split(',').filter(Boolean).map((n) => `<span class="chip">${esc(n.trim())}</span>`).join('')}</div></div>`; };
  /* ---------- màn Ghi chú ---------- */
  G.man.ghichu = { ten: 'Ghi chú', bt: '📝', nhom: 'Kế hoạch', ph: 'homnay', cap: 1, fn: async (ma) => {
    const st = G.man.ghichu.st || (G.man.ghichu.st = { tim: '', nhan: '', xem: 'Ghi chú' });
    const m = G.khung('Ghi chú', '🔒 Của riêng bạn, người khác không thấy · có hạn thì hiện trên Lịch của bạn');
    const ds = await cuaToi(); const nhan = [...new Set(ds.flatMap((g) => String(g['Nhãn'] || '').split(',').map((x) => x.trim()).filter(Boolean)))];
    const ve = () => { const loc = ds.filter((g) => (st.xem === 'Lưu trữ' ? g['Trạng thái'] === 'Lưu trữ' : g['Trạng thái'] !== 'Lưu trữ') && (!st.nhan || String(g['Nhãn'] || '').split(',').map((x) => x.trim()).includes(st.nhan)) && (!st.tim || JSON.stringify([g['Tiêu đề'], g['Nội dung'], g['Danh sách'], g['Nhãn']]).toLowerCase().includes(st.tim.toLowerCase())))
        .sort((a, b) => String(b['Giờ sửa']).localeCompare(String(a['Giờ sửa'])));
      const ghim = loc.filter((g) => g['Ghim']), khac = loc.filter((g) => !g['Ghim']);
      m.innerHTML = `<div class="nhom-nut" style="margin-bottom:8px"><button class="nut chinh" id="moiC">＋ Ghi chú</button><button class="nut chinh" id="moiD">☑ Danh sách</button></div>
        <input type="search" id="tim" placeholder="Tìm trong ghi chú" value="${esc(st.tim)}" style="width:100%;margin-bottom:6px">
        <div class="chon boc">${['Ghi chú', 'Lưu trữ'].map((x) => `<button data-xem="${x}" class="${st.xem === x ? 'dang' : ''}">${x === 'Lưu trữ' ? '🗄 ' : ''}${x}</button>`).join('')}${nhan.map((n) => `<button data-nhan="${esc(n)}" class="${st.nhan === n ? 'dang' : ''}">🏷 ${esc(n)}</button>`).join('')}</div>
        ${ghim.length ? `<div class="mo" style="margin:8px 0 4px">📌 ĐÃ GHIM</div><div class="gc-luoi">${ghim.map(theHTML).join('')}</div><div class="mo" style="margin:8px 0 4px">KHÁC</div>` : ''}<div class="gc-luoi">${khac.map(theHTML).join('')}</div>${loc.length ? '' : G.trong(st.xem === 'Lưu trữ' ? 'Chưa có ghi chú lưu trữ.' : 'Chưa có ghi chú. Bấm ＋ Ghi chú hoặc ☑ Danh sách.')}`;
      m.querySelector('#moiC').onclick = () => sua(null, false); m.querySelector('#moiD').onclick = () => sua(null, true);
      const ti = m.querySelector('#tim'); ti.oninput = () => { st.tim = ti.value; clearTimeout(ti._h); ti._h = setTimeout(() => { ve(); const x = m.querySelector('#tim'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }, 350); };
      m.querySelectorAll('[data-xem]').forEach((b) => { b.onclick = () => { st.xem = b.dataset.xem; ve(); }; });
      m.querySelectorAll('[data-nhan]').forEach((b) => { b.onclick = () => { st.nhan = st.nhan === b.dataset.nhan ? '' : b.dataset.nhan; ve(); }; });
      m.querySelectorAll('.gc-the').forEach((el) => { const g = ds.find((x) => x['Mã GC'] === el.dataset.g);
        el.onclick = (e) => { if (e.target.closest('.gc-muc')) return; sua(g); };
        el.querySelectorAll('.gc-muc input').forEach((cb) => { cb.onclick = (e) => { e.stopPropagation(); const i = +cb.closest('.gc-muc').dataset.i; const l = doc(g['Danh sách']); l[i].x = true; g['Danh sách'] = JSON.stringify(l);
          chay(async () => { await luu(g); bao('✓ ' + l[i].t); ve(); }); }; }); }); };
    ve();
    const nh = layNhap(); if (nh && nh.g && !document.querySelector('.gc-sua')) { const t = nh.g['Tiêu đề'] || String(nh.g['Nội dung'] || '').split('\n')[0] || (doc(nh.g['Danh sách'])[0] || {}).t || 'Ghi chú';
      const b = G.h(`<div class="the gc-nhap" style="padding:8px 10px;margin:0 0 10px;background:#FFF6C9;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="gian">✏️ Có ghi chú đang soạn dở: <b>${esc(String(t).slice(0, 60))}</b></span><button class="nut nho chinh" data-k="tiep">Tiếp tục</button><button class="nut nho" data-k="bo">Bỏ</button></div>`);
      m.prepend(b); b.querySelector('[data-k=tiep]').onclick = () => { b.remove(); sua(null, false, nh); };
      b.querySelector('[data-k=bo]').onclick = async () => { if (await G.xacNhan('Bỏ ghi chú đang soạn dở này?', 'Bỏ')) { boNhap(); b.remove(); } }; }
    if (ma && ma !== 'moi') { const g = ds.find((x) => x['Mã GC'] === decodeURIComponent(ma)); if (g) sua(g); } else if (ma === 'moi') sua(null, false);
  } };
  /* ---------- soạn, sửa ghi chú ---------- */
  /* 0.27.2: chống mất ghi chú đang soạn — nháp lưu trên máy mỗi lần gõ; thoát giữa chừng thì tự lưu */
  const KN = () => 'gl_gc_nhap_' + ((S.u && S.u.ten) || '');
  const layNhap = () => { try { return JSON.parse(localStorage.getItem(KN()) || 'null'); } catch (e) { return null; } };
  const boNhap = () => { try { localStorage.removeItem(KN()); } catch (e) { /* */ } };
  const ghiNhapMay = (v) => { try { localStorage.setItem(KN(), JSON.stringify(v)); } catch (e) { /* bộ nhớ đầy */ } };
  G.gcNhap = layNhap;
  function sua(g0, laDS, nhap) {
    if (nhap) { g0 = nhap.cu ? nhap.g : null; }
    const g = nhap ? Object.assign({}, nhap.g) : g0 ? Object.assign({}, g0) : { 'Mã GC': 'GC' + Date.now().toString(36).toUpperCase(), 'Tiêu đề': '', 'Nội dung': '', 'Danh sách': laDS ? '[{"t":"","x":false}]' : '[]', 'Nhãn': '', 'Màu': '', 'Ghim': '', 'Hạn': '', 'Giờ nhắc': '', 'Trạng thái': '' };
    let ds = doc(g['Danh sách']); let mau = g['Màu'] || ''; let ghim = !!g['Ghim'];
    G.hop(nhap ? '✏️ Ghi chú đang soạn dở' : g0 ? 'Sửa ghi chú' : laDS ? 'Danh sách mới' : 'Ghi chú mới', `<div class="gc-sua"><input type="text" id="td" placeholder="Tiêu đề" value="${esc(g['Tiêu đề'])}" style="width:100%;font-weight:700;font-size:16px;margin-bottom:6px">
      <textarea id="nd" placeholder="Ghi chú…" rows="${ds.length ? 2 : 6}" style="width:100%">${esc(g['Nội dung'])}</textarea><div id="dsM"></div><button class="nut nho" id="themM">＋ Thêm mục</button>
      <div class="o"><span class="nhan-o">⏰ Hạn (hiện trên Lịch, chuông nhắc khi đến hạn)</span><div class="hang" style="gap:6px"><input type="date" id="han" value="${esc(g['Hạn'])}" style="flex:1"><input type="time" id="gio" value="${esc(g['Giờ nhắc'])}" style="width:120px"></div></div>
      <div class="o"><span class="nhan-o">🏷 Nhãn (cách nhau dấu phẩy)</span><input type="text" id="nhan" value="${esc(g['Nhãn'])}" placeholder="vd: Đề xuất, Nhân sự, Cần giải quyết" style="width:100%"></div>
      <div class="o"><span class="nhan-o">Màu</span><div class="gc-mau">${Object.keys(MAU).map((k) => `<button type="button" data-m="${k}" style="background:${MAU[k]}" class="${k === mau ? 'dang' : ''}"></button>`).join('')}</div></div>
      <div class="nhom-nut" style="flex-wrap:wrap"><button class="nut" id="ghim">${ghim ? '📌 Bỏ ghim' : '📌 Ghim'}</button>${g0 ? `<button class="nut" id="luuTru">${g['Trạng thái'] === 'Lưu trữ' ? '↩ Bỏ lưu trữ' : '🗄 Lưu trữ'}</button><button class="nut" id="xoa">🗑 Xóa</button>` : ''}<button class="nut chinh" id="l">Lưu</button></div></div>`, (o, dong) => {
      const veDS = () => { o.querySelector('#dsM').innerHTML = ds.map((i, k) => `<div class="gc-dong"><input type="checkbox" data-x="${k}" ${i.x ? 'checked' : ''}><input type="text" data-t="${k}" value="${esc(i.t)}" placeholder="Mục ${k + 1}"><button class="nut nho" data-b="${k}">✕</button></div>`).join('');
        o.querySelectorAll('[data-t]').forEach((x) => { x.oninput = () => { ds[+x.dataset.t].t = x.value; }; x.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); ds.splice(+x.dataset.t + 1, 0, { t: '', x: false }); veDS(); const n = o.querySelector(`[data-t="${+x.dataset.t + 1}"]`); if (n) n.focus(); } }; });
        o.querySelectorAll('[data-x]').forEach((x) => { x.onchange = () => { ds[+x.dataset.x].x = x.checked; }; }); o.querySelectorAll('[data-b]').forEach((x) => { x.onclick = () => { ds.splice(+x.dataset.b, 1); veDS(); }; }); };
      veDS(); o.querySelector('#themM').onclick = () => { ds.push({ t: '', x: false }); veDS(); const n = o.querySelector(`[data-t="${ds.length - 1}"]`); if (n) n.focus(); };
      o.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { mau = b.dataset.m; o.querySelectorAll('[data-m]').forEach((x) => x.classList.toggle('dang', x === b)); o.querySelector('.gc-sua').closest('.hop, .lop-phu > div') && (o.querySelector('#td').style.background = MAU[mau]); }; });
      o.querySelector('#ghim').onclick = (e) => { ghim = !ghim; e.target.textContent = ghim ? '📌 Bỏ ghim' : '📌 Ghim'; };
      const layGT = () => ({ 'Tiêu đề': o.querySelector('#td').value.trim(), 'Nội dung': o.querySelector('#nd').value.trim(), 'Danh sách': JSON.stringify(ds.filter((i) => i.t.trim())), 'Nhãn': o.querySelector('#nhan').value.split(',').map((x) => x.trim()).filter(Boolean).join(', '), 'Màu': mau, 'Ghim': ghim ? '1' : '', 'Hạn': o.querySelector('#han').value, 'Giờ nhắc': o.querySelector('#gio').value });
      const gom = () => Object.assign(g, layGT());
      const trong = (v) => !v['Tiêu đề'] && !v['Nội dung'] && v['Danh sách'] === '[]';
      const dau = nhap ? '' : JSON.stringify(layGT()); let xong = false;
      const ghiNhap = () => { if (xong || !o.isConnected) return; const v = layGT(); if (JSON.stringify(v) === dau || trong(v)) { if (!nhap) boNhap(); return; } ghiNhapMay({ g: Object.assign({}, g, v), cu: !!g0, luc: Date.now() }); };
      const ket = () => { xong = true; boNhap(); };
      o.addEventListener('input', ghiNhap); o.addEventListener('change', ghiNhap); o.addEventListener('click', () => setTimeout(ghiNhap, 0));
      const an = () => { if (document.visibilityState === 'hidden') ghiNhap(); }; document.addEventListener('visibilitychange', an); window.addEventListener('pagehide', ghiNhap);
      /* hộp bị đóng mà chưa bấm Lưu (bấm ra ngoài, nút quay lại, chuyển màn): tự lưu nếu có thay đổi */
      const theo = new MutationObserver(() => { if (o.isConnected) return; theo.disconnect(); document.removeEventListener('visibilitychange', an); window.removeEventListener('pagehide', ghiNhap); if (xong) return;
        xong = true; let v; try { v = layGT(); } catch (e) { return; }
        if (trong(v) || JSON.stringify(v) === dau) { boNhap(); return; }
        Object.assign(g, v); ghiNhapMay({ g: Object.assign({}, g), cu: !!g0, luc: Date.now() });
        luu(g).then(() => { boNhap(); bao('📝 Đã lưu ghi chú đang soạn'); if (/^#\/ghichu/.test(location.hash)) G.taiLai(); }).catch(() => bao('Chưa lưu được ghi chú, bản nháp vẫn giữ trên máy. Mở Ghi chú để tiếp tục.', true)); });
      theo.observe(document.body, { childList: true, subtree: true });
      o.querySelector('#l').onclick = (e) => chay(async () => { gom(); if (!g['Tiêu đề'] && !g['Nội dung'] && g['Danh sách'] === '[]') throw new Error('Ghi chú đang trống'); await luu(g); ket(); dong(); bao('Đã lưu'); if (/^#\/ghichu/.test(location.hash)) G.taiLai(); }, e.target);
      const lt = o.querySelector('#luuTru'); if (lt) lt.onclick = (e) => chay(async () => { gom(); g['Trạng thái'] = g['Trạng thái'] === 'Lưu trữ' ? '' : 'Lưu trữ'; await luu(g); ket(); dong(); bao(g['Trạng thái'] ? 'Đã lưu trữ' : 'Đã đưa ra'); G.taiLai(); }, e.target);
      const xo = o.querySelector('#xoa'); if (xo) xo.onclick = (e) => chay(async () => { if (!(await G.xacNhan('Xóa ghi chú này?', 'Xóa'))) return; g['Trạng thái'] = 'Đã xóa'; await luu(g); ket(); dong(); bao('Đã xóa'); G.taiLai(); }, e.target);
    });
  }
  G.moGhiChu = (laDS) => sua(null, laDS);
  setTimeout(function nhacNhap() { if (!S.u) return setTimeout(nhacNhap, 3000); const nh = layNhap(); if (nh && nh.g && !/^#\/ghichu/.test(location.hash)) bao('✏️ Có ghi chú đang soạn dở · mở Ghi chú để tiếp tục'); }, 4000);
  /* ---------- nhắc: chuông + Hôm nay ---------- */
  const ch = G.dsChuong; if (ch) G.dsChuong = async (...a) => { const out = (await ch(...a)) || []; try { (await cuaToi()).filter(denHan).forEach((g) => out.unshift({ ten: `📝 ${g['Tiêu đề'] || String(g['Nội dung']).slice(0, 40) || 'Ghi chú'}`, phu: (g['Hạn'] < hn() ? 'Quá hạn ' : 'Đến hạn hôm nay ') + G.ngayVN(g['Hạn']).slice(0, 5) + (g['Giờ nhắc'] ? ' ' + g['Giờ nhắc'] : ''), link: 'ghichu/' + g['Mã GC'] })); } catch (e) { /* bỏ qua */ } return out; };
  const hnm = G.manHomNayMoi; if (hnm) G.manHomNayMoi = async (...a) => { const r = await hnm(...a); try { const nd = document.getElementById('noiDung'); const ds = (await cuaToi()).filter(denHan); if (nd && ds.length && !nd.querySelector('.gc-hn')) { const b = document.createElement('a'); b.className = 'the gc-hn'; b.href = '#/ghichu'; b.style.cssText = 'display:block;color:inherit;text-decoration:none';
    b.innerHTML = `<b>📝 Ghi chú đến hạn (${ds.length})</b>${ds.slice(0, 4).map((g) => `<div class="mo">• ${esc(g['Tiêu đề'] || String(g['Nội dung']).slice(0, 50))} · ${G.ngayVN(g['Hạn']).slice(0, 5)}</div>`).join('')}`; const c = nd.querySelector('.chao'); if (c) c.insertAdjacentElement('afterend', b); } } catch (e) { /* bỏ qua */ } return r; };
  /* nhắc đúng giờ khi app đang mở */
  setInterval(async () => { try { if (!S.u) return; const now = API.bayGio().slice(0, 16); const da = API.LS.get('gc_da_nhac', []);
    (await cuaToi()).filter((g) => g['Hạn'] && g['Giờ nhắc'] && g['Trạng thái'] !== 'Lưu trữ' && `${g['Hạn']} ${g['Giờ nhắc']}` <= now && !da.includes(g['Mã GC'] + g['Hạn'] + g['Giờ nhắc'])).forEach((g) => { da.push(g['Mã GC'] + g['Hạn'] + g['Giờ nhắc']); bao('⏰ ' + (g['Tiêu đề'] || 'Ghi chú') + ' đến giờ'); try { new Notification('GreenLog · ' + (g['Tiêu đề'] || 'Ghi chú'), { body: String(g['Nội dung'] || '').slice(0, 100) }); } catch (e) { /* bỏ qua */ } });
    API.LS.set('gc_da_nhac', da.slice(-200)); } catch (e) { /* bỏ qua */ } }, 60000);
})();

/* 30/11: lối vào danh sách Ngày lễ từ màn Lịch (Trưởng bộ phận) */
(function () { const G = window.GL;
  new MutationObserver(() => { if (!/^#\/lich\b/.test(location.hash) || !G.laAnhVu || !G.laAnhVu()) return; const nd = document.getElementById('noiDung'); if (!nd || nd.querySelector('#lkNgayLe')) return;
    nd.insertAdjacentHTML('afterbegin', '<a id="lkNgayLe" class="nut nho" href="#/ngayle" style="margin-bottom:8px;display:inline-block;text-decoration:none">🎌 Danh sách ngày lễ</a>'); }).observe(document.body, { childList: true, subtree: true });
})();
