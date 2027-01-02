/* GreenLog service worker: giữ vỏ app để mở nhanh, dữ liệu luôn lấy mới */
const BAN = 'greenlog-v0.29.2'; const ANH = 'greenlog-anh'; const CHIASE = 'greenlog-chiase';
const VO = ['./', 'index.html', 'js/sb-cot.js', 'js/sb.js', 'css/app.css', 'js/config.js', 'js/api.js', 'js/core.js', 'js/icons.js', 'js/icons-v04.js', 'js/v03-nen.js', 'js/app.js', 'js/m-noibo.js', 'js/m-nghiepvu.js', 'js/m-kehoach.js', 'js/m-quanly.js', 'js/v03-viec.js', 'js/v03-them.js', 'js/menu.js', 'css/v04.css', 'js/v04-nen.js', 'js/v04-tongquan.js', 'js/v04-viec.js', 'js/v04-cay.js', 'js/v04-hop.js', 'js/v04-hopdx.js', 'js/v04-khtuan.js', 'js/v04-ngay.js', 'js/v04-ca.js', 'js/v04-nhap.js', 'js/v04-cum.js', 'js/v042-nen.js', 'js/v042-ca.js', 'js/v042-may.js', 'js/v042-xuat.js', 'js/v042-baocao.js', 'js/v042-nguoi.js', 'js/v042-link.js', 'js/v043-daungay.js', 'js/v043-may.js', 'js/v043-cay.js', 'js/v043-dot.js', 'js/v044.js', 'js/v043-phap.js', 'js/v046.js', 'js/v046-sopnt.js', 'js/v047.js', 'js/v047-mam.js', 'js/v047-nam.js', 'js/v048.js', 'js/v048-mam.js', 'js/v049-cdb.js', 'js/v049.js', 'js/v0410.js', 'js/v0411-sau.js', 'js/v0411.js', 'js/v0412-nt.js', 'js/v0413.js', 'js/v0416-gc.js', 'js/v0417.js', 'js/v049-mo.js', 'js/v042-huongdan.js', 'l.html', 'js/tonghop-ngay.js', 'js/v04-hoso.js', 'js/v04-daotao.js', 'js/v04-sopmau.js', 'js/v04-racthat.js', 'js/v04-anhdm.js', 'data/anh-thu.json', 'slides/sop-phun-01.html', 'js/lib/jszip.min.js', 'js/v04-baocao.js', 'js/thongbao.js', 'js/v05-nc.js', 'js/v07-lichsu.js', 'js/v08-kubota.js', 'js/v09-thietbi.js', 'js/v10-chomuon.js', 'js/v11-nuoc.js', 'js/v12-sua.js', 'js/v14-canhbao.js', 'js/v15-congthuc.js', 'js/v152-doichieu.js', 'js/v16-phun.js', 'js/v162-suaphieu.js', 'js/v18-loc.js', 'js/v18-tbp.js', 'js/v18-tuan.js', 'js/v18-nhap.js', 'js/v19-ctv.js', 'js/v19-chuyen.js', 'js/v20-hoptuan.js', 'js/v21-laplai.js', 'js/v21-vtkhac.js', 'js/v21-tqdk.js', 'js/v23-bolot.js', 'js/v23-giucuon.js', 'js/v24-tuan.js', 'js/v25-khachden.js', 'js/v26-totruong.js', 'js/v26-nghe.js', 'js/icons-v26.js', 'js/v27-phieuanh.js', 'js/v28-mucdich.js', 'js/v29-thayca.js', 'js/v30-bangiao.js', 'js/v31-ktbien.js', 'js/v32-ca.js', 'js/i18n-en.js', 'img/hoso/mvp.svg', 'img/may/sandman.jpg', 'img/may/hbarber.jpg', 'img/may/kubota.jpg', 'img/hoso/pqc.svg', 'js/demo-data.json',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon-32.png', 'icons/favicon-64.png', 'icons/icon-180.png', 'icons/GreenLog_Logo_Ngang.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(BAN).then((c) => c.addAll(VO))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== BAN && k !== ANH && k !== CHIASE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  /* 0.19: ảnh thu nhỏ Google Drive (sz=w320) → lưu đệm, mở lại không tải lại; giữ tối đa ~800 ảnh */
  if (e.request.method === 'GET' && /(^|\.)(drive\.google\.com|googleusercontent\.com)$/.test(u.hostname) && /sz=w3\d\d|=w3\d\d/.test(u.href)) {
    e.respondWith(caches.open(ANH).then(async (c) => { const co = await c.match(e.request); if (co) return co;
      const r = await fetch(e.request); if (r && (r.ok || r.type === 'opaque')) { c.put(e.request, r.clone()); c.keys().then((ks) => { if (ks.length > 800) ks.slice(0, ks.length - 800).forEach((k) => c.delete(k)); }); } return r; }).catch(() => fetch(e.request)));
    return;
  }
  /* 0.27.0: thư viện ảnh → Chia sẻ → GreenLog: giữ ảnh, mở màn Tạo phiếu từ ảnh */
  if (e.request.method === 'POST' && u.origin === location.origin && /\/chia-se-phieu$/.test(u.pathname)) {
    e.respondWith((async () => { try { const fd = await e.request.formData(); const f = fd.getAll('anh').find((x) => x && x.size);
      if (f) await (await caches.open(CHIASE)).put(new URL('chiase/phieu', self.registration.scope).href, new Response(f, { headers: { 'Content-Type': f.type || 'image/jpeg' } })); } catch (er) { /* bỏ qua */ }
      return Response.redirect(new URL('./#/phieuanh/chiase', self.registration.scope).href, 303); })());
    return;
  }
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // mạng trước, mất mạng thì dùng bản đã lưu
  e.respondWith(fetch(e.request.mode === 'navigate' ? e.request : new Request(e.request, { cache: 'no-cache' })).then((r) => { const c = r.clone(); caches.open(BAN).then((ca) => ca.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request)));
});

/* ===== 05/12: thông báo đẩy (Firebase Cloud Messaging gửi dữ liệu, máy tự hiện thông báo) =====
   - Hiện banner/màn hình khóa/âm thanh theo cài đặt của điện thoại (không tự tắt tiếng).
   - Đếm tin chưa đọc → số trên biểu tượng app (máy hỗ trợ). Bấm thông báo → mở đúng màn việc. */
const TB_DB = () => new Promise((ok, loi) => { const r = indexedDB.open('gl-tb', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => loi(r.error); });
const tbLay = async (k, md) => { try { const db = await TB_DB(); return await new Promise((ok) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result === undefined ? md : q.result); q.onerror = () => ok(md); }); } catch (e) { return md; } };
const tbDat = async (k, v) => { try { const db = await TB_DB(); await new Promise((ok) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = ok; t.onerror = ok; }); } catch (e) { /* */ } };
const tbSo = async (n) => { n = Math.max(0, n); await tbDat('chuaDoc', n); try { if (self.navigator.setAppBadge) await Promise.race([n > 0 ? self.navigator.setAppBadge(n) : self.navigator.clearAppBadge(), new Promise((ok) => setTimeout(ok, 1500))]); } catch (e) { /* máy không hỗ trợ */ } };
self.addEventListener('push', (e) => {
  let d = {}; try { const j = e.data ? e.data.json() : {}; d = j.data || j; } catch (er) { d = { noiDung: e.data ? e.data.text() : '' }; }
  const khan = d.khan === '1'; const ma = d.ma || ('tb' + Date.now());
  e.waitUntil((async () => {
    const daCo = await tbLay('daHien', []); if (d.ma && daCo.includes(d.ma)) return; // một tin chỉ hiện một lần
    await tbDat('daHien', daCo.concat(ma).slice(-100));
    const n = (await tbLay('chuaDoc', 0)) + 1;
    await self.registration.showNotification(d.tieuDe || 'GreenLog', {
      body: d.noiDung || 'Có cập nhật mới', icon: 'icons/icon-192.png', badge: 'icons/favicon-64.png', tag: ma, renotify: true,
      requireInteraction: khan, silent: false, timestamp: Date.now(),
      vibrate: khan ? [400, 150, 400, 150, 400, 150, 800] : [200, 100, 200], data: { link: d.link || '', ma, loai: d.loai || '' } });
    await tbSo(n);
    (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).forEach((c) => c.postMessage({ glTB: 'moi', ma, so: n }));
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const dl = e.notification.data || {};
  const url = new URL('./' + (dl.link ? '#/' + dl.link : ''), self.registration.scope).href;
  e.waitUntil((async () => {
    await tbSo((await tbLay('chuaDoc', 1)) - 1);
    const ds = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const c = ds.find((x) => x.url.startsWith(self.registration.scope));
    if (c) { c.postMessage({ glTB: 'mo', link: dl.link || '', ma: dl.ma }); try { await c.focus(); } catch (er) { /* */ } return; }
    await self.clients.openWindow(url);
  })());
});
/* app báo đã xem hết / số chưa đọc mới */
self.addEventListener('message', (e) => { const m = e.data || {}; if (m.glTB === 'docHet') e.waitUntil((async () => { await tbSo(0); (await self.registration.getNotifications()).forEach((x) => x.close()); })()); if (m.glTB === 'so') e.waitUntil(tbSo(+m.so || 0)); });
/* trình duyệt đổi mã nhận tin → báo app đăng ký lại khi mở */
self.addEventListener('pushsubscriptionchange', () => tbDat('canDangKyLai', 1));
