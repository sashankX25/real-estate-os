import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Container, Section } from '@/components/ui';
import { ROUTES, siteMeta } from '@/config';
import { useDocumentMeta } from '@/hooks';

export function NotFoundPage() {
  useDocumentMeta({
    title: `Page Not Found — ${siteMeta.name}`,
    description: 'The requested page could not be found.',
    robots: 'noindex, nofollow',
  });

  return (
    <Section tone="canvas" spacing="spacious">
      <Container width="narrow" className="text-center">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">404 · Not Found</p>
        <h1 className="mt-4 font-display text-4xl font-medium text-ink sm:text-5xl">
          Page not found.
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-ink-secondary sm:text-base">
          The page you are looking for could not be found or may have moved. Return to our homepage
          to explore Meraki Prop Solutions.
        </p>
        <Link
          to={ROUTES.root}
          className="mt-8 inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-brand px-5 text-sm font-medium text-ink-inverse transition-colors hover:bg-brand-hover"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Homepage
        </Link>
      </Container>
    </Section>
  );
}
