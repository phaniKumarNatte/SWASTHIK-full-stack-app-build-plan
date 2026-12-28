import { Link } from 'react-router';
import { api } from '../api/client';
import type { User } from '../auth/access';
import { useAuth } from '../auth/auth-context';
import { Button } from '../components/Button';
import { PasswordField, TextField } from '../components/fields';
import { Alert, PageHeader } from '../components/states';
import { useToast } from '../components/toast-context';
import { useForm } from '../lib/useForm';
import { newPasswordErrors } from './password-rules';

export default function AccountPanel() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <>
      <PageHeader title="Account" />
      <div className="max-w-xl space-y-5">
        <Contact user={user} />
        <Name user={user} />
        <Password user={user} />
        <p>
          <Link to="/delete-account" className="text-sm font-semibold text-red-700 underline">
            Delete my account
          </Link>
        </p>
      </div>
    </>
  );
}

function Contact({ user }: { user: User }) {
  const form = useForm({});
  const toast = useToast();
  const rows = [
    { channel: 'email', label: 'Gmail ID', value: user.email, verified: user.emailVerified },
    { channel: 'phone', label: 'Mobile number', value: user.phone, verified: user.phoneVerified },
  ] as const;
  return (
    <section className="card space-y-3">
      <h2 className="font-semibold">Contact</h2>
      {form.formError && <Alert>{form.formError}</Alert>}
      <dl className="space-y-2">
        {rows.map(({ channel, label, value, verified }) => (
          <div key={channel} className="flex flex-wrap items-center gap-x-3">
            <dt className="w-32 text-muted">{label}</dt>
            <dd className="flex flex-wrap items-center gap-2 wrap-anywhere">
              {value ?? 'Not added'}
              {value && verified && <span className="text-sm text-success">Verified</span>}
              {value && !verified && (
                <Button
                  small
                  variant="ghost"
                  busy={form.busy}
                  onClick={() =>
                    void form.submit(async () => {
                      await api.post('/auth/verification', { body: { channel } });
                      toast('Verification link sent');
                    })()
                  }
                >
                  Send verification link
                </Button>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Name({ user }: { user: User }) {
  const { reload } = useAuth();
  const toast = useToast();
  const form = useForm({ fullName: user.fullName });
  return (
    <form
      noValidate
      className="card space-y-4"
      onSubmit={form.submit(async (body) => {
        await api.patch('/me', { body });
        await reload();
        toast('Name saved');
      })}
    >
      <h2 className="font-semibold">Name</h2>
      {form.formError && <Alert>{form.formError}</Alert>}
      <TextField label="Full name" autoComplete="name" {...form.bind('fullName')} />
      <Button type="submit" busy={form.busy}>
        Save name
      </Button>
    </form>
  );
}

function Password({ user }: { user: User }) {
  const { reload } = useAuth();
  const toast = useToast();
  const form = useForm({ currentPassword: '', password: '', confirm: '' });
  return (
    <form
      noValidate
      className="card space-y-4"
      onSubmit={form.submit(async ({ currentPassword, password }) => {
        await api.post('/me/password', {
          body: { newPassword: password, ...(user.hasPassword && { currentPassword }) },
        });
        form.setValues({ currentPassword: '', password: '', confirm: '' });
        await reload();
        toast('Password changed. Other devices are signed out.');
      }, newPasswordErrors)}
    >
      <h2 className="font-semibold">{user.hasPassword ? 'Change password' : 'Set a password'}</h2>
      {form.formError && <Alert>{form.formError}</Alert>}
      {user.hasPassword && (
        <PasswordField label="Current password" {...form.bind('currentPassword')} />
      )}
      <PasswordField
        label="New password"
        autoComplete="new-password"
        hint="At least 8 characters"
        {...form.bind('password')}
      />
      <PasswordField
        label="Confirm new password"
        autoComplete="new-password"
        {...form.bind('confirm')}
      />
      <Button type="submit" busy={form.busy}>
        {user.hasPassword ? 'Change password' : 'Set password'}
      </Button>
    </form>
  );
}
