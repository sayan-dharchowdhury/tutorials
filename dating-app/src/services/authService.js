import {
  signInWithCredential,
  signOut,
  FacebookAuthProvider,
  GoogleAuthProvider,
  TwitterAuthProvider,
  OAuthProvider,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  GoogleAuthProvider as GoogleProvider,
  signInWithPopup,
} from 'firebase/auth';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import * as Crypto from 'expo-crypto';
import { auth, db } from './firebase';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';

WebBrowser.maybeCompleteAuthSession();

// ---------------------------------------------------------------------------
// Google Sign-In (via expo-auth-session)
// ---------------------------------------------------------------------------
const GOOGLE_CLIENT_ID_IOS = 'YOUR_GOOGLE_IOS_CLIENT_ID';
const GOOGLE_CLIENT_ID_ANDROID = 'YOUR_GOOGLE_ANDROID_CLIENT_ID';
const GOOGLE_CLIENT_ID_WEB = 'YOUR_GOOGLE_WEB_CLIENT_ID';

export function useGoogleAuth() {
  const redirectUri = AuthSession.makeRedirectUri({ useProxy: true });
  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: GOOGLE_CLIENT_ID_WEB,
      iosClientId: GOOGLE_CLIENT_ID_IOS,
      androidClientId: GOOGLE_CLIENT_ID_ANDROID,
      scopes: ['profile', 'email'],
      responseType: AuthSession.ResponseType.Token,
      redirectUri,
    },
    { authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth' }
  );

  const signInWithGoogle = async () => {
    if (!request) return null;
    const result = await promptAsync();
    if (result.type === 'success') {
      const { access_token } = result.params;
      const credential = GoogleAuthProvider.credential(null, access_token);
      const userCredential = await signInWithCredential(auth, credential);
      await upsertUserProfile(userCredential.user);
      return userCredential.user;
    }
    return null;
  };

  return { signInWithGoogle, request };
}

// ---------------------------------------------------------------------------
// Facebook Sign-In (via expo-auth-session)
// ---------------------------------------------------------------------------
const FACEBOOK_APP_ID = 'YOUR_FACEBOOK_APP_ID';

export function useFacebookAuth() {
  const redirectUri = AuthSession.makeRedirectUri({ useProxy: true });
  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: FACEBOOK_APP_ID,
      scopes: ['public_profile', 'email'],
      responseType: AuthSession.ResponseType.Token,
      redirectUri,
    },
    { authorizationEndpoint: 'https://www.facebook.com/v18.0/dialog/oauth' }
  );

  const signInWithFacebook = async () => {
    if (!request) return null;
    const result = await promptAsync();
    if (result.type === 'success') {
      const { access_token } = result.params;
      const credential = FacebookAuthProvider.credential(access_token);
      const userCredential = await signInWithCredential(auth, credential);
      await upsertUserProfile(userCredential.user);
      return userCredential.user;
    }
    return null;
  };

  return { signInWithFacebook, request };
}

// ---------------------------------------------------------------------------
// X (Twitter) Sign-In (via expo-auth-session — OAuth 2.0 PKCE)
// ---------------------------------------------------------------------------
const TWITTER_CLIENT_ID = 'YOUR_TWITTER_CLIENT_ID';

export function useTwitterAuth() {
  const redirectUri = AuthSession.makeRedirectUri({ useProxy: true });
  const discovery = {
    authorizationEndpoint: 'https://twitter.com/i/oauth2/authorize',
    tokenEndpoint: 'https://api.twitter.com/2/oauth2/token',
    revocationEndpoint: 'https://api.twitter.com/2/oauth2/revoke',
  };

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: TWITTER_CLIENT_ID,
      scopes: ['tweet.read', 'users.read', 'offline.access'],
      redirectUri,
      usePKCE: true,
      responseType: AuthSession.ResponseType.Code,
    },
    discovery
  );

  const signInWithTwitter = async () => {
    if (!request) return null;
    const result = await promptAsync();
    if (result.type === 'success') {
      const provider = new TwitterAuthProvider();
      const credential = OAuthProvider.credentialFromJSON({
        providerId: 'twitter.com',
        accessToken: result.params.access_token,
      });
      const userCredential = await signInWithCredential(auth, credential);
      await upsertUserProfile(userCredential.user);
      return userCredential.user;
    }
    return null;
  };

  return { signInWithTwitter, request };
}

// ---------------------------------------------------------------------------
// Sign Out
// ---------------------------------------------------------------------------
export const logout = () => signOut(auth);

// ---------------------------------------------------------------------------
// Auth State Observer
// ---------------------------------------------------------------------------
export const onAuthChange = (callback) => onAuthStateChanged(auth, callback);

// ---------------------------------------------------------------------------
// Create or update user profile in Firestore on first login
// ---------------------------------------------------------------------------
export async function upsertUserProfile(firebaseUser) {
  const ref = doc(db, 'users', firebaseUser.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      uid: firebaseUser.uid,
      displayName: firebaseUser.displayName ?? '',
      email: firebaseUser.email ?? '',
      photoURL: firebaseUser.photoURL ?? '',
      photos: firebaseUser.photoURL ? [firebaseUser.photoURL] : [],
      bio: '',
      age: null,
      gender: null,
      interestedIn: null,
      location: null,
      swipedRight: [],
      swipedLeft: [],
      matches: [],
      fcmToken: null,
      nanobananaMemberId: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}
