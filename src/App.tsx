import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ROUTES } from '@/config';
import { AppShell } from '@/layouts';
import { HealthHomePage, NotFoundPage } from '@/pages';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path={ROUTES.root} element={<HealthHomePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </MotionConfig>
  );
}
