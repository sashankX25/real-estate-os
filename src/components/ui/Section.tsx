import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface SectionProps extends HTMLAttributes<HTMLElement> {
  readonly tone?: 'canvas' | 'muted' | 'surface' | 'deep';
  readonly spacing?: 'compact' | 'default' | 'spacious';
}

const toneClasses: Record<NonNullable<SectionProps['tone']>, string> = {
  canvas: 'bg-canvas text-ink',
  muted: 'bg-surface-muted text-ink',
  surface: 'bg-surface text-ink',
  deep: 'bg-surface-deep text-ink-inverse',
};

const spacingClasses: Record<NonNullable<SectionProps['spacing']>, string> = {
  compact: 'py-8 sm:py-12',
  default: 'py-12 sm:py-16 lg:py-20',
  spacious: 'py-16 sm:py-24 lg:py-28',
};

export function Section({
  tone = 'canvas',
  spacing = 'default',
  className,
  ...props
}: SectionProps) {
  return (
    <section className={cn(toneClasses[tone], spacingClasses[spacing], className)} {...props} />
  );
}
