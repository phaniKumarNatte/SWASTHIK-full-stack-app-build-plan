import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export function Avatar({ uri, name, size }: { uri: string | null; name: string; size: number }) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (uri) return <Image source={uri} style={shape} contentFit="cover" accessible={false} />;
  return (
    <View style={[styles.box, shape]}>
      <Text style={{ fontSize: size / 2.4, fontWeight: '700', color: colors.primary }}>
        {name.trim().charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
