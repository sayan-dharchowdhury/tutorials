import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  setDoc,
} from 'firebase/firestore';
import { db } from './firebase';

// ---------------------------------------------------------------------------
// Create a chat room for two matched users (idempotent)
// ---------------------------------------------------------------------------
export async function createChatRoom(uid1, uid2) {
  // Deterministic room ID so we never create duplicates
  const roomId = [uid1, uid2].sort().join('_');
  const roomRef = doc(db, 'chatRooms', roomId);
  const snap = await getDoc(roomRef);

  if (!snap.exists()) {
    await setDoc(roomRef, {
      members: [uid1, uid2],
      createdAt: serverTimestamp(),
      lastMessage: null,
      lastMessageAt: null,
    });
  }

  return roomId;
}

// ---------------------------------------------------------------------------
// Fetch all chat rooms for the current user (their matches)
// ---------------------------------------------------------------------------
export async function fetchChatRooms(uid) {
  const q = query(
    collection(db, 'chatRooms'),
    where('members', 'array-contains', uid),
    orderBy('lastMessageAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// ---------------------------------------------------------------------------
// Real-time listener for messages in a chat room
// ---------------------------------------------------------------------------
export function subscribeToMessages(chatRoomId, callback) {
  const q = query(
    collection(db, 'chatRooms', chatRoomId, 'messages'),
    orderBy('createdAt', 'asc')
  );
  return onSnapshot(q, (snap) => {
    const messages = snap.docs.map((d) => ({
      _id: d.id,
      ...d.data(),
      createdAt: d.data().createdAt?.toDate?.() ?? new Date(),
    }));
    callback(messages);
  });
}

// ---------------------------------------------------------------------------
// Send a message
// ---------------------------------------------------------------------------
export async function sendMessage(chatRoomId, senderUid, text) {
  const msgRef = collection(db, 'chatRooms', chatRoomId, 'messages');
  await addDoc(msgRef, {
    _id: `${senderUid}_${Date.now()}`,
    text,
    createdAt: serverTimestamp(),
    user: { _id: senderUid },
    isSwipeMessage: false,
  });

  // Update room's last message meta
  await updateDoc(doc(db, 'chatRooms', chatRoomId), {
    lastMessage: text,
    lastMessageAt: serverTimestamp(),
  });
}

// ---------------------------------------------------------------------------
// Fetch the other member's profile in a chat room
// ---------------------------------------------------------------------------
export async function fetchChatPartner(chatRoomId, currentUid) {
  const roomSnap = await getDoc(doc(db, 'chatRooms', chatRoomId));
  const members = roomSnap.data()?.members ?? [];
  const partnerUid = members.find((m) => m !== currentUid);
  if (!partnerUid) return null;
  const partnerSnap = await getDoc(doc(db, 'users', partnerUid));
  return partnerSnap.exists() ? { uid: partnerUid, ...partnerSnap.data() } : null;
}
