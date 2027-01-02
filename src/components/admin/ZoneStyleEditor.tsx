import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, RotateCcw, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui';
import { isValidHexColor, normalizeHexColor, QUICK_THEME_SWATCHES } from '@/lib/theme/colorTheme';
import {
  APPROVED_FONT_OPTIONS,
  evaluateZoneContrast,
  type ZoneContrastCheck,
} from '@/lib/theme/typographyTheme';
import type {
  ApprovedFontId,
  FontWeightOption,
  ResponsiveFontScale,
  SectionVisualStyle,
  SurfaceTreatment,
  TextAlignOption,
  TextTransformOption,
} from '@/types';

export interface ZoneStyleEditorProps {
  readonly zoneKey: string;
  readonly zoneLabel: string;
  readonly defaultHex: string;
  readonly backgroundColor: string;
  readonly hexInput: string;
  readonly hexError?: string;
  readonly styleValue: SectionVisualStyle | undefined;
  readonly onBackgroundChange: (raw: string) => void;
  readonly onStyleChange: (next: SectionVisualStyle) => void;
  readonly onResetZone: () => void;
}

type GroupId = 'surface' | 'typography' | 'interactive';

function ColorFieldRow({
  id,
  label,
  value,
  fallback,
  onChange,
  onReset,
}: {
  readonly id: string;
  readonly label: string;
  readonly value?: string;
  readonly fallback: string;
  readonly onChange: (val: string | undefined) => void;
  readonly onReset: () => void;
}) {
  const isCustom = Boolean(value);
  const displayHex = normalizeHexColor(value) ?? fallback;
  const [draft, setDraft] = useState(value ?? '');
  const invalid = Boolean(draft.trim() && !isValidHexColor(draft.trim()));

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[11px] font-medium text-ink">
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          <span
            className={`font-mono text-[9px] uppercase tracking-[0.06em] ${
              isCustom ? 'text-accent' : 'text-ink-muted'
            }`}
          >
            {isCustom ? 'Custom' : 'Inherited'}
          </span>
          {isCustom ? (
            <button
              type="button"
              onClick={() => {
                setDraft('');
                onReset();
              }}
              aria-label={`Reset ${label}`}
              className="cursor-pointer font-mono text-[9.5px] uppercase text-ink-muted underline hover:text-ink"
            >
              Reset
            </button>
          ) : null}
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          aria-label={`${label} colour picker`}
          value={displayHex}
          onChange={(e) => {
            const norm = normalizeHexColor(e.target.value);
            if (norm) {
              setDraft(norm);
              onChange(norm);
            }
          }}
          className="h-8 w-10 shrink-0 cursor-pointer rounded-sm border border-border-strong bg-surface p-0.5"
        />
        <input
          id={id}
          type="text"
          placeholder={fallback}
          value={draft !== '' ? draft : (value ?? '')}
          onChange={(e) => {
            const raw = e.target.value;
            setDraft(raw);
            if (!raw.trim()) {
              onChange(undefined);
            } else if (isValidHexColor(raw.trim())) {
              onChange(normalizeHexColor(raw.trim())!);
            }
          }}
          className={`h-8 w-full min-w-0 rounded-sm border bg-surface px-2 font-mono text-[11px] uppercase text-ink ${
            invalid ? 'border-status-sold' : 'border-border-strong'
          }`}
        />
      </div>
      {invalid ? (
        <p className="text-[10px] text-status-sold">Use valid #RGB or #RRGGBB hex only.</p>
      ) : null}
    </div>
  );
}

export function ZoneStyleEditor({
  zoneKey,
  zoneLabel,
  defaultHex,
  backgroundColor,
  hexInput,
  hexError,
  styleValue,
  onBackgroundChange,
  onStyleChange,
  onResetZone,
}: ZoneStyleEditorProps) {
  const [openGroups, setOpenGroups] = useState<Record<GroupId, boolean>>({
    surface: false,
    typography: false,
    interactive: false,
  });

  const v = styleValue ?? {};
  const effectiveBg = normalizeHexColor(v.backgroundColor ?? backgroundColor) ?? defaultHex;
  const checks: ZoneContrastCheck[] = evaluateZoneContrast(effectiveBg, v);
  const worstCheck =
    checks.find((c) => c.level === 'BLOCK') ??
    checks.find((c) => c.level === 'WARN') ??
    checks[0];

  const customCount =
    (backgroundColor ? 1 : 0) +
    Object.keys(v).filter((k) => {
      if (k === 'backgroundColor') return false;
      const val = (v as Record<string, unknown>)[k];
      if (val === undefined || val === null) return false;
      if (k === 'responsive' && typeof val === 'object') {
        return Object.values(val as Record<string, unknown>).some((rv) => rv !== undefined);
      }
      return true;
    }).length;

  const updateField = <K extends keyof SectionVisualStyle>(
    key: K,
    nextVal: SectionVisualStyle[K] | undefined,
  ) => {
    const next = { ...v } as Record<string, unknown>;
    if (nextVal === undefined || nextVal === '') {
      delete next[key];
    } else {
      next[key] = nextVal;
    }
    onStyleChange(next as SectionVisualStyle);
  };

  const updateResponsive = (key: keyof ResponsiveFontScale, raw: string) => {
    const trimmed = raw.trim();
    const cur: ResponsiveFontScale = { ...(v.responsive ?? {}) };
    if (!trimmed) {
      delete (cur as Record<string, unknown>)[key];
    } else {
      const n = Math.round(Number(trimmed));
      if (!Number.isFinite(n)) return;
      const isHeading = key.startsWith('heading');
      (cur as Record<string, unknown>)[key] = isHeading
        ? Math.min(76, Math.max(20, n))
        : Math.min(22, Math.max(12, n));
    }
    updateField('responsive', Object.keys(cur).length > 0 ? cur : undefined);
  };

  const toggleGroup = (g: GroupId) => {
    setOpenGroups((prev) => ({ ...prev, [g]: !prev[g] }));
  };

  return (
    <div className="space-y-3 rounded-sm border border-border bg-surface p-4 shadow-xs">
      {/* Zone Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            style={{ backgroundColor: effectiveBg }}
            className="h-5 w-5 shrink-0 rounded-xs border border-black/20"
            aria-hidden="true"
          />
          <h3 className="text-sm font-semibold text-ink">{zoneLabel}</h3>
          {customCount > 0 ? (
            <Badge tone="accent" className="text-[9px]">
              {customCount} Custom
            </Badge>
          ) : (
            <Badge tone="neutral" className="text-[9px]">
              Inherited
            </Badge>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 font-mono text-[10px] ${
              worstCheck?.level === 'BLOCK'
                ? 'font-semibold text-status-sold'
                : worstCheck?.level === 'WARN'
                  ? 'text-[#8C5C1C]'
                  : 'text-status-available'
            }`}
          >
            {worstCheck?.level === 'BLOCK' ? (
              <ShieldAlert className="h-3 w-3" aria-hidden="true" />
            ) : worstCheck?.level === 'WARN' ? (
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
            ) : null}
            {worstCheck ? `${worstCheck.role}: ${worstCheck.message}` : ''}
          </span>
          <button
            type="button"
            disabled={customCount === 0}
            onClick={onResetZone}
            className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted underline hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
            Reset Zone
          </button>
        </div>
      </div>

      {/* Expandable Group A: Surface */}
      <div className="rounded-sm border border-border/80">
        <button
          type="button"
          onClick={() => toggleGroup('surface')}
          aria-expanded={openGroups.surface}
          className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-xs font-semibold text-ink hover:bg-surface-muted/60"
        >
          <span>A. Surface</span>
          {openGroups.surface ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
        {openGroups.surface ? (
          <div className="space-y-3 border-t border-border/70 p-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="color"
                aria-label={`${zoneLabel} background picker`}
                value={normalizeHexColor(effectiveBg) ?? defaultHex}
                onChange={(e) => {
                  onBackgroundChange(e.target.value);
                  updateField('backgroundColor', normalizeHexColor(e.target.value) ?? undefined);
                }}
                className="h-9 w-12 cursor-pointer rounded-sm border border-border-strong bg-surface p-0.5"
              />
              <input
                type="text"
                aria-label={`${zoneLabel} HEX colour`}
                placeholder={defaultHex}
                value={hexInput}
                onChange={(e) => {
                  const val = e.target.value;
                  onBackgroundChange(val);
                  if (!val.trim()) updateField('backgroundColor', undefined);
                  else if (isValidHexColor(val.trim())) {
                    updateField('backgroundColor', normalizeHexColor(val.trim()) ?? undefined);
                  }
                }}
                className={`h-9 w-32 rounded-sm border bg-surface px-2.5 font-mono text-xs uppercase text-ink ${
                  hexError ? 'border-status-sold' : 'border-border-strong'
                }`}
              />
              <div className="flex flex-wrap items-center gap-1">
                {QUICK_THEME_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    title={`${sw.label} (${sw.hex})`}
                    aria-label={`Set ${zoneLabel} to ${sw.label}`}
                    onClick={() => {
                      onBackgroundChange(sw.hex);
                      updateField('backgroundColor', sw.hex);
                    }}
                    style={{ backgroundColor: sw.hex }}
                    className="h-6 w-6 cursor-pointer rounded-xs border border-black/15 transition-transform hover:scale-110"
                  />
                ))}
              </div>
            </div>
            {hexError ? (
              <p role="alert" className="text-[11px] font-medium text-status-sold">
                {hexError}
              </p>
            ) : null}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ColorFieldRow
                id={`${zoneKey}-border-color`}
                label="Border Colour"
                value={v.borderColor}
                fallback="#DFDDD5"
                onChange={(val) => updateField('borderColor', val)}
                onReset={() => updateField('borderColor', undefined)}
              />
              <div className="space-y-1">
                <label
                  htmlFor={`${zoneKey}-treatment`}
                  className="block text-[11px] font-medium text-ink"
                >
                  Surface Treatment
                </label>
                <select
                  id={`${zoneKey}-treatment`}
                  value={v.surfaceTreatment ?? ''}
                  onChange={(e) =>
                    updateField(
                      'surfaceTreatment',
                      (e.target.value || undefined) as SurfaceTreatment | undefined,
                    )
                  }
                  className="h-8 w-full rounded-sm border border-border-strong bg-surface px-2 text-xs text-ink"
                >
                  <option value="">Inherited / Default</option>
                  <option value="flat">Flat</option>
                  <option value="subtle-border">Subtle Border</option>
                  <option value="elevated">Elevated Shadow</option>
                </select>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Expandable Group B: Typography & Text */}
      <div className="rounded-sm border border-border/80">
        <button
          type="button"
          onClick={() => toggleGroup('typography')}
          aria-expanded={openGroups.typography}
          className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-xs font-semibold text-ink hover:bg-surface-muted/60"
        >
          <span>B. Typography &amp; Text</span>
          {openGroups.typography ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
        {openGroups.typography ? (
          <div className="space-y-4 border-t border-border/70 p-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <ColorFieldRow
                id={`${zoneKey}-h-color`}
                label="Heading Colour"
                value={v.headingColor}
                fallback="#1A1C1A"
                onChange={(val) => updateField('headingColor', val)}
                onReset={() => updateField('headingColor', undefined)}
              />
              <ColorFieldRow
                id={`${zoneKey}-b-color`}
                label="Body Text Colour"
                value={v.bodyColor}
                fallback="#414541"
                onChange={(val) => updateField('bodyColor', val)}
                onReset={() => updateField('bodyColor', undefined)}
              />
              <ColorFieldRow
                id={`${zoneKey}-m-color`}
                label="Muted / Secondary"
                value={v.mutedColor}
                fallback="#626661"
                onChange={(val) => updateField('mutedColor', val)}
                onReset={() => updateField('mutedColor', undefined)}
              />
              <ColorFieldRow
                id={`${zoneKey}-e-color`}
                label="Eyebrow / Label"
                value={v.eyebrowColor}
                fallback="#8E5637"
                onChange={(val) => updateField('eyebrowColor', val)}
                onReset={() => updateField('eyebrowColor', undefined)}
              />
              <ColorFieldRow
                id={`${zoneKey}-a-color`}
                label="Accent Text"
                value={v.accentTextColor}
                fallback="#8E5637"
                onChange={(val) => updateField('accentTextColor', val)}
                onReset={() => updateField('accentTextColor', undefined)}
              />
              <ColorFieldRow
                id={`${zoneKey}-l-color`}
                label="Link Colour"
                value={v.linkColor}
                fallback="#1F3B30"
                onChange={(val) => updateField('linkColor', val)}
                onReset={() => updateField('linkColor', undefined)}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-border/60 pt-3 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  { key: 'displayFont', label: 'Display Font' },
                  { key: 'headingFont', label: 'Heading Font' },
                  { key: 'bodyFont', label: 'Body Font' },
                  { key: 'eyebrowFont', label: 'Eyebrow Font' },
                ] as const
              ).map(({ key, label }) => (
                <div key={key} className="space-y-1">
                  <label
                    htmlFor={`${zoneKey}-${key}`}
                    className="block text-[11px] font-medium text-ink"
                  >
                    {label}
                  </label>
                  <select
                    id={`${zoneKey}-${key}`}
                    value={v[key] ?? ''}
                    onChange={(e) =>
                      updateField(key, (e.target.value || undefined) as ApprovedFontId | undefined)
                    }
                    className="h-8 w-full rounded-sm border border-border-strong bg-surface px-2 text-xs text-ink"
                  >
                    <option value="">Inherited</option>
                    {APPROVED_FONT_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-border/60 pt-3 sm:grid-cols-5">
              <div className="space-y-1">
                <label htmlFor={`${zoneKey}-weight`} className="block text-[11px] font-medium text-ink">
                  Weight
                </label>
                <select
                  id={`${zoneKey}-weight`}
                  value={v.fontWeight ?? ''}
                  onChange={(e) =>
                    updateField(
                      'fontWeight',
                      e.target.value ? (Number(e.target.value) as FontWeightOption) : undefined,
                    )
                  }
                  className="h-8 w-full rounded-sm border border-border-strong bg-surface px-2 text-xs text-ink"
                >
                  <option value="">Default</option>
                  <option value="400">400 Regular</option>
                  <option value="500">500 Medium</option>
                  <option value="600">600 Semibold</option>
                  <option value="700">700 Bold</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor={`${zoneKey}-lh`} className="block text-[11px] font-medium text-ink">
                  Line Height
                </label>
                <input
                  id={`${zoneKey}-lh`}
                  type="number"
                  min={1}
                  max={2.1}
                  step={0.05}
                  placeholder="1.1"
                  value={v.lineHeight ?? ''}
                  onChange={(e) =>
                    updateField(
                      'lineHeight',
                      e.target.value ? Math.min(2.1, Math.max(1, Number(e.target.value))) : undefined,
                    )
                  }
                  className="h-8 w-full rounded-sm border border-border-strong bg-surface px-2 font-mono text-xs text-ink"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={`${zoneKey}-ls`} className="block text-[11px] font-medium text-ink">
                  Spacing (em)
                </label>
                <input
                  id={`${zoneKey}-ls`}
                  type="number"
                  min={-0.05}
                  max={0.28}
                  step={0.005}
                  placeholder="-0.015"
                  value={v.letterSpacingEm ?? ''}
                  onChange={(e) =>
                    updateField(
                      'letterSpacingEm',
                      e.target.value
                        ? Math.min(0.28, Math.max(-0.05, Number(e.target.value)))
                        : undefined,
                    )
                  }
                  className="h-8 w-full rounded-sm border border-border-strong bg-surface px-2 font-mono text-xs text-ink"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={`${zoneKey}-tt`} className="block text-[11px] font-medium text-ink">
                  Transform
                </label>
                <select
                  id={`${zoneKey}-tt`}
                  value={v.textTransform ?? ''}
                  onChange={(e) =>
                    updateField(
                      'textTransform',
                      (e.target.value || undefined) as TextTransformOption | undefined,
                    )
                  }
                  className="h-8 w-full rounded-sm border border-border-strong bg-surface px-2 text-xs text-ink"
                >
                  <option value="">Default</option>
                  <option value="none">None</option>
                  <option value="uppercase">Uppercase</option>
                  <option value="capitalize">Capitalize</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor={`${zoneKey}-ta`} className="block text-[11px] font-medium text-ink">
                  Align
                </label>
                <select
                  id={`${zoneKey}-ta`}
                  value={v.textAlign ?? ''}
                  onChange={(e) =>
                    updateField(
                      'textAlign',
                      (e.target.value || undefined) as TextAlignOption | undefined,
                    )
                  }
                  className="h-8 w-full rounded-sm border border-border-strong bg-surface px-2 text-xs text-ink"
                >
                  <option value="">Default</option>
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
              </div>
            </div>

            {/* Responsive Sizes */}
            <div className="space-y-2 border-t border-border/60 pt-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                Responsive Font Scale (px) — Clamped to prevent overflow
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { key: 'headingSizeDesktop', label: 'Heading Desktop', ph: '48' },
                    { key: 'headingSizeTablet', label: 'Heading Tablet', ph: '38' },
                    { key: 'headingSizeMobile', label: 'Heading Mobile', ph: '30' },
                    { key: 'bodySizeDesktop', label: 'Body Desktop', ph: '16' },
                    { key: 'bodySizeTablet', label: 'Body Tablet', ph: '15' },
                    { key: 'bodySizeMobile', label: 'Body Mobile', ph: '14' },
                  ] as const
                ).map(({ key, label, ph }) => (
                  <div key={key} className="space-y-1">
                    <label
                      htmlFor={`${zoneKey}-${key}`}
                      className="block text-[10px] font-medium text-ink-secondary"
                    >
                      {label}
                    </label>
                    <input
                      id={`${zoneKey}-${key}`}
                      type="number"
                      min={key.startsWith('heading') ? 20 : 12}
                      max={key.startsWith('heading') ? 76 : 22}
                      placeholder={ph}
                      value={v.responsive?.[key] ?? ''}
                      onChange={(e) => updateResponsive(key, e.target.value)}
                      className="h-8 w-full rounded-sm border border-border-strong bg-surface px-2 font-mono text-xs text-ink"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Contrast Matrix */}
            <div className="flex flex-wrap gap-1.5 border-t border-border/60 pt-3">
              {checks.map((c) => (
                <span
                  key={c.role}
                  className={`inline-flex items-center gap-1 rounded-xs border px-2 py-0.5 font-mono text-[9.5px] ${
                    c.level === 'BLOCK'
                      ? 'border-status-sold/50 bg-status-sold-bg font-semibold text-status-sold'
                      : c.level === 'WARN'
                        ? 'border-[#C48B3B]/45 bg-[#FDF6E8] text-[#7B5822]'
                        : 'border-status-available/30 bg-status-available/10 text-brand'
                  }`}
                >
                  {c.role}: {c.ratio}:1 ({c.level})
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Expandable Group C: Interactive Elements */}
      <div className="rounded-sm border border-border/80">
        <button
          type="button"
          onClick={() => toggleGroup('interactive')}
          aria-expanded={openGroups.interactive}
          className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-xs font-semibold text-ink hover:bg-surface-muted/60"
        >
          <span>C. Interactive Elements</span>
          {openGroups.interactive ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
        {openGroups.interactive ? (
          <div className="grid grid-cols-1 gap-3 border-t border-border/70 p-3 sm:grid-cols-2 lg:grid-cols-3">
            <ColorFieldRow
              id={`${zoneKey}-pbtn-bg`}
              label="Primary Button BG"
              value={v.primaryButtonBg}
              fallback="#1F3B30"
              onChange={(val) => updateField('primaryButtonBg', val)}
              onReset={() => updateField('primaryButtonBg', undefined)}
            />
            <ColorFieldRow
              id={`${zoneKey}-pbtn-ink`}
              label="Primary Button Label"
              value={v.primaryButtonText}
              fallback="#FAF8F4"
              onChange={(val) => updateField('primaryButtonText', val)}
              onReset={() => updateField('primaryButtonText', undefined)}
            />
            <ColorFieldRow
              id={`${zoneKey}-sbtn-bg`}
              label="Secondary Button BG"
              value={v.secondaryButtonBg}
              fallback="#FFFFFF"
              onChange={(val) => updateField('secondaryButtonBg', val)}
              onReset={() => updateField('secondaryButtonBg', undefined)}
            />
            <ColorFieldRow
              id={`${zoneKey}-sbtn-ink`}
              label="Secondary Button Label"
              value={v.secondaryButtonText}
              fallback="#1A1C1A"
              onChange={(val) => updateField('secondaryButtonText', val)}
              onReset={() => updateField('secondaryButtonText', undefined)}
            />
            <ColorFieldRow
              id={`${zoneKey}-hover-col`}
              label="Hover Colour"
              value={v.hoverColor}
              fallback="#78462B"
              onChange={(val) => updateField('hoverColor', val)}
              onReset={() => updateField('hoverColor', undefined)}
            />
            <ColorFieldRow
              id={`${zoneKey}-focus-col`}
              label="Focus Ring Colour"
              value={v.focusColor}
              fallback="#8E5637"
              onChange={(val) => updateField('focusColor', val)}
              onReset={() => updateField('focusColor', undefined)}
            />
            <ColorFieldRow
              id={`${zoneKey}-btn-border`}
              label="Button Border"
              value={v.buttonBorderColor}
              fallback="#C5C2B8"
              onChange={(val) => updateField('buttonBorderColor', val)}
              onReset={() => updateField('buttonBorderColor', undefined)}
            />
            <ColorFieldRow
              id={`${zoneKey}-disabled-col`}
              label="Disabled Colour"
              value={v.disabledColor}
              fallback="#9A9D96"
              onChange={(val) => updateField('disabledColor', val)}
              onReset={() => updateField('disabledColor', undefined)}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
