import { Link, Navigate } from 'react-router';
import { api } from '../api/client';
import { useAuth } from '../auth/auth-context';
import { Button } from '../components/Button';
import { PasswordField, TextField } from '../components/fields';
import { Alert } from '../components/states';
import { useForm } from '../lib/useForm';
import { newPasswordErrors } from './password-rules';
import { PublicLayout } from './PublicLayout';

export default function RegisterPage() {
  const { user, reload } = useAuth();
  const form = useForm({ fullName: '', identifier: '', password: '', confirm: '' });

  if (user) return <Navigate to="/business" replace />;

  return (
    <PublicLayout title="Create an account" intro="Then register your business for approval">
      <form
        noValidate
        className="space-y-4"
        onSubmit={form.submit(async ({ fullName, identifier, password }) => {
          await api.post('/auth/register', { body: { fullName, identifier, password } });
          await reload();
        }, newPasswordErrors)}
      >
        {form.formError && <Alert>{form.formError}</Alert>}
        <TextField label="Full name" autoComplete="name" {...form.bind('fullName')} />
        <TextField
          label="Mobile number (+91) or Gmail ID"
          autoComplete="username"
          {...form.bind('identifier')}
        />
        <PasswordField
          label="Create password"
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
          Create account
        </Button>
        <p className="text-sm text-muted">
          By continuing, you agree to our{' '}
          <Link to="/terms" className="underline">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="underline">
            Privacy Policy
          </Link>
          .
        </p>
      </form>
      <p className="mt-4 text-center text-sm">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-primary-dark underline">
          Log in
        </Link>
      </p>
    </PublicLayout>
  );
}
