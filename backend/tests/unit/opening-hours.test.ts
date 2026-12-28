import { isOpenAt } from '../../src/common/utils/opening-hours';

// 2026-01-05 is a Monday. Times are IST.
const at = (time: string, day = '05') => new Date(`2026-01-${day}T${time}:00+05:30`);
const monday = (opensAt: string, closesAt: string) => [{ dayOfWeek: 1, opensAt, closesAt }];

it.each([
  ['before opening', monday('09:30', '22:00'), at('09:29'), false],
  ['at opening', monday('09:30', '22:00'), at('09:30'), true],
  ['at closing', monday('09:30', '22:00'), at('22:00'), false],
  ['on another day', monday('09:30', '22:00'), at('12:00', '06'), false],
  ['late on an overnight day', monday('18:00', '02:00'), at('23:59'), true],
  ['after midnight the next day', monday('18:00', '02:00'), at('01:59', '06'), true],
  ['after an overnight close', monday('18:00', '02:00'), at('02:00', '06'), false],
  ['early on the overnight day itself', monday('18:00', '02:00'), at('01:00'), false],
])('%s', (_name, slots, now, expected) => {
  expect(isOpenAt(slots, now)).toBe(expected);
});

it('is unknown without published hours', () => {
  expect(isOpenAt([], at('12:00'))).toBeNull();
});
