import React from 'react';
import {
  Pressable,
  PressableProps,
  StyleProp,
  View,
  ViewStyle,
} from 'react-native';

import {STATE_PRESSED, withAlpha} from '../../theme/colorScheme';
import {useTheme} from '../../theme/ThemeProvider';

export type PressableSurfaceProps = Omit<PressableProps, 'style'> & {
  backgroundColor?: string;
  rippleColor?: string;
  borderless?: boolean;
  borderRadius?: number;
  borderWidth?: number;
  borderColor?: string;
  elevation?: number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  /** Renders the pressed state overlay even where `android_ripple` is absent. */
  pressedOpacity?: number;
};

/**
 * The single interactive primitive.
 *
 * Uses Android's real `android_ripple` so feedback is drawn by the platform
 * (correct clipping, correct animation, correct touch-slop) and falls back to a
 * plain pressed overlay elsewhere. Borderless ripples are used for icon buttons,
 * which is what the platform does for them.
 */
export function PressableSurface({
  backgroundColor,
  rippleColor,
  borderless = false,
  borderRadius = 0,
  borderWidth = 0,
  borderColor,
  elevation = 0,
  style,
  children,
  disabled,
  pressedOpacity = 0.12,
  ...rest
}: PressableSurfaceProps) {
  const theme = useTheme();
  const base = backgroundColor ?? theme.colors.surface;
  const ripple = rippleColor ?? withAlpha(theme.colors.onSurface, 0.16);

  return (
    <Pressable
      android_ripple={{color: ripple, borderless, radius: borderRadius || undefined}}
      disabled={disabled}
      accessibilityState={{disabled: !!disabled}}
      style={({pressed}) => [
        {
          backgroundColor: base,
          borderRadius,
          borderWidth,
          borderColor,
          elevation,
          overflow: 'hidden',
          // A manual overlay underneath the ripple keeps the tap response
          // visible on the rare case the platform ripple is suppressed.
          opacity: pressed && pressedOpacity > 0 ? (1 - pressedOpacity * 0.35) : 1,
        },
        style as ViewStyle,
      ]}
      {...rest}>
      {children}
    </Pressable>
  );
}

export type SurfaceProps = {
  level?: 0 | 1 | 2 | 3 | 4 | 5;
  color?: string;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
};

const LEVEL_COLOR = {
  0: 'surface',
  1: 'surfaceContainerLow',
  2: 'surfaceContainer',
  3: 'surfaceContainerHigh',
  4: 'surfaceContainerHighest',
  5: 'surfaceContainerHighest',
} as const;

const LEVEL_ELEVATION = {0: 0, 1: 1, 2: 3, 3: 6, 4: 8, 5: 12} as const;

/** Plain Material 3 surface. `level` picks the tonal container and the shadow. */
export function Surface({level = 0, color, radius, style, children}: SurfaceProps) {
  const theme = useTheme();
  const radiusValue = radius ?? theme.shape.large;
  return (
    <View
      style={[
        {
          backgroundColor: color ?? theme.colors[LEVEL_COLOR[level]],
          borderRadius: radiusValue,
          elevation: LEVEL_ELEVATION[level],
        },
        style,
      ]}>
      {children}
    </View>
  );
}

export type CardProps = PressableSurfaceProps & {
  level?: 0 | 1 | 2 | 3 | 4 | 5;
  radius?: number;
  contentStyle?: StyleProp<ViewStyle>;
  padded?: boolean;
};

/**
 * Material 3 card. Filled variants use tonal surfaces; an `outlined` card uses
 * `surface` plus an outline instead of elevation.
 */
export function Card({
  level = 1,
  radius,
  outlined = false,
  padded = true,
  contentStyle,
  style,
  children,
  disabled,
  ...rest
}: CardProps & {outlined?: boolean}) {
  const theme = useTheme();
  const radiusValue = radius ?? theme.shape.extraLarge;
  return (
    <PressableSurface
      backgroundColor={
        outlined ? theme.colors.surface : theme.colors[LEVEL_COLOR[level]]
      }
      borderless={false}
      borderRadius={radiusValue}
      borderWidth={outlined ? 1 : 0}
      borderColor={outlined ? theme.colors.outlineVariant : undefined}
      elevation={outlined ? 0 : LEVEL_ELEVATION[level]}
      disabled={disabled}
      style={style}
      {...rest}>
      <View style={padded ? {padding: 20} : contentStyle}>{children}</View>
    </PressableSurface>
  );
}

export function Divider({inset = 0}: {inset?: number}) {
  const theme = useTheme();
  return (
    <View
      style={{
        height: 1,
        marginLeft: inset,
        backgroundColor: theme.colors.outlineVariant,
      }}
    />
  );
}

export const pressedStateAlpha = STATE_PRESSED;
