import { useIsFocused, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../api/client';
import { useQuery } from '../api/hooks';
import type { Banner, OfferSummary, Page } from '../api/types';
import { CompactOfferCard } from '../components/cards';
import { CategoryTile, TileGrid } from '../components/CategoryTile';
import { categoryLook } from '../components/category';
import { LocationSheet } from '../components/LocationSheet';
import { Picture } from '../components/Picture';
import { EmptyState, ErrorState, Icon, IconButton, Loading, SectionHeader } from '../components/ui';
import { useCatalog } from '../context/catalog';
import { originOf, useLocation } from '../context/location';
import { useUnread } from '../context/unread';
import { useI18n } from '../i18n';
import { useRequireLogin } from '../navigation/hooks';
import { colors, radius, spacing } from '../theme';

const BANNER_MS = 5000;
/** Two rows of four: All, six categories, More. */
const HOME_CATEGORIES = 6;

export function HomeScreen() {
  const { t, categoryName } = useI18n();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const catalog = useCatalog();
  const { place } = useLocation();
  const { count } = useUnread();
  const requireLogin = useRequireLogin();
  const [isChoosingPlace, setChoosingPlace] = useState(false);
  const origin = originOf(place);
  const placeKey = place ? `${place.latitude},${place.longitude}` : 'anywhere';

  const banners = useQuery('banners', () => api.get<Banner[]>('/banners'));
  const deals = useQuery(`home:${placeKey}`, () =>
    api.get<Page<OfferSummary>>('/offers', {
      ...origin,
      filter: place ? 'nearby' : 'popular',
      limit: 10,
    }),
  );
  const topLevel = catalog.categories.filter((category) => !category.parentSlug);

  const refresh = () => {
    void banners.reload();
    void deals.reload();
    if (topLevel.length === 0) void catalog.reload();
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.top, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('changeLocation')}: ${place?.name ?? t('chooseLocation')}`}
          onPress={() => setChoosingPlace(true)}
          style={styles.place}
        >
          <Icon name="location" color={colors.primary} />
          <Text style={styles.placeName} numberOfLines={1}>
            {place ? (place.name ?? t('currentLocation')) : t('chooseLocation')}
          </Text>
          <Icon name="chevron-down" size={16} />
        </Pressable>
        <View>
          <IconButton
            name="notifications-outline"
            label={count > 0 ? t('unreadNotifications', { n: count }) : t('notifications')}
            onPress={() => {
              if (requireLogin()) navigation.navigate('Notifications');
            }}
          />
          {count > 0 && (
            <View style={styles.count} pointerEvents="none">
              <Text style={styles.countText}>{count > 99 ? '99+' : count}</Text>
            </View>
          )}
        </View>
      </View>
      <ScrollView
        contentContainerStyle={{ paddingBottom: spacing.xl }}
        refreshControl={
          <RefreshControl
            refreshing={deals.isRefreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={styles.search}>
          <Pressable
            accessibilityRole="search"
            accessibilityLabel={t('searchPlaceholder')}
            onPress={() => navigation.navigate('Search', { focus: true })}
            style={styles.searchText}
          >
            <Icon name="search" size={20} color={colors.textMuted} />
            <Text style={{ color: colors.textMuted, flex: 1 }} numberOfLines={1}>
              {t('searchPlaceholder')}
            </Text>
          </Pressable>
          <IconButton
            name="options-outline"
            label={t('filters')}
            color={colors.primary}
            onPress={() => navigation.navigate('Search', { openFilters: true })}
          />
        </View>
        {!!banners.data?.length && <Banners banners={banners.data} />}
        {topLevel.length > 0 && (
          <TileGrid>
            <CategoryTile
              label={t('all')}
              look={{ icon: 'view-grid', color: colors.primary, background: colors.primarySoft }}
              onPress={() => navigation.navigate('Search', {})}
            />
            {topLevel.slice(0, HOME_CATEGORIES).map((category) => (
              <CategoryTile
                key={category.slug}
                label={categoryName(category)}
                look={categoryLook(category.icon)}
                onPress={() => navigation.navigate('Search', { category: category.slug })}
              />
            ))}
            <CategoryTile
              label={t('more')}
              look={{ icon: 'dots-horizontal', color: colors.text, background: colors.surface }}
              onPress={() => navigation.navigate('Categories')}
            />
          </TileGrid>
        )}
        <SectionHeader
          title={t('topDeals')}
          onSeeAll={() => navigation.navigate('Tabs', { screen: 'Deals' })}
        />
        {deals.isLoading ? (
          <Loading />
        ) : deals.error && !deals.data ? (
          <ErrorState error={deals.error} onRetry={refresh} />
        ) : deals.data?.items.length ? (
          <FlatList
            horizontal
            data={deals.data.items}
            keyExtractor={(offer) => offer.id}
            renderItem={({ item }) => <CompactOfferCard offer={item} />}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.deals}
          />
        ) : (
          <EmptyState
            icon="pricetags-outline"
            title={t('noDealsHere')}
            body={t('noDealsHereBody')}
            action={{ label: t('changeLocation'), onPress: () => setChoosingPlace(true) }}
          />
        )}
      </ScrollView>
      <LocationSheet visible={isChoosingPlace} onClose={() => setChoosingPlace(false)} />
    </View>
  );
}

function Banners({ banners }: { banners: Banner[] }) {
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const isFocused = useIsFocused();
  const [index, setIndex] = useState(0);
  const [isDragging, setDragging] = useState(false);
  const list = useRef<FlatList<Banner>>(null);

  useEffect(() => {
    if (!isFocused || isDragging || banners.length < 2) return;
    const timer = setTimeout(() => {
      const next = (index + 1) % banners.length;
      list.current?.scrollToOffset({ offset: next * width });
      setIndex(next);
    }, BANNER_MS);
    return () => clearTimeout(timer);
  }, [index, isFocused, isDragging, banners.length, width]);

  const open = (banner: Banner) => {
    if (banner.offerId) navigation.navigate('OfferDetails', { id: banner.offerId });
    else
      navigation.navigate('Search', banner.categorySlug ? { category: banner.categorySlug } : {});
  };

  return (
    <View style={{ marginBottom: spacing.sm }}>
      <FlatList
        ref={list}
        horizontal
        pagingEnabled
        data={banners}
        keyExtractor={(banner) => banner.id}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={() => setDragging(true)}
        onScrollEndDrag={() => setDragging(false)}
        onMomentumScrollEnd={(event) =>
          setIndex(Math.round(event.nativeEvent.contentOffset.x / width))
        }
        renderItem={({ item }) => (
          <View style={{ width, paddingHorizontal: spacing.lg }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.title}. ${item.ctaLabel}`}
              onPress={() => open(item)}
              style={styles.banner}
            >
              {item.imageUrl && <Picture uri={item.imageUrl} style={StyleSheet.absoluteFill} />}
              <LinearGradient
                colors={
                  item.imageUrl
                    ? ['rgba(15,23,42,0.8)', 'rgba(15,23,42,0.25)']
                    : [colors.primary, colors.primaryDark]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.bannerBody}
              >
                <Text style={styles.bannerTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                {item.subtitle && (
                  <Text style={styles.bannerSubtitle} numberOfLines={2}>
                    {item.subtitle}
                  </Text>
                )}
                <Text style={styles.cta}>{item.ctaLabel}</Text>
              </LinearGradient>
            </Pressable>
          </View>
        )}
      />
      {banners.length > 1 && (
        <View style={styles.dots}>
          {banners.map((banner, i) => (
            <View key={banner.id} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
  },
  place: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    flexShrink: 1,
  },
  placeName: { fontSize: 16, fontWeight: '700', color: colors.text, flexShrink: 1 },
  count: {
    position: 'absolute',
    top: 4,
    right: 2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: spacing.lg,
    marginTop: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchText: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.md,
    minHeight: 46,
  },
  banner: { height: 156, borderRadius: radius.lg, overflow: 'hidden' },
  bannerBody: { flex: 1, padding: spacing.lg, justifyContent: 'center', gap: 6 },
  bannerTitle: { color: colors.white, fontSize: 20, fontWeight: '800' },
  bannerSubtitle: { color: colors.white, fontSize: 14 },
  cta: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: colors.white,
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: spacing.sm },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border },
  dotActive: { width: 18, backgroundColor: colors.primary },
  deals: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, gap: spacing.md },
});
