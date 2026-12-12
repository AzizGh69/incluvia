import { Accessibility, Ear, Eye, Gauge, Infinity as InfinityIcon, type LucideIcon, type LucideProps } from 'lucide-react';
import type { NeedKey } from '../i18n';

/**
 * One icon per need. Autism / sensory uses the infinity symbol rather than the
 * puzzle piece, which many autistic people reject.
 */
export const needIcons: Record<NeedKey | 'overall', LucideIcon> = {
  overall: Gauge,
  mobility: Accessibility,
  sensory: InfinityIcon,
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
