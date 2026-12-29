import { ArrowLeft } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { ProjectsRepository } from '@/lib/cms';
import { isDevStudioAuthenticated } from '@/lib/connectivity/devStudioAuth';
import { ProjectMicrositePage } from '@/pages/ProjectMicrositePage';

/**
 * Dev-only draft preview route (`/admin/projects/:projectId/preview`).
 * Renders any draft/published/archived project using the exact live microsite template.
 */
export function AdminDraftPreviewPage() {
  const { projectId } = useParams<{ projectId: string }>();

  if (!import.meta.env.DEV) {
    return <Navigate to={ROUTES.root} replace />;
  }
  if (!isDevStudioAuthenticated()) {
    return <Navigate to={ROUTES.admin.login} replace />;
  }

  const project = ProjectsRepository.getById(projectId);
  if (!project) {
    return <Navigate to={ROUTES.admin.projects} replace />;
  }

  return (
    <div className="relative">
      <ProjectMicrositePage overrideProject={project} isDraftPreview={!project.published} />
      <div className="fixed bottom-4 left-1/2 z-[60] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-sm border border-[#D5B26E]/60 bg-[#15251F]/96 px-4 py-2.5 text-xs text-ink-inverse shadow-lg backdrop-blur-xs">
        <Link
          to={ROUTES.admin.projectEdit(project.id)}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#D5B26E] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to CMS Editor
        </Link>
        <span className="hidden truncate font-mono text-[10px] uppercase tracking-[0.1em] text-ink-inverse/80 sm:inline">
          · {project.published ? 'Published Preview' : 'Draft Preview (Hidden Publicly)'}
        </span>
      </div>
    </div>
  );
}
