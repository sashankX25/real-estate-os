import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { MerakiEmblem } from '@/components/brand/MerakiLogo';
import { Container } from '@/components/ui/Container';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';

export interface SiteHeaderProps {
  readonly brandName: string;
  readonly subtitle?: string;
  readonly rightSlot?: ReactNode;
  readonly className?: string;
}

export function SiteHeader({ brandName, subtitle, rightSlot, className }: SiteHeaderProps) {
  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b border-border bg-canvas/90 backdrop-blur-md',
        className,
      )}
    >
      <Container className="flex h-[var(--re-header-height)] items-center justify-between gap-4">
        <Link
          to={ROUTES.root}
          className="group flex min-w-0 items-center gap-3 text-ink focus-visible:rounded-sm"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-[#1F2421] transition-colors group-hover:bg-[#2A312D]">
            <MerakiEmblem tone="dark" className="h-6 w-6" />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-display text-xl font-semibold leading-none tracking-[-0.01em] text-ink">
              {brandName}
            </span>
            {subtitle ? (
              <span className="mt-0.5 block truncate text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                {subtitle}
              </span>
            ) : null}
          </span>
        </Link>

        {rightSlot ? <div className="flex shrink-0 items-center gap-3">{rightSlot}</div> : null}
      </Container>
    </header>
  );
}
