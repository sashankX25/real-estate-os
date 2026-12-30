import { ArrowLeft, Loader2 } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { useAdminAuth } from '@/lib/auth/AdminAuthContext';
import { ProjectsRepository } from '@/lib/cms';
import { ProjectMicrositePage } from '@/pages/ProjectMicrositePage';

/**
 * Protected CMS draft preview route (`/admin/projects/:projectId/preview`).
 * Renders any draft/published/archived project using the exact live microsite template.
 */
export function AdminDraftPreviewPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { status } = useAdminAuth();

  if (status === 'loading') {
    return (
      <div className="flex min-h-svh items-center justify-center bg-canvas">
        <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
      </div>
    );
  }
  if (status !== 'authenticated') {
    return <Navigate to={ROUTES.admin.login} replace />;
  }

  const project = ProjectsRepository.getById(projectId);
  if (!project) {
    return <Navigate to={ROUTES.admin.projects} replace />;
  }

  return (
    <div className="relative">
      <ProjectMicrositePage overrideProject={project} isDraftPreview={!project.published} />
      <div className="fixed bottom-4 left-1/2 z-[60] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-sm border border-[#D58E6D]/60 bg-[#1B1F1D]/96 px-4 py-2.5 text-xs text-ink-inverse shadow-lg backdrop-blur-xs">
        <Link
          to={ROUTES.admin.projectEdit(project.id)}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#D58E6D] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to CMS Editor
        </Link>
        <span className="hidden truncate font-mono text-[10px] uppercase tracking-[0.1em] text-ink-inverse/80 sm:inline">
          · {project.published ? 'Published Preview' : 'Draft Preview (This Browser Only)'}
        </span>
      </div>
    </div>
  );
}
