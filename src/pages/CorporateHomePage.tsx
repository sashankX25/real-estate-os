import { useMemo } from 'react';
import {
  EditorialShowcaseSection,
  EnquirySection,
  ExpertiseSection,
  HeroSection,
  OverviewSection,
  ProjectsSection,
  StatsSection,
} from '@/components/sections';
import {
  CORPORATE_NAV_ITEMS,
  DEMO_ANIMATED_STATS,
  EXPERTISE_ITEMS,
  HERO_CONTENT,
  OVERVIEW_CONTENT,
  SHOWCASE_CONTENT,
} from '@/data';
import { useDocumentMeta } from '@/hooks';
import { CorporateShell } from '@/layouts';
import { CompanySettingsRepository, ProjectsRepository, useCmsVersion } from '@/lib/cms';

export function CorporateHomePage() {
  const cmsVersion = useCmsVersion();

  const company = useMemo(() => {
    void cmsVersion;
    return CompanySettingsRepository.get();
  }, [cmsVersion]);

  // Only published, non-archived projects are ever shown on the public corporate homepage.
  const publishedProjects = useMemo(() => {
    void cmsVersion;
    return ProjectsRepository.listPublished();
  }, [cmsVersion]);

  useDocumentMeta({
    title: company.seo.title,
    description: company.seo.description,
  });

  return (
    <CorporateShell company={company} navItems={CORPORATE_NAV_ITEMS}>
      <HeroSection {...HERO_CONTENT} />

      <OverviewSection {...OVERVIEW_CONTENT} />

      <StatsSection stats={DEMO_ANIMATED_STATS} />

      <ProjectsSection projects={publishedProjects} />

      <ExpertiseSection items={EXPERTISE_ITEMS} />

      <EditorialShowcaseSection {...SHOWCASE_CONTENT} />

      <EnquirySection company={company} projects={publishedProjects} />
    </CorporateShell>
  );
}
