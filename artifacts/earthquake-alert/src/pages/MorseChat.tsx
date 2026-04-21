import { useState, useCallback } from "react";
import { BookOpen, Square, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { useMorseFlasher } from "@/hooks/useMorseFlasher";
import { MORSE_TABLE, MORSE_CHART, QUICK_MESSAGES, tokensToText } from "@/lib/morse";

const STORAGE_KEY = "earthquake-alert.morse-history";

interface HistoryEntry {
  id: string;
  tokens: string[];
  text: string;
  code: string;
  timestamp: number;
}

function loadHistory(): HistoryEntry[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? (JSON.parse(stored) as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

function saveHistory(history: HistoryEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {}
}

export default function MorseChat() {
  const { t } = useI18n();
  const [tokens, setTokens] = useState<string[]>([]);
  const [currentLetter, setCurrentLetter] = useState("");
  const [showChart, setShowChart] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);
  const { state: flashState, flashSymbol, playTokens, stopPlaying } = useMorseFlasher();

  const isPlaying = flashState === "playing";
  const isUnsupported = flashState === "unsupported";

  const fullTokens = currentLetter ? [...tokens, currentLetter] : tokens;
  const previewCode = fullTokens.map((tk) => (tk === "/" ? "/" : tk)).join(" ");
  const previewText = tokensToText(fullTokens);

  const handleDot = useCallback(() => {
    setCurrentLetter((prev) => prev + ".");
    void flashSymbol("dot");
  }, [flashSymbol]);

  const handleDash = useCallback(() => {
    setCurrentLetter((prev) => prev + "-");
    void flashSymbol("dash");
  }, [flashSymbol]);

  const handleLetterSpace = useCallback(() => {
    if (!currentLetter) return;
    setTokens((prev) => [...prev, currentLetter]);
    setCurrentLetter("");
  }, [currentLetter]);

  const handleWordSpace = useCallback(() => {
    const newTokens = currentLetter
      ? [...tokens, currentLetter, "/"]
      : tokens.length > 0 && tokens[tokens.length - 1] !== "/"
      ? [...tokens, "/"]
      : tokens;
    setTokens(newTokens);
    setCurrentLetter("");
  }, [currentLetter, tokens]);

  const handleClearLast = useCallback(() => {
    if (currentLetter) {
      setCurrentLetter((prev) => prev.slice(0, -1));
    } else {
      setTokens((prev) => prev.slice(0, -1));
    }
  }, [currentLetter]);

  const handleClearAll = useCallback(() => {
    setTokens([]);
    setCurrentLetter("");
  }, []);

  const handleSend = useCallback(() => {
    const finalTokens = currentLetter ? [...tokens, currentLetter] : [...tokens];
    if (finalTokens.length === 0) return;
    const code = finalTokens.join(" ");
    const text = tokensToText(finalTokens);
    const entry: HistoryEntry = {
      id: Date.now().toString(),
      tokens: finalTokens,
      text,
      code,
      timestamp: Date.now(),
    };
    const newHistory = [entry, ...history].slice(0, 50);
    setHistory(newHistory);
    saveHistory(newHistory);
    void playTokens(finalTokens);
    setTokens([]);
    setCurrentLetter("");
  }, [currentLetter, tokens, history, playTokens]);

  const handleQuick = useCallback((quickTokens: string[]) => {
    setTokens([...quickTokens]);
    setCurrentLetter("");
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    saveHistory([]);
  }, []);

  const playFromHistory = useCallback(
    (entry: HistoryEntry) => {
      void playTokens(entry.tokens);
    },
    [playTokens]
  );

  const handleChartLetter = useCallback(
    (code: string) => {
      if (currentLetter) {
        setTokens((prev) => [...prev, currentLetter, code]);
        setCurrentLetter("");
      } else {
        setTokens((prev) => [...prev, code]);
      }
    },
    [currentLetter]
  );

  const isEmpty = tokens.length === 0 && !currentLetter;

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground tracking-tight">{t("morse.title")}</h1>
          <p className="text-sm text-muted-foreground mt-0.5 font-mono">{t("morse.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isPlaying && (
            <button
              onClick={() => void stopPlaying()}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-amber-400/20 text-amber-400 border border-amber-400/40 animate-pulse hover:bg-amber-400/30 transition-colors"
            >
              <Square className="w-3 h-3 fill-current" />
              {t("morse.playing")}
            </button>
          )}
          {isUnsupported && (
            <span className="text-xs text-muted-foreground font-mono bg-secondary/50 px-2 py-1 rounded">
              {t("morse.unsupported")}
            </span>
          )}
        </div>
      </div>

      {/* Live Preview Display */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-lg border border-border bg-secondary/20 p-4">
          <div className="text-xs font-mono text-muted-foreground mb-2 uppercase tracking-wider">
            {t("morse.codePreview")}
          </div>
          <div className="min-h-[3.5rem] font-mono text-sm text-primary break-all leading-relaxed">
            {previewCode ? (
              previewCode
            ) : (
              <span className="text-muted-foreground/40 text-xs">{t("morse.codePlaceholder")}</span>
            )}
          </div>
          {currentLetter && (
            <div className="mt-2 pt-2 border-t border-border flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground font-mono">{t("morse.currentLetter")}:</span>
              <span className="font-mono text-base text-amber-400 font-bold tracking-widest">
                {currentLetter}
              </span>
            </div>
          )}
        </div>
        <div className="rounded-lg border border-border bg-secondary/20 p-4">
          <div className="text-xs font-mono text-muted-foreground mb-2 uppercase tracking-wider">
            {t("morse.translation")}
          </div>
          <div className="min-h-[3.5rem] text-2xl font-bold text-foreground tracking-widest leading-tight">
            {previewText ? (
              previewText
            ) : (
              <span className="text-muted-foreground/40 text-xs font-normal font-mono">
                {t("morse.translationPlaceholder")}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Input Pad */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-3">
        {/* DOT and DASH — big tap targets */}
        <div className="grid grid-cols-2 gap-3">
          <button
            data-testid="button-morse-dot"
            onClick={handleDot}
            disabled={isPlaying}
            className={cn(
              "h-24 rounded-xl border-2 border-primary/40 bg-primary/10",
              "hover:bg-primary/20 active:scale-95 transition-all",
              "flex flex-col items-center justify-center gap-2 select-none",
              "disabled:opacity-50 disabled:cursor-not-allowed"
            )}
          >
            <span className="text-5xl font-black text-primary leading-none">·</span>
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
              {t("morse.dot")}
            </span>
          </button>
          <button
            data-testid="button-morse-dash"
            onClick={handleDash}
            disabled={isPlaying}
            className={cn(
              "h-24 rounded-xl border-2 border-primary/40 bg-primary/10",
              "hover:bg-primary/20 active:scale-95 transition-all",
              "flex flex-col items-center justify-center gap-2 select-none",
              "disabled:opacity-50 disabled:cursor-not-allowed"
            )}
          >
            <span className="text-4xl font-black text-primary leading-none">—</span>
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
              {t("morse.dash")}
            </span>
          </button>
        </div>

        {/* Control row */}
        <div className="grid grid-cols-4 gap-2">
          <button
            data-testid="button-morse-letter"
            onClick={handleLetterSpace}
            disabled={!currentLetter || isPlaying}
            className="h-11 rounded-lg border border-border bg-secondary hover:bg-accent transition-colors text-xs font-medium disabled:opacity-40"
          >
            {t("morse.letterSpace")}
          </button>
          <button
            data-testid="button-morse-word"
            onClick={handleWordSpace}
            disabled={isEmpty || isPlaying}
            className="h-11 rounded-lg border border-border bg-secondary hover:bg-accent transition-colors text-xs font-medium disabled:opacity-40"
          >
            {t("morse.wordSpace")}
          </button>
          <button
            data-testid="button-morse-backspace"
            onClick={handleClearLast}
            disabled={isEmpty || isPlaying}
            className="h-11 rounded-lg border border-border bg-secondary hover:bg-accent transition-colors text-sm font-medium disabled:opacity-40"
            aria-label="Backspace"
          >
            ⌫
          </button>
          <button
            data-testid="button-morse-clear"
            onClick={handleClearAll}
            disabled={isEmpty || isPlaying}
            className="h-11 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors text-xs font-medium disabled:opacity-40"
          >
            {t("morse.clearAll")}
          </button>
        </div>

        {/* Send */}
        <button
          data-testid="button-morse-send"
          onClick={handleSend}
          disabled={isEmpty || isPlaying}
          className={cn(
            "w-full h-12 rounded-lg transition-all flex items-center justify-center gap-2 font-medium",
            "bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.99]",
            "disabled:opacity-40 disabled:cursor-not-allowed"
          )}
        >
          <Zap className="w-4 h-4" />
          {isPlaying ? t("morse.sending") : t("morse.send")}
        </button>
      </div>

      {/* Quick Messages */}
      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-3">
          {t("morse.quickMessages")}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {QUICK_MESSAGES.map(({ key, label, tokens: qTokens }) => (
            <button
              key={key}
              data-testid={`button-morse-quick-${key}`}
              onClick={() => handleQuick(qTokens)}
              className="p-3 rounded-lg border border-border bg-secondary hover:bg-accent hover:border-primary/30 transition-colors text-left group"
            >
              <div className="font-bold text-sm text-foreground group-hover:text-primary transition-colors">
                {label}
              </div>
              <div className="text-xs text-muted-foreground font-mono mt-0.5 truncate">
                {qTokens.join(" ")}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Message History */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
            {t("morse.history")}
          </h3>
          {history.length > 0 && (
            <button
              onClick={clearHistory}
              className="text-xs text-red-400 hover:text-red-300 transition-colors"
            >
              {t("morse.clearHistory")}
            </button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8 font-mono">
            {t("morse.noHistory")}
          </p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {history.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center gap-3 p-2.5 rounded-md bg-secondary/40 hover:bg-secondary/70 transition-colors group"
              >
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm text-foreground truncate">{entry.text}</div>
                  <div className="text-xs text-muted-foreground font-mono truncate">{entry.code}</div>
                </div>
                <button
                  onClick={() => playFromHistory(entry)}
                  disabled={isPlaying}
                  title={t("morse.send")}
                  className="p-1.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary transition-colors disabled:opacity-40 shrink-0 opacity-0 group-hover:opacity-100"
                >
                  <Zap className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Morse Code Chart */}
      <div className="rounded-lg border border-border bg-card p-4">
        <button
          onClick={() => setShowChart((v) => !v)}
          className="w-full flex items-center justify-between text-xs font-mono text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors"
        >
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            {t("morse.chart")}
          </div>
          <span className="text-xs">{showChart ? "▲" : "▼"}</span>
        </button>
        {showChart && (
          <div className="mt-4 grid grid-cols-5 sm:grid-cols-7 md:grid-cols-9 gap-1.5">
            {MORSE_CHART.map(({ ch, code }) => (
              <button
                key={ch}
                onClick={() => handleChartLetter(MORSE_TABLE[ch]!)}
                className="p-2 rounded border border-border bg-secondary/40 hover:bg-primary/15 hover:border-primary/40 transition-colors text-center group"
                title={`${ch}: ${code}`}
              >
                <div className="font-bold text-sm text-foreground group-hover:text-primary transition-colors">
                  {ch}
                </div>
                <div className="text-xs text-muted-foreground font-mono leading-tight tracking-tighter">
                  {code}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
