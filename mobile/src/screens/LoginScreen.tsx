import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toApiError } from '../api/client';
import { Logo } from '../components/Logo';
import { TextField } from '../components/TextField';
import { Button, Icon, SegmentedTabs } from '../components/ui';
import { config } from '../config';
import { useAuth } from '../context/auth';
import { isGoogleConfigured, requestGoogleIdToken } from '../context/google';
import { useToast } from '../context/toast';
import { useI18n } from '../i18n';
import type { ScreenProps } from '../navigation/types';
import { colors, spacing } from '../theme';
import { openWebPage } from '../utils/links';
import {
  type FieldErrors,
  hasErrors,
  identifierError,
  newPasswordErrors,
} from '../utils/validation';

type Field = 'fullName' | 'identifier' | 'password' | 'confirmation';

export function LoginScreen({ navigation, route }: ScreenProps<'Login'>) {
  const { t, errorText } = useI18n();
  const auth = useAuth();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState(route.params?.mode ?? 'login');
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState<'form' | 'google' | null>(null);
  const isSignUp = mode === 'signup';

  /** Guests who were asked to log in return to where they were. */
  const leave = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.replace('Tabs');
  };

  const run = async (kind: 'form' | 'google', work: () => Promise<boolean>) => {
    setBusy(kind);
    setFailure(null);
    try {
      if (await work()) leave();
    } catch (err) {
      setFailure(errorText(toApiError(err)));
    } finally {
      setBusy(null);
    }
  };

  const submit = () => {
    const found: FieldErrors<Field> = { identifier: identifierError(identifier) };
    if (isSignUp) {
      if (fullName.trim().length < 2) found.fullName = 'required';
      Object.assign(found, newPasswordErrors(password, confirmation));
    } else if (!password) found.password = 'required';
    setErrors(found);
    if (hasErrors(found)) return;
    void run('form', async () => {
      if (isSignUp) {
        const code = referralCode.trim();
        await auth.register({
          fullName: fullName.trim(),
          identifier: identifier.trim(),
          password,
          ...(code && { referralCode: code }),
        });
      } else {
        await auth.login({ identifier: identifier.trim(), password, remember });
      }
      return true;
    });
  };

  const google = () => {
    if (!isGoogleConfigured) return toast(t('googleNotConfigured'));
    void run('google', async () => {
      const idToken = await requestGoogleIdToken();
      if (!idToken) return false;
      await auth.loginWithGoogle(idToken);
      return true;
    });
  };

  const messageFor = (field: Field) => (errors[field] ? t(errors[field]) : undefined);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl },
        ]}
      >
        <View style={{ alignItems: 'center' }}>
          <Logo size={76} />
          <Text style={styles.title} accessibilityRole="header">
            {t('welcome')}
          </Text>
          <Text style={styles.subtitle}>{t('welcomeSubtext')}</Text>
        </View>
        <SegmentedTabs
          options={[
            { value: 'login', label: t('logIn') },
            { value: 'signup', label: t('signUp') },
          ]}
          value={mode}
          onChange={(next) => {
            setMode(next);
            setErrors({});
            setFailure(null);
          }}
        />
        {isSignUp && (
          <TextField
            label={t('fullName')}
            value={fullName}
            onChangeText={setFullName}
            error={messageFor('fullName')}
            autoComplete="name"
            maxLength={120}
          />
        )}
        <TextField
          label={t('identifier')}
          value={identifier}
          onChangeText={setIdentifier}
          error={messageFor('identifier')}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          keyboardType="email-address"
        />
        <TextField
          label={t(isSignUp ? 'createPassword' : 'password')}
          value={password}
          onChangeText={setPassword}
          error={messageFor('password')}
          secret
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          {...(!isSignUp && { onSubmitEditing: submit })}
        />
        {isSignUp ? (
          <>
            <TextField
              label={t('confirmPassword')}
              value={confirmation}
              onChangeText={setConfirmation}
              error={messageFor('confirmation')}
              secret
              autoComplete="new-password"
            />
            <TextField
              label={t('referralCodeOptional')}
              value={referralCode}
              onChangeText={setReferralCode}
              autoCapitalize="characters"
              autoCorrect={false}
            />
          </>
        ) : (
          <View style={styles.between}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: remember }}
              aria-checked={remember}
              onPress={() => setRemember(!remember)}
              style={styles.checkbox}
            >
              <Icon
                name={remember ? 'checkbox' : 'square-outline'}
                color={remember ? colors.primary : colors.textMuted}
              />
              <Text style={styles.text}>{t('rememberMe')}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              hitSlop={12}
              onPress={() => navigation.navigate('ResetPassword')}
            >
              <Text style={styles.link}>{t('forgotPassword')}</Text>
            </Pressable>
          </View>
        )}
        {failure && (
          <Text style={styles.failure} accessibilityLiveRegion="assertive" role="alert">
            {failure}
          </Text>
        )}
        <Button
          title={t(isSignUp ? 'createAccount' : 'logIn')}
          loading={busy === 'form'}
          disabled={busy !== null}
          onPress={submit}
        />
        <View style={styles.divider}>
          <View style={styles.line} />
          <Text style={styles.subtitle}>{t('or')}</Text>
          <View style={styles.line} />
        </View>
        <Button
          variant="outline"
          icon="logo-google"
          title={t('continueWithGoogle')}
          loading={busy === 'google'}
          disabled={busy !== null}
          onPress={google}
        />
        <Button variant="text" title={t('exploreAsGuest')} onPress={leave} />
        <Text style={styles.legal}>
          {t('agreePrefix')}{' '}
          <Text
            style={styles.link}
            accessibilityRole="link"
            onPress={() => void openWebPage(`${config.webUrl}/terms`)}
          >
            {t('terms')}
          </Text>{' '}
          {t('and')}{' '}
          <Text
            style={styles.link}
            accessibilityRole="link"
            onPress={() => void openWebPage(`${config.webUrl}/privacy`)}
          >
            {t('privacy')}
          </Text>
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: spacing.xl, gap: spacing.lg },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, marginTop: spacing.md },
  subtitle: { fontSize: 14, color: colors.textMuted, marginTop: 2 },
  text: { fontSize: 14, color: colors.text },
  between: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  checkbox: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  link: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  failure: { color: colors.danger, fontSize: 14, lineHeight: 20 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  legal: { textAlign: 'center', color: colors.textMuted, fontSize: 13, lineHeight: 20 },
});
