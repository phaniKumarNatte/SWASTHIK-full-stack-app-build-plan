import { createBrowserRouter, type RouteObject } from 'react-router';
import { RequireUser } from './auth/guards';
import { Loading } from './components/states';
import { CrashPage, HomePage, NotFoundPage } from './pages/simple';

const page = (load: () => Promise<{ default: React.ComponentType }>) => async () => ({
  Component: (await load()).default,
});

export const routes: RouteObject[] = [
  {
    ErrorBoundary: CrashPage,
    HydrateFallback: Loading,
    children: [
      { path: '/', Component: HomePage },
      { path: '/login', lazy: page(() => import('./pages/LoginPage')) },
      { path: '/register', lazy: page(() => import('./pages/RegisterPage')) },
      { path: '/forgot-password', lazy: page(() => import('./pages/ForgotPasswordPage')) },
      { path: '/reset-password', lazy: page(() => import('./pages/ResetPasswordPage')) },
      { path: '/verify', lazy: page(() => import('./pages/VerifyPage')) },
      { path: '/delete-account', lazy: page(() => import('./pages/DeleteAccountPage')) },
      { path: '/invite/:code', lazy: page(() => import('./pages/InvitePage')) },
      ...(['privacy', 'terms'] as const).map((document) => ({
        path: `/${document}`,
        lazy: async () => {
          const { default: LegalPage } = await import('./pages/LegalPage');
          return { element: <LegalPage document={document} /> };
        },
      })),
      {
        path: '/account',
        lazy: async () => {
          const { default: AccountPanel } = await import('./pages/AccountPanel');
          return {
            element: (
              <RequireUser>
                <main className="mx-auto max-w-2xl p-4">
                  <AccountPanel />
                </main>
              </RequireUser>
            ),
          };
        },
      },
      { path: '/business/*', lazy: page(() => import('./business/BusinessArea')) },
      { path: '/admin/*', lazy: page(() => import('./admin/AdminArea')) },
      { path: '*', Component: NotFoundPage },
    ],
  },
];

export const createRouter = () => createBrowserRouter(routes);
