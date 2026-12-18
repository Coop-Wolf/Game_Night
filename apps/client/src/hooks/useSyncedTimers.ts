import { useEffect, useMemo, useState } from 'react';
import { useIsGamePaused } from '../context/GamePauseContext';

export function useSyncedTimers(
  phaseEndsAt: number | null,
  phaseDurationMs: number | null,
  serverNow: number | null,
  pausedOverride?: boolean
): {
  secondsLeft: number | null;
  elapsedMs: number;
  progressPct: number;
} {
  const contextPaused = useIsGamePaused();
  const paused = pausedOverride ?? contextPaused;
  const clockOffsetMs = useMemo(
    () => (serverNow !== null ? serverNow - Date.now() : 0),
    [serverNow]
  );
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!phaseEndsAt) return;
    setNow(Date.now());
    if (paused) return;
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, 50);
    return () => window.clearInterval(id);
  }, [phaseEndsAt, phaseDurationMs, clockOffsetMs, paused]);

  if (!phaseEndsAt) {
    return { secondsLeft: null, elapsedMs: 0, progressPct: 0 };
  }

  const adjustedNow = now + clockOffsetMs;
  const remaining = Math.max(0, phaseEndsAt - adjustedNow);
  const secondsLeft = Math.ceil(remaining / 1000);
  const elapsedMs =
    phaseDurationMs && phaseDurationMs > 0
      ? Math.max(0, phaseDurationMs - remaining)
      : 0;
  const progressPct =
    phaseDurationMs && phaseDurationMs > 0
      ? Math.min(100, Math.max(0, (elapsedMs / phaseDurationMs) * 100))
      : 0;

  return { secondsLeft, elapsedMs, progressPct };
}
