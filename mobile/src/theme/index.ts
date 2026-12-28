import { Platform, type ViewStyle } from 'react-native';

export const colors = {
  primary: '#E11D48',
  primaryDark: '#D91B5C',
  primarySoft: '#FFF1F4',
  background: '#FFFFFF',
  surface: '#F8F9FA',
  border: '#E5E7EB',
  text: '#1E293B',
  textMuted: '#64748B',
  success: '#16A34A',
  successText: '#15803D',
  successSoft: '#ECFDF3',
  warningText: '#B45309',
  warningSoft: '#FFF7ED',
  danger: '#DC2626',
  link: '#2563EB',
  white: '#FFFFFF',
  overlay: 'rgba(15, 23, 42, 0.5)',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

export const cardShadow: ViewStyle = Platform.select({
  web: { boxShadow: '0 1px 6px rgba(15, 23, 42, 0.08)' },
  default: {
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
}) as ViewStyle;
