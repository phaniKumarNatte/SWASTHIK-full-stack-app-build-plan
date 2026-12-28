import { type ComponentType, lazy } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router';
import { type AdminPermission, can, hasAdminAccess } from '../auth/access';
import { useAuth } from '../auth/auth-context';
import { RequirePermission, RequireUser } from '../auth/guards';
import { AppShell } from '../components/AppShell';
import { LinkButton } from '../components/Button';
import { EmptyState } from '../components/states';

const AccountPanel = lazy(() => import('../pages/AccountPanel'));

interface Section {
  path: string;
  label: string;
  permission: AdminPermission;
  Page: ComponentType;
}

const SECTIONS: Section[] = [
  {
    path: 'overview',
    label: 'Overview',
    permission: 'activity.view',
    Page: lazy(() => import('./OverviewPage')),
  },
  {
    path: 'businesses',
    label: 'Businesses',
    permission: 'businesses.review',
    Page: lazy(() => import('./BusinessesPage')),
  },
  {
    path: 'users',
    label: 'Users',
    permission: 'users.manage',
    Page: lazy(() => import('./UsersPage')),
  },
  {
    path: 'offers',
    label: 'Offers',
    permission: 'offers.moderate',
    Page: lazy(() => import('./ModerateOffersPage')),
  },
  {
    path: 'categories',
    label: 'Categories',
    permission: 'categories.manage',
    Page: lazy(() => import('./CategoriesPage')),
  },
  {
    path: 'banners',
    label: 'Banners',
    permission: 'banners.manage',
    Page: lazy(() => import('./BannersPage')),
  },
  {
    path: 'healthcare',
    label: 'Healthcare events',
    permission: 'healthcare.manage',
    Page: lazy(() => import('./HealthcarePage')),
  },
  {
    path: 'redemptions',
    label: 'Redemptions',
    permission: 'redemptions.view',
    Page: lazy(() => import('./AllRedemptionsPage')),
  },
  {
    path: 'announcements',
    label: 'Send announcement',
    permission: 'notifications.send',
    Page: lazy(() => import('./AnnouncementPage')),
  },
  {
    path: 'activity',
    label: 'Activity log',
    permission: 'activity.view',
    Page: lazy(() => import('./ActivityPage')),
  },
];

export default function AdminArea() {
  return (
    <RequireUser>
      <Admin />
    </RequireUser>
  );
}

function Admin() {
  const { user } = useAuth();
  if (!user) return null;
  if (!hasAdminAccess(user)) {
    return (
      <main className="p-6">
        <EmptyState title="This area is for administrators">
          <LinkButton to="/business">Go to my businesses</LinkButton>
        </EmptyState>
      </main>
    );
  }
  const allowed = SECTIONS.filter(({ permission }) => can(user, permission));
  const [first] = allowed;

  return (
    <Routes>
      <Route
        element={
          <AppShell
            area="admin"
            items={[
              ...allowed.map(({ path, label }) => ({ to: `/admin/${path}`, label })),
              { to: '/admin/account', label: 'Account' },
            ]}
          >
            <Outlet />
          </AppShell>
        }
      >
        <Route index element={<Navigate to={`/admin/${first?.path ?? 'account'}`} replace />} />
        <Route path="account" element={<AccountPanel />} />
        {SECTIONS.map(({ path, permission, Page }) => (
          <Route
            key={path}
            path={path}
            element={
              <RequirePermission permission={permission}>
                <Page />
              </RequirePermission>
            }
          />
        ))}
        <Route path="*" element={<EmptyState title="Page not found" />} />
      </Route>
    </Routes>
  );
}
