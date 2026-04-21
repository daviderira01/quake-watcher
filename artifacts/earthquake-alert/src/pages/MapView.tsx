import { useState } from "react";
import { MapPin, ZoomIn, ZoomOut } from "lucide-react";
import { useGetEarthquakes, getGetEarthquakesQueryKey } from "@workspace/api-client-react";
import { useUserLocation } from "@/hooks/useLocation";
import { useI18n } from "@/lib/i18n";
import { cn, getMagnitudeColor, getMagnitudeLabel, formatTimeAgo, isRecent } from "@/lib/utils";

function projectCoords(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng + 180) / 360) * 100;
  const latRad = (lat * Math.PI) / 180;
  const mercN = Math.log(Math.tan(Math.PI / 4 + latRad / 2));
  const y = 50 - (mercN / Math.PI) * 50;
  return { x, y };
}

export default function MapView() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { location } = useUserLocation();
  const { t } = useI18n();

  const eqParams = {
    minMagnitude: 4.0,
    limit: 200,
    days: 7,
  };

  const { data: earthquakes, isLoading } = useGetEarthquakes(eqParams, {
    query: {
      queryKey: getGetEarthquakesQueryKey(eqParams),
      refetchInterval: 120000,
    },
  });

  const selected = earthquakes?.find((eq) => eq.id === selectedId) ?? null;

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">{t("map.title")}</h1>
          <p className="text-sm text-muted-foreground mt-0.5 font-mono">
            {t("map.subtitle")}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 rounded-full bg-green-500 inline-block" />
            <span className="text-muted-foreground">M4-4.9</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 rounded-full bg-yellow-500 inline-block" />
            <span className="text-muted-foreground">M5-5.9</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 rounded-full bg-orange-500 inline-block" />
            <span className="text-muted-foreground">M6-6.9</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 rounded-full bg-red-500 inline-block" />
            <span className="text-muted-foreground">M7+</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Map SVG */}
        <div className="lg:col-span-3 rounded-lg border border-card-border bg-card overflow-hidden">
          {isLoading ? (
            <div className="h-96 flex items-center justify-center">
              <div className="text-muted-foreground font-mono text-sm">{t("map.loading")}</div>
            </div>
          ) : (
            <div className="relative w-full" style={{ paddingBottom: "50%" }}>
              <svg
                className="absolute inset-0 w-full h-full"
                viewBox="0 0 100 50"
                data-testid="map-svg"
              >
                {/* Ocean background */}
                <rect width="100" height="50" fill="hsl(220 20% 9%)" />

                {/* Grid lines */}
                {[-60, -30, 0, 30, 60].map((lat) => {
                  const { y } = projectCoords(lat, 0);
                  return (
                    <line
                      key={lat}
                      x1="0" y1={y} x2="100" y2={y}
                      stroke="hsl(220 15% 18%)" strokeWidth="0.1"
                    />
                  );
                })}
                {[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((lng) => {
                  const { x } = projectCoords(0, lng);
                  return (
                    <line
                      key={lng}
                      x1={x} y1="0" x2={x} y2="50"
                      stroke="hsl(220 15% 18%)" strokeWidth="0.1"
                    />
                  );
                })}

                {/* Equator */}
                <line x1="0" y1="50" x2="100" y2="50" stroke="hsl(220 15% 22%)" strokeWidth="0.2" />

                {/* Simplified continent outlines (as background regions) */}
                {/* North America */}
                <ellipse cx="17" cy="22" rx="10" ry="12" fill="hsl(220 18% 13%)" opacity="0.8" />
                {/* South America */}
                <ellipse cx="24" cy="38" rx="6" ry="8" fill="hsl(220 18% 13%)" opacity="0.8" />
                {/* Europe */}
                <ellipse cx="51" cy="20" rx="5" ry="5" fill="hsl(220 18% 13%)" opacity="0.8" />
                {/* Africa */}
                <ellipse cx="52" cy="33" rx="6" ry="9" fill="hsl(220 18% 13%)" opacity="0.8" />
                {/* Asia */}
                <ellipse cx="68" cy="22" rx="15" ry="12" fill="hsl(220 18% 13%)" opacity="0.8" />
                {/* Australia */}
                <ellipse cx="79" cy="38" rx="6" ry="5" fill="hsl(220 18% 13%)" opacity="0.8" />

                {/* Earthquake dots */}
                {earthquakes?.map((eq) => {
                  const { x, y } = projectCoords(eq.latitude, eq.longitude);
                  const r = Math.max(0.4, (eq.magnitude - 3) * 0.35);
                  const isSelected = eq.id === selectedId;
                  const recent = isRecent(eq.time);

                  let fill = "#4ade80";
                  if (eq.magnitude >= 7) fill = "#f87171";
                  else if (eq.magnitude >= 6) fill = "#fb923c";
                  else if (eq.magnitude >= 5) fill = "#fbbf24";

                  return (
                    <g key={eq.id} onClick={() => setSelectedId(eq.id === selectedId ? null : eq.id)}>
                      {recent && (
                        <circle
                          cx={x} cy={y} r={r * 2}
                          fill={fill} opacity="0.15"
                        />
                      )}
                      <circle
                        cx={x} cy={y} r={r}
                        fill={fill}
                        opacity={isSelected ? 1 : 0.75}
                        stroke={isSelected ? "white" : "none"}
                        strokeWidth="0.2"
                        style={{ cursor: "pointer" }}
                      />
                    </g>
                  );
                })}

                {/* User location */}
                {location && (() => {
                  const { x, y } = projectCoords(location.lat, location.lng);
                  return (
                    <g>
                      <circle cx={x} cy={y} r="0.8" fill="hsl(25 90% 52%)" opacity="0.3" />
                      <circle cx={x} cy={y} r="0.4" fill="hsl(25 90% 52%)" />
                      <line x1={x - 0.8} y1={y} x2={x + 0.8} y2={y} stroke="hsl(25 90% 52%)" strokeWidth="0.1" />
                      <line x1={x} y1={y - 0.8} x2={x} y2={y + 0.8} stroke="hsl(25 90% 52%)" strokeWidth="0.1" />
                    </g>
                  );
                })()}
              </svg>
            </div>
          )}
        </div>

        {/* Selected Earthquake Detail */}
        <div className="space-y-3">
          {selected ? (
            <div className="p-4 rounded-lg bg-card border border-card-border space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-muted-foreground">{t("map.selectedEvent")}</span>
                <button
                  data-testid="button-deselect"
                  onClick={() => setSelectedId(null)}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  {t("common.clear")}
                </button>
              </div>
              <div className={cn("text-4xl font-bold font-mono", getMagnitudeColor(selected.magnitude))}>
                M{selected.magnitude.toFixed(1)}
              </div>
              <div className={cn("text-sm font-medium", getMagnitudeColor(selected.magnitude))}>
                {getMagnitudeLabel(selected.magnitude)}
              </div>
              <div className="text-sm text-foreground">{selected.place}</div>
              <div className="space-y-1 text-xs text-muted-foreground font-mono">
                <div>{t("map.depth")}: {selected.depth.toFixed(1)} km</div>
                <div>{t("map.lat")}: {selected.latitude.toFixed(3)}</div>
                <div>{t("map.lng")}: {selected.longitude.toFixed(3)}</div>
                <div>{formatTimeAgo(selected.time)}</div>
              </div>
              {selected.tsunami === 1 && (
                <div className="text-xs text-red-400 font-semibold bg-red-500/10 border border-red-500/30 rounded p-2">
                  {t("map.tsunamiWarning")}
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-lg bg-card border border-card-border text-center">
              <MapPin className="w-6 h-6 mx-auto mb-2 text-muted-foreground opacity-50" />
              <p className="text-xs text-muted-foreground">{t("map.clickHint")}</p>
            </div>
          )}

          <div className="p-4 rounded-lg bg-card border border-card-border">
            <div className="text-xs font-mono text-muted-foreground mb-2">{t("map.summary")}</div>
            <div className="text-2xl font-bold font-mono text-foreground">{earthquakes?.length ?? 0}</div>
            <div className="text-xs text-muted-foreground mt-1">{t("map.eventsShown")}</div>
          </div>

          {location && (
            <div className="p-4 rounded-lg bg-primary/10 border border-primary/30">
              <div className="flex items-center gap-2 text-xs font-mono text-primary mb-1">
                <MapPin className="w-3 h-3" />
                {t("map.yourLocation")}
              </div>
              <div className="text-xs text-muted-foreground font-mono">
                {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
