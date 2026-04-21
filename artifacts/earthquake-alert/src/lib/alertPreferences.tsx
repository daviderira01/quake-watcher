import {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
  type ReactNode,
} from "react";

export interface AlertPreferences {
  enabled: boolean;
  magnitudeThreshold: 3 | 4 | 5 | 6;
  distanceThreshold: 50 | 100 | 200;
  sound: boolean;
  vibration: boolean;
  chatNotifications: boolean;
  chatSound: boolean;
}

export interface AlertHistoryItem {
  id: string;
  magnitude: number;
  place: string;
  distanceKm: number;
  time: number;
  alertedAt: number;
}

const PREFS_KEY = "eq_alert_prefs";
const HISTORY_KEY = "eq_alert_history";
const SEEN_KEY = "eq_alert_seen_ids";

export const DEFAULT_PREFS: AlertPreferences = {
  enabled: true,
  magnitudeThreshold: 4,
  distanceThreshold: 100,
  sound: true,
  vibration: true,
  chatNotifications: true,
  chatSound: true,
};

function loadPrefs(): AlertPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<AlertPreferences>) };
  } catch {}
  return { ...DEFAULT_PREFS };
}

function loadHistory(): AlertHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw) return JSON.parse(raw) as AlertHistoryItem[];
  } catch {}
  return [];
}

function loadSeenIds(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    if (raw) return new Set(JSON.parse(raw) as string[]);
  } catch {}
  return new Set<string>();
}

interface AlertPreferencesContextValue {
  prefs: AlertPreferences;
  setPrefs: (next: AlertPreferences) => void;
  history: AlertHistoryItem[];
  addHistoryItem: (item: AlertHistoryItem) => void;
  clearHistory: () => void;
  isSeen: (id: string) => boolean;
  markSeen: (id: string) => void;
}

const AlertPreferencesContext =
  createContext<AlertPreferencesContextValue | null>(null);

export function AlertPreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefsState] = useState<AlertPreferences>(loadPrefs);
  const [history, setHistoryState] = useState<AlertHistoryItem[]>(loadHistory);
  const seenRef = useRef<Set<string>>(loadSeenIds());

  const setPrefs = useCallback((next: AlertPreferences) => {
    setPrefsState(next);
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  }, []);

  const addHistoryItem = useCallback((item: AlertHistoryItem) => {
    setHistoryState((prev) => {
      const next = [item, ...prev].slice(0, 20);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistoryState([]);
    localStorage.removeItem(HISTORY_KEY);
  }, []);

  const isSeen = useCallback((id: string) => seenRef.current.has(id), []);

  const markSeen = useCallback((id: string) => {
    seenRef.current.add(id);
    const arr = Array.from(seenRef.current).slice(-200);
    localStorage.setItem(SEEN_KEY, JSON.stringify(arr));
  }, []);

  return (
    <AlertPreferencesContext.Provider
      value={{ prefs, setPrefs, history, addHistoryItem, clearHistory, isSeen, markSeen }}
    >
      {children}
    </AlertPreferencesContext.Provider>
  );
}

export function useAlertPreferences() {
  const ctx = useContext(AlertPreferencesContext);
  if (!ctx) throw new Error("useAlertPreferences must be used inside AlertPreferencesProvider");
  return ctx;
}
