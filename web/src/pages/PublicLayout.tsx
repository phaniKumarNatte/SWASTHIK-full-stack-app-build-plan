import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Logo } from '../components/Logo';

export function PublicLayout({
  title,
  intro,
  wide = false,
  children,
}: {
  title: string;
  intro?: ReactNode;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col items-center px-4 py-8">
      <Link to="/" aria-label="Swasthik home">
        <Logo large />
      </Link>
      <main className={`card mt-6 w-full ${wide ? 'max-w-3xl' : 'max-w-md'}`}>
        <h1 className="text-xl font-bold">{title}</h1>
        {intro && <p className="mt-1 text-muted">{intro}</p>}
        <div className="mt-5">{children}</div>
      </main>
      <footer className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-muted">
        <Link to="/privacy" className="underline">
          Privacy Policy
        </Link>
        <Link to="/terms" className="underline">
          Terms of Service
        </Link>
        <Link to="/delete-account" className="underline">
          Delete account
        </Link>
      </footer>
    </div>
  );
}
