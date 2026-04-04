import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyC6xpufJVx86RCf0dVpATiKtr-ShnQfWPU",
  authDomain: "expense-tracker-85919.firebaseapp.com",
  projectId: "expense-tracker-85919",
  storageBucket: "expense-tracker-85919.firebasestorage.app",
  messagingSenderId: "1005816536260",
  appId: "1:1005816536260:web:8fcafc84c85fec8fb2fd91"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
