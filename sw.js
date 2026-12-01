/* GreenLog service worker: giữ vỏ app để mở nhanh, dữ liệu luôn lấy mới */
const BAN = 'greenlog-v0.4.37';
const VO = ['./', 'index.html', 'css/app.css', 'js/config.js', 'js/api.js', 'js/core.js', 'js/icons.js', 'js/icons-v04.js', 'js/v03-nen.js', 'js/app.js', 'js/m-noibo.js', 'js/m-nghiepvu.js', 'js/m-kehoach.js', 'js/m-quanly.js', 'js/v03-viec.js', 'js/v03-them.js', 'js/menu.js', 'css/v04.css', 'js/v04-nen.js', 'js/v04-tongquan.js', 'js/v04-viec.js', 'js/v04-cay.js', 'js/v04-hop.js', 'js/v04-hopdx.js', 'js/v04-khtuan.js', 'js/v04-ngay.js', 'js/v04-ca.js', 'js/v04-nhap.js', 'js/v04-cum.js', 'js/v042-nen.js', 'js/v042-ca.js', 'js/v042-may.js', 'js/v042-xuat.js', 'js/v042-baocao.js', 'js/v042-nguoi.js', 'js/v042-link.js', 'js/v043-daungay.js', 'js/v043-may.js', 'js/v043-cay.js', 'js/v043-dot.js', 'js/v044.js', 'js/v043-phap.js', 'js/v046.js', 'js/v046-sopnt.js', 'js/v047.js', 'js/v047-mam.js', 'js/v047-nam.js', 'js/v048.js', 'js/v048-mam.js', 'js/v049-cdb.js', 'js/v049.js', 'js/v0410.js', 'js/v0411-sau.js', 'js/v0411.js', 'js/v0412-nt.js', 'js/v0413.js', 'js/v0416-gc.js', 'js/v0417.js', 'js/v049-mo.js', 'js/v042-huongdan.js', 'l.html', 'js/v04-hoso.js', 'js/v04-daotao.js', 'js/v04-sopmau.js', 'js/v04-racthat.js', 'js/v04-anhdm.js', 'data/anh-thu.json', 'slides/sop-phun-01.html', 'js/lib/jszip.min.js', 'js/v04-baocao.js', 'js/thongbao.js', 'js/i18n-en.js', 'img/hoso/mvp.svg', 'img/may/sandman.jpg', 'img/may/hbarber.jpg', 'img/may/kubota.jpg', 'img/hoso/pqc.svg', 'js/demo-data.json',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon-32.png', 'icons/favicon-64.png', 'icons/icon-180.png', 'icons/GreenLog_Logo_Ngang.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(BAN).then((c) => c.addAll(VO))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== BAN).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // mạng trước, mất mạng thì dùng bản đã lưu
  e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(BAN).then((ca) => ca.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request)));
});

/* 01/12: thông báo reo khi có việc mới (Firebase Cloud Messaging gửi dữ liệu, máy tự hiện thông báo) */
self.addEventListener('push', (e) => {
  let d = {}; try { const j = e.data ? e.data.json() : {}; d = j.data || j; } catch (er) { d = { noiDung: e.data ? e.data.text() : '' }; }
  const khan = d.khan === '1';
  e.waitUntil(self.registration.showNotification(d.tieuDe || 'GreenLog', {
    body: d.noiDung || 'Có cập nhật mới', icon: 'icons/icon-192.png', badge: 'icons/favicon-64.png',
    tag: khan ? 'gl-khan-' + Date.now() : 'gl-' + Date.now(), renotify: true, requireInteraction: khan, silent: false,
    vibrate: khan ? [400, 150, 400, 150, 400, 150, 800] : [200, 100, 200], data: { url: d.url || './' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const url = new URL((e.notification.data && e.notification.data.url) || './', self.location.href).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ds) => {
    const c = ds.find((x) => x.url.split('#')[0] === url.split('#')[0]); if (c) { c.focus(); return c.navigate ? c.navigate(url) : null; }
    return self.clients.openWindow(url);
  }));
});
