import { api } from '../api/client';
import { PagedTable } from '../components/DataTable';
import { PageHeader } from '../components/states';
import { formatDateTime, titleCase } from '../lib/format';
import { usePages } from '../lib/useQuery';

const show = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value));

export default function ActivityPage() {
  const pages = usePages(
    (cursor) => api.get('/admin/audit-logs', { query: cursor ? { cursor } : {} }),
    [],
  );
  return (
    <>
      <PageHeader title="Activity log" />
      <PagedTable
        pages={pages}
        caption="Activity log"
        empty="No activity yet"
        keyOf={(row) => row.id}
        columns={[
          { header: 'Date', cell: (row) => formatDateTime(row.createdAt) },
          { header: 'By', cell: (row) => row.actorName ?? 'System or deleted user' },
          { header: 'Action', cell: (row) => titleCase(row.action) },
          {
            header: 'Item',
            cell: (row) => (
              <>
                {titleCase(row.entityType)}
                <span className="block font-mono text-xs text-muted">{row.entityId}</span>
              </>
            ),
          },
          {
            header: 'Details',
            cell: (row) =>
              row.metadata && (
                <ul className="text-sm">
                  {Object.entries(row.metadata).map(([key, value]) => (
                    <li key={key}>
                      {titleCase(key)}: {show(value)}
                    </li>
                  ))}
                </ul>
              ),
          },
        ]}
      />
    </>
  );
}
