/* GreenLog 0.4.37 · Thông báo reo trên điện thoại (Firebase Cloud Messaging)
   - Lần đầu: hiện dải "Bật thông báo" → người dùng bấm → điện thoại hỏi quyền → lưu mã máy lên máy chủ.
   - Đã cho phép: mỗi ngày tự gửi lại mã máy (mã có thể đổi).
   - iPhone: chỉ nhận được khi app đã "Thêm vào màn hình chính" (iOS 16.4 trở lên). */
(function () {
  const G = window.GL; const API = window.GL_API; if (!G || !API) return;
  const CAU_HINH = { apiKey: 'AIzaSyAKhjg-XSixYOhU06WRJ5Rm34hOH63ywis', authDomain: 'greenlog-516310.firebaseapp.com', projectId: 'greenlog-516310',
    storageBucket: 'greenlog-516310.firebasestorage.app', messagingSenderId: '986289485311', appId: '1:986289485311:web:2e464ac0c1b0a54f3b63ca' };
  const VAPID = 'BLIRkjko3oC4BPx5HEdKCY110BwMnaDVBc_upTlbMd4Gskt-knILApTCqV3whCJSfu0NZBY-RVR_jS5eMpU1RSc';
  const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const LS = API.LS; const t = (s) => (G.t ? G.t(s) : s);
  const coHoTro = () => 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
  const laIOS = /iPhone|iPad|iPod/.test(navigator.userAgent); const laApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const homNay = () => new Date().toISOString().slice(0, 10);

  async function layMa() {
    const reg = await navigator.serviceWorker.ready;
    const { initializeApp, getApps } = await import(FB + 'firebase-app.js');
    const { getMessaging, getToken } = await import(FB + 'firebase-messaging.js');
    const app = getApps()[0] || initializeApp(CAU_HINH);
    return getToken(getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: reg });
  }
  async function dangKy(thu) {
    const ma = await layMa(); if (!ma) throw new Error(t('Không lấy được mã thiết bị'));
    await API.goi('push.dangKy', { token: ma, imLang: true }); LS.set('push_ngay', homNay()); LS.set('push_ma', ma);
    if (thu) await API.goi('push.thu', { imLang: true }).catch(() => null);
  }
  function an() { const b = document.getElementById('dai-tb'); if (b) b.remove(); }
  function hienDai(noiDung, nut) {
    an(); const b = document.createElement('div'); b.id = 'dai-tb';
    b.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(74px + env(safe-area-inset-bottom));z-index:60;background:#1f6f43;color:#fff;border-radius:14px;padding:12px 14px;box-shadow:0 6px 20px rgba(0,0,0,.25);display:flex;gap:10px;align-items:center;font-size:15px';
    b.innerHTML = `<span style="font-size:22px">🔔</span><span style="flex:1">${noiDung}</span>${nut || ''}<button id="tb-sau" style="background:transparent;border:0;color:#d7f0e0;font-size:14px">${t('Để sau')}</button>`;
    document.body.appendChild(b);
    b.querySelector('#tb-sau').onclick = () => { LS.set('push_hoan', Date.now() + 3 * 864e5); an(); };
    return b;
  }
  async function batDau() {
    if (API.thu() || !G.S || !G.S.u) return;
    if (!coHoTro()) {
      if (laIOS && !laApp && Date.now() > (LS.get('push_hoan', 0) || 0)) hienDai(t('Muốn điện thoại reo khi có việc mới: bấm nút Chia sẻ của Safari → "Thêm vào Màn hình chính", rồi mở GreenLog từ biểu tượng đó.'));
      return;
    }
    if (Notification.permission === 'granted') { if (LS.get('push_ngay', '') !== homNay()) dangKy(false).catch((e) => console.warn('push', e)); return; }
    if (Notification.permission === 'denied' || Date.now() < (LS.get('push_hoan', 0) || 0)) return;
    const b = hienDai(t('Bật thông báo để điện thoại reo khi có việc mới, phiếu khẩn, nhắc điểm danh.'), `<button id="tb-bat" style="background:#fff;color:#1f6f43;border:0;border-radius:10px;padding:8px 14px;font-weight:700">${t('Bật')}</button>`);
    b.querySelector('#tb-bat').onclick = async () => {
      try { const q = await Notification.requestPermission(); if (q !== 'granted') { an(); G.bao(t('Chưa cho phép thông báo. Có thể bật lại trong cài đặt trình duyệt.'), true); return; }
        an(); G.bao(t('Đang bật thông báo…')); await dangKy(true); G.bao(t('Đã bật thông báo. Máy sẽ reo khi có việc mới.'));
      } catch (e) { G.bao('⚠️ ' + t('Chưa bật được thông báo') + ': ' + (e.message || e), true); }
    };
  }
  G.batThongBao = () => { LS.set('push_hoan', 0); LS.set('push_ngay', ''); batDau(); };
  let lan = 0; const doi = setInterval(() => { lan++; if (G.S && G.S.u) { clearInterval(doi); setTimeout(batDau, 2500); } else if (lan > 120) clearInterval(doi); }, 1000);
})();
