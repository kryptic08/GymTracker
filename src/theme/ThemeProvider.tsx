import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {Appearance, StyleSheet, TextStyle, useColorScheme} from 'react-native';

import {nativeFeedback, nativeMaterialYou} from '../native';
import {useSettings} from '../store/AppStore';
import {
  ColorScheme,
  withFallbacks,
} from './colorScheme';
import {shape, motion, elevation} from './motion';
import {TypeVariant, typeScale} from './typography';

export const themedStyles = StyleSheet.create;
export type Theme = {
  colors: ColorScheme;
  dark: boolean;
  /** True when the palette came from the wallpaper rather than the baseline. */
  dynamic: boolean;
  dynamicAvailable: boolean;
  shape: typeof shape;
  motion: typeof motion;
  elevation: typeof elevation;
  type: Record<TypeVariant, (typeof typeScale)[TypeVariant]>;
};

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({children}: {children: React.ReactNode}) {
  const settings = useSettings();
  const systemScheme = useColorScheme();
  const [dynamicAvailable, setDynamicAvailable] = useState(false);
  // Both palettes are kept side by side. Merging them into one object would let
  // the dark variant win every key, which silently makes "system"/"light" show
  // dark colours as soon as dynamic colour is on.
  type NativePalette = Awaited<ReturnType<typeof nativeMaterialYou.getColorScheme>>;
  const [nativeSchemes, setNativeSchemes] = useState<{
    light: NativePalette;
    dark: NativePalette;
  } | null>(null);

  const dark = settings.themeMode === 'system' ? systemScheme === 'dark' : settings.themeMode === 'dark';

  // The palette depends on the dark flag, so both variants are fetched up front
  // and a theme flip never shows a frame of the wrong colors.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const available = await nativeMaterialYou.isDynamicColorAvailable();
      if (cancelled) {
        return;
      }
      setDynamicAvailable(available);
      if (!available || !settings.dynamicColor) {
        setNativeSchemes(null);
        return;
      }
      const [light, darkScheme] = await Promise.all([
        nativeMaterialYou.getColorScheme(false),
        nativeMaterialYou.getColorScheme(true),
      ]);
      if (cancelled) {
        return;
      }
      setNativeSchemes({light, dark: darkScheme});
    })();
    return () => {
      cancelled = true;
    };
  }, [settings.dynamicColor]);

  // The OS can republish its palette (wallpaper change) or flip day/night while
  // the app is in the background, so re-read on every foreground.
  useEffect(() => {
    const sub = Appearance.addChangeListener(() => {
      const available = nativeMaterialYou.isDynamicColorAvailable();
      void available.then(setDynamicAvailable);
    });
    return () => sub.remove();
  }, []);

  const colors = useMemo(
    () =>
      withFallbacks(
        settings.dynamicColor
          ? (dark ? nativeSchemes?.dark ?? null : nativeSchemes?.light ?? null)
          : null,
        dark,
      ),
    [nativeSchemes, dark, settings.dynamicColor],
  );

  // Keeps the status/navigation bar icons legible over whatever the app draws.
  useEffect(() => {
    nativeFeedback.setSystemBarAppearance(dark);
  }, [dark]);

  const value = useMemo<Theme>(
    () => ({
      colors,
      dark,
      dynamic: settings.dynamicColor && dynamicAvailable && nativeSchemes != null,
      dynamicAvailable,
      shape,
      motion,
      elevation,
      type: typeScale,
    }),
    [colors, dark, settings.dynamicColor, dynamicAvailable, nativeSchemes],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useTheme must be used inside <ThemeProvider>');
  }
  return value;
}

/** Builds a `TextStyle` from a type-scale variant plus overrides. */
export function typeStyle(
  theme: Theme,
  variant: TypeVariant,
  overrides?: Partial<TextStyle>,
): TextStyle {
  return {...theme.type[variant], ...(overrides ?? {})};
}
