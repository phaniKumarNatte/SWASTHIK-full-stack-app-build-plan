import { api } from '../api/client';
import { SelectField, TextArea, TextField } from '../components/fields';
import { PlaceFields } from '../components/PlaceFields';
import { ErrorState, Loading } from '../components/states';
import type { useForm } from '../lib/useForm';
import { useQuery } from '../lib/useQuery';
import type { ProfileValues } from './profile-values';

export function ProfileFields({ form }: { form: ReturnType<typeof useForm<ProfileValues>> }) {
  const options = useQuery(
    () => Promise.all([api.get('/categories'), api.get('/areas')] as const),
    [],
  );
  if (options.error) {
    return <ErrorState error={options.error} onRetry={() => void options.reload()} />;
  }
  if (!options.data) return <Loading />;
  const [categories, areas] = options.data;

  return (
    <>
      <TextField label="Business name" maxLength={150} {...form.bind('name')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Category"
          {...form.bind('categorySlug')}
          options={[
            { value: '', label: 'Choose…' },
            ...categories.map(({ slug, name, parentSlug }) => ({
              value: slug,
              label: parentSlug
                ? `${categories.find((c) => c.slug === parentSlug)?.name ?? parentSlug} › ${name}`
                : name,
            })),
          ]}
        />
        <SelectField
          label="Area"
          {...form.bind('areaSlug')}
          options={[
            { value: '', label: 'Choose…' },
            ...areas.map(({ slug, name }) => ({ value: slug, label: name })),
          ]}
        />
      </div>
      <TextArea
        label="About the business"
        required={false}
        hint="Shown to customers"
        {...form.bind('description')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Phone for customers" type="tel" {...form.bind('phone')} />
        <TextField label="Email" type="email" required={false} {...form.bind('email')} />
        <TextField
          label="Website"
          type="url"
          required={false}
          placeholder="https://"
          {...form.bind('website')}
        />
        <TextField label="PIN code" inputMode="numeric" maxLength={6} {...form.bind('pincode')} />
      </div>
      <PlaceFields
        values={form.values}
        errors={form.errors}
        onChange={(field, value) => form.set(field, value)}
      />
    </>
  );
}
