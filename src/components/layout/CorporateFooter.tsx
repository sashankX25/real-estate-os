import { Link } from 'react-router-dom';
import { ArrowUpRight, Landmark, Mail, MapPin, Phone } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { Divider } from '@/components/ui/Divider';
import { ROUTES } from '@/config/routes';
import type { NavItem } from '@/data/corporate';
import type { CompanyProfile } from '@/types';

export interface CorporateFooterProps {
  readonly company: CompanyProfile;
  readonly navItems: readonly NavItem[];
}

export function CorporateFooter({ company, navItems }: CorporateFooterProps) {
  const year = new Date().getFullYear();
  const hasSocialLinks = company.contact.socialLinks.length > 0;

  return (
    <footer className="bg-surface-deep text-ink-inverse">
      <Container className="py-16 sm:py-20">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          {/* Brand column */}
          <div className="md:col-span-5">
            <a href="#top" className="inline-flex items-center gap-3 text-ink-inverse">
              <span className="flex h-10 w-10 items-center justify-center rounded-sm border border-ink-inverse/25 bg-ink-inverse/5">
                <Landmark className="h-4 w-4 text-accent-soft" aria-hidden="true" />
              </span>
              <span className="font-display text-2xl font-semibold tracking-[0.01em]">
                {company.brandName}
              </span>
            </a>

            <p className="mt-5 max-w-sm text-sm leading-relaxed text-ink-inverse-muted">
              {company.summary}
            </p>

            {company.isDemoData ? (
              <div className="mt-6">
                <Badge
                  tone="neutral"
                  className="border-ink-inverse/20 bg-ink-inverse/5 text-ink-inverse-muted"
                >
                  Demo Brand · Illustrative Data
                </Badge>
              </div>
            ) : null}
          </div>

          {/* Navigation column */}
          <div className="md:col-span-3">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-inverse-muted">
              Navigation
            </h2>
            <ul className="mt-5 space-y-3 text-sm">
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
                  href={ROUTES.corporate.enquire}
                  className="text-ink-inverse/85 transition-colors hover:text-ink-inverse"
                >
                  Enquire
                </a>
              </li>
              <li>
                <Link
                  to={ROUTES.status}
                  className="inline-flex items-center gap-1 text-ink-inverse-muted transition-colors hover:text-ink-inverse"
                >
                  <span>System Status</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact column */}
          <div className="md:col-span-4">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-inverse-muted">
              Contact {company.isDemoData ? '(Demo Placeholders)' : ''}
            </h2>
            <ul className="mt-5 space-y-4 text-sm text-ink-inverse/85">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent-soft" aria-hidden="true" />
                <span className="leading-relaxed">{company.contact.officeAddress}</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-accent-soft" aria-hidden="true" />
                <a
                  href={`tel:${company.contact.phone.replace(/\s+/g, '')}`}
                  className="transition-colors hover:text-ink-inverse"
                >
                  {company.contact.phone}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-accent-soft" aria-hidden="true" />
                <a
                  href={`mailto:${company.contact.email}`}
                  className="break-all transition-colors hover:text-ink-inverse"
                >
                  {company.contact.email}
                </a>
              </li>
            </ul>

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

        <div className="flex flex-col gap-3 text-xs text-ink-inverse-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {company.legalName}. Built on Real Estate OS.
          </p>
          <p className="font-mono text-[11px] tracking-[0.04em]">
            All displayed figures, projects &amp; contacts are demo placeholders.
          </p>
        </div>
      </Container>
    </footer>
  );
}
