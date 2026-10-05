/**
 * Material 3 motion (§42).
 *
 * The spec's own durations, kept short and un-bouncy. Anything longer than 400ms
 * in this app would make logging a set feel sluggish.
 */
export const motion = {
  /** Small, utilitarian: state changes on a control. */
  short: 100,
  /** Default for most transitions. */
  medium: 200,
  /** Bottom sheets and dialogs. */
  long: 300,
  /** Emphasis: full-screen route change. */
  emphasized: 400,
} as const;

/** iOS-style easing is wrong here; these are Android's decelerate/standard curves. */
export const easing = {
  standard: (t: number) => 1 - Math.pow(1 - t, 3),
  decelerate: (t: number) => 1 - Math.pow(1 - t, 2),
  accelerate: (t: number) => t * t,
} as const;

/** M3 corner radii. */
export const shape = {
  extraSmall: 4,
  small: 8,
  medium: 12,
  large: 16,
  extraLarge: 28,
  full: 999,
} as const;

/** M3 elevation. Tonal surface change carries the level; shadow is a light touch. */
export const elevation = {
  level0: 0,
  level1: 1,
  level2: 3,
  level3: 6,
  level4: 8,
  level5: 12,
} as const;
