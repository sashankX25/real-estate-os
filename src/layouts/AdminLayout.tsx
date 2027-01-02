import { useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  FolderKanban,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  Loader2,
  LogOut,
  Menu,
  Palette,
  Settings,
  X,
} from 'lucide-react';
import { Link, Navigate, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { MerakiLogo } from '@/components/brand/MerakiLogo';
import { ROUTES } from '@/config/routes';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useAdminAuth } from '@/lib/auth/AdminAuthContext';

export interface AdminLayoutProps {
  readonly children: ReactNode;
}

const ADMIN_NAV = [
  { to: ROUTES.admin.root, label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: ROUTES.admin.projects, label: 'Projects', icon: FolderKanban, end: false },
  { to: ROUTES.admin.homepage, label: 'Homepage Management', icon: LayoutTemplate, end: false },
  { to: ROUTES.admin.themes, label: 'Appearance & Themes', icon: Palette, end: false },
  { to: ROUTES.admin.enquiries, label: 'Enquiries', icon: Inbox, end: false },
  { to: ROUTES.admin.media, label: 'Media Library', icon: ImageIcon, end: false },
  { to: ROUTES.admin.settings, label: 'Company Settings', icon: Settings, end: false },
] as const;

/**
 * Protected Admin CMS layout shell backed by server-side Netlify Function session verification.
 */
export function AdminLayout({ children }: AdminLayoutProps) {
  useDocumentMeta({
    title: 'Admin CMS — Meraki Prop Solutions',
    robots: 'noindex, nofollow',
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { status, session, logout } = useAdminAuth();

  if (status === 'loading') {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-3 bg-canvas text-ink">
        <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
          Verifying admin session…
        </p>
      </div>
    );
  }

  if (status !== 'authenticated' || !session) {
    return <Navigate to={ROUTES.admin.login} state={{ from: location.pathname }} replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.admin.login, { replace: true });
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#1B1F1D] text-ink-inverse">
      <div className="flex items-center justify-between border-b border-ink-inverse/12 px-4 py-4">
        <Link
          to={ROUTES.admin.root}
          className="flex min-w-0 items-center"
          onClick={() => setMobileOpen(false)}
        >
          <MerakiLogo
            variant="horizontal"
            tone="dark"
            emblemClassName="h-7 w-7"
            className="scale-[0.9] origin-left"
          />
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
                  ? 'bg-[#2A312D] text-[#FAF8F4] shadow-xs'
                  : 'text-ink-inverse/75 hover:bg-ink-inverse/8 hover:text-ink-inverse'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0 text-[#D58E6D]" aria-hidden="true" />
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
        <div className="truncate px-1 pt-1 font-mono text-[10px] text-ink-inverse/60">
          {session.email}
        </div>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex w-full cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-xs font-medium text-[#EAB094] transition-colors hover:bg-ink-inverse/10"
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
      <aside className="hidden w-64 shrink-0 lg:block lg:sticky lg:top-0 lg:h-svh">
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
        {/* Shared database persistence notice */}
        <div
          role="note"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-brand/25 bg-[#EEF2ED] px-4 py-2 text-[11px] text-[#1A3128] sm:px-6"
        >
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.09em]">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#7B5822]" aria-hidden="true" />
            SHARED DATABASE CMS — DRAFT / LIVE PUBLISHING
          </span>
          <span className="text-[11px] leading-snug text-[#1A3128]/85">
            Draft saves stay private until you click &ldquo;Publish Live&rdquo;. Media uploads persist
            in remote Storage.
          </span>
        </div>

        {/* Mobile top header */}
        <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-2.5 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open CMS menu"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-border-strong text-ink"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>
          <MerakiLogo variant="horizontal" tone="light" emblemClassName="h-6 w-6" className="scale-[0.82]" />
          <button
            type="button"
            onClick={() => void handleLogout()}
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
