import type { ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-dark',
  secondary: 'border border-slate-400 bg-white hover:bg-slate-100',
  danger: 'bg-red-700 text-white hover:bg-red-800',
  ghost: 'text-primary-dark hover:bg-rose-50',
};
const base = (variant: Variant, small: boolean) =>
  `inline-flex items-center justify-center gap-2 rounded-lg font-semibold disabled:opacity-60 ${
    small ? 'min-h-9 px-3 py-1.5 text-sm' : 'min-h-11 px-4 py-2'
  } ${VARIANTS[variant]}`;

interface Look {
  variant?: Variant;
  small?: boolean;
}

export function Button({
  variant = 'primary',
  small = false,
  busy = false,
  className = '',
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & Look & { busy?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={`${base(variant, small)} ${className}`}
    >
      {busy && (
        <span
          aria-hidden
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
}

export function LinkButton({
  variant = 'primary',
  small = false,
  className = '',
  ...rest
}: LinkProps & Look) {
  return <Link {...rest} className={`${base(variant, small)} ${className}`} />;
}
