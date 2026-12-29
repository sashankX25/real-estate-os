export function SkipLink({ targetId = 'main-content' }: { readonly targetId?: string }) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ink-inverse focus:shadow-md"
    >
      Skip to content
    </a>
  );
}
