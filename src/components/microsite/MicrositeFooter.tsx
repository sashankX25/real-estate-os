import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { MerakiEmblem, MerakiLogo } from '@/components/brand/MerakiLogo';
import { Container } from '@/components/ui/Container';
import { Divider } from '@/components/ui/Divider';
import { ROUTES } from '@/config/routes';
import { openCookieSettingsModal } from '@/lib/privacy/consent';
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
      data-surface={isDark ? 'dark' : 'light'}
      style={{
        ...(isDark && !normFooterBg
          ? ({ '--re-accent': '#e0a07d' } as React.CSSProperties)
          : {}),
        ...(getSectionThemeStyle(normFooterBg) ?? {}),
        ...(!isDark
          ? ({
              '--re-ink-inverse': '#1a1c1a',
              '--re-ink-inverse-muted': '#4b534d',
              '--re-border-inverse': 'rgba(26, 28, 26, 0.16)',
            } as React.CSSProperties)
          : {}),
      }}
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
              <div
                key={`${reg.label}-${reg.reraNumber}`}
                className="mt-3 space-y-0.5 break-all font-mono text-[11px] text-ink-inverse-muted"
              >
                <p>
                  {reg.label}: {reg.reraNumber || reg.applicabilityStatus?.replace(/_/g, ' ') || '—'}
                </p>
                {reg.authorityUrl?.trim() ? (
                  <a
                    href={reg.authorityUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-block text-accent underline underline-offset-2 hover:text-ink-inverse"
                  >
                    Official RERA Authority Website
                  </a>
                ) : null}
              </div>
            ))}

            <Link
              to={ROUTES.root}
              className="mt-6 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-accent transition-colors hover:text-ink-inverse"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Return to {company.brandName}</span>
            </Link>
          </div>
        </div>

        <Divider tone="inverse" className="my-10" />

        <div className="flex flex-col gap-4 text-xs text-ink-inverse-muted sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p>
              © {year} {project.name} · {company.brandName}
            </p>
            {project.registrations.length > 0 ? (
              <p className="text-[11px] opacity-80">
                Visitors are advised to verify official project details on the relevant State RERA authority portal.
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link to={ROUTES.privacy} className="transition-colors hover:text-ink-inverse">
              Privacy
            </Link>
            <Link to={ROUTES.disclaimer} className="transition-colors hover:text-ink-inverse">
              Disclaimer
            </Link>
            <button
              type="button"
              onClick={openCookieSettingsModal}
              className="cursor-pointer underline decoration-accent/60 underline-offset-4 transition-colors hover:text-ink-inverse"
            >
              Cookie Settings
            </button>
          </div>
        </div>
      </Container>
    </footer>
  );
}
