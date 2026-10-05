import React from 'react';
import {ActivityIndicator, StyleProp, TextStyle, View, ViewStyle} from 'react-native';

import {Icon, IconName} from '../../theme/Icon';
import {typeStyle, useTheme} from '../../theme/ThemeProvider';
import {STATE_DISABLED, withAlpha} from '../../theme/colorScheme';
import {AppText} from './AppText';
import {PressableSurface} from './Surface';

export type ButtonVariant =
  | 'filled'
  | 'tonal'
  | 'outlined'
  | 'text'
  | 'elevated'
  | 'danger';

export type ButtonSize = 'sm' | 'md' | 'lg';

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  trailingIcon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  accessibilityHint?: string;
};

const SIZES: Record<ButtonSize, {height: number; paddingHorizontal: number; gap: number; radiusKey: 'full' | 'large'}> = {
  sm: {height: 40, paddingHorizontal: 16, gap: 6, radiusKey: 'full'},
  md: {height: 48, paddingHorizontal: 24, gap: 8, radiusKey: 'full'},
  lg: {height: 56, paddingHorizontal: 24, gap: 8, radiusKey: 'large'},
};

/**
 * Material 3 buttons, all five flavours.
 *
 * Container/label colours are the only place a button's colours are decided, so
 * "filled button" means `primary` on `onPrimary` in every theme automatically.
 */
export function Button({
  label,
  onPress,
  variant = 'filled',
  size = 'md',
  icon,
  trailingIcon,
  disabled = false,
  loading = false,
  fullWidth = false,
  style,
  labelStyle,
  accessibilityHint,
}: ButtonProps) {
  const theme = useTheme();
  const c = theme.colors;
  const dims = SIZES[size];
  const radius =
    dims.radiusKey === 'full' ? theme.shape.full : theme.shape.large;

  let background: string | undefined;
  let foreground = c.onSurface;
  let borderWidth = 0;
  let borderColor: string | undefined;
  let elevation = 0;

  switch (variant) {
    case 'filled':
      background = c.primary;
      foreground = c.onPrimary;
      break;
    case 'tonal':
      background = c.secondaryContainer;
      foreground = c.onSecondaryContainer;
      break;
    case 'outlined':
      background = 'transparent';
      foreground = c.primary;
      borderWidth = 1;
      borderColor = c.outline;
      break;
    case 'text':
      background = 'transparent';
      foreground = c.primary;
      break;
    case 'elevated':
      background = c.surfaceContainerLow;
      foreground = c.primary;
      elevation = 2;
      break;
    case 'danger':
      background = c.errorContainer;
      foreground = c.onErrorContainer;
      break;
  }

  const inactive = disabled || loading;
  const labelColor = inactive ? withAlpha(foreground, STATE_DISABLED) : foreground;

  return (
    <PressableSurface
      onPress={onPress}
      disabled={inactive}
      backgroundColor={background}
      borderless={variant === 'text' || variant === 'outlined'}
      borderRadius={radius}
      borderWidth={borderWidth}
      borderColor={borderColor}
      elevation={elevation}
      rippleColor={withAlpha(foreground, 0.16)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{disabled: inactive, busy: loading}}
      style={[
        {
          height: dims.height,
          paddingHorizontal: dims.paddingHorizontal,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: dims.gap,
        },
        fullWidth ? {alignSelf: 'stretch'} : {alignSelf: 'flex-start'},
        style,
      ]}>
      {loading ? (
        <ActivityIndicator size="small" color={labelColor} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={18} color={labelColor} /> : null}
          <AppText
            variant={size === 'sm' ? 'labelLarge' : 'labelLarge'}
            color={labelColor}
            numberOfLines={1}
            style={labelStyle}>
            {label}
          </AppText>
          {trailingIcon ? (
            <Icon name={trailingIcon} size={18} color={labelColor} />
          ) : null}
        </>
      )}
    </PressableSurface>
  );
}

export type IconButtonProps = {
  icon: IconName;
  onPress: () => void;
  size?: number;
  color?: string;
  containerColor?: string;
  disabled?: boolean;
  selected?: boolean;
  accessibilityLabel: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({
  icon,
  onPress,
  size = 24,
  color,
  containerColor,
  disabled = false,
  selected,
  accessibilityLabel,
  accessibilityHint,
  style,
}: IconButtonProps) {
  const theme = useTheme();
  const tint = disabled
    ? withAlpha(color ?? theme.colors.onSurface, STATE_DISABLED)
    : color ?? (selected ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant);

  return (
    <PressableSurface
      onPress={onPress}
      disabled={disabled}
      borderless
      borderRadius={theme.shape.full}
      backgroundColor={containerColor ?? 'transparent'}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{disabled, selected}}
      // 48dp is the Android minimum touch target regardless of glyph size.
      style={[{width: 48, height: 48, alignItems: 'center', justifyContent: 'center'}, style]}>
      <Icon name={icon} size={size} color={tint} filled={selected} />
    </PressableSurface>
  );
}

export type FabProps = {
  icon: IconName;
  onPress: () => void;
  label?: string;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
  disabled?: boolean;
  /** Filled style for the single most important action on a screen. */
  emphasis?: boolean;
};

export function Fab({
  icon,
  onPress,
  label,
  accessibilityLabel,
  style,
  small = false,
  disabled = false,
  emphasis = false,
}: FabProps) {
  const theme = useTheme();
  const size = small ? 40 : 56;
  const container = emphasis ? theme.colors.primary : theme.colors.primaryContainer;
  const onContainer = emphasis ? theme.colors.onPrimary : theme.colors.onPrimaryContainer;
  return (
    <PressableSurface
      onPress={onPress}
      disabled={disabled}
      backgroundColor={container}
      borderRadius={theme.shape.large}
      elevation={3}
      rippleColor={withAlpha(onContainer, 0.16)}
      accessibilityRole="button"
      accessibilityLabel={label ?? accessibilityLabel}
      style={[
        {
          minHeight: size,
          minWidth: size,
          paddingHorizontal: label ? 20 : 0,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
        },
        style,
      ]}>
      <Icon name={icon} size={small ? 20 : 24} color={onContainer} />
      {label ? (
        <AppText variant="labelLarge" color={onContainer} style={typeStyle(theme, 'labelLarge')}>
          {label}
        </AppText>
      ) : null}
    </PressableSurface>
  );
}

export function ButtonRow({
  children,
  gap = 12,
  style,
}: {
  children: React.ReactNode;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{flexDirection: 'row', alignItems: 'center', gap}, style]}>{children}</View>
  );
}
