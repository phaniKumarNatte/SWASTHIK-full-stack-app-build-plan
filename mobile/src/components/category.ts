import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';

type Glyph = ComponentProps<typeof MaterialCommunityIcons>['name'];
export interface CategoryLook {
  icon: Glyph;
  color: string;
  background: string;
}

/** Keyed by the `icon` name administrators choose for a category. */
const LOOKS: Record<string, CategoryLook> = {
  utensils: { icon: 'silverware-fork-knife', color: '#C2410C', background: '#FFEDD5' },
  'shopping-bag': { icon: 'shopping-outline', color: '#9333EA', background: '#F3E8FF' },
  'heart-pulse': { icon: 'heart-pulse', color: '#0F766E', background: '#CCFBF1' },
  monitor: { icon: 'monitor-cellphone', color: '#1D4ED8', background: '#DBEAFE' },
  gem: { icon: 'diamond-stone', color: '#B45309', background: '#FEF3C7' },
  briefcase: { icon: 'briefcase-outline', color: '#475569', background: '#E2E8F0' },
  'shopping-cart': { icon: 'cart-outline', color: '#15803D', background: '#DCFCE7' },
  shirt: { icon: 'tshirt-crew-outline', color: '#BE185D', background: '#FCE7F3' },
  house: { icon: 'sofa-outline', color: '#B45309', background: '#FEF3C7' },
  baby: { icon: 'teddy-bear', color: '#C2410C', background: '#FFEDD5' },
  pill: { icon: 'pill', color: '#0F766E', background: '#CCFBF1' },
  sparkles: { icon: 'lipstick', color: '#BE185D', background: '#FCE7F3' },
  dumbbell: { icon: 'dumbbell', color: '#1D4ED8', background: '#DBEAFE' },
  calendar: { icon: 'party-popper', color: '#9333EA', background: '#F3E8FF' },
  wrench: { icon: 'wrench-outline', color: '#475569', background: '#E2E8F0' },
};

const FALLBACK: CategoryLook = {
  icon: 'storefront-outline',
  color: '#BE123C',
  background: '#FFE4E6',
};

export const categoryLook = (icon: string | undefined): CategoryLook =>
  (icon ? LOOKS[icon] : undefined) ?? FALLBACK;
