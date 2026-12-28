import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { api, toApiError } from '../api/client';
import { TextField } from '../components/TextField';
import { Button, Header, Icon } from '../components/ui';
import { type TextKey, useI18n } from '../i18n';
import type { ScreenProps } from '../navigation/types';
import { colors, radius, spacing } from '../theme';
import { identifierError } from '../utils/validation';

export function ResetPasswordScreen({ navigation }: ScreenProps<'ResetPassword'>) {
  const { t, errorText } = useI18n();
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState<TextKey>();
  const [failure, setFailure] = useState<string | null>(null);
  const [isSent, setSent] = useState(false);
  const [isBusy, setBusy] = useState(false);

  const submit = async () => {
    const invalid = identifierError(identifier);
    setError(invalid);
    if (invalid) return;
    setBusy(true);
    setFailure(null);
    try {
      await api.post('/auth/forgot-password', { identifier: identifier.trim() });
      setSent(true);
    } catch (err) {
      setFailure(errorText(toApiError(err)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      <Header title={t('resetHeader')} onBack={navigation.goBack} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.icon}>
          <Icon name="lock-closed-outline" size={48} color={colors.primary} />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          {t('resetTitle')}
        </Text>
        <Text style={styles.body}>{t('resetBody')}</Text>
        {isSent ? (
          <View style={styles.sent} accessibilityLiveRegion="polite">
            <Icon name="checkmark-circle" color={colors.success} />
            <View style={{ flex: 1 }}>
              <Text style={styles.sentTitle}>{t('resetSent')}</Text>
              <Text style={styles.sentBody}>{t('resetSentDetail')}</Text>
            </View>
          </View>
        ) : (
          <>
            <TextField
              label={t('identifierShort')}
              value={identifier}
              onChangeText={setIdentifier}
              error={error && t(error)}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              keyboardType="email-address"
              onSubmitEditing={() => void submit()}
            />
            {failure && (
              <Text style={{ color: colors.danger }} role="alert">
                {failure}
              </Text>
            )}
            <Button title={t('sendResetLink')} loading={isBusy} onPress={() => void submit()} />
          </>
        )}
        <Button variant="text" title={t('backToLogin')} onPress={navigation.goBack} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.lg },
  icon: {
    alignSelf: 'center',
    width: 104,
    height: 104,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center' },
  body: { fontSize: 15, lineHeight: 22, color: colors.textMuted, textAlign: 'center' },
  sent: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.successSoft,
    borderRadius: radius.md,
    padding: spacing.lg,
  },
  sentTitle: { color: colors.successText, fontWeight: '700', fontSize: 15 },
  sentBody: { color: colors.text, marginTop: 4, lineHeight: 20 },
});
