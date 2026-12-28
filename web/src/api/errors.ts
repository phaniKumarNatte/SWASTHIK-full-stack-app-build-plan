import { isAxiosError } from 'axios';
import type { Schemas } from './types';

export type FieldErrors = Partial<Record<string, string>>;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: FieldErrors;

  constructor(status: number, code: string, message: string, fields: FieldErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

function isApiErrorBody(value: unknown): value is Schemas['ApiError'] {
  return (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    typeof value.error === 'object' &&
    value.error !== null &&
    'message' in value.error
  );
}

/** Turns any failure into an ApiError with one message per top-level form field. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!isAxiosError(error)) {
    return new ApiError(0, 'UNKNOWN', 'Something went wrong. Please try again.');
  }
  const body: unknown = error.response?.data;
  if (!error.response || !isApiErrorBody(body)) {
    return new ApiError(
      error.response?.status ?? 0,
      'NETWORK',
      'Could not reach the server. Check your connection and try again.',
    );
  }
  const fields: FieldErrors = {};
  for (const { path, message } of body.error.details ?? []) {
    const [field] = path.split('.');
    if (field) fields[field] ??= message;
  }
  return new ApiError(error.response.status, body.error.code, body.error.message, fields);
}
