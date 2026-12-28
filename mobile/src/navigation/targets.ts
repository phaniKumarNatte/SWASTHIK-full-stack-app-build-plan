import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootParams } from './types';

export const navigationRef = createNavigationContainerRef<RootParams>();

/** Opens what a notification is about. Unknown targets, from a newer server, are ignored. */
export function openTarget(target: { screen: string; id: string } | null) {
  if (!target || !navigationRef.isReady()) return;
  if (target.screen === 'offer') navigationRef.navigate('OfferDetails', { id: target.id });
  else if (target.screen === 'healthcare')
    navigationRef.navigate('HealthcareDetails', { id: target.id });
  else if (target.screen === 'enquiries') navigationRef.navigate('Enquiries');
}
