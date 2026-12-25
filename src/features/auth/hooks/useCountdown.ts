import { useEffect, useState } from 'react';

const MS_PER_SECOND = 1000;

type Countdown = { secondsLeft: number; start: (seconds: number) => void };

/** Counts from the clock, not from ticks, so it is still right after the app was in the background. */
export function useCountdown(): Countdown {
  const [endsAtMs, setEndsAtMs] = useState(0);
  const [nowMs, setNowMs] = useState(0);
  const isRunning = nowMs < endsAtMs;

  useEffect(() => {
    if (!isRunning) return undefined;
    const timer = setInterval(() => setNowMs(Date.now()), MS_PER_SECOND);
    return () => clearInterval(timer);
  }, [isRunning]);

  const start = (seconds: number) => {
    const startedAtMs = Date.now();
    setNowMs(startedAtMs);
    setEndsAtMs(startedAtMs + seconds * MS_PER_SECOND);
  };

  return { secondsLeft: Math.ceil(Math.max(0, endsAtMs - nowMs) / MS_PER_SECOND), start };
}
