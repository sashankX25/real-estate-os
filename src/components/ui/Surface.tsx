import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface SurfaceProps extends HTMLAttributes<HTMLDivElement> {
  readonly variant?: 'default' | 'muted' | 'elevated';
  readonly padded?: boolean;
}

const variantClasses: Record<NonNullable<SurfaceProps['variant']>, string> = {
  default: 'bg-surface border border-border',
  muted: 'bg-surface-muted border border-border',
  elevated: 'bg-surface-elevated border border-border shadow-sm',
};

export function Surface({ variant = 'default', padded = true, className, ...props }: SurfaceProps) {
  return (
    <div
      className={cn('rounded-md', variantClasses[variant], padded && 'p-5 sm:p-6', className)}
      {...props}
    />
  );
}
