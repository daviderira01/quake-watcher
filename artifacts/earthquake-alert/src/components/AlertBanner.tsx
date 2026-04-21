import { useState, useEffect } from "react";
import { AlertTriangle, MapPin, Phone, X } from "lucide-react";
import { Link } from "wouter";
import { useI18n } from "@/lib/i18n";
import type { ActiveBanner } from "@/hooks/useEarthquakeNotifications";

interface AlertBannerProps {
  banner: ActiveBanner | null;
  onDismiss: () => void;
}

export function AlertBanner({ banner, onDismiss }: AlertBannerProps) {
  const { t } = useI18n();
  const [countdown, setCountdown] = useState(30);

  useEffect(() => {
    if (!banner) return;
    setCountdown(30);
    const interval = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(interval);
          onDismiss();
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [banner, onDismiss]);

  if (!banner) return null;

  const alertedTime = new Date(banner.alertedAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[9999] bg-red-600 border-b-2 border-red-400 shadow-2xl px-3 sm:px-4 py-2.5 text-white animate-in slide-in-from-top duration-300"
      role="alert"
      aria-live="assertive"
      style={{ backdropFilter: "blur(4px)" }}
    >
      <div className="max-w-5xl mx-auto flex items-center gap-2 sm:gap-3">
        <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse shrink-0" />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm leading-tight">
            <span>M{banner.magnitude.toFixed(1)}</span>
            <span className="text-red-200">·</span>
            <span>{Math.round(banner.distanceKm)} km away</span>
          </div>
          <div className="text-xs text-red-200 truncate leading-tight">
            {banner.place}
          </div>
          <div className="text-[10px] sm:text-xs text-red-300 mt-0.5">
            {t("notif.sentAt").replace("{time}", alertedTime)} &nbsp;·&nbsp; closes in {countdown}s
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <Link
            href="/map"
            onClick={onDismiss}
            className="flex items-center gap-1 px-2 sm:px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white text-[10px] sm:text-xs font-medium rounded-md transition-colors"
          >
            <MapPin className="w-3 h-3" />
            <span className="hidden sm:inline">{t("notif.viewMap")}</span>
          </Link>
          <Link
            href="/emergency"
            onClick={onDismiss}
            className="flex items-center gap-1 px-2 sm:px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white text-[10px] sm:text-xs font-medium rounded-md transition-colors"
          >
            <Phone className="w-3 h-3" />
            <span className="hidden sm:inline">Emergency</span>
          </Link>
          <button
            onClick={onDismiss}
            aria-label="Dismiss alert"
            className="p-1.5 hover:bg-white/20 rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
