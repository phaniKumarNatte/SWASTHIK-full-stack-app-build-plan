import { type InputHTMLAttributes, type ReactNode, useId, useState } from 'react';

interface FieldProps<T> {
  label: string;
  name?: string;
  value: T;
  onChange: (value: T) => void;
  error?: string | undefined;
  hint?: ReactNode;
  required?: boolean;
}

function useField(error: string | undefined, hint: ReactNode) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
  return {
    id,
    input: {
      id,
      'aria-invalid': !!error,
      'aria-describedby': describedBy || undefined,
    },
  };
}

function Frame({
  id,
  label,
  error,
  hint,
  required,
  children,
}: {
  id: string;
  label: string;
  error: string | undefined;
  hint: ReactNode;
  required: boolean | undefined;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
        {!required && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

type NativeInput = Pick<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'autoComplete' | 'inputMode' | 'min' | 'max' | 'step' | 'placeholder' | 'maxLength'
>;

export function TextField({
  label,
  name,
  value,
  onChange,
  error,
  hint,
  required = true,
  ...native
}: FieldProps<string> & NativeInput) {
  const { id, input } = useField(error, hint);
  return (
    <Frame {...{ id, label, error, hint, required }}>
      <input
        {...native}
        {...input}
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="input"
      />
    </Frame>
  );
}

export function PasswordField({
  label,
  name,
  value,
  onChange,
  error,
  hint,
  required = true,
  autoComplete = 'current-password',
}: FieldProps<string> & { autoComplete?: string }) {
  const { id, input } = useField(error, hint);
  const [visible, setVisible] = useState(false);
  return (
    <Frame {...{ id, label, error, hint, required }}>
      <div className="relative">
        <input
          {...input}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="input pr-16"
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-pressed={visible}
          aria-label="Show password"
          className="absolute inset-y-0 right-0 px-3 text-sm font-semibold text-primary-dark"
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
    </Frame>
  );
}

export function TextArea({
  label,
  name,
  value,
  onChange,
  error,
  hint,
  required = true,
  rows = 4,
}: FieldProps<string> & { rows?: number }) {
  const { id, input } = useField(error, hint);
  return (
    <Frame {...{ id, label, error, hint, required }}>
      <textarea
        {...input}
        name={name}
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="input"
      />
    </Frame>
  );
}

export interface Option<T extends string = string> {
  value: T;
  label: string;
}

export function SelectField<T extends string>({
  label,
  name,
  value,
  onChange,
  error,
  hint,
  required = true,
  options,
}: FieldProps<T> & { options: readonly Option<T>[] }) {
  const { id, input } = useField(error, hint);
  return (
    <Frame {...{ id, label, error, hint, required }}>
      <select
        {...input}
        name={name}
        value={value}
        onChange={(event) => {
          const chosen = options.find((option) => option.value === event.target.value);
          if (chosen) onChange(chosen.value);
        }}
        className="input"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Frame>
  );
}

export function Checkbox({
  label,
  name,
  value,
  onChange,
  error,
}: Omit<FieldProps<boolean>, 'hint' | 'required'>) {
  const { id, input } = useField(error, undefined);
  return (
    <div>
      <div className="flex min-h-9 items-center gap-2">
        <input
          {...input}
          name={name}
          type="checkbox"
          checked={value}
          onChange={(event) => onChange(event.target.checked)}
          className="size-5 accent-primary"
        />
        <label htmlFor={id}>{label}</label>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

/** Compact filter for the space above a list. */
export function FilterSelect<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly Option<T>[];
}) {
  return (
    <div className="min-w-40">
      <SelectField {...{ label, value, onChange, options }} required />
    </div>
  );
}

export function SearchBox({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="min-w-48 flex-1">
      <TextField {...{ label, value, onChange }} type="search" maxLength={80} />
    </div>
  );
}
