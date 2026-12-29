import {
  artworkBlobKeyForProject,
  dataUrlToBlob,
  deleteArtworkBlob,
  getArtworkBlob,
  putArtworkBlob,
  validateAndMeasureArtworkBlob,
} from './artworkStore';
import type {
  ConnectivityArtwork,
  ConnectivityDestination,
  ConnectivityRoute,
  ConnectivityStudioDocument,
} from '@/types';

/**
 * Planned Supabase table identifiers for Connectivity Map Studio persistence.
 */
export const CONNECTIVITY_SUPABASE_TABLES = {
  maps: 'connectivity_maps',
  destinations: 'connectivity_destinations',
  routes: 'connectivity_routes',
} as const;

const STORAGE_PREFIX = 'reos.connectivity.v1';

function keysForProject(projectId: string) {
  return {
    artwork: `${STORAGE_PREFIX}.${projectId}.artwork`,
    destinations: `${STORAGE_PREFIX}.${projectId}.destinations`,
    routes: `${STORAGE_PREFIX}.${projectId}.routes`,
  };
}

export interface StorageWriteResult {
  readonly ok: boolean;
  readonly error?: string;
}

/**
 * Strips inline `data:` and ephemeral `blob:` URLs before persisting metadata to localStorage.
 * Actual binary artwork is stored exclusively as a Blob inside IndexedDB.
 */
export function stripInlineImageUrl(artwork: ConnectivityArtwork): ConnectivityArtwork {
  if (!artwork.imageUrl) return artwork;
  if (artwork.imageUrl.startsWith('data:') || artwork.imageUrl.startsWith('blob:')) {
    const { imageUrl: _omitted, ...rest } = artwork;
    return rest;
  }
  return artwork;
}

function safeWrite(key: string, value: unknown): StorageWriteResult {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (err) {
    const isQuota = err instanceof DOMException && err.name === 'QuotaExceededError';
    return {
      ok: false,
      error: isQuota
        ? 'Browser localStorage quota exceeded. Export JSON to back up your changes.'
        : 'Unable to save metadata to local browser storage.',
    };
  }
}

function safeReadRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function restoreRaw(key: string, previous: string | null): void {
  try {
    if (previous === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, previous);
    }
  } catch {
    // Best-effort rollback only.
  }
}

function safeRead<T>(key: string): T | null {
  try {
    const raw = safeReadRaw(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function saveArtworkLocal(projectId: string, artwork: ConnectivityArtwork): StorageWriteResult {
  return safeWrite(keysForProject(projectId).artwork, stripInlineImageUrl(artwork));
}

export function saveDestinationsLocal(
  projectId: string,
  destinations: readonly ConnectivityDestination[],
): StorageWriteResult {
  return safeWrite(keysForProject(projectId).destinations, destinations);
}

export function saveRoutesLocal(
  projectId: string,
  routes: readonly ConnectivityRoute[],
): StorageWriteResult {
  return safeWrite(keysForProject(projectId).routes, routes);
}

export function saveStudioDocumentLocal(doc: ConnectivityStudioDocument): StorageWriteResult {
  const pid = doc.artwork.projectId;
  const keys = keysForProject(pid);
  const prevArtwork = safeReadRaw(keys.artwork);
  const prevDestinations = safeReadRaw(keys.destinations);
  const prevRoutes = safeReadRaw(keys.routes);

  const r1 = saveArtworkLocal(pid, doc.artwork);
  if (!r1.ok) return r1;

  const r2 = saveDestinationsLocal(pid, doc.destinations);
  if (!r2.ok) {
    restoreRaw(keys.artwork, prevArtwork);
    return r2;
  }

  const r3 = saveRoutesLocal(pid, doc.routes);
  if (!r3.ok) {
    restoreRaw(keys.artwork, prevArtwork);
    restoreRaw(keys.destinations, prevDestinations);
    restoreRaw(keys.routes, prevRoutes);
    return r3;
  }

  return { ok: true };
}

/**
 * Persists a binary artwork Blob into IndexedDB first, then commits metadata (without Base64)
 * into localStorage. If metadata persistence fails, rolls back the IndexedDB Blob.
 */
export async function saveArtworkWithBlob(
  projectId: string,
  artwork: ConnectivityArtwork,
  blob: Blob,
): Promise<{ ok: true; persistedArtwork: ConnectivityArtwork } | { ok: false; error: string }> {
  const blobKey = artworkBlobKeyForProject(projectId);
  const prevBlob = await getArtworkBlob(blobKey);

  const blobWrite = await putArtworkBlob(blobKey, blob, artwork.name);
  if (!blobWrite.ok) return blobWrite;

  const persistedArtwork: ConnectivityArtwork = stripInlineImageUrl({
    ...artwork,
    artworkBlobKey: blobKey,
    fileSizeBytes: blob.size,
    isDemoData: false,
  });

  const metaWrite = saveArtworkLocal(projectId, persistedArtwork);
  if (!metaWrite.ok) {
    if (prevBlob) {
      await putArtworkBlob(blobKey, prevBlob);
    } else {
      await deleteArtworkBlob(blobKey);
    }
    return { ok: false, error: metaWrite.error ?? 'Failed to save artwork metadata.' };
  }

  return { ok: true, persistedArtwork };
}

/**
 * Removes any custom IndexedDB artwork Blob after committing clean demo artwork metadata.
 */
export async function clearArtworkBlobAndSaveMeta(
  projectId: string,
  artwork: ConnectivityArtwork,
): Promise<{ ok: true; persistedArtwork: ConnectivityArtwork } | { ok: false; error: string }> {
  const { artworkBlobKey: _removedKey, fileSizeBytes: _removedSize, ...clean } =
    stripInlineImageUrl(artwork);
  const metaWrite = saveArtworkLocal(projectId, clean);
  if (!metaWrite.ok) {
    return { ok: false, error: metaWrite.error ?? 'Failed to update artwork metadata.' };
  }
  await deleteArtworkBlob(artworkBlobKeyForProject(projectId));
  return { ok: true, persistedArtwork: clean };
}

export type StudioBlobCommit =
  | { readonly kind: 'keep' }
  | { readonly kind: 'set'; readonly blob: Blob }
  | { readonly kind: 'clear' };

/**
 * Saves artwork Blob (when changed) alongside separately persisted metadata, destinations,
 * and routes. Rolls back both IndexedDB and localStorage on any error.
 */
export async function saveStudioDocumentConsistent(
  doc: ConnectivityStudioDocument,
  blobCommit: StudioBlobCommit,
): Promise<{ ok: true; persistedArtwork: ConnectivityArtwork } | { ok: false; error: string }> {
  const pid = doc.artwork.projectId;
  const blobKey = artworkBlobKeyForProject(pid);
  const keys = keysForProject(pid);
  const prevArtwork = safeReadRaw(keys.artwork);
  const prevDestinations = safeReadRaw(keys.destinations);
  const prevRoutes = safeReadRaw(keys.routes);
  const prevBlob = blobCommit.kind === 'set' ? await getArtworkBlob(blobKey) : null;

  let persistedArtwork: ConnectivityArtwork = stripInlineImageUrl(doc.artwork);
  if (blobCommit.kind === 'set') {
    const blobWrite = await putArtworkBlob(blobKey, blobCommit.blob, doc.artwork.name);
    if (!blobWrite.ok) return blobWrite;
    persistedArtwork = stripInlineImageUrl({
      ...doc.artwork,
      artworkBlobKey: blobKey,
      fileSizeBytes: blobCommit.blob.size,
      isDemoData: false,
    });
  } else if (blobCommit.kind === 'clear') {
    const { artworkBlobKey: _k, fileSizeBytes: _s, ...clean } = stripInlineImageUrl(doc.artwork);
    persistedArtwork = clean;
  }

  const localRes = saveStudioDocumentLocal({
    ...doc,
    artwork: persistedArtwork,
  });
  if (!localRes.ok) {
    restoreRaw(keys.artwork, prevArtwork);
    restoreRaw(keys.destinations, prevDestinations);
    restoreRaw(keys.routes, prevRoutes);
    if (blobCommit.kind === 'set') {
      if (prevBlob) {
        await putArtworkBlob(blobKey, prevBlob);
      } else {
        await deleteArtworkBlob(blobKey);
      }
    }
    return { ok: false, error: localRes.error ?? 'Failed to persist Studio document.' };
  }

  if (blobCommit.kind === 'clear') {
    await deleteArtworkBlob(blobKey);
  }

  return { ok: true, persistedArtwork };
}

export interface HydratedArtworkResult {
  readonly blob: Blob | null;
  readonly objectUrl: string | null;
  readonly artwork: ConnectivityArtwork;
  readonly missingBlob: boolean;
  readonly migratedLegacyBase64: boolean;
}

/**
 * Hydrates an artwork Blob from IndexedDB (creating a runtime object URL).
 * Also transparently migrates any legacy Base64 `data:` artwork stored in localStorage.
 */
export async function hydrateArtworkFromStorage(
  artwork: ConnectivityArtwork,
  fallbackArtwork: ConnectivityArtwork,
): Promise<HydratedArtworkResult> {
  // 1. Primary path: IndexedDB Blob reference
  if (artwork.artworkBlobKey) {
    const blob = await getArtworkBlob(artwork.artworkBlobKey);
    if (blob) {
      const objectUrl = URL.createObjectURL(blob);
      return {
        blob,
        objectUrl,
        artwork: { ...artwork, imageUrl: objectUrl, fileSizeBytes: blob.size },
        missingBlob: false,
        migratedLegacyBase64: false,
      };
    }
    return {
      blob: null,
      objectUrl: null,
      artwork: {
        ...fallbackArtwork,
        projectLabel: artwork.projectLabel,
        projectPoint: artwork.projectPoint,
        showRegionalInset: artwork.showRegionalInset,
      },
      missingBlob: true,
      migratedLegacyBase64: false,
    };
  }

  // 2. Legacy migration path: Base64 data URL from earlier localStorage version
  if (artwork.imageUrl && artwork.imageUrl.startsWith('data:image/')) {
    try {
      const { blob } = await dataUrlToBlob(artwork.imageUrl);
      const checked = await validateAndMeasureArtworkBlob(blob, artwork.name);
      if (checked.ok) {
        const saved = await saveArtworkWithBlob(
          artwork.projectId,
          {
            ...artwork,
            mimeType: checked.mimeType,
            width: checked.width,
            height: checked.height,
          },
          checked.blob,
        );
        if (saved.ok) {
          const objectUrl = URL.createObjectURL(checked.blob);
          return {
            blob: checked.blob,
            objectUrl,
            artwork: { ...saved.persistedArtwork, imageUrl: objectUrl },
            missingBlob: false,
            migratedLegacyBase64: true,
          };
        }
      }
    } catch {
      // Fall back to demo artwork below if legacy payload is malformed.
    }
    return {
      blob: null,
      objectUrl: null,
      artwork: fallbackArtwork,
      missingBlob: true,
      migratedLegacyBase64: false,
    };
  }

  return {
    blob: null,
    objectUrl: null,
    artwork,
    missingBlob: false,
    migratedLegacyBase64: false,
  };
}

export function loadStudioDocumentLocal(
  projectId: string,
  fallback: ConnectivityStudioDocument,
): ConnectivityStudioDocument {
  if (typeof window === 'undefined') return fallback;
  const keys = keysForProject(projectId);
  const artwork = safeRead<ConnectivityArtwork>(keys.artwork);
  const destinations = safeRead<ConnectivityDestination[]>(keys.destinations);
  const routes = safeRead<ConnectivityRoute[]>(keys.routes);

  return {
    version: fallback.version,
    artwork: artwork && artwork.projectId === projectId ? artwork : fallback.artwork,
    destinations: Array.isArray(destinations) ? destinations : fallback.destinations,
    routes: Array.isArray(routes) ? routes : fallback.routes,
  };
}

export function clearStudioDocumentLocal(projectId: string): void {
  if (typeof window === 'undefined') return;
  const keys = keysForProject(projectId);
  window.localStorage.removeItem(keys.artwork);
  window.localStorage.removeItem(keys.destinations);
  window.localStorage.removeItem(keys.routes);
}

export async function clearStudioDocumentAll(projectId: string): Promise<void> {
  clearStudioDocumentLocal(projectId);
  await deleteArtworkBlob(artworkBlobKeyForProject(projectId));
}

/**
 * Validates whether a parsed JSON payload is a well-formed ConnectivityStudioDocument.
 */
export function validateStudioImport(
  raw: unknown,
): { doc?: ConnectivityStudioDocument; error?: string } {
  if (!raw || typeof raw !== 'object') {
    return { error: 'Expected a JSON object containing artwork, destinations, and routes.' };
  }
  const obj = raw as Record<string, unknown>;
  if (!obj.artwork || typeof obj.artwork !== 'object') {
    return { error: 'Missing "artwork" object in imported JSON.' };
  }
  if (!Array.isArray(obj.destinations)) {
    return { error: 'Missing "destinations" array in imported JSON.' };
  }
  if (!Array.isArray(obj.routes)) {
    return { error: 'Missing "routes" array in imported JSON.' };
  }
  const art = obj.artwork as Record<string, unknown>;
  if (typeof art.projectId !== 'string' || !art.projectPoint || typeof art.projectPoint !== 'object') {
    return { error: 'Artwork must include "projectId" and normalized "projectPoint".' };
  }
  if (typeof art.imageUrl === 'string' && art.imageUrl.startsWith('blob:')) {
    return { error: 'Imported JSON contains a temporary blob: URL that cannot be restored across sessions.' };
  }

  for (let i = 0; i < obj.destinations.length; i++) {
    const d = obj.destinations[i] as Record<string, unknown>;
    const pos = d?.position as Record<string, unknown> | undefined;
    if (!d || typeof d.id !== 'string' || typeof d.name !== 'string' || !pos || typeof pos.x !== 'number' || typeof pos.y !== 'number') {
      return { error: `Destination at index ${i} is missing valid id, name, or normalized position.` };
    }
    if (pos.x < 0 || pos.x > 1 || pos.y < 0 || pos.y > 1) {
      return { error: `Destination "${d.name}" position must stay within 0..1.` };
    }
  }

  for (let i = 0; i < obj.routes.length; i++) {
    const r = obj.routes[i] as Record<string, unknown>;
    if (!r || typeof r.id !== 'string' || !Array.isArray(r.waypoints)) {
      return { error: `Route at index ${i} must include id and waypoints array.` };
    }
    for (let j = 0; j < r.waypoints.length; j++) {
      const wp = r.waypoints[j] as Record<string, unknown>;
      if (!wp || typeof wp.x !== 'number' || typeof wp.y !== 'number' || wp.x < 0 || wp.x > 1 || wp.y < 0 || wp.y > 1) {
        return { error: `Route "${String(r.name ?? r.id)}" waypoint ${j} must be normalized within 0..1.` };
      }
    }
  }

  return { doc: raw as ConnectivityStudioDocument };
}
