import { useNavigate } from 'react-router';
import { api } from '../api/client';
import { useAuth } from '../auth/auth-context';
import { Button } from '../components/Button';
import { Alert, PageHeader } from '../components/states';
import { useToast } from '../components/toast-context';
import { useForm } from '../lib/useForm';
import type { Business } from './business-context';
import { profileValues, toProfileBody, validateProfile } from './profile-values';
import { ProfileFields } from './ProfileFields';

export default function RegisterBusinessPage({
  onRegistered,
}: {
  onRegistered: (business: Business) => void;
}) {
  const form = useForm(profileValues());
  const { reload } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  return (
    <>
      <PageHeader title="Register a business" />
      <form
        noValidate
        className="card max-w-3xl space-y-4"
        onSubmit={form.submit(async (values) => {
          const business = await api.post('/business/businesses', { body: toProfileBody(values) });
          // The first registration also grants the business owner role.
          await reload();
          onRegistered(business);
          toast('Business sent for approval');
          void navigate(`/business/${business.id}`);
        }, validateProfile)}
      >
        <p className="text-muted">
          We review every business before customers can see it. You can add photos and opening hours
          afterwards.
        </p>
        <ProfileFields form={form} />
        {form.formError && <Alert>{form.formError}</Alert>}
        <Button type="submit" busy={form.busy}>
          Send for approval
        </Button>
      </form>
    </>
  );
}
