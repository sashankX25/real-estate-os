/**
 * IndexedDB Blob persistence and validation helpers for Connectivity Map Studio artwork.
 *
 * Binary artwork (PNG/JPG/SVG) lives in IndexedDB as raw `Blob`s so localStorage only
 * ever holds lightweight JSON metadata, destinations, and routes.
 */

export const ARTWORK_UPLOAD_LIMITS = {
  allowedMimeTypes: ['image/png', 'image/jpeg', 'image/svg+xml'] as const,
  maxRasterBytes: 5 * 1024 * 1024, // 5 MB for PNG / JPG
  maxSvgBytes: 2 * 1024 * 1024, // 2 MB for SVG
  maxJsonImportBytes: 15 * 1024 * 1024, // 15 MB for exported Studio JSON with embedded image
  minWidth: 300,
  minHeight: 200,
  maxWidth: 8000,
  maxHeight: 8000,
} as const;

export type AllowedArtworkMime = (typeof ARTWORK_UPLOAD_LIMITS.allowedMimeTypes)[number];

const DB_NAME = 'reos-connectivity-media';
const DB_VERSION = 1;
const STORE_NAME = 'artwork_blobs';

interface StoredArtworkRecord {
  readonly key: string;
  readonly blob: Blob;
  readonly fileName?: string;
  readonly mimeType: string;
  readonly updatedAt: string;
}

export function artworkBlobKeyForProject(projectId: string): string {
  return `connectivity:${projectId}:artwork`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function resolveArtworkMimeType(file: Blob, fileName = ''): AllowedArtworkMime | null {
  const rawType = file.type.toLowerCase();
  if (rawType === 'image/png' || rawType === 'image/jpeg' || rawType === 'image/svg+xml') {
    return rawType;
  }
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  return null;
}

export function validateArtworkFileSize(
  blob: Blob,
  mimeType: AllowedArtworkMime,
): { ok: true } | { ok: false; error: string } {
  if (blob.size <= 0) {
    return { ok: false, error: 'Selected file is empty. Please choose a valid PNG, JPG, or SVG image.' };
  }
  const maxBytes =
    mimeType === 'image/svg+xml'
      ? ARTWORK_UPLOAD_LIMITS.maxSvgBytes
      : ARTWORK_UPLOAD_LIMITS.maxRasterBytes;
  if (blob.size > maxBytes) {
    const typeLabel = mimeType === 'image/svg+xml' ? 'SVG' : 'PNG/JPG';
    return {
      ok: false,
      error: `File is ${formatBytes(blob.size)}. Maximum allowed size for ${typeLabel} artwork is ${formatBytes(maxBytes)}.`,
    };
  }
  return { ok: true };
}

function parseSvgDimensions(svgText: string): { width: number; height: number } | null {
  const openTagMatch = svgText.match(/<svg\b[^>]*>/i);
  if (!openTagMatch) return null;
  const tag = openTagMatch[0];

  const viewBoxMatch = tag.match(/\bviewBox\s*=\s*["']([^"']+)["']/i);
  if (viewBoxMatch) {
    const parts = viewBoxMatch[1].trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && Number.isFinite(parts[2]) && Number.isFinite(parts[3]) && parts[2] > 0 && parts[3] > 0) {
      return { width: Math.round(parts[2]), height: Math.round(parts[3]) };
    }
  }

  const wMatch = tag.match(/\bwidth\s*=\s*["']([\d.]+)(?:px)?["']/i);
  const hMatch = tag.match(/\bheight\s*=\s*["']([\d.]+)(?:px)?["']/i);
  if (wMatch && hMatch) {
    const w = Number(wMatch[1]);
    const h = Number(hMatch[1]);
    if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
      return { width: Math.round(w), height: Math.round(h) };
    }
  }
  return null;
}

export async function validateAndMeasureArtworkBlob(
  blob: Blob,
  fileName = '',
): Promise<
  | { ok: true; blob: Blob; mimeType: AllowedArtworkMime; width: number; height: number }
  | { ok: false; error: string }
> {
  const mimeType = resolveArtworkMimeType(blob, fileName);
  if (!mimeType) {
    return {
      ok: false,
      error: 'Unsupported file type. Please upload PNG, JPG, or SVG artwork.',
    };
  }

  const sizeCheck = validateArtworkFileSize(blob, mimeType);
  if (!sizeCheck.ok) return sizeCheck;

  let svgFallbackDims: { width: number; height: number } | null = null;
  if (mimeType === 'image/svg+xml') {
    const text = await blob.text();
    if (!/<svg\b/i.test(text) || !/<\/svg>/i.test(text)) {
      return {
        ok: false,
        error: 'Invalid SVG file: missing <svg> root element.',
      };
    }
    svgFallbackDims = parseSvgDimensions(text);
  }

  const normalizedBlob = blob.type === mimeType ? blob : new Blob([blob], { type: mimeType });
  const tempUrl = URL.createObjectURL(normalizedBlob);
  try {
    const decoded = await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new window.Image();
      img.onload = () => {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      };
      img.onerror = () => {
        reject(new Error('Could not decode image file. Verify the file is not corrupted.'));
      };
      img.src = tempUrl;
    });

    const width =
      mimeType === 'image/svg+xml' && svgFallbackDims && (decoded.width === 0 || (decoded.width === 300 && decoded.height === 150))
        ? svgFallbackDims.width
        : decoded.width || svgFallbackDims?.width || 0;
    const height =
      mimeType === 'image/svg+xml' && svgFallbackDims && (decoded.height === 0 || (decoded.width === 300 && decoded.height === 150))
        ? svgFallbackDims.height
        : decoded.height || svgFallbackDims?.height || 0;

    if (width <= 0 || height <= 0) {
      return {
        ok: false,
        error: 'Unable to determine artwork dimensions. Add explicit width/height or viewBox attributes for SVG.',
      };
    }

    if (width < ARTWORK_UPLOAD_LIMITS.minWidth || height < ARTWORK_UPLOAD_LIMITS.minHeight) {
      return {
        ok: false,
        error: `Artwork is too small (${width}×${height} px). Minimum required dimensions are ${ARTWORK_UPLOAD_LIMITS.minWidth}×${ARTWORK_UPLOAD_LIMITS.minHeight} px.`,
      };
    }

    if (width > ARTWORK_UPLOAD_LIMITS.maxWidth || height > ARTWORK_UPLOAD_LIMITS.maxHeight) {
      return {
        ok: false,
        error: `Artwork is too large (${width}×${height} px). Maximum supported dimensions are ${ARTWORK_UPLOAD_LIMITS.maxWidth}×${ARTWORK_UPLOAD_LIMITS.maxHeight} px.`,
      };
    }

    return { ok: true, blob: normalizedBlob, mimeType, width, height };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to read uploaded artwork.',
    };
  } finally {
    URL.revokeObjectURL(tempUrl);
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode artwork for JSON export.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read artwork blob for export.'));
    reader.readAsDataURL(blob);
  });
}

export async function dataUrlToBlob(dataUrl: string): Promise<{ blob: Blob; mimeType: string }> {
  if (!dataUrl.startsWith('data:image/')) {
    throw new Error('Embedded artwork must be a valid image data URL (PNG, JPG, or SVG).');
  }
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) {
    throw new Error('Malformed embedded artwork data URL.');
  }
  const header = dataUrl.slice(5, commaIdx);
  const payload = dataUrl.slice(commaIdx + 1);
  const semiIdx = header.indexOf(';');
  const mimeType = (semiIdx >= 0 ? header.slice(0, semiIdx) : header).toLowerCase();
  const isBase64 = /;base64$/i.test(header);

  if (isBase64) {
    const binary = window.atob(payload);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return { blob: new Blob([bytes], { type: mimeType }), mimeType };
  }

  return { blob: new Blob([decodeURIComponent(payload)], { type: mimeType }), mimeType };
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB is not available in this browser context.'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Unable to open IndexedDB artwork store.'));
  });
}

export async function putArtworkBlob(
  key: string,
  blob: Blob,
  fileName?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  let db: IDBDatabase | null = null;
  try {
    db = await openMediaDb();
    const record: StoredArtworkRecord = {
      key,
      blob,
      fileName,
      mimeType: blob.type || 'application/octet-stream',
      updatedAt: new Date().toISOString(),
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to write artwork blob.'));
      tx.onabort = () => reject(tx.error ?? new Error('Artwork blob transaction aborted.'));
    });
    return { ok: true };
  } catch (err) {
    const isQuota = err instanceof DOMException && err.name === 'QuotaExceededError';
    return {
      ok: false,
      error: isQuota
        ? 'Browser IndexedDB quota exceeded. Remove unused files or upload a smaller image.'
        : 'Unable to store artwork in IndexedDB.',
    };
  } finally {
    db?.close();
  }
}

export async function getArtworkBlob(key: string): Promise<Blob | null> {
  let db: IDBDatabase | null = null;
  try {
    db = await openMediaDb();
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => {
        const result = req.result as StoredArtworkRecord | undefined;
        resolve(result?.blob instanceof Blob ? result.blob : null);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to read artwork blob.'));
    });
  } catch {
    return null;
  } finally {
    db?.close();
  }
}

export async function deleteArtworkBlob(key: string): Promise<void> {
  let db: IDBDatabase | null = null;
  try {
    db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to delete artwork blob.'));
    });
  } catch {
    // Non-fatal cleanup error; metadata remains authoritative.
  } finally {
    db?.close();
  }
}
