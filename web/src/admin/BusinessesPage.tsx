import { useState } from 'react';
import { api } from '../api/client';
import type { Schemas } from '../api/types';
import { StatusBadge } from '../components/Badge';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PagedTable } from '../components/DataTable';
import { FilterSelect, SearchBox } from '../components/fields';
import { PageHeader } from '../components/states';
import { useToast } from '../components/toast-context';
import { formatDate } from '../lib/format';
import { useDebounced, usePages } from '../lib/useQuery';

type Business = Schemas['ManagedBusiness'];
type Decision = 'approved' | 'rejected' | 'suspended';

const STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'suspended', label: 'Suspended' },
  { value: '', label: 'All' },
] as const;

const NEXT: Record<Business['status'], Decision[]> = {
  pending: ['approved', 'rejected'],
  approved: ['suspended'],
  rejected: ['approved'],
  suspended: ['approved'],
};

const VERB = { approved: 'Approve', rejected: 'Reject', suspended: 'Suspend' };

const EFFECT = {
  approved: 'Customers will be able to find this business and its offers.',
  rejected: 'The owner will see your reason and can correct the profile.',
  suspended: 'The business and its offers will be hidden from customers.',
};

export default function BusinessesPage() {
  const toast = useToast();
  const [status, setStatus] = useState<(typeof STATUSES)[number]['value']>('pending');
  const [search, setSearch] = useState('');
  const q = useDebounced(search.trim());
  const [review, setReview] = useState<{ business: Business; decision: Decision }>();
  const pages = usePages(
    (cursor) =>
      api.get('/admin/businesses', {
        query: { ...(cursor && { cursor }), ...(status && { status }), ...(q && { q }) },
      }),
    [status, q],
  );

  return (
    <>
      <PageHeader title="Businesses" />
      <div className="mb-4 flex flex-wrap gap-3">
        <FilterSelect label="Status" value={status} onChange={setStatus} options={STATUSES} />
        <SearchBox label="Search by name" value={search} onChange={setSearch} />
      </div>
      <PagedTable
        pages={pages}
        caption="Businesses"
        empty={
          status === 'pending' && !q ? 'Nothing is waiting for approval' : 'No businesses found'
        }
        keyOf={(row) => row.id}
        columns={[
          {
            header: 'Business',
            cell: (row) => (
              <>
                <span className="font-semibold">{row.name}</span>
                <span className="block text-sm text-muted">
                  {row.categorySlug}, registered {formatDate(row.createdAt)}
                </span>
                {row.description && <span className="block text-sm">{row.description}</span>}
              </>
            ),
          },
          {
            header: 'Contact and address',
            cell: (row) => (
              <span className="text-sm">
                {row.phone}
                {row.email && <span className="block">{row.email}</span>}
                <a
                  className="block text-primary-dark underline"
                  href={`https://www.google.com/maps/search/?api=1&query=${row.latitude},${row.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {row.address}, {row.pincode}
                </a>
              </span>
            ),
          },
          {
            header: 'Status',
            cell: (row) => (
              <>
                <StatusBadge status={row.status} />
                {row.statusReason && <span className="mt-1 block text-sm">{row.statusReason}</span>}
              </>
            ),
          },
          {
            header: 'Actions',
            cell: (row) => (
              <div className="flex flex-wrap gap-1">
                {NEXT[row.status].map((decision) => (
                  <Button
                    key={decision}
                    small
                    variant={decision === 'approved' ? 'primary' : 'secondary'}
                    aria-label={`${VERB[decision]} ${row.name}`}
                    onClick={() => setReview({ business: row, decision })}
                  >
                    {VERB[decision]}
                  </Button>
                ))}
              </div>
            ),
          },
        ]}
      />
      {review && (
        <ConfirmDialog
          title={`${VERB[review.decision]} ${review.business.name}?`}
          confirmLabel={VERB[review.decision]}
          danger={review.decision !== 'approved'}
          {...(review.decision !== 'approved' && { reasonLabel: 'Reason shown to the owner' })}
          onClose={() => setReview(undefined)}
          onConfirm={async (reason) => {
            await api.post('/admin/businesses/{id}/review', {
              params: { id: review.business.id },
              body: { status: review.decision, ...(reason && { reason }) },
            });
            toast(`${review.business.name} is now ${review.decision}`);
            void pages.reload();
          }}
        >
          {EFFECT[review.decision]}
        </ConfirmDialog>
      )}
    </>
  );
}
