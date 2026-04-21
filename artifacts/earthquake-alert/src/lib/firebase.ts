import { initializeApp, getApps } from "firebase/app";
import { getDatabase } from "firebase/database";

const required = (key: string): string => {
  const val = import.meta.env[key] as string | undefined;
  if (!val) {
    throw new Error(
      `Missing required environment variable: ${key}. ` +
        `Add it to artifacts/earthquake-alert/.env.local`
    );
  }
  return val;
};

const firebaseConfig = {
  apiKey: required("VITE_FIREBASE_API_KEY"),
  authDomain: required("VITE_FIREBASE_AUTH_DOMAIN"),
  databaseURL: required("VITE_FIREBASE_DATABASE_URL"),
  projectId: required("VITE_FIREBASE_PROJECT_ID"),
  storageBucket: required("VITE_FIREBASE_STORAGE_BUCKET"),
  messagingSenderId: required("VITE_FIREBASE_MESSAGING_SENDER_ID"),
  appId: required("VITE_FIREBASE_APP_ID"),
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const db = getDatabase(app);
