import type { CSSProperties, ReactNode } from 'react';
import { SiteFooter, SiteHeader, SkipLink } from '@/components/layout';
import type { ProjectTheme } from '@/types';

export interface MicrositeShellProps {
  readonly projectName: string;
  readonly locationLabel?: string;
  readonly theme?: ProjectTheme;
  readonly headerRightSlot?: ReactNode;
  readonly footerNote?: string;
  readonly children: ReactNode;
}

/**
 * Architectural shell reserved for independent project microsites (`/projects/:slug`).
 * Supports per-project CSS token overrides without coupling UI components to specific projects.
 */
export function MicrositeShell({
  projectName,
  locationLabel,
  theme,
  headerRightSlot,
  footerNote = 'Independent Project Microsite',
  children,
}: MicrositeShellProps) {
  const styleOverrides: CSSProperties = {
    ...(theme?.primaryColor ? ({ '--re-brand': theme.primaryColor } as CSSProperties) : {}),
    ...(theme?.accentColor ? ({ '--re-accent': theme.accentColor } as CSSProperties) : {}),
    ...(theme?.surfaceColor ? ({ '--re-canvas': theme.surfaceColor } as CSSProperties) : {}),
  };

  return (
    <div style={styleOverrides} className="flex min-h-svh flex-col bg-canvas text-ink">
      <SkipLink targetId="microsite-content" />
      <SiteHeader
        brandName={projectName}
        subtitle={locationLabel}
        rightSlot={headerRightSlot}
      />
      <main id="microsite-content" className="flex-1">
        {children}
      </main>
      <SiteFooter brandName={projectName} note={footerNote} version="0.1.0" />
    </div>
  );
}
