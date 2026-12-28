import { titleCase } from '../lib/format';

const TONES: Record<string, string> = {
  active: 'bg-green-100 text-green-900',
  approved: 'bg-green-100 text-green-900',
  published: 'bg-green-100 text-green-900',
  replied: 'bg-green-100 text-green-900',
  pending: 'bg-amber-100 text-amber-900',
  paused: 'bg-amber-100 text-amber-900',
  open: 'bg-amber-100 text-amber-900',
  scheduled: 'bg-sky-100 text-sky-900',
  rejected: 'bg-red-100 text-red-900',
  suspended: 'bg-red-100 text-red-900',
  cancelled: 'bg-red-100 text-red-900',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
        TONES[status] ?? 'bg-slate-200 text-slate-800'
      }`}
    >
      {titleCase(status)}
    </span>
  );
}
