import { useState } from 'react';
import {
  EditorialShowcaseSection,
  EnquirySection,
  ExpertiseSection,
  HeroSection,
  OverviewSection,
  ProjectPreviewModal,
  ProjectsSection,
  StatsSection,
} from '@/components/sections';
import {
  CORPORATE_NAV_ITEMS,
  DEMO_ANIMATED_STATS,
  DEMO_COMPANY_PROFILE,
  DEMO_PROJECTS,
  EXPERTISE_ITEMS,
  HERO_CONTENT,
  OVERVIEW_CONTENT,
  SHOWCASE_CONTENT,
} from '@/data';
import { useDocumentMeta } from '@/hooks';
import { CorporateShell } from '@/layouts';
import type { ProjectRecord } from '@/types';

export function CorporateHomePage() {
  const [selectedProject, setSelectedProject] = useState<ProjectRecord | null>(null);
  const [enquiryProjectId, setEnquiryProjectId] = useState<string | undefined>(undefined);

  useDocumentMeta({
    title: DEMO_COMPANY_PROFILE.seo.title,
    description: DEMO_COMPANY_PROFILE.seo.description,
  });

  const handleEnquireFromModal = (project: ProjectRecord) => {
    setEnquiryProjectId(project.id);
    setSelectedProject(null);
    const enquireEl = document.getElementById('enquire');
    if (enquireEl) {
      enquireEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <CorporateShell company={DEMO_COMPANY_PROFILE} navItems={CORPORATE_NAV_ITEMS}>
      <HeroSection {...HERO_CONTENT} />

      <OverviewSection {...OVERVIEW_CONTENT} />

      <StatsSection stats={DEMO_ANIMATED_STATS} />

      <ProjectsSection
        projects={DEMO_PROJECTS}
        onSelectProject={(project) => setSelectedProject(project)}
      />

      <ExpertiseSection items={EXPERTISE_ITEMS} />

      <EditorialShowcaseSection {...SHOWCASE_CONTENT} />

      <EnquirySection
        company={DEMO_COMPANY_PROFILE}
        projects={DEMO_PROJECTS}
        preselectedProjectId={enquiryProjectId}
      />

      <ProjectPreviewModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onEnquire={handleEnquireFromModal}
      />
    </CorporateShell>
  );
}
