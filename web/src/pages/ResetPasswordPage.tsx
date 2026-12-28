import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client';
import { useAuth } from '../auth/auth-context';
import { Button } from '../components/Button';
import { PasswordField } from '../components/fields';
import { Alert } from '../components/states';
import { useForm } from '../lib/useForm';
import { newPasswordErrors } from './password-rules';
import { PublicLayout } from './PublicLayout';
import { useLinkToken } from './useLinkToken';

export default function ResetPasswordPage() {
  const token = useLinkToken();
  const { clear } = useAuth();
  const form = useForm({ password: '', confirm: '' });
  const [done, setDone] = useState(false);

  return (
    <PublicLayout title="Choose a new password">
      {done ? (
        <Alert tone="success">
          Your password is changed. Log in with it in the app or{' '}
          <Link to="/login" className="font-semibold underline">
            on the web
          </Link>
          .
        </Alert>
      ) : !token ? (
        <Alert>
          This link is incomplete.{' '}
          <Link to="/forgot-password" className="font-semibold underline">
            Ask for a new one
          </Link>
          .
        </Alert>
      ) : (
        <form
          noValidate
          className="space-y-4"
          onSubmit={form.submit(async ({ password }) => {
            await api.post('/auth/reset-password', { body: { token, password } });
            // The reset ended every session, including any in this browser.
            clear();
            setDone(true);
          }, newPasswordErrors)}
        >
          {form.formError && <Alert>{form.formError}</Alert>}
          <PasswordField
            label="New password"
            autoComplete="new-password"
            hint="At least 8 characters"
            {...form.bind('password')}
          />
          <PasswordField
            label="Confirm password"
            autoComplete="new-password"
            {...form.bind('confirm')}
          />
          <Button type="submit" busy={form.busy} className="w-full">
            Change password
          </Button>
        </form>
      )}
    </PublicLayout>
  );
}
