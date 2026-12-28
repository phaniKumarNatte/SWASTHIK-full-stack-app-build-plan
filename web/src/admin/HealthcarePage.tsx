import { useState } from 'react';
import { api } from '../api/client';
import type { Schemas } from '../api/types';
import type { UploadedImage } from '../api/upload';
import { StatusBadge } from '../components/Badge';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PagedTable } from '../components/DataTable';
import { Checkbox, SelectField, TextArea, TextField } from '../components/fields';
import { ImageField } from '../components/ImagePicker';
import { Modal } from '../components/Modal';
import { PlaceFields } from '../components/PlaceFields';
import { Alert, ErrorState, Loading, PageHeader } from '../components/states';
import { useToast } from '../components/toast-context';
import { formatDateTime, istInputToIso, isoToIstInput } from '../lib/format';
import { useForm } from '../lib/useForm';
import { usePages, useQuery } from '../lib/useQuery';
import { placeErrors } from '../lib/validate';

type Event = Schemas['HealthcareEvent'];

const TYPES = [
  { value: 'medical_camp', label: 'Medical camp' },
  { value: 'op_schedule', label: 'OP schedule' },
] as const;

const STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
  { value: 'cancelled', label: 'Cancelled' },
] as const;

export default function HealthcarePage() {
  const toast = useToast();
  const [editing, setEditing] = useState<Event | 'new'>();
  const [deleting, setDeleting] = useState<Event>();
  const pages = usePages(
    (cursor) => api.get('/admin/healthcare-events', { query: cursor ? { cursor } : {} }),
    [],
  );
  return (
    <>
      <PageHeader title="Healthcare events">
        <Button onClick={() => setEditing('new')}>New event</Button>
      </PageHeader>
      <PagedTable
        pages={pages}
        caption="Healthcare events"
        empty="No healthcare events yet"
        keyOf={(row) => row.id}
        columns={[
          {
            header: 'Event',
            cell: (row) => (
              <>
                <span className="font-semibold">{row.title}</span>
                <span className="block text-sm text-muted">
                  {TYPES.find(({ value }) => value === row.eventType)?.label}, {row.organizerName}
                </span>
              </>
            ),
          },
          {
            header: 'When',
            cell: (row) => (
              <span className="text-sm">
                {formatDateTime(row.startsAt)} to {formatDateTime(row.endsAt)}
              </span>
            ),
          },
          { header: 'Where', cell: (row) => <span className="text-sm">{row.address}</span> },
          { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
          {
            header: 'Actions',
            cell: (row) => (
              <div className="flex flex-wrap gap-1">
                <Button
                  small
                  variant="secondary"
                  aria-label={`Edit ${row.title}`}
                  onClick={() => setEditing(row)}
                >
                  Edit
                </Button>
                <Button
                  small
                  variant="ghost"
                  aria-label={`Delete ${row.title}`}
                  onClick={() => setDeleting(row)}
                >
                  Delete
                </Button>
              </div>
            ),
          },
        ]}
      />
      {editing && (
        <EventDialog
          event={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => void pages.reload()}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.title}?`}
          confirmLabel="Delete"
          danger
          onClose={() => setDeleting(undefined)}
          onConfirm={async () => {
            await api.delete('/admin/healthcare-events/{id}', { params: { id: deleting.id } });
            toast('Event deleted');
            void pages.reload();
          }}
        >
          This cannot be undone. To tell people it is off, edit it and set it to Cancelled.
        </ConfirmDialog>
      )}
    </>
  );
}

function EventDialog({
  event,
  onClose,
  onSaved,
}: {
  event: Event | undefined;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const areas = useQuery(() => api.get('/areas'), []);
  // undefined keeps the stored image; null removes it.
  const [image, setImage] = useState<UploadedImage | null>();
  const form = useForm({
    eventType: event?.eventType ?? 'medical_camp',
    title: event?.title ?? '',
    description: event?.description ?? '',
    organizerName: event?.organizerName ?? '',
    doctorName: event?.doctorName ?? '',
    contactPhone: event?.contactPhone ?? '',
    isFree: event?.isFree ?? true,
    address: event?.address ?? '',
    areaSlug: event?.areaSlug ?? '',
    latitude: event ? String(event.latitude) : '',
    longitude: event ? String(event.longitude) : '',
    status: event?.status ?? 'draft',
    startsAt: event ? isoToIstInput(event.startsAt) : '',
    endsAt: event ? isoToIstInput(event.endsAt) : '',
  });

  return (
    <Modal title={event ? 'Edit event' : 'New event'} onClose={onClose}>
      {areas.error ? (
        <ErrorState error={areas.error} onRetry={() => void areas.reload()} />
      ) : !areas.data ? (
        <Loading />
      ) : (
        <form
          noValidate
          className="space-y-4"
          onSubmit={form.submit(
            async (values) => {
              const body = {
                ...values,
                description: values.description.trim() || null,
                doctorName: values.doctorName.trim() || null,
                contactPhone: values.contactPhone.trim() || null,
                latitude: Number(values.latitude),
                longitude: Number(values.longitude),
                startsAt: istInputToIso(values.startsAt) ?? '',
                endsAt: istInputToIso(values.endsAt) ?? '',
                ...(image !== undefined && { imageKey: image?.key ?? null }),
              };
              if (event) {
                await api.put('/admin/healthcare-events/{id}', { params: { id: event.id }, body });
              } else {
                await api.post('/admin/healthcare-events', { body });
              }
              toast('Event saved');
              onSaved();
              onClose();
            },
            (values) => ({
              ...(!values.areaSlug && { areaSlug: 'Choose an area' }),
              ...(!values.startsAt && { startsAt: 'Enter a start date and time' }),
              ...(!values.endsAt
                ? { endsAt: 'Enter an end date and time' }
                : values.endsAt <= values.startsAt && {
                    endsAt: 'The end must be after the start',
                  }),
              ...placeErrors(values),
            }),
          )}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Type" {...form.bind('eventType')} options={TYPES} />
            <SelectField label="Status" {...form.bind('status')} options={STATUSES} />
          </div>
          <TextField label="Title" maxLength={150} {...form.bind('title')} />
          <TextArea label="Description" required={false} {...form.bind('description')} />
          <TextField label="Organiser" maxLength={150} {...form.bind('organizerName')} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Doctor"
              maxLength={150}
              required={false}
              {...form.bind('doctorName')}
            />
            <TextField
              label="Contact phone"
              type="tel"
              required={false}
              {...form.bind('contactPhone')}
            />
            <TextField label="Starts (IST)" type="datetime-local" {...form.bind('startsAt')} />
            <TextField label="Ends (IST)" type="datetime-local" {...form.bind('endsAt')} />
          </div>
          <Checkbox label="Free of charge" {...form.bind('isFree')} />
          <SelectField
            label="Area"
            {...form.bind('areaSlug')}
            options={[
              { value: '', label: 'Choose…' },
              ...areas.data.map(({ slug, name }) => ({ value: slug, label: name })),
            ]}
          />
          <PlaceFields
            values={form.values}
            errors={form.errors}
            onChange={(field, value) => form.set(field, value)}
          />
          <ImageField
            label="Image"
            url={image === undefined ? (event?.imageUrl ?? null) : (image?.url ?? null)}
            onChange={setImage}
          />
          {form.formError && <Alert>{form.formError}</Alert>}
          <Button type="submit" busy={form.busy}>
            Save event
          </Button>
        </form>
      )}
    </Modal>
  );
}
