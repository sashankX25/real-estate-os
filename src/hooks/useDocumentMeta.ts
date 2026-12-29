import { useEffect } from 'react';

interface DocumentMetaOptions {
  readonly title: string;
  readonly description?: string;
}

/** Updates document title and meta description cleanly per route/microsite. */
export function useDocumentMeta({ title, description }: DocumentMetaOptions): void {
  useEffect(() => {
    document.title = title;
    if (!description) return;

    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = description;
  }, [title, description]);
}
