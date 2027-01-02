import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { ConsentManager } from '@/components/privacy/ConsentManager';
import { ROUTES } from '@/config';
import { AppShell } from '@/layouts';
import { AdminAuthProvider } from '@/lib/auth/AdminAuthContext';
import { ScrollTrigger } from '@/lib/motion';
import {
  CorporateHomePage,
  HealthHomePage,
  NotFoundPage,
  ProjectMicrositePage,
} from '@/pages';

// Lazy-loaded Admin CMS pages — enabled in production for Netlify DEMO TESTING
// and protected by server-side Netlify Functions HMAC session verification.
const AdminLayout = lazy(() =>
  import('@/layouts/AdminLayout').then((mod) => ({ default: mod.AdminLayout })),
);
const AdminLoginPage = lazy(() =>
  import('@/pages/admin/AdminLoginPage').then((mod) => ({ default: mod.AdminLoginPage })),
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((mod) => ({ default: mod.AdminDashboardPage })),
);
const AdminProjectsPage = lazy(() =>
  import('@/pages/admin/AdminProjectsPage').then((mod) => ({ default: mod.AdminProjectsPage })),
);
const AdminProjectEditorPage = lazy(() =>
  import('@/pages/admin/AdminProjectEditorPage').then((mod) => ({
    default: mod.AdminProjectEditorPage,
  })),
);
const AdminDraftPreviewPage = lazy(() =>
  import('@/pages/admin/AdminDraftPreviewPage').then((mod) => ({
    default: mod.AdminDraftPreviewPage,
  })),
);
const AdminEnquiriesPage = lazy(() =>
  import('@/pages/admin/AdminEnquiriesPage').then((mod) => ({ default: mod.AdminEnquiriesPage })),
);
const AdminMediaLibraryPage = lazy(() =>
  import('@/pages/admin/AdminMediaLibraryPage').then((mod) => ({
    default: mod.AdminMediaLibraryPage,
  })),
);
const AdminSettingsPage = lazy(() =>
  import('@/pages/admin/AdminSettingsPage').then((mod) => ({ default: mod.AdminSettingsPage })),
);
const AdminHomepagePage = lazy(() =>
  import('@/pages/admin/AdminHomepagePage').then((mod) => ({ default: mod.AdminHomepagePage })),
);
const AdminHomepagePreviewPage = lazy(() =>
  import('@/pages/admin/AdminHomepagePreviewPage').then((mod) => ({
    default: mod.AdminHomepagePreviewPage,
  })),
);
const AdminFounderPreviewPage = lazy(() =>
  import('@/pages/admin/AdminFounderPreviewPage').then((mod) => ({
    default: mod.AdminFounderPreviewPage,
  })),
);
const AdminThemesPage = lazy(() =>
  import('@/pages/admin/AdminThemesPage').then((mod) => ({
    default: mod.AdminThemesPage,
  })),
);
const FounderPage = lazy(() =>
  import('@/pages/FounderPage').then((mod) => ({
    default: mod.FounderPage,
  })),
);
const LegalPage = lazy(() =>
  import('@/pages/LegalPage').then((mod) => ({
    default: mod.LegalPage,
  })),
);

// Development-only standalone prototypes (remain dev-gated).
const DevMasterplanEditorPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/pages/MasterplanEditorPage').then((mod) => ({
        default: mod.MasterplanEditorPage,
      })),
    )
  : null;

const DevConnectivityStudioPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/pages/ConnectivityStudioPage').then((mod) => ({
        default: mod.ConnectivityStudioPage,
      })),
    )
  : null;

const DevConnectivityStudioLoginPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/pages/ConnectivityStudioLoginPage').then((mod) => ({
        default: mod.ConnectivityStudioLoginPage,
      })),
    )
  : null;

function AdminFallback() {
  return (
    <div className="p-12 text-center font-mono text-xs text-ink-muted">
      Loading Meraki Prop Solutions CMS…
    </div>
  );
}

function AdminAuthBoundary() {
  return (
    <AdminAuthProvider>
      <Suspense fallback={<AdminFallback />}>
        <Outlet />
      </Suspense>
    </AdminAuthProvider>
  );
}

function ProtectedAdminPage({ children }: { readonly children: ReactNode }) {
  return <AdminLayout>{children}</AdminLayout>;
}

function ScrollToTopOnRouteChange() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
        ScrollTrigger.refresh();
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    ScrollTrigger.refresh();
  }, [pathname, hash]);

  return null;
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ScrollToTopOnRouteChange />
        <ConsentManager />
        <Routes>
          <Route path={ROUTES.root} element={<CorporateHomePage />} />
          <Route
            path={ROUTES.founder}
            element={
              <Suspense
                fallback={
                  <div className="flex min-h-svh items-center justify-center bg-canvas font-mono text-xs text-ink-muted">
                    Loading…
                  </div>
                }
              >
                <FounderPage />
              </Suspense>
            }
          />
          {(['privacy', 'cookies', 'terms', 'disclaimer', 'grievance'] as const).map((kind) => (
            <Route
              key={kind}
              path={ROUTES[kind]}
              element={
                <Suspense
                  fallback={
                    <div className="flex min-h-svh items-center justify-center bg-canvas font-mono text-xs text-ink-muted">
                      Loading…
                    </div>
                  }
                >
                  <LegalPage kind={kind} />
                </Suspense>
              }
            />
          ))}
          <Route path="/projects/:projectSlug" element={<ProjectMicrositePage />} />

          {/* Lazy-loaded Admin CMS routes protected by server-side Netlify Function sessions */}
          <Route element={<AdminAuthBoundary />}>
            <Route path={ROUTES.admin.login} element={<AdminLoginPage />} />
            <Route
              path={ROUTES.admin.root}
              element={
                <ProtectedAdminPage>
                  <AdminDashboardPage />
                </ProtectedAdminPage>
              }
            />
            <Route
              path={ROUTES.admin.projects}
              element={
                <ProtectedAdminPage>
                  <AdminProjectsPage />
                </ProtectedAdminPage>
              }
            />
            <Route
              path="/admin/projects/:projectId"
              element={
                <ProtectedAdminPage>
                  <AdminProjectEditorPage />
                </ProtectedAdminPage>
              }
            />
            <Route
              path="/admin/projects/:projectId/preview"
              element={<AdminDraftPreviewPage />}
            />
            <Route
              path={ROUTES.admin.enquiries}
              element={
                <ProtectedAdminPage>
                  <AdminEnquiriesPage />
                </ProtectedAdminPage>
              }
            />
            <Route
              path={ROUTES.admin.media}
              element={
                <ProtectedAdminPage>
                  <AdminMediaLibraryPage />
                </ProtectedAdminPage>
              }
            />
            <Route
              path={ROUTES.admin.settings}
              element={
                <ProtectedAdminPage>
                  <AdminSettingsPage />
                </ProtectedAdminPage>
              }
            />
            <Route
              path={ROUTES.admin.homepage}
              element={
                <ProtectedAdminPage>
                  <AdminHomepagePage />
                </ProtectedAdminPage>
              }
            />
            <Route path={ROUTES.admin.homepagePreview} element={<AdminHomepagePreviewPage />} />
            <Route path={ROUTES.admin.founderPreview} element={<AdminFounderPreviewPage />} />
            <Route
              path={ROUTES.admin.themes}
              element={
                <ProtectedAdminPage>
                  <AdminThemesPage />
                </ProtectedAdminPage>
              }
            />
            <Route
              path={ROUTES.admin.status}
              element={
                <ProtectedAdminPage>
                  <HealthHomePage />
                </ProtectedAdminPage>
              }
            />
          </Route>

          {/* Dev-only standalone editor prototypes */}
          {DevMasterplanEditorPage ? (
            <Route
              path={ROUTES.dev.masterplanEditor}
              element={
                <AppShell>
                  <Suspense fallback={<AdminFallback />}>
                    <DevMasterplanEditorPage />
                  </Suspense>
                </AppShell>
              }
            />
          ) : null}
          {DevConnectivityStudioLoginPage ? (
            <Route
              path={ROUTES.dev.connectivityStudioLogin}
              element={
                <AdminAuthProvider>
                  <Suspense fallback={<AdminFallback />}>
                    <DevConnectivityStudioLoginPage />
                  </Suspense>
                </AdminAuthProvider>
              }
            />
          ) : null}
          {DevConnectivityStudioPage ? (
            <Route
              path={ROUTES.dev.connectivityStudio}
              element={
                <AdminAuthProvider>
                  <AppShell>
                    <Suspense fallback={<AdminFallback />}>
                      <DevConnectivityStudioPage />
                    </Suspense>
                  </AppShell>
                </AdminAuthProvider>
              }
            />
          ) : null}

          <Route
            path="*"
            element={
              <AppShell>
                <NotFoundPage />
              </AppShell>
            }
          />
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  );
}
