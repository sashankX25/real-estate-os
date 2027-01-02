import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Loader2,
  Palette,
  RotateCcw,
  Save,
  ShieldAlert,
  Type,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ZoneStyleEditor } from '@/components/admin/ZoneStyleEditor';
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
  THEME_PRESETS,
  type ThemePreset,
  type ThemeSectionMeta,
} from '@/lib/theme/colorTheme';
import {
  evaluateZoneContrast,
  FONT_STACK_MAP,
  TYPOGRAPHY_PRESETS,
  type TypographyPreset,
} from '@/lib/theme/typographyTheme';
import type {
  CorporateThemeSectionKey,
  FounderThemeSectionKey,
  HomepageConfig,
  MicrositeThemeSectionKey,
  ProjectRecord,
  SectionVisualStyle,
  TypographyPresetId,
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
    description:
      'Customise backgrounds, typography, foreground colours, and interactive styles across corporate, Founder, and individual project microsites.',
    robots: 'noindex, nofollow',
  });

  const [scope, setScope] = useState<ThemeScope>('corporate');
  const [homepageConfig, setHomepageConfig] = useState<HomepageConfig>(DEFAULT_HOMEPAGE_CONFIG);
  const [hpHasUnpublished, setHpHasUnpublished] = useState(false);
  const [hpPublishedAt, setHpPublishedAt] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [draftColors, setDraftColors] = useState<Record<string, string>>({});
  const [draftStyles, setDraftStyles] = useState<Record<string, SectionVisualStyle>>({});
  const [hexInputs, setHexInputs] = useState<Record<string, string>>({});
  const [hexErrors, setHexErrors] = useState<Record<string, string>>({});
  const [activePresetId, setActivePresetId] = useState<string | undefined>(undefined);
  const [activeTypoPresetId, setActiveTypoPresetId] = useState<TypographyPresetId | undefined>(
    undefined,
  );
  const [previewPreset, setPreviewPreset] = useState<ThemePreset | null>(null);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<'draft' | 'publish' | null>(null);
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
      let styleMap: Record<string, SectionVisualStyle> = {};
      let preset: string | undefined;
      let typoPreset: TypographyPresetId | undefined;
      const toTypoId = (raw?: string): TypographyPresetId | undefined =>
        TYPOGRAPHY_PRESETS.some((p) => p.id === raw) ? (raw as TypographyPresetId) : undefined;
      if (nextScope === 'corporate') {
        map = { ...(hp.corporateTheme.sections as Record<string, string>) };
        styleMap = { ...((hp.corporateTheme.sectionStyles ?? {}) as Record<string, SectionVisualStyle>) };
        preset = hp.corporateTheme.presetId;
        typoPreset = toTypoId(hp.corporateTheme.typographyPresetId);
      } else if (nextScope === 'founder') {
        map = { ...(hp.founderTheme.sections as Record<string, string>) };
        styleMap = { ...((hp.founderTheme.sectionStyles ?? {}) as Record<string, SectionVisualStyle>) };
        preset = hp.founderTheme.presetId;
        typoPreset = toTypoId(hp.founderTheme.typographyPresetId);
      } else if (proj) {
        map = { ...((proj.theme?.sectionBackgrounds ?? {}) as Record<string, string>) };
        styleMap = { ...((proj.theme?.sectionStyles ?? {}) as Record<string, SectionVisualStyle>) };
        preset = proj.theme?.presetId;
        typoPreset = toTypoId(proj.theme?.typographyPresetId);
      }
      setDraftColors(map);
      setDraftStyles(styleMap);
      setHexInputs(map);
      setHexErrors({});
      setActivePresetId(preset);
      setActiveTypoPresetId(typoPreset);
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
    const nextProjId =
      selectedProjectId && projList.some((p) => p.id === selectedProjectId)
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
    if (dirty && !window.confirm('Discard unsaved design changes in the current view?')) {
      return;
    }
    setScope(nextScope);
    setStatusMsg(null);
    setErrorMsg(null);
    hydrateScopeState(nextScope, homepageConfig, selectedProject);
  };

  const handleProjectChange = (projectId: string) => {
    if (dirty && !window.confirm('Discard unsaved design changes for the current project?')) {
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

  const blockingContrastZones = useMemo(() => {
    const blocked: string[] = [];
    for (const sec of sectionMetas) {
      const style = draftStyles[sec.key];
      const bg = normalizeHexColor(style?.backgroundColor ?? draftColors[sec.key]) ?? sec.defaultHex;
      const checks = evaluateZoneContrast(bg, style);
      if (checks.some((c) => c.level === 'BLOCK')) {
        blocked.push(sec.label);
      }
    }
    return blocked;
  }, [sectionMetas, draftStyles, draftColors]);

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
        [key]: 'Invalid HEX colour. Use #RGB or #RRGGBB only.',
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

  const setSectionStyle = (key: string, nextStyle: SectionVisualStyle) => {
    setDraftStyles((prev) => {
      const next = { ...prev };
      if (Object.keys(nextStyle).length === 0) {
        delete next[key];
      } else {
        next[key] = nextStyle;
      }
      return next;
    });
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
    setDraftStyles((prev) => {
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
    if (!window.confirm('Reset all colours, typography, and interactive overrides for this page?')) {
      return;
    }
    setPreviewPreset(null);
    setDraftColors({});
    setDraftStyles({});
    setHexInputs({});
    setHexErrors({});
    setActivePresetId(undefined);
    setActiveTypoPresetId(undefined);
    setDirty(true);
    setStatusMsg('All overrides cleared locally. Click Save Draft or Publish Theme to apply.');
  };

  const applyPresetToDraft = (preset: ThemePreset) => {
    const hasCustom = Object.keys(draftColors).length > 0;
    if (
      hasCustom &&
      !window.confirm(
        `Apply the "${preset.name}" palette to all sections of this ${
          scope === 'project'
            ? `project (${selectedProject?.name || ''})`
            : scope === 'founder'
              ? 'Founder page'
              : 'corporate homepage'
        }? Existing background colours on this page will be replaced. Other pages and projects will NOT be changed.`,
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
    setStatusMsg(`Applied "${preset.name}" palette to draft.`);
  };

  const applyTypographyPreset = (preset: TypographyPreset) => {
    const nextStyles: Record<string, SectionVisualStyle> = { ...draftStyles };
    for (const sec of sectionMetas) {
      nextStyles[sec.key] = {
        ...(nextStyles[sec.key] ?? {}),
        ...preset.style,
      };
    }
    setDraftStyles(nextStyles);
    setActiveTypoPresetId(preset.id);
    setDirty(true);
    setStatusMsg(`Applied "${preset.name}" typography preset to all ${sectionMetas.length} zones in draft.`);
  };

  const persistTheme = async (mode: 'draft' | 'publish') => {
    if (Object.keys(hexErrors).length > 0) {
      setErrorMsg('Fix invalid HEX colour entries before saving.');
      return;
    }
    if (mode === 'publish' && blockingContrastZones.length > 0) {
      setErrorMsg(
        `Cannot publish: inaccessible text contrast detected in ${blockingContrastZones.join(', ')}. Adjust colours to reach at least AA ratio before publishing.`,
      );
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
                typographyPresetId: activeTypoPresetId,
                sections: draftColors as Partial<Record<CorporateThemeSectionKey, string>>,
                sectionStyles: draftStyles as Partial<Record<CorporateThemeSectionKey, SectionVisualStyle>>,
              },
            }
          : {
              ...homepageConfig,
              founderTheme: {
                presetId: activePresetId,
                typographyPresetId: activeTypoPresetId,
                sections: draftColors as Partial<Record<FounderThemeSectionKey, string>>,
                sectionStyles: draftStyles as Partial<Record<FounderThemeSectionKey, SectionVisualStyle>>,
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
      setHpHasUnpublished(mode === 'draft');
      if (mode === 'publish') setHpPublishedAt(res.publishedAt);
      setStatusMsg(
        mode === 'publish'
          ? `${scope === 'corporate' ? 'Corporate Homepage' : 'Founder Page'} theme & typography published live.`
          : `${scope === 'corporate' ? 'Corporate Homepage' : 'Founder Page'} design draft saved privately.`,
      );
      return;
    }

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
        typographyPresetId: activeTypoPresetId,
        sectionBackgrounds: draftColors as Partial<Record<MicrositeThemeSectionKey, string>>,
        sectionStyles: draftStyles as Partial<Record<MicrositeThemeSectionKey, SectionVisualStyle>>,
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
        ? `Published "${selectedProject.name}" design live. Other projects remain unchanged.`
        : `Saved "${selectedProject.name}" design draft privately. Other projects remain unchanged.`,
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
            Visual Design Studio
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium text-ink sm:text-4xl">
            Appearance &amp; Themes
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <Badge tone={dirty || hasUnpublished ? 'accent' : 'available'}>
              {dirty ? 'Unsaved Edits' : hasUnpublished ? 'Unpublished Draft' : 'Published in Sync'}
            </Badge>
            {blockingContrastZones.length > 0 ? (
              <Badge tone="sold">
                <ShieldAlert className="mr-1 inline h-3 w-3" aria-hidden="true" />
                {blockingContrastZones.length} Contrast Block(s)
              </Badge>
            ) : null}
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

      {/* Palette Presets */}
      <Surface variant="elevated" className="space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-medium text-ink">Preset Palettes</h2>
            <p className="text-xs text-ink-muted">
              Preview or apply a surface palette to this page draft without changing other pages or projects.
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

      {/* Typography Presets */}
      <Surface variant="elevated" className="space-y-3 p-5">
        <div>
          <h2 className="flex items-center gap-2 font-display text-2xl font-medium text-ink">
            <Type className="h-5 w-5 text-accent" aria-hidden="true" />
            Approved Typography Presets
          </h2>
          <p className="text-xs text-ink-muted">
            Uses only approved Meraki webfonts (Cormorant Garamond, Plus Jakarta Sans, JetBrains
            Mono). Every zone remains individually editable below.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TYPOGRAPHY_PRESETS.map((preset) => {
            const active = activeTypoPresetId === preset.id;
            return (
              <div
                key={preset.id}
                className={`flex flex-col justify-between gap-2.5 rounded-sm border p-3.5 ${
                  active ? 'border-brand bg-brand-soft/40' : 'border-border bg-surface'
                }`}
              >
                <div>
                  <p
                    style={{
                      fontFamily: preset.style.headingFont
                        ? FONT_STACK_MAP[preset.style.headingFont]
                        : undefined,
                      fontWeight: preset.style.fontWeight,
                    }}
                    className="text-xl text-ink"
                  >
                    {preset.name}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-ink-muted">
                    {preset.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => applyTypographyPreset(preset)}
                  className="cursor-pointer rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-ink hover:bg-surface-muted"
                >
                  Apply Typography
                </button>
              </div>
            );
          })}
        </div>
      </Surface>

      {/* Main Split: Expandable Zone Editors + Sticky Live Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          {sectionMetas.map((sec) => (
            <ZoneStyleEditor
              key={sec.key}
              zoneKey={sec.key}
              zoneLabel={sec.label}
              defaultHex={sec.defaultHex}
              backgroundColor={draftColors[sec.key] || ''}
              hexInput={hexInputs[sec.key] ?? ''}
              hexError={hexErrors[sec.key]}
              styleValue={draftStyles[sec.key]}
              onBackgroundChange={(raw) => setSectionColor(sec.key, raw)}
              onStyleChange={(next) => setSectionStyle(sec.key, next)}
              onResetZone={() => resetSection(sec.key)}
            />
          ))}
        </div>

        {/* Sticky Live Surface & Typography Preview */}
        <div className="lg:col-span-5">
          <div className="sticky top-6 space-y-3 rounded-sm border border-border-strong bg-surface p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent">
                  {previewPreset ? `Previewing: ${previewPreset.name}` : 'Live Visual Stack'}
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
                const st = draftStyles[sec.key];
                const bg =
                  normalizeHexColor(st?.backgroundColor ?? effectivePreviewColors[sec.key]) ??
                  sec.defaultHex;
                const c = evaluateSurfaceContrast(bg);
                const hColor = st?.headingColor ?? c.foreground;
                const bColor = st?.bodyColor ?? c.foreground;
                const eColor = st?.eyebrowColor ?? st?.accentTextColor ?? hColor;
                const hFont = st?.headingFont ? FONT_STACK_MAP[st.headingFont] : undefined;
                const bFont = st?.bodyFont ? FONT_STACK_MAP[st.bodyFont] : undefined;
                const eFont = st?.eyebrowFont ? FONT_STACK_MAP[st.eyebrowFont] : undefined;
                return (
                  <div
                    key={sec.key}
                    style={{
                      backgroundColor: bg,
                      color: bColor,
                      borderBottomColor: st?.borderColor,
                      textAlign: st?.textAlign,
                    }}
                    className="flex items-center justify-between gap-2 border-b border-current/10 px-4 py-3 last:border-b-0"
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        style={{ color: eColor, fontFamily: eFont }}
                        className="font-mono text-[9px] uppercase tracking-[0.14em]"
                      >
                        {sec.label}
                      </p>
                      <p
                        style={{
                          color: hColor,
                          fontFamily: hFont,
                          fontWeight: st?.fontWeight,
                          textTransform: st?.textTransform,
                        }}
                        className="truncate font-display text-lg font-medium leading-tight"
                      >
                        Editorial heading preview
                      </p>
                      <p style={{ fontFamily: bFont }} className="text-[10.5px] opacity-85">
                        Body copy contrast &amp; font pairing sample
                      </p>
                    </div>
                    <span
                      style={{ color: hColor }}
                      className="shrink-0 font-mono text-[9.5px] uppercase opacity-75"
                    >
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
