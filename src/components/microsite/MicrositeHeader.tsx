import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Menu, X } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { ROUTES } from '@/config/routes';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MOTION_EASE } from '@/lib/motion';
import { getSectionThemeStyle, hexToRgba, normalizeHexColor } from '@/lib/theme/colorTheme';
import { cn } from '@/lib/utils';

export interface MicrositeNavLink {
  readonly label: string;
  readonly href: string;
}

export interface MicrositeHeaderProps {
  readonly projectName: string;
  readonly locationLabel?: string;
  readonly navItems: readonly MicrositeNavLink[];
  readonly ctaHref?: string;
  readonly headerBg?: string;
}

export function MicrositeHeader({
  projectName,
  locationLabel,
  navItems,
  ctaHref = '#enquire',
  headerBg,
}: MicrositeHeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const solid = scrolled || menuOpen;
  const normHeaderBg = normalizeHexColor(headerBg);
  const headerStyle =
    solid && normHeaderBg
      ? { ...getSectionThemeStyle(normHeaderBg), backgroundColor: hexToRgba(normHeaderBg, 0.96) }
      : undefined;

  return (
    <>
      <header
        style={headerStyle}
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-all duration-300',
          solid
            ? 'border-b border-border bg-canvas/95 text-ink shadow-xs backdrop-blur-md'
            : 'border-b border-transparent bg-gradient-to-b from-surface-deep/75 via-surface-deep/35 to-transparent text-ink-inverse',
        )}
      >
        <Container className="flex h-[var(--re-header-height)] items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Link
              to={ROUTES.root}
              aria-label="Back to corporate portfolio"
              className={cn(
                'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border transition-colors',
                solid
                  ? 'border-border-strong bg-surface text-ink hover:bg-surface-muted'
                  : 'border-ink-inverse/35 bg-surface-deep/30 text-ink-inverse hover:border-ink-inverse',
              )}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>

            <a href="#top" className="min-w-0 focus-visible:rounded-sm">
              <span className="block truncate font-display text-xl font-semibold leading-none tracking-[0.01em] sm:text-2xl">
                {projectName}
              </span>
              {locationLabel ? (
                <span
                  className={cn(
                    'mt-0.5 hidden truncate font-mono text-[10px] uppercase tracking-[0.12em] sm:block',
                    solid ? 'text-ink-muted' : 'text-ink-inverse/75',
                  )}
                >
                  {locationLabel}
                </span>
              ) : null}
            </a>
          </div>

          <nav aria-label="Project sections" className="hidden items-center gap-6 lg:flex">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={cn(
                  'relative py-1 text-[11px] font-medium uppercase tracking-[0.13em] transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:scale-x-0 after:transition-transform after:duration-300 hover:after:scale-x-100',
                  solid
                    ? 'text-ink-secondary hover:text-ink after:bg-accent'
                    : 'text-ink-inverse/85 hover:text-ink-inverse after:bg-ink-inverse',
                )}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            <a
              href={ctaHref}
              className={cn(
                'hidden h-10 items-center justify-center gap-1.5 rounded-sm border px-4 text-xs font-medium uppercase tracking-[0.12em] transition-colors sm:inline-flex',
                solid
                  ? 'border-brand bg-brand text-ink-inverse hover:bg-brand-hover'
                  : 'border-ink-inverse/50 bg-surface-deep/30 text-ink-inverse backdrop-blur-xs hover:border-ink-inverse hover:bg-ink-inverse hover:text-brand',
              )}
            >
              <span>Enquire</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="microsite-mobile-menu"
              aria-label={menuOpen ? 'Close section menu' : 'Open section menu'}
              className={cn(
                'inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-sm border transition-colors lg:hidden',
                solid
                  ? 'border-border-strong bg-surface text-ink hover:bg-surface-muted'
                  : 'border-ink-inverse/40 bg-surface-deep/30 text-ink-inverse hover:bg-surface-deep/60',
              )}
            >
              {menuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </Container>
      </header>

      <AnimatePresence>
        {menuOpen ? (
          <motion.div
            key="microsite-drawer-backdrop"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-40 bg-surface-deep/55 backdrop-blur-xs lg:hidden"
          >
            <motion.nav
              id="microsite-mobile-menu"
              aria-label="Project mobile navigation"
              initial={reducedMotion ? false : { y: -16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reducedMotion ? undefined : { y: -16, opacity: 0 }}
              transition={{ duration: 0.26, ease: MOTION_EASE.editorial }}
              onClick={(event) => event.stopPropagation()}
              className="mt-[var(--re-header-height)] max-h-[calc(100svh-var(--re-header-height))] overflow-y-auto border-b border-border bg-canvas px-6 pb-8 pt-5 shadow-md"
            >
              <ul className="divide-y divide-border">
                {navItems.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center justify-between py-3.5 font-display text-2xl font-medium text-ink transition-colors hover:text-accent"
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-col gap-3">
                <a
                  href={ctaHref}
                  onClick={() => setMenuOpen(false)}
                  className="flex h-12 items-center justify-center gap-2 rounded-sm bg-brand px-5 text-xs font-medium uppercase tracking-[0.14em] text-ink-inverse transition-colors hover:bg-brand-hover"
                >
                  <span>Enquire Now</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <Link
                  to={ROUTES.root}
                  onClick={() => setMenuOpen(false)}
                  className="flex h-11 items-center justify-center gap-2 rounded-sm border border-border-strong bg-surface px-5 text-xs font-medium uppercase tracking-[0.12em] text-ink hover:bg-surface-muted"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Corporate Site</span>
                </Link>
              </div>
            </motion.nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
