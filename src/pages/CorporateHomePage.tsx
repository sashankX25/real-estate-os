import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import {
  EditorialShowcaseSection,
  EnquirySection,
  ExpertiseSection,
  HeroSection,
  OverviewSection,
  ProjectsSection,
  StatsSection,
} from '@/components/sections';
import { Button, Container, Section } from '@/components/ui';
import {
  CORPORATE_NAV_ITEMS,
  DEMO_ANIMATED_STATS,
  DEMO_COMPANY_PROFILE,
  EXPERTISE_ITEMS,
  HERO_CONTENT,
  OVERVIEW_CONTENT,
  SHOWCASE_CONTENT,
} from '@/data';
import { useDocumentMeta } from '@/hooks';
import { CorporateShell } from '@/layouts';
import { PublicCmsApi } from '@/lib/api/cmsClient';
import type { CompanyProfile, ProjectRecord } from '@/types';

export function CorporateHomePage() {
  const [company, setCompany] = useState<CompanyProfile>(DEMO_COMPANY_PROFILE);
  const [publishedProjects, setPublishedProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPublicSite = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await PublicCmsApi.getSite();
    if (!res.ok) {
      setError(res.error);
      setPublishedProjects([]);
      setLoading(false);
      return;
    }
    if (res.company) {
      setCompany(res.company);
    }
    setPublishedProjects(res.projects);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadPublicSite();
  }, [loadPublicSite]);

  useDocumentMeta({
    title: company.seo.title,
    description: company.seo.description,
  });

  return (
    <CorporateShell company={company} navItems={CORPORATE_NAV_ITEMS}>
      <HeroSection {...HERO_CONTENT} />

      <OverviewSection {...OVERVIEW_CONTENT} />

      <StatsSection stats={DEMO_ANIMATED_STATS} />

      {loading ? (
        <Section id="projects" tone="canvas" spacing="default">
          <Container>
            <div className="flex items-center justify-center gap-2.5 py-16 font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
              <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
              Loading portfolio…
            </div>
          </Container>
        </Section>
      ) : error ? (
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
                We are momentarily unable to load our current developments. Please try again in a
                moment.
              </p>
              <Button variant="secondary" size="sm" className="mt-4" onClick={() => void loadPublicSite()}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </Button>
            </div>
          </Container>
        </Section>
      ) : publishedProjects.length === 0 ? (
        <Section id="projects" tone="canvas" spacing="default">
          <Container width="narrow" className="text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">Portfolio</p>
            <h2 className="mt-3 font-display text-3xl font-medium text-ink">
              Upcoming developments coming soon.
            </h2>
            <p className="mt-2 text-sm text-ink-secondary">
              Our curated portfolio will be unveiled shortly. Reach out to our advisory team for
              private previews.
            </p>
          </Container>
        </Section>
      ) : (
        <ProjectsSection projects={publishedProjects} />
      )}

      <ExpertiseSection items={EXPERTISE_ITEMS} />

      <EditorialShowcaseSection {...SHOWCASE_CONTENT} />

      <EnquirySection company={company} projects={publishedProjects} />
    </CorporateShell>
  );
}
