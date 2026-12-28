import { StyleSheet, TextInput, View } from 'react-native';
import { useI18n } from '../i18n';
import { colors, radius, spacing } from '../theme';
import { Icon, IconButton } from './ui';

export function SearchBox({
  value,
  onChange,
  placeholder,
  autoFocus = false,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoFocus?: boolean;
}) {
  const { t } = useI18n();
  return (
    <View style={styles.box}>
      <Icon name="search" size={20} color={colors.textMuted} />
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        value={value}
        onChangeText={onChange}
        autoFocus={autoFocus}
        autoCorrect={false}
        returnKeyType="search"
        maxLength={80}
        style={styles.input}
      />
      {value !== '' && (
        <IconButton
          name="close-circle"
          size={18}
          color={colors.textMuted}
          label={t('reset')}
          onPress={() => onChange('')}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 46,
    paddingHorizontal: spacing.sm,
    fontSize: 15,
    color: colors.text,
  },
});
