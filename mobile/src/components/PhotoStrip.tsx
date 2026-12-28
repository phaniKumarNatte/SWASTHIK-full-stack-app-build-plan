import { useState } from 'react';
import { FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { colors, radius, spacing } from '../theme';
import { Picture } from './Picture';

const HEIGHT = 240;

/** Swipeable full-width photos, or one placeholder when there are none. */
export function PhotoStrip({
  urls,
  categorySlug,
  label,
}: {
  urls: string[];
  categorySlug: string;
  label: string;
}) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const photos: (string | null)[] = urls.length ? urls : [null];
  return (
    <View>
      <FlatList
        horizontal
        pagingEnabled
        data={photos}
        keyExtractor={(uri, i) => uri ?? String(i)}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(event) =>
          setIndex(Math.round(event.nativeEvent.contentOffset.x / width))
        }
        renderItem={({ item }) => (
          <Picture
            uri={item}
            categorySlug={categorySlug}
            label={label}
            iconSize={88}
            style={{ width, height: HEIGHT }}
          />
        )}
      />
      {photos.length > 1 && (
        <Text style={styles.count}>
          {index + 1}/{photos.length}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  count: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.md,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: colors.overlay,
    color: colors.white,
    fontSize: 12,
  },
});
