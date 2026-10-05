import React, {useEffect, useRef} from 'react';
import {Animated, View, ViewStyle} from 'react-native';

import {useTheme} from '../../theme/ThemeProvider';
import {easing} from '../../theme/motion';

export function LinearProgress({
  progress,
  indeterminate = false,
  style,
}: {
  /** 0…1. Values outside are clamped. */
  progress?: number;
  indeterminate?: boolean;
  style?: ViewStyle;
}) {
  const theme = useTheme();
  const value = Math.min(1, Math.max(0, progress ?? 0));
  const animated = useRef(new Animated.Value(0)).current;
  const loop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (indeterminate) {
      const animation = Animated.loop(
        Animated.timing(loop, {
          toValue: 1,
          duration: 1400,
          easing: easing.standard,
          useNativeDriver: true,
        }),
      );
      animation.start();
      return () => animation.stop();
    }
    Animated.timing(animated, {
      toValue: value,
      duration: 260,
      easing: easing.standard,
      useNativeDriver: false,
    }).start();
  }, [value, indeterminate, animated, loop]);

  const trackColor = theme.colors.surfaceContainerHighest;

  if (indeterminate) {
    return (
      <View
        accessibilityRole="progressbar"
        style={[{height: 4, borderRadius: 2, backgroundColor: trackColor, overflow: 'hidden'}, style]}>
        <Animated.View
          style={{
            width: '40%',
            height: '100%',
            backgroundColor: theme.colors.primary,
            transform: [
              {
                translateX: loop.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-160, 420],
                }),
              },
            ],
          }}
        />
      </View>
    );
  }

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{min: 0, max: 100, now: Math.round(value * 100)}}
      style={[{height: 4, borderRadius: 2, backgroundColor: trackColor, overflow: 'hidden'}, style]}>
      <Animated.View
        style={{
          height: '100%',
          backgroundColor: theme.colors.primary,
          width: animated.interpolate({
            inputRange: [0, 1],
            outputRange: ['0%', '100%'],
          }),
        }}
      />
    </View>
  );
}

/** Thin determinate ring used around the active rest-timer countdown. */
export function ProgressRing({
  progress,
  size,
  thickness = 4,
  color,
  trackColor,
  children,
}: {
  progress: number;
  size: number;
  thickness?: number;
  color: string;
  trackColor: string;
  children?: React.ReactNode;
}) {
  const value = Math.min(1, Math.max(0, progress));
  const inner = size - thickness * 2;
  const segments = 40;
  const filled = Math.round(value * segments);

  return (
    <View
      style={{width: size, height: size, alignItems: 'center', justifyContent: 'center'}}
      accessibilityRole="progressbar"
      accessibilityValue={{min: 0, max: 100, now: Math.round(value * 100)}}>
      <View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: thickness,
          borderColor: trackColor,
        }}
      />
      {Array.from({length: segments}, (_, index) => {
        const angle = (index / segments) * Math.PI * 2 - Math.PI / 2;
        const active = index < filled;
        return (
          <View
            key={index}
            pointerEvents="none"
            style={{
              position: 'absolute',
              width: size,
              height: size,
              transform: [{rotate: `${angle}rad`}],
            }}>
            <View
              style={{
                position: 'absolute',
                top: 0,
                left: (size - inner) / 2 - thickness,
                width: inner + thickness * 2,
                height: thickness,
                backgroundColor: active ? color : 'transparent',
                borderTopLeftRadius: thickness,
                borderTopRightRadius: thickness,
              }}
            />
          </View>
        );
      })}
      <View style={{width: inner, height: inner, alignItems: 'center', justifyContent: 'center'}}>
        {children}
      </View>
    </View>
  );
}

/** Skeleton placeholder block; used only while the store hydrates. */
export function Skeleton({height = 16, width, radius = 6, style}: {height?: number; width?: number | string; radius?: number; style?: ViewStyle}) {
  const theme = useTheme();
  return (
    <View
      style={[
        {
          height,
          width: width as ViewStyle['width'],
          borderRadius: radius,
          backgroundColor: theme.colors.surfaceContainerHighest,
        },
        style,
      ]}
    />
  );
}
