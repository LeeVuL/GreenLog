/* GreenLog · 05/12 · Thông báo đẩy trên điện thoại (làm lại từ bản 0.4.37, dùng lại Firebase Cloud Messaging của dự án greenlog-516310)
   - Bật trên từng máy (người dùng bấm, máy hỏi quyền). Máy gắn với người đang đăng nhập; đăng xuất thì gỡ.
   - Màn #/thongbao: trạng thái máy này, gửi thử, bật/tắt từng loại, danh sách máy, lịch sử 30 ngày.
   - Không hỏi máy chủ định kỳ: chỉ gọi khi mở màn này, khi bật/tắt, và 1 lần/ngày làm mới mã máy.
   - Cấu hình Firebase dưới đây là định danh công khai của app web (không phải khóa bí mật). */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API) return;
  const { esc } = G; const LS = API.LS; const t = (s) => (G.t ? G.t(s) : s);
  const CAU_HINH = { apiKey: 'AIzaSyAKhjg-XSixYOhU06WRJ5Rm34hOH63ywis', authDomain: 'greenlog-516310.firebaseapp.com', projectId: 'greenlog-516310',
    storageBucket: 'greenlog-516310.firebasestorage.app', messagingSenderId: '986289485311', appId: '1:986289485311:web:2e464ac0c1b0a54f3b63ca' };
  const VAPID = 'BLIRkjko3oC4BPx5HEdKCY110BwMnaDVBc_upTlbMd4Gskt-knILApTCqV3whCJSfu0NZBY-RVR_jS5eMpU1RSc';
  const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const ua = navigator.userAgent;
  const laIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const laApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const coHoTro = () => 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
  const quyen = () => (coHoTro() ? Notification.permission : 'khong');
  const homNay = () => new Date().toISOString().slice(0, 10);
  const nenTang = () => (laIOS ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'Khác') + (laApp() ? ' · app' : ' · trình duyệt');
  const trinhDuyet = () => (/Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : 'Khác');
  const maMay = () => { let m = LS.get('tb_may', ''); if (!m) { m = 'M' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); LS.set('tb_may', m); } return m; };
  const tenToi = () => (G.S && G.S.u ? G.S.u.ten : '');
  const dangNhan = () => quyen() === 'granted' && LS.get('tb_nguoi', '') === tenToi() && !!LS.get('tb_token', '');

  /* ---------- đăng ký với Firebase + máy chủ ---------- */
  let FBM = null;
  async function fb() {
    if (FBM) return FBM;
    const reg = await navigator.serviceWorker.ready;
    const { initializeApp, getApps } = await import(FB + 'firebase-app.js');
    const m = await import(FB + 'firebase-messaging.js');
    const app = getApps()[0] || initializeApp(CAU_HINH);
    FBM = { reg, msg: m.getMessaging(app), getToken: m.getToken, deleteToken: m.deleteToken }; return FBM;
  }
  async function dangKy() {
    const f = await fb(); const ma = await f.getToken(f.msg, { vapidKey: VAPID, serviceWorkerRegistration: f.reg });
    if (!ma) throw new Error(t('Không lấy được mã thiết bị'));
    const r = await API.goi('push.dangKy', { fcm: ma, may: maMay(), nenTang: nenTang(), trinhDuyet: trinhDuyet(), imLang: true });
    LS.set('tb_token', ma); LS.set('tb_nguoi', tenToi()); LS.set('tb_ngay', homNay()); return r;
  }
  async function huy(xoaMa) {
    const tk = LS.get('tb_token', '');
    try { await Promise.race([API.goi('push.huy', { may: maMay(), fcm: tk, imLang: true }), new Promise((ok) => setTimeout(ok, 3000))]); } catch (e) { /* mất mạng: máy chủ sẽ chuyển máy khi người khác đăng ký */ }
    if (xoaMa && tk) { try { const f = await fb(); await f.deleteToken(f.msg); } catch (e) { /* */ } }
    LS.set('tb_token', ''); LS.set('tb_nguoi', ''); LS.set('tb_ngay', '');
  }
  async function batTrenMay() {
    if (!coHoTro()) throw new Error(laIOS && !laApp() ? t('Trên iPhone cần mở GreenLog từ biểu tượng ngoài màn hình chính (Chia sẻ → Thêm vào MH chính).') : t('Trình duyệt này không hỗ trợ thông báo đẩy.'));
    const q = await Notification.requestPermission();
    if (q !== 'granted') throw new Error(q === 'denied' ? t('Thông báo đang bị chặn. Mở cài đặt của trình duyệt/điện thoại, cho phép thông báo cho GreenLog rồi thử lại.') : t('Chưa cho phép thông báo.'));
    LS.set('push_hoan', 0); return dangKy();
  }
  G.batThongBao = () => G.chay(async () => { await batTrenMay(); G.bao(t('Đã bật thông báo trên máy này')); an(); });

  /* làm mới mã máy 1 lần/ngày (mã có thể đổi); người khác đăng nhập máy này → máy chuyển sang người đó */
  async function tuLamMoi() {
    if (API.thu() || !tenToi() || quyen() !== 'granted') return;
    const doiNguoi = LS.get('tb_nguoi', '') && LS.get('tb_nguoi', '') !== tenToi();
    const tat = LS.get('tb_tat_' + tenToi(), false); if (tat) return; // người này đã tự tắt trên máy này
    let canLai = false; try { canLai = !!(await swHoi('canDangKyLai')); } catch (e) { /* */ }
    if (doiNguoi || canLai || !LS.get('tb_token', '') || LS.get('tb_ngay', '') !== homNay()) await dangKy().catch((e) => console.warn('push', e));
  }
  const swHoi = (k) => new Promise((ok) => { try { const r = indexedDB.open('gl-tb', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => { try { const tx = r.result.transaction('kv', 'readwrite'); const st = tx.objectStore('kv'); const g = st.get(k); g.onsuccess = () => { if (g.result) st.put(0, k); ok(g.result); }; g.onerror = () => ok(0); } catch (e) { ok(0); } }; r.onerror = () => ok(0); } catch (e) { ok(0); } });

  /* ---------- dải nhắc bật (giống 0.4.37) ---------- */
  function an() { const b = document.getElementById('dai-tb'); if (b) b.remove(); }
  function hienDai(noiDung, nut) {
    an(); const b = document.createElement('div'); b.id = 'dai-tb';
    b.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(74px + env(safe-area-inset-bottom));z-index:60;background:#1f6f43;color:#fff;border-radius:14px;padding:12px 14px;box-shadow:0 6px 20px rgba(0,0,0,.25);display:flex;gap:10px;align-items:center;font-size:15px;max-width:560px;margin:0 auto';
    b.innerHTML = `<span style="font-size:22px">🔔</span><span style="flex:1">${noiDung}</span>${nut || ''}<button id="tb-sau" style="background:transparent;border:0;color:#d7f0e0;font-size:14px">${t('Để sau')}</button>`;
    document.body.appendChild(b);
    b.querySelector('#tb-sau').onclick = () => { LS.set('push_hoan', Date.now() + 3 * 864e5); an(); };
    return b;
  }
  async function moiBat() {
    if (API.thu() || !tenToi() || LS.get('tb_tat_' + tenToi(), false) || Date.now() < (LS.get('push_hoan', 0) || 0)) return;
    if (!coHoTro()) { if (laIOS && !laApp()) hienDai(t('Muốn điện thoại reo khi có việc mới: bấm nút Chia sẻ của Safari → “Thêm vào MH chính”, rồi mở GreenLog từ biểu tượng đó.')); return; }
    if (quyen() !== 'default') return;
    const b = hienDai(t('Bật thông báo để điện thoại reo khi có phiếu mới, phiếu khẩn, nhắc điểm danh — kể cả khi không mở app.'), `<button id="tb-bat" style="background:#fff;color:#1f6f43;border:0;border-radius:10px;padding:8px 14px;font-weight:700">${t('Bật')}</button>`);
    b.querySelector('#tb-bat').onclick = G.batThongBao;
  }

  /* ---------- tin nhắn từ service worker ---------- */
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => {
    const m = e.data || {};
    if (m.glTB === 'moi' && G.demChuong) G.demChuong();
    if (m.glTB === 'mo') location.hash = '#/' + (m.link || 'thongbao');
  });
  const baoSW = async (msg) => { try { const r = await navigator.serviceWorker.ready; (r.active || navigator.serviceWorker.controller).postMessage(msg); } catch (e) { /* */ } };
  const docHet = () => { LS.set('tb_xem_' + tenToi(), API.bayGio()); baoSW({ glTB: 'docHet' }); };

  /* ---------- đăng xuất: gỡ máy khỏi người này ---------- */
  const ra0 = G.dangXuat;
  if (ra0) G.dangXuat = async (...a) => { if (!API.thu() && LS.get('tb_token', '')) { G.bao(t('Đang gỡ thông báo khỏi máy này…')); await huy(true); baoSW({ glTB: 'docHet' }); } return ra0(...a); };

  /* ---------- màn Cài đặt & lịch sử thông báo ---------- */
  const TRO_GIUP = () => (laIOS
    ? `<b>iPhone/iPad</b> (iOS 16.4 trở lên): mở GreenLog từ biểu tượng ngoài màn hình chính (Safari → Chia sẻ → Thêm vào MH chính). Âm thanh, màn hình khóa, biểu ngữ, số trên biểu tượng: <i>Cài đặt → Thông báo → GreenLog</i>. Chế độ Tập trung/Không làm phiền sẽ chặn tiếng.`
    : `<b>Android</b>: dùng Chrome. Âm thanh, màn hình khóa, nổi trên màn hình: giữ lâu thông báo GreenLog → <i>Cài đặt</i>, hoặc <i>Cài đặt máy → Ứng dụng → Chrome → Thông báo → leevul.github.io</i>. Một số máy (Xiaomi, Oppo, Vivo, Samsung) cần cho Chrome “chạy nền / không tối ưu pin” để nhận khi tắt màn hình.`);
  const tenLoai = { thu: 'Thử' };
  const DS_LOAI = [['phieu', 'Phiếu giao việc'], ['diemdanh', 'Điểm danh'], ['nhacviec', 'Nhắc việc trong ngày'], ['duyet', 'Việc chờ duyệt, báo xong'], ['canhbao', 'Cảnh báo (dịch hại, pha thuốc, cây bất thường…)'], ['sukien', 'Sự kiện'], ['baocao', 'Báo cáo tổng hợp'], ['khac', 'Tin khác']];
  DS_LOAI.forEach(([k, v]) => { tenLoai[k] = v; });

  G.man.thongbao = { ten: 'Thông báo', bt: '🔔', nhom: 'Cài đặt', ph: () => !!tenToi(), fn: async () => {
    const m = G.khung('Thông báo trên điện thoại', 'Cài đặt, gửi thử, lịch sử', '#/them');
    if (API.thu()) { m.innerHTML = G.trong('Chế độ chạy thử không gửi thông báo đẩy. Đăng nhập tài khoản thật để bật.'); return; }
    m.innerHTML = '<div class="the"><p class="mo">Đang tải…</p></div>';
    const [cd, ls] = await Promise.all([API.goi('push.caiDat', {}).catch((e) => ({ loi: e.message })), API.goi('push.lichSu', {}).catch(() => [])]);
    const q = quyen(); const nhan = dangNhan(); const tatMay = LS.get('tb_tat_' + tenToi(), false);
    const trangThai = !coHoTro() ? (laIOS && !laApp() ? '⚠️ Cần mở từ biểu tượng ngoài màn hình chính' : '⚠️ Trình duyệt này không hỗ trợ')
      : q === 'denied' ? '⛔ Đang bị chặn trong cài đặt máy' : nhan ? '✅ Máy này đang nhận thông báo' : q === 'granted' ? '◻️ Đã cho phép, chưa đăng ký với GreenLog' : '◻️ Chưa bật';
    const xem = LS.get('tb_xem_' + tenToi(), '');
    const coBadge = 'setAppBadge' in navigator;
    m.innerHTML = `<div class="the"><h2 style="margin-top:0">📱 Máy này</h2><p style="margin:0 0 4px"><b>${trangThai}</b></p>
        <p class="mo" style="margin:0 0 10px">${esc(nenTang())} · ${esc(trinhDuyet())} · số trên biểu tượng: ${coBadge ? 'có hỗ trợ' : 'máy không hỗ trợ (Android hiện chấm thông báo)'}</p>
        <div class="nhom-nut">${nhan ? '<button class="nut" id="tbTat">Tắt trên máy này</button>' : '<button class="nut chinh" id="tbBat">🔔 Bật trên máy này</button>'}
        <button class="nut" id="tbThu">📨 Gửi thông báo thử</button></div><p class="mo" id="tbKq" style="margin:8px 0 0"></p></div>
      <div class="the" id="lkThe"><h2 style="margin-top:0">💬 Nhận qua Zalo, Telegram</h2><p class="mo" id="lkTT">Đang kiểm tra…</p>
        <div class="nhom-nut"><button class="nut chinh" id="lkBat">🔗 Liên kết Zalo / Telegram</button></div><div id="lkKq" style="margin-top:8px"></div></div>
      <div class="the"><h2 style="margin-top:0">Loại thông báo nhận</h2><p class="mo" style="margin:0 0 8px">Tắt loại nào thì điện thoại không reo loại đó (vẫn lưu trong lịch sử). Tin <b>Khẩn cấp</b> luôn gửi.</p>
        ${cd.loi ? `<p class="mo">⚠️ ${esc(cd.loi)}</p>` : (cd.loai || []).map((l) => `<label class="hang" style="gap:10px;padding:6px 0"><input type="checkbox" data-loai="${esc(l.ma)}" ${(cd.tat || []).includes(l.ma) ? '' : 'checked'}> <span>${esc(l.ten)}</span></label>`).join('')}</div>
      <div class="the"><h2 style="margin-top:0">Máy đang nhận (${(cd.may || []).length})</h2>${(cd.may || []).length ? `<div class="ds">${cd.may.map((x) => `<div class="muc"><div class="gian"><b>${esc(x.nenTang || 'Máy')} · ${esc(x.trinhDuyet || '')}${x.may === maMay() ? ' · <span style="color:var(--xanh)">máy này</span>' : ''}</b><div class="mo">Bật từ ${esc(String(x.tu || '').slice(0, 16))} · lần cuối ${esc(String(x.cuoi || '').slice(0, 16))}</div></div><button class="nut nho" data-go="${esc(x.may)}">Gỡ</button></div>`).join('')}</div>` : '<p class="mo">Chưa có máy nào.</p>'}</div>
      <div class="the"><h2 style="margin-top:0">🕘 Lịch sử 30 ngày</h2>${ls.length ? `<div class="ds">${ls.map((x) => `<a class="muc" ${x.link ? `href="#/${esc(x.link)}"` : ''} style="color:inherit;text-decoration:none${xem && String(x.luc) <= xem ? '' : ';background:var(--nen2,#eef6ea)'}"><div class="gian"><b>${x.khan ? '🚨 ' : ''}${esc(String(x.noiDung || '').split('\n')[0])}</b><div class="mo">${esc(String(x.luc).slice(11, 16))} ${G.ngayVN ? esc(G.ngayVN(String(x.luc).slice(0, 10))) : ''} · ${esc(tenLoai[x.loai] || x.loai || '')}</div></div>${x.link ? '›' : ''}</a>`).join('')}</div>` : G.trong('Chưa có thông báo nào trong 30 ngày.')}</div>
      <details class="the"><summary><b>Không nghe tiếng / không thấy trên màn hình khóa?</b></summary><p class="mo" style="margin-top:8px">${TRO_GIUP()}</p></details>`;
    docHet();
    /* 18/12: liên kết Zalo/Telegram bằng mã 6 số (không cần Trưởng bộ phận chạy gì trên máy chủ) */
    const lkTT = m.querySelector('#lkTT'); const ttChu = (x) => `Zalo: <b>${x.zalo ? '✅ đã liên kết' : 'chưa'}</b> · Telegram: <b>${x.tele ? '✅ đã liên kết' : 'chưa'}</b>`;
    API.goi('lienKet.tt', {}).then((x) => { lkTT.innerHTML = ttChu(x); }).catch((e) => { lkTT.textContent = '⚠️ ' + e.message; });
    m.querySelector('#lkBat').onclick = (e) => G.chay(async () => { const kq2 = m.querySelector('#lkKq'); const x = await API.goi('lienKet.ma', {});
      kq2.innerHTML = `<div class="the" style="background:var(--nen2,#f3f6f3)"><p style="margin:0 0 6px">Trong 1 phút rưỡi, nhắn mã này cho bot:</p><div style="font-size:34px;font-weight:800;letter-spacing:6px">${esc(x.ma)}</div>
        <p class="mo" style="margin:6px 0 0">• Zalo: tìm <b>Bot GreenLogMVP</b>, nhắn đúng mã.${x.teleBot ? `<br>• Telegram: <a href="https://t.me/${esc(x.teleBot)}?start=1" target="_blank" rel="noopener">@${esc(x.teleBot)}</a>, nhắn đúng mã.` : ''}<br>Giữ màn hình này mở, đừng thoát app.</p><p class="mo" id="lkCho">⏳ Đang chờ tin nhắn…</p></div>`;
      try { navigator.clipboard && navigator.clipboard.writeText(x.ma); } catch (er) { /* bỏ qua */ }
      const r = await API.goi('lienKet.cho', {}); lkTT.innerHTML = ttChu(r);
      kq2.innerHTML = r.ok ? `<p>✅ Đã liên kết <b>${esc(r.kenh)}</b>. Bot đã nhắn xác nhận cho anh/chị.</p>` : '<p>⚠️ Chưa nhận được mã. Bấm Liên kết để lấy mã mới rồi nhắn lại ngay.</p>'; }, e.target);
    const kq = m.querySelector('#tbKq');
    const bat = m.querySelector('#tbBat'); if (bat) bat.onclick = (e) => G.chay(async () => { LS.set('tb_tat_' + tenToi(), false); await batTrenMay(); G.bao(t('Đã bật thông báo trên máy này')); an(); G.taiLai(); }, e.target);
    const tat = m.querySelector('#tbTat'); if (tat) tat.onclick = (e) => G.chay(async () => { await huy(true); LS.set('tb_tat_' + tenToi(), true); G.bao(t('Đã tắt thông báo trên máy này')); G.taiLai(); }, e.target);
    m.querySelector('#tbThu').onclick = (e) => G.chay(async () => {
      if (!nhan && coHoTro() && q !== 'denied') { LS.set('tb_tat_' + tenToi(), false); await batTrenMay(); }
      kq.textContent = 'Đang gửi…'; const r = await API.goi('push.thu', {});
      kq.innerHTML = r.ok ? `✅ Máy chủ đã gửi tới ${r.thanhCong}/${r.soMay} máy. Chờ vài giây, điện thoại phải reo và hiện thông báo. Thử thêm khi <b>khóa màn hình</b> và khi <b>đã tắt app</b>.`
        : `⚠️ Chưa gửi được: ${esc(r.loi || 'không rõ lỗi')}`;
    }, e.target);
    m.querySelectorAll('[data-loai]').forEach((c) => { c.onchange = () => G.chay(async () => {
      const tatDs = [...m.querySelectorAll('[data-loai]')].filter((x) => !x.checked).map((x) => x.dataset.loai);
      await API.goi('push.caiDat', { tat: tatDs }); G.bao(c.checked ? t('Đã bật loại này') : t('Đã tắt loại này')); }); });
    m.querySelectorAll('[data-go]').forEach((b) => { b.onclick = (e) => G.chay(async () => {
      if (!(await G.xacNhan('Gỡ máy này? Máy đó sẽ không nhận thông báo cho đến khi bật lại.', 'Gỡ'))) return;
      await API.goi('push.huy', { may: b.dataset.go }); if (b.dataset.go === maMay()) { LS.set('tb_token', ''); LS.set('tb_nguoi', ''); LS.set('tb_tat_' + tenToi(), true); }
      G.bao(t('Đã gỡ')); G.taiLai(); }, e.target); });
  } };

  /* lối vào: thẻ trong Cài đặt + dòng cuối hộp chuông */
  const cd0 = G.theCaiDat;
  G.theCaiDat = () => (cd0 ? cd0() : '') + `<a class="the" href="#/thongbao" style="display:block;color:inherit;text-decoration:none"><h2 style="margin:0">🔔 Thông báo trên điện thoại ›</h2><p class="mo" style="margin:4px 0 0">${dangNhan() ? 'Máy này đang nhận' : 'Chưa bật trên máy này'} · gửi thử · chọn loại · lịch sử</p></a>`;
  const ch0 = G.moChuong;
  if (ch0) G.moChuong = async (...a) => { const r = await ch0(...a);
    const than = [...document.querySelectorAll('.lop-phu .hop-than')].pop();
    if (than && !than.querySelector('.tb-loi-vao')) { const a2 = G.h(`<a class="tb-loi-vao mo" href="#/thongbao" style="display:block;text-align:center;margin-top:12px">🔔 ${dangNhan() ? 'Lịch sử & cài đặt thông báo' : 'Bật thông báo trên điện thoại'} ›</a>`); a2.onclick = () => { const x = than.closest('.lop-phu'); if (x) x.remove(); }; than.appendChild(a2); }
    return r; };

  /* khởi động: chờ đăng nhập xong */
  let lan = 0; const doi = setInterval(() => { lan++; if (tenToi()) { clearInterval(doi); setTimeout(() => { tuLamMoi().then(moiBat).catch(() => {}); }, 2500); } else if (lan > 120) clearInterval(doi); }, 1000);
})();
