import { useState } from 'react';
import { api } from '../api/client';
import { FilterSelect, SearchBox } from '../components/fields';
import { OFFER_STATUSES, type OfferStatusFilter } from '../components/offer-status';
import { OfferTable } from '../components/OfferTable';
import { PageHeader } from '../components/states';
import { useDebounced, usePages } from '../lib/useQuery';

export default function ModerateOffersPage() {
  const [status, setStatus] = useState<OfferStatusFilter>('');
  const [search, setSearch] = useState('');
  const q = useDebounced(search.trim());
  const pages = usePages(
    (cursor) =>
      api.get('/admin/offers', {
        query: { ...(cursor && { cursor }), ...(status && { status }), ...(q && { q }) },
      }),
    [status, q],
  );
  return (
    <>
      <PageHeader title="Offers" />
      <div className="mb-4 flex flex-wrap gap-3">
        <FilterSelect label="Status" value={status} onChange={setStatus} options={OFFER_STATUSES} />
        <SearchBox label="Search offers" value={search} onChange={setSearch} />
      </div>
      <OfferTable
        pages={pages}
        showBusiness
        empty="No offers found"
        onAction={(offer, action) => {
          const params = { id: offer.id };
          return action === 'delete'
            ? api.delete('/admin/offers/{id}', { params })
            : api.post('/admin/offers/{id}/status', { params, body: { status: action } });
        }}
      />
    </>
  );
}
