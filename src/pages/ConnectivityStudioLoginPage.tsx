import { useState, type FormEvent } from 'react';
import { AlertTriangle, ArrowRight, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Badge, Button, Container, Section, Surface } from '@/components/ui';
import { ROUTES } from '@/config';
import { useDocumentMeta } from '@/hooks';
import {
  authenticateDevStudio,
  DEV_AUTH_WARNING,
  isDevStudioAuthenticated,
} from '@/lib/connectivity/devStudioAuth';

/**
 * Development-only temporary admin login for `/dev/connectivity-studio`.
 * Strictly lazy-loaded behind `import.meta.env.DEV` in App.tsx and excluded from production builds.
 */
export function ConnectivityStudioLoginPage() {
  useDocumentMeta({
    title: 'Dev Studio Login — Real Estate OS',
    description: 'Temporary development-only login gate for Connectivity Map Studio.',
  });

  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!import.meta.env.DEV) {
    return <Navigate to={ROUTES.root} replace />;
  }

  if (isDevStudioAuthenticated()) {
    return <Navigate to={ROUTES.dev.connectivityStudio} replace />;
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const res = authenticateDevStudio(email, password);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
    navigate(ROUTES.dev.connectivityStudio, { replace: true });
  };

  return (
    <Section tone="muted" spacing="spacious" className="min-h-[calc(100svh-5rem)]">
      <Container>
        <div className="mx-auto max-w-md">
          <div
            role="note"
            className="mb-5 flex items-center justify-center gap-2 rounded-sm border border-[#8C5C1C]/40 bg-[#F4ECDD] px-3.5 py-2.5 text-center font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#6B4411]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{DEV_AUTH_WARNING}</span>
          </div>

          <Surface variant="elevated" className="p-6 sm:p-8">
            <div className="border-b border-border pb-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="accent">Mock Session Auth</Badge>
                <Badge tone="neutral">sessionStorage</Badge>
              </div>
              <h1 className="mt-4 font-display text-4xl font-medium leading-tight text-ink">
                Connectivity Studio
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                Sign in with the temporary development account to test local map authoring, artwork
                uploads, and route editing. Replaced by Supabase Auth in Phase 5.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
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
                  htmlFor="dev-studio-email"
                  className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink"
                >
                  Email Address
                </label>
                <input
                  id="dev-studio-email"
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
                  htmlFor="dev-studio-password"
                  className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="dev-studio-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter temporary password"
                    className="block w-full rounded-sm border border-border-strong bg-surface py-2.5 pl-3.5 pr-11 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-accent/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 inline-flex w-10 cursor-pointer items-center justify-center text-ink-muted transition-colors hover:text-ink"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <Button type="submit" variant="primary" size="md" className="mt-2 w-full justify-center">
                <span>Sign In to Dev Studio</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </form>

            <p className="mt-5 border-t border-border pt-4 font-mono text-[10px] leading-relaxed text-ink-muted">
              This login exists strictly in local development builds (`import.meta.env.DEV`) and is
              excluded from production bundles.
            </p>
          </Surface>
        </div>
      </Container>
    </Section>
  );
}
