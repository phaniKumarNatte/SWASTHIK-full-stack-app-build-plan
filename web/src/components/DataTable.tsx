import type { ReactNode } from 'react';
import type { Pages } from '../lib/useQuery';
import { Button } from './Button';
import { Alert, EmptyState, ErrorState, Loading } from './states';

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
}

/**
 * A table that becomes stacked cards on narrow screens. The roles are explicit because browsers
 * drop table semantics when CSS changes the display type.
 */
export function Table<T>({
  caption,
  columns,
  rows,
  keyOf,
}: {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  keyOf: (row: T) => string | number;
}) {
  return (
    <table role="table" className="block w-full text-left md:table">
      <caption className="sr-only">{caption}</caption>
      <thead role="rowgroup" className="hidden md:table-header-group">
        <tr role="row">
          {columns.map(({ header }) => (
            <th
              key={header}
              role="columnheader"
              scope="col"
              className="border-b border-line bg-white px-4 py-3 text-sm font-semibold text-muted first:rounded-tl-xl last:rounded-tr-xl"
            >
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className="block space-y-3 md:table-row-group">
        {rows.map((row) => (
          <tr
            key={keyOf(row)}
            role="row"
            className="block rounded-xl border border-line bg-white p-4 md:table-row md:border-0 md:p-0"
          >
            {columns.map(({ header, cell }) => {
              const content = cell(row);
              return (
                <td
                  key={header}
                  role="cell"
                  className={`${content || content === 0 ? 'block' : 'hidden'} py-1 wrap-anywhere md:table-cell md:border-b md:border-line md:px-4 md:py-3 md:align-top`}
                >
                  <span aria-hidden className="block text-xs font-semibold text-muted md:hidden">
                    {header}
                  </span>
                  {content}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A paged list with its loading, error, empty and "load more" states. */
export function PagedTable<T>({
  pages,
  empty,
  ...table
}: {
  pages: Pages<T>;
  empty: string;
  caption: string;
  columns: Column<T>[];
  keyOf: (row: T) => string | number;
}) {
  if (pages.error) return <ErrorState error={pages.error} onRetry={() => void pages.reload()} />;
  if (!pages.items) return <Loading />;
  if (pages.items.length === 0) return <EmptyState title={empty} />;
  return (
    <div aria-busy={pages.loading} className={pages.loading ? 'opacity-60' : undefined}>
      <Table {...table} rows={pages.items} />
      {pages.moreError && (
        <div className="mt-3">
          <Alert>{pages.moreError.message}</Alert>
        </div>
      )}
      {pages.hasMore && (
        <div className="mt-4 text-center">
          <Button
            variant="secondary"
            busy={pages.loadingMore}
            onClick={() => void pages.loadMore()}
          >
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}
