import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client';
import { useAuth } from '../auth/auth-context';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PasswordField } from '../components/fields';
import { Alert, Loading } from '../components/states';
import { googleClientId } from './google-config';
import { GoogleButton } from './GoogleButton';
import { PublicLayout } from './PublicLayout';

export default function DeleteAccountPage() {
  const { user, clear } = useAuth();
  const [password, setPassword] = useState('');
  const [googleIdToken, setGoogleIdToken] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  const [deleted, setDeleted] = useState(false);

  return (
    <PublicLayout title="Delete your Swasthik account" wide>
      {deleted ? (
        <Alert tone="success">Your account and data have been permanently deleted.</Alert>
      ) : (
        <div className="space-y-5">
          <section>
            <h2 className="font-semibold">What is deleted</h2>
            <p>
              Your profile, saved deals, saved locations, enquiries, notifications and coupon
              history are removed immediately and cannot be recovered. Businesses that only you own
              are taken offline.
            </p>
          </section>
          <section>
            <h2 className="font-semibold">What is kept</h2>
            <p>
              Businesses keep anonymous totals of the coupons redeemed with them. Business listings
              and activity records are kept without a link to your account.
            </p>
          </section>
          <section>
            <h2 className="font-semibold">In the app</h2>
            <p>Open Profile, then Settings, then Delete Account &amp; Data.</p>
          </section>
          <section className="space-y-3 border-t border-line pt-4">
            <h2 className="font-semibold">On this page</h2>
            {user === undefined ? (
              <Loading />
            ) : !user ? (
              <p>
                <Link
                  to="/login?next=/delete-account"
                  className="font-semibold text-primary-dark underline"
                >
                  Log in
                </Link>{' '}
                to delete your account here.
              </p>
            ) : (
              <>
                <p>
                  Logged in as <strong className="wrap-anywhere">{user.email ?? user.phone}</strong>
                </p>
                {user.hasPassword ? (
                  <PasswordField label="Password" value={password} onChange={setPassword} />
                ) : googleIdToken ? (
                  <Alert tone="info">Google account confirmed.</Alert>
                ) : googleClientId ? (
                  <>
                    <p>Sign in with Google again to confirm it is you.</p>
                    <GoogleButton onToken={setGoogleIdToken} />
                  </>
                ) : (
                  <Alert tone="info">
                    You sign in with Google. Set a password under{' '}
                    <Link to="/account" className="underline">
                      account settings
                    </Link>{' '}
                    first, or delete the account in the app.
                  </Alert>
                )}
                <Button
                  variant="danger"
                  disabled={!password && !googleIdToken}
                  onClick={() => setConfirming(true)}
                >
                  Delete my account
                </Button>
              </>
            )}
          </section>
        </div>
      )}
      {confirming && (
        <ConfirmDialog
          title="Permanently delete account?"
          danger
          confirmLabel="Permanently delete account"
          onClose={() => setConfirming(false)}
          onConfirm={async () => {
            await api.post('/me/delete', {
              body: googleIdToken ? { googleIdToken } : { password },
            });
            setDeleted(true);
            clear();
          }}
        >
          This will permanently delete your profile, saved deals, and coupon history.
        </ConfirmDialog>
      )}
    </PublicLayout>
  );
}
