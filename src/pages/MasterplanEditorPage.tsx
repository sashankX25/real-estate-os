import { useState } from 'react';
import { MasterplanEditor } from '@/components/masterplan';
import { Badge, Container, Section } from '@/components/ui';
import {
  MEADOWS_INTERACTIVE_MASTERPLAN,
  SYLVAN_GROVE_INTERACTIVE_MASTERPLAN,
} from '@/data/masterplan';
import { useDocumentMeta } from '@/hooks';

const AVAILABLE_PLANS = [
  SYLVAN_GROVE_INTERACTIVE_MASTERPLAN,
  MEADOWS_INTERACTIVE_MASTERPLAN,
] as const;

/**
 * Development-only masterplan editor prototype (`/dev/masterplan-editor`).
 * Strictly gated behind `import.meta.env.DEV` in App.tsx — not mounted in production builds.
 */
export function MasterplanEditorPage() {
  const [planId, setPlanId] = useState<string>(AVAILABLE_PLANS[0].id);
  const selectedPlan = AVAILABLE_PLANS.find((p) => p.id === planId) ?? AVAILABLE_PLANS[0];

  useDocumentMeta({
    title: 'Masterplan Editor Prototype (Dev Only) — Real Estate OS',
    description: 'Local-only interactive SVG masterplan editor prototype.',
  });

  return (
    <Section tone="canvas" spacing="default">
      <Container>
        <div className="mb-8 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">Dev Only Route</Badge>
              <Badge tone="neutral">Local State · No Backend</Badge>
            </div>
            <h1 className="mt-3 font-display text-4xl font-medium text-ink">
              Masterplan Marker Editor
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-ink-secondary">
              Prototype authoring tool for future CMS integration. Changes remain local in memory
              and can be exported or imported as normalized JSON.
            </p>
          </div>

          <div className="shrink-0">
            <label
              htmlFor="editor-plan-select"
              className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted"
            >
              Active Plan
            </label>
            <select
              id="editor-plan-select"
              value={planId}
              onChange={(e) => setPlanId(e.target.value)}
              className="mt-1.5 rounded-sm border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none"
            >
              {AVAILABLE_PLANS.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <MasterplanEditor key={selectedPlan.id} initialConfig={selectedPlan} />
      </Container>
    </Section>
  );
}
