import { existsSync } from 'node:fs';
import type { ExpoConfig } from 'expo/config';

// Integrations switch on when their configuration is present; see .env.example.
const androidFirebase = './google-services.json';
const iosFirebase = './GoogleService-Info.plist';
const hasAndroidPush = existsSync(androidFirebase);
const hasIosPush = existsSync(iosFirebase);
const iosUrlScheme = process.env.GOOGLE_IOS_URL_SCHEME;

const config: ExpoConfig = {
  name: 'Swasthik',
  slug: 'swasthik',
  scheme: 'swasthik',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.swasthik.app',
    ...(hasIosPush && { googleServicesFile: iosFirebase }),
  },
  android: {
    package: 'com.swasthik.app',
    adaptiveIcon: {
      backgroundColor: '#FFFFFF',
      foregroundImage: './assets/android-icon-foreground.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    ...(hasAndroidPush && { googleServicesFile: androidFirebase }),
  },
  web: { favicon: './assets/favicon.png', bundler: 'metro' },
  plugins: [
    'expo-secure-store',
    'expo-image',
    'expo-localization',
    [
      'expo-splash-screen',
      { image: './assets/splash-icon.png', imageWidth: 160, backgroundColor: '#FFFFFF' },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Swasthik uses your location to show deals and health camps near you.',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'Swasthik uses your photos so you can choose a profile picture.',
        cameraPermission: false,
        microphonePermission: false,
      },
    ],
    ...(iosUrlScheme
      ? ([['@react-native-google-signin/google-signin', { iosUrlScheme }]] as [string, unknown][])
      : []),
    ...(hasAndroidPush || hasIosPush
      ? ([
          '@react-native-firebase/app',
          '@react-native-firebase/messaging',
          ['expo-build-properties', { ios: { useFrameworks: 'static' } }],
        ] as (string | [string, unknown])[])
      : []),
  ] as ExpoConfig['plugins'],
  extra: { androidPush: hasAndroidPush, iosPush: hasIosPush },
};

export default config;
