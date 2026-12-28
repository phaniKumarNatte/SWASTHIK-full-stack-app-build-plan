import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { api, toApiError } from '../api/client';
import { useQuery } from '../api/hooks';
import type { Preferences } from '../api/types';
import { ListGroup, ListRow } from '../components/ListRow';
import { TextField } from '../components/TextField';
import { Button, Header, Icon, Sheet } from '../components/ui';
import { config } from '../config';
import { useAuth } from '../context/auth';
import { requestGoogleIdToken } from '../context/google';
import { useToast } from '../context/toast';
import { type Language, LANGUAGES, type TextKey, useI18n } from '../i18n';
import type { ScreenProps } from '../navigation/types';
import { colors, spacing } from '../theme';
import { openWebPage } from '../utils/links';

type OpenSheet = 'language' | 'logout' | 'delete' | null;

export function SettingsScreen({ navigation }: ScreenProps<'Settings'>) {
  const { t, language, setLanguage, errorText } = useI18n();
  const { user, logout } = useAuth();
  const toast = useToast();
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const [isLeaving, setLeaving] = useState(false);
  const close = () => setSheet(null);

  const chooseLanguage = (next: Language) => {
    setLanguage(next);
    close();
    if (user)
      api
        .patch('/me/preferences', { language: next })
        .catch((err: unknown) => toast(errorText(toApiError(err))));
  };
  const openLegal = (page: 'privacy' | 'terms') => () =>
    void openWebPage(`${config.webUrl}/${page}`).then((ok) => {
      if (!ok) toast(t('cannotOpen'));
    });

  return (
    <View style={styles.screen}>
      <Header title={t('settings')} onBack={navigation.goBack} />
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        {user && (
          <ListGroup title={t('account')}>
            <ListRow
              icon="person-outline"
              label={t('editProfile')}
              onPress={() => navigation.navigate('EditProfile')}
            />
            <ListRow
              icon="lock-closed-outline"
              label={t(user.hasPassword ? 'changePassword' : 'setPassword')}
              onPress={() => navigation.navigate('ChangePassword')}
            />
            <ListRow
              icon="location-outline"
              label={t('savedLocations')}
              onPress={() => navigation.navigate('SavedLocations')}
            />
          </ListGroup>
        )}
        <ListGroup title={t('preferences')}>
          <ListRow
            icon="language-outline"
            label={t('appLanguage')}
            detail={LANGUAGES.find((item) => item.code === language)?.name}
            onPress={() => setSheet('language')}
          />
        </ListGroup>
        {user && <NotificationControls />}
        <ListGroup title={t('legalInfo')}>
          <ListRow
            icon="shield-checkmark-outline"
            label={t('privacy')}
            onPress={openLegal('privacy')}
          />
          <ListRow icon="document-text-outline" label={t('terms')} onPress={openLegal('terms')} />
          <ListRow
            icon="information-circle-outline"
            label={t('appVersion')}
            right={<Text style={styles.muted}>{config.version}</Text>}
          />
        </ListGroup>
        {user && (
          <ListGroup>
            <ListRow
              icon="log-out-outline"
              label={t('logOut')}
              onPress={() => setSheet('logout')}
            />
            <ListRow
              icon="trash-outline"
              label={t('deleteAccount')}
              danger
              onPress={() => setSheet('delete')}
            />
          </ListGroup>
        )}
      </ScrollView>
      <Sheet visible={sheet === 'language'} title={t('appLanguage')} onClose={close}>
        {LANGUAGES.map(({ code, name }) => (
          <ListRow
            key={code}
            icon="language-outline"
            label={name}
            onPress={() => chooseLanguage(code)}
            right={code === language ? <Icon name="checkmark" color={colors.primary} /> : <View />}
          />
        ))}
      </Sheet>
      <Sheet visible={sheet === 'logout'} title={t('logOut')} onClose={close}>
        <Text style={styles.text}>{t('logOutConfirm')}</Text>
        <Button
          title={t('logOut')}
          loading={isLeaving}
          onPress={() => {
            setLeaving(true);
            void logout();
          }}
        />
        <Button variant="outline" title={t('cancel')} onPress={close} />
      </Sheet>
      {sheet === 'delete' && <DeleteSheet onClose={close} />}
    </View>
  );
}

const CONTROLS: {
  key: 'notifyFlashDeals' | 'notifyMedicalCamps' | 'notifySavedStores';
  label: TextKey;
}[] = [
  { key: 'notifyFlashDeals', label: 'flashDeals' },
  { key: 'notifyMedicalCamps', label: 'medicalCamps' },
  { key: 'notifySavedStores', label: 'savedStoreAlerts' },
];

function NotificationControls() {
  const { t, errorText } = useI18n();
  const toast = useToast();
  const query = useQuery('preferences', () => api.get<Preferences>('/me/preferences'));
  const { data, setData } = query;
  const change = async (next: Preferences, patch: Partial<Preferences>) => {
    const previous = data;
    setData(next);
    try {
      await api.patch('/me/preferences', patch);
    } catch (err) {
      if (previous) setData(previous);
      toast(errorText(toApiError(err)));
    }
  };
  return (
    <ListGroup title={t('notificationControls')}>
      {query.error && !data ? (
        <ListRow icon="refresh" label={t('retry')} onPress={() => void query.reload()} />
      ) : (
        CONTROLS.map(({ key, label }) => (
          <ListRow
            key={key}
            icon="notifications-outline"
            label={t(label)}
            right={
              <Switch
                accessibilityLabel={t(label)}
                value={data?.[key] ?? false}
                disabled={!data}
                trackColor={{ true: colors.primary, false: colors.border }}
                thumbColor={colors.white}
                onValueChange={(value) => {
                  if (data) void change({ ...data, [key]: value }, { [key]: value });
                }}
              />
            }
          />
        ))
      )}
    </ListGroup>
  );
}

function DeleteSheet({ onClose }: { onClose: () => void }) {
  const { t, errorText } = useI18n();
  const { user, deleteAccount } = useAuth();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [failure, setFailure] = useState<string>();
  const [isBusy, setBusy] = useState(false);
  const hasPassword = !!user?.hasPassword;

  const submit = async () => {
    if (hasPassword && !password) return setFailure(t('required'));
    setBusy(true);
    setFailure(undefined);
    try {
      if (hasPassword) await deleteAccount({ password });
      else {
        const googleIdToken = await requestGoogleIdToken();
        if (!googleIdToken) return;
        await deleteAccount({ googleIdToken });
      }
      toast(t('accountDeleted'));
    } catch (err) {
      setFailure(errorText(toApiError(err)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible title={t('deleteAccount')} onClose={onClose}>
      <Text style={styles.text}>{t('deleteWarning')}</Text>
      {user?.roles.includes('business_owner') && (
        <Text style={styles.text}>{t('deleteBusinessWarning')}</Text>
      )}
      {hasPassword ? (
        <TextField
          label={t('deletePasswordPrompt')}
          value={password}
          onChangeText={setPassword}
          error={failure}
          secret
          autoComplete="current-password"
        />
      ) : (
        <>
          <Text style={styles.text}>{t('deleteGooglePrompt')}</Text>
          {failure && <Text style={{ color: colors.danger }}>{failure}</Text>}
        </>
      )}
      <Button
        variant="danger"
        title={t('permanentlyDelete')}
        loading={isBusy}
        onPress={() => void submit()}
      />
      <Button variant="outline" title={t('cancel')} onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  muted: { color: colors.textMuted, fontSize: 14 },
  text: { color: colors.text, fontSize: 15, lineHeight: 22 },
});
