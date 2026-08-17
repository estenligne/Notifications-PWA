console.log('Service Worker Loaded...');

self.addEventListener('push', e => {
  let data = {};
  if (e.data) {
    try {
      data = e.data.json();
    } catch (err) {
      data = { message: e.data.text() };
    }
  }

  console.log('Push Received...', data);
  
  // Optional but recommended: show a native notification
  const notificationPromise = self.registration.showNotification('New Message Received', {
    body: data.message || 'You have a new message'
  });

  // Send the message to the frontend client(s)
  const clientsPromise = self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clients => {
    if (clients && clients.length) {
      clients.forEach(client => {
        client.postMessage(data);
      });
    }
  });
  
  e.waitUntil(Promise.all([notificationPromise, clientsPromise]));
});
