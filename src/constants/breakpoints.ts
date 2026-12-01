/**
 *
 * Mobile-first names (Tailwind-style): md / lg / xl.
 * Base layout is mobile; these are the min-widths where layout steps up.
 */
const breakpoints = {
  md: 768,
  lg: 1024,
  xl: 1280,
} as const;

/** Ready-to-use media query strings for matchMedia / <picture>. */
export const mediaQueries = {
  /** Below md — phone layout (necessary max-width for JS / picture). */
  untilMd: `(max-width: ${breakpoints.md - 1}px)`,
  mdUp: `(min-width: ${breakpoints.md}px)`,
} as const;
