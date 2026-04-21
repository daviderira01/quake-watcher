import { useState } from "react";
import { useGetEarthquakeStats, getGetEarthquakeStatsQueryKey } from "@workspace/api-client-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Cell,
} from "recharts";
import { cn, getMagnitudeColor } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

export default function Statistics() {
  const [days, setDays] = useState(7);
  const { t } = useI18n();

  const { data: stats, isLoading } = useGetEarthquakeStats({ days }, {
    query: {
      queryKey: getGetEarthquakeStatsQueryKey({ days }),
      refetchInterval: 300000,
    },
  });

  const barData = stats?.byDay.map((d) => ({
    date: d.date.slice(5),
    count: d.count,
    maxMag: d.maxMagnitude,
  })) ?? [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">{t("stats.title")}</h1>
          <p className="text-sm text-muted-foreground mt-0.5 font-mono">
            {t("stats.subtitle")}
          </p>
        </div>
        <select
          data-testid="select-stats-days"
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="text-sm bg-secondary border border-border rounded-md px-3 py-1.5 text-foreground font-mono"
        >
          <option value={7}>{t("period.7d")}</option>
          <option value={14}>{t("period.14d")}</option>
          <option value={30}>{t("period.30d")}</option>
        </select>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 rounded-lg bg-card border border-card-border animate-pulse" />
          ))}
        </div>
      ) : stats ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { testid: "total-events", label: t("stats.totalEvents"), value: stats.totalCount, sub: t("stats.inLastDays", { n: days }), color: "text-foreground" },
              { testid: "avg-magnitude", label: t("stats.avgMag"), value: stats.avgMagnitude.toFixed(2), sub: t("stats.meanM"), color: getMagnitudeColor(stats.avgMagnitude) },
              { testid: "max-magnitude", label: t("stats.maxMag"), value: stats.maxMagnitude.toFixed(1), sub: t("stats.peak"), color: getMagnitudeColor(stats.maxMagnitude) },
              { testid: "tsunami-events", label: t("stats.tsunamiEvents"), value: stats.tsunamiCount, sub: t("stats.warningsIssued"), color: stats.tsunamiCount > 0 ? "text-red-400" : "text-green-400" },
            ].map(({ testid, label, value, sub, color }) => (
              <div key={testid} data-testid={`stat-${testid}`} className="p-4 rounded-lg bg-card border border-card-border">
                <div className="text-xs font-mono text-muted-foreground mb-1 uppercase tracking-wide">{label}</div>
                <div className={cn("text-3xl font-bold font-mono", color)}>{value}</div>
                <div className="text-xs text-muted-foreground mt-1">{sub}</div>
              </div>
            ))}
          </div>

          {/* Category Breakdown */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { key: "major", label: t("stats.major"), count: stats.majorCount, color: "text-red-400", bg: "bg-red-500/10 border-red-500/20" },
              { key: "moderate", label: t("stats.moderate"), count: stats.moderateCount, color: "text-orange-400", bg: "bg-orange-500/10 border-orange-500/20" },
              { key: "minor", label: t("stats.minor"), count: stats.minorCount, color: "text-green-400", bg: "bg-green-500/10 border-green-500/20" },
            ].map(({ key, label, count, color, bg }) => (
              <div key={key} className={cn("p-4 rounded-lg border text-center", bg)}>
                <div className={cn("text-3xl font-bold font-mono", color)}>{count}</div>
                <div className="text-xs text-muted-foreground mt-1">{label}</div>
              </div>
            ))}
          </div>

          {/* Events per Day Chart */}
          <div className="p-5 rounded-lg bg-card border border-card-border">
            <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider font-mono mb-4">
              {t("stats.eventsPerDay")}
            </h2>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={barData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 15% 18%)" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "hsl(220 10% 55%)", fontSize: 10, fontFamily: "JetBrains Mono" }}
                  axisLine={{ stroke: "hsl(220 15% 20%)" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "hsl(220 10% 55%)", fontSize: 10, fontFamily: "JetBrains Mono" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "hsl(220 18% 11%)",
                    border: "1px solid hsl(220 15% 20%)",
                    borderRadius: "6px",
                    color: "hsl(40 20% 88%)",
                    fontSize: 12,
                    fontFamily: "JetBrains Mono",
                  }}
                  labelStyle={{ color: "hsl(40 20% 88%)" }}
                />
                <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                  {barData.map((entry, index) => (
                    <Cell
                      key={index}
                      fill={
                        entry.maxMag >= 7 ? "#f87171" :
                        entry.maxMag >= 5 ? "#fb923c" :
                        entry.maxMag >= 4 ? "#fbbf24" :
                        "#25 90% 52%"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Max Magnitude per Day Line Chart */}
          <div className="p-5 rounded-lg bg-card border border-card-border">
            <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider font-mono mb-4">
              {t("stats.peakPerDay")}
            </h2>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={barData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 15% 18%)" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "hsl(220 10% 55%)", fontSize: 10, fontFamily: "JetBrains Mono" }}
                  axisLine={{ stroke: "hsl(220 15% 20%)" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 9]}
                  tick={{ fill: "hsl(220 10% 55%)", fontSize: 10, fontFamily: "JetBrains Mono" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "hsl(220 18% 11%)",
                    border: "1px solid hsl(220 15% 20%)",
                    borderRadius: "6px",
                    color: "hsl(40 20% 88%)",
                    fontSize: 12,
                    fontFamily: "JetBrains Mono",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="maxMag"
                  stroke="hsl(25 90% 52%)"
                  strokeWidth={2}
                  dot={{ fill: "hsl(25 90% 52%)", r: 3 }}
                  activeDot={{ r: 5, fill: "hsl(25 90% 52%)" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      ) : null}
    </div>
  );
}
