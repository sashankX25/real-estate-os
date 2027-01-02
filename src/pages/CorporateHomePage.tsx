import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import {
  EditorialShowcaseSection,
  EnquirySection,
  ExpertiseSection,
  FeaturedProjectPopup,
  HeroSection,
  OverviewSection,
  ProjectsSection,
  StatsSection,
  TestimonialsSection,
} from '@/components/sections';
import { Button, Container, Section } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import {
  CORPORATE_NAV_ITEMS,
  HERO_CONTENT,
  OVERVIEW_CONTENT,
  SHOWCASE_CONTENT,
} from '@/data';
import {
  DEFAULT_HOMEPAGE_CONFIG,
  DEFAULT_PUBLIC_COMPANY,
  mergeHomepageConfig,
} from '@/data/homepageDefaults';
import { useDocumentMeta } from '@/hooks';
import { CorporateShell } from '@/layouts';
import { PublicCmsApi } from '@/lib/api/cmsClient';
import { buildCompositeSectionStyle } from '@/lib/theme/typographyTheme';
import type { CompanyProfile, CorporateThemeSectionKey, HomepageConfig, HomepageSectionConfig, ProjectRecord } from '@/types';

export interface CorporateHomePageProps {
  /** Provided ONLY by AdminDraftPreviewPage to preview unpublished homepage drafts. */
  readonly previewConfig?: HomepageConfig;
  readonly previewProjects?: readonly ProjectRecord[];
}

export function CorporateHomePage({ previewConfig, previewProjects }: CorporateHomePageProps = {}) {
  const [company, setCompany] = useState<CompanyProfile>(DEFAULT_PUBLIC_COMPANY);
  const [companyMissing, setCompanyMissing] = useState(false);
  const [homepageConfig, setHomepageConfig] = useState<HomepageConfig>(
    previewConfig ? mergeHomepageConfig(previewConfig) : DEFAULT_HOMEPAGE_CONFIG,
  );
  const [publishedProjects, setPublishedProjects] = useState<ProjectRecord[]>(
    previewProjects ? [...previewProjects] : [],
  );
  const [loading, setLoading] = useState(!previewProjects);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (previewConfig) {
      setHomepageConfig(mergeHomepageConfig(previewConfig));
    }
  }, [previewConfig]);

  useEffect(() => {
    if (previewProjects) {
      setPublishedProjects([...previewProjects]);
      setLoading(false);
    }
  }, [previewProjects]);

  const loadPublicSite = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await PublicCmsApi.getSite();
    if (!res.ok) {
      setError(res.error);
      if (!previewProjects) setPublishedProjects([]);
      setLoading(false);
      return;
    }
    if (res.company) {
      setCompany(res.company);
      setCompanyMissing(false);
    } else {
      setCompany(DEFAULT_PUBLIC_COMPANY);
      setCompanyMissing(true);
    }
    if (!previewConfig && res.homepage) {
      setHomepageConfig(mergeHomepageConfig(res.homepage));
    }
    if (!previewProjects) {
      setPublishedProjects(res.projects);
    }
    setLoading(false);
  }, [previewConfig, previewProjects]);

  useEffect(() => {
    void loadPublicSite();
  }, [loadPublicSite]);

  const homeJsonLd = useMemo(() => {
    if (previewConfig || typeof window === 'undefined') return null;
    const origin = window.location.origin;
    const org: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: company.brandName,
      url: `${origin}/`,
      description: company.summary,
    };
    if (company.contact.email?.trim()) org.email = company.contact.email.trim();
    if (company.contact.phone?.trim()) org.telephone = company.contact.phone.trim();
    if (company.contact.officeAddress?.trim()) {
      org.address = {
        '@type': 'PostalAddress',
        streetAddress: company.contact.officeAddress.trim(),
      };
    }
    const socialUrls = company.contact.socialLinks.map((s) => s.url).filter(Boolean);
    if (socialUrls.length > 0) org.sameAs = socialUrls;
    if (company.logo?.url) org.logo = company.logo.url;

    const website = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: company.brandName,
      url: `${origin}/`,
    };
    return [org, website];
  }, [previewConfig, company]);

  const effectiveSeoTitle =
    homepageConfig.seo.title?.trim() || company.seo.title;
  const effectiveSeoDescription =
    homepageConfig.seo.description?.trim() || company.seo.description;

  useDocumentMeta({
    title: previewConfig ? `Homepage Draft Preview — ${company.brandName}` : effectiveSeoTitle,
    description: effectiveSeoDescription,
    robots: previewConfig ? 'noindex, nofollow' : 'index, follow',
    ogImage: homepageConfig.hero.image.url,
    ogSiteName: company.brandName,
    jsonLd: homeJsonLd,
  });

  // Apply featured project selection, order, and display title/description overrides (published only).
  const displayProjects = useMemo<ProjectRecord[]>(() => {
    const pubOnly = publishedProjects.filter((p) => p.published && p.status !== 'archived');
    const feat = homepageConfig.featuredProjects;
    if (!feat.enabled) return [];
    if (!feat.items || feat.items.length === 0) return pubOnly;

    const byId = new Map(pubOnly.map((p) => [p.id, p]));
    const picked: ProjectRecord[] = [];
    for (const item of feat.items) {
      const base = byId.get(item.projectId);
      if (!base) continue;
      picked.push({
        ...base,
        name: item.titleOverride?.trim() || base.name,
        subtitle: item.descriptionOverride?.trim() || base.subtitle,
      });
    }
    return picked.length > 0 ? picked : pubOnly;
  }, [publishedProjects, homepageConfig.featuredProjects]);

  // Apply homepage contact overrides only when configured so company defaults remain intact.
  const effectiveCompany = useMemo<CompanyProfile>(() => {
    const c = homepageConfig.contact;
    return {
      ...company,
      contact: {
        ...company.contact,
        phone: c.phone?.trim() || company.contact.phone,
        email: c.email?.trim() || company.contact.email,
        officeAddress: c.officeAddress?.trim() || company.contact.officeAddress,
      },
    };
  }, [company, homepageConfig.contact]);

  const hero = homepageConfig.hero;
  const themeSections = homepageConfig.corporateTheme.sections;
  const themeSectionStyles = homepageConfig.corporateTheme.sectionStyles ?? {};
  const showFounderNav = Boolean(
    homepageConfig.founder.enabled &&
      homepageConfig.founder.showInNav &&
      homepageConfig.founder.fullName.trim(),
  );

  const navItems = useMemo(
    () => [
      ...CORPORATE_NAV_ITEMS,
      ...(showFounderNav
        ? [{ label: homepageConfig.founder.navLabel || 'Our Founder', href: ROUTES.founder }]
        : []),
    ],
    [showFounderNav, homepageConfig.founder.navLabel],
  );

  const footerLinks = useMemo(() => {
    const base = homepageConfig.footer.links;
    if (!showFounderNav || base.some((l) => l.href === ROUTES.founder)) return base;
    return [
      ...base,
      { label: homepageConfig.founder.navLabel || 'Our Founder', href: ROUTES.founder },
    ];
  }, [homepageConfig.footer.links, showFounderNav, homepageConfig.founder.navLabel]);

  const wrapThemed = (key: CorporateThemeSectionKey, hex: string | undefined, node: React.ReactNode) => {
    const composite = buildCompositeSectionStyle(hex, themeSectionStyles[key]);
    if (!composite.style && !composite.hasSurfaceTreatment) return <div key={key}>{node}</div>;
    return (
      <div
        key={key}
        className="re-themed-section"
        data-surface={composite.surface}
        data-has-typo={composite.hasTypography ? 'true' : undefined}
        data-treatment={composite.hasSurfaceTreatment ?? undefined}
        style={composite.style}
      >
        {node}
      </div>
    );
  };

  const renderSection = (sec: HomepageSectionConfig) => {
    if (!sec.enabled) return null;

    switch (sec.id) {
      case 'overview':
        return wrapThemed(
          'overview',
          themeSections.overview,
          <OverviewSection
            eyebrow={sec.eyebrow || OVERVIEW_CONTENT.eyebrow}
            headline={sec.headline || OVERVIEW_CONTENT.headline}
            paragraphs={
              sec.paragraphs && sec.paragraphs.length > 0
                ? sec.paragraphs
                : OVERVIEW_CONTENT.paragraphs
            }
            pillars={
              sec.pillars && sec.pillars.length > 0
                ? sec.pillars
                : OVERVIEW_CONTENT.pillars
            }
            image={
              sec.image?.url
                ? {
                    url: sec.image.url,
                    alt: sec.image.alt,
                    width: sec.image.width ?? OVERVIEW_CONTENT.image.width,
                    height: sec.image.height ?? OVERVIEW_CONTENT.image.height,
                  }
                : OVERVIEW_CONTENT.image
            }
          />,
        );

      case 'stats': {
        const activeStats = homepageConfig.stats.filter((s) => s.enabled !== false);
        if (activeStats.length === 0) return null;
        return wrapThemed(
          'stats',
          themeSections.stats,
          <StatsSection
            stats={activeStats}
            eyebrow={sec.eyebrow || 'Track Record'}
            badgeLabel={sec.headline || undefined}
          />,
        );
      }

      case 'projects':
        if (!homepageConfig.featuredProjects.enabled) return null;
        if (loading) {
          return wrapThemed(
            'projects',
            themeSections.projects,
            <Section id="projects" tone="canvas" spacing="default">
              <Container>
                <div className="flex items-center justify-center gap-2.5 py-16 font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
                  <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
                  Loading portfolio…
                </div>
              </Container>
            </Section>,
          );
        }
        if (error) {
          return wrapThemed(
            'projects',
            themeSections.projects,
            <Section id="projects" tone="canvas" spacing="default">
              <Container width="narrow">
                <div
                  role="alert"
                  className="rounded-sm border border-[#C47958]/45 bg-[#F8EFEA] p-6 text-center text-sm text-[#5C301E]"
                >
                  <AlertCircle className="mx-auto h-6 w-6 text-[#B35D3B]" aria-hidden="true" />
                  <p className="mt-3 font-display text-2xl font-medium text-ink">
                    Portfolio temporarily unavailable
                  </p>
                  <p className="mt-2 text-xs leading-relaxed">
                    We are momentarily unable to load our current developments. Please try again in
                    a moment.
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-4"
                    onClick={() => void loadPublicSite()}
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Retry</span>
                  </Button>
                </div>
              </Container>
            </Section>,
          );
        }
        if (displayProjects.length === 0) {
          return wrapThemed(
            'projects',
            themeSections.projects,
            <Section id="projects" tone="canvas" spacing="default">
              <Container width="narrow" className="text-center">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                  Portfolio
                </p>
                <h2 className="mt-3 font-display text-3xl font-medium text-ink">
                  Upcoming developments coming soon.
                </h2>
                <p className="mt-2 text-sm text-ink-secondary">
                  Our curated portfolio will be unveiled shortly. Reach out to our advisory team for
                  private previews.
                </p>
              </Container>
            </Section>,
          );
        }
        return wrapThemed(
          'projects',
          themeSections.projects,
          <ProjectsSection
            projects={displayProjects}
            eyebrow={sec.eyebrow || 'Selected Portfolio'}
            headline={sec.headline || 'Developments curated for lasting value.'}
          />,
        );

      case 'expertise': {
        const activeExpertise = homepageConfig.expertiseItems.filter(
          (item) => item.enabled !== false,
        );
        if (activeExpertise.length === 0) return null;
        return wrapThemed(
          'expertise',
          themeSections.expertise,
          <ExpertiseSection
            items={activeExpertise}
            eyebrow={sec.eyebrow}
            headline={sec.headline}
            description={sec.description}
          />,
        );
      }

      case 'showcase':
        return wrapThemed(
          'showcase',
          themeSections.showcase,
          <EditorialShowcaseSection
            eyebrow={sec.eyebrow || SHOWCASE_CONTENT.eyebrow}
            headline={sec.headline || SHOWCASE_CONTENT.headline}
            body={sec.description || SHOWCASE_CONTENT.body}
            image={
              sec.image?.url
                ? {
                    url: sec.image.url,
                    alt: sec.image.alt,
                    width: sec.image.width ?? SHOWCASE_CONTENT.image.width,
                    height: sec.image.height ?? SHOWCASE_CONTENT.image.height,
                  }
                : SHOWCASE_CONTENT.image
            }
            slides={
              homepageConfig.showcaseSlides && homepageConfig.showcaseSlides.length > 0
                ? homepageConfig.showcaseSlides
                : SHOWCASE_CONTENT.slides
            }
            highlights={
              homepageConfig.showcaseHighlights && homepageConfig.showcaseHighlights.length > 0
                ? homepageConfig.showcaseHighlights
                : SHOWCASE_CONTENT.highlights
            }
          />,
        );

      case 'enquire':
        return wrapThemed(
          'enquire',
          themeSections.enquire,
          <EnquirySection
            company={effectiveCompany}
            projects={publishedProjects}
            eyebrow={homepageConfig.contact.eyebrow || sec.eyebrow}
            headline={homepageConfig.contact.headline || sec.headline}
            description={homepageConfig.contact.description || sec.description}
            submitLabel={homepageConfig.contact.submitLabel}
          />,
        );

      default:
        return null;
    }
  };

  return (
    <CorporateShell
      company={effectiveCompany}
      navItems={navItems}
      footerIntro={homepageConfig.footer.introduction}
      footerLinks={footerLinks}
      footerCopyright={homepageConfig.footer.copyrightText}
      pageBg={themeSections.global}
      headerBg={themeSections.header}
      footerBg={themeSections.footer}
    >
      {previewConfig && companyMissing ? (
        <div
          role="note"
          className="border-b border-[#8C5C1C]/30 bg-[#F4ECDD] px-4 py-2 text-center font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#6B4411]"
        >
          Admin Notice: No published Company Profile found. Configure and publish Company Settings
          to populate contact details, social links, and legal footer identity.
        </div>
      ) : null}

      {wrapThemed(
        'hero',
        themeSections.hero,
        <HeroSection
          eyebrow={hero.eyebrow || HERO_CONTENT.eyebrow}
          headline={hero.headline || HERO_CONTENT.headline}
          subheadline={hero.subheadline || HERO_CONTENT.subheadline}
          primaryCta={hero.primaryCta}
          secondaryCta={hero.secondaryCta}
          image={hero.image?.url ? hero.image : HERO_CONTENT.image}
          caption={hero.caption}
          focalPoint={hero.focalPoint}
          overlayOpacity={hero.overlayOpacity}
        />,
      )}

      {homepageConfig.sections.map(renderSection)}

      {/* Testimonials section — strictly the final content section immediately above Corporate Footer */}
      {wrapThemed(
        'testimonials',
        themeSections.testimonials,
        <TestimonialsSection
          enabled={homepageConfig.testimonials.enabled}
          eyebrow={homepageConfig.testimonials.eyebrow}
          headline={homepageConfig.testimonials.headline}
          description={homepageConfig.testimonials.description}
          items={homepageConfig.testimonials.items}
          backgroundColor={themeSections.testimonials}
          requirePermissionFlag={Boolean(previewConfig)}
        />,
      )}

      {/* Optional Featured Project Popup — rendered strictly on corporate homepage (never microsites/admin) */}
      {!previewConfig && homepageConfig.featuredPopup.enabled ? (
        <FeaturedProjectPopup
          config={homepageConfig.featuredPopup}
          publishedProjects={publishedProjects}
        />
      ) : null}
    </CorporateShell>
  );
}
