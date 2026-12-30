import { cn } from '@/lib/utils';

export interface MerakiEmblemProps {
  readonly className?: string;
  readonly tone?: 'light' | 'dark';
}

/** Flat geometric copper house-roof & key emblem for Meraki Prop Solutions. */
export function MerakiEmblem({ className, tone = 'light' }: MerakiEmblemProps) {
  const stroke = tone === 'dark' ? '#D58E6D' : '#C47958';
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <path
        d="M8 29L32 10L56 29"
        stroke={stroke}
        strokeWidth="4.6"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path
        d="M17.5 27.5V51H46.5V27.5"
        stroke={stroke}
        strokeWidth="2.4"
        strokeOpacity={tone === 'dark' ? 0.45 : 0.38}
        strokeLinejoin="miter"
      />
      <circle cx="32" cy="31" r="6.5" stroke={stroke} strokeWidth="3.4" />
      <path d="M32 37.5V51" stroke={stroke} strokeWidth="3.4" strokeLinecap="square" />
      <path d="M32 44H39.5M32 49.2H37" stroke={stroke} strokeWidth="3.4" strokeLinecap="square" />
    </svg>
  );
}

export interface MerakiLogoProps {
  readonly variant?: 'horizontal' | 'stacked' | 'emblem';
  readonly tone?: 'light' | 'dark';
  readonly className?: string;
  readonly emblemClassName?: string;
  readonly customLogoUrl?: string;
  readonly brandName?: string;
}

/**
 * Reusable flat vector logo component for Meraki Prop Solutions.
 * Respects a custom uploaded logo URL when configured in CMS Company Settings.
 */
export function MerakiLogo({
  variant = 'horizontal',
  tone = 'light',
  className,
  emblemClassName,
  customLogoUrl,
  brandName = 'Meraki Prop Solutions',
}: MerakiLogoProps) {
  if (customLogoUrl) {
    return (
      <img
        src={customLogoUrl}
        alt={brandName}
        className={cn('h-9 w-auto max-w-[180px] object-contain', className)}
      />
    );
  }

  if (variant === 'emblem') {
    return <MerakiEmblem tone={tone} className={cn('h-8 w-8', className, emblemClassName)} />;
  }

  const primaryText = tone === 'dark' ? 'text-[#FAF8F4]' : 'text-[#232624]';
  const secondaryText = tone === 'dark' ? 'text-[#D5D0C6]' : 'text-[#525652]';
  const dividerColor = tone === 'dark' ? 'bg-[#FAF8F4]/25' : 'bg-[#D2C8BA]';

  if (variant === 'stacked') {
    return (
      <span
        className={cn('inline-flex flex-col items-center text-center select-none', className)}
        aria-label={brandName}
      >
        <MerakiEmblem tone={tone} className={cn('h-12 w-12', emblemClassName)} />
        <span
          className={cn(
            'mt-2 font-sans text-xl font-bold leading-none tracking-[0.22em]',
            primaryText,
          )}
        >
          MERAKI
        </span>
        <span className="my-1.5 h-px w-16 bg-[#C47958]/60" aria-hidden="true" />
        <span
          className={cn(
            'font-sans text-[9px] font-semibold uppercase leading-none tracking-[0.3em]',
            secondaryText,
          )}
        >
          PROP SOLUTIONS
        </span>
      </span>
    );
  }

  return (
    <span
      className={cn('inline-flex items-center gap-2.5 select-none', className)}
      aria-label={brandName}
    >
      <MerakiEmblem tone={tone} className={cn('h-8 w-8 sm:h-9 sm:w-9', emblemClassName)} />
      <span className={cn('h-7 w-px shrink-0', dividerColor)} aria-hidden="true" />
      <span className="flex flex-col justify-center leading-none">
        <span
          className={cn(
            'font-sans text-[17px] font-bold tracking-[0.18em] sm:text-[19px]',
            primaryText,
          )}
        >
          MERAKI
        </span>
        <span
          className={cn(
            'mt-1 font-sans text-[7.5px] font-semibold uppercase tracking-[0.28em] sm:text-[8px]',
            secondaryText,
          )}
        >
          PROP SOLUTIONS
        </span>
      </span>
    </span>
  );
}
