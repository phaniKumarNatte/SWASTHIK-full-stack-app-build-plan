import { useState } from 'react';
import { api } from '../api/client';
import { LinkButton } from '../components/Button';
import { ErrorState, Loading, PageHeader, StatTile } from '../components/states';
import { formatNumber } from '../lib/format';
import { useQuery } from '../lib/useQuery';
import { useBusiness } from './business-context';
import { RedemptionChart } from './RedemptionChart';

export default function OverviewPage() {
  const { business } = useBusiness();
  const [now] = useState(Date.now);
  const { data, error, reload } = useQuery(
    () => api.get('/business/businesses/{id}/stats', { params: { id: business.id } }),
    [business.id],
  );
  const tiles: [string, 'activeOffers' | 'views' | 'saves' | 'couponsIssued' | 'redemptions'][] = [
    ['Active offers', 'activeOffers'],
    ['Offer views', 'views'],
    ['Saves', 'saves'],
    ['Coupons revealed', 'couponsIssued'],
    ['Coupons redeemed', 'redemptions'],
  ];
  return (
    <>
      <PageHeader title={business.name}>
        <LinkButton to="redeem">Redeem coupon</LinkButton>
      </PageHeader>
      {error ? (
        <ErrorState error={error} onRetry={() => void reload()} />
      ) : !data ? (
        <Loading />
      ) : (
        <div className="space-y-5">
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {tiles.map(([label, key]) => (
              <StatTile key={key} label={label} value={formatNumber(data[key])} />
            ))}
          </dl>
          <RedemptionChart counts={data.dailyRedemptions} now={now} />
        </div>
      )}
    </>
  );
}
