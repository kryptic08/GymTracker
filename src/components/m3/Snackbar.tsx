import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {Animated, StyleProp, View, ViewStyle} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {typeStyle, useTheme} from '../../theme/ThemeProvider';
import {withAlpha} from '../../theme/colorScheme';
import {AppText} from './AppText';
import {Button} from './Button';

export type SnackbarOptions = {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
};

type SnackbarValue = {
  show: (options: SnackbarOptions | string) => void;
  dismiss: () => void;
};

const SnackbarContext = createContext<SnackbarValue | null>(null);

const DEFAULT_DURATION = 2600;

/**
 * Material 3 snackbar host. One instance at the app root so any screen can raise
 * a message without owning a component, and so a second message replaces the
 * first instead of stacking.
 */
export function SnackbarProvider({children}: {children: React.ReactNode}) {
  const [options, setOptions] = useState<SnackbarOptions | null>(null);
  const progress = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const hide = useCallback(() => {
    clearTimer();
    Animated.timing(progress, {toValue: 0, duration: 150, useNativeDriver: true}).start(
      ({finished}) => {
        if (finished) {
          setOptions(null);
        }
      },
    );
  }, [clearTimer, progress]);

  const show = useCallback(
    (next: SnackbarOptions | string) => {
      const resolved = typeof next === 'string' ? {message: next} : next;
      clearTimer();
      setOptions(resolved);
      progress.setValue(0);
      Animated.timing(progress, {toValue: 1, duration: 200, useNativeDriver: true}).start();
      timer.current = setTimeout(hide, resolved.durationMs ?? DEFAULT_DURATION);
    },
    [clearTimer, hide, progress],
  );

  useEffect(() => clearTimer, [clearTimer]);

  const value = useMemo<SnackbarValue>(() => ({show, dismiss: hide}), [show, hide]);

  return (
    <SnackbarContext.Provider value={value}>
      {children}
      <SnackbarHost options={options} progress={progress} onDismiss={hide} />
    </SnackbarContext.Provider>
  );
}

export function useSnackbar(): SnackbarValue {
  const value = useContext(SnackbarContext);
  if (!value) {
    throw new Error('useSnackbar must be used inside <SnackbarProvider>');
  }
  return value;
}

function SnackbarHost({
  options,
  progress,
  onDismiss,
}: {
  options: SnackbarOptions | null;
  progress: Animated.Value;
  onDismiss: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  if (!options) {
    return null;
  }
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: insets.bottom + 96,
        justifyContent: 'center',
        alignItems: 'center',
      }}>
      <Animated.View
        accessibilityLiveRegion="polite"
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            minHeight: 48,
            maxWidth: 520,
            paddingLeft: 16,
            paddingRight: options.actionLabel ? 8 : 16,
            borderRadius: theme.shape.extraSmall,
            backgroundColor: theme.colors.inverseSurface,
            elevation: 3,
          },
          {
            opacity: progress,
            transform: [
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [24, 0],
                }),
              },
            ],
          },
        ]}>
        <AppText
          variant="bodyMedium"
          color={theme.colors.inverseOnSurface}
          style={[typeStyle(theme, 'bodyMedium'), {flexShrink: 1}]}>
          {options.message}
        </AppText>
        {options.actionLabel ? (
          <Button
            label={options.actionLabel}
            variant="text"
            size="sm"
            onPress={() => {
              options.onAction?.();
              onDismiss();
            }}
            labelStyle={{color: theme.colors.inversePrimary}}
            style={{backgroundColor: 'transparent'}}
          />
        ) : null}
      </Animated.View>
    </View>
  );
}

export function InfoRow({
  label,
  value,
  valueColor,
  style,
}: {
  label: string;
  value: string;
  valueColor?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16},
        style,
      ]}>
      <AppText variant="bodyMedium" color={theme.colors.onSurfaceVariant}>
        {label}
      </AppText>
      <AppText
        variant="bodyLarge"
        color={valueColor ?? theme.colors.onSurface}
        numberOfLines={1}>
        {value}
      </AppText>
    </View>
  );
}

export const scrimAlpha = (theme: ReturnType<typeof useTheme>) =>
  withAlpha(theme.colors.scrim, 0.32);
