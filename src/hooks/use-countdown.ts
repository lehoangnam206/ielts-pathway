"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface Options {
  durationSeconds: number;
  running: boolean;
  onExpire?: () => void;
}

/**
 * Wall-clock based countdown (immune to throttled timers in background tabs).
 * Returns remaining and elapsed seconds; calls onExpire exactly once when time runs out.
 */
export function useCountdown({ durationSeconds, running, onExpire }: Options) {
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef<number | null>(null);
  const accumulated = useRef(0);
  const expired = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    if (!running) {
      if (startedAt.current !== null) {
        accumulated.current += (Date.now() - startedAt.current) / 1000;
        startedAt.current = null;
      }
      return;
    }
    startedAt.current = Date.now();
    const tick = () => {
      const total = accumulated.current + (Date.now() - (startedAt.current ?? Date.now())) / 1000;
      setElapsed(Math.floor(total));
      if (!expired.current && total >= durationSeconds) {
        expired.current = true;
        onExpireRef.current?.();
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [running, durationSeconds]);

  const reset = useCallback(() => {
    accumulated.current = 0;
    startedAt.current = running ? Date.now() : null;
    expired.current = false;
    setElapsed(0);
  }, [running]);

  return {
    elapsed: Math.min(elapsed, durationSeconds),
    remaining: Math.max(0, durationSeconds - elapsed),
    reset,
  };
}
