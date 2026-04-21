import { useState } from "react";
import { Activity, AlertTriangle, Brain, Globe, MapPin, RefreshCw, TrendingUp } from "lucide-react";
import {
  useGetEarthquakes,
  getGetEarthquakesQueryKey,
  useGetEarthquakeStats,
  getGetEarthquakeStatsQueryKey,
  useGetAlerts,
  getGetAlertsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { EarthquakeCard } from "@/components/earthquakes/EarthquakeCard";
import { useUserLocation } from "@/hooks/useLocation";
import { cn, getAlertBg, getAlertColor, getMagnitudeColor } from "@/lib/utils";

export default function Dashboard() {
  const [minMagnitude, setMinMagnitude] = useState(2.5);
  const [days, setDays] = useState(7);
  const queryClient = useQueryClient();
  const { location, loading: locLoading, error: locError, requestLocation } = useUserLocation();

  const eqParams = {
    minMagnitude,
    limit: 20,
    days,
    lat: location?.lat ?? undefined,
    lng: location?.lng ?? undefined,
  };

  const { data: earthquakes, isLoading: eqLoading, refetch } = useGetEarthquakes(eqParams, {
    query: {
      queryKey: getGetEarthquakesQueryKey(eqParams),
      refetchInterval: 60000,
    },
  });

  const { data: stats, isLoading: statsLoading } = useGetEarthquakeStats({ days }, {
    query: {
      queryKey: getGetEarthquakeStatsQueryKey({ days }),
      refetchInterval: 120000,
    },
  });

  const alertParams = {
    lat: location?.lat ?? undefined,
    lng: location?.lng ?? undefined,
    radius: 500,
  };

  const { data: alerts, isLoading: alertsLoading } = useGetAlerts(alertParams, {
    query: {
      queryKey: getGetAlertsQueryKey(alertParams),
      refetchInterval: 60000,
    },
  });

  const handleRefresh = () => {
    void queryClient.invalidateQueries({ queryKey: getGetEarthquakesQueryKey(eqParams) });
    void queryClient.invalidateQueries({ queryKey: getGetEarthquakeStatsQueryKey({ days }) });
    void queryClient.invalidateQueries({ queryKey: getGetAlertsQueryKey(alertParams) });
    void refetch();
  };

  const topAlerts = (alerts ?? []).filter((a) => a.level === "red" || a.level === "orange").slice(0, 3);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Seismic Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5 font-mono">
            Real-time USGS earthquake monitoring
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            LIVE
          </div>
          <button
            data-testid="button-refresh"
            onClick={handleRefresh}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md bg-secondary text-secondary-foreground hover:bg-accent transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
            Refresh
          </button>
        </div>
      </div>

      {/* Critical Alerts Banner */}
      {topAlerts.length > 0 && (
        <div className="space-y-2">
          {topAlerts.map((alert) => (
            <div
              key={alert.id}
              data-testid={`alert-banner-${alert.id}`}
              className={cn(
                "flex items-center gap-3 p-3 rounded-md border",
                getAlertBg(alert.level),
                alert.level === "red" && "glow-red"
              )}
            >
              <AlertTriangle className={cn("w-4 h-4 shrink-0", getAlertColor(alert.level))} />
              <p className="text-sm text-foreground">{alert.message}</p>
              <span className={cn("text-xs font-mono font-bold uppercase ml-auto shrink-0", getAlertColor(alert.level))}>
                {alert.level}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Events"
          value={statsLoading ? "—" : String(stats?.totalCount ?? 0)}
          icon={<Globe className="w-4 h-4" />}
          sub={`Last ${days} days`}
        />
        <StatCard
          label="Max Magnitude"
          value={statsLoading ? "—" : (stats?.maxMagnitude?.toFixed(1) ?? "—")}
          icon={<TrendingUp className="w-4 h-4" />}
          sub="Strongest event"
          valueClass={getMagnitudeColor(stats?.maxMagnitude ?? 0)}
        />
        <StatCard
          label="Major Events"
          value={statsLoading ? "—" : String(stats?.majorCount ?? 0)}
          icon={<AlertTriangle className="w-4 h-4" />}
          sub="M7.0 or greater"
          valueClass="text-red-400"
        />
        <StatCard
          label="Tsunami Alerts"
          value={statsLoading ? "—" : String(stats?.tsunamiCount ?? 0)}
          icon={<Activity className="w-4 h-4" />}
          sub="Active warnings"
          valueClass={(stats?.tsunamiCount ?? 0) > 0 ? "text-red-400" : "text-green-400"}
        />
      </div>

      {/* Location & Filters */}
      <div className="flex flex-wrap items-center gap-4 p-4 rounded-lg bg-card border border-card-border">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium">Your Location:</span>
          {locLoading ? (
            <span className="text-sm text-muted-foreground font-mono">Detecting...</span>
          ) : location ? (
            <span className="text-sm text-green-400 font-mono" data-testid="text-location">
              {location.lat.toFixed(3)}, {location.lng.toFixed(3)}
            </span>
          ) : (
            <button
              data-testid="button-request-location"
              onClick={requestLocation}
              className="text-sm text-primary underline"
            >
              Enable location
            </button>
          )}
          {locError && <span className="text-xs text-red-400">({locError})</span>}
        </div>

        <div className="flex items-center gap-3 ml-auto">
          <label className="text-xs text-muted-foreground font-mono">Min Mag:</label>
          <select
            data-testid="select-min-magnitude"
            value={minMagnitude}
            onChange={(e) => setMinMagnitude(Number(e.target.value))}
            className="text-xs bg-secondary border border-border rounded px-2 py-1 text-foreground font-mono"
          >
            <option value={1.0}>M1.0+</option>
            <option value={2.5}>M2.5+</option>
            <option value={4.0}>M4.0+</option>
            <option value={5.0}>M5.0+</option>
          </select>

          <label className="text-xs text-muted-foreground font-mono">Period:</label>
          <select
            data-testid="select-days"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="text-xs bg-secondary border border-border rounded px-2 py-1 text-foreground font-mono"
          >
            <option value={1}>24 Hours</option>
            <option value={3}>3 Days</option>
            <option value={7}>7 Days</option>
            <option value={30}>30 Days</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Earthquake Feed */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider font-mono">
              Recent Earthquakes
            </h2>
            <span className="text-xs text-muted-foreground font-mono">
              {earthquakes?.length ?? 0} events
            </span>
          </div>

          {eqLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-16 rounded-md bg-card border border-card-border animate-pulse" />
              ))}
            </div>
          ) : earthquakes && earthquakes.length > 0 ? (
            <div className="space-y-2">
              {earthquakes.map((eq) => (
                <EarthquakeCard key={eq.id} earthquake={eq} compact />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Activity className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No earthquakes found for the selected filters</p>
            </div>
          )}
        </div>

        {/* Alerts Panel + AI CTA */}
        <div className="space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider font-mono mb-3">
              Active Alerts
            </h2>
            {alertsLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-16 rounded-md bg-card border border-card-border animate-pulse" />
                ))}
              </div>
            ) : alerts && alerts.length > 0 ? (
              <div className="space-y-2">
                {alerts.slice(0, 5).map((alert) => (
                  <div
                    key={alert.id}
                    data-testid={`alert-item-${alert.id}`}
                    className={cn("p-3 rounded-md border", getAlertBg(alert.level))}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={cn("text-xs font-mono font-bold uppercase", getAlertColor(alert.level))}>
                        {alert.level}
                      </span>
                      <span className="text-xs text-muted-foreground font-mono">
                        M{alert.magnitude.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs text-foreground leading-relaxed">{alert.message}</p>
                    {alert.distance != null && (
                      <p className="text-xs text-muted-foreground mt-1 font-mono">{alert.distance} km away</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-md bg-green-500/10 border border-green-500/30 text-center">
                <p className="text-xs text-green-400 font-medium">No active alerts</p>
                {!location && (
                  <p className="text-xs text-muted-foreground mt-1">Enable location for nearby alerts</p>
                )}
              </div>
            )}
          </div>

          {/* AI Analysis CTA */}
          <Link
            href="/analysis"
            data-testid="link-ai-analysis"
            className="block p-4 rounded-lg border border-primary/30 bg-primary/10 hover:bg-primary/15 transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-md bg-primary/20 border border-primary/40 flex items-center justify-center group-hover:bg-primary/30 transition-colors">
                <Brain className="w-4 h-4 text-primary" />
              </div>
              <span className="text-sm font-semibold text-primary">AI Analysis</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Run AI-powered analysis on current seismic patterns to identify trends and get safety recommendations.
            </p>
            <div className="mt-2 text-xs text-primary font-medium">
              Launch Analysis &rarr;
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  sub,
  valueClass = "text-foreground",
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  sub: string;
  valueClass?: string;
}) {
  return (
    <div data-testid={`stat-${label.toLowerCase().replace(" ", "-")}`} className="p-4 rounded-lg bg-card border border-card-border">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide font-mono">{label}</span>
        <span className="text-muted-foreground">{icon}</span>
      </div>
      <div className={cn("text-3xl font-bold font-mono", valueClass)}>{value}</div>
      <div className="text-xs text-muted-foreground mt-1">{sub}</div>
    </div>
  );
}
