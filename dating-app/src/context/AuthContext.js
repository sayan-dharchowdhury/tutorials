import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthChange } from '../services/authService';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(undefined); // undefined = loading
  const [userProfile, setUserProfile] = useState(null);

  useEffect(() => {
    const unsub = onAuthChange((user) => {
      setFirebaseUser(user);
      if (!user) setUserProfile(null);
    });
    return unsub;
  }, []);

  // Real-time profile listener
  useEffect(() => {
    if (!firebaseUser) return;
    const ref = doc(db, 'users', firebaseUser.uid);
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) setUserProfile({ id: snap.id, ...snap.data() });
    });
    return unsub;
  }, [firebaseUser]);

  return (
    <AuthContext.Provider value={{ firebaseUser, userProfile, loading: firebaseUser === undefined }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
