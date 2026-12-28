import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client';
import { Button } from '../components/Button';
import { TextField } from '../components/fields';
import { Alert } from '../components/states';
import { useForm } from '../lib/useForm';
import { PublicLayout } from './PublicLayout';

export default function ForgotPasswordPage() {
  const form = useForm({ identifier: '' });
  const [sent, setSent] = useState(false);
  return (
    <PublicLayout title="Reset your password">
      {sent ? (
        <Alert tone="success">
          Reset link sent! If an account matches, check your Gmail or SMS. The link works for 30
          minutes.
        </Alert>
      ) : (
        <form
          noValidate
          className="space-y-4"
          onSubmit={form.submit(async (body) => {
            await api.post('/auth/forgot-password', { body });
            setSent(true);
          })}
        >
          {form.formError && <Alert>{form.formError}</Alert>}
          <TextField
            label="Registered mobile number or Gmail ID"
            autoComplete="username"
            {...form.bind('identifier')}
          />
          <Button type="submit" busy={form.busy} className="w-full">
            Send reset link
          </Button>
        </form>
      )}
      <p className="mt-4 text-center text-sm">
        <Link to="/login" className="font-semibold text-primary-dark underline">
          Back to login
        </Link>
      </p>
    </PublicLayout>
  );
}
