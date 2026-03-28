# Spark — Dating App

A Tinder-style dating app built with **React Native (Expo)** targeting both **iOS and Android**.

---

## Features

| Feature | Details |
|---|---|
| **Auth** | Facebook, Google, X (Twitter) via OAuth |
| **Swipe deck** | Gesture-based card swiping with LIKE/NOPE stamps |
| **Super Like** | Swipe up or tap ⭐ to super-like |
| **Swipe message** | Drop 1 message while right-swiping; delivered on match |
| **Match modal** | Animated match celebration screen |
| **Chat** | Real-time messaging for mutual matches (Firestore) |
| **Profile** | Upload up to 6 photos, bio, age, gender, preferences |
| **Push notifications** | Match + new message alerts (Expo Push / FCM) |
| **Premium** | Spark+ & Spark Gold subscriptions via **Nanobanana** |
| **Engagement hooks** | Boosts, Super Likes, Daily picks, Rewind, Passport |
| **Security** | Firestore rules, Storage rules, HTTPS Cloud Functions |

---

## Tech Stack

- **React Native** (Expo SDK 51)
- **Firebase** — Auth, Firestore, Storage, Cloud Functions
- **Expo EAS** — Build & submit to App Store / Play Store
- **Nanobanana** — Payment & subscription processing
- **expo-notifications** — Cross-platform push notifications

---

## Quick Start

### 1. Prerequisites

```bash
npm install -g eas-cli
npm install -g firebase-tools
```

### 2. Install dependencies

```bash
cd dating-app
npm install
cd functions && npm install && cd ..
```

### 3. Firebase Setup

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable **Authentication** → sign-in methods: Google, Facebook, Twitter
3. Enable **Firestore**, **Storage**, and **Cloud Functions**
4. Copy your config into `src/services/firebase.js`
5. Deploy rules and indexes:

```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
```

6. Deploy Cloud Functions:

```bash
firebase deploy --only functions
```

### 4. OAuth Provider Setup

**Google**
- Create OAuth 2.0 credentials at [Google Cloud Console](https://console.cloud.google.com)
- Add iOS, Android, and Web client IDs to `src/services/authService.js`

**Facebook**
- Create an app at [developers.facebook.com](https://developers.facebook.com)
- Add your App ID to `src/services/authService.js`
- Enable Facebook Login product

**X (Twitter)**
- Create an app at [developer.twitter.com](https://developer.twitter.com)
- Enable OAuth 2.0 with PKCE
- Add your Client ID to `src/services/authService.js`

### 5. Nanobanana Setup

1. Sign up at [nanobanana.io](https://nanobanana.io)
2. Create two subscription plans (Spark+ and Spark Gold) in the dashboard
3. Copy API key and plan IDs to `src/services/nanobananaService.js`
4. Configure webhook URL to point at your `nanobananaWebhook` Cloud Function endpoint

### 6. Run locally

```bash
# Start Expo dev server
npm start

# Run on iOS simulator
npm run ios

# Run on Android emulator
npm run android
```

### 7. Build for production

```bash
# Configure EAS project
eas build:configure

# Build for both platforms
npm run build:all

# Submit to stores
eas submit --platform ios
eas submit --platform android
```

---

## Project Structure

```
dating-app/
├── App.js                          # Entry point
├── app.json                        # Expo config
├── eas.json                        # EAS Build config
├── firebase.json                   # Firebase config
├── firestore.rules                 # Firestore security rules
├── storage.rules                   # Storage security rules
├── firestore.indexes.json          # Firestore composite indexes
├── functions/
│   └── index.js                    # Cloud Functions (match notify, webhooks)
└── src/
    ├── context/
    │   └── AuthContext.js          # Global auth state
    ├── navigation/
    │   └── AppNavigator.js         # Stack navigator
    ├── screens/
    │   ├── AuthScreen.js           # Login (Google/Facebook/X)
    │   ├── HomeScreen.js           # Swipe deck
    │   ├── MatchesScreen.js        # Matches list
    │   ├── ChatScreen.js           # Real-time chat
    │   ├── ProfileScreen.js        # Edit profile + photo upload
    │   └── PremiumScreen.js        # Subscription upgrade (Nanobanana)
    ├── components/
    │   ├── SwipeCard.js            # Animated swipe card
    │   ├── SwipeMessageModal.js    # "Drop a message" bottom sheet
    │   └── MatchModal.js           # Match celebration modal
    ├── services/
    │   ├── firebase.js             # Firebase init
    │   ├── authService.js          # Auth (Google/FB/X)
    │   ├── swipeService.js         # Swipe logic + match detection
    │   ├── chatService.js          # Firestore chat
    │   ├── notificationService.js  # Expo push notifications
    │   ├── storageService.js       # Photo upload/delete
    │   └── nanobananaService.js    # Subscriptions & payments
    └── utils/
        └── theme.js                # Colors, fonts, spacing
```

---

## Engagement Features

- **Daily Like limit** — Free users get 20 likes/day (Spark+ = unlimited)
- **Super Like** — Limited per day; stands out in their queue
- **Boost** — 30-min profile visibility boost (purchasable via Nanobanana)
- **Rewind** — Undo last swipe (Spark+ only)
- **Who Liked You** — See your admirers list (Spark Gold only)
- **Passport** — Change location to browse globally (Spark Gold)
- **Swipe message** — 1 message sent with the right-swipe; appears in chat on match
- **Match expiry** — Matches with no message in 7 days are archived
- **Read receipts** — ✓✓ in chat
- **Active now** status indicator

---

## Environment Variables (recommended via `.env`)

```
FIREBASE_API_KEY=
FIREBASE_AUTH_DOMAIN=
FIREBASE_PROJECT_ID=
FIREBASE_STORAGE_BUCKET=
FIREBASE_MESSAGING_SENDER_ID=
FIREBASE_APP_ID=
GOOGLE_IOS_CLIENT_ID=
GOOGLE_ANDROID_CLIENT_ID=
GOOGLE_WEB_CLIENT_ID=
FACEBOOK_APP_ID=
TWITTER_CLIENT_ID=
NANOBANANA_API_KEY=
EAS_PROJECT_ID=
```
