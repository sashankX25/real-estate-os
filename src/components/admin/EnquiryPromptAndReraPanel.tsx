import { Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { Badge, Button, Surface } from '@/components/ui';
import type {
  ProjectEnquiryPromptConfig,
  ProjectRecord,
  ProjectRegistration,
  ReraApplicabilityStatus,
} from '@/types';

const DEFAULT_PROMPT: ProjectEnquiryPromptConfig = {
  enabled: true,
  delaySeconds: 8,
  eyebrow: 'INTERESTED IN THIS RESIDENCE?',
  headline: "Let's explore what feels right for you.",
  description: 'Leave your details and our team will help you discover more about this project.',
  ctaLabel: 'Request a Call Back',
  dismissLabel: 'Maybe Later',
};

export interface EnquiryPromptAndReraPanelProps {
  readonly project: ProjectRecord;
  readonly onChange: (next: ProjectRecord) => void;
  readonly inputClass: string;
}

export function EnquiryPromptAndReraPanel({
  project,
  onChange,
  inputClass,
}: EnquiryPromptAndReraPanelProps) {
  const prompt: ProjectEnquiryPromptConfig = {
    ...DEFAULT_PROMPT,
    ...(project.enquiryPrompt ?? {}),
  };

  const updatePrompt = <K extends keyof ProjectEnquiryPromptConfig>(
    key: K,
    val: ProjectEnquiryPromptConfig[K],
  ) => {
    onChange({
      ...project,
      enquiryPrompt: {
        ...prompt,
        [key]: val,
      },
    });
  };

  const registrations: readonly ProjectRegistration[] = project.registrations ?? [];

  const updateRegistration = (idx: number, patch: Partial<ProjectRegistration>) => {
    const next = registrations.map((r, i) => (i === idx ? { ...r, ...patch } : r));
    onChange({ ...project, registrations: next });
  };

  const addRegistration = () => {
    const entry: ProjectRegistration = {
      label: 'Phase / Registration',
      reraNumber: '',
      jurisdiction: '',
      authorityUrl: '',
      applicabilityStatus: 'pending_verification',
      promoterName: '',
      verificationDate: '',
      verificationNote: '',
    };
    onChange({ ...project, registrations: [...registrations, entry] });
  };

  const removeRegistration = (idx: number) => {
    onChange({ ...project, registrations: registrations.filter((_, i) => i !== idx) });
  };

  return (
    <div className="space-y-5">
      {/* Delayed 8-Second Enquiry Prompt */}
      <Surface variant="elevated" className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div>
            <h2 className="font-display text-2xl font-medium text-ink">
              Delayed Enquiry Prompt (Microsite Only)
            </h2>
            <p className="text-xs text-ink-muted">
              Appears after active visible dwell time on this public microsite only (never on `/`,
              `/founder`, Admin, or Draft Preview). Closes for 7 days on dismiss; 30 days on submit.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
            <input
              type="checkbox"
              checked={prompt.enabled}
              onChange={(e) => updatePrompt('enabled', e.target.checked)}
              className="h-4 w-4 accent-brand"
            />
            <span>{prompt.enabled ? 'Enabled' : 'Disabled'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="pe-prompt-delay" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
              Active Dwell Delay (5–30s)
            </label>
            <input
              id="pe-prompt-delay"
              type="number"
              min={5}
              max={30}
              value={prompt.delaySeconds}
              onChange={(e) => {
                const n = Number(e.target.value);
                updatePrompt(
                  'delaySeconds',
                  Number.isFinite(n) ? Math.min(30, Math.max(5, Math.round(n))) : 8,
                );
              }}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="pe-prompt-eyebrow" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
              Eyebrow Label
            </label>
            <input
              id="pe-prompt-eyebrow"
              value={prompt.eyebrow}
              onChange={(e) => updatePrompt('eyebrow', e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pe-prompt-headline" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
              Headline
            </label>
            <input
              id="pe-prompt-headline"
              value={prompt.headline}
              onChange={(e) => updatePrompt('headline', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="pe-prompt-desc" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
              Description
            </label>
            <input
              id="pe-prompt-desc"
              value={prompt.description}
              onChange={(e) => updatePrompt('description', e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pe-prompt-cta" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
              CTA Button Label
            </label>
            <input
              id="pe-prompt-cta"
              value={prompt.ctaLabel}
              onChange={(e) => updatePrompt('ctaLabel', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="pe-prompt-dismiss" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
              Dismiss Label
            </label>
            <input
              id="pe-prompt-dismiss"
              value={prompt.dismissLabel}
              onChange={(e) => updatePrompt('dismissLabel', e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        {/* Mini live preview */}
        <div className="rounded-sm border border-border bg-canvas/80 p-4">
          <p className="mb-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink-muted">
            Card Preview (desktop floating / mobile bottom sheet)
          </p>
          <div className="max-w-sm rounded-sm border border-border-strong bg-surface p-4 shadow-md">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-accent">
              {prompt.eyebrow}
            </p>
            <p className="mt-1 font-display text-xl font-medium text-ink">{prompt.headline}</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{prompt.description}</p>
            <div className="mt-3 flex items-center gap-2">
              <span className="rounded-sm bg-brand px-3 py-1.5 text-[11px] font-semibold text-ink-inverse">
                {prompt.ctaLabel}
              </span>
              <span className="text-[11px] text-ink-muted">{prompt.dismissLabel}</span>
            </div>
          </div>
        </div>
      </Surface>

      {/* Structured RERA Disclosures */}
      <Surface variant="elevated" className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-2xl font-medium text-ink">
              <ShieldCheck className="h-5 w-5 text-accent" aria-hidden="true" />
              RERA &amp; Regulatory Disclosures
            </h2>
            <p className="text-xs text-ink-muted">
              Publishing is blocked if any entry is marked &ldquo;Pending Verification&rdquo; or
              &ldquo;Registered&rdquo; without a RERA number. Internal verification notes are
              stripped from all public APIs.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={addRegistration}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add RERA Entry</span>
          </Button>
        </div>

        {registrations.length === 0 ? (
          <p className="rounded-sm border border-dashed border-border-strong p-4 text-xs text-ink-muted">
            No RERA registration records configured yet. Add an entry if applicable to this project.
          </p>
        ) : (
          <div className="space-y-4">
            {registrations.map((reg, idx) => {
              const blocking =
                reg.applicabilityStatus === 'pending_verification' ||
                ((reg.applicabilityStatus === 'registered' || !reg.applicabilityStatus) &&
                  !reg.reraNumber.trim());
              return (
                <div
                  key={idx}
                  className={`space-y-3 rounded-sm border p-4 ${
                    blocking ? 'border-status-sold/50 bg-status-sold-bg/30' : 'border-border bg-surface'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink">
                        Entry #{idx + 1}
                      </span>
                      <Badge tone={blocking ? 'sold' : 'available'}>
                        {blocking ? 'Publish Blocked' : reg.applicabilityStatus || 'registered'}
                      </Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeRegistration(idx)}
                      aria-label={`Remove RERA entry ${idx + 1}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-status-sold" aria-hidden="true" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink">
                        Phase / Label
                      </label>
                      <input
                        value={reg.label}
                        onChange={(e) => updateRegistration(idx, { label: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink">
                        Applicability Status
                      </label>
                      <select
                        value={reg.applicabilityStatus ?? 'registered'}
                        onChange={(e) =>
                          updateRegistration(idx, {
                            applicabilityStatus: e.target.value as ReraApplicabilityStatus,
                          })
                        }
                        className={inputClass}
                      >
                        <option value="registered">Registered</option>
                        <option value="exempt">Exempt</option>
                        <option value="not_applicable">Not Applicable</option>
                        <option value="pending_verification">Pending Verification (blocks publish)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink">
                        RERA Registration Number
                      </label>
                      <input
                        value={reg.reraNumber}
                        placeholder="e.g. PRM/KA/RERA/..."
                        onChange={(e) => updateRegistration(idx, { reraNumber: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink">
                        Jurisdiction / State
                      </label>
                      <input
                        value={reg.jurisdiction ?? ''}
                        placeholder="e.g. Karnataka"
                        onChange={(e) => updateRegistration(idx, { jurisdiction: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink">
                        Official Authority URL
                      </label>
                      <input
                        value={reg.authorityUrl ?? ''}
                        placeholder="https://rera.karnataka.gov.in"
                        onChange={(e) => updateRegistration(idx, { authorityUrl: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink">
                        Promoter Legal Name
                      </label>
                      <input
                        value={reg.promoterName ?? ''}
                        onChange={(e) => updateRegistration(idx, { promoterName: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink">
                        Verification Date
                      </label>
                      <input
                        type="date"
                        value={reg.verificationDate ?? ''}
                        onChange={(e) => updateRegistration(idx, { verificationDate: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink">
                        Internal Verification Note (Admin Only — Never Public)
                      </label>
                      <input
                        value={reg.verificationNote ?? ''}
                        placeholder="Document source or legal review remark"
                        onChange={(e) => updateRegistration(idx, { verificationNote: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Surface>
    </div>
  );
}
