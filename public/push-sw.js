// Kala Service Worker Push & OS Notification Click Handler
// Uses calm, non-abusive notification options (renotify: false, silent-friendly)
// so Chrome Android never flags notifications as spam.
self.addEventListener('push', (event) => {
  let payload = {
    title: 'Pengingat Tugas Kala',
    body: 'Ada tugas kuliah yang mendekati batas pengumpulan.',
    url: '/#ruang-kerja',
    tag: 'kala-deadline'
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192.svg',
      badge: '/favicon.svg',
      tag: payload.tag || 'kala-deadline',
      renotify: false,
      data: {
        url: payload.url || '/#ruang-kerja',
        taskId: payload.taskId || null
      }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/#ruang-kerja';
  const taskId = event.notification.data && event.notification.data.taskId;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({ type: 'KALA_OPEN_TASK', taskId });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
