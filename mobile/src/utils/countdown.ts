import { useEffect, useState } from 'react';

const pad = (value: number) => String(value).padStart(2, '0');

/** "2d 03h 04m 05s", or null once the time has passed. */
export function formatRemaining(milliseconds: number): string | null {
  if (milliseconds <= 0) return null;
  const seconds = Math.floor(milliseconds / 1000);
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${days > 0 ? `${days}d ` : ''}${pad(hours)}h ${pad(minutes)}m ${pad(seconds % 60)}s`;
}

export function useCountdown(endsAt: string): string | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return formatRemaining(Date.parse(endsAt) - now);
}
