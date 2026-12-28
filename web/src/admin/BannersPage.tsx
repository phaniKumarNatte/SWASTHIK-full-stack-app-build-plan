import { useState } from 'react';
import { api } from '../api/client';
import type { Schemas } from '../api/types';
import type { UploadedImage } from '../api/upload';
import { StatusBadge } from '../components/Badge';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Table } from '../components/DataTable';
import { Checkbox, SearchBox, SelectField, TextField } from '../components/fields';
import { ImageField } from '../components/ImagePicker';
import { Modal } from '../components/Modal';
import { Alert, EmptyState, ErrorState, Loading, PageHeader } from '../components/states';
import { useToast } from '../components/toast-context';
import { formatDateTime, istInputToIso, isoToIstInput } from '../lib/format';
import { useForm } from '../lib/useForm';
import { useDebounced, useQuery } from '../lib/useQuery';

type Banner = Schemas['Banner'];
type LinkType = 'none' | 'offer' | 'category';

export default function BannersPage() {
  const { data, error, reload } = useQuery(() => api.get('/admin/banners'), []);
  const toast = useToast();
  const [editing, setEditing] = useState<Banner | 'new'>();
  const [deleting, setDeleting] = useState<Banner>();
  if (error) return <ErrorState error={error} onRetry={() => void reload()} />;
  if (!data) return <Loading />;

  return (
    <>
      <PageHeader title="Banners">
        <Button onClick={() => setEditing('new')}>New banner</Button>
      </PageHeader>
      {data.length === 0 ? (
        <EmptyState title="No banners yet" />
      ) : (
        <Table
          caption="Home screen banners"
          rows={data}
          keyOf={(row) => row.id}
          columns={[
            {
              header: 'Banner',
              cell: (row) => (
                <div className="flex items-start gap-3">
                  {row.imageUrl && (
                    <img src={row.imageUrl} alt="" className="h-12 w-20 rounded object-cover" />
                  )}
                  <div>
                    <span className="font-semibold">{row.title}</span>
                    <span className="block text-sm text-muted">{row.subtitle}</span>
                  </div>
                </div>
              ),
            },
            {
              header: 'Opens',
              cell: (row) =>
                row.offerId
                  ? 'An offer'
                  : row.categorySlug
                    ? `Category: ${row.categorySlug}`
                    : 'Nothing',
            },
            {
              header: 'Shown',
              cell: (row) => (
                <span className="text-sm">
                  {row.startsAt ? `From ${formatDateTime(row.startsAt)}` : 'From now'}
                  <span className="block">
                    {row.endsAt ? `Until ${formatDateTime(row.endsAt)}` : 'No end date'}
                  </span>
                </span>
              ),
            },
            { header: 'Order', cell: (row) => row.sortOrder },
            {
              header: 'Status',
              cell: (row) => <StatusBadge status={row.isActive ? 'active' : 'hidden'} />,
            },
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
      )}
      {editing && (
        <BannerDialog
          banner={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => void reload()}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.title}?`}
          confirmLabel="Delete"
          danger
          onClose={() => setDeleting(undefined)}
          onConfirm={async () => {
            await api.delete('/admin/banners/{id}', { params: { id: deleting.id } });
            toast('Banner deleted');
            void reload();
          }}
        >
          This cannot be undone.
        </ConfirmDialog>
      )}
    </>
  );
}

function BannerDialog({
  banner,
  onClose,
  onSaved,
}: {
  banner: Banner | undefined;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const categories = useQuery(() => api.get('/categories'), []);
  // undefined keeps the stored image; null removes it.
  const [image, setImage] = useState<UploadedImage | null>();
  const linkType: LinkType = banner?.offerId ? 'offer' : banner?.categorySlug ? 'category' : 'none';
  const form = useForm({
    title: banner?.title ?? '',
    subtitle: banner?.subtitle ?? '',
    ctaLabel: banner?.ctaLabel ?? 'Shop Now',
    linkType,
    offerId: banner?.offerId ?? '',
    categorySlug: banner?.categorySlug ?? '',
    startsAt: banner?.startsAt ? isoToIstInput(banner.startsAt) : '',
    endsAt: banner?.endsAt ? isoToIstInput(banner.endsAt) : '',
    sortOrder: String(banner?.sortOrder ?? 0),
    isActive: banner?.isActive ?? true,
  });
  const { values } = form;

  return (
    <Modal title={banner ? 'Edit banner' : 'New banner'} onClose={onClose}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={form.submit(
          async ({ linkType: opens, ...current }) => {
            const body = {
              ...current,
              subtitle: current.subtitle.trim() || null,
              offerId: opens === 'offer' ? current.offerId : null,
              categorySlug: opens === 'category' ? current.categorySlug : null,
              startsAt: istInputToIso(current.startsAt),
              endsAt: istInputToIso(current.endsAt),
              sortOrder: Number(current.sortOrder),
              ...(image !== undefined && { imageKey: image?.key ?? null }),
            };
            if (banner) await api.put('/admin/banners/{id}', { params: { id: banner.id }, body });
            else await api.post('/admin/banners', { body });
            toast('Banner saved');
            onSaved();
            onClose();
          },
          (current) => ({
            ...(current.title.trim().length < 2 && { title: 'Enter a title' }),
            ...(current.linkType === 'offer' && !current.offerId && { offerId: 'Choose an offer' }),
            ...(current.linkType === 'category' &&
              !current.categorySlug && { categorySlug: 'Choose a category' }),
            ...(!/^-?\d+$/.test(current.sortOrder) && { sortOrder: 'Enter a whole number' }),
            ...(current.startsAt &&
              current.endsAt &&
              current.endsAt <= current.startsAt && { endsAt: 'The end must be after the start' }),
          }),
        )}
      >
        <TextField label="Title" maxLength={100} {...form.bind('title')} />
        <TextField label="Subtitle" maxLength={150} required={false} {...form.bind('subtitle')} />
        <ImageField
          label="Image"
          url={image === undefined ? (banner?.imageUrl ?? null) : (image?.url ?? null)}
          onChange={setImage}
        />
        <TextField label="Button text" maxLength={30} {...form.bind('ctaLabel')} />
        <SelectField
          label="Opens"
          {...form.bind('linkType')}
          options={[
            { value: 'none', label: 'Nothing' },
            { value: 'offer', label: 'An offer' },
            { value: 'category', label: 'A category' },
          ]}
        />
        {values.linkType === 'offer' && (
          <OfferPicker {...form.bind('offerId')} savedId={banner?.offerId ?? null} />
        )}
        {values.linkType === 'category' && (
          <SelectField
            label="Category"
            {...form.bind('categorySlug')}
            options={[
              { value: '', label: categories.error ? 'Could not load categories' : 'Choose…' },
              ...(categories.data ?? []).map(({ slug, name }) => ({ value: slug, label: name })),
            ]}
          />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Show from (IST)"
            type="datetime-local"
            required={false}
            {...form.bind('startsAt')}
          />
          <TextField
            label="Show until (IST)"
            type="datetime-local"
            required={false}
            {...form.bind('endsAt')}
          />
        </div>
        <TextField label="Order" inputMode="numeric" {...form.bind('sortOrder')} />
        <Checkbox label="Visible to customers" {...form.bind('isActive')} />
        {form.formError && <Alert>{form.formError}</Alert>}
        <Button type="submit" busy={form.busy}>
          Save banner
        </Button>
      </form>
    </Modal>
  );
}

/** Uses the public list, so it needs no moderation permission and offers only live offers. */
function OfferPicker({
  value,
  onChange,
  error,
  savedId,
}: {
  value: string;
  onChange: (value: string) => void;
  error: string | undefined;
  savedId: string | null;
}) {
  const [search, setSearch] = useState('');
  const q = useDebounced(search.trim());
  const [chosen, setChosen] = useState<{ value: string; label: string }>();
  const offers = useQuery(() => api.get('/offers', { query: { limit: 50, ...(q && { q }) } }), [q]);
  const found = (offers.data?.items ?? []).map((offer) => ({
    value: offer.id,
    label: `${offer.title} (${offer.business.name})`,
  }));
  // Keep the current choice selectable when the search no longer lists it.
  const current =
    value && !found.some((option) => option.value === value)
      ? [
          chosen?.value === value
            ? chosen
            : { value, label: savedId === value ? 'Current offer' : value },
        ]
      : [];
  return (
    <div className="space-y-3">
      <SearchBox label="Search live offers" value={search} onChange={setSearch} />
      <SelectField
        label="Offer"
        value={value}
        error={error ?? offers.error?.message}
        onChange={(id) => {
          setChosen(found.find((option) => option.value === id) ?? chosen);
          onChange(id);
        }}
        options={[{ value: '', label: 'Choose…' }, ...current, ...found]}
      />
    </div>
  );
}
