import { expect, it } from 'vitest';
import { makeUser } from '../test-helpers';
import { hasAdminAccess, homeFor, safeNext } from './access';

it('does not count a business owner as an administrator', () => {
  const owner = makeUser(['business.operate']);
  expect(hasAdminAccess(owner)).toBe(false);
  expect(homeFor(owner)).toBe('/business');
  expect(homeFor(makeUser(['offers.moderate']))).toBe('/admin');
});

it('only follows redirects inside this site', () => {
  expect(safeNext('/admin/users?x=1')).toBe('/admin/users?x=1');
  for (const bad of [null, '', 'https://evil.example', '//evil.example', '/\\evil.example']) {
    expect(safeNext(bad)).toBeUndefined();
  }
});
