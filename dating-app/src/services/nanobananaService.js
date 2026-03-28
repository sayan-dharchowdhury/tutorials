/**
 * Nanobanana Integration Service
 *
 * Nanobanana is used as the payment & subscription gateway for Spark's premium
 * features (unlimited likes, boosts, super likes, who-liked-you, etc.).
 *
 * Setup:
 *   1. Sign up at https://nanobanana.io and obtain your API key.
 *   2. Replace NANOBANANA_API_KEY and NANOBANANA_BASE_URL below.
 *   3. Configure webhooks in the Nanobanana dashboard to point at your
 *      Firebase Cloud Function endpoint for subscription lifecycle events.
 *
 * Docs: https://docs.nanobanana.io
 */

import axios from 'axios';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { db, auth } from './firebase';

const NANOBANANA_BASE_URL = 'https://api.nanobanana.io/v1';
const NANOBANANA_API_KEY = 'YOUR_NANOBANANA_API_KEY';

const nbClient = axios.create({
  baseURL: NANOBANANA_BASE_URL,
  headers: {
    Authorization: `Bearer ${NANOBANANA_API_KEY}`,
    'Content-Type': 'application/json',
  },
});

// ---------------------------------------------------------------------------
// Plans
// ---------------------------------------------------------------------------
export const PLANS = {
  FREE: 'free',
  SPARK_PLUS: 'spark_plus',   // $9.99/mo — unlimited likes, rewinds, boosts
  SPARK_GOLD: 'spark_gold',   // $19.99/mo — plus + see who liked you, top picks
};

export const PLAN_LIMITS = {
  [PLANS.FREE]: { dailyLikes: 20, superLikes: 1, boosts: 0 },
  [PLANS.SPARK_PLUS]: { dailyLikes: Infinity, superLikes: 5, boosts: 1 },
  [PLANS.SPARK_GOLD]: { dailyLikes: Infinity, superLikes: 5, boosts: 5 },
};

// ---------------------------------------------------------------------------
// Create or retrieve a Nanobanana customer for the current user
// ---------------------------------------------------------------------------
export async function getOrCreateCustomer(user) {
  const uid = user.uid;
  const userRef = doc(db, 'users', uid);
  const snap = await getDoc(userRef);
  const data = snap.data();

  if (data?.nanobananaMemberId) {
    return data.nanobananaMemberId;
  }

  try {
    const res = await nbClient.post('/customers', {
      externalId: uid,
      email: user.email,
      name: user.displayName,
      metadata: { platform: 'spark-dating-app' },
    });
    const memberId = res.data.id;
    await updateDoc(userRef, { nanobananaMemberId: memberId });
    return memberId;
  } catch (err) {
    console.error('[Nanobanana] Failed to create customer:', err.message);
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Initiate a subscription checkout session (returns a payment URL)
// ---------------------------------------------------------------------------
export async function createCheckoutSession(planId) {
  const user = auth.currentUser;
  if (!user) throw new Error('Not authenticated');

  const memberId = await getOrCreateCustomer(user);

  try {
    const res = await nbClient.post('/subscriptions/checkout', {
      customerId: memberId,
      planId,
      successUrl: 'spark://payment/success',
      cancelUrl: 'spark://payment/cancel',
      metadata: { uid: user.uid },
    });
    return res.data.checkoutUrl;
  } catch (err) {
    console.error('[Nanobanana] Checkout session error:', err.message);
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Fetch current active subscription for the user
// ---------------------------------------------------------------------------
export async function fetchSubscription() {
  const user = auth.currentUser;
  if (!user) return null;

  const snap = await getDoc(doc(db, 'users', user.uid));
  const memberId = snap.data()?.nanobananaMemberId;
  if (!memberId) return null;

  try {
    const res = await nbClient.get(`/customers/${memberId}/subscriptions`);
    const activeSub = res.data.subscriptions?.find(
      (s) => s.status === 'active'
    );
    return activeSub ?? null;
  } catch (err) {
    console.error('[Nanobanana] Fetch subscription error:', err.message);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Get user's current plan (reads from Firestore, kept in sync by webhook)
// ---------------------------------------------------------------------------
export async function getUserPlan(uid) {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.data()?.plan ?? PLANS.FREE;
}

// ---------------------------------------------------------------------------
// Cancel subscription
// ---------------------------------------------------------------------------
export async function cancelSubscription(subscriptionId) {
  try {
    await nbClient.delete(`/subscriptions/${subscriptionId}`);
  } catch (err) {
    console.error('[Nanobanana] Cancel subscription error:', err.message);
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Purchase a one-time boost (non-subscription)
// ---------------------------------------------------------------------------
export async function purchaseBoost() {
  const user = auth.currentUser;
  if (!user) throw new Error('Not authenticated');
  const memberId = await getOrCreateCustomer(user);

  try {
    const res = await nbClient.post('/payments', {
      customerId: memberId,
      amount: 299, // $2.99 in cents
      currency: 'USD',
      description: 'Spark Profile Boost (30 min)',
      metadata: { uid: user.uid, item: 'boost' },
    });
    return res.data;
  } catch (err) {
    console.error('[Nanobanana] Boost purchase error:', err.message);
    throw err;
  }
}
