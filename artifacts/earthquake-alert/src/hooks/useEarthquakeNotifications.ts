import { useEffect, useRef, useCallback, useState } from "react";
import {
  useGetEarthquakes,
  getGetEarthquakesQueryKey,
} from "@workspace/api-client-react";
import { useUserLocation } from "./useLocation";
import {
  useAlertPreferences,
  type AlertHistoryItem,
} from "@/lib/alertPreferences";
import { useI18n } from "@/lib/i18n";

export interface ActiveBanner {
  id: string;
  magnitude: number;
  place: string;
  distanceKm: number;
  alertedAt: number;
}

function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLng = (lng2 - lng1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function useEarthquakeNotifications() {
  const { location } = useUserLocation();
  const { prefs, isSeen, markSeen, addHistoryItem } = useAlertPreferences();
  const { t } = useI18n();
  const swRegRef = useRef<ServiceWorkerRegistration | null>(null);
  const [activeBanner, setActiveBanner] = useState<ActiveBanner | null>(null);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const swUrl = import.meta.env.BASE_URL.replace(/\/$/, "") + "/sw.js";
    navigator.serviceWorker
      .register(swUrl)
      .then((reg) => {
        swRegRef.current = reg;
      })
      .catch(() => {});
  }, []);

  const sendNotification = useCallback(
    async (mag: number, distKm: number, id: string) => {
      const title = t("notif.title");
      const body = t("notif.body")
        .replace("{mag}", mag.toFixed(1))
        .replace("{dist}", Math.round(distKm).toString());

      if (prefs.vibration && "vibrate" in navigator) {
        navigator.vibrate([300, 100, 300, 100, 300]);
      }

      if (prefs.sound) {
        try {
          const ctx = new AudioContext();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.type = "sine";
          osc.frequency.setValueAtTime(880, ctx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(
            440,
            ctx.currentTime + 0.6
          );
          gain.gain.setValueAtTime(0.25, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(
            0.001,
            ctx.currentTime + 1.5
          );
          osc.start(ctx.currentTime);
          osc.stop(ctx.currentTime + 1.5);
        } catch {}
      }

      if (Notification.permission !== "granted") return;

      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");
      const opts: NotificationOptions = {
        body,
        icon: baseUrl + "/favicon.svg",
        badge: baseUrl + "/favicon.svg",
        tag: `eq-${id}`,
        requireInteraction: false,
      };

      if (swRegRef.current) {
        await swRegRef.current.showNotification(title, opts).catch(() => {});
      } else {
        try {
          new Notification(title, opts);
        } catch {}
      }
    },
    [prefs.vibration, prefs.sound, t]
  );

  const eqParams = {
    minMagnitude: prefs.magnitudeThreshold as number,
    limit: 100,
    days: 1,
  };

  const { data: earthquakes } = useGetEarthquakes(eqParams, {
    query: {
      queryKey: [
        ...getGetEarthquakesQueryKey(eqParams),
        "notif",
        prefs.magnitudeThreshold,
      ],
      refetchInterval: prefs.enabled && location ? 30000 : false,
      enabled: prefs.enabled && !!location,
    },
  });

  useEffect(() => {
    if (!prefs.enabled || !location || !earthquakes?.length) return;

    for (const eq of earthquakes) {
      if (isSeen(eq.id)) continue;
      const dist = haversineKm(
        location.lat,
        location.lng,
        eq.latitude,
        eq.longitude
      );
      if (dist > prefs.distanceThreshold) continue;
      if (eq.magnitude < prefs.magnitudeThreshold) continue;

      markSeen(eq.id);

      const item: AlertHistoryItem = {
        id: eq.id,
        magnitude: eq.magnitude,
        place: eq.place,
        distanceKm: dist,
        time: eq.time,
        alertedAt: Date.now(),
      };

      addHistoryItem(item);
      void sendNotification(eq.magnitude, dist, eq.id);
      setActiveBanner({
        id: eq.id,
        magnitude: eq.magnitude,
        place: eq.place,
        distanceKm: dist,
        alertedAt: Date.now(),
      });
      break;
    }
  }, [
    earthquakes,
    location,
    prefs.enabled,
    prefs.distanceThreshold,
    prefs.magnitudeThreshold,
    isSeen,
    markSeen,
    addHistoryItem,
    sendNotification,
  ]);

  const dismissBanner = useCallback(() => setActiveBanner(null), []);

  return { activeBanner, dismissBanner };
}
