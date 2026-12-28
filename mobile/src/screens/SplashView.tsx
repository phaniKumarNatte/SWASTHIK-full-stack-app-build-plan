import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Logo } from '../components/Logo';
import { colors, spacing } from '../theme';
import { en } from '../i18n/en';

/** Continues the native splash while the app starts. The language is not known yet. */
export function SplashView() {
  return (
    <View style={styles.screen}>
      <Logo size={120} />
      <Text style={styles.name}>SWASTHIK</Text>
      <Text style={styles.tagline}>{en.tagline}</Text>
      <Text style={styles.subtext}>{en.splashSubtext}</Text>
      <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xxl }} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  name: {
    marginTop: spacing.lg,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 2,
    color: colors.primary,
  },
  tagline: { marginTop: spacing.sm, fontSize: 16, fontWeight: '600', color: colors.text },
  subtext: { marginTop: 4, fontSize: 14, color: colors.textMuted, textAlign: 'center' },
});
