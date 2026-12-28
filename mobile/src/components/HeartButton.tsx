import { StyleSheet } from 'react-native';
import { type SavedKind, useSaved } from '../context/saved';
import { useI18n } from '../i18n';
import { useRequireLogin } from '../navigation/hooks';
import { colors, radius } from '../theme';
import { IconButton } from './ui';

export function HeartButton({
  kind,
  item,
  overlay = false,
}: {
  kind: SavedKind;
  item: { id: string; isSaved: boolean };
  /** White circle, for use on top of a photo. */
  overlay?: boolean;
}) {
  const { t } = useI18n();
  const { isSaved, toggle } = useSaved(kind, item);
  const requireLogin = useRequireLogin();
  const label =
    kind === 'offers'
      ? t(isSaved ? 'unsaveOffer' : 'saveOffer')
      : t(isSaved ? 'unsaveStore' : 'saveStore');
  return (
    <IconButton
      name={isSaved ? 'heart' : 'heart-outline'}
      label={label}
      color={isSaved ? colors.primary : overlay ? colors.text : colors.textMuted}
      onPress={() => {
        if (requireLogin()) void toggle();
      }}
      {...(overlay && { style: styles.overlay })}
    />
  );
}

const styles = StyleSheet.create({
  overlay: { backgroundColor: colors.white, borderRadius: radius.pill },
});
