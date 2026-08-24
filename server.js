const express = require('express');
const webpush = require('web-push');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');

const app = express();
const port = 3010;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

const publicKey = fs.readFileSync(path.join(__dirname, 'vapid_public.key'), 'utf8').trim();
const privateKey = fs.readFileSync(path.join(__dirname, 'vapid_private.key'), 'utf8').trim();

webpush.setVapidDetails(
  'mailto:test@example.com',
  publicKey,
  privateKey
);

app.get('/vapidPublicKey', (req, res) => {
  res.send(publicKey);
});

app.post('/send', (req, res) => {
  const { payload, subscriptions } = req.body;

  if (!subscriptions || !Array.isArray(subscriptions) || subscriptions.length === 0) {
    console.log('No subscriptions provided to send notification.');
    return res.status(404).json({ error: 'No subscriptions provided' });
  }

  const payloadString = typeof payload === 'string' ? payload : JSON.stringify(payload);

  Promise.all(subscriptions.map(sub => webpush.sendNotification(sub, payloadString).catch(err => console.error('Error sending to endpoint', sub.endpoint, err))))
    .then(() => res.status(200).json({ success: true }))
    .catch(err => {
      console.error('Error sending notification, reason: ', err);
      res.status(500).json({ error: 'Failed to send' });
    });
});

app.listen(port, () => {
  console.log(`WebPush Server started on http://localhost:${port}`);
});
