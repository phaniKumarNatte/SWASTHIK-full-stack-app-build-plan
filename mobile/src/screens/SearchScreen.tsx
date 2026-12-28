import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../api/client';
import { usePaged } from '../api/hooks';
import type { OfferFilter, OfferSummary, Page } from '../api/types';
import { OfferCard } from '../components/cards';
import { LocationSheet } from '../components/LocationSheet';
import { PagedList } from '../components/PagedList';
import { SearchBox } from '../components/SearchBox';
import { Button, Chip, EmptyState, IconButton, Sheet } from '../components/ui';
import { useCatalog } from '../context/catalog';
import { originOf, useLocation } from '../context/location';
import { type TextKey, useI18n } from '../i18n';
import type { ScreenProps } from '../navigation/types';
import { colors, spacing } from '../theme';
import { useDebounced } from '../utils/useDebounced';

interface Filters {
  category: string | null;
  sort: OfferFilter;
  radiusKm: number | null;
}

const SORTS: { value: OfferFilter; label: TextKey }[] = [
  { value: 'all', label: 'allDeals' },
  { value: 'nearby', label: 'nearby' },
  { value: 'ending_soon', label: 'endingSoon' },
  { value: 'popular', label: 'popular' },
];
const DISTANCES = [2, 5, 10, 25];

export function SearchScreen({ navigation, route }: ScreenProps<'Search'>) {
  const { t, categoryName } = useI18n();
  const insets = useSafeAreaInsets();
  const { findCategory } = useCatalog();
  const { place } = useLocation();
  const [text, setText] = useState('');
  const q = useDebounced(text.trim(), 350);
  const [filters, setFilters] = useState<Filters>({
    category: route.params.category ?? null,
    sort: route.params.filter ?? 'all',
    radiusKm: null,
  });
  const [isFiltering, setFiltering] = useState(!!route.params.openFilters);
  const [isChoosingPlace, setChoosingPlace] = useState(false);
  const origin = originOf(place);
  const needsPlace = !place && (filters.sort === 'nearby' || filters.radiusKm !== null);

  const params = {
    ...origin,
    filter: filters.sort,
    ...(filters.category && { category: filters.category }),
    ...(filters.radiusKm && { radiusKm: filters.radiusKm }),
    ...(q && { q }),
  };
  const query = usePaged<OfferSummary>(
    needsPlace ? null : `search:${JSON.stringify(params)}`,
    (cursor) => api.get<Page<OfferSummary>>('/offers', { ...params, cursor }),
  );

  const category = filters.category ? findCategory(filters.category) : undefined;
  const active = [
    category && {
      label: categoryName(category),
      clear: () => setFilters({ ...filters, category: null }),
    },
    filters.sort !== 'all' && {
      label: t(SORTS.find((sort) => sort.value === filters.sort)?.label ?? 'allDeals'),
      clear: () => setFilters({ ...filters, sort: 'all' }),
    },
    filters.radiusKm && {
      label: t('withinKm', { n: filters.radiusKm }),
      clear: () => setFilters({ ...filters, radiusKm: null }),
    },
  ].filter((item) => !!item);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.top}>
        <IconButton name="chevron-back" label={t('back')} onPress={navigation.goBack} />
        <SearchBox
          value={text}
          onChange={setText}
          placeholder={t('searchPlaceholder')}
          autoFocus={!!route.params.focus}
        />
        <IconButton
          name="options-outline"
          label={t('filters')}
          color={active.length ? colors.primary : colors.text}
          onPress={() => setFiltering(true)}
        />
      </View>
      {active.length > 0 && (
        <View style={styles.active}>
          {active.map((item) => (
            <Chip key={item.label} label={`${item.label}  ✕`} selected onPress={item.clear} />
          ))}
        </View>
      )}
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
          empty={<EmptyState icon="search" title={t('noResults')} body={t('noResultsBody')} />}
        />
      )}
      {isFiltering && (
        <FilterSheet
          initial={filters}
          onApply={(next) => {
            setFilters(next);
            setFiltering(false);
          }}
          onClose={() => setFiltering(false)}
        />
      )}
      <LocationSheet visible={isChoosingPlace} onClose={() => setChoosingPlace(false)} />
    </View>
  );
}

function FilterSheet({
  initial,
  onApply,
  onClose,
}: {
  initial: Filters;
  onApply: (filters: Filters) => void;
  onClose: () => void;
}) {
  const { t, categoryName } = useI18n();
  const { categories } = useCatalog();
  const [draft, setDraft] = useState(initial);
  return (
    <Sheet visible title={t('filters')} onClose={onClose}>
      <Text style={styles.heading}>{t('sortBy')}</Text>
      <View style={styles.wrap}>
        {SORTS.map(({ value, label }) => (
          <Chip
            key={value}
            label={t(label)}
            selected={draft.sort === value}
            onPress={() => setDraft({ ...draft, sort: value })}
          />
        ))}
      </View>
      <Text style={styles.heading}>{t('distance')}</Text>
      <View style={styles.wrap}>
        <Chip
          label={t('anyDistance')}
          selected={draft.radiusKm === null}
          onPress={() => setDraft({ ...draft, radiusKm: null })}
        />
        {DISTANCES.map((n) => (
          <Chip
            key={n}
            label={t('withinKm', { n })}
            selected={draft.radiusKm === n}
            onPress={() => setDraft({ ...draft, radiusKm: n })}
          />
        ))}
      </View>
      <Text style={styles.heading}>{t('category')}</Text>
      <View style={styles.wrap}>
        <Chip
          label={t('all')}
          selected={draft.category === null}
          onPress={() => setDraft({ ...draft, category: null })}
        />
        {categories.map((category) => (
          <Chip
            key={category.slug}
            label={categoryName(category)}
            selected={draft.category === category.slug}
            onPress={() => setDraft({ ...draft, category: category.slug })}
          />
        ))}
      </View>
      <View style={styles.actions}>
        <Button
          variant="outline"
          title={t('reset')}
          style={{ flex: 1 }}
          onPress={() => onApply({ category: null, sort: 'all', radiusKm: null })}
        />
        <Button title={t('apply')} style={{ flex: 1 }} onPress={() => onApply(draft)} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  top: { flexDirection: 'row', alignItems: 'center', padding: 4 },
  active: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  heading: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: spacing.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
});
