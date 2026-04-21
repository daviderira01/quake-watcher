import { useState, useCallback, useRef } from "react";

export type FlashlightState = "off" | "on" | "unsupported" | "requesting";

export function useFlashlight() {
  const [state, setState] = useState<FlashlightState>("off");
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const turnOff = useCallback(async () => {
    try {
      if (trackRef.current) {
        await (trackRef.current.applyConstraints as (c: object) => Promise<void>)({ advanced: [{ torch: false }] });
        trackRef.current.stop();
        trackRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    } catch {
    }
    setState("off");
  }, []);

  const toggle = useCallback(async () => {
    if (state === "on") {
      await turnOff();
      return;
    }
    if (state === "unsupported") return;

    setState("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      const track = stream.getVideoTracks()[0];
      if (!track) throw new Error("no-track");

      const caps = track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
      if (!caps.torch) {
        stream.getTracks().forEach((t) => t.stop());
        setState("unsupported");
        return;
      }

      await (track.applyConstraints as (c: object) => Promise<void>)({ advanced: [{ torch: true }] });
      trackRef.current = track;
      streamRef.current = stream;
      setState("on");
    } catch {
      setState("unsupported");
    }
  }, [state, turnOff]);

  return { state, toggle, isOn: state === "on" };
}
