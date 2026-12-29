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

const DevMasterplanEditorPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/pages/MasterplanEditorPage').then((mod) => ({
        default: mod.MasterplanEditorPage,
      })),
    )
  : null;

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
          {DevMasterplanEditorPage ? (
            <Route
              path={ROUTES.dev.masterplanEditor}
              element={
                <AppShell>
                  <Suspense
                    fallback={
                      <div className="p-12 text-center font-mono text-xs text-ink-muted">
                        Loading masterplan editor prototype…
                      </div>
                    }
                  >
                    <DevMasterplanEditorPage />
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
