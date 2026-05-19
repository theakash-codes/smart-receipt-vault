import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { toast } from 'sonner';

const firebaseConfig = {
  apiKey: "AIzaSyB11vMxfqxggPz2qwIz3znGdLD2mu89DzM",
  authDomain: "smart-receipt-vault-d08c9.firebaseapp.com",
  projectId: "smart-receipt-vault-d08c9",
  storageBucket: "smart-receipt-vault-d08c9.firebasestorage.app",
  messagingSenderId: "440028238272",
  appId: "1:440028238272:web:0ff70934f3a13d16577825",
  measurementId: "G-T963NHPR06"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);

export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();

export const signInWithGoogle = async () => {
  try {
    return await signInWithPopup(auth, googleProvider);

  } catch (error: any) {

    console.error("Login Error:", error);

    if (error.code === 'auth/popup-blocked') {

      toast.error("Popup blocked! Please allow popups for this site.");

    } else if (error.code === 'auth/unauthorized-domain') {

      toast.error("This domain is not authorized.");

    } else {

      toast.error("Login failed: " + error.message);

    }

    throw error;
  }
};