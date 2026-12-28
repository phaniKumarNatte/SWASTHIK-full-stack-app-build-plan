import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { api, toApiError } from '../api/client';
import { TextField } from '../components/TextField';
import { Button, Header } from '../components/ui';
import { useToast } from '../context/toast';
import { useI18n } from '../i18n';
import type { ScreenProps } from '../navigation/types';
import { colors, spacing } from '../theme';

export function NewEnquiryScreen({ navigation, route }: ScreenProps<'NewEnquiry'>) {
  const { t, errorText } = useI18n();
  const toast = useToast();
  const { businessId, businessName, offerId } = route.params;
  const [message, setMessage] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const [isBusy, setBusy] = useState(false);

  const send = async () => {
    setBusy(true);
    setFailure(null);
    try {
      await api.post('/enquiries', {
        businessId,
        message: message.trim(),
        ...(offerId && { offerId }),
      });
      toast(t('enquirySent'));
      navigation.replace('Enquiries');
    } catch (err) {
      setFailure(errorText(toApiError(err)));
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Header title={t('newEnquiry', { business: businessName })} onBack={navigation.goBack} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}
      >
        <TextField
          label={t('yourMessage')}
          value={message}
          onChangeText={setMessage}
          multiline
          maxLength={1000}
          style={{ minHeight: 140, textAlignVertical: 'top', paddingTop: spacing.md }}
        />
        {failure && (
          <Text style={{ color: colors.danger }} role="alert">
            {failure}
          </Text>
        )}
        <Button
          title={t('send')}
          loading={isBusy}
          disabled={!message.trim()}
          onPress={() => void send()}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
