import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { EmptyState, Loading } from '../components/states';
import { Button } from '../components/Button';
import { type AdminPermission, can } from './access';
import { useAuth } from './auth-context';

export function RequireUser({ children }: { children: ReactNode }) {
  const { user, failed, reload } = useAuth();
  const { pathname, search } = useLocation();
  if (failed) {
    return (
      <EmptyState title="Could not reach the server">
        <Button onClick={() => void reload()}>Try again</Button>
      </EmptyState>
    );
  }
  if (user === undefined) return <Loading />;
  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;
  }
  return children;
}

export function RequirePermission({
  permission,
  children,
}: {
  permission: AdminPermission;
  children: ReactNode;
}) {
  const { user } = useAuth();
  if (!can(user ?? null, permission)) {
    return (
      <EmptyState title="You do not have access to this page">
        Ask a super admin if you need it.
      </EmptyState>
    );
  }
  return children;
}
