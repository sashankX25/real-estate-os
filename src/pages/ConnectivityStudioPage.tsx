import { AlertTriangle, Loader2, LogOut } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ConnectivityStudioEditor } from '@/components/location';
import { Badge, Button, Container, Section } from '@/components/ui';
import { ROUTES } from '@/config';
import { SYLVAN_GROVE_STUDIO_DOCUMENT } from '@/data/connectivity';
import { useDocumentMeta } from '@/hooks';
import { useAdminAuth } from '@/lib/auth/AdminAuthContext';

/**
 * Protected standalone Connectivity Map Studio (`/dev/connectivity-studio`).
 * Uses server-validated session auth; no hardcoded credentials in client code.
 */
export function ConnectivityStudioPage() {
  useDocumentMeta({
    title: 'Connectivity Map Studio — Meraki Prop Solutions',
    description: 'Local browser artwork, destination, and SVG route editor.',
  });

  const navigate = useNavigate();
  const { status, session, logout } = useAdminAuth();

  if (status === 'loading') {
    return (
      <div className="flex min-h-[60svh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
      </div>
    );
  }

  if (status !== 'authenticated' || !session) {
    return <Navigate to={ROUTES.admin.login} state={{ from: ROUTES.dev.connectivityStudio }} replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.admin.login, { replace: true });
  };

  return (
    <Section tone="canvas" spacing="default">
      <Container>
        <div
          role="note"
          className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#C47958]/40 bg-[#F8EFEA] px-3.5 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#5C301E]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#B35D3B]" aria-hidden="true" />
            DEMO MODE — LOCAL BROWSER DATA
          </span>
          <span className="text-[10px] font-medium normal-case tracking-normal text-[#5C301E]/90">
            Signed in as {session.email}
          </span>
        </div>

        <div className="mb-6 flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">Standalone Studio</Badge>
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

          <Button variant="secondary" size="sm" onClick={() => void handleLogout()} className="shrink-0">
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Log Out</span>
          </Button>
        </div>

        <ConnectivityStudioEditor defaultDocument={SYLVAN_GROVE_STUDIO_DOCUMENT} />
      </Container>
    </Section>
  );
}
