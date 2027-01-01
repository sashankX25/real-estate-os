import { Container } from '@/components/ui/Container';
import { cn } from '@/lib/utils';

export interface SiteFooterProps {
  readonly brandName: string;
  readonly note: string;
  readonly version: string;
  readonly className?: string;
}

export function SiteFooter({ brandName, note, version, className }: SiteFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className={cn('border-t border-border bg-surface-muted/60', className)}>
      <Container className="flex flex-col gap-3 py-8 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="font-medium text-ink-secondary">{brandName}</span> · {note}
        </p>
        <p className="font-mono text-[11px] tracking-[0.04em] text-ink-muted">
          {version ? `v${version} · ` : ''}© {year}
        </p>
      </Container>
    </footer>
  );
}
