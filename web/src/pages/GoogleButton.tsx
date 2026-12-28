import { useEffect, useRef, useState } from 'react';
import { googleClientId } from './google-config';

interface GoogleIdentity {
  initialize(options: {
    client_id: string;
    callback: (response: { credential: string }) => void;
  }): void;
  renderButton(parent: HTMLElement, options: { width: number; text: string }): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

let script: Promise<void> | undefined;
function loadScript(): Promise<void> {
  script ??= new Promise<void>((resolve, reject) => {
    const element = document.createElement('script');
    element.src = 'https://accounts.google.com/gsi/client';
    element.onload = () => resolve();
    element.onerror = () => {
      script = undefined;
      reject(new Error('Google script blocked'));
    };
    document.head.append(element);
  });
  return script;
}

/** Google's own button. Renders nothing until VITE_GOOGLE_CLIENT_ID is configured. */
export function GoogleButton({ onToken }: { onToken: (idToken: string) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const handler = useRef(onToken);
  useEffect(() => {
    handler.current = onToken;
  }, [onToken]);

  useEffect(() => {
    const clientId = googleClientId;
    if (!clientId) return;
    let active = true;
    loadScript().then(
      () => {
        const google = window.google?.accounts.id;
        if (!active || !google || !container.current) return;
        google.initialize({
          client_id: clientId,
          callback: ({ credential }) => handler.current(credential),
        });
        google.renderButton(container.current, { width: 280, text: 'continue_with' });
      },
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, []);

  if (!googleClientId) return null;
  return failed ? (
    <p className="text-sm text-muted">Google sign-in could not be loaded.</p>
  ) : (
    <div ref={container} className="flex justify-center" />
  );
}
