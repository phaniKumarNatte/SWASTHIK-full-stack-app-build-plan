import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../api/client';
import { usePaged, useQuery } from '../api/hooks';
import type { BusinessDetail, OfferSummary, Page } from '../api/types';
import { OfferCard } from '../components/cards';
import { HeartButton } from '../components/HeartButton';
import { PhotoStrip } from '../components/PhotoStrip';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Header,
  IconButton,
  Loading,
} from '../components/ui';
import { originOf, useLocation } from '../context/location';
import { useToast } from '../context/toast';
import { useI18n } from '../i18n';
import { useRequireLogin } from '../navigation/hooks';
import type { ScreenProps } from '../navigation/types';
import { colors, radius, spacing } from '../theme';
import { callPhone, openDirections, openWebPage } from '../utils/links';

const WEEK = [1, 2, 3, 4, 5, 6, 0];

export function BusinessDetailsScreen({ navigation, route }: ScreenProps<'BusinessDetails'>) {
  const { t, dayName, formatTime } = useI18n();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const requireLogin = useRequireLogin();
  const { place } = useLocation();
  const { id } = route.params;
  const origin = originOf(place);
  const key = `${id}:${JSON.stringify(origin)}`;
  const query = useQuery(`business:${key}`, () =>
    api.get<BusinessDetail>(`/businesses/${id}`, origin),
  );
  const offers = usePaged<OfferSummary>(`business-offers:${key}`, (cursor) =>
    api.get<Page<OfferSummary>>('/offers', { ...origin, businessId: id, cursor }),
  );
  const business = query.data;

  if (!business) {
    return (
      <View style={styles.screen}>
        <Header title={t('stores')} onBack={navigation.goBack} />
        {query.isLoading ? (
          <Loading />
        ) : (
          query.error && <ErrorState error={query.error} onRetry={() => void query.reload()} />
        )}
      </View>
    );
  }

  const report = (work: Promise<boolean>) =>
    void work.then((ok) => {
      if (!ok) toast(t('cannotOpen'));
    });
  const time = (value: string) => formatTime(`2023-01-01T${value}:00+05:30`);
  const hoursOn = (day: number) =>
    business.hours
      .filter((slot) => slot.dayOfWeek === day)
      .map((slot) => `${time(slot.opensAt)} – ${time(slot.closesAt)}`)
      .join(', ') || t('closed');
  const { website } = business;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}>
        <View>
          <PhotoStrip
            urls={[
              ...(business.coverUrl ? [business.coverUrl] : []),
              ...business.images.map((image) => image.url),
            ]}
            categorySlug={business.categorySlug}
            label={business.name}
          />
          <View style={[styles.overlay, { top: insets.top + spacing.sm }]}>
            <IconButton
              name="chevron-back"
              label={t('back')}
              onPress={navigation.goBack}
              style={styles.round}
            />
            <HeartButton kind="businesses" item={business} overlay />
          </View>
        </View>
        <View style={styles.body}>
          <Text style={styles.title} accessibilityRole="header">
            {business.name}
          </Text>
          <View style={styles.inline}>
            {business.isOpen !== null && (
              <Badge
                label={t(business.isOpen ? 'openNow' : 'closedNow')}
                tone={business.isOpen ? 'success' : 'neutral'}
              />
            )}
            {business.distanceKm !== null && (
              <Text style={styles.muted}>{t('km', { n: business.distanceKm })}</Text>
            )}
          </View>
          <Text style={styles.muted}>{business.address}</Text>
          {business.description && <Text style={styles.text}>{business.description}</Text>}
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
          </View>
          {website && (
            <Text
              style={styles.link}
              accessibilityRole="link"
              numberOfLines={1}
              onPress={() => report(openWebPage(website))}
            >
              {website}
            </Text>
          )}
          <Button
            variant="outline"
            icon="chatbubble-ellipses-outline"
            title={t('askBusiness')}
            onPress={() => {
              if (requireLogin())
                navigation.navigate('NewEnquiry', {
                  businessId: business.id,
                  businessName: business.name,
                });
            }}
          />
          {business.hours.length > 0 && (
            <View style={styles.hours}>
              <Text style={styles.heading}>{t('openingHours')}</Text>
              {WEEK.map((day) => (
                <View key={day} style={styles.day}>
                  <Text style={styles.text}>{dayName(day)}</Text>
                  <Text style={[styles.muted, { flexShrink: 1, textAlign: 'right' }]}>
                    {hoursOn(day)}
                  </Text>
                </View>
              ))}
            </View>
          )}
          <Text style={styles.heading}>{t('currentOffers')}</Text>
        </View>
        {offers.isLoading ? (
          <Loading />
        ) : offers.error && !offers.items.length ? (
          <ErrorState error={offers.error} onRetry={() => void offers.reload()} />
        ) : offers.items.length === 0 ? (
          <EmptyState icon="pricetags-outline" title={t('noDealsHere')} />
        ) : (
          offers.items.map((offer) => <OfferCard key={offer.id} offer={offer} />)
        )}
        {offers.hasMore && (
          <Button variant="text" title={t('more')} onPress={() => void offers.loadMore()} />
        )}
      </ScrollView>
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
  heading: { fontSize: 16, fontWeight: '700', color: colors.text },
  inline: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  action: { flex: 1, minHeight: 44 },
  text: { fontSize: 14, lineHeight: 21, color: colors.text },
  muted: { fontSize: 14, lineHeight: 21, color: colors.textMuted },
  link: { color: colors.link, fontSize: 14, paddingVertical: 4 },
  hours: {
    gap: 6,
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  day: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
});
