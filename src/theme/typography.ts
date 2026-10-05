import {TextStyle} from 'react-native';

/**
 * Material 3 type scale.
 *
 * No `fontFamily` is set anywhere: Android resolves the platform default
 * (Roboto / the OEM system face), which is what "use Android system
 * typography" actually means. Weights use the named strings React Native
 * supports on Android.
 */
export type TypeVariant =
  | 'displayLarge'
  | 'displayMedium'
  | 'displaySmall'
  | 'headlineLarge'
  | 'headlineMedium'
  | 'headlineSmall'
  | 'titleLarge'
  | 'titleMedium'
  | 'titleSmall'
  | 'bodyLarge'
  | 'bodyMedium'
  | 'bodySmall'
  | 'labelLarge'
  | 'labelMedium'
  | 'labelSmall';

export const typeScale: Record<TypeVariant, TextStyle> = {
  displayLarge: {fontSize: 57, lineHeight: 64, fontWeight: '400', letterSpacing: -0.25},
  displayMedium: {fontSize: 45, lineHeight: 52, fontWeight: '400'},
  displaySmall: {fontSize: 36, lineHeight: 44, fontWeight: '400'},

  headlineLarge: {fontSize: 32, lineHeight: 40, fontWeight: '400'},
  headlineMedium: {fontSize: 28, lineHeight: 36, fontWeight: '400'},
  headlineSmall: {fontSize: 24, lineHeight: 32, fontWeight: '400'},

  titleLarge: {fontSize: 22, lineHeight: 28, fontWeight: '400'},
  titleMedium: {fontSize: 16, lineHeight: 24, fontWeight: '500', letterSpacing: 0.15},
  titleSmall: {fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0.1},

  bodyLarge: {fontSize: 16, lineHeight: 24, fontWeight: '400', letterSpacing: 0.5},
  bodyMedium: {fontSize: 14, lineHeight: 20, fontWeight: '400', letterSpacing: 0.25},
  bodySmall: {fontSize: 12, lineHeight: 16, fontWeight: '400', letterSpacing: 0.4},

  labelLarge: {fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0.1},
  labelMedium: {fontSize: 12, lineHeight: 16, fontWeight: '500', letterSpacing: 0.5},
  labelSmall: {fontSize: 11, lineHeight: 16, fontWeight: '500', letterSpacing: 0.5},
};

/** Android's own a11y-friendly floor: nothing in the app is smaller than this. */
export const MIN_TOUCH_TARGET = 48;

export const numpadFont: TextStyle = {
  fontSize: 22,
  lineHeight: 28,
  fontWeight: '500',
  letterSpacing: 0,
};
