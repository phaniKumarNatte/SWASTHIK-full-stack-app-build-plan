import { useState } from 'react';
import { api } from '../api/client';
import { toApiError } from '../api/errors';
import { Button } from '../components/Button';
import { ImageField, ImagePicker } from '../components/ImagePicker';
import { Alert, PageHeader } from '../components/states';
import { useToast } from '../components/toast-context';
import { useForm } from '../lib/useForm';
import { useBusiness } from './business-context';
import { HoursEditor } from './HoursEditor';
import { profileValues, toProfileBody, validateProfile } from './profile-values';
import { ProfileFields } from './ProfileFields';

export default function ProfilePage() {
  const { business, onChange } = useBusiness();
  const toast = useToast();
  const form = useForm(profileValues(business));
  const params = { id: business.id };
  return (
    <>
      <PageHeader title="Business profile" />
      <div className="max-w-3xl space-y-5">
        <form
          noValidate
          className="card space-y-4"
          onSubmit={form.submit(async (values) => {
            const wasRejected = business.status === 'rejected';
            onChange(
              await api.patch('/business/businesses/{id}', { params, body: toProfileBody(values) }),
            );
            toast(wasRejected ? 'Saved and sent for review again' : 'Profile saved');
          }, validateProfile)}
        >
          <h2 className="font-semibold">Details</h2>
          <ProfileFields form={form} />
          {form.formError && <Alert>{form.formError}</Alert>}
          <Button type="submit" busy={form.busy}>
            Save details
          </Button>
        </form>
        <HoursEditor />
        <Images />
      </div>
    </>
  );
}

function Images() {
  const { business, onChange } = useBusiness();
  const toast = useToast();
  const [error, setError] = useState<string>();
  const params = { id: business.id };

  const save = async (body: { logoKey?: string | null; coverKey?: string | null }) => {
    setError(undefined);
    try {
      onChange(await api.patch('/business/businesses/{id}', { params, body }));
      toast('Image saved');
    } catch (failure) {
      setError(toApiError(failure).message);
    }
  };

  const removePhoto = async (imageId: number) => {
    setError(undefined);
    try {
      await api.delete('/business/businesses/{id}/images/{imageId}', {
        params: { ...params, imageId },
      });
      onChange({ ...business, images: business.images.filter((image) => image.id !== imageId) });
      toast('Photo removed');
    } catch (failure) {
      setError(toApiError(failure).message);
    }
  };

  return (
    <section className="card space-y-5">
      <h2 className="font-semibold">Images</h2>
      <p className="text-sm text-muted">JPG, PNG or WebP, up to 5 MB each.</p>
      {error && <Alert>{error}</Alert>}
      <ImageField
        label="Logo"
        url={business.logoUrl}
        onChange={(image) => save({ logoKey: image?.key ?? null })}
      />
      <ImageField
        label="Cover image"
        url={business.coverUrl}
        onChange={(image) => save({ coverKey: image?.key ?? null })}
      />
      <div>
        <h3 className="mb-2 text-sm font-semibold">Photos ({business.images.length} of 10)</h3>
        {business.images.length > 0 && (
          <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {business.images.map((image, index) => (
              <li key={image.id}>
                <img
                  src={image.url}
                  alt={`Photo ${index + 1}`}
                  className="aspect-square w-full rounded-lg border border-line object-cover"
                />
                <button
                  type="button"
                  onClick={() => void removePhoto(image.id)}
                  aria-label={`Remove photo ${index + 1}`}
                  className="min-h-9 text-sm font-semibold text-red-700"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        {business.images.length < 10 && (
          <ImagePicker
            label="Add photo"
            onUploaded={async ({ key }) => {
              onChange(
                await api.post('/business/businesses/{id}/images', {
                  params,
                  body: { imageKey: key },
                }),
              );
              toast('Photo added');
            }}
          />
        )}
      </div>
    </section>
  );
}
