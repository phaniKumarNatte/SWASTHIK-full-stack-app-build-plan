import { useState } from 'react';
import { Table } from '../components/DataTable';
import { Button } from '../components/Button';
import { formatDate, formatNumber } from '../lib/format';
import { axisStep, type DailyCount, DAYS, fillDays } from './chart-data';

const label = (date: string) => formatDate(`${date}T00:00:00+05:30`);

export function RedemptionChart({ counts, now }: { counts: DailyCount[]; now: number }) {
  const [asTable, setAsTable] = useState(false);
  const [active, setActive] = useState<number>();
  const days = fillDays(counts, now);
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const step = axisStep(Math.max(...days.map((day) => day.count)));
  const top = step * 4;
  const current = active === undefined ? undefined : days[active];

  return (
    <section className="card">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold">Coupons redeemed per day</h2>
          <p className="text-sm text-muted">Last 30 days, {formatNumber(total)} in total</p>
        </div>
        <Button small variant="secondary" onClick={() => setAsTable(!asTable)}>
          {asTable ? 'Show chart' : 'Show table'}
        </Button>
      </div>
      {asTable ? (
        <Table
          caption="Coupons redeemed per day"
          rows={days.toReversed()}
          keyOf={(day) => day.date}
          columns={[
            { header: 'Date', cell: (day) => label(day.date) },
            { header: 'Redeemed', cell: (day) => formatNumber(day.count) },
          ]}
        />
      ) : (
        <div>
          <div
            role="img"
            aria-label={`Column chart of coupons redeemed per day, ${total} in the last 30 days. Use Show table for the figures.`}
            className="relative ml-10 h-52"
            onPointerLeave={() => setActive(undefined)}
          >
            {[0, 1, 2, 3, 4].map((tick) => (
              <div
                key={tick}
                className={`absolute inset-x-0 border-t ${tick === 0 ? 'border-slate-400' : 'border-line'}`}
                style={{ bottom: `${tick * 25}%` }}
              >
                <span className="absolute -left-10 w-8 -translate-y-1/2 text-right text-xs text-muted">
                  {formatNumber(tick * step)}
                </span>
              </div>
            ))}
            <div className="absolute inset-0 flex">
              {days.map((day, index) => (
                <div
                  key={day.date}
                  onPointerEnter={() => setActive(index)}
                  onPointerDown={() => setActive(index)}
                  className={`flex h-full flex-1 items-end justify-center px-px ${active === index ? 'bg-slate-100' : ''}`}
                >
                  <div
                    className="w-full max-w-6 rounded-t bg-primary"
                    style={{ height: `${(day.count / top) * 100}%` }}
                  />
                </div>
              ))}
            </div>
            {current && active !== undefined && (
              <div
                className="pointer-events-none absolute top-0 z-10 rounded-lg border border-line bg-white px-3 py-2 text-sm whitespace-nowrap shadow-lg"
                style={
                  active < DAYS / 2
                    ? { left: `${((active + 1) / DAYS) * 100}%` }
                    : { right: `${((DAYS - active) / DAYS) * 100}%` }
                }
              >
                <strong>{formatNumber(current.count)}</strong> redeemed
                <span className="block text-muted">{label(current.date)}</span>
              </div>
            )}
          </div>
          <div className="mt-2 ml-10 flex justify-between text-xs text-muted">
            <span>{label(days[0]?.date ?? '')}</span>
            <span>Today</span>
          </div>
        </div>
      )}
    </section>
  );
}
