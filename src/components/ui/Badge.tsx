import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type BadgeTone = 'brand' | 'accent' | 'neutral' | 'available' | 'reserved' | 'sold';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  readonly tone?: BadgeTone;
}

const toneClasses: Record<BadgeTone, string> = {
  brand: 'bg-brand-soft text-brand border-brand/15',
  accent: 'bg-accent-soft text-accent border-accent/20',
  neutral: 'bg-status-neutral-bg text-status-neutral border-border',
  available: 'bg-status-available-bg text-status-available border-status-available/20',
  reserved: 'bg-status-reserved-bg text-status-reserved border-status-reserved/20',
  sold: 'bg-status-sold-bg text-status-sold border-status-sold/20',
};

export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.08em]',
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  );
}
