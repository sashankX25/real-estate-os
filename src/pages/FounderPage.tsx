import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Loader2, Quote } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Container, Section } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { CORPORATE_NAV_ITEMS } from '@/data';
import {
  DEFAULT_HOMEPAGE_CONFIG,
  DEFAULT_PUBLIC_COMPANY,
  mergeHomepageConfig,
} from '@/data/homepageDefaults';
import { useDocumentMeta } from '@/hooks';
import { AppShell, CorporateShell } from '@/layouts';
import { PublicCmsApi } from '@/lib/api/cmsClient';
import { getSectionSurfaceTone, getSectionThemeStyle } from '@/lib/theme/colorTheme';
import { buildCompositeSectionStyle } from '@/lib/theme/typographyTheme';
import { NotFoundPage } from '@/pages/NotFoundPage';
import type { CompanyProfile, FounderThemeSectionKey, HomepageConfig } from '@/types';

export interface FounderPageProps {
  /** Provided ONLY by AdminFounderPreviewPage for unpublished draft previews. */
  readonly previewConfig?: HomepageConfig;
}

export function FounderPage({ previewConfig }: FounderPageProps = {}) {
  const [company, setCompany] = useState<CompanyProfile>(DEFAULT_PUBLIC_COMPANY);
  const [homepageConfig, setHomepageConfig] = useState<HomepageConfig>(
    previewConfig ? mergeHomepageConfig(previewConfig) : DEFAULT_HOMEPAGE_CONFIG,
  );
  const [loading, setLoading] = useState(!previewConfig);

  useEffect(() => {
    if (previewConfig) {
      setHomepageConfig(mergeHomepageConfig(previewConfig));
      setLoading(false);
    }
  }, [previewConfig]);

  const loadSite = useCallback(async () => {
    if (previewConfig) return;
    setLoading(true);
    const res = await PublicCmsApi.getSite();
    if (res.ok) {
      if (res.company) setCompany(res.company);
      if (res.homepage) setHomepageConfig(mergeHomepageConfig(res.homepage));
    }
    setLoading(false);
  }, [previewConfig]);

  useEffect(() => {
    void loadSite();
  }, [loadSite]);

  const founder = homepageConfig.founder;
  const theme = homepageConfig.founderTheme.sections;
  const hasRealIdentity = Boolean(founder.fullName.trim());
  const isPubliclyAvailable = Boolean(previewConfig || (founder.enabled && hasRealIdentity));

  const personJsonLd = useMemo(() => {
    if (previewConfig || !isPubliclyAvailable || typeof window === 'undefined') return null;
    const origin = window.location.origin;
    const person: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: founder.fullName.trim(),
      url: founder.seo.canonicalUrl?.trim() || `${origin}${ROUTES.founder}`,
      worksFor: {
        '@type': 'Organization',
        name: company.brandName,
        url: `${origin}/`,
      },
    };
    if (founder.designation.trim()) person.jobTitle = founder.designation.trim();
    if (founder.shortBio.trim()) person.description = founder.shortBio.trim();
    if (founder.portraitUrl.trim()) person.image = founder.portraitUrl.trim();
    const sameAs = founder.socialLinks.map((s) => s.url).filter(Boolean);
    if (sameAs.length > 0) person.sameAs = sameAs;
    return person;
  }, [previewConfig, isPubliclyAvailable, founder, company.brandName]);

  useDocumentMeta({
    title: loading
      ? `Loading — ${company.brandName}`
      : !isPubliclyAvailable
        ? `Page Not Found — ${company.brandName}`
        : previewConfig
          ? `Founder Draft Preview — ${company.brandName}`
          : founder.seo.title?.trim() ||
            `${founder.fullName.trim()} — ${company.brandName}`,
    description:
      !isPubliclyAvailable
        ? 'The requested page could not be found.'
        : founder.seo.description?.trim() || founder.shortBio.trim() || founder.intro.trim(),
    canonicalUrl:
      previewConfig || !isPubliclyAvailable
        ? undefined
        : founder.seo.canonicalUrl?.trim() ||
          (typeof window !== 'undefined' ? `${window.location.origin}${ROUTES.founder}` : undefined),
    robots: !previewConfig && isPubliclyAvailable && !loading ? 'index, follow' : 'noindex, nofollow',
    ogImage: founder.seo.ogImageUrl?.trim() || founder.portraitUrl?.trim() || undefined,
    ogSiteName: company.brandName,
    jsonLd: personJsonLd,
  });

  if (loading) {
    return (
      <AppShell>
        <div
          role="status"
          aria-live="polite"
          className="flex min-h-[70svh] items-center justify-center gap-2.5 bg-canvas font-mono text-xs uppercase tracking-[0.14em] text-ink-muted"
        >
          <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
          Loading…
        </div>
      </AppShell>
    );
  }

  if (!isPubliclyAvailable) {
    return (
      <AppShell>
        <NotFoundPage />
      </AppShell>
    );
  }

  const navItems = [
    ...CORPORATE_NAV_ITEMS.map((item) => ({
      label: item.label,
      href: item.href.startsWith('#') ? `/${item.href}` : item.href,
    })),
    ...(founder.showInNav && hasRealIdentity
      ? [{ label: founder.navLabel || 'Our Founder', href: ROUTES.founder }]
      : []),
  ];

  const footerLinks = [
    ...homepageConfig.footer.links.map((item) => ({
      label: item.label,
      href: item.href.startsWith('#') ? `/${item.href}` : item.href,
    })),
    ...(founder.showInNav && hasRealIdentity && !homepageConfig.footer.links.some((l) => l.href === ROUTES.founder)
      ? [{ label: founder.navLabel || 'Our Founder', href: ROUTES.founder }]
      : []),
  ];

  const hasBio = founder.biographyParagraphs.some((p) => p.trim());
  const hasPhilosophy = Boolean(founder.philosophy.trim() || founder.vision.trim() || founder.mission.trim());
  const sortedMilestones = founder.milestones.filter((m) => m.title.trim() || m.description.trim());
  const ctaHref = founder.ctaHref?.trim() || '/#enquire';
  const isInternalCta = ctaHref.startsWith('/') && !ctaHref.startsWith('/#');
  const fStyles = homepageConfig.founderTheme.sectionStyles ?? {};
  const secAttrs = (key: FounderThemeSectionKey) => {
    const c = buildCompositeSectionStyle(theme[key], fStyles[key]);
    return {
      style: c.style ?? getSectionThemeStyle(theme[key]),
      'data-surface': c.surface ?? getSectionSurfaceTone(theme[key]),
      'data-has-typo': c.hasTypography ? 'true' : undefined,
      'data-treatment': c.hasSurfaceTreatment ?? undefined,
      classNameExtra: c.hasTypography || c.hasSurfaceTreatment ? 're-themed-section' : '',
    };
  };
  const heroA = secAttrs('hero');
  const profileA = secAttrs('profile');
  const bioA = secAttrs('biography');
  const journeyA = secAttrs('journey');
  const philoA = secAttrs('philosophy');
  const mileA = secAttrs('milestones');
  const msgA = secAttrs('message');
  const enqA = secAttrs('enquire');

  return (
    <CorporateShell
      company={company}
      navItems={navItems}
      footerIntro={homepageConfig.footer.introduction}
      footerLinks={footerLinks}
      footerCopyright={homepageConfig.footer.copyrightText}
      pageBg={theme.global}
      headerBg={theme.header}
      footerBg={theme.footer}
      ctaHref="/#enquire"
      heroIsLight={heroA['data-surface'] === 'light'}
    >
      {previewConfig ? (
        <div
          role="note"
          className="fixed inset-x-0 bottom-0 z-[60] border-t border-[#D58E6D]/50 bg-[#1B1F1D] px-4 py-2.5 text-center font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#FAF8F4]"
        >
          Draft Preview · Founder Page is not visible publicly until enabled &amp; published
          {!hasRealIdentity ? ' (add Founder Name in Admin to enable publication)' : ''}
        </div>
      ) : null}

      {/* 1. Founder Hero */}
      <Section
        tone="deep"
        spacing="spacious"
        data-surface={heroA['data-surface']}
        data-has-typo={heroA['data-has-typo']}
        data-treatment={heroA['data-treatment']}
        style={heroA.style}
        className={`pt-32 sm:pt-36 lg:pt-40 ${heroA.classNameExtra}`}
      >
        <Container width="narrow" className="text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
            {founder.navLabel || 'Our Founder'}
          </p>
          <h1 className="mt-4 font-display text-4xl font-medium leading-[1.06] tracking-[-0.02em] text-ink sm:text-6xl">
            {founder.headline.trim() || founder.fullName.trim() || 'Leadership & Vision'}
          </h1>
          {founder.intro.trim() ? (
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
              {founder.intro}
            </p>
          ) : null}
        </Container>
      </Section>

      {/* 2. Portrait & Identity */}
      <Section
        tone="canvas"
        spacing="spacious"
        data-surface={profileA['data-surface']}
        data-has-typo={profileA['data-has-typo']}
        data-treatment={profileA['data-treatment']}
        style={profileA.style}
        className={profileA.classNameExtra}
      >
        <Container>
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            {founder.portraitUrl.trim() ? (
              <div className="lg:col-span-5">
                <figure className="overflow-hidden rounded-sm border border-border bg-surface-muted shadow-sm">
                  <img
                    src={founder.portraitUrl}
                    alt={founder.portraitAlt || founder.fullName}
                    style={{ objectPosition: founder.portraitFocalPoint || '50% 25%' }}
                    className="aspect-[4/5] w-full object-cover"
                  />
                </figure>
              </div>
            ) : null}

            <div className={founder.portraitUrl.trim() ? 'lg:col-span-7' : 'mx-auto max-w-3xl text-center lg:col-span-12'}>
              {founder.designation.trim() ? (
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                  {founder.designation}
                </p>
              ) : null}
              <h2 className="mt-3 font-display text-4xl font-medium leading-tight tracking-[-0.015em] text-ink sm:text-5xl">
                {founder.fullName || 'Founder profile in preparation'}
              </h2>
              {founder.shortBio.trim() ? (
                <p className="mt-6 text-base leading-relaxed text-ink-secondary sm:text-lg">
                  {founder.shortBio}
                </p>
              ) : null}
              {founder.socialLinks.length > 0 ? (
                <div className="mt-7 flex flex-wrap gap-4">
                  {founder.socialLinks.map((social) => (
                    <a
                      key={social.url}
                      href={social.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 border-b border-border-strong pb-1 font-mono text-[11px] uppercase tracking-[0.12em] text-ink transition-colors hover:border-accent hover:text-accent"
                    >
                      <span>{social.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </Container>
      </Section>

      {/* 3. Long-form Biography */}
      {hasBio ? (
        <Section
          tone="muted"
          spacing="spacious"
          data-surface={bioA['data-surface']}
          data-has-typo={bioA['data-has-typo']}
          data-treatment={bioA['data-treatment']}
          style={bioA.style}
          className={`border-y border-border ${bioA.classNameExtra}`}
        >
          <Container width="narrow">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              Biography
            </p>
            <div className="mt-6 space-y-5">
              {founder.biographyParagraphs
                .filter((p) => p.trim())
                .map((para, idx) => (
                  <p key={idx} className="text-base leading-[1.85] text-ink-secondary sm:text-[1.0625rem]">
                    {para}
                  </p>
                ))}
            </div>
          </Container>
        </Section>
      ) : null}

      {/* 4. Professional Journey */}
      {founder.journey.trim() ? (
        <Section
          tone="canvas"
          spacing="spacious"
          data-surface={journeyA['data-surface']}
          data-has-typo={journeyA['data-has-typo']}
          data-treatment={journeyA['data-treatment']}
          style={journeyA.style}
          className={journeyA.classNameExtra}
        >
          <Container width="narrow">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              Journey
            </p>
            <h2 className="mt-3 font-display text-3xl font-medium text-ink sm:text-4xl">
              Professional Journey
            </h2>
            <p className="mt-6 whitespace-pre-line text-base leading-[1.85] text-ink-secondary">
              {founder.journey}
            </p>
          </Container>
        </Section>
      ) : null}

      {/* 5. Philosophy, Vision & Mission */}
      {hasPhilosophy ? (
        <Section
          tone="deep"
          spacing="spacious"
          data-surface={philoA['data-surface']}
          data-has-typo={philoA['data-has-typo']}
          data-treatment={philoA['data-treatment']}
          style={philoA.style}
          className={philoA.classNameExtra}
        >
          <Container>
            <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
              {founder.philosophy.trim() ? (
                <div className="border-t border-border pt-6">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                    Philosophy
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-ink-secondary sm:text-base">
                    {founder.philosophy}
                  </p>
                </div>
              ) : null}
              {founder.vision.trim() ? (
                <div className="border-t border-border pt-6">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                    Vision
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-ink-secondary sm:text-base">
                    {founder.vision}
                  </p>
                </div>
              ) : null}
              {founder.mission.trim() ? (
                <div className="border-t border-border pt-6">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                    Mission
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-ink-secondary sm:text-base">
                    {founder.mission}
                  </p>
                </div>
              ) : null}
            </div>
          </Container>
        </Section>
      ) : null}

      {/* 6. Key Milestones */}
      {sortedMilestones.length > 0 ? (
        <Section
          tone="canvas"
          spacing="spacious"
          data-surface={mileA['data-surface']}
          data-has-typo={mileA['data-has-typo']}
          data-treatment={mileA['data-treatment']}
          style={mileA.style}
          className={mileA.classNameExtra}
        >
          <Container width="narrow">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              Milestones
            </p>
            <h2 className="mt-3 font-display text-3xl font-medium text-ink sm:text-4xl">
              Selected Milestones
            </h2>
            <ol className="mt-10 divide-y divide-border border-y border-border">
              {sortedMilestones.map((m) => (
                <li key={m.id} className="grid grid-cols-1 gap-3 py-6 sm:grid-cols-12 sm:gap-6">
                  <div className="sm:col-span-3">
                    <span className="font-mono text-xs font-semibold tracking-[0.14em] text-accent">
                      {m.year || '—'}
                    </span>
                  </div>
                  <div className="sm:col-span-9">
                    <h3 className="font-display text-2xl font-medium text-ink">{m.title}</h3>
                    {m.description.trim() ? (
                      <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                        {m.description}
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </Container>
        </Section>
      ) : null}

      {/* 7. Personal Message */}
      {founder.personalMessage.trim() ? (
        <Section
          tone="muted"
          spacing="spacious"
          data-surface={msgA['data-surface']}
          data-has-typo={msgA['data-has-typo']}
          data-treatment={msgA['data-treatment']}
          style={msgA.style}
          className={`border-t border-border ${msgA.classNameExtra}`}
        >
          <Container width="narrow" className="text-center">
            <Quote className="mx-auto h-7 w-7 text-accent" strokeWidth={1.5} aria-hidden="true" />
            <blockquote className="mt-6 font-display text-2xl font-medium italic leading-relaxed text-ink sm:text-3xl lg:text-4xl">
              &ldquo;{founder.personalMessage}&rdquo;
            </blockquote>
            <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
              — {founder.fullName}
              {founder.designation.trim() ? `, ${founder.designation}` : ''}
            </p>
          </Container>
        </Section>
      ) : null}

      {/* 8. Enquiry / Connect CTA */}
      <Section
        tone="canvas"
        spacing="default"
        data-surface={enqA['data-surface']}
        data-has-typo={enqA['data-has-typo']}
        data-treatment={enqA['data-treatment']}
        style={enqA.style}
        className={`border-t border-border ${enqA.classNameExtra}`}
      >
        <Container width="narrow" className="flex flex-col items-center gap-6 text-center">
          <h2 className="font-display text-3xl font-medium text-ink sm:text-4xl">
            Connect with {company.brandName}.
          </h2>
          {isInternalCta ? (
            <Link
              to={ctaHref}
              className="inline-flex h-11 items-center gap-2 rounded-sm bg-brand px-6 text-xs font-semibold uppercase tracking-[0.12em] text-ink-inverse transition-colors hover:bg-brand-hover"
            >
              <span>{founder.ctaLabel || 'Begin a Conversation'}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : (
            <a
              href={ctaHref}
              className="inline-flex h-11 items-center gap-2 rounded-sm bg-brand px-6 text-xs font-semibold uppercase tracking-[0.12em] text-ink-inverse transition-colors hover:bg-brand-hover"
            >
              <span>{founder.ctaLabel || 'Begin a Conversation'}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </Container>
      </Section>
    </CorporateShell>
  );
}
