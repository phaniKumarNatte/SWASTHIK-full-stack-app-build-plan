import { useState } from 'react';
import { api } from '../api/client';
import type { Schemas } from '../api/types';
import { Button } from '../components/Button';
import { TextField } from '../components/fields';
import { Alert, PageHeader } from '../components/states';
import { formatRupees } from '../lib/format';
import { useForm } from '../lib/useForm';
import { useBusiness } from './business-context';
import { QrScanner } from './QrScanner';

type Step =
  | { name: 'enter' }
  | { name: 'confirm'; coupon: Schemas['CouponCheck'] }
  | { name: 'done'; redemption: Schemas['Redemption'] };

export default function RedeemPage() {
  const { business } = useBusiness();
  const [step, setStep] = useState<Step>({ name: 'enter' });
  const restart = () => setStep({ name: 'enter' });
  return (
    <>
      <PageHeader title="Redeem coupon" />
      <div className="max-w-xl">
        {step.name === 'enter' && (
          <EnterCode
            businessId={business.id}
            onFound={(coupon) => setStep({ name: 'confirm', coupon })}
          />
        )}
        {step.name === 'confirm' && (
          <Confirm
            businessId={business.id}
            coupon={step.coupon}
            onRedeemed={(redemption) => setStep({ name: 'done', redemption })}
            onCancel={restart}
          />
        )}
        {step.name === 'done' && (
          <div className="card space-y-4">
            <Alert tone="success">
              <strong>Coupon redeemed.</strong> Apply {step.redemption.discountLabel} to the bill.
            </Alert>
            <p>
              {step.redemption.offerTitle} ({step.redemption.code})
            </p>
            <Button onClick={restart}>Redeem another</Button>
          </div>
        )}
      </div>
    </>
  );
}

function EnterCode({
  businessId,
  onFound,
}: {
  businessId: string;
  onFound: (coupon: Schemas['CouponCheck']) => void;
}) {
  const form = useForm({ code: '' });
  const [scanning, setScanning] = useState(false);

  const check = async (code: string) =>
    onFound(
      await api.post('/business/businesses/{id}/coupons/check', {
        params: { id: businessId },
        body: { code },
      }),
    );

  return (
    <form
      noValidate
      className="card space-y-4"
      onSubmit={form.submit(
        ({ code }) => check(code),
        ({ code }) => (code.trim() ? {} : { code: 'Enter the coupon code' }),
      )}
    >
      <TextField
        label="Coupon code"
        autoComplete="off"
        maxLength={40}
        hint="Ask the customer to show their coupon"
        {...form.bind('code')}
      />
      {form.formError && <Alert>{form.formError}</Alert>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" busy={form.busy}>
          Check coupon
        </Button>
        <Button variant="secondary" disabled={form.busy} onClick={() => setScanning(true)}>
          Scan QR code
        </Button>
      </div>
      {scanning && (
        <QrScanner
          onClose={() => setScanning(false)}
          onScan={(text) => {
            setScanning(false);
            const code = text.slice(0, 40);
            form.set('code', code);
            void form.submit(() => check(code))();
          }}
        />
      )}
    </form>
  );
}

function Confirm({
  businessId,
  coupon,
  onRedeemed,
  onCancel,
}: {
  businessId: string;
  coupon: Schemas['CouponCheck'];
  onRedeemed: (redemption: Schemas['Redemption']) => void;
  onCancel: () => void;
}) {
  const form = useForm({ billAmount: '' });
  const minimum = coupon.minBillAmount;
  return (
    <form
      noValidate
      className="card space-y-4"
      onSubmit={form.submit(
        async ({ billAmount }) =>
          onRedeemed(
            await api.post('/business/businesses/{id}/coupons/redeem', {
              params: { id: businessId },
              body: { code: coupon.code, billAmount: billAmount ? Number(billAmount) : null },
            }),
          ),
        ({ billAmount }) => {
          if (billAmount && !/^\d{1,8}(\.\d{1,2})?$/.test(billAmount)) {
            return { billAmount: 'Enter an amount in rupees' };
          }
          if (minimum !== null && !(Number(billAmount) >= minimum)) {
            return { billAmount: `The bill must be at least ${formatRupees(minimum)}` };
          }
          return {};
        },
      )}
    >
      <div>
        <p className="text-2xl font-bold text-primary-dark">{coupon.discountLabel}</p>
        <h2 className="font-semibold">{coupon.offerTitle}</h2>
        <p className="text-muted">
          {coupon.customerName && `${coupon.customerName} · `}
          {coupon.code}
        </p>
      </div>
      {coupon.terms.length > 0 && (
        <ul className="list-disc pl-5 text-sm">
          {coupon.terms.map((term) => (
            <li key={term}>{term}</li>
          ))}
        </ul>
      )}
      {coupon.problem ? (
        <Alert>{coupon.problem}</Alert>
      ) : (
        <TextField
          label="Bill amount (₹)"
          inputMode="decimal"
          required={minimum !== null}
          hint={minimum !== null ? `Minimum bill ${formatRupees(minimum)}` : undefined}
          {...form.bind('billAmount')}
        />
      )}
      {form.formError && <Alert>{form.formError}</Alert>}
      <div className="flex flex-wrap gap-2">
        {!coupon.problem && (
          <Button type="submit" busy={form.busy}>
            Redeem now
          </Button>
        )}
        <Button variant="secondary" disabled={form.busy} onClick={onCancel}>
          {coupon.problem ? 'Try another code' : 'Cancel'}
        </Button>
      </div>
    </form>
  );
}
