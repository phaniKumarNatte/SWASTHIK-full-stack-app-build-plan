import type { ReactElement } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, View } from 'react-native';
import type { usePaged } from '../api/hooks';
import { useI18n } from '../i18n';
import { colors, spacing } from '../theme';
import { Button, ErrorState, Loading } from './ui';

/** Every list screen's loading, error, empty, refresh and load-more behaviour. */
export function PagedList<T extends { id: string }>({
  query,
  renderItem,
  empty,
  header,
}: {
  query: ReturnType<typeof usePaged<T>>;
  renderItem: (item: T) => ReactElement;
  empty: ReactElement;
  header?: ReactElement;
}) {
  const { t } = useI18n();
  const placeholder = query.isLoading ? (
    <Loading />
  ) : query.error ? (
    <ErrorState error={query.error} onRetry={() => void query.reload()} />
  ) : (
    empty
  );
  return (
    <FlatList
      data={query.items}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => renderItem(item)}
      {...(header && { ListHeaderComponent: header })}
      ListEmptyComponent={placeholder}
      ListFooterComponent={
        query.hasMore ? (
          query.moreError ? (
            <Button variant="text" title={t('retry')} onPress={() => void query.loadMore()} />
          ) : (
            <ActivityIndicator color={colors.primary} style={{ margin: spacing.lg }} />
          )
        ) : (
          <View style={{ height: spacing.xl }} />
        )
      }
      onEndReached={() => {
        if (!query.moreError) void query.loadMore();
      }}
      onEndReachedThreshold={0.6}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ flexGrow: 1, paddingTop: spacing.sm }}
      refreshControl={
        <RefreshControl
          refreshing={query.isRefreshing}
          onRefresh={() => void query.reload()}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    />
  );
}
