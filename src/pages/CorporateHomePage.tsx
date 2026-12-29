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
  DEMO_COMPANY_PROFILE,
  EXPERTISE_ITEMS,
  HERO_CONTENT,
  MICROSITE_PROJECTS,
  OVERVIEW_CONTENT,
  SHOWCASE_CONTENT,
} from '@/data';
import { useDocumentMeta } from '@/hooks';
import { CorporateShell } from '@/layouts';

export function CorporateHomePage() {
  useDocumentMeta({
    title: DEMO_COMPANY_PROFILE.seo.title,
    description: DEMO_COMPANY_PROFILE.seo.description,
  });

  return (
    <CorporateShell company={DEMO_COMPANY_PROFILE} navItems={CORPORATE_NAV_ITEMS}>
      <HeroSection {...HERO_CONTENT} />

      <OverviewSection {...OVERVIEW_CONTENT} />

      <StatsSection stats={DEMO_ANIMATED_STATS} />

      <ProjectsSection projects={MICROSITE_PROJECTS} />

      <ExpertiseSection items={EXPERTISE_ITEMS} />

      <EditorialShowcaseSection {...SHOWCASE_CONTENT} />

      <EnquirySection company={DEMO_COMPANY_PROFILE} projects={MICROSITE_PROJECTS} />
    </CorporateShell>
  );
}
