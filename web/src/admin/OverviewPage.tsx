import { Link } from 'react-router';
import { api } from '../api/client';
import { can } from '../auth/access';
import { useAuth } from '../auth/auth-context';
import { Alert, ErrorState, Loading, PageHeader, StatTile } from '../components/states';
import { formatNumber } from '../lib/format';
import { useQuery } from '../lib/useQuery';

export default function OverviewPage() {
  const { user } = useAuth();
  const { data, error, reload } = useQuery(() => api.get('/admin/stats'), []);
  if (error) return <ErrorState error={error} onRetry={() => void reload()} />;
  if (!data) return <Loading />;
  const tiles: [string, number][] = [
    ['Users', data.users],
    ['New users this week', data.newUsersThisWeek],
    ['Approved businesses', data.approvedBusinesses],
    ['Pending businesses', data.pendingBusinesses],
    ['Live offers', data.liveOffers],
    ['Upcoming events', data.upcomingEvents],
    ['Coupons redeemed', data.redemptions],
    ['Redeemed today', data.redemptionsToday],
  ];
  return (
    <>
      <PageHeader title="Overview" />
      {data.pendingBusinesses > 0 && can(user ?? null, 'businesses.review') && (
        <div className="mb-5">
          <Alert tone="info">
            {formatNumber(data.pendingBusinesses)} waiting for approval.{' '}
            <Link to="/admin/businesses" className="font-semibold underline">
              Review businesses
            </Link>
          </Alert>
        </div>
      )}
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map(([label, value]) => (
          <StatTile key={label} label={label} value={formatNumber(value)} />
        ))}
      </dl>
    </>
  );
}
