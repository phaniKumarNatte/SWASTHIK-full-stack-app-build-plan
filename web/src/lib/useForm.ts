import { type FormEvent, useRef, useState } from 'react';
import { type FieldErrors, toApiError } from '../api/errors';

/** Form values with per-field errors from local validation or the server. */
export function useForm<T extends object>(initial: T) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);

  const set = <K extends keyof T & string>(field: K, value: T[K]) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  /** Value, change handler and error for a field component. */
  const bind = <K extends keyof T & string>(field: K) => ({
    name: field,
    value: values[field],
    error: errors[field],
    onChange: (value: T[K]) => set(field, value),
  });

  const submit =
    (action: (values: T) => Promise<unknown>, validate?: (values: T) => FieldErrors) =>
    async (event?: FormEvent) => {
      event?.preventDefault();
      if (submitting.current) return;
      const problems = validate?.(values) ?? {};
      setErrors(problems);
      if (Object.keys(problems).length > 0) {
        setFormError('Please check the highlighted fields');
        return;
      }
      setFormError(undefined);
      submitting.current = true;
      setBusy(true);
      try {
        await action(values);
      } catch (error) {
        const failure = toApiError(error);
        setErrors(failure.fields);
        // A detail for something not on this form would otherwise be invisible.
        const hidden = Object.entries(failure.fields).find(([field]) => !(field in values));
        setFormError(hidden?.[1] ?? failure.message);
      } finally {
        submitting.current = false;
        setBusy(false);
      }
    };

  return { values, setValues, errors, formError, busy, set, bind, submit };
}
