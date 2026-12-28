import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { api, toApiError } from '../api/client';
import { usePaged } from '../api/hooks';
import type { AppNotification, Page } from '../api/types';
import { PagedList } from '../components/PagedList';
import { EmptyState, Header, Icon, IconButton, type IconName } from '../components/ui';
import { useToast } from '../context/toast';
import { useUnread } from '../context/unread';
import { useI18n } from '../i18n';
import { openTarget } from '../navigation/targets';
import type { ScreenProps } from '../navigation/types';
import { colors, spacing } from '../theme';

const ICONS: Record<AppNotification['type'], IconName> = {
  new_deal: 'pricetag-outline',
  offer_expiring: 'time-outline',
  medical_camp: 'medkit-outline',
  saved_store_update: 'storefront-outline',
  announcement: 'megaphone-outline',
  account: 'person-outline',
};

export function NotificationsScreen({ navigation }: ScreenProps<'Notifications'>) {
  const { t, errorText } = useI18n();
  const toast = useToast();
  const { count, refresh } = useUnread();
  const [read, setRead] = useState<ReadonlySet<string>>(new Set());
  const query = usePaged<AppNotification>('notifications', (cursor) =>
    api.get<Page<AppNotification>>('/notifications', { cursor }),
  );

  const open = (item: AppNotification) => {
    if (!item.isRead && !read.has(item.id)) {
      setRead(new Set(read).add(item.id));
      // Not worth interrupting for: it stays unread and can be tapped again.
      api.post(`/notifications/${item.id}/read`).then(refresh, () => undefined);
    }
    openTarget(item.target);
  };
  const markAll = async () => {
    try {
      await api.post('/notifications/read-all');
      refresh();
      await query.reload();
    } catch (err) {
      toast(errorText(toApiError(err)));
    }
  };

  return (
    <View style={styles.screen}>
      <Header
        title={t('notifications')}
        onBack={navigation.goBack}
        right={
          count > 0 && (
            <IconButton
              name="checkmark-done"
              label={t('markAllRead')}
              color={colors.primary}
              onPress={() => void markAll()}
            />
          )
        }
      />
      <PagedList
        query={query}
        empty={
          <EmptyState
            icon="notifications-outline"
            title={t('noNotifications')}
            body={t('noNotificationsBody')}
          />
        }
        renderItem={(item) => (
          <Row item={item} isRead={item.isRead || read.has(item.id)} onPress={() => open(item)} />
        )}
      />
    </View>
  );
}

function Row({
  item,
  isRead,
  onPress,
}: {
  item: AppNotification;
  isRead: boolean;
  onPress: () => void;
}) {
  const { formatDateTime } = useI18n();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.row, !isRead && { backgroundColor: colors.primarySoft }]}
    >
      <Icon name={ICONS[item.type]} color={colors.primary} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.title, !isRead && { fontWeight: '700' }]}>{item.title}</Text>
        <Text style={styles.body}>{item.body}</Text>
        <Text style={styles.time}>{formatDateTime(item.createdAt)}</Text>
      </View>
      {!isRead && <View style={styles.dot} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontSize: 15, fontWeight: '500', color: colors.text },
  body: { fontSize: 14, lineHeight: 20, color: colors.text },
  time: { fontSize: 12, color: colors.textMuted },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.primary, marginTop: 6 },
});
