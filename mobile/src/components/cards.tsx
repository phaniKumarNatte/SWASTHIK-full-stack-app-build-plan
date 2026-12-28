import { useNavigation } from '@react-navigation/native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BusinessSummary, HealthcareEvent, OfferSummary } from '../api/types';
import { useToast } from '../context/toast';
import { useI18n } from '../i18n';
import { cardShadow, colors, radius, spacing } from '../theme';
import { callPhone, openDirections } from '../utils/links';
import { HeartButton } from './HeartButton';
import { Picture } from './Picture';
import { Badge, Button } from './ui';

/** Joins the parts that exist, e.g. "1.2 km • Ongoing". */
export function OfferMeta({ offer }: { offer: Pick<OfferSummary, 'distanceKm' | 'status'> }) {
  const { t } = useI18n();
  const status = {
    ongoing: { label: t('ongoing'), color: colors.successText },
    ending_soon: { label: t('endingSoon'), color: colors.warningText },
    ended: { label: t('ended'), color: colors.textMuted },
  }[offer.status];
  return (
    <Text style={styles.meta}>
      {offer.distanceKm !== null && `${t('km', { n: offer.distanceKm })}  •  `}
      <Text style={{ color: status.color, fontWeight: '600' }}>{status.label}</Text>
    </Text>
  );
}

export function OfferCard({
  offer,
  showExpiry = false,
}: {
  offer: OfferSummary;
  showExpiry?: boolean;
}) {
  const navigation = useNavigation();
  const { t, formatDate } = useI18n();
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${offer.business.name}, ${offer.title}, ${offer.discountLabel}`}
        onPress={() => navigation.navigate('OfferDetails', { id: offer.id })}
        style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
      >
        <Picture uri={offer.imageUrl} categorySlug={offer.categorySlug} style={styles.thumbnail} />
        <View style={styles.body}>
          <Text style={[styles.title, { paddingRight: 36 }]} numberOfLines={1}>
            {offer.business.name}
          </Text>
          <Text style={styles.subtitle} numberOfLines={2}>
            {offer.title}
          </Text>
          <OfferMeta offer={offer} />
          <View style={styles.footer}>
            <Text style={[styles.meta, { flex: 1 }]}>
              {showExpiry && t('expires', { date: formatDate(offer.expiresAt) })}
            </Text>
            <Badge label={offer.discountLabel} />
          </View>
        </View>
      </Pressable>
      <View style={styles.heart}>
        <HeartButton kind="offers" item={offer} />
      </View>
    </View>
  );
}

export function CompactOfferCard({ offer }: { offer: OfferSummary }) {
  const navigation = useNavigation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${offer.business.name}, ${offer.title}, ${offer.discountLabel}`}
      onPress={() => navigation.navigate('OfferDetails', { id: offer.id })}
      style={({ pressed }) => [styles.compact, pressed && { opacity: 0.6 }]}
    >
      <Picture uri={offer.imageUrl} categorySlug={offer.categorySlug} style={styles.compactImage} />
      <View style={styles.compactBadge}>
        <Badge label={offer.discountLabel} />
      </View>
      <View style={{ padding: spacing.md }}>
        <Text style={styles.title} numberOfLines={1}>
          {offer.business.name}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {offer.title}
        </Text>
      </View>
    </Pressable>
  );
}

export function BusinessCard({ business }: { business: BusinessSummary }) {
  const navigation = useNavigation();
  const { t } = useI18n();
  const toast = useToast();
  const open = () => navigation.navigate('BusinessDetails', { id: business.id });
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={business.name}
        onPress={open}
        style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
      >
        <Picture
          uri={business.logoUrl ?? business.coverUrl}
          categorySlug={business.categorySlug}
          style={styles.thumbnail}
        />
        <View style={styles.body}>
          <Text style={[styles.title, { paddingRight: 36 }]} numberOfLines={1}>
            {business.name}
          </Text>
          <Text style={styles.subtitle} numberOfLines={2}>
            {business.address}
          </Text>
          <Text style={styles.meta}>
            {[
              business.distanceKm !== null && t('km', { n: business.distanceKm }),
              business.isOpen !== null && t(business.isOpen ? 'openNow' : 'closedNow'),
            ]
              .filter(Boolean)
              .join('  •  ')}
          </Text>
        </View>
      </Pressable>
      <View style={styles.actions}>
        <Button
          compact
          variant="outline"
          icon="call-outline"
          title={t('call')}
          style={{ flex: 1 }}
          onPress={() =>
            void callPhone(business.phone).then((ok) => {
              if (!ok) toast(t('cannotOpen'));
            })
          }
        />
        <Button compact title={t('viewDeals')} style={{ flex: 1 }} onPress={open} />
      </View>
      <View style={styles.heart}>
        <HeartButton kind="businesses" item={business} />
      </View>
    </View>
  );
}

export function HealthcareCard({ event }: { event: HealthcareEvent }) {
  const navigation = useNavigation();
  const { t, formatDateTime } = useI18n();
  const toast = useToast();
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Picture uri={event.imageUrl} categorySlug="healthcare" style={styles.thumbnail} />
        <View style={styles.body}>
          <Text style={styles.title} numberOfLines={2}>
            {event.title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {event.organizerName}
          </Text>
          <Text style={styles.meta}>{formatDateTime(event.startsAt)}</Text>
          <Text style={styles.meta} numberOfLines={1}>
            {event.address}
            {event.distanceKm !== null && `  •  ${t('km', { n: event.distanceKm })}`}
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: 4 }}>
            {event.isFree && <Badge label={t('free')} tone="success" />}
            <Badge
              label={t(event.eventType === 'medical_camp' ? 'medicalCamp' : 'opSchedule')}
              tone="neutral"
            />
          </View>
        </View>
      </View>
      <View style={styles.actions}>
        <Button
          compact
          variant="outline"
          icon="navigate-outline"
          title={t('getDirections')}
          style={{ flex: 1 }}
          onPress={() =>
            void openDirections(event.latitude, event.longitude).then((ok) => {
              if (!ok) toast(t('cannotOpen'));
            })
          }
        />
        <Button
          compact
          title={t('exploreNow')}
          style={{ flex: 1 }}
          onPress={() => navigation.navigate('HealthcareDetails', { id: event.id })}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    ...cardShadow,
  },
  row: { flexDirection: 'row', padding: spacing.md, gap: spacing.md },
  thumbnail: { width: 92, height: 92, borderRadius: radius.md },
  body: { flex: 1, minWidth: 0, gap: 3 },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 13, lineHeight: 18, color: colors.text },
  meta: { fontSize: 12, lineHeight: 17, color: colors.textMuted },
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  heart: { position: 'absolute', top: 2, right: 2 },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  compact: {
    width: 168,
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    ...cardShadow,
  },
  compactImage: {
    height: 104,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  compactBadge: { position: 'absolute', top: spacing.sm, right: spacing.sm, maxWidth: 150 },
});
