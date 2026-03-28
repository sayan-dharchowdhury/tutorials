/**
 * Firebase Cloud Functions — Spark Dating App
 *
 * Functions:
 *  1. onMatchCreated  — Send push notifications on mutual match
 *  2. onNewMessage    — Notify recipient of a new chat message
 *  3. nanobananaWebhook — Handle Nanobanana subscription lifecycle events
 */

const { onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { onRequest } = require('firebase-functions/v2/https');
const { logger } = require('firebase-functions');
const admin = require('firebase-admin');
const axios = require('axios');

admin.initializeApp();
const db = admin.firestore();
const messaging = admin.messaging();

// ---------------------------------------------------------------------------
// 1. Notify both users on mutual match (triggered when matches[] array grows)
// ---------------------------------------------------------------------------
exports.onMatchCreated = onDocumentUpdated('users/{uid}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  const uid = event.params.uid;

  const prevMatches = before.matches ?? [];
  const newMatches = after.matches ?? [];

  if (newMatches.length <= prevMatches.length) return; // No new match

  const newMatchUid = newMatches.find((m) => !prevMatches.includes(m));
  if (!newMatchUid) return;

  const [userSnap, matchSnap] = await Promise.all([
    db.doc(`users/${uid}`).get(),
    db.doc(`users/${newMatchUid}`).get(),
  ]);

  const user = userSnap.data();
  const matchUser = matchSnap.data();

  const chatRoomId = [uid, newMatchUid].sort().join('_');

  // Notify current user
  if (user.fcmToken) {
    await sendPush(user.fcmToken, {
      title: "It's a Match! 🎉",
      body: `You and ${matchUser.displayName?.split(' ')[0] ?? 'someone'} liked each other!`,
      data: { screen: 'Chat', chatRoomId },
    });
  }

  // Notify the matched user
  if (matchUser.fcmToken) {
    await sendPush(matchUser.fcmToken, {
      title: "It's a Match! 🎉",
      body: `You and ${user.displayName?.split(' ')[0] ?? 'someone'} liked each other!`,
      data: { screen: 'Chat', chatRoomId },
    });
  }

  logger.info(`Match created between ${uid} and ${newMatchUid}`);
});

// ---------------------------------------------------------------------------
// 2. Notify recipient of a new chat message (skip if sender == recipient)
// ---------------------------------------------------------------------------
exports.onNewMessage = onDocumentCreated(
  'chatRooms/{chatRoomId}/messages/{messageId}',
  async (event) => {
    const message = event.data.data();
    const { chatRoomId } = event.params;

    const senderUid = message.user?._id;
    if (!senderUid) return;

    const roomSnap = await db.doc(`chatRooms/${chatRoomId}`).get();
    const members = roomSnap.data()?.members ?? [];
    const recipientUid = members.find((m) => m !== senderUid);
    if (!recipientUid) return;

    const [senderSnap, recipientSnap] = await Promise.all([
      db.doc(`users/${senderUid}`).get(),
      db.doc(`users/${recipientUid}`).get(),
    ]);

    const sender = senderSnap.data();
    const recipient = recipientSnap.data();

    if (!recipient?.fcmToken) return;

    await sendPush(recipient.fcmToken, {
      title: sender.displayName?.split(' ')[0] ?? 'New message',
      body: message.text?.slice(0, 80) ?? '📷 Photo',
      data: { screen: 'Chat', chatRoomId },
    });
  }
);

// ---------------------------------------------------------------------------
// 3. Nanobanana webhook — update user plan on subscription changes
// ---------------------------------------------------------------------------
exports.nanobananaWebhook = onRequest(async (req, res) => {
  // Verify webhook signature (replace with actual Nanobanana HMAC validation)
  const signature = req.headers['x-nanobanana-signature'];
  if (!signature) {
    res.status(401).send('Unauthorized');
    return;
  }

  const event = req.body;
  logger.info('Nanobanana webhook event:', event.type);

  try {
    switch (event.type) {
      case 'subscription.activated':
      case 'subscription.renewed': {
        const uid = event.data.metadata?.uid;
        const planId = event.data.planId;
        if (uid && planId) {
          await db.doc(`users/${uid}`).update({ plan: planId });
          logger.info(`Plan updated for ${uid}: ${planId}`);
        }
        break;
      }
      case 'subscription.cancelled':
      case 'subscription.expired': {
        const uid = event.data.metadata?.uid;
        if (uid) {
          await db.doc(`users/${uid}`).update({ plan: 'free' });
          logger.info(`Plan reset to free for ${uid}`);
        }
        break;
      }
      case 'payment.one_time.succeeded': {
        const uid = event.data.metadata?.uid;
        const item = event.data.metadata?.item;
        if (uid && item === 'boost') {
          // Activate a 30-minute boost for the user
          await db.doc(`users/${uid}`).update({
            boostExpiresAt: admin.firestore.Timestamp.fromDate(
              new Date(Date.now() + 30 * 60 * 1000)
            ),
          });
          logger.info(`Boost activated for ${uid}`);
        }
        break;
      }
      default:
        logger.info(`Unhandled event type: ${event.type}`);
    }
    res.status(200).send({ received: true });
  } catch (err) {
    logger.error('Webhook processing error:', err);
    res.status(500).send({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// Helper: send FCM push notification via Expo Push API
// ---------------------------------------------------------------------------
async function sendPush(expoPushToken, { title, body, data }) {
  if (!expoPushToken) return;
  try {
    await axios.post(
      'https://exp.host/--/api/v2/push/send',
      { to: expoPushToken, sound: 'default', title, body, data },
      { headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    logger.error('Push notification error:', err.message);
  }
}
