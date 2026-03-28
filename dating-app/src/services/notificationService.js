import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { doc, updateDoc } from 'firebase/firestore';
import { db, auth } from './firebase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// ---------------------------------------------------------------------------
// Register device for push notifications & save FCM token to Firestore
// ---------------------------------------------------------------------------
export async function registerForPushNotifications() {
  if (!Device.isDevice) {
    console.log('Push notifications only work on physical devices.');
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('Push notification permission denied.');
    return null;
  }

  // Get Expo push token (works for both FCM / APNs via Expo)
  const tokenData = await Notifications.getExpoPushTokenAsync({
    projectId: 'YOUR_EAS_PROJECT_ID',
  });
  const token = tokenData.data;

  // Android channel
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('matches', {
      name: 'Matches',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF4B6E',
    });
  }

  // Persist token in Firestore
  const uid = auth.currentUser?.uid;
  if (uid) {
    await updateDoc(doc(db, 'users', uid), { fcmToken: token });
  }

  return token;
}

// ---------------------------------------------------------------------------
// Send match notification via Expo Push API (server-side call)
// In production replace with a Firebase Cloud Function trigger.
// ---------------------------------------------------------------------------
export async function sendMatchNotification(recipientToken, { matchName, matchPhoto, chatRoomId }) {
  if (!recipientToken) return;
  try {
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: recipientToken,
        sound: 'default',
        title: "It's a Match! 🎉",
        body: `You and ${matchName} liked each other!`,
        data: { screen: 'Chat', chatRoomId },
        channelId: 'matches',
      }),
    });
  } catch (e) {
    console.error('Failed to send match notification', e);
  }
}

// ---------------------------------------------------------------------------
// Local notification (e.g. a new message while app is foregrounded)
// ---------------------------------------------------------------------------
export async function scheduleLocalNotification(title, body, data = {}) {
  await Notifications.scheduleNotificationAsync({
    content: { title, body, data, sound: 'default' },
    trigger: null, // immediate
  });
}

// ---------------------------------------------------------------------------
// Notification tap handler — returns the subscription to be cleaned up
// ---------------------------------------------------------------------------
export function addNotificationResponseListener(navigation) {
  return Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data;
    if (data?.screen === 'Chat' && data?.chatRoomId) {
      navigation.navigate('Chat', { chatRoomId: data.chatRoomId });
    }
  });
}
