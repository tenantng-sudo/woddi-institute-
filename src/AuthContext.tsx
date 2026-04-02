import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import { User, Role } from './types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthReady: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, loading: true, isAuthReady: false });

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);

          if (userDoc.exists()) {
            const userData = userDoc.data() as User;
            // Force admin role for the bootstrap user
            if (firebaseUser.email === 'tenantng@gmail.com' && userData.role !== 'admin') {
              await setDoc(userDocRef, { ...userData, role: 'admin' }, { merge: true });
              setUser({ id: firebaseUser.uid, ...userData, role: 'admin' });
            } else {
              setUser({ id: firebaseUser.uid, ...userData });
            }
          } else {
            // Create a default profile if it doesn't exist
            const isDefaultAdmin = firebaseUser.email === 'tenantng@gmail.com';
            const newUser: Partial<User> = {
              name: firebaseUser.displayName || (isDefaultAdmin ? 'Admin' : 'New Student'),
              email: firebaseUser.email || '',
              role: isDefaultAdmin ? 'admin' : 'student',
              pathway: isDefaultAdmin ? undefined : 'gmn',
              createdAt: new Date().toISOString()
            };
            await setDoc(userDocRef, { ...newUser, createdAt: serverTimestamp() });
            setUser({ id: firebaseUser.uid, ...newUser } as User);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
      setIsAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, isAuthReady }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
