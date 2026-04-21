import { initializeApp, getApps } from "firebase/app";
import { getDatabase } from "firebase/database";

/**
 * Firebase client config — these values are public by design.
 * Firebase security is enforced through Firebase Security Rules,
 * not by keeping these values hidden. They are safe to commit.
 * See: https://firebase.google.com/docs/projects/api-keys
 */
const firebaseConfig = {
  apiKey: "AIzaSyDdNoxU7HAxhDdnYWukFsu4WBpvIkAnMpY",
  authDomain: "quake-watcher.firebaseapp.com",
  databaseURL: "https://quake-watcher-default-rtdb.firebaseio.com",
  projectId: "quake-watcher",
  storageBucket: "quake-watcher.firebasestorage.app",
  messagingSenderId: "508237567988",
  appId: "1:508237567988:web:a228115bb05c25b0d54ba1",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const db = getDatabase(app);
