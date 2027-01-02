import { Quote } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { getSectionThemeStyle } from '@/lib/theme/colorTheme';
import type { TestimonialItem } from '@/types';

export interface TestimonialsSectionProps {
  readonly enabled: boolean;
  readonly eyebrow?: string;
  readonly headline?: string;
  readonly description?: string;
  readonly items: readonly TestimonialItem[];
  readonly backgroundColor?: string;
  /** True only in Admin draft preview where permissionConfirmed is still present prior to server sanitization. */
  readonly requirePermissionFlag?: boolean;
}

/**
 * Editorial Testimonials section rendered strictly above the Corporate Footer.
 * Only displays items that are explicitly approved, permission-confirmed (enforced server-side
 * on public projections), and published. Never renders placeholder/filler content when empty.
 */
export function TestimonialsSection({
  enabled,
  eyebrow = 'Client Experiences',
  headline = 'Perspectives from those we advise.',
  description,
  items,
  backgroundColor,
  requirePermissionFlag = false,
}: TestimonialsSectionProps) {
  if (!enabled) return null;

  const eligible = items.filter(
    (item) =>
      item.approved === true &&
      (!requirePermissionFlag || item.permissionConfirmed === true) &&
      item.published === true &&
      item.quote.trim().length > 0 &&
      item.name.trim().length > 0,
  );

  if (eligible.length === 0) return null;

  // Place featured testimonial(s) first while preserving configured order.
  const ordered = [
    ...eligible.filter((t) => t.featured),
    ...eligible.filter((t) => !t.featured),
  ];

  const useGridCols =
    ordered.length === 1
      ? 'max-w-3xl mx-auto grid-cols-1'
      : ordered.length === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <Section
      id="testimonials"
      tone="muted"
      spacing="spacious"
      style={getSectionThemeStyle(backgroundColor)}
      className="scroll-mt-16 border-t border-border"
    >
      <Container>
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
            {eyebrow}
          </p>
          <h2 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-[-0.015em] text-ink sm:text-5xl">
            {headline}
          </h2>
          {description?.trim() ? (
            <p className="mt-4 text-base leading-relaxed text-ink-secondary">{description}</p>
          ) : null}
        </div>

        <div className={`mt-12 grid gap-6 lg:gap-8 ${useGridCols}`}>
          {ordered.map((item) => (
            <article
              key={item.id}
              className={`flex flex-col justify-between rounded-sm border bg-surface p-7 sm:p-8 ${
                item.featured ? 'border-accent/60 shadow-sm' : 'border-border'
              }`}
            >
              <div>
                <Quote className="h-5 w-5 text-accent" strokeWidth={1.5} aria-hidden="true" />
                <blockquote className="mt-5 font-display text-xl font-medium leading-relaxed text-ink sm:text-2xl">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
              </div>

              <div className="mt-8 flex items-center gap-3.5 border-t border-border pt-5">
                {item.portraitUrl?.trim() ? (
                  <img
                    src={item.portraitUrl}
                    alt={item.portraitAlt || item.name}
                    loading="lazy"
                    decoding="async"
                    className="h-11 w-11 shrink-0 rounded-full border border-border object-cover"
                  />
                ) : null}
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{item.name}</p>
                  {item.designation.trim() || item.organization?.trim() ? (
                    <p className="mt-0.5 truncate text-xs text-ink-secondary">
                      {[item.designation.trim(), item.organization?.trim()]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  ) : null}
                  {item.projectContext?.trim() ? (
                    <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                      {item.projectContext}
                    </p>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      </Container>
    </Section>
  );
}
