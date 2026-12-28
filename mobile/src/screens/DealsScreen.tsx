import { useNavigation } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api } from '../api/client';
import { usePaged } from '../api/hooks';
import type { OfferFilter, OfferSummary, Page } from '../api/types';
import { OfferCard } from '../components/cards';
import { LocationSheet } from '../components/LocationSheet';
import { PagedList } from '../components/PagedList';
import { Chip, ChipRow, EmptyState, Header, IconButton } from '../components/ui';
import { originOf, useLocation } from '../context/location';
import { type TextKey, useI18n } from '../i18n';
import type { TabParams } from '../navigation/types';
import { colors } from '../theme';

const FILTERS: { value: OfferFilter; label: TextKey }[] = [
  { value: 'all', label: 'allDeals' },
  { value: 'nearby', label: 'nearby' },
  { value: 'ending_soon', label: 'endingSoon' },
  { value: 'popular', label: 'popular' },
];

export function DealsScreen({ route }: BottomTabScreenProps<TabParams, 'Deals'>) {
  const { t } = useI18n();
  const navigation = useNavigation();
  const { place } = useLocation();
  const [filter, setFilter] = useState<OfferFilter>(route.params?.filter ?? 'all');
  const [isChoosingPlace, setChoosingPlace] = useState(false);
  const origin = originOf(place);
  const needsPlace = filter === 'nearby' && !place;

  const query = usePaged<OfferSummary>(
    needsPlace ? null : `deals:${filter}:${JSON.stringify(origin)}`,
    (cursor) => api.get<Page<OfferSummary>>('/offers', { ...origin, filter, cursor }),
  );

  return (
    <View style={styles.screen}>
      <Header
        title={t('deals')}
        right={
          <IconButton
            name="search"
            label={t('search')}
            onPress={() => navigation.navigate('Search', { focus: true })}
          />
        }
      />
      <ChipRow>
        {FILTERS.map(({ value, label }) => (
          <Chip
            key={value}
            label={t(label)}
            selected={value === filter}
            onPress={() => setFilter(value)}
          />
        ))}
      </ChipRow>
      {needsPlace ? (
        <EmptyState
          icon="location-outline"
          title={t('chooseLocation')}
          action={{ label: t('chooseLocation'), onPress: () => setChoosingPlace(true) }}
        />
      ) : (
        <PagedList
          query={query}
          renderItem={(offer) => <OfferCard offer={offer} />}
          empty={
            <EmptyState
              icon="pricetags-outline"
              title={t('noDealsHere')}
              body={t('noDealsHereBody')}
            />
          }
        />
      )}
      <LocationSheet visible={isChoosingPlace} onClose={() => setChoosingPlace(false)} />
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.background } });
