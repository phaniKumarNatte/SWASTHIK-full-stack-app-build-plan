import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { api } from '../api/client';
import { usePaged } from '../api/hooks';
import type { Coupon, Page } from '../api/types';
import { CouponView } from '../components/CouponSheet';
import { PagedList } from '../components/PagedList';
import { Badge, EmptyState, Header, SegmentedTabs, Sheet } from '../components/ui';
import { useI18n } from '../i18n';
import type { ScreenProps } from '../navigation/types';
import { colors, radius, spacing } from '../theme';

const STATUSES = ['active', 'redeemed', 'expired'] as const;

export function MyCouponsScreen({ navigation }: ScreenProps<'MyCoupons'>) {
  const { t, formatDate } = useI18n();
  const [status, setStatus] = useState<Coupon['status']>('active');
  const [shown, setShown] = useState<Coupon | null>(null);
  const query = usePaged<Coupon>(`coupons:${status}`, (cursor) =>
    api.get<Page<Coupon>>('/coupons', { status, cursor }),
  );
  return (
    <View style={styles.screen}>
      <Header title={t('myCoupons')} onBack={navigation.goBack} />
      <View style={{ paddingHorizontal: spacing.lg }}>
        <SegmentedTabs
          options={STATUSES.map((value) => ({ value, label: t(value) }))}
          value={status}
          onChange={setStatus}
        />
      </View>
      <PagedList
        query={query}
        empty={
          <EmptyState icon="ticket-outline" title={t('noCoupons')} body={t('noCouponsBody')} />
        }
        renderItem={(coupon) => (
          <Pressable
            accessibilityRole="button"
            disabled={coupon.status !== 'active'}
            onPress={() => setShown(coupon)}
            style={[styles.card, coupon.status !== 'active' && { opacity: 0.7 }]}
          >
            <Text style={styles.business}>{coupon.offer.businessName}</Text>
            <Text style={styles.text}>{coupon.offer.title}</Text>
            <View style={styles.line}>
              <Text style={styles.code}>{coupon.code}</Text>
              <Badge label={coupon.offer.discountLabel} />
            </View>
            <Text style={styles.muted}>
              {coupon.redeemedAt
                ? t('redeemedOn', { date: formatDate(coupon.redeemedAt) })
                : t('expires', { date: formatDate(coupon.expiresAt) })}
            </Text>
          </Pressable>
        )}
      />
      <Sheet visible={!!shown} title={t('yourCoupon')} onClose={() => setShown(null)}>
        {shown && <CouponView coupon={shown} />}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  card: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    padding: spacing.lg,
    gap: 4,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary,
  },
  business: { fontSize: 16, fontWeight: '700', color: colors.text },
  text: { fontSize: 14, color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  code: { fontSize: 18, fontWeight: '800', letterSpacing: 2, color: colors.primary },
});
