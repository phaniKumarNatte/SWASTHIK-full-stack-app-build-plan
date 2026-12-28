import { useId, useState } from 'react';
import { StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';
import { useI18n } from '../i18n';
import { colors, radius, spacing } from '../theme';
import { IconButton } from './ui';

interface Props extends TextInputProps {
  label: string;
  error?: string | undefined;
  hint?: string;
  /** Hides the text and adds a show/hide button. */
  secret?: boolean;
}

export function TextField({ label, error, hint, secret = false, style, ...input }: Props) {
  const { t } = useI18n();
  const [isVisible, setVisible] = useState(false);
  const [isFocused, setFocused] = useState(false);
  const id = useId();
  return (
    <View>
      <Text style={styles.label} nativeID={id}>
        {label}
      </Text>
      <View
        style={[
          styles.box,
          isFocused && { borderColor: colors.primary },
          !!error && { borderColor: colors.danger },
        ]}
      >
        <TextInput
          accessibilityLabel={label}
          accessibilityLabelledBy={id}
          aria-invalid={!!error}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={secret && !isVisible}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...(secret && { autoCapitalize: 'none', autoCorrect: false })}
          {...input}
          style={[styles.input, style]}
        />
        {secret && (
          <IconButton
            name={isVisible ? 'eye-off-outline' : 'eye-outline'}
            label={t(isVisible ? 'hidePassword' : 'showPassword')}
            color={colors.textMuted}
            onPress={() => setVisible(!isVisible)}
          />
        )}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : (
        hint && <Text style={styles.hint}>{hint}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 6 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.white,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    fontSize: 16,
    color: colors.text,
  },
  error: { color: colors.danger, fontSize: 13, marginTop: 4 },
  hint: { color: colors.textMuted, fontSize: 13, marginTop: 4 },
});
