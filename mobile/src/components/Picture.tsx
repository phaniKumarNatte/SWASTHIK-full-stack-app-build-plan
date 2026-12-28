import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { useCatalog } from '../context/catalog';
import { categoryLook } from './category';

/** An uploaded image, or the category's icon when there is none or it fails to load. */
export function Picture({
  uri,
  categorySlug,
  label,
  iconSize = 32,
  style,
}: {
  uri: string | null;
  categorySlug?: string;
  label?: string;
  iconSize?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const { findCategory } = useCatalog();
  const look = categoryLook(categorySlug ? findCategory(categorySlug)?.icon : undefined);
  return (
    <View style={[styles.box, { backgroundColor: look.background }, style]}>
      {uri && uri !== failedUri ? (
        <Image
          source={uri}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          onError={() => setFailedUri(uri)}
          {...(label ? { accessibilityLabel: label } : { accessible: false })}
        />
      ) : (
        <MaterialCommunityIcons name={look.icon} size={iconSize} color={look.color} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
