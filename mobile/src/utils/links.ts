import { Linking, Platform } from 'react-native';

/** Returns false when no installed app can handle the link. */
async function open(url: string): Promise<boolean> {
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

export const callPhone = (phone: string) => open(`tel:${phone}`);
export const openWebPage = (url: string) => open(url);
export const sendEmail = (address: string) => open(`mailto:${address}`);

/** Google Maps directions. This public link needs no API key. */
export const openDirections = (latitude: number, longitude: number) =>
  open(`https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`);

export const openPhoneSettings = () =>
  Platform.OS === 'web' ? Promise.resolve() : Linking.openSettings();
