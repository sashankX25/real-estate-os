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

export interface RouteTurnDiagnostics {
  readonly acuteTurnCount: number;
  readonly minAngleDeg: number | null;
}

/**
 * Computes interior turn angles (in degrees) for a waypoint sequence.
 * Helps the Route Editor highlight acute turns (< 90°) that are automatically tightened.
 */
export function getRouteTurnDiagnostics(
  waypoints: readonly SchematicPoint[],
  width: number,
  height: number,
): RouteTurnDiagnostics {
  if (waypoints.length < 3) {
    return { acuteTurnCount: 0, minAngleDeg: null };
  }
  const pts = waypoints.map((p) => toPixelPoint(p, width, height));
  let acuteTurnCount = 0;
  let minAngleDeg: number | null = null;

  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const next = pts[i + 1];
    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    if (len1 < 1e-3 || len2 < 1e-3) continue;

    const dot = (v1x / len1) * (v2x / len2) + (v1y / len1) * (v2y / len2);
    const clampedDot = Math.min(1, Math.max(-1, dot));
    const angleDeg = (Math.acos(clampedDot) * 180) / Math.PI;
    if (angleDeg < 90) acuteTurnCount += 1;
    if (minAngleDeg === null || angleDeg < minAngleDeg) minAngleDeg = Math.round(angleDeg);
  }

  return { acuteTurnCount, minAngleDeg };
}

/**
 * Generates an SVG path `d` string from normalized waypoints using angle-aware,
 * corner-clamped quadratic Bezier rounding.
 *
 * This is strictly visual schematic styling — never exact road geometry or geographic distance.
 *
 * - Sharp (0): exact polyline segments through every waypoint.
 * - Balanced (0.24 * scale): subtle corner fillet capped to <= 36 * scale px.
 * - Smooth (0.38 * scale): fluid corner arc capped to <= 64 * scale px.
 *
 * At acute turns (< 90°), corner trim is scaled down by `sin(theta / 2) / sin(45°)` so
 * hairpins stay anchored near the vertex instead of cutting far across the corner.
 */
export function buildRouteSvgPath(
  waypoints: readonly SchematicPoint[],
  smoothing: RouteSmoothingMode,
  width: number,
  height: number,
  smoothingScale = 1,
): string {
  if (waypoints.length === 0) return '';
  const pts = waypoints.map((p) => toPixelPoint(p, width, height));
  if (pts.length === 1) {
    return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  }
  const scale = Math.min(1, Math.max(0, Number.isFinite(smoothingScale) ? smoothingScale : 1));
  if (pts.length === 2 || smoothing === 'sharp' || scale <= 0) {
    return pts
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
  }

  const ratio = (smoothing === 'balanced' ? 0.24 : 0.38) * scale;
  const maxCornerPx = (smoothing === 'balanced' ? 36 : 64) * scale;

  const commands: string[] = [`M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`];

  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const next = pts[i + 1];

    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const len1 = Math.hypot(v1x, v1y);

    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const len2 = Math.hypot(v2x, v2y);

    if (len1 < 1e-3 || len2 < 1e-3) {
      commands.push(`L ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`);
      continue;
    }

    const u1x = v1x / len1;
    const u1y = v1y / len1;
    const u2x = v2x / len2;
    const u2y = v2y / len2;
    const cosTheta = Math.min(1, Math.max(-1, u1x * u2x + u1y * u2y));
    const theta = Math.acos(cosTheta);

    // Near-collinear or extreme hairpin (< ~5°): emit sharp vertex without wobble
    if (theta < 0.087 || theta > Math.PI - 0.035) {
      commands.push(`L ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`);
      continue;
    }

    // Full rounding for right/obtuse turns (>= 90°); progressively tighter for acute turns (< 90°)
    const angleScale = Math.min(1, Math.sin(theta / 2) / Math.SQRT1_2);
    const trim = Math.min(len1 * ratio, len2 * ratio, maxCornerPx) * angleScale;

    if (trim < 1.5) {
      commands.push(`L ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`);
      continue;
    }

    const startX = curr.x + u1x * trim;
    const startY = curr.y + u1y * trim;
    const endX = curr.x + u2x * trim;
    const endY = curr.y + u2y * trim;

    commands.push(`L ${startX.toFixed(1)} ${startY.toFixed(1)}`);
    commands.push(
      `Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`,
    );
  }

  const last = pts[pts.length - 1];
  commands.push(`L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`);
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
