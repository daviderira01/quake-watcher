import { useState } from "react";
import {
  Bell,
  BellOff,
  CheckCircle,
  Clock,
  MapPin,
  Trash2,
  Volume2,
  VolumeX,
  Vibrate,
  AlertTriangle,
  Settings as SettingsIcon,
  MessageSquare,
  Music,
} from "lucide-react";
import { useAlertPreferences, type AlertPreferences } from "@/lib/alertPreferences";
import { useI18n } from "@/lib/i18n";
import { cn, formatTimeAgo } from "@/lib/utils";

type MagThreshold = AlertPreferences["magnitudeThreshold"];
type DistThreshold = AlertPreferences["distanceThreshold"];

const MAG_OPTIONS: MagThreshold[] = [3, 4, 5, 6];
const DIST_OPTIONS: DistThreshold[] = [50, 100, 200];

function Toggle({
  checked,
  onChange,
  label,
  description,
  icon,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => !disabled && onChange(!checked)}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3 rounded-lg border transition-colors text-left",
        checked
          ? "bg-primary/10 border-primary/30 text-foreground"
          : "bg-card border-border text-muted-foreground",
        disabled && "opacity-40 cursor-not-allowed"
      )}
    >
      <div className={cn("shrink-0", checked ? "text-primary" : "text-muted-foreground")}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium">{label}</div>
        {description && (
          <div className="text-xs text-muted-foreground mt-0.5">{description}</div>
        )}
      </div>
      <div
        className={cn(
          "w-10 h-5 rounded-full transition-colors shrink-0 relative",
          checked ? "bg-primary" : "bg-muted"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-5" : "translate-x-0.5"
          )}
        />
      </div>
    </button>
  );
}

export default function Settings() {
  const { t } = useI18n();
  const { prefs, setPrefs, history, clearHistory } = useAlertPreferences();
  const [saved, setSaved] = useState(false);

  const [permission, setPermission] = useState<NotificationPermission>(
    "Notification" in window ? Notification.permission : "denied"
  );

  const requestPermission = async () => {
    if (!("Notification" in window)) return;
    const result = await Notification.requestPermission();
    setPermission(result);
  };

  const update = (patch: Partial<AlertPreferences>) => {
    setPrefs({ ...prefs, ...patch });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground tracking-tight flex items-center gap-2">
            <SettingsIcon className="w-5 h-5 text-primary" />
            {t("settings.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">{t("settings.subtitle")}</p>
        </div>
        {saved && (
          <div className="flex items-center gap-1.5 text-xs text-green-400 font-medium">
            <CheckCircle className="w-4 h-4" />
            {t("settings.saved")}
          </div>
        )}
      </div>

      {/* Notification permission card */}
      <section className="space-y-2">
        <div
          className={cn(
            "flex items-center gap-3 p-4 rounded-lg border",
            permission === "granted"
              ? "bg-green-500/10 border-green-500/30"
              : permission === "denied"
              ? "bg-red-500/10 border-red-500/30"
              : "bg-amber-500/10 border-amber-500/30"
          )}
        >
          <div
            className={cn(
              "p-2 rounded-full",
              permission === "granted"
                ? "bg-green-500/20"
                : permission === "denied"
                ? "bg-red-500/20"
                : "bg-amber-500/20"
            )}
          >
            {permission === "granted" ? (
              <Bell className="w-5 h-5 text-green-400" />
            ) : (
              <BellOff className="w-5 h-5 text-red-400" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-foreground">
              {t("settings.notifications")}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {permission === "granted"
                ? t("settings.permissionGranted")
                : permission === "denied"
                ? t("settings.permissionDenied")
                : t("settings.requestTitle")}
            </div>
          </div>
          {permission !== "granted" && permission !== "denied" && (
            <button
              onClick={() => void requestPermission()}
              className="px-3 py-1.5 bg-primary text-primary-foreground text-xs font-medium rounded-md hover:bg-primary/90 transition-colors shrink-0"
            >
              {t("settings.allow")}
            </button>
          )}
        </div>
      </section>

      {/* Master toggle + preferences */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
          {t("settings.title")}
        </h2>

        <Toggle
          checked={prefs.enabled}
          onChange={(v) => update({ enabled: v })}
          label={t("settings.enabled")}
          description={t("settings.requestBody")}
          icon={prefs.enabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
        />

        {/* Magnitude threshold */}
        <div className="p-4 rounded-lg border border-border bg-card space-y-3">
          <div className="text-sm font-medium text-foreground">
            {t("settings.magnitude")}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {MAG_OPTIONS.map((m) => (
              <button
                key={m}
                onClick={() => update({ magnitudeThreshold: m })}
                className={cn(
                  "py-2 rounded-md text-sm font-bold border transition-colors",
                  prefs.magnitudeThreshold === m
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-secondary text-secondary-foreground border-border hover:bg-accent"
                )}
              >
                M{m}+
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Only alert for earthquakes ≥ M{prefs.magnitudeThreshold}
          </p>
        </div>

        {/* Distance threshold */}
        <div className="p-4 rounded-lg border border-border bg-card space-y-3">
          <div className="text-sm font-medium text-foreground">
            {t("settings.distance")}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {DIST_OPTIONS.map((d) => (
              <button
                key={d}
                onClick={() => update({ distanceThreshold: d })}
                className={cn(
                  "py-2 rounded-md text-sm font-medium border transition-colors",
                  prefs.distanceThreshold === d
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-secondary text-secondary-foreground border-border hover:bg-accent"
                )}
              >
                {d} km
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Only alert for earthquakes within {prefs.distanceThreshold} km
          </p>
        </div>
      </section>

      {/* Sound & Vibration */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
          {t("settings.sound")} &amp; {t("settings.vibration")}
        </h2>

        <Toggle
          checked={prefs.sound}
          onChange={(v) => update({ sound: v })}
          label={t("settings.sound")}
          icon={
            prefs.sound ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )
          }
          disabled={!prefs.enabled}
        />

        <Toggle
          checked={prefs.vibration}
          onChange={(v) => update({ vibration: v })}
          label={t("settings.vibration")}
          icon={<Vibrate className="w-4 h-4" />}
          disabled={!prefs.enabled}
        />
      </section>

      {/* Chat Notifications */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
          {t("settings.chatSection")}
        </h2>

        <Toggle
          checked={prefs.chatNotifications}
          onChange={(v) => update({ chatNotifications: v })}
          label={t("settings.chatNotifications")}
          description={t("settings.chatNotificationsDesc")}
          icon={<MessageSquare className="w-4 h-4" />}
        />

        <Toggle
          checked={prefs.chatSound}
          onChange={(v) => update({ chatSound: v })}
          label={t("settings.chatSound")}
          description={t("settings.chatSoundDesc")}
          icon={prefs.chatSound ? <Music className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        />
      </section>

      {/* Alert History */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
            {t("settings.history")}
          </h2>
          {history.length > 0 && (
            <button
              onClick={clearHistory}
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-red-400 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t("settings.clearHistory")}
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="flex items-center gap-2 p-4 rounded-lg border border-border bg-card text-sm text-muted-foreground">
            <Bell className="w-4 h-4 shrink-0" />
            {t("settings.noHistory")}
          </div>
        ) : (
          <div className="space-y-2">
            {history.map((item) => {
              const mag = item.magnitude;
              const color =
                mag >= 7
                  ? "text-red-400 border-red-500/30 bg-red-500/10"
                  : mag >= 6
                  ? "text-orange-400 border-orange-500/30 bg-orange-500/10"
                  : mag >= 5
                  ? "text-amber-400 border-amber-500/30 bg-amber-500/10"
                  : "text-yellow-400 border-yellow-500/30 bg-yellow-500/10";

              return (
                <div
                  key={`${item.id}-${item.alertedAt}`}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-lg border",
                    color
                  )}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-sm font-bold">
                      <span>M{mag.toFixed(1)}</span>
                      <span className="font-normal text-muted-foreground truncate text-xs">
                        {item.place}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {Math.round(item.distanceKm)} km
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatTimeAgo(item.alertedAt)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
