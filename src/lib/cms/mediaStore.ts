import { formatBytes } from '@/lib/connectivity/artworkStore';

/**
 * IndexedDB binary media store for Phase 4 CMS Media Library & project documents.
 * Supports PNG, JPG, WEBP, SVG images and PDF documents without storing Base64 in localStorage.
 */

export const CMS_MEDIA_LIMITS = {
  allowedImageMimes: ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'] as const,
  allowedDocMimes: ['application/pdf'] as const,
  maxImageBytes: 5 * 1024 * 1024, // 5 MB
  maxSvgBytes: 2 * 1024 * 1024, // 2 MB
  maxPdfBytes: 10 * 1024 * 1024, // 10 MB
  maxImageDim: 8000,
} as const;

const DB_NAME = 'reos-cms-media';
const DB_VERSION = 1;
const STORE_NAME = 'media_blobs';

interface StoredMediaRecord {
  readonly id: string;
  readonly blob: Blob;
  readonly name: string;
  readonly mimeType: string;
  readonly updatedAt: string;
}

export interface ValidatedMediaResult {
  readonly ok: true;
  readonly blob: Blob;
  readonly mimeType: string;
  readonly kind: 'image' | 'svg' | 'document';
  readonly width?: number;
  readonly height?: number;
}

export function resolveCmsMimeType(file: File): string | null {
  const raw = file.type.toLowerCase();
  if (
    raw === 'image/png' ||
    raw === 'image/jpeg' ||
    raw === 'image/webp' ||
    raw === 'image/svg+xml' ||
    raw === 'application/pdf'
  ) {
    return raw;
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.pdf')) return 'application/pdf';
  return null;
}

function parseSvgDims(text: string): { width?: number; height?: number } {
  const tag = text.match(/<svg\b[^>]*>/i)?.[0] ?? '';
  const vb = tag.match(/\bviewBox\s*=\s*["']([^"']+)["']/i)?.[1];
  if (vb) {
    const parts = vb.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      return { width: Math.round(parts[2]), height: Math.round(parts[3]) };
    }
  }
  const w = Number(tag.match(/\bwidth\s*=\s*["']([\d.]+)(?:px)?["']/i)?.[1] ?? 0);
  const h = Number(tag.match(/\bheight\s*=\s*["']([\d.]+)(?:px)?["']/i)?.[1] ?? 0);
  return w > 0 && h > 0 ? { width: Math.round(w), height: Math.round(h) } : {};
}

export async function validateCmsMediaFile(
  file: File,
): Promise<ValidatedMediaResult | { readonly ok: false; readonly error: string }> {
  const mimeType = resolveCmsMimeType(file);
  if (!mimeType) {
    return {
      ok: false,
      error: 'Unsupported file type. Allowed formats: PNG, JPG, WEBP, SVG, and PDF.',
    };
  }
  if (file.size <= 0) {
    return { ok: false, error: 'Selected file is empty.' };
  }

  const maxBytes =
    mimeType === 'application/pdf'
      ? CMS_MEDIA_LIMITS.maxPdfBytes
      : mimeType === 'image/svg+xml'
        ? CMS_MEDIA_LIMITS.maxSvgBytes
        : CMS_MEDIA_LIMITS.maxImageBytes;

  if (file.size > maxBytes) {
    return {
      ok: false,
      error: `File is ${formatBytes(file.size)}. Maximum allowed for ${mimeType} is ${formatBytes(maxBytes)}.`,
    };
  }

  if (mimeType === 'application/pdf') {
    return { ok: true, blob: file, mimeType, kind: 'document' };
  }

  let svgFallback: { width?: number; height?: number } = {};
  if (mimeType === 'image/svg+xml') {
    const text = await file.text();
    if (!/<svg\b/i.test(text) || !/<\/svg>/i.test(text)) {
      return { ok: false, error: 'Invalid SVG file: missing <svg> root element.' };
    }
    svgFallback = parseSvgDims(text);
  }

  const tempUrl = URL.createObjectURL(file);
  try {
    const dims = await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new window.Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => reject(new Error('Could not decode image file.'));
      img.src = tempUrl;
    });
    const width = mimeType === 'image/svg+xml' && svgFallback.width ? svgFallback.width : dims.width;
    const height = mimeType === 'image/svg+xml' && svgFallback.height ? svgFallback.height : dims.height;

    if (width > CMS_MEDIA_LIMITS.maxImageDim || height > CMS_MEDIA_LIMITS.maxImageDim) {
      return {
        ok: false,
        error: `Image dimensions (${width}×${height} px) exceed ${CMS_MEDIA_LIMITS.maxImageDim} px limit.`,
      };
    }

    return {
      ok: true,
      blob: file.type === mimeType ? file : new Blob([file], { type: mimeType }),
      mimeType,
      kind: mimeType === 'image/svg+xml' ? 'svg' : 'image',
      width: width || undefined,
      height: height || undefined,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to read image.',
    };
  } finally {
    URL.revokeObjectURL(tempUrl);
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Unable to open CMS media IndexedDB.'));
  });
}

export async function putCmsMediaBlob(
  id: string,
  blob: Blob,
  name: string,
  mimeType: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  let db: IDBDatabase | null = null;
  try {
    db = await openDb();
    const record: StoredMediaRecord = {
      id,
      blob,
      name,
      mimeType,
      updatedAt: new Date().toISOString(),
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to write media blob.'));
    });
    return { ok: true };
  } catch (err) {
    const isQuota = err instanceof DOMException && err.name === 'QuotaExceededError';
    return {
      ok: false,
      error: isQuota
        ? 'Browser IndexedDB quota exceeded. Delete unused media files and retry.'
        : 'Unable to persist binary media in IndexedDB.',
    };
  } finally {
    db?.close();
  }
}

export async function getCmsMediaBlob(id: string): Promise<Blob | null> {
  let db: IDBDatabase | null = null;
  try {
    db = await openDb();
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => {
        const rec = req.result as StoredMediaRecord | undefined;
        resolve(rec?.blob instanceof Blob ? rec.blob : null);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to read media blob.'));
    });
  } catch {
    return null;
  } finally {
    db?.close();
  }
}

export async function deleteCmsMediaBlob(id: string): Promise<void> {
  let db: IDBDatabase | null = null;
  try {
    db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to delete media blob.'));
    });
  } catch {
    // Non-fatal cleanup.
  } finally {
    db?.close();
  }
}

export { formatBytes };
