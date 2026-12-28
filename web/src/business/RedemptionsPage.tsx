import { api } from '../api/client';
import { RedemptionTable } from '../components/RedemptionTable';
import { PageHeader } from '../components/states';
import { usePages } from '../lib/useQuery';
import { useBusiness } from './business-context';

export default function RedemptionsPage() {
  const { business } = useBusiness();
  const pages = usePages(
    (cursor) =>
      api.get('/business/businesses/{id}/redemptions', {
        params: { id: business.id },
        query: cursor ? { cursor } : {},
      }),
    [business.id],
  );
  return (
    <>
      <PageHeader title="Redemptions" />
      <RedemptionTable pages={pages} />
    </>
  );
}
