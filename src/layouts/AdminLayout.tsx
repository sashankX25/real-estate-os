import { useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  Building2,
  ExternalLink,
  FolderKanban,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import { Link, Navigate, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import {
  DEV_AUTH_WARNING,
  getDevStudioSession,
  logoutDevStudio,
} from '@/lib/connectivity/devStudioAuth';

export interface AdminLayoutProps {
  readonly children: ReactNode;
}

const ADMIN_NAV = [
  { to: ROUTES.admin.root, label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: ROUTES.admin.projects, label: 'Projects', icon: FolderKanban, end: false },
  { to: ROUTES.admin.enquiries, label: 'Enquiries', icon: Inbox, end: false },
  { to: ROUTES.admin.media, label: 'Media Library', icon: ImageIcon, end: false },
  { to: ROUTES.admin.settings, label: 'Company Settings', icon: Settings, end: false },
] as const;

/**
 * Protected development-only CMS layout shell.
 * Strictly gated behind `import.meta.env.DEV` in App.tsx — zero fake production security.
 */
export function AdminLayout({ children }: AdminLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const session = getDevStudioSession();

  if (!import.meta.env.DEV) {
    return <Navigate to={ROUTES.root} replace />;
  }

  if (!session) {
    return <Navigate to={ROUTES.admin.login} state={{ from: location.pathname }} replace />;
  }

  const handleLogout = () => {
    logoutDevStudio();
    navigate(ROUTES.admin.login, { replace: true });
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#15251F] text-ink-inverse">
      <div className="flex items-center justify-between border-b border-ink-inverse/12 px-5 py-4">
        <Link to={ROUTES.admin.root} className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-sm bg-[#213B31] text-[#D5B26E]">
            <Building2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <span className="block font-display text-lg font-medium tracking-[0.01em] text-ink-inverse">
              RealEstateOS
            </span>
            <span className="block font-mono text-[9px] uppercase tracking-[0.14em] text-[#D5B26E]">
              Admin CMS · Dev
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm text-ink-inverse/75 hover:bg-ink-inverse/10 lg:hidden"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Admin CMS navigation" className="flex-1 space-y-1 p-3">
        {ADMIN_NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-sm px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#213B31] text-[#F5ECD9] shadow-xs'
                  : 'text-ink-inverse/75 hover:bg-ink-inverse/8 hover:text-ink-inverse'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0 text-[#D5B26E]" aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="space-y-2 border-t border-ink-inverse/12 p-4">
        <a
          href={ROUTES.root}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between rounded-sm border border-ink-inverse/18 px-3 py-2 text-xs font-medium text-ink-inverse/85 transition-colors hover:bg-ink-inverse/10"
        >
          <span>View Public Site</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
        <div className="px-1 pt-1 font-mono text-[10px] text-ink-inverse/60">
          {session.email}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-xs font-medium text-[#F4D9A6] transition-colors hover:bg-ink-inverse/10"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Log Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-svh bg-canvas text-ink">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 lg:block lg:sticky lg:top-0 lg:h-svh">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shrink-0 shadow-lg">{navContent}</div>
          <button
            type="button"
            aria-label="Close navigation overlay"
            onClick={() => setMobileOpen(false)}
            className="flex-1 cursor-pointer bg-surface-deep/60"
          />
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Persistent demo security warning banner */}
        <div
          role="note"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8C5C1C]/35 bg-[#F4ECDD] px-4 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.09em] text-[#6B4411] sm:px-6"
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {DEV_AUTH_WARNING}
          </span>
          <span className="hidden text-[9.5px] font-medium normal-case tracking-normal sm:inline">
            Temporary mock auth · Supabase Auth replaces this in Phase 5
          </span>
        </div>

        {/* Mobile top header */}
        <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open CMS menu"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-border-strong text-ink"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="font-display text-lg font-medium text-ink">RealEstateOS CMS</span>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Log out"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-border-strong text-ink-secondary"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
