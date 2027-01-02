import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Loader2,
  Palette,
  RotateCcw,
  Save,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Surface } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { DEFAULT_HOMEPAGE_CONFIG, mergeHomepageConfig } from '@/data/homepageDefaults';
import { useDocumentMeta } from '@/hooks';
import { AdminCmsApi } from '@/lib/api/cmsClient';
import {
  CORPORATE_THEME_SECTIONS,
  evaluateSurfaceContrast,
  FOUNDER_THEME_SECTIONS,
  isValidHexColor,
  MICROSITE_THEME_SECTIONS,
  normalizeHexColor,
  QUICK_THEME_SWATCHES,
  THEME_PRESETS,
  type ThemePreset,
  type ThemeSectionMeta,
} from '@/lib/theme/colorTheme';
import type {
  CorporateThemeSectionKey,
  FounderThemeSectionKey,
  HomepageConfig,
  MicrositeThemeSectionKey,
  ProjectRecord,
} from '@/types';

type ThemeScope = 'corporate' | 'founder' | 'project';

function getVisibleMicrositeSections(
  project: ProjectRecord | null,
): readonly ThemeSectionMeta<MicrositeThemeSectionKey>[] {
  if (!project) return MICROSITE_THEME_SECTIONS;
  return MICROSITE_THEME_SECTIONS.filter((sec) => {
    switch (sec.key) {
      case 'stats':
        return Boolean(project.showcase);
      case 'amenities':
        return project.amenities.length > 0;
      case 'environment':
        return Boolean(project.environmentSection && project.environmentSection.slides.length > 0);
      case 'specifications':
        return project.specifications.length > 0;
      case 'gallery':
        return project.gallery.length > 0;
      case 'location':
        return Boolean(project.location || project.publishedConnectivity);
      case 'masterplan':
        return Boolean(project.masterplanInteractive || project.masterplanPreview);
      case 'documents':
        return Boolean(project.documents && project.documents.length > 0);
      default:
        return true;
    }
  });
}

export function AdminThemesPage() {
  useDocumentMeta({
    title: 'Appearance & Themes — Meraki Prop Solutions CMS',
    description: 'Customise background colours across corporate, Founder, and individual project microsite sections.',
    robots: 'noindex, nofollow',
  });

  const [scope, setScope] = useState<ThemeScope>('corporate');
  const [homepageConfig, setHomepageConfig] = useState<HomepageConfig>(DEFAULT_HOMEPAGE_CONFIG);
  const [hpHasUnpublished, setHpHasUnpublished] = useState(false);
  const [hpPublishedAt, setHpPublishedAt] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [draftColors, setDraftColors] = useState<Record<string, string>>({});
  const [hexInputs, setHexInputs] = useState<Record<string, string>>({});
  const [hexErrors, setHexErrors] = useState<Record<string, string>>({});
  const [activePresetId, setActivePresetId] = useState<string | undefined>(undefined);
  const [previewPreset, setPreviewPreset] = useState<ThemePreset | null>(null);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<'draft' | 'publish' | 'revert' | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? null,
    [projects, selectedProjectId],
  );

  const hydrateScopeState = useCallback(
    (nextScope: ThemeScope, hp: HomepageConfig, proj: ProjectRecord | null) => {
      let map: Record<string, string> = {};
      let preset: string | undefined;
      if (nextScope === 'corporate') {
        map = { ...(hp.corporateTheme.sections as Record<string, string>) };
        preset = hp.corporateTheme.presetId;
      } else if (nextScope === 'founder') {
        map = { ...(hp.founderTheme.sections as Record<string, string>) };
        preset = hp.founderTheme.presetId;
      } else if (proj) {
        map = { ...((proj.theme?.sectionBackgrounds ?? {}) as Record<string, string>) };
        preset = proj.theme?.presetId;
      }
      setDraftColors(map);
      setHexInputs(map);
      setHexErrors({});
      setActivePresetId(preset);
      setPreviewPreset(null);
      setDirty(false);
    },
    [],
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const [hpRes, pRes] = await Promise.all([
      AdminCmsApi.getHomepage(),
      AdminCmsApi.listProjects(),
    ]);
    const hpMerged = hpRes.ok
      ? mergeHomepageConfig(hpRes.draft ?? hpRes.published ?? DEFAULT_HOMEPAGE_CONFIG)
      : DEFAULT_HOMEPAGE_CONFIG;
    setHomepageConfig(hpMerged);
    if (hpRes.ok) {
      setHpHasUnpublished(hpRes.hasUnpublishedChanges);
      setHpPublishedAt(hpRes.publishedAt);
    }
    const projList = pRes.ok ? pRes.projects.filter((p) => p.status !== 'archived') : [];
    setProjects(projList);
    const nextProjId = selectedProjectId && projList.some((p) => p.id === selectedProjectId)
      ? selectedProjectId
      : projList[0]?.id ?? '';
    setSelectedProjectId(nextProjId);
    const nextProj = projList.find((p) => p.id === nextProjId) ?? null;
    hydrateScopeState(scope, hpMerged, nextProj);
    setLoading(false);
  }, [hydrateScopeState, scope, selectedProjectId]);

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleScopeChange = (nextScope: ThemeScope) => {
    if (dirty && !window.confirm('Discard unsaved colour changes in the current view?')) {
      return;
    }
    setScope(nextScope);
    setStatusMsg(null);
    setErrorMsg(null);
    hydrateScopeState(nextScope, homepageConfig, selectedProject);
  };

  const handleProjectChange = (projectId: string) => {
    if (dirty && !window.confirm('Discard unsaved colour changes for the current project?')) {
      return;
    }
    setSelectedProjectId(projectId);
    setStatusMsg(null);
    setErrorMsg(null);
    const proj = projects.find((p) => p.id === projectId) ?? null;
    hydrateScopeState('project', homepageConfig, proj);
  };

  const sectionMetas = useMemo(() => {
    if (scope === 'corporate') return CORPORATE_THEME_SECTIONS;
    if (scope === 'founder') return FOUNDER_THEME_SECTIONS;
    return getVisibleMicrositeSections(selectedProject);
  }, [scope, selectedProject]);

  const effectivePreviewColors = useMemo<Record<string, string>>(() => {
    if (!previewPreset) return draftColors;
    const presetMap =
      scope === 'corporate'
        ? previewPreset.corporate
        : scope === 'founder'
          ? previewPreset.founder
          : previewPreset.microsite;
    return { ...(presetMap as Record<string, string>) };
  }, [previewPreset, draftColors, scope]);

  const setSectionColor = (key: string, rawValue: string) => {
    setPreviewPreset(null);
    setHexInputs((prev) => ({ ...prev, [key]: rawValue }));
    const trimmed = rawValue.trim();
    if (!trimmed) {
      setHexErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setDraftColors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setDirty(true);
      return;
    }
    if (!isValidHexColor(trimmed)) {
      setHexErrors((prev) => ({
        ...prev,
        [key]: 'Invalid HEX colour. Use #RGB or #RRGGBB only (no CSS declarations or url()).',
      }));
      return;
    }
    const norm = normalizeHexColor(trimmed)!;
    setHexErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setDraftColors((prev) => ({ ...prev, [key]: norm }));
    setActivePresetId(undefined);
    setDirty(true);
    setStatusMsg(null);
  };

  const resetSection = (key: string) => {
    setPreviewPreset(null);
    setDraftColors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setHexInputs((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setHexErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setDirty(true);
    setStatusMsg(null);
  };

  const resetEntirePage = () => {
    if (!window.confirm('Reset all background colours for this page back to Meraki defaults?')) {
      return;
    }
    setPreviewPreset(null);
    setDraftColors({});
    setHexInputs({});
    setHexErrors({});
    setActivePresetId(undefined);
    setDirty(true);
    setStatusMsg('All section overrides cleared locally. Click Save Draft or Publish Theme to apply.');
  };

  const applyPresetToDraft = (preset: ThemePreset) => {
    const hasCustom = Object.keys(draftColors).length > 0;
    if (
      hasCustom &&
      !window.confirm(
        `Apply the "${preset.name}" palette to all sections of this ${
          scope === 'project' ? `project (${selectedProject?.name || ''})` : scope === 'founder' ? 'Founder page' : 'corporate homepage'
        }? Existing custom section colours on this page will be replaced. Other pages and projects will NOT be changed.`,
      )
    ) {
      return;
    }
    const presetMap =
      scope === 'corporate'
        ? preset.corporate
        : scope === 'founder'
          ? preset.founder
          : preset.microsite;
    const clean = { ...(presetMap as Record<string, string>) };
    setDraftColors(clean);
    setHexInputs(clean);
    setHexErrors({});
    setActivePresetId(preset.id);
    setPreviewPreset(null);
    setDirty(true);
    setStatusMsg(`Applied "${preset.name}" preset to draft. Click Save Draft or Publish Theme to save.`);
  };

  const persistTheme = async (mode: 'draft' | 'publish') => {
    if (Object.keys(hexErrors).length > 0) {
      setErrorMsg('Fix invalid HEX colour entries before saving.');
      return;
    }
    setSaving(mode);
    setErrorMsg(null);
    setStatusMsg(null);

    if (scope === 'corporate' || scope === 'founder') {
      const updatedHomepage: HomepageConfig =
        scope === 'corporate'
          ? {
              ...homepageConfig,
              corporateTheme: {
                presetId: activePresetId,
                sections: draftColors as Partial<Record<CorporateThemeSectionKey, string>>,
              },
            }
          : {
              ...homepageConfig,
              founderTheme: {
                presetId: activePresetId,
                sections: draftColors as Partial<Record<FounderThemeSectionKey, string>>,
              },
            };

      const res =
        mode === 'publish'
          ? await AdminCmsApi.publishHomepage(updatedHomepage)
          : await AdminCmsApi.saveHomepageDraft(updatedHomepage);
      setSaving(null);
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      setHomepageConfig(updatedHomepage);
      setDirty(false);
      setLastSavedAt(new Date().toLocaleTimeString());
      setHpHasUnpublished(mode === 'draft' ? true : false);
      if (mode === 'publish') setHpPublishedAt(res.publishedAt);
      setStatusMsg(
        mode === 'publish'
          ? `${scope === 'corporate' ? 'Corporate Homepage' : 'Founder Page'} theme published live.`
          : `${scope === 'corporate' ? 'Corporate Homepage' : 'Founder Page'} theme draft saved privately.`,
      );
      return;
    }

    // Individual Project Microsite (strictly isolated to selected project!)
    if (!selectedProject) {
      setSaving(null);
      setErrorMsg('Select a project first.');
      return;
    }
    const updatedProject: ProjectRecord = {
      ...selectedProject,
      theme: {
        ...(selectedProject.theme ?? {}),
        presetId: activePresetId,
        sectionBackgrounds: draftColors as Partial<Record<MicrositeThemeSectionKey, string>>,
      },
    };
    const saveRes = await AdminCmsApi.saveProjectDraft(selectedProject.id, updatedProject);
    if (!saveRes.ok) {
      setSaving(null);
      setErrorMsg(saveRes.error);
      return;
    }
    let nextProject = saveRes.project;
    if (mode === 'publish') {
      const pubRes = await AdminCmsApi.publishProject(selectedProject.id);
      setSaving(null);
      if (!pubRes.ok) {
        setErrorMsg(pubRes.error);
        return;
      }
      nextProject = pubRes.project;
    } else {
      setSaving(null);
    }

    setProjects((prev) => prev.map((p) => (p.id === nextProject.id ? nextProject : p)));
    setDirty(false);
    setLastSavedAt(new Date().toLocaleTimeString());
    setStatusMsg(
      mode === 'publish'
        ? `Published "${selectedProject.name}" theme live. Other projects remain unchanged.`
        : `Saved "${selectedProject.name}" theme draft privately. Other projects remain unchanged.`,
    );
  };

  const previewHref =
    scope === 'corporate'
      ? ROUTES.admin.homepagePreview
      : scope === 'founder'
        ? ROUTES.admin.founderPreview
        : selectedProject
          ? ROUTES.admin.projectPreview(selectedProject.id)
          : ROUTES.admin.projects;

  const hasUnpublished =
    scope === 'project' ? Boolean(selectedProject?.hasUnpublishedChanges) : hpHasUnpublished;
  const publishedTime = scope === 'project' ? selectedProject?.publishedAt : hpPublishedAt;

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2.5 py-20 font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
        Loading Appearance &amp; Themes…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-accent">
            <Palette className="h-3.5 w-3.5" aria-hidden="true" />
            Theme Studio
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium text-ink sm:text-4xl">
            Appearance &amp; Themes
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <Badge tone={dirty || hasUnpublished ? 'accent' : 'available'}>
              {dirty ? 'Unsaved Edits' : hasUnpublished ? 'Unpublished Draft' : 'Published in Sync'}
            </Badge>
            {lastSavedAt ? (
              <span className="font-mono text-[10px] text-ink-muted">Saved at {lastSavedAt}</span>
            ) : publishedTime ? (
              <span className="font-mono text-[10px] text-ink-muted">
                Last published: {new Date(publishedTime).toLocaleString()}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button variant="ghost" size="sm" onClick={resetEntirePage} disabled={saving !== null}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Page</span>
          </Button>
          <Link
            to={previewHref}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-muted"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Preview</span>
          </Link>
          <Button
            variant="secondary"
            size="sm"
            disabled={saving !== null}
            onClick={() => void persistTheme('draft')}
          >
            {saving === 'draft' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>Save Draft</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={saving !== null}
            onClick={() => void persistTheme('publish')}
          >
            {saving === 'publish' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            <span>Publish Theme</span>
          </Button>
        </div>
      </div>

      {statusMsg ? (
        <div role="status" className="rounded-sm border border-status-available/35 bg-status-available/10 px-4 py-2.5 text-xs font-medium text-brand">
          {statusMsg}
        </div>
      ) : null}
      {errorMsg ? (
        <div role="alert" className="rounded-sm border border-status-sold/35 bg-status-sold-bg px-4 py-2.5 text-xs font-medium text-status-sold">
          {errorMsg}
        </div>
      ) : null}

      {/* Scope selector */}
      <div className="flex flex-col gap-3 rounded-sm border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Theme scope" className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'corporate', label: 'Corporate Homepage' },
              { id: 'founder', label: 'Founder Page' },
              { id: 'project', label: 'Project Microsite' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={scope === item.id}
              onClick={() => handleScopeChange(item.id)}
              className={`cursor-pointer rounded-sm border px-3.5 py-2 text-xs font-medium transition-colors ${
                scope === item.id
                  ? 'border-brand bg-brand text-ink-inverse'
                  : 'border-border-strong bg-surface text-ink-secondary hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {scope === 'project' ? (
          <div className="flex items-center gap-2">
            <label htmlFor="theme-project-select" className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
              Project
            </label>
            <select
              id="theme-project-select"
              value={selectedProjectId}
              onChange={(e) => handleProjectChange(e.target.value)}
              className="h-9 min-w-[220px] rounded-sm border border-border-strong bg-surface px-3 text-sm text-ink"
            >
              {projects.length === 0 ? (
                <option value="">No projects found</option>
              ) : (
                projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.published ? 'Live' : 'Draft'})
                  </option>
                ))
              )}
            </select>
          </div>
        ) : null}
      </div>

      {/* Preset palettes */}
      <Surface variant="elevated" className="space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-medium text-ink">Preset Palettes</h2>
            <p className="text-xs text-ink-muted">
              Click Preview to inspect a palette on the right before applying it to this page draft.
              Presets never change copy, images, typography, or other projects.
            </p>
          </div>
          {previewPreset ? (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setPreviewPreset(null)}>
                Cancel Preview
              </Button>
              <Button variant="primary" size="sm" onClick={() => applyPresetToDraft(previewPreset)}>
                Apply &ldquo;{previewPreset.name}&rdquo;
              </Button>
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {THEME_PRESETS.map((preset) => {
            const isSelected = activePresetId === preset.id;
            const isPreviewing = previewPreset?.id === preset.id;
            return (
              <div
                key={preset.id}
                className={`flex flex-col justify-between gap-3 rounded-sm border p-3.5 transition-colors ${
                  isPreviewing
                    ? 'border-[#7B5822] bg-[#F7F2E7]'
                    : isSelected
                      ? 'border-brand bg-brand-soft/40'
                      : 'border-border bg-surface'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    {preset.previewSwatches.map((hex) => (
                      <span
                        key={hex}
                        style={{ backgroundColor: hex }}
                        className="h-5 w-5 rounded-xs border border-black/15"
                      />
                    ))}
                  </div>
                  <h3 className="mt-2.5 text-sm font-semibold text-ink">{preset.name}</h3>
                  <p className="mt-1 text-[11px] leading-snug text-ink-muted">{preset.description}</p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewPreset(preset)}
                    className="flex-1 cursor-pointer rounded-sm border border-border-strong bg-surface px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink hover:bg-surface-muted"
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPresetToDraft(preset)}
                    className="flex-1 cursor-pointer rounded-sm bg-brand px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-inverse hover:bg-brand-hover"
                  >
                    Apply
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </Surface>

      {/* Main Split: Section Controls + Live Preview Stack */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          {sectionMetas.map((sec) => {
            const currentHex = draftColors[sec.key] || '';
            const effectiveHex = currentHex || sec.defaultHex;
            const contrast = evaluateSurfaceContrast(effectiveHex);
            const hasErr = Boolean(hexErrors[sec.key]);
            return (
              <Surface key={sec.key} variant="elevated" className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      style={{ backgroundColor: effectiveHex }}
                      className="h-5 w-5 shrink-0 rounded-xs border border-black/20"
                      aria-hidden="true"
                    />
                    <h3 className="text-sm font-semibold text-ink">{sec.label}</h3>
                    {currentHex ? (
                      <Badge tone="accent" className="text-[9px]">Custom</Badge>
                    ) : (
                      <Badge tone="neutral" className="text-[9px]">Default</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-[10px] ${
                        contrast.level === 'WARN' ? 'text-[#8C5C1C]' : 'text-status-available'
                      }`}
                    >
                      {contrast.level === 'WARN' ? (
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      ) : null}
                      {contrast.ratio}:1 {contrast.level}
                    </span>
                    <button
                      type="button"
                      disabled={!currentHex}
                      onClick={() => resetSection(sec.key)}
                      className="cursor-pointer font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted underline hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="color"
                    aria-label={`${sec.label} colour picker`}
                    value={normalizeHexColor(effectiveHex) ?? sec.defaultHex}
                    onChange={(e) => setSectionColor(sec.key, e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded-sm border border-border-strong bg-surface p-0.5"
                  />
                  <input
                    type="text"
                    aria-label={`${sec.label} HEX colour`}
                    placeholder={sec.defaultHex}
                    value={hexInputs[sec.key] ?? ''}
                    onChange={(e) => setSectionColor(sec.key, e.target.value)}
                    className={`h-9 w-36 rounded-sm border bg-surface px-3 font-mono text-xs uppercase text-ink ${
                      hasErr ? 'border-status-sold' : 'border-border-strong'
                    }`}
                  />
                  <div className="flex flex-wrap items-center gap-1">
                    {QUICK_THEME_SWATCHES.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        title={`${sw.label} (${sw.hex})`}
                        aria-label={`Set ${sec.label} to ${sw.label}`}
                        onClick={() => setSectionColor(sec.key, sw.hex)}
                        style={{ backgroundColor: sw.hex }}
                        className="h-6 w-6 cursor-pointer rounded-xs border border-black/15 transition-transform hover:scale-110"
                      />
                    ))}
                  </div>
                </div>

                {hasErr ? (
                  <p role="alert" className="text-[11px] font-medium text-status-sold">
                    {hexErrors[sec.key]}
                  </p>
                ) : contrast.level === 'WARN' ? (
                  <p className="text-[11px] text-[#7B5822]">{contrast.message}</p>
                ) : null}
              </Surface>
            );
          })}
        </div>

        {/* Sticky Live Surface Preview */}
        <div className="lg:col-span-5">
          <div className="sticky top-6 space-y-3 rounded-sm border border-border-strong bg-surface p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent">
                  {previewPreset ? `Previewing: ${previewPreset.name}` : 'Live Surface Stack'}
                </p>
                <p className="text-xs text-ink-muted">
                  {scope === 'corporate'
                    ? 'Corporate Homepage'
                    : scope === 'founder'
                      ? 'Founder Page'
                      : selectedProject?.name || 'Project Microsite'}
                </p>
              </div>
              <Badge tone="neutral">{sectionMetas.length} zones</Badge>
            </div>

            <div className="overflow-hidden rounded-sm border border-border">
              {sectionMetas.map((sec) => {
                const bg = normalizeHexColor(effectivePreviewColors[sec.key]) ?? sec.defaultHex;
                const c = evaluateSurfaceContrast(bg);
                return (
                  <div
                    key={sec.key}
                    style={{ backgroundColor: bg, color: c.foreground }}
                    className="flex items-center justify-between border-b border-current/10 px-4 py-3 last:border-b-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-display text-lg font-medium leading-tight">
                        {sec.label}
                      </p>
                      <p className="text-[10px] opacity-75">Sample editorial body copy &amp; contrast</p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] uppercase opacity-80">
                      {bg}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
