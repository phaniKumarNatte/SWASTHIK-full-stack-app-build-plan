import { Alert } from '../components/states';
import { PublicLayout } from './PublicLayout';

type Section = [heading: string, text: string];

const PRIVACY: Section[] = [
  [
    'Information we collect',
    'Your name, mobile number or email address, and password (stored only as a secure hash). If you allow it, your location, used to show nearby deals. Offers and stores you save, coupons you reveal and use, enquiries you send, and the device token needed for notifications.',
  ],
  [
    'How we use it',
    'To run your account, show deals and health camps near you, issue and verify coupons, deliver the notifications you have switched on, and prevent misuse.',
  ],
  [
    'Who can see it',
    'When you use a coupon, the business sees your first name. When you send an enquiry, it sees your name and message. Service providers for hosting, email, SMS, maps and notifications process data for us.',
  ],
  [
    'Your choices',
    'You can edit your profile, switch notifications off, refuse location access, and delete your account at any time from Settings or the Delete account page.',
  ],
  [
    'Keeping and deleting data',
    'Deleting your account removes your personal data immediately. Businesses keep anonymous redemption totals.',
  ],
  ['Contact', '[Company name, address and grievance officer contact to be added.]'],
];

const TERMS: Section[] = [
  [
    'Using Swasthik',
    'Swasthik lists offers and events published by independent businesses. Give accurate details when you register and keep your password private.',
  ],
  [
    'Offers and coupons',
    'Each offer is provided by the business shown and is subject to its own terms and expiry date. Coupons cannot be exchanged for cash or used after they expire.',
  ],
  [
    'Business accounts',
    'Businesses are reviewed before they are listed, must honour the offers they publish, and may be suspended for misleading or unlawful content.',
  ],
  [
    'Healthcare information',
    'Listings of medical camps and OP schedules are for information only and are not medical advice.',
  ],
  ['Liability and governing law', '[To be written by a lawyer.]'],
  ['Contact', '[Company name, address and support contact to be added.]'],
];

export default function LegalPage({ document }: { document: 'privacy' | 'terms' }) {
  const privacy = document === 'privacy';
  return (
    <PublicLayout title={privacy ? 'Privacy Policy' : 'Terms of Service'} wide>
      <div className="space-y-5">
        <Alert tone="warning">
          <strong>Draft.</strong> This text has not been reviewed by a lawyer and must be before
          launch.
        </Alert>
        {(privacy ? PRIVACY : TERMS).map(([heading, text]) => (
          <section key={heading}>
            <h2 className="font-semibold">{heading}</h2>
            <p className="mt-1">{text}</p>
          </section>
        ))}
      </div>
    </PublicLayout>
  );
}
