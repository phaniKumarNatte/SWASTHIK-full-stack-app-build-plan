import { useState } from 'react';
import { api } from '../api/client';
import { toApiError } from '../api/errors';
import { useAuth } from '../auth/auth-context';
import { Button } from '../components/Button';
import { Alert } from '../components/states';
import { PublicLayout } from './PublicLayout';
import { useLinkToken } from './useLinkToken';

/** Waits for a click, so mail scanners that open links cannot use the token up. */
export default function VerifyPage() {
  const token = useLinkToken();
  const { user, reload } = useAuth();
  const [state, setState] = useState<'ready' | 'busy' | 'done'>('ready');
  const [error, setError] = useState<string>();

  const verify = async () => {
    if (!token) return;
    setState('busy');
    setError(undefined);
    try {
      await api.post('/auth/verification/confirm', { body: { token } });
      setState('done');
      if (user) await reload();
    } catch (failure) {
      setError(toApiError(failure).message);
      setState('ready');
    }
  };

  return (
    <PublicLayout title="Verify your account">
      {state === 'done' ? (
        <Alert tone="success">
          You are verified. Return to the Swasthik app to unlock your coupons.
        </Alert>
      ) : token ? (
        <div className="space-y-4">
          {error && <Alert>{error}</Alert>}
          <Button busy={state === 'busy'} onClick={() => void verify()} className="w-full">
            Verify my account
          </Button>
        </div>
      ) : (
        <Alert>This link is incomplete. Ask for a new one in the Swasthik app.</Alert>
      )}
    </PublicLayout>
  );
}
