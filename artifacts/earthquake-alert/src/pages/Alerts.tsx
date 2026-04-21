import { AlertTriangle, Bell, BellOff, Clock, MapPin } from "lucide-react";
import { useGetAlerts, getGetAlertsQueryKey } from "@workspace/api-client-react";
import { useUserLocation } from "@/hooks/useLocation";
import { useI18n } from "@/lib/i18n";
import { cn, getAlertBg, getAlertColor, formatTimeAgo } from "@/lib/utils";

const LEVEL_ORDER = { red: 0, orange: 1, yellow: 2, green: 3 };

export default function Alerts() {
  const { location, loading: locLoading, requestLocation } = useUserLocation();
  const { t } = useI18n();

  const alertParams = {
    lat: location?.lat ?? undefined,
    lng: location?.lng ?? undefined,
    radius: 1000,
  };

  const { data: alerts, isLoading } = useGetAlerts(alertParams, {
    query: {
      queryKey: getGetAlertsQueryKey(alertParams),
      refetchInterval: 60000,
    },
  });

  const sorted = [...(alerts ?? [])].sort(
    (a, b) => LEVEL_ORDER[a.level as keyof typeof LEVEL_ORDER] - LEVEL_ORDER[b.level as keyof typeof LEVEL_ORDER]
  );

  const counts = {
    red: sorted.filter((a) => a.level === "red").length,
    orange: sorted.filter((a) => a.level === "orange").length,
    yellow: sorted.filter((a) => a.level === "yellow").length,
    green: sorted.filter((a) => a.level === "green").length,
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">{t("alerts.title")}</h1>
          <p className="text-sm text-muted-foreground mt-0.5 font-mono">
            {t("alerts.subtitle")}
          </p>
        </div>
        {!location && !locLoading && (
          <button
            data-testid="button-enable-location-alerts"
            onClick={requestLocation}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
          >
            <MapPin className="w-3 h-3" />
            {t("alerts.enableLocation")}
          </button>
        )}
      </div>

      {/* Level Summary */}
      <div className="grid grid-cols-4 gap-3">
        {(["red", "orange", "yellow", "green"] as const).map((level) => (
          <div
            key={level}
            data-testid={`alert-count-${level}`}
            className={cn("p-3 rounded-lg border text-center", getAlertBg(level))}
          >
            <div className={cn("text-2xl font-bold font-mono", getAlertColor(level))}>
              {counts[level]}
            </div>
            <div className={cn("text-xs font-medium uppercase font-mono mt-1", getAlertColor(level))}>
              {level}
            </div>
          </div>
        ))}
      </div>

      {/* Location Status */}
      {location && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground p-3 rounded-md bg-card border border-card-border">
          <MapPin className="w-4 h-4 text-primary" />
          <span>{t("alerts.showingNear")} </span>
          <span className="text-foreground font-mono">{location.lat.toFixed(3)}, {location.lng.toFixed(3)}</span>
          <span> {t("alerts.radius")}</span>
        </div>
      )}

      {/* Alert List */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 rounded-lg bg-card border border-card-border animate-pulse" />
          ))}
        </div>
      ) : sorted.length > 0 ? (
        <div className="space-y-3">
          {sorted.map((alert) => (
            <div
              key={alert.id}
              data-testid={`alert-full-${alert.id}`}
              className={cn(
                "p-4 rounded-lg border transition-all",
                getAlertBg(alert.level),
                alert.level === "red" && "glow-red"
              )}
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className={cn("w-5 h-5 shrink-0 mt-0.5", getAlertColor(alert.level))} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className={cn("text-xs font-mono font-bold uppercase px-2 py-0.5 rounded border", getAlertBg(alert.level), getAlertColor(alert.level))}>
                      {alert.level}
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      M{alert.magnitude.toFixed(1)} — {alert.place}
                    </span>
                  </div>
                  <p className="text-sm text-foreground/80 mt-2">{alert.message}</p>
                  <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground font-mono">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatTimeAgo(alert.time)}
                    </span>
                    {alert.distance != null && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {t("common.kmAway", { n: alert.distance })}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-16 text-center">
          {location ? (
            <>
              <BellOff className="w-10 h-10 mx-auto mb-3 text-green-400 opacity-60" />
              <h3 className="text-sm font-medium text-foreground">{t("alerts.noneInArea")}</h3>
              <p className="text-sm text-muted-foreground mt-1">{t("alerts.noneDetected")}</p>
            </>
          ) : (
            <>
              <Bell className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-40" />
              <h3 className="text-sm font-medium text-foreground">{t("alerts.locationRequired")}</h3>
              <p className="text-sm text-muted-foreground mt-1">{t("alerts.enableToSee")}</p>
              <button
                data-testid="button-enable-location-empty"
                onClick={requestLocation}
                className="mt-4 px-4 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
              >
                {t("alerts.enable")}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
