import { Link, useLocation } from "wouter";
import { Activity, AlertTriangle, BarChart3, Brain, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Dashboard", icon: Activity },
  { href: "/map", label: "Map View", icon: MapPin },
  { href: "/alerts", label: "Alerts", icon: AlertTriangle },
  { href: "/analysis", label: "AI Analysis", icon: Brain },
  { href: "/stats", label: "Statistics", icon: BarChart3 },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <aside className="w-56 bg-sidebar border-r border-sidebar-border flex flex-col min-h-screen shrink-0">
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-primary/20 border border-primary/40 flex items-center justify-center">
            <Activity className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-sidebar-foreground tracking-wide">SEISMIC</h1>
            <p className="text-xs text-muted-foreground font-mono">MONITOR v2.0</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1" data-testid="main-nav">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = location === href;
          return (
            <Link
              key={href}
              href={href}
              data-testid={`nav-${label.toLowerCase().replace(" ", "-")}`}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-150",
                isActive
                  ? "bg-primary/15 text-primary border border-primary/30"
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-xs text-muted-foreground font-mono">USGS LIVE FEED</span>
        </div>
      </div>
    </aside>
  );
}
