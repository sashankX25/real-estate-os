import type { ReactNode } from 'react';
import { CorporateFooter, CorporateHeader, SkipLink } from '@/components/layout';
import type { NavItem } from '@/data/corporate';
import type { CompanyProfile } from '@/types';

export interface CorporateShellProps {
  readonly company: CompanyProfile;
  readonly navItems: readonly NavItem[];
  readonly children: ReactNode;
  readonly footerIntro?: string;
  readonly footerLinks?: readonly NavItem[];
  readonly footerCopyright?: string;
}

/**
 * Full-bleed editorial shell for the corporate website homepage.
 */
export function CorporateShell({
  company,
  navItems,
  children,
  footerIntro,
  footerLinks,
  footerCopyright,
}: CorporateShellProps) {
  return (
    <div id="top" className="flex min-h-svh flex-col bg-canvas text-ink">
      <SkipLink targetId="corporate-main" />
      <CorporateHeader
        brandName={company.brandName}
        logoUrl={company.logo?.url}
        navItems={navItems}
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
      />
    </div>
  );
}
