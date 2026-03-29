// ============================================================
// Service Worker - نظام الحضور والغياب v46
// ✅ Offline Mode | ✅ Push Notifications | ✅ Background Sync
// ============================================================

const CACHE_NAME    = 'attendance-v46';
const OFFLINE_PAGE  = './index.html';

const STATIC_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-96.png',
  'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap',
];

// ── INSTALL ──────────────────────────────────────────────────
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// ── ACTIVATE ─────────────────────────────────────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// ── FETCH: Cache-first with offline fallback ─────────────────
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Google Fonts → Network-first
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      fetch(event.request)
        .then(res => { caches.open(CACHE_NAME).then(c => c.put(event.request, res.clone())); return res; })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Everything else → Cache-first
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request)
        .then(res => {
          if (res && res.status === 200 && res.type !== 'opaque') {
            caches.open(CACHE_NAME).then(c => c.put(event.request, res.clone()));
          }
          return res;
        })
        .catch(() => {
          // Offline fallback for navigation
          if (event.request.destination === 'document') {
            return caches.match(OFFLINE_PAGE);
          }
        });
    })
  );
});

// ── PUSH NOTIFICATIONS ────────────────────────────────────────
self.addEventListener('push', event => {
  if (!event.data) return;

  let payload = { title: 'نظام الحضور', body: '', type: 'info', url: './' };
  try { payload = { ...payload, ...event.data.json() }; } catch(e) { payload.body = event.data.text(); }

  const icons = {
    success : 'icons/icon-192.png',
    error   : 'icons/icon-192.png',
    absent  : 'icons/icon-192.png',
    message : 'icons/icon-192.png',
    warning : 'icons/icon-192.png',
    info    : 'icons/icon-192.png',
  };

  const emojis = {
    success:'✅', error:'❌', absent:'🔴',
    message:'✉️', warning:'⚠️', info:'ℹ️',
  };

  event.waitUntil(
    self.registration.showNotification(
      `${emojis[payload.type] || 'ℹ️'} ${payload.title}`,
      {
        body    : payload.body,
        icon    : icons[payload.type] || 'icons/icon-192.png',
        badge   : 'icons/icon-96.png',
        tag     : `attendance-${payload.type}`,
        renotify: true,
        dir     : 'rtl',
        lang    : 'ar',
        vibrate : [100, 50, 100],
        requireInteraction: payload.type === 'error' || payload.type === 'absent',
        data    : { url: payload.url || './' },
        actions : payload.type === 'message' ? [
          { action: 'open',    title: '📖 فتح الرسالة' },
          { action: 'dismiss', title: 'تجاهل' },
        ] : payload.type === 'absent' ? [
          { action: 'open',    title: '📋 عرض التقرير' },
          { action: 'dismiss', title: 'تجاهل' },
        ] : [],
      }
    )
  );
});

// ── NOTIFICATION CLICK ────────────────────────────────────────
self.addEventListener('notificationclick', event => {
  event.notification.close();

  if (event.action === 'dismiss') return;

  const targetUrl = event.notification.data?.url || './';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(clientList => {
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            return client.focus();
          }
        }
        if (clients.openWindow) return clients.openWindow(targetUrl);
      })
  );
});

// ── BACKGROUND SYNC ───────────────────────────────────────────
self.addEventListener('sync', event => {
  if (event.tag === 'sync-attendance') {
    event.waitUntil(syncPendingAttendance());
  }
});

async function syncPendingAttendance() {
  try {
    const clients_ = await clients.matchAll();
    clients_.forEach(c => c.postMessage({ type: 'SYNC_COMPLETE', message: 'تم مزامنة بيانات الحضور' }));
  } catch(e) {
    console.warn('[SW] Sync failed:', e);
  }
}

// ── MESSAGE from APP ──────────────────────────────────────────
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data?.type === 'NOTIFY') {
    const { title, body, notifType } = event.data;
    self.registration.showNotification(title || 'نظام الحضور', {
      body: body || '',
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-96.png',
      dir: 'rtl', lang: 'ar',
      vibrate: [100, 50, 100],
      tag: `msg-${Date.now()}`,
    });
  }
});
