import { type CSSProperties, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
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
import { Container, Section } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { useDocumentMeta } from '@/hooks';
import { AppShell } from '@/layouts';
import { CompanySettingsRepository, ProjectsRepository, useCmsVersion } from '@/lib/cms';
import type { ProjectHighlightsSectionData, ProjectRecord } from '@/types';

export interface ProjectMicrositePageProps {
  /** Provided only by the dev-only CMS draft preview route. */
  readonly overrideProject?: ProjectRecord;
  readonly isDraftPreview?: boolean;
}

export function ProjectMicrositePage({
  overrideProject,
  isDraftPreview = false,
}: ProjectMicrositePageProps = {}) {
  const { projectSlug } = useParams<{ projectSlug: string }>();
  const cmsVersion = useCmsVersion();

  const company = useMemo(() => {
    void cmsVersion;
    return CompanySettingsRepository.get();
  }, [cmsVersion]);

  const publishedProjects = useMemo(() => {
    void cmsVersion;
    return ProjectsRepository.listPublished();
  }, [cmsVersion]);

  // Public route strictly resolves published, non-archived projects only.
  const project = useMemo(() => {
    if (overrideProject) return overrideProject;
    void cmsVersion;
    return ProjectsRepository.getBySlug(projectSlug, false);
  }, [overrideProject, projectSlug, cmsVersion]);

  useDocumentMeta({
    title: project ? project.seo.title : 'Project Not Found — Real Estate OS',
    description: project
      ? project.seo.description
      : 'No published project matches this route.',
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
    if (project.location) links.push({ label: 'Location', href: '#location' });
    if (project.masterplanInteractive || project.masterplanPreview) {
      links.push({ label: 'Masterplan', href: '#masterplan' });
    }
    if ((project.documents?.length ?? 0) > 0) links.push({ label: 'Docs', href: '#documents' });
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
      cta: { label: project.heroCtaLabel || 'Enquire Now', href: '#enquire' },
      slides: project.gallery,
    };
  }, [project]);

  if (!project) {
    return (
      <AppShell>
        <Section tone="canvas" spacing="spacious">
          <Container width="narrow" className="text-center">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
              404 · Unknown or Unpublished Project
            </p>
            <h1 className="mt-4 font-display text-4xl font-medium text-ink sm:text-5xl">
              Project microsite not found.
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-ink-secondary sm:text-base">
              We could not locate a published project matching{' '}
              <code className="rounded-xs bg-surface-muted px-1.5 py-0.5 font-mono text-xs text-ink">
                {projectSlug}
              </code>
              . Draft and archived projects remain hidden until published.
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
      {isDraftPreview ? (
        <div
          role="note"
          className="bg-[#8C5C1C] px-4 py-2 text-center font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-inverse"
        >
          Draft Preview · Not visible on the public website until published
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

        {project.documents && project.documents.length > 0 ? (
          <ProjectDocumentsSection
            projectId={project.id}
            projectName={project.name}
            documents={project.documents}
            isDemoData={project.isDemoData}
          />
        ) : null}

        <div className="border-t border-border">
          <EnquirySection
            company={company}
            projects={publishedProjects}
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
