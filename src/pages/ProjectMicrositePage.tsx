import { type CSSProperties, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Loader2, RefreshCw } from 'lucide-react';
import { MasterplanViewer } from '@/components/masterplan';
import {
  AmenitiesCarousel,
  EnvironmentSection,
  GalleryLightboxSection,
  LocationConnectivitySection,
  MasterplanPreviewSection,
  MicrositeFooter,
  MicrositeHeader,
  MicrositeHero,
  MicrositeOverview,
  ProjectDocumentsSection,
  ProjectHighlightsSection,
  SpecificationsSection,
  type MicrositeNavLink,
} from '@/components/microsite';
import { EditorialShowcaseSection, EnquirySection } from '@/components/sections';
import { SkipLink } from '@/components/layout/SkipLink';
import { Button, Container, Section } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { DEFAULT_PUBLIC_COMPANY } from '@/data/homepageDefaults';
import { useDocumentMeta } from '@/hooks';
import { AppShell } from '@/layouts';
import { PublicCmsApi } from '@/lib/api/cmsClient';
import type {
  CompanyProfile,
  ConnectivityStudioDocument,
  ProjectHighlightsSectionData,
  ProjectRecord,
} from '@/types';

export interface ProjectMicrositePageProps {
  /** Provided only by the protected CMS Draft Preview route. */
  readonly overrideProject?: ProjectRecord;
  readonly overrideConnectivity?: ConnectivityStudioDocument | null;
  readonly isDraftPreview?: boolean;
}

export function ProjectMicrositePage({
  overrideProject,
  overrideConnectivity,
  isDraftPreview = false,
}: ProjectMicrositePageProps = {}) {
  const { projectSlug } = useParams<{ projectSlug: string }>();
  const [company, setCompany] = useState<CompanyProfile>(DEFAULT_PUBLIC_COMPANY);
  const [publishedProjects, setPublishedProjects] = useState<ProjectRecord[]>([]);
  const [project, setProject] = useState<ProjectRecord | null>(overrideProject ?? null);
  const [connectivity, setConnectivity] = useState<ConnectivityStudioDocument | null>(
    overrideConnectivity ?? overrideProject?.publishedConnectivity ?? null,
  );
  const [loading, setLoading] = useState(!overrideProject);
  const [errorKind, setErrorKind] = useState<'not-found' | 'server' | null>(null);

  const loadPublished = useCallback(async () => {
    if (overrideProject) {
      setProject(overrideProject);
      setConnectivity(overrideConnectivity ?? overrideProject.publishedConnectivity ?? null);
      setLoading(false);
      setErrorKind(null);
      return;
    }
    if (!projectSlug) {
      setProject(null);
      setLoading(false);
      setErrorKind('not-found');
      return;
    }

    setLoading(true);
    setErrorKind(null);

    const [projRes, siteRes] = await Promise.all([
      PublicCmsApi.getProject(projectSlug),
      PublicCmsApi.getSite(),
    ]);

    if (siteRes.ok) {
      if (siteRes.company) setCompany(siteRes.company);
      setPublishedProjects(siteRes.projects);
    }

    if (!projRes.ok) {
      setProject(null);
      setConnectivity(null);
      setErrorKind(projRes.status === 404 ? 'not-found' : 'server');
      setLoading(false);
      return;
    }

    setProject(projRes.project);
    setConnectivity(projRes.connectivity ?? projRes.project.publishedConnectivity ?? null);
    setLoading(false);
  }, [overrideProject, overrideConnectivity, projectSlug]);

  useEffect(() => {
    void loadPublished();
  }, [loadPublished]);

  const projectJsonLd = useMemo(() => {
    if (!project || isDraftPreview || !project.published || typeof window === 'undefined') {
      return null;
    }
    const origin = window.location.origin;
    const url = `${origin}${ROUTES.microsite.bySlug(project.slug)}`;
    const listing: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'RealEstateListing',
      name: project.name,
      description: project.seo.description || project.summary || project.subtitle,
      url,
    };
    if (project.heroMedia?.url) listing.image = project.heroMedia.url;
    if (project.locationLabel) {
      listing.address = {
        '@type': 'PostalAddress',
        addressLocality: project.locationLabel,
      };
    }
    if (project.updatedAt) listing.datePosted = project.updatedAt.split('T')[0];

    const breadcrumb = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: company.brandName, item: `${origin}/` },
        { '@type': 'ListItem', position: 2, name: project.name, item: url },
      ],
    };

    return [listing, breadcrumb];
  }, [project, isDraftPreview, company.brandName]);

  const isIndexableProject = Boolean(project && project.published && !isDraftPreview && !errorKind);

  useDocumentMeta({
    title: project
      ? isDraftPreview
        ? `Draft Preview: ${project.name} — ${company.brandName}`
        : project.seo.title
      : errorKind === 'server'
        ? `Temporarily Unavailable — ${company.brandName}`
        : `Project Not Found — ${company.brandName}`,
    description: project
      ? project.seo.description || project.subtitle
      : 'No published project matches this route.',
    robots: isIndexableProject ? 'index, follow' : 'noindex, nofollow',
    ogImage: project?.heroMedia?.url,
    ogSiteName: company.brandName,
    jsonLd: projectJsonLd,
  });

  const navItems = useMemo<MicrositeNavLink[]>(() => {
    if (!project) return [];
    const links: MicrositeNavLink[] = [{ label: 'Highlights', href: '#overview' }];
    if (project.amenities.length > 0) links.push({ label: 'Amenities', href: '#amenities' });
    if ((project.environmentSection?.slides.length ?? 0) > 0) {
      links.push({ label: 'Environment', href: '#environment' });
    }
    if (project.specifications.length > 0) links.push({ label: 'Specs', href: '#specifications' });
    if (project.gallery.length > 0) links.push({ label: 'Gallery', href: '#gallery' });
    if (project.location || connectivity) links.push({ label: 'Location', href: '#location' });
    if (project.masterplanInteractive || project.masterplanPreview) {
      links.push({ label: 'Masterplan', href: '#masterplan' });
    }
    if ((project.documents?.length ?? 0) > 0) links.push({ label: 'Docs', href: '#documents' });
    return links;
  }, [project, connectivity]);

  const highlightsData = useMemo<ProjectHighlightsSectionData | null>(() => {
    if (!project) return null;
    if (project.highlightsSection) {
      return {
        ...project.highlightsSection,
        slides:
          project.highlightsSection.slides && project.highlightsSection.slides.length > 0
            ? project.highlightsSection.slides
            : project.gallery,
      };
    }
    return {
      eyebrow: 'Project Highlights',
      headline: project.subtitle,
      introduction: project.overviewParagraphs?.[0] ?? project.summary,
      description: project.overviewParagraphs?.[1],
      locationLabel: project.locationLabel,
      demoLabel: project.isDemoData ? 'Illustrative Project' : undefined,
      highlights: project.highlights,
      stats: project.stats,
      cta: { label: project.heroCtaLabel || 'Enquire Now', href: '#enquire' },
      slides: project.gallery,
    };
  }, [project]);

  if (loading) {
    return (
      <AppShell>
        <div className="flex min-h-[60svh] items-center justify-center gap-2.5 bg-canvas font-mono text-xs uppercase tracking-[0.14em] text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
          Loading project…
        </div>
      </AppShell>
    );
  }

  if (errorKind === 'server') {
    return (
      <AppShell>
        <Section tone="canvas" spacing="spacious">
          <Container width="narrow" className="text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-[#B35D3B]" aria-hidden="true" />
            <h1 className="mt-4 font-display text-4xl font-medium text-ink sm:text-5xl">
              Project temporarily unavailable.
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-ink-secondary">
              We are momentarily unable to load this presentation. Please try again shortly.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button variant="primary" onClick={() => void loadPublished()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Retry</span>
              </Button>
              <Link
                to={ROUTES.root}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-sm border border-border-strong bg-surface px-5 text-sm font-medium text-ink hover:bg-surface-muted"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to Portfolio
              </Link>
            </div>
          </Container>
        </Section>
      </AppShell>
    );
  }

  if (!project) {
    return (
      <AppShell>
        <Section tone="canvas" spacing="spacious">
          <Container width="narrow" className="text-center">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
              404 · Not Found
            </p>
            <h1 className="mt-4 font-display text-4xl font-medium text-ink sm:text-5xl">
              Project not found.
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-ink-secondary sm:text-base">
              We could not find the development you are looking for. Return to the portfolio to
              explore available addresses.
            </p>
            <Link
              to={ROUTES.root}
              className="mt-8 inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-brand px-5 text-sm font-medium text-ink-inverse transition-colors hover:bg-brand-hover"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Portfolio
            </Link>
          </Container>
        </Section>
      </AppShell>
    );
  }

  const themeStyle: CSSProperties = {
    ...(project.theme?.primaryColor ? ({ '--re-brand': project.theme.primaryColor } as CSSProperties) : {}),
    ...(project.theme?.accentColor ? ({ '--re-accent': project.theme.accentColor } as CSSProperties) : {}),
    ...(project.theme?.surfaceColor ? ({ '--re-canvas': project.theme.surfaceColor } as CSSProperties) : {}),
  };

  const hasSplitHighlights = Boolean(highlightsData && (highlightsData.slides?.length ?? 0) > 0);
  const locationInfo = project.location ?? {
    addressLine: '',
    corridorSummary: 'Explore important destinations and travel connections from the project location.',
    mapPlaceholderNote: 'Illustrative location map · Not to scale.',
    landmarks: [],
  };

  return (
    <div id="top" style={themeStyle} className="flex min-h-svh flex-col bg-canvas text-ink">
      {isDraftPreview ? (
        <div
          role="note"
          className="bg-[#8C5C1C] px-4 py-2 text-center font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-inverse"
        >
          Draft Preview · Not visible on the public website until published live
        </div>
      ) : null}
      <SkipLink targetId="microsite-main" />
      <MicrositeHeader
        projectName={project.name}
        locationLabel={project.locationLabel}
        navItems={navItems}
      />

      <main id="microsite-main" className="flex-1">
        <MicrositeHero project={project} />

        {hasSplitHighlights && highlightsData ? (
          <ProjectHighlightsSection
            data={highlightsData}
            isDemoData={project.isDemoData}
            sectionId="overview"
          />
        ) : (
          <MicrositeOverview project={project} />
        )}

        {project.showcase ? (
          <EditorialShowcaseSection
            eyebrow={project.showcase.eyebrow}
            headline={project.showcase.headline}
            body={project.showcase.body}
            image={{
              url: project.showcase.image.url,
              alt: project.showcase.image.alt,
              width: project.showcase.image.width ?? 1344,
              height: project.showcase.image.height ?? 756,
            }}
            highlights={project.showcase.callouts.map((c) => ({
              id: c.id,
              label: c.label,
              text: c.value,
            }))}
          />
        ) : null}

        {project.amenities.length > 0 ? (
          <AmenitiesCarousel
            amenities={project.amenities}
            sectionCopy={project.amenitiesSection}
            isDemoData={project.isDemoData}
          />
        ) : null}

        {project.environmentSection && project.environmentSection.slides.length > 0 ? (
          <EnvironmentSection
            data={project.environmentSection}
            isDemoData={project.isDemoData}
          />
        ) : null}

        {project.specifications.length > 0 ? (
          <SpecificationsSection specifications={project.specifications} />
        ) : null}

        {project.gallery.length > 0 ? (
          <GalleryLightboxSection gallery={project.gallery} showStack={!hasSplitHighlights} />
        ) : null}

        {project.location || connectivity ? (
          <LocationConnectivitySection
            location={locationInfo}
            projectId={project.id}
            projectName={project.name}
            isDemoData={connectivity ? connectivity.artwork.isDemoData : project.isDemoData}
            publishedConnectivity={connectivity}
          />
        ) : null}

        {project.masterplanInteractive ? (
          <MasterplanViewer config={project.masterplanInteractive} />
        ) : project.masterplanPreview ? (
          <MasterplanPreviewSection masterplan={project.masterplanPreview} />
        ) : null}

        {project.documents && project.documents.length > 0 ? (
          <ProjectDocumentsSection
            projectId={project.id}
            projectName={project.name}
            documents={project.documents}
            isDemoData={Boolean(project.isDemoData)}
          />
        ) : null}

        <div className="border-t border-border">
          <EnquirySection
            company={company}
            projects={publishedProjects.length > 0 ? publishedProjects : [project]}
            preselectedProjectId={project.id}
          />
        </div>
      </main>

      <MicrositeFooter
        project={project}
        company={company}
        navItems={navItems}
      />
    </div>
  );
}
