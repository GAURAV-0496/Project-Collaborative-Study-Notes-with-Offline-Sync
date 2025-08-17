import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';


const firebaseConfig = {
  apiKey: "AIzaSyBAXGwAPopHdvbdbVYeBToseRdHcxnqndc",
  authDomain: "masai-39a53.firebaseapp.com",
  projectId: "masai-39a53",
  storageBucket: "masai-39a53.firebasestorage.app",
  messagingSenderId: "670920050221",
  appId: "1:670920050221:web:31c6493a3bfe9b5685daa4",
  measurementId: "G-3MNXEWH630"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
