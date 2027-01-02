import { useEffect, useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Container, Section } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { CORPORATE_NAV_ITEMS } from '@/data';
import { DEFAULT_PUBLIC_COMPANY } from '@/data/homepageDefaults';
import { useDocumentMeta } from '@/hooks';
import { CorporateShell } from '@/layouts';
import { PublicCmsApi } from '@/lib/api/cmsClient';
import {
  ACTUAL_COOKIE_INVENTORY,
  CONSENT_VERSION,
  openCookieSettingsModal,
  PRIVACY_NOTICE_VERSION,
} from '@/lib/privacy/consent';
import type { CompanyProfile } from '@/types';

export type LegalPageKind = 'privacy' | 'cookies' | 'terms' | 'disclaimer' | 'grievance';

const PAGE_META: Record<
  LegalPageKind,
  { readonly field: 'privacyNotice' | 'cookiePolicy' | 'termsOfUse' | 'legalDisclaimer' | 'grievancePage'; readonly eyebrow: string; readonly fallbackTitle: string; readonly description: string }
> = {
  privacy: {
    field: 'privacyNotice',
    eyebrow: 'Privacy Notice',
    fallbackTitle: 'Privacy Notice & Data Handling',
    description: 'How enquiry information is collected, used, stored, and protected.',
  },
  cookies: {
    field: 'cookiePolicy',
    eyebrow: 'Cookie Policy',
    fallbackTitle: 'Cookies & Local Storage',
    description: 'Transparent inventory of first-party storage and consent preferences.',
  },
  terms: {
    field: 'termsOfUse',
    eyebrow: 'Terms of Use',
    fallbackTitle: 'Website Terms of Use',
    description: 'Terms governing use of this informational real estate website.',
  },
  disclaimer: {
    field: 'legalDisclaimer',
    eyebrow: 'Legal Disclaimer',
    fallbackTitle: 'Legal & RERA Verification Disclaimer',
    description: 'Important disclaimers regarding project presentations and official RERA verification.',
  },
  grievance: {
    field: 'grievancePage',
    eyebrow: 'Grievance & Privacy Contact',
    fallbackTitle: 'Contact & Grievance Information',
    description: 'Channels for privacy, correction, erasure, and grievance requests.',
  },
};

export interface LegalPageProps {
  readonly kind: LegalPageKind;
}

export function LegalPage({ kind }: LegalPageProps) {
  const [company, setCompany] = useState<CompanyProfile>(DEFAULT_PUBLIC_COMPANY);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    void PublicCmsApi.getSite().then((res) => {
      if (!active) return;
      if (res.ok && res.company) {
        setCompany(res.company);
      }
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const meta = PAGE_META[kind];
  const legal = company.legal;
  const doc = legal?.[meta.field];
  const isPublishedDoc = Boolean(doc?.published && doc.body?.trim());
  const isAlwaysInformational = kind === 'cookies';
  const shouldIndex = loaded && (isPublishedDoc || isAlwaysInformational);

  const canonicalUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${ROUTES[kind]}` : undefined;

  useDocumentMeta({
    title: `${doc?.title?.trim() || meta.fallbackTitle} — ${company.brandName}`,
    description: meta.description,
    canonicalUrl,
    robots: shouldIndex ? 'index, follow' : 'noindex, nofollow',
  });

  const navItems = CORPORATE_NAV_ITEMS.map((item) => ({
    label: item.label,
    href: item.href.startsWith('#') ? `/${item.href}` : item.href,
  }));

  const hasEntityDetails = Boolean(
    company.legalName.trim() ||
      company.contact.officeAddress.trim() ||
      legal?.entityRegistrationId?.trim() ||
      legal?.privacyEmail?.trim() ||
      company.contact.email.trim() ||
      company.contact.phone.trim(),
  );

  return (
    <CorporateShell company={company} navItems={navItems} ctaHref="/#enquire" heroIsLight>
      <Section tone="canvas" spacing="spacious" className="pt-32 sm:pt-36">
        <Container width="narrow">
          <Link
            to={ROUTES.root}
            className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-accent hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>

          <p className="mt-8 font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
            {meta.eyebrow}
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium leading-[1.08] tracking-[-0.02em] text-ink sm:text-5xl">
            {doc?.title?.trim() || meta.fallbackTitle}
          </h1>
          <p className="mt-3 font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-muted">
            {kind === 'cookies'
              ? `Policy Version: ${legal?.cookiePolicyVersion || CONSENT_VERSION}`
              : `Notice Version: ${legal?.privacyNoticeVersion || PRIVACY_NOTICE_VERSION}`}
            {doc?.lastUpdated ? ` · Updated ${doc.lastUpdated}` : ''}
          </p>

          <div className="mt-10 space-y-8 border-t border-border pt-8 text-[15px] leading-[1.8] text-ink-secondary">
            {isPublishedDoc ? (
              <div className="whitespace-pre-line">{doc!.body}</div>
            ) : kind === 'cookies' ? (
              <p>
                This page lists the actual first-party storage keys and network resources used by{' '}
                <strong className="font-semibold text-ink">{company.brandName}</strong>. Optional
                analytics or advertising tags are never loaded prior to visitor consent.
              </p>
            ) : (
              <div className="rounded-sm border border-border bg-surface-muted p-6">
                <p className="text-sm font-semibold text-ink">
                  Legal text pending final publication.
                </p>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  Official legal entity details and counsel-approved wording for this document are
                  being finalised in Company Settings. For direct enquiries, please use our{' '}
                  <a href="/#enquire" className="text-accent underline underline-offset-2">
                    enquiry form
                  </a>
                  .
                </p>
              </div>
            )}

            {/* Cookie Inventory & Interactive Controls on /cookies */}
            {kind === 'cookies' ? (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={openCookieSettingsModal}
                  className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-sm bg-brand px-5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-inverse transition-colors hover:bg-brand-hover"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Open Cookie Settings</span>
                </button>

                <div className="divide-y divide-border rounded-sm border border-border bg-surface text-xs">
                  {ACTUAL_COOKIE_INVENTORY.map((entry) => (
                    <div key={entry.name} className="space-y-1 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-ink">{entry.name}</span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-accent">
                          {entry.category} · {entry.type} · {entry.scope}
                        </span>
                      </div>
                      <p className="leading-relaxed text-ink-secondary">{entry.purpose}</p>
                      <p className="font-mono text-[10px] text-ink-muted">
                        Provider: {entry.provider} · Duration: {entry.duration}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Verified Entity & Grievance Contacts (omits unprovided fields strictly) */}
            {hasEntityDetails ? (
              <div className="rounded-sm border border-border bg-surface p-6">
                <h2 className="font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-accent">
                  Entity &amp; Privacy Contact
                </h2>
                <dl className="mt-4 space-y-2.5 text-sm">
                  {company.legalName.trim() ? (
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                        Legal Entity
                      </dt>
                      <dd className="text-ink">{company.legalName}</dd>
                    </div>
                  ) : null}
                  {legal?.entityRegistrationId?.trim() ? (
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                        Registration Identifier
                      </dt>
                      <dd className="font-mono text-xs text-ink">{legal.entityRegistrationId}</dd>
                    </div>
                  ) : null}
                  {company.contact.officeAddress.trim() ? (
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                        Registered Office
                      </dt>
                      <dd className="text-ink">{company.contact.officeAddress}</dd>
                    </div>
                  ) : null}
                  {legal?.privacyEmail?.trim() || company.contact.email.trim() ? (
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                        Privacy Email
                      </dt>
                      <dd>
                        <a
                          href={`mailto:${legal?.privacyEmail?.trim() || company.contact.email.trim()}`}
                          className="text-accent underline underline-offset-2"
                        >
                          {legal?.privacyEmail?.trim() || company.contact.email.trim()}
                        </a>
                      </dd>
                    </div>
                  ) : null}
                  {legal?.grievanceOfficerName?.trim() ? (
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                        Grievance Officer
                      </dt>
                      <dd className="text-ink">
                        {legal.grievanceOfficerName}
                        {legal.grievanceOfficerDesignation?.trim()
                          ? ` — ${legal.grievanceOfficerDesignation}`
                          : ''}
                        {legal.grievanceOfficerEmail?.trim() ? (
                          <span className="block text-xs text-accent">
                            {legal.grievanceOfficerEmail}
                          </span>
                        ) : null}
                        {legal.grievanceOfficerPhone?.trim() ? (
                          <span className="block text-xs text-ink-secondary">
                            {legal.grievanceOfficerPhone}
                          </span>
                        ) : null}
                      </dd>
                    </div>
                  ) : null}
                  {legal?.dataRetentionSummary?.trim() ? (
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                        Data Retention
                      </dt>
                      <dd className="text-xs leading-relaxed text-ink-secondary">
                        {legal.dataRetentionSummary}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </div>
            ) : null}
          </div>
        </Container>
      </Section>
    </CorporateShell>
  );
}
