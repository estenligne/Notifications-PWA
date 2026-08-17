let currentSubscription = null;

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, '+')
    .replace(/_/g, '/');
  
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

document.getElementById('registerBtn').addEventListener('click', async () => {
  if ('serviceWorker' in navigator && 'PushManager' in window) {
    try {
      const register = await navigator.serviceWorker.register('/sw.js');
      console.log('Service Worker Registered');

      const response = await fetch('/vapidPublicKey');
      const vapidPublicKey = await response.text();
      const convertedVapidKey = urlBase64ToUint8Array(vapidPublicKey);

      const subscription = await register.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedVapidKey
      });

      currentSubscription = subscription;
      console.log('Push Registered...');

      await fetch('/register', {
        method: 'POST',
        body: JSON.stringify(subscription),
        headers: {
          'content-type': 'application/json'
        }
      });
      console.log('Push Sent to Server...');
      alert('Successfully registered for push notifications!');
    } catch (err) {
      console.error('Error during registration', err);
      alert('Registration failed. See console for details.');
    }
  } else {
    alert('Push notifications are not supported in this browser.');
  }
});

document.getElementById('sendBtn').addEventListener('click', async () => {
  if (!currentSubscription) {
    alert('Please register for push notifications first.');
    return;
  }
  
  const message = document.getElementById('messageInput').value;
  if (!message) {
    alert('Please enter a message');
    return;
  }

  try {
    const response = await fetch('/send', {
      method: 'POST',
      body: JSON.stringify({
        message,
        senderEndpoint: currentSubscription.endpoint
      }),
      headers: {
        'content-type': 'application/json'
      }
    });
    
    if (response.ok) {
      console.log('Message sent successfully');
      document.getElementById('messageInput').value = '';
    } else {
      console.error('Failed to send message');
      alert('Failed to send message. Is the other instance registered?');
    }
  } catch (err) {
    console.error('Error sending message', err);
  }
});

// Listen for messages from the service worker
navigator.serviceWorker.addEventListener('message', event => {
  const messageData = event.data;
  console.log('Message from SW:', messageData);
  
  const messagesDiv = document.getElementById('messages');
  const messageBox = document.createElement('div');
  messageBox.className = 'message-box';
  messageBox.textContent = messageData.message || JSON.stringify(messageData);
  
  messagesDiv.appendChild(messageBox);
});
