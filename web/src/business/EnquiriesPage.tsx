import { useState } from 'react';
import { api } from '../api/client';
import type { Schemas } from '../api/types';
import { StatusBadge } from '../components/Badge';
import { Button } from '../components/Button';
import { PagedTable } from '../components/DataTable';
import { TextArea } from '../components/fields';
import { Modal } from '../components/Modal';
import { Alert, PageHeader } from '../components/states';
import { useToast } from '../components/toast-context';
import { formatDateTime } from '../lib/format';
import { useForm } from '../lib/useForm';
import { usePages } from '../lib/useQuery';
import { useBusiness } from './business-context';

export default function EnquiriesPage() {
  const { business } = useBusiness();
  const [selected, setSelected] = useState<Schemas['Enquiry']>();
  const pages = usePages(
    (cursor) =>
      api.get('/business/businesses/{id}/enquiries', {
        params: { id: business.id },
        query: cursor ? { cursor } : {},
      }),
    [business.id],
  );
  return (
    <>
      <PageHeader title="Enquiries" />
      <PagedTable
        pages={pages}
        empty="No enquiries yet"
        caption="Customer enquiries"
        keyOf={(row) => row.id}
        columns={[
          {
            header: 'Customer',
            cell: (row) => (
              <>
                {row.customerName}
                <span className="block text-sm text-muted">{formatDateTime(row.createdAt)}</span>
              </>
            ),
          },
          {
            header: 'Message',
            cell: (row) => (
              <>
                {row.offerTitle && (
                  <span className="block text-sm text-muted">About: {row.offerTitle}</span>
                )}
                <p className="whitespace-pre-line">{row.message}</p>
                {row.reply && (
                  <p className="mt-2 border-l-4 border-line pl-3 whitespace-pre-line">
                    <span className="sr-only">Your reply: </span>
                    {row.reply}
                  </p>
                )}
              </>
            ),
          },
          { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
          {
            header: 'Actions',
            cell: (row) =>
              row.status === 'open' && (
                <Button
                  small
                  aria-label={`Reply to ${row.customerName}`}
                  onClick={() => setSelected(row)}
                >
                  Reply
                </Button>
              ),
          },
        ]}
      />
      {selected && (
        <ReplyDialog
          enquiry={selected}
          onClose={() => setSelected(undefined)}
          onReplied={() => void pages.reload()}
        />
      )}
    </>
  );
}

function ReplyDialog({
  enquiry,
  onClose,
  onReplied,
}: {
  enquiry: Schemas['Enquiry'];
  onClose: () => void;
  onReplied: () => void;
}) {
  const form = useForm({ reply: '' });
  const toast = useToast();
  return (
    <Modal title={`Reply to ${enquiry.customerName}`} onClose={onClose}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={form.submit(async (body) => {
          await api.post('/business/enquiries/{id}/reply', { params: { id: enquiry.id }, body });
          toast('Reply sent');
          onReplied();
          onClose();
        })}
      >
        <p className="whitespace-pre-line text-muted">{enquiry.message}</p>
        <TextArea label="Your reply" hint="You can reply once" {...form.bind('reply')} />
        {form.formError && <Alert>{form.formError}</Alert>}
        <Button type="submit" busy={form.busy}>
          Send reply
        </Button>
      </form>
    </Modal>
  );
}
