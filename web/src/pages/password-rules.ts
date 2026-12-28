import type { FieldErrors } from '../api/errors';

export function newPasswordErrors(values: { password: string; confirm: string }): FieldErrors {
  return {
    ...(values.password.length < 8 && { password: 'Use at least 8 characters' }),
    ...(values.password !== values.confirm && { confirm: 'The passwords do not match' }),
  };
}
