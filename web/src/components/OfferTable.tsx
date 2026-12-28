import { type ReactNode, useState } from 'react';
import type { Schemas } from '../api/types';
import { formatDateTime, formatNumber } from '../lib/format';
import type { Pages } from '../lib/useQuery';
import { StatusBadge } from './Badge';
import { Button } from './Button';
import { ConfirmDialog } from './ConfirmDialog';
import { PagedTable } from './DataTable';
import { useToast } from './toast-context';

type Offer = Schemas['ManagedOffer'];
export type OfferAction = 'active' | 'paused' | 'delete';

const COPY = {
  active: ['Activate this offer?', 'Activate', 'Customers will be able to see and use it.'],
  paused: ['Pause this offer?', 'Pause', 'Customers will not see it or use its coupons.'],
  delete: ['Delete this offer?', 'Delete', 'This cannot be undone. Past redemptions are kept.'],
} as const;

const DONE = { active: 'Offer activated', paused: 'Offer paused', delete: 'Offer deleted' };

/** Shared by owners and moderators; only the endpoints behind `onAction` differ. */
export function OfferTable({
  pages,
  empty,
  showBusiness = false,
  onAction,
  editLink,
}: {
  pages: Pages<Offer>;
  empty: string;
  showBusiness?: boolean;
  onAction: (offer: Offer, action: OfferAction) => Promise<unknown>;
  editLink?: (offer: Offer) => ReactNode;
}) {
  const toast = useToast();
  const [pending, setPending] = useState<{ offer: Offer; action: OfferAction }>();
  const live = (offer: Offer) => offer.status === 'active' || offer.status === 'scheduled';

  return (
    <>
      <PagedTable
        pages={pages}
        empty={empty}
        caption="Offers"
        keyOf={(offer) => offer.id}
        columns={[
          {
            header: 'Offer',
            cell: (offer) => (
              <>
                <span className="font-semibold">{offer.title}</span>
                <span className="block text-sm text-muted">
                  {offer.discountLabel}
                  {showBusiness && ` · ${offer.businessName}`}
                </span>
              </>
            ),
          },
          { header: 'Status', cell: (offer) => <StatusBadge status={offer.status} /> },
          {
            header: 'Runs',
            cell: (offer) => (
              <span className="text-sm">
                {formatDateTime(offer.startsAt)} to {formatDateTime(offer.expiresAt)}
              </span>
            ),
          },
          {
            header: 'Redeemed',
            cell: (offer) =>
              `${formatNumber(offer.redemptionCount)}${
                offer.maxRedemptions ? ` of ${formatNumber(offer.maxRedemptions)}` : ''
              }`,
          },
          { header: 'Views', cell: (offer) => formatNumber(offer.viewCount) },
          {
            header: 'Actions',
            cell: (offer) => (
              <div className="flex flex-wrap gap-1">
                {editLink?.(offer)}
                {(live(offer) || offer.status === 'paused' || offer.status === 'draft') && (
                  <Button
                    small
                    variant="secondary"
                    aria-label={`${live(offer) ? 'Pause' : 'Activate'} ${offer.title}`}
                    onClick={() => setPending({ offer, action: live(offer) ? 'paused' : 'active' })}
                  >
                    {live(offer) ? 'Pause' : 'Activate'}
                  </Button>
                )}
                <Button
                  small
                  variant="ghost"
                  aria-label={`Delete ${offer.title}`}
                  onClick={() => setPending({ offer, action: 'delete' })}
                >
                  Delete
                </Button>
              </div>
            ),
          },
        ]}
      />
      {pending && (
        <ConfirmDialog
          title={COPY[pending.action][0]}
          confirmLabel={COPY[pending.action][1]}
          danger={pending.action === 'delete'}
          onClose={() => setPending(undefined)}
          onConfirm={async () => {
            await onAction(pending.offer, pending.action);
            toast(DONE[pending.action]);
            void pages.reload();
          }}
        >
          <strong>{pending.offer.title}</strong>
          <p>{COPY[pending.action][2]}</p>
        </ConfirmDialog>
      )}
    </>
  );
}
