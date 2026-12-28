import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Header, Icon } from '../components/ui';
import { config } from '../config';
import { useToast } from '../context/toast';
import { type TextKey, useI18n } from '../i18n';
import type { ScreenProps } from '../navigation/types';
import { colors, spacing } from '../theme';
import { sendEmail } from '../utils/links';

const QUESTIONS: [TextKey, TextKey][] = [
  ['faq1Q', 'faq1A'],
  ['faq2Q', 'faq2A'],
  ['faq3Q', 'faq3A'],
  ['faq4Q', 'faq4A'],
  ['faq5Q', 'faq5A'],
];

export function HelpScreen({ navigation }: ScreenProps<'Help'>) {
  const { t } = useI18n();
  const toast = useToast();
  const [open, setOpen] = useState<TextKey | null>(null);
  const { supportEmail } = config;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Header title={t('helpSupport')} onBack={navigation.goBack} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <Text style={styles.heading} accessibilityRole="header">
          {t('faq')}
        </Text>
        {QUESTIONS.map(([question, answer]) => {
          const expanded = open === question;
          return (
            <View key={question} style={styles.item}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                aria-expanded={expanded}
                onPress={() => setOpen(expanded ? null : question)}
                style={styles.question}
              >
                <Text style={styles.questionText}>{t(question)}</Text>
                <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={18} />
              </Pressable>
              {expanded && <Text style={styles.answer}>{t(answer)}</Text>}
            </View>
          );
        })}
        {supportEmail && (
          <Button
            icon="mail-outline"
            title={t('contactSwasthik')}
            style={{ marginTop: spacing.xl }}
            onPress={() =>
              void sendEmail(supportEmail).then((ok) => {
                if (!ok) toast(t('cannotOpen'));
              })
            }
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 17, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  item: { borderBottomWidth: 1, borderBottomColor: colors.border },
  question: { flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: spacing.md },
  questionText: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  answer: { fontSize: 14, lineHeight: 21, color: colors.textMuted, paddingBottom: spacing.lg },
});
