import { useEffect, useState } from 'react';
import { useIsGamePaused } from '../context/GamePauseContext';

export function useCountdown(phaseEndsAt: number | null): number | null {
  const paused = useIsGamePaused();
  const [secondsLeft, setSecondsLeft] = useState<number | null>(() => {
    if (!phaseEndsAt) return null;
    return Math.max(0, Math.ceil((phaseEndsAt - Date.now()) / 1000));
  });

  useEffect(() => {
    if (!phaseEndsAt) {
      setSecondsLeft(null);
      return;
    }

    const update = () => {
      setSecondsLeft(Math.max(0, Math.ceil((phaseEndsAt - Date.now()) / 1000)));
    };

    update();
    if (paused) return;

    const interval = setInterval(update, 250);
    return () => clearInterval(interval);
  }, [phaseEndsAt, paused]);

  return secondsLeft;
}
