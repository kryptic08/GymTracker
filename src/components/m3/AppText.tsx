import React from 'react';
import {StyleProp, Text, TextProps, TextStyle} from 'react-native';

import {TypeVariant} from '../../theme/typography';
import {typeStyle, useTheme} from '../../theme/ThemeProvider';

export type AppTextProps = TextProps & {
  variant?: TypeVariant;
  color?: string;
  center?: boolean;
};

/**
 * Every string in the app renders through this, so the type scale and the colour
 * role are decided in one place. `color` expects a *role* value from the theme,
 * never a literal.
 */
export function AppText({
  variant = 'bodyMedium',
  color,
  center,
  style,
  ...rest
}: AppTextProps) {
  const theme = useTheme();
  const base: TextStyle = typeStyle(theme, variant);
  const composed: StyleProp<TextStyle> = [
    base,
    {color: color ?? theme.colors.onSurface},
    center ? {textAlign: 'center'} : null,
    style ?? null,
  ];
  return <Text allowFontScaling {...rest} style={composed} />;
}
