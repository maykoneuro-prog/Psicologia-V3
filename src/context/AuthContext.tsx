import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { UserProfile } from '../types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        setUser(firebaseUser);
        
        if (firebaseUser) {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            let profileData = userDoc.data() as UserProfile;
            let needsUpdate = false;
            const isMasterAdmin = firebaseUser.email === 'maykon.euro@gmail.com';

            // Auto-migration for legacy roles/status
            if (!profileData.role || (profileData.role as any) === 'SUPER_ADMIN') {
              profileData.role = 'ADMIN';
              needsUpdate = true;
            }
            if ((profileData.role as any) === 'PEDAGOGICO') {
              profileData.role = 'AEE';
              needsUpdate = true;
            }
            if (!profileData.status) {
              profileData.status = 'PENDENTE';
              needsUpdate = true;
            }
            if (isMasterAdmin && (profileData.status === 'PENDENTE' || profileData.role !== 'ADMIN')) {
              profileData.status = 'APROVADO';
              profileData.role = 'ADMIN';
              needsUpdate = true;
            }

            if (needsUpdate) {
              await updateDoc(userDocRef, { 
                role: profileData.role, 
                status: profileData.status,
                updatedAt: serverTimestamp() 
              });
            }

            setProfile(profileData);
          } else {
            // Create initial pending profile
            const isMasterAdmin = firebaseUser.email === 'maykon.euro@gmail.com';
            const newProfile: UserProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email!,
              name: firebaseUser.displayName || firebaseUser.email!.split('@')[0],
              photoURL: firebaseUser.photoURL || '',
              role: isMasterAdmin ? 'ADMIN' : 'PSICOLOGO',
              status: isMasterAdmin ? 'APROVADO' : 'PENDENTE',
              schoolIds: [],
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(userDocRef, newProfile);
            setProfile(newProfile);
          }
        } else {
          setProfile(null);
        }
      } catch (error) {
        console.error("Auth initialization error:", error);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const signOut = () => auth.signOut();

  return (
    <AuthContext.Provider value={{ user, profile, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
