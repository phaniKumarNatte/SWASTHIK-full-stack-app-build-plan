import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ComponentType } from 'react';
import { api, ApiError } from '../api/client';
import type { Me, OfferDetail } from '../api/types';
import { AuthProvider } from '../context/auth';
import { CatalogProvider } from '../context/catalog';
import { LocationProvider } from '../context/location';
import { SavedProvider } from '../context/saved';
import { ToastProvider } from '../context/toast';
import { I18nProvider, type Language } from '../i18n';
import type { RootParams } from '../navigation/types';
import { LoginScreen } from '../screens/LoginScreen';
import { OfferDetailsScreen } from '../screens/OfferDetailsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';

jest.mock('../api/tokens', () => ({
  tokenStore: {
    current: { accessToken: 'a', refreshToken: 'r' },
    load: jest.fn(),
    save: jest.fn(),
    clear: jest.fn(),
  },
}));

const Stack = createNativeStackNavigator<RootParams>();
const Blank = () => null;

const user: Me = {
  id: 'u1',
  fullName: 'Asha Rao',
  email: 'asha@example.com',
  phone: null,
  emailVerified: false,
  phoneVerified: false,
  hasPassword: true,
  avatarUrl: null,
  referralCode: 'ASHA01',
  roles: ['customer'],
  permissions: [],
};

const offer: OfferDetail = {
  id: 'o1',
  title: 'Family dinner',
  discountLabel: '20% OFF',
  imageUrl: null,
  imageUrls: [],
  categorySlug: 'restaurants',
  status: 'ongoing',
  expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
  distanceKm: 1.2,
  isSaved: false,
  description: 'On the whole menu',
  minBillAmount: 500,
  appliesDineIn: true,
  appliesTakeaway: false,
  appliesInStore: false,
  terms: ['One coupon per table'],
  perUserLimit: 1,
  business: {
    id: 'b1',
    name: 'Spice Garden',
    logoUrl: null,
    coverUrl: null,
    categorySlug: 'restaurants',
    phone: '+919876543210',
    address: 'Main Road',
    latitude: 15.5,
    longitude: 80,
    distanceKm: 1.2,
    isOpen: true,
    isSaved: false,
  },
};

const get = jest.spyOn(api, 'get');
const post = jest.spyOn(api, 'post');

beforeEach(() => {
  jest.clearAllMocks();
  get.mockImplementation((url: string) => {
    const data: Record<string, unknown> = {
      '/categories': [],
      '/areas': [],
      '/offers/o1': offer,
      '/me': user,
      '/me/preferences': {
        language: 'en',
        notifyFlashDeals: true,
        notifyMedicalCamps: true,
        notifySavedStores: true,
      },
    };
    return url in data
      ? Promise.resolve(data[url] as never)
      : Promise.reject(new ApiError('Not found', 'NOT_FOUND', 404));
  });
});

async function open(
  name: 'Login' | 'OfferDetails' | 'Settings',
  component: ComponentType<never>,
  options: { user?: Me; params?: object; language?: Language } = {},
) {
  const onSignedOut = jest.fn();
  await render(
    <I18nProvider initial={options.language ?? 'en'}>
      <ToastProvider>
        <AuthProvider initialUser={options.user ?? null} onSignedOut={onSignedOut}>
          <CatalogProvider>
            <LocationProvider initial={null}>
              <SavedProvider>
                <NavigationContainer>
                  <Stack.Navigator initialRouteName={name} screenOptions={{ headerShown: false }}>
                    <Stack.Screen
                      name={name}
                      component={component as ComponentType<object>}
                      initialParams={options.params as never}
                    />
                    <Stack.Screen name="Tabs" component={Blank} />
                    {name !== 'Login' && <Stack.Screen name="Login" component={LoginScreen} />}
                  </Stack.Navigator>
                </NavigationContainer>
              </SavedProvider>
            </LocationProvider>
          </CatalogProvider>
        </AuthProvider>
      </ToastProvider>
    </I18nProvider>,
  );
  return { onSignedOut };
}

describe('Login', () => {
  it('checks the form before calling the server', async () => {
    await open('Login', LoginScreen);
    await fireEvent.changeText(screen.getByLabelText('Mobile Number (+91) or Gmail ID'), '123');
    await fireEvent.press(screen.getByRole('button', { name: 'Login' }));
    expect(screen.getByText('Enter a valid 10-digit mobile number or Gmail ID')).toBeTruthy();
    expect(screen.getByText('This field is required')).toBeTruthy();
    expect(post).not.toHaveBeenCalled();
  });

  it('shows the server’s reason when login fails', async () => {
    post.mockRejectedValue(new ApiError('Wrong details', 'INVALID_CREDENTIALS', 401));
    await open('Login', LoginScreen);
    await fireEvent.changeText(
      screen.getByLabelText('Mobile Number (+91) or Gmail ID'),
      '9876543210',
    );
    await fireEvent.changeText(screen.getByLabelText('Password'), 'a password');
    await fireEvent.press(screen.getByRole('button', { name: 'Login' }));
    expect(await screen.findByText('Wrong details')).toBeTruthy();
    expect(post).toHaveBeenCalledWith('/auth/login', {
      identifier: '9876543210',
      password: 'a password',
      remember: true,
    });
  });

  it('is translated', async () => {
    await open('Login', LoginScreen, { language: 'te' });
    expect(screen.queryByText('Forgot Password?')).toBeNull();
  });
});

describe('Offer details', () => {
  it('sends guests to login instead of revealing a coupon', async () => {
    await open('OfferDetails', OfferDetailsScreen, { params: { id: 'o1' } });
    expect(await screen.findByText('Spice Garden ›')).toBeTruthy();
    expect(screen.getByText('Minimum bill: ₹500')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'View Coupon Code' }));
    expect(await screen.findByText('Welcome to Swasthik')).toBeTruthy();
    expect(post).not.toHaveBeenCalled();
  });

  it('asks for verification, then reveals the coupon', async () => {
    let verified = false;
    post.mockImplementation((url: string) => {
      if (url === '/auth/verification') return Promise.resolve(undefined as never);
      return verified
        ? Promise.resolve({
            id: 'c1',
            code: 'SW4K7PQ',
            qrPayload: 'SW4K7PQ',
            status: 'active',
            redeemedAt: null,
            expiresAt: offer.expiresAt,
            offer: {
              id: 'o1',
              title: offer.title,
              discountLabel: '20% OFF',
              businessName: 'Spice Garden',
            },
          } as never)
        : Promise.reject(new ApiError('Verify first', 'VERIFICATION_REQUIRED', 403));
    });
    await open('OfferDetails', OfferDetailsScreen, { params: { id: 'o1' }, user });
    await fireEvent.press(await screen.findByRole('button', { name: 'View Coupon Code' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Send verification link' }));
    expect(await screen.findByText(/Link sent to asha@example.com/)).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'I have verified' }));
    expect(await screen.findByText(/Not verified yet/)).toBeTruthy();

    verified = true;
    get.mockResolvedValueOnce({ ...user, emailVerified: true } as never);
    await fireEvent.press(screen.getByRole('button', { name: 'I have verified' }));
    expect(await screen.findByText('SW4K7PQ')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Copy code' }));
    expect(await screen.findByRole('button', { name: 'Coupon code copied' })).toBeTruthy();
  });
});

test('logging in keeps the screens that are already open', async () => {
  post.mockResolvedValue({ tokens: { accessToken: 'a', refreshToken: 'r' } } as never);
  await open('OfferDetails', OfferDetailsScreen, { params: { id: 'o1' } });
  await fireEvent.press(await screen.findByRole('button', { name: 'View Coupon Code' }));
  await fireEvent.changeText(
    await screen.findByLabelText('Mobile Number (+91) or Gmail ID'),
    '9876543210',
  );
  await fireEvent.changeText(screen.getByLabelText('Password'), 'a password');
  const requests = get.mock.calls.filter(([url]) => url === '/offers/o1').length;
  await fireEvent.press(screen.getByRole('button', { name: 'Login' }));
  await waitFor(() => expect(screen.queryByText('Welcome to Swasthik')).toBeNull());
  expect(screen.getByText('Spice Garden ›')).toBeTruthy();
  // A remounted screen would have loaded its offer again.
  expect(get.mock.calls.filter(([url]) => url === '/offers/o1')).toHaveLength(requests);
});

describe('Delete account', () => {
  it('needs the password, then signs out', async () => {
    post.mockResolvedValue(undefined as never);
    const { onSignedOut } = await open('Settings', SettingsScreen, { user });
    await fireEvent.press(screen.getByText('Delete Account & Data'));
    await fireEvent.press(screen.getByRole('button', { name: 'Permanently Delete Account' }));
    expect(post).not.toHaveBeenCalled();

    await fireEvent.changeText(
      screen.getByLabelText('Enter your password to confirm'),
      'my password',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Permanently Delete Account' }));
    await waitFor(() => expect(onSignedOut).toHaveBeenCalled());
    expect(post).toHaveBeenCalledWith('/me/delete', { password: 'my password' });
  });
});
