import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../components/ui';
import { useFirstDefaultLocation } from '../context/defaultLocation';
import { usePush } from '../context/push';
import { type TextKey, useI18n } from '../i18n';
import { BusinessDetailsScreen } from '../screens/BusinessDetailsScreen';
import { CategoriesScreen } from '../screens/CategoriesScreen';
import { ChangePasswordScreen } from '../screens/ChangePasswordScreen';
import { DealsScreen } from '../screens/DealsScreen';
import { EditProfileScreen } from '../screens/EditProfileScreen';
import { EnquiriesScreen } from '../screens/EnquiriesScreen';
import { ExploreScreen } from '../screens/ExploreScreen';
import { HealthcareDetailsScreen } from '../screens/HealthcareDetailsScreen';
import { HealthcareListScreen } from '../screens/HealthcareListScreen';
import { HelpScreen } from '../screens/HelpScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { MyCouponsScreen } from '../screens/MyCouponsScreen';
import { NewEnquiryScreen } from '../screens/NewEnquiryScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { OfferDetailsScreen } from '../screens/OfferDetailsScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { ResetPasswordScreen } from '../screens/ResetPasswordScreen';
import { SavedLocationsScreen } from '../screens/SavedLocationsScreen';
import { SavedScreen } from '../screens/SavedScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { StoresScreen } from '../screens/StoresScreen';
import { colors } from '../theme';
import type { Startup } from './startup';
import { navigationRef } from './targets';
import type { RootParams, TabParams } from './types';

const Stack = createNativeStackNavigator<RootParams>();
const Tab = createBottomTabNavigator<TabParams>();

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: colors.primary, background: colors.background },
};

const TABS: Record<keyof TabParams, { label: TextKey; icon: IconName; active: IconName }> = {
  Home: { label: 'home', icon: 'home-outline', active: 'home' },
  Deals: { label: 'deals', icon: 'pricetag-outline', active: 'pricetag' },
  Explore: { label: 'explore', icon: 'compass-outline', active: 'compass' },
  Saved: { label: 'saved', icon: 'heart-outline', active: 'heart' },
  Profile: { label: 'profile', icon: 'person-outline', active: 'person' },
};

const TAB_BAR_HEIGHT = 60;

function Tabs() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => {
        const tab = TABS[route.name];
        return {
          headerShown: false,
          title: t(tab.label),
          tabBarStyle: { height: TAB_BAR_HEIGHT + insets.bottom, paddingTop: 4 },
          tabBarLabelPosition: 'below-icon',
          tabBarLabelStyle: { fontSize: 11, lineHeight: 16 },
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarIcon: ({ focused, color, size }) => (
            <Icon name={focused ? tab.active : tab.icon} color={color} size={size} />
          ),
        };
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Deals" component={DealsScreen} />
      <Tab.Screen name="Explore" component={ExploreScreen} />
      <Tab.Screen name="Saved" component={SavedScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function AccountEffects() {
  usePush();
  useFirstDefaultLocation();
  return null;
}

export function RootNavigator({ firstScreen }: Pick<Startup, 'firstScreen'>) {
  return (
    <NavigationContainer
      ref={navigationRef}
      theme={theme}
      documentTitle={{ formatter: () => 'Swasthik' }}
    >
      <AccountEffects />
      <Stack.Navigator initialRouteName={firstScreen} screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
        <Stack.Screen name="Tabs" component={Tabs} />
        <Stack.Screen name="OfferDetails" component={OfferDetailsScreen} />
        <Stack.Screen name="Search" component={SearchScreen} />
        <Stack.Screen name="Categories" component={CategoriesScreen} />
        <Stack.Screen name="Stores" component={StoresScreen} />
        <Stack.Screen name="BusinessDetails" component={BusinessDetailsScreen} />
        <Stack.Screen name="HealthcareList" component={HealthcareListScreen} />
        <Stack.Screen name="HealthcareDetails" component={HealthcareDetailsScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="MyCoupons" component={MyCouponsScreen} />
        <Stack.Screen name="Enquiries" component={EnquiriesScreen} />
        <Stack.Screen name="NewEnquiry" component={NewEnquiryScreen} />
        <Stack.Screen name="Help" component={HelpScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} />
        <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
        <Stack.Screen name="SavedLocations" component={SavedLocationsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
