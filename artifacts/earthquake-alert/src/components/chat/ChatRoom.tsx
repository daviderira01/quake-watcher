import { useEffect, useRef, useState, useCallback } from "react";
import {
  ref,
  push,
  onValue,
  set,
  remove,
  update,
} from "firebase/database";
import { Link } from "wouter";
import {
  ArrowLeft,
  MapPin,
  Send,
  Loader2,
  Navigation,
  ExternalLink,
} from "lucide-react";
import { getDb } from "@/lib/firebase";
import { useFirebaseUser, type ChatUser } from "@/lib/firebaseUser";
import { useAlertPreferences } from "@/lib/alertPreferences";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  playReceiveSound,
  playSendSound,
  showChatNotification,
} from "@/lib/chatNotifications";

type MsgStatus = "sent" | "delivered";

interface BaseMsg {
  id: string;
  senderId: string;
  senderName: string;
  timestamp: number;
  status?: MsgStatus;
}
interface TextMsg extends BaseMsg {
  type: "text";
  text: string;
}
interface LocationMsg extends BaseMsg {
  type: "location";
  lat: number;
  lng: number;
}
type ChatMsg = TextMsg | LocationMsg;

function getRoomId(a: string, b: string) {
  return [a, b].sort().join("_");
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getBearing(lat1: number, lng1: number, lat2: number, lng2: number) {
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos((lat2 * Math.PI) / 180);
  const x =
    Math.cos((lat1 * Math.PI) / 180) * Math.sin((lat2 * Math.PI) / 180) -
    Math.sin((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function MessageBubble({
  msg,
  isMe,
  myLat,
  myLng,
  mapBase,
}: {
  msg: ChatMsg;
  isMe: boolean;
  myLat?: number;
  myLng?: number;
  mapBase: string;
}) {
  const { t } = useI18n();
  const time = new Date(msg.timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className={cn("flex gap-2 mb-3", isMe ? "flex-row-reverse" : "flex-row")}>
      {!isMe && (
        <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-xs font-bold text-primary shrink-0 mt-1">
          {msg.senderName.charAt(0).toUpperCase()}
        </div>
      )}
      <div className={cn("max-w-[72%] space-y-1", isMe ? "items-end" : "items-start", "flex flex-col")}>
        {!isMe && (
          <span className="text-xs text-muted-foreground ml-1">{msg.senderName}</span>
        )}

        {msg.type === "text" ? (
          <div
            className={cn(
              "px-3 py-2 rounded-2xl text-sm leading-relaxed",
              isMe
                ? "bg-primary text-primary-foreground rounded-tr-sm"
                : "bg-card border border-border text-foreground rounded-tl-sm"
            )}
          >
            {msg.text}
          </div>
        ) : (
          <div
            className={cn(
              "rounded-2xl border overflow-hidden",
              isMe
                ? "bg-primary/20 border-primary/30 rounded-tr-sm"
                : "bg-card border-border rounded-tl-sm"
            )}
          >
            <div className="flex items-center gap-2 px-3 py-2 bg-blue-500/10 border-b border-blue-500/20">
              <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
              <span className="text-xs font-semibold text-blue-400">
                {t("chat.location.shared")}
              </span>
            </div>
            <div className="px-3 py-2 space-y-1.5">
              <div className="text-xs text-muted-foreground font-mono">
                {msg.lat.toFixed(5)}, {msg.lng.toFixed(5)}
              </div>
              {myLat != null && myLng != null && !isMe && (
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Navigation className="w-3 h-3" />
                    {Math.round(haversineKm(myLat, myLng, msg.lat, msg.lng))} km
                  </span>
                  <span>{Math.round(getBearing(myLat, myLng, msg.lat, msg.lng))}°</span>
                </div>
              )}
              <a
                href={`${mapBase}?lat=${msg.lat}&lng=${msg.lng}`}
                className="flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <ExternalLink className="w-3 h-3" />
                {t("chat.location.viewOnMap")}
              </a>
            </div>
          </div>
        )}

        <span className={cn("flex items-center gap-0.5 text-xs text-muted-foreground/60 px-1", isMe && "justify-end")}>
          {time}
          {isMe && (
            <span
              title={msg.status === "delivered" ? t("chat.status.delivered") : t("chat.status.sent")}
              className={cn("ml-0.5", msg.status === "delivered" ? "text-primary" : "text-muted-foreground/50")}
            >
              {msg.status === "delivered" ? "✓✓" : "✓"}
            </span>
          )}
        </span>
      </div>
    </div>
  );
}

export function ChatRoom({
  otherUserId,
  myLocation,
}: {
  otherUserId: string;
  myLocation?: { lat: number; lng: number };
}) {
  const { user } = useFirebaseUser();
  const { t } = useI18n();
  const { prefs } = useAlertPreferences();
  const [otherUser, setOtherUser] = useState<ChatUser | null>(null);
  const [otherOnline, setOtherOnline] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [gettingLoc, setGettingLoc] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const knownMsgIds = useRef<Set<string>>(new Set());
  const isInitialLoad = useRef(true);
  const prefsRef = useRef(prefs);
  useEffect(() => { prefsRef.current = prefs; }, [prefs]);

  if (!user) return null;

  const roomId = getRoomId(user.id, otherUserId);
  const mapBase = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/map`;
  const chatBase = import.meta.env.BASE_URL.replace(/\/$/, "") + "/chat";

  useEffect(() => {
    const otherRef = ref(getDb(), `users/${otherUserId}`);
    const unsub = onValue(otherRef, (snap) => {
      const data = snap.val() as (ChatUser & { online: boolean }) | null;
      if (data) {
        setOtherUser({ id: data.id, name: data.name, email: data.email });
        setOtherOnline(data.online ?? false);
      }
    });
    return () => unsub();
  }, [otherUserId]);

  useEffect(() => {
    isInitialLoad.current = true;
    knownMsgIds.current = new Set();

    const msgsRef = ref(getDb(), `messages/${roomId}`);
    const unsub = onValue(msgsRef, (snap) => {
      const data = snap.val() as Record<string, Omit<ChatMsg, "id">> | null;
      if (!data) { setMessages([]); isInitialLoad.current = false; return; }

      const list = Object.entries(data)
        .map(([id, m]) => ({ ...m, id } as ChatMsg))
        .sort((a, b) => a.timestamp - b.timestamp);
      setMessages(list);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);

      const pendingDelivery: Record<string, string> = {};
      const newIncomingMsgs: Array<{ id: string; msg: Omit<ChatMsg, "id"> }> = [];

      for (const [id, msg] of Object.entries(data)) {
        if (msg.senderId === otherUserId && msg.status !== "delivered") {
          pendingDelivery[`messages/${roomId}/${id}/status`] = "delivered";
        }
        if (!knownMsgIds.current.has(id) && !isInitialLoad.current && msg.senderId === otherUserId) {
          newIncomingMsgs.push({ id, msg });
        }
        knownMsgIds.current.add(id);
      }

      if (Object.keys(pendingDelivery).length > 0) {
        void update(ref(getDb(), "/"), pendingDelivery);
      }

      if (newIncomingMsgs.length > 0) {
        const p = prefsRef.current;
        const latest = newIncomingMsgs[newIncomingMsgs.length - 1];
        const preview =
          latest.msg.type === "location"
            ? "📍 " + t("chat.location.shared")
            : (latest.msg as { text: string }).text;

        if (p.chatSound) {
          playReceiveSound();
        }
        if (p.chatNotifications && document.visibilityState !== "visible") {
          const name = (latest.msg as { senderName: string }).senderName || "";
          showChatNotification(name, preview, otherUserId, chatBase);
        }
      }

      isInitialLoad.current = false;
    });
    return () => unsub();
  }, [roomId, otherUserId, t, chatBase]);

  useEffect(() => {
    const typingRef = ref(getDb(), `typing/${roomId}/${otherUserId}`);
    const unsub = onValue(typingRef, (snap) => {
      setOtherTyping(snap.val() === true);
    });
    return () => unsub();
  }, [roomId, otherUserId]);

  useEffect(() => {
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
  }, [messages, otherTyping]);

  const setMyTyping = useCallback((typing: boolean) => {
    const typingRef = ref(getDb(), `typing/${roomId}/${user.id}`);
    if (typing) {
      void set(typingRef, true);
    } else {
      void remove(typingRef);
    }
  }, [roomId, user.id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);
    setMyTyping(true);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => setMyTyping(false), 2000);
  };

  const sendText = async () => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setText("");
    setMyTyping(false);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    await push(ref(getDb(), `messages/${roomId}`), {
      type: "text",
      text: trimmed,
      senderId: user.id,
      senderName: user.name,
      timestamp: Date.now(),
      status: "sent",
    });
    if (prefsRef.current.chatSound) playSendSound();
    setSending(false);
    inputRef.current?.focus();
  };

  const sendLocation = async () => {
    if (gettingLoc) return;
    setGettingLoc(true);
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
        })
      );
      await push(ref(getDb(), `messages/${roomId}`), {
        type: "location",
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        senderId: user.id,
        senderName: user.name,
        timestamp: Date.now(),
        status: "sent",
      });
      if (prefsRef.current.chatSound) playSendSound();
    } catch {
    } finally {
      setGettingLoc(false);
    }
  };


  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 p-3 border-b border-border bg-card/50">
        <Link
          href="/chat"
          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="relative shrink-0">
          <div className="w-9 h-9 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-sm font-bold text-primary">
            {otherUser?.name.charAt(0).toUpperCase() ?? "?"}
          </div>
          <span
            className={cn(
              "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-background",
              otherOnline ? "bg-green-400" : "bg-muted-foreground/40"
            )}
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-foreground truncate">
            {otherUser?.name ?? "..."}
          </div>
          <div className={cn("text-xs", otherOnline ? "text-green-400" : "text-muted-foreground")}>
            {otherOnline ? t("chat.users.online") : t("chat.users.offline")}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-32">
            <p className="text-sm text-muted-foreground">{t("chat.message.noMessages")}</p>
          </div>
        )}
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            msg={msg}
            isMe={msg.senderId === user.id}
            myLat={myLocation?.lat}
            myLng={myLocation?.lng}
            mapBase={mapBase}
          />
        ))}
        {otherTyping && (
          <div className="flex gap-2 mb-2 items-end">
            <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-xs font-bold text-primary shrink-0">
              {otherUser?.name.charAt(0).toUpperCase() ?? "?"}
            </div>
            <div className="bg-card border border-border rounded-2xl rounded-tl-sm px-4 py-2.5 flex items-center gap-2">
              <span className="text-xs text-muted-foreground italic">
                {t("chat.typing").replace("{name}", otherUser?.name ?? "...")}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce shrink-0" style={{ animationDelay: "0ms" }} />
              <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce shrink-0" style={{ animationDelay: "150ms" }} />
              <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce shrink-0" style={{ animationDelay: "300ms" }} />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-border bg-card/30">
        <div className="flex items-center gap-2">
          <button
            onClick={() => void sendLocation()}
            disabled={gettingLoc}
            title={t("chat.location.share")}
            className={cn(
              "p-2.5 rounded-xl border transition-colors shrink-0",
              "border-border bg-card hover:bg-accent text-muted-foreground hover:text-primary",
              gettingLoc && "opacity-50 cursor-not-allowed"
            )}
          >
            {gettingLoc ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <MapPin className="w-4 h-4" />
            )}
          </button>

          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={handleInputChange}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void sendText(); } }}
            onBlur={() => setMyTyping(false)}
            placeholder={t("chat.message.placeholder")}
            className={cn(
              "flex-1 px-3 py-2.5 rounded-xl border bg-card text-sm text-foreground",
              "focus:outline-none focus:ring-2 focus:ring-primary/50 border-border",
              "placeholder:text-muted-foreground"
            )}
            disabled={sending}
          />

          <button
            onClick={() => void sendText()}
            disabled={!text.trim() || sending}
            className={cn(
              "p-2.5 rounded-xl transition-colors shrink-0",
              "bg-primary text-primary-foreground hover:bg-primary/90",
              (!text.trim() || sending) && "opacity-40 cursor-not-allowed"
            )}
          >
            {sending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
