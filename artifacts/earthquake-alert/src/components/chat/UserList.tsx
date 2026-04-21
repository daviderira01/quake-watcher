import { useEffect, useState } from "react";
import { ref, onValue } from "firebase/database";
import { Link } from "wouter";
import { Users, LogOut } from "lucide-react";
import { getDb } from "@/lib/firebase";
import { useFirebaseUser, type ChatUser } from "@/lib/firebaseUser";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface FirebaseUser extends ChatUser {
  online: boolean;
  lastSeen: number;
}

function timeAgoShort(
  ts: number,
  t: (key: string) => string
): string {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return t("chat.time.justNow");
  if (m < 60) return t("chat.time.minutesAgo").replace("{n}", String(m));
  const h = Math.floor(m / 60);
  if (h < 24) return t("chat.time.hoursAgo").replace("{n}", String(h));
  return t("chat.time.daysAgo").replace("{n}", String(Math.floor(h / 24)));
}

export function UserList() {
  const { user, logout } = useFirebaseUser();
  const { t } = useI18n();
  const [users, setUsers] = useState<FirebaseUser[]>([]);

  useEffect(() => {
    const usersRef = ref(getDb(), "users");
    const unsub = onValue(usersRef, (snap) => {
      const data = snap.val() as Record<string, FirebaseUser> | null;
      if (!data) { setUsers([]); return; }
      const list = Object.values(data)
        .filter((u) => u.id !== user?.id)
        .sort((a, b) => {
          if (a.online && !b.online) return -1;
          if (!a.online && b.online) return 1;
          return (b.lastSeen || 0) - (a.lastSeen || 0);
        });
      setUsers(list);
    });
    return () => unsub();
  }, [user?.id]);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-primary" />
          <div>
            <h1 className="text-base font-bold text-foreground">{t("chat.title")}</h1>
            <p className="text-xs text-muted-foreground">{t("chat.subtitle")}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-right">
            <div className="text-xs font-medium text-foreground">{user?.name}</div>
            <div className="flex items-center gap-1 text-xs text-green-400">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" />
              {t("chat.users.online")}
            </div>
          </div>
          <button
            onClick={logout}
            title={t("chat.logout")}
            className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Users list */}
      <div className="flex-1 overflow-y-auto p-2">
        {users.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-center space-y-2">
            <Users className="w-10 h-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">{t("chat.users.noUsers")}</p>
            <p className="text-xs text-muted-foreground/60">{t("chat.users.waitingFor")}</p>
          </div>
        ) : (
          <div className="space-y-1">
            {users.map((u) => (
              <Link
                key={u.id}
                href={`/chat/${u.id}`}
                className={cn(
                  "flex items-center gap-3 px-3 py-3 rounded-lg transition-colors",
                  "hover:bg-accent cursor-pointer"
                )}
              >
                <div className="relative shrink-0">
                  <div className="w-10 h-10 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-sm font-bold text-primary">
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <span
                    className={cn(
                      "absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-background",
                      u.online ? "bg-green-400" : "bg-muted-foreground/40"
                    )}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-foreground truncate">{u.name}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {u.online
                      ? t("chat.users.online")
                      : u.lastSeen
                      ? t("chat.users.lastSeen").replace("{time}", timeAgoShort(u.lastSeen, t))
                      : t("chat.users.offline")}
                  </div>
                </div>
                <div
                  className={cn(
                    "text-xs font-medium px-2 py-0.5 rounded-full",
                    u.online
                      ? "bg-green-500/20 text-green-400"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {u.online ? "●" : "○"}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
