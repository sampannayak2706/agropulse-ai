import { initializeApp, getApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';
import firebaseConfigRaw from '../../firebase-applet-config.json';

// Safely resolve properties with defaults if they are missing or empty on local execution
const firebaseConfig = {
  apiKey: firebaseConfigRaw.apiKey || "mock-api-key-for-local-offline-safe-loading",
  authDomain: firebaseConfigRaw.authDomain || "mock-project.firebaseapp.com",
  projectId: firebaseConfigRaw.projectId || "mock-project",
  storageBucket: firebaseConfigRaw.storageBucket || "mock-project.firebasestorage.app",
  messagingSenderId: firebaseConfigRaw.messagingSenderId || "123456789",
  appId: firebaseConfigRaw.appId || "1:123456789:web:abcdef",
  firestoreDatabaseId: firebaseConfigRaw.firestoreDatabaseId || "(default)"
};

let app;
try {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
} catch (err) {
  console.error("Firebase App initialization failed, fallback to mock app:", err);
  app = initializeApp({
    apiKey: "mock-api-key",
    authDomain: "mock-project.firebaseapp.com",
    projectId: "mock-project",
  });
}

export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
}, firebaseConfig.firestoreDatabaseId || "(default)");

export const auth = getAuth(app);
