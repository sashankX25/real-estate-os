/**
 * Shared server-side validation and serialization rules for Connectivity Studio documents,
 * primary `site_location` anchors, ordered custom route waypoints, and public-safe projections.
 */

export const SITE_DRIFT_THRESHOLD = 0.008;

export function isValidPoint(pt) {
  return (
    Boolean(pt) &&
    typeof pt.x === 'number' &&
    typeof pt.y === 'number' &&
    Number.isFinite(pt.x) &&
    Number.isFinite(pt.y) &&
    pt.x >= 0 &&
    pt.x <= 1 &&
    pt.y >= 0 &&
    pt.y <= 1
  );
}

export function roundNorm(val) {
  return Math.round(Math.min(1, Math.max(0, Number(val))) * 10000) / 10000;
}

export function pointDistance(a, b) {
  if (!isValidPoint(a) || !isValidPoint(b)) return 0;
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function normalizeSmoothing(raw) {
  if (raw === 'sharp' || raw === 'balanced' || raw === 'smooth') return raw;
  if (typeof raw === 'string') {
    const low = raw.trim().toLowerCase();
    if (low === 'sharp' || low === 'balanced' || low === 'smooth') return low;
  }
  return 'balanced';
}

export function normalizeSmoothingScale(raw) {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 1;
  return Math.round(Math.min(1, Math.max(0.2, raw)) * 1000) / 1000;
}

/**
 * Normalizes a ConnectivityStudioDocument before saving to PostgreSQL:
 * - Guarantees AT MOST ONE primary `site_location` pin (rejects duplicates).
 * - Creates/identifies `site_location` from `artwork.siteLocationId` or `artwork.projectPoint`
 *   without guessing by destination name.
 * - Flags routes whose start anchor drifts from the site location without silently distorting waypoints.
 */
export function normalizeAndValidateConnectivityDoc(projectId, rawDoc, existingSiteCoords = null) {
  if (!rawDoc || typeof rawDoc !== 'object' || !rawDoc.artwork) {
    return { ok: false, error: 'Missing connectivity artwork payload.' };
  }

  const art = rawDoc.artwork;
  const rawDests = Array.isArray(rawDoc.destinations) ? rawDoc.destinations : [];
  const rawRoutes = Array.isArray(rawDoc.routes) ? rawDoc.routes : [];

  const sitePins = rawDests.filter((d) => d && d.pinType === 'site_location');
  if (sitePins.length > 1) {
    return {
      ok: false,
      error: 'Each project may have only ONE primary Project Site Location pin.',
    };
  }

  let sitePin = sitePins[0] ?? null;
  if (!sitePin && art.siteLocationId) {
    sitePin = rawDests.find((d) => d && d.id === art.siteLocationId) ?? null;
  }

  const needsSiteSelection = Boolean(art.needsSiteSelection && !sitePin);

  if (!sitePin && !needsSiteSelection) {
    if (isValidPoint(art.projectPoint)) {
      sitePin = {
        id: art.siteLocationId || `site-${projectId}`,
        projectId,
        pinType: 'site_location',
        name: art.projectLabel || 'Project Site Location',
        category: 'connectivity',
        icon: 'map-pin',
        position: { x: roundNorm(art.projectPoint.x), y: roundNorm(art.projectPoint.y) },
        description: 'Primary project site location anchor. All destinations and routes originate here.',
        distanceVerified: false,
        isDemoData: Boolean(art.isDemoData),
        updatedAt: new Date().toISOString(),
      };
    } else if (rawDests.length > 0) {
      // Do not guess among external destinations.
      return {
        ok: false,
        error: 'Project Site Location could not be determined. Select the site location pin before saving.',
      };
    }
  }

  const sitePoint =
    sitePin && isValidPoint(sitePin.position)
      ? { x: roundNorm(sitePin.position.x), y: roundNorm(sitePin.position.y) }
      : isValidPoint(art.projectPoint)
        ? { x: roundNorm(art.projectPoint.x), y: roundNorm(art.projectPoint.y) }
        : { x: 0.46, y: 0.52 };

  const now = new Date().toISOString();
  const normalizedSitePin = sitePin
    ? {
        id: String(sitePin.id),
        projectId,
        pinType: 'site_location',
        name: String(sitePin.name || art.projectLabel || 'Project Site Location').trim(),
        category: 'connectivity',
        description:
          typeof sitePin.description === 'string' && sitePin.description.trim()
            ? sitePin.description.trim()
            : 'Primary project site location anchor.',
        icon: typeof sitePin.icon === 'string' ? sitePin.icon : 'map-pin',
        position: sitePoint,
        distanceKm: null,
        driveTimeMinutes: null,
        distanceVerified: false,
        routeId: null,
        isDemoData: Boolean(sitePin.isDemoData ?? art.isDemoData),
        sortOrder: -1,
        updatedAt: now,
      }
    : null;

  const externalDests = [];
  for (let i = 0; i < rawDests.length; i++) {
    const d = rawDests[i];
    if (!d || (normalizedSitePin && d.id === normalizedSitePin.id)) continue;
    if (!d.id || typeof d.name !== 'string' || !isValidPoint(d.position)) {
      return { ok: false, error: `Invalid destination record at index ${i}.` };
    }
    externalDests.push({
      id: String(d.id),
      projectId,
      pinType: 'destination',
      name: d.name.trim(),
      category: String(d.category || 'connectivity'),
      description: typeof d.description === 'string' ? d.description.trim() : null,
      icon: String(d.icon || 'map-pin'),
      position: { x: roundNorm(d.position.x), y: roundNorm(d.position.y) },
      distanceKm:
        typeof d.distanceKm === 'number' && Number.isFinite(d.distanceKm) ? d.distanceKm : null,
      driveTimeMinutes:
        typeof d.driveTimeMinutes === 'number' && Number.isFinite(d.driveTimeMinutes)
          ? Math.round(d.driveTimeMinutes)
          : null,
      distanceVerified: Boolean(d.distanceVerified),
      routeId: typeof d.routeId === 'string' && d.routeId.trim() ? d.routeId.trim() : null,
      isDemoData: Boolean(d.isDemoData),
      sortOrder: i,
      updatedAt: now,
    });
  }

  const siteMoved =
    existingSiteCoords &&
    isValidPoint(existingSiteCoords) &&
    pointDistance(existingSiteCoords, sitePoint) > SITE_DRIFT_THRESHOLD;

  const normalizedRoutes = [];
  for (let i = 0; i < rawRoutes.length; i++) {
    const r = rawRoutes[i];
    if (!r || !r.id || !Array.isArray(r.waypoints)) {
      return { ok: false, error: `Invalid route record at index ${i}.` };
    }
    const cleanWaypoints = [];
    for (let j = 0; j < r.waypoints.length; j++) {
      const wp = r.waypoints[j];
      if (!isValidPoint(wp)) {
        return {
          ok: false,
          error: `Route "${String(r.name || r.id)}" has an invalid waypoint at index ${j}.`,
        };
      }
      cleanWaypoints.push({ x: roundNorm(wp.x), y: roundNorm(wp.y) });
    }
    const cleanPrevWaypoints = Array.isArray(r.previousWaypoints)
      ? r.previousWaypoints
          .filter(isValidPoint)
          .map((wp) => ({ x: roundNorm(wp.x), y: roundNorm(wp.y) }))
      : null;

    const drift =
      cleanWaypoints.length > 0 && normalizedSitePin
        ? Math.round(pointDistance(cleanWaypoints[0], sitePoint) * 10000) / 10000
        : 0;
    const isDrifted = Boolean(normalizedSitePin && cleanWaypoints.length > 0 && drift > SITE_DRIFT_THRESHOLD);
    const linkedDest = r.destinationId
      ? externalDests.find((d) => d.id === r.destinationId)
      : externalDests.find((d) => d.routeId === r.id);

    normalizedRoutes.push({
      id: String(r.id),
      projectId,
      name: String(r.name || `Route ${i + 1}`).trim(),
      destinationId: linkedDest?.id ?? (typeof r.destinationId === 'string' && r.destinationId ? r.destinationId : null),
      originSiteLocationId: normalizedSitePin?.id ?? r.originSiteLocationId ?? null,
      waypoints: cleanWaypoints,
      previousWaypoints: cleanPrevWaypoints && cleanPrevWaypoints.length > 0 ? cleanPrevWaypoints : null,
      needsOriginReview: siteMoved ? isDrifted : Boolean(r.needsOriginReview && isDrifted),
      originDriftDistance: isDrifted ? drift : 0,
      smoothing: normalizeSmoothing(r.smoothing),
      smoothingScale: normalizeSmoothingScale(r.smoothingScale),
      colorToken: r.colorToken === 'forest' || r.colorToken === 'slate' ? r.colorToken : 'copper',
      distanceKm:
        typeof r.distanceKm === 'number' && Number.isFinite(r.distanceKm)
          ? r.distanceKm
          : linkedDest?.distanceKm ?? null,
      driveTimeMinutes:
        typeof r.driveTimeMinutes === 'number' && Number.isFinite(r.driveTimeMinutes)
          ? Math.round(r.driveTimeMinutes)
          : linkedDest?.driveTimeMinutes ?? null,
      published: Boolean(r.published),
      isDemoData: Boolean(r.isDemoData),
      updatedAt: now,
    });
  }

  // Strip ephemeral blob: or inline data: URLs from DB metadata (actual media lives in Supabase Storage).
  const safePublicUrl =
    typeof art.imageUrl === 'string' &&
    !art.imageUrl.startsWith('blob:') &&
    !art.imageUrl.startsWith('data:')
      ? art.imageUrl
      : typeof art.publicUrl === 'string' && art.publicUrl.trim()
        ? art.publicUrl.trim()
        : null;

  const normalizedArtwork = {
    id: String(art.id || `art-${projectId}`),
    projectId,
    name: String(art.name || 'Illustrative Map').trim(),
    storageBucket: typeof art.storageBucket === 'string' ? art.storageBucket : null,
    storagePath: typeof art.storagePath === 'string' ? art.storagePath : null,
    publicUrl: safePublicUrl,
    mimeType: typeof art.mimeType === 'string' ? art.mimeType : null,
    fileSizeBytes: typeof art.fileSizeBytes === 'number' ? art.fileSizeBytes : null,
    width: Math.max(1, Math.round(Number(art.width) || 960)),
    height: Math.max(1, Math.round(Number(art.height) || 600)),
    projectLabel: String(normalizedSitePin?.name || art.projectLabel || 'Project Site Location').trim(),
    siteLocationId: normalizedSitePin?.id ?? null,
    needsSiteSelection,
    projectPoint: sitePoint,
    primaryCorridorLabel: art.primaryCorridorLabel ? String(art.primaryCorridorLabel) : null,
    secondaryCorridorLabel: art.secondaryCorridorLabel ? String(art.secondaryCorridorLabel) : null,
    ringRoadLabel: art.ringRoadLabel ? String(art.ringRoadLabel) : null,
    showRegionalInset: art.showRegionalInset !== false,
    isDemoData: Boolean(art.isDemoData),
    updatedAt: now,
  };

  return {
    ok: true,
    doc: {
      version: 2,
      artwork: normalizedArtwork,
      destinations: normalizedSitePin ? [normalizedSitePin, ...externalDests] : externalDests,
      routes: normalizedRoutes,
      siteLocationId: normalizedSitePin?.id ?? null,
      flaggedRouteCount: normalizedRoutes.filter((r) => r.needsOriginReview).length,
    },
  };
}

/** Converts DB rows back into a clean ConnectivityStudioDocument for both Admin and Public snapshots. */
export function rowsToStudioDocument(mapRow, destRows = [], routeRows = []) {
  if (!mapRow) return null;
  const sortedDests = [...destRows].sort((a, b) => {
    if (a.pin_type === 'site_location' && b.pin_type !== 'site_location') return -1;
    if (b.pin_type === 'site_location' && a.pin_type !== 'site_location') return 1;
    return (a.sort_order ?? 0) - (b.sort_order ?? 0);
  });

  const sitePin = sortedDests.find((d) => d.pin_type === 'site_location');
  return {
    version: 2,
    artwork: {
      id: mapRow.artwork_id,
      projectId: mapRow.project_id,
      name: mapRow.name,
      imageUrl: mapRow.public_url || undefined,
      storageBucket: mapRow.storage_bucket || undefined,
      storagePath: mapRow.storage_path || undefined,
      mimeType: mapRow.mime_type || undefined,
      fileSizeBytes: mapRow.file_size_bytes != null ? Number(mapRow.file_size_bytes) : undefined,
      width: Number(mapRow.width) || 960,
      height: Number(mapRow.height) || 600,
      projectLabel: sitePin?.name || mapRow.project_label,
      siteLocationId: mapRow.site_location_id || sitePin?.id || undefined,
      needsSiteSelection: Boolean(mapRow.needs_site_selection),
      projectPoint: {
        x: sitePin ? Number(sitePin.x) : Number(mapRow.project_point_x),
        y: sitePin ? Number(sitePin.y) : Number(mapRow.project_point_y),
      },
      primaryCorridorLabel: mapRow.primary_corridor_label || undefined,
      secondaryCorridorLabel: mapRow.secondary_corridor_label || undefined,
      ringRoadLabel: mapRow.ring_road_label || undefined,
      showRegionalInset: mapRow.show_regional_inset !== false,
      isDemoData: Boolean(mapRow.is_demo_data),
      updatedAt: mapRow.updated_at,
    },
    destinations: sortedDests.map((d) => ({
      id: d.id,
      projectId: d.project_id,
      pinType: d.pin_type,
      name: d.name,
      category: d.category,
      description: d.description || undefined,
      icon: d.icon,
      position: { x: Number(d.x), y: Number(d.y) },
      distanceKm: d.distance_km != null ? Number(d.distance_km) : undefined,
      driveTimeMinutes: d.drive_time_minutes != null ? Number(d.drive_time_minutes) : undefined,
      distanceVerified: Boolean(d.distance_verified),
      routeId: d.route_id || undefined,
      isDemoData: Boolean(d.is_demo_data),
      updatedAt: d.updated_at,
    })),
    routes: routeRows.map((r) => ({
      id: r.id,
      projectId: r.project_id,
      name: r.name,
      destinationId: r.destination_id || undefined,
      originSiteLocationId: r.origin_site_location_id || sitePin?.id || undefined,
      waypoints: Array.isArray(r.waypoints) ? r.waypoints : [],
      previousWaypoints: Array.isArray(r.previous_waypoints) ? r.previous_waypoints : undefined,
      needsOriginReview: Boolean(r.needs_origin_review),
      originDriftDistance: r.origin_drift_distance != null ? Number(r.origin_drift_distance) : 0,
      smoothing: normalizeSmoothing(r.smoothing),
      smoothingScale: normalizeSmoothingScale(Number(r.smoothing_scale ?? 1)),
      colorToken: r.color_token || 'copper',
      distanceKm: r.distance_km != null ? Number(r.distance_km) : undefined,
      driveTimeMinutes: r.drive_time_minutes != null ? Number(r.drive_time_minutes) : undefined,
      published: Boolean(r.published),
      isDemoData: Boolean(r.is_demo_data),
      updatedAt: r.updated_at,
    })),
  };
}

/**
 * Strips private URLs from protected (`enquiry` / `otp`) documents before emitting any public JSON.
 */
export function sanitizePublicDocuments(docs) {
  if (!Array.isArray(docs)) return [];
  return docs.map((doc) => {
    const isProtected = doc.accessMode === 'enquiry' || doc.accessMode === 'otp';
    if (!isProtected) return doc;
    const { publicUrl: _removedUrl, storagePath: _removedPath, storageBucket: _removedBucket, ...safe } = doc;
    return safe;
  });
}

/**
 * Builds the strictly public-safe project projection served on `/api/public/projects/:slug`.
 * Excludes illustrative demo projects in production unless `ALLOW_DEMO_PUBLIC === '1'`.
 */
export function buildPublicProjectPayload(row) {
  if (!row || !row.published || row.status === 'archived' || !row.published_payload) {
    return null;
  }
  if (row.published_payload.isDemoData === true && process.env.ALLOW_DEMO_PUBLIC !== '1') {
    return null;
  }
  const { sourceReferences: _removedSources, ...base } = row.published_payload;
  const documents = sanitizePublicDocuments(base.documents);
  const registrations = Array.isArray(base.registrations)
    ? base.registrations.map(({ verificationNote: _note, ...safe }) => safe)
    : [];
  return {
    ...base,
    id: row.id,
    slug: row.slug,
    published: true,
    publicationStatus: 'published',
    publishedAt: row.published_at,
    contentVersion: row.content_version,
    updatedAt: row.updated_at,
    registrations,
    documents,
    publishedConnectivity: row.published_connectivity || null,
  };
}

export function buildPublicProjectSummary(row) {
  const full = buildPublicProjectPayload(row);
  if (!full) return null;
  return {
    id: full.id,
    slug: full.slug,
    name: full.name,
    subtitle: full.subtitle,
    summary: full.summary,
    category: full.category,
    status: full.status,
    locationLabel: full.locationLabel,
    startingPriceDisplay: full.startingPriceDisplay,
    totalAreaDisplay: full.totalAreaDisplay,
    heroMedia: full.heroMedia,
    gallery: Array.isArray(full.gallery) ? full.gallery.slice(0, 3) : [],
    featured: full.featured,
    isDemoData: full.isDemoData,
    published: true,
    publishedAt: full.publishedAt,
    contentVersion: full.contentVersion,
    updatedAt: full.updatedAt,
    seo: full.seo,
  };
}

function canonicalizeForDiff(value) {
  if (Array.isArray(value)) {
    return value.map(canonicalizeForDiff);
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value).sort()) {
      const v = value[key];
      if (v === undefined) continue;
      out[key] = canonicalizeForDiff(v);
    }
    return out;
  }
  return value;
}

function normalizeProjectPayloadForDiff(payload) {
  if (!payload || typeof payload !== 'object') return null;
  const {
    updatedAt: _updatedAt,
    publishedAt: _publishedAt,
    contentVersion: _contentVersion,
    published: _published,
    publicationStatus: _publicationStatus,
    hasUnpublishedChanges: _hasUnpublishedChanges,
    publishedConnectivity: _publishedConnectivity,
    sourceReferences: _sourceReferences,
    ...rest
  } = payload;
  if (Array.isArray(rest.documents)) {
    rest.documents = sanitizePublicDocuments(rest.documents);
  }
  return JSON.stringify(canonicalizeForDiff(rest));
}

/**
 * Determines whether a published project has unpublished draft or connectivity changes
 * without producing false positives from volatile timestamps, versions, or stripped doc URLs.
 */
export function computeHasUnpublishedChanges(row, latestConnectivityUpdatedAt = null) {
  if (!row || !row.published) return false;
  if (!row.published_payload) return true;

  const draftNorm = normalizeProjectPayloadForDiff(row.draft_payload);
  const pubNorm = normalizeProjectPayloadForDiff(row.published_payload);
  if (draftNorm !== pubNorm) return true;

  if (latestConnectivityUpdatedAt && row.published_at) {
    const connMs = Date.parse(latestConnectivityUpdatedAt);
    const pubMs = Date.parse(row.published_at);
    if (Number.isFinite(connMs) && Number.isFinite(pubMs) && connMs > pubMs + 1000) {
      return true;
    }
  }

  return false;
}

