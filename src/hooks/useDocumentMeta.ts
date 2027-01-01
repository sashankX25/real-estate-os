import { useEffect } from 'react';

export interface DocumentMetaOptions {
  readonly title: string;
  readonly description?: string;
  readonly canonicalUrl?: string;
  readonly robots?: 'index, follow' | 'noindex, nofollow';
  readonly ogType?: 'website' | 'article';
  readonly ogImage?: string;
  readonly ogSiteName?: string;
  readonly jsonLd?: Record<string, unknown> | readonly Record<string, unknown>[] | null;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function upsertCanonical(href: string): void {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = href;
}

function toAbsoluteUrl(urlOrPath: string): string {
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  if (typeof window === 'undefined') return urlOrPath;
  return `${window.location.origin}${urlOrPath.startsWith('/') ? '' : '/'}${urlOrPath}`;
}

/**
 * Updates document title, meta description, canonical URL, robots directives,
 * Open Graph / Twitter cards, and optional Schema.org JSON-LD cleanly per route.
 */
export function useDocumentMeta({
  title,
  description,
  canonicalUrl,
  robots,
  ogType = 'website',
  ogImage,
  ogSiteName = 'Meraki Prop Solutions',
  jsonLd,
}: DocumentMetaOptions): void {
  const jsonLdSerialized = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
    const isPrivatePath =
      pathname.startsWith('/admin') ||
      pathname.startsWith('/dev') ||
      pathname === '/status';
    const effectiveRobots = robots ?? (isPrivatePath ? 'noindex, nofollow' : 'index, follow');

    document.title = title;
    upsertMeta('name', 'robots', effectiveRobots);
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:site_name', ogSiteName);
    upsertMeta('property', 'og:title', title);
    upsertMeta('name', 'twitter:title', title);

    if (description) {
      upsertMeta('name', 'description', description);
      upsertMeta('property', 'og:description', description);
      upsertMeta('name', 'twitter:description', description);
    }

    const resolvedCanonical =
      canonicalUrl ||
      (typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '');
    if (resolvedCanonical && effectiveRobots === 'index, follow') {
      upsertCanonical(resolvedCanonical);
      upsertMeta('property', 'og:url', resolvedCanonical);
    } else if (effectiveRobots !== 'index, follow') {
      document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.remove();
    }

    const resolvedImage = ogImage ? toAbsoluteUrl(ogImage) : '';
    if (resolvedImage) {
      upsertMeta('property', 'og:image', resolvedImage);
      upsertMeta('name', 'twitter:image', resolvedImage);
      upsertMeta('name', 'twitter:card', 'summary_large_image');
    } else {
      upsertMeta('name', 'twitter:card', 'summary');
    }

    const ldId = 'meraki-json-ld';
    let scriptEl = document.getElementById(ldId) as HTMLScriptElement | null;
    if (jsonLdSerialized) {
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.id = ldId;
        scriptEl.type = 'application/ld+json';
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = jsonLdSerialized;
    } else if (scriptEl) {
      scriptEl.remove();
    }

    return () => {
      const cleanupEl = document.getElementById(ldId);
      if (cleanupEl && jsonLdSerialized) {
        cleanupEl.remove();
      }
    };
  }, [title, description, canonicalUrl, robots, ogType, ogImage, ogSiteName, jsonLdSerialized]);
}
