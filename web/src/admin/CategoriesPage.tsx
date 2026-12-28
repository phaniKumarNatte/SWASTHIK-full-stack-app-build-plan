import { useState } from 'react';
import { api } from '../api/client';
import type { Schemas } from '../api/types';
import { StatusBadge } from '../components/Badge';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Table } from '../components/DataTable';
import { Checkbox, SelectField, TextField } from '../components/fields';
import { Modal } from '../components/Modal';
import { Alert, EmptyState, ErrorState, Loading, PageHeader } from '../components/states';
import { useToast } from '../components/toast-context';
import { useForm } from '../lib/useForm';
import { useQuery } from '../lib/useQuery';

type Category = Schemas['Category'];

export default function CategoriesPage() {
  const { data, error, reload } = useQuery(() => api.get('/admin/categories'), []);
  const toast = useToast();
  const [editing, setEditing] = useState<Category | 'new'>();
  const [deleting, setDeleting] = useState<Category>();
  if (error) return <ErrorState error={error} onRetry={() => void reload()} />;
  if (!data) return <Loading />;

  return (
    <>
      <PageHeader title="Categories">
        <Button onClick={() => setEditing('new')}>New category</Button>
      </PageHeader>
      {data.length === 0 ? (
        <EmptyState title="No categories yet" />
      ) : (
        <Table
          caption="Categories"
          rows={data}
          keyOf={(row) => row.slug}
          columns={[
            {
              header: 'Name',
              cell: (row) => (
                <>
                  <span className="font-semibold">{row.name}</span>
                  <span className="block text-sm text-muted">
                    {[row.nameTe, row.nameHi].filter(Boolean).join(' · ')}
                  </span>
                </>
              ),
            },
            {
              header: 'Parent',
              cell: (row) => data.find(({ slug }) => slug === row.parentSlug)?.name ?? 'None',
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
                    aria-label={`Edit ${row.name}`}
                    onClick={() => setEditing(row)}
                  >
                    Edit
                  </Button>
                  <Button
                    small
                    variant="ghost"
                    aria-label={`Delete ${row.name}`}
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
        <CategoryDialog
          category={editing === 'new' ? undefined : editing}
          all={data}
          onClose={() => setEditing(undefined)}
          onSaved={() => void reload()}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          confirmLabel="Delete"
          danger
          onClose={() => setDeleting(undefined)}
          onConfirm={async () => {
            await api.delete('/admin/categories/{slug}', { params: { slug: deleting.slug } });
            toast('Category deleted');
            void reload();
          }}
        >
          A category that is in use cannot be deleted. Hide it instead.
        </ConfirmDialog>
      )}
    </>
  );
}

function CategoryDialog({
  category,
  all,
  onClose,
  onSaved,
}: {
  category: Category | undefined;
  all: Category[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const form = useForm({
    slug: category?.slug ?? '',
    name: category?.name ?? '',
    nameTe: category?.nameTe ?? '',
    nameHi: category?.nameHi ?? '',
    parentSlug: category?.parentSlug ?? '',
    icon: category?.icon ?? '',
    sortOrder: String(category?.sortOrder ?? 0),
    isActive: category?.isActive ?? true,
  });
  return (
    <Modal title={category ? `Edit ${category.name}` : 'New category'} onClose={onClose}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={form.submit(
          async ({ slug, ...values }) => {
            const body = {
              ...values,
              nameTe: values.nameTe.trim() || null,
              nameHi: values.nameHi.trim() || null,
              parentSlug: values.parentSlug || null,
              sortOrder: Number(values.sortOrder),
            };
            if (category) {
              await api.patch('/admin/categories/{slug}', {
                params: { slug: category.slug },
                body,
              });
            } else {
              await api.post('/admin/categories', { body: { slug, ...body } });
            }
            toast('Category saved');
            onSaved();
            onClose();
          },
          ({ slug, sortOrder }) => ({
            ...(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && {
              slug: 'Use small letters, numbers and hyphens, e.g. health-care',
            }),
            ...(!/^-?\d+$/.test(sortOrder) && { sortOrder: 'Enter a whole number' }),
          }),
        )}
      >
        <TextField label="Name" maxLength={80} {...form.bind('name')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Name in Telugu"
            maxLength={80}
            required={false}
            {...form.bind('nameTe')}
          />
          <TextField
            label="Name in Hindi"
            maxLength={80}
            required={false}
            {...form.bind('nameHi')}
          />
        </div>
        {!category && (
          <TextField
            label="Short name for links"
            maxLength={80}
            hint="Cannot be changed later"
            {...form.bind('slug')}
          />
        )}
        <SelectField
          label="Parent category"
          required={false}
          {...form.bind('parentSlug')}
          options={[
            { value: '', label: 'None' },
            ...all
              .filter(({ slug, parentSlug }) => !parentSlug && slug !== category?.slug)
              .map(({ slug, name }) => ({ value: slug, label: name })),
          ]}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Icon"
            maxLength={50}
            hint="Icon name used by the app, e.g. food"
            {...form.bind('icon')}
          />
          <TextField label="Order" inputMode="numeric" {...form.bind('sortOrder')} />
        </div>
        <Checkbox label="Visible to customers" {...form.bind('isActive')} />
        {form.formError && <Alert>{form.formError}</Alert>}
        <Button type="submit" busy={form.busy}>
          Save category
        </Button>
      </form>
    </Modal>
  );
}
