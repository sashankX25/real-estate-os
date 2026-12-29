import { type CSSProperties, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { MasterplanViewer } from '@/components/masterplan';
import {
  AmenitiesCarousel,
  GalleryLightboxSection,
  LocationConnectivitySection,
  MasterplanPreviewSection,
  MicrositeFooter,
  MicrositeHeader,
  MicrositeHero,
  MicrositeOverview,
  ProjectHighlightsSection,
  SpecificationsSection,
  type MicrositeNavLink,
} from '@/components/microsite';
import { EditorialShowcaseSection, EnquirySection } from '@/components/sections';
import { SkipLink } from '@/components/layout/SkipLink';
import { Container, Section } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { DEMO_COMPANY_PROFILE, getProjectBySlug, MICROSITE_PROJECTS } from '@/data';
import { useDocumentMeta } from '@/hooks';
import { AppShell } from '@/layouts';
import type { ProjectHighlightsSectionData } from '@/types';

export function ProjectMicrositePage() {
  const { projectSlug } = useParams<{ projectSlug: string }>();
  const project = getProjectBySlug(projectSlug);

  useDocumentMeta({
    title: project ? project.seo.title : 'Project Not Found — Real Estate OS',
    description: project
      ? project.seo.description
      : 'No demo project matches this route.',
  });

  const navItems = useMemo<MicrositeNavLink[]>(() => {
    if (!project) return [];
    const links: MicrositeNavLink[] = [{ label: 'Highlights', href: '#overview' }];
    if (project.amenities.length > 0) links.push({ label: 'Amenities', href: '#amenities' });
    if (project.specifications.length > 0) links.push({ label: 'Specs', href: '#specifications' });
    if (project.gallery.length > 0) links.push({ label: 'Gallery', href: '#gallery' });
    if (project.location) links.push({ label: 'Location', href: '#location' });
    if (project.masterplanInteractive || project.masterplanPreview) {
      links.push({ label: 'Masterplan', href: '#masterplan' });
    }
    return links;
  }, [project]);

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
      demoLabel: project.isDemoData ? 'Demo Data' : undefined,
      highlights: project.highlights,
      stats: project.stats,
      cta: { label: 'Enquire Now', href: '#enquire' },
      slides: project.gallery,
    };
  }, [project]);

  if (!project) {
    return (
      <AppShell>
        <Section tone="canvas" spacing="spacious">
          <Container width="narrow" className="text-center">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
              404 · Unknown Project Slug
            </p>
            <h1 className="mt-4 font-display text-4xl font-medium text-ink sm:text-5xl">
              Project microsite not found.
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-ink-secondary sm:text-base">
              We could not locate a published project matching{' '}
              <code className="rounded-xs bg-surface-muted px-1.5 py-0.5 font-mono text-xs text-ink">
                {projectSlug}
              </code>
              . Return to the portfolio to explore available demo microsites.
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

  return (
    <div id="top" style={themeStyle} className="flex min-h-svh flex-col bg-canvas text-ink">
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

        <AmenitiesCarousel amenities={project.amenities} isDemoData={project.isDemoData} />

        <SpecificationsSection specifications={project.specifications} />

        {/* Full cinematic horizontal ScrollTrigger gallery preserved without duplicating the compact stack */}
        <GalleryLightboxSection gallery={project.gallery} showStack={!hasSplitHighlights} />

        {project.location ? (
          <LocationConnectivitySection
            location={project.location}
            projectId={project.id}
            projectName={project.name}
            isDemoData={project.isDemoData}
          />
        ) : null}

        {project.masterplanInteractive ? (
          <MasterplanViewer config={project.masterplanInteractive} />
        ) : project.masterplanPreview ? (
          <MasterplanPreviewSection masterplan={project.masterplanPreview} />
        ) : null}

        <div className="border-t border-border">
          <EnquirySection
            company={DEMO_COMPANY_PROFILE}
            projects={MICROSITE_PROJECTS}
            preselectedProjectId={project.id}
          />
        </div>
      </main>

      <MicrositeFooter
        project={project}
        company={DEMO_COMPANY_PROFILE}
        navItems={navItems}
      />
    </div>
  );
}
