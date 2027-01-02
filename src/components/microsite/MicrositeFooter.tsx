import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { MerakiEmblem, MerakiLogo } from '@/components/brand/MerakiLogo';
import { Container } from '@/components/ui/Container';
import { Divider } from '@/components/ui/Divider';
import { ROUTES } from '@/config/routes';
import { getSectionThemeStyle, isDarkSurface, normalizeHexColor } from '@/lib/theme/colorTheme';
import type { MicrositeNavLink } from './MicrositeHeader';
import type { CompanyProfile, ProjectRecord } from '@/types';

export interface MicrositeFooterProps {
  readonly project: ProjectRecord;
  readonly company: CompanyProfile;
  readonly navItems: readonly MicrositeNavLink[];
  readonly footerBg?: string;
}

export function MicrositeFooter({ project, company, navItems, footerBg }: MicrositeFooterProps) {
  const year = new Date().getFullYear();
  const isMeraki = company.brandName.toLowerCase().includes('meraki');
  const normFooterBg = normalizeHexColor(footerBg);
  const isDark = normFooterBg ? isDarkSurface(normFooterBg) : true;

  return (
    <footer
      style={getSectionThemeStyle(normFooterBg)}
      className="overflow-x-clip bg-surface-deep text-ink-inverse"
    >
      <Container className="py-16 sm:py-20">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="min-w-0 md:col-span-5">
            <a href="#top" className="inline-flex max-w-full items-center gap-3 text-ink-inverse">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-ink-inverse/20 bg-ink-inverse/5">
                <MerakiEmblem tone={isDark ? 'dark' : 'light'} className="h-6 w-6" />
              </span>
              <span className="break-words font-display text-2xl font-semibold tracking-[0.01em]">
                {project.name}
              </span>
            </a>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-inverse-muted">
              {project.subtitle}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {project.isDemoData === true ? (
                <span className="inline-flex items-center rounded-sm border border-ink-inverse/20 bg-ink-inverse/5 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-ink-inverse-muted">
                  Illustrative Project
                </span>
              ) : null}
            </div>
          </div>

          <div className="min-w-0 md:col-span-3">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-inverse-muted">
              Sections
            </h2>
            <ul className="mt-5 space-y-2.5 text-sm">
              {navItems.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="text-ink-inverse/85 transition-colors hover:text-ink-inverse"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="#enquire"
                  className="text-ink-inverse/85 transition-colors hover:text-ink-inverse"
                >
                  Enquire
                </a>
              </li>
            </ul>
          </div>

          <div className="min-w-0 md:col-span-4">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-inverse-muted">
              Presented By
            </h2>
            <div className="mt-4 max-w-full overflow-hidden">
              {company.logo?.url || isMeraki ? (
                <MerakiLogo
                  variant="horizontal"
                  tone={isDark ? 'dark' : 'light'}
                  customLogoUrl={company.logo?.url}
                  brandName={company.brandName}
                  className="max-w-full origin-left md:scale-[0.88] lg:scale-100"
                />
              ) : (
                <p className="text-sm text-ink-inverse/85">{company.legalName}</p>
              )}
            </div>
            {project.registrations.map((reg) => (
              <p
                key={reg.reraNumber}
                className="mt-3 break-all font-mono text-[11px] text-ink-inverse-muted"
              >
                {reg.label}: {reg.reraNumber}
              </p>
            ))}

            <Link
              to={ROUTES.root}
              className="mt-6 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-[#D58E6D] transition-colors hover:text-ink-inverse"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Return to {company.brandName}</span>
            </Link>
          </div>
        </div>

        <Divider tone="inverse" className="my-10" />

        <div className="flex flex-col gap-3 text-xs text-ink-inverse-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {project.name} · {company.brandName}
          </p>
          {project.isDemoData ? (
            <p className="font-mono text-[11px]">
              Illustrative project presentation — details are representative and not a formal offering.
            </p>
          ) : null}
        </div>
      </Container>
    </footer>
  );
}
