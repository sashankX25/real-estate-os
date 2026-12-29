import { ConnectivityStudioEditor } from '@/components/location';
import { Badge, Container, Section } from '@/components/ui';
import { SYLVAN_GROVE_STUDIO_DOCUMENT } from '@/data/connectivity';
import { useDocumentMeta } from '@/hooks';

/**
 * Development-only Connectivity Map Studio (`/dev/connectivity-studio`).
 * Gated strictly behind `import.meta.env.DEV` in App.tsx — zero fake auth, not bundled in prod.
 */
export function ConnectivityStudioPage() {
  useDocumentMeta({
    title: 'Connectivity Map Studio (Dev Only) — Real Estate OS',
    description: 'Local-only artwork, destination, and SVG route editor prototype.',
  });

  return (
    <Section tone="canvas" spacing="default">
      <Container>
        <div className="mb-6 flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">Dev Only Route</Badge>
              <Badge tone="neutral">Local Persistence · No Backend</Badge>
            </div>
            <h1 className="mt-3 font-display text-4xl font-medium text-ink">
              Connectivity Map Studio
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
              Upload PNG/JPG/SVG artwork, position project and destination markers, draw smoothed
              normalized SVG routes, and enter verified distances and travel times manually.
            </p>
          </div>
        </div>

        <ConnectivityStudioEditor defaultDocument={SYLVAN_GROVE_STUDIO_DOCUMENT} />
      </Container>
    </Section>
  );
}
