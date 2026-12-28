import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api } from '../api/client';
import { usePaged } from '../api/hooks';
import type { BusinessSummary, Page } from '../api/types';
import { BusinessCard } from '../components/cards';
import { PagedList } from '../components/PagedList';
import { SearchBox } from '../components/SearchBox';
import { Chip, ChipRow, EmptyState, Header } from '../components/ui';
import { useCatalog } from '../context/catalog';
import { originOf, useLocation } from '../context/location';
import { useI18n } from '../i18n';
import type { ScreenProps } from '../navigation/types';
import { colors, spacing } from '../theme';
import { useDebounced } from '../utils/useDebounced';

export function StoresScreen({ navigation, route }: ScreenProps<'Stores'>) {
  const { t, categoryName } = useI18n();
  const { categories } = useCatalog();
  const { place } = useLocation();
  const [text, setText] = useState('');
  const [category, setCategory] = useState<string | null>(route.params?.category ?? null);
  const q = useDebounced(text.trim(), 350);
  const params = { ...originOf(place), ...(category && { category }), ...(q && { q }) };
  const query = usePaged<BusinessSummary>(`stores:${JSON.stringify(params)}`, (cursor) =>
    api.get<Page<BusinessSummary>>('/businesses', { ...params, cursor }),
  );
  return (
    <View style={styles.screen}>
      <Header title={t('stores')} onBack={navigation.goBack} />
      <View style={{ flexDirection: 'row', paddingHorizontal: spacing.lg }}>
        <SearchBox value={text} onChange={setText} placeholder={t('searchStores')} />
      </View>
      <ChipRow>
        <Chip label={t('all')} selected={!category} onPress={() => setCategory(null)} />
        {categories.map((item) => (
          <Chip
            key={item.slug}
            label={categoryName(item)}
            selected={item.slug === category}
            onPress={() => setCategory(item.slug)}
          />
        ))}
      </ChipRow>
      <PagedList
        query={query}
        renderItem={(business) => <BusinessCard business={business} />}
        empty={
          <EmptyState icon="storefront-outline" title={t('noResults')} body={t('noResultsBody')} />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.background } });
