import { useRef, useState, useCallback } from "react";

export type MorseFlashState = "idle" | "playing" | "unsupported";

const DOT_MS = 160;
const DASH_MS = 480;
const SYMBOL_GAP = 160;
const LETTER_GAP = 480;
const WORD_GAP = 1120;

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export function useMorseFlasher() {
  const [state, setState] = useState<MorseFlashState>("idle");
  const abortRef = useRef(false);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const setTorch = useCallback(async (on: boolean) => {
    if (!trackRef.current) return;
    try {
      await (trackRef.current.applyConstraints as (c: object) => Promise<void>)({
        advanced: [{ torch: on }],
      });
    } catch {}
  }, []);

  const acquireCamera = useCallback(async (): Promise<boolean> => {
    if (trackRef.current) return true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      const track = stream.getVideoTracks()[0];
      if (!track) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }
      const caps = track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
      if (!caps.torch) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }
      trackRef.current = track;
      streamRef.current = stream;
      return true;
    } catch {
      return false;
    }
  }, []);

  const releaseCamera = useCallback(async () => {
    try { await setTorch(false); } catch {}
    if (trackRef.current) { trackRef.current.stop(); trackRef.current = null; }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, [setTorch]);

  const flashSymbol = useCallback(
    async (type: "dot" | "dash") => {
      if (state === "playing") return;
      setState("playing");
      abortRef.current = false;
      const ok = await acquireCamera();
      if (!ok) {
        setState("unsupported");
        return;
      }
      await setTorch(true);
      await sleep(type === "dot" ? DOT_MS : DASH_MS);
      await setTorch(false);
      setState("idle");
    },
    [state, acquireCamera, setTorch]
  );

  const playTokens = useCallback(
    async (tokens: string[]) => {
      if (state === "playing") return;
      const ok = await acquireCamera();
      if (!ok) {
        setState("unsupported");
        return;
      }
      setState("playing");
      abortRef.current = false;

      for (let i = 0; i < tokens.length; i++) {
        if (abortRef.current) break;
        const tok = tokens[i];
        if (tok === "/") {
          await sleep(WORD_GAP);
        } else {
          for (let j = 0; j < tok.length; j++) {
            if (abortRef.current) break;
            await setTorch(true);
            await sleep(tok[j] === "." ? DOT_MS : DASH_MS);
            await setTorch(false);
            if (j < tok.length - 1) await sleep(SYMBOL_GAP);
          }
          if (i < tokens.length - 1 && tokens[i + 1] !== "/") {
            await sleep(LETTER_GAP);
          }
        }
      }

      await setTorch(false);
      if (!abortRef.current) setState("idle");
    },
    [state, acquireCamera, setTorch]
  );

  const stopPlaying = useCallback(async () => {
    abortRef.current = true;
    await releaseCamera();
    setState("idle");
  }, [releaseCamera]);

  return { state, flashSymbol, playTokens, stopPlaying };
}
