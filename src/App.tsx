import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ROUTES } from '@/config';
import { AppShell } from '@/layouts';
import { CorporateHomePage, HealthHomePage, NotFoundPage } from '@/pages';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          <Route path={ROUTES.root} element={<CorporateHomePage />} />
          <Route
            path={ROUTES.status}
            element={
              <AppShell>
                <HealthHomePage />
              </AppShell>
            }
          />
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
