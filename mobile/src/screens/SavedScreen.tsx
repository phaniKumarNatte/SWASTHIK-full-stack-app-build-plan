import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { api } from '../api/client';
import { usePaged } from '../api/hooks';
import type { BusinessSummary, OfferSummary, Page } from '../api/types';
import { BusinessCard, OfferCard } from '../components/cards';
import { PagedList } from '../components/PagedList';
import { EmptyState, Header, SegmentedTabs } from '../components/ui';
import { useAuth } from '../context/auth';
import { originOf, useLocation } from '../context/location';
import { useSavedChanges } from '../context/saved';
import { useI18n } from '../i18n';
import type { TabParams } from '../navigation/types';
import { colors, spacing } from '../theme';

export function SavedScreen({ route, navigation: tabs }: BottomTabScreenProps<TabParams, 'Saved'>) {
  const { t } = useI18n();
  const { user } = useAuth();
  const navigation = useNavigation();
  const tab = route.params?.tab ?? 'offers';

  return (
    <View style={styles.screen}>
      <Header title={t('saved')} />
      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
        <SegmentedTabs
          options={[
            { value: 'offers', label: t('offers') },
            { value: 'stores', label: t('stores') },
          ]}
          value={tab}
          onChange={(next) => tabs.setParams({ tab: next })}
        />
      </View>
      {!user ? (
        <EmptyState
          icon="heart-outline"
          title={t('loginNeeded')}
          body={t('guestBody')}
          action={{ label: t('logIn'), onPress: () => navigation.navigate('Login') }}
        />
      ) : tab === 'offers' ? (
        <SavedOffers onExplore={() => tabs.navigate('Deals')} />
      ) : (
        <SavedStores onExplore={() => navigation.navigate('Stores')} />
      )}
    </View>
  );
}

/** Loads a saved list again whenever a heart was tapped elsewhere. */
function useSavedList<T extends { id: string }>(kind: 'offers' | 'businesses') {
  const { place } = useLocation();
  const { version } = useSavedChanges();
  const origin = originOf(place);
  const query = usePaged<T>(`saved:${kind}:${JSON.stringify(origin)}`, (cursor) =>
    api.get<Page<T>>(`/saved/${kind}`, { ...origin, cursor }),
  );
  const { reload } = query;
  useEffect(() => {
    if (version > 0) void reload();
  }, [version, reload]);
  return query;
}

function SavedOffers({ onExplore }: { onExplore: () => void }) {
  const { t } = useI18n();
  return (
    <PagedList
      query={useSavedList<OfferSummary>('offers')}
      renderItem={(offer) => <OfferCard offer={offer} showExpiry />}
      empty={
        <EmptyState
          icon="heart-outline"
          title={t('noSavedDeals')}
          body={t('noSavedDealsBody')}
          action={{ label: t('exploreDeals'), onPress: onExplore }}
        />
      }
    />
  );
}

function SavedStores({ onExplore }: { onExplore: () => void }) {
  const { t } = useI18n();
  return (
    <PagedList
      query={useSavedList<BusinessSummary>('businesses')}
      renderItem={(business) => <BusinessCard business={business} />}
      empty={
        <EmptyState
          icon="storefront-outline"
          title={t('noSavedStores')}
          body={t('noSavedStoresBody')}
          action={{ label: t('exploreStores'), onPress: onExplore }}
        />
      }
    />
  );
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.background } });
