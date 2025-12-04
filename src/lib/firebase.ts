import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Firebase configuration - Replace with your own config
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyAUylxfROexkvb_344pCtrdM6Sd8cBvd88",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "leaveapp-a7ea2.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "leaveapp-a7ea2",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "leaveapp-a7ea2.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "376558443764",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:376558443764:web:c4c34a46a326c06e08d2a1"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
