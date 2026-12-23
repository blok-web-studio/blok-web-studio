/* Shows a notification for each new brief and opens it when tapped. An unsent brief replaces its own. Caches nothing. */
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {}
  event.waitUntil(self.registration.showNotification(data.title || 'New brief', {
    body: data.body || '', tag: data.id || 'test', icon: '/icon-192.png',
    data: { url: data.type === 'brief.withdrawn' ? '/admin/#/briefs' : data.id ? `/admin/#/briefs/${data.id}` : '/admin/' },
  }))
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data.url, self.location.origin).href
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((open) => {
    const tab = open.find((c) => new URL(c.url).pathname.startsWith('/admin/'))
    return tab ? tab.navigate(url).then((c) => (c || tab).focus()) : self.clients.openWindow(url)
  }))
})
