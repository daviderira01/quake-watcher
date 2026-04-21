import { AlertTriangle, Clock, Layers, MapPin } from "lucide-react";
import {
  cn,
  getMagnitudeColor,
  getMagnitudeBg,
  getMagnitudeLabel,
  formatTimeAgo,
  isRecent,
  formatDepth,
} from "@/lib/utils";

interface Earthquake {
  id: string;
  magnitude: number;
  place: string;
  time: number;
  depth: number;
  tsunami: number;
  alert: string | null;
  title: string;
  latitude: number;
  longitude: number;
}

interface EarthquakeCardProps {
  earthquake: Earthquake;
  compact?: boolean;
}

export function EarthquakeCard({ earthquake, compact = false }: EarthquakeCardProps) {
  const recent = isRecent(earthquake.time);

  if (compact) {
    return (
      <div
        data-testid={`earthquake-card-${earthquake.id}`}
        className={cn(
          "flex items-center gap-3 p-3 rounded-md border transition-all",
          getMagnitudeBg(earthquake.magnitude),
          recent && earthquake.magnitude >= 5 && "glow-red"
        )}
      >
        <div className={cn("text-xl font-bold font-mono w-12 text-center", getMagnitudeColor(earthquake.magnitude))}>
          {earthquake.magnitude.toFixed(1)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground truncate">{earthquake.place}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs text-muted-foreground font-mono">{formatTimeAgo(earthquake.time)}</span>
            {earthquake.tsunami === 1 && (
              <span className="text-xs text-red-400 font-semibold">TSUNAMI</span>
            )}
            {recent && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 eq-pulse inline-block" />
            )}
          </div>
        </div>
        <div className="text-xs text-muted-foreground font-mono text-right shrink-0">
          {formatDepth(earthquake.depth)}
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid={`earthquake-card-${earthquake.id}`}
      className={cn(
        "p-4 rounded-lg border transition-all hover:border-opacity-70",
        getMagnitudeBg(earthquake.magnitude)
      )}
    >
      <div className="flex items-start gap-4">
        <div className="text-center shrink-0">
          <div className={cn("text-3xl font-bold font-mono", getMagnitudeColor(earthquake.magnitude))}>
            {earthquake.magnitude.toFixed(1)}
          </div>
          <div className={cn("text-xs font-medium mt-0.5", getMagnitudeColor(earthquake.magnitude))}>
            {getMagnitudeLabel(earthquake.magnitude)}
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-foreground">{earthquake.place}</h3>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="w-3 h-3" />
              {formatTimeAgo(earthquake.time)}
              {recent && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 eq-pulse inline-block" />}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Layers className="w-3 h-3" />
              Depth: {formatDepth(earthquake.depth)}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="w-3 h-3" />
              {earthquake.latitude.toFixed(2)}, {earthquake.longitude.toFixed(2)}
            </div>
            {earthquake.tsunami === 1 && (
              <div className="flex items-center gap-1.5 text-xs text-red-400 font-semibold">
                <AlertTriangle className="w-3 h-3" />
                Tsunami Warning
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
