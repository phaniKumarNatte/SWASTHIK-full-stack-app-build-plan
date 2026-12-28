import { StyleSheet, View } from 'react-native';
import { api } from '../api/client';
import { usePaged } from '../api/hooks';
import type { HealthcareEvent, Page } from '../api/types';
import { HealthcareCard } from '../components/cards';
import { PagedList } from '../components/PagedList';
import { EmptyState, Header } from '../components/ui';
import { originOf, useLocation } from '../context/location';
import { useI18n } from '../i18n';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

export function HealthcareListScreen({ navigation }: ScreenProps<'HealthcareList'>) {
  const { t } = useI18n();
  const { place } = useLocation();
  const origin = originOf(place);
  const query = usePaged<HealthcareEvent>(`healthcare:${JSON.stringify(origin)}`, (cursor) =>
    api.get<Page<HealthcareEvent>>('/healthcare-events', { ...origin, cursor }),
  );
  return (
    <View style={styles.screen}>
      <Header title={t('healthcareNearYou')} onBack={navigation.goBack} />
      <PagedList
        query={query}
        renderItem={(event) => <HealthcareCard event={event} />}
        empty={<EmptyState icon="medkit-outline" title={t('noCamps')} body={t('noCampsBody')} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.background } });
