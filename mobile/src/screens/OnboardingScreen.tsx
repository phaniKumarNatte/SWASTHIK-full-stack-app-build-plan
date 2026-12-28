import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { type ComponentProps, useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/ui';
import { type TextKey, useI18n } from '../i18n';
import { markOnboarded } from '../navigation/startup';
import type { ScreenProps } from '../navigation/types';
import { colors, radius, spacing } from '../theme';

type Glyph = ComponentProps<typeof MaterialCommunityIcons>['name'];

const PAGES: { title: TextKey; body: TextKey; main: Glyph; around: [Glyph, Glyph, Glyph] }[] = [
  {
    title: 'onboarding1Title',
    body: 'onboarding1Body',
    main: 'map-marker-radius',
    around: ['silverware-fork-knife', 'storefront', 'tag'],
  },
  {
    title: 'onboarding2Title',
    body: 'onboarding2Body',
    main: 'shopping',
    around: ['percent', 'ticket-percent', 'heart'],
  },
  {
    title: 'onboarding3Title',
    body: 'onboarding3Body',
    main: 'compass',
    around: ['hospital-building', 'silverware-fork-knife', 'wrench'],
  },
];

const SPOTS = [
  { top: 8, left: 8 },
  { top: 40, right: 0 },
  { bottom: 8, left: 28 },
] as const;

export function OnboardingScreen({ navigation }: ScreenProps<'Onboarding'>) {
  const { t } = useI18n();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(0);
  const list = useRef<FlatList<(typeof PAGES)[number]>>(null);
  const isLast = page === PAGES.length - 1;

  const finish = () => {
    void markOnboarded();
    navigation.replace('Login');
  };
  const next = () => {
    if (isLast) return finish();
    list.current?.scrollToOffset({ offset: width * (page + 1) });
    setPage(page + 1);
  };

  return (
    <View
      style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.lg }]}
    >
      <View style={styles.skip}>
        <Button variant="text" title={t('skip')} onPress={finish} />
      </View>
      <FlatList
        ref={list}
        data={PAGES}
        keyExtractor={(item) => item.title}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        onMomentumScrollEnd={(event) =>
          setPage(Math.round(event.nativeEvent.contentOffset.x / width))
        }
        renderItem={({ item }) => (
          <View style={[styles.page, { width }]}>
            <View
              style={styles.art}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <LinearGradient colors={['#FFE4E6', '#FFEDD5']} style={styles.disc}>
                <MaterialCommunityIcons name={item.main} size={112} color={colors.primary} />
              </LinearGradient>
              {item.around.map((icon, index) => (
                <View key={icon} style={[styles.bubble, SPOTS[index]]}>
                  <MaterialCommunityIcons name={icon} size={30} color={colors.primaryDark} />
                </View>
              ))}
            </View>
            <Text style={styles.title} accessibilityRole="header">
              {t(item.title)}
            </Text>
            <Text style={styles.body}>{t(item.body)}</Text>
          </View>
        )}
      />
      <View style={styles.dots}>
        {PAGES.map((item, index) => (
          <View key={item.title} style={[styles.dot, index === page && styles.dotActive]} />
        ))}
      </View>
      <Button
        title={t(isLast ? 'getStarted' : 'next')}
        icon="arrow-forward"
        onPress={next}
        style={{ marginHorizontal: spacing.xl }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  skip: { alignItems: 'flex-end' },
  page: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xxl },
  art: { width: 280, height: 280, alignItems: 'center', justifyContent: 'center' },
  disc: {
    width: 220,
    height: 220,
    borderRadius: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: {
    position: 'absolute',
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginTop: spacing.xxl,
    fontSize: 25,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
  },
  body: {
    marginTop: spacing.md,
    fontSize: 16,
    lineHeight: 24,
    color: colors.textMuted,
    textAlign: 'center',
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginVertical: spacing.xl },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { width: 24, backgroundColor: colors.primary },
});
