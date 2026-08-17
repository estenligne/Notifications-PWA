const express = require('express');
const webpush = require('web-push');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const port = 3010;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Generate VAPID keys on server startup
const vapidKeys = webpush.generateVAPIDKeys();

webpush.setVapidDetails(
  'mailto:test@example.com',
  vapidKeys.publicKey,
  vapidKeys.privateKey
);

let subscriptions = [];

app.get('/vapidPublicKey', (req, res) => {
  res.send(vapidKeys.publicKey);
});

app.post('/register', (req, res) => {
  const subscription = req.body;
  
  if (!subscriptions.find(sub => sub.endpoint === subscription.endpoint)) {
    subscriptions.push(subscription);
    console.log('New subscription registered. Total:', subscriptions.length);
  }
  
  res.status(201).json({});
});

app.post('/send', (req, res) => {
  const { message, senderEndpoint } = req.body;

  const payload = JSON.stringify({ message });

  // Find the "other" instance(s)
  const otherSubscriptions = subscriptions.filter(sub => sub.endpoint !== senderEndpoint);

  if (otherSubscriptions.length === 0) {
      console.log('No other instances found to send message to.');
      return res.status(404).json({ error: 'No other instances registered' });
  }

  Promise.all(otherSubscriptions.map(sub => webpush.sendNotification(sub, payload).catch(err => console.error('Error sending to endpoint', sub.endpoint, err))))
    .then(() => res.status(200).json({ success: true }))
    .catch(err => {
      console.error('Error sending notification, reason: ', err);
      res.status(500).json({ error: 'Failed to send' });
    });
});

app.listen(port, () => {
  console.log(`Server started on http://localhost:${port}`);
  console.log(`VAPID Public Key: ${vapidKeys.publicKey}`);
});
