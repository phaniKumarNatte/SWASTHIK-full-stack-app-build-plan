import type { Schemas } from '../api/types';
import { formatDateTime, formatRupees } from '../lib/format';
import type { Pages } from '../lib/useQuery';
import { type Column, PagedTable } from './DataTable';

type Redemption = Schemas['Redemption'];

export function RedemptionTable({
  pages,
  showBusiness = false,
}: {
  pages: Pages<Redemption>;
  showBusiness?: boolean;
}) {
  const business: Column<Redemption> = { header: 'Business', cell: (row) => row.businessName };
  return (
    <PagedTable
      pages={pages}
      empty="No coupons have been redeemed yet"
      caption="Redeemed coupons"
      keyOf={(row) => row.id}
      columns={[
        { header: 'Date', cell: (row) => formatDateTime(row.redeemedAt) },
        ...(showBusiness ? [business] : []),
        { header: 'Offer', cell: (row) => `${row.offerTitle} (${row.discountLabel})` },
        { header: 'Code', cell: (row) => <span className="font-mono">{row.code}</span> },
        {
          header: 'Bill',
          cell: (row) => (row.billAmount === null ? 'Not entered' : formatRupees(row.billAmount)),
        },
      ]}
    />
  );
}
