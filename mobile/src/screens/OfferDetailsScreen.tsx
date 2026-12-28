import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../api/client';
import { useQuery } from '../api/hooks';
import type { OfferDetail } from '../api/types';
import { CouponSheet } from '../components/CouponSheet';
import { OfferMeta } from '../components/cards';
import { HeartButton } from '../components/HeartButton';
import { PhotoStrip } from '../components/PhotoStrip';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Header,
  Icon,
  IconButton,
  Loading,
} from '../components/ui';
import { originOf, useLocation } from '../context/location';
import { useSaved } from '../context/saved';
import { useToast } from '../context/toast';
import { useI18n } from '../i18n';
import { useRequireLogin } from '../navigation/hooks';
import type { ScreenProps } from '../navigation/types';
import { colors, radius, spacing } from '../theme';
import { useCountdown } from '../utils/countdown';
import { callPhone, openDirections } from '../utils/links';

export function OfferDetailsScreen({ navigation, route }: ScreenProps<'OfferDetails'>) {
  const { t } = useI18n();
  const { place } = useLocation();
  const { id } = route.params;
  const origin = originOf(place);
  const query = useQuery(`offer:${id}:${JSON.stringify(origin)}`, () =>
    api.get<OfferDetail>(`/offers/${id}`, origin),
  );
  if (query.data) return <Details offer={query.data} onBack={navigation.goBack} />;
  return (
    <View style={styles.screen}>
      <Header title={t('offerDetails')} onBack={navigation.goBack} />
      {query.isLoading ? (
        <Loading />
      ) : query.error?.status === 404 ? (
        <EmptyState icon="pricetag-outline" title={t('offerEnded')} />
      ) : (
        query.error && <ErrorState error={query.error} onRetry={() => void query.reload()} />
      )}
    </View>
  );
}

function Details({ offer, onBack }: { offer: OfferDetail; onBack: () => void }) {
  const { t, formatDateTime } = useI18n();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const requireLogin = useRequireLogin();
  const { navigate } = useNavigation();
  const saved = useSaved('offers', offer);
  const remaining = useCountdown(offer.expiresAt);
  const [isCouponOpen, setCouponOpen] = useState(false);
  const { business } = offer;
  const isEnded = remaining === null || offer.status === 'ended';

  const report = (work: Promise<boolean>) =>
    void work.then((ok) => {
      if (!ok) toast(t('cannotOpen'));
    });
  const share = () =>
    void Share.share({
      message: t('shareMessage', { offer: offer.title, business: business.name }),
    }).catch(() => toast(t('cannotOpen')));
  const modes = [
    offer.appliesDineIn && t('dineIn'),
    offer.appliesTakeaway && t('takeaway'),
    offer.appliesInStore && t('inStore'),
  ].filter(Boolean);

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl }}>
        <View>
          <PhotoStrip
            urls={offer.imageUrls}
            categorySlug={offer.categorySlug}
            label={offer.title}
          />
          <View style={[styles.overlay, { top: insets.top + spacing.sm }]}>
            <IconButton
              name="chevron-back"
              label={t('back')}
              onPress={onBack}
              style={styles.round}
            />
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <IconButton
                name="share-social-outline"
                label={t('share')}
                onPress={share}
                style={styles.round}
              />
              <HeartButton kind="offers" item={offer} overlay />
            </View>
          </View>
        </View>
        <View style={styles.body}>
          <Badge label={offer.discountLabel} />
          <Text style={styles.title} accessibilityRole="header">
            {offer.title}
          </Text>
          <Text
            style={styles.business}
            accessibilityRole="link"
            onPress={() => navigate('BusinessDetails', { id: business.id })}
          >
            {business.name} ›
          </Text>
          <View style={styles.inline}>
            {business.isOpen !== null && (
              <Badge
                label={t(business.isOpen ? 'openNow' : 'closedNow')}
                tone={business.isOpen ? 'success' : 'neutral'}
              />
            )}
            <OfferMeta offer={offer} />
          </View>
          <Text style={styles.text}>{offer.description}</Text>
          <View style={styles.facts}>
            <Fact icon="receipt-outline">
              {offer.minBillAmount
                ? t('minimumBill', { n: offer.minBillAmount })
                : t('noMinimumBill')}
            </Fact>
            {modes.length > 0 && (
              <Fact icon="checkmark-circle-outline">
                {t('appliesTo', { list: modes.join(', ') })}
              </Fact>
            )}
            <Fact icon="calendar-outline">
              {`${t('validTill')}: ${formatDateTime(offer.expiresAt)}`}
            </Fact>
            <Fact icon="time-outline" strong>
              {isEnded ? t('offerEnded') : t('endsIn', { time: remaining })}
            </Fact>
            <Fact icon="location-outline">{business.address}</Fact>
          </View>
          <View style={styles.inline}>
            <Button
              compact
              variant="outline"
              icon="call-outline"
              title={t('call')}
              style={styles.action}
              onPress={() => report(callPhone(business.phone))}
            />
            <Button
              compact
              variant="outline"
              icon="navigate-outline"
              title={t('navigate')}
              style={styles.action}
              onPress={() => report(openDirections(business.latitude, business.longitude))}
            />
            <Button
              compact
              variant="outline"
              icon={saved.isSaved ? 'heart' : 'heart-outline'}
              title={t(saved.isSaved ? 'saved' : 'save')}
              style={styles.action}
              onPress={() => {
                if (requireLogin()) void saved.toggle();
              }}
            />
          </View>
          {offer.terms.length > 0 && (
            <View style={{ gap: 6 }}>
              <Text style={styles.heading}>{t('termsConditions')}</Text>
              {offer.terms.map((term, index) => (
                <Text key={index} style={styles.text}>
                  • {term}
                </Text>
              ))}
            </View>
          )}
          <Button
            variant="text"
            icon="chatbubble-ellipses-outline"
            title={t('askBusiness')}
            onPress={() => {
              if (requireLogin())
                navigate('NewEnquiry', {
                  businessId: business.id,
                  businessName: business.name,
                  offerId: offer.id,
                });
            }}
          />
        </View>
      </ScrollView>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.md }]}>
        <Button
          title={t(isEnded ? 'offerEnded' : 'viewCoupon')}
          icon="ticket-outline"
          disabled={isEnded}
          onPress={() => {
            if (requireLogin()) setCouponOpen(true);
          }}
        />
      </View>
      {isCouponOpen && <CouponSheet offerId={offer.id} onClose={() => setCouponOpen(false)} />}
    </View>
  );
}

function Fact({
  icon,
  strong = false,
  children,
}: {
  icon: Parameters<typeof Icon>[0]['name'];
  strong?: boolean;
  children: string;
}) {
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={18} color={strong ? colors.primary : colors.textMuted} />
      <Text
        style={[styles.text, { flex: 1 }, strong && { color: colors.primary, fontWeight: '700' }]}
      >
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  overlay: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  round: { backgroundColor: colors.white, borderRadius: radius.pill },
  body: { padding: spacing.lg, gap: spacing.md },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  business: { fontSize: 16, fontWeight: '600', color: colors.primary },
  heading: { fontSize: 16, fontWeight: '700', color: colors.text },
  inline: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  action: { flex: 1, paddingHorizontal: 4, minHeight: 44 },
  text: { fontSize: 14, lineHeight: 21, color: colors.text },
  facts: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  fact: { flexDirection: 'row', gap: spacing.sm },
  bottom: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
});
