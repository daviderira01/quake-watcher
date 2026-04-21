import { useState } from "react";
import { AlertTriangle, Brain, CheckCircle, Info, Loader2, TrendingDown, TrendingUp, Minus } from "lucide-react";
import {
  useGetEarthquakes,
  getGetEarthquakesQueryKey,
  useAnalyzeEarthquakes,
} from "@workspace/api-client-react";
import { useUserLocation } from "@/hooks/useLocation";
import { useI18n } from "@/lib/i18n";
import { cn, getRiskLevelColor } from "@/lib/utils";

interface AnalysisResult {
  summary: string;
  riskLevel: string;
  keyFindings: string[];
  recommendations: string[];
  trend: string;
}

export default function Analysis() {
  const [days, setDays] = useState(7);
  const [minMag, setMinMag] = useState(2.5);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const { location } = useUserLocation();
  const { t, lang } = useI18n();

  const eqParams = { minMagnitude: minMag, limit: 100, days };
  const { data: earthquakes, isLoading: eqLoading } = useGetEarthquakes(eqParams, {
    query: { queryKey: getGetEarthquakesQueryKey(eqParams) },
  });

  const analyzeMutation = useAnalyzeEarthquakes({
    mutation: {
      onSuccess: (data) => {
        setResult(data as AnalysisResult);
      },
    },
  });

  const handleAnalyze = () => {
    if (!earthquakes) return;
    analyzeMutation.mutate({
      data: {
        earthquakes,
        userLat: location?.lat ?? undefined,
        userLng: location?.lng ?? undefined,
        timeframeDays: days,
        language: lang,
      },
    });
  };

  const isPending = analyzeMutation.isPending;
  const isError = analyzeMutation.isError;

  const TrendIcon = result?.trend === "increasing"
    ? TrendingUp
    : result?.trend === "decreasing"
    ? TrendingDown
    : Minus;

  const trendColor = result?.trend === "increasing"
    ? "text-red-400"
    : result?.trend === "decreasing"
    ? "text-green-400"
    : "text-yellow-400";

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground tracking-tight">{t("analysis.title")}</h1>
        <p className="text-sm text-muted-foreground mt-0.5 font-mono">
          {t("analysis.subtitle")}
        </p>
      </div>

      {/* Configuration */}
      <div className="p-5 rounded-lg bg-card border border-card-border space-y-4">
        <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider font-mono">
          {t("analysis.parameters")}
        </h2>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-muted-foreground font-mono block mb-1.5">{t("analysis.timeframe")}</label>
            <select
              data-testid="select-analysis-days"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="w-full text-sm bg-secondary border border-border rounded-md px-3 py-2 text-foreground font-mono"
            >
              <option value={1}>{t("period.24h")}</option>
              <option value={3}>{t("period.3d")}</option>
              <option value={7}>{t("period.7d")}</option>
              <option value={14}>{t("period.14d")}</option>
              <option value={30}>{t("period.30d")}</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground font-mono block mb-1.5">{t("analysis.minMag")}</label>
            <select
              data-testid="select-analysis-magnitude"
              value={minMag}
              onChange={(e) => setMinMag(Number(e.target.value))}
              className="w-full text-sm bg-secondary border border-border rounded-md px-3 py-2 text-foreground font-mono"
            >
              <option value={1.0}>M1.0+</option>
              <option value={2.5}>M2.5+</option>
              <option value={4.0}>M4.0+</option>
              <option value={5.0}>M5.0+</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-xs text-muted-foreground font-mono">
            {eqLoading ? t("analysis.loadingData") : t("analysis.eventsLoaded", { n: earthquakes?.length ?? 0 })}
          </div>
          {location && (
            <div className="text-xs text-primary font-mono">
              {t("analysis.location")} {location.lat.toFixed(2)}, {location.lng.toFixed(2)}
            </div>
          )}
        </div>

        <button
          data-testid="button-launch-analysis"
          onClick={handleAnalyze}
          disabled={isPending || eqLoading || !earthquakes || earthquakes.length === 0}
          className={cn(
            "w-full flex items-center justify-center gap-3 py-3 px-6 rounded-lg font-semibold text-sm transition-all",
            "bg-primary text-primary-foreground",
            "hover:opacity-90 active:scale-[0.99]",
            "disabled:opacity-40 disabled:cursor-not-allowed",
            !isPending && !eqLoading && earthquakes && earthquakes.length > 0 && "shadow-lg shadow-primary/20"
          )}
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {t("analysis.analyzing", { n: earthquakes?.length ?? 0 })}
            </>
          ) : (
            <>
              <Brain className="w-4 h-4" />
              {t("analysis.launch")}
            </>
          )}
        </button>

        {isError && (
          <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-md p-3">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {t("analysis.failed")}
          </div>
        )}
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-4 animate-in fade-in duration-500">
          {/* Risk Level Banner */}
          <div className={cn(
            "p-5 rounded-lg border",
            result.riskLevel === "critical" && "bg-red-500/15 border-red-500/40",
            result.riskLevel === "high" && "bg-orange-500/15 border-orange-500/40",
            result.riskLevel === "moderate" && "bg-yellow-500/15 border-yellow-500/40",
            result.riskLevel === "low" && "bg-green-500/10 border-green-500/30",
          )}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{t("analysis.riskAssessment")}</span>
              <div className="flex items-center gap-2">
                <TrendIcon className={cn("w-4 h-4", trendColor)} />
                <span className={cn("text-xs font-mono font-medium capitalize", trendColor)}>
                  {result.trend}
                </span>
              </div>
            </div>
            <div className={cn("text-4xl font-bold font-mono uppercase mb-3", getRiskLevelColor(result.riskLevel))}>
              {result.riskLevel}
            </div>
            <p className="text-sm text-foreground/90 leading-relaxed" data-testid="text-analysis-summary">
              {result.summary}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Key Findings */}
            <div className="p-5 rounded-lg bg-card border border-card-border">
              <div className="flex items-center gap-2 mb-3">
                <Info className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider font-mono">
                  {t("analysis.keyFindings")}
                </h3>
              </div>
              <ul className="space-y-2">
                {result.keyFindings.map((finding, i) => (
                  <li
                    key={i}
                    data-testid={`finding-${i}`}
                    className="flex items-start gap-2 text-sm text-foreground/80"
                  >
                    <span className="text-primary font-mono text-xs mt-1 shrink-0">{String(i + 1).padStart(2, "0")}</span>
                    {finding}
                  </li>
                ))}
              </ul>
            </div>

            {/* Recommendations */}
            <div className="p-5 rounded-lg bg-card border border-card-border">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle className="w-4 h-4 text-green-400" />
                <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider font-mono">
                  {t("analysis.recommendations")}
                </h3>
              </div>
              <ul className="space-y-2">
                {result.recommendations.map((rec, i) => (
                  <li
                    key={i}
                    data-testid={`recommendation-${i}`}
                    className="flex items-start gap-2 text-sm text-foreground/80"
                  >
                    <CheckCircle className="w-3.5 h-3.5 text-green-400 mt-0.5 shrink-0" />
                    {rec}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Placeholder before analysis */}
      {!result && !isPending && (
        <div className="py-16 text-center">
          <Brain className="w-12 h-12 mx-auto mb-4 text-primary opacity-30" />
          <h3 className="text-sm font-medium text-foreground">{t("analysis.ready")}</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
            {t("analysis.readyDesc")}
          </p>
        </div>
      )}
    </div>
  );
}
