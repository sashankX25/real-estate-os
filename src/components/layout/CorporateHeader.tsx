import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { MerakiLogo } from '@/components/brand/MerakiLogo';
import { Container } from '@/components/ui/Container';
import { ROUTES } from '@/config/routes';
import type { NavItem } from '@/data/corporate';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MOTION_EASE } from '@/lib/motion';
import { getSectionThemeStyle, hexToRgba, isDarkSurface, normalizeHexColor } from '@/lib/theme/colorTheme';
import { cn } from '@/lib/utils';

export interface CorporateHeaderProps {
  readonly brandName: string;
  readonly logoUrl?: string;
  readonly navItems: readonly NavItem[];
  readonly ctaLabel?: string;
  readonly ctaHref?: string;
  readonly headerBg?: string;
  readonly heroIsLight?: boolean;
}

export function CorporateHeader({
  brandName,
  logoUrl,
  navItems,
  ctaLabel = 'Enquire',
  ctaHref = ROUTES.corporate.enquire,
  headerBg,
  heroIsLight = false,
}: CorporateHeaderProps) {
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

  const solid = scrolled || menuOpen || heroIsLight;
  const isMeraki = brandName.toLowerCase().includes('meraki');
  const normHeaderBg = normalizeHexColor(headerBg);
  const headerIsDark = solid && normHeaderBg ? isDarkSurface(normHeaderBg) : !solid;
  const headerStyle =
    solid && normHeaderBg
      ? {
          ...getSectionThemeStyle(normHeaderBg),
          backgroundColor: hexToRgba(normHeaderBg, 0.96),
        }
      : undefined;

  const handleAnchorClick = () => {
    setMenuOpen(false);
  };

  return (
    <>
      <header
        style={headerStyle}
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-all duration-300',
          solid
            ? 'border-b border-border bg-canvas/95 text-ink shadow-xs backdrop-blur-md'
            : 'border-b border-transparent bg-gradient-to-b from-surface-deep/70 via-surface-deep/30 to-transparent text-ink-inverse',
        )}
      >
        <Container className="flex h-[var(--re-header-height)] items-center justify-between gap-6">
          <Link
            to={ROUTES.root}
            onClick={handleAnchorClick}
            className="group flex min-w-0 items-center focus-visible:rounded-sm"
            aria-label={`${brandName} — home`}
          >
            {logoUrl || isMeraki ? (
              <MerakiLogo
                variant="horizontal"
                tone={headerIsDark ? 'dark' : 'light'}
                customLogoUrl={logoUrl}
                brandName={brandName}
              />
            ) : (
              <span className="truncate font-display text-xl font-semibold leading-none tracking-[0.01em] sm:text-2xl">
                {brandName}
              </span>
            )}
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-8 md:flex">
            {navItems.map((item) => {
              const cls = cn(
                'relative py-1 text-xs font-medium uppercase tracking-[0.14em] transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:scale-x-0 after:transition-transform after:duration-300 hover:after:scale-x-100',
                solid
                  ? 'text-ink-secondary hover:text-ink after:bg-accent'
                  : 'text-ink-inverse/85 hover:text-ink-inverse after:bg-ink-inverse',
              );
              return item.href.startsWith('/') && !item.href.startsWith('/#') ? (
                <Link key={item.href} to={item.href} className={cls}>
                  {item.label}
                </Link>
              ) : (
                <a key={item.href} href={item.href} className={cls}>
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            <a
              href={ctaHref}
              className={cn(
                'hidden h-10 items-center justify-center gap-1.5 rounded-sm border px-4 text-xs font-medium uppercase tracking-[0.12em] transition-colors md:inline-flex',
                solid
                  ? 'border-brand bg-brand text-ink-inverse hover:bg-brand-hover'
                  : 'border-ink-inverse/50 bg-surface-deep/30 text-ink-inverse backdrop-blur-sm hover:border-ink-inverse hover:bg-ink-inverse hover:text-brand',
              )}
            >
              <span>{ctaLabel}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className={cn(
                'inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-sm border transition-colors md:hidden',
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
            key="mobile-overlay"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-40 bg-surface-deep/55 backdrop-blur-xs md:hidden"
            onClick={() => setMenuOpen(false)}
          >
            <motion.nav
              id="mobile-navigation-drawer"
              aria-label="Mobile navigation"
              initial={reducedMotion ? false : { y: -16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reducedMotion ? undefined : { y: -16, opacity: 0 }}
              transition={{ duration: 0.28, ease: MOTION_EASE.editorial }}
              onClick={(event) => event.stopPropagation()}
              className="mt-[var(--re-header-height)] border-b border-border bg-canvas px-6 pb-8 pt-6 shadow-md"
            >
              <ul className="divide-y divide-border">
                {navItems.map((item) => (
                  <li key={item.href}>
                    {item.href.startsWith('/') && !item.href.startsWith('/#') ? (
                      <Link
                        to={item.href}
                        onClick={handleAnchorClick}
                        className="flex items-center justify-between py-4 font-display text-2xl font-medium text-ink transition-colors hover:text-accent"
                      >
                        <span>{item.label}</span>
                        <ArrowUpRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                      </Link>
                    ) : (
                      <a
                        href={item.href}
                        onClick={handleAnchorClick}
                        className="flex items-center justify-between py-4 font-display text-2xl font-medium text-ink transition-colors hover:text-accent"
                      >
                        <span>{item.label}</span>
                        <ArrowUpRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>

              <a
                href={ctaHref}
                onClick={handleAnchorClick}
                className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-sm bg-brand px-5 text-xs font-medium uppercase tracking-[0.14em] text-ink-inverse transition-colors hover:bg-brand-hover"
              >
                <span>{ctaLabel}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>

              <p className="mt-5 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                Meraki Prop Solutions
              </p>
            </motion.nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
