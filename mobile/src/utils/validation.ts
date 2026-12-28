import type { TextKey } from '../i18n';

export type FieldErrors<K extends string> = Partial<Record<K, TextKey>>;

/** Same rules as the API: a 10-digit Indian mobile number, or an email address. */
export function isIdentifier(value: string): boolean {
  const text = value.trim();
  if (text.includes('@')) return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text);
  const digits = text.replace(/[\s()-]/g, '').replace(/^(\+91|91(?=\d{10}$)|0)/, '');
  return /^[6-9]\d{9}$/.test(digits);
}

export function identifierError(value: string): TextKey | undefined {
  if (!value.trim()) return 'required';
  return isIdentifier(value) ? undefined : 'invalidIdentifier';
}

export function newPasswordErrors(password: string, confirmation: string) {
  return {
    password: !password
      ? ('required' as const)
      : password.length < 8
        ? ('passwordTooShort' as const)
        : undefined,
    confirmation: password !== confirmation ? ('passwordsDiffer' as const) : undefined,
  };
}

export const hasErrors = (errors: Record<string, unknown>) =>
  Object.values(errors).some((error) => error !== undefined);
