export { ARCHITECTURE_CHECKLIST, FOUNDATION_SWATCHES, PLOT_STATUS_TOKENS } from './platform';
export type { FoundationCheckItem, FoundationSwatch } from './platform';
export {
  CORPORATE_NAV_ITEMS,
  DEMO_ANIMATED_STATS,
  DEMO_COMPANY_PROFILE,
  DEMO_PROJECTS,
  EXPERTISE_ITEMS,
  HERO_CONTENT,
  OVERVIEW_CONTENT,
  SHOWCASE_CONTENT,
} from './corporate';
export type { AnimatedStat, ExpertiseItem, NavItem, ShowcaseHighlight } from './corporate';
export { DEMO_FLAGSHIP_PROJECT, getProjectBySlug, MICROSITE_PROJECTS } from './microsites';
export {
  MARKER_CATEGORIES,
  MARKER_CATEGORY_META,
  MARKER_STATUS_META,
  MEADOWS_INTERACTIVE_MASTERPLAN,
  SYLVAN_GROVE_DEMO_MARKERS,
  SYLVAN_GROVE_INTERACTIVE_MASTERPLAN,
} from './masterplan';
export type { MarkerCategoryStyle } from './masterplan';
export {
  LANDMARK_CATEGORY_META,
  LANDMARK_CATEGORY_ORDER,
  resolveLandmarkPosition,
  resolveRoutePath,
  SCHEMATIC_VIEWBOX,
  studioDocumentToLandmarks,
  studioDocumentToMapConfig,
  SYLVAN_GROVE_CONNECTIVITY_MAP,
  SYLVAN_GROVE_DEMO_ARTWORK,
  SYLVAN_GROVE_DEMO_DESTINATIONS,
  SYLVAN_GROVE_DEMO_LANDMARKS,
  SYLVAN_GROVE_DEMO_ROUTES,
  SYLVAN_GROVE_STUDIO_DOCUMENT,
} from './connectivity';
export type { LandmarkCategoryMeta } from './connectivity';
