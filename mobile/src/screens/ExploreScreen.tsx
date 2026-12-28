import { useNavigation } from '@react-navigation/native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { api } from '../api/client';
import { useQuery } from '../api/hooks';
import type { HealthcareEvent, Page } from '../api/types';
import { HealthcareCard } from '../components/cards';
import { CategoryTile, TileGrid } from '../components/CategoryTile';
import { categoryLook } from '../components/category';
import {
  Chip,
  ChipRow,
  EmptyState,
  ErrorState,
  Header,
  IconButton,
  Loading,
  SectionHeader,
} from '../components/ui';
import { useCatalog } from '../context/catalog';
import { originOf, useLocation } from '../context/location';
import { useI18n } from '../i18n';
import { colors, spacing } from '../theme';

/** Three rows of four, where the last tile is More. */
const EXPLORE_CATEGORIES = 11;

export function ExploreScreen() {
  const { t, categoryName } = useI18n();
  const navigation = useNavigation();
  const { categories, isLoading, reload } = useCatalog();
  const { place } = useLocation();
  const origin = originOf(place);
  const events = useQuery(`explore:${JSON.stringify(origin)}`, () =>
    api.get<Page<HealthcareEvent>>('/healthcare-events', { ...origin, limit: 3 }),
  );

  return (
    <View style={styles.screen}>
      <Header
        title={t('explore')}
        right={
          <IconButton
            name="search"
            label={t('search')}
            onPress={() => navigation.navigate('Search', { focus: true })}
          />
        }
      />
      <ChipRow>
        <Chip
          label={t('nearMe')}
          selected={false}
          onPress={() => navigation.navigate('Search', { filter: 'nearby' })}
        />
        <Chip label={t('stores')} selected={false} onPress={() => navigation.navigate('Stores')} />
        <Chip
          label={t('healthcare')}
          selected={false}
          onPress={() => navigation.navigate('HealthcareList')}
        />
        <Chip
          label={t('restaurants')}
          selected={false}
          onPress={() => navigation.navigate('Stores', { category: 'restaurants' })}
        />
      </ChipRow>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl }}>
        <SectionHeader
          title={t('popularCategories')}
          onSeeAll={() => navigation.navigate('Categories')}
        />
        {isLoading ? (
          <Loading />
        ) : categories.length === 0 ? (
          <EmptyState
            icon="cloud-offline-outline"
            title={t('unknownError')}
            action={{ label: t('retry'), onPress: () => void reload() }}
          />
        ) : (
          <TileGrid>
            {categories.slice(0, EXPLORE_CATEGORIES).map((category) => (
              <CategoryTile
                key={category.slug}
                shape="card"
                label={categoryName(category)}
                look={categoryLook(category.icon)}
                onPress={() => navigation.navigate('Search', { category: category.slug })}
              />
            ))}
            <CategoryTile
              shape="card"
              label={t('more')}
              look={{ icon: 'dots-horizontal', color: colors.text, background: colors.surface }}
              onPress={() => navigation.navigate('Categories')}
            />
          </TileGrid>
        )}
        <SectionHeader
          title={t('healthcareNearYou')}
          onSeeAll={() => navigation.navigate('HealthcareList')}
        />
        {events.isLoading ? (
          <Loading />
        ) : events.error && !events.data ? (
          <ErrorState error={events.error} onRetry={() => void events.reload()} />
        ) : events.data?.items.length ? (
          events.data.items.map((event) => <HealthcareCard key={event.id} event={event} />)
        ) : (
          <EmptyState icon="medkit-outline" title={t('noCamps')} body={t('noCampsBody')} />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.background } });
