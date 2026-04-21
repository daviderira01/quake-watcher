import { useState } from "react";
import { MessageCircle, User, Mail, Loader2 } from "lucide-react";
import { useFirebaseUser } from "@/lib/firebaseUser";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function UserRegistration() {
  const { register } = useFirebaseUser();
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError("");
    if (!name.trim()) {
      setError(t("chat.register.nameRequired"));
      return;
    }
    if (!isValidEmail(email)) {
      setError(t("chat.register.emailInvalid"));
      return;
    }
    setLoading(true);
    try {
      await register(name.trim(), email.trim().toLowerCase());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-full flex items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center mx-auto">
            <MessageCircle className="w-7 h-7 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">{t("chat.register.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("chat.register.subtitle")}</p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-muted-foreground" />
              {t("chat.register.name")}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("chat.register.namePlaceholder")}
              className={cn(
                "w-full px-3 py-2.5 rounded-lg border bg-card text-foreground text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary/50 border-border",
                "placeholder:text-muted-foreground"
              )}
              disabled={loading}
              autoComplete="name"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-muted-foreground" />
              {t("chat.register.email")}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("chat.register.emailPlaceholder")}
              className={cn(
                "w-full px-3 py-2.5 rounded-lg border bg-card text-foreground text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary/50 border-border",
                "placeholder:text-muted-foreground"
              )}
              disabled={loading}
              autoComplete="email"
            />
          </div>

          {error && (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className={cn(
              "w-full py-2.5 rounded-lg text-sm font-semibold transition-colors",
              "bg-primary text-primary-foreground hover:bg-primary/90",
              loading && "opacity-60 cursor-not-allowed"
            )}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                {t("chat.register.joining")}
              </span>
            ) : (
              t("chat.register.join")
            )}
          </button>
        </form>

        <p className="text-center text-xs text-muted-foreground">
          {t("chat.register.noPassword")}
        </p>
      </div>
    </div>
  );
}
