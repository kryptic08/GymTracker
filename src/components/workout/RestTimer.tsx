import React, {useCallback, useMemo} from 'react';
import {View} from 'react-native';

import {Icon} from '../../theme/Icon';
import {useTheme} from '../../theme/ThemeProvider';
import {withAlpha} from '../../theme/colorScheme';
import {formatRestTime} from '../../utils/dateUtils';
import {useRestTimer} from '../../hooks/useRestTimer';
import {AppText} from '../m3/AppText';
import {PressableSurface} from '../m3/Surface';
import {ProgressRing} from '../m3/Progress';

/**
 * Always-present rest timer strip. Sits under the app bar on the workout screen
 * and is dismissible, so it never blocks navigation.
 */
export function RestTimerBar({restSeconds}: {restSeconds: number}) {
  const theme = useTheme();
  const timer = useRestTimer();
  // Hooks must run unconditionally, so the callbacks are created before the
  // early return that hides the strip.
  const urgent = timer.state.status === 'running' && timer.remainingSeconds <= 10;
  const finished = timer.state.status === 'finished';
  const quickAdd = useCallback(
    (seconds: number) => timer.addSeconds(seconds),
    [timer],
  );

  if (!timer.visible) {
    return null;
  }

  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        marginHorizontal: 16,
        marginBottom: 8,
        paddingLeft: 12,
        paddingRight: 6,
        paddingVertical: 8,
        borderRadius: theme.shape.large,
        backgroundColor: finished
          ? theme.colors.primaryContainer
          : theme.colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: finished ? theme.colors.primary : theme.colors.outlineVariant,
      }}>
      <PressableSurface
        onPress={timer.toggle}
        backgroundColor="transparent"
        borderless
        borderRadius={theme.shape.full}
        accessibilityRole="button"
        accessibilityLabel={
          timer.state.status === 'running' ? 'Pause rest timer' : 'Resume rest timer'
        }
        style={{width: 52, height: 52, alignItems: 'center', justifyContent: 'center'}}>
        <ProgressRing
          progress={timer.progress}
          size={48}
          thickness={3}
          color={urgent ? theme.colors.error : theme.colors.primary}
          trackColor={theme.colors.surfaceContainerHighest}>
          <Icon
            name={timer.state.status === 'running' ? 'pause' : 'play'}
            size={20}
            color={urgent ? theme.colors.error : theme.colors.primary}
          />
        </ProgressRing>
      </PressableSurface>

      <View style={{flex: 1, gap: 1}}>
        <AppText
          variant="titleLarge"
          color={
            finished
              ? theme.colors.onPrimaryContainer
              : urgent
              ? theme.colors.error
              : theme.colors.onSurface
          }>
          {formatRestTime(timer.remainingSeconds)}
        </AppText>
        <AppText
          variant="bodySmall"
          color={
            finished
              ? theme.colors.onPrimaryContainer
              : theme.colors.onSurfaceVariant
          }
          numberOfLines={1}>
          {finished
            ? 'Rest complete'
            : timer.state.label || `Rest · ${formatRestTime(restSeconds)}`}
        </AppText>
      </View>

      {!finished ? (
        <>
          <QuickAdd label="+15" onPress={() => quickAdd(15)} />
          <QuickAdd label="+30" onPress={() => quickAdd(30)} />
        </>
      ) : null}
      <PressableSurface
        onPress={timer.dismiss}
        backgroundColor="transparent"
        borderless
        borderRadius={theme.shape.full}
        accessibilityRole="button"
        accessibilityLabel="Dismiss rest timer"
        style={{width: 40, height: 40, alignItems: 'center', justifyContent: 'center'}}>
        <Icon name="close" size={18} color={theme.colors.onSurfaceVariant} />
      </PressableSurface>
    </View>
  );
}

function QuickAdd({label, onPress}: {label: string; onPress: () => void}) {
  const theme = useTheme();
  return (
    <PressableSurface
      onPress={onPress}
      backgroundColor="transparent"
      borderless
      borderRadius={theme.shape.full}
      accessibilityRole="button"
      accessibilityLabel={`Add ${label.replace('+', '')} seconds`}
      style={{
        height: 32,
        paddingHorizontal: 10,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: theme.shape.full,
        borderWidth: 1,
        borderColor: theme.colors.outlineVariant,
      }}>
      <AppText variant="labelMedium" color={theme.colors.onSurfaceVariant}>
        {label}
      </AppText>
    </PressableSurface>
  );
}

/** Big countdown sheet used when the rest timer is started from a set row. */
export function RestTimerSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const timer = useRestTimer();
  const presets = useMemo(() => [60, 90, 120, 180, 240], []);

  if (!visible) {
    return null;
  }

  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 24,
        paddingTop: 12,
        paddingBottom: 32,
        borderTopLeftRadius: theme.shape.extraLarge,
        borderTopRightRadius: theme.shape.extraLarge,
        backgroundColor: theme.colors.surfaceContainerLow,
        elevation: 8,
        gap: 18,
        alignItems: 'center',
      }}>
      <View
        style={{
          width: 32,
          height: 4,
          borderRadius: 2,
          backgroundColor: theme.colors.outlineVariant,
        }}
      />
      <AppText variant="headlineSmall" color={theme.colors.onSurface}>
        {formatRestTime(timer.remainingSeconds)}
      </AppText>
      <AppText variant="bodyMedium" color={theme.colors.onSurfaceVariant} center>
        {timer.state.status === 'running'
          ? 'Resting'
          : timer.state.status === 'paused'
          ? 'Paused'
          : timer.state.status === 'finished'
          ? 'Rest complete'
          : 'Choose a rest length'}
      </AppText>
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center'}}>
        {presets.map(seconds => {
          const active = timer.state.durationSeconds === seconds;
          return (
            <PressableSurface
              key={seconds}
              onPress={() => timer.setDuration(seconds)}
              backgroundColor={active ? theme.colors.secondaryContainer : 'transparent'}
              borderless
              borderRadius={theme.shape.full}
              accessibilityRole="button"
              accessibilityLabel={`Set rest to ${formatRestTime(seconds)}`}
              accessibilityState={{selected: active}}
              style={{
                height: 40,
                paddingHorizontal: 18,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: theme.shape.full,
                borderWidth: 1,
                borderColor: active ? 'transparent' : theme.colors.outlineVariant,
              }}>
              <AppText
                variant="labelLarge"
                color={active ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant}>
                {formatRestTime(seconds)}
              </AppText>
            </PressableSurface>
          );
        })}
      </View>
      <View style={{flexDirection: 'row', gap: 12, alignItems: 'center'}}>
        <PressableSurface
          onPress={onClose}
          backgroundColor="transparent"
          borderless
          borderRadius={theme.shape.full}
          accessibilityRole="button"
          accessibilityLabel="Close rest timer"
          style={{
            height: 48,
            paddingHorizontal: 24,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: theme.shape.full,
            borderWidth: 1,
            borderColor: theme.colors.outlineVariant,
          }}>
          <AppText variant="labelLarge" color={theme.colors.onSurfaceVariant}>
            Close
          </AppText>
        </PressableSurface>
        <PressableSurface
          onPress={timer.state.status === 'running' ? timer.skip : timer.toggle}
          backgroundColor={theme.colors.primary}
          borderless
          borderRadius={theme.shape.full}
          accessibilityRole="button"
          accessibilityLabel={timer.state.status === 'running' ? 'Skip rest' : 'Start rest'}
          style={{
            height: 48,
            paddingHorizontal: 28,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: theme.shape.full,
          }}>
          <AppText variant="labelLarge" color={theme.colors.onPrimary}>
            {timer.state.status === 'running' ? 'Skip rest' : 'Start rest'}
          </AppText>
        </PressableSurface>
      </View>
    </View>
  );
}

/** Compact "rest target" chip shown on exercise cards. */
export function RestTargetBadge({seconds}: {seconds: number}) {
  const theme = useTheme();
  if (!seconds) {
    return null;
  }
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        height: 24,
        paddingHorizontal: 8,
        borderRadius: theme.shape.small,
        backgroundColor: withAlpha(theme.colors.tertiary, 0.14),
      }}>
      <Icon name="timer" size={13} color={theme.colors.tertiary} />
      <AppText variant="labelSmall" color={theme.colors.tertiary}>
        {formatRestTime(seconds)}
      </AppText>
    </View>
  );
}
