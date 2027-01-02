import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react';
import { MerakiLogo } from '@/components/brand/MerakiLogo';
import { Container } from '@/components/ui/Container';
import { Divider } from '@/components/ui/Divider';
import { ROUTES } from '@/config/routes';
import type { NavItem } from '@/data/corporate';
import { openCookieSettingsModal } from '@/lib/privacy/consent';
import { getSectionThemeStyle, isDarkSurface, normalizeHexColor } from '@/lib/theme/colorTheme';
import type { CompanyProfile } from '@/types';

export interface CorporateFooterProps {
  readonly company: CompanyProfile;
  readonly navItems: readonly NavItem[];
  readonly introOverride?: string;
  readonly linksOverride?: readonly NavItem[];
  readonly copyrightOverride?: string;
  readonly footerBg?: string;
}

export function CorporateFooter({
  company,
  navItems,
  introOverride,
  linksOverride,
  copyrightOverride,
  footerBg,
}: CorporateFooterProps) {
  const year = new Date().getFullYear();
  const hasSocialLinks = company.contact.socialLinks.length > 0;
  const hasAnyContact = Boolean(
    company.contact.officeAddress.trim() ||
      company.contact.phone.trim() ||
      company.contact.email.trim(),
  );
  const isMeraki = company.brandName.toLowerCase().includes('meraki');
  const displayIntro = introOverride?.trim() || company.summary;
  const footerLinks = linksOverride && linksOverride.length > 0 ? linksOverride : null;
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
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          {/* Brand column */}
          <div className="min-w-0 md:col-span-5">
            <a href="#top" className="inline-flex items-center text-ink-inverse">
              {company.logo?.url || isMeraki ? (
                <MerakiLogo
                  variant="horizontal"
                  tone={isDark ? 'dark' : 'light'}
                  customLogoUrl={company.logo?.url}
                  brandName={company.brandName}
                />
              ) : (
                <span className="font-display text-2xl font-semibold tracking-[0.01em]">
                  {company.brandName}
                </span>
              )}
            </a>

            <p className="mt-5 max-w-sm text-sm leading-relaxed text-ink-inverse-muted">
              {displayIntro}
            </p>
          </div>

          {/* Navigation column */}
          <div className="min-w-0 md:col-span-3">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-inverse-muted">
              Navigation
            </h2>
            <ul className="mt-5 space-y-3 text-sm">
              {footerLinks
                ? footerLinks.map((item, idx) => (
                    <li key={`${item.href}-${idx}`}>
                      {item.href.startsWith('/') && !item.href.startsWith('/#') ? (
                        <Link
                          to={item.href}
                          className="text-ink-inverse/85 transition-colors hover:text-ink-inverse"
                        >
                          {item.label}
                        </Link>
                      ) : (
                        <a
                          href={item.href}
                          className="text-ink-inverse/85 transition-colors hover:text-ink-inverse"
                        >
                          {item.label}
                        </a>
                      )}
                    </li>
                  ))
                : (
                  <>
                    {navItems.map((item) => (
                      <li key={item.href}>
                        {item.href.startsWith('/') && !item.href.startsWith('/#') ? (
                          <Link
                            to={item.href}
                            className="text-ink-inverse/85 transition-colors hover:text-ink-inverse"
                          >
                            {item.label}
                          </Link>
                        ) : (
                          <a
                            href={item.href}
                            className="text-ink-inverse/85 transition-colors hover:text-ink-inverse"
                          >
                            {item.label}
                          </a>
                        )}
                      </li>
                    ))}
                    <li>
                      <a
                        href={ROUTES.corporate.enquire}
                        className="text-ink-inverse/85 transition-colors hover:text-ink-inverse"
                      >
                        Enquire
                      </a>
                    </li>
                  </>
                )}
            </ul>
          </div>

          {/* Contact column */}
          <div className="min-w-0 md:col-span-4">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-inverse-muted">
              Contact
            </h2>
            {hasAnyContact ? (
              <ul className="mt-5 space-y-4 text-sm text-ink-inverse/85">
                {company.contact.officeAddress.trim() ? (
                  <li className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <span className="break-words leading-relaxed">{company.contact.officeAddress}</span>
                  </li>
                ) : null}
                {company.contact.phone.trim() ? (
                  <li className="flex items-center gap-3">
                    <Phone className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <a
                      href={`tel:${company.contact.phone.replace(/\s+/g, '')}`}
                      className="transition-colors hover:text-ink-inverse"
                    >
                      {company.contact.phone}
                    </a>
                  </li>
                ) : null}
                {company.contact.email.trim() ? (
                  <li className="flex items-center gap-3">
                    <Mail className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <a
                      href={`mailto:${company.contact.email}`}
                      className="break-all transition-colors hover:text-ink-inverse"
                    >
                      {company.contact.email}
                    </a>
                  </li>
                ) : null}
              </ul>
            ) : (
              <div className="mt-5">
                <a
                  href={ROUTES.corporate.enquire}
                  className="inline-flex items-center gap-2 border-b border-accent/60 pb-1 text-sm font-medium text-ink-inverse transition-colors hover:border-ink-inverse hover:text-accent"
                >
                  <span>Enquire with our team</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            )}

            {hasSocialLinks ? (
              <div className="mt-6 flex flex-wrap gap-4">
                {company.contact.socialLinks.map((social) => (
                  <a
                    key={social.url}
                    href={social.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.12em] text-ink-inverse-muted transition-colors hover:text-ink-inverse"
                  >
                    <span>{social.label}</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <Divider tone="inverse" className="my-10" />

        <div className="flex flex-col gap-4 text-xs text-ink-inverse-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            {copyrightOverride?.trim() || `© ${year} ${company.legalName}.`}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link to={ROUTES.privacy} className="transition-colors hover:text-ink-inverse">
              Privacy
            </Link>
            <Link to={ROUTES.cookies} className="transition-colors hover:text-ink-inverse">
              Cookies
            </Link>
            <Link to={ROUTES.terms} className="transition-colors hover:text-ink-inverse">
              Terms
            </Link>
            <Link to={ROUTES.disclaimer} className="transition-colors hover:text-ink-inverse">
              Disclaimer
            </Link>
            <Link to={ROUTES.grievance} className="transition-colors hover:text-ink-inverse">
              Grievance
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
