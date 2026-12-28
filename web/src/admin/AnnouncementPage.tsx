import { useState } from 'react';
import { api } from '../api/client';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SelectField, TextArea, TextField } from '../components/fields';
import { Alert, ErrorState, Loading, PageHeader } from '../components/states';
import { useToast } from '../components/toast-context';
import { useForm } from '../lib/useForm';
import { useQuery } from '../lib/useQuery';

const EMPTY = { title: '', body: '', areaSlug: '' };

export default function AnnouncementPage() {
  const areas = useQuery(() => api.get('/areas'), []);
  const toast = useToast();
  const form = useForm(EMPTY);
  const [confirming, setConfirming] = useState(false);
  if (areas.error) return <ErrorState error={areas.error} onRetry={() => void areas.reload()} />;
  if (!areas.data) return <Loading />;
  const audience =
    areas.data.find(({ slug }) => slug === form.values.areaSlug)?.name ?? 'all areas';

  return (
    <>
      <PageHeader title="Send announcement" />
      <form
        noValidate
        className="card max-w-xl space-y-4"
        onSubmit={form.submit(
          async () => setConfirming(true),
          ({ title, body }) => ({
            ...(title.trim().length < 3 && { title: 'Enter a title' }),
            ...(body.trim().length < 3 && { body: 'Enter a message' }),
          }),
        )}
      >
        <TextField label="Title" maxLength={150} {...form.bind('title')} />
        <TextArea label="Message" hint="Up to 500 characters" {...form.bind('body')} />
        <SelectField
          label="Send to"
          {...form.bind('areaSlug')}
          options={[
            { value: '', label: 'All areas' },
            ...areas.data.map(({ slug, name }) => ({ value: slug, label: name })),
          ]}
        />
        {form.formError && <Alert>{form.formError}</Alert>}
        <Button type="submit" busy={form.busy}>
          Review and send
        </Button>
      </form>
      {confirming && (
        <ConfirmDialog
          title="Send this announcement?"
          confirmLabel="Send now"
          onClose={() => setConfirming(false)}
          onConfirm={async () => {
            const { title, body, areaSlug } = form.values;
            await api.post('/admin/notifications', {
              body: { title, body, areaSlug: areaSlug || null },
            });
            form.setValues(EMPTY);
            toast('Announcement queued for sending');
          }}
        >
          <p className="font-semibold">{form.values.title}</p>
          <p className="whitespace-pre-line">{form.values.body}</p>
          <p className="mt-2 text-muted">Goes to users in {audience}. It cannot be recalled.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
