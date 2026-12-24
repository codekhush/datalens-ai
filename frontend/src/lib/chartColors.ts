/**
 * Chart colours (dark mode), validated against our panel surface #111113:
 * lightness band, chroma, colour-blind (CVD) separation and 3:1 contrast all pass.
 *
 * Categorical series colours are assigned in this FIXED order and follow the
 * entity (e.g. the company), never its rank — so filtering never repaints lines.
 */
export const SERIES_COLORS = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263']

/** Colour for an entity, given the full sorted list of entities. */
export const seriesColor = (all: string[], name: string) => SERIES_COLORS[Math.max(0, all.indexOf(name)) % SERIES_COLORS.length]

export const CHART = {
  grid: '#27272a',
  axisText: '#a1a1aa',
  surface: '#111113',
  cursor: '#52525b',
  label: '#d4d4d8',
}
