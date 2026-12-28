import { AxiosError } from 'axios';
import { expect, it } from 'vitest';
import { failure, fakeServer } from '../test-helpers';
import { api } from './client';
import { toApiError } from './errors';

it('maps details to the first message of each top-level field', async () => {
  fakeServer(() =>
    failure(422, 'VALIDATION_ERROR', 'Check the form', [
      { path: 'title', message: 'Too short' },
      { path: 'title', message: 'Second message' },
      { path: 'terms.2', message: 'Too long' },
    ]),
  );
  await expect(api.get('/me')).rejects.toMatchObject({
    status: 422,
    code: 'VALIDATION_ERROR',
    message: 'Check the form',
    fields: { title: 'Too short', terms: 'Too long' },
  });
});

it('gives a readable message when the server cannot be reached', () => {
  expect(toApiError(new AxiosError('ECONNREFUSED'))).toMatchObject({
    status: 0,
    code: 'NETWORK',
    fields: {},
  });
});

it('does not leak unexpected internal errors', () => {
  expect(toApiError(new TypeError('x is undefined')).message).toBe(
    'Something went wrong. Please try again.',
  );
});
