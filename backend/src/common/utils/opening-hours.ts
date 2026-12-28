export interface OpeningSlot {
  dayOfWeek: number;
  opensAt: string;
  closesAt: string;
}

const IST_OFFSET_MS = 5.5 * 3_600_000; // India has a single zone and no daylight saving.
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** Returns null when the business has not published its hours. */
export function isOpenAt(slots: OpeningSlot[], now: Date): boolean | null {
  if (slots.length === 0) return null;
  const local = new Date(now.getTime() + IST_OFFSET_MS);
  const today = local.getUTCDay();
  const yesterday = (today + 6) % 7;
  const minute = local.getUTCHours() * 60 + local.getUTCMinutes();
  return slots.some(({ dayOfWeek, opensAt, closesAt }) => {
    const opens = minutes(opensAt);
    const closes = minutes(closesAt);
    const overnight = closes <= opens;
    if (dayOfWeek === today && minute >= opens && (overnight || minute < closes)) return true;
    return overnight && dayOfWeek === yesterday && minute < closes;
  });
}
