import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { api } from '../api/client';
import { useQuery } from '../api/hooks';
import type { ReferralSummary } from '../api/types';
import { Avatar } from '../components/Avatar';
import { ListGroup, ListRow } from '../components/ListRow';
import { Button, Header, Icon } from '../components/ui';
import { useAuth } from '../context/auth';
import { useToast } from '../context/toast';
import { useI18n } from '../i18n';
import { useRequireLogin } from '../navigation/hooks';
import { colors, radius, spacing } from '../theme';

export function ProfileScreen() {
  const { t } = useI18n();
  const { user } = useAuth();
  const navigation = useNavigation();
  const requireLogin = useRequireLogin();
  const openPrivate = (screen: 'Enquiries' | 'MyCoupons') => () => {
    if (requireLogin()) navigation.navigate(screen);
  };
  return (
    <View style={styles.screen}>
      <Header title={t('profile')} />
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        <View style={styles.person}>
          <Avatar uri={user?.avatarUrl ?? null} name={user?.fullName ?? t('guest')} size={68} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.name} numberOfLines={1}>
              {user?.fullName ?? t('guest')}
            </Text>
            {user ? (
              [user.phone, user.email].filter(Boolean).map((contact) => (
                <Text key={contact} style={styles.muted} numberOfLines={1}>
                  {contact}
                </Text>
              ))
            ) : (
              <Text style={styles.muted}>{t('guestBody')}</Text>
            )}
          </View>
        </View>
        {!user && (
          <Button
            title={`${t('logIn')} / ${t('signUp')}`}
            style={{ marginHorizontal: spacing.lg }}
            onPress={() => navigation.navigate('Login')}
          />
        )}
        <ListGroup>
          <ListRow
            icon="chatbubbles-outline"
            label={t('myEnquiries')}
            onPress={openPrivate('Enquiries')}
          />
          <ListRow
            icon="ticket-outline"
            label={t('myCoupons')}
            onPress={openPrivate('MyCoupons')}
          />
          <ListRow
            icon="heart-outline"
            label={t('savedOffers')}
            onPress={() =>
              navigation.navigate('Tabs', { screen: 'Saved', params: { tab: 'offers' } })
            }
          />
          <ListRow
            icon="help-circle-outline"
            label={t('helpSupport')}
            onPress={() => navigation.navigate('Help')}
          />
          <ListRow
            icon="settings-outline"
            label={t('settings')}
            onPress={() => navigation.navigate('Settings')}
          />
        </ListGroup>
        {user && <ReferralCard />}
      </ScrollView>
    </View>
  );
}

function ReferralCard() {
  const { t } = useI18n();
  const toast = useToast();
  const { data } = useQuery('referral', () => api.get<ReferralSummary>('/me/referral'));
  if (!data) return null;
  const invite = () =>
    void Share.share({
      message: t('inviteMessage', { code: data.code, url: data.shareUrl }),
    }).catch(() => toast(t('cannotOpen')));
  return (
    <LinearGradient
      colors={[colors.primary, colors.primaryDark]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.referral}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Icon name="gift-outline" color={colors.white} />
        <Text style={styles.referralTitle}>{t('referEarn')}</Text>
      </View>
      <Text style={styles.referralText}>{t('referBody')}</Text>
      <Text style={styles.code} selectable>
        {data.code}
      </Text>
      <Text style={styles.referralText}>{t('referCount', { n: data.invitedCount })}</Text>
      <Button
        variant="outline"
        icon="share-social-outline"
        title={t('inviteNow')}
        onPress={invite}
        style={{ marginTop: spacing.sm, borderWidth: 0 }}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  person: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.lg },
  name: { fontSize: 20, fontWeight: '700', color: colors.text },
  muted: { fontSize: 14, color: colors.textMuted },
  referral: { margin: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, gap: 6 },
  referralTitle: { color: colors.white, fontSize: 18, fontWeight: '700' },
  referralText: { color: colors.white, fontSize: 14 },
  code: { color: colors.white, fontSize: 22, fontWeight: '800', letterSpacing: 2 },
});
