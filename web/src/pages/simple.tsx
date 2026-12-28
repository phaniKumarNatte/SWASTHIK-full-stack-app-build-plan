import { Link, Navigate, useRouteError } from 'react-router';
import { homeFor } from '../auth/access';
import { useAuth } from '../auth/auth-context';
import { RequireUser } from '../auth/guards';
import { PublicLayout } from './PublicLayout';

function HomeRedirect() {
  const { user } = useAuth();
  return user ? <Navigate to={homeFor(user)} replace /> : null;
}

export function HomePage() {
  return (
    <RequireUser>
      <HomeRedirect />
    </RequireUser>
  );
}

export function NotFoundPage() {
  return (
    <PublicLayout title="Page not found">
      <Link to="/" className="font-semibold text-primary-dark underline">
        Go to the start page
      </Link>
    </PublicLayout>
  );
}

/** Shown for rendering errors, and when a page's code cannot load after a new release. */
export function CrashPage() {
  const error = useRouteError();
  console.error(error);
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <h1 className="text-xl font-bold">Something went wrong</h1>
        <p className="mt-2">Reload the page to continue.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 rounded-lg bg-primary px-4 py-2 font-semibold text-white"
        >
          Reload
        </button>
      </div>
    </main>
  );
}
