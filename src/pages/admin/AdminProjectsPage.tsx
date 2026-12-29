import { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  Globe,
  GlobeLock,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge, Button, Surface } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { useDocumentMeta } from '@/hooks';
import { ProjectsRepository, useCmsVersion } from '@/lib/cms';
import type { ProjectRecord } from '@/types';

type FilterMode = 'all' | 'published' | 'draft' | 'archived';

export function AdminProjectsPage() {
  useDocumentMeta({
    title: 'Projects — Real Estate OS CMS',
    description: 'Create, duplicate, edit, publish, archive, and delete projects.',
  });

  const navigate = useNavigate();
  const cmsVersion = useCmsVersion();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<
    | { kind: 'publish'; project: ProjectRecord; target: boolean }
    | { kind: 'delete'; project: ProjectRecord }
    | null
  >(null);

  const projects = useMemo(() => {
    void cmsVersion;
    return ProjectsRepository.list().filter((p) => {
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
  }, [cmsVersion, filter, query]);

  const handleCreate = () => {
    const res = ProjectsRepository.createBlank('New Project');
    if (res.ok) {
      navigate(ROUTES.admin.projectEdit(res.project.id));
    }
  };

  const handleDuplicate = (project: ProjectRecord) => {
    const res = ProjectsRepository.duplicate(project.id);
    if (res.ok) {
      setFeedback(`Duplicated "${project.name}" as draft "${res.project.name}".`);
    }
  };

  const handleArchive = (project: ProjectRecord) => {
    ProjectsRepository.archive(project.id);
    setFeedback(`Archived "${project.name}" and unpublished it from the public site.`);
  };

  const handleConfirm = async () => {
    if (!confirmAction) return;
    if (confirmAction.kind === 'publish') {
      ProjectsRepository.setPublished(confirmAction.project.id, confirmAction.target);
      setFeedback(
        confirmAction.target
          ? `Published "${confirmAction.project.name}" — now live on the public site.`
          : `Unpublished "${confirmAction.project.name}" — moved back to Draft.`,
      );
    } else if (confirmAction.kind === 'delete') {
      await ProjectsRepository.remove(confirmAction.project.id);
      setFeedback(`Deleted "${confirmAction.project.name}" and cleared its local map document.`);
    }
    setConfirmAction(null);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-accent">
            Portfolio Management
          </p>
          <h1 className="mt-1 font-display text-4xl font-medium text-ink">Projects</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              ProjectsRepository.resetSeeds();
              setFeedback('Restored default seeded demo projects.');
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Seeds</span>
          </Button>
          <Button variant="primary" size="sm" onClick={handleCreate}>
            <Plus className="h-3.5 w-3.5" />
            <span>New Project</span>
          </Button>
        </div>
      </div>

      {feedback ? (
        <div role="status" className="flex items-center gap-2 rounded-sm border border-status-available/35 bg-status-available-bg px-4 py-2.5 text-xs text-status-available">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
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
        {projects.length === 0 ? (
          <p className="py-12 text-center text-sm text-ink-muted">No projects match this filter.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-border bg-[#F7F3EA] font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Visibility</th>
                  <th className="px-4 py-3">Status</th>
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
                        <Badge tone={p.status === 'archived' ? 'neutral' : isLive ? 'accent' : 'neutral'}>
                          {p.status === 'archived' ? 'Archived' : isLive ? 'Published' : 'Draft'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] uppercase text-ink-secondary">
                        {p.status}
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
                            onClick={() =>
                              setConfirmAction({ kind: 'publish', project: p, target: !isLive })
                            }
                            aria-label={isLive ? `Unpublish ${p.name}` : `Publish ${p.name}`}
                            title={isLive ? 'Unpublish' : 'Publish'}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-ink-secondary hover:border-brand hover:text-brand"
                          >
                            {isLive ? <GlobeLock className="h-3.5 w-3.5" /> : <Globe className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(p)}
                            aria-label={`Duplicate ${p.name}`}
                            title="Duplicate"
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-ink-secondary hover:bg-surface-muted"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          {p.status !== 'archived' ? (
                            <button
                              type="button"
                              onClick={() => handleArchive(p)}
                              aria-label={`Archive ${p.name}`}
                              title="Archive"
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-ink-secondary hover:bg-surface-muted"
                            >
                              <Archive className="h-3.5 w-3.5" />
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ kind: 'delete', project: p })}
                            aria-label={`Delete ${p.name}`}
                            title="Delete"
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-status-sold hover:bg-status-sold-bg"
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

      {/* Confirmation dialog */}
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
                ? `This removes "${confirmAction.project.name}" and its local connectivity map data from this browser.`
                : confirmAction.target
                  ? `"${confirmAction.project.name}" will appear publicly on the portfolio and at /projects/${confirmAction.project.slug}.`
                  : `"${confirmAction.project.name}" will be hidden from the public website and moved back to Draft.`}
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
    </div>
  );
}
