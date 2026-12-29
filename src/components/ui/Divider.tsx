import { cn } from '@/lib/utils';

export interface DividerProps {
  readonly tone?: 'default' | 'inverse';
  readonly className?: string;
}

export function Divider({ tone = 'default', className }: DividerProps) {
  return (
    <hr
      className={cn(
        'border-0 border-t',
        tone === 'inverse' ? 'border-border-inverse' : 'border-border',
        className,
      )}
    />
  );
}
