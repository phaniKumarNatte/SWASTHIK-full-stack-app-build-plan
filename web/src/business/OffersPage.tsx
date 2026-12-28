import { useState } from 'react';
import { api } from '../api/client';
import { LinkButton } from '../components/Button';
import { FilterSelect } from '../components/fields';
import { OFFER_STATUSES, type OfferStatusFilter } from '../components/offer-status';
import { OfferTable } from '../components/OfferTable';
import { PageHeader } from '../components/states';
import { usePages } from '../lib/useQuery';
import { useBusiness } from './business-context';

export default function OffersPage() {
  const { business } = useBusiness();
  const [status, setStatus] = useState<OfferStatusFilter>('');
  const pages = usePages(
    (cursor) =>
      api.get('/business/businesses/{id}/offers', {
        params: { id: business.id },
        query: { ...(cursor && { cursor }), ...(status && { status }) },
      }),
    [business.id, status],
  );
  return (
    <>
      <PageHeader title="Offers">
        <LinkButton to="new">New offer</LinkButton>
      </PageHeader>
      <div className="mb-4 flex">
        <FilterSelect label="Status" value={status} onChange={setStatus} options={OFFER_STATUSES} />
      </div>
      <OfferTable
        pages={pages}
        empty={status ? 'No offers with this status' : 'No offers yet. Create your first one.'}
        editLink={(offer) => (
          <LinkButton small variant="secondary" to={offer.id} aria-label={`Edit ${offer.title}`}>
            Edit
          </LinkButton>
        )}
        onAction={(offer, action) => {
          const params = { id: offer.id };
          return action === 'delete'
            ? api.delete('/business/offers/{id}', { params })
            : api.post('/business/offers/{id}/status', { params, body: { status: action } });
        }}
      />
    </>
  );
}
