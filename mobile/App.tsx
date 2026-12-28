import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/auth';
import { CatalogProvider } from './src/context/catalog';
import { LocationProvider } from './src/context/location';
import { SavedProvider } from './src/context/saved';
import { ToastProvider } from './src/context/toast';
import { UnreadProvider } from './src/context/unread';
import { I18nProvider } from './src/i18n';
import { RootNavigator } from './src/navigation/RootNavigator';
import { prepare, type Startup } from './src/navigation/startup';
import { navigationRef } from './src/navigation/targets';
import { SplashView } from './src/screens/SplashView';

/** Long enough to read the brand line, without holding up a fast start. */
const MIN_SPLASH_MS = 1200;

const returnToLogin = () => {
  if (navigationRef.isReady()) navigationRef.resetRoot({ index: 0, routes: [{ name: 'Login' }] });
};

export default function App() {
  const [startup, setStartup] = useState<Startup | null>(null);

  useEffect(() => {
    void SplashScreen.hideAsync();
    const wait = new Promise((resolve) => setTimeout(resolve, MIN_SPLASH_MS));
    void Promise.all([prepare(), wait]).then(([ready]) => setStartup(ready));
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {startup ? (
        <I18nProvider initial={startup.language}>
          <ToastProvider>
            <AuthProvider initialUser={startup.user} onSignedOut={returnToLogin}>
              <CatalogProvider>
                <LocationProvider initial={startup.place}>
                  <SavedProvider>
                    <UnreadProvider>
                      <RootNavigator firstScreen={startup.firstScreen} />
                    </UnreadProvider>
                  </SavedProvider>
                </LocationProvider>
              </CatalogProvider>
            </AuthProvider>
          </ToastProvider>
        </I18nProvider>
      ) : (
        <SplashView />
      )}
    </SafeAreaProvider>
  );
}
