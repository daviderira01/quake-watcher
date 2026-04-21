import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ref, set, onDisconnect, serverTimestamp } from "firebase/database";
import { getDb } from "@/lib/firebase";

export interface ChatUser {
  id: string;
  name: string;
  email: string;
}

interface FirebaseUserContextValue {
  user: ChatUser | null;
  register: (name: string, email: string) => Promise<void>;
  logout: () => void;
}

const LS_KEY = "chat_user";

const FirebaseUserContext = createContext<FirebaseUserContextValue | null>(null);

function generateId(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function FirebaseUserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ChatUser | null>(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      return raw ? (JSON.parse(raw) as ChatUser) : null;
    } catch {
      return null;
    }
  });

  const presenceRef = useRef<ReturnType<typeof ref> | null>(null);

  const setOnline = useCallback(async (u: ChatUser) => {
    const userRef = ref(getDb(), `users/${u.id}`);
    presenceRef.current = userRef;
    await set(userRef, {
      id: u.id,
      name: u.name,
      email: u.email,
      online: true,
      lastSeen: serverTimestamp(),
    });
    onDisconnect(userRef).update({ online: false, lastSeen: serverTimestamp() });
  }, []);

  useEffect(() => {
    if (user) {
      void setOnline(user);
    }
  }, [user, setOnline]);

  const register = useCallback(async (name: string, email: string) => {
    const id = generateId();
    const newUser: ChatUser = { id, name, email };
    localStorage.setItem(LS_KEY, JSON.stringify(newUser));
    setUser(newUser);
    await setOnline(newUser);
  }, [setOnline]);

  const logout = useCallback(() => {
    if (user) {
      const userRef = ref(getDb(), `users/${user.id}`);
      void set(userRef, {
        id: user.id,
        name: user.name,
        email: user.email,
        online: false,
        lastSeen: serverTimestamp(),
      });
    }
    localStorage.removeItem(LS_KEY);
    setUser(null);
  }, [user]);

  return (
    <FirebaseUserContext.Provider value={{ user, register, logout }}>
      {children}
    </FirebaseUserContext.Provider>
  );
}

export function useFirebaseUser() {
  const ctx = useContext(FirebaseUserContext);
  if (!ctx) throw new Error("useFirebaseUser must be inside FirebaseUserProvider");
  return ctx;
}
