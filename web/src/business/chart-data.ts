import { istDate } from '../lib/format';

export const DAYS = 30;

export interface DailyCount {
  date: string;
  count: number;
}

/** The API omits days without redemptions; the axis must not. */
export function fillDays(counts: DailyCount[], now: number): DailyCount[] {
  const byDate = new Map(counts.map(({ date, count }) => [date, count]));
  return Array.from({ length: DAYS }, (_, index) => {
    const date = istDate(now, DAYS - 1 - index);
    return { date, count: byDate.get(date) ?? 0 };
  });
}

/** A whole-number axis maximum that divides evenly into `ticks` steps. */
export function axisStep(max: number, ticks = 4): number {
  const rough = Math.max(max / ticks, 1);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * magnitude).find((n) => n >= rough && n % 1 === 0);
  return step ?? Math.ceil(rough);
}
