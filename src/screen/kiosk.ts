import { useEffect, useState } from "react";

/**
 * Kiosk helpers. The start screen is per device (localStorage), not per
 * screen: a wall tablet opens its screen, your phone doesn't.
 */
const START_KEY = "ha-screens:start-screen";

export const getStartScreen = () => localStorage.getItem(START_KEY);
export function setStartScreen(slug: string | null) {
  if (slug) localStorage.setItem(START_KEY, slug);
  else localStorage.removeItem(START_KEY);
}

/** Keeps the display on while mounted (where the browser allows it: HTTPS or localhost). */
export function useWakeLock() {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    const acquire = async () => {
      if (gone || document.visibilityState !== "visible") return;
      try {
        lock = await navigator.wakeLock.request("screen");
        setHeld(true);
        lock.addEventListener("release", () => setHeld(false));
      } catch {
        setHeld(false);
      }
    };
    // The browser drops the lock when the tab is hidden; take it again on return.
    const onVisible = () => document.visibilityState === "visible" && acquire();
    acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", onVisible);
      lock?.release().catch(() => {});
    };
  }, []);
  return held;
}

/** True after `ms` without pointer or key input. */
export function useIdle(ms: number) {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const wake = () => {
      setIdle(false);
      clearTimeout(t);
      t = setTimeout(() => setIdle(true), ms);
    };
    const events = ["pointermove", "pointerdown", "keydown"] as const;
    events.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    wake();
    return () => {
      clearTimeout(t);
      events.forEach((e) => window.removeEventListener(e, wake));
    };
  }, [ms]);
  return idle;
}

/** Whether something is full screen, kept up to date. */
export function useFullscreen() {
  const [on, setOn] = useState(() => !!document.fullscreenElement);
  useEffect(() => {
    const update = () => setOn(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
  return on;
}
