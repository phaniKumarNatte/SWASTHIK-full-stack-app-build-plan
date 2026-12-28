import { useState } from 'react';
import { useParams } from 'react-router';
import { Button } from '../components/Button';
import { Alert } from '../components/states';
import { PublicLayout } from './PublicLayout';

export default function InvitePage() {
  const code = (useParams().code ?? '').toUpperCase();
  const [copied, setCopied] = useState(false);
  return (
    <PublicLayout
      title="You are invited to Swasthik"
      intro="Find deals, health camps and services around you."
    >
      {/^[0-9A-Z]{4,12}$/.test(code) ? (
        <div className="space-y-4 text-center">
          <p>Install the Swasthik app and enter this code when you sign up:</p>
          <p className="rounded-xl border-2 border-dashed border-primary bg-rose-50 py-4 font-mono text-2xl font-bold tracking-widest">
            {code}
          </p>
          <Button
            variant="secondary"
            onClick={() =>
              void navigator.clipboard.writeText(code).then(
                () => setCopied(true),
                () => setCopied(false),
              )
            }
          >
            {copied ? 'Copied' : 'Copy code'}
          </Button>
        </div>
      ) : (
        <Alert>This invitation code is not valid. Ask your friend to share it again.</Alert>
      )}
    </PublicLayout>
  );
}
