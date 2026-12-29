import { AlertTriangle, LogOut } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ConnectivityStudioEditor } from '@/components/location';
import { Badge, Button, Container, Section } from '@/components/ui';
import { ROUTES } from '@/config';
import { SYLVAN_GROVE_STUDIO_DOCUMENT } from '@/data/connectivity';
import { useDocumentMeta } from '@/hooks';
import {
  DEV_AUTH_WARNING,
  getDevStudioSession,
  logoutDevStudio,
} from '@/lib/connectivity/devStudioAuth';

/**
 * Development-only Connectivity Map Studio (`/dev/connectivity-studio`).
 * Gated strictly behind `import.meta.env.DEV` in App.tsx and protected by temporary
 * sessionStorage login — never bundled into production builds.
 */
export function ConnectivityStudioPage() {
  useDocumentMeta({
    title: 'Connectivity Map Studio (Dev Only) — Real Estate OS',
    description: 'Local-only artwork, destination, and SVG route editor prototype.',
  });

  const navigate = useNavigate();
  const session = getDevStudioSession();

  if (!import.meta.env.DEV) {
    return <Navigate to={ROUTES.root} replace />;
  }

  if (!session) {
    return <Navigate to={ROUTES.dev.connectivityStudioLogin} replace />;
  }

  const handleLogout = () => {
    logoutDevStudio();
    navigate(ROUTES.dev.connectivityStudioLogin, { replace: true });
  };

  return (
    <Section tone="canvas" spacing="default">
      <Container>
        <div
          role="note"
          className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#8C5C1C]/40 bg-[#F4ECDD] px-3.5 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#6B4411]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {DEV_AUTH_WARNING}
          </span>
          <span className="text-[10px] font-medium normal-case tracking-normal text-[#6B4411]/90">
            Signed in as {session.email} (temporary session)
          </span>
        </div>

        <div className="mb-6 flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">Dev Only Route</Badge>
              <Badge tone="neutral">Local Persistence · IndexedDB</Badge>
            </div>
            <h1 className="mt-3 font-display text-4xl font-medium text-ink">
              Connectivity Map Studio
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
              Upload PNG/JPG/SVG artwork, position project and destination markers, draw smoothed
              normalized SVG routes, and enter verified distances and travel times manually.
            </p>
          </div>

          <Button variant="secondary" size="sm" onClick={handleLogout} className="shrink-0">
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Log Out</span>
          </Button>
        </div>

        <ConnectivityStudioEditor defaultDocument={SYLVAN_GROVE_STUDIO_DOCUMENT} />
      </Container>
    </Section>
  );
}
