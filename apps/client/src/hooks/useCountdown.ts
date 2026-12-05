import { useEffect, useState } from 'react';

export function useCountdown(phaseEndsAt: number | null): number | null {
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
    const interval = setInterval(update, 250);
    return () => clearInterval(interval);
  }, [phaseEndsAt]);

  return secondsLeft;
}
