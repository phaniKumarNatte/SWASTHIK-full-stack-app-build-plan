import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { api, toApiError } from '../api/client';
import { useQuery } from '../api/hooks';
import type { Coupon } from '../api/types';
import { useAuth } from '../context/auth';
import { useI18n } from '../i18n';
import { colors, radius, spacing } from '../theme';
import { Button, ErrorState, Loading, Sheet } from './ui';

export function CouponView({ coupon }: { coupon: Coupon }) {
  const { t, formatDateTime } = useI18n();
  // Shown on the button: a toast would be hidden behind the sheet on phones.
  const [isCopied, setCopied] = useState(false);
  return (
    <View style={styles.center}>
      <Text style={styles.business}>{coupon.offer.businessName}</Text>
      <Text style={styles.offer}>{coupon.offer.title}</Text>
      <View style={styles.qr} accessibilityLabel={t('showAtStore')} accessibilityRole="image">
        <QRCode value={coupon.qrPayload} size={184} color={colors.text} />
      </View>
      <Text style={styles.code} selectable accessibilityLabel={coupon.code.split('').join(' ')}>
        {coupon.code}
      </Text>
      <Text style={styles.muted}>{t('showAtStore')}</Text>
      <Text style={styles.muted}>{t('expires', { date: formatDateTime(coupon.expiresAt) })}</Text>
      <Button
        variant="outline"
        icon={isCopied ? 'checkmark' : 'copy-outline'}
        title={t(isCopied ? 'codeCopied' : 'copyCode')}
        onPress={() => void Clipboard.setStringAsync(coupon.code).then(() => setCopied(true))}
        style={{ alignSelf: 'stretch' }}
      />
    </View>
  );
}

/** Reveals the user's coupon, first asking them to verify their contact if they have not. */
export function CouponSheet({ offerId, onClose }: { offerId: string; onClose: () => void }) {
  const { t } = useI18n();
  const query = useQuery(`coupon:${offerId}`, () => api.post<Coupon>(`/offers/${offerId}/coupon`));
  const { data: coupon, error } = query;
  const retry = () => void query.reload();
  const needsVerification = error?.code === 'VERIFICATION_REQUIRED';
  return (
    <Sheet visible title={t(needsVerification ? 'verifyTitle' : 'yourCoupon')} onClose={onClose}>
      {coupon ? (
        <CouponView coupon={coupon} />
      ) : needsVerification ? (
        <VerifyPrompt onVerified={retry} />
      ) : error ? (
        <ErrorState error={error} onRetry={retry} />
      ) : (
        <Loading />
      )}
    </Sheet>
  );
}

function VerifyPrompt({ onVerified }: { onVerified: () => void }) {
  const { t, errorText } = useI18n();
  const { user, refreshUser } = useAuth();
  const [message, setMessage] = useState<string | null>(null);
  const [isSent, setSent] = useState(false);
  const [busy, setBusy] = useState<'send' | 'check' | null>(null);
  const channel = user?.email ? 'email' : 'phone';
  const destination = user?.email ?? user?.phone ?? '';

  const run = async (kind: 'send' | 'check', work: () => Promise<void>) => {
    setBusy(kind);
    try {
      await work();
    } catch (err) {
      setMessage(errorText(toApiError(err)));
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={{ gap: spacing.md }}>
      <Text style={styles.offer}>{t('verifyBody')}</Text>
      {message && (
        <Text style={styles.message} accessibilityLiveRegion="polite">
          {message}
        </Text>
      )}
      {isSent && (
        <Button
          title={t('iHaveVerified')}
          loading={busy === 'check'}
          onPress={() =>
            void run('check', async () => {
              const me = await refreshUser();
              if (me?.emailVerified || me?.phoneVerified) onVerified();
              else setMessage(t('notVerifiedYet'));
            })
          }
        />
      )}
      <Button
        title={t('sendVerification')}
        variant={isSent ? 'outline' : 'primary'}
        loading={busy === 'send'}
        onPress={() =>
          void run('send', async () => {
            await api.post('/auth/verification', { channel });
            setSent(true);
            setMessage(t('verificationSent', { to: destination }));
          })
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: spacing.sm },
  business: { fontSize: 18, fontWeight: '700', color: colors.text, textAlign: 'center' },
  offer: { fontSize: 15, lineHeight: 22, color: colors.text, textAlign: 'center' },
  qr: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    marginVertical: spacing.sm,
  },
  code: { fontSize: 26, fontWeight: '800', letterSpacing: 3, color: colors.primary },
  muted: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
  message: { color: colors.text, backgroundColor: colors.primarySoft, padding: spacing.md },
});
