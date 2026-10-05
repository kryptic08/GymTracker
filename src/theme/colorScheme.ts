/**
 * Material 3 colour roles.
 *
 * Every screen reads these semantic names. No screen may hardcode a hex value or
 * a literal "background" — that is what keeps the app correct under dynamic
 * color, light mode and dark mode simultaneously.
 */
export type ColorScheme = {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  inversePrimary: string;

  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;

  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;

  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;

  background: string;
  onBackground: string;
  surface: string;
  onSurface: string;
  surfaceVariant: string;
  onSurfaceVariant: string;
  surfaceDim: string;
  surfaceBright: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  inverseSurface: string;
  inverseOnSurface: string;

  outline: string;
  outlineVariant: string;
  scrim: string;
};

export type ColorSchemeKey = keyof ColorScheme;

/**
 * Material 3 baseline, used verbatim on Android < 12 and whenever dynamic color
 * is turned off. This is the specification's own fallback palette, not a brand
 * colour chosen for this app.
 */
/**
 * Material 3 baseline, updated with rich, vibrant Material You expressive palettes.
 */
export const BASELINE_LIGHT: ColorScheme = {
  primary: '#6750A4',
  onPrimary: '#FFFFFF',
  primaryContainer: '#EADDFF',
  onPrimaryContainer: '#21005D',
  inversePrimary: '#D0BCFF',

  secondary: '#625B71',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#E8DEF8',
  onSecondaryContainer: '#1E192B',

  tertiary: '#7D5260',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#FFD8E4',
  onTertiaryContainer: '#31111D',

  error: '#B3261E',
  onError: '#FFFFFF',
  errorContainer: '#F9DEDC',
  onErrorContainer: '#410E0B',

  background: '#FDF7FF',
  onBackground: '#1D1B20',
  surface: '#FDF7FF',
  onSurface: '#1D1B20',
  surfaceVariant: '#E7E0EC',
  onSurfaceVariant: '#49454F',
  surfaceDim: '#DED8E1',
  surfaceBright: '#FDF7FF',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F7F2FA',
  surfaceContainer: '#F3EDF7',
  surfaceContainerHigh: '#ECE6F0',
  surfaceContainerHighest: '#E6E0E9',
  inverseSurface: '#322F35',
  inverseOnSurface: '#F5EFF7',

  outline: '#79747E',
  outlineVariant: '#E0D9E8',
  scrim: '#000000',
};

export const BASELINE_DARK: ColorScheme = {
  primary: '#D0BCFF',
  onPrimary: '#381E72',
  primaryContainer: '#4F378B',
  onPrimaryContainer: '#EADDFF',
  inversePrimary: '#6750A4',

  secondary: '#CCC2DC',
  onSecondary: '#332D41',
  secondaryContainer: '#4A4458',
  onSecondaryContainer: '#E8DEF8',

  tertiary: '#EFB8C8',
  onTertiary: '#492532',
  tertiaryContainer: '#633B48',
  onTertiaryContainer: '#FFD8E4',

  error: '#F2B8B5',
  onError: '#601410',
  errorContainer: '#8C1D18',
  onErrorContainer: '#F9DEDC',

  background: '#141218',
  onBackground: '#E6E0E9',
  surface: '#141218',
  onSurface: '#E6E0E9',
  surfaceVariant: '#49454F',
  onSurfaceVariant: '#CAC4D0',
  surfaceDim: '#141218',
  surfaceBright: '#3B383E',
  surfaceContainerLowest: '#0F0D13',
  surfaceContainerLow: '#1D1B20',
  surfaceContainer: '#211F26',
  surfaceContainerHigh: '#2B2930',
  surfaceContainerHighest: '#36343B',
  inverseSurface: '#E6E0E9',
  inverseOnSurface: '#313033',

  outline: '#938F99',
  outlineVariant: '#36343B',
  scrim: '#000000',
};

/** Expressive Ocean Teal Theme */
export const OCEAN_TEAL_LIGHT: ColorScheme = {
  ...BASELINE_LIGHT,
  primary: '#006A6A',
  onPrimary: '#FFFFFF',
  primaryContainer: '#9CF1F0',
  onPrimaryContainer: '#002020',
  secondary: '#4A6363',
  secondaryContainer: '#CCE8E7',
  onSecondaryContainer: '#051F1F',
  tertiary: '#4B607A',
  tertiaryContainer: '#D3E4FF',
  onTertiaryContainer: '#041C33',
  background: '#F4FAFA',
  surface: '#F4FAFA',
  surfaceContainerLow: '#EFF5F5',
  surfaceContainer: '#E9EFEF',
  surfaceContainerHigh: '#E3E9E9',
  surfaceContainerHighest: '#DDE3E3',
};

export const OCEAN_TEAL_DARK: ColorScheme = {
  ...BASELINE_DARK,
  primary: '#80D5D4',
  onPrimary: '#003737',
  primaryContainer: '#004F4F',
  onPrimaryContainer: '#9CF1F0',
  secondary: '#B0CCCB',
  secondaryContainer: '#334B4B',
  onSecondaryContainer: '#CCE8E7',
  tertiary: '#B3C8E8',
  tertiaryContainer: '#334861',
  onTertiaryContainer: '#D3E4FF',
  background: '#0E1414',
  surface: '#0E1414',
  surfaceContainerLow: '#171D1D',
  surfaceContainer: '#1B2121',
  surfaceContainerHigh: '#252B2B',
  surfaceContainerHighest: '#303636',
};

/** AMOLED Pure Black OLED Theme */
export const AMOLED_DARK: ColorScheme = {
  ...BASELINE_DARK,
  background: '#000000',
  surface: '#000000',
  surfaceContainerLowest: '#000000',
  surfaceContainerLow: '#0D0D11',
  surfaceContainer: '#141419',
  surfaceContainerHigh: '#1E1E24',
  surfaceContainerHighest: '#282830',
  surfaceDim: '#000000',
};

/**
 * Fills any role the platform did not report from a baseline, so a partial or
 * future palette can never leave a screen without a colour.
 */
export function withFallbacks(
  native: Record<string, string> | null,
  dark: boolean,
): ColorScheme {
  const baseline = dark ? BASELINE_DARK : BASELINE_LIGHT;
  if (!native) {
    return baseline;
  }
  const merged = {...baseline};
  for (const key of Object.keys(baseline) as ColorSchemeKey[]) {
    const value = native[key];
    if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value)) {
      merged[key] = value.toUpperCase();
    }
  }
  return merged;
}

/* ── small colour helpers, used sparingly for state overlays ─────────────── */

export function withAlpha(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  if (value.length !== 6) {
    return hex;
  }
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Blend two hex colours; `t` of 0 returns `a`, 1 returns `b`. */
export function mix(a: string, b: string, t: number): string {
  const pa = a.replace('#', '');
  const pb = b.replace('#', '');
  if (pa.length !== 6 || pb.length !== 6) {
    return a;
  }
  const channel = (i: number) => {
    const ca = parseInt(pa.slice(i, i + 2), 16);
    const cb = parseInt(pb.slice(i, i + 2), 16);
    return Math.round(ca + (cb - ca) * t);
  };
  const hex = (v: number) => v.toString(16).padStart(2, '0');
  return `#${hex(channel(0))}${hex(channel(2))}${hex(channel(4))}`;
}

/** State-layer opacity for a colour, per the Material 3 spec. */
export const STATE_ON = 0.12;
export const STATE_HOVER = 0.08;
export const STATE_PRESSED = 0.12;
export const STATE_SELECTED = 0.12;
export const STATE_DISABLED = 0.38;
