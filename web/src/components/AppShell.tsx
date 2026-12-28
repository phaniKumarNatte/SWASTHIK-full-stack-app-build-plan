import { type ReactNode, Suspense, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import { toApiError } from '../api/errors';
import { hasAdminAccess } from '../auth/access';
import { useAuth } from '../auth/auth-context';
import { Button } from './Button';
import { Logo } from './Logo';
import { Modal } from './Modal';
import { Loading } from './states';
import { useToast } from './toast-context';

export interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

function Nav({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  return (
    <nav aria-label="Main">
      <ul className="space-y-1">
        {items.map(({ to, label, end = false }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              {...(onNavigate && { onClick: onNavigate })}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2.5 font-medium ${
                  isActive ? 'bg-rose-100 text-rose-900' : 'hover:bg-slate-100'
                }`
              }
            >
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function AppShell({
  area,
  items,
  top,
  children,
}: {
  area: 'business' | 'admin';
  items: NavItem[];
  top?: ReactNode;
  children: ReactNode;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [menuOpen, setMenuOpen] = useState(false);

  const signOut = async () => {
    try {
      await logout();
      void navigate('/login');
    } catch (error) {
      toast(`Not logged out. ${toApiError(error).message}`);
    }
  };

  const account = (
    <div className="mt-6 space-y-2 border-t border-line pt-4 text-sm">
      <p className="font-semibold wrap-anywhere">{user?.fullName}</p>
      {area === 'admin' ? (
        <Link className="block py-1 text-primary-dark underline" to="/business">
          Business dashboard
        </Link>
      ) : (
        user &&
        hasAdminAccess(user) && (
          <Link className="block py-1 text-primary-dark underline" to="/admin">
            Admin dashboard
          </Link>
        )
      )}
      <Button small variant="secondary" onClick={() => void signOut()}>
        Log out
      </Button>
    </div>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <a
        href="#main"
        className="sr-only z-50 rounded bg-white p-3 focus:not-sr-only focus:absolute"
      >
        Skip to content
      </a>
      <aside className="sticky top-0 hidden h-dvh overflow-y-auto border-r border-line bg-white p-4 lg:block">
        <Logo />
        <div className="my-4">{top}</div>
        <Nav items={items} />
        {account}
      </aside>
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-white px-4 py-2 lg:hidden">
        <Logo />
        <Button small variant="secondary" onClick={() => setMenuOpen(true)}>
          Menu
        </Button>
      </header>
      {menuOpen && (
        <Modal title="Menu" onClose={() => setMenuOpen(false)}>
          {top}
          <div className="mt-3">
            <Nav items={items} onNavigate={() => setMenuOpen(false)} />
          </div>
          {account}
        </Modal>
      )}
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl min-w-0 p-4 sm:p-6">
        <Suspense fallback={<Loading />}>{children}</Suspense>
      </main>
    </div>
  );
}
