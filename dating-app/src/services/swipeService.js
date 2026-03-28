import {
  doc,
  collection,
  query,
  where,
  getDocs,
  getDoc,
  updateDoc,
  arrayUnion,
  serverTimestamp,
  limit,
  orderBy,
  startAfter,
  addDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { sendMatchNotification } from './notificationService';
import { createChatRoom } from './chatService';

const PAGE_SIZE = 20;

// ---------------------------------------------------------------------------
// Fetch candidate profiles (exclude already-swiped users)
// ---------------------------------------------------------------------------
export async function fetchCandidates(currentUser, lastDoc = null) {
  const userRef = doc(db, 'users', currentUser.uid);
  const userSnap = await getDoc(userRef);
  const userData = userSnap.data();

  const swipedIds = [
    ...(userData.swipedRight || []),
    ...(userData.swipedLeft || []),
    currentUser.uid,
  ];

  // Firestore 'not-in' supports max 10 values — batch if needed
  const swipedChunks = chunkArray(swipedIds, 10);
  let candidates = [];

  for (const chunk of swipedChunks.length ? swipedChunks : [['__none__']]) {
    let q = query(
      collection(db, 'users'),
      where('uid', 'not-in', chunk),
      limit(PAGE_SIZE)
    );
    if (lastDoc) q = query(q, startAfter(lastDoc));
    const snap = await getDocs(q);
    candidates.push(...snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }

  // Deduplicate and filter by gender preference
  const seen = new Set();
  return candidates
    .filter((c) => {
      if (seen.has(c.uid)) return false;
      seen.add(c.uid);
      if (userData.interestedIn && c.gender !== userData.interestedIn)
        return false;
      return true;
    })
    .slice(0, PAGE_SIZE);
}

// ---------------------------------------------------------------------------
// Record a right swipe (like)
// Returns: { matched: boolean, chatRoomId: string | null }
// ---------------------------------------------------------------------------
export async function recordSwipeRight(
  currentUser,
  targetUserId,
  swipeMessage = null
) {
  const currentRef = doc(db, 'users', currentUser.uid);
  const targetRef = doc(db, 'users', targetUserId);

  // Mark this user as swiped right on target
  await updateDoc(currentRef, {
    swipedRight: arrayUnion(targetUserId),
    updatedAt: serverTimestamp(),
  });

  // Check if target already swiped right on current user → mutual match
  const targetSnap = await getDoc(targetRef);
  const targetData = targetSnap.data();
  const theyLikedMe = targetData.swipedRight?.includes(currentUser.uid);

  if (theyLikedMe) {
    // It's a match!
    await updateDoc(currentRef, { matches: arrayUnion(targetUserId) });
    await updateDoc(targetRef, { matches: arrayUnion(currentUser.uid) });

    // Create chat room
    const chatRoomId = await createChatRoom(currentUser.uid, targetUserId);

    // If swipe message was included, send it as first message in chat
    if (swipeMessage?.trim()) {
      await sendSwipeMessageToChat(
        chatRoomId,
        currentUser.uid,
        swipeMessage.trim()
      );
    }

    // Notify both parties
    const currentSnap = await getDoc(currentRef);
    const currentData = currentSnap.data();

    await sendMatchNotification(targetData.fcmToken, {
      matchName: currentData.displayName,
      matchPhoto: currentData.photos?.[0] ?? '',
      chatRoomId,
    });
    await sendMatchNotification(currentData.fcmToken, {
      matchName: targetData.displayName,
      matchPhoto: targetData.photos?.[0] ?? '',
      chatRoomId,
    });

    // Store swipe message in pending for target to see even before chat opens
    if (swipeMessage?.trim()) {
      await addDoc(collection(db, 'swipeMessages'), {
        fromUid: currentUser.uid,
        toUid: targetUserId,
        chatRoomId,
        message: swipeMessage.trim(),
        createdAt: serverTimestamp(),
        seen: false,
      });
    }

    return { matched: true, chatRoomId };
  }

  // Not a match yet — notify target that someone swiped right on them
  // (one-way like notification)
  await sendLikeNotification(targetData.fcmToken, {
    likerUid: currentUser.uid,
  });

  // Store swipe message even for non-mutual swipe (shown if match happens later)
  if (swipeMessage?.trim()) {
    await addDoc(collection(db, 'pendingSwipeMessages'), {
      fromUid: currentUser.uid,
      toUid: targetUserId,
      message: swipeMessage.trim(),
      createdAt: serverTimestamp(),
    });
  }

  return { matched: false, chatRoomId: null };
}

// ---------------------------------------------------------------------------
// Record a left swipe (pass)
// ---------------------------------------------------------------------------
export async function recordSwipeLeft(currentUser, targetUserId) {
  const currentRef = doc(db, 'users', currentUser.uid);
  await updateDoc(currentRef, {
    swipedLeft: arrayUnion(targetUserId),
    updatedAt: serverTimestamp(),
  });
}

// ---------------------------------------------------------------------------
// Send first message from swipe into the shared chat room
// ---------------------------------------------------------------------------
async function sendSwipeMessageToChat(chatRoomId, senderUid, text) {
  await addDoc(collection(db, 'chatRooms', chatRoomId, 'messages'), {
    _id: `swipe_${senderUid}_${Date.now()}`,
    text,
    createdAt: serverTimestamp(),
    user: { _id: senderUid },
    isSwipeMessage: true,
  });
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function chunkArray(arr, size) {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

// Notify target that they have been liked (without revealing who)
async function sendLikeNotification(fcmToken, payload) {
  if (!fcmToken) return;
  // Triggered via Firebase Cloud Function — see functions/index.js
  // Client-side we just update a counter field for the badge
  // (full push handled server-side to avoid exposing who liked them)
}
