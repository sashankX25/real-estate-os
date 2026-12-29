import type { ReactNode } from 'react';
import { SiteFooter, SiteHeader, SkipLink } from '@/components/layout';
import { Badge } from '@/components/ui';
import { siteMeta } from '@/config/site';

export interface AppShellProps {
  readonly children: ReactNode;
  readonly headerRightSlot?: ReactNode;
}

/**
 * Primary reusable application shell for the platform foundation and corporate pages.
 */
export function AppShell({ children, headerRightSlot }: AppShellProps) {
  return (
    <div className="flex min-h-svh flex-col bg-canvas text-ink">
      <SkipLink targetId="main-content" />
      <SiteHeader
        brandName={siteMeta.name}
        subtitle={`${siteMeta.phase} · ${siteMeta.phaseLabel}`}
        rightSlot={
          headerRightSlot ?? (
            <Badge tone="accent" aria-label="Environment mode">
              Demo Mode
            </Badge>
          )
        }
      />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter
        brandName={siteMeta.name}
        note={siteMeta.modeLabel}
        version={siteMeta.version}
      />
    </div>
  );
}
