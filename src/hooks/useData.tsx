import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, where, onSnapshot, addDoc, setDoc, updateDoc, doc, deleteDoc, Timestamp, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { Receipt, UserPreferences, UserProfile } from '../types';
import { toast } from 'sonner';
import { sendReceiptAdditionNotification } from '../services/emailService';
import emailjs from 'emailjs-com';

interface DataContextType {
  user: User | null;
  loading: boolean;
  receipts: Receipt[];
  preferences: UserPreferences;
  profile: UserProfile | null;
  addReceipt: (receipt: Partial<Receipt>) => Promise<void>;
  updateReceipt: (id: string, updates: Partial<Receipt>) => Promise<void>;
  deleteReceipt: (id: string) => Promise<void>;
  updatePreferences: (prefs: Partial<UserPreferences>) => void;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

const defaultPreferences: UserPreferences = {
  theme: 'light',
  currency: 'INR',
  notifications: {
    email: true,
    browser: true,
    thresholds: [90, 30, 7, 1],
  },
};

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  toast.error(`Firestore Error: ${errInfo.error}`);
  throw new Error(JSON.stringify(errInfo));
}

function cleanObject(obj: any) {
  return Object.fromEntries(
    Object.entries(obj).filter(([_, v]) => v !== undefined)
  );
}

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>(() => {
    const saved = localStorage.getItem('receipt_preferences');
    return saved ? JSON.parse(saved) : defaultPreferences;
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        // Sync guest receipts if they exist
        const localReceipts = localStorage.getItem('receipts');
        if (localReceipts) {
          try {
            const guestData: Receipt[] = JSON.parse(localReceipts);
            const guestReceipts = guestData.filter(r => r.userId === 'guest');
            
            if (guestReceipts.length > 0) {
              console.log(`Syncing ${guestReceipts.length} guest receipts for user ${u.uid}`);
              for (const r of guestReceipts) {
                const docRef = doc(db, 'receipts', r.id);
                await setDoc(docRef, {
                  ...r,
                  userId: u.uid,
                  purchaseDate: Timestamp.fromDate(new Date(r.purchaseDate)),
                  warrantyExpiryDate: Timestamp.fromDate(new Date(r.warrantyExpiryDate)),
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
              }
              toast.success(`Synced ${guestReceipts.length} local receipts to your account!`);
            }
          } catch (err) {
            console.error("Sync failed:", err);
          }
        }
      } else {
        // Clear non-guest receipts on logout
        const localReceipts = localStorage.getItem('receipts');
        if (localReceipts) {
          const data: Receipt[] = JSON.parse(localReceipts);
          const guestOnly = data.filter(r => r.userId === 'guest');
          setReceipts(guestOnly);
          localStorage.setItem('receipts', JSON.stringify(guestOnly));
        } else {
          setReceipts([]);
        }
        setProfile(null);
        setLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (user) {
      // Fetch receipts snapshot
      const q = query(collection(db, 'receipts'), where('userId', '==', user.uid));
      const unsubscribeReceipts = onSnapshot(q, (snapshot) => {
        const data = snapshot.docs.map(doc => {
          const docData = doc.data();
          return {
            id: doc.id,
            ...docData,
            purchaseDate: docData.purchaseDate?.toDate?.() || new Date(docData.purchaseDate || Date.now()),
            warrantyExpiryDate: docData.warrantyExpiryDate?.toDate?.() || new Date(docData.warrantyExpiryDate || Date.now()),
            createdAt: docData.createdAt?.toDate?.() || new Date(docData.createdAt || Date.now()),
            updatedAt: docData.updatedAt?.toDate?.() || new Date(docData.updatedAt || Date.now()),
          };
        }) as Receipt[];
        setReceipts(data);
        localStorage.setItem('receipts', JSON.stringify(data));
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, 'receipts');
      });

      // Fetch profile snapshot
      const profileRef = doc(db, 'profiles', user.uid);
      const unsubscribeProfile = onSnapshot(profileRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setProfile({
            ...data,
            updatedAt: data.updatedAt?.toDate?.() || new Date(data.updatedAt || Date.now()),
          } as UserProfile);
        } else {
          setProfile(null);
        }
        setLoading(false);
      }, (error) => {
        console.error("Profile fetch error:", error);
        setLoading(false);
      });

      return () => {
        unsubscribeReceipts();
        unsubscribeProfile();
      };
    } else {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem('receipt_preferences', JSON.stringify(preferences));
    if (preferences.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [preferences]);

  const addReceipt = async (receiptData: Partial<Receipt>) => {
    const newReceipt = {
      ...receiptData,
      id: crypto.randomUUID(),
      userId: user?.uid || 'guest',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (user) {
      try {
        const docRef = doc(db, 'receipts', newReceipt.id);
        const cleanData = cleanObject(newReceipt);
        await setDoc(docRef, {
          ...cleanData,
          purchaseDate: Timestamp.fromDate(new Date(receiptData.purchaseDate || new Date())),
          warrantyExpiryDate: Timestamp.fromDate(new Date(receiptData.warrantyExpiryDate || new Date())),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        toast.success("Receipt added and synced to cloud!");
        
        // Send notification
        if (user.email) {
          sendReceiptAdditionNotification(
            user.email, 
            profile?.fullName || user.displayName || 'User', 
            newReceipt.productName || 'Unknown Product',
            new Date(newReceipt.warrantyExpiryDate).toLocaleDateString()
          );
        }
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, 'receipts');
      }
    } else {
      const updated = [...receipts, newReceipt as Receipt];
      setReceipts(updated);
      localStorage.setItem('receipts', JSON.stringify(updated));
      toast.success("Receipt added locally!");
    }
  };

  const updateReceipt = async (id: string, updates: Partial<Receipt>) => {
    if (user) {
      try {
        const docRef = doc(db, 'receipts', id);
        const firestoreUpdates: any = cleanObject({ ...updates, updatedAt: serverTimestamp() });
        if (updates.purchaseDate) firestoreUpdates.purchaseDate = Timestamp.fromDate(new Date(updates.purchaseDate));
        if (updates.warrantyExpiryDate) firestoreUpdates.warrantyExpiryDate = Timestamp.fromDate(new Date(updates.warrantyExpiryDate));
        
        await updateDoc(docRef, firestoreUpdates);
      } catch (e) {
        handleFirestoreError(e, OperationType.UPDATE, `receipts/${id}`);
      }
    } else {
      const updated = receipts.map(r => r.id === id ? { ...r, ...updates, updatedAt: new Date() } : r);
      setReceipts(updated);
      localStorage.setItem('receipts', JSON.stringify(updated));
    }
  };

  const deleteReceipt = async (id: string) => {
    // Optimistic update
    const previousReceipts = [...receipts];
    const filtered = receipts.filter(r => r.id !== id);
    setReceipts(filtered);
    // Be absolutely sure it's gone from local storage too
    localStorage.setItem('receipts', JSON.stringify(filtered));
    
    if (user) {
      try {
        await deleteDoc(doc(db, 'receipts', id));
        toast.success("Receipt deleted permanently.");
      } catch (e) {
        // Rollback on error
        setReceipts(previousReceipts);
        localStorage.setItem('receipts', JSON.stringify(previousReceipts));
        handleFirestoreError(e, OperationType.DELETE, `receipts/${id}`);
      }
    } else {
      toast.success("Local receipt deleted permanently.");
    }
  };

  const updatePreferences = (prefs: Partial<UserPreferences>) => {
    setPreferences(prev => ({ ...prev, ...prefs }));
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) return;
    try {
      const profileRef = doc(db, 'profiles', user.uid);
      
      const cleanUpdates = cleanObject(updates);

      await setDoc(profileRef, {
        ...cleanUpdates,
        userId: user.uid,
        updatedAt: serverTimestamp(),
      }, { merge: true });
      toast.success("Profile updated successfully!");
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `profiles/${user.uid}`);
    }
  };

  return (
    <DataContext.Provider value={{ user, loading, receipts, preferences, profile, addReceipt, updateReceipt, deleteReceipt, updatePreferences, updateProfile }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData must be used within DataProvider');
  return context;
};
