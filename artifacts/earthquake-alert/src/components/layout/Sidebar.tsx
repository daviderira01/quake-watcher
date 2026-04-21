import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Activity, AlertTriangle, BarChart3, Brain, ChevronDown, Check, Globe, MapPin, Menu, MessageCircle, PhoneCall, Radio, Settings, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { LANGUAGES, useI18n, type LangCode } from "@/lib/i18n";

export function Sidebar() {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const { lang, setLang, t } = useI18n();

  const navItems = [
    { href: "/", labelKey: "nav.dashboard", testid: "dashboard", icon: Activity },
    { href: "/map", labelKey: "nav.map", testid: "map-view", icon: MapPin },
    { href: "/alerts", labelKey: "nav.alerts", testid: "alerts", icon: AlertTriangle },
    { href: "/analysis", labelKey: "nav.analysis", testid: "ai-analysis", icon: Brain },
    { href: "/stats", labelKey: "nav.stats", testid: "statistics", icon: BarChart3 },
    { href: "/emergency", labelKey: "nav.emergency", testid: "emergency", icon: PhoneCall },
    { href: "/morse", labelKey: "nav.morse", testid: "morse", icon: Radio },
    { href: "/chat", labelKey: "nav.chat", testid: "chat", icon: MessageCircle },
    { href: "/settings", labelKey: "nav.settings", testid: "settings", icon: Settings },
  ];

  const close = () => setMobileOpen(false);
  const currentLang = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

  useEffect(() => {
    if (!langOpen) return;
    const handler = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [langOpen]);

  const handleSelectLang = (code: LangCode) => {
    setLang(code);
    setLangOpen(false);
  };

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

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" data-testid="main-nav">
          {navItems.map(({ href, labelKey, testid, icon: Icon }) => {
            const isActive = location === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={close}
                data-testid={`nav-${testid}`}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-150",
                  isActive
                    ? "bg-primary/15 text-primary border border-primary/30"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {t(labelKey)}
              </Link>
            );
          })}
        </nav>

        {/* Language Selector */}
        <div className="p-3 border-t border-sidebar-border" ref={langRef}>
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((v) => !v)}
              data-testid="button-language-selector"
              aria-haspopup="listbox"
              aria-expanded={langOpen}
              className={cn(
                "w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors",
                "bg-sidebar-accent/40 hover:bg-sidebar-accent text-sidebar-foreground border border-sidebar-border"
              )}
            >
              <Globe className="w-4 h-4 text-primary shrink-0" />
              <span className="text-xs font-mono text-muted-foreground">{t("nav.language")}:</span>
              <span className="text-base leading-none" aria-hidden>{currentLang.flag}</span>
              <ChevronDown
                className={cn(
                  "w-4 h-4 ml-auto text-muted-foreground transition-transform",
                  langOpen && "rotate-180"
                )}
              />
            </button>

            {langOpen && (
              <div
                role="listbox"
                data-testid="language-dropdown"
                className={cn(
                  "absolute left-0 right-0 bottom-full mb-2 z-10",
                  "rounded-md bg-popover border border-border shadow-xl shadow-black/50",
                  "max-h-72 overflow-y-auto py-1"
                )}
              >
                {LANGUAGES.map((option) => {
                  const selected = option.code === lang;
                  return (
                    <button
                      key={option.code}
                      type="button"
                      onClick={() => handleSelectLang(option.code)}
                      data-testid={`language-option-${option.code}`}
                      role="option"
                      aria-selected={selected}
                      className={cn(
                        "w-full flex items-center gap-2.5 px-3 py-2 text-sm text-left transition-colors",
                        selected
                          ? "bg-primary/15 text-primary"
                          : "text-popover-foreground hover:bg-sidebar-accent"
                      )}
                    >
                      <span className="text-base leading-none" aria-hidden>{option.flag}</span>
                      <span className="flex-1 truncate">{option.label}</span>
                      {selected && <Check className="w-4 h-4 text-primary shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-xs text-muted-foreground font-mono">{t("nav.usgsLive")}</span>
          </div>
        </div>
      </aside>
    </>
  );
}
