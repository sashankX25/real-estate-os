import { Navigate } from 'react-router-dom';
import { ROUTES } from '@/config/routes';

/**
 * Legacy login alias redirecting straight to the unified server-verified `/admin/login`.
 */
export function ConnectivityStudioLoginPage() {
  return <Navigate to={ROUTES.admin.login} replace />;
}
