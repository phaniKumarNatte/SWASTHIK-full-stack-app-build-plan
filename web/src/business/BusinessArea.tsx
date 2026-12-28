import { lazy } from 'react';
import { Navigate, Outlet, Route, Routes, useNavigate, useParams } from 'react-router';
import { api } from '../api/client';
import { RequireUser } from '../auth/guards';
import { AppShell } from '../components/AppShell';
import { LinkButton } from '../components/Button';
import { SelectField } from '../components/fields';
import { Alert, EmptyState, ErrorState, Loading } from '../components/states';
import { useQuery } from '../lib/useQuery';
import type { Business, BusinessContext } from './business-context';

const AccountPanel = lazy(() => import('../pages/AccountPanel'));
const EnquiriesPage = lazy(() => import('./EnquiriesPage'));
const OfferEditor = lazy(() => import('./OfferEditor'));
const OffersPage = lazy(() => import('./OffersPage'));
const OverviewPage = lazy(() => import('./OverviewPage'));
const ProfilePage = lazy(() => import('./ProfilePage'));
const RedeemPage = lazy(() => import('./RedeemPage'));
const RedemptionsPage = lazy(() => import('./RedemptionsPage'));
const RegisterBusinessPage = lazy(() => import('./RegisterBusinessPage'));

export default function BusinessArea() {
  return (
    <RequireUser>
      <Businesses />
    </RequireUser>
  );
}

function Businesses() {
  const { data, error, reload, setData } = useQuery(() => api.get('/business/businesses'), []);
  if (error) return <ErrorState error={error} onRetry={() => void reload()} />;
  if (!data) return <Loading />;

  const save = (business: Business) => {
    const known = data.some(({ id }) => id === business.id);
    setData(known ? data.map((b) => (b.id === business.id ? business : b)) : [...data, business]);
  };
  const [first] = data;

  return (
    <Routes>
      <Route
        index
        element={<Navigate to={first ? `/business/${first.id}` : '/business/new'} replace />}
      />
      <Route element={<Frame businesses={data} />}>
        <Route path="new" element={<RegisterBusinessPage onRegistered={save} />} />
        <Route path="account" element={<AccountPanel />} />
        <Route path=":businessId" element={<Selected businesses={data} onChange={save} />}>
          <Route index element={<OverviewPage />} />
          <Route path="redeem" element={<RedeemPage />} />
          <Route path="offers" element={<OffersPage />} />
          <Route path="offers/new" element={<OfferEditor />} />
          <Route path="offers/:offerId" element={<OfferEditor />} />
          <Route path="redemptions" element={<RedemptionsPage />} />
          <Route path="enquiries" element={<EnquiriesPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="*" element={<EmptyState title="Page not found" />} />
        </Route>
      </Route>
    </Routes>
  );
}

function Frame({ businesses }: { businesses: Business[] }) {
  const { '*': rest = '' } = useParams();
  const navigate = useNavigate();
  const id = rest.split('/')[0];
  const current = businesses.find((business) => business.id === id) ?? businesses[0];
  const base = current && `/business/${current.id}`;

  return (
    <AppShell
      area="business"
      items={[
        ...(base
          ? [
              { to: base, label: 'Overview', end: true },
              { to: `${base}/redeem`, label: 'Redeem coupon' },
              { to: `${base}/offers`, label: 'Offers' },
              { to: `${base}/redemptions`, label: 'Redemptions' },
              { to: `${base}/enquiries`, label: 'Enquiries' },
              { to: `${base}/profile`, label: 'Business profile' },
            ]
          : []),
        { to: '/business/new', label: 'Register a business' },
        { to: '/business/account', label: 'Account' },
      ]}
      top={
        current &&
        businesses.length > 1 && (
          <SelectField
            label="Business"
            value={current.id}
            onChange={(next) => void navigate(`/business/${next}`)}
            options={businesses.map((business) => ({ value: business.id, label: business.name }))}
          />
        )
      }
    >
      <Outlet />
    </AppShell>
  );
}

function Selected({
  businesses,
  onChange,
}: {
  businesses: Business[];
  onChange: (business: Business) => void;
}) {
  const { businessId } = useParams();
  const business = businesses.find(({ id }) => id === businessId);
  if (!business) {
    return (
      <EmptyState title="Business not found">
        <LinkButton to="/business">Go to my businesses</LinkButton>
      </EmptyState>
    );
  }
  return (
    <>
      <StatusBanner business={business} />
      {/* Remounting drops any form or list state belonging to the previous business. */}
      <Outlet key={business.id} context={{ business, onChange } satisfies BusinessContext} />
    </>
  );
}

export function StatusBanner({ business }: { business: Business }) {
  if (business.status === 'approved') return null;
  const text = {
    pending: 'is waiting for approval. You can prepare offers now and publish them once approved.',
    rejected: 'was not approved. Correct your business profile to send it for review again.',
    suspended: 'is suspended, so customers cannot see it or use its coupons.',
  }[business.status];
  return (
    <div className="mb-5">
      <Alert tone={business.status === 'pending' ? 'info' : 'warning'}>
        <strong>{business.name}</strong> {text}
        {business.statusReason && (
          <span className="mt-1 block">Reason: {business.statusReason}</span>
        )}
      </Alert>
    </div>
  );
}
