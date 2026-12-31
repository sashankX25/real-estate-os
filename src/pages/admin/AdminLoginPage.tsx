import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { MerakiLogo } from '@/components/brand/MerakiLogo';
import { Badge, Button, Surface } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { useDocumentMeta } from '@/hooks';
import { useAdminAuth } from '@/lib/auth/AdminAuthContext';

/**
 * Premium Meraki Prop Solutions branded Admin CMS login screen (`/admin/login`).
 * Authenticates exclusively through server-side Netlify Function `POST /api/admin/login`
 * using HMAC-signed HttpOnly cookies. Zero credentials live in client code.
 */
export function AdminLoginPage() {
  useDocumentMeta({
    title: 'Admin Login — Meraki Prop Solutions',
    description: 'Server-validated demo admin login for Meraki Prop Solutions CMS.',
  });

  const navigate = useNavigate();
  const location = useLocation();
  const { status, configured, configError, login } = useAdminAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectTo =
    (location.state as { from?: string } | null)?.from || ROUTES.admin.root;

  if (status === 'loading') {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-3 bg-[#F4EFE4] text-ink">
        <Loader2 className="h-6 w-6 animate-spin text-[#C47958]" aria-hidden="true" />
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
          Checking session…
        </p>
      </div>
    );
  }

  if (status === 'authenticated') {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!configured) return;
    setSubmitting(true);
    setError(null);
    const res = await login(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate(redirectTo, { replace: true });
  };

  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-[#F4EFE4] px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-7 flex justify-center">
          <MerakiLogo variant="stacked" tone="light" />
        </div>

        <div
          role="note"
          className="mb-4 rounded-sm border border-brand/25 bg-[#EEF2ED] px-4 py-2.5 text-center text-[#1A3128]"
        >
          <p className="flex items-center justify-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em]">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#7B5822]" aria-hidden="true" />
            SHARED DATABASE CMS — DEMO ADMIN LOGIN
          </p>
          <p className="mt-1 text-[11px] leading-snug text-[#1A3128]/85">
            Draft saves stay private until you click &ldquo;Publish Live&rdquo;. Session cookies are
            verified server-side; Supabase Auth replaces demo login next.
          </p>
        </div>

        <Surface variant="elevated" className="p-6 sm:p-8">
          <div className="border-b border-border pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">Admin Demo Access</Badge>
              <Badge tone="neutral">HttpOnly Session</Badge>
            </div>
            <h1 className="mt-3 font-display text-3xl font-medium text-ink">Sign in to CMS</h1>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              Server-verified demo login for testing the Meraki Prop Solutions CMS. Shared Supabase
              Auth replaces this in Phase 5.
            </p>
          </div>

          {!configured ? (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-sm border border-status-sold/35 bg-status-sold-bg p-3.5 text-xs leading-relaxed text-status-sold"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Demo login disabled (missing server configuration)</p>
                <p className="mt-1">
                  {configError ??
                    'Configure DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASSWORD, and ADMIN_SESSION_SECRET in Netlify Environment Variables.'}
                </p>
              </div>
            </div>
          ) : null}

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4" noValidate>
            {error && configured ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-sm border border-status-sold/35 bg-status-sold-bg px-3.5 py-2.5 text-xs text-status-sold"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            <div>
              <label
                htmlFor="admin-email"
                className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink"
              >
                Email Address
              </label>
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="username"
                required
                disabled={!configured || submitting}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="mt-1.5 block w-full rounded-sm border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  disabled={!configured || submitting}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter demo password"
                  className="block w-full rounded-sm border border-border-strong bg-surface py-2.5 pl-3.5 pr-11 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:cursor-not-allowed disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  disabled={!configured}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 inline-flex w-10 cursor-pointer items-center justify-center text-ink-muted hover:text-ink disabled:cursor-not-allowed"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={!configured || submitting}
              className="w-full justify-center"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Signing in…</span>
                </>
              ) : (
                <>
                  <span>Sign In to Admin CMS</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-5 border-t border-border pt-3 font-mono text-[10px] leading-relaxed text-ink-muted">
            Credentials are verified exclusively on the server via HMAC-signed HttpOnly cookies.
          </p>
        </Surface>
      </div>
    </div>
  );
}
