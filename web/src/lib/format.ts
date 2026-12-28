const ZONE = 'Asia/Kolkata';
const IST_OFFSET_MS = 5.5 * 3_600_000;

const dateTime = new Intl.DateTimeFormat('en-IN', {
  timeZone: ZONE,
  dateStyle: 'medium',
  timeStyle: 'short',
});
const dateOnly = new Intl.DateTimeFormat('en-IN', { timeZone: ZONE, dateStyle: 'medium' });
const numbers = new Intl.NumberFormat('en-IN');
const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  trailingZeroDisplay: 'stripIfInteger',
});

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));
export const formatDate = (iso: string) => dateOnly.format(new Date(iso));
export const formatNumber = (value: number) => numbers.format(value);
export const formatRupees = (value: number) => rupees.format(value);

/** ISO timestamp to the value of a datetime-local input, in Indian time. */
export function isoToIstInput(iso: string): string {
  return new Date(Date.parse(iso) + IST_OFFSET_MS).toISOString().slice(0, 16);
}

/** A datetime-local value, read as Indian time whatever the computer's zone. Null if invalid. */
export function istInputToIso(value: string): string | null {
  const time = Date.parse(`${value}:00+05:30`);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

/** The Indian calendar date, `daysAgo` days before `now`, as YYYY-MM-DD. */
export function istDate(now: number, daysAgo = 0): string {
  return new Date(now + IST_OFFSET_MS - daysAgo * 86_400_000).toISOString().slice(0, 10);
}

export const titleCase = (value: string) =>
  value.replace(/[_.-]/g, ' ').replace(/^\w/, (letter) => letter.toUpperCase());
