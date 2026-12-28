import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Area } from '../api/types';
import { useCatalog } from '../context/catalog';
import { type LocateResult, placeOf, useLocation } from '../context/location';
import { useI18n } from '../i18n';
import { colors, spacing } from '../theme';
import { openPhoneSettings } from '../utils/links';
import { Button, Icon, Loading, Sheet } from './ui';

export function LocationSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const { areas, isLoading, reload } = useCatalog();
  const { place, setPlace, locateMe } = useLocation();
  const [isLocating, setLocating] = useState(false);
  const [result, setResult] = useState<LocateResult>('ok');

  const locate = async () => {
    setLocating(true);
    const outcome = await locateMe(areas);
    setLocating(false);
    setResult(outcome);
    if (outcome === 'ok') onClose();
  };
  const choose = (area: Area) => {
    setPlace(placeOf(area));
    setResult('ok');
    onClose();
  };

  return (
    <Sheet visible={visible} title={t('chooseLocation')} onClose={onClose}>
      <Button
        variant="outline"
        icon="locate"
        title={t('useCurrentLocation')}
        loading={isLocating}
        onPress={() => void locate()}
      />
      {result !== 'ok' && (
        <View>
          <Text style={styles.notice}>
            {t(result === 'denied' ? 'locationDenied' : 'locationFailed')}
          </Text>
          {result === 'denied' && (
            <Button
              variant="text"
              title={t('openSettings')}
              onPress={() => void openPhoneSettings()}
            />
          )}
        </View>
      )}
      <Text style={styles.heading}>{t('areas')}</Text>
      {isLoading && <Loading />}
      {!isLoading && areas.length === 0 && (
        <Button variant="text" title={t('retry')} onPress={() => void reload()} />
      )}
      {areas.map((area) => {
        const selected = place?.areaSlug === area.slug;
        return (
          <Pressable
            key={area.slug}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => choose(area)}
            style={styles.area}
          >
            <Icon name="location-outline" color={selected ? colors.primary : colors.textMuted} />
            <View style={{ flex: 1 }}>
              <Text style={styles.areaName}>{area.name}</Text>
              <Text style={styles.state}>{area.state}</Text>
            </View>
            {selected && <Icon name="checkmark" color={colors.primary} />}
          </Pressable>
        );
      })}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  notice: { color: colors.warningText, lineHeight: 20 },
  heading: { fontSize: 14, fontWeight: '700', color: colors.textMuted },
  area: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 52 },
  areaName: { fontSize: 16, color: colors.text, fontWeight: '600' },
  state: { fontSize: 13, color: colors.textMuted },
});
