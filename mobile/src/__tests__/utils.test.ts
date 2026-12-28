import { en } from '../i18n/en';
import { hi } from '../i18n/hi';
import { te } from '../i18n/te';
import { translate } from '../i18n';
import { formatRemaining } from '../utils/countdown';
import { identifierError, newPasswordErrors } from '../utils/validation';

describe('identifier validation', () => {
  it.each(['9876543210', '+91 98765 43210', '09876543210', '919876543210', 'asha@gmail.com'])(
    'accepts %s',
    (value) => expect(identifierError(value)).toBeUndefined(),
  );
  it.each(['12345', '5876543210', '+1 9876543210', 'asha@gmail', 'asha'])('rejects %s', (value) =>
    expect(identifierError(value)).toBe('invalidIdentifier'),
  );
  it('asks for a missing value', () => expect(identifierError('  ')).toBe('required'));
});

test('new passwords need 8 characters and a matching confirmation', () => {
  expect(newPasswordErrors('short', 'short').password).toBe('passwordTooShort');
  expect(newPasswordErrors('long enough', 'different').confirmation).toBe('passwordsDiffer');
  expect(newPasswordErrors('long enough', 'long enough')).toEqual({});
});

test('countdown', () => {
  expect(formatRemaining(((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000)).toBe('2d 03h 04m 05s');
  expect(formatRemaining(59_999)).toBe('00h 00m 59s');
  expect(formatRemaining(0)).toBeNull();
});

test.each([
  ['Telugu', te],
  ['Hindi', hi],
])('%s keeps every placeholder of the English text', (_, dictionary) => {
  const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
  for (const [key, text] of Object.entries(en)) {
    const translated = dictionary[key as keyof typeof en];
    expect([key, placeholders(translated)]).toEqual([key, placeholders(text)]);
  }
});

test('fills in values', () => {
  expect(translate('en', 'withinKm', { n: 5 })).toBe('Within 5 km');
});
