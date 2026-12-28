import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../theme';
import type { CategoryLook } from './category';

export function CategoryTile({
  label,
  look,
  shape = 'circle',
  onPress,
}: {
  label: string;
  look: CategoryLook;
  shape?: 'circle' | 'card';
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        shape === 'card' && styles.card,
        pressed && { opacity: 0.6 },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: look.background }]}>
        <MaterialCommunityIcons name={look.icon} size={24} color={look.color} />
      </View>
      <Text style={styles.label} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

export function TileGrid({ children }: { children: ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: spacing.sm },
  tile: { width: '25%', alignItems: 'center', paddingVertical: spacing.sm, paddingHorizontal: 2 },
  card: { paddingVertical: spacing.md },
  icon: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { marginTop: 6, fontSize: 12, lineHeight: 16, textAlign: 'center', color: colors.text },
});
