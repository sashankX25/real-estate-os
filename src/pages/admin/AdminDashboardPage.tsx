import { useMemo } from 'react';
import {
  Archive,
  ArrowRight,
  Download,
  FileEdit,
  FolderKanban,
  Globe,
  Image as ImageIcon,
  Inbox,
  Plus,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge, Button, Surface } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { useDocumentMeta } from '@/hooks';
import {
  CompanySettingsRepository,
  DocumentDownloadsRepository,
  EnquiriesRepository,
  ProjectsRepository,
  useCmsVersion,
} from '@/lib/cms';

export function AdminDashboardPage() {
  useDocumentMeta({
    title: 'Admin Dashboard — Real Estate OS CMS',
    description: 'Overview of projects, enquiries, document downloads, and quick actions.',
  });

  const navigate = useNavigate();
  const cmsVersion = useCmsVersion();

  const data = useMemo(() => {
    void cmsVersion;
    const projects = ProjectsRepository.list();
    const enquiries = EnquiriesRepository.list();
    const downloads = DocumentDownloadsRepository.list();
    const company = CompanySettingsRepository.get();

    return {
      company,
      total: projects.length,
      published: projects.filter((p) => p.published && p.status !== 'archived').length,
      drafts: projects.filter((p) => !p.published && p.status !== 'archived').length,
      archived: projects.filter((p) => p.status === 'archived').length,
      recentEnquiries: enquiries.slice(0, 5),
      recentDownloads: downloads.slice(0, 5),
      totalEnquiries: enquiries.length,
      totalDownloads: downloads.length,
    };
  }, [cmsVersion]);

  const handleQuickNewProject = () => {
    const res = ProjectsRepository.createBlank('New Project Draft');
    if (res.ok) {
      navigate(ROUTES.admin.projectEdit(res.project.id));
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-accent">
            {data.company.brandName} · Local CMS
          </p>
          <h1 className="mt-1 font-display text-4xl font-medium text-ink">Dashboard</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="sm" onClick={handleQuickNewProject}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Project</span>
          </Button>
          <Link
            to={ROUTES.admin.projects}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-3 text-xs font-medium uppercase tracking-[0.08em] text-ink hover:bg-surface-muted"
          >
            <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
            Manage Projects
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Projects', value: data.total, icon: FolderKanban, tone: 'text-brand' },
          { label: 'Published', value: data.published, icon: Globe, tone: 'text-status-available' },
          { label: 'Drafts', value: data.drafts, icon: FileEdit, tone: 'text-accent' },
          { label: 'Archived', value: data.archived, icon: Archive, tone: 'text-ink-muted' },
        ].map(({ label, value, icon: Icon, tone }) => (
          <Surface key={label} variant="elevated" className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                {label}
              </span>
              <Icon className={`h-4 w-4 ${tone}`} aria-hidden="true" />
            </div>
            <p className="mt-3 font-display text-4xl font-medium tabular-nums text-ink">{value}</p>
          </Surface>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button
          type="button"
          onClick={handleQuickNewProject}
          className="flex cursor-pointer items-center justify-between rounded-sm border border-border-strong bg-surface px-4 py-3 text-left transition-colors hover:border-brand hover:bg-[#F7F3EA]"
        >
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink">
            <Plus className="h-4 w-4 text-accent" />
            New Project
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />
        </button>
        <Link
          to={ROUTES.admin.projects}
          className="flex items-center justify-between rounded-sm border border-border-strong bg-surface px-4 py-3 transition-colors hover:border-brand hover:bg-[#F7F3EA]"
        >
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink">
            <FolderKanban className="h-4 w-4 text-accent" />
            Manage Projects
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />
        </Link>
        <Link
          to={ROUTES.admin.enquiries}
          className="flex items-center justify-between rounded-sm border border-border-strong bg-surface px-4 py-3 transition-colors hover:border-brand hover:bg-[#F7F3EA]"
        >
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink">
            <Inbox className="h-4 w-4 text-accent" />
            Enquiries ({data.totalEnquiries})
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />
        </Link>
        <Link
          to={ROUTES.admin.media}
          className="flex items-center justify-between rounded-sm border border-border-strong bg-surface px-4 py-3 transition-colors hover:border-brand hover:bg-[#F7F3EA]"
        >
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink">
            <ImageIcon className="h-4 w-4 text-accent" />
            Media Library
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />
        </Link>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Surface variant="elevated" className="p-5">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-display text-2xl font-medium text-ink">Recent Enquiries</h2>
            <Link to={ROUTES.admin.enquiries} className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent hover:underline">
              View All
            </Link>
          </div>
          {data.recentEnquiries.length === 0 ? (
            <p className="py-6 text-xs text-ink-muted">No enquiries captured yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {data.recentEnquiries.map((enq) => (
                <li key={enq.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{enq.fullName}</p>
                    <p className="truncate font-mono text-[10px] text-ink-muted">
                      {enq.projectName || 'General'} · {enq.source}
                    </p>
                  </div>
                  <Badge tone={enq.status === 'new' ? 'accent' : 'neutral'} className="shrink-0">
                    {enq.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Surface>

        <Surface variant="elevated" className="p-5">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-display text-2xl font-medium text-ink">Document Downloads</h2>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
              {data.totalDownloads} total
            </span>
          </div>
          {data.recentDownloads.length === 0 ? (
            <p className="py-6 text-xs text-ink-muted">
              No downloads logged yet. Test free, enquiry, or demo-OTP downloads on a project
              microsite.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {data.recentDownloads.map((dl) => (
                <li key={dl.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 truncate text-sm font-medium text-ink">
                      <Download className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                      <span className="truncate">{dl.documentTitle}</span>
                    </p>
                    <p className="truncate font-mono text-[10px] text-ink-muted">
                      {dl.projectName} · {dl.fullName || 'Anonymous (Free)'}
                    </p>
                  </div>
                  <Badge
                    tone={dl.verificationStatus === 'demo-otp-simulated' ? 'accent' : 'neutral'}
                    className="shrink-0 text-[9px]"
                  >
                    {dl.verificationStatus === 'demo-otp-simulated'
                      ? 'Demo OTP'
                      : dl.accessMode}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Surface>
      </div>
    </div>
  );
}
