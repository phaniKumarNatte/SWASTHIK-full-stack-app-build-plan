import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../theme';
import { Icon, type IconName } from './ui';

export function ListGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={{ marginTop: spacing.xl }}>
      {title && (
        <Text style={styles.group} accessibilityRole="header">
          {title}
        </Text>
      )}
      <View style={styles.box}>{children}</View>
    </View>
  );
}

export function ListRow({
  icon,
  label,
  detail,
  right,
  danger = false,
  onPress,
}: {
  icon: IconName;
  label: string;
  detail?: string | undefined;
  right?: ReactNode;
  danger?: boolean;
  onPress?: () => void;
}) {
  const color = danger ? colors.danger : colors.text;
  const content = (
    <>
      <Icon name={icon} color={danger ? colors.danger : colors.primary} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.label, { color }]}>{label}</Text>
        {detail && <Text style={styles.detail}>{detail}</Text>}
      </View>
      {right ?? (onPress && <Icon name="chevron-forward" size={18} color={colors.textMuted} />)}
    </>
  );
  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  box: {
    marginHorizontal: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    backgroundColor: colors.background,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  label: { fontSize: 15, fontWeight: '500' },
  detail: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
});
