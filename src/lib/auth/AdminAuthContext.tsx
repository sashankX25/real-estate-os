import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export interface AdminSession {
  readonly email: string;
  readonly exp: number;
}

export interface AdminAuthContextValue {
  readonly status: 'loading' | 'authenticated' | 'unauthenticated';
  readonly configured: boolean;
  readonly configError: string | null;
  readonly session: AdminSession | null;
  readonly refreshSession: () => Promise<void>;
  readonly login: (
    email: string,
    password: string,
  ) => Promise<{ ok: true } | { ok: false; error: string; configured?: boolean }>;
  readonly logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

interface SessionApiResponse {
  readonly ok?: boolean;
  readonly authenticated?: boolean;
  readonly configured?: boolean;
  readonly error?: string;
  readonly session?: AdminSession;
}

/**
 * Server-validated demo authentication context backed by Netlify Functions:
 * - POST /api/admin/login
 * - GET  /api/admin/session
 * - POST /api/admin/logout
 *
 * Zero passwords or session secrets live in client-side code.
 */
export function AdminAuthProvider({ children }: { readonly children: ReactNode }) {
  const [status, setStatus] = useState<'loading' | 'authenticated' | 'unauthenticated'>('loading');
  const [configured, setConfigured] = useState(true);
  const [configError, setConfigError] = useState<string | null>(null);
  const [session, setSession] = useState<AdminSession | null>(null);

  const refreshSession = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/session', {
        method: 'GET',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });
      const data = (await response.json().catch(() => ({}))) as SessionApiResponse;

      if (data.configured === false) {
        setConfigured(false);
        setConfigError(
          data.error ??
            'Demo admin authentication is not configured. Add required environment variables on the server.',
        );
        setSession(null);
        setStatus('unauthenticated');
        return;
      }

      setConfigured(true);
      setConfigError(null);

      if (response.ok && data.authenticated && data.session) {
        setSession(data.session);
        setStatus('authenticated');
      } else {
        setSession(null);
        setStatus('unauthenticated');
      }
    } catch {
      setConfigured(false);
      setConfigError(
        'Unable to reach the authentication service (/api/admin/session). Ensure Netlify Functions are deployed and running.',
      );
      setSession(null);
      setStatus('unauthenticated');
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const login = useCallback(
    async (
      email: string,
      password: string,
    ): Promise<{ ok: true } | { ok: false; error: string; configured?: boolean }> => {
      try {
        const response = await fetch('/api/admin/login', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ email, password }),
        });

        const data = (await response.json().catch(() => ({}))) as SessionApiResponse;

        if (response.status === 503 || data.configured === false) {
          const msg =
            data.error ??
            'Demo admin login is disabled because required server environment variables are missing.';
          setConfigured(false);
          setConfigError(msg);
          setSession(null);
          setStatus('unauthenticated');
          return { ok: false, configured: false, error: msg };
        }

        if (!response.ok || !data.authenticated || !data.session) {
          return {
            ok: false,
            error: data.error ?? 'Invalid email or password.',
          };
        }

        setConfigured(true);
        setConfigError(null);
        setSession(data.session);
        setStatus('authenticated');
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: 'Network error contacting /api/admin/login. Please try again.',
        };
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });
    } finally {
      setSession(null);
      setStatus('unauthenticated');
    }
  }, []);

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      status,
      configured,
      configError,
      session,
      refreshSession,
      login,
      logout,
    }),
    [status, configured, configError, session, refreshSession, login, logout],
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AdminAuthProvider.');
  }
  return ctx;
}
