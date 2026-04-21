import "leaflet/dist/leaflet.css";
import "./MapView.css";
import { useState, useMemo, useEffect } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, Circle, useMap } from "react-leaflet";
import { AlertTriangle, Globe, MapPin, Navigation } from "lucide-react";
import {
  useGetEarthquakes,
  getGetEarthquakesQueryKey,
} from "@workspace/api-client-react";
import { useUserLocation } from "@/hooks/useLocation";
import { useI18n } from "@/lib/i18n";
import { cn, formatTimeAgo } from "@/lib/utils";

type MapMode = "world" | "nearby";

function getQueryParams(): { lat: number | null; lng: number | null } {
  const params = new URLSearchParams(window.location.search);
  const lat = parseFloat(params.get("lat") ?? "");
  const lng = parseFloat(params.get("lng") ?? "");
  return {
    lat: isFinite(lat) ? lat : null,
    lng: isFinite(lng) ? lng : null,
  };
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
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

function getMagColor(mag: number): string {
  if (mag >= 7) return "#f87171";
  if (mag >= 6) return "#fb923c";
  if (mag >= 5) return "#fbbf24";
  if (mag >= 4) return "#a3e635";
  return "#4ade80";
}

function getMagRadius(mag: number): number {
  if (mag >= 7) return 22;
  if (mag >= 6) return 16;
  if (mag >= 5) return 11;
  if (mag >= 4) return 8;
  return 5;
}

function MapController({
  mode,
  lat,
  lng,
  sharedLat,
  sharedLng,
}: {
  mode: MapMode;
  lat?: number;
  lng?: number;
  sharedLat?: number;
  sharedLng?: number;
}) {
  const map = useMap();
  useEffect(() => {
    if (sharedLat != null && sharedLng != null) {
      map.flyTo([sharedLat, sharedLng], 12, { duration: 1.5 });
    } else if (mode === "nearby" && lat != null && lng != null) {
      map.flyTo([lat, lng], 8, { duration: 1.5 });
    } else if (mode === "world") {
      map.flyTo([20, 0], 2, { duration: 1.5 });
    }
  }, [mode, lat, lng, sharedLat, sharedLng, map]);
  return null;
}

export default function MapView() {
  const [mode, setMode] = useState<MapMode>("world");
  const { location, requestLocation } = useUserLocation();
  const { t } = useI18n();
  const { lat: sharedLat, lng: sharedLng } = getQueryParams();

  const eqParams = {
    minMagnitude: 3.0,
    limit: 500,
    days: 7,
  };

  const { data: earthquakes, isLoading } = useGetEarthquakes(eqParams, {
    query: {
      queryKey: getGetEarthquakesQueryKey(eqParams),
      refetchInterval: mode === "nearby" ? 30000 : 60000,
    },
  });

  const distanceMap = useMemo(() => {
    if (!location || !earthquakes) return new Map<string, number>();
    return new Map(
      earthquakes.map((eq) => [
        eq.id,
        haversineKm(location.lat, location.lng, eq.latitude, eq.longitude),
      ])
    );
  }, [earthquakes, location]);

  const nearbyEqs = useMemo(
    () => (earthquakes ?? []).filter((eq) => (distanceMap.get(eq.id) ?? Infinity) <= 100),
    [earthquakes, distanceMap]
  );

  const danger50 = nearbyEqs.filter(
    (eq) => (distanceMap.get(eq.id) ?? Infinity) <= 50 && eq.magnitude >= 4.0
  );
  const critical50 = danger50.filter((eq) => eq.magnitude >= 5.0);
  const warningLevel =
    critical50.length > 0 ? "red" : danger50.length > 0 ? "orange" : null;

  const displayEqs = mode === "nearby" ? nearbyEqs : (earthquakes ?? []);

  return (
    <div className="p-4 md:p-6 space-y-4">
      {/* Header + toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground tracking-tight">
            {t("map.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5 font-mono">
            {t("map.subtitle")}
          </p>
        </div>

        <div className="flex rounded-lg border border-border overflow-hidden shrink-0">
          <button
            onClick={() => setMode("world")}
            className={cn(
              "flex items-center gap-1.5 px-4 py-2 text-xs font-medium transition-colors",
              mode === "world"
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-accent"
            )}
          >
            <Globe className="w-3.5 h-3.5" />
            {t("map.worldMap")}
          </button>
          <button
            onClick={() => {
              setMode("nearby");
              if (!location) requestLocation();
            }}
            className={cn(
              "flex items-center gap-1.5 px-4 py-2 text-xs font-medium transition-colors",
              mode === "nearby"
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-accent"
            )}
          >
            <Navigation className="w-3.5 h-3.5" />
            {t("map.nearbyMap")}
          </button>
        </div>
      </div>

      {/* Magnitude legend */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        {[
          { color: "#4ade80", label: "M3–3.9" },
          { color: "#a3e635", label: "M4–4.9" },
          { color: "#fbbf24", label: "M5–5.9" },
          { color: "#fb923c", label: "M6–6.9" },
          { color: "#f87171", label: "M7+" },
        ].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-1.5">
            <span
              className="w-3 h-3 rounded-full inline-block"
              style={{ backgroundColor: color }}
            />
            <span className="text-muted-foreground font-mono">{label}</span>
          </div>
        ))}
        <span className="ml-auto text-xs text-muted-foreground font-mono">
          ⟳ {mode === "nearby" ? "30" : "60"}s
        </span>
      </div>

      {/* Nearby warning banner */}
      {mode === "nearby" && warningLevel && (
        <div
          className={cn(
            "flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium",
            warningLevel === "red"
              ? "bg-red-500/20 border-red-500/40 text-red-400"
              : "bg-orange-500/20 border-orange-500/40 text-orange-400"
          )}
        >
          <AlertTriangle className="w-4 h-4 shrink-0 animate-pulse" />
          {t("map.nearbyWarning")}
        </div>
      )}

      {/* No location prompt */}
      {mode === "nearby" && !location && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-lg border border-border bg-secondary/20 text-sm">
          <Navigation className="w-4 h-4 text-primary shrink-0" />
          <span className="text-muted-foreground flex-1">{t("map.enableForNearby")}</span>
          <button
            onClick={requestLocation}
            className="px-3 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
          >
            {t("alerts.enable")}
          </button>
        </div>
      )}

      {/* No nearby quakes */}
      {mode === "nearby" && location && nearbyEqs.length === 0 && !isLoading && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-lg border border-green-500/30 bg-green-500/10 text-green-400 text-sm">
          <MapPin className="w-4 h-4 shrink-0" />
          {t("map.noNearby")}
        </div>
      )}

      {/* Leaflet Map — isolation:isolate keeps Leaflet's internal z-indexes contained */}
      <div
        className="rounded-lg border border-border overflow-hidden"
        style={{ height: "62vh", minHeight: "420px", isolation: "isolate" }}
      >
        {isLoading ? (
          <div className="h-full flex items-center justify-center bg-card">
            <span className="text-muted-foreground font-mono text-sm">
              {t("map.loading")}
            </span>
          </div>
        ) : (
          <MapContainer
            center={[20, 0]}
            zoom={2}
            style={{ height: "100%", width: "100%" }}
            scrollWheelZoom
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
            />

            <MapController
              mode={mode}
              lat={location?.lat}
              lng={location?.lng}
              sharedLat={sharedLat ?? undefined}
              sharedLng={sharedLng ?? undefined}
            />

            {/* Shared location pin from chat */}
            {sharedLat != null && sharedLng != null && (
              <CircleMarker
                center={[sharedLat, sharedLng]}
                radius={12}
                pathOptions={{
                  color: "#3b82f6",
                  fillColor: "#3b82f6",
                  fillOpacity: 0.9,
                  weight: 2,
                }}
              >
                <Popup>
                  <div style={{ fontWeight: "bold", color: "#3b82f6" }}>
                    <span>💬 </span>{t("chat.location.shared")}
                  </div>
                  <div style={{ color: "#94a3b8", fontSize: "12px" }}>
                    {sharedLat.toFixed(5)}, {sharedLng.toFixed(5)}
                  </div>
                </Popup>
              </CircleMarker>
            )}

            {/* Earthquake markers */}
            {displayEqs.map((eq) => {
              const color = getMagColor(eq.magnitude);
              const radius = getMagRadius(eq.magnitude);
              const dist = distanceMap.get(eq.id);
              return (
                <CircleMarker
                  key={eq.id}
                  center={[eq.latitude, eq.longitude]}
                  radius={radius}
                  pathOptions={{
                    color,
                    fillColor: color,
                    fillOpacity: 0.78,
                    weight: eq.magnitude >= 6 ? 2 : 1,
                    opacity: 0.9,
                  }}
                >
                  <Popup>
                    <div style={{ minWidth: "180px" }}>
                      <div
                        style={{
                          fontWeight: "bold",
                          fontSize: "1.1rem",
                          color,
                        }}
                      >
                        M{eq.magnitude.toFixed(1)}
                      </div>
                      <div
                        style={{
                          fontWeight: "600",
                          fontSize: "0.85rem",
                          marginTop: "4px",
                        }}
                      >
                        {eq.place}
                      </div>
                      <div
                        style={{
                          fontSize: "0.75rem",
                          color: "#94a3b8",
                          marginTop: "4px",
                          lineHeight: "1.6",
                        }}
                      >
                        <div>
                          {t("map.depth")}: {eq.depth.toFixed(1)} km
                        </div>
                        {dist != null && (
                          <div>{Math.round(dist)} km away</div>
                        )}
                        <div>{formatTimeAgo(eq.time)}</div>
                      </div>
                      {eq.tsunami === 1 && (
                        <div
                          style={{
                            marginTop: "6px",
                            fontSize: "0.75rem",
                            fontWeight: "600",
                            color: "#f87171",
                          }}
                        >
                          ⚠ {t("map.tsunamiWarning")}
                        </div>
                      )}
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}

            {/* 100km radius circle in nearby mode */}
            {location && mode === "nearby" && (
              <Circle
                center={[location.lat, location.lng]}
                radius={100000}
                pathOptions={{
                  color: "#f97316",
                  fillColor: "#f97316",
                  fillOpacity: 0.05,
                  weight: 1.5,
                  dashArray: "6 4",
                }}
              />
            )}

            {/* User location marker */}
            {location && (
              <CircleMarker
                center={[location.lat, location.lng]}
                radius={8}
                pathOptions={{
                  color: "#f97316",
                  fillColor: "#f97316",
                  fillOpacity: 1,
                  weight: 2,
                }}
              >
                <Popup>
                  <div style={{ fontWeight: "bold", color: "#f97316" }}>
                    {t("map.yourLocation")}
                  </div>
                  <div style={{ color: "#94a3b8", fontSize: "12px" }}>
                    {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                  </div>
                </Popup>
              </CircleMarker>
            )}
          </MapContainer>
        )}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-lg bg-card border border-border">
          <div className="text-xs text-muted-foreground font-mono uppercase tracking-wide">
            {t("map.summary")}
          </div>
          <div className="text-2xl font-bold font-mono text-foreground mt-0.5">
            {displayEqs.length}
          </div>
          <div className="text-xs text-muted-foreground">{t("map.eventsShown")}</div>
        </div>

        {mode === "nearby" && location && (
          <>
            <div className="p-3 rounded-lg bg-card border border-border">
              <div className="text-xs text-muted-foreground font-mono uppercase tracking-wide">
                {t("map.nearbyRadius")}
              </div>
              <div className="text-2xl font-bold font-mono text-foreground mt-0.5">
                {nearbyEqs.length}
              </div>
              <div className="text-xs text-muted-foreground">100 km</div>
            </div>

            <div className="p-3 rounded-lg bg-card border border-border">
              <div className="text-xs text-muted-foreground font-mono uppercase tracking-wide">
                M5+ &lt;50km
              </div>
              <div
                className={cn(
                  "text-2xl font-bold font-mono mt-0.5",
                  critical50.length > 0 ? "text-red-400" : "text-green-400"
                )}
              >
                {critical50.length}
              </div>
              <div className="text-xs text-muted-foreground">
                {critical50.length > 0 ? "⚠ Danger" : "✓ Clear"}
              </div>
            </div>
          </>
        )}

        {location && (
          <div className="p-3 rounded-lg bg-primary/10 border border-primary/30">
            <div className="flex items-center gap-1 text-xs text-primary font-mono uppercase tracking-wide">
              <MapPin className="w-3 h-3" />
              {t("map.yourLocation")}
            </div>
            <div className="text-xs text-muted-foreground font-mono mt-1">
              {location.lat.toFixed(3)}, {location.lng.toFixed(3)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
