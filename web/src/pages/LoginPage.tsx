import { Link, Navigate, useSearchParams } from 'react-router';
import { api } from '../api/client';
import { homeFor, safeNext } from '../auth/access';
import { useAuth } from '../auth/auth-context';
import { Button } from '../components/Button';
import { Checkbox, PasswordField, TextField } from '../components/fields';
import { Alert } from '../components/states';
import { useForm } from '../lib/useForm';
import { GoogleButton } from './GoogleButton';
import { PublicLayout } from './PublicLayout';

export default function LoginPage() {
  const { user, reload } = useAuth();
  const [search] = useSearchParams();
  const next = safeNext(search.get('next'));
  const form = useForm({ identifier: '', password: '', remember: true });

  if (user) return <Navigate to={next ?? homeFor(user)} replace />;

  return (
    <PublicLayout title="Log in" intro="For business owners and administrators">
      <form
        noValidate
        className="space-y-4"
        onSubmit={form.submit(
          async (body) => {
            await api.post('/auth/login', { body });
            await reload();
          },
          ({ identifier, password }) => ({
            ...(!identifier.trim() && { identifier: 'Enter your mobile number or Gmail ID' }),
            ...(!password && { password: 'Enter your password' }),
          }),
        )}
      >
        {form.formError && <Alert>{form.formError}</Alert>}
        <TextField
          label="Mobile number (+91) or Gmail ID"
          autoComplete="username"
          {...form.bind('identifier')}
        />
        <PasswordField label="Password" {...form.bind('password')} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Checkbox label="Remember me" {...form.bind('remember')} />
          <Link to="/forgot-password" className="text-sm font-semibold text-primary-dark underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" busy={form.busy} className="w-full">
          Log in
        </Button>
      </form>
      <div className="mt-4 space-y-4 text-center">
        <GoogleButton
          onToken={(idToken) =>
            void form.submit(async () => {
              await api.post('/auth/google', { body: { idToken } });
              await reload();
            })()
          }
        />
        <p className="text-sm">
          New to Swasthik?{' '}
          <Link to="/register" className="font-semibold text-primary-dark underline">
            Create an account
          </Link>
        </p>
      </div>
    </PublicLayout>
  );
}
