// public/sw.js

// self is the current service worker's global object, similar to window in the main thread

// This is basically when a new version of the sw worker gets installed. 
// We call skipWaiting to immediately activate the new sw and not wait for the old one to be done
self.addEventListener('install', () => {
  self.skipWaiting();
});

// this is when we activate the service worker and tell the browser that this service worker will
// be controlling all the clients (a tab, window FOR MY WEBSITE)
self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

// When a push message request is received show the website a notification with the data sent from the server
self.addEventListener('push', (event) => {
  const data = event.data?.json() ?? {};

  event.waitUntil(
    self.registration.showNotification(data.title ?? 'New notification', {
      body: data.body ?? '',
      icon: data.icon ?? '/icons/logo.png',
      badge: '/icons/badge.png',
      tag: data.tag,
      data: { url: data.url ?? '/' },
    })
  );
});

// When you click on the notification focus or open the website with the 
// url sent from the server (website page url like /users/123) or just open 
// the homepage if no url is sent
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const url = event.notification.data?.url ?? '/';

  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        const existing = clientList.find((c) => c.url.includes(url));
        if (existing) return existing.focus();
        return clients.openWindow(url);
      })
  );
});

// Tell the app when a push arrives so it can refetch data
self.addEventListener('push', (event) => {
  event.waitUntil(
    clients.matchAll().then((clientList) => {
      clientList.forEach((client) =>
        client.postMessage({ type: 'PUSH_RECEIVED' })
      );
    })
  );
});