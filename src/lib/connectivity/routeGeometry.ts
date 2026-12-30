import type { RouteSmoothingMode, SchematicPoint } from '@/types';

export interface PixelPoint {
  readonly x: number;
  readonly y: number;
}

export interface RouteBounds {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

export function clampNormalized(value: number, min = 0.01, max = 0.99): number {
  return Math.min(max, Math.max(min, value));
}

export function roundNormalized(value: number): number {
  return Math.round(clampNormalized(value) * 10000) / 10000;
}

export function toPixelPoint(point: SchematicPoint, width: number, height: number): PixelPoint {
  return { x: point.x * width, y: point.y * height };
}

export interface CubicSegment {
  readonly p0: PixelPoint;
  readonly c1: PixelPoint;
  readonly c2: PixelPoint;
  readonly p1: PixelPoint;
}

export interface RouteTurnDiagnostics {
  readonly acuteTurnCount: number;
  readonly hairpinCount: number;
  readonly clampedTurnCount: number;
  readonly minAngleDeg: number | null;
  readonly isTwoPointStraight: boolean;
}

/** Deduplicates consecutive near-coincident points while keeping start and end fixed. */
function deduplicatePixelPoints(points: readonly PixelPoint[], eps = 1e-3): PixelPoint[] {
  if (points.length <= 2) return [...points];
  const result: PixelPoint[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const prev = result[result.length - 1];
    if (Math.hypot(points[i].x - prev.x, points[i].y - prev.y) >= eps) {
      result.push(points[i]);
    }
  }
  const last = points[points.length - 1];
  const prev = result[result.length - 1];
  if (Math.hypot(last.x - prev.x, last.y - prev.y) >= eps) {
    result.push(last);
  } else if (result.length > 1) {
    result[result.length - 1] = last;
  }
  return result;
}

function interiorAngleRad(prev: PixelPoint, curr: PixelPoint, next: PixelPoint): number {
  const v1x = prev.x - curr.x;
  const v1y = prev.y - curr.y;
  const v2x = next.x - curr.x;
  const v2y = next.y - curr.y;
  const len1 = Math.hypot(v1x, v1y);
  const len2 = Math.hypot(v2x, v2y);
  if (len1 < 1e-4 || len2 < 1e-4) return Math.PI;
  const dot = Math.min(1, Math.max(-1, (v1x / len1) * (v2x / len2) + (v1y / len1) * (v2y / len2)));
  return Math.acos(dot);
}

/**
 * Computes interior turn angles and spline clamping diagnostics for a waypoint sequence.
 * Helps the Route Editor identify acute turns (< 90°), hairpins (< 35°), and 2-point straight routes.
 */
export function getRouteTurnDiagnostics(
  waypoints: readonly SchematicPoint[],
  width: number,
  height: number,
): RouteTurnDiagnostics {
  const pts = deduplicatePixelPoints(waypoints.map((p) => toPixelPoint(p, width, height)));
  if (pts.length === 2) {
    return {
      acuteTurnCount: 0,
      hairpinCount: 0,
      clampedTurnCount: 0,
      minAngleDeg: null,
      isTwoPointStraight: true,
    };
  }
  if (pts.length < 3) {
    return {
      acuteTurnCount: 0,
      hairpinCount: 0,
      clampedTurnCount: 0,
      minAngleDeg: null,
      isTwoPointStraight: false,
    };
  }

  let acuteTurnCount = 0;
  let hairpinCount = 0;
  let clampedTurnCount = 0;
  let minAngleDeg: number | null = null;

  for (let i = 1; i < pts.length - 1; i++) {
    const theta = interiorAngleRad(pts[i - 1], pts[i], pts[i + 1]);
    const angleDeg = (theta * 180) / Math.PI;
    if (angleDeg < 90) {
      acuteTurnCount += 1;
      clampedTurnCount += 1;
    }
    if (angleDeg < 35) {
      hairpinCount += 1;
    }
    if (minAngleDeg === null || angleDeg < minAngleDeg) {
      minAngleDeg = Math.round(angleDeg);
    }
  }

  return {
    acuteTurnCount,
    hairpinCount,
    clampedTurnCount,
    minAngleDeg,
    isTwoPointStraight: false,
  };
}

/**
 * Clamps a cubic Bezier handle vector length while preserving its unit direction
 * so C1 continuity across adjacent anchors is retained.
 */
function clampHandleVector(vx: number, vy: number, maxLen: number): PixelPoint {
  const len = Math.hypot(vx, vy);
  if (len <= maxLen || len < 1e-6) return { x: vx, y: vy };
  const s = maxLen / len;
  return { x: vx * s, y: vy * s };
}

/**
 * Computes C1-continuous centripetal Catmull-Rom (alpha = 0.5) cubic Bezier segments
 * that pass through every waypoint anchor while keeping start and end points fixed.
 *
 * Overshoot and loop prevention:
 * 1. Centripetal knot spacing (dt = sqrt(distance)) suppresses cusps and loops.
 * 2. Acute turns (< 90°) and hairpins (< 35°) attenuate tangent magnitude equally on
 *    both sides of the shared anchor (preserving smooth C1 direction).
 * 3. Handle lengths are clamped against the current and adjacent segment lengths.
 */
export function buildRouteSplineSegments(
  waypoints: readonly SchematicPoint[],
  smoothing: RouteSmoothingMode,
  width: number,
  height: number,
  smoothingScale = 1,
): CubicSegment[] {
  const pts = deduplicatePixelPoints(waypoints.map((p) => toPixelPoint(p, width, height)));
  const n = pts.length;
  if (n < 2) return [];

  const scale = Math.min(1, Math.max(0, Number.isFinite(smoothingScale) ? smoothingScale : 1));
  const isStraight = n === 2 || smoothing === 'sharp' || scale <= 0;

  if (isStraight) {
    const segs: CubicSegment[] = [];
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      segs.push({
        p0,
        c1: { x: p0.x + (p1.x - p0.x) / 3, y: p0.y + (p1.y - p0.y) / 3 },
        c2: { x: p0.x + ((p1.x - p0.x) * 2) / 3, y: p0.y + ((p1.y - p0.y) * 2) / 3 },
        p1,
      });
    }
    return segs;
  }

  // Balanced gives subtle controlled flow; Smooth gives full centripetal spline flow.
  const baseTension = smoothing === 'balanced' ? 0.56 : 1.0;
  const tension = baseTension * scale;

  // Compute segment lengths and centripetal knot deltas (alpha = 0.5 -> sqrt(length)).
  const segLen: number[] = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    segLen[i] = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
  }

  // Reflected boundary phantom points yield natural chord-aligned endpoint tangents.
  const phantomStart: PixelPoint = {
    x: 2 * pts[0].x - pts[1].x,
    y: 2 * pts[0].y - pts[1].y,
  };
  const phantomEnd: PixelPoint = {
    x: 2 * pts[n - 1].x - pts[n - 2].x,
    y: 2 * pts[n - 1].y - pts[n - 2].y,
  };

  const getPt = (idx: number): PixelPoint => {
    if (idx < 0) return phantomStart;
    if (idx >= n) return phantomEnd;
    return pts[idx];
  };

  // Compute unit-time velocity (tangent direction & natural centripetal magnitude) per anchor
  // and attenuate acute/hairpin vertices symmetrically so incoming and outgoing directions match (C1).
  const vertexVelocity: PixelPoint[] = new Array(n);
  const vertexAngleFactor: number[] = new Array(n);

  for (let i = 0; i < n; i++) {
    const pPrev = getPt(i - 1);
    const pCurr = getPt(i);
    const pNext = getPt(i + 1);

    const dtPrev = Math.max(1e-4, Math.sqrt(Math.hypot(pCurr.x - pPrev.x, pCurr.y - pPrev.y)));
    const dtNext = Math.max(1e-4, Math.sqrt(Math.hypot(pNext.x - pCurr.x, pNext.y - pCurr.y)));
    const dtSum = dtPrev + dtNext;

    // Non-uniform centripetal Catmull-Rom derivative at pCurr (Barry–Goldman formulation).
    const vx =
      (pCurr.x - pPrev.x) / dtPrev -
      (pNext.x - pPrev.x) / dtSum +
      (pNext.x - pCurr.x) / dtNext;
    const vy =
      (pCurr.y - pPrev.y) / dtPrev -
      (pNext.y - pPrev.y) / dtSum +
      (pNext.y - pCurr.y) / dtNext;

    if (i === 0 || i === n - 1) {
      vertexAngleFactor[i] = 1;
      vertexVelocity[i] = { x: vx, y: vy };
    } else {
      const theta = interiorAngleRad(pPrev, pCurr, pNext);
      const angleDeg = (theta * 180) / Math.PI;
      // Full flow at right/obtuse turns (>= 90°); progressively tighten acute bends and hairpins.
      let factor = 1;
      if (angleDeg < 90) {
        const normalized = Math.sin(theta / 2) / Math.SQRT1_2; // 0 at 0°, 1 at 90°
        factor = angleDeg < 35 ? Math.max(0.12, normalized * 0.65) : 0.25 + 0.75 * normalized;
      }
      vertexAngleFactor[i] = factor;
      vertexVelocity[i] = { x: vx * factor, y: vy * factor };
    }
  }

  const segments: CubicSegment[] = [];

  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const len = segLen[i];
    const dt = Math.max(1e-4, Math.sqrt(len));

    // Cubic Hermite -> Cubic Bezier: C1 = P0 + (tension / 3) * (v0 * dt), C2 = P1 - (tension / 3) * (v1 * dt)
    const rawH1x = (vertexVelocity[i].x * dt * tension) / 3;
    const rawH1y = (vertexVelocity[i].y * dt * tension) / 3;
    const rawH2x = (-vertexVelocity[i + 1].x * dt * tension) / 3;
    const rawH2y = (-vertexVelocity[i + 1].y * dt * tension) / 3;

    // Clamp handle lengths against current and adjacent segment lengths to prevent overshoot/loops.
    const prevAdjLen = i > 0 ? segLen[i - 1] : len;
    const nextAdjLen = i < n - 2 ? segLen[i + 1] : len;
    const maxH1 = Math.min(len * 0.42, Math.max(len * 0.18, prevAdjLen * 0.45));
    const maxH2 = Math.min(len * 0.42, Math.max(len * 0.18, nextAdjLen * 0.45));

    // For extreme hairpins, further tighten handles strictly proportional to angle.
    const tightCap1 = vertexAngleFactor[i] < 0.45 ? maxH1 * 0.65 : maxH1;
    const tightCap2 = vertexAngleFactor[i + 1] < 0.45 ? maxH2 * 0.65 : maxH2;

    const h1 = clampHandleVector(rawH1x, rawH1y, tightCap1);
    const h2 = clampHandleVector(rawH2x, rawH2y, tightCap2);

    segments.push({
      p0,
      c1: { x: p0.x + h1.x, y: p0.y + h1.y },
      c2: { x: p1.x + h2.x, y: p1.y + h2.y },
      p1,
    });
  }

  return segments;
}

/**
 * Builds a gentle offset midpoint anchor for converting a straight 2-point route
 * into a curved 3-point route that users can drag freely.
 */
export function createOffsetMidpoint(
  start: SchematicPoint,
  end: SchematicPoint,
  offsetFraction = 0.12,
): SchematicPoint {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy);
  const midX = (start.x + end.x) / 2;
  const midY = (start.y + end.y) / 2;
  if (len < 1e-4) {
    return { x: roundNormalized(midX), y: roundNormalized(midY) };
  }
  const offset = Math.min(0.12, Math.max(0.03, len * offsetFraction));
  // Perpendicular unit normal (choose upward/leftward aesthetic bow)
  const nx = -dy / len;
  const ny = dx / len;
  return {
    x: roundNormalized(midX + nx * offset),
    y: roundNormalized(midY + ny * offset),
  };
}

/**
 * Generates an SVG path `d` string from normalized waypoints.
 *
 * This is strictly visual schematic styling — never exact road geometry or geographic distance.
 *
 * - Sharp (0): exact straight polyline segments through every waypoint.
 * - Balanced: continuous centripetal Catmull-Rom cubic Bezier spline (controlled subtle curvature).
 * - Smooth: continuous centripetal Catmull-Rom cubic Bezier spline (visibly flowing curves).
 * - Two-point routes stay straight (insufficient anchor information to infer curvature).
 *
 * Every curved path passes directly through its waypoint anchors with fixed start and end points.
 */
export function buildRouteSvgPath(
  waypoints: readonly SchematicPoint[],
  smoothing: RouteSmoothingMode,
  width: number,
  height: number,
  smoothingScale = 1,
): string {
  if (waypoints.length === 0) return '';
  const pts = deduplicatePixelPoints(waypoints.map((p) => toPixelPoint(p, width, height)));
  if (pts.length === 1) {
    return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  }

  const scale = Math.min(1, Math.max(0, Number.isFinite(smoothingScale) ? smoothingScale : 1));
  if (pts.length === 2 || smoothing === 'sharp' || scale <= 0) {
    return pts
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
  }

  const segments = buildRouteSplineSegments(waypoints, smoothing, width, height, scale);
  if (segments.length === 0) return '';

  const commands: string[] = [`M ${segments[0].p0.x.toFixed(1)} ${segments[0].p0.y.toFixed(1)}`];
  for (const seg of segments) {
    commands.push(
      `C ${seg.c1.x.toFixed(1)} ${seg.c1.y.toFixed(1)} ${seg.c2.x.toFixed(1)} ${seg.c2.y.toFixed(1)} ${seg.p1.x.toFixed(1)} ${seg.p1.y.toFixed(1)}`,
    );
  }
  return commands.join(' ');
}

/**
 * Inserts a new waypoint midway along the segment closest to `point`.
 */
export function findBestInsertIndex(
  waypoints: readonly SchematicPoint[],
  point: SchematicPoint,
): number {
  if (waypoints.length < 2) return waypoints.length;
  let bestIdx = waypoints.length;
  let bestDist = Infinity;

  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq > 0 ? Math.min(1, Math.max(0, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lenSq)) : 0;
    const projX = a.x + t * dx;
    const projY = a.y + t * dy;
    const dist = Math.hypot(point.x - projX, point.y - projY);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i + 1;
    }
  }
  return bestIdx;
}

/**
 * Computes normalized bounding box covering all supplied points.
 * Used purely for camera viewport fitting (never for real-world distance calculations).
 */
export function computeNormalizedBounds(points: readonly SchematicPoint[]): RouteBounds | null {
  if (points.length === 0) return null;
  let minX = 1;
  let minY = 1;
  let maxX = 0;
  let maxY = 0;
  for (const pt of points) {
    if (pt.x < minX) minX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y > maxY) maxY = pt.y;
  }
  return { minX, minY, maxX, maxY };
}

/**
 * Computes a zoom & pan transform that centers and fits a normalized bounding box
 * inside a viewport of size (vpWidth, vpHeight).
 */
export function computeFitViewportTransform(
  bounds: RouteBounds,
  vpWidth: number,
  vpHeight: number,
  paddingFraction = 0.22,
  minZoom = 1,
  maxZoom = 2.8,
): { zoom: number; pan: { x: number; y: number } } {
  if (vpWidth <= 0 || vpHeight <= 0) {
    return { zoom: 1, pan: { x: 0, y: 0 } };
  }

  const bw = Math.max(0.14, bounds.maxX - bounds.minX);
  const bh = Math.max(0.14, bounds.maxY - bounds.minY);
  const scaleX = (1 - paddingFraction) / bw;
  const scaleY = (1 - paddingFraction) / bh;
  const zoom = Math.min(maxZoom, Math.max(minZoom, Math.round(Math.min(scaleX, scaleY) * 100) / 100));

  if (zoom <= 1.02) {
    return { zoom: 1, pan: { x: 0, y: 0 } };
  }

  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;
  const rawPanX = (0.5 - centerX) * vpWidth * zoom;
  const rawPanY = (0.5 - centerY) * vpHeight * zoom;
  const maxPanX = ((zoom - 1) * vpWidth) / 2;
  const maxPanY = ((zoom - 1) * vpHeight) / 2;

  return {
    zoom,
    pan: {
      x: Math.min(maxPanX, Math.max(-maxPanX, rawPanX)),
      y: Math.min(maxPanY, Math.max(-maxPanY, rawPanY)),
    },
  };
}
