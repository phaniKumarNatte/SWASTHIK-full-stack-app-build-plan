import { api } from '../api/client';
import { RedemptionTable } from '../components/RedemptionTable';
import { PageHeader } from '../components/states';
import { usePages } from '../lib/useQuery';

export default function AllRedemptionsPage() {
  const pages = usePages(
    (cursor) => api.get('/admin/redemptions', { query: cursor ? { cursor } : {} }),
    [],
  );
  return (
    <>
      <PageHeader title="Redemptions" />
      <RedemptionTable pages={pages} showBusiness />
    </>
  );
}
