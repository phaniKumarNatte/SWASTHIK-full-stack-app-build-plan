import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { OfferFilter } from '../api/types';

export type TabParams = {
  Home: undefined;
  Deals: { filter?: OfferFilter } | undefined;
  Explore: undefined;
  Saved: { tab?: 'offers' | 'stores' } | undefined;
  Profile: undefined;
};

export type RootParams = {
  Onboarding: undefined;
  Login: { mode?: 'login' | 'signup' } | undefined;
  ResetPassword: undefined;
  Tabs: NavigatorScreenParams<TabParams> | undefined;
  OfferDetails: { id: string };
  Search: { category?: string; filter?: OfferFilter; focus?: boolean; openFilters?: boolean };
  Categories: undefined;
  Stores: { category?: string } | undefined;
  BusinessDetails: { id: string };
  HealthcareList: undefined;
  HealthcareDetails: { id: string };
  Notifications: undefined;
  MyCoupons: undefined;
  Enquiries: undefined;
  NewEnquiry: { businessId: string; businessName: string; offerId?: string };
  Help: undefined;
  Settings: undefined;
  EditProfile: undefined;
  ChangePassword: undefined;
  SavedLocations: undefined;
};

export type ScreenProps<T extends keyof RootParams> = NativeStackScreenProps<RootParams, T>;

declare global {
  // Types `useNavigation()` everywhere. React Navigation requires this exact shape.

  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootParams {}
  }
}
