"use client";

import { useEffect, useRef } from "react";

const IDLE_LIMIT_MS = 3 * 60 * 1000;

/**
 * Counts active study time on practice pages. Every full minute that the tab is visible and
 * the student has interacted within the last 3 minutes, one minute is sent to the server.
 */
export function useStudyHeartbeat(enabled = true) {
  const lastInteraction = useRef(Date.now());
  const activeSeconds = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    const markActive = () => {
      lastInteraction.current = Date.now();
    };
    const events: (keyof WindowEventMap)[] = ["keydown", "pointerdown", "scroll", "pointermove", "touchstart"];
    events.forEach((e) => window.addEventListener(e, markActive, { passive: true }));

    const id = window.setInterval(() => {
      const visible = document.visibilityState === "visible";
      const recentlyActive = Date.now() - lastInteraction.current < IDLE_LIMIT_MS;
      if (!visible || !recentlyActive) return;
      activeSeconds.current += 5;
      if (activeSeconds.current >= 60) {
        activeSeconds.current -= 60;
        fetch("/api/activity/heartbeat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ minutes: 1 }),
          keepalive: true,
        }).catch(() => {
          // Offline: the minute is simply not counted.
        });
      }
    }, 5000);

    return () => {
      window.clearInterval(id);
      events.forEach((e) => window.removeEventListener(e, markActive));
    };
  }, [enabled]);
}
