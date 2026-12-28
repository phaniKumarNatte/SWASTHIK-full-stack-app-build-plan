import { ScrollView, StyleSheet, View } from 'react-native';
import { CategoryTile, TileGrid } from '../components/CategoryTile';
import { categoryLook } from '../components/category';
import { EmptyState, Header, Loading } from '../components/ui';
import { useCatalog } from '../context/catalog';
import { useI18n } from '../i18n';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

export function CategoriesScreen({ navigation }: ScreenProps<'Categories'>) {
  const { t, categoryName } = useI18n();
  const { categories, isLoading, reload } = useCatalog();
  return (
    <View style={styles.screen}>
      <Header title={t('allCategories')} onBack={navigation.goBack} />
      {isLoading ? (
        <Loading />
      ) : categories.length === 0 ? (
        <EmptyState
          icon="cloud-offline-outline"
          title={t('unknownError')}
          action={{ label: t('retry'), onPress: () => void reload() }}
        />
      ) : (
        <ScrollView>
          <TileGrid>
            {categories.map((category) => (
              <CategoryTile
                key={category.slug}
                shape="card"
                label={categoryName(category)}
                look={categoryLook(category.icon)}
                onPress={() => navigation.navigate('Search', { category: category.slug })}
              />
            ))}
          </TileGrid>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.background } });
