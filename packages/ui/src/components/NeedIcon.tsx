import { Accessibility, Ear, Eye, Gauge, type LucideIcon, type LucideProps } from 'lucide-react';
import type { NeedKey } from '../i18n';

/** One icon per need. */
export const needIcons: Record<NeedKey | 'overall', LucideIcon> = {
  overall: Gauge,
  mobility: Accessibility,
  vision: Eye,
  hearing: Ear,
};

export interface NeedIconProps extends LucideProps {
  need: NeedKey | 'overall';
}

/** Decorative icon: always put the need's name next to it. */
export function NeedIcon({ need, ...props }: NeedIconProps) {
  const Icon = needIcons[need];
  return <Icon aria-hidden focusable="false" {...props} />;
}
