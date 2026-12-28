import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { api, toApiError } from '../api/client';
import { useQuery } from '../api/hooks';
import type { Area, SavedLocation } from '../api/types';
import { ListRow } from '../components/ListRow';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Header,
  IconButton,
  Loading,
  Sheet,
} from '../components/ui';
import { useCatalog } from '../context/catalog';
import { useToast } from '../context/toast';
import { useI18n } from '../i18n';
import type { ScreenProps } from '../navigation/types';
import { colors, radius, spacing } from '../theme';

export function SavedLocationsScreen({ navigation }: ScreenProps<'SavedLocations'>) {
  const { t, errorText } = useI18n();
  const toast = useToast();
  const { areas } = useCatalog();
  const query = useQuery('locations', () => api.get<SavedLocation[]>('/me/locations'));
  const [isAdding, setAdding] = useState(false);
  const [isBusy, setBusy] = useState(false);
  const locations = query.data ?? [];

  const change = async (work: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await work();
      await query.reload();
    } catch (err) {
      toast(errorText(toApiError(err)));
    } finally {
      setBusy(false);
    }
  };
  const add = (area: Area) => {
    setAdding(false);
    void change(() =>
      api.post('/me/locations', {
        label: area.name,
        areaSlug: area.slug,
        latitude: area.latitude,
        longitude: area.longitude,
        isDefault: locations.length === 0,
      }),
    );
  };
  const makeDefault = ({ id, ...location }: SavedLocation) =>
    void change(() => api.put(`/me/locations/${id}`, { ...location, isDefault: true }));

  const available = areas.filter(
    (area) => !locations.some((location) => location.areaSlug === area.slug),
  );

  return (
    <View style={styles.screen}>
      <Header title={t('savedLocations')} onBack={navigation.goBack} />
      {query.isLoading ? (
        <Loading />
      ) : query.error && !query.data ? (
        <ErrorState error={query.error} onRetry={() => void query.reload()} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {locations.length === 0 ? (
            <EmptyState
              icon="location-outline"
              title={t('noLocations')}
              body={t('noLocationsBody')}
            />
          ) : (
            <Text style={styles.note}>{t('noLocationsBody')}</Text>
          )}
          {locations.map((location) => (
            <View key={location.id} style={styles.card}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.name}>{location.label}</Text>
                {location.isDefault ? (
                  <Badge label={t('defaultLocation')} tone="success" />
                ) : (
                  <Button
                    compact
                    variant="text"
                    title={t('makeDefault')}
                    disabled={isBusy}
                    style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }}
                    onPress={() => makeDefault(location)}
                  />
                )}
              </View>
              <IconButton
                name="trash-outline"
                label={`${t('remove')}: ${location.label}`}
                color={colors.danger}
                onPress={() => {
                  if (!isBusy) void change(() => api.delete(`/me/locations/${location.id}`));
                }}
              />
            </View>
          ))}
          {available.length > 0 && (
            <Button
              variant="outline"
              icon="add"
              title={t('addLocation')}
              loading={isBusy}
              onPress={() => setAdding(true)}
            />
          )}
        </ScrollView>
      )}
      <Sheet visible={isAdding} title={t('addLocation')} onClose={() => setAdding(false)}>
        {available.map((area) => (
          <ListRow
            key={area.slug}
            icon="location-outline"
            label={area.name}
            detail={area.state}
            onPress={() => add(area)}
          />
        ))}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  note: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
