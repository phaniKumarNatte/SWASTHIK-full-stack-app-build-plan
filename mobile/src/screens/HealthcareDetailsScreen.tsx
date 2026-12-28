import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../api/client';
import { useQuery } from '../api/hooks';
import type { HealthcareEvent } from '../api/types';
import { Picture } from '../components/Picture';
import { Badge, Button, ErrorState, Header, Loading } from '../components/ui';
import { originOf, useLocation } from '../context/location';
import { useToast } from '../context/toast';
import { useI18n } from '../i18n';
import type { ScreenProps } from '../navigation/types';
import { colors, radius, spacing } from '../theme';
import { callPhone, openDirections } from '../utils/links';

export function HealthcareDetailsScreen({ navigation, route }: ScreenProps<'HealthcareDetails'>) {
  const { t } = useI18n();
  const { place } = useLocation();
  const { id } = route.params;
  const query = useQuery(`event:${id}`, () =>
    api.get<HealthcareEvent>(`/healthcare-events/${id}`, originOf(place)),
  );
  return (
    <View style={styles.screen}>
      <Header title={t('healthcare')} onBack={navigation.goBack} />
      {query.data ? (
        <Details event={query.data} />
      ) : query.isLoading ? (
        <Loading />
      ) : (
        query.error && <ErrorState error={query.error} onRetry={() => void query.reload()} />
      )}
    </View>
  );
}

function Details({ event }: { event: HealthcareEvent }) {
  const { t, formatDateTime } = useI18n();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const report = (work: Promise<boolean>) =>
    void work.then((ok) => {
      if (!ok) toast(t('cannotOpen'));
    });
  const { contactPhone } = event;
  const facts = [
    { label: t('organizer'), value: event.organizerName },
    { label: t('doctor'), value: event.doctorName },
    {
      label: t('when'),
      value: `${formatDateTime(event.startsAt)} – ${formatDateTime(event.endsAt)}`,
    },
    { label: t('where'), value: event.address },
    { label: t('about'), value: event.description },
  ].filter((fact) => fact.value);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}>
      <Picture
        uri={event.imageUrl}
        categorySlug="healthcare"
        label={event.title}
        iconSize={80}
        style={{ height: 200 }}
      />
      <View style={styles.body}>
        <View style={styles.inline}>
          {event.isFree && <Badge label={t('free')} tone="success" />}
          <Badge
            label={t(event.eventType === 'medical_camp' ? 'medicalCamp' : 'opSchedule')}
            tone="neutral"
          />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          {event.title}
        </Text>
        {event.status === 'cancelled' && (
          <Text style={styles.cancelled}>{t('cancelledEvent')}</Text>
        )}
        {facts.map((fact) => (
          <View key={fact.label}>
            <Text style={styles.label}>{fact.label}</Text>
            <Text style={styles.text}>{fact.value}</Text>
          </View>
        ))}
        <Button
          icon="navigate-outline"
          title={t('getDirections')}
          onPress={() => report(openDirections(event.latitude, event.longitude))}
        />
        {contactPhone && (
          <Button
            variant="outline"
            icon="call-outline"
            title={t('call')}
            onPress={() => report(callPhone(contactPhone))}
          />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  body: { padding: spacing.lg, gap: spacing.lg },
  inline: { flexDirection: 'row', gap: spacing.sm },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  label: { fontSize: 13, color: colors.textMuted, marginBottom: 2 },
  text: { fontSize: 15, lineHeight: 22, color: colors.text },
  cancelled: {
    padding: spacing.md,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: colors.warningSoft,
    color: colors.warningText,
    fontWeight: '600',
  },
});
