import React from 'react';
import {Text, TextProps, TextStyle} from 'react-native';

import {IconName, glyphMap} from './icons/glyphMap';

export type {IconName};

/**
 * The app's only icon component.
 *
 * Glyphs come from two Material Symbols Rounded fonts that are subset into the
 * APK by `tools/icons/build.py` — nothing is fetched at runtime. The `family`
 * selects the outlined or filled cut, which is what Material You uses to
 * indicate selection (navigation bar, selected calendar day).
 */
export const ICON_FAMILY_OUTLINED = 'MaterialSymbolsRounded';
export const ICON_FAMILY_FILLED = 'MaterialSymbolsRounded-Filled';

export type IconProps = Omit<TextProps, 'style'> & {
  name: IconName;
  size?: number;
  color: string;
  filled?: boolean;
  style?: TextStyle | TextStyle[];
};

export const Icon = React.memo(function Icon({
  name,
  size = 24,
  color,
  filled = false,
  style,
  ...rest
}: IconProps) {
  const glyph = glyphMap[name];
  if (glyph == null) {
    // A missing icon is a build-time mistake; render nothing rather than tofu.
    if (__DEV__) {
      console.warn(`[Icon] unknown icon name: ${name}`);
    }
    return null;
  }
  return (
    <Text
      allowFontScaling={false}
      {...rest}
      style={[
        {
          fontFamily: filled ? ICON_FAMILY_FILLED : ICON_FAMILY_OUTLINED,
          fontSize: size,
          lineHeight: size,
          color,
          // Icons are decorative by default; callers pass an explicit
          // accessibilityLabel when the icon carries meaning on its own.
          includeFontPadding: false,
          textAlignVertical: 'center',
        },
        style,
      ]}>
      {glyph}
    </Text>
  );
});
