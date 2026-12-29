import { lazy, Suspense, useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ROUTES } from '@/config';
import { AppShell } from '@/layouts';
import { ScrollTrigger } from '@/lib/motion';
import {
  CorporateHomePage,
  HealthHomePage,
  NotFoundPage,
  ProjectMicrositePage,
} from '@/pages';

// Strictly development-only routes & mock authentication — excluded from production builds.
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

const DevAdminLayout = import.meta.env.DEV
  ? lazy(() => import('@/layouts/AdminLayout').then((mod) => ({ default: mod.AdminLayout })))
  : null;

const DevAdminLoginPage = import.meta.env.DEV
  ? lazy(() => import('@/pages/admin/AdminLoginPage').then((mod) => ({ default: mod.AdminLoginPage })))
  : null;

const DevAdminDashboardPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/pages/admin/AdminDashboardPage').then((mod) => ({ default: mod.AdminDashboardPage })),
    )
  : null;

const DevAdminProjectsPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/pages/admin/AdminProjectsPage').then((mod) => ({ default: mod.AdminProjectsPage })),
    )
  : null;

const DevAdminProjectEditorPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/pages/admin/AdminProjectEditorPage').then((mod) => ({
        default: mod.AdminProjectEditorPage,
      })),
    )
  : null;

const DevAdminDraftPreviewPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/pages/admin/AdminDraftPreviewPage').then((mod) => ({
        default: mod.AdminDraftPreviewPage,
      })),
    )
  : null;

const DevAdminEnquiriesPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/pages/admin/AdminEnquiriesPage').then((mod) => ({ default: mod.AdminEnquiriesPage })),
    )
  : null;

const DevAdminMediaLibraryPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/pages/admin/AdminMediaLibraryPage').then((mod) => ({
        default: mod.AdminMediaLibraryPage,
      })),
    )
  : null;

const DevAdminSettingsPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/pages/admin/AdminSettingsPage').then((mod) => ({ default: mod.AdminSettingsPage })),
    )
  : null;

function AdminFallback() {
  return (
    <div className="p-12 text-center font-mono text-xs text-ink-muted">
      Loading development CMS…
    </div>
  );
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
        <Routes>
          <Route path={ROUTES.root} element={<CorporateHomePage />} />
          <Route path="/projects/:projectSlug" element={<ProjectMicrositePage />} />
          <Route
            path={ROUTES.status}
            element={
              <AppShell>
                <HealthHomePage />
              </AppShell>
            }
          />

          {/* Dev-only Admin CMS Routes (strictly excluded from production bundles) */}
          {DevAdminLoginPage ? (
            <Route
              path={ROUTES.admin.login}
              element={
                <Suspense fallback={<AdminFallback />}>
                  <DevAdminLoginPage />
                </Suspense>
              }
            />
          ) : null}
          {DevAdminLayout && DevAdminDashboardPage ? (
            <Route
              path={ROUTES.admin.root}
              element={
                <Suspense fallback={<AdminFallback />}>
                  <DevAdminLayout>
                    <DevAdminDashboardPage />
                  </DevAdminLayout>
                </Suspense>
              }
            />
          ) : null}
          {DevAdminLayout && DevAdminProjectsPage ? (
            <Route
              path={ROUTES.admin.projects}
              element={
                <Suspense fallback={<AdminFallback />}>
                  <DevAdminLayout>
                    <DevAdminProjectsPage />
                  </DevAdminLayout>
                </Suspense>
              }
            />
          ) : null}
          {DevAdminLayout && DevAdminProjectEditorPage ? (
            <Route
              path="/admin/projects/:projectId"
              element={
                <Suspense fallback={<AdminFallback />}>
                  <DevAdminLayout>
                    <DevAdminProjectEditorPage />
                  </DevAdminLayout>
                </Suspense>
              }
            />
          ) : null}
          {DevAdminDraftPreviewPage ? (
            <Route
              path="/admin/projects/:projectId/preview"
              element={
                <Suspense fallback={<AdminFallback />}>
                  <DevAdminDraftPreviewPage />
                </Suspense>
              }
            />
          ) : null}
          {DevAdminLayout && DevAdminEnquiriesPage ? (
            <Route
              path={ROUTES.admin.enquiries}
              element={
                <Suspense fallback={<AdminFallback />}>
                  <DevAdminLayout>
                    <DevAdminEnquiriesPage />
                  </DevAdminLayout>
                </Suspense>
              }
            />
          ) : null}
          {DevAdminLayout && DevAdminMediaLibraryPage ? (
            <Route
              path={ROUTES.admin.media}
              element={
                <Suspense fallback={<AdminFallback />}>
                  <DevAdminLayout>
                    <DevAdminMediaLibraryPage />
                  </DevAdminLayout>
                </Suspense>
              }
            />
          ) : null}
          {DevAdminLayout && DevAdminSettingsPage ? (
            <Route
              path={ROUTES.admin.settings}
              element={
                <Suspense fallback={<AdminFallback />}>
                  <DevAdminLayout>
                    <DevAdminSettingsPage />
                  </DevAdminLayout>
                </Suspense>
              }
            />
          ) : null}

          {/* Legacy standalone dev prototypes */}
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
                <AppShell>
                  <Suspense fallback={<AdminFallback />}>
                    <DevConnectivityStudioLoginPage />
                  </Suspense>
                </AppShell>
              }
            />
          ) : null}
          {DevConnectivityStudioPage ? (
            <Route
              path={ROUTES.dev.connectivityStudio}
              element={
                <AppShell>
                  <Suspense fallback={<AdminFallback />}>
                    <DevConnectivityStudioPage />
                  </Suspense>
                </AppShell>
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
