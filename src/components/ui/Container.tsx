import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface ContainerProps extends HTMLAttributes<HTMLDivElement> {
  readonly width?: 'default' | 'narrow' | 'full';
}

const widthClasses: Record<NonNullable<ContainerProps['width']>, string> = {
  default: 'max-w-7xl',
  narrow: 'max-w-4xl',
  full: 'max-w-none',
};

export function Container({ width = 'default', className, ...props }: ContainerProps) {
  return (
    <div
      className={cn('mx-auto w-full px-5 sm:px-8 lg:px-10', widthClasses[width], className)}
      {...props}
    />
  );
}
