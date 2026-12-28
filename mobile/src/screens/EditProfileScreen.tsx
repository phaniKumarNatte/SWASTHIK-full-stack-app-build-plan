import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api, toApiError } from '../api/client';
import type { Me } from '../api/types';
import { Avatar } from '../components/Avatar';
import { TextField } from '../components/TextField';
import { Badge, Button, Header } from '../components/ui';
import { useAuth } from '../context/auth';
import { useToast } from '../context/toast';
import { useI18n } from '../i18n';
import type { ScreenProps } from '../navigation/types';
import { colors, spacing } from '../theme';
import { isPhotoType, MAX_PHOTO_BYTES, uploadPhoto } from '../utils/upload';

export function EditProfileScreen({ navigation }: ScreenProps<'EditProfile'>) {
  const { user } = useAuth();
  // Signing out resets navigation; nothing to show in the moment before that.
  return user ? <Form user={user} onDone={navigation.goBack} /> : null;
}

function Form({ user, onDone }: { user: Me; onDone: () => void }) {
  const { t, errorText } = useI18n();
  const { setUser } = useAuth();
  const toast = useToast();
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [email, setEmail] = useState(user.email ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<'photo' | 'form' | null>(null);
  const contactChanged = phone.trim() !== (user.phone ?? '') || email.trim() !== (user.email ?? '');

  const run = async (kind: 'photo' | 'form', work: () => Promise<void>) => {
    setBusy(kind);
    setFailure(null);
    setFields({});
    try {
      await work();
    } catch (err) {
      const error = toApiError(err);
      setFields(error.fields);
      setFailure(errorText(error));
    } finally {
      setBusy(null);
    }
  };

  const changePhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;
    await run('photo', async () => {
      const blob = await (await fetch(asset.uri)).blob();
      const contentType = asset.mimeType ?? blob.type;
      if (!isPhotoType(contentType)) return setFailure(t('photoType'));
      if (blob.size > MAX_PHOTO_BYTES) return setFailure(t('photoTooLarge'));
      const avatarKey = await uploadPhoto(blob, contentType);
      setUser(await api.patch<Me>('/me', { avatarKey }));
    });
  };

  const save = () =>
    run('form', async () => {
      if (fullName.trim().length < 2) return setFields({ fullName: t('required') });
      if (fullName.trim() !== user.fullName)
        setUser(await api.patch<Me>('/me', { fullName: fullName.trim() }));
      if (contactChanged)
        setUser(
          await api.patch<Me>('/me/contact', {
            phone: phone.trim() || null,
            email: email.trim() || null,
            ...(currentPassword && { currentPassword }),
          }),
        );
      toast(t('profileSaved'));
      onDone();
    });

  const status = (verified: boolean) => (
    <Badge
      label={t(verified ? 'verified' : 'notVerified')}
      tone={verified ? 'success' : 'warning'}
    />
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Header title={t('editProfile')} onBack={onDone} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={{ alignItems: 'center' }}>
          <Avatar uri={user.avatarUrl} name={user.fullName} size={96} />
          <Button
            variant="text"
            title={t('changePhoto')}
            loading={busy === 'photo'}
            disabled={busy !== null}
            onPress={() => void changePhoto()}
          />
          {user.avatarUrl && (
            <Button
              compact
              variant="text"
              title={t('removePhoto')}
              disabled={busy !== null}
              onPress={() =>
                void run('photo', async () =>
                  setUser(await api.patch<Me>('/me', { avatarKey: null })),
                )
              }
            />
          )}
        </View>
        <TextField
          label={t('fullName')}
          value={fullName}
          onChangeText={setFullName}
          error={fields.fullName}
          autoComplete="name"
          maxLength={120}
        />
        <View style={{ gap: 6 }}>
          <TextField
            label={t('mobileNumber')}
            value={phone}
            onChangeText={setPhone}
            error={fields.phone}
            keyboardType="phone-pad"
            autoComplete="tel"
          />
          {user.phone && status(user.phoneVerified)}
        </View>
        <View style={{ gap: 6 }}>
          <TextField
            label={t('gmailId')}
            value={email}
            onChangeText={setEmail}
            error={fields.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          {user.email && status(user.emailVerified)}
        </View>
        {contactChanged && user.hasPassword && (
          <TextField
            label={t('currentPassword')}
            hint={t('contactPasswordHint')}
            value={currentPassword}
            onChangeText={setCurrentPassword}
            error={fields.currentPassword}
            secret
            autoComplete="current-password"
          />
        )}
        {failure && (
          <Text style={{ color: colors.danger }} role="alert">
            {failure}
          </Text>
        )}
        <Button
          title={t('save')}
          loading={busy === 'form'}
          disabled={busy !== null}
          onPress={() => void save()}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({ content: { padding: spacing.xl, gap: spacing.lg } });
