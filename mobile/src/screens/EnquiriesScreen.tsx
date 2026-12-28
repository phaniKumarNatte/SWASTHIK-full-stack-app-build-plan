import { StyleSheet, Text, View } from 'react-native';
import { api } from '../api/client';
import { usePaged } from '../api/hooks';
import type { Enquiry, Page } from '../api/types';
import { PagedList } from '../components/PagedList';
import { Badge, EmptyState, Header } from '../components/ui';
import { useI18n } from '../i18n';
import type { ScreenProps } from '../navigation/types';
import { colors, radius, spacing } from '../theme';

export function EnquiriesScreen({ navigation }: ScreenProps<'Enquiries'>) {
  const { t, formatDateTime } = useI18n();
  const query = usePaged<Enquiry>('enquiries', (cursor) =>
    api.get<Page<Enquiry>>('/enquiries', { cursor }),
  );
  return (
    <View style={styles.screen}>
      <Header title={t('myEnquiries')} onBack={navigation.goBack} />
      <PagedList
        query={query}
        empty={
          <EmptyState
            icon="chatbubbles-outline"
            title={t('noEnquiries')}
            body={t('noEnquiriesBody')}
            action={{ label: t('exploreStores'), onPress: () => navigation.navigate('Stores') }}
          />
        }
        renderItem={(enquiry) => (
          <View style={styles.card}>
            <Text style={styles.business}>{enquiry.businessName}</Text>
            {enquiry.offerTitle && <Text style={styles.muted}>{enquiry.offerTitle}</Text>}
            <Text style={styles.text}>{enquiry.message}</Text>
            <Text style={styles.muted}>{formatDateTime(enquiry.createdAt)}</Text>
            {enquiry.reply ? (
              <View style={styles.reply}>
                <Text style={styles.replyTitle}>{t('reply')}</Text>
                <Text style={styles.text}>{enquiry.reply}</Text>
              </View>
            ) : (
              enquiry.status === 'open' && <Badge label={t('waitingForReply')} tone="warning" />
            )}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  card: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    padding: spacing.lg,
    gap: 6,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  business: { fontSize: 16, fontWeight: '700', color: colors.text },
  text: { fontSize: 14, lineHeight: 21, color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted },
  reply: { backgroundColor: colors.surface, borderRadius: radius.sm, padding: spacing.md },
  replyTitle: { fontWeight: '700', color: colors.successText, marginBottom: 2 },
});
