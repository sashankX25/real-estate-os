import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { DEFAULT_HOMEPAGE_CONFIG, mergeHomepageConfig } from '@/data/homepageDefaults';
import { AdminCmsApi } from '@/lib/api/cmsClient';
import { useAdminAuth } from '@/lib/auth/AdminAuthContext';
import { CorporateHomePage } from '@/pages/CorporateHomePage';
import type { HomepageConfig, ProjectRecord } from '@/types';

/**
 * Authenticated Admin preview route rendering the unpublished Corporate Homepage draft.
 */
export function AdminHomepagePreviewPage() {
  const { status, session } = useAdminAuth();
  const [draft, setDraft] = useState<HomepageConfig>(DEFAULT_HOMEPAGE_CONFIG);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status !== 'authenticated') return;
    let active = true;
    (async () => {
      const [hpRes, projRes] = await Promise.all([
        AdminCmsApi.getHomepage(),
        AdminCmsApi.listProjects(),
      ]);
      if (!active) return;
      if (hpRes.ok && hpRes.draft) {
        setDraft(mergeHomepageConfig(hpRes.draft));
      }
      if (projRes.ok) {
        setProjects(projRes.projects.filter((p) => p.published && p.status !== 'archived'));
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [status]);

  if (status === 'loading') {
    return (
      <div className="flex min-h-svh items-center justify-center bg-canvas text-ink">
        <Loader2 className="h-5 w-5 animate-spin text-accent" aria-hidden="true" />
      </div>
    );
  }

  if (status !== 'authenticated' || !session) {
    return <Navigate to={ROUTES.admin.login} replace />;
  }

  if (loading) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-3 bg-canvas text-ink">
        <Loader2 className="h-5 w-5 animate-spin text-accent" aria-hidden="true" />
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
          Loading homepage draft preview…
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      <CorporateHomePage previewConfig={draft} previewProjects={projects} />
      <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-sm border border-[#7B5822]/60 bg-[#1B1F1D]/95 px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#FAF8F4] shadow-xl backdrop-blur-sm">
        <Link
          to={ROUTES.admin.homepage}
          className="inline-flex items-center gap-1.5 font-semibold text-[#E8C88E] transition-colors hover:text-[#FAF8F4]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Homepage Editor</span>
        </Link>
        <span className="hidden text-[#FAF8F4]/60 sm:inline">
          · Draft Preview (live visitors see published homepage)
        </span>
      </div>
    </div>
  );
}
