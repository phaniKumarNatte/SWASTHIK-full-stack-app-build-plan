import { useRef, useState } from 'react';
import { api } from '../api/client';
import { toApiError } from '../api/errors';
import { Button } from '../components/Button';
import { Alert } from '../components/states';
import { useToast } from '../components/toast-context';
import { useBusiness } from './business-context';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEK = [1, 2, 3, 4, 5, 6, 0];

export function HoursEditor() {
  const { business, onChange } = useBusiness();
  const toast = useToast();
  const nextKey = useRef(business.hours.length);
  const [slots, setSlots] = useState(() => business.hours.map((slot, key) => ({ ...slot, key })));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const add = (dayOfWeek: number, opensAt = '09:30', closesAt = '21:00') => ({
    dayOfWeek,
    opensAt,
    closesAt,
    key: nextKey.current++,
  });
  const change = (key: number, field: 'opensAt' | 'closesAt', value: string) =>
    setSlots(slots.map((slot) => (slot.key === key ? { ...slot, [field]: value } : slot)));

  const save = async () => {
    if (slots.some((slot) => !slot.opensAt || !slot.closesAt)) {
      setError('Fill in every opening and closing time');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      onChange(
        await api.put('/business/businesses/{id}/hours', {
          params: { id: business.id },
          body: {
            hours: slots.map(({ dayOfWeek, opensAt, closesAt }) => ({
              dayOfWeek,
              opensAt,
              closesAt,
            })),
          },
        }),
      );
      toast('Opening hours saved');
    } catch (failure) {
      const { fields, message } = toApiError(failure);
      setError(fields.hours ?? message);
    } finally {
      setBusy(false);
    }
  };

  const monday = slots.filter((slot) => slot.dayOfWeek === 1);

  return (
    <section className="card space-y-4">
      <h2 className="font-semibold">Opening hours</h2>
      <p className="text-sm text-muted">
        A closing time earlier than the opening time means you close after midnight.
      </p>
      <ul className="divide-y divide-line">
        {WEEK.map((day) => {
          const name = DAYS[day] ?? '';
          const today = slots.filter((slot) => slot.dayOfWeek === day);
          return (
            <li key={day} className="grid gap-2 py-3 sm:grid-cols-[7rem_1fr]">
              <span className="font-medium sm:pt-2">{name}</span>
              <div className="space-y-2">
                {today.length === 0 && <p className="text-muted sm:pt-2">Closed</p>}
                {today.map((slot) => (
                  <div key={slot.key} className="flex flex-wrap items-center gap-2">
                    <input
                      type="time"
                      aria-label={`${name} opens at`}
                      value={slot.opensAt}
                      onChange={(event) => change(slot.key, 'opensAt', event.target.value)}
                      className="input w-auto"
                    />
                    <span>to</span>
                    <input
                      type="time"
                      aria-label={`${name} closes at`}
                      value={slot.closesAt}
                      onChange={(event) => change(slot.key, 'closesAt', event.target.value)}
                      className="input w-auto"
                    />
                    <Button
                      small
                      variant="ghost"
                      aria-label={`Remove these ${name} hours`}
                      onClick={() => setSlots(slots.filter(({ key }) => key !== slot.key))}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
                {today.length < 3 && (
                  <Button
                    small
                    variant="ghost"
                    aria-label={`Add ${name} hours`}
                    onClick={() => setSlots([...slots, add(day)])}
                  >
                    Add hours
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {error && <Alert>{error}</Alert>}
      <div className="flex flex-wrap gap-2">
        <Button busy={busy} onClick={() => void save()}>
          Save hours
        </Button>
        <Button
          variant="secondary"
          disabled={monday.length === 0}
          onClick={() =>
            setSlots(
              WEEK.flatMap((day) => monday.map((slot) => add(day, slot.opensAt, slot.closesAt))),
            )
          }
        >
          Copy Monday to every day
        </Button>
      </div>
    </section>
  );
}
