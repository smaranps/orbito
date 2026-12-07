// Source: Google's Firebase Documentation Original Code to start with.

// Import the functions you need from the SDKs you need
import { initializeApp,getApp,getApps } from "firebase/app";
import { getAnalytics,isSupported } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAQ97YP6cnN03Gy9a-RpkdP-sEh7LEQ1YY",
  authDomain: "orbito-web-ee296.firebaseapp.com",
  databaseURL: "https://orbito-web-ee296-default-rtdb.firebaseio.com",
  projectId: "orbito-web-ee296",
  storageBucket: "orbito-web-ee296.firebasestorage.app",
  messagingSenderId: "272538213681",
  appId: "1:272538213681:web:d19673e92d6743ec766410",
  measurementId: "G-G4B2DHSEZX"
};

// Initialize Firebase
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);


if (typeof window !== "undefined") {
    isSupported().then((yes) => {
      if (yes) getAnalytics(app);
    });
  }
export const auth = getAuth(app)
export const db = getFirestore(app)