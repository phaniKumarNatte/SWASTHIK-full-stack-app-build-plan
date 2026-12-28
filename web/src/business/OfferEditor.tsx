import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { api } from '../api/client';
import type { Schemas } from '../api/types';
import { Button, LinkButton } from '../components/Button';
import { Checkbox, SelectField, TextArea, TextField } from '../components/fields';
import { ImagePicker } from '../components/ImagePicker';
import { Alert, ErrorState, Loading, PageHeader } from '../components/states';
import { useToast } from '../components/toast-context';
import { useForm } from '../lib/useForm';
import { useQuery } from '../lib/useQuery';
import { useBusiness } from './business-context';
import { offerValues, toOfferBody, validateOffer } from './offer-form';

const DISCOUNT_TYPES = [
  { value: 'percentage', label: 'Percentage off' },
  { value: 'flat', label: 'Rupees off' },
  { value: 'other', label: 'Other, e.g. Buy 1 Get 1' },
] as const;

export default function OfferEditor() {
  const { offerId } = useParams();
  const { data, error, reload } = useQuery(
    () =>
      Promise.all([
        api.get('/categories'),
        offerId ? api.get('/business/offers/{id}', { params: { id: offerId } }) : undefined,
      ] as const),
    [offerId],
  );
  if (error) return <ErrorState error={error} onRetry={() => void reload()} />;
  if (!data) return <Loading />;
  return <OfferForm categories={data[0]} offer={data[1]} />;
}

function OfferForm({
  categories,
  offer,
}: {
  categories: Schemas['Category'][];
  offer: Schemas['ManagedOffer'] | undefined;
}) {
  const { business } = useBusiness();
  const navigate = useNavigate();
  const toast = useToast();
  const [initial] = useState(() => offerValues(offer, business.categorySlug, Date.now()));
  const form = useForm(initial);
  const { values } = form;
  const list = `/business/${business.id}/offers`;

  const save = (publish: boolean) =>
    form.submit(async (current) => {
      const body = toOfferBody(current);
      const saved = offer
        ? await api.put('/business/offers/{id}', { params: { id: offer.id }, body })
        : await api.post('/business/businesses/{id}/offers', {
            params: { id: business.id },
            body,
          });
      if (publish) {
        try {
          await api.post('/business/offers/{id}/status', {
            params: { id: saved.id },
            body: { status: 'active' },
          });
        } catch (failure) {
          // The offer exists now; move to its own page so a retry cannot create a second one.
          if (!offer) void navigate(`${list}/${saved.id}`, { replace: true });
          toast('Saved as a draft, but it could not be published');
          throw failure;
        }
      }
      toast(publish ? 'Offer published' : 'Offer saved');
      void navigate(list);
    }, validateOffer);

  const canPublish =
    business.status === 'approved' && offer?.status !== 'active' && offer?.status !== 'scheduled';

  return (
    <>
      <PageHeader title={offer ? 'Edit offer' : 'New offer'} />
      <form noValidate className="card max-w-3xl space-y-5" onSubmit={save(false)}>
        <TextField
          label="Offer title"
          maxLength={150}
          placeholder="Up to 50% off on all pizzas"
          {...form.bind('title')}
        />
        <TextArea label="Offer details" {...form.bind('description')} />
        <SelectField
          label="Category"
          {...form.bind('categorySlug')}
          options={categories.map(({ slug, name }) => ({ value: slug, label: name }))}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Discount type"
            {...form.bind('discountType')}
            onChange={(type) => {
              form.set('discountType', type);
              // A badge written for the old type, such as "50% OFF", would now be wrong.
              form.set('discountLabel', '');
            }}
            options={DISCOUNT_TYPES}
          />
          {values.discountType !== 'other' && (
            <TextField
              label={values.discountType === 'percentage' ? 'Discount (%)' : 'Discount (₹)'}
              inputMode="decimal"
              {...form.bind('discountValue')}
              onChange={(value) => {
                form.set('discountValue', value);
                form.set('discountLabel', '');
              }}
            />
          )}
          <TextField
            label="Badge text"
            maxLength={40}
            required={values.discountType === 'other'}
            hint={
              values.discountType === 'other'
                ? 'Shown on the offer, e.g. BUY 1 GET 1'
                : 'Leave blank to use the discount, e.g. 50% OFF'
            }
            {...form.bind('discountLabel')}
          />
          <TextField
            label="Minimum bill (₹)"
            inputMode="decimal"
            required={false}
            {...form.bind('minBillAmount')}
          />
        </div>
        <fieldset>
          <legend className="text-sm font-semibold">Where it applies</legend>
          <Checkbox label="Dine-in" {...form.bind('appliesDineIn')} />
          <Checkbox label="Takeaway" {...form.bind('appliesTakeaway')} />
          <Checkbox label="In store" {...form.bind('appliesInStore')} />
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Starts (IST)" type="datetime-local" {...form.bind('startsAt')} />
          <TextField label="Ends (IST)" type="datetime-local" {...form.bind('expiresAt')} />
          <TextField
            label="Total redemption limit"
            inputMode="numeric"
            required={false}
            hint="Blank means no limit"
            {...form.bind('maxRedemptions')}
          />
          <TextField label="Uses per customer" inputMode="numeric" {...form.bind('perUserLimit')} />
        </div>
        <TextArea
          label="Terms and conditions"
          required={false}
          hint="One rule per line, up to 15"
          {...form.bind('terms')}
        />
        <div>
          <h2 className="mb-2 text-sm font-semibold">Images ({values.imageKeys.length} of 6)</h2>
          {values.imageKeys.length > 0 && (
            <ul className="mb-3 grid grid-cols-3 gap-3 sm:grid-cols-6">
              {values.imageKeys.map((image, index) => (
                <li key={image.key}>
                  <img
                    src={image.url}
                    alt={`Offer image ${index + 1}`}
                    className="aspect-square w-full rounded-lg border border-line object-cover"
                  />
                  <button
                    type="button"
                    aria-label={`Remove image ${index + 1}`}
                    onClick={() =>
                      form.set(
                        'imageKeys',
                        values.imageKeys.filter((item) => item.key !== image.key),
                      )
                    }
                    className="min-h-9 text-sm font-semibold text-red-700"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          {values.imageKeys.length < 6 && (
            <ImagePicker
              label="Add image"
              onUploaded={(image) =>
                form.setValues((previous) => ({
                  ...previous,
                  imageKeys: [...previous.imageKeys, image].slice(0, 6),
                }))
              }
            />
          )}
        </div>
        {form.formError && <Alert>{form.formError}</Alert>}
        <div className="flex flex-wrap gap-2">
          {canPublish && (
            <Button busy={form.busy} onClick={() => void save(true)()}>
              Save and publish
            </Button>
          )}
          <Button type="submit" variant={canPublish ? 'secondary' : 'primary'} busy={form.busy}>
            {offer ? 'Save changes' : 'Save as draft'}
          </Button>
          <LinkButton variant="ghost" to={list}>
            Cancel
          </LinkButton>
        </div>
      </form>
    </>
  );
}
