// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyCJPC7whiD1hkbt2JaLgwyfxvDQA0VROCc",
    authDomain: "street-vendors-marketplace.firebaseapp.com",
    projectId: "street-vendors-marketplace",
    storageBucket: "street-vendors-marketplace.firebasestorage.app",
    messagingSenderId: "929766764147",
    appId: "1:929766764147:web:588dece81a3ed91acb8406"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
