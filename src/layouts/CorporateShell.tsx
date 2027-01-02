import type { ReactNode } from 'react';
import { CorporateFooter, CorporateHeader, SkipLink } from '@/components/layout';
import type { NavItem } from '@/data/corporate';
import { getSectionThemeStyle } from '@/lib/theme/colorTheme';
import type { CompanyProfile } from '@/types';

export interface CorporateShellProps {
  readonly company: CompanyProfile;
  readonly navItems: readonly NavItem[];
  readonly children: ReactNode;
  readonly footerIntro?: string;
  readonly footerLinks?: readonly NavItem[];
  readonly footerCopyright?: string;
  readonly pageBg?: string;
  readonly headerBg?: string;
  readonly footerBg?: string;
  readonly ctaHref?: string;
  readonly heroIsLight?: boolean;
}

/**
 * Full-bleed editorial shell for the corporate website homepage and Founder page.
 */
export function CorporateShell({
  company,
  navItems,
  children,
  footerIntro,
  footerLinks,
  footerCopyright,
  pageBg,
  headerBg,
  footerBg,
  ctaHref,
  heroIsLight = false,
}: CorporateShellProps) {
  return (
    <div id="top" style={getSectionThemeStyle(pageBg)} className="flex min-h-svh flex-col bg-canvas text-ink">
      <SkipLink targetId="corporate-main" />
      <CorporateHeader
        brandName={company.brandName}
        logoUrl={company.logo?.url}
        navItems={navItems}
        headerBg={headerBg}
        ctaHref={ctaHref}
        heroIsLight={heroIsLight}
      />
      <main id="corporate-main" className="flex-1">
        {children}
      </main>
      <CorporateFooter
        company={company}
        navItems={navItems}
        introOverride={footerIntro}
        linksOverride={footerLinks}
        copyrightOverride={footerCopyright}
        footerBg={footerBg}
      />
    </div>
  );
}
