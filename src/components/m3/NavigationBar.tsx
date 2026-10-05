import React from 'react';
import {
  LayoutAnimation,
  Platform,
  StyleProp,
  UIManager,
  View,
  ViewStyle,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Icon, IconName} from '../../theme/Icon';
import {typeStyle, useTheme} from '../../theme/ThemeProvider';
import {withAlpha} from '../../theme/colorScheme';
import {AppText} from './AppText';
import {IconButton} from './Button';
import {PressableSurface} from './Surface';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/** Material 3 expressive motion: fast, small, never bouncy. */
export function animateNextFrame(duration = 200) {
  LayoutAnimation.configureNext({
    duration,
    create: {type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity},
    update: {type: LayoutAnimation.Types.easeInEaseOut},
    delete: {type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity},
  });
}

export type NavDestination = {
  key: string;
  label: string;
  icon: IconName;
  /** Optional badge count rendered as a small dot with a number. */
  badge?: number;
};

export type NavigationBarProps = {
  destinations: NavDestination[];
  activeKey: string;
  onSelect: (key: string) => void;
  /** Docked at the bottom of an edge-to-edge window, above the gesture inset. */
  style?: StyleProp<ViewStyle>;
};

/**
 * Material 3 navigation bar. Fixed height with the active indicator pill behind
 * the icon, an icon+label stack, and full 48dp+ touch targets.
 */
export function NavigationBar({
  destinations,
  activeKey,
  onSelect,
  style,
}: NavigationBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const height = 80 + insets.bottom;

  return (
    <View
      style={[
        {
          height,
          paddingBottom: insets.bottom,
          paddingTop: 12,
          flexDirection: 'row',
          backgroundColor: theme.colors.surfaceContainer,
          borderTopWidth: 1,
          borderTopColor: theme.colors.outlineVariant,
        },
        style,
      ]}>
      {destinations.map(destination => {
        const active = destination.key === activeKey;
        return (
          <PressableSurface
            key={destination.key}
            onPress={() => {
              if (!active) {
                animateNextFrame(180);
                onSelect(destination.key);
              }
            }}
            backgroundColor="transparent"
            borderless
            borderRadius={theme.shape.full}
            rippleColor={withAlpha(theme.colors.onSurface, 0.14)}
            accessibilityRole="tab"
            accessibilityLabel={destination.label}
            accessibilityState={{selected: active}}
            style={{
              flex: 1,
              minHeight: 56,
              alignItems: 'center',
              justifyContent: 'flex-start',
              gap: 4,
              paddingTop: 4,
            }}>
            {/* Active indicator: a circle around the glyph, so the selected tab
                reads as a single dot rather than a wide empty pill. */}
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: active ? theme.colors.secondaryContainer : 'transparent',
                elevation: active ? 1 : 0,
              }}>
              <Icon
                name={destination.icon}
                size={22}
                color={
                  active ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant
                }
                filled={active}
              />
            </View>            <AppText
              variant="labelMedium"
              color={
                active ? theme.colors.onSurface : theme.colors.onSurfaceVariant
              }
              numberOfLines={1}
              style={typeStyle(theme, 'labelMedium', {
                fontSize: 11.5,
                fontWeight: active ? '700' : '500',
              })}>
              {destination.label}
            </AppText>
          </PressableSurface>
        );
      })}
    </View>
  );
}

export type TopAppBarProps = {
  title?: string;
  onBack?: () => void;
  backIcon?: IconName;
  actions?: Array<{
    icon: IconName;
    onPress: () => void;
    label: string;
    disabled?: boolean;
  }>;
  /** Rendered under the title, e.g. a date or a rest-timer readout. */
  subtitle?: string;
  /** Title grows into a large headline as the user scrolls the list. */
  large?: boolean;
  transparent?: boolean;
  style?: StyleProp<ViewStyle>;
  titleAccessory?: React.ReactNode;
};

export function TopAppBar({
  title,
  onBack,
  backIcon = 'arrow-back',
  actions,
  subtitle,
  large = false,
  transparent = false,
  style,
  titleAccessory,
}: TopAppBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        {
          paddingTop: insets.top,
          backgroundColor: transparent ? 'transparent' : theme.colors.surface,
          borderBottomWidth: 0,
        },
        style,
      ]}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: large ? 96 : 64,
          paddingHorizontal: large ? 12 : 4,
          paddingVertical: large ? 8 : 0,
        }}>
        {onBack ? (
          <IconButton
            icon={backIcon}
            onPress={onBack}
            accessibilityLabel="Navigate up"
          />
        ) : (
          <View style={{width: 8}} />
        )}
        <View style={{flex: 1, justifyContent: 'center', paddingHorizontal: large ? 8 : 0}}>
          {title ? (
            <AppText
              variant={large ? 'headlineSmall' : 'titleLarge'}
              numberOfLines={large ? 2 : 1}
              color={theme.colors.onSurface}>
              {title}
            </AppText>
          ) : null}
          {subtitle ? (
            <AppText
              variant="bodySmall"
              numberOfLines={1}
              color={theme.colors.onSurfaceVariant}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {titleAccessory}
        {actions?.map(action => (
          <IconButton
            key={action.label}
            icon={action.icon}
            onPress={action.onPress}
            disabled={action.disabled}
            accessibilityLabel={action.label}
          />
        ))}
        <View style={{width: 4}} />
      </View>
    </View>
  );
}

/** The oversized greeting/title block that Material 3 large top app bars use. */
export function LargeTitle({title, subtitle}: {title: string; subtitle?: string}) {
  const theme = useTheme();
  return (
    <View style={{paddingHorizontal: 24, paddingTop: 8, paddingBottom: 20, gap: 2}}>
      <AppText variant="headlineMedium" color={theme.colors.onSurface}>
        {title}
      </AppText>
      {subtitle ? (
        <AppText variant="bodyMedium" color={theme.colors.onSurfaceVariant}>
          {subtitle}
        </AppText>
      ) : null}
    </View>
  );
}
