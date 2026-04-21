import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Activity, AlertTriangle, BarChart3, Brain, MapPin, Menu, X } from "lucide-react";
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
  const [mobileOpen, setMobileOpen] = useState(false);

  const close = () => setMobileOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        data-testid="button-open-sidebar"
        aria-label="Open menu"
        className="md:hidden fixed top-3 left-3 z-40 w-10 h-10 rounded-md bg-sidebar border border-sidebar-border flex items-center justify-center text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
      >
        <Menu className="w-5 h-5" />
      </button>

      {mobileOpen && (
        <div
          onClick={close}
          data-testid="sidebar-overlay"
          className="md:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
        />
      )}

      <aside
        className={cn(
          "bg-sidebar border-r border-sidebar-border flex flex-col shrink-0",
          "fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-200 ease-out",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          "md:static md:translate-x-0 md:w-56 md:min-h-screen"
        )}
        data-testid="sidebar"
      >
        <div className="p-4 border-b border-sidebar-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-primary/20 border border-primary/40 flex items-center justify-center">
              <Activity className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-sidebar-foreground tracking-wide">SEISMIC</h1>
              <p className="text-xs text-muted-foreground font-mono">MONITOR v2.0</p>
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            data-testid="button-close-sidebar"
            aria-label="Close menu"
            className="md:hidden w-8 h-8 rounded-md flex items-center justify-center text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1" data-testid="main-nav">
          {navItems.map(({ href, label, icon: Icon }) => {
            const isActive = location === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={close}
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
    </>
  );
}
