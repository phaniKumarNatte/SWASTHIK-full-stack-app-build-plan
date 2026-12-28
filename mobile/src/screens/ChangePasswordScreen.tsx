import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { api, toApiError } from '../api/client';
import { TextField } from '../components/TextField';
import { Button, Header } from '../components/ui';
import { useAuth } from '../context/auth';
import { useToast } from '../context/toast';
import { useI18n } from '../i18n';
import type { ScreenProps } from '../navigation/types';
import { colors, spacing } from '../theme';
import { type FieldErrors, hasErrors, newPasswordErrors } from '../utils/validation';

export function ChangePasswordScreen({ navigation }: ScreenProps<'ChangePassword'>) {
  const { t, errorText } = useI18n();
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<FieldErrors<'current' | 'password' | 'confirmation'>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [isBusy, setBusy] = useState(false);
  const hasPassword = !!user?.hasPassword;

  const submit = async () => {
    const found = {
      ...newPasswordErrors(password, confirmation),
      current: hasPassword && !currentPassword ? ('required' as const) : undefined,
    };
    setErrors(found);
    if (hasErrors(found)) return;
    setBusy(true);
    setFailure(null);
    try {
      await api.post('/me/password', {
        newPassword: password,
        ...(hasPassword && { currentPassword }),
      });
      await refreshUser().catch(() => null);
      toast(t('passwordChanged'));
      navigation.goBack();
    } catch (err) {
      setFailure(errorText(toApiError(err)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      <Header
        title={t(hasPassword ? 'changePassword' : 'setPassword')}
        onBack={navigation.goBack}
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {hasPassword && (
          <TextField
            label={t('currentPassword')}
            value={currentPassword}
            onChangeText={setCurrentPassword}
            error={errors.current && t(errors.current)}
            secret
            autoComplete="current-password"
          />
        )}
        <TextField
          label={t('newPassword')}
          value={password}
          onChangeText={setPassword}
          error={errors.password && t(errors.password)}
          secret
          autoComplete="new-password"
        />
        <TextField
          label={t('confirmPassword')}
          value={confirmation}
          onChangeText={setConfirmation}
          error={errors.confirmation && t(errors.confirmation)}
          secret
          autoComplete="new-password"
        />
        {failure && (
          <Text style={{ color: colors.danger }} role="alert">
            {failure}
          </Text>
        )}
        <Button title={t('save')} loading={isBusy} onPress={() => void submit()} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.lg },
});
