import { Platform } from 'react-native';
import { config } from '../config';

export const isGoogleConfigured = Platform.OS !== 'web' && !!config.googleWebClientId;

/** Opens Google's account picker. Resolves to null when the user cancels. */
export async function requestGoogleIdToken(): Promise<string | null> {
  if (!isGoogleConfigured || !config.googleWebClientId) return null;
  // Loaded on demand: the native module exists only in development and store builds.
  const { GoogleSignin, isSuccessResponse } =
    await import('@react-native-google-signin/google-signin');
  GoogleSignin.configure({
    webClientId: config.googleWebClientId,
    ...(config.googleIosClientId && { iosClientId: config.googleIosClientId }),
  });
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  // Always show the picker, so a shared phone never signs in as the previous person.
  await GoogleSignin.signOut();
  const response = await GoogleSignin.signIn();
  return isSuccessResponse(response) ? response.data.idToken : null;
}
