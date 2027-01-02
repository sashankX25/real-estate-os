import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { DEFAULT_HOMEPAGE_CONFIG, mergeHomepageConfig } from '@/data/homepageDefaults';
import { useAdminAuth } from '@/lib/auth/AdminAuthContext';
import { AdminCmsApi } from '@/lib/api/cmsClient';
import { FounderPage } from '@/pages/FounderPage';
import type { HomepageConfig } from '@/types';

/**
 * Protected CMS preview route (`/admin/founder/preview`) displaying the latest unpublished
 * Founder Page draft and Founder theme without exposing them publicly.
 */
export function AdminFounderPreviewPage() {
  const { status } = useAdminAuth();
  const [config, setConfig] = useState<HomepageConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status !== 'authenticated') return;
    let cancelled = false;
    setLoading(true);
    void AdminCmsApi.getHomepage().then((hpRes) => {
      if (cancelled) return;
      setConfig(
        hpRes.ok
          ? mergeHomepageConfig(hpRes.draft ?? hpRes.published ?? DEFAULT_HOMEPAGE_CONFIG)
          : DEFAULT_HOMEPAGE_CONFIG,
      );
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [status]);

  if (status === 'loading' || (status === 'authenticated' && loading)) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-canvas">
        <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
      </div>
    );
  }
  if (status !== 'authenticated') {
    return <Navigate to={ROUTES.admin.login} replace />;
  }

  return (
    <div className="relative">
      <FounderPage previewConfig={config ?? DEFAULT_HOMEPAGE_CONFIG} />
      <div className="fixed bottom-16 left-1/2 z-[61] flex -translate-x-1/2 items-center gap-3 rounded-sm border border-[#D58E6D]/60 bg-[#1B1F1D]/96 px-4 py-2 text-xs text-ink-inverse shadow-lg sm:bottom-12">
        <Link
          to={ROUTES.admin.homepage}
          className="inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#D58E6D] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Homepage CMS
        </Link>
      </div>
    </div>
  );
}
