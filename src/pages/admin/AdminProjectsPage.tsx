import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  Globe,
  GlobeLock,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge, Button, Surface } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { useDocumentMeta } from '@/hooks';
import { AdminCmsApi } from '@/lib/api/cmsClient';
import type { ProjectRecord } from '@/types';
import { ImportDraftPackageModal } from './ImportDraftPackageModal';

type FilterMode = 'all' | 'published' | 'draft' | 'archived';

export function AdminProjectsPage() {
  useDocumentMeta({
    title: 'Projects — Meraki Prop Solutions CMS',
    description: 'Create, duplicate, edit, publish live, unpublish, archive, and delete shared-database projects.',
  });

  const navigate = useNavigate();
  const [allProjects, setAllProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [importOpen, setImportOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [confirmAction, setConfirmAction] = useState<
    | { kind: 'publish'; project: ProjectRecord; target: boolean }
    | { kind: 'delete'; project: ProjectRecord }
    | null
  >(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    const res = await AdminCmsApi.listProjects();
    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.error });
      setLoading(false);
      return;
    }
    setAllProjects(res.projects);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const projects = allProjects.filter((p) => {
    if (filter === 'published' && !(p.published && p.status !== 'archived')) return false;
    if (filter === 'draft' && (p.published || p.status === 'archived')) return false;
    if (filter === 'archived' && p.status !== 'archived') return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.locationLabel.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCreate = async () => {
    const name = window.prompt('Enter the new project name:')?.trim();
    if (!name) return;
    setBusyId('new');
    const res = await AdminCmsApi.createProject({ name });
    setBusyId(null);
    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.error });
      return;
    }
    navigate(ROUTES.admin.projectEdit(res.project.id));
  };

  const handleDuplicate = async (project: ProjectRecord) => {
    setBusyId(project.id);
    const res = await AdminCmsApi.duplicateProject(project.id);
    setBusyId(null);
    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.error });
      return;
    }
    setFeedback({
      kind: 'success',
      text: `Duplicated "${project.name}" as draft "${res.project.name}".`,
    });
    await loadProjects();
  };

  const handleArchive = async (project: ProjectRecord) => {
    setBusyId(project.id);
    const res = await AdminCmsApi.saveProjectDraft(project.id, {
      ...project,
      status: 'archived',
    });
    setBusyId(null);
    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.error });
      return;
    }
    setFeedback({
      kind: 'success',
      text: `Archived "${project.name}" and removed it from the public website.`,
    });
    await loadProjects();
  };

  const handleConfirm = async () => {
    if (!confirmAction) return;
    setBusyId(confirmAction.project.id);
    if (confirmAction.kind === 'publish') {
      const res = confirmAction.target
        ? await AdminCmsApi.publishProject(confirmAction.project.id)
        : await AdminCmsApi.unpublishProject(confirmAction.project.id);
      if (!res.ok) {
        setFeedback({ kind: 'error', text: res.error });
      } else {
        setFeedback({
          kind: 'success',
          text: confirmAction.target
            ? `Published "${confirmAction.project.name}" live — public visitors now see the updated snapshot.`
            : `Unpublished "${confirmAction.project.name}" — removed from public website without deleting records.`,
        });
        await loadProjects();
      }
    } else if (confirmAction.kind === 'delete') {
      const res = await AdminCmsApi.deleteProject(confirmAction.project.id);
      if (!res.ok) {
        setFeedback({ kind: 'error', text: res.error });
      } else {
        setFeedback({
          kind: 'success',
          text: `Deleted "${confirmAction.project.name}" and its connectivity records from the shared database.`,
        });
        await loadProjects();
      }
    }
    setBusyId(null);
    setConfirmAction(null);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-accent">
            Shared Portfolio Management
          </p>
          <h1 className="mt-1 font-display text-4xl font-medium text-ink">Projects</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" onClick={() => void loadProjects()}>
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)}>
            <Upload className="h-3.5 w-3.5" />
            <span>Import Draft Package</span>
          </Button>
          <Button variant="primary" size="sm" disabled={busyId === 'new'} onClick={() => void handleCreate()}>
            <Plus className="h-3.5 w-3.5" />
            <span>{busyId === 'new' ? 'Creating…' : 'New Project'}</span>
          </Button>
        </div>
      </div>

      {feedback ? (
        <div
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2 rounded-sm border px-4 py-2.5 text-xs ${
            feedback.kind === 'error'
              ? 'border-status-sold/35 bg-status-sold-bg text-status-sold'
              : 'border-status-available/35 bg-status-available-bg text-status-available'
          }`}
        >
          {feedback.kind === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'published', 'draft', 'archived'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`cursor-pointer rounded-sm border px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                filter === tab
                  ? 'border-brand bg-brand text-ink-inverse'
                  : 'border-border-strong bg-surface text-ink-secondary hover:text-ink'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, slug, location..."
            className="block w-full rounded-sm border border-border-strong bg-surface py-1.5 pl-8 pr-3 text-xs text-ink"
          />
        </div>
      </div>

      <Surface variant="elevated" className="overflow-hidden p-0">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 font-mono text-xs text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin text-accent" />
            Loading projects…
          </div>
        ) : projects.length === 0 ? (
          <p className="py-12 text-center text-sm text-ink-muted">
            No projects match this filter. Click &ldquo;New Project&rdquo; or run migration in
            Company Settings.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-border bg-[#F7F3EA] font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Publication</th>
                  <th className="px-4 py-3">Last Published</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {projects.map((p) => {
                  const isLive = p.published && p.status !== 'archived';
                  return (
                    <tr key={p.id} className="hover:bg-surface-muted/45">
                      <td className="px-4 py-3">
                        <p className="font-display text-xl font-medium leading-tight text-ink">{p.name}</p>
                        <p className="text-xs text-ink-muted">{p.locationLabel}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-ink-secondary">/{p.slug}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={p.status === 'archived' ? 'neutral' : isLive ? 'accent' : 'neutral'}>
                            {p.status === 'archived' ? 'Archived' : isLive ? 'Published' : 'Draft'}
                          </Badge>
                          {p.hasUnpublishedChanges ? (
                            <span className="font-mono text-[9px] uppercase text-[#8C5C1C]">
                              Unpublished edits
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[10.5px] text-ink-secondary">
                        {p.publishedAt ? new Date(p.publishedAt).toLocaleString() : 'Never'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap justify-end gap-1">
                          <Link
                            to={ROUTES.admin.projectEdit(p.id)}
                            aria-label={`Edit ${p.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border-strong bg-surface text-ink hover:bg-surface-muted"
                            title="Edit Project"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Link>
                          <Link
                            to={ROUTES.admin.projectPreview(p.id)}
                            aria-label={`Preview draft ${p.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border-strong bg-surface text-ink-secondary hover:bg-surface-muted"
                            title="Draft Preview"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Link>
                          {isLive ? (
                            <a
                              href={ROUTES.microsite.bySlug(p.slug)}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Open live ${p.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border-strong bg-surface text-brand hover:bg-surface-muted"
                              title="Open Public Microsite"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          ) : null}
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() =>
                              setConfirmAction({ kind: 'publish', project: p, target: !isLive })
                            }
                            aria-label={isLive ? `Unpublish ${p.name}` : `Publish ${p.name}`}
                            title={isLive ? 'Unpublish' : 'Publish Live'}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-ink-secondary hover:border-brand hover:text-brand disabled:opacity-40"
                          >
                            {isLive ? <GlobeLock className="h-3.5 w-3.5" /> : <Globe className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => void handleDuplicate(p)}
                            aria-label={`Duplicate ${p.name}`}
                            title="Duplicate"
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-ink-secondary hover:bg-surface-muted disabled:opacity-40"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          {p.status !== 'archived' ? (
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => void handleArchive(p)}
                              aria-label={`Archive ${p.name}`}
                              title="Archive"
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-ink-secondary hover:bg-surface-muted disabled:opacity-40"
                            >
                              <Archive className="h-3.5 w-3.5" />
                            </button>
                          ) : null}
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => setConfirmAction({ kind: 'delete', project: p })}
                            aria-label={`Delete ${p.name}`}
                            title="Delete"
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-status-sold hover:bg-status-sold-bg disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Surface>

      {confirmAction ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-surface-deep/75 p-4 backdrop-blur-xs"
          onClick={() => setConfirmAction(null)}
        >
          <Surface
            variant="elevated"
            className="w-full max-w-md space-y-4 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-2xl font-medium text-ink">
              {confirmAction.kind === 'delete'
                ? 'Delete project permanently?'
                : confirmAction.target
                  ? 'Publish project live?'
                  : 'Unpublish project?'}
            </h2>
            <p className="text-xs leading-relaxed text-ink-secondary">
              {confirmAction.kind === 'delete'
                ? `This permanently deletes "${confirmAction.project.name}" and its connectivity maps/routes from the shared database.`
                : confirmAction.target
                  ? `"${confirmAction.project.name}" and its latest draft connectivity map will be snapshotted and served live at /projects/${confirmAction.project.slug}.`
                  : `"${confirmAction.project.name}" will be hidden from the public website without deleting underlying draft records.`}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirmAction(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                className={confirmAction.kind === 'delete' ? 'bg-status-sold hover:bg-status-sold/90' : ''}
                onClick={() => void handleConfirm()}
              >
                Confirm
              </Button>
            </div>
          </Surface>
        </div>
      ) : null}
      <ImportDraftPackageModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={(created) => {
          setFeedback({
            kind: 'success',
            text: `Imported unpublished draft "${created.name}" (/${created.slug}). Open it in the editor to review brochure sources before publishing.`,
          });
          void loadProjects();
        }}
      />
    </div>
  );
}
