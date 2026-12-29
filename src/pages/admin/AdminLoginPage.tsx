import { useState, type FormEvent } from 'react';
import { AlertTriangle, ArrowRight, Building2, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Badge, Button, Surface } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { useDocumentMeta } from '@/hooks';
import {
  authenticateDevStudio,
  DEV_AUTH_WARNING,
  isDevStudioAuthenticated,
} from '@/lib/connectivity/devStudioAuth';

/**
 * Branded development-only Admin CMS login (`/admin/login`).
 * Reuses existing temporary dev authentication (`devStudioAuth.ts`).
 * Strictly lazy-loaded behind `import.meta.env.DEV` in App.tsx.
 */
export function AdminLoginPage() {
  useDocumentMeta({
    title: 'Admin CMS Login (Dev Only) — Real Estate OS',
    description: 'Temporary development-only login gate for Real Estate OS Admin CMS.',
  });

  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectTo =
    (location.state as { from?: string } | null)?.from || ROUTES.admin.root;

  if (!import.meta.env.DEV) {
    return <Navigate to={ROUTES.root} replace />;
  }

  if (isDevStudioAuthenticated()) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const res = authenticateDevStudio(email, password);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
    navigate(redirectTo, { replace: true });
  };

  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-[#F4EFE4] px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-sm bg-[#15251F] text-[#D5B26E]">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <span className="block font-display text-2xl font-medium leading-none text-ink">
              RealEstateOS
            </span>
            <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
              Phase 4 · Admin CMS
            </span>
          </div>
        </div>

        <div
          role="note"
          className="mb-4 flex items-center justify-center gap-2 rounded-sm border border-[#8C5C1C]/40 bg-[#F4ECDD] px-3.5 py-2.5 text-center font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#6B4411]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{DEV_AUTH_WARNING}</span>
        </div>

        <Surface variant="elevated" className="p-6 sm:p-8">
          <div className="border-b border-border pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">Temporary Dev Auth</Badge>
              <Badge tone="neutral">sessionStorage</Badge>
            </div>
            <h1 className="mt-3 font-display text-3xl font-medium text-ink">Sign in to CMS</h1>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              Manage projects, microsites, connectivity maps, lead-gated documents, enquiries, and
              company settings locally. Replaced by Supabase Auth in Phase 5.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            {error ? (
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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@reos.local"
                className="mt-1.5 block w-full rounded-sm border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-accent/25"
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter temporary dev password"
                  className="block w-full rounded-sm border border-border-strong bg-surface py-2.5 pl-3.5 pr-11 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-accent/25"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 inline-flex w-10 cursor-pointer items-center justify-center text-ink-muted hover:text-ink"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" variant="primary" size="md" className="w-full justify-center">
              <span>Enter Admin CMS</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>

          <p className="mt-5 border-t border-border pt-3 font-mono text-[10px] leading-relaxed text-ink-muted">
            Insecure mock login for local review only. Production builds completely omit `/admin`
            and mock credentials.
          </p>
        </Surface>
      </div>
    </div>
  );
}
