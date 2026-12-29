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

function safeWrite(key: string, value: unknown): StorageWriteResult {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (err) {
    const isQuota = err instanceof DOMException && err.name === 'QuotaExceededError';
    return {
      ok: false,
      error: isQuota
        ? 'Browser storage quota exceeded. Use a smaller image or export JSON instead.'
        : 'Unable to save to local browser storage.',
    };
  }
}

function safeRead<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function saveArtworkLocal(projectId: string, artwork: ConnectivityArtwork): StorageWriteResult {
  return safeWrite(keysForProject(projectId).artwork, artwork);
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
  const r1 = saveArtworkLocal(pid, doc.artwork);
  if (!r1.ok) return r1;
  const r2 = saveDestinationsLocal(pid, doc.destinations);
  if (!r2.ok) return r2;
  return saveRoutesLocal(pid, doc.routes);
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
